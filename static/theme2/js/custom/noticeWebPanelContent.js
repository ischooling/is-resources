/* HTML for the dashboard right-rail web notifications panel (all roles). */

function webNoticePanelShellHtml() {
  return (
    '<div class="web-notice-panel p-3">' +
      '<div class="web-notice-panel__header d-flex align-items-center mb-3">' +
        '<div class="web-notice-panel__icon mr-3" aria-hidden="true">&#128276;</div>' +
        '<div class="flex-grow-1">' +
          '<h5 class="mb-0 font-weight-bold">Web notifications</h5>' +
          '<p class="text-muted small mb-0">Alerts and updates on this dashboard</p>' +
        '</div>' +
      '</div>' +
      '<div class="web-notice-panel__pref card border-0 shadow-sm mb-3">' +
        '<div class="card-body py-3">' +
          '<div class="d-flex justify-content-between align-items-center">' +
            '<div class="pr-3">' +
              '<div class="font-weight-bold">Web notifications</div>' +
              '<div class="text-muted small" id="webNoticePrefHint">Show alerts and unread counts on this dashboard</div>' +
            '</div>' +
            '<div class="web-notice-panel__switch-wrap flex-shrink-0">' +
              '<div class="custom-control custom-switch custom-switch-lg web-notice-panel__switch mb-0">' +
                '<input type="checkbox" class="custom-control-input" id="webNoticeEnabledToggle" checked ' +
                  'onchange="onWebNoticeToggleChange(this)" aria-labelledby="webNoticeEnabledToggleLabel" />' +
                '<label class="custom-control-label" id="webNoticeEnabledToggleLabel" for="webNoticeEnabledToggle">' +
                  '<span class="sr-only">Enable web notifications</span></label>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="alert alert-light border small mb-0 mt-3 py-2" id="webNoticeDisabledBanner" style="display:none;">' +
            '&#128683; Web notifications are off. You can still open this panel anytime; turn the switch on to see pop-ups and badge counts again.' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="webIsNoticeListHost" style="display:none;">' +
        '<div style="font-size:0.68rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#8a8f9e;margin:4px 0 8px;">Notifications</div>' +
        '<div id="webIsNoticeItems" style="max-height:420px;overflow-y:auto;border-radius:10px;border:1px solid #eef0f4;" onscroll="onIsNoticeScroll(this)"></div>' +
        '<div id="webIsNoticeSpinner" style="display:none;text-align:center;padding:8px 0;"><span style="color:#8a8f9e;font-size:0.78rem;">Loading…</span></div>' +
      '</div>' +
      '<div id="webNoticeListHost">' +
        '<div class="text-muted small py-4 text-center">Loading…</div>' +
      '</div>' +
      '<div class="text-center mt-3" id="webNoticeViewAllWrap" style="display:none;">' +
        '<button type="button" class="btn btn-outline-primary btn-sm" onclick="openMyNoticesFromWebPanel()">View all</button>' +
      '</div>' +
    '</div>'
  );
}

function _esc(str) {
  return String(str || "").replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

function _stripHtml(html) {
  if (!html) return "";
  var d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent || d.innerText || "").replace(/\s+/g, " ").trim();
}

function _fmtDate(val) {
  if (!val) return "";
  try {
    var d = new Date(val);
    if (isNaN(d)) return "";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " +
           d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  } catch (e) { return ""; }
}

function webIsNoticeItemHtml(item) {
  var unread = !item.seen;
  var title = _esc(item.title || "(no heading)");
  var preview = _esc(_stripHtml(item.body).substring(0, 130));
  if (preview.length === 130) preview += "…";
  var date = _esc(_fmtDate(item.createdAt || item.singaporeDate));
  var notifId = _esc(item.notificationId || item.id);
  var bg = unread ? "background:#f0f5ff;" : "background:#fff;";
  var dot = unread
    ? '<span style="flex-shrink:0;width:8px;height:8px;border-radius:50%;background:#0070f3;margin-top:5px;"></span>'
    : '<span style="flex-shrink:0;width:8px;height:8px;"></span>';
  return (
    '<div data-is-notif-id="' + notifId + '" onclick="markIsNoticeSeenInPanel(this)" ' +
      'style="display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-bottom:1px solid #eef0f4;cursor:pointer;transition:background .15s;' + bg + '"' +
      ' onmouseenter="this.style.background=\'' + (unread ? "#e6eeff" : "#f9fafb") + '\'" ' +
      ' onmouseleave="this.style.background=\'' + (unread ? "#f0f5ff" : "#fff") + '\'">' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-size:.82rem;font-weight:600;color:#1a1d23;line-height:1.3;margin-bottom:3px;word-break:break-word;">' + title + '</div>' +
        (preview ? '<div style="font-size:.76rem;color:#6b7280;line-height:1.4;margin-bottom:5px;word-break:break-word;">' + preview + '</div>' : '') +
        (date ? '<div style="font-size:.7rem;color:#9ca3af;">' + date + '</div>' : '') +
      '</div>' +
      dot +
    '</div>'
  );
}

function webNoticeListHtml(notices, enabled) {
  if (!enabled) {
    return '<div class="text-muted small text-center py-3">Enable web notifications above to see unread items here.</div>';
  }
  if (!notices || !notices.length) {
    return '<div class="text-center py-4">' +
      '<div class="text-muted mb-1">&#10003; You&apos;re all caught up</div>' +
      '<div class="text-muted small">No unread notifications right now.</div>' +
    '</div>';
  }
  return notices.slice(0, 8).map(function (n) {
    var title = (n.heading || "(no heading)").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
    var meta = (n.typeName || "") + (n.createdDate ? " · " + n.createdDate.replace("T", " ").substring(0, 16) : "");
    return (
      '<div class="web-notice-panel__item d-flex align-items-start border-bottom py-2">' +
        '<div class="flex-grow-1 pr-2">' +
          '<div class="font-weight-bold small">' + title + '</div>' +
          '<div class="text-muted" style="font-size:0.75rem;">' + meta + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-sm btn-outline-primary flex-shrink-0" data-notice-id="' + n.id + '" ' +
          'onclick="openMyNoticeFromWebPanel(this)">View</button>' +
      '</div>'
    );
  }).join("");
}
