/* Dashboard right-rail web notices — all roles. */

window.WEB_NOTIFICATION_STATE = window.WEB_NOTIFICATION_STATE || {
  enabled: true,
  globalEnabled: true,
  effectiveEnabled: true,
  loaded: false
};

function noticeWebApiUrl(suffix) {
  if (typeof getURLForNotice === "function") {
    return getURLForNotice(suffix);
  }
  return BASE_URL + API_VERSION + "notice/" + suffix;
}

function initWebNoticeDashboard() {
  _watchBrowserPermission();
  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("web-notification/preference/get"),
    data: JSON.stringify({}),
    dataType: "json",
    complete: function () {
      if (typeof checkNoticeInbox === "function") {
        checkNoticeInbox();
      }
    },
    success: function (pref) {
      applyWebNoticePreference(pref);
      if (WEB_NOTIFICATION_STATE.effectiveEnabled && typeof registerWebFcmTokenIfEnabled === "function") {
        registerWebFcmTokenIfEnabled();
      } else if (!WEB_NOTIFICATION_STATE.effectiveEnabled && typeof unregisterWebFcmToken === "function") {
        unregisterWebFcmToken(); /* turned off elsewhere, or left on by who used this browser before */
      }
      _askIfWebNoticesOff();
    }
  });
}

function loadWebNoticePanel() {
  var host = document.getElementById("webNoticePanelRoot");
  if (!host || host.dataset.loaded === "true") {
    refreshWebNoticeList();
    return;
  }
  host.innerHTML = typeof webNoticePanelShellHtml === "function" ? webNoticePanelShellHtml() : "";
  host.dataset.loaded = "true";
  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("web-notification/preference/get"),
    data: JSON.stringify({}),
    dataType: "json",
    success: function (pref) {
      applyWebNoticePreference(pref);
      refreshWebNoticeList();
    },
    error: function () {
      refreshWebNoticeList();
    }
  });
}

function applyWebNoticePreference(pref) {
  if (!pref) return;
  WEB_NOTIFICATION_STATE.enabled = pref.enabled !== "N";
  WEB_NOTIFICATION_STATE.globalEnabled = pref.globalEnabled !== false && pref.globalEnabled !== "N";
  WEB_NOTIFICATION_STATE.effectiveEnabled = WEB_NOTIFICATION_STATE.globalEnabled && WEB_NOTIFICATION_STATE.enabled;
  if (pref.effectiveEnabled === false || pref.effectiveEnabled === "N") {
    WEB_NOTIFICATION_STATE.effectiveEnabled = false;
  }
  _applyBellState(WEB_NOTIFICATION_STATE.effectiveEnabled);
  /* Legacy: keep toggle/banner in sync if the panel HTML is still on page */
  var toggle = document.getElementById("webNoticeEnabledToggle");
  if (toggle) {
    toggle.checked = WEB_NOTIFICATION_STATE.enabled && WEB_NOTIFICATION_STATE.globalEnabled;
    toggle.disabled = !WEB_NOTIFICATION_STATE.globalEnabled;
  }
  var banner = document.getElementById("webNoticeDisabledBanner");
  var hint = document.getElementById("webNoticePrefHint");
  if (!WEB_NOTIFICATION_STATE.globalEnabled) {
    if (hint) hint.textContent = "Web notices are turned off for your school.";
    if (banner) banner.style.display = "block";
  } else if (!WEB_NOTIFICATION_STATE.enabled) {
    if (banner) banner.style.display = "block";
  } else if (banner) {
    banner.style.display = "none";
  }
}

function onWebNoticeToggleChange(el) {
  var enabled = el.checked ? "Y" : "N";
  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("web-notification/preference/save"),
    data: JSON.stringify({ enabled: enabled }),
    dataType: "json",
    success: function (pref) {
      applyWebNoticePreference(pref);
      refreshWebNoticeList();
      if (typeof toast === "function") {
        toast(WEB_NOTIFICATION_STATE.effectiveEnabled ? "Web notifications enabled" : "Web notifications disabled", "ok");
      }
      if (WEB_NOTIFICATION_STATE.effectiveEnabled && typeof registerWebFcmTokenIfEnabled === "function") {
        registerWebFcmTokenIfEnabled();
      } else if (!WEB_NOTIFICATION_STATE.effectiveEnabled && typeof unregisterWebFcmToken === "function") {
        unregisterWebFcmToken();
      }
    },
    error: function () {
      if (typeof toast === "function") toast("Could not save preference.", "err");
      el.checked = !el.checked;
    }
  });
}

