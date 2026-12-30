/* ============================================================================================
   Admin — Login Activity

   Entry point: renderAdminLoginActivity()   (page link "login-activity")
   Endpoints (POST, standard payload envelope, AdminLoginActivityController): login-activity-data / -user / -logout /
   -logout-all / -forget-device / -reset-authenticator / -unlock / -settings /
   -settings-save.
   Tabs: All logins | Suspicious | Open logins | Security settings. The lists show one row per user and device, the last
   login that matches. View (or the user's name) opens the user dialog: the user's logins on that device, page by page.
   Its buttons are for the whole user: "Log out all devices", "Reset Authenticator & Face login" and, when the user is
   locked by wrong codes, "Unlock user".
   Security settings shows a plain title and help text for every setting (LAC_SETTINGS), never the column name.
   The page brings its own small style (LAC_CSS, every rule starts with .lac-scope) so it looks the same on every theme.
   ============================================================================================ */

var LAC = { tab: 'all', page: 1, request: 0, userId: 0, loginId: 0 }; // userId, loginId: the row the user dialog was opened from

var LAC_TABS = [['all', 'All logins'], ['suspicious', 'Suspicious'], ['open', 'Open logins'], ['settings', 'Security settings']];
var LAC_ROLES = ['TEACHER', 'STUDENT', 'PARENT', 'ADMIN', 'SCHOOL_ADMIN', 'DIRECTOR', 'COUNSELOR', 'HOD', 'AUDITOR'];
// The choices of every role setting. ADMIN covers all roles that are not in this list (LoginRoleUtil.isRoleCovered).
var LAC_ROLE_CHOICES = [['STUDENT', 'Student'], ['TEACHER', 'Teacher'], ['PARENT', 'Parent'], ['ADMIN', 'Admin (all other roles)']];
var LAC_FLAG_TEXT = { DEVICE: 'New device', CITY: 'New city', NETWORK: 'New network', COUNTRY: 'New country' };
var LAC_ALERT_TEXT = { PENDING: 'Alert sent', CONFIRMED: 'User: it was me', DENIED: 'User: not me', EXPIRED: 'No answer' };
var LAC_STEP_TEXT = { TOTP: 'Authenticator', FACE: 'Face', FACE_SKIPPED_TOTP: 'Face skipped, Authenticator', RECOVERY_CODE: 'Recovery code', REMEMBERED_DEVICE: 'Remembered device',
  SETUP_LATER: 'Not set up yet', SKIPPED_BY_SETTING: 'Skipped by setting' };

// The headings of Security settings: [which setting keys, title, text].
var LAC_SETTING_GROUPS = [
  [/^LOGIN_ALERT_/, 'Suspicious login alert', 'Email the user when the account is used from a new device or place.'],
  [/^FAR_APART_/, 'One account in two far apart places', 'Finds an account that is used on two devices too far apart for one person. Only recorded in the Suspicious tab: nobody is logged out or stopped.'],
  [/^(SECOND_STEP_ENABLED|LOGIN_CHECKS_)/, 'Checks at login, by role', 'What each role is asked after the password. The second check is used when the first one does not work.'],
  [/^FACE_/, 'Face', 'Used for every role and user that has Face above.'],
  [/./, '2FA (Microsoft Authenticator)', 'Used for every role and user that has 2FA above.']
];

var LAC_CHECKS = [['NONE', 'No Check'], ['TOTP', '2FA'], ['FACE', 'Face']];
// The second checks a first check may have, the usual one first (LoginChecksUtil.ALLOWED_CHECKS on the server).
var LAC_SECOND_CHECKS = { NONE: ['NONE'], TOTP: ['NONE', 'FACE'], FACE: ['TOTP', 'NONE'] };
var LAC_SECOND_CHECK_HINT = { NONE: 'Choose a first check to add a second one.', TOTP: '', FACE: '' };
var LAC_FACE_ONLY_HINT = 'No second check: a user whose camera or face does not work cannot log in. Add that user to the skip list below.';
var LAC_FACE_BACKUP_HINT = 'The 2FA code is asked when the camera does not work.';
var LAC_CHECKS_TEXT = {
  'NONE,NONE': 'Only the password is asked.',
  'TOTP,NONE': 'Password, then the 2FA code. Without the phone: a recovery code.',
  'TOTP,FACE': 'Password, then the 2FA code. Without the phone: face.',
  'FACE,TOTP': 'Password, then face. If the camera or the face does not work: the 2FA code.',
  'FACE,NONE': 'Password, then face. If the camera or the face does not work: the user cannot log in.'
};

// The small text under the second check.
function lacSecondCheckHint(first, second) {
  if (first === 'FACE') {
    return second === 'NONE' ? LAC_FACE_ONLY_HINT : LAC_FACE_BACKUP_HINT;
  }
  return LAC_SECOND_CHECK_HINT[first];
}

// What each setting is called and how it is changed. type: switch | roles | checks | userRules | flags | number | text |
// email | emails | lines (one value in each line).
var LAC_SETTINGS = {
  LOGIN_ALERT_ENABLED: { title: 'Send suspicious login alerts', type: 'switch',
    help: 'When on, a user whose account is used from a new device or place gets an email: "Was this you?". When off, logins are still checked and saved here, but no email is sent.' },
  LOGIN_ALERT_ROLES: { title: 'Who gets the alert', type: 'roles',
    help: 'Logins of these users are checked for a new device or place. Admin means everyone except students, teachers and parents.' },
  LOGIN_ALERT_TRIGGERS: { title: 'What counts as suspicious', type: 'flags',
    help: 'An email is sent when a login is new in any of these ways. The others are only shown in the login list.' },
  LOGIN_ALERT_LINK_HOURS: { title: 'How long the email link works', type: 'number', unit: 'hours', min: 1, max: 720,
    help: 'After this time the Yes / No link in the email and the question on the dashboard expire.' },
  LOGIN_ALERT_ADMIN_EMAIL: { title: 'Tell an admin when a user says "not me"', type: 'email', placeholder: 'name@school.org',
    help: 'This address gets an email each time a user says the login was not theirs. Leave it empty to send nothing.' },
  FAR_APART_ROLES: { title: 'Whose logins are checked', type: 'roles',
    help: 'Nobody is checked until you choose a role. Admin means everyone except students, teachers and parents.' },
  FAR_APART_KM: { title: 'Far apart from', type: 'number', unit: 'km', min: 100, max: 5000,
    help: 'The place comes from the internet address and can be 100 to 200 km wrong, more on mobile data. Recommended: 300.' },
  FAR_APART_MINUTES: { title: 'Both used within', type: 'number', unit: 'minutes', min: 5, max: 720,
    help: 'A longer time also counts when even a flight would not be fast enough. Recommended: 30.' },
  FAR_APART_MAX_DEVICES: { title: 'Most devices in 30 days', type: 'number', unit: 'devices', min: 0, max: 20,
    help: 'A login from one device more is shown as "Many devices". 0 = not checked.' },
  FAR_APART_MAIL: { title: 'Email the admin', type: 'switch',
    help: 'For another country, or an admin account. At most one email for each user in 24 hours, to the admin address under "Suspicious login alert".' },
  FAR_APART_TRUSTED_NETWORKS: { title: 'Trusted networks', type: 'lines', placeholder: '203.0.113.7',
    help: 'Internet addresses of offices and VPNs that never count as far apart. One in each line. An address that ends with a dot covers all that start with it.' },
  FAR_APART_SKIP_EMAILS: { title: 'Users who are not checked', type: 'lines', placeholder: 'name@school.org=2027-01-31',
    help: 'For example while travelling. One email in each line. Add =2027-01-31 to stop skipping after that day.' },
  SECOND_STEP_ENABLED: { title: 'Ask for these checks at login', type: 'switch',
    help: 'Off: everyone logs in with only the password. The choices below are kept. Works on the new login page only.' },
  LOGIN_CHECKS_PARENT: { title: 'Parent', type: 'checks', help: '' },
  LOGIN_CHECKS_STUDENT: { title: 'Student', type: 'checks', help: '' },
  LOGIN_CHECKS_TEACHER: { title: 'Teacher', type: 'checks', help: '' },
  LOGIN_CHECKS_ADMIN: { title: 'Admin', type: 'checks', help: 'All other roles: director, school admin, counselor, HOD, auditor ...' },
  LOGIN_CHECKS_USERS: { title: 'Rules for chosen users', type: 'userRules', placeholder: 'name@school.org, name2@school.org',
    help: 'These users get the checks of their rule instead of the checks of their role. Write the emails comma separated.' },
  LOGIN_CHECKS_SKIP_EMAILS: { title: 'Users who skip both checks', type: 'emails', placeholder: 'name@school.org',
    help: 'These users log in with only the password, whatever their role. Write one email in each line. Keep the list short: these accounts are less protected.' },
  TOTP_ISSUER: { title: 'Name shown in the Authenticator app', type: 'text',
    help: 'The account name users see in their app. On UAT use "International Schooling UAT".' },
  TOTP_RECOVERY_CODES: { title: 'Recovery codes for each user', type: 'number', unit: 'codes', min: 4, max: 12,
    help: 'One-time codes a user can keep in case the phone is lost.' },
  REMEMBER_DEVICE_DAYS: { title: 'Remember a verified device', type: 'number', unit: 'days', min: 0, max: 90,
    help: 'Skip the checks on a device where the 2FA code was entered within this many days. 0 = ask at every login.' },
  FACE_MATCH_THRESHOLD: { title: 'How strict the face match is', type: 'number', unit: '0.20 – 0.99', min: 0.2, max: 0.99, step: 'any',
    help: 'How alike the camera face and the saved face must be. Higher is stricter. Recommended: 0.36.' },
  FACE_AUTH_MAX_TRIES: { title: 'Face tries before the code is asked', type: 'number', unit: 'tries', min: 1, max: 10,
    help: 'After this many failed face checks the 2FA code is asked.' },
  FACE_LIVENESS_MIN: { title: 'How strict the "real person" check is', type: 'number', unit: '0 – 0.99', min: 0, max: 0.99, step: '0.01',
    help: 'A photo or a video on a screen scores low and is refused. Higher is stricter. Needs the anti-spoofing models on the face service. Recommended: 0.7.' }
};

