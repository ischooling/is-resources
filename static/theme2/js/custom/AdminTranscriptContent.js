/* ============================================================================================
   Admin — Student Transcript & Re-Enrollment (list)

   Rendered into #atxRoot of AdminStudentTranscript.jsp, which also holds the Advance Search modal.
   Data comes one page at a time from /admin-transcript-data; every filter (tab, chips, search,
   Advance Search, sort) is applied on the server, so the count and the pages are always exact.
   Entry point: renderAdminTranscript(moduleId).
   ============================================================================================ */

var ATX = {
  moduleId: 0,
  tab: 'all',                                   // all | current | past
  chips: { t: 'any', ck: 'any', r: 'any' },     // transcript | checklist | re-enrollment
  search: '',
  adv: {},                                      // Advance Search values (see atxReadAdvanceSearch)
  sortKey: 'end',
  sortDir: 'ASC',
  start: 0,
  length: 25,
  total: 0,
  request: 0,                                   // sequence number: late answers of older requests are dropped
  searchTimer: null,
  docsData: {}
};

/* Re-enrollment column, its filter chips and the Advance Payment / Reserve a Seat buttons are hidden for now
   (user, 18 Dec 2026). Set to true to bring them back; nothing else changes. */
var ATX_SHOW_REENROLL = false;

/* Onboarding Checklist (items + "Remind student / parent" / "Send again") in the Documents side panel is hidden for now
   (user, 18 Dec 2026). Set to true to bring it back; the documents list above it is unchanged. */
var ATX_SHOW_CHECKLIST = false;

var ATX_CHIPS = [
  { g: 't', label: 'Transcript', items: [['any', 'Any'], ['published', 'Published'], ['hold', 'On hold'], ['notpub', 'Not published'], ['pubhidden', 'Published · hidden from student']] },
  { g: 'ck', label: 'Checklist', items: [['any', 'Any'], ['docs', 'Documents missing'], ['docsok', 'Documents complete']] },
  { g: 'r', label: 'Re-enrollment', items: [['any', 'Any'], ['eligible', 'Eligible'], ['linksent', 'Link sent'], ['paid', 'Paid in advance'], ['reserved', 'Seat reserved']] }
].filter(function (row) { return ATX_SHOW_REENROLL || row.g !== 'r'; });

var ATX_COLUMNS = [
  { label: 'Student', sort: 'name' },
  { label: 'Academic Start – End', sort: 'end' },
  { label: 'Overall Progress' },
  { label: 'Score' },
  { label: 'Transcript', sort: 'status' },
  { label: 'Re-enrollment', className: 'atx-reenroll' },
  { label: 'Action' }
].filter(function (c) { return ATX_SHOW_REENROLL || c.className !== 'atx-reenroll'; });

var ATX_REENROLL = {
  ELIGIBLE: ['ok', 'Eligible'],
  LINK_SENT: ['warn', 'Link sent · awaiting parent'],
  PAID: ['ok', 'Advance Fee Paid'],
  RESERVED: ['ok', 'Seat Reserved'],
  NEXT_GRADE: ['ok', 'Now in next grade'],
  REPEATING: ['warn', 'Now repeating grade'],
  FINAL_GRADE: ['grey', 'Final grade'],
  NOT_YET: ['grey', 'Not yet']
};

/* ---------- entry ---------- */

function renderAdminTranscript(moduleId) {
  ATX.moduleId = moduleId || 0;
  ATX.tab = 'all';
  ATX.chips = { t: 'any', ck: 'any', r: 'any' };
  ATX.search = '';
  ATX.sortKey = 'end';
  ATX.sortDir = 'ASC';
  ATX.start = 0;
  ATX.adv = atxReadAdvanceSearch();
  if (!document.getElementById('atxStyles')) {
    $('head').append(atxStyles());
  }
  $('#atxRoot').html(atxShell());
  atxBind();
  atxLoad();
}