function refreshWebNoticeList() {
  var listHost = document.getElementById("webNoticeListHost");
  if (!listHost) return;
  _resetIsNoticeState();
  if (!WEB_NOTIFICATION_STATE.effectiveEnabled) {
    listHost.innerHTML = webNoticeListHtml([], false);
    var wrapOff = document.getElementById("webNoticeViewAllWrap");
    if (wrapOff) wrapOff.style.display = "none";
    _hideIsNoticeSection();
    return;
  }
  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("my-notices/pending"),
    data: JSON.stringify({}),
    dataType: "json",
    success: function (rows) {
      listHost.innerHTML = webNoticeListHtml(rows || [], true);
      var wrap = document.getElementById("webNoticeViewAllWrap");
      if (wrap) wrap.style.display = rows && rows.length ? "block" : "none";
    },
    error: function () {
      listHost.innerHTML = '<div class="text-danger small py-3 text-center">Could not load notices.</div>';
    }
  });
  _loadIsNotifications();
}

var _isNoticeState = { loading: false, hasMore: true, beforeId: null };

function _resetIsNoticeState() {
  _isNoticeState.loading = false;
  _isNoticeState.hasMore = true;
  _isNoticeState.beforeId = null;
}

function _loadIsNotifications(append) {
  if (_isNoticeState.loading || (!append && !_isNoticeState.hasMore === false)) { /* noop */ }
  if (_isNoticeState.loading) return;
  if (append && !_isNoticeState.hasMore) return;
  _isNoticeState.loading = true;
  var spinner = document.getElementById("webIsNoticeSpinner");
  if (spinner) spinner.style.display = "block";

  var payload = { limit: 10 };
  if (append && _isNoticeState.beforeId) payload.beforeId = _isNoticeState.beforeId;

  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("web-notification/is-feed"),
    data: JSON.stringify(payload),
    dataType: "json",
    success: function (resp) {
      var items = (resp && Array.isArray(resp.items)) ? resp.items : [];
      var host = document.getElementById("webIsNoticeListHost");
      var itemsEl = document.getElementById("webIsNoticeItems");
      if (!host || !itemsEl) return;

      if (!append && !items.length) { host.style.display = "none"; return; }

      var html = items.map(function (n) {
        return typeof webIsNoticeItemHtml === "function" ? webIsNoticeItemHtml(n) : "";
      }).join("");

      if (append) {
        itemsEl.insertAdjacentHTML("beforeend", html);
      } else {
        itemsEl.innerHTML = html;
        host.style.display = "block";
      }

      _isNoticeState.hasMore = items.length >= 10;
      if (items.length) {
        _isNoticeState.beforeId = items[items.length - 1].id;
      }
    },
    error: function () {
      if (!append) _hideIsNoticeSection();
    },
    complete: function () {
      _isNoticeState.loading = false;
      var sp = document.getElementById("webIsNoticeSpinner");
      if (sp) sp.style.display = "none";
    }
  });
}

function onIsNoticeScroll(el) {
  if (!el) return;
  var nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 60;
  if (nearBottom) _loadIsNotifications(true);
}

function _hideIsNoticeSection() {
  var host = document.getElementById("webIsNoticeListHost");
  if (host) host.style.display = "none";
}

function markIsNoticeSeenInPanel(el) {
  var notifId = el && el.dataset ? el.dataset.isNotifId : null;
  if (!notifId) return;
  /* visual update: remove blue bg + dot */
  el.style.background = "#fff";
  el.setAttribute("onmouseenter", "this.style.background='#f9fafb'");
  el.setAttribute("onmouseleave", "this.style.background='#fff'");
  var dot = el.querySelector("span[style*='border-radius:50%'][style*='background:#0070f3']");
  if (dot) { dot.style.background = "transparent"; }
  $.ajax({
    type: "POST",
    contentType: typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json",
    url: noticeWebApiUrl("web-notification/is-seen"),
    data: JSON.stringify({ notificationId: notifId }),
    dataType: "json"
  });
}

