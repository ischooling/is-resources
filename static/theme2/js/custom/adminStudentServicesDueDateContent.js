/*
 * adminStudentServicesDueDateContent.js
 * Markup of the fee due date extension: the decision in the review drawer, "Extension limits" and the "Extension Log" tab.
 * Logic lives in adminStudentServicesDueDate.js.
 */

/* "2026-12-28" as "28 Dec 2026" */
function assDay(isoDay) {
    return new Date(isoDay).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/* detail.dueDate: the due date as it is now; empty when the payment is paid. firstDay: the first day that can be chosen */
function assDueDateContent(detail, firstDay) {
    var decline = '<button type="button" class="btn btn-danger" data-ass-service="decline">Decline</button>';
    if (!detail.dueDate) {
        return `<div class="ass-box"><div class="ass-small mb-2">This payment is not open any more, so its due date cannot move.</div>${decline}</div>`;
    }
    return `<div class="ass-box">
        <div class="ass-actions">
            <label class="mb-0" for="assNewDueDate">New due date *</label>
            <input type="date" id="assNewDueDate" min="${firstDay}">
            <button type="button" class="btn btn-success" data-ass-service="approve">Approve — set new due date</button>
            ${decline}
        </div>
        <div class="ass-small mt-1">Due now: <b>${assDay(detail.dueDate)}</b>. Dates here are in the student's timezone, as on the student's Fee Details page. A custom date does not use the student's free extensions.</div>
    </div>`;
}

/* settings: ExtensionSettingsDTO */
function assLimitsContent(settings) {
    return `<div class="ass-drawer-back" data-ass-limits="close"></div>
        <div class="ass-drawer ass-settings ass-limits" role="dialog" aria-modal="true" aria-labelledby="assLimitsTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <h2 id="assLimitsTitle">🗓️ Fee extension limits</h2>
                <button type="button" class="ass-drawer-close" data-ass-limits="close" aria-label="Close">✕</button>
            </div>
            <p class="ass-small my-2">How many times a payment may move by 1 or 2 weeks without an admin. The student's own extensions and the ones the teachers give count together. It starts again with each grade.${settings.canEdit ? '' : ' <b>Only the Super Admin can change these limits.</b>'}</p>
            <h3>Years with International Schooling</h3>
            <div class="ass-table-wrap"><table>
                <thead><tr><th>Years</th><th>Extensions per grade</th></tr></thead>
                <tbody>${settings.limits.map(function (limit, index) {
                    return assLimitRowContent(limit, index === settings.limits.length - 1, settings.canEdit);
                }).join('')}</tbody>
            </table></div>
            <h3>Students with their own limit</h3>
            <p class="ass-small">A student's own limit beats the one for their years.</p>
            ${settings.canEdit ? assLimitFormContent() : ''}
            ${settings.overrides.length ? assOverridesContent(settings) : '<div class="ass-small">No student has their own limit.</div>'}
        </div>`;
}

function assLimitRowContent(limit, last, canEdit) {
    var years = limit.years + (last ? '+' : '') + (limit.years === 1 && !last ? ' year' : ' years');
    return `<tr><td><b>${years}</b></td>
        <td><input type="number" min="0" max="20" value="${limit.allowed}" data-ass-limit-years="${limit.years}" aria-label="Extensions per grade, ${years}" ${canEdit ? '' : 'disabled'}></td></tr>`;
}

function assLimitFormContent() {
    return `<form id="assLimitStudent" class="ass-actions mb-3">
        <input type="text" name="enrollmentId" maxlength="50" aria-label="Enrollment ID" placeholder="Enrollment ID">
        <input type="number" name="allowed" min="0" max="20" aria-label="Extensions per grade" placeholder="0–20">
        <button type="submit" class="btn btn-primary">Save student's limit</button>
    </form>`;
}

function assOverridesContent(settings) {
    return `<div class="ass-table-wrap"><table>
        <thead><tr><th>Student</th><th>Extensions per grade</th>${settings.canEdit ? '<th>Action</th>' : ''}</tr></thead>
        <tbody>${settings.overrides.map(function (student) {
            return `<tr><td class="ass-settings-name"><b>${assEscape(student.name)}</b><div class="ass-small">${assJoin([student.enrollmentId])}</div></td>
                <td>${student.allowed}</td>
                ${settings.canEdit ? `<td><button type="button" class="btn btn-light" data-ass-limit-remove="${student.studentId}">Remove<span class="sr-only"> the limit of ${assEscape(student.name)}</span></button></td>` : ''}</tr>`;
        }).join('')}</tbody>
    </table></div>`;
}

// ExtensionLogPageDTO.Entry.action -> what the admin reads, and the color of the badge
var ASS_EXTENSION_ACTIONS = {
    LIMIT_GIVEN: ['Limit given', 'done'],
    LIMIT_CHANGED: ['Limit changed', 'work'],
    LIMIT_REMOVED: ['Limit removed', 'alert'],
    DATE_APPROVED: ['New due date approved', 'done'],
    DATE_DECLINED: ['Request declined', 'alert'],
    EXTENDED_BY_STUDENT: ['Fee: used by student', 'off'],
    EXTENDED_BY_TEACHER: ['Fee: given by teacher', 'work'],
    COURSE_BY_TEACHER: ['Course: free, by teacher', 'work'],
    COURSE_FREE: ['Course: free, automatic', 'off'],
    COURSE_PAID: ['Course: paid by student', 'done']
};

// who did it when the entry names nobody
var ASS_EXTENSION_DONE_BY = {
    EXTENDED_BY_STUDENT: 'Student (automatic)',
    COURSE_FREE: 'System (automatic)',
    COURSE_PAID: 'Student (paid)'
};

function assExtensionLogPageContent() {
    return `<h2 class="ass-heading">Extension Log</h2>
        <div class="ass-note"><b>Every fee and course extension of a student</b>, newest first: what a teacher gave, what the student used or paid for, the free course weeks the system gave, which admin decided a request for another due date, and which admin gave, changed or removed a student's own limit.</div>
        <form id="assExtensionSearch" class="ass-filters">
            <label>Search<input type="text" name="search" placeholder="Student, enrollment ID, teacher, admin, REQ"></label>
            <button type="submit" class="btn btn-primary">Search</button>
            <button type="reset" class="btn btn-dark">Reset</button>
        </form>
        <div id="assExtensionLog"><div class="ass-empty">Loading…</div></div>`;
}

/* state: assExtensionLogState of adminStudentServicesDueDate.js */
function assExtensionLogContent(state) {
    if (state.error) {
        return `<div class="ass-empty" role="alert">${assEscape(state.error)}
            <div class="mt-2"><button type="button" class="btn btn-light" data-ass-extension-log="reload">Try again</button></div></div>`;
    }
    if (!state.entries.length) {
        return `<div class="ass-empty">${state.search ? 'Nothing matches this search.' : 'No extension yet.'}</div>`;
    }
    return `<div class="ass-table-wrap ass-mail-log"><table>
        <thead><tr><th>Time (SGT)</th><th>Student</th><th>What</th><th>Before</th><th>After</th><th>Done by</th></tr></thead>
        <tbody>${state.entries.map(assExtensionLogRowContent).join('')}</tbody>
    </table></div>${assPagesContent(state, 'data-ass-extension-log')}`;
}

function assExtensionLogRowContent(entry) {
    var action = ASS_EXTENSION_ACTIONS[entry.action] || [entry.action, 'off'];
    var isLimit = entry.action.indexOf('LIMIT_') === 0;
    var isCourse = entry.action.indexOf('COURSE_') === 0;
    var about = [entry.requestNo, entry.about];
    if (isCourse) {
        about.push(entry.weeks + (entry.weeks === 1 ? ' week' : ' weeks'));
    }
    // the dates of a course were not kept in the past
    var noNewDate = isCourse ? '—' : 'Not changed';
    return `<tr>
        <td class="ass-nowrap">${assTime(entry.at)}</td>
        <td><b>${assEscape(entry.studentName)}</b><div class="ass-small">${assJoin([entry.enrollmentId])}</div></td>
        <td><span class="ass-status ass-status-${action[1]}">${assEscape(action[0])}</span><div class="ass-small">${isLimit ? 'Automatic extensions per grade' : assJoin(about)}</div></td>
        <td>${isLimit ? assLimitText(entry.before) : assEscape(entry.before || '—')}</td>
        <td><b>${isLimit ? assLimitText(entry.after) : assEscape(entry.after || noNewDate)}</b></td>
        <td>${entry.by ? `<b>${assEscape(entry.by)}</b>` : ASS_EXTENSION_DONE_BY[entry.action] || '—'}</td>
    </tr>`;
}

/* allowed: null = the student has no own limit */
function assLimitText(allowed) {
    return allowed === null ? 'Limit for their years' : assEscape(allowed);
}