var LAC_CSS = [
  // custom.css gives every element "margin: 0 auto", which centres each box in its cell: reset the sides here first.
  '.lac-scope *:not(.modal-dialog):not(.close){margin-left:0;margin-right:0}',
  '.lac-scope .modal-dialog{width:95%;max-width:1140px;margin:1.5rem auto}',
  '.lac-scope .modal-content{border:0;border-radius:12px;overflow:hidden}',
  '.lac-scope .modal-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 20px;background:#f3f6fb;border-bottom:1px solid #dfe5ee}',
  '.lac-scope .lac-head{display:flex;align-items:center;gap:14px;min-width:0}',
  '.lac-scope .lac-head .lac-avatar{flex:0 0 44px;width:44px;height:44px;font-size:18px;line-height:44px}',
  '.lac-scope .lac-head h5{margin:0;font-size:18px;font-weight:700;color:#1f2a3d}',
  '.lac-scope .lac-head .lac-sub{margin-top:1px}',
  '.lac-scope .lac-close{flex:0 0 36px;width:36px;height:36px;padding:0;border:1px solid #cfd7e4;border-radius:50%;background:#fff;color:#3d4a5f;font-size:22px;line-height:1;cursor:pointer;transition:background .15s,color .15s}',
  '.lac-scope .lac-close:hover{background:#fde2e1;border-color:#e8a5a2;color:#a12622}',
  '.lac-scope .modal-body{max-height:calc(100vh - 230px);overflow-y:auto;padding:20px}',
  // the footer buttons stay on the left: the floating "Ask IS" button sits at the bottom right of the screen
  '.lac-scope .modal-footer{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:10px;padding:14px 20px;background:#fff;border-top:1px solid #dfe5ee}',
  '.lac-scope .modal-footer .btn{margin:0;padding:8px 16px;font-size:13px;font-weight:600}',
  '.lac-scope .modal-footer .btn-warning{color:#3b2a00}',
  '.lac-scope .lac-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 18px}',
  '.lac-scope .lac-stat{padding:12px 14px;border:1px solid #dfe5ee;border-radius:10px;background:#fff}',
  '.lac-scope .lac-stat b{display:block;font-size:22px;line-height:1.2;color:#1f2a3d}',
  '.lac-scope .lac-stat span{font-size:12px;color:#5f6b7e}',
  '.lac-scope .lac-section{margin:0 0 10px;font-size:14px;font-weight:700;color:#1f2a3d}',
  '.lac-scope :focus-visible{outline:2px solid #3f6ad8;outline-offset:2px}',

  // tabs
  '.lac-scope .lac-tabs{display:flex;gap:4px;margin:0 0 18px;border-bottom:1px solid #dfe5ee;overflow-x:auto}',
  '.lac-scope .lac-tab{margin:0 0 -1px;padding:10px 16px;border:0;border-bottom:2px solid transparent;background:none;color:#4d5a70;font-size:14px;font-weight:600;white-space:nowrap;cursor:pointer;transition:color .15s,border-color .15s}',
  '.lac-scope .lac-tab:hover{color:#1f2a3d}',
  '.lac-scope .lac-tab.active{color:#3f6ad8;border-bottom-color:#3f6ad8}',

  // filters
  '.lac-scope .lac-filters{display:grid;grid-template-columns:150px 150px 170px minmax(200px,1fr) 120px;gap:12px;align-items:end;margin:0 0 16px;padding:14px;border:1px solid #e3e8f0;border-radius:10px;background:#f8fafd}',
  '.lac-scope .lac-field label{display:block;margin:0 0 4px;font-size:12px;font-weight:600;color:#4d5a70}',
  '.lac-scope .lac-field .form-control{display:block;width:100%;height:38px;margin:0;padding:6px 10px;font-size:13px;box-sizing:border-box}',
  '.lac-scope .lac-filters .btn{width:100%;height:38px;margin:0}',
  '.lac-scope #lacFarApartField{grid-column:1/-1}',

  // login table
  '.lac-scope .lac-list{display:block;width:100%}',
  '.lac-scope .lac-wrap{display:block;width:100%;overflow-x:auto;border:1px solid #dfe5ee;border-radius:10px;background:#fff}',
  '.lac-scope .lac-table{width:100%;min-width:900px;margin:0;border-collapse:collapse;table-layout:fixed;font-size:13px}',
  '.lac-scope .lac-table th{padding:11px 14px;background:#f3f6fb;color:#3d4a5f;font-size:12px;font-weight:700;letter-spacing:.03em;text-align:left;text-transform:uppercase;white-space:nowrap;border:0;border-bottom:1px solid #dfe5ee}',
  '.lac-scope .lac-table td{padding:12px 14px;vertical-align:top;text-align:left;border:0;border-bottom:1px solid #edf0f5;overflow-wrap:anywhere}',
  '.lac-scope .lac-table tbody tr:last-child td{border-bottom:0}',
  '.lac-scope .lac-table tbody tr:hover{background:#f8fafd}',
  '.lac-scope .lac-time{white-space:nowrap}',
  '.lac-scope .lac-line{display:block;margin-top:2px;color:#4d5a70}',
  '.lac-scope .lac-line:first-child{margin-top:0;color:#1f2a3d;font-weight:600}',
  '.lac-scope .lac-sub{display:block;margin-top:2px;font-size:12px;color:#5f6b7e}',
  '.lac-scope .lac-name{font-weight:600}',
  '.lac-scope .lac-user{display:flex;align-items:flex-start;gap:10px}',
  '.lac-scope .lac-avatar{flex:0 0 32px;width:32px;height:32px;border-radius:50%;background:#e8efff;color:#2a4fb0;font-size:13px;font-weight:700;line-height:32px;text-align:center}',
  '.lac-scope .lac-far{margin:0 0 6px;overflow-wrap:anywhere}',
  '.lac-scope .lac-badge{display:inline-block;margin:0 4px 4px 0;padding:2px 9px;border-radius:10px;font-size:11px;font-weight:600;line-height:1.5;letter-spacing:0;text-transform:none}',
  '.lac-scope .lac-badge.warn{background:#fff3cd;color:#7a5b00}',
  '.lac-scope .lac-badge.bad{background:#fde2e1;color:#a12622}',
  '.lac-scope .lac-badge.ok{background:#dcf5e4;color:#1d6b3a}',
  '.lac-scope .lac-badge.info{background:#dff0fb;color:#0b5c8a}',
  '.lac-scope .lac-badge.grey{background:#eceff4;color:#4a5568}',
  '.lac-scope .lac-none{color:#8a94a6}',
  '.lac-scope .lac-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
  '.lac-scope .lac-view{min-width:64px;font-weight:600}',
  '.lac-scope .lac-btns .btn{margin:0}',
  '.lac-scope .lac-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 12px;color:#5f6b7e;font-size:13px;text-align:center;border:1px dashed #cfd7e4;border-radius:10px}',
  '.lac-scope .lac-empty .fa{font-size:26px;color:#9aa6ba}',
  '.lac-scope .lac-pager{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;font-size:13px;color:#4d5a70}',
  '.lac-scope .lac-pager .btn{min-width:84px}',

  // security settings
  '.lac-scope .lac-sgroup{margin:0 0 18px;border:1px solid #dfe5ee;border-radius:10px;background:#fff;overflow:hidden}',
  '.lac-scope .lac-shead{padding:14px 18px;background:#f3f6fb;border-bottom:1px solid #dfe5ee}',
  '.lac-scope .lac-shead h6{margin:0;font-size:15px;font-weight:700;color:#1f2a3d}',
  '.lac-scope .lac-shead p{margin:3px 0 0;font-size:12px;color:#5f6b7e}',
  '.lac-scope .lac-srow{display:flex;align-items:flex-start;justify-content:space-between;gap:28px;padding:16px 18px;border-bottom:1px solid #edf0f5}',
  '.lac-scope .lac-srow:last-child{border-bottom:0}',
  '.lac-scope .lac-stext{flex:1 1 50%;min-width:0}',
  '.lac-scope .lac-stitle{display:block;font-size:14px;font-weight:600;color:#1f2a3d}',
  '.lac-scope .lac-stext .lac-sub{margin-top:4px;line-height:1.45}',
  '.lac-scope .lac-sctl{flex:0 0 360px;max-width:100%}',
  '.lac-scope .lac-sctl .form-control{display:block;width:100%;height:38px;padding:6px 10px;font-size:13px;box-sizing:border-box}',
  '.lac-scope .lac-inline{display:flex;align-items:center;gap:10px}',
  '.lac-scope .lac-inline .form-control{width:130px}',
  '.lac-scope .lac-unit{font-size:13px;color:#5f6b7e}',
  '.lac-scope .lac-chips{display:flex;flex-wrap:wrap;gap:8px}',
  '.lac-scope .lac-chip{position:relative;margin:0}',
  '.lac-scope .lac-chip input{position:absolute;opacity:0;width:0;height:0}',
  '.lac-scope .lac-chip span{display:inline-block;padding:6px 13px;border:1px solid #cfd7e4;border-radius:16px;background:#fff;color:#3d4a5f;font-size:12px;font-weight:600;cursor:pointer;user-select:none;transition:background .15s,border-color .15s}',
  '.lac-scope .lac-chip span:hover{border-color:#3f6ad8}',
  '.lac-scope .lac-chip input:checked+span{background:#e8efff;border-color:#3f6ad8;color:#2a4fb0}',
  '.lac-scope .lac-chip input:focus-visible+span{outline:2px solid #3f6ad8;outline-offset:2px}',
  '.lac-scope .lac-switch{position:relative;display:inline-flex;align-items:center;gap:10px;margin:0;cursor:pointer}',
  '.lac-scope .lac-switch input{position:absolute;opacity:0;width:0;height:0}',
  '.lac-scope .lac-slider{position:relative;width:44px;height:24px;border-radius:12px;background:#aab4c5;transition:background .2s}',
  '.lac-scope .lac-slider:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}',
  '.lac-scope .lac-switch input:checked+.lac-slider{background:#2a8a52}',
  '.lac-scope .lac-switch input:checked+.lac-slider:after{transform:translateX(20px)}',
  '.lac-scope .lac-switch input:focus-visible+.lac-slider{outline:2px solid #3f6ad8;outline-offset:2px}',
  '.lac-scope .lac-switch-text{font-size:13px;font-weight:600;color:#3d4a5f}',
  '.lac-scope textarea.form-control{height:auto!important;min-height:96px;resize:vertical}',
  '.lac-scope [aria-invalid="true"]{border-color:#a12622}',
  '.lac-scope .lac-field-error{display:block;margin-top:4px;font-size:12px;font-weight:600;color:#a12622}',
  '.lac-scope .lac-checks{width:100%;margin:0;border-collapse:collapse;border-bottom:1px solid #edf0f5;font-size:13px}',
  '.lac-scope .lac-checks th,.lac-scope .lac-checks td{padding:14px 18px;vertical-align:top;text-align:left;border:0;border-bottom:1px solid #edf0f5}',
  '.lac-scope .lac-checks th .lac-sub{font-weight:400}',
  '.lac-scope .lac-checks thead th{padding-top:10px;padding-bottom:10px;background:#fafbfd;color:#3d4a5f;font-size:12px;font-weight:700}',
  '.lac-scope .lac-checks tbody tr:last-child>*{border-bottom:0}',
  '.lac-scope .lac-checks .form-control{display:block;width:100%;min-width:130px;height:38px;padding:6px 10px;font-size:13px;box-sizing:border-box}',
  '.lac-scope .lac-rules{padding:16px 18px;border-bottom:1px solid #edf0f5}',
  '.lac-scope .lac-rules .lac-checks{margin:12px 0;border:1px solid #edf0f5}',
  '@media (min-width:768px){.lac-scope .lac-rules .lac-checks td:nth-child(3){width:45%}}',
  '.lac-scope .lac-checks textarea.form-control{min-height:60px}',
  '@media (max-width:767px){.lac-scope .lac-checks thead{display:none}.lac-scope .lac-checks,.lac-scope .lac-checks tbody,.lac-scope .lac-checks tr,.lac-scope .lac-checks th,.lac-scope .lac-checks td{display:block}.lac-scope .lac-checks tbody tr{padding:14px 18px;border-bottom:1px solid #edf0f5}.lac-scope .lac-checks tbody th,.lac-scope .lac-checks td{padding:0 0 8px;border:0}.lac-scope .lac-checks td:before{content:attr(data-label);display:block;font-size:12px;font-weight:600;color:#5f6b7e}}',
  '.lac-scope .lac-actions{display:flex;align-items:center;justify-content:flex-end;gap:14px;margin-top:4px}',
  '.lac-scope .lac-actions span{font-size:12px;color:#5f6b7e}',

  // user dialog
  '.lac-scope .lac-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 18px}',
  '.lac-scope .lac-card{display:flex;gap:12px;padding:14px;border:1px solid #dfe5ee;border-radius:10px;background:#fafbfd}',
  '.lac-scope .lac-card .fa{flex:0 0 36px;width:36px;height:36px;border-radius:50%;background:#eceff4;color:#6b778c;font-size:16px;line-height:36px;text-align:center}',
  '.lac-scope .lac-card.on .fa{background:#dcf5e4;color:#1d6b3a}',
  '.lac-scope .lac-card .lac-state{display:block;margin:1px 0;font-size:15px;font-weight:700}',
  '.lac-scope .lac-card.on .lac-state{color:#1d6b3a}',
  '.lac-scope .lac-card.off .lac-state{color:#5f6b7e}',
  '.lac-scope .lac-who{margin:0 0 14px;font-size:13px}',
  '@media (max-width:991px){.lac-scope .lac-stats{grid-template-columns:1fr}.lac-scope .lac-filters{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.lac-scope .lac-cards{grid-template-columns:1fr}.lac-scope .lac-srow{flex-direction:column;gap:12px}.lac-scope .lac-sctl{flex:1 1 auto;width:100%}}'
].join('');

