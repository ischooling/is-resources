/*
 * adminStudentServicesDueDate.js
 * Fee due date extension: the decision on a custom request, "Extension limits" (automatic extensions per grade), and the
 * "Extension Log" tab.
 * Markup is in adminStudentServicesDueDateContent.js; how a service joins the drawer: adminStudentServicesRequests.js.
 */

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

/* an automatic extension (DUE_DATE_AUTO) is closed when it arrives: it needs nothing here */
assRequestServices.DUE_DATE_CUSTOM = {
    viewContent: function (detail) { return assFilesContent("⬇ Download student's file(s)", detail.studentFiles, false); },
    content: function (detail) { return assDueDateContent(detail, assFirstNewDueDate(detail.dueDate, new Date())); },
    actions: {
        approve: function ($button, detail) {
            var newDueDate = $('#assNewDueDate').val();
            if (!newDueDate) {
                showMessageTheme2(0, 'Pick the new due date first.');
                return;
            }
            showConfirmTheme2('The payment of ' + detail.request.studentName + ' will be due on ' + assDay(newDueDate)
                + '. The student is told by email, and the request is closed.', function () {
                assChangeRequest('due-date/approve', { dueDate: newDueDate });
            }, { title: 'Set the new due date?', confirmLabel: 'Approve' });
        },
        decline: function ($button, detail) {
            showConfirmTheme2('The due date stays as it is. ' + detail.request.studentName + ' is told by email, and the request is closed.', function () {
                assChangeRequest('due-date/decline', {});
            }, { title: 'Decline this request?', confirmLabel: 'Decline' });
        }
    }
};

/* The first day that can be chosen: after the due date (2026-12-28), and not before today in the school's time. */
function assFirstNewDueDate(dueDate, now) {
    var today = now.toLocaleDateString('en-CA', { timeZone: BASE_TIMEZONE });
    if (!dueDate) { return today; }
    var dayAfter = new Date(Date.parse(dueDate) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return dayAfter > today ? dayAfter : today;
}

/* ---- the limits: every change is saved at once, and the server answers with all of them ---- */

function assLimitsOnLoad() {
    $('#assLimitsOpen').off('click').on('click', assOpenLimits);
    $('#assLimits').off()
        .on('click', '[data-ass-limits=close]', assCloseLimits)
        .on('click', '[data-ass-limit-remove]', function () {
            assSaveLimits('due-date/limits/remove-student', { studentId: Number($(this).attr('data-ass-limit-remove')) });
        })
        .on('change', '[data-ass-limit-years]', function () {
            assSaveLimits('due-date/limits/save', { years: Number($(this).attr('data-ass-limit-years')), allowed: assLimitNumber(this.value) });
        })
        .on('submit', '#assLimitStudent', function (event) {
            event.preventDefault();
            assSaveLimits('due-date/limits/save-student', { enrollmentId: this.enrollmentId.value.trim(), allowed: assLimitNumber(this.allowed.value) });
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseLimits(); }
        });
}

/* an empty field is no number: the server says what is allowed */
function assLimitNumber(value) {
    return value === '' ? null : Number(value);
}

function assOpenLimits() {
    return assPost('due-date/limits').then(function (response) {
        $('#assLimits').html(assLimitsContent(response.details));
        $('#assLimits .ass-drawer').trigger('focus');
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assCloseLimits() {
    $('#assLimits').empty();
    $('#assLimitsOpen').trigger('focus');
}

/* a refused change stays in its field, so that it can be corrected */
function assSaveLimits(path, change) {
    return assPost(path, change).then(function (response) {
        $('#assLimits').html(assLimitsContent(response.details));
        $('#assLimits .ass-drawer').trigger('focus');
        showMessageTheme2(1, response.message);
        assLoadExtensionLog({});
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

/* ---- the log: who gave which student which limit, and every due date that was moved or declined ---- */

var assExtensionLogState = {
    search: '',
    page: 0,
    entries: [],        // ExtensionLogPageDTO.Entry list
    total: 0,
    pageSize: 50,
    loadNo: 0,          // an answer to an older search is thrown away
    error: ''
};

function assExtensionLogOnLoad() {
    $.extend(assExtensionLogState, { search: '', page: 0 });
    $('#assTab-extensions').off()
        .on('submit', '#assExtensionSearch', function (event) {
            event.preventDefault();
            assLoadExtensionLog({ search: this.search.value.trim(), page: 0 });
        })
        .on('reset', '#assExtensionSearch', function () { assLoadExtensionLog({ search: '', page: 0 }); })
        .on('click', '[data-ass-extension-log]', function () {
            var step = { previous: -1, next: 1, reload: 0 }[$(this).attr('data-ass-extension-log')];
            assLoadExtensionLog({ page: assExtensionLogState.page + step });
        });
    return assLoadExtensionLog({});
}

/* change: what is different from the last search, e.g. { page: 2 } */
function assLoadExtensionLog(change) {
    $.extend(assExtensionLogState, change);
    var loadNo = ++assExtensionLogState.loadNo;
    return assPost('due-date/log', { search: assExtensionLogState.search, page: assExtensionLogState.page }).then(function (response) {
        if (loadNo !== assExtensionLogState.loadNo) { return; }
        $.extend(assExtensionLogState, response.details, { error: '' });
        // the tab counts all entries, not those of a search
        if (!assExtensionLogState.search) { $('#assExtensionCount').text('· ' + assExtensionLogState.total); }
        $('#assExtensionLog').html(assExtensionLogContent(assExtensionLogState));
    }).catch(function (error) {
        if (loadNo !== assExtensionLogState.loadNo) { return; }
        assExtensionLogState.error = error.message;
        $('#assExtensionLog').html(assExtensionLogContent(assExtensionLogState));
    });
}
