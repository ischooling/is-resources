/* HTML of the "Security" window (securityWindow.js): the Microsoft Authenticator and face login of the signed-in user.
   Same texts and steps as sms-next components/teacher/TeacherSecurityDialog.jsx: change both sides together.
   Every style rule starts with #securityWindow, so other pages are not affected. */

var SECURITY_WINDOW_CSS = `
#securityWindow{width:min(420px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:20px;border:0;border-radius:20px;overflow-y:auto;background:#fff;color:#0f172a;box-shadow:0 24px 60px rgba(15,23,42,.35)}
#securityWindow:modal{overscroll-behavior:contain}
#securityWindow:focus{outline:0}
#securityWindow::backdrop{background:rgba(15,23,42,.45);overflow:hidden;overscroll-behavior:contain}
#securityWindow h1{margin:0;text-align:center;font-size:20px;font-weight:700;color:inherit}
#securityWindow h2{margin:0 0 4px;font-size:15px;font-weight:700;color:inherit}
#securityWindow p{margin:0 0 8px;font-size:13px;line-height:1.45;color:#475569}
#securityWindow .security-center{text-align:center}
#securityWindow .security-card{margin-top:12px;padding:14px;border:1px solid #e2e8f0;border-radius:14px}
#securityWindow .security-on{font-weight:600;color:#15803d}
#securityWindow .security-off{font-weight:600;color:#b45309}
#securityWindow .security-error{margin-top:10px;text-align:center;color:#dc2626}
#securityWindow .security-error:empty,#securityWindow .security-notice:empty{display:none}
#securityWindow .security-notice{margin-top:10px;text-align:center;font-weight:600;color:#15803d}
#securityWindow label{display:block;margin:10px 0 4px;font-size:13px;font-weight:700}
#securityWindow input{width:100%;height:44px;padding:0 14px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;font-size:16px}
#securityWindow input.security-code{text-align:center;font-size:18px;letter-spacing:6px}
#securityWindow button{width:100%;min-height:44px;margin-top:10px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;font-size:15px;font-weight:600;cursor:pointer}
#securityWindow button.security-primary{border-color:#0066ff;background:#0066ff;color:#fff}
#securityWindow button:disabled{opacity:.6;cursor:not-allowed}
#securityWindow input:focus-visible,#securityWindow button:focus-visible{outline:3px solid rgba(0,102,255,.45);outline-offset:1px}
#securityWindow .security-qr{display:block;width:184px;height:184px;margin:0 auto 8px;border:1px solid #e2e8f0;border-radius:12px}
#securityWindow .security-key{display:block;font-family:monospace;font-weight:700;color:#0f172a}
#securityWindow .security-codes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0;padding:12px;list-style:none;border-radius:12px;background:#f1f5f9;font-family:monospace;font-weight:700;text-align:center}
#securityWindow .security-camera{position:relative;overflow:hidden;max-width:320px;margin:0 auto;border-radius:16px;background:#0f172a}
#securityWindow .security-camera video{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;transform:scaleX(-1)}
#securityWindow .security-camera p{position:absolute;right:0;bottom:0;left:0;margin:0;padding:8px 12px;background:rgba(0,0,0,.65);color:#fff;font-weight:600;text-align:center}
#securityWindow .security-camera p:empty{display:none}
`;

function securityWindowContent() {
	return `<dialog id="securityWindow" aria-labelledby="securityWindowTitle">
		<style>${SECURITY_WINDOW_CSS}</style>
		<h1 id="securityWindowTitle">Security</h1>
		<p class="security-center">How you confirm it is you when you log in.</p>
		<div id="securityWindowBody"></div>
		<p id="securityWindowError" class="security-error" role="alert"></p>
	</dialog>`;
}

function securityLoadingContent() {
	return `<p class="security-center" role="status">Loading ...</p>`;
}