window.markIsNoticeSeenInPanel = markIsNoticeSeenInPanel;
window.onIsNoticeScroll = onIsNoticeScroll;

function openMyNoticesFromWebPanel() {
  if (typeof openRightSideBar === "function") {
    openRightSideBar("notice_side_wrapper");
  }
  if (typeof _goToMyNotices === "function") {
    _goToMyNotices();
  } else if (typeof callDashboardPageSchool === "function") {
    var moduleId = typeof MODULE_ID !== "undefined" ? MODULE_ID : "";
    callDashboardPageSchool(moduleId, "my-notices");
  }
}

function openMyNoticeFromWebPanel(btn) {
  var id = btn && btn.dataset ? btn.dataset.noticeId : null;
  if (!id) return;
  if (typeof openMyNotice === "function") {
    openMyNotice({ dataset: { id: id } });
    return;
  }
  if (typeof loadScript === "function") {
    loadScript([{
      role: "",
      fileName: ["noticeConstants.js", "noticeUtils.js", "noticeModal.js", "noticeCommon.js", "myNoticesContent.js", "myNotices.js"]
    }]).then(function () {
      if (typeof openMyNotice === "function") {
        openMyNotice({ dataset: { id: id } });
      } else {
        openMyNoticesFromWebPanel();
      }
    });
    return;
  }
  openMyNoticesFromWebPanel();
}

/* Font Awesome 4.7 has no ringing bell, so that one is drawn here. */
var BELL_RINGING = '<svg viewBox="0 0 24 24" width="1.35em" height="1.35em" fill="currentColor" aria-hidden="true" style="vertical-align:middle">'
  + '<path d="M7.58 4.08 6.15 2.65C3.75 4.48 2.17 7.3 2.03 10.5h2c.15-2.65 1.51-4.97 3.55-6.42zm12.39 6.42h2c-.15-3.2-1.73-6.02-4.12-7.85l-1.42 1.43'
  + 'c2.02 1.45 3.39 3.77 3.54 6.42zM18 11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2v-5z'
  + 'm-6 11c.14 0 .27-.01.4-.04.65-.14 1.18-.58 1.44-1.18.1-.24.15-.5.15-.78h-4c.01 1.1.9 2 2.01 2z"/></svg>';
var BELL_OFF = '<i class="fa fa-bell-slash" aria-hidden="true"></i>';
var BELL_OFF_COLOR = "#dc3545";

/* "granted", "denied" or "default" (not asked yet); a browser without notifications counts as granted, there is nothing to ask. */
function _browserPermission() {
  return window.Notification ? Notification.permission : "granted";
}

function _blockedByBrowser() {
  return _browserPermission() === "denied";
}

function _webNoticesOn() {
  return WEB_NOTIFICATION_STATE.effectiveEnabled && _browserPermission() === "granted";
}

var _seenPermission = _browserPermission();

/* The bell follows the browser's permission, whoever changed it: the person in the browser's settings, or a click here. */
function _onBrowserPermission() {
  if (_browserPermission() === _seenPermission) return;
  _seenPermission = _browserPermission();
  _applyBellState(WEB_NOTIFICATION_STATE.effectiveEnabled);
  if (!WEB_NOTIFICATION_STATE.effectiveEnabled || _seenPermission === "default") return;
  if (_seenPermission === "granted" || !$("#webNoticeAsk").length) _showBellMessage(); /* the open bubble says "blocked" itself */
  if (_seenPermission === "granted" && typeof registerWebFcmTokenIfEnabled === "function") registerWebFcmTokenIfEnabled();
}

function _watchBrowserPermission() {
  if (!navigator.permissions) return;
  navigator.permissions.query({ name: "notifications" }).then(function (status) {
    status.onchange = _onBrowserPermission;
  }).catch(function () { /* this browser cannot report the notification permission */ });
}

function toggleWebNoticePref(btn) {
  if (_webNoticesOn()) {
    _rememberAsked(); /* they just chose this */
    _saveWebNoticePref(false, btn);
  } else {
    _turnOnWebNotices(btn);
  }
}

