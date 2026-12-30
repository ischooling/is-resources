/*
 * adminStudentServicesWithdrawalContent.js
 * Markup of "Withdraw from School": refund and next steps in the review drawer, the decision, the full detail with its log,
 * a request the school adds for a student, and the agreement of requests from before December 2026.
 * Logic lives in adminStudentServicesWithdrawal.js. withdrawal: AdminWithdrawalDTO.
 */

// step of WithdrawalStep.java -> its button; the third text is for a request with a refund
var ASS_WITHDRAWAL_BUTTONS = {
    APPROVE: ['Approve', 'btn-success', 'Approve & initiate refund'],
    DENY: ['Reject', 'btn-danger'],
    CHALLENGE: ['Mark as Challenged', 'ass-btn-purple'],
    CANCEL: ['Cancel request', 'btn-light'],
    REMIND: ['Send reminder', 'btn-light'],
    INITIATE_REFUND: ['Initiate refund', 'btn-primary'],
    COMPLETE: ['Complete withdrawal', 'btn-success', 'Refund landed — mark Withdrawn']
};

/* What everybody on the request sees, also when it is closed: a denied request can still be challenged, a refund can still land. */
function assWithdrawalContent(withdrawal, canChange) {
    return `<h3>Refund</h3>
        ${assWithdrawalFactsContent([
            ['Payment plan', withdrawal.plan],
            ['Fee paid', withdrawal.feePaid + ' (without the enrollment fee)'],
            ['Days enrolled', withdrawal.days + ' (' + withdrawal.slab + ')'],
            ['Refund', withdrawal.hasRefund ? withdrawal.refund + ' · ' + withdrawal.percent + '%' : 'No refund applicable']
        ])}
        ${assWithdrawalBankContent(withdrawal)}
        ${assWithdrawalCourtContent(withdrawal)}
        <div class="ass-box ass-actions">
            <button type="button" class="btn btn-light" data-ass-service="full-detail">Full withdrawal detail &amp; log</button>
            ${assAgreementButtonContent(withdrawal)}
            ${canChange ? withdrawal.steps.map(function (step) { return assWithdrawalButtonContent(step, withdrawal.hasRefund); }).join('') : ''}
        </div>`;
}

/* bank: only the assignee and the Super Admin get it */
function assWithdrawalBankContent(withdrawal) {
    if (withdrawal.hasRefund && !withdrawal.bankOnFile) {
        return '<div class="ass-warning">🏦 Bank details to be collected: the school added this request, so the family has not given a bank account yet.</div>';
    }
    return withdrawal.bank ? '<h3>🏦 Refund goes to</h3>' + assWithdrawalFactsContent(withdrawal.bank.map(function (line) { return [line.label, line.value]; })) : '';
}

function assWithdrawalCourtContent(withdrawal) {
    return withdrawal.court ? `<div class="ass-box">⚖ Marked as Challenged — filed in <b>${assEscape(withdrawal.court)}</b>.
        ${withdrawal.courtRemarks ? `<div class="ass-line">${assEscape(withdrawal.courtRemarks)}</div>` : ''}</div>` : '';
}

/* only a request that was approved while there was still an agreement to sign has one */
function assAgreementButtonContent(withdrawal) {
    if (!withdrawal.agreement) { return ''; }
    return `<button type="button" class="btn btn-light" data-ass-service="agreement">View ${withdrawal.agreement.signedBy ? 'signed ' : ''}agreement</button>`;
}

/* rows: [label, value] pairs */
function assWithdrawalFactsContent(rows) {
    return `<div class="ass-facts">${rows.map(function (row) { return assWithdrawalLineContent(row[0], row[1]); }).join('')}</div>`;
}

function assWithdrawalLineContent(label, value) {
    return `<div class="ass-line"><b>${assEscape(label)}:</b> ${assEscape(value)}</div>`;
}

function assWithdrawalButtonContent(step, hasRefund) {
    var button = ASS_WITHDRAWAL_BUTTONS[step];
    return `<button type="button" class="btn ${button[1]}" data-ass-service="${step}">${assEscape(hasRefund && button[2] || button[0])}</button>`;
}

/* a window over the page or the drawer; under: the small line below the title; body: its form or text; look: one more class */
function assWithdrawalWindowContent(title, under, body, look) {
    return `<div class="ass-drawer-back" data-ass-withdrawal="close"></div>
        <div class="ass-drawer ass-withdrawal ${look || ''}" role="dialog" aria-modal="true" aria-labelledby="assWithdrawalTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <div>
                    <h2 id="assWithdrawalTitle">${assEscape(title)}</h2>
                    <div class="ass-small">${under}</div>
                </div>
                <button type="button" class="ass-drawer-close" data-ass-withdrawal="close" aria-label="Close">✕</button>
            </div>
            ${body}
        </div>`;
}