// Shown when the status could not be read, or the user's role has no Authenticator.
function securityUnavailableContent(message) {
	return `<p class="security-center">${message}</p>
		<button type="button" data-security-action="close" autofocus>Close</button>`;
}

// status: the answer of GET login-method.
function securityStatusContent(status, notice) {
	return `<p class="security-notice" role="status">${notice}</p>
		${status.askNow ? `<p class="security-center">${securityAskText(status)}</p>` : ''}
		${status.faceOnly ? '' : securityAuthenticatorCardContent(status)}
		${status.faceAvailable ? securityFaceCardContent(status) : ''}
		${status.faceNeedsAuthenticator ? securityFaceLockedCardContent() : ''}
		<button type="button" data-security-action="close">${status.askNow ? 'Later' : 'Close'}</button>`;
}

// Not for a role whose only check is Face: it has no Authenticator.
function securityAuthenticatorCardContent(status) {
	return `<div class="security-card">
			<h2>Microsoft Authenticator</h2>
			${status.authenticatorOn
				? `<p class="security-on">On since ${securityDateText(status.enabledAt)}</p>`
				: `<p class="security-off">Not set up yet</p>`}
			<p>${securityLoginText(status)}</p>
			${status.authenticatorOn ? `<p>${Number(status.recoveryCodesLeft) || 0} recovery codes left</p>
			<p>Got a new phone? Use "Set up on a new phone", while you can still log in with your old one.</p>
			<p>Lost your phone? Log in with a recovery code: use the link on the code screen of the login page.</p>` : ''}
			<button type="button" class="security-primary" data-security-action="setUpAuthenticator">${status.authenticatorOn
				? 'Set up on a new phone' : 'Set up Microsoft Authenticator'}</button>
		</div>`;
}

// Why the window opened by itself, and how long it can wait.
function securityAskText(status) {
	if (status.faceOnly) {
		return 'Your school asks for your face when you log in. Please turn on face login now. Without a working camera you cannot log in, so ask your school admin if you have no camera.';
	}
	if (status.authenticatorOn && status.firstCheck !== 'FACE') {
		return 'Please turn on face login too, so you can log in when you do not have your phone.';
	}
	if (status.authenticatorOn) {
		return 'Your school asks for your face when you log in. Please turn on face login now. Until then the login page asks the code.';
	}
	var ask = 'Your school asks for more than the password when you log in. Please set it up now.';
	if (status.setupDaysLeft === 0) {
		return `${ask} It is needed at your next login.`;
	}
	return `${ask} You can do it later for ${status.setupDaysLeft} more ${status.setupDaysLeft === 1 ? 'day' : 'days'}; after that it is needed to log in.`;
}

// What the login page asks this user.
function securityLoginText(status) {
	if (status.firstCheck === 'FACE') {
		return 'The backup for face login: the login page asks the 6-digit code from the app when the camera or your face does not work.';
	}
	return 'After your password, the login page asks the 6-digit code from the app.';
}

function securityFaceLockedCardContent() {
	return `<div class="security-card">
			<h2>Face login</h2>
			<p>Set up Microsoft Authenticator first. It is your backup when the camera does not work.</p>
		</div>`;
}

function securityFaceCardContent(status) {
	return `<div class="security-card">
			<h2>Face login</h2>
			${status.faceOn
				? `<p class="security-on">On since ${securityDateText(status.faceEnrolledAt)}</p>`
				: `<p class="security-off">Off</p>`}
			<p>${securityFaceCardText(status)}</p>
			<button type="button" data-security-action="takeFacePhotos">${status.faceOn ? 'Take my face pictures again' : 'Turn on face login'}</button>
			${status.faceOn && !status.faceOnly ? `<button type="button" data-security-action="turnOffFace">Turn off face login</button>` : ''}
		</div>`;
}

