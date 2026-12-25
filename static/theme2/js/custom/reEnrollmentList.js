// Re-Enrollment list — logic (AJAX + render + filters + server-side paging).
// Rendered via adminController 're-enrollment-list' -> renderReEnrollmentList(...).

var REEL_SESSIONS_LOADED = false;
var REEL_DEFAULT_SESSION = '';
var REEL_PAGE = 0;
var REEL_TOTAL = 0;
var REEL_CARD_METRIC = '';   // active summary-card drill-down (empty = full list)
// count-box list drawer state
var REEL_CARD_LIST_CM = '';
var REEL_CARD_LIST_SESS = '';
var REEL_CARD_LIST_TITLE = '';
var REEL_CARD_LIST_TOTAL = 0;
var REEL_COUNTRIES = [];      // popup filter options (from summary)
var REEL_GRADES = [];
var REEL_ADDEDBY = [];        // "Remark By" (Added By) reporting filter options (from summary)
var REEL_CARD_SORT_BY = '';   // drawer column sort: '' | 'name' | 'parent' | 'payDate'
var REEL_CARD_SORT_DIR = 'asc';
var REEL_SORT_BY = '';        // main list column sort: '' | 'name' | 'parent' | 'payDate'
var REEL_SORT_DIR = 'asc';
var REEL_CARD_LIST_PREV = '';   // session the page was on, for the "returning / new" drill
var REEL_CARD_LIST_REG = '';    // learning program forced by a split-line click (GROUP / ONE_TO_ONE / OTHER)
var REEL_CARD_FILTERS_READY = false;
var REEL_COUNTRY_ROWS = [];     // last country-wise breakup rows (for the timezone toggle re-render)
var REEL_COUNTRY_TZMODE = '';   // '' = all, 'east' = Timezone (+), 'west' = Timezone (-)
var REEL_ACAD_MODE = 'this';    // "Academic session ending" card: 'this' | 'next' | 'custom' month
var REEL_ACAD_FROM = '';        // custom From / To months, 'yyyy-mm'
var REEL_ACAD_TO = '';
var REEL_CARD_LIST_ACAD = '';
var REEL_ACAD_DRILL = {};       // month id -> {grade, country} rows already loaded for the open drill-downs   // academic-end range of a clicked card count ('yyyy-mm' or 'yyyy-mm_yyyy-mm')

function renderReEnrollmentList(title, roleAndModule, schoolId, userId, userRole) {
    $('#dashboardContentInHTML').html(getReEnrollmentListContent(title));
    REEL_SESSIONS_LOADED = false;
    REEL_PAGE = 0;
    bindReEnrollmentEvents();
    reEnrollInitDatePickers();
    reEnrollInitParentSelect();
    reEnrollLoadStatusOptions();
    try { if (typeof refreshCustomFieldState === 'function') { refreshCustomFieldState($('#reelFilterBox')); } } catch (e) {}
    reEnrollFetch(0);
}

// searchable parent filter (select2 + AJAX, min 3 chars) — picking a parent lists all of their children
function reEnrollInitParentSelect() {
    try {
        if (!($.fn && $.fn.select2)) { return; }
        $('#reelParent').select2({
            theme: 'bootstrap4',
            width: '100%',
            allowClear: true,
            placeholder: 'Type 3+ letters — name / email / contact…',
            minimumInputLength: 3,
            language: { inputTooShort: function () { return 'Type at least 3 characters'; }, searching: function () { return 'Searching…'; }, noResults: function () { return 'No parent found'; } },
            ajax: {
                delay: 300,
                // reuse the app's JSON POST (global beforeSend wraps it into {payload:encode(...)})
                transport: function (params, success, failure) {
                    var term = (params.data && params.data.term) ? params.data.term : '';
                    var $req = $.ajax({
                        type: 'POST',
                        contentType: APPLICATION_JSON_VALUE,
                        url: getURLForHTML('dashboard', 're-enrollment-parent-suggest'),
                        data: JSON.stringify({
                            userId: (typeof USER_ID !== 'undefined' ? USER_ID : 0),
                            schoolId: (typeof SCHOOL_ID !== 'undefined' ? SCHOOL_ID : 0),
                            term: term
                        }),
                        dataType: 'json',
                        cache: false
                    });
                    $req.then(success, failure);
                    return $req;   // jqXHR has .abort() so select2 can cancel stale searches
                },
                processResults: function (res) {
                    var items = (res && res.data) ? res.data : [];
                    return { results: items.map(function (p) { return { id: p.value, text: p.text }; }) };
                }
            }
        });
        // apply/clear the parent filter -> reload list
        $('#reelParent').off('select2:select select2:clear').on('select2:select select2:clear', function () {
            reEnrollClearCard();
            reEnrollFetch(0);
        });
    } catch (e) { /* select2 optional */ }
}

// bootstrap-datepicker (same "M d, yyyy" style as the payment-report page)
function reEnrollInitDatePickers() {
    try {
        if (!($.fn && $.fn.datepicker)) { return; }
        $('#reelStart').datepicker({ autoclose: true, format: 'M d, yyyy', todayHighlight: true, orientation: 'bottom' })
            .on('changeDate', function () {
                $('#reelEnd').datepicker('setStartDate', new Date($(this).val()));
            });
        $('#reelEnd').datepicker({ autoclose: true, format: 'M d, yyyy', orientation: 'bottom' });
    } catch (e) { /* datepicker optional */ }
}

// "Sep 14, 2026" (datepicker text) -> "2026-09-14" for the backend
function reEnrollToYmd(v) {
    if (!v) { return ''; }
    var d = new Date(v);
    if (isNaN(d.getTime())) { return ''; }
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
}

// 'yyyy-mm' of today's month moved by add months
function reelYm(add) {
    var d = new Date();
    d = new Date(d.getFullYear(), d.getMonth() + add, 1);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}

// the card's month range as 'yyyy-mm' or 'yyyy-mm_yyyy-mm' (the id its counts carry)
function reelAcadId() {
    if (REEL_ACAD_MODE === 'next') { return reelYm(1); }
    if (REEL_ACAD_MODE === 'custom') {
        if (!REEL_ACAD_FROM) { REEL_ACAD_FROM = reelYm(0); REEL_ACAD_TO = reelYm(2); }
        return REEL_ACAD_FROM === REEL_ACAD_TO ? REEL_ACAD_FROM : REEL_ACAD_FROM + '_' + REEL_ACAD_TO;
    }
    return reelYm(0);
}

// 'yyyy-mm' or 'yyyy-mm_yyyy-mm' -> first day of the first month .. last day of the last month
function reelAcadDates(id) {
    var p = String(id).split('_');
    var last = (p[1] || p[0]).split('-');
    var end = new Date(Number(last[0]), Number(last[1]), 0);   // day 0 of the next month = last day of this one
    return { from: p[0] + '-01', to: last[0] + '-' + last[1] + '-' + ('0' + end.getDate()).slice(-2) };
}

// a clicked "Academic session ending" count lists the students whose academic session ends in its month range
function reelCardApplyAcad(req) {
    if (!REEL_CARD_LIST_ACAD) { return; }
    var acad = reelAcadDates(REEL_CARD_LIST_ACAD);
    req.dateType = 'ACADEMIC_END'; req.startDate = acad.from; req.endDate = acad.to;
}

function getRequestForReEnrollment(pageNumber) {
    var acad = reelAcadDates(reelAcadId());
    var req = {
        userId: (typeof USER_ID !== 'undefined' ? USER_ID : 0),
        schoolId: (typeof SCHOOL_ID !== 'undefined' ? SCHOOL_ID : 0),
        sessionId: parseInt($('#reelSession').val(), 10) || 0,
        dateType: $('#reelDateType').val() || 'PAYMENT_DATE',
        startDate: reEnrollToYmd($('#reelStart').val()),
        endDate: reEnrollToYmd($('#reelEnd').val()),
        enrolType: $('#reelEnrolType').val() || '',
        regType: $('#reelRegType').val() || '',
        advPayment: $('#reelAdv').val() || '',
        progress: $('#reelProgress').val() || '',
        reStatus: ($('#reelReStatus').val() || []),
        addedBy: ($('#reelAddedBy').val() || ''),
        grade: ($('#reelGrade').val() || []),
        gradeMode: $('#reelGradeMode').val() || 'in',
        exWithdrawn: $('#reelExWd').is(':checked') ? 1 : 0,
        search: ($('#reelSearch').val() || '').trim(),
        parentSearch: ($('#reelParent').val() || '').trim(),
        cardMetric: REEL_CARD_METRIC || '',
        acadFrom: acad.from,
        acadTo: acad.to,
        pageNumber: pageNumber || 0,
        pageSize: 25
    };
    if ((pageNumber || 0) > 0) { req.knownTotal = REEL_TOTAL; }
    return req;
}

// page-level Grade filter options (kept in sync with the school's grade list, selection preserved)
function reEnrollFillGradeFilter() {
    var $sel = $('#reelGrade');
    if (!$sel.length) { return; }
    var keep = $sel.val() || [];
    var h = '';
    for (var i = 0; i < (REEL_GRADES || []).length; i++) {
        h += '<option value="' + reEnrollEsc(REEL_GRADES[i].id) + '">' + reEnrollEsc(REEL_GRADES[i].text) + '</option>';
    }
    $sel.html(h);
    try {
        if ($.fn && $.fn.select2) {
            if (!$sel.hasClass('select2-hidden-accessible')) {
                $sel.select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All grades', allowClear: true });
            }
            $sel.val(keep).trigger('change.select2');
        } else { $sel.val(keep); }
    } catch (e) { $sel.val(keep); }
}

// page-level "Remark By" (Added By) reporting filter — staff users who added remarks (selection preserved)
function reEnrollFillAddedByFilter() {
    var $sel = $('#reelAddedBy');
    if (!$sel.length) { return; }
    var keep = $sel.val() || '';
    var h = '<option value="">All (Remark By)</option>';
    for (var i = 0; i < (REEL_ADDEDBY || []).length; i++) {
        h += '<option value="' + reEnrollEsc(REEL_ADDEDBY[i].id) + '">' + reEnrollEsc(REEL_ADDEDBY[i].text) + '</option>';
    }
    $sel.html(h);
    try {
        if ($.fn && $.fn.select2) {
            if (!$sel.hasClass('select2-hidden-accessible')) {
                $sel.select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All (Remark By)', allowClear: true });
            }
            $sel.val(keep).trigger('change.select2');
        } else { $sel.val(keep); }
    } catch (e) { $sel.val(keep); }
}

function reEnrollClearCard() { REEL_CARD_METRIC = ''; $('.reel-card-click').removeClass('reel-card-active'); }