/* a field with its name on the border, as in the design file. field: the input, select or textarea */
function assWithdrawalFieldContent(name, field) {
    return `<label class="ass-field"><span>${name} <b>*</b></span>${field}</label>`;
}

/* decision: an entry of ASS_WITHDRAWAL_DECISIONS; options: [value, text] pairs, none when only the text is asked */
function assWithdrawalDecisionContent(decision, buttonLabel, options) {
    return `<form id="assWithdrawalForm">
        ${options.length ? assWithdrawalFieldContent(decision.reasonLabel,
            `<select name="reason" data-ass-with-other><option value="">${decision.choose}</option>${assWithdrawalOptionsContent(options)}</select>`) : ''}
        ${decision.otherLabel ? assOtherContent('reason',
            assWithdrawalFieldContent(decision.otherLabel, '<input type="text" name="reasonOther" maxlength="100">')) : ''}
        ${assWithdrawalFieldContent(decision.noteLabel, '<textarea name="note" rows="4" maxlength="1500"></textarea>')}
        ${decision.hint ? `<div class="ass-small mb-2">${decision.hint}</div>` : ''}
        <div class="ass-actions">
            ${decision.keepLabel ? `<button type="button" class="btn btn-light" data-ass-withdrawal="close">${decision.keepLabel}</button>` : ''}
            <button type="submit" class="btn ${decision.style}">${assEscape(buttonLabel)}</button>
        </div>
    </form>`;
}

/* options: [value, text] pairs */
function assWithdrawalOptionsContent(options) {
    return options.map(function (option) {
        return `<option value="${assAttribute(option[0])}">${assEscape(option[1])}</option>`;
    }).join('');
}

/* everything about the withdrawal in one window, with the log and the remarks of the school. detail: AdminRequestDetailDTO */
function assWithdrawalFullContent(detail, canChange) {
    var request = detail.request;
    var withdrawal = detail.withdrawal;
    return `<h3>Student</h3>
        ${assWithdrawalFactsContent([
            ['Name', request.studentName], ['Student ID', request.enrollmentId || '—'], ['Grade', request.gradeName || '—'],
            ['Program', withdrawal.program || '—'], ['Email', request.email || '—'], ['Submitted', assTime(request.createdAt) + ' SGT']
        ])}
        <h3>Reason</h3>
        ${assWithdrawalFactsContent([['Primary reason', withdrawal.reason], ["Student's description", withdrawal.words]])}
        <h3>Refund calculation (at submission)</h3>
        ${assWithdrawalFactsContent([
            ['Payment Plan', withdrawal.plan], ['Academic Start Date', withdrawal.startDate || '—'], ['Days Enrolled', withdrawal.days],
            ['Refund %', withdrawal.percent ? withdrawal.percent + '% · ' + withdrawal.slab : 'Not applicable'],
            ['Fee Paid', withdrawal.feePaid], ['Refund Amount', withdrawal.hasRefund ? withdrawal.refund : 'No refund']
        ])}
        ${assWithdrawalDecidedContent(request.status, withdrawal)}
        ${assWithdrawalCourtContent(withdrawal)}
        ${assWithdrawalBankContent(withdrawal)}
        ${withdrawal.agreement ? `<div class="ass-box">${assAgreementButtonContent(withdrawal).replace('data-ass-service', 'data-ass-withdrawal')}</div>` : ''}
        <h3>Communication log</h3>
        ${detail.updates.length ? detail.updates.map(assUpdateContent).join('') : '<div class="ass-small">No entries yet.</div>'}
        ${canChange ? `<form id="assRemarkForm">
            <label class="ass-field"><span>Add a remark</span>
                <textarea name="note" rows="3" maxlength="1500" placeholder="Add a note to the communication log…"></textarea>
            </label>
            <div class="ass-actions"><button type="submit" class="btn btn-primary">Add remark</button>
                <span class="ass-small">Only the school reads it.</span></div>
        </form>` : ''}
        ${detail.mails.length ? assMailTrailContent(detail.mails) : ''}`;
}

/* the last decision of the school, or why it cancelled */
function assWithdrawalDecidedContent(status, withdrawal) {
    if (status === 'CANCELLED') {
        return '<h3>Cancelled by the school</h3>' + assWithdrawalFactsContent([['Reason', withdrawal.decisionNote || '—']]);
    }
    return withdrawal.decision ? '<h3>Decision by school</h3>'
        + assWithdrawalFactsContent([['Reason', withdrawal.decision], ['Note to student', withdrawal.decisionNote || '—']]) : '';
}