function securityFaceCardText(status) {
	if (status.faceOnly) {
		return 'After your password, the login page checks your face with the camera. There is no code behind it: if the camera or your face does not work, you cannot log in.';
	}
	if (status.firstCheck === 'FACE') {
		return 'After your password, the login page checks your face with the camera. If it does not work, you can still use the Authenticator code.';
	}
	return 'When you do not have your phone, the login page can check your face instead of the Authenticator code.';
}

function securityPasswordContent() {
	return `<form data-security-form="password" novalidate>
			<p class="security-center">To add your phone, first enter the password of this account.</p>
			<label for="securityPassword">Your password</label>
			<input id="securityPassword" type="password" autocomplete="current-password" autofocus>
			<button type="submit" class="security-primary">Continue</button>
			<button type="button" data-security-action="showStatus">Cancel</button>
		</form>`;
}

// formName says what the code is for: currentCode | faceOn | faceOff.
function securityCodeContent(formName, hint, buttonText) {
	return `<form data-security-form="${formName}" novalidate>
			<p class="security-center">${hint}</p>
			${securityCodeInput('Code from your current app')}
			<button type="submit" class="security-primary">${buttonText}</button>
			<button type="button" data-security-action="showStatus">Cancel</button>
		</form>`;
}

// Face is the only check of the role: the password confirms the face instead of an Authenticator code.
function securityFacePasswordContent() {
	return `<form data-security-form="faceOnPassword" novalidate>
			<p class="security-center">To turn on face login, enter the password of this account.</p>
			<label for="securityPassword">Your password</label>
			<input id="securityPassword" type="password" autocomplete="current-password" autofocus>
			<button type="submit" class="security-primary">Turn on face login</button>
			<button type="button" data-security-action="showStatus">Cancel</button>
		</form>`;
}

function securityCodeInput(label) {
	return `<label for="securityCode">${label}</label>
			<input id="securityCode" class="security-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" autofocus>`;
}

// setup: { secret, qrImage }
function securityScanContent(setup) {
	return `<form data-security-form="newCode" novalidate>
			<h2 class="security-center">Scan with Microsoft Authenticator</h2>
			<p class="security-center">In the app tap +, then Other account, and scan this QR code. The app then shows a 6-digit code: type it below.</p>
			${setup.qrImage ? `<img class="security-qr" src="${setup.qrImage}" alt="QR code for Microsoft Authenticator">` : ''}
			<p class="security-center">Can't scan? Enter this key:
				<span class="security-key">${setup.secret.match(/.{1,4}/g).join(' ')}</span></p>
			${securityCodeInput('6-digit code from the app')}
			<button type="submit" class="security-primary">Verify</button>
			<button type="button" data-security-action="showStatus">Cancel</button>
		</form>`;
}

function securityRecoveryCodesContent(recoveryCodes) {
	return `<h2 class="security-center">Save your recovery codes</h2>
		<p class="security-center">If you lose your phone, log in with one of these codes. Each works once. Take a screenshot or write them on paper now: without your phone and these codes you cannot log in.</p>
		<ul class="security-codes">${recoveryCodes.map(code => `<li>${code}</li>`).join('')}</ul>
		<button type="button" data-security-action="copyRecoveryCodes">Copy codes</button>
		<button type="button" class="security-primary" data-security-action="showStatus" autofocus>I have saved them</button>`;
}

function securityFacePhotosContent() {
	return `<h2 class="security-center">Your face pictures</h2>
		<p class="security-center">Sit in good light. Press Start, look straight, then turn your head a little to each side when asked. Only numbers from your face are saved, never the pictures.</p>
		<div class="security-camera">
			<video id="securityCamera" playsinline muted></video>
			<p id="securityCameraPrompt" aria-live="polite"></p>
		</div>
		<button type="button" class="security-primary" data-security-action="startFacePhotos" disabled>Start</button>
		<button type="button" data-security-action="showStatus">Cancel</button>`;
}

// "2026-12-21 17:20:00.0" -> "21 Dec 2026"
function securityDateText(value) {
	var date = new Date(String(value).replace(' ', 'T'));
	return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
