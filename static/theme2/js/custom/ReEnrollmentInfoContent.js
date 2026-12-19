/* ReEnrollmentInfoContent.js — Teacher Re-Enrollment page (Stage 3)
   Entry point: renderTeacherReEnrollmentInfo()
   Matches the design mockup re-enrollment-student-info.html (9-col Current / 8-col Past table).
   Endpoints used (all POST via getDashboardDataBasedUrlAndPayload):
     reenrollment-info-counts   → { counts, facets }
     reenrollment-info-data     → { data: [...rows] }
     reenrollment-info-detail   → { detail: {...} }
     reenrollment-info-send-link / -remind / -remind-all / -share-transcript  → action wrappers
*/

/* ========================================================================
   STATE
   ======================================================================== */
var _reiTab       = 'current';     // 'current' | 'past'
var _reiProgram   = '';            // '' = All
var _reiChecklist = '';            // '' = Any
var _reiReEnroll  = '';            // '' = Any; else eligible|linksent|paid|reserved (current tab only, filtered client-side)
var _reiLastRows  = [];            // last loaded rows, so a Re-enrollment chip re-filters without a re-fetch
var _reiAppCheck  = true;          // SETTINGS flag from counts response: show the "App installed" checklist item everywhere (default true when absent)
var _reiDt        = null;          // DataTable instance
var _reiPayload   = function() { return { userId: USER_ID }; };

/* ========================================================================
   ENTRY POINT
   ======================================================================== */
function renderTeacherReEnrollmentInfo() {
  // The right-rail navigation may dismiss an offcanvas/modal without running Bootstrap's
  // cleanup, leaving overflow:hidden on <body>. Clear it defensively on every entry.
  $('#rei-modal-wrap').remove();
  $('body').removeClass('modal-open overflow-hidden').css({ overflow: '', paddingRight: '' });

  if ($("#rei-styles").length === 0) {
    $('head').append(_reiStyles());
  }
  _reiTab       = 'current';
  _reiProgram   = '';
  _reiChecklist = '';
  _reiReEnroll  = '';
  $('#dashboardContentInHTML').html(_reiShell());
  _reiLoadCounts();   // loads the table too, after the App-installed flag is known (no first-paint flash)
  _reiBindEvents();
}

/* ========================================================================
   COUNTS + FACETS
   ======================================================================== */
function _reiLoadCounts() {
  var payload = _reiPayload();
  getDashboardDataBasedUrlAndPayload(false, true, 'reenrollment-info-counts', payload)
    .then(function(res) {
      if (res) {
        _reiAppCheck = (res.appCheck !== false);   // top-level flag; default true when absent
        var counts = res.counts || {};
        _reiRenderTabs(counts);
        _reiRenderChips(counts.facets);   // facets are nested under counts
      }
      // Load the table ONLY after the App-installed flag is known, so the "App installed" checklist
      // item never flashes on the first paint when the SETTINGS flag is off.
      _reiLoadData();
    });
}

function _reiRenderTabs(counts) {
  counts = counts || {};
  $('#rei-tab-current').text('Current students (' + (counts.current || 0) + ')');
  $('#rei-tab-past').text('Past students (' + (counts.past || 0) + ')');
}

function _reiRenderChips(facets) {
  facets = facets || {};
  var src = (_reiTab === 'current') ? (facets.current || {}) : (facets.past || {});
  var progs = src.program   || {};
  var chk   = src.checklist || {};

  var progOrder = ['All', 'One-to-One', 'Group', 'Self Study', 'Self Study Plus', 'Flexy', 'Dual Diploma'];
  var $prog = $('#rei-prog-chips').empty();
  progOrder.forEach(function(p) {
    var key    = (p === 'All') ? '' : p;
    var cnt    = (p === 'All') ? (progs.all || 0) : (progs[p] || 0);
    // Only show a program chip that has students; keep "All" always as the reset option.
    if (p !== 'All' && cnt <= 0) return;
    var active = (_reiProgram === key) ? ' on' : '';
    $prog.append('<button type="button" class="rei-chip' + active + '" data-prog="' + _esc(key) + '">'
      + _esc(p) + ' <span class="rei-chip-cnt">' + cnt + '</span></button>');
  });

  var chkOrder = [
    {key: '',            label: 'Any'},
    {key: 'complete',    label: 'Complete'},
    {key: 'docs',        label: 'Documents missing'},
    {key: 'phone',       label: 'Phone not verified'},
    {key: 'email',       label: 'Email not verified'},
    {key: 'app',         label: 'App not installed'}
  ];
  if (!_reiAppCheck) {                                      // hide the App chip when the flag is off
    chkOrder = chkOrder.filter(function(c){ return c.key !== 'app'; });
  }
  var $chk = $('#rei-chk-chips').empty();
  chkOrder.forEach(function(c) {
    var cnt    = (c.key === '') ? (chk.any || 0) : (chk[c.key] || 0);
    // Only show a checklist chip that has students; keep "Any" always as the reset option.
    if (c.key !== '' && cnt <= 0) return;
    var active = (_reiChecklist === c.key) ? ' on' : '';
    $chk.append('<button type="button" class="rei-chip' + active + '" data-chk="' + _esc(c.key) + '">'
      + _esc(c.label) + ' <span class="rei-chip-cnt">' + cnt + '</span></button>');
  });
}

/* Re-enrollment state of one row, mirroring the pill in _reiReEnrollCell (current tab only). */
function _reiReEnrollKey(r) {
  if (r.standardId === 7)                 return 'other';   // Grade 12 final grade — no re-enroll state
  if (r.reEnrollState === 'PAID')         return 'paid';
  if (r.reEnrollState === 'RESERVED')     return 'reserved';
  if (r.advanceCreated || r.seatCreated)  return 'linksent';
  if (r.eligible)                         return 'eligible';
  return 'other';   // not-yet — counts toward Any only
}