function bindReEnrollmentEvents() {
    // filter panel collapse/expand (closed by default)
    $(document).off('click', '#reelFilterToggle').on('click', '#reelFilterToggle', function () {
        $('#reelFilterBox').stop(true, true).slideToggle(150);
        $(this).toggleClass('active');
        try { if (typeof refreshCustomFieldState === 'function') { refreshCustomFieldState($('#reelFilterBox')); } } catch (e) {}
    });
    $(document).off('change', '#reelExWd').on('change', '#reelExWd', function () { reEnrollClearCard(); reEnrollFetch(0); });
    $(document).off('click', '#reelApply').on('click', '#reelApply', function () { reEnrollClearCard(); reEnrollFetch(0); });
    $(document).off('keydown', '#reelSearch').on('keydown', '#reelSearch', function (e) { if (e.which === 13) { reEnrollClearCard(); reEnrollFetch(0); } });
    $(document).off('click', '#reelExportExcel').on('click', '#reelExportExcel', function () { reEnrollExport('excel'); });
    $(document).off('click', '#reelExportCsv').on('click', '#reelExportCsv', function () { reEnrollExport('csv'); });
    // click a count box -> open the right-side list drawer for that metric
    $(document).off('click', '.reel-card-click').on('click', '.reel-card-click', function (e) {
        // mix line (0-count wali bhi) card ke andar hai - uska click card ko nahi khole
        if ($(e.target).closest('.reel-mixlink, .reel-mixdim, .reel-cmix').length) { return; }
        reelCardListOpen($(this).attr('data-cm') || '', $(this).attr('data-sess') || '', $(this).attr('data-title') || 'Students', null, $(this).attr('data-sp') || '');
    });
    // a split-line value opens its card's list, narrowed to that learning program
    $(document).off('click', '.reel-mixlink').on('click', '.reel-mixlink', function (e) {
        e.stopPropagation();
        // bina metric/flag wala link = koi filter nahi, warna poori list khul jayegi
        if (!$(this).attr('data-cm') && !$(this).attr('data-neg') && !$(this).attr('data-g12')) { return; }
        if ($(this).attr('data-neg')) {
            reelCardListOpen('total', '', 'Negative for Re-enrolment', { reStatus: 'Negative for Re-enrolment' });
            return;
        }
        if ($(this).attr('data-g12')) {
            reelCardListOpen('total', '', $(this).attr('data-title') || 'Active · Grade 12', { grade: String($(this).attr('data-id') || '').split(',') });
            return;
        }
        reelCardListOpen($(this).attr('data-cm') || '', $(this).attr('data-sess') || '',
            $(this).attr('data-title') || 'Students', { regType: $(this).attr('data-rt') || '' });
    });
    $(document).off('click', '#reelReset').on('click', '#reelReset', function () {
        reEnrollClearCard();
        $('#reelSession').val(REEL_DEFAULT_SESSION || '0');
        $('#reelDateType').val('PAYMENT_DATE');
        $('#reelStart').val(''); $('#reelEnd').val('');
        try { if ($.fn && $.fn.datepicker) { $('#reelStart').datepicker('update', ''); $('#reelEnd').datepicker('update', ''); } } catch (e) {}
        $('#reelEnrolType').val(''); $('#reelRegType').val(''); $('#reelAdv').val(''); $('#reelProgress').val('');
        try { $('#reelReStatus').val(null).trigger('change.select2'); } catch (e) { $('#reelReStatus').val([]); }
        try { $('#reelAddedBy').val('').trigger('change.select2'); } catch (e) { $('#reelAddedBy').val(''); }
        $('#reelGradeMode').val('in'); $('#reelExWd').prop('checked', false);
        try { $('#reelGrade').val(null).trigger('change.select2'); } catch (e) { $('#reelGrade').val([]); }
        $('#reelSearch').val('');
        try { $('#reelParent').val(null).trigger('change.select2'); } catch (e) { $('#reelParent').val(''); }
        if ($('#reelSession').hasClass('select2-hidden-accessible')) { $('#reelSession').trigger('change.select2'); }
        REEL_SORT_BY = ''; REEL_SORT_DIR = 'asc'; reelUpdateMainSortIndicators();
        reEnrollFetch(0);
    });
    // pager (delegated)
    $(document).off('click', '#reelPager a.page-link').on('click', '#reelPager a.page-link', function (e) {
        e.preventDefault();
        var p = parseInt($(this).attr('data-page'), 10);
        if (!isNaN(p)) { reEnrollFetch(p); }
    });
    // clickable column headers on the main list (Name / Parent / Pay Date) -> server-side sort, toggles asc/desc
    $(document).off('click', '#reelMainList .reel-msortable').on('click', '#reelMainList .reel-msortable', function () {
        var col = $(this).attr('data-sort');
        if (!col) { return; }
        if (REEL_SORT_BY === col) {
            REEL_SORT_DIR = (REEL_SORT_DIR === 'asc') ? 'desc' : 'asc';
        } else {
            REEL_SORT_BY = col; REEL_SORT_DIR = 'asc';
        }
        reelUpdateMainSortIndicators();
        reEnrollFetch(0);
    });
    // student id -> payment-report detail drawer
    $(document).off('click', '.reel-stu-link').on('click', '.reel-stu-link', function (e) {
        e.stopPropagation();
        reEnrollOpenStudentDetail($(this).attr('data-ssid'), $(this).attr('data-uid'), $(this).attr('data-roll'),
            $(this).attr('data-name'), $(this).attr('data-grade'), $(this).attr('data-reg'), $(this).attr('data-enrol'));
    });
    $(document).off('click', '#reelStuClose, #reelStuOverlay').on('click', '#reelStuClose, #reelStuOverlay', function () {
        $('#reelStuOverlay').removeClass('show');
        $('#reelStuDrawer').removeClass('show');
        $('#reelStuBody').html('');
    });
    // count-box list drawer: close + pager
    $(document).off('click', '#reelListClose, #reelListOverlay').on('click', '#reelListClose, #reelListOverlay', function () {
        $('#reelListOverlay').removeClass('show');
        $('#reelListDrawer').removeClass('show');
        reelClearCountryClock();
    });
    $(document).off('click', '#reelCardPager a.page-link').on('click', '#reelCardPager a.page-link', function (e) {
        e.preventDefault();
        var p = parseInt($(this).attr('data-page'), 10);
        if (!isNaN(p)) { reelCardListFetch(p); }
    });
    // popup filters -> refetch from page 0
    $(document).off('change', '#reelCardCountry, #reelCardGrade, #reelCardProgress, #reelCardAdv, #reelCardPageSize, #reelCardExWd, #reelCardReStatus')
        .on('change', '#reelCardCountry, #reelCardGrade, #reelCardProgress, #reelCardAdv, #reelCardPageSize, #reelCardExWd, #reelCardReStatus', function () {
            if (REEL_CARD_FILTERS_READY) { reelCardListFetch(0); }
        });
    $(document).off('keydown', '#reelCardSearch').on('keydown', '#reelCardSearch', function (e) {
        if (e.which === 13 && REEL_CARD_FILTERS_READY) { reelCardListFetch(0); }
    });
    // clickable column headers (Name / Parent / Pay Date) -> server-side sort, toggles asc/desc
    $(document).off('click', '#reelListDrawer .reel-sortable').on('click', '#reelListDrawer .reel-sortable', function () {
        if (!REEL_CARD_FILTERS_READY) { return; }
        var col = $(this).attr('data-sort');
        if (!col) { return; }
        if (REEL_CARD_SORT_BY === col) {
            REEL_CARD_SORT_DIR = (REEL_CARD_SORT_DIR === 'asc') ? 'desc' : 'asc';
        } else {
            REEL_CARD_SORT_BY = col; REEL_CARD_SORT_DIR = 'asc';
        }
        reelUpdateSortIndicators();
        reelCardListFetch(0);
    });
    // grade/country breakup number -> open popup filtered to that grade/country + metric
    $(document).off('click', '.reel-bclick').on('click', '.reel-bclick', function () {
        var id = $(this).attr('data-id');
        if (!id) { return; }
        var kind = $(this).attr('data-bk');
        var metric = $(this).attr('data-metric');
        var name = $(this).attr('data-name') || '';
        var baseMetric = metric.replace(/(East|West)$/, '');
        var tzTag = /East$/.test(metric) ? ' · Timezone (+)' : /West$/.test(metric) ? ' · Timezone (−)' : '';
        var label = (baseMetric === 'total' ? 'Active'
                : baseMetric === 'reEnrolledNext' ? 'Re-enrolled'
                : baseMetric === 'positiveNext' ? 'Positive' : 'Pending') + ' · ' + name + tzTag;
        // id can be a CSV of ids (a grade/country name may map to several ids) -> filter by ALL of them
        var ids = String(id).split(',');
        var preset = (kind === 'grade') ? { grade: ids } : (kind === 'country' || kind === 'acadCountry') ? { country: ids, countryName: name }
                : (kind === 'acadEnd') ? { acadEnd: id } : { progress: id };
        // a count inside a month drill-down keeps that month's academic-end range
        var $exp = $(this).closest('.reel-acad-exp');
        if ($exp.length) { preset.acadEnd = $exp.attr('data-acad'); label += ' · ' + ($exp.attr('data-acadname') || ''); }
        reelCardListOpen(metric, '', label, preset);
    });
    // "Academic session ending" month / Total row -> open or close its Grade wise + Country wise tables
    $(document).off('click', '.reel-acad-tog').on('click', '.reel-acad-tog', function () {
        reelAcadDrillToggle($(this));
    });
    // "Academic session ending" month buttons -> reload just that card
    $(document).off('click', '.reel-acadpill').on('click', '.reel-acadpill', function () {
        REEL_ACAD_MODE = $(this).attr('data-acadmode') || 'this';
        reelAcadFetch();
    });
    // Country-wise timezone toggle (All / +East / -West) -> re-render just that table
    $(document).off('click', '.reel-tzpill').on('click', '.reel-tzpill', function () {
        REEL_COUNTRY_TZMODE = $(this).attr('data-tzmode') || '';
        var html = reEnrollBreakupSection('Country wise', 'Country', 'country', REEL_COUNTRY_ROWS);
        $('#reelCountryCol').replaceWith(html);
    });
    $(document).off('click', '#reelCardFilterReset').on('click', '#reelCardFilterReset', function () {
        $('#reelCardProgress').val(''); $('#reelCardAdv').val(''); $('#reelCardSearch').val(''); $('#reelCardPageSize').val('25'); $('#reelCardExWd').prop('checked', false);
        try { $('#reelCardReStatus').val(null).trigger('change.select2'); } catch (e) { $('#reelCardReStatus').val([]); }
        try { $('#reelCardCountry').val(null).trigger('change.select2'); $('#reelCardGrade').val(null).trigger('change.select2'); }
        catch (e) { $('#reelCardCountry').val([]); $('#reelCardGrade').val([]); }
        reelCardListFetch(0);
    });
    // DIRECTOR-only export of the popup's currently-filtered student list
    $(document).off('click', '#reelCardExportExcel').on('click', '#reelCardExportExcel', function () { reelCardExport('excel'); });
}

