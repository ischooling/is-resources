function validateRequestForLogin(formId) {
	if (!validateEmail($("#" + formId + " #email").val().trim())) {
		showMessage(false, 'Email is either empty or invalid');
		return false
	}
	if (!validPassword($("#" + formId + " #password").val().trim())) {
		showMessage(false, 'Either password is empty or invalid');
		return false
	}
	return true;
}
var recaptchaScriptPromise = null;
var recaptchaFrame = null;

// Keyed on DEPLOYMENT_MODE rather than RECAPTCHA_ENABLED: the server re-reads RECAPTCHA_BYPASS on every
// POST, so a page rendered while the bypass was on must still send a token once it is switched off.
function isRecaptchaWanted() {
	return typeof RECAPTCHA_SITE_KEY !== "undefined" && !!RECAPTCHA_SITE_KEY
		&& typeof DEPLOYMENT_MODE !== "undefined" && String(DEPLOYMENT_MODE).toUpperCase() === "PROD";
}

function loadRecaptchaScript() {
	if (recaptchaScriptPromise) {
		return recaptchaScriptPromise;
	}
	recaptchaScriptPromise = new Promise(function (resolve, reject) {
		if (!document.getElementById("recaptchaBadgeStyle")) {
			var style = document.createElement("style");
			style.id = "recaptchaBadgeStyle";
			style.textContent = ".grecaptcha-badge{visibility:hidden!important;}";
			document.head.appendChild(style);
		}
		if (!document.querySelector('script[src*="recaptcha/api.js"]')) {
			var script = document.createElement("script");
			script.src = "https://www.google.com/recaptcha/api.js?render=" + encodeURIComponent(RECAPTCHA_SITE_KEY);
			script.async = true;
			document.head.appendChild(script);
		}
		var waited = 0;
		(function waitForGrecaptcha() {
			if (window.grecaptcha && typeof window.grecaptcha.execute === "function") {
				window.grecaptcha.ready(rememberRecaptchaFrame);
				resolve();
			} else if ((waited += 100) > 10000) {
				recaptchaScriptPromise = null;
				reject();
			} else {
				setTimeout(waitForGrecaptcha, 100);
			}
		})();
	});
	return recaptchaScriptPromise;
}

function rememberRecaptchaFrame() {
	var tries = 0;
	(function findFrame() {
		var frame = document.querySelector(".grecaptcha-badge iframe");
		if (frame) {
			recaptchaFrame = frame;
		} else if (++tries < 50) {
			setTimeout(findFrame, 100);
		}
	})();
}

// Rebuilding <body> (e.g. $('body').html(...)) detaches reCAPTCHA's iframe and execute() then never settles,
// so the only recovery is to discard the loaded library and load a fresh copy.
function resetRecaptcha() {
	document.querySelectorAll('script[src*="recaptcha/api.js"], script[src*="/recaptcha/releases/"]').forEach(function (s) {
		s.remove();
	});
	document.querySelectorAll(".grecaptcha-badge").forEach(function (badge) {
		var holder = badge.parentElement;
		(holder && holder !== document.body ? holder : badge).remove();
	});
	try { delete window.grecaptcha; } catch (e) {}
	try { delete window.___grecaptcha_cfg; } catch (e) {}
	window.grecaptcha = undefined;
	window.___grecaptcha_cfg = undefined;
	recaptchaScriptPromise = null;
	recaptchaFrame = null;
}

function executeRecaptcha(action, timeoutMs) {
	return loadRecaptchaScript().then(function () {
		return new Promise(function (resolve) {
			setTimeout(function () { resolve(""); }, timeoutMs);
			grecaptcha.ready(function () {
				grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: action }).then(function (token) {
					if (token) {
						recaptchaFrame = document.querySelector(".grecaptcha-badge iframe");
					}
					resolve(token || "");
				}).catch(function () {
					resolve("");
				});
			});
		});
	}).catch(function () {
		return "";
	});
}