function _turnOnWebNotices(btn) {
  if (!WEB_NOTIFICATION_STATE.globalEnabled) {
    _showBellMessage();
    return;
  }
  /* First the browser, as some ask only straight from a click. Without its yes the saved setting (shared by all the person's
     browsers) is left alone. */
  var before = _browserPermission();
  Promise.resolve(window.Notification && Notification.requestPermission()).then(function () {
    _onBrowserPermission();
    if (before === "denied" && _blockedByBrowser()) _showBellMessage();
    if (_browserPermission() === "granted" && !WEB_NOTIFICATION_STATE.effectiveEnabled) _saveWebNoticePref(true, btn);
  });
}

function _saveWebNoticePref(enabled, btn) {
  btn.disabled = true;
  var ct = typeof APPLICATION_JSON_VALUE !== "undefined" ? APPLICATION_JSON_VALUE : "application/json";
  $.ajax({
    type: "POST", contentType: ct,
    url: noticeWebApiUrl("web-notification/preference/save"),
    data: JSON.stringify({ enabled: enabled ? "Y" : "N" }),
    dataType: "json",
    success: function (pref) {
      applyWebNoticePreference(pref);
      if (WEB_NOTIFICATION_STATE.effectiveEnabled && typeof registerWebFcmTokenIfEnabled === "function") {
        registerWebFcmTokenIfEnabled();
      } else if (!WEB_NOTIFICATION_STATE.effectiveEnabled && typeof unregisterWebFcmToken === "function") {
        unregisterWebFcmToken();
      }
      _showBellMessage();
    },
    error: function () {
      _bellToast('<i class="fa fa-exclamation-circle" aria-hidden="true"></i>', "#dc3545", "Could not save", "Your notification setting was not changed. Please try again.");
    },
    complete: function () {
      btn.disabled = false;
    }
  });
}

/* "Turn on notifications": once per login (logging out clears sessionStorage) while they are off and the person can change that. */
var ASKED_KEY = "webNoticeAsked";

function _wasAsked() {
  try {
    return window._webNoticeAsked || sessionStorage.getItem(ASKED_KEY) === String(USER_ID);
  } catch (e) {
    return false;
  }
}

function _rememberAsked() {
  window._webNoticeAsked = true; /* also when the browser's storage is blocked */
  try {
    sessionStorage.setItem(ASKED_KEY, String(USER_ID));
  } catch (e) { /* kept above, until the page is reloaded */ }
}

function _askIfWebNoticesOff() {
  if (!document.getElementById("webNoticeBtn")) return; /* a page without the bell */
  clearTimeout(window._webNoticeAskTimer);
  /* The page's own popups get four seconds to open first; after that this one waits until none is open. */
  window._webNoticeAskTimer = setTimeout(function look() {
    if (_webNoticesOn() || !WEB_NOTIFICATION_STATE.globalEnabled || !window.isSecureContext || _wasAsked()) return;
    if ($(".modal:visible, [role=dialog]:visible, [role=alertdialog]:visible").length) {
      window._webNoticeAskTimer = setTimeout(look, 1000);
      return;
    }
    _openWebNoticeAsk();
  }, 4000);
}

/* A small bubble at the bell: it covers and blocks nothing, and stays until it is answered. */
function _openWebNoticeAsk() {
  $('<div id="webNoticeAsk" role="region" aria-labelledby="webNoticeAskTitle">').css({
    position: "fixed", zIndex: 998, /* under the rail's side panels (999) and the modals */
    boxSizing: "border-box", width: "290px", maxWidth: "calc(100vw - 80px)", padding: "14px", background: "#fff", color: "#212529",
    border: "1px solid #dee2e6", borderRadius: "12px", boxShadow: "0 10px 30px rgba(10,16,34,.2)"
  }).appendTo("body");
  _fillWebNoticeAsk();
  $(window).off("resize.webNoticeAsk").on("resize.webNoticeAsk", _placeWebNoticeAsk);
}

function _closeWebNoticeAsk() {
  _rememberAsked();
  $("#webNoticeAsk").remove();
  $(window).off("resize.webNoticeAsk");
}

/* Left of the bell, its arrow at the bell's middle. */
function _placeWebNoticeAsk() {
  var bell = document.getElementById("webNoticeBtn");
  if (!bell) return;
  var at = bell.getBoundingClientRect();
  $("#webNoticeAsk").css({ top: Math.max(8, at.top + at.height / 2 - 26), right: window.innerWidth - at.left + 14 });
}