/* ============================================================
   Student detail drawer — reuse the payment-report card (pic1).
   Payment JS loaded on demand so the page load stays light.
   ============================================================ */
var REEL_PR_DEPS_LOADED = false;

function reEnrollEnsurePaymentReportDeps() {
    if (REEL_PR_DEPS_LOADED) { return Promise.resolve(); }
    return loadScript([{ role: '', fileName: ['paymentReportContent.js', 'paymentReport.js', 'dashboardManageUser.js'] }])
        .then(function () {
            // getRequestForPaymentReport() reads many filter inputs; inject the real (empty) form so every selector resolves
            if (typeof filterStudentPaymentReportForm === 'function' && !$('#reelPRScaffold #studentPaymentForm').length) {
                $('#reelPRScaffold').html(filterStudentPaymentReportForm());
                try {
                    // select2-init the scaffold selects so getRequestForPaymentReport's .select2('val') works,
                    // and pre-select ALL enroll statuses so every request (summary + lazy tabs) LEFT-JOINs payments
                    if ($.fn && $.fn.select2) { $('#reelPRScaffold select').select2({ theme: 'bootstrap4', width: '200px' }); }
                    $('#reelPRScaffold #enrollStatus').val(['0', '1', '2', '3', '4']).trigger('change');
                } catch (e) { console.error('reel scaffold init', e); }
            }
            REEL_PR_DEPS_LOADED = true;
        });
}

function reEnrollOpenStudentDetail(ssid, uid, roll, name, grade, reg, enrol) {
    if (!ssid) { return; }
    // header styled like the student-list strip (pic3): uppercase pipe-separated tags on top, bold name below
    var tags = [];
    if (roll) { tags.push(roll); }
    if (enrol) { tags.push(enrol); }
    if (grade) { tags.push(grade); }
    if (reg) { tags.push(reg); }
    $('#reelStuSub').text(tags.join(' | ').toUpperCase());
    $('#reelStuTitle').text((name || 'Student Detail').toUpperCase());
    $('#reelStuAvatar').hide().attr('src', '');
    $('#reelStuIcons').empty();
    $('#reelStuBody').html('<div class="reel-dload">Loading…</div>');
    $('#reelStuOverlay').addClass('show');
    $('#reelStuDrawer').addClass('show');

    reEnrollEnsurePaymentReportDeps().then(function () {
        var reelSel = $('#reelSession').val();
        var reelSess = (reelSel && String(reelSel) !== '0') ? reelSel : REEL_DEFAULT_SESSION;
        var req = getRequestForPaymentReport('studentPaymentForm', 2, 'N');
        if (req && req.paymentReportRequestDTO) {
            if (reelSess && String(reelSess) !== '0') { req.paymentReportRequestDTO['sessionId'] = reelSess; }
            req.paymentReportRequestDTO['studentStandardId'] = parseInt(ssid, 10);
            req.paymentReportRequestDTO['pageNumber'] = 0;
            req.paymentReportRequestDTO['pageSize'] = 1;
            req.paymentReportRequestDTO['type'] = 2;
            // enrollStatus makes the report LEFT JOIN payments so a student without a current payment row still loads
            req.paymentReportRequestDTO['enrollStatus'] = [0, 1, 2, 3, 4];
            // One student by id: no referral / counselor filter. The hidden form has no counselor selected, so
            // getRequestForPaymentReport sends refferalCode [undefined] -> the server builds REFERRAL_CODE IN('null')
            // and finds nothing ("Unable to generate reports") for every student that has a referral code.
            req.paymentReportRequestDTO['refferalCode'] = [];
            req.paymentReportRequestDTO['userId'] = [];
        }
        $.ajax({
            type: 'POST',
            contentType: APPLICATION_JSON_VALUE,
            url: CONTEXT_PATH + UNIQUEUUID + '/dashboard/student-payment-report',
            data: JSON.stringify(req),
            dataType: 'json',
            cache: false,
            timeout: 600000,
            success: function (data) {
                if (data['status'] == '3') { redirectLoginPage(); return; }
                if (!data.reports || !data.reports.length) {
                    $('#reelStuBody').html('<div class="reel-dload">Student detail not found.</div>');
                    return;
                }
                $('#reelStuBody').html('<div class="full overflow-x-auto"><table id="studentPaymentReportTable" class="table"><tbody>'
                    + cardDetailsSummary(data) + '</tbody></table></div>');
                reEnrollFillHeaderFromCard();
                try { if (typeof getWatiTemplatesHtml === 'function' && !$('#reelWatiTemplates').length) { $('body').append('<div id="reelWatiTemplates">' + getWatiTemplatesHtml() + '</div>'); } } catch (e) {}
                try { if (typeof bindPaymentReportTabEvents === 'function') { bindPaymentReportTabEvents(); } } catch (e) {}
                try { $('#reelStuBody [data-toggle="tooltip"]').tooltip({ html: true }); } catch (e) {}
            },
            error: function () {
                if (typeof checkonlineOfflineStatus === 'function' && checkonlineOfflineStatus()) { return; }
                $('#reelStuBody').html('<div class="reel-dload">Unable to load detail. Please retry.</div>');
            }
        });
    }).catch(function (e) {
        console.error('reel student detail deps', e);
        $('#reelStuBody').html('<div class="reel-dload">Unable to load detail.</div>');
    });
}

function reEnrollFetch(pageNumber) {
    REEL_PAGE = pageNumber || 0;
    $('#reelBody').html('<tr><td colspan="9" class="reel-empty">Loading…</td></tr>');
    var req = getRequestForReEnrollment(REEL_PAGE);
    if (REEL_SORT_BY) { req.sortBy = REEL_SORT_BY; req.sortDir = REEL_SORT_DIR; }
    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            if (data['status'] == '3') { redirectLoginPage(); return; }
            if (data['status'] == '0' || data['status'] == '2') {
                $('#reelBody').html('<tr><td colspan="9" class="reel-empty">Unable to load data.</td></tr>');
                return;
            }
            if (!REEL_SESSIONS_LOADED) {
                reEnrollPopulateSessions(data.sessions || []);
                REEL_SESSIONS_LOADED = true;
                // default to the current/active session on first load, then reload once
                if (REEL_DEFAULT_SESSION && String($('#reelSession').val()) !== String(REEL_DEFAULT_SESSION)) {
                    $('#reelSession').val(REEL_DEFAULT_SESSION);
                    if ($('#reelSession').hasClass('select2-hidden-accessible')) { $('#reelSession').trigger('change.select2'); }
                    reEnrollFetch(0);
                    return;
                }
            }
            REEL_TOTAL = Number(data.count || 0);
            if (data.summary && Object.keys(data.summary).length) {
                if (data.summary.filterCountries) { REEL_COUNTRIES = data.summary.filterCountries; }
                if (data.summary.filterGrades) { REEL_GRADES = data.summary.filterGrades; reEnrollFillGradeFilter(); }
                if (data.summary.filterAddedBy) { REEL_ADDEDBY = data.summary.filterAddedBy; reEnrollFillAddedByFilter(); }
                reEnrollRenderCards(data.summary);
            }
            
            reEnrollRenderRows(data.data || [], req.pageNumber, req.pageSize);
            reEnrollRenderCount(REEL_TOTAL, req.pageNumber, req.pageSize);
            reEnrollRenderPager(REEL_TOTAL, req.pageNumber, req.pageSize);
        },
        error: function () {
            if (typeof checkonlineOfflineStatus === 'function' && checkonlineOfflineStatus()) { return; }
            $('#reelBody').html('<tr><td colspan="9" class="reel-empty">Unable to load data. Please retry.</td></tr>');
        }
    });
}

function reEnrollPopulateSessions(sessions) {
    var h = '<option value="0">All Session</option>';
    REEL_DEFAULT_SESSION = '';
    for (var i = 0; i < sessions.length; i++) {
        var s = sessions[i];
        var cur = (s.active == 1);
        if (cur && REEL_DEFAULT_SESSION === '') { REEL_DEFAULT_SESSION = String(s.id); }
        h += '<option value="' + s.id + '">' + s.name + (cur ? ' (current)' : '') + '</option>';
    }
    $('#reelSession').html(h);
    try {
        if ($.fn && $.fn.select2) { $('#reelSession').select2({ theme: 'bootstrap4', width: '100%' }); }
    } catch (e) { /* select2 optional */ }
}