function getRecaptchaToken(action) {
	if (!isRecaptchaWanted()) {
		return Promise.resolve("");
	}
	if (recaptchaFrame && !recaptchaFrame.isConnected) {
		resetRecaptcha();
	}
	return executeRecaptcha(action, 6000).then(function (token) {
		if (token || !window.grecaptcha) {
			return token;
		}
		resetRecaptcha();
		return executeRecaptcha(action, 15000);
	});
}

function preloadRecaptcha() {
	if (isRecaptchaWanted()) {
		loadRecaptchaScript().catch(function () {});
	}
}

// Google requires this text wherever the reCAPTCHA badge is hidden.
function recaptchaNoticeHtml(color) {
	if (!isRecaptchaWanted()) {
		return "";
	}
	var link = 'target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;"';
	return '<p class="recaptcha-notice" style="margin:10px 0 0;font-size:11px;line-height:1.6;text-align:center;color:' + (color || "#94a3b8") + ';">'
		+ 'This site is protected by reCAPTCHA and the Google '
		+ '<a href="https://policies.google.com/privacy" ' + link + '>Privacy Policy</a> and '
		+ '<a href="https://policies.google.com/terms" ' + link + '>Terms of Service</a> apply.</p>';
}

async function getRequestForLogin(formId, moduleId, loginType) {
	var request = {};
	var authentication = {};
	var loginDTO = {};

	var timezone=getSystemTimezone();
	if(timezone=='Asia/Calcutta'){
		timezone='Asia/Kolkata';
	}
	loginDTO['timezone'] = timezone;
	loginDTO['userName'] = $("#" + formId + " #email").val().trim();
	loginDTO['password'] = encode($("#" + formId + " #password").val().trim());
	loginDTO['location'] = $("#" + formId + " #location").val().trim();
	loginDTO['fromSpoof'] = $("#" + formId + " #fromSpoof").val().trim();
	loginDTO['recaptchaToken'] = await getRecaptchaToken('session_continue');
	authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = moduleId;
	request['authentication'] = authentication;
	request['login'] = loginDTO;
	return request;
}
function getRequestForProceedToChangeTimezoneForCommon(timezoneId,userId){
	var request = {};
	var authentication = {};
	var data = {};

	authentication['userType'] = 'common';
	authentication['userId'] = userId;
	authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
	data['timezoneId']=timezoneId;
	request['authentication'] = authentication;
	request['data'] = data;
	return request;
}
function proceedWithUserChangedTimezone(currentTimezoneId, userId){
	if($("#modalMessage.in").length>0){
        hideMessage('');
		return false;
	}
	currentTimezoneId = $("#countryTimezoneFromId").val();
	if (currentTimezoneId==null || currentTimezoneId==undefined || currentTimezoneId=='') {
		return false;
	}
	$("#proceed").prop("disabled", true);
	customLoader(true);
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLFor('common','save-user-new-timezone'),
		data : JSON.stringify(getRequestForProceedToChangeTimezoneForCommon(currentTimezoneId,userId)),
		dataType : 'json',
		cache : false,
		timeout : 600000,
		success : function(data) {
			if (data.status == '0' || data.status == '2') {
				showMessage(true, data.message);
				customLoader(false);
			} else if(data.status == '3'){
				showMessage(true, data.message);
				customLoader(false);
				redirectLoginPage();
			} else {
				customLoader(false);
				$("#proceed").prop("disabled", false);
				// Timezone is now the first-priority layer, so after saving it we must
				additionalLayer();
			}
		}
	});
}
var debouncing = function (mainFun, delay) {
	var timer;
	return function (...args) {
		clearTimeout(timer);
		timer = setTimeout(() => {
			mainFun(...args);
		}, delay);
	};
};
const callUserLogin = debouncing(callUserLoginFun, 300);
async function callUserLoginFun(formId, moduleId, loginType) {
	if($("#modalMessage.in").length>0){
        hideMessage('');
		return false;
	}

	if (!validateRequestForLogin(formId)) {
		return false;
	}
	$("#"+formId+" #login").prop("disabled", true);
	var loginRequest = await getRequestForLogin(formId, moduleId, loginType);
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLForCommon('login'),
		data : JSON.stringify(loginRequest),
		dataType : 'json',
		cache : false,
		timeout : 600000,
		success : function(data) {
			localStorage.setItem('welcome',false);
			if (data.status == '0' || data.status == '2') {
				if(data.statusCode == '0043') {
					$('#allReadyEmail #emailNotVerify').show();
					$('#allReadyEmailFooter').show();
					$('#allReadyEmail #emailVerify').hide();
					$('#allReadyEmail #userDeclined').hide();
					$('#allReadyEmail').modal('toggle');
				}else if(data.statusCode == '02' || data.statusCode == '0042') {
					$('#allReadyEmail #emailNotVerify').hide();
					$('#allReadyEmail #emailVerify').hide();
					$('#allReadyEmailFooter').hide();
					$('#allReadyEmailTitle').text('Access Denied!');
					$('#allReadyEmail #userDeclinedMessage').text(data.message || 'policy violation.');
					$('#allReadyEmail #userDeclined').show();
					$('#allReadyEmail').modal('toggle');
				}else{
					if(moduleId=='STUDENT'){
						showMessage(false, data.message,'',true);
						validEndInvalidField(false, "email");
						validEndInvalidField(false, "password");
					}else{
						showMessage(false, data.message);
						validEndInvalidField(false, "email");
						validEndInvalidField(false, "password");
					}
				}
				customLoader(false)
			} else {
				customLoader(true);
				// The user this tab's page was for, before this sign-in (session-out "continue" modal).
				var tabAccount = typeof UNIQUEUUID === 'string' ? UNIQUEUUID : '';
				console.log('login response :: ', data);
				UNIQUEUUID=data['uniqueId']
				var redirectUrl = data['redirectUrl'];
				console.log('redirectUrl :: '+redirectUrl)
				if(redirectUrl.startsWith('http')){
					if(loginType=='FRESH'){
						showMessage(true, data.message);
						// Signed in from a link that needed it (?return=, added by the server): go back there.
						var backTo = safeLoginReturn();
						if (backTo) {
							window.location.href = backTo;
							return false;
						}
						goAhead(redirectUrl, data['userLoginHash']);
						//sync one by one all static contents
						// getCommonCustomScript(data['userId'],SCHOOL_ID);
					}else if(loginType=='CONTINUE'){
						// Several users can be signed in to one browser: "continue" may only continue the same user.
						// Someone else signing in here goes to their own page, never into the page of the user before.
						if (tabAccount && data['uniqueId'] && tabAccount !== data['uniqueId']) {
							window.location.href = redirectUrl;
							return false;
						}
						customLoader(false)
						if(moduleId=='STUDENT'){
							showMessage(true, data.message,'',true);
						}else{
							showMessage(true, data.message);
						}
						$('#sessionOutPermission').modal('hide');
						window.location.reload();
					}
				}else{
					showMessage(true, redirectUrl);
				}
				validEndInvalidField(true, "email");
				validEndInvalidField(true, "password");
			}
			$("#"+formId+" #login").prop("disabled", false);
			return false;
		},
		error: function(xhr, status, e) {
			var message = getActualErrorMessage(null, xhr, { message: e, status: status }, "Unable to continue the session right now. Please try again.");
			customLoader(false);
			$("#"+formId+" #login").prop("disabled", false);
			if(typeof showMessageTheme2 === "function") {
				showMessageTheme2(0, message, '', true);
			} else {
				showMessage(false, message, '', true);
			}
		}
	});
}


/**
 * The page to go back to after signing in: the login page's ?return= when it is a path of this school ("/<school>/…"),
 * never another site; null otherwise. The server only adds same-school paths; this checks again.
 */
function safeLoginReturn() {
	try {
		var back = new URLSearchParams(window.location.search).get('return');
		if (!back || back.length > 1000 || typeof SCHOOL_UUID !== 'string' || back.indexOf('/' + SCHOOL_UUID + '/') !== 0
				|| back.indexOf('//') === 0 || back.indexOf('\\') !== -1 || back.indexOf('://') !== -1
				|| /[\u0000-\u001f]/.test(back) || back.indexOf('/common/login') !== -1) {
			return null;
		}
		return BASE_URL + CONTEXT_PATH + back.substring(1);
	} catch (e) {
		return null;
	}
}
