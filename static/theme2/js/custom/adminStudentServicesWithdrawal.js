/*
 * adminStudentServicesWithdrawal.js
 * Withdraw from School: approve, reject, challenge, cancel, "refund landed", the full detail with its log, and a request
 * the school adds for a student. The reminder and "Initiate refund" are only for a request that was approved with an agreement
 * before December 2026.
 * Markup is in adminStudentServicesWithdrawalContent.js; how a service joins the drawer: adminStudentServicesRequests.js.
 */

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

// step -> its window; reasons: the list of AdminWithdrawalDTO it chooses from; otherLabel: the text field of its choice "Other"
// (the reasons have an "Other" of their own, explained in the note); the texts with refund: for a request with one
var ASS_WITHDRAWAL_DECISIONS = {
    APPROVE: { title: 'Approve request', titleWithRefund: 'Approve & initiate refund', reasonLabel: 'Decision reason', choose: 'Select a reason…',
        noteLabel: 'Note to student', reasons: 'approveReasons', missing: 'Add a reason and a note', style: 'btn-success', path: 'withdrawal/approve' },
    DENY: { title: 'Reject request', reasonLabel: 'Decision reason', choose: 'Select a reason…', noteLabel: 'Note to student', reasons: 'denyReasons',
        missing: 'Add a reason and a note', button: 'Reject & notify', style: 'btn-danger', path: 'withdrawal/deny' },
    CHALLENGE: { title: 'Mark as Challenged', reasonLabel: 'Court the student filed in', choose: 'Select court…', noteLabel: 'Challenge remarks',
        reasons: 'courts', otherLabel: 'Name of the court', missing: 'Select the court and add the challenge remarks', style: 'ass-btn-purple', path: 'withdrawal/challenge',
        hint: 'The student/parent and the Super Admin are notified by email, with the court and the remarks.' },
    CANCEL: { title: 'Cancel withdrawal request', noteLabel: 'Reason for cancelling', missing: 'Please add a reason for cancelling', button: 'Cancel request',
        keepLabel: 'Keep request', style: 'btn-danger', path: 'withdrawal/cancel',
        hint: 'The student/parent will be notified by email. Their enrollment stays active.' }
};

// the step of the open decision window
var assWithdrawalStep = null;

// the window "＋ Add Withdrawal Request": the student that was found (WithdrawalPageDTO), or null
var assStudentToWithdraw = null;

assRequestServices.SCHOOL_WITHDRAWAL = {
    viewContent: function (detail) { return assWithdrawalContent(detail.withdrawal, assRequestState.canChange); },
    content: function () { return ''; }, // its buttons are in viewContent: a closed request has some as well
    actions: {
        'full-detail': function () { assOpenFullDetail(); },
        agreement: function () { assOpenAgreement(); },
        APPROVE: function () { assOpenDecision('APPROVE'); },
        DENY: function () { assOpenDecision('DENY'); },
        CHALLENGE: function () { assOpenDecision('CHALLENGE'); },
        CANCEL: function () { assOpenDecision('CANCEL'); },
        REMIND: function () { assChangeRequest('withdrawal/remind', {}); },
        INITIATE_REFUND: function ($button, detail) {
            showConfirmTheme2('This does not send any money: pay ' + detail.withdrawal.refund + ' to the bank account first. '
                + assDeactivationText(detail.request.studentName), function () {
                assChangeRequest('withdrawal/initiate-refund', {});
            }, { title: 'Refund initiated?', confirmLabel: 'Initiate refund', danger: true });
        },
        COMPLETE: function ($button, detail) { assConfirmCompletion(detail); }
    }
};

function assDeactivationText(studentName) {
    return 'The enrollment of ' + studentName + ' ends now: courses, classes and every login are closed. This cannot be undone here.';
}

/* With a refund the account was closed by the approval, and the family knows: this only closes the request. */
function assConfirmCompletion(detail) {
    var question = detail.withdrawal.hasRefund
        ? 'The refund of ' + detail.withdrawal.refund + ' reached the family of ' + detail.request.studentName + '. The request becomes Withdrawn. No email is sent.'
        : assDeactivationText(detail.request.studentName);
    showConfirmTheme2(question, function () {
        assChangeRequest('withdrawal/complete', {});
    }, { title: detail.withdrawal.hasRefund ? 'Refund landed?' : 'Complete the withdrawal?', confirmLabel: 'Mark Withdrawn' });
}