function reEnrollEsc(v) {
    return (v === null || v === undefined) ? '' : String(v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Second line under a Re-Enrollment card: its Group / 1:1 / Other split.
// Label stays light, the number is bold — so "1:1" never reads as part of its count.
// Each part opens the same list, filtered to that learning program.
function reEnrollMixLine(g, o, x, metric, sess, titleBase) {
    function part(label, val, rt) {
        return '<a href="javascript:void(0)" class="reel-mixlink" data-cm="' + metric + '" data-sess="' + (sess || '') + '"'
            + ' data-rt="' + rt + '" data-title="' + reEnrollEsc(titleBase + ' · ' + label) + '">'
            + '<span class="reel-mixlab">' + label + '</span>'
            + '<b class="reel-mixval">' + Number(val || 0).toLocaleString() + '</b></a>';
    }
    return part('Group', g, 'GROUP') + part('1:1', o, 'ONE_TO_ONE') + part('Other', x, 'OTHER');
}

// Learning-platform breakdown shown inside the Fresh / Re-Enrollment and Timezone cards.
var REEL_PLATFORM_COLORS = {
    oneToOne: '#8A6FE0',
    group: '#2FAE7D',
    selfStudy: '#4F8DF0',
    selfStudyPlus: '#E8793D',
    flexy: '#E85690',
    dualDiploma: '#8B5FC0'
};

// summary key suffix + exact REGISTRATION_TYPE for each program
var REEL_PLATFORMS = [
    { lab: 'One to One Learning', rt: 'ONE_TO_ONE',      k: 'Oto',         c: 'oneToOne' },
    { lab: 'Group Learning',      rt: 'BATCH',           k: 'Batch',       c: 'group' },
    { lab: 'Self Study Learning', rt: 'SCHOLARSHIP',     k: 'Scholarship', c: 'selfStudy' },
    { lab: 'Self Study Plus',     rt: 'SSP',             k: 'Ssp',         c: 'selfStudyPlus' },
    { lab: 'Flexy Learning',      rt: 'ONE_TO_ONE_FLEX', k: 'Flex',        c: 'flexy' },
    { lab: 'Dual Diploma',        rt: 'DUAL_DIPLOMA',    k: 'Dual',        c: 'dualDiploma' }
];

// Raw REGISTRATION_TYPE from the list response -> label (same idea as sedRegLabel on the Enrollment Dashboard)
function reEnrollRegLabel(t) {
    switch ((t || '').toUpperCase()) {
        case 'BATCH': return 'Group Learning';
        case 'ONE_TO_ONE': return 'One-to-One Learning';
        case 'ONE_TO_ONE_FLEX': return 'Flexy Learning';
        case 'SCHOLARSHIP': return 'Accelerated Learning | Self Study';
        case 'SSP': return 'Self Study Plus';
        case 'DUAL_DIPLOMA': return 'Dual Diploma';
        default: return t || '';
    }
}

// Har card ka apna summary prefix — Fresh / Re-Enrollment / Timezone (+) / Timezone (-)
var REEL_MIX_PREFIX = { fresh: 'fr', reEnrollment: 're', tzPlus: 'ptz', tzMinus: 'mtz' };

function reEnrollPlatformMixLine(s, metric, sess, titleBase) {
    var pre = REEL_MIX_PREFIX[metric] || 're';
    var h = '';
    for (var i = 0; i < REEL_PLATFORMS.length; i++) {
        var p = REEL_PLATFORMS[i];
        var val = Number((s && s[pre + p.k]) || 0);
        var rt = 'RT:' + p.rt;
        var color = REEL_PLATFORM_COLORS[p.c];
        // 0 wali line click karne ka matlab nahi - plain text rakho
        if (!val) {
            h += '<span class="reel-mixdim px-3 py-1 rounded-20 bg-white">'
                + '<span class="reel-mixlab '+p.rt+'_TXT">' + p.lab + '</span>'
                + '<b class="reel-mixval '+p.rt+'_TXT">' + Number(val || 0).toLocaleString() + '</b></span>';
            continue;
        }
        h += '<a href="javascript:void(0)" class="reel-mixlink px-3 py-1 rounded-20 bg-white" data-cm="' + metric + '" data-sess="' + (sess || '') + '"'
            + ' data-rt="' + rt + '" data-title="' + reEnrollEsc(titleBase + ' \u00b7 ' + p.lab) + '">'
            + '<span class="reel-mixlab '+p.rt+'_TXT">' + p.lab + '</span>'
            + '<b class="reel-mixval '+p.rt+'_TXT">' + val.toLocaleString() + '</b></a>';
    }
    return h;
}

function reEnrollRenderCards(s) {
    // clickable count box -> opens the right-side list drawer for that metric
    function card(num, label, bg, color, metric, sess, title, prevSess, sub, wide) {
        return '<div class="reel-card reel-card-click' + (wide ? ' reel-card-wide' : '') + '" data-cm="' + (metric || '') + '" data-sess="' + (sess || '') + '" data-sp="' + (prevSess || '') + '" data-title="' + reEnrollEsc(title || label) + '" style="background:' + bg + '">'
            + '<div class="reel-cnum" style="color:' + color + '">' + Number(num || 0).toLocaleString() + '</div>'
            + '<div class="reel-clab" style="color:' + color + '">' + label + '</div>'
            + (sub ? '<div class="reel-cmix" style="color:' + color + '">' + sub + '</div>' : '')
            + '</div>';
    }
    var g1 = '<div class="reel-cgrp"><div class="reel-clabel">Total Students</div><div class="reel-cards">'
        + card(s.total, 'Total Students', '#eef2ff', '#3730a3', 'total')
        + card(s.todayFollowup, 'Today Followup', '#fff1f0', '#c0392b', 'todayFollowup', '', 'Today Followup')
        + '</div></div>'
        + '<div class="reel-cgrp"><div class="reel-cards">'
        + card(s.fresh, 'Fresh', '#e9f7ee', '#1f9d55', 'fresh', '', 'Fresh', '', reEnrollPlatformMixLine(s, 'fresh', '', 'Fresh'), true)
        + card(s.totalReEnroll, 'Re-Enrollment', '#eaf1ff', '#2b62d6', 'reEnrollment', '', 'Re-Enrollment', '', reEnrollPlatformMixLine(s, 'reEnrollment', '', 'Re-Enrollment'), true)
        + '</div></div>';
    // ---- Progression row : selected session base -> next session re-enrolled / pending (display-only) ----
    function pcard(num, label, bg, color, sub) {
        return '<div class="reel-card" style="background:' + bg + '">'
            + '<div class="reel-cnum" style="color:' + color + '">' + num + '</div>'
            + '<div class="reel-clab" style="color:' + color + '">' + label + '</div>'
            + (sub ? '<div class="reel-cmix" style="color:' + color + '">' + sub + '</div>' : '')
            + '</div>';
    }
    var g2 = '';
    if (s.progBase !== undefined && s.progBase !== null) {
        var pbase = Number(s.progBase || 0);
        var selName = ($('#reelSession option:selected').text() || '').replace(/\s*\(current\)\s*$/, '').trim();
        // clickable box: fresh students of the SAME year who booked advance / next-grade
        var faCard = (s.freshAdvance !== undefined && s.freshAdvance !== null)
            ? card(s.freshAdvance, 'Fresh → Re-Enrolled (same year)', '#fff4e5', '#b26a00', 'freshAdvance', '', 'Fresh → Re-Enrolled (same year)' + (selName ? (' · ' + selName) : ''))
            : pcard('—', 'Fresh → Re-Enrolled (same year)', '#fff4e5', '#c8a26a');
        var g12 = s.grade12 || null;
        if (!g12 && s.gradeBreakup) { for (var gi = 0; gi < s.gradeBreakup.length; gi++) { if ((s.gradeBreakup[gi].name || '') === 'Grade 12') { g12 = s.gradeBreakup[gi]; break; } } }
        var g12Sub = (g12 && g12.id)
            ? '<a href="javascript:void(0)" class="reel-mixlink" data-g12="1" data-id="' + reEnrollEsc(g12.id) + '" data-title="Active · Grade 12"><span class="reel-mixlab">Grade 12</span> <b class="reel-mixval">' + Number(g12.active || 0).toLocaleString() + '</b></a>'
            : '';
        var activeCard = card(pbase, 'Active Students', '#eef2ff', '#3730a3', 'total', '', 'Active Students' + (selName ? (' · ' + selName) : ''), '', g12Sub);
        var negSub = '<a href="javascript:void(0)" class="reel-mixlink" data-neg="1" data-title="Negative for Re-enrolment"><span class="reel-mixlab">Negative for Re-enrolment</span> <b class="reel-mixval">' + Number(s.negativeReEnroll || 0).toLocaleString() + '</b></a>';
        // second row: the two timezone cards, wide, split by learning program
        var tzRow = '<div class="reel-cards" style="margin-top:12px;">'
            + card(s.plusTz || 0, 'Timezone (+) · East', '#fdeaea', '#c0392b', 'tzPlus', '', 'Timezone (+) · East', '',
                reEnrollPlatformMixLine(s, 'tzPlus', '', 'Timezone (+)'), true)
            + card(s.minusTz || 0, 'Timezone (−) · West', '#fdeaea', '#c0392b', 'tzMinus', '', 'Timezone (−) · West', '',
                reEnrollPlatformMixLine(s, 'tzMinus', '', 'Timezone (−)'), true)
            + '</div>';
        if (s.progHasNext == 1) {
            var pre = Number(s.progReEnroll || 0);
            var ppend = Number(s.progPending || 0);
            var rePct = pbase > 0 ? (pre / pbase * 100) : 0;
            var pendPct = pbase > 0 ? (ppend / pbase * 100) : 0;
            var nextName = s.progNextName || 'next session';
            var head = 'Re-Enrollment Progression' + (selName ? (' · ' + selName) : '') + ' → ' + nextName;
            g2 = '<div class="reel-cgrp"><div class="reel-clabel">' + reEnrollEsc(head) + '</div><div class="reel-cards">'
                + activeCard
                + card(pre, 'Re-Enrolled · ' + rePct.toFixed(1) + '%', '#e7f6ec', '#16a34a', 'reEnrolledNext', '', 'Re-Enrolled · ' + (selName || 'selected session'), '', reEnrollMixLine(s.nxGroup, s.nxOneToOne, s.nxOther, 'reEnrolledNext', '', 'Re-Enrolled'))
                + card(ppend, 'Pending · ' + pendPct.toFixed(1) + '%', '#fdeaea', '#c0392b', 'pendingNext', '', 'Pending · ' + (selName || 'selected session'), '', negSub)
                + faCard
                + '</div>' + tzRow + '</div>';
        } else {
            var head2 = 'Re-Enrollment Progression' + (s.progPrevName ? (' · ' + s.progPrevName + ' → ') : ' · ') + (selName || '') + ' · no next session';
            g2 = '<div class="reel-cgrp"><div class="reel-clabel">' + reEnrollEsc(head2) + '</div><div class="reel-cards">'
                + activeCard
                + pcard('—', 'Re-Enrolled', '#eef1f4', '#98a2b3')
                + pcard('—', 'Pending', '#fdeaea', '#c0392b', negSub)
                + faCard
                + '</div>' + tzRow + '</div>';
        }
    }
    // ---- grade-wise + country-wise breakup (two tables in one row) ----
    var g3 = '';
    var gradeSec = reEnrollBreakupSection('Grade wise', 'Grade', 'grade', s.gradeBreakup);
    var countrySec = reEnrollBreakupSection('Country wise', 'Country', 'country', s.countryBreakup);
    var progressSec = reEnrollBreakupSection('Progress wise', 'Progress', 'progress', s.progressBreakup);
    var acadSec = reEnrollBreakupSection('Academic session ending', 'Month', 'acadEnd', s.acadEndBreakup);
    if (gradeSec || countrySec) {
        g3 += '<div class="reel-breakrow">' + gradeSec + countrySec + '</div>';
    }
    if (acadSec) {
        g3 += '<div class="reel-breakrow">' + acadSec + '</div>';
    }
    if (progressSec) {
        g3 += '<div class="reel-breakrow">' + progressSec + '</div>';
    }
    $('#reelCards').html(g1 + g2 + g3);
    reelAcadInitPickers();
}

// one breakup table (Grade wise / Country wise): Name | Active | Re-enroll (next) | % | Pending
// numeric cells are clickable -> open the popup list filtered to that grade/country + metric
function reEnrollBreakupSection(title, nameCol, kind, rows) {
    if (!rows) { return ''; }
    var isCountry = (kind === 'country');
    if (isCountry) { REEL_COUNTRY_ROWS = rows; }
    // Country-wise table has a student-level timezone toggle (All / +East / -West);
    // the picked mode swaps which numbers each country row shows and drills to that side only.
    var tzMode = isCountry ? (REEL_COUNTRY_TZMODE || '') : '';
    var suffix = tzMode === 'east' ? 'East' : tzMode === 'west' ? 'West' : '';
    var body = '', tActive = 0, tRe = 0, tPend = 0, tPos = 0;
    var isAcad = (kind === 'acadEnd');
    if (isAcad) { REEL_ACAD_DRILL = {}; }
    // an academic-end month (or the Total) opens its Grade wise / Country wise tables under the row
    function acadTog(id, name, label) {
        return ' reel-acad-tog" data-acad="' + id + '" data-acadname="' + reEnrollEsc(name) + '"><span class="reel-acad-chev">▶</span>' + label;
    }
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var active, re, pend, pos;
        if (tzMode === 'east') { active = Number(r.activeE || 0); re = Number(r.reEnrollE || 0); pend = Number(r.pendingE || 0); pos = Number(r.positiveE || 0); }
        else if (tzMode === 'west') { active = Number(r.activeW || 0); re = Number(r.reEnrollW || 0); pend = Number(r.pendingW || 0); pos = Number(r.positiveW || 0); }
        else { active = Number(r.active || 0); re = Number(r.reEnroll || 0); pend = Number(r.pending || 0); pos = Number(r.positive || 0); }
        // in a timezone view, hide countries that have nobody on that side
        if (tzMode && active === 0) { continue; }
        tActive += active; tRe += re; tPend += pend; tPos += pos;
        var pct = active > 0 ? (re / active * 100) : 0;
        var tier = pct >= 50 ? 'reel-b5' : pct >= 40 ? 'reel-b4' : pct >= 30 ? 'reel-b3' : pct >= 20 ? 'reel-b2' : pct > 0 ? 'reel-b1' : '';
        var id = reEnrollEsc(r.id || '');
        var nm = reEnrollEsc(r.name || '');
        function bcell(val, metric, cls) {
            return '<td class="reel-bclick ' + (cls || '') + '" data-bk="' + kind + '" data-id="' + id + '" data-metric="' + metric + '" data-name="' + nm + '">' + val + '</td>';
        }
        body += '<tr class="' + tier + '">'
            + '<td class="reel-bname' + (isAcad ? acadTog(reEnrollEsc(r.id || ''), r.name || '', reEnrollEsc(r.name || '-')) : '">' + reEnrollEsc(r.name || '-')) + '</td>'
            + bcell(active.toLocaleString(), 'total' + suffix)
            + bcell(re.toLocaleString(), 'reEnrolledNext' + suffix)
            + '<td class="reel-bpct">' + pct.toFixed(1) + '%</td>'
            + bcell(pend.toLocaleString(), 'pendingNext' + suffix)
            + bcell(pos.toLocaleString(), 'positiveNext' + suffix, 'reel-bpos')
            + '</tr>';
    }
    if (!body) { body = '<tr><td colspan="6" class="reel-bempty">No data</td></tr>'; }
    var tPct = tActive > 0 ? (tRe / tActive * 100) : 0;
    // the academic-end card's totals open the whole month range too
    function tcell(val, metric) {
        return isAcad && val > 0 ? '<th class="reel-bclick" data-bk="acadEnd" data-id="' + reelAcadId() + '" data-metric="' + metric + '" data-name="' + reelAcadRangeName() + '">' + val.toLocaleString() + '</th>'
            : '<th>' + val.toLocaleString() + '</th>';
    }
    // grand totals sit in their own grey row above the blue heading row
    var totalRow = '<tr class="reel-btotr">'
        + (isAcad && tActive > 0 ? '<th class="' + acadTog(reelAcadId(), reelAcadRangeName(), 'Total').slice(1) + '</th>' : '<th>Total</th>')
        + tcell(tActive, 'total')
        + tcell(tRe, 'reEnrolledNext')
        + '<th>' + tPct.toFixed(1) + '%</th>'
        + tcell(tPend, 'pendingNext')
        + tcell(tPos, 'positiveNext')
        + '</tr>';
    var toggle = isCountry ? reEnrollCountryTzToggle(tzMode) : isAcad ? reelAcadToggle() : '';
    return '<div class="reel-breakcol"' + (isCountry ? ' id="reelCountryCol"' : isAcad ? ' id="reelAcadCol"' : '') + '>'
        + '<div class="reel-bhead">' + reEnrollEsc(title) + toggle + '</div>'
        + '<div class="reel-bwrap"><table class="reel-btbl"><thead>'
        + totalRow
        + '<tr class="reel-blblr">'
        + '<th>' + reEnrollEsc(nameCol) + '</th><th>Active</th><th>Re-enrolled</th><th>%</th><th>Pending</th>'
        + '<th title="Pending minus those marked Negative for Re-enrolment">Positive</th>'
        + '</tr></thead><tbody>' + body + '</tbody></table></div>'
        + '</div>';
}

// "Dec 2026" or "Dec 2026 – Mar 2027" for the card's current range (popup title)
function reelAcadRangeName() {
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var nm = function (ym) { var p = ym.split('-'); return m[Number(p[1]) - 1] + ' ' + p[0]; };
    var p = reelAcadId().split('_');
    return nm(p[0]) + (p[1] ? ' – ' + nm(p[1]) : '');
}

// This Month / Next Month / Custom pills (and the From / To month pickers for Custom) in the card header
function reelAcadToggle() {
    function pill(mode, label) {
        return '<a href="javascript:void(0)" class="reel-tzpill reel-acadpill' + (REEL_ACAD_MODE === mode ? ' reel-tzpill-on' : '') + '" data-acadmode="' + mode + '">' + label + '</a>';
    }
    var custom = REEL_ACAD_MODE === 'custom'
        ? '<span class="reel-acadrange">From <input type="text" id="reelAcadFrom" readonly> To <input type="text" id="reelAcadTo" readonly></span>' : '';
    return '<span class="reel-acadbar">' + custom + pill('this', 'This Month') + pill('next', 'Next Month') + pill('custom', 'Custom') + '</span>';
}

// month pickers of the Custom range; a picked month reloads the card
function reelAcadInitPickers() {
    if (REEL_ACAD_MODE !== 'custom' || !($.fn && $.fn.datepicker)) { return; }
    function ymDate(ym) { var p = ym.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, 1); }
    function bind(sel, key) {
        $(sel).datepicker({ autoclose: true, format: 'M yyyy', minViewMode: 1, orientation: 'bottom' })
            .datepicker('update', ymDate(key === 'from' ? REEL_ACAD_FROM : REEL_ACAD_TO))
            .on('changeDate', function (e) {
                if (!e.date) { return; }
                var ym = e.date.getFullYear() + '-' + ('0' + (e.date.getMonth() + 1)).slice(-2);
                if (key === 'from') { REEL_ACAD_FROM = ym; } else { REEL_ACAD_TO = ym; }
                if (REEL_ACAD_FROM > REEL_ACAD_TO) { var t = REEL_ACAD_FROM; REEL_ACAD_FROM = REEL_ACAD_TO; REEL_ACAD_TO = t; }
                reelAcadFetch();
            });
    }
    bind('#reelAcadFrom', 'from');
    bind('#reelAcadTo', 'to');
}

