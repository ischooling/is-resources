/*
 * adminStudentServicesRequestsContent.js
 * Markup of the Requests tab: cards, filters, list and the review drawer. Logic lives in adminStudentServicesRequests.js.
 * What is special to one service (its buttons in the drawer) lives in that service's own files.
 */

// status -> [the admins' words, colours]
var ASS_REQUEST_STATUS = {
    PENDING: ['PENDING', 'wait'],
    IN_REVIEW: ['IN REVIEW', 'wait'],
    ACTION_NEEDED: ['AWAITING STUDENT', 'ask'],
    PRINTED: ['PRINTED — INDIA', 'work'],
    TO_SINGAPORE: ['TO SINGAPORE', 'work'],
    NOTARIZED: ['NOTARIZED', 'done'],
    SHIPPED: ['SHIPPED', 'done'],
    DELIVERED: ['DELIVERED', 'done'],
    UPDATED_IN_SYSTEM: ['UPDATED IN SYSTEM', 'work'],
    CHALLENGED: ['CHALLENGED', 'alert'],
    AGREEMENT_SENT: ['AGREEMENT SENT', 'ask'],
    AGREEMENT_SIGNED: ['AGREEMENT SIGNED', 'wait'],
    REFUND_INITIATED: ['REFUND INITIATED', 'done'],
    WITHDRAWN: ['WITHDRAWN', 'off'],
    COMPLETED: ['COMPLETED', 'done'],
    DENIED: ['DENIED', 'alert'],
    CANCELLED: ['CANCELLED BY STUDENT', 'off'],
    CANCELLED_BY_SCHOOL: ['CANCELLED BY SCHOOL', 'off']
};

function assRequestsPageContent() {
    return `
        <div id="assRequestCards" class="ass-cards"></div>
        <div id="assRequestPills" class="ass-pills" role="group" aria-label="Which requests"></div>
        <form id="assRequestSearch" class="ass-filters">
            <label>Request type<select name="serviceType">
                <option value="">All types</option>
                <option value="DOCUMENT_VERIFICATION">Document Verification</option>
                <option value="DIGITAL_DOCUMENT">Documents &amp; Certificates</option>
                <option value="TRANSCRIPT_ACCESS">Transcript Request</option>
                <option value="HARD_COPY">Physical Copy / Dispatch</option>
                <option value="DUE_DATE_CUSTOM">Fee Extension — custom</option>
                <option value="DUE_DATE_AUTO">Fee Extension — automatic</option>
                <option value="EXTRA_CLASSES">Extra Classes</option>
                <option value="COURSE_EXTENSION">Course Extension</option>
                <option value="RE_ENROLLMENT">Re-enrollment</option>
                <option value="TEACHER_CHANGE">Change Teacher</option>
                <option value="BATCH_CHANGE">Change Batch</option>
                <option value="COURSE_WITHDRAW">Course — withdraw</option>
                <option value="COURSE_SWAP">Course — swap</option>
                <option value="COURSE_ADD">Course — additional</option>
                <option value="PROGRAM_CHANGE">Learning Program</option>
                <option value="SCHOOL_WITHDRAWAL">Withdraw from School</option>
            </select></label>
            <label>Student<input type="text" name="search" placeholder="Student name or REQ number"></label>
            <button type="submit" class="btn btn-primary">Search</button>
            <button type="reset" class="btn btn-dark">Reset</button>
        </form>
        <div id="assRequestList"><div class="ass-empty">Loading…</div></div>
        <div id="assRequestDrawer"></div>`;
}

/* a moment as Singapore time: "25 Dec 2026, 10:12 am" */
function assTime(value) {
    if (!value) { return ''; }
    return new Date(value).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: BASE_TIMEZONE
    });
}

function assStatusContent(request) {
    // only the school can cancel a withdrawal from school
    var status = request.status === 'CANCELLED' && request.serviceType === 'SCHOOL_WITHDRAWAL' ? 'CANCELLED_BY_SCHOOL' : request.status;
    var words = ASS_REQUEST_STATUS[status] || [status, 'work'];
    return `<span class="ass-status ass-status-${words[1]}">${assEscape(words[0])}</span>`;
}

function assRequestCardsContent(counts, superAdmin) {
    var cards = superAdmin ? [
        ['Pending', counts.pending, 'waiting for the school', 'amber'],
        ['Open', counts.open, 'all stages', 'blue'],
        ['Awaiting student', counts.awaitingStudent, 'questions out to students', 'blue'],
        ['Unassigned', counts.unassigned, 'only you see these', 'red'],
        ['Completed', counts.completed, 'all time', 'green']
    ] : [
        ['My open', counts.open, 'assigned to you or added to', 'blue'],
        ['Pending', counts.pending, 'waiting for the school', 'amber'],
        ['Awaiting student', counts.awaitingStudent, 'questions out to students', 'blue'],
        ['Completed by you', counts.completed, 'all time', 'green']
    ];
    return cards.map(function (card) {
        return `<div class="ass-card ass-card-${card[3]}"><span class="ass-card-name">${card[0]}</span><b>${card[1]}</b><span class="ass-small">${card[2]}</span></div>`;
    }).join('');
}