function atxEsc(value) {
  return $('<div>').text(value == null ? '' : value).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- shell ---------- */

function atxShell() {
  var tabs = [['all', 'All students'], ['current', 'Current'], ['past', 'Past (academic year ended)']].map(function (t) {
    return '<button type="button" role="tab" class="atx-tab' + (t[0] === ATX.tab ? ' active' : '') + '" aria-selected="'
      + (t[0] === ATX.tab) + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
  }).join('');
  var chips = ATX_CHIPS.map(function (row) {
    return '<div class="atx-frow"><span class="atx-lab">' + row.label + ':</span>' + row.items.map(function (i) {
      return '<button type="button" class="atx-chip' + (i[0] === 'any' ? ' on' : '') + '" aria-pressed="' + (i[0] === 'any')
        + '" data-g="' + row.g + '" data-v="' + i[0] + '">' + i[1] + '</button>';
    }).join('') + '</div>';
  }).join('');
  return '<div class="atx-tabs" role="tablist" aria-label="Students">' + tabs + '</div>'
    + '<div class="atx-toolbar"><div>' + chips
    + '<div class="atx-frow"><label class="atx-lab" for="atxLength">Show</label>'
    + '<select id="atxLength"><option>10</option><option selected>25</option><option>50</option></select>'
    + '<span class="atx-muted">entries</span></div></div>'
    + '<label class="atx-search">Search: <input type="search" id="atxSearch" placeholder="Name, ID or email" autocomplete="off"></label></div>'
    + '<div class="atx-active" id="atxActive"></div>'
    + '<div class="atx-scroll" id="atxScroll" role="region" aria-label="Student transcripts" tabindex="0"></div>'
    + '<div class="atx-foot"><span id="atxCount" role="status"></span>'
    + '<div class="atx-pager"><button type="button" data-page="first">First</button><button type="button" data-page="prev">Previous</button>'
    + '<button type="button" data-page="next">Next</button><button type="button" data-page="last">Last</button></div></div>';
}

function atxHead() {
  return '<thead><tr>' + ATX_COLUMNS.map(function (c) {
    if (!c.sort) {
      return '<th scope="col"' + (c.className ? ' class="' + c.className + '"' : '') + '>' + c.label + '</th>';
    }
    var sorted = ATX.sortKey === c.sort;
    return '<th scope="col" class="atx-sortable"' + (sorted ? ' aria-sort="' + (ATX.sortDir === 'DESC' ? 'descending' : 'ascending') + '"' : '')
      + '><button type="button" data-sort="' + c.sort + '">' + c.label + '<i class="atx-sorticon" aria-hidden="true"></i></button></th>';
  }).join('') + '</tr></thead>';
}

/* Shimmer rows in the real column layout, shown on every tab, chip, search, sort and page change. */
function atxSkeleton() {
  var widths = [['72%', '48%'], ['80%', '40%'], ['90%'], ['40%'], ['56%', '70%'], ['62%'], ['84%']];
  var rows = '';
  for (var i = 0; i < Math.min(ATX.length, 8); i++) {
    rows += '<tr>' + widths.map(function (w) {
      return '<td>' + w.map(function (x, j) { return '<span class="atx-sk' + (j ? ' sm' : '') + '" style="width:' + x + '"></span>'; }).join('') + '</td>';
    }).join('') + '</tr>';
  }
  return '<table class="atx-table atx-loading" aria-hidden="true">' + atxHead() + '<tbody>' + rows + '</tbody></table>';
}

/* ---------- data ---------- */

function atxPayload() {
  var a = ATX.adv || {};
  return {
    userId: USER_ID, schoolId: SCHOOL_ID, schoolUUID: SCHOOL_UUID, moduleId: ATX.moduleId,
    tab: ATX.tab, transcript: ATX.chips.t === 'any' ? (a.transcript || '') : ATX.chips.t,
    checklist: ATX.chips.ck === 'any' ? (a.checklist || '') : ATX.chips.ck, reenroll: ATX.chips.r === 'any' ? '' : ATX.chips.r,
    search: ATX.search, sessionId: a.sessionId || 0, gradeIds: a.gradeIds || [], program: a.program || '',
    rollNo: a.rollNo || '', name: a.name || '', email: a.email || '', dateType: a.dateType || 'end', dateFrom: a.dateFrom || '', dateTo: a.dateTo || '', lmsPlatformId: a.lmsPlatformId || 0,
    daysToEnd: a.daysToEnd || '', progress: a.progress || '', holdReasonId: a.holdReasonId || 0,
    docsMissing: false, sortKey: ATX.sortKey, sortDir: ATX.sortDir, start: ATX.start, length: ATX.length
  };
}

function atxLoad() {
  var request = ++ATX.request;
  $('#atxScroll').html(atxSkeleton());
  $('#atxCount').text('Loading students…');
  $.ajax({
    type: 'POST',
    contentType: APPLICATION_JSON_VALUE,
    url: getURLForHTML('dashboard', 'admin-transcript-data'),
    data: JSON.stringify(atxPayload()),
    dataType: 'json',
    global: false,
    success: function (res) {
      if (request !== ATX.request) {
        return;
      }
      if (res && res.status == '3') {
        redirectLoginPage();
        return;
      }
      if (!res || res.status != '1') {
        atxError((res && res.message) || 'The student list could not be loaded. Please try again.');
        return;
      }
      ATX.total = res.total || 0;
      atxRender(res.data || []);
    },
    error: function () {
      if (request === ATX.request) {
        atxError('The student list could not be loaded. Please check your connection and try again.');
      }
    }
  });
}

function atxError(message) {
  $('#atxScroll').html('<table class="atx-table">' + atxHead() + '<tbody><tr><td colspan="' + ATX_COLUMNS.length
    + '" class="atx-empty">' + atxEsc(message) + ' <button type="button" class="atx-btn ghost sm" id="atxRetry">Try again</button></td></tr></tbody></table>');
  $('#atxCount').text('');
}

function atxRender(rows) {
  var body = rows.length ? rows.map(atxRow).join('')
    : '<tr><td colspan="' + ATX_COLUMNS.length + '" class="atx-empty">No students match these filters.</td></tr>';
  $('#atxScroll').html('<table class="atx-table">' + atxHead() + '<tbody>' + body + '</tbody></table>');
  var from = ATX.total ? ATX.start + 1 : 0;
  var to = Math.min(ATX.start + rows.length, ATX.total);
  $('#atxCount').text('Showing ' + from + ' to ' + to + ' of ' + ATX.total + ' entries');
  var last = ATX.start + ATX.length >= ATX.total;
  $('.atx-pager [data-page="first"], .atx-pager [data-page="prev"]').prop('disabled', ATX.start === 0);
  $('.atx-pager [data-page="next"], .atx-pager [data-page="last"]').prop('disabled', last);
  atxActiveFilters();
  rows.forEach(function(r) {
    ATX.docsData[r.studentStandardId] = {
      ssId: r.studentStandardId, name: r.name, grade: r.grade,
      studentId: r.studentId, userId: r.userId,
      transcript: r.transcript || {}, docs: r.docs || [],
      checklistMissing: r.checklistMissing || [],
      appCheck: r.appCheck,
      lastRemindDate: r.lastRemindDate || null
    };
  });
}

function atxActiveFilters() {
  var labels = [];
  ATX_CHIPS.forEach(function (row) {
    var value = ATX.chips[row.g];
    if (value !== 'any') {
      row.items.forEach(function (i) { if (i[0] === value) { labels.push(i[1]); } });
    }
  });
  var a = ATX.adv || {};
  var advanced = ['gradeIds', 'program', 'rollNo', 'name', 'email', 'dateFrom', 'dateTo', 'lmsPlatformId', 'daysToEnd', 'progress', 'transcript', 'holdReasonId', 'checklist']
    .some(function (k) { return $.isArray(a[k]) ? a[k].length : !!a[k]; });
  if (advanced) {
    labels.push('Advance Search');
  }
  $('#atxActive').html((labels.length ? 'Filters: ' + labels.map(function (l) { return '<b>' + atxEsc(l) + '</b>'; }).join(' · ') : 'Showing all students')
    + (a.sessionName ? ' · session ' + atxEsc(a.sessionName) : ''));
}

/* ---------- cells ---------- */

function atxPill(kind, text) {
  return '<span class="atx-pill ' + kind + '">' + atxEsc(text) + '</span>';
}

function atxRow(r) {
  return '<tr>'
    + '<td><b>' + atxEsc(r.name) + '</b><div class="atx-small atx-muted">' + atxEsc(r.rollNo) + '<br>' + atxEsc(r.grade) + '<br>' + atxEsc(r.program) + '</div></td>'
    + '<td class="atx-num">' + atxDates(r) + '</td>'
    + '<td>' + atxProgress(r.progress) + '</td>'
    + '<td class="atx-num">' + (r.score ? atxEsc(r.score) : '<span class="atx-muted">No score yet</span>') + '</td>'
    + '<td>' + atxTranscript(r.transcript || {}) + '</td>'
    + (ATX_SHOW_REENROLL ? '<td class="atx-reenroll">' + atxReEnroll(r) + '</td>' : '')
    + '<td class="atx-acts">' + atxActions(r) + '</td>'
    + '</tr>';
}

function atxDates(r) {
  if (!r.start) {
    return '<span class="atx-muted">—</span>';
  }
  var days = r.daysToEnd;
  var line = '';
  if (days != null) {
    line = days < 0 ? '<div class="atx-small atx-amber">' + Math.abs(days) + ' days past end</div>'
      : '<div class="atx-small ' + (days <= 120 ? 'atx-amber' : 'atx-muted') + '">' + days + ' days left</div>';
  }
  return atxEsc(r.start) + ' – ' + atxEsc(r.end) + line;
}

function atxProgress(pct) {
  if (pct == null) {
    return '<span class="atx-muted">—</span>';
  }
  var width = Math.max(0, Math.min(100, pct));
  // Band colour mirrors the progress filter: >=75 high, 50-74 mid, below 50 low.
  var band = pct >= 75 ? 'atx-bar-hi' : pct >= 50 ? 'atx-bar-mid' : 'atx-bar-lo';
  return '<div class="atx-prog"><span class="atx-bar"><i class="' + band + '" style="width:' + width + '%"></i></span><b>' + pct + '%</b></div>';
}

function atxTranscript(t) {
  // Missing documents show in every state, published ones included.
  var missing = t.docsMissingList || [];
  var docsLine = t.docsMissing
    ? '<div class="atx-small atx-wrap atx-amber">Documents missing' + (missing.length ? ': ' + atxEsc(missing.join(', ')) : '') + '</div>' : '';
  if (t.status === 'PUBLISHED') {
    var dest = t.destination ? '<div class="atx-small">' + atxEsc(t.destination) + '</div>' : '';
    // Published but withheld from the student: warn pill + the hide reason (parent was notified).
    if (t.shown === false) {
      return atxPill('purple', 'Published → hidden from student') + dest
        + (t.hideReason ? '<div class="atx-small atx-muted atx-wrap">Reason: ' + atxEsc(t.hideReason) + ' · parent notified by email</div>' : '')
        + docsLine;
    }
    return atxPill('ok', 'Published') + dest + docsLine;
  }
  if (t.status === 'ON_HOLD') {
    return atxPill('warn', 'On hold') + '<div class="atx-small atx-muted atx-wrap">Reason: ' + atxEsc(t.reason || 'Not given') + '</div>';
  }
  // Missing documents are a warning only; progress below the minimum is what keeps a transcript waiting.
  var note = t.ready
    ? '<div class="atx-small atx-wrap atx-ready">' + (t.docsMissing ? '' : 'All documents in · ') + 'Progress ≥ ' + t.minProgress + '% · awaiting admin review</div>'
    : '<div class="atx-small atx-wrap">Progress below ' + t.minProgress + '%</div>';
  return atxPill('bad', 'Not published') + note + docsLine;
}

function atxReEnroll(r) {
  var state = (r.reEnroll || {}).state || 'NOT_YET';
  var lsDate = (r.reEnroll && r.reEnroll.linkSentDate) ? r.reEnroll.linkSentDate : '';
  var sentExtra = lsDate ? '<div class="atx-small atx-muted">Sent ' + atxEsc(lsDate) + '</div>' : '';
  // "Link sent (option)" is driven by the live payment records (advanceCreated / seatCreated), NOT the activity
  // log, so an admin deleting the scheduled payment from the backend resets the status to Eligible on its own.
  // Paid / moved-on states still win over a stale created flag.
  if (state !== 'PAID' && state !== 'RESERVED' && state !== 'NEXT_GRADE' && state !== 'REPEATING' && state !== 'FINAL_GRADE') {
    if (r.advanceCreated)
      return atxPill('warn', 'Link sent (Advance Payment) · awaiting parent') + sentExtra;
    if (r.seatCreated)
      return atxPill('warn', 'Link sent (Reserve a Seat) · awaiting parent') + sentExtra;
    // Stale LINK_SENT with no live payment record (admin deleted the scheduled payment, or a legacy generic
    // link) is not a real advance/seat link any more -> fall back to Eligible (rule 7 reset).
    if (state === 'LINK_SENT') state = 'ELIGIBLE';
  }
  var def = ATX_REENROLL[state] || ATX_REENROLL.NOT_YET;
  var gradeName = (r.reEnroll || {}).gradeName;
  if (state === 'NEXT_GRADE' && gradeName) {
    def = [def[0], 'Now in ' + gradeName];
  } else if (state === 'REPEATING' && gradeName) {
    def = [def[0], 'Now Repeating ' + gradeName];
  }
  var extra = '';
  if (state === 'ELIGIBLE' && r.daysToEnd != null) {
    extra = '<div class="atx-small atx-muted">' + r.daysToEnd + ' days left</div>';
  }
  return atxPill(def[0], def[1]) + extra;
}

/* View profile, next-grade payment buttons, and the Documents slide-out rail.
   Advance Payment / Reserve a Seat show only while the transcript is not published and the student has not
   already paid or moved on; once it is published, re-enrollment is done from the dashboard. */
function atxActions(r) {
  var state = (r.reEnroll || {}).state;
  var published = (r.transcript || {}).status === 'PUBLISHED';
  var isG12 = r.grade12 === true;
  var ids = ' data-ssid="' + r.studentStandardId + '" data-name="' + atxEsc(r.name) + '"';
  var advBtn = '<button type="button" class="atx-btn sm green" data-pay="ADVANCE"' + ids + '>Advance Payment</button> ';
  var seatBtn = '<button type="button" class="atx-btn sm ghost" data-pay="BAE"' + ids + '>Reserve a Seat</button> ';
  var pay = '';
  // No re-enrollment options once the transcript is published, for a past row, or for Grade 12 (graduating).
  if (ATX_SHOW_REENROLL && !published && !r.past && !isG12) {
    // Driven by the live payment records: Advance Payment link sent -> only Advance Payment; Reserve a Seat link
    // sent -> only Reserve a Seat; nothing sent -> both. Once one is PAID/RESERVED or the student moved on, none.
    // Deleting the scheduled payment from the backend clears the flag, so both options come back.
    if (state === 'PAID' || state === 'RESERVED' || state === 'NEXT_GRADE' || state === 'REPEATING') {
      pay = '';
    } else if (r.advanceCreated) {
      pay = advBtn;
    } else if (r.seatCreated) {
      pay = seatBtn;
    } else if (r.eligible) {
      pay = advBtn + seatBtn;
    }
  }
  return '<div class="atx-action-grid">'
    + '<button type="button" class="atx-btn sm ghost" data-docs="' + r.studentStandardId + '">Documents</button>'
    + '<button type="button" class="atx-btn sm" data-profile="' + atxEsc(r.profilePayload) + '" data-ssid="' + r.studentStandardId + '">View profile</button>'
    + pay
    + '</div>';
}

/* ---------- events ---------- */

function atxBind() {
  var root = $('#atxRoot');
  root.off('.atx');
  root.on('click.atx', '.atx-tab', function () {
    ATX.tab = $(this).data('tab');
    $('.atx-tab').removeClass('active').attr('aria-selected', 'false');
    $(this).addClass('active').attr('aria-selected', 'true');
    ATX.start = 0;
    atxLoad();
  });
  root.on('click.atx', '.atx-chip', function () {
    var group = $(this).data('g');
    $('.atx-chip[data-g="' + group + '"]').removeClass('on').attr('aria-pressed', 'false');
    $(this).addClass('on').attr('aria-pressed', 'true');
    ATX.chips[group] = String($(this).data('v'));
    ATX.start = 0;
    atxLoad();
  });
  root.on('input.atx', '#atxSearch', function () {
    var value = $.trim(this.value);
    clearTimeout(ATX.searchTimer);
    ATX.searchTimer = setTimeout(function () {
      if (value !== ATX.search) {
        ATX.search = value;
        ATX.start = 0;
        atxLoad();
      }
    }, 350);
  });
  root.on('change.atx', '#atxLength', function () {
    ATX.length = parseInt(this.value, 10) || 25;
    ATX.start = 0;
    atxLoad();
  });
  root.on('click.atx', '.atx-pager button', function () {
    var page = $(this).data('page');
    var lastStart = Math.max(0, Math.floor((ATX.total - 1) / ATX.length) * ATX.length);
    ATX.start = page === 'first' ? 0 : page === 'prev' ? Math.max(0, ATX.start - ATX.length)
      : page === 'next' ? Math.min(lastStart, ATX.start + ATX.length) : lastStart;
    atxLoad();
  });
  root.on('click.atx', 'th.atx-sortable button', function () {
    var key = $(this).data('sort');
    ATX.sortDir = (ATX.sortKey === key && ATX.sortDir === 'ASC') ? 'DESC' : 'ASC';
    ATX.sortKey = key;
    ATX.start = 0;
    atxLoad();
  });
  root.on('click.atx', '#atxRetry', atxLoad);
  root.on('click.atx', '[data-profile]', function () {
    // Opens the existing student Profile page; store context for profile sections 11 & 12.
    var ssId = parseInt($(this).data('ssid'), 10) || 0;
    window._atxProfileCtx = Object.assign({ ssId: ssId }, ATX.docsData[ssId] || {});
    if (typeof callSchoolInneraction === 'function') {
      callSchoolInneraction('profile-view', $(this).attr('data-profile'), '', String(ATX.moduleId));
    }
  });
  root.on('click.atx', '[data-pay]', function () {
    var button = $(this);
    var type = button.attr('data-pay') === 'BAE' ? 'BAE' : 'ADVANCE';
    var label = type === 'BAE' ? 'Reserve a Seat' : 'Advance Payment';
    var failed = function (message) {
      showMessageTheme2(0, message, '', true);
      button.prop('disabled', false).removeAttr('aria-busy').text(label);
    };
    showConfirmTheme2('Create the ' + label + ' for the next grade of ' + button.attr('data-name')
      + ' and email the payment link to the parent and student?', function () {
      button.prop('disabled', true).attr('aria-busy', 'true').html('<i class="fa fa-spinner fa-spin" aria-hidden="true"></i> Sending…');
      $.ajax({
        type: 'POST', contentType: APPLICATION_JSON_VALUE, dataType: 'json', global: false,
        url: getURLForHTML('dashboard', 'admin-transcript-create-advance-payment'),
        data: JSON.stringify({ userId: USER_ID, schoolId: SCHOOL_ID, studentStandardId: parseInt(button.attr('data-ssid'), 10), type: type }),
        success: function (res) {
          if (res && res.status == '3') {
            redirectLoginPage();
            return;
          }
          if (res && res.status == '1') {
            showMessageTheme2(1, res.message || (label + ' link sent to parent and student.'), '', false);
            // Stays disabled until the list is reloaded, so one click cannot send the same link twice.
            button.removeAttr('aria-busy').text(res.state === 'ALREADY_PAID' ? (res.buttonLabel || 'Already paid') : 'Link sent');
            // Sending one option's link removes the other button (mutual exclusion); an ALREADY_PAID result
            // (one payment already paid) removes it too, leaving only View after the list reloads.
            if (res.state === 'SENT' || res.state === 'ALREADY_PAID') {
              button.siblings('[data-pay="' + (type === 'BAE' ? 'ADVANCE' : 'BAE') + '"]').remove();
            }
          } else {
            failed((res && res.message) || (label + ' could not be created for this student. Please try again.'));
          }
        },
        error: function () {
          failed(label + ' could not be created. Please check your connection and try again.');
        }
      });
    }, { title: label, confirmLabel: 'Yes, send' });
  });
  root.on('click.atx', '[data-docs]', function () {
    var ssId = parseInt($(this).data('docs'), 10);
    if (ssId > 0) { atxOpenDocs(ssId); }
  });
  $('#atxRailClose, #atxScrim').off('click.atxRail').on('click.atxRail', atxCloseDocs);
  $(document).off('keydown.atxRail').on('keydown.atxRail', function (e) {
    if (e.key === 'Escape' && $('#atxDocsRail').hasClass('open')) {
      atxCloseDocs();
    }
  });
}

/* ---------- Advance Search (the modal lives in AdminStudentTranscript.jsp) ---------- */

function atxReadAdvanceSearch() {
  var form = $('#atxAdvanceForm');
  if (!form.length) {
    return {};
  }
  var value = function (id) { return $.trim(form.find('#' + id).val() || ''); };
  var session = form.find('#atxSession');
  var grades = (form.find('#atxGrade').val() || []).map(function (g) { return parseInt(g, 10); }).filter(function (g) { return g > 0; });
  var checklist = value('atxChecklist');
  return {
    sessionId: parseInt(session.val(), 10) || 0,
    sessionName: (parseInt(session.val(), 10) || 0) ? $.trim(session.find('option:selected').text()) : '',
    gradeIds: grades, program: value('atxProgram'), rollNo: value('atxRollNo'), name: value('atxName'), email: value('atxEmail'),
    dateType: value('atxDateType') || 'end', dateFrom: value('atxDateFrom'), dateTo: value('atxDateTo'),
    lmsPlatformId: parseInt(value('atxLmsPlatform'), 10) || 0, daysToEnd: value('atxDaysToEnd'), progress: value('atxProgress'),
    transcript: value('atxTranscriptStatus'), holdReasonId: parseInt(value('atxHoldReason'), 10) || 0,
    checklist: checklist, sortKey: value('atxSortBy') || 'end', sortDir: value('atxSortDir') || 'ASC'
  };
}

function atxApplyAdvanceSearch() {
  ATX.adv = atxReadAdvanceSearch();
  ATX.sortDir = ATX.adv.sortDir;
  ATX.sortKey = ATX.adv.sortKey;
  ATX.start = Math.max(0, parseInt($('#atxStartPosition').val(), 10) || 0);
  var records = parseInt($('#atxRecords').val(), 10) || 25;
  ATX.length = Math.max(1, Math.min(1000, records));
  // Keep the "Show" dropdown in step with a custom record count (add the option if it isn't 10/25/50).
  var $len = $('#atxLength');
  if ($len.length) {
    if (!$len.find('option').filter(function () { return this.value === String(ATX.length); }).length) {
      $len.append('<option>' + ATX.length + '</option>');
    }
    $len.val(String(ATX.length));
  }
  // The Transcript chip row is the quick form of the same filter: a status chosen here takes over.
  if (ATX.adv.transcript) {
    ATX.chips.t = 'any';
    $('.atx-chip[data-g="t"]').removeClass('on').attr('aria-pressed', 'false');
    $('.atx-chip[data-g="t"][data-v="any"]').addClass('on').attr('aria-pressed', 'true');
  }
  $('#atxAdvanceSearch').modal('hide');
  atxLoad();
}

function atxResetAdvanceSearch() {
  var form = $('#atxAdvanceForm');
  form.find('input[type="text"], input[type="date"]').val('');
  form.find('#atxStartPosition').val('0');
  form.find('#atxRecords').val('25');
  form.find('select').each(function () {
    var select = $(this);
    select.val(select.prop('multiple') ? [] : (select.data('default') !== undefined ? String(select.data('default')) : select.find('option:first').val())).trigger('change');
  });
  if (typeof refreshCustomFieldState === 'function') {
    refreshCustomFieldState(form);
  }
}

/* ---------- styles (theme tokens: --pc primary, --sc success, --wc warning, --dc danger) ---------- */

function atxStyles() {
  return '<style id="atxStyles">'
    + '#atxRoot{font-size:14px;color:#212529}'
    + '.atx-tabs{display:flex;gap:4px;margin-bottom:16px;flex-wrap:wrap}'
    + '.atx-tab{padding:10px 18px;border-radius:8px;border:0;background:transparent;font:inherit;font-size:15px;color:#444;cursor:pointer}'
    + '.atx-tab.active{background:var(--pc,#0d6efd);color:#fff;font-weight:600}'
    + '.atx-toolbar{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;flex-wrap:wrap;gap:10px}'
    + '.atx-frow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}'
    + '.atx-lab{color:#6c757d;min-inline-size:104px;margin:0}'
    + '.atx-chip{padding:5px 12px;border-radius:20px;border:1px solid #dee2e6;background:#fff;font:inherit;font-size:13px;cursor:pointer;color:#344054}'
    + '.atx-chip.on{background:var(--plc,#e7f0ff);border-color:var(--pc,#0d6efd);color:var(--pc,#0b5ed7);font-weight:600}'
    + '.atx-toolbar select,.atx-search input{font:inherit;padding:6px 10px;border:1px solid #dee2e6;border-radius:6px;background:#fff}'
    + '.atx-search{margin:0}'
    + '.atx-active{font-size:12.5px;color:#6c757d;margin-bottom:10px}.atx-active b{color:var(--pc,#0b5ed7)}'
    + '.atx-scroll{overflow-x:auto;max-inline-size:100%}'
    + '.atx-table{inline-size:100%;border-collapse:collapse;border:1px solid var(--pc,#0d6efd)}'
    + '.atx-table thead th{background:var(--pc,#0d6efd);color:#fff;font-weight:600;text-align:start;padding:10px 12px;font-size:13.5px;border-inline-end:1px solid rgba(255,255,255,.35);white-space:nowrap}'
    + '.atx-table thead th:has(> button){padding:0}'
    + '.atx-table thead th button{display:flex;align-items:center;justify-content:space-between;gap:8px;inline-size:100%;min-block-size:24px;padding:10px 12px;border:0;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer;text-align:start}'
    + '.atx-sorticon::before{content:"↕";opacity:.55}'
    + 'th[aria-sort="ascending"] .atx-sorticon::before{content:"↑";opacity:1}'
    + 'th[aria-sort="descending"] .atx-sorticon::before{content:"↓";opacity:1}'
    + '.atx-table tbody td{padding:9px 12px;border:1px solid #cfd8ea;vertical-align:middle}'
    + '.atx-table tbody tr:nth-child(even){background:#f4f7fd}'
    + '.atx-num{font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.atx-small{font-size:12.5px}.atx-muted{color:#6c757d}.atx-amber{color:var(--wc,#c47a00);font-weight:600}'
    + '.atx-wrap{white-space:normal;max-inline-size:230px;margin-block-start:4px}.atx-ready{color:var(--sc,#198754);font-weight:600}'
    + '.atx-prog{display:flex;align-items:center;gap:8px}'
    + '.atx-bar{inline-size:100px;block-size:12px;border-radius:6px;background:#dde3ee;overflow:hidden;flex:none}'
    + '.atx-bar i{display:block;block-size:100%;background:var(--pc,#0d6efd)}'
    + '.atx-bar i.atx-bar-hi{background:#1f9d57}.atx-bar i.atx-bar-mid{background:var(--wc,#c47a00)}.atx-bar i.atx-bar-lo{background:#d63333}'
    + '.atx-pill{display:inline-block;padding:3px 9px;border-radius:12px;font-size:12px;font-weight:600;white-space:nowrap}'
    + '.atx-pill.ok{background:#e4f5ec;color:var(--sc,#198754)}.atx-pill.warn{background:#fff6e5;color:var(--wc,#c47a00)}'
    + '.atx-pill.bad{background:#fdecec;color:var(--dc,#d63333)}.atx-pill.grey{background:#eceff3;color:#555}'
    + '.atx-pill.purple{background:#efe7fb;color:#6f42c1}'
    + '.atx-table th.atx-reenroll{inline-size:150px}'
    + '.atx-reenroll .atx-pill{box-sizing:border-box;max-inline-size:150px;white-space:normal;overflow-wrap:anywhere}'
    + '.atx-acts{white-space:nowrap}'
    + '.atx-action-grid{display:inline-grid;grid-template-columns:repeat(2,max-content);gap:6px}'
    + '.atx-btn{display:inline-block;padding:6px 12px;border-radius:6px;border:1px solid var(--pc,#0d6efd);background:var(--pc,#0d6efd);color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}'
    + '.atx-btn.sm{padding:3px 9px;font-size:12px}.atx-btn.ghost{background:#fff;color:var(--pc,#0d6efd)}'
    + '.atx-btn.green{background:var(--sc,#198754);border-color:var(--sc,#198754)}'
    + '.atx-btn.atx-more{min-inline-size:28px}.atx-btn.atx-more::after{display:none}'
    + '.atx-btn:disabled{opacity:.5;cursor:not-allowed}'
    + '.atx-btn:focus-visible,.atx-tab:focus-visible,.atx-chip:focus-visible,.atx-table thead th button:focus-visible,.atx-pager button:focus-visible{outline:3px solid #9ec3ff;outline-offset:2px}'
    + '.atx-empty{text-align:center;padding:26px 12px !important;color:#6c757d}'
    + '.atx-foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:#444;flex-wrap:wrap;gap:8px}'
    + '.atx-pager button{font:inherit;padding:7px 12px;border:1px solid #dee2e6;background:#fff;color:var(--pc,#0d6efd);cursor:pointer}'
    + '.atx-pager button:disabled{color:#adb5bd;cursor:not-allowed}'
    + '.atx-sk{display:block;block-size:12px;border-radius:6px;margin:4px 0;background:linear-gradient(90deg,#e9edf3 25%,#f5f7fa 37%,#e9edf3 63%);background-size:400% 100%;animation:atxShimmer 1.3s ease infinite}'
    + '.atx-sk.sm{block-size:9px}'
    + '@keyframes atxShimmer{0%{background-position:100% 0}100%{background-position:0 0}}'
    + '@media (prefers-reduced-motion:reduce){.atx-sk{animation:none}}'
    + '.atx-scrim{display:none;position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:1000}'
    + '.atx-scrim.open{display:block}'
    + '.atx-rail{position:fixed;top:0;right:0;bottom:0;width:560px;max-width:100vw;background:#fff;z-index:1001;transform:translateX(110%);transition:transform .22s cubic-bezier(.4,0,.2,1);display:flex;flex-direction:column;border-left:1px solid #dee2e6;box-shadow:-4px 0 20px rgba(0,0,0,.12)}'
    + '.atx-rail.open{transform:none}'
    + '.atx-rail-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 20px 12px;border-bottom:1px solid #dee2e6;background:#f8f9fa}'
    + '.atx-rail-hd>span{font-weight:600;font-size:16px;color:#212529}'
    + '.atx-rail-close{border:none;background:none;font-size:24px;line-height:1;cursor:pointer;color:#6c757d;padding:0 2px}'
    + '.atx-rail-close:hover{color:#212529}'
    + '.atx-rail-sub{padding:4px 20px 8px;background:#f8f9fa;border-bottom:1px solid #dee2e6;font-size:13px;color:#6c757d}'
    + '.atx-rail-body{flex:1;overflow-y:auto;padding:16px 20px}'
    + '.atx-gsec{border:1px solid #dee2e6;border-radius:8px;margin:0 0 16px;overflow:hidden}'
    + '.atx-gh{margin:0;padding:9px 14px;background:var(--plc,#e7f0ff);color:#212529;font-size:14px;font-weight:700}'
    + '.atx-gh span{font-weight:400;font-size:12.5px;color:#6c757d}'
    + '.atx-doc{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.25fr) auto;gap:10px;align-items:center;padding:10px 14px;border-top:1px solid #f0f2f7}'
    + '.atx-dn{font-weight:600;font-size:13.5px;color:#212529;overflow-wrap:anywhere}'
    + '.atx-ds{font-size:12.5px;color:#6c757d;margin-block-start:3px;overflow-wrap:anywhere}'
    + '.atx-ctl{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}'
    + '.atx-vis{display:inline-flex;align-items:center;gap:6px;margin:0;font-size:12.5px;color:#444;cursor:pointer}'
    + 'a.atx-btn{text-decoration:none}a.atx-btn:hover{color:#fff}a.atx-btn.ghost:hover{color:var(--pc,#0d6efd)}'
    + '.atx-rail h3{font-size:14px;font-weight:700;color:#212529;margin:4px 0 6px}'
    + '@media (max-width:480px){.atx-doc{grid-template-columns:minmax(0,1fr)}.atx-ctl{justify-content:flex-start}}'
    + '.atx-toggle{position:relative;display:inline-block;width:40px;height:22px;flex:none}'
    + '.atx-toggle input{opacity:0;width:0;height:0;position:absolute}'
    + '.atx-toggle-slider{position:absolute;inset:0;background:#ccc;border-radius:22px;transition:.3s;cursor:pointer}'
    + '.atx-toggle-slider::before{content:"";position:absolute;width:16px;height:16px;left:3px;bottom:3px;background:#fff;border-radius:50%;transition:.3s}'
    + '.atx-toggle input:checked+.atx-toggle-slider{background:var(--sc,#198754)}'
    + '.atx-toggle input:checked+.atx-toggle-slider::before{transform:translateX(18px)}'
    + '.atx-toggle input:disabled+.atx-toggle-slider{opacity:.5;cursor:not-allowed}'
    + '.atx-toggle input:focus-visible+.atx-toggle-slider{outline:3px solid #1b4fa8;outline-offset:2px}'
    + '@media (prefers-reduced-motion:reduce){.atx-rail,.atx-toggle-slider,.atx-toggle-slider::before{transition:none}#atxRoot .fa-spin,.atx-rail .fa-spin{animation-duration:6s}}'
    + '.atx-ck-row{display:flex;align-items:center;gap:8px;padding:7px 0;font-size:13.5px}'
    + '.atx-ck-ok{color:var(--sc,#198754)}.atx-ck-miss{color:var(--dc,#d63333)}'
    + '</style>';
}

/* ---------- Documents rail (one section per grade, newest first) ---------- */

var ATX_CHECKLIST = ['Age Proof', 'Parent Passport', 'Last academic proof', 'Phone verified', 'Email verified', 'App installed'];

function atxCloseDocs() {
  $('#atxDocsRail').removeClass('open').attr('hidden', true);
  $('#atxScrim').removeClass('open');
  if (ATX.railOpener) {
    $(ATX.railOpener).trigger('focus');
    ATX.railOpener = null;
  }
}

function atxDocView(url, label, kind) {
  var text = label || 'View';
  return url && /^(https?:\/\/|\/)/i.test(url)
    ? '<a class="atx-btn sm' + (kind ? ' ' + kind : '') + '" href="' + atxEsc(url) + '" target="_blank" rel="noopener">' + text + '</a>'
    : '<button type="button" class="atx-btn sm" disabled>' + text + '</button>';
}

function atxDocRow(name, status, controls) {
  return '<div class="atx-doc"><div class="atx-dn">' + atxEsc(name) + '</div><div>' + status + '</div><div class="atx-ctl">' + controls + '</div></div>';
}

function atxDocNote(text, cls) {
  return text ? '<div class="atx-ds' + (cls ? ' ' + cls : '') + '">' + atxEsc(text) + '</div>' : '';
}

function atxDocGrade(g) {
  var grade = g.grade || '';
  var published = g.status === 'PUBLISHED';
  var after = atxPill('grey', 'After transcript is published');
  var rows = [];
  if (published) {
    var toggleId = 'atxShown' + g.studentStandardId;
    // Published but withheld from the student: warn pill + the hide reason instead of plain "Available".
    var hidden = !g.shown;
    var pubStatus = hidden
      ? atxPill('purple', 'Published → hidden from student') + (g.hideReason ? atxDocNote(g.hideReason + ' · parent notified') : '')
      : atxPill('ok', 'Available') + atxDocNote(g.publishDate ? 'Published ' + g.publishDate : '');
    rows.push(atxDocRow('Transcript – ' + grade + (g.improved ? ' (New)' : ''),
      pubStatus,
      '<label class="atx-vis" for="' + toggleId + '">Show to student'
        + '<span class="atx-toggle"><input type="checkbox" switch role="switch" aria-label="Show Transcript – ' + atxEsc(grade) + ' to student" id="' + toggleId + '" data-shown="' + g.studentStandardId + '"'
        + (g.shown ? ' checked' : '') + '><span class="atx-toggle-slider"></span></span></label>'
        + atxDocView(g.transcriptUrl)));
  } else {
    var onHold = g.status === 'ON_HOLD';
    var status = onHold
      ? atxPill('warn', 'On hold') + atxDocNote('Reason: ' + (g.reason || 'Not given'))
      : atxPill('bad', 'Not published') + atxDocNote(g.why)
        + (g.ready ? atxDocNote('Ready to publish · awaiting admin review', 'atx-ready') : '');
    // The transcript page is where marks are entered, the transcript is published or the hold is released.
    var review = !g.reviewUrl ? '' : (onHold || g.ready)
      ? atxDocView(g.reviewUrl, 'Review', 'green') : atxDocView(g.reviewUrl, 'Open transcript', 'ghost');
    rows.push(atxDocRow('Transcript – ' + grade, status, review));
  }
  if (g.grade12) {
    rows.push(atxDocRow('Diploma – ' + grade, published ? atxPill('ok', 'Available') : after, atxDocView(published ? g.diplomaUrl : '')));
  }
  rows.push(atxDocRow('Academic Verification – ' + grade, published ? atxPill('ok', 'Available') : after, atxDocView(published ? g.verificationUrl : '')));
  return '<section class="atx-gsec"><h3 class="atx-gh">' + atxEsc(grade) + ' <span>' + (g.current ? 'current' : 'completed') + '</span></h3>'
    + rows.join('') + '</section>';
}

function atxOpenDocs(ssId) {
  var d = ATX.docsData[ssId] || {};
  var rail = $('#atxDocsRail');
  var body = $('#atxRailBody');
  $('#atxRailTitle').text('Documents | ' + (d.name || ''));
  $('#atxRailSub').text('Grade-wise transcript, diploma and academic verification.');

  var grades = d.docs || [];
  var html = grades.length ? grades.map(atxDocGrade).join('')
    : '<p class="atx-muted small">No documents are available for this student yet.</p>';

  if (ATX_SHOW_CHECKLIST) {
    var missing = d.checklistMissing || [];
    // Drop "App installed" for this student when the SETTINGS flag is off (true/absent = unchanged).
    var checklist = (d.appCheck === false)
      ? ATX_CHECKLIST.filter(function (item) { return item !== 'App installed'; })
      : ATX_CHECKLIST;
    html += '<h3>Onboarding Checklist</h3>';
    checklist.forEach(function (item) {
      var ok = missing.indexOf(item) === -1;
      html += '<div class="atx-ck-row">'
        + '<i class="fa ' + (ok ? 'fa-check-circle atx-ck-ok' : 'fa-times-circle atx-ck-miss') + '" aria-hidden="true"></i>'
        + '<span>' + atxEsc(item) + (d.proofOptional && item === 'Last academic proof' ? ' (optional)' : '') + '<span class="sr-only"> ' + (ok ? '(complete)' : '(missing)') + '</span></span></div>';
    });
    // Emails the student + parent the list of still-pending profile items (same reminder as the teacher dashboard).
    var _lastRemind = d.lastRemindDate || null;
    html += '<div class="atx-remind-wrap" style="margin-top:12px">'
      + '<button type="button" class="atx-btn sm" id="atxRemindBtn" data-remind="' + ssId + '">'
      + (_lastRemind ? 'Send again' : 'Remind student / parent') + '</button>'
      + (_lastRemind
          ? ' <span class="text-muted" style="font-size:.8rem;">Last sent: ' + atxEsc(_lastRemind) + '</span>'
          : '')
      + '</div>';
  }
  body.html(html);

  ATX.railOpener = document.activeElement;
  $('#atxScrim').addClass('open');
  rail.removeAttr('hidden').addClass('open');
  $('#atxRailClose').trigger('focus');

  body.off('change.atxRail').on('change.atxRail', '[data-shown]', function () {
    var chk = $(this);
    var gradeSsId = parseInt(chk.attr('data-shown'), 10);
    var nowShown = chk.prop('checked');
    var revert = function (message) {
      chk.prop('disabled', false).prop('checked', !nowShown);
      showMessageTheme2(0, message, '', true);
    };
    chk.prop('disabled', true);
    $.ajax({
      type: 'POST', contentType: APPLICATION_JSON_VALUE, dataType: 'json', global: false,
      url: getURLForHTML('dashboard', 'admin-transcript-toggle-visibility'),
      data: JSON.stringify({ userId: USER_ID, schoolId: SCHOOL_ID, studentStandardId: gradeSsId, shown: nowShown }),
      success: function (res) {
        if (res && res.status == '3') {
          redirectLoginPage();
          return;
        }
        if (!res || res.status != '1') {
          revert((res && res.message) || 'The transcript visibility could not be changed. Please try again.');
          return;
        }
        chk.prop('disabled', false);
        grades.forEach(function (g) { if (g.studentStandardId === gradeSsId) { g.shown = nowShown; } });
        if (ATX.docsData[gradeSsId]) { ATX.docsData[gradeSsId].transcript.shown = nowShown; }
      },
      error: function () {
        revert('The transcript visibility could not be changed. Please check your connection and try again.');
      }
    });
  });

  body.off('click.atxRemind').on('click.atxRemind', '#atxRemindBtn', function () {
    var btn = $(this);
    btn.prop('disabled', true).text('Sending...');
    $.ajax({
      type: 'POST', contentType: APPLICATION_JSON_VALUE, dataType: 'json', global: false,
      url: getURLForHTML('dashboard', 'admin-transcript-remind'),
      data: JSON.stringify({ studentStandardId: ssId, userId: USER_ID, schoolId: SCHOOL_ID }),
      success: function (res) {
        if (res && res.status == '3') {
          redirectLoginPage();
          return;
        }
        if (res && res.status == '1') {
          var _now = new Date();
          var _sentDate = _now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
          var _sentFull = _now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
          btn.text('Send again');
          btn.siblings('span.text-muted').remove();
          btn.after(' <span class="text-muted" style="font-size:.8rem;">Last sent: ' + _sentFull + '</span>');
          if (ATX.docsData[ssId]) { ATX.docsData[ssId].lastRemindDate = _sentFull; }
          showMessageTheme2(1, (res && res.message) || 'Reminder sent to the student and parent.', '', false);
          return;
        }
        // Throttled or nothing pending: re-enable so the admin can read the message and retry later.
        btn.prop('disabled', false).text('Remind student / parent');
        showMessageTheme2(0, (res && res.message) || 'The reminder could not be sent. Please try again.', '', true);
      },
      error: function () {
        btn.prop('disabled', false).text('Remind student / parent');
        showMessageTheme2(0, 'The reminder could not be sent. Please check your connection and try again.', '', true);
      }
    });
  });
}