// reload only the "Academic session ending" card for the picked months (same page filters)
function reelAcadFetch() {
    var req = getRequestForReEnrollment(0);
    req.acadEndOnly = 1;
    var fail = function () { $('#reelAcadCol .reel-btbl tbody').html('<tr><td colspan="6" class="reel-bempty">Unable to load data.</td></tr>'); };
    $('#reelAcadCol .reel-btbl tbody').html('<tr><td colspan="6" class="reel-bempty">Loading…</td></tr>');
    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            if (data['status'] == '3') { redirectLoginPage(); return; }
            if (data['status'] == '0' || data['status'] == '2') { fail(); return; }
            $('#reelAcadCol').replaceWith(reEnrollBreakupSection('Academic session ending', 'Month', 'acadEnd', data.acadEndBreakup || []));
            reelAcadInitPickers();
        },
        error: fail
    });
}

// opens (or closes) the Grade wise + Country wise tables for one academic-end month or the whole range, under its row
function reelAcadDrillToggle($cell) {
    var id = $cell.attr('data-acad'), name = $cell.attr('data-acadname') || '';
    var $row = $cell.closest('tr');
    var $tbody = $cell.closest('table').children('tbody');   // the outer table's own body, not a drill table's
    var $open = $tbody.children('.reel-acad-exp').filter(function () { return $(this).attr('data-acad') === id; });
    if ($open.length) {
        $open.remove();
        $cell.find('.reel-acad-chev').text('▶');
        return;
    }
    $cell.find('.reel-acad-chev').text('▼');
    var $exp = $('<tr class="reel-acad-exp"><td colspan="6"><div class="reel-bempty">Loading…</div></td></tr>').attr('data-acad', id).attr('data-acadname', name);
    // a month opens under its own row; the Total (in the table head) opens at the top of the body
    if ($row.parent().is('tbody')) { $row.after($exp); } else { $tbody.prepend($exp); }
    var show = function (d) {
        $exp.children('td').html('<div class="reel-breakrow">'
            + reEnrollBreakupSection('Grade wise · ' + name, 'Grade', 'grade', d.grade)
            + reEnrollBreakupSection('Country wise · ' + name, 'Country', 'acadCountry', d.country) + '</div>');
    };
    if (REEL_ACAD_DRILL[id]) { show(REEL_ACAD_DRILL[id]); return; }
    var acad = reelAcadDates(id);
    var req = getRequestForReEnrollment(0);
    req.acadEndDrill = 1; req.acadFrom = acad.from; req.acadTo = acad.to;
    var fail = function () { $exp.children('td').html('<div class="reel-bempty">Unable to load data.</div>'); };
    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            if (data['status'] == '3') { redirectLoginPage(); return; }
            if (data['status'] == '0' || data['status'] == '2') { fail(); return; }
            REEL_ACAD_DRILL[id] = { grade: data.gradeBreakup || [], country: data.countryBreakup || [] };
            show(REEL_ACAD_DRILL[id]);
        },
        error: fail
    });
}

// the All / +East / -West pill toggle shown in the Country-wise header
function reEnrollCountryTzToggle(tzMode) {
    function pill(mode, label) {
        var on = ((tzMode || '') === mode);
        return '<a href="javascript:void(0)" class="reel-tzpill' + (on ? ' reel-tzpill-on' : '') + '" data-tzmode="' + mode + '">' + label + '</a>';
    }
    return '<span class="reel-tztoggle">' + pill('', 'All') + pill('east', 'Timezone (+) · East') + pill('west', 'Timezone (−) · West') + '</span>';
}

// Advance column has three states: ADV = advance / seat booked, SUCCESS = paid re-enrollment
// (normal fee on a real enrollment row), N = neither. 'Y' is the old flag, kept for safety.
function reEnrollAdvLabel(v) {
    if (v === 'ADV' || v === 'Y') { return 'Advance Paid'; }
    if (v === 'SUCCESS') { return 'Success'; }
    return 'No';
}
function reEnrollAdvBadge(v) {
    var cls = (v === 'ADV' || v === 'Y') ? 'reel-adv-y' : (v === 'SUCCESS') ? 'reel-adv-s' : 'reel-adv-n';
    return '<span class="reel-badge ' + cls + '">' + reEnrollAdvLabel(v) + '</span>';
}

