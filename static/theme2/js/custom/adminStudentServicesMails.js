/*
 * adminStudentServicesMails.js
 * Logic of the "Email Log" tab: the Student Services mails that were really made, with what became of them. Nothing is sent from here.
 * Markup is in adminStudentServicesMailsContent.js.
 */

var assMailLogState = {
    search: '',
    page: 0,
    mails: [],
    total: 0,
    pageSize: 50,
    loadNo: 0,          // an answer to an older search is thrown away
    error: ''
};

function assMailsOnLoad() {
    $.extend(assMailLogState, { search: '', page: 0 });
    $('#assTab-mails').off()
        .on('submit', '#assMailSearch', function (event) {
            event.preventDefault();
            assLoadMailLog({ search: this.search.value.trim(), page: 0 });
        })
        .on('reset', '#assMailSearch', function () { assLoadMailLog({ search: '', page: 0 }); })
        .on('click', '[data-ass-mail-log]', function () { assOnMailLogAction($(this).attr('data-ass-mail-log'), $(this)); });
    return assLoadMailLog({});
}

function assOnMailLogAction(action, $button) {
    if (action === 'reload') { assLoadMailLog({}); }
    if (action === 'previous') { assLoadMailLog({ page: assMailLogState.page - 1 }); }
    if (action === 'next') { assLoadMailLog({ page: assMailLogState.page + 1 }); }
    if (action === 'letter') { assToggleLoggedLetter(Number($button.attr('data-id')), $button); }
}

/* change: what is different from the last search, e.g. { page: 2 } */
function assLoadMailLog(change) {
    $.extend(assMailLogState, change);
    var loadNo = ++assMailLogState.loadNo;
    return assPost('mails/log', { search: assMailLogState.search, page: assMailLogState.page }).then(function (response) {
        if (loadNo !== assMailLogState.loadNo) { return; }
        $.extend(assMailLogState, response.details, { error: '' });
        $('#assMailLog').html(assMailLogContent(assMailLogState));
        if (!assMailLogState.search) { $('#assMailCount').text('· ' + assMailLogState.total); }
    }).catch(function (error) {
        if (loadNo !== assMailLogState.loadNo) { return; }
        assMailLogState.error = error.message;
        $('#assMailLog').html(assMailLogContent(assMailLogState));
    });
}

/* opens the text of a mail below its row, or closes it; the text is read when it is opened */
function assToggleLoggedLetter(id, $button) {
    var $letter = $('#assLoggedLetter-' + id);
    if ($letter.length) {
        $letter.remove();
        $button.attr('aria-expanded', 'false').text('View mail');
        return;
    }
    $button.prop('disabled', true);
    assPost('mails/log/letter', { id: id }).then(function (response) {
        $button.closest('tr').after(assLoggedLetterContent(id, response.details));
        $button.attr('aria-expanded', 'true').text('Close');
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    }).then(function () {
        $button.prop('disabled', false);
    });
}
