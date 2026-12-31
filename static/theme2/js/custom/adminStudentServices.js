/*
 * adminStudentServices.js
 * Logic of the admin's Student Services page. Markup is in adminStudentServicesContent.js.
 * Here: the tabs, the calls to the server and the Document Verification tab. The Requests tab is in
 * adminStudentServicesRequests.js, the assignment settings in adminStudentServicesAssignment.js, the
 * Extension limits and the Extension Log tab in adminStudentServicesDueDate.js, "Sign & stamp" in adminStudentServicesSign.js, the
 * Email Log tab in adminStudentServicesMails.js.
 */

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

/* the drawer of a request with documents shows the same rows as the Document Verification tab */
assRequestServices.DOCUMENT_VERIFICATION = {
    viewContent: function (detail) {
        return '<h3>Documents</h3>' + assRequestDocumentsContent(detail.request.id, detail.documents, assDocumentState,
            assRequestState.canChange && detail.request.open);
    },
    content: function () { return ''; }
};

var assDocumentState = {
    requests: [],        // DocumentRequestDTO list: what a student sent together is one request
    rejectReasons: {},   // reason code -> the words the student reads
    canDecide: false,    // false: this admin may only view
    superAdmin: false,   // sees every request; the others see those they work on
    rejectingId: null,   // the document whose reject reason is being chosen
    error: ''
};

function adminStudentServicesOnLoad() {
    $('.ass-scope').off('click', '[data-ass-action]').on('click', '[data-ass-action]', function () {
        assOnDocumentAction($(this).attr('data-ass-action'), $(this));
    });
    $('.ass-scope').off('change', '[data-ass-with-other]').on('change', '[data-ass-with-other]', assShowOther);
    $('.ass-scope').off('click', '[data-ass-tab]').on('click', '[data-ass-tab]', function () {
        var tabName = $(this).attr('data-ass-tab');
        assShowTab(tabName);
        // a student may have uploaded since the page was opened, and a decision in one tab changes the other
        if (tabName === 'requests') { assLoadRequests({}); }
        if (tabName === 'documents') { assLoadDocuments(); }
        if (tabName === 'mails') { assLoadMailLog({}); }
        if (tabName === 'extensions') { assLoadExtensionLog({}); }
    });
    assLoadDocuments();
    assRequestsOnLoad();
    assAssignmentOnLoad();
    assLimitsOnLoad();
    assSignOnLoad();
    assExtensionLogOnLoad();
    assWithdrawalOnLoad();
    assMailsOnLoad();
}

/* the text field of a dropdown is there only while its choice "Other" is */
function assShowOther() {
    var chosen = this.value === ASS_OTHER;
    var $field = $(this).closest('form, [data-ass-leg-form], [data-ass-document]').find('[data-ass-other="' + this.name + '"]');
    $field.prop('hidden', !chosen);
    if (chosen) { $field.find('input').trigger('focus'); }
}

function assShowTab(name) {
    $('.ass-scope [data-ass-tab]').each(function () {
        var shown = $(this).attr('data-ass-tab') === name;
        $(this).attr('aria-selected', String(shown));
        $('#assTab-' + $(this).attr('data-ass-tab')).toggle(shown);
    });
}

/* $button is inside its document (data-ass-document) and the documents of one request (data-ass-documents) */
function assOnDocumentAction(action, $button) {
    var $document = $button.closest('[data-ass-document]');
    var id = Number($document.attr('data-ass-document'));
    var requestId = Number($button.closest('[data-ass-documents]').attr('data-ass-documents'));
    if (action === 'reload') { assLoadDocuments(); }
    if (action === 'view') { assViewDocument(id); }
    if (action === 'approve') { assDecideDocuments({ id: requestId, documentIds: [id], approve: true }); }
    if (action === 'approve-all') {
        assDecideDocuments({ id: requestId, documentIds: $button.attr('data-ids').split(',').map(Number), approve: true });
    }
    if (action === 'reject') { assShowRejectReasons(id); }
    if (action === 'cancel') { assShowRejectReasons(null); }
    if (action === 'send-back') {
        var reason = $document.find('[name=reason]').val();
        var reasonOther = $document.find('[name=reasonOther]').val().trim();
        if (!reason) {
            showMessageTheme2(0, 'Please choose a reason for sending the document back.');
            return;
        }
        if (reason === ASS_OTHER && !reasonOther) {
            showMessageTheme2(0, 'Please write the reason for sending the document back.');
            return;
        }
        assDecideDocuments({ id: requestId, documentIds: [id], approve: false, reason: reason, reasonOther: reasonOther });
    }
}