// builds the <tr> rows HTML (shared by the main table and the count-box list drawer)
function reEnrollRowsHtml(rows, srBase) {
    var h = '';
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var adv = reEnrollAdvBadge(r.advPayment);
        var prog = (r.avgProgress === '' || r.avgProgress === null) ? '-' : (r.avgProgress + '%');
        var idCell = reEnrollEsc(r.rollNo || '-');
        if (r.studentStandardId) {
            idCell = '<a href="javascript:void(0)" class="reel-stu-link" data-ssid="' + r.studentStandardId + '" data-uid="' + (r.userId || '') + '" data-roll="' + reEnrollEsc(r.rollNo || '') + '" data-name="' + reEnrollEsc(r.name || '') + '" data-grade="' + reEnrollEsc(r.grade || '') + '" data-reg="' + reEnrollEsc(r.regType || '') + '" data-enrol="' + reEnrollEsc(r.enrolType || '') + '">' + reEnrollEsc(r.rollNo || '-') + '</a>';
        }
        // grouped columns: Name(+Grade/Email/Contact), Parent(+Email/Contact), Reg(+Enrolment), Academic(Start/End)
        var nameCell = '<div style="font-weight:600;">' + reEnrollEsc(r.name || '-') + '</div>'
            + reEnrollSub('Grade', r.grade) + reEnrollSub('Email', r.email) + reEnrollSub('Contact', r.contact);
        var parentCell = '<div style="font-weight:600;">' + reEnrollEsc(r.parentName || '-') + '</div>'
            + reEnrollSub('Email', r.parentEmail) + reEnrollSub('Contact', r.parentContact) + reEnrollSub('Country', r.country, true);
        var regCell = reEnrollSub('Reg', reEnrollRegLabel(r.regType), true) + reEnrollSub('Enrolment', r.enrolType);
        var datesCell = reEnrollSub('Pay Date', r.payDate, true) + reEnrollSub('Acad Start', r.semStart || r.acadStart)
            + reEnrollSub('Acad End', r.acadEnd) + reEnrollSub('Transcript', r.transcriptIssue);
        var statusCell = reEnrollSub('Progress', prog, true) + reEnrollSub('Profile', r.profileStatus) + reEnrollSub('Last Logout', r.lastLogout);
        h += '<tr>'
            + '<td class="reel-n">' + (srBase + i + 1) + '</td>'
            + '<td>' + idCell + '</td>'
            + '<td>' + nameCell + '</td>'
            + '<td>' + parentCell + '</td>'
            + '<td class="'+r.regType+'_BG">' + regCell + '</td>'
            + '<td>' + datesCell + '</td>'
            + '<td>' + statusCell + '</td>'
            + '<td>' + adv + '</td>'
            + '<td class="reel-ls-cell">' + reEnrollLastStatusCell(r) + '</td>'
            + '</tr>';
    }
    return h;
}

// one labeled sub-line inside a grouped cell: small muted label + value (value bold when bold=true)
function reEnrollSub(label, v, bold) {
    var val = (v === null || v === undefined || v === '') ? '-' : reEnrollEsc(String(v));
    if (bold) { val = '<b style="color:#1f2937;">' + val + '</b>'; }
    return '<div style="font-size:11px;line-height:1.35;color:#475467;"><span style="color:#98a2b3;">' + label + ':</span> ' + val + '</div>';
}

// remarks HTML ke saath save hote hain, plain text nikal lo
function reEnrollPlainText(v) {
    if (v === null || v === undefined) { return ''; }
    return String(v)
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<\/(p|div|li)>/gi, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
        .replace(/\s+/g, ' ')
        .trim();
}

var REEL_LS_SEQ = 0;
var REEL_LS_SHORT = 70; // itne chars ke baad "more" dikhega

// status badge + kisne/kab + short remark ("more" se pura); negative = red
function reEnrollLastStatusCell(r) {
    r = r || {};
    var s = String(r.lastStatus || '').trim();
    var by = String(r.lastStatusBy || '').trim();
    var at = String(r.lastStatusAt || '').trim();
    var rem = reEnrollPlainText(r.lastStatusRemark);
    if (!s && !by && !at && !rem) { return '<span class="reel-lsbadge reel-ls-none">—</span>'; }

    var h = '';
    if (s) {
        var cls = /negative/i.test(s) ? 'reel-ls-neg' : 'reel-ls-set';
        h += '<span class="reel-lsbadge ' + cls + '">' + reEnrollEsc(s) + '</span>';
    }
    if (by || at) {
        h += '<div class="reel-ls-meta">' + reEnrollEsc(by || '—')
            + (at ? ' <span class="reel-ls-dot">·</span> ' + reEnrollEsc(at) : '') + '</div>';
    }
    if (rem) {
        if (rem.length > REEL_LS_SHORT) {
            var id = 'reelLs' + (++REEL_LS_SEQ);
            h += '<div class="reel-ls-rem">'
                + '<span id="' + id + 's">' + reEnrollEsc(rem.substring(0, REEL_LS_SHORT)) + '…</span>'
                + '<span id="' + id + 'f" style="display:none;">' + reEnrollEsc(rem) + '</span> '
                + '<a href="javascript:void(0)" class="reel-ls-more" data-lsid="' + id + '">more</a>'
                + '</div>';
        } else {
            h += '<div class="reel-ls-rem">' + reEnrollEsc(rem) + '</div>';
        }
    }
    return h;
}

// delegated, taki re-render ke baad bhi chale
$(document).on('click', '.reel-ls-more', function () {
    var id = $(this).data('lsid');
    var $full = $('#' + id + 'f');
    var open = $full.is(':visible');
    $full.toggle(!open);
    $('#' + id + 's').toggle(open);
    $(this).text(open ? 'more' : 'less');
});

function reEnrollRenderRows(rows, pageNumber, pageSize) {
    if (!rows.length) {
        $('#reelBody').html('<tr><td colspan="9" class="reel-empty">No students found for the selected filters.</td></tr>');
        return;
    }
    $('#reelBody').html(reEnrollRowsHtml(rows, (pageNumber || 0) * (pageSize || 25)));
}

function reEnrollRenderCount(total, pageNumber, pageSize) {
    if (total === 0) { $('#reelCount').text('0 students'); return; }
    var from = pageNumber * pageSize + 1;
    var to = Math.min((pageNumber + 1) * pageSize, total);
    $('#reelCount').text('Showing ' + from + ' to ' + to + ' of ' + total.toLocaleString() + ' students');
}

function reEnrollRenderPager(total, pageNumber, pageSize) {
    var pages = Math.ceil(total / pageSize);
    if (pages <= 1) { $('#reelPager').html(''); return; }
    function li(label, page, opts) {
        opts = opts || {};
        var cls = 'page-item' + (opts.active ? ' active' : '') + (opts.disabled ? ' disabled' : '');
        var a = opts.disabled ? '<span class="page-link">' + label + '</span>'
            : '<a class="page-link" href="javascript:void(0)" data-page="' + page + '">' + label + '</a>';
        return '<li class="' + cls + '">' + a + '</li>';
    }
    var h = '';
    h += li('Prev', pageNumber - 1, { disabled: pageNumber <= 0 });
    var start = Math.max(0, pageNumber - 2);
    var end = Math.min(pages - 1, pageNumber + 2);
    if (start > 0) { h += li('1', 0, {}); if (start > 1) { h += li('…', 0, { disabled: true }); } }
    for (var p = start; p <= end; p++) { h += li(String(p + 1), p, { active: p === pageNumber }); }
    if (end < pages - 1) { if (end < pages - 2) { h += li('…', 0, { disabled: true }); } h += li(String(pages), pages - 1, {}); }
    h += li('Next', pageNumber + 1, { disabled: pageNumber >= pages - 1 });
    $('#reelPager').html(h);
}

// ---- Export (CSV / Excel) — fetches ALL rows for the CURRENT filters, then downloads client-side ----
// column order matches the on-screen table (Sr. No. added first).
var REEL_EXPORT_COLS = [
    { h: 'Sr. No.' },
    { h: 'Student ID', k: 'rollNo' },
    { h: 'Name', k: 'name' },
    { h: 'Email', k: 'email' },
    { h: 'Contact', k: 'contact' },
    { h: 'Parent Name', k: 'parentName' },
    { h: 'Parent Email', k: 'parentEmail' },
    { h: 'Parent Contact', k: 'parentContact' },
    { h: 'Country', k: 'country' },
    { h: 'Grade', k: 'grade' },
    { h: 'Reg Type', k: 'regType' },
    { h: 'Enrolment Type', k: 'enrolType' },
    { h: 'Pay Date', k: 'payDate' },
    { h: 'Academic Start', k: 'semStart' },
    { h: 'Academic End', k: 'acadEnd' },
    { h: 'Transcript Issue', k: 'transcriptIssue' },
    { h: 'Avg Progress', k: 'avgProgress' },
    { h: 'Profile Status', k: 'profileStatus' },
    { h: 'Last Logout', k: 'lastLogout' },
    { h: 'Payment', k: 'advance' },
    { h: 'Last Status', k: 'lastStatus' },
    { h: 'Last Status By', k: 'lastStatusBy' },
    { h: 'Last Status On', k: 'lastStatusAt' },
    { h: 'Last Status Remark', k: 'lastStatusRemark' }
];

function reEnrollExportVal(r, col, idx) {
    if (col.h === 'Sr. No.') { return String(idx + 1); }
    if (col.h === 'Academic Start') { return (r.semStart || r.acadStart || ''); }
    if (col.h === 'Avg Progress') {
        return (r.avgProgress === '' || r.avgProgress === null || r.avgProgress === undefined) ? '' : (r.avgProgress + '%');
    }
    if (col.h === 'Reg Type') { return reEnrollRegLabel(r.regType); }
    if (col.h === 'Payment') { return reEnrollAdvLabel(r.advPayment); }
    if (col.h === 'Last Status Remark') { return reEnrollPlainText(r.lastStatusRemark); }
    var v = r[col.k];
    return (v === null || v === undefined) ? '' : String(v);
}

function reEnrollExport(type) {
    var $btn = (type === 'csv') ? $('#reelExportCsv') : $('#reelExportExcel');
    if ($btn.data('busy')) { return; }
    var orig = $btn.html();
    $btn.data('busy', true).addClass('disabled').html('<i class="fa fa-spinner fa-spin"></i>&nbsp;Preparing…');

    // request all matching rows for the current filters (page 0, big page size)
    var req = getRequestForReEnrollment(0);
    req.pageSize = Math.max(1, Number(REEL_TOTAL) || 0) || 100000;
    if (req.pageSize > 100000) { req.pageSize = 100000; }
    delete req.knownTotal;

    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            $btn.data('busy', false).removeClass('disabled').html(orig);
            if (data && data['status'] == '3') { redirectLoginPage(); return; }
            var rows = (data && data.data) ? data.data : [];
            if (!rows.length) { alert('No records to export for the selected filters.'); return; }
            if (type === 'csv') { reEnrollDownloadCsv(rows); }
            else { reEnrollDownloadExcel(rows); }
        },
        error: function () {
            $btn.data('busy', false).removeClass('disabled').html(orig);
            if (typeof checkonlineOfflineStatus === 'function' && checkonlineOfflineStatus()) { return; }
            alert('Unable to export. Please retry.');
        }
    });
}