/* Re-enrollment filter chips, counted from the loaded (program/checklist-filtered) rows. Hidden on the Past tab. */
function _reiRenderReEnrollChips(rows) {
  if (_reiTab === 'past') { $('#rei-reenroll-row').hide(); return; }
  $('#rei-reenroll-row').show();
  var c = { eligible: 0, linksent: 0, paid: 0, reserved: 0 };
  rows.forEach(function(r) { var k = _reiReEnrollKey(r); if (c[k] != null) c[k]++; });
  var order = [
    { key: '',         label: 'Any',             cnt: rows.length },
    { key: 'eligible', label: 'Eligible',        cnt: c.eligible },
    { key: 'linksent', label: 'Link Sent',       cnt: c.linksent },
    { key: 'paid',     label: 'Paid in Advance', cnt: c.paid },
    { key: 'reserved', label: 'Seat Reserved',   cnt: c.reserved }
  ];
  var $r = $('#rei-reenroll-chips').empty();
  order.forEach(function(o) {
    if (o.key !== '' && o.cnt <= 0) return;   // keep Any always; hide zero-count states
    var active = (_reiReEnroll === o.key) ? ' on' : '';
    $r.append('<button type="button" class="rei-chip' + active + '" data-reenroll="' + _esc(o.key) + '">'
      + _esc(o.label) + ' <span class="rei-chip-cnt">' + o.cnt + '</span></button>');
  });
}

/* ========================================================================
   DATA TABLE
   ======================================================================== */
function _reiLoadData() {
  var payload    = _reiPayload();
  payload.tab       = _reiTab;
  payload.program   = _reiProgram;
  payload.checklist = _reiChecklist;

  if (_reiDt) { try { _reiDt.destroy(); } catch(e){} _reiDt = null; }
  $('#rei-table-container').html(_reiSkeleton());

  // globalflag=false: show our in-table skeleton instead of the global "Please wait" overlay.
  getDashboardDataBasedUrlAndPayload(false, true, 'reenrollment-info-data', payload)
    .then(function(res) {
      var rows = (res && res.data) ? res.data : [];
      _reiRenderTable(rows);
    });
}

/* Shimmer skeleton shown while a tab/filter loads — mirrors the merged column layout. */
function _reiSkeleton() {
  var past = (_reiTab === 'past');
  var cols = past
    ? ['Student Details', 'Progress', 'Transcript', 'Action']
    : ['Student Details', 'Progress', 'Document Checklist', 'Re-enrollment Eligibility', 'Action'];
  var thead = '<thead><tr>' + cols.map(function(c){ return '<th>' + _esc(c) + '</th>'; }).join('') + '</tr></thead>';
  var body = '';
  for (var i = 0; i < 8; i++) {
    var tds = cols.map(function(c, j) {
      if (j === 0) {
        return '<td><span class="rei-sk" style="width:70%"></span><span class="rei-sk sm" style="width:45%"></span></td>';
      }
      if (j === 1) {
        return '<td><span class="rei-sk" style="width:60%"></span><span class="rei-sk sm" style="width:80%"></span></td>';
      }
      if (c === 'Action') {
        return '<td><span class="rei-sk pill" style="width:52px"></span></td>';
      }
      return '<td><span class="rei-sk pill" style="width:72px"></span></td>';
    }).join('');
    body += '<tr>' + tds + '</tr>';
  }
  return '<table class="rei-table w-100 rei-skeleton" aria-hidden="true">' + thead + '<tbody>' + body + '</tbody></table>';
}

function _reiRenderTable(rows) {
  if (_reiDt) { try { _reiDt.destroy(); } catch(e){} _reiDt = null; }
  var past = (_reiTab === 'past');

  // Re-enrollment filter (current tab only): counts from the loaded rows, then filter client-side.
  _reiLastRows = rows;
  _reiRenderReEnrollChips(rows);
  if (!past && _reiReEnroll) {
    rows = rows.filter(function(r) { return _reiReEnrollKey(r) === _reiReEnroll; });
  }

  var cols = past
    ? ['Student Details', 'Progress', 'Transcript', 'Action']
    : ['Student Details', 'Progress', 'Document Checklist', 'Re-enrollment Eligibility', 'Action'];

  var thead = '<thead><tr>' + cols.map(function(c){ return '<th>' + _esc(c) + '</th>'; }).join('') + '</tr></thead>';

  var body = rows.map(function(r) {
    var cells = [];
    cells.push('<td class="rei-stack">' + _reiStudentMergedCell(r) + '</td>');
    cells.push('<td class="rei-stack">' + _reiAcademicsCell(r) + '</td>');
    if (past) {
      cells.push('<td>' + _reiTranscriptCell(r) + '</td>');
    } else {
      cells.push('<td>' + _reiChecklistCell(r) + '</td>');
      cells.push('<td>' + _reiReEnrollCell(r) + '</td>');
    }
    cells.push('<td class="rei-actions">' + _reiActionCell(r) + '</td>');
    return '<tr>' + cells.join('') + '</tr>';
  }).join('');

  var html = '<table id="rei-datatable" class="rei-table w-100">' + thead + '<tbody>' + body + '</tbody></table>';
  $('#rei-table-container').html(html);

  if ($.fn.DataTable) {
    var actionCol = past ? 3 : 4;
    _reiDt = $('#rei-datatable').DataTable({
      paging:    true,
      pageLength: 25,
      lengthMenu: [10, 25, 50],
      searching: true,
      ordering:  true,
      info:      true,
      autoWidth: false,
      columnDefs: [{ orderable: false, targets: [0, 1, actionCol] }],
      language:  {
        emptyTable: 'No students found for the selected filters.',
        search: 'Search:',
        searchPlaceholder: 'Name or ID'
      }
    });
  }
}

/* ========================================================================
   CELL BUILDERS
   ======================================================================== */
function _reiBar(pct) {
  var p = (pct == null) ? 0 : Math.max(0, Math.min(100, Math.round(pct)));
  return '<span class="rei-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100">'
       + '<i style="width:' + p + '%"></i></span>';
}

function _reiPacePill(pace) {
  if (pace === 'AHEAD')    return '<span class="rei-pill ok">Ahead</span>';
  if (pace === 'ON_TRACK') return '<span class="rei-pill ok">On track</span>';
  if (pace === 'BEHIND')   return '<span class="rei-pill warn">Behind</span>';
  return '';
}

function _reiStudentCell(r) {
  var meta = [r.rollNo, r.grade, r.program].filter(function(x){ return x; }).map(_esc).join(' · ');
  if (r.batch) meta += ' · ' + _esc(r.batch);
  return '<b>' + _esc(r.name || '') + '</b><div class="rei-sub-muted">' + meta + '</div>';
}