function assUrl(path) {
    // both parts can bring a slash: "//" inside the address is made one
    return (APP_BASE_URL + API_VERSION + 'student-services/admin/' + path).replace(/([^:])\/{2,}/g, '$1/');
}

/* resolves with the server's answer; rejects with an Error that holds the message when the call failed */
function assPost(path, body) {
    return assAnswer(callCommonAjax({
        method: 'POST',
        url: assUrl(path),
        body: body || {},
        global: true,
        showMessage: false
    }));
}

/* the same with files: form is a FormData */
function assPostForm(path, form) {
    return assAnswer(new Promise(function (resolve, reject) {
        $.ajax({ type: 'POST', url: assUrl(path), data: form, processData: false, contentType: false, dataType: 'json' })
            .done(resolve)
            .fail(function (xhr) { reject({ xhr: xhr }); });
    }));
}

function assAnswer(call) {
    customLoader(true);
    return call.catch(function (failure) {
        return { status: 'FAILED', message: getActualErrorMessage(null, failure && failure.xhr, failure, 'Something went wrong. Please try again.') };
    }).then(function (response) {
        customLoader(false);
        if (response && response.status === 'SUCCESS') { return response; }
        throw new Error((response && response.message) || 'Something went wrong. Please try again.');
    });
}

function assRenderDocuments() {
    $('#assDocumentCount').text(assDocumentState.requests.length);
    $('#assDocuments').html(assDocumentsContent(assDocumentState));
}

function assLoadDocuments() {
    assPost('documents/list').then(function (response) {
        assDocumentState = $.extend({ rejectingId: null, error: '' }, response.details);
        assRenderDocuments();
    }).catch(function (error) {
        assDocumentState.error = error.message;
        assRenderDocuments();
    });
}

function assShowRejectReasons(id) {
    assDocumentState.rejectingId = id;
    assRenderDocuments();
    if (assRequestState.detail) { assShowDetail(assRequestState.detail); }
}

function assViewDocument(id) {
    assOpenFile('documents/link', id);
}

/* path: the call that gives a 5-minute link to the file */
function assOpenFile(path, id) {
    // opened during the click, before the link is known: the browser blocks a tab that opens later
    var tab = window.open('', '_blank');
    if (tab) { tab.opener = null; }
    assPost(path, { id: id }).then(function (response) {
        if (tab) { tab.location.href = response.details; } else { showMessageTheme2(0, 'Please allow pop-ups to view the document.'); }
    }).catch(function (error) {
        if (tab) { tab.close(); }
        showMessageTheme2(0, error.message);
    });
}

function assDecideDocuments(decision) {
    assPost('documents/decide', decision).then(function (response) {
        var detail = response.details;
        assDocumentState.rejectingId = null;
        // changed here, not read again: the list may come from a database copy that is a moment behind
        assDocumentState.requests = assDocumentState.requests.filter(function (request) {
            return request.requestId !== decision.id || detail.request.open;
        }).map(function (request) {
            return request.requestId === decision.id ? $.extend({}, request, { documents: detail.documents }) : request;
        });
        assRenderDocuments();
        if (assRequestState.detail) { assShowDetail(detail); }
        showMessageTheme2(1, response.message);
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}