function assRequestPillsContent(counts, filter, superAdmin, canChange) {
    var pills = [
        ['OPEN', superAdmin ? 'Open' : 'My open', counts.open],
        ['PENDING', 'Pending', counts.pending],
        ['CLOSED', 'Completed', counts.all - counts.open], // also the denied and cancelled ones
        ['ALL', superAdmin ? 'All' : 'All mine', counts.all]
    ];
    if (superAdmin) { pills.splice(2, 0, ['UNASSIGNED', 'Unassigned', counts.unassigned]); }
    return pills.map(function (pill) {
        return `<button type="button" class="ass-pill" data-ass-filter="${pill[0]}" aria-pressed="${pill[0] === filter}">${pill[1]} · ${pill[2]}</button>`;
    }).join('') + (canChange ? '<button type="button" id="assWithdrawalAddOpen" class="ass-pill">Add Withdrawal Request</button>' : '');
}

/* state: assRequestState of adminStudentServicesRequests.js */
function assRequestListContent(state) {
    if (state.error) {
        return `<div class="ass-empty" role="alert">${assEscape(state.error)}
            <div class="mt-2"><button type="button" class="btn btn-light" data-ass-request="reload">Try again</button></div></div>`;
    }
    if (!state.requests.length) {
        return '<div class="ass-empty">Nothing matches these filters.</div>';
    }
    return `<div class="ass-table-wrap"><table>
        <thead><tr><th>Ref</th><th>Student</th><th>Request</th><th>Submitted (SGT)</th><th>Status</th><th>Assigned to</th><th>Action</th></tr></thead>
        <tbody>${state.requests.map(function (request) { return assRequestRowContent(request, state.superAdmin); }).join('')}</tbody>
    </table></div>${assPagesContent(state, 'data-ass-request')}`;
}

function assRequestRowContent(request, superAdmin) {
    return `<tr class="${request.important ? 'ass-row-important' : ''}">
        <td class="ass-nowrap"><b>${assEscape(request.requestNo)}</b>${request.important ? '<div><span class="ass-important">IMPORTANT</span></div>' : ''}</td>
        <td><b>${assEscape(request.studentName)}</b><div class="ass-small">${assJoin([request.enrollmentId, request.gradeName])}</div></td>
        <td><b>${assEscape(request.title)}</b><div class="ass-small">${assEscape(request.summary)}</div></td>
        <td class="ass-nowrap">${assTime(request.createdAt)}</td>
        <td>${assStatusContent(request)}</td>
        <td>${assAssignedToContent(request, superAdmin)}${request.alsoOnTask.map(function (name) {
            return `<div class="ass-small">+ ${assEscape(name)}</div>`;
        }).join('')}</td>
        <td><button type="button" class="btn btn-primary" data-ass-request="review" data-id="${request.id}">Review</button></td>
    </tr>`;
}

function assAssignedToContent(request, superAdmin) {
    if (request.assignedTo) { return assPersonContent(request.assignedTo); }
    return superAdmin ? '<span class="ass-status ass-status-alert">UNASSIGNED</span>' : '<span class="ass-small">— with Super Admin</span>';
}

/* an admin with their initials in a circle */
function assPersonContent(name) {
    var words = name.trim().split(/\s+/);
    var initials = words[0].charAt(0) + (words.length > 1 ? words[words.length - 1].charAt(0) : '');
    return `<span class="ass-person"><span class="ass-avatar" aria-hidden="true">${assEscape(initials.toUpperCase())}</span>${assEscape(name)}</span>`;
}

/* attribute: the one the list listens to, with the values previous and next */
function assPagesContent(state, attribute) {
    var pages = Math.ceil(state.total / state.pageSize);
    if (pages < 2) { return ''; }
    return `<div class="ass-pages">
        <button type="button" class="btn btn-light" ${attribute}="previous" ${state.page === 0 ? 'disabled' : ''}>Previous</button>
        Page ${state.page + 1} of ${pages}
        <button type="button" class="btn btn-light" ${attribute}="next" ${state.page + 1 >= pages ? 'disabled' : ''}>Next</button>
    </div>`;
}

/* the filled parts, escaped, with a dot between them */
function assJoin(parts) {
    return parts.filter(Boolean).map(assEscape).join(' · ');
}

/*
 * detail: AdminRequestDetailDTO; serviceContent: the buttons of this request's service;
 * trackerContent: the dispatch tracker of a hard copy, '' for the other services.
 * The order is the BRD's: header, detail lines, dispatch tracker, updates, actions, team, mail trail.
 */