function _reiAssignedCell(r) {
  var courses = r.assigned || [];
  if (!courses.length) return '<div class="rei-sub">All Courses</div>';
  return courses.map(function(c){ return '<div class="rei-sub">' + _esc(c.course || '') + '</div>'; }).join('');
}

function _reiCourseProgCell(r) {
  var courses = r.assigned || [];
  if (!courses.length) {
    var op = r.overallProgress;
    return '<div class="rei-sub"><div class="rei-prog">' + _reiBar(op) + '<b>' + (op != null ? Math.round(op) + '%' : '—') + '</b></div></div>';
  }
  return courses.map(function(c){
    var p = c.gradableProgress;
    return '<div class="rei-sub"><div class="rei-prog">' + _reiBar(p) + '<b>' + (p != null ? p + '%' : '—') + '</b></div>'
         + _reiPacePill(c.pace) + '</div>';
  }).join('');
}

function _reiOverallProgCell(r) {
  var p = r.overallProgress;
  return '<div class="rei-prog">' + _reiBar(p) + '<b>' + (p != null ? Math.round(p) + '%' : '—') + '</b></div>';
}

/* "Student Details" column: Name (bold), then Student ID, Grade and Learning Program each on its own line.
   "Courses: N" was removed per the re-designed table. */
function _reiStudentMergedCell(r) {
  var lines = '';
  if (r.rollNo)  lines += '<div class="rei-sub-muted">' + _esc(r.rollNo) + '</div>';
  if (r.grade)   lines += '<div class="rei-sub-muted">' + _esc(r.grade) + '</div>';
  if (r.program) lines += '<div class="rei-sub-muted">' + _esc(r.program) + '</div>';
  if (r.batch)   lines += '<div class="rei-sub-muted">' + _esc(r.batch) + '</div>';
  return '<div class="rei-ident">'
       + '<div><b>' + _esc(r.name || '') + '</b></div>'
       + lines
       + '</div>';
}

/* "Progress" column: Academic Start – End on top, a green "days left" pill below the dates, then
   Overall Progress and Overall Score only. The per-course academic-progress list was removed. */
function _reiAcademicsCell(r) {
  var p = r.overallProgress;
  var score = r.overallScore ? _esc(r.overallScore) : 'Not published yet';
  var d = r.daysToEnd;
  var daysPill = (d != null)
    ? '<div class="rei-progdays"><span class="rei-pill ok">' + d + ' days left</span></div>'
    : '';
  return '<div class="rei-ident">'
    + '<div><span class="rei-lbl">Academic Start – End:</span> <span class="rei-mono">' + _esc(r.academicDates || '—') + '</span></div>'
    + daysPill
    + '<div class="rei-prog"><span class="rei-lbl">Overall Progress:</span>' + _reiBar(p)
    + '<b>' + (p != null ? Math.round(p) + '%' : '—') + '</b></div>'
    + '<div><span class="rei-lbl">Overall Score:</span> ' + score + '</div>'
    + '</div>';
}

/* Full onboarding checklist + the subset that are academic documents (block the transcript). */
var REI_CHECKLIST_ALL = ['Age Proof', 'Parent Passport', 'Last academic proof', 'Phone verified', 'Email verified', 'App installed'];
var REI_ACADEMIC_DOCS = ['Age Proof', 'Parent Passport', 'Last academic proof'];

/* Render each item with a tick (uploaded/done) or cross (not uploaded/missing). */
function _reiDocChecklist(items, missing) {
  missing = missing || [];
  return '<ul class="rei-doclist">' + items.map(function(it){
    var done = missing.indexOf(it) === -1;
    var icon = done
      ? '<i class="fa fa-check-circle rei-doc-ok" aria-hidden="true"></i>'
      : '<i class="fa fa-times-circle rei-doc-no" aria-hidden="true"></i>';
    return '<li>' + icon + '<span>' + _esc(it) + '</span></li>';
  }).join('') + '</ul>';
}

/* "Document Checklist" column: a missing-count pill and ONLY the missing items (each with a cross).
   Completed items are not listed; a fully-complete student shows just the green "Complete" pill. */
function _reiChecklistCell(r) {
  var miss = r.missingChecklist || [];
  // Guard on the SETTINGS flag: never list "App installed" as missing when the app check is off.
  if (!_reiAppCheck) miss = miss.filter(function(it){ return it !== 'App installed'; });
  if (r.checklistComplete || miss.length === 0) {
    return '<span class="rei-pill ok">Complete</span>';
  }
  var list = '<ul class="rei-doclist">' + miss.map(function(it){
    return '<li><span class="rei-x">&#10005;</span><span>' + _esc(it) + '</span></li>';
  }).join('') + '</ul>';
  return '<span class="rei-pill bad">' + miss.length + ' missing</span>' + list;
}

function _reiReEnrollCell(r) {
  var d = r.daysToEnd;
  // Grade 12 (STANDARD_ID 7) graduates — there is no next grade to re-enrol into, so it is never "Eligible"
  // (the action cell already hides the buttons for Grade 12); show a terminal state instead (#2).
  if (r.standardId === 7)
    return '<span class="rei-pill purple">Final grade</span>';
  // Already paid / reserved for the next grade wins over every other state (matches the admin side).
  if (r.reEnrollState === 'PAID')
    return '<span class="rei-pill ok">Advance Fee Paid</span>';
  if (r.reEnrollState === 'RESERVED')
    return '<span class="rei-pill ok">Seat Reserved</span>';
  // "Link sent" is driven by the live payment records (advanceCreated / seatCreated), NOT the activity log, so
  // if an admin deletes the scheduled payment from the backend this resets to Eligible on its own.
  // Shown on three lines: the option pill, the date, then "awaiting parent".
  var _lsOpt = r.advanceCreated ? 'Advance Fee' : (r.seatCreated ? 'Reserve a Seat' : null);
  if (_lsOpt) {
    // linkSentDate arrives already formatted from the server (e.g. "20 Nov"); show it as-is. Do NOT re-parse it
    // with new Date(): a year-less string like "20 Nov" parses to year 2001.
    var _lsDate = r.linkSentDate ? _esc(r.linkSentDate) : '';
    return '<div class="rei-stack-v">'
      + '<span class="rei-pill warn">Link sent &middot; ' + _lsOpt + '</span>'
      + (_lsDate ? '<span class="rei-linkline">Date: ' + _esc(_lsDate) + '</span>' : '')
      + '<span class="rei-linkline">awaiting parent</span>'
      + '</div>';
  }
  if (r.eligible) {
    var cls = (d != null && d <= 90) ? 'bad' : 'ok';
    return '<span class="rei-pill ' + cls + '">Eligible · ' + (d != null ? d + ' days left' : 'now') + '</span>';
  }
  if (r.reEnrollState === 'NOT_YET_BELOW')
    return '<span class="rei-pill grey">Not yet · below 75%</span>';
  return '<span class="rei-pill grey">Not yet · ' + (d != null ? d + ' days left' : '—') + '</span>';
}

