/* "Security" in the account menu of the classic dashboards: the signed-in user sets up the Microsoft Authenticator and
   face login used by the login page (sms-next).
   Entry point: openSecurityWindow()   (DashboardTopHeader.jsp). It also opens by itself, once in every login, while a check
   of the user's role is not set up yet.
   Endpoints: api/v1/login-method (LoginMethodController). The server knows the user from the sign-in, never from this page.
   The camera steps are the same as sms-next components/auth/FaceCapture.jsx: change both sides together. */

var SECURITY_FAILED = 'Something went wrong. Please try again.';
var SECURITY_POSE_WAIT_MS = 15000; // longest wait for one pose; the server then decides
var SECURITY_POSE_POLL_MS = 300;
var SECURITY_FIXED_WAIT_MS = 1600; // the wait for a pose when the server cannot say where the head is turned
var SECURITY_MAX_FAILED_ASKS = 3;
var SECURITY_CAMERA_WAIT_MS = 20000; // the browser's "allow camera?" question may stay unanswered
// Why the camera did not open, by the browser's error name (the same as sms-next utils/openCamera.js).
var SECURITY_CAMERA_PROBLEMS = {
	NotAllowedError: 'The camera is blocked in your browser. Allow it for this site and try again.',
	NotFoundError: 'No camera was found on this device. You can turn on face login on another device.',
	NotReadableError: 'Another app is using the camera. Close it and try again.',
	TimeoutError: 'The camera was not allowed in time. Please try again.'
};
var SECURITY_ASKED_IN_LOGIN = 'securityAskedInLogin'; // sessionStorage: the login (loginKey) that was asked already
// A bit stricter than the server (straight 0.12, turned 0.15), so a picture that passes here passes there.
var SECURITY_STRAIGHT_MAX = 0.1;
var SECURITY_TURNED_MIN = 0.18;

// screenNumber changes with every screen: an answer that belongs to an earlier screen is dropped.
var securityState = { screenNumber: 0, busy: false, mustSaveCodes: false, status: null, facePhotos: null, recoveryCodes: [], cameraStream: null };

$(function () {
	if (!document.getElementById('securityMenuItem')) {
		return;
	}
	callSecurityServer('GET', '/available').then(function (answer) {
		$('#securityMenuItem').toggle(answer.available === true);
		if (answer.askNow && sessionStorage.getItem(SECURITY_ASKED_IN_LOGIN) !== answer.loginKey) {
			sessionStorage.setItem(SECURITY_ASKED_IN_LOGIN, answer.loginKey);
			openSecurityWindow();
		}
	});
});

function openSecurityWindow() {
	if (!document.getElementById('securityWindow')) {
		$('body').append(securityWindowContent());
		bindSecurityWindow();
	}
	document.getElementById('securityWindow').showModal();
	loadSecurityStatus('');
}

function bindSecurityWindow() {
	var securityWindow = $('#securityWindow');
	securityWindow.on('click', '[data-security-action]', function () {
		securityActions[$(this).attr('data-security-action')]();
	});
	securityWindow.on('submit', '[data-security-form]', function (event) {
		event.preventDefault();
		if (!securityState.busy) {
			securityForms[$(this).attr('data-security-form')]();
		}
	});
	securityWindow.on('input', '#securityCode', function () {
		this.value = this.value.replace(/\D/g, '').slice(0, 6);
	});
	// Esc must not close the window while the recovery codes are on screen: they are shown only once.
	securityWindow.on('cancel', function (event) {
		if (securityState.mustSaveCodes) {
			event.preventDefault();
			showSecurityError('Save the codes first, then press "I have saved them".');
		}
	});
	securityWindow.on('close', function () {
		showSecurityScreen('');
		securityState.status = null;
		securityState.facePhotos = null;
		securityState.recoveryCodes = [];
	});
}