function reEnrollCsvCell(v) {
    return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
}

function reEnrollExportFileName(ext) {
    var d = new Date();
    var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    return 're-enrollment-list-' + stamp + '.' + ext;
}

function reEnrollTriggerDownload(blob, fileName) {
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { try { URL.revokeObjectURL(link.href); } catch (e) {} }, 1000);
}

function reEnrollDownloadCsv(rows) {
    var lines = [REEL_EXPORT_COLS.map(function (c) { return reEnrollCsvCell(c.h); }).join(',')];
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        lines.push(REEL_EXPORT_COLS.map(function (c) { return reEnrollCsvCell(reEnrollExportVal(r, c, i)); }).join(','));
    }
    // BOM so Excel opens UTF-8 (accents in names) correctly
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    reEnrollTriggerDownload(blob, reEnrollExportFileName('csv'));
}

function reEnrollDownloadExcel(rows) {
    var html = '<table border="1"><thead><tr>';
    for (var c = 0; c < REEL_EXPORT_COLS.length; c++) { html += '<th>' + reEnrollEsc(REEL_EXPORT_COLS[c].h) + '</th>'; }
    html += '</tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        html += '<tr>';
        for (var j = 0; j < REEL_EXPORT_COLS.length; j++) {
            // prefix with a space keeps Excel from mangling long IDs / +country codes into numbers
            html += '<td style="mso-number-format:\'\\@\'">' + reEnrollEsc(reEnrollExportVal(r, REEL_EXPORT_COLS[j], i)) + '</td>';
        }
        html += '</tr>';
    }
    html += '</tbody></table>';
    var blob = new Blob(['<html><head><meta charset="utf-8"></head><body>' + html + '</body></html>'], { type: 'application/vnd.ms-excel' });
    reEnrollTriggerDownload(blob, reEnrollExportFileName('xls'));
}

// pull the real profile avatar + view/WhatsApp icons from the reused payment-report card
// (the .card-header-title strip is hidden via CSS) into our compact drawer header — full pic2 strip.
function reEnrollFillHeaderFromCard() {
    try {
        var $img = $('#reelStuBody .user-header-img').first();
        if ($img.length && $img.attr('src')) {
            $('#reelStuAvatar').attr('src', $img.attr('src')).show();
        }
        var $strip = $('#reelStuBody .card-header-title').first();
        var $icons = $strip.find('a[data-original-title="view profile"], a[data-original-title="Open WhatsApp chat"]');
        if ($icons.length) {
            // clone keeps the inline onclick handlers (global fns already loaded with the card)
            $('#reelStuIcons').empty().append($icons.clone());
            try { $('#reelStuIcons [data-toggle="tooltip"]').tooltip({ html: true }); } catch (e) {}
        }
    } catch (e) { /* header enrichment is best-effort */ }
}

/* ============================================================
   Count-box list drawer — opens the paged list for a clicked box.
   ============================================================ */
function reelCardListOpen(cm, sess, title, preset, prevSess) {
    REEL_CARD_LIST_CM = cm || '';
    REEL_CARD_LIST_SESS = sess || '';
    REEL_CARD_LIST_PREV = prevSess || '';
    REEL_CARD_LIST_REG = (preset && preset.regType) || '';
    REEL_CARD_LIST_ACAD = (preset && preset.acadEnd) || '';
    REEL_CARD_LIST_TITLE = title || 'Students';
    REEL_CARD_LIST_TOTAL = 0;
    REEL_CARD_SORT_BY = ''; REEL_CARD_SORT_DIR = 'asc'; reelUpdateSortIndicators();
    $('#reelListTitle').html(reEnrollEsc(REEL_CARD_LIST_TITLE) + '<span id="reelListClock"></span>');
    reelClearCountryClock();
    if (preset && preset.countryName) { reelStartCountryClock(preset.countryName); }
    $('#reelListSub').html('&nbsp;');
    $('#reelCardBody').html('<tr><td colspan="9" class="reel-empty">Loading…</td></tr>');
    $('#reelCardPager').html('');
    reelCardInitFilters(preset);
    $('#reelListOverlay').addClass('show');
    $('#reelListDrawer').addClass('show');
    reelCardListFetch(0);
}

// build the popup's own filters (country/grade searchable multi-select, progress, advance)
// preset (optional): {grade:[ids]} or {country:[ids]} to pre-apply a grade/country filter
function reelCardInitFilters(preset) {
    REEL_CARD_FILTERS_READY = false;   // suppress change-handler while we (re)build the controls
    // populate options once
    function fill($sel, items) {
        var h = '';
        for (var i = 0; i < (items || []).length; i++) { h += '<option value="' + reEnrollEsc(items[i].id) + '">' + reEnrollEsc(items[i].text) + '</option>'; }
        $sel.html(h);
    }
    fill($('#reelCardCountry'), REEL_COUNTRIES);
    fill($('#reelCardGrade'), REEL_GRADES);
    // start fresh: country/grade cleared; progress/advance inherit the outer selection so the popup matches the card
    // (a progress preset from the "Progress wise" section overrides the inherited value)
    $('#reelCardProgress').val((preset && preset.progress != null) ? preset.progress : ($('#reelProgress').val() || ''));
    $('#reelCardAdv').val($('#reelAdv').val() || '');
    $('#reelCardExWd').prop('checked', $('#reelExWd').is(':checked'));
    $('#reelCardSearch').val($('#reelSearch').val() || '');
    var stPreset = (preset && preset.reStatus != null)
        ? (Array.isArray(preset.reStatus) ? preset.reStatus : [preset.reStatus])
        : ($('#reelReStatus').val() || []);
    var gradeVal = (preset && preset.grade) ? preset.grade : null;
    var countryVal = (preset && preset.country) ? preset.country : null;
    try {
        if ($.fn && $.fn.select2) {
            $('#reelCardCountry').select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All countries', allowClear: true, dropdownParent: $('#reelListDrawer') });
            $('#reelCardGrade').select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All grades', allowClear: true, dropdownParent: $('#reelListDrawer') });
            $('#reelCardReStatus').select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All Status', allowClear: true, dropdownParent: $('#reelListDrawer') });
            $('#reelCardCountry').val(countryVal).trigger('change.select2');
            $('#reelCardGrade').val(gradeVal).trigger('change.select2');
            $('#reelCardReStatus').val(stPreset).trigger('change.select2');
        } else {
            $('#reelCardCountry').val(countryVal || []);
            $('#reelCardGrade').val(gradeVal || []);
            $('#reelCardReStatus').val(stPreset || []);
        }
    } catch (e) { /* select2 optional */ }
    try { if (typeof refreshCustomFieldState === 'function') { refreshCustomFieldState($('#reelListDrawer')); } } catch (e) {}
    REEL_CARD_FILTERS_READY = true;
}

// neutral ↕ on every sortable header; the active column shows a bold white ↑ / ↓ (drawer; header bg is blue)
function reelUpdateSortIndicators() {
    $('#reelListDrawer .reel-sort-ind').each(function () {
        var k = $(this).attr('data-k');
        if (REEL_CARD_SORT_BY === k) {
            $(this).text(REEL_CARD_SORT_DIR === 'asc' ? '↑' : '↓').css({ color: '#ffffff', 'font-weight': '700', 'font-size': '14px' });
        } else {
            $(this).text('↕').css({ color: 'rgba(255,255,255,0.6)', 'font-weight': '400', 'font-size': '11px' });
        }
    });
}

// same, for the main Re-Enrollment List page table
function reelUpdateMainSortIndicators() {
    $('#reelMainList .reel-msort-ind').each(function () {
        var k = $(this).attr('data-k');
        if (REEL_SORT_BY === k) {
            $(this).text(REEL_SORT_DIR === 'asc' ? '↑' : '↓').css({ color: '#ffffff', 'font-weight': '700', 'font-size': '14px' });
        } else {
            $(this).text('↕').css({ color: 'rgba(255,255,255,0.6)', 'font-weight': '400', 'font-size': '11px' });
        }
    });
}

function reelCardListFetch(pageNumber) {
    var page = pageNumber || 0;
    var req = getRequestForReEnrollment(page);
    req.cardMetric = REEL_CARD_LIST_CM;                       // the clicked box's metric
    if (REEL_CARD_LIST_SESS) { req.sessionId = parseInt(REEL_CARD_LIST_SESS, 10) || req.sessionId; }
    if (REEL_CARD_LIST_PREV) { req.prevSessionId = parseInt(REEL_CARD_LIST_PREV, 10) || 0; }
    // popup's own filters
    req.country = ($('#reelCardCountry').val() || []);
    var cardGrades = ($('#reelCardGrade').val() || []);
    if (cardGrades.length) { req.grade = cardGrades; req.gradeMode = 'in'; }
    req.pageSize = parseInt($('#reelCardPageSize').val(), 10) || 25;
    req.exWithdrawn = $('#reelCardExWd').is(':checked') ? 1 : 0;
    if (REEL_CARD_LIST_REG) { req.regType = REEL_CARD_LIST_REG; }
    reelCardApplyAcad(req);
    req.progress = ($('#reelCardProgress').val() || '');
    req.advPayment = ($('#reelCardAdv').val() || '');
    req.search = (($('#reelCardSearch').val() || '').trim());
    req.reStatus = ($('#reelCardReStatus').val() || []);
    if (REEL_CARD_SORT_BY) { req.sortBy = REEL_CARD_SORT_BY; req.sortDir = REEL_CARD_SORT_DIR; }
    if (page > 0) { req.knownTotal = REEL_CARD_LIST_TOTAL; } else { delete req.knownTotal; }
    $('#reelCardBody').html('<tr><td colspan="9" class="reel-empty">Loading…</td></tr>');
    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            if (data['status'] == '3') { redirectLoginPage(); return; }
            if (data['status'] == '0' || data['status'] == '2') {
                $('#reelCardBody').html('<tr><td colspan="9" class="reel-empty">Unable to load data.</td></tr>');
                return;
            }
            if (page === 0) { REEL_CARD_LIST_TOTAL = Number(data.count || 0); }
            var rows = data.data || [];
            var pageSize = req.pageSize || 25;
            if (!rows.length) {
                $('#reelCardBody').html('<tr><td colspan="9" class="reel-empty">No students found.</td></tr>');
            } else {
                $('#reelCardBody').html(reEnrollRowsHtml(rows, page * pageSize));
            }
            try { $('#reelListDrawer .reel-tablewrap').scrollTop(0).scrollLeft(0); } catch (e) {}
            var from = REEL_CARD_LIST_TOTAL === 0 ? 0 : (page * pageSize + 1);
            var to = Math.min(REEL_CARD_LIST_TOTAL, page * pageSize + rows.length);
            $('#reelListSub').text('Showing ' + from + ' to ' + to + ' of ' + REEL_CARD_LIST_TOTAL.toLocaleString() + ' students');
            reelCardListRenderPager(REEL_CARD_LIST_TOTAL, page, pageSize);
        },
        error: function () {
            if (typeof checkonlineOfflineStatus === 'function' && checkonlineOfflineStatus()) { return; }
            $('#reelCardBody').html('<tr><td colspan="9" class="reel-empty">Unable to load data. Please retry.</td></tr>');
        }
    });
}