function _reiTranscriptCell(r) {
  var t = r.transcript || {};
  if (t.status === 'PUBLISHED_HIDDEN')
    return '<span class="rei-pill warn">Published · hidden from student</span>'
         + (t.reasonText ? '<div class="rei-miss muted" title="' + _esc(t.reasonText) + '">Reason: ' + _esc(t.reasonText) + '</div>' : '');
  if (t.status === 'PUBLISHED')
    return '<span class="rei-pill ok">Published · ' + _reiDateShort(t.publishDate) + '</span>';
  if (t.status === 'ON_HOLD')
    return '<span class="rei-pill warn">On hold</span>'
         + (t.reasonText ? '<div class="rei-miss muted" title="' + _esc(t.reasonText) + '">Reason: ' + _esc(t.reasonText) + '</div>' : '');
  var docs = '<div class="rei-misslbl">Documents:</div>' + _reiDocChecklist(REI_ACADEMIC_DOCS, t.missing);
  return '<span class="rei-pill bad">Not published</span>' + docs;
}

function _reiActionCell(r) {
  var view = '<button type="button" class="rei-btn sm ghost rei-btn-view" data-id="' + r.studentStandardId + '">View</button>';
  var share = '';
  // Share only when the transcript is published AND shown to the student (status PUBLISHED), on BOTH the
  // Current and Past tabs. PUBLISHED_HIDDEN (published but Show-to-student = N) hides the button until the
  // admin flips Show to Y.
  if (r.transcript && r.transcript.status === 'PUBLISHED') {
    share = '<button type="button" class="rei-btn sm ghost rei-btn-share" data-id="' + r.studentId + '">Share transcript</button> ';
  }
  // Past students have no next-grade re-enrollment: only View + (optional) Share.
  if (_reiTab === 'past') {
    return '<div class="rei-actcell">' + view + share + '</div>';
  }
  if (r.inMigration) {
    // Student's next-grade enrolment is already being set up via the migration process: keep the student
    // in the list (View, Share, everything else) but do NOT show the Advance Payment / Reserve a Seat buttons.
    var mig = '<span class="rei-pill warn" title="This student is already in the re-enrollment process for the next grade.">Already in re-enrollment</span>';
    return '<div class="rei-actcell">' + view + share + mig + '</div>';
  }
  if (r.standardId === 7) {
    // Grade 12 (STANDARD_ID 7) graduates — no next-grade re-enrollment, so never show Advance Payment / Reserve a Seat.
    return '<div class="rei-actcell">' + view + share + '</div>';
  }
  if (r.reEnrollState === 'PAID' || r.reEnrollState === 'RESERVED') {
    // Once either payment is PAID, BOTH options are removed — only View remains.
    return '<div class="rei-actcell">' + view + share + '</div>';
  }
  var ids = 'data-id="' + r.studentId + '" data-suid="' + (r.userId != null ? r.userId : '') + '"';
  var adv  = '<button type="button" class="rei-btn sm green rei-btn-pay" data-type="ADVANCE" ' + ids + '>Advance Payment</button>';
  var seat = '<button type="button" class="rei-btn sm rei-btn-pay" data-type="BAE" ' + ids + '>Reserve a Seat</button>';
  var payActions;
  if (r.advanceCreated) {
    // Advance Payment link already sent (record exists) -> only Advance Payment; Reserve a Seat is removed.
    payActions = adv;
  } else if (r.seatCreated) {
    // Reserve a Seat link already sent (record exists) -> only Reserve a Seat; Advance Payment is removed.
    payActions = seat;
  } else if (r.eligible) {
    // Nothing sent yet -> both options are available to send.
    payActions = adv + seat;
  } else {
    // Not eligible yet -> only View is shown (no "Not yet eligible" text under it).
    payActions = '';
  }
  return '<div class="rei-actcell">' + view + share + payActions + '</div>';
}

/* ========================================================================
   EVENT BINDINGS
   ======================================================================== */