function assWithdrawalOnLoad() {
    $('#assWithdrawal').off()
        .on('click', '[data-ass-withdrawal=close]', assCloseWithdrawal)
        .on('click', '[data-ass-withdrawal=agreement]', assOpenAgreement)
        .on('submit', '#assWithdrawalForm', function (event) {
            event.preventDefault();
            assSubmitDecision($(this));
        })
        .on('submit', '#assRemarkForm', function (event) {
            event.preventDefault();
            assAddRemark(this.note.value.trim());
        })
        .on('submit', '#assWithdrawalSearch', function (event) {
            event.preventDefault();
            this.enrollmentId.value = this.enrollmentId.value.trim().toUpperCase();
            assFindStudentToWithdraw(this.enrollmentId.value);
        })
        .on('input change', '#assWithdrawalAdd', assUpdateAddButton)
        .on('submit', '#assWithdrawalAdd', function (event) {
            event.preventDefault();
            assSubmitWithdrawalAdd(assReadWithdrawalAdd());
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseWithdrawal(); }
        });
    // the button is in the list of the Requests tab
    $('.ass-scope').off('click', '#assWithdrawalAddOpen').on('click', '#assWithdrawalAddOpen', assOpenWithdrawalAdd);
}

/* ---- windows ---- */

function assShowWithdrawalWindow(title, under, body, look) {
    $('#assWithdrawal').html(assWithdrawalWindowContent(title, under, body, look));
    $('#assWithdrawal .ass-drawer').trigger('focus');
}

/* a window about the request in the drawer; note: one more word for the line below the title */
function assShowRequestWindow(title, note, body) {
    var request = assRequestState.detail.request;
    assShowWithdrawalWindow(title, assJoin([request.requestNo, request.studentName, note]), body);
}

function assCloseWithdrawal() {
    $('#assWithdrawal').empty();
    $('#assRequestDrawer .ass-drawer').trigger('focus');
}

function assOpenAgreement() {
    assShowRequestWindow('Agreement', '', assAgreementContent(assRequestState.detail.withdrawal.agreement));
}

function assOpenFullDetail() {
    assShowRequestWindow('Full withdrawal detail & log', '', assWithdrawalFullContent(assRequestState.detail, assRequestState.canChange));
}

function assAddRemark(remark) {
    if (!remark) {
        showMessageTheme2(0, 'Enter a remark first');
        return;
    }
    var call = assPost('withdrawal/remark', { id: assRequestState.detail.request.id, note: remark }).then(function (response) {
        assRequestState.detail = response.details;
        assOpenFullDetail(); // with the remark in its log
        return response;
    });
    return assShowChange(call);
}

/* ---- decisions ---- */

function assOpenDecision(step) {
    var withdrawal = assRequestState.detail.withdrawal;
    var decision = ASS_WITHDRAWAL_DECISIONS[step];
    var title = withdrawal.hasRefund && decision.titleWithRefund || decision.title;
    var options = (withdrawal[decision.reasons] || []).map(function (reason) {
        return typeof reason === 'string' ? [reason, reason] : [reason.id, reason.text];
    });
    if (decision.otherLabel) { options.push([ASS_OTHER, 'Other']); }
    var afterChallenge = assRequestState.detail.request.status === 'CHALLENGED' && step !== 'CANCEL';
    assWithdrawalStep = step;
    assShowRequestWindow(title, afterChallenge ? 'final decision after challenge' : '', assWithdrawalDecisionContent(decision, decision.button || title, options));
}

function assSubmitDecision($form) {
    var decision = ASS_WITHDRAWAL_DECISIONS[assWithdrawalStep];
    var reason = $form.find('[name=reason]').val();
    var reasonOther = ($form.find('[name=reasonOther]').val() || '').trim();
    var note = $form.find('[name=note]').val().trim();
    if (!note || (decision.reasons && !reason) || (reason === ASS_OTHER && !reasonOther)) {
        showMessageTheme2(0, decision.missing);
        return;
    }
    var body = { id: assRequestState.detail.request.id, note: note };
    if (assWithdrawalStep === 'CHALLENGE') { $.extend(body, { court: reason, courtOther: reasonOther }); } else if (decision.reasons) { body.reasonId = Number(reason); }
    if (assWithdrawalStep === 'APPROVE') {
        assConfirmApproval(function () { assDecideWithdrawal(decision.path, body); });
    } else {
        assDecideWithdrawal(decision.path, body);
    }
}