// DIRECTOR-only: export ALL rows matching the popup's current card + filters to Excel.
// Reuses the same request shape as reelCardListFetch (page 0, big page size) and the shared
// reEnrollDownloadExcel() writer used by the main list.
function reelCardExport(type) {
    var $btn = $('#reelCardExportExcel');
    if ($btn.data('busy')) { return; }
    var orig = $btn.html();
    $btn.data('busy', true).addClass('disabled').html('<i class="fa fa-spinner fa-spin"></i>&nbsp;Preparing…');

    var req = getRequestForReEnrollment(0);
    req.cardMetric = REEL_CARD_LIST_CM;
    if (REEL_CARD_LIST_SESS) { req.sessionId = parseInt(REEL_CARD_LIST_SESS, 10) || req.sessionId; }
    if (REEL_CARD_LIST_PREV) { req.prevSessionId = parseInt(REEL_CARD_LIST_PREV, 10) || 0; }
    req.country = ($('#reelCardCountry').val() || []);
    var cardGrades = ($('#reelCardGrade').val() || []);
    if (cardGrades.length) { req.grade = cardGrades; req.gradeMode = 'in'; }
    req.exWithdrawn = $('#reelCardExWd').is(':checked') ? 1 : 0;
    if (REEL_CARD_LIST_REG) { req.regType = REEL_CARD_LIST_REG; }
    reelCardApplyAcad(req);
    req.progress = ($('#reelCardProgress').val() || '');
    req.advPayment = ($('#reelCardAdv').val() || '');
    req.search = (($('#reelCardSearch').val() || '').trim());
    req.reStatus = ($('#reelCardReStatus').val() || []);
    req.pageSize = Math.max(1, Number(REEL_CARD_LIST_TOTAL) || 0) || 100000;
    if (req.pageSize > 100000) { req.pageSize = 100000; }
    delete req.knownTotal;

    $.ajax({
        type: 'POST',
        contentType: APPLICATION_JSON_VALUE,
        url: getURLForHTML('dashboard', 're-enrollment-list'),
        data: JSON.stringify(req),
        dataType: 'json',
        cache: false,
        timeout: 600000,
        success: function (data) {
            $btn.data('busy', false).removeClass('disabled').html(orig);
            if (data && data['status'] == '3') { redirectLoginPage(); return; }
            var rows = (data && data.data) ? data.data : [];
            if (!rows.length) { alert('No records to export for the selected filters.'); return; }
            reEnrollDownloadExcel(rows);
        },
        error: function () {
            $btn.data('busy', false).removeClass('disabled').html(orig);
            if (typeof checkonlineOfflineStatus === 'function' && checkonlineOfflineStatus()) { return; }
            alert('Unable to export. Please retry.');
        }
    });
}

function reelCardListRenderPager(total, pageNumber, pageSize) {
    var pages = Math.max(1, Math.ceil(total / (pageSize || 25)));
    if (pages <= 1) { $('#reelCardPager').html(''); return; }
    function li(label, page, opt) {
        opt = opt || {};
        var cls = 'page-item' + (opt.disabled ? ' disabled' : '') + (opt.active ? ' active' : '');
        var a = opt.disabled
            ? '<span class="page-link">' + label + '</span>'
            : '<a class="page-link" href="javascript:void(0)" data-page="' + page + '">' + label + '</a>';
        return '<li class="' + cls + '">' + a + '</li>';
    }
    var h = '';
    h += li('Prev', pageNumber - 1, { disabled: pageNumber <= 0 });
    var start = Math.max(0, pageNumber - 2);
    var end = Math.min(pages - 1, pageNumber + 2);
    if (start > 0) { h += li('1', 0, {}); if (start > 1) { h += li('…', 0, { disabled: true }); } }
    for (var p = start; p <= end; p++) { h += li(String(p + 1), p, { active: p === pageNumber }); }
    if (end < pages - 1) { if (end < pages - 2) { h += li('…', 0, { disabled: true }); } h += li(String(pages), pages - 1, {}); }
    h += li('Next', pageNumber + 1, { disabled: pageNumber >= pages - 1 });
    $('#reelCardPager').html(h);
}

function reEnrollLoadStatusOptions() {
    try {
        $.ajax({
            type: 'POST',
            contentType: (typeof APPLICATION_JSON_VALUE !== 'undefined' ? APPLICATION_JSON_VALUE : 'application/json'),
            url: getURLForCommon('masters'),
            data: JSON.stringify(getRequestForMaster('reelFilterBox', 'LEAD-STATUS-LIST', 'RE-EN')),
            dataType: 'json',
            cache: false,
            timeout: 600000,
            success: function (data) {
                if (!data || data.status == '0' || data.status == '2' || !data.mastersData || !data.mastersData.data) { return; }
                var opts = '';
                $.each(data.mastersData.data, function (k, v) {
                    var val = (v && v.value != null) ? v.value : '';
                    if (!val) { return; }
                    opts += '<option value="' + reEnrollEsc(val) + '">' + reEnrollEsc(val) + '</option>';
                });
                $('#reelReStatus').html(opts);
                $('#reelCardReStatus').html(opts);
                try { if ($.fn && $.fn.select2) { $('#reelReStatus').select2({ theme: 'bootstrap4', width: '100%', placeholder: 'All Status', allowClear: true }); } } catch (e) {}
            }
        });
    } catch (e) { /* status filter is optional */ }
}

var REEL_COUNTRY_TZ = {
    'United Arab Emirates':'Asia/Dubai','Saudi Arabia':'Asia/Riyadh','Qatar':'Asia/Qatar','Kuwait':'Asia/Kuwait','Bahrain':'Asia/Bahrain','Oman':'Asia/Muscat','Yemen':'Asia/Aden',
    'India':'Asia/Kolkata','Pakistan':'Asia/Karachi','Bangladesh':'Asia/Dhaka','Sri Lanka':'Asia/Colombo','Nepal':'Asia/Kathmandu','Afghanistan':'Asia/Kabul',
    'United States':'America/New_York','Canada':'America/Toronto','Mexico':'America/Mexico_City','Brazil':'America/Sao_Paulo','Colombia':'America/Bogota','Argentina':'America/Argentina/Buenos_Aires','Chile':'America/Santiago','Peru':'America/Lima','Ecuador':'America/Guayaquil','Venezuela':'America/Caracas','Bolivia':'America/La_Paz','Paraguay':'America/Asuncion','Uruguay':'America/Montevideo','Costa Rica':'America/Costa_Rica','Panama':'America/Panama','Guatemala':'America/Guatemala','Honduras':'America/Tegucigalpa','El Salvador':'America/El_Salvador','Nicaragua':'America/Managua','Dominican Republic':'America/Santo_Domingo','Cuba':'America/Havana','Haiti':'America/Port-au-Prince','Puerto Rico':'America/Puerto_Rico','Jamaica':'America/Jamaica',
    'United Kingdom':'Europe/London','Ireland':'Europe/Dublin','France':'Europe/Paris','Germany':'Europe/Berlin','Spain':'Europe/Madrid','Portugal':'Europe/Lisbon','Italy':'Europe/Rome','Netherlands':'Europe/Amsterdam','Belgium':'Europe/Brussels','Switzerland':'Europe/Zurich','Austria':'Europe/Vienna','Sweden':'Europe/Stockholm','Norway':'Europe/Oslo','Denmark':'Europe/Copenhagen','Finland':'Europe/Helsinki','Poland':'Europe/Warsaw','Turkey':'Europe/Istanbul','Greece':'Europe/Athens','Russia':'Europe/Moscow','Ukraine':'Europe/Kyiv','Romania':'Europe/Bucharest','Hungary':'Europe/Budapest','Czech Republic':'Europe/Prague','Bulgaria':'Europe/Sofia','Serbia':'Europe/Belgrade','Croatia':'Europe/Zagreb',
    'Egypt':'Africa/Cairo','Morocco':'Africa/Casablanca','Algeria':'Africa/Algiers','Tunisia':'Africa/Tunis','Libya':'Africa/Tripoli','Nigeria':'Africa/Lagos','Kenya':'Africa/Nairobi','South Africa':'Africa/Johannesburg','Ghana':'Africa/Accra','Ethiopia':'Africa/Addis_Ababa','Tanzania':'Africa/Dar_es_Salaam','Uganda':'Africa/Kampala','Sudan':'Africa/Khartoum','Zimbabwe':'Africa/Harare','Zambia':'Africa/Lusaka','Senegal':'Africa/Dakar','Ivory Coast':'Africa/Abidjan',
    'China':'Asia/Shanghai','Japan':'Asia/Tokyo','South Korea':'Asia/Seoul','Singapore':'Asia/Singapore','Malaysia':'Asia/Kuala_Lumpur','Indonesia':'Asia/Jakarta','Thailand':'Asia/Bangkok','Vietnam':'Asia/Ho_Chi_Minh','Philippines':'Asia/Manila','Hong Kong':'Asia/Hong_Kong','Taiwan':'Asia/Taipei','Myanmar':'Asia/Yangon',
    'Jordan':'Asia/Amman','Lebanon':'Asia/Beirut','Iraq':'Asia/Baghdad','Iran':'Asia/Tehran','Israel':'Asia/Jerusalem','Kazakhstan':'Asia/Almaty','Uzbekistan':'Asia/Tashkent','Azerbaijan':'Asia/Baku','Georgia':'Asia/Tbilisi','Armenia':'Asia/Yerevan',
    'Australia':'Australia/Sydney','New Zealand':'Pacific/Auckland'
};
var REEL_COUNTRY_CLOCK = null;
function reelClearCountryClock() {
    if (REEL_COUNTRY_CLOCK) { clearInterval(REEL_COUNTRY_CLOCK); REEL_COUNTRY_CLOCK = null; }
    $('#reelListClock').html('');
}
function reelStartCountryClock(countryName) {
    var tz = REEL_COUNTRY_TZ[(countryName || '').trim()];
    if (!tz) { return; }
    function tick() {
        try {
            var now = new Date();
            var t = now.toLocaleTimeString('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
            $('#reelListClock').html('<span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap;font-size:22px;font-weight:800;color:#1f9d55;">🕒 ' + t
                + ' <span style="font-size:12px;font-weight:600;color:#98a2b3;">(' + reEnrollEsc(tz) + ')</span></span>');
        } catch (e) { reelClearCountryClock(); }
    }
    tick();
    REEL_COUNTRY_CLOCK = setInterval(tick, 1000);
}