function _reiBindEvents() {
  $(document).off('click.rei-tab').on('click.rei-tab', '#rei-tabs .rei-tab', function() {
    $('#rei-tabs .rei-tab').removeClass('active').attr('aria-selected', 'false');
    $(this).addClass('active').attr('aria-selected', 'true');
    _reiTab       = $(this).data('tab');
    _reiProgram   = '';
    _reiChecklist = '';
    _reiReEnroll  = '';
    _reiLoadCounts();
  });

  $(document).off('click.rei-prog').on('click.rei-prog', '#rei-prog-chips .rei-chip', function() {
    _reiProgram = $(this).data('prog');
    $('#rei-prog-chips .rei-chip').removeClass('on');
    $(this).addClass('on');
    _reiLoadData();
  });

  $(document).off('click.rei-chk').on('click.rei-chk', '#rei-chk-chips .rei-chip', function() {
    _reiChecklist = $(this).data('chk');
    $('#rei-chk-chips .rei-chip').removeClass('on');
    $(this).addClass('on');
    _reiLoadData();
  });

  // Re-enrollment chip: client-side re-filter of the already-loaded rows (no re-fetch).
  $(document).off('click.rei-reenroll').on('click.rei-reenroll', '#rei-reenroll-chips .rei-chip', function() {
    _reiReEnroll = $(this).data('reenroll') || '';
    _reiRenderTable(_reiLastRows);
  });

  $(document).off('click.rei-view').on('click.rei-view', '.rei-btn-view', function() {
    _reiOpenDetail($(this).data('id'));
  });

  $(document).off('click.rei-pay').on('click.rei-pay', '.rei-btn-pay', function() {
    var $btn   = $(this);
    var type   = $btn.data('type');           // ADVANCE | BAE
    var label  = (type === 'BAE') ? 'Reserve a Seat' : 'Advance Payment';
    var original = $btn.text();
    showConfirmTheme2(
      'Create the ' + label + ' for next grade and email the payment link to the parent and student?',
      function() {
        $btn.prop('disabled', true).html('<i class="fa fa-spinner fa-spin"></i> Processing…');
        var payload = _reiPayload();
        payload.studentId     = $btn.data('id');
        payload.studentUserId = $btn.data('suid');
        payload.type          = type;
        _reiPost('reenrollment-info-create-advance-payment', payload)
          .then(function(res) {
            if (res && String(res.status) === '1' && res.state === 'SENT') {
              // The server says exactly which link went out (e.g. an existing unpaid one was re-sent instead).
              showMessageTheme2(1, (res.message || (label + ' link sent to parent and student.')), '', false);
              $btn.prop('disabled', true).text('Link sent');
              // Update Re-enrollment cell live so it matches what a page-refresh would show.
              // Day + month only, to match the server-formatted linkSentDate (e.g. "20 Nov") shown on refresh.
              var _sentDate = new Date().toLocaleDateString('en-IN', {day:'2-digit', month:'short'});
              var _sentOpt = (type === 'BAE') ? 'Reserve a Seat' : 'Advance Fee';
              $btn.closest('tr').find('td').eq(3).html('<div class="rei-stack-v"><span class="rei-pill warn">Link sent &middot; ' + _sentOpt + '</span><span class="rei-linkline">Date: ' + _sentDate + '</span><span class="rei-linkline">awaiting parent</span></div>');
              // Sending one option's link removes the other button (mutual exclusion); both go only once PAID.
              if (type === 'ADVANCE') $btn.siblings('.rei-btn-pay[data-type="BAE"]').remove();
              else if (type === 'BAE') $btn.siblings('.rei-btn-pay[data-type="ADVANCE"]').remove();
              if (typeof loadEligibleReEnrollBadge === 'function') loadEligibleReEnrollBadge();
            } else if (res && res.state === 'ALREADY_PAID') {
              showMessageTheme2(1, (res.message || 'Already paid.'), '', false);
              // Label says what is paid: 'Advance fee paid' or 'Seat reserved'.
              $btn.prop('disabled', true).text(res.buttonLabel || 'Already paid');
              // One payment is PAID -> remove the other option too (both go).
              $btn.siblings('.rei-btn-pay').remove();
            } else if (res && res.state === 'IN_MIGRATION') {
              showMessageTheme2(2, (res.message || 'This student is already in the re-enrollment process for the next grade.'), '', true);
              $btn.prop('disabled', true).text('Already in re-enrollment');
            } else {
              showMessageTheme2(0, (res && res.message) ? res.message : 'Could not create the payment. Please try again.', '', true);
              $btn.prop('disabled', false).text(original);
            }
          })
          .catch(function() {
            showMessageTheme2(0, 'Could not create the payment. Please try again.', '', true);
            $btn.prop('disabled', false).text(original);
          });
      },
      { title: label, confirmLabel: 'Yes, create & send' }
    );
  });

  $(document).off('click.rei-remind-all').on('click.rei-remind-all', '.rei-btn-remind-all', function() {
    var $btn = $(this);
    var original = $btn.html();
    var $note = $btn.siblings('.rei-remind-all-note');
    showConfirmTheme2(
      'Send one email to the student (parent in copy) listing every profile item that is still pending?',
      function() {
        $btn.prop('disabled', true).html('<i class="fa fa-spinner fa-spin" aria-hidden="true"></i> Sending…');
        var payload = _reiPayload();
        payload.studentId = $btn.data('id');
        _reiPost('reenrollment-info-remind-all', payload)
          .then(function(res) {
            if (res && String(res.status) === '1') {
              showMessageTheme2(1, res.message || 'Reminder sent to the student and parent.', '', false);
              $btn.html('<i class="fa fa-check mr-1" aria-hidden="true"></i>Reminder sent');
              $note.text('Sent just now');
              // Refresh the activity log tab in the open modal so the new entry appears immediately.
              var _detailPayload = _reiPayload();
              _detailPayload.studentStandardId = $('#rei-modal-wrap').data('studentStandardId');
              getDashboardDataBasedUrlAndPayload(true, true, 'reenrollment-info-detail', _detailPayload)
                .then(function(dr) {
                  var log = (dr && dr.detail && dr.detail.activity) || [];
                  $('#rei-modal-activity-panel').html(_reiActivityPanel(log));
                });
            } else {
              showMessageTheme2(0, (res && res.message) ? res.message
                : 'The reminder could not be sent. Please try again in a few minutes.', '', true);
              $btn.prop('disabled', false).html(original);
            }
          })
          .catch(function() {
            showMessageTheme2(0, 'The reminder could not be sent. Please check your internet connection and try again.', '', true);
            $btn.prop('disabled', false).html(original);
          });
      },
      { title: 'Remind student/parent', confirmLabel: 'Yes, send reminder' }
    );
  });

  $(document).off('click.rei-share').on('click.rei-share', '.rei-btn-share', function() {
    var studentId = $(this).data('id');
    var $btn = $(this);
    $btn.prop('disabled', true).text('Sharing…');
    var payload = _reiPayload();
    payload.studentId = studentId;
    _reiPost('reenrollment-info-share-transcript', payload)
      .then(function(res) {
        if (res && String(res.status) === '1') {
          showMessageTheme2(1, 'Transcript shared with parent and student.', '', false);
          _reiLoadData();
        } else {
          showMessageTheme2(0, (res && res.message) ? res.message : 'Could not share the transcript. Please try again.', '', true);
          $btn.prop('disabled', false).text('Share transcript');
        }
      })
      .catch(function() {
        showMessageTheme2(0, 'Could not share the transcript. Please check your internet connection and try again.', '', true);
        $btn.prop('disabled', false).text('Share transcript');
      });
  });

  $(document).off('click.rei-modal-close').on('click.rei-modal-close', '#rei-modal-close, #rei-modal-overlay', function() {
    $('#rei-modal-wrap').remove();
  });

  $(document).off('click.rei-modal-tab').on('click.rei-modal-tab', '.rei-modal-tab', function() {
    var target = $(this).data('target');
    $('.rei-modal-tab').css('border-bottom-color', 'transparent').css('color', '');
    $(this).css('border-bottom-color', 'var(--pc)').css('font-weight', '600');
    $('.rei-modal-panel').hide();
    $('#' + target).show();
  });
}