function renderAdminLoginActivity() {
  LAC.tab = 'all';
  LAC.page = 1;
  $('#lac-modal').remove();
  $('body').removeClass('modal-open').css({ overflow: '', paddingRight: '' });
  if (!$('#lacStyle').length) {
    $('head').append('<style id="lacStyle">' + LAC_CSS + '</style>');
  }
  $('#dashboardContentInHTML').html(
    '<div class="app-page-title mb-3 py-2"><div class="page-title-wrapper"><div class="page-title-heading">'
    + '<div class="page-title-icon"><i class="fa fa-shield text-primary"></i></div>'
    + '<div>Login Activity<div class="page-title-subheading">Who logged in, from where, and how they were verified.</div></div></div></div></div>'
    + '<div class="main-card mb-3 card lac-scope" id="lacPage"><div class="card-body">'
    + '<div class="lac-tabs" id="lacTabs" role="tablist"></div>'
    + '<div id="lacFilters"></div>'
    + '<div id="lacList" class="lac-list" aria-live="polite"></div></div></div>');
  lacTabs();
  lacFilters();
  lacLoad();
}

function lacEsc(value) {
  return $('<div>').text(value == null ? '' : value).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// TEACHER -> Teacher, SCHOOL_ADMIN -> School admin
function lacNice(text) {
  return String(text || '').toLowerCase().replace(/_/g, ' ').replace(/^./, function (c) {
    return c.toUpperCase();
  });
}

// The date format of the other modules: Dec 22, 2026 03:52 PM. The server sends 2026-12-22 15:52.
function lacDate(text) {
  if (!text) {
    return '';
  }
  var time = window.moment ? moment(text, 'YYYY-MM-DD HH:mm') : null;
  return time && time.isValid() ? time.format('MMM DD, YYYY hh:mm A') : text;
}

function lacPayload(extra) {
  return Object.assign({ userId: USER_ID, schoolId: SCHOOL_ID, schoolUUID: SCHOOL_UUID, moduleId: MODULE_ID }, extra || {});
}

function lacMessage(icon, text) {
  return '<div class="lac-empty"><i class="fa ' + icon + '" aria-hidden="true"></i><span>' + text + '</span></div>';
}

function lacTabs() {
  $('#lacTabs').html(LAC_TABS.map(function (t) {
    var active = t[0] === LAC.tab;
    return '<button type="button" role="tab" class="lac-tab' + (active ? ' active' : '') + '" aria-selected="' + active + '" data-lac-tab="' + t[0] + '">'
      + t[1] + '</button>';
  }).join(''));
  $('#lacTabs [data-lac-tab]').off('click').on('click', function () {
    LAC.tab = $(this).attr('data-lac-tab');
    LAC.page = 1;
    lacTabs();
    if (LAC.tab === 'settings') {
      $('#lacFilters').hide();
      lacSettings();
    } else {
      $('#lacFilters').show();
      $('#lacFarApartField').toggle(LAC.tab === 'suspicious');
      lacLoad();
    }
  });
}

function lacFilters() {
  var roles = '<option value="">All roles</option>' + LAC_ROLES.map(function (r) {
    return '<option value="' + r + '">' + lacNice(r) + '</option>';
  }).join('');
  $('#lacFilters').html(
    '<form class="lac-filters" id="lacFilterForm">'
    + '<div class="lac-field"><label for="lacFrom">From</label><input type="date" id="lacFrom" class="form-control"></div>'
    + '<div class="lac-field"><label for="lacTo">To</label><input type="date" id="lacTo" class="form-control"></div>'
    + '<div class="lac-field"><label for="lacRole">Role</label><select id="lacRole" class="form-control">' + roles + '</select></div>'
    + '<div class="lac-field"><label for="lacSearch">Name or email</label><input type="text" id="lacSearch" maxlength="100" class="form-control" placeholder="Search a user"></div>'
    + '<div class="lac-field"><button type="submit" class="btn btn-primary">Search</button></div>'
    + '<div class="lac-field" id="lacFarApartField" style="display:none"><label class="lac-chip"><input type="checkbox" id="lacFarApart"><span>Only far apart</span></label></div>'
    + '</form>');
  $('#lacFilterForm').on('submit', function (e) {
    e.preventDefault();
    LAC.page = 1;
    lacLoad();
  });
  $('#lacFarApart').on('change', function () {
    $('#lacFilterForm').trigger('submit');
  });
}

function lacLoad() {
  var seq = ++LAC.request;
  $('#lacList').html(lacMessage('fa-spinner fa-spin', 'Loading logins…'));
  var filters = { tab: LAC.tab, page: LAC.page, fromDate: $('#lacFrom').val(), toDate: $('#lacTo').val(), role: $('#lacRole').val(), search: $.trim($('#lacSearch').val()), farApartOnly: $('#lacFarApart').prop('checked') };
  getDashboardDataBasedUrlAndPayload(false, true, 'login-activity-data', lacPayload(filters)).then(function (res) {
    if (seq !== LAC.request || !res || !res.data) {
      return;
    }
    var data = res.data;
    // The server picks the dates when none are given (the last 7 days): show them.
    $('#lacFrom').val(data.fromDate);
    $('#lacTo').val(data.toDate);
    $('#lacList').html(lacTable(data.rows || [], true) + lacPager(data, 'devices'));
    lacBindRows('#lacList');
    $('#lacList [data-lac-page]').off('click').on('click', function () {
      LAC.page = parseInt($(this).attr('data-lac-page'), 10);
      lacLoad();
    });
  });
}

// withUser: the user column and the View button (not in the user dialog).
function lacTable(rows, withUser) {
  if (!rows.length) {
    return lacMessage('fa-inbox', 'No logins here.');
  }
  var html = '<div class="lac-wrap"><table class="lac-table"><colgroup>'
    + '<col style="width:130px">' + (withUser ? '<col style="width:230px">' : '') + '<col style="width:190px"><col style="width:200px"><col style="width:190px"><col style="width:200px">'
    + (withUser ? '<col style="width:90px">' : '')
    + '</colgroup><thead><tr><th>' + (withUser ? 'Last login' : 'Login time') + '</th>' + (withUser ? '<th>User</th>' : '') + '<th>Device</th><th>Location / IP</th><th>Check</th><th>Session</th>'
    + (withUser ? '<th>Details</th>' : '') + '</tr></thead><tbody>';
  rows.forEach(function (r) {
    html += '<tr><td class="lac-time">' + lacDateHtml(r.loginAt) + '</td>'
      + (withUser ? '<td>' + lacUserCell(r) + '</td>' : '')
      + '<td>' + lacDevice(r) + '</td>'
      + '<td>' + lacPlace(r) + '</td>'
      + '<td>' + lacCheck(r) + '</td>'
      + '<td>' + lacSession(r) + '</td>'
      + (withUser ? '<td><button type="button" class="btn btn-outline-primary btn-sm lac-view" data-lac-user="' + r.userId + '" data-lac-login="' + r.loginId + '">View</button></td>' : '')
      + '</tr>';
  });
  return html + '</tbody></table></div>';
}

// The date on one line and the time under it.
function lacDateHtml(text) {
  var full = lacDate(text);
  var cut = full.lastIndexOf(' ', full.length - 4);
  return full.length > 12 && cut > 0 ? '<span class="lac-line">' + lacEsc(full.slice(0, cut)) + '</span><span class="lac-line">' + lacEsc(full.slice(cut + 1)) + '</span>' : lacEsc(full);
}

// Browser, system, and the kind of device.
function lacDevice(r) {
  if (!r.browser) {
    return lacEsc(r.device);
  }
  return '<span class="lac-line">' + lacEsc(r.browser) + '</span><span class="lac-line">' + lacEsc(r.os) + '</span>'
    + '<span class="lac-line">' + lacEsc(r.deviceType) + '</span>';
}

// City and country, the IP address, the network provider and the time zone.
function lacPlace(r) {
  return '<span class="lac-line">' + lacEsc(r.location) + '</span>'
    + (r.ipAddress ? '<span class="lac-line">' + lacEsc(r.ipAddress) + '</span>' : '')
    + (r.network ? '<span class="lac-line">' + lacEsc(r.network) + '</span>' : '')
    + (r.timezone ? '<span class="lac-line">' + lacEsc(r.timezone) + '</span>' : '');
}

// A round letter, the name (opens the user dialog), the email and the role.
function lacUserCell(r) {
  var name = r.name || r.email || '?';
  return '<div class="lac-user"><span class="lac-avatar" aria-hidden="true">' + lacEsc(name.charAt(0).toUpperCase()) + '</span><div>'
    + '<a href="javascript:void(0)" class="lac-name" data-lac-user="' + r.userId + '" data-lac-login="' + r.loginId + '">' + lacEsc(name) + '</a>'
    + '<span class="lac-sub">' + lacEsc(r.email) + '</span><span class="lac-sub">' + lacEsc(lacNice(r.role)) + '</span></div></div>';
}

// The time between the two logins.
function lacTimeGap(minutes) {
  if (minutes < 1) {
    return 'at the same time';
  }
  return (minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min') + ' apart';
}

// The far apart tag, with the other place and device under it.
function lacFarApart(r) {
  if (!r.farApartWith) {
    return '';
  }
  return '<span class="lac-badge ' + (r.farApartLevel === 'HIGH' ? 'bad' : 'warn') + '">Far apart</span>'
    + '<span class="lac-sub lac-far"><b>' + lacEsc(Number(r.farApartKm).toLocaleString('en')) + ' km, ' + lacEsc(lacTimeGap(r.farApartMinutes)) + '</b><br>Other login: ' + lacEsc(r.farApartWith) + '</span>';
}

// Far apart, many devices, risk flags, the user's answer to the alert, and the second step.
function lacCheck(r) {
  var badges = r.farApartWith ? [lacFarApart(r)] : [];
  if (r.manyDevices) {
    badges.push('<span class="lac-badge warn">Many devices: ' + lacEsc(r.manyDevices) + ' in 30 days</span>');
  }
  (r.riskFlags ? r.riskFlags.split(',') : []).forEach(function (flag) {
    badges.push('<span class="lac-badge warn">' + lacEsc(LAC_FLAG_TEXT[flag] || flag) + '</span>');
  });
  if (r.alertStatus) {
    var alertClass = r.alertStatus === 'DENIED' ? 'bad' : (r.alertStatus === 'CONFIRMED' ? 'ok' : 'grey');
    badges.push('<span class="lac-badge ' + alertClass + '">' + lacEsc(LAC_ALERT_TEXT[r.alertStatus] || r.alertStatus) + '</span>');
  }
  if (r.secondStep) {
    badges.push('<span class="lac-badge info">' + lacEsc(LAC_STEP_TEXT[r.secondStep] || r.secondStep) + '</span>');
  }
  return badges.length ? badges.join('') : '<span class="lac-none">—</span>';
}

// Forget the device of this login: it is logged out and its next login counts as a new device again.
// Not shown again once the device is forgotten.
function lacForgetButton(r) {
  if (r.forgotten) {
    return '';
  }
  return '<button type="button" class="btn btn-outline-secondary btn-sm" data-lac-forget="' + r.loginId + '">Forget device</button>';
}

function lacSession(r) {
  if (r.open) {
    return '<span class="lac-badge ok">Open</span><span class="lac-sub">Last active ' + lacEsc(lacDate(r.lastActiveAt)) + '</span>'
      + '<div class="lac-btns"><button type="button" class="btn btn-outline-danger btn-sm" data-lac-logout="' + r.loginId + '">Log out</button>'
      + lacForgetButton(r) + '</div>';
  }
  var forget = lacForgetButton(r);
  var state = r.logoutAt ? '<span class="lac-badge grey">Ended</span><span class="lac-sub">' + lacEsc(lacDate(r.logoutAt)) + '</span>' : '<span class="lac-none">—</span>';
  return state + (forget ? '<div class="lac-btns">' + forget + '</div>' : '');
}

// what: 'devices' or 'logins', the things that are counted.
function lacPager(data, what) {
  if (!data.total) {
    return '';
  }
  var first = (data.page - 1) * data.pageSize + 1;
  var last = Math.min(data.page * data.pageSize, data.total);
  var pages = Math.ceil(data.total / data.pageSize);
  return '<div class="lac-pager"><span>Showing ' + first + '–' + last + ' of ' + data.total + ' ' + what + ' · Page ' + data.page + ' of ' + pages + '</span><span>'
    + '<button type="button" class="btn btn-outline-secondary btn-sm mr-2" data-lac-page="' + (data.page - 1) + '"' + (data.page > 1 ? '' : ' disabled') + '>Previous</button>'
    + '<button type="button" class="btn btn-outline-secondary btn-sm" data-lac-page="' + (data.page + 1) + '"' + (last < data.total ? '' : ' disabled') + '>Next</button>'
    + '</span></div>';
}

function lacBindRows(container) {
  $(container + ' [data-lac-user]').off('click').on('click', function () {
    lacUser(parseInt($(this).attr('data-lac-user'), 10), parseInt($(this).attr('data-lac-login'), 10));
  });
  $(container + ' [data-lac-logout]').off('click').on('click', function () {
    var loginId = parseInt($(this).attr('data-lac-logout'), 10);
    showConfirmTheme2('Log out this login now? The user will have to log in again on that device.', function () {
      lacAction('login-activity-logout', { loginId: loginId });
    });
  });
  $(container + ' [data-lac-forget]').off('click').on('click', function () {
    var loginId = parseInt($(this).attr('data-lac-forget'), 10);
    showConfirmTheme2('Forget the device of this login? It is logged out, and its next login is treated as a new device (alert email, Authenticator code).', function () {
      lacAction('login-activity-forget-device', { loginId: loginId });
    });
  });
}

// Log out, log out all, reset: then reload what is on screen.
function lacAction(url, extra) {
  getDashboardDataBasedUrlAndPayload(true, true, url, lacPayload(extra)).then(function (res) {
    if (!res) {
      return;
    }
    showMessageTheme2(1, res.message || 'Done.', '', false);
    if ($('#lac-modal').length && $('#lac-modal').hasClass('show')) {
      lacUser(LAC.userId, LAC.loginId);
    }
    lacLoad();
  });
}

// One status card of the user dialog: icon, title, On / Not set up, and a line under it.
function lacCard(icon, title, isOn, text) {
  return '<div class="lac-card ' + (isOn ? 'on' : 'off') + '"><i class="fa ' + icon + '" aria-hidden="true"></i><div><span class="lac-sub">' + title + '</span>'
    + '<span class="lac-state">' + (isOn ? 'On' : 'Not set up') + '</span>'
    + '<span class="lac-sub">' + text + '</span></div></div>';
}

// One page of the user's logins on the device, in the user dialog. Previous / Next change only this list.
function lacShowDeviceLogins(userId, loginId, logins) {
  $('#lacUserLogins').html(lacTable(logins.rows || [], false) + lacPager(logins, 'logins'));
  lacBindRows('#lacUserLogins');
  $('#lacUserLogins [data-lac-page]').on('click', function () {
    var page = parseInt($(this).attr('data-lac-page'), 10);
    getDashboardDataBasedUrlAndPayload(false, true, 'login-activity-user', lacPayload({ targetUserId: userId, loginId: loginId, page: page })).then(function (res) {
      if (res && res.data && LAC.userId === userId && LAC.loginId === loginId) {
        lacShowDeviceLogins(userId, loginId, res.data.logins);
      }
    });
  });
}

// The user dialog, with the logins on the device of this login.
function lacUser(userId, loginId) {
  LAC.userId = userId;
  LAC.loginId = loginId;
  getDashboardDataBasedUrlAndPayload(false, true, 'login-activity-user', lacPayload({ targetUserId: userId, loginId: loginId })).then(function (res) {
    if (!res || !res.data) {
      return;
    }
    var user = res.data.user;
    var auth = res.data.authenticator || {};
    var logins = res.data.logins || {};
    var name = user.name || user.email || '?';
    var device = (logins.rows || [])[0];
    var deviceName = device && device.browser ? device.browser + ' on ' + device.os : 'this device';
    var authText = auth.authenticatorOn
      ? 'Since ' + lacEsc(lacDate(String(auth.enabledAt || '').slice(0, 16))) + ' · ' + lacEsc(auth.recoveryCodesLeft) + ' recovery codes left'
      : 'The user sets it up at the next login.';
    if (auth.locked) {
      authText += '<br><b>Locked after ' + lacEsc(auth.wrongCodes) + ' wrong codes. The user cannot log in until you unlock.</b>';
    } else if (auth.wrongCodes > 0) {
      authText += '<br>Wrong codes so far: ' + lacEsc(auth.wrongCodes);
    }
    if (auth.newPasswordNeeded) {
      authText += '<br><b>The user answered "No, it was not me". No login until the user sets a new password.</b>';
    }
    var faceText = auth.faceOn ? 'Since ' + lacEsc(lacDate(String(auth.faceEnrolledAt || '').slice(0, 16))) : 'The user can turn it on in Security.';
    var body = '<div class="lac-stats">'
      + '<div class="lac-stat"><b>' + lacEsc(logins.total || 0) + '</b><span>Logins on this device</span></div>'
      + '<div class="lac-stat"><b>' + lacEsc(logins.openCount || 0) + '</b><span>Open now</span></div>'
      + '<div class="lac-stat"><b>' + lacEsc(logins.flaggedCount || 0) + '</b><span>Flagged as suspicious</span></div></div>'
      + '<div class="lac-cards">' + lacCard('fa-key', 'Microsoft Authenticator', auth.authenticatorOn, authText)
      + lacCard('fa-user-circle', 'Face login', auth.faceOn, faceText) + '</div>'
      + '<h6 class="lac-section">Logins from ' + lacEsc(deviceName) + '</h6><div id="lacUserLogins"></div>';

    // Opened again after an action in it: take the old grey background away too, else it stays after closing.
    if ($('#lac-modal').length) {
      $('.modal-backdrop').remove();
    }
    $('#lac-modal').remove();
    $('body').append(
      '<div class="modal fade lac-scope" id="lac-modal" tabindex="-1" role="dialog" aria-labelledby="lacTitle"><div class="modal-dialog modal-xl" role="document"><div class="modal-content">'
      + '<div class="modal-header"><div class="lac-head"><span class="lac-avatar" aria-hidden="true">' + lacEsc(name.charAt(0).toUpperCase()) + '</span><div>'
      + '<h5 class="modal-title" id="lacTitle">' + lacEsc(name) + '</h5>'
      + '<span class="lac-sub">' + lacEsc(user.email) + ' · ' + lacEsc(lacNice(user.role)) + '</span></div></div>'
      + '<button type="button" class="lac-close" data-dismiss="modal" aria-label="Close">&times;</button></div>'
      + '<div class="modal-body" id="lacUserBody">' + body + '</div>'
      + '<div class="modal-footer">'
      + (auth.wrongCodes > 0 ? '<button type="button" class="btn btn-warning" id="lacUnlock">' + (auth.locked ? 'Unlock user' : 'Reset wrong codes') + '</button>' : '')
      + ((auth.authenticatorOn || auth.faceOn) ? '<button type="button" class="btn btn-warning" id="lacReset">Reset Authenticator &amp; Face login</button>' : '')
      + '<button type="button" class="btn btn-danger" id="lacLogoutAll">Log out all devices</button>'
      + '<button type="button" class="btn btn-secondary" data-dismiss="modal">Close</button></div></div></div></div>');
    lacShowDeviceLogins(userId, loginId, logins);
    $('#lacLogoutAll').on('click', function () {
      showConfirmTheme2('Log out every login of ' + name + ' now?', function () {
        lacAction('login-activity-logout-all', { targetUserId: userId });
      });
    });
    $('#lacUnlock').on('click', function () {
      showConfirmTheme2('Let ' + name + ' enter a code again?' + (auth.newPasswordNeeded ? ' A new password is still needed before the next login.' : '') + ' The Authenticator and face login stay as they are.', function () {
        lacAction('login-activity-unlock', { targetUserId: userId });
      });
    });
    $('#lacReset').on('click', function () {
      showConfirmTheme2('Remove the Microsoft Authenticator and the face login of ' + name + '? Use this when the user lost the phone or deleted the account from the app and cannot use a recovery code. The next login will set it up again.', function () {
        lacAction('login-activity-reset-authenticator', { targetUserId: userId });
      });
    });
    $('#lac-modal').modal('show');
  });
}

// ----- Security settings -----

// The heading a setting belongs under, one of LAC_SETTING_GROUPS.
function lacSettingGroup(key) {
  for (var i = 0; i < LAC_SETTING_GROUPS.length; i++) {
    if (LAC_SETTING_GROUPS[i][0].test(key)) {
      return LAC_SETTING_GROUPS[i];
    }
  }
  return LAC_SETTING_GROUPS[LAC_SETTING_GROUPS.length - 1];
}

// A setting the page does not know yet still shows, with a readable title and the database comment as its help.
function lacSettingInfo(s) {
  return LAC_SETTINGS[s.key] || { title: lacNice(s.key), type: 'text', help: s.comments };
}

// The checkboxes of a comma separated setting: options = [[value, text]]. A saved value that is not in the list stays too.
function lacChips(key, options, savedValue) {
  var saved = savedValue ? savedValue.split(',') : [];
  var known = options.map(function (o) {
    return o[0];
  });
  saved.forEach(function (value) {
    if (known.indexOf(value) === -1) {
      options.push([value, lacNice(value)]);
    }
  });
  return '<div class="lac-chips" role="group" aria-label="' + lacEsc(lacSettingInfo({ key: key }).title) + '" data-lac-setting="' + lacEsc(key) + '" data-lac-kind="list">'
    + options.map(function (o) {
      return '<label class="lac-chip"><input type="checkbox" value="' + lacEsc(o[0]) + '"' + (saved.indexOf(o[0]) !== -1 ? ' checked' : '') + '><span>' + lacEsc(o[1]) + '</span></label>';
    }).join('') + '</div>';
}

// With ADMIN saved, the other staff roles in the value (DIRECTOR, HOD ...) say nothing more: leave them out.
function lacRolesValue(savedValue) {
  var roles = savedValue ? savedValue.split(',') : [];
  if (roles.indexOf('ADMIN') === -1) {
    return savedValue;
  }
  return LAC_ROLE_CHOICES.map(function (r) {
    return r[0];
  }).filter(function (role) {
    return roles.indexOf(role) !== -1;
  }).join(',');
}

// The control of one setting, by its type.
function lacSettingControl(s, info) {
  var key = lacEsc(s.key);
  if (info.type === 'switch') {
    return '<label class="lac-switch"><input type="checkbox" role="switch" data-lac-setting="' + key + '" data-lac-kind="switch"' + (s.value === 'Y' ? ' checked' : '') + '>'
      + '<span class="lac-slider"></span><span class="lac-switch-text">' + (s.value === 'Y' ? 'On' : 'Off') + '</span></label>';
  }
  if (info.type === 'roles') {
    return lacChips(s.key, LAC_ROLE_CHOICES.slice(), lacRolesValue(s.value));
  }
  if (info.type === 'flags') {
    return lacChips(s.key, Object.keys(LAC_FLAG_TEXT).map(function (f) {
      return [f, LAC_FLAG_TEXT[f]];
    }), s.value);
  }
  if (info.type === 'number') {
    return '<div class="lac-inline"><input type="number" class="form-control" min="' + info.min + '" max="' + info.max + '" step="' + (info.step || 1) + '" data-lac-setting="' + key + '" value="' + lacEsc(s.value) + '">'
      + '<span class="lac-unit">' + lacEsc(info.unit) + '</span></div>';
  }
  if (info.type === 'lines') {
    return '<textarea class="form-control" rows="3" spellcheck="false" autocapitalize="off" aria-label="' + lacEsc(info.title) + '" placeholder="' + lacEsc(info.placeholder) + '" data-lac-setting="' + key + '" data-lac-kind="lines">'
      + lacEsc(lacEmailsOf(s.value).join('\n')) + '</textarea>';
  }
  if (info.type === 'emails') {
    return '<textarea class="form-control" rows="4" spellcheck="false" autocapitalize="off" aria-label="' + lacEsc(info.title) + '" aria-describedby="lacSkipEmailsError" placeholder="' + lacEsc(info.placeholder) + '" data-lac-setting="' + key + '" data-lac-kind="emails">'
      + lacEsc(lacEmailsOf(s.value).join('\n')) + '</textarea><span class="lac-field-error" id="lacSkipEmailsError" role="alert"></span>';
  }
  return '<input type="' + (info.type === 'email' ? 'email' : 'text') + '" class="form-control" maxlength="200" placeholder="' + lacEsc(info.placeholder || '') + '" data-lac-setting="' + key + '" value="' + lacEsc(s.value) + '">';
}

function lacCheckSelect(roleTitle, place, savedCheck, allowedChecks) {
  return '<select class="form-control" data-lac-check="' + place + '" aria-label="' + lacEsc(roleTitle + ': ' + place + ' check') + '"' + (allowedChecks.length === 1 && allowedChecks[0] === 'NONE' ? ' disabled' : '') + '>'
    + LAC_CHECKS.map(function (check) {
      return '<option value="' + check[0] + '"' + (check[0] === savedCheck ? ' selected' : '') + (allowedChecks.indexOf(check[0]) === -1 ? ' disabled' : '') + '>' + check[1] + '</option>';
    }).join('') + '</select>';
}

// One role: its first and second check. checks: "FACE,TOTP".
function lacChecksRow(s, checks) {
  var info = lacSettingInfo(s);
  var first = checks.split(',')[0];
  var second = checks.split(',')[1];
  var everyCheck = LAC_CHECKS.map(function (check) {
    return check[0];
  });
  return '<tr data-lac-setting="' + lacEsc(s.key) + '" data-lac-kind="checks"><th scope="row"><span class="lac-stitle">' + lacEsc(info.title) + '</span><span class="lac-sub">' + lacEsc(info.help) + '</span></th>'
    + '<td data-label="First check">' + lacCheckSelect(info.title, 'first', first, everyCheck) + '</td>'
    + '<td data-label="Second check">' + lacCheckSelect(info.title, 'second', second, LAC_SECOND_CHECKS[first]) + '<span class="lac-sub">' + lacSecondCheckHint(first, second) + '</span></td>'
    + '<td data-label="At login">' + LAC_CHECKS_TEXT[checks] + '</td></tr>';
}

// A wrong value written by hand in the database: the server then asks 2FA, so the page shows that.
function lacSavedChecks(savedValue) {
  var checks = String(savedValue).replace(/\s/g, '').toUpperCase();
  return LAC_CHECKS_TEXT[checks] ? checks : 'TOTP,NONE';
}

function lacChecksTable(checkSettings) {
  return '<table class="lac-checks"><thead><tr><th scope="col">Role</th><th scope="col">First check</th><th scope="col">Second check</th><th scope="col">At login</th></tr></thead><tbody>'
    + checkSettings.map(function (s) {
      return lacChecksRow(s, lacSavedChecks(s.value));
    }).join('') + '</tbody></table>';
}

/* ---------------- Rules for chosen users ---------------- */

// "TOTP,NONE=a@x.org,b@x.org;FACE,NONE=c@x.org" -> [{ checks: 'TOTP,NONE', emails: 'a@x.org, b@x.org' }, ...]
function lacUserRulesOf(savedValue) {
  return String(savedValue || '').split(';').filter($.trim).map(function (rule) {
    var checks = rule.split('=')[0].replace(/\s/g, '').toUpperCase();
    // As on the server: wrong checks written by hand in the database ask 2FA.
    return { checks: lacIsUserRuleChecks(checks) ? checks : 'TOTP,NONE', emails: lacEmailsOf(rule.split('=')[1]).join(', ') };
  });
}

// Users who are asked nothing have their own list, so a rule always asks something.
function lacIsUserRuleChecks(checks) {
  return checks !== 'NONE,NONE' && Boolean(LAC_CHECKS_TEXT[checks]);
}

function lacUserRuleRow(rule) {
  var first = rule.checks.split(',')[0];
  var second = rule.checks.split(',')[1];
  return '<tr data-lac-user-rule>'
    + '<td data-label="First check">' + lacCheckSelect('User rule', 'first', first, ['TOTP', 'FACE']) + '</td>'
    + '<td data-label="Second check">' + lacCheckSelect('User rule', 'second', second, LAC_SECOND_CHECKS[first]) + '</td>'
    + '<td data-label="Users"><textarea class="form-control" rows="2" spellcheck="false" autocapitalize="off" aria-label="Emails of the users of this rule" aria-describedby="lacUserRulesError" placeholder="'
    + lacEsc(LAC_SETTINGS.LOGIN_CHECKS_USERS.placeholder) + '">' + lacEsc(rule.emails) + '</textarea><span class="lac-sub">' + LAC_CHECKS_TEXT[rule.checks] + '</span></td>'
    + '<td data-label=""><button type="button" class="btn btn-outline-danger btn-sm" data-lac-remove-rule>Remove</button></td></tr>';
}

function lacUserRulesHtml(s, info) {
  var rules = lacUserRulesOf(s.value);
  return '<div class="lac-rules" data-lac-setting="' + lacEsc(s.key) + '" data-lac-kind="userRules"><span class="lac-stitle">' + lacEsc(info.title) + '</span><span class="lac-sub">' + lacEsc(info.help) + '</span>'
    + '<table class="lac-checks"' + (rules.length ? '' : ' hidden') + '><thead><tr><th scope="col">First check</th><th scope="col">Second check</th><th scope="col">Users (emails)</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead><tbody>'
    + rules.map(lacUserRuleRow).join('') + '</tbody></table>'
    + '<button type="button" class="btn btn-outline-primary btn-sm" data-lac-add-rule>Add rule</button>'
    + '<span class="lac-field-error" id="lacUserRulesError" role="alert"></span></div>';
}

function lacUserRuleInRow(row) {
  return {
    checks: row.find('[data-lac-check="first"]').val() + ',' + row.find('[data-lac-check="second"]').val(),
    emails: row.find('textarea').val()
  };
}

function lacUserRulesOnPage() {
  return $('#lacSettingsForm [data-lac-user-rule]').map(function () {
    return lacUserRuleInRow($(this));
  }).get();
}

// The new rule starts with checks no other rule has: the emails of the same checks belong in one rule.
function lacAddUserRule() {
  var usedChecks = lacUserRulesOnPage().map(function (rule) {
    return rule.checks;
  });
  var freeChecks = Object.keys(LAC_CHECKS_TEXT).filter(function (checks) {
    return lacIsUserRuleChecks(checks) && usedChecks.indexOf(checks) === -1;
  });
  $('#lacUserRulesError').text(freeChecks.length ? '' : 'Every choice of checks has a rule already. Add the email to one of them.');
  if (!freeChecks.length) {
    return;
  }
  var newRow = $(lacUserRuleRow({ checks: freeChecks[0], emails: '' }));
  $('#lacSettingsForm .lac-rules .lac-checks').prop('hidden', false).find('tbody').append(newRow);
  newRow.find('select').first().trigger('focus');
}

function lacRemoveUserRule(button) {
  $(button).closest('tr').remove();
  $('#lacUserRulesError').text('');
  $('#lacSettingsForm .lac-rules .lac-checks').prop('hidden', !lacUserRulesOnPage().length);
  $('#lacSettingsForm [data-lac-add-rule]').trigger('focus');
}

// Shows what is wrong with the rules and answers false when there is something.
function lacAreUserRulesValid() {
  var skipEmails = lacEmailsOf($('#lacSettingsForm [data-lac-kind="emails"]').val());
  var ruleEmails = [];
  var usedChecks = [];
  var problem = '';
  $('#lacUserRulesError').text('');
  $('#lacSettingsForm [data-lac-user-rule]').each(function () {
    var row = $(this);
    var rule = lacUserRuleInRow(row);
    var emails = lacEmailsOf(rule.emails);
    problem = lacUserRuleProblem(rule.checks, emails, usedChecks, ruleEmails, skipEmails);
    row.find('textarea').attr('aria-invalid', problem !== '');
    if (problem) {
      $('#lacUserRulesError').text(problem);
      row.find('textarea').trigger('focus');
      return false;
    }
    usedChecks.push(rule.checks);
    ruleEmails = ruleEmails.concat(emails);
  });
  return problem === '';
}

// '' = nothing wrong. usedChecks and ruleEmails: those of the rules above this one.
function lacUserRuleProblem(checks, emails, usedChecks, ruleEmails, skipEmails) {
  var wrongEmails = lacWrongEmailsIn(emails);
  var sharedWithRule = emails.filter(function (email) {
    return ruleEmails.indexOf(email) !== -1;
  });
  var sharedWithSkipList = emails.filter(function (email) {
    return skipEmails.indexOf(email) !== -1;
  });
  if (!emails.length) {
    return 'Write at least one email in this rule, or remove the rule.';
  }
  if (wrongEmails.length) {
    return 'Not a correct email: ' + wrongEmails.join(', ');
  }
  if (usedChecks.indexOf(checks) !== -1) {
    return 'Two rules have the same checks. Put their emails in one rule.';
  }
  if (sharedWithRule.length) {
    return 'In two rules: ' + sharedWithRule.join(', ') + '. Keep each email in one rule.';
  }
  if (sharedWithSkipList.length) {
    return 'Also in the list of users who skip both checks: ' + sharedWithSkipList.join(', ') + '. Remove it from one of the two.';
  }
  return '';
}

// A first check was changed: the second one stays when the two go together, else it becomes the usual one.
function lacChecksChanged(select) {
  var row = $(select).closest('tr');
  var place = $(select).attr('data-lac-check');
  var first = row.find('[data-lac-check="first"]').val();
  var second = row.find('[data-lac-check="second"]').val();
  if (LAC_SECOND_CHECKS[first].indexOf(second) === -1 || (place === 'first' && first === 'FACE')) {
    // Choosing Face first brings the 2FA backup; "No Check" is picked on purpose in the second box.
    second = LAC_SECOND_CHECKS[first][0];
  }
  var checks = first + ',' + second;
  var newRow = $(row.is('[data-lac-user-rule]') ? lacUserRuleRow({ checks: checks, emails: row.find('textarea').val() })
    : lacChecksRow({ key: row.attr('data-lac-setting') }, checks));
  row.replaceWith(newRow);
  newRow.find('[data-lac-check="' + place + '"]').trigger('focus');
}

// "a@x.org; b@x.org" or one in each line -> ['a@x.org', 'b@x.org'], each once.
function lacEmailsOf(text) {
  var emails = [];
  String(text || '').toLowerCase().split(/[\s,;]+/).forEach(function (email) {
    if (email && emails.indexOf(email) === -1) {
      emails.push(email);
    }
  });
  return emails;
}

// The same rule as ValidatorUtil.isValidEmail on the server.
function lacWrongEmailsIn(emails) {
  return emails.filter(function (email) {
    return !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email);
  });
}

// Shows which emails are not right and answers false when there is one.
function lacAreSkipEmailsValid() {
  var field = $('#lacSettingsForm [data-lac-kind="emails"]');
  var wrongEmails = lacWrongEmailsIn(lacEmailsOf(field.val()));
  field.attr('aria-invalid', wrongEmails.length > 0);
  $('#lacSkipEmailsError').text(wrongEmails.length ? 'Not a correct email: ' + wrongEmails.join(', ') : '');
  if (wrongEmails.length) {
    field.trigger('focus');
  }
  return wrongEmails.length === 0;
}

// The settings in the order the server sends them: one box and heading each time the group changes.
function lacSettingsHtml(rows) {
  var html = '';
  var lastGroup = null;
  var checkSettings = rows.filter(function (s) {
    return lacSettingInfo(s).type === 'checks';
  });
  rows.forEach(function (s) {
    var group = lacSettingGroup(s.key);
    if (group !== lastGroup) {
      html += (lastGroup ? '</div>' : '') + '<div class="lac-sgroup"><div class="lac-shead"><h6>' + lacEsc(group[1]) + '</h6><p>' + lacEsc(group[2]) + '</p></div>';
      lastGroup = group;
    }
    var info = lacSettingInfo(s);
    if (info.type === 'checks') {
      html += s === checkSettings[0] ? lacChecksTable(checkSettings) : '';
      return;
    }
    if (info.type === 'userRules') {
      html += lacUserRulesHtml(s, info);
      return;
    }
    html += '<div class="lac-srow"><div class="lac-stext"><span class="lac-stitle">' + lacEsc(info.title) + '</span><span class="lac-sub">' + lacEsc(info.help) + '</span></div>'
      + '<div class="lac-sctl">' + lacSettingControl(s, info) + '</div></div>';
  });
  return html + '</div>';
}

// What the form holds now: { key: value }. A switch is Y / N, a list of checkboxes, the two checks of a role and the
// emails are comma separated; the user rules are "first,second=email,email;first,second=email".
function lacSettingValues() {
  var values = {};
  $('#lacSettingsForm [data-lac-setting]').each(function () {
    var field = $(this);
    var kind = field.attr('data-lac-kind');
    var value;
    if (kind === 'switch') {
      value = field.prop('checked') ? 'Y' : 'N';
    } else if (kind === 'list') {
      value = field.find('input:checked').map(function () {
        return $(this).val();
      }).get().join(',');
    } else if (kind === 'checks') {
      value = field.find('[data-lac-check="first"]').val() + ',' + field.find('[data-lac-check="second"]').val();
    } else if (kind === 'userRules') {
      value = lacUserRulesOnPage().map(function (rule) {
        return rule.checks + '=' + lacEmailsOf(rule.emails).join(',');
      }).join(';');
    } else if (kind === 'emails' || kind === 'lines') {
      value = lacEmailsOf(field.val()).join(',');
    } else {
      value = $.trim(field.val());
    }
    values[field.attr('data-lac-setting')] = value;
  });
  return values;
}

function lacSettings() {
  var seq = ++LAC.request;
  $('#lacList').html(lacMessage('fa-spinner fa-spin', 'Loading settings…'));
  getDashboardDataBasedUrlAndPayload(false, true, 'login-activity-settings', lacPayload()).then(function (res) {
    if (seq !== LAC.request || !res) {
      return;
    }
    var rows = res.data || [];
    if (!rows.length) {
      $('#lacList').html(lacMessage('fa-database', 'The security settings are not in the database yet. Run 66_1_0_AUTHENTICATION.sql first.'));
      return;
    }
    $('#lacList').html('<form id="lacSettingsForm" novalidate>' + lacSettingsHtml(rows)
      + '<div class="lac-actions"><span>Changes apply from the next login.</span><button type="submit" class="btn btn-primary">Save settings</button></div></form>');
    $('#lacSettingsForm .lac-switch input').on('change', function () {
      $(this).siblings('.lac-switch-text').text($(this).prop('checked') ? 'On' : 'Off');
    });
    $('#lacSettingsForm').on('change', '[data-lac-check]', function () {
      lacChecksChanged(this);
    });
    $('#lacSettingsForm').on('click', '[data-lac-add-rule]', lacAddUserRule);
    $('#lacSettingsForm').on('click', '[data-lac-remove-rule]', function () {
      lacRemoveUserRule(this);
    });
    $('#lacSettingsForm').on('submit', function (e) {
      e.preventDefault();
      if (!lacAreSkipEmailsValid() || !lacAreUserRulesValid()) {
        return;
      }
      getDashboardDataBasedUrlAndPayload(true, true, 'login-activity-settings-save', lacPayload({ values: lacSettingValues() })).then(function (saved) {
        if (saved) {
          // The form shows what was saved already: it is not loaded again, so the admin keeps the place on the page.
          showMessageTheme2(1, saved.message || 'Settings saved.', '', false);
        }
      });
    });
  });
}
