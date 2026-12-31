/*
 * adminStudentServicesRequests.js
 * Logic of the Requests tab: the list with its filters, and the review drawer with what every service has in common.
 * Markup is in adminStudentServicesRequestsContent.js.
 *
 * A service adds its own buttons to the drawer from its own file:
 *   var assRequestServices = window.assRequestServices || {};
 *   assRequestServices.MY_SERVICE = {
 *       content: function (detail) { return html; },              // only called when this admin may act on the request
 *       viewContent: function (detail) { return html; },          // what everybody sees, may be left out
 *       trackerContent: function (detail) { return html; },       // shown above the updates, may be left out
 *       actions: { 'my-action': function ($button, detail) {} }   // for <button data-ass-service="my-action">
 *   };
 * After a change it calls assShowDetail with the new detail the server answered.
 */

// the files load side by side: a service may have added itself before this line runs
var assRequestServices = window.assRequestServices || {};

var assRequestState = {
    filter: 'OPEN',
    serviceType: '',
    search: '',
    page: 0,
    requests: [],
    total: 0,
    pageSize: 50,
    canChange: false,
    superAdmin: false,  // sees every request; the others see those they work on
    detail: null,       // the request in the drawer
    openedFrom: null,   // the button that opened the drawer: it gets the focus back
    loadNo: 0,          // an answer to an older search is thrown away
    error: ''
};

function assRequestsOnLoad() {
    $.extend(assRequestState, { filter: 'OPEN', serviceType: '', search: '', page: 0, detail: null });
    $('#assTab-requests').off()
        .on('click', '[data-ass-filter]', function () {
            assLoadRequests({ filter: $(this).attr('data-ass-filter'), page: 0 });
        })
        .on('submit', '#assRequestSearch', function (event) {
            event.preventDefault();
            assLoadRequests({ serviceType: this.serviceType.value, search: this.search.value.trim(), page: 0 });
        })
        .on('reset', '#assRequestSearch', function () {
            assLoadRequests({ filter: 'OPEN', serviceType: '', search: '', page: 0 });
        })
        .on('click', '[data-ass-request]', function () {
            assOnRequestAction($(this).attr('data-ass-request'), $(this));
        })
        .on('click', '[data-ass-service]', function () {
            assOnServiceAction($(this));
        })
        .on('change', 'input[type=file][data-ass-service-files]', function () {
            assOnServiceAction($(this));
        })
        .on('click', '[data-ass-file]', function () {
            assOpenFile('requests/file-link', Number($(this).attr('data-ass-file')));
        })
        .on('submit', '#assAskForm', function (event) {
            event.preventDefault();
            assAskStudent($('#assQuestion').val().trim());
        })
        .on('submit', '[data-ass-give-to]', function (event) {
            event.preventDefault();
            assGiveTo($(this).attr('data-ass-give-to'), Number(this.adminId.value));
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseDrawer(); }
        });
    assLoadRequests({});
}

function assOnRequestAction(action, $button) {
    if (action === 'reload') { assLoadRequests({}); }
    if (action === 'previous') { assLoadRequests({ page: assRequestState.page - 1 }); }
    if (action === 'next') { assLoadRequests({ page: assRequestState.page + 1 }); }
    if (action === 'review') { assOpenDrawer(Number($button.attr('data-id')), $button); }
    if (action === 'close') { assCloseDrawer(); }
    if (action === 'important') {
        assChangeRequest('requests/important', { important: !assRequestState.detail.request.important });
    }
}

/* ---- the list ---- */

/* change: what is different from the last search, e.g. { page: 2 } */
function assLoadRequests(change) {
    $.extend(assRequestState, change);
    var loadNo = ++assRequestState.loadNo;
    return assPost('requests/list', {
        filter: assRequestState.filter,
        serviceType: assRequestState.serviceType,
        search: assRequestState.search,
        page: assRequestState.page
    }).then(function (response) {
        if (loadNo !== assRequestState.loadNo) { return; }
        $.extend(assRequestState, response.details, { error: '' });
        // for a Director, or an admin whose email is in the setting; the server refuses the others too
        $('#assSettingsOpen, #assLimitsOpen, #assSignPicturesOpen').prop('hidden', !assRequestState.hasSettings);
        $('#assRequestCards').html(assRequestCardsContent(response.details.counts, assRequestState.superAdmin));
        $('#assRequestPills').html(assRequestPillsContent(response.details.counts, assRequestState.filter, assRequestState.superAdmin, assRequestState.canChange));
        assRenderRequests();
    }).catch(function (error) {
        if (loadNo !== assRequestState.loadNo) { return; }
        assRequestState.error = error.message;
        assRenderRequests();
    });
}

function assRenderRequests() {
    $('#assRequestList').html(assRequestListContent(assRequestState));
}

/* ---- the drawer ---- */

function assOpenDrawer(id, $button) {
    assPost('requests/detail', { id: id }).then(function (response) {
        assRequestState.openedFrom = $button;
        assShowDetail(response.details);
        $('.ass-drawer').trigger('focus');
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assShowDetail(detail) {
    assRequestState.detail = detail;
    var service = assRequestServices[detail.request.serviceType];
    $('#assRequestDrawer').html(assDrawerContent(detail, assRequestState.canChange, assServiceContent(detail),
        service && service.trackerContent ? service.trackerContent(detail) : ''));
}

function assServiceContent(detail) {
    var service = assRequestServices[detail.request.serviceType];
    if (!service) { return ''; }
    return (service.viewContent ? service.viewContent(detail) : '')
        + (assRequestState.canChange && detail.request.open ? service.content(detail) : '');
}

function assOnServiceAction($button) {
    var detail = assRequestState.detail;
    var action = assRequestServices[detail.request.serviceType].actions[$button.attr('data-ass-service') || $button.attr('data-ass-service-files')];
    action($button, detail);
}

/* closed first, then the list is read again: what was done in the drawer changes the row and the numbers */
function assCloseDrawer() {
    $('#assRequestDrawer').empty();
    assRequestState.detail = null;
    if (assRequestState.openedFrom) { assRequestState.openedFrom.trigger('focus'); }
    assLoadRequests({});
}

/* one change to the request in the drawer; the server answers with the request as it is now */
function assChangeRequest(path, change) {
    return assShowChange(assPost(path, $.extend({ id: assRequestState.detail.request.id }, change)));
}

function assShowChange(call) {
    return call.then(function (response) {
        assShowDetail(response.details);
        showMessageTheme2(1, response.message);
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assAskStudent(question) {
    if (!question) {
        showMessageTheme2(0, 'Please type the question first.');
        return;
    }
    assChangeRequest('requests/ask', { question: question });
}

/* path: requests/add-member or requests/move */
function assGiveTo(path, adminId) {
    if (!adminId) {
        showMessageTheme2(0, 'Please choose an admin first.');
        return;
    }
    assChangeRequest(path, { adminId: adminId });
}