/* ========================================================================
   DETAIL MODAL
   ======================================================================== */
function _reiOpenDetail(studentId) {
  if ($('#rei-modal-wrap').length) $('#rei-modal-wrap').remove();
  $('body').append(_reiModalShell());
  $('#rei-modal-wrap').data('studentStandardId', studentId);
  $('#rei-modal-info-panel').html('<div class="p-4 text-center text-muted"><i class="fa fa-spinner fa-spin"></i> Loading…</div>');

  var payload = _reiPayload();
  payload.studentStandardId = studentId;
  getDashboardDataBasedUrlAndPayload(true, true, 'reenrollment-info-detail', payload)
    .then(function(res) {
      var d = (res && res.detail) ? res.detail : {};
      $('#rei-modal-title').text('Student Information | ' + (d.name || 'Student'));
      $('#rei-modal-info-panel').html(_reiInfoPanel(d));
      $('#rei-modal-activity-panel').html(_reiActivityPanel(d.activity || []));
      $('[data-toggle="tooltip"]', '#rei-modal-wrap').tooltip();
    });
}

function _reiInfoPanel(d) {
  var rows = [
    ['Student ID',    d.rollNo],
    ['Learning program', (d.program || '') + (d.grade ? ' · ' + d.grade : '')],
    ['Academic year', d.academicDates],
    ['Email',         d.emailMasked],
    ['Mobile',        d.phoneMasked],
    ['Overall score', d.overallScore],
    ['Progress (all)', d.overallProgress != null ? Math.round(d.overallProgress) + '%' : '—'],
    ['Days to End',   d.daysToEnd != null ? d.daysToEnd : '—'],
    ['Transcript',    _reiTranscriptLine(d)]
  ];
  var html = '<table class="table table-sm table-bordered" style="font-size:.85rem;">';
  rows.forEach(function(r) {
    html += '<tr><th class="bg-light" style="width:40%;white-space:nowrap;">' + _esc(r[0]) + '</th>'
          + '<td>' + (r[1] != null && r[1] !== '' ? _esc(String(r[1])) : '—') + '</td></tr>';
  });
  html += '</table>';

  // The "Course academic progress" section was removed from the View modal per the re-designed table.

  if (d.checklist && d.checklist.length) {
    html += '<div class="mt-3 font-weight-bold" style="font-size:.82rem;">Onboarding checklist</div>'
          + '<div class="d-flex flex-wrap mt-1" style="gap:8px;">';
    d.checklist.forEach(function(item) {
      var color = item.done ? 'var(--sc,#28a745)' : 'var(--dc,#dc3545)';
      var icon  = item.done ? 'fa-check-circle' : 'fa-times-circle';
      html += '<span style="font-size:.8rem;color:' + color + ';white-space:nowrap;">'
            + '<i class="fa ' + icon + ' mr-1"></i>' + _esc(item.label || item.key) + '</span>';
    });
    html += '</div>';
    // One email for everything still pending (documents + phone/email verification); the app is not part of it.
    var pending = d.checklist.some(function(item) { return !item.done && item.key !== 'app'; });
    if (pending && d.studentId) {
      html += '<div class="mt-3"><button type="button" class="rei-btn sm rei-btn-remind-all" data-id="' + _esc(d.studentId) + '">'
            + '<i class="fa fa-envelope mr-1" aria-hidden="true"></i>Remind student/parent</button>'
            + '<span class="rei-remind-all-note ml-2 text-muted" role="status" style="font-size:.8rem;"></span></div>';
    }
  }
  return html;
}

// Settles on every response: the shared dashboard helper never resolves a failed status, which left buttons stuck.
function _reiPost(url, payload) {
  return new Promise(function(resolve, reject) {
    $.ajax({
      type: 'POST', contentType: APPLICATION_JSON_VALUE, dataType: 'json', global: false,
      url: getURLForHTML('dashboard', url), data: JSON.stringify(payload),
      success: function(res) {
        if (res && String(res.status) === '3') { redirectLoginPage(); return; }
        resolve(res || {});
      },
      error: reject
    });
  });
}

function _reiTranscriptLine(d) {
  var t = d.transcript || {};
  if (t.status === 'PUBLISHED_HIDDEN') return 'Published · hidden from student — ' + (t.reasonText || 'reason not set');
  if (t.status === 'PUBLISHED') return 'Published (' + _reiDateFmt(t.publishDate) + ')';
  if (t.status === 'ON_HOLD')   return 'On Hold — ' + (t.reasonText || 'reason not set');
  return 'Not published';
}

function _reiActivityPanel(log) {
  if (!log || !log.length)
    return '<div class="p-3 text-center text-muted">No activity recorded yet.</div>';
  var icons = {EMAIL_SMS:'fa-paper-plane', ASK_IS:'fa-bell', PORTAL:'fa-file-text',
               INTERNAL_NOTE:'fa-sticky-note', SYSTEM:'fa-cog'};
  var html = '<ul class="list-unstyled m-0 p-2">';
  log.forEach(function(e) {
    var icon = icons[e.channel] || 'fa-circle';
    html += '<li class="d-flex" style="gap:10px;padding:8px 0;border-bottom:1px solid #f0f0f0;">'
          + '<span style="color:var(--pc);min-width:18px;text-align:center;padding-top:2px;"><i class="fa ' + icon + '"></i></span>'
          + '<div style="flex:1;min-width:0;">'
          + '<div style="font-size:.82rem;">' + _esc(e.message || '') + '</div>'
          + '<div class="text-muted" style="font-size:.74rem;">' + _esc(e.actor || 'System') + ' · ' + _reiDateFmt(e.when) + '</div>'
          + '</div></li>';
  });
  return html + '</ul>';
}