var securityActions = {
	close: function () {
		document.getElementById('securityWindow').close();
	},
	showStatus: function () {
		loadSecurityStatus('');
	},
	setUpAuthenticator: function () {
		if (securityState.status.authenticatorOn) {
			showSecurityScreen(securityCodeContent('currentCode', 'To move to a new phone, first enter the code your current app shows.', 'Continue'));
		} else {
			showSecurityScreen(securityPasswordContent());
		}
	},
	copyRecoveryCodes: function () {
		navigator.clipboard.writeText(securityState.recoveryCodes.join('\n')).then(function () {
			$('[data-security-action="copyRecoveryCodes"]').text('Copied');
		}, function () {
			showSecurityError('The codes could not be copied. Please write them down.');
		});
	},
	takeFacePhotos: function () {
		openFaceCamera();
	},
	startFacePhotos: function () {
		takeFacePhotos();
	},
	turnOffFace: function () {
		showSecurityScreen(securityCodeContent('faceOff', 'To turn off face login, enter the code from your Authenticator app.', 'Turn off face login'));
	}
};

var securityForms = {
	password: function () {
		var password = $('#securityPassword').val();
		if (!password) {
			showSecurityError('Please enter your password.');
			return;
		}
		startAuthenticatorSetup({ password: password });
	},
	currentCode: function () {
		withSecurityCode(function (code) {
			startAuthenticatorSetup({ currentCode: code });
		});
	},
	newCode: function () {
		withSecurityCode(confirmAuthenticatorSetup);
	},
	faceOn: function () {
		withSecurityCode(function (code) {
			turnOnFaceLogin({ currentCode: code });
		});
	},
	faceOnPassword: function () {
		var password = $('#securityPassword').val();
		if (!password) {
			showSecurityError('Please enter your password.');
			return;
		}
		turnOnFaceLogin({ password: password });
	},
	faceOff: function () {
		withSecurityCode(function (code) {
			askSecurityServer('/face/stop', { currentCode: code }, function () {
				loadSecurityStatus('Face login is off.');
			});
		});
	}
};

/* ---------------- Window and server ---------------- */

// Every screen change goes through here, so the camera never stays on behind another screen.
function showSecurityScreen(html) {
	stopFaceCamera();
	securityState.screenNumber++;
	securityState.busy = false;
	securityState.mustSaveCodes = false;
	showSecurityError('');
	$('#securityWindowBody').html(html);
	// The browser looks at autofocus only when the window opens, not when its content changes.
	$('#securityWindowBody [autofocus]').first().trigger('focus');
}

function showSecurityError(message) {
	$('#securityWindowError').text(message);
}

function setSecurityBusy(busy) {
	securityState.busy = busy;
	$('#securityWindowBody [type="submit"]').prop('disabled', busy);
}

// global: false: this window shows its own errors, not the page's "technical glitch" message.
function callSecurityServer(method, path, body) {
	return $.ajax({
		type: method,
		contentType: APPLICATION_JSON_VALUE,
		url: getURLForHTML('api/v1', 'login-method' + path),
		data: body === undefined ? undefined : JSON.stringify(body),
		dataType: 'json',
		cache: false,
		global: false
	});
}

// Sends one form. onSuccess(answer) runs only when the server took it and the user is still on the same screen.
function askSecurityServer(path, body, onSuccess, onRefused) {
	var askedOnScreen = securityState.screenNumber;
	showSecurityError('');
	setSecurityBusy(true);
	callSecurityServer('POST', path, body).then(function (answer) {
		if (askedOnScreen !== securityState.screenNumber) {
			return;
		}
		setSecurityBusy(false);
		if (!answer.error) {
			onSuccess(answer);
			return;
		}
		if (onRefused) {
			onRefused(answer);
		}
		showSecurityError(answer.error);
	}, function (xhr) {
		showSecurityRequestFailed(askedOnScreen, xhr);
	});
}

function showSecurityRequestFailed(askedOnScreen, xhr) {
	// Signed out meanwhile: accountAuth.js opens the login page.
	if (askedOnScreen !== securityState.screenNumber || (window.smsLeaveForLogin && window.smsLeaveForLogin(xhr))) {
		return;
	}
	setSecurityBusy(false);
	showSecurityError(SECURITY_FAILED);
}