/* Again whenever the browser's permission changes while it is open: blocked needs the browser's own settings, not a button. */
function _fillWebNoticeAsk() {
  var blocked = _blockedByBrowser();
  var button = ' type="button" style="padding:6px 14px;font-size:13px;line-height:1.4" ';
  $("#webNoticeAsk").html(
    '<span aria-hidden="true" style="position:absolute;right:-7px;top:20px;width:12px;height:12px;background:#fff;border:solid #dee2e6;border-width:1px 1px 0 0;transform:rotate(45deg)"></span>'
    + '<div id="webNoticeAskTitle" style="font-size:14px;font-weight:700">' + (blocked ? "Notifications are blocked" : "Turn on notifications") + '</div>'
    + '<div style="margin-top:4px;font-size:13px;line-height:1.4;color:#5c636a">'
    + (blocked
      ? "To get class and school updates, click the icon next to this page's address and allow Notifications."
      : "Get class and school updates as soon as they are sent.") + '</div>'
    + '<div style="display:flex;justify-content:flex-end;gap:6px;margin-top:10px">'
    + '<button' + button + 'class="btn btn-light" onclick="_closeWebNoticeAsk()">' + (blocked ? "Got it" : "Not now") + '</button>'
    + (blocked ? "" : '<button' + button + 'class="btn btn-primary" onclick="_turnOnWebNotices(this)">Allow</button>') + '</div>'
  );
  _placeWebNoticeAsk();
}

function _showBellMessage() {
  if (!WEB_NOTIFICATION_STATE.globalEnabled) {
    _bellToast(BELL_OFF, BELL_OFF_COLOR, "Notifications are off", "Your school has turned off web notifications.");
  } else if (_blockedByBrowser()) {
    _bellToast(BELL_OFF, BELL_OFF_COLOR, "Notifications are off", "Blocked. Allow them in your browser settings.");
  } else if (!WEB_NOTIFICATION_STATE.effectiveEnabled) {
    _bellToast(BELL_OFF, BELL_OFF_COLOR, "Notifications are off", "You can still read them in your Inbox.");
  } else {
    _bellToast(BELL_RINGING, "#198754", "Notifications are on", "New notifications will pop up in this browser.");
  }
}

/* One small card in the top right corner; a new one replaces the last. */
function _bellToast(iconHtml, color, title, text) {
  clearTimeout(window._bellToastTimer);
  $("#webNoticeToast").remove();
  $('<div id="webNoticeToast" role="status">').css({
    position: "fixed", top: "16px", right: "16px", zIndex: 99999,
    display: "flex", alignItems: "center", gap: "12px", width: "max-content", maxWidth: "min(380px, calc(100vw - 32px))",
    padding: "12px 18px", background: "#fff", color: "#212529", borderRadius: "10px",
    borderLeft: "4px solid " + color, boxShadow: "0 8px 28px rgba(0,0,0,.18)"
  }).append(
    $("<span>").html(iconHtml).css({ color: color, fontSize: "20px" }),
    $("<div>").append(
      $("<div>").css({ fontWeight: 600, fontSize: "14px" }).text(title),
      $("<div>").css({ fontSize: "13px", color: "#5c636a" }).text(text)
    )
  ).appendTo("body");
  window._bellToastTimer = setTimeout(function () {
    $("#webNoticeToast").fadeOut(200, function () { $(this).remove(); });
  }, 4000);
}

function _applyBellState(enabled) {
  enabled = enabled && _browserPermission() === "granted";
  if (enabled) {
    if ($("#webNoticeAsk").length) _closeWebNoticeAsk();
  } else {
    _fillWebNoticeAsk();
  }
  var btn = document.getElementById("webNoticeBtn");
  if (btn) {
    /* The theme sets .btn-primary colours with !important. */
    ["background-color", "border-color"].forEach(function (prop) {
      btn.style.setProperty(prop, enabled ? "" : BELL_OFF_COLOR, "important");
    });
    btn.innerHTML = enabled ? BELL_RINGING : BELL_OFF;
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
  }
}

window.toggleWebNoticePref = toggleWebNoticePref;
window._turnOnWebNotices = _turnOnWebNotices;
window._closeWebNoticeAsk = _closeWebNoticeAsk;
window.initWebNoticeDashboard = initWebNoticeDashboard;
window.loadWebNoticePanel = loadWebNoticePanel;