/* ========================================================================
   HTML BUILDERS
   ======================================================================== */
function _reiShell() {
  return '<div class="rei-wrap" id="rei-root">'
    + '<div class="rei-header">'
    +   '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="26" height="26" fill="var(--pc,#0d6efd)" aria-hidden="true">'
    +     '<path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm0 2.26L19.3 9 12 12.74 4.7 9 12 5.26z"/>'
    +     '<path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>'
    +   '</svg>'
    +   '<div>'
    +     '<div class="rei-title">Re-Enrollment</div>'
    +     '<div class="rei-crumb">Teacher Dashboard &rsaquo; Re-Enrollment</div>'
    +   '</div>'
    + '</div>'
    + '<div class="rei-card">'
    +   '<div id="rei-tabs" class="rei-tabs-bar" role="tablist">'
    +     '<button type="button" class="rei-tab active" role="tab" aria-selected="true" data-tab="current" id="rei-tab-current">Current students</button>'
    +     '<button type="button" class="rei-tab" role="tab" aria-selected="false" data-tab="past" id="rei-tab-past">Past students</button>'
    +   '</div>'
    +   '<div class="rei-toolbar">'
    +     '<div class="rei-filter-row"><span class="rei-filter-label">Program:</span>'
    +       '<div id="rei-prog-chips" class="rei-chips"></div></div>'
    +     '<div class="rei-filter-row"><span class="rei-filter-label">Checklist:</span>'
    +       '<div id="rei-chk-chips" class="rei-chips"></div></div>'
    +     '<div class="rei-filter-row" id="rei-reenroll-row"><span class="rei-filter-label">Re-enrollment:</span>'
    +       '<div id="rei-reenroll-chips" class="rei-chips"></div></div>'
    +   '</div>'
    +   '<div id="rei-table-container" class="rei-tablewrap"></div>'
    + '</div>'
    + '</div>';
}

function _reiModalShell() {
  return '<div id="rei-modal-wrap" style="position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:30px 16px;overflow:auto;">'
    + '<div id="rei-modal-overlay" style="position:fixed;inset:0;background:rgba(20,30,50,.5);"></div>'
    + '<div style="position:relative;background:#fff;border-radius:10px;width:min(960px,100%);max-height:none;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.3);overflow:hidden;">'
    +   '<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 22px;background:var(--pc,#0d6efd);">'
    +     '<span id="rei-modal-title" class="text-white font-weight-bold" style="font-size:1.1rem;">Student Information</span>'
    +     '<button id="rei-modal-close" type="button" style="width:32px;height:32px;background:var(--dc,#d63333);color:#fff;border:none;border-radius:6px;font-size:1.1rem;font-weight:700;cursor:pointer;">&times;</button>'
    +   '</div>'
    +   '<div class="d-flex" style="border-bottom:1px solid #e0e0e0;padding:0 18px;gap:0;">'
    +     '<button type="button" class="rei-modal-tab" data-target="rei-modal-info-panel" style="padding:10px 16px;border:none;background:transparent;border-bottom:3px solid var(--pc,#0d6efd);font-weight:600;font-size:.9rem;cursor:pointer;color:var(--pc,#0d6efd);">Student information</button>'
    +     '<button type="button" class="rei-modal-tab" data-target="rei-modal-activity-panel" style="padding:10px 16px;border:none;background:transparent;border-bottom:3px solid transparent;font-size:.9rem;cursor:pointer;color:#6c757d;">Activity log</button>'
    +   '</div>'
    +   '<div style="overflow-y:auto;flex:1;padding:18px 22px;">'
    +     '<div id="rei-modal-info-panel" class="rei-modal-panel"></div>'
    +     '<div id="rei-modal-activity-panel" class="rei-modal-panel" style="display:none;"></div>'
    +   '</div>'
    + '</div>'
    + '</div>';
}