function loadSecurityStatus(notice) {
	showSecurityScreen(securityLoadingContent());
	var askedOnScreen = securityState.screenNumber;
	callSecurityServer('GET', '').then(function (status) {
		if (askedOnScreen !== securityState.screenNumber) {
			return;
		}
		securityState.status = status;
		showSecurityScreen(status.available
			? securityStatusContent(status, notice)
			: securityUnavailableContent('Microsoft Authenticator is not available for your account yet.'));
	}, function (xhr) {
		if (askedOnScreen === securityState.screenNumber) {
			$('#securityWindowBody').html(securityUnavailableContent('Your security settings could not be loaded.'));
		}
		showSecurityRequestFailed(askedOnScreen, xhr);
	});
}

function withSecurityCode(useCode) {
	var code = $('#securityCode').val();
	if (!/^\d{6}$/.test(code)) {
		showSecurityError('Please enter the 6-digit code.');
		return;
	}
	useCode(code);
}

/* ---------------- Microsoft Authenticator ---------------- */

// proof: { password } the first time, { currentCode } when moving to a new phone
function startAuthenticatorSetup(proof) {
	askSecurityServer('/authenticator/start', proof, function (setup) {
		showSecurityScreen(securityScanContent(setup));
	});
}

function confirmAuthenticatorSetup(code) {
	askSecurityServer('/authenticator/confirm', { code: code }, function (answer) {
		securityState.recoveryCodes = answer.recoveryCodes;
		showSecurityScreen(securityRecoveryCodesContent(answer.recoveryCodes));
		securityState.mustSaveCodes = true;
	});
}

/* ---------------- Face login ---------------- */

// proof: { currentCode } of the Authenticator, or { password } when Face is the only check of the role
function turnOnFaceLogin(proof) {
	askSecurityServer('/face/enroll', { currentCode: proof.currentCode, password: proof.password, photos: securityState.facePhotos }, function () {
		securityState.facePhotos = null;
		loadSecurityStatus('Face login is on.');
	}, function (answer) {
		if (answer.retakePhotos) {
			openFaceCamera();
		}
	});
}

function openFaceCamera() {
	securityState.facePhotos = null;
	showSecurityScreen(securityFacePhotosContent());
	var openedOnScreen = securityState.screenNumber;
	startFaceCamera(openedOnScreen).then(function (isReady) {
		if (isReady) {
			$('[data-security-action="startFacePhotos"]').prop('disabled', false).trigger('focus');
		}
	}, function (error) {
		if (openedOnScreen === securityState.screenNumber) {
			var problem = SECURITY_CAMERA_PROBLEMS[error.name] || 'The camera could not be opened. Please try again.';
			showSecurityError(problem + ' Until then you log in with the code from your Authenticator app.');
		}
	});
}

// True when the camera picture is on screen; false when the user left the screen while the browser asked for permission.
async function startFaceCamera(openedOnScreen) {
	var isTooLate = false;
	var waitForAnswer = waitForMs(SECURITY_CAMERA_WAIT_MS).then(function () {
		isTooLate = true;
		throw new DOMException('No answer', 'TimeoutError');
	});
	var openCamera = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }).then(function (openedStream) {
		if (isTooLate) {
			openedStream.getTracks().forEach(track => track.stop());
		}
		return openedStream;
	});
	var stream = await Promise.race([openCamera, waitForAnswer]);
	if (openedOnScreen !== securityState.screenNumber) {
		stream.getTracks().forEach(track => track.stop());
		return false;
	}
	securityState.cameraStream = stream;
	var camera = document.getElementById('securityCamera');
	camera.srcObject = stream;
	await camera.play();
	return openedOnScreen === securityState.screenNumber;
}

function stopFaceCamera() {
	if (securityState.cameraStream) {
		securityState.cameraStream.getTracks().forEach(track => track.stop());
		securityState.cameraStream = null;
	}
}