function assDrawerContent(detail, canChange, serviceContent, trackerContent) {
    var request = detail.request;
    var canAct = canChange && request.open;
    return `<div class="ass-drawer-back" data-ass-request="close"></div>
        <div class="ass-drawer" role="dialog" aria-modal="true" aria-labelledby="assDrawerTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <div>
                    <h2 id="assDrawerTitle">${assEscape(request.requestNo)} — ${assEscape(request.title)}</h2>
                    <div class="ass-small">${assJoin([request.studentName, request.email && '✉️ ' + request.email, request.enrollmentId, request.gradeName, 'submitted ' + assTime(request.createdAt) + ' SGT'])}</div>
                    ${detail.dispatch ? `<div class="ass-small">${assJoin([detail.dispatch.toPartner && 'SG: ' + detail.dispatch.toPartner.trackingNo,
                        detail.dispatch.toStudent && 'courier: ' + detail.dispatch.toStudent.trackingNo])}</div>` : ''}
                    ${request.important ? '<span class="ass-important">IMPORTANT</span>' : ''}
                </div>
                <div class="ass-drawer-side">
                    ${assStatusContent(request)}
                    <button type="button" class="ass-drawer-close" data-ass-request="close" aria-label="Close">✕</button>
                </div>
            </div>
            <div class="ass-facts">${detail.lines.map(function (line) {
                return `<div class="ass-line"><b>${assEscape(line.label)}:</b> ${assEscape(line.value)}</div>`;
            }).join('')}</div>
            ${trackerContent || ''}
            ${detail.updates.length ? '<h3>Updates</h3>' + detail.updates.map(assUpdateContent).join('') : ''}
            ${serviceContent}
            ${canAct ? assAskContent(request) : ''}
            ${canAct ? assTeamContent(detail) : ''}
            ${canChange && !request.open ? `<div class="ass-box ass-row"><span class="ass-row-name">Assigned to:</span> ${assAssignedToContent(request, detail.superAdmin)}</div>` : ''}
            ${canAct ? `<div class="mt-2"><button type="button" class="btn btn-light" data-ass-request="important">${request.important ? 'Remove the IMPORTANT tag' : 'Mark as IMPORTANT'}</button></div>` : ''}
            ${!canChange ? `<div class="ass-box ass-small">Assigned to <b>${request.assignedTo ? assEscape(request.assignedTo) : 'the Super Admin'}</b> — only the assignee, added admins or the Super Admin can act.</div>` : ''}
            ${detail.mails.length ? assMailTrailContent(detail.mails) : ''}
        </div>`;
}

/* who works on it. Adding: the assignee and the Super Admin; moving: only the Super Admin */
function assTeamContent(detail) {
    var request = detail.request;
    var notOnTask = detail.admins.filter(function (admin) { return !admin.onTask; });
    // "Move to…" also gives the request to the super admin themselves, when they are on the team
    var superAdminContent = !detail.superAdmin ? '' : assGiveToContent('requests/move', 'Move to…', 'Move',
        detail.admins.filter(function (admin) { return admin.id !== request.assignedToId; }))
        + assGiveToContent('requests/add-member', 'Add admin…', 'Add', notOnTask);
    var team = [request.assignedTo].concat(request.alsoOnTask).filter(Boolean);
    return `<div class="ass-box">
        <div class="ass-row">
            <span class="ass-row-name">Team on this task:</span>
            ${team.length ? team.map(assPersonContent).join('') : assAssignedToContent(request, detail.superAdmin)}
            ${assGiveToContent('requests/add-member', '➕ Add admin to this task…', 'Add', notOnTask)}
            <span class="ass-small">Anyone on the task can act on it.</span>
        </div>
        ${superAdminContent ? `<div class="ass-row"><span class="ass-row-name">Super Admin:</span>${superAdminContent}</div>` : ''}
    </div>`;
}

/* admins: AdminOptionDTO list; path: the call that gets the chosen one */
function assGiveToContent(path, label, buttonLabel, admins) {
    if (!admins.length) { return ''; }
    return `<form class="ass-ask" data-ass-give-to="${path}">
        <select name="adminId" aria-label="${label}"><option value="">${label}</option>${admins.map(function (admin) {
            return `<option value="${admin.id}">${assEscape(admin.name)}${admin.onLeave ? ' (on leave)' : ''}</option>`;
        }).join('')}</select>
        <button type="submit" class="btn btn-light">${buttonLabel}</button>
    </form>`;
}

function assUpdateContent(update) {
    return `<div class="ass-update"><b>${assEscape(update.who)}</b> · ${assTime(update.at)}${update.internal ? ' · <span class="ass-small">internal</span>' : ''}
${assEscape(update.text)}</div>`;
}

function assAskContent(request) {
    return `<div class="ass-box">
        <form id="assAskForm" class="ass-ask">
            <input type="text" id="assQuestion" maxlength="1900" aria-label="Question to the student" placeholder="💬 Type your question to the student…">
            <button type="submit" class="btn btn-primary">Send question</button>
        </form>
        ${request.status === 'ACTION_NEEDED' ? '<div class="ass-small mt-1">A question is already out. The student has not replied yet.</div>' : ''}
    </div>`;
}

function assMailTrailContent(mails) {
    return `<details><summary>Mail trail · ${mails.length}</summary>${mails.map(function (mail) {
        return `<div class="ass-letter-sent"><b>${assEscape(mail.subject)}</b>
<span class="ass-small">to ${assEscape(mail.sentTo)} · ${assTime(mail.at)}</span>
${assEscape(mail.body)}</div>`;
    }).join('')}</details>`;
}