function _reiStyles() {
  return '<style id="rei-styles">'
    + '.rei-wrap{padding:6px 2px 60px;}'
    + '.rei-header{display:flex;align-items:center;gap:12px;margin-bottom:16px;}'
    + '.rei-title{font-size:1.3rem;font-weight:700;color:var(--text,#212529);line-height:1.2;}'
    + '.rei-crumb{font-size:.8rem;color:#6c757d;}'
    + '.rei-card{background:#fff;border-radius:10px;box-shadow:0 1px 6px rgba(0,0,0,.06);padding:18px;}'
    + '.rei-tabs-bar{display:flex;gap:4px;margin-bottom:14px;}'
    + '.rei-tab{padding:9px 18px;border-radius:8px;border:0;background:transparent;font-size:.92rem;color:#444;cursor:pointer;font-weight:500;}'
    + '.rei-tab.active{background:var(--pc,#0d6efd);color:#fff;font-weight:600;box-shadow:0 2px 6px rgba(13,110,253,.3);}'
    + '.rei-toolbar{display:flex;flex-direction:column;gap:8px;margin-bottom:12px;}'
    + '.rei-filter-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}'
    + '.rei-filter-label{font-size:.82rem;color:#6c757d;min-width:72px;}'
    + '.rei-chips{display:flex;gap:6px;flex-wrap:wrap;}'
    + '.rei-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:20px;border:1px solid #dee2e6;background:#fff;font-size:.8rem;cursor:pointer;color:#344054;transition:all .15s;}'
    + '.rei-chip:hover{border-color:var(--pc,#0d6efd);color:var(--pc,#0d6efd);}'
    + '.rei-chip.on{background:var(--pc,#0d6efd);border-color:var(--pc,#0d6efd);color:#fff;font-weight:600;}'
    + '.rei-chip-cnt{background:rgba(0,0,0,.08);border-radius:8px;padding:0 6px;font-size:.72rem;}'
    + '.rei-chip.on .rei-chip-cnt{background:rgba(255,255,255,.25);}'
    + '.rei-tablewrap{overflow-x:auto;}'
    + '.rei-table{width:100%;border-collapse:collapse;border:1px solid var(--pc,#0d6efd);font-size:.84rem;}'
    + '.rei-table thead th{background:var(--pc,#0d6efd);color:#fff;font-weight:600;text-align:left;padding:10px 12px;font-size:.8rem;white-space:nowrap;border-right:1px solid rgba(255,255,255,.35);}'
    + '.rei-table tbody td{padding:6px 12px;border:1px solid #cfd8ea;vertical-align:middle;white-space:nowrap;}'
    + '.rei-table tbody tr:hover{background:#e7f0ff;}'
    + 'td.rei-stack{padding:0;}'
    + 'td.rei-stack .rei-sub{padding:6px 12px;border-bottom:1px solid #cfd8ea;min-height:32px;display:flex;align-items:center;gap:10px;}'
    + 'td.rei-stack .rei-sub:last-child{border-bottom:0;}'
    + '.rei-ident{padding:6px 12px;}'
    + '.rei-skeleton tbody td{padding:10px 12px;}'
    + '.rei-sk{display:block;height:11px;border-radius:6px;margin:5px 0;background:#e9eef6;background-image:linear-gradient(90deg,rgba(255,255,255,0) 0,rgba(255,255,255,.65) 50%,rgba(255,255,255,0) 100%);background-size:200% 100%;background-repeat:no-repeat;animation:rei-shimmer 1.3s ease-in-out infinite;}'
    + '.rei-sk.sm{height:9px;}'
    + '.rei-sk.pill{height:20px;border-radius:12px;}'
    + '@keyframes rei-shimmer{0%{background-position:-150% 0;}100%{background-position:150% 0;}}'
    + '@media (prefers-reduced-motion: reduce){.rei-sk{animation:none;}}'
    + '.rei-lbl{font-weight:700;color:#000;font-size:13px;margin-right:3px;}'
    + '.rei-ident > div + div{margin-top:3px;}'
    + '.rei-coursewrap{display:block;white-space:normal;}'
    + '.rei-cv{display:inline;}'
    + '.rei-cvlist .rei-cv:not(:last-child)::after{content:", ";}'
    + '.rei-secthead{min-height:0 !important;padding-bottom:3px !important;}'
    + '.rei-courserow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}'
    + '.rei-cname{flex:1 1 150px;min-width:0;font-weight:600;color:#2b3442;white-space:normal;}'
    + '.rei-courserow .rei-prog{flex:none;}'
    + '.rei-sub-muted{font-size:13px;color:#000;margin-top:2px;white-space:nowrap;}'
    + '.rei-mono{font-variant-numeric:tabular-nums;}'
    + '.rei-prog{display:flex;align-items:center;gap:8px;white-space:nowrap;}'
    + '.rei-bar{width:100px;height:11px;border-radius:6px;background:#dde3ee;overflow:hidden;flex:none;display:inline-block;}'
    + '.rei-bar i{display:block;height:100%;background:var(--pc,#0d6efd);border-radius:6px;}'
    + '.rei-pill{display:inline-block;padding:4px 11px;border-radius:12px;font-size:14px;font-weight:600;white-space:nowrap;color:#000;}'
    + '.rei-pill.ok{background:#e4f5ec;color:#000;}'
    + '.rei-pill.warn{background:#fff6e5;color:#000;}'
    + '.rei-pill.bad{background:#fdecec;color:#000;}'
    + '.rei-pill.grey{background:#eceff3;color:#000;}'
    + '.rei-pill.purple{background:#efe8fb;color:#000;}'
    + '.rei-progdays{margin:4px 0;}'
    + '.rei-stack-v{display:flex;flex-direction:column;align-items:flex-start;gap:4px;}'
    + '.rei-linkline{font-size:13px;color:#000;}'
    + '.rei-x{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--dc,#d63333);color:#fff;font-size:10px;font-weight:700;flex:none;}'
    + '.rei-miss{font-size:.74rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;margin-top:2px;color:#555;cursor:help;}'
    + '.rei-miss.muted{color:#6c757d;}'
    + '.rei-misslbl{font-size:.72rem;font-weight:700;color:#2b3442;margin-top:4px;}'
    + '.rei-doclist{list-style:none;margin:5px 0 0;padding:0;font-size:13px;color:#000;}'
    + '.rei-doclist li{display:flex;align-items:center;gap:6px;margin:2px 0;white-space:nowrap;}'
    + '.rei-doc-ok{color:var(--sc,#198754);}'
    + '.rei-doc-no{color:var(--dc,#d63333);}'
    + '.rei-misslist{margin:2px 0 0 18px;padding:0;font-size:.74rem;color:#555;}'
    + '.rei-misslist li{margin:1px 0;white-space:nowrap;}'
    + '.rei-actions{white-space:nowrap;}'
    + '.rei-actcell{display:flex;flex-direction:column;gap:3px;align-items:stretch;min-width:120px;}'
    + '.rei-btn-pay[data-type="BAE"]{background:#fff;color:var(--pc,#0d6efd);border-color:var(--pc,#0d6efd);}'
    + '.rei-btn{display:inline-block;padding:6px 12px;border-radius:6px;border:1px solid var(--pc,#0d6efd);background:var(--pc,#0d6efd);color:#fff;font-size:.8rem;font-weight:600;cursor:pointer;white-space:nowrap;}'
    + '.rei-btn.ghost{background:#fff;color:var(--pc,#0d6efd);}'
    + '.rei-btn.sm{padding:2px 8px;font-size:.75rem;}'
    + '.rei-actcell > .rei-btn{align-self:flex-start;padding-inline:6px;}'
    + '.rei-btn.green{background:var(--sc,#198754);border-color:var(--sc,#198754);color:#fff;}'
    + '.rei-btn:disabled{opacity:.45;cursor:not-allowed;}'
    + '.rei-btn:focus-visible,.rei-tab:focus-visible,.rei-chip:focus-visible{outline:3px solid #9ec3ff;outline-offset:2px;}'
    + '</style>';
}

/* ========================================================================
   HELPERS
   ======================================================================== */
function _esc(str) {
  if (str == null) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function _reiDateFmt(val) {
  if (!val) return '—';
  try {
    var d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
  } catch(e) { return String(val); }
}

function _reiDateShort(val) {
  if (!val) return '';
  try {
    var d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-IN', {day:'2-digit', month:'short'});
  } catch(e) { return String(val); }
}