// Three pictures: straight, one side, the other side. The server checks them before the code is asked, so a bad picture
// never costs a code.
async function takeFacePhotos() {
	var startedOnScreen = securityState.screenNumber;
	var startButton = $('[data-security-action="startFacePhotos"]').prop('disabled', true);
	var poses = [
		{ name: 'straight', prompt: 'Look straight at the camera' },
		{ name: 'side', prompt: 'Now turn your head a little to one side' },
		{ name: 'otherSide', prompt: 'Now turn it a little to the other side' }
	];
	var progress = { failedAsks: 0, firstSideYaw: 0 };
	var photos = [];
	showSecurityError('');
	for (var pose of poses) {
		$('#securityCameraPrompt').text(pose.prompt);
		var taken = await takePhotoOfPose(pose.name, progress, startedOnScreen);
		if (startedOnScreen !== securityState.screenNumber) {
			return;
		}
		if (pose.name === 'side' && taken.yaw !== null) {
			progress.firstSideYaw = taken.yaw;
		}
		photos.push(taken.photo);
	}
	$('#securityCameraPrompt').text('Checking ...');
	callSecurityServer('POST', '/face/check', { photos: photos }).then(function (answer) {
		if (startedOnScreen !== securityState.screenNumber) {
			return;
		}
		if (answer.error) {
			$('#securityCameraPrompt').text('');
			startButton.prop('disabled', false);
			showSecurityError(answer.error);
			return;
		}
		securityState.facePhotos = photos;
		showSecurityScreen(securityState.status.faceOnly ? securityFacePasswordContent()
			: securityCodeContent('faceOn', 'To turn on face login, enter the code from your Authenticator app.', 'Turn on face login'));
	}, function (xhr) {
		$('#securityCameraPrompt').text('');
		startButton.prop('disabled', false);
		showSecurityRequestFailed(startedOnScreen, xhr);
	});
}

// Asks the server picture by picture where the head is turned, until the pose is done or SECURITY_POSE_WAIT_MS passed.
// Answers { photo, yaw }; yaw is null when the server could not say.
async function takePhotoOfPose(poseName, progress, startedOnScreen) {
	var waitUntil = Date.now() + SECURITY_POSE_WAIT_MS;
	var photo = null;
	var yaw = null;
	while (progress.failedAsks < SECURITY_MAX_FAILED_ASKS && Date.now() < waitUntil && startedOnScreen === securityState.screenNumber) {
		photo = cameraPhoto();
		var answer = await readHeadTurn(photo);
		if (typeof answer.yaw === 'number') {
			progress.failedAsks = 0;
			yaw = answer.yaw;
			if (isPoseDone(poseName, yaw, progress.firstSideYaw)) {
				return { photo: photo, yaw: yaw };
			}
		} else if (answer.problem) {
			progress.failedAsks = 0; // the service answers: the picture is just not good yet
		} else {
			progress.failedAsks++;
		}
		await waitForMs(SECURITY_POSE_POLL_MS);
	}
	if (progress.failedAsks >= SECURITY_MAX_FAILED_ASKS && startedOnScreen === securityState.screenNumber) {
		await waitForMs(SECURITY_FIXED_WAIT_MS);
		return { photo: startedOnScreen === securityState.screenNumber ? cameraPhoto() : null, yaw: null };
	}
	return { photo: photo, yaw: yaw };
}

function readHeadTurn(photo) {
	return new Promise(function (resolve) {
		callSecurityServer('POST', '/face/pose', { photo: photo }).then(resolve, function () {
			resolve({});
		});
	});
}

// firstSideYaw: how far the head was turned in the "side" picture; the other side must be the opposite way.
function isPoseDone(poseName, yaw, firstSideYaw) {
	if (poseName === 'straight') {
		return Math.abs(yaw) <= SECURITY_STRAIGHT_MAX;
	}
	var isTurned = Math.abs(yaw) >= SECURITY_TURNED_MIN;
	return poseName === 'side' ? isTurned : isTurned && Math.sign(yaw) !== Math.sign(firstSideYaw);
}

function cameraPhoto() {
	var camera = document.getElementById('securityCamera');
	var canvas = document.createElement('canvas');
	canvas.width = 480;
	canvas.height = Math.round((camera.videoHeight / camera.videoWidth) * canvas.width);
	canvas.getContext('2d').drawImage(camera, 0, 0, canvas.width, canvas.height);
	return canvas.toDataURL('image/jpeg', 0.85);
}

function waitForMs(ms) {
	return new Promise(resolve => setTimeout(resolve, ms));
}