/* ---- ＋ Add Withdrawal Request ---- */

/* reasons: a list of { id, text } */
function assWithdrawalAddContent(reasons) {
    var options = assWithdrawalOptionsContent(reasons.map(function (reason) { return [reason.id, reason.text]; }));
    return `<p class="ass-add-intro">Create a withdrawal request on behalf of a student. It will be added with status <b>In Review</b> — or withdraw the student directly.</p>
        <form id="assWithdrawalSearch" class="ass-ask">
            ${assWithdrawalFieldContent('Student ID', '<input type="text" name="enrollmentId" maxlength="50" autocomplete="off">')}
            <button type="submit" class="btn btn-light">Search</button>
        </form>
        <div id="assWithdrawalFound" aria-live="polite">${assWithdrawalIdHintContent()}</div>
        <form id="assWithdrawalAdd">
            ${assWithdrawalFieldContent('Primary Reason', `<select name="reason"><option value="">Select a reason…</option>${options}</select>`)}
            ${assWithdrawalFieldContent('Details / Notes', '<textarea name="message" rows="4" maxlength="1900" placeholder="Add the details shared by the student / parent…"></textarea>')}
            <label class="ass-check"><input type="checkbox" name="direct">
                <span><b>Withdraw directly</b> — skip the review and approval steps. The student will be withdrawn immediately and their account
                deactivated. No email is sent to the family.<span id="assWithdrawalRefund"></span></span></label>
            <div class="ass-actions ass-actions-end">
                <button type="button" class="btn btn-light" data-ass-withdrawal="close">Cancel</button>
                <button type="submit" class="btn btn-primary" disabled>Add Request</button>
            </div>
        </form>`;
}

function assWithdrawalIdHintContent() {
    return '<div class="ass-small">e.g. INDMHMU250915042</div>';
}

/* "USD 700 (25%)", or '' when nothing is refunded. refund: of a WithdrawalPageDTO */
function assWithdrawalRefundText(refund) {
    return refund.amount > 0 ? `${refund.currency} ${Number(refund.amount).toLocaleString('en-US')} (${refund.percent}%)` : '';
}

/* student: WithdrawalPageDTO */
function assWithdrawalStudentContent(student) {
    var refund = student.refund;
    return `<div class="ass-facts">
            <div class="ass-line"><b>${assEscape(student.studentName)}</b> · ${assJoin([student.enrollmentId, student.grade, student.program])}</div>
            <div class="ass-line">Payment plan: <b>${assEscape(refund.plan)}</b> · Start: ${assEscape(refund.startDate || '—')} · ${refund.days} days enrolled</div>
            <div class="ass-line">Refund as per policy: <b>${assEscape(assWithdrawalRefundText(refund) || 'No refund applicable')}</b></div>
        </div>`;
}

/* agreement: WithdrawalAgreementDTO; the words come from the server */
function assAgreementContent(agreement) {
    return `<div class="ass-agreement">
        <h3>${assEscape(agreement.title)}</h3>
        <p>This agreement is made on <b>${assEscape(agreement.date)}</b> between <b>International Schooling</b> (the "School"), and the parent/guardian of
            <b>${assEscape(agreement.studentName)}</b>${agreement.enrollmentId ? ` (${assEscape(agreement.enrollmentId)})` : ''}.</p>
        <h4>Withdrawal Summary</h4>
        <table><tbody>${agreement.summary.map(function (line) {
            return `<tr><th scope="row">${assEscape(line.label)}</th><td>${assEscape(line.value)}</td></tr>`;
        }).join('')}</tbody></table>
        ${agreement.terms.map(function (term, index) {
            return `<h4>${index + 1}. ${assEscape(term.heading)}</h4><p>${assEscape(term.text)}</p>`;
        }).join('')}
        <h4>Declaration</h4>
        <p>I have read, understood, and agree to all terms and conditions mentioned in this agreement.</p>
        <div class="ass-signatures">
            <div>For <b>International Schooling</b>
                <div class="ass-signature">${assEscape(agreement.schoolSignatory)}</div>
                Authorized Signatory - ${assEscape(agreement.schoolSignatory)}<br>Designation – ${assEscape(agreement.schoolDesignation)}<br>Date: ${assEscape(agreement.date)}</div>
            <div>For <b>Parent / Guardian</b>
                <div class="ass-signature">${agreement.signedBy ? assEscape(agreement.signedBy) : '<span class="ass-small">(awaiting signature)</span>'}</div>
                Signatory - ${assEscape(agreement.signedBy || '—')}<br>Date: ${assEscape(agreement.signedOn || '—')}</div>
        </div>
    </div>`;
}