function assConfirmApproval(onConfirm) {
    var hasRefund = assRequestState.detail.withdrawal.hasRefund;
    showConfirmTheme2('Approving will ' + (hasRefund ? 'initiate the refund immediately and ' : '') + 'deactivate the student’s account and withdraw their '
        + 'dashboard access to all enrolled platforms. This cannot be undone. Continue?', onConfirm, {
        title: 'The student’s dashboard will be withdrawn', confirmLabel: hasRefund ? 'Yes, approve & initiate refund' : 'Yes, approve & complete', danger: true
    });
}

/* the window closes only when the decision is saved */
function assDecideWithdrawal(path, body) {
    var call = assPost(path, body).then(function (response) {
        assCloseWithdrawal();
        return response;
    });
    return assShowChange(call);
}

/* ---- ＋ Add Withdrawal Request ---- */

function assOpenWithdrawalAdd() {
    assStudentToWithdraw = null;
    return assPost('withdrawal/reasons', {}).then(function (response) {
        assShowWithdrawalWindow('＋ Add Withdrawal Request', '', assWithdrawalAddContent(response.details), 'ass-withdrawal-add');
        $('#assWithdrawalSearch input').trigger('focus');
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assFindStudentToWithdraw(enrollmentId) {
    assShowStudentToWithdraw(null, assWithdrawalIdHintContent());
    return assPost('withdrawal/student', { enrollmentId: enrollmentId }).then(function (response) {
        assShowStudentToWithdraw(response.details, assWithdrawalStudentContent(response.details));
    }).catch(function (error) {
        assShowStudentToWithdraw(null, `<div class="ass-warning" role="alert">${assEscape(error.message)}</div>`);
    });
}

/* the reason and the notes that were typed already stay */
function assShowStudentToWithdraw(student, content) {
    var refund = student ? assWithdrawalRefundText(student.refund) : '';
    assStudentToWithdraw = student;
    $('#assWithdrawalFound').html(content);
    $('#assWithdrawalRefund').html(refund ? ` The refund of <b>${assEscape(refund)}</b> still has to be processed by Finance.` : '');
    assUpdateAddButton();
}

function assReadWithdrawalAdd() {
    var form = $('#assWithdrawalAdd')[0];
    return { reasonId: Number(form.reason.value), message: form.message.value.trim(), direct: form.direct.checked };
}

/* it can be sent once a student is found and both fields are filled; red when the student is withdrawn at once */
function assUpdateAddButton() {
    var request = assReadWithdrawalAdd();
    $('#assWithdrawalAdd [type=submit]')
        .prop('disabled', !(assStudentToWithdraw && request.reasonId && request.message))
        .toggleClass('btn-danger', request.direct).toggleClass('btn-primary', !request.direct)
        .text(request.direct ? 'Withdraw now' : 'Add Request');
}

/* request: { reasonId, message, direct } */
function assSubmitWithdrawalAdd(request) {
    if (!request.direct) { return assAddWithdrawal(request); }
    showConfirmTheme2('You are about to withdraw ' + assStudentToWithdraw.studentName + ' (' + assStudentToWithdraw.enrollmentId + ') directly, without '
        + 'review or approval. Their account and dashboard access to all enrolled platforms will be deactivated immediately. This cannot be undone. Continue?',
    function () { assAddWithdrawal(request); }, { title: 'The student’s dashboard will be withdrawn', confirmLabel: 'Yes, withdraw now', danger: true });
}

function assAddWithdrawal(request) {
    $('#assWithdrawalAdd [type=submit]').prop('disabled', true); // one click is one request
    return assPost('withdrawal/add', $.extend({ enrollmentId: assStudentToWithdraw.enrollmentId }, request)).then(function (response) {
        assCloseWithdrawal();
        showMessageTheme2(1, response.details.requestNo + (request.direct ? ' — student withdrawn' : ' added — In Review'));
        assLoadRequests({});
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
        assUpdateAddButton();
        assLoadRequests({}); // it may have been added all the same
    });
}
