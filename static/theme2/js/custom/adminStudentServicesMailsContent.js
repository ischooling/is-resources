/*
 * adminStudentServicesMailsContent.js
 * Markup of the "Email Log" tab. Logic lives in adminStudentServicesMails.js.
 */

// LoggedMailDTO.status (EMAIL_SEND_LOG.MAIL_STATUS) -> what the admin reads, and the color of the badge. Any other status: "Not sent".
var ASS_MAIL_STATUS = {
    SUCCESS: ['Sent', 'done'],
    QUEUED: ['Sending', 'work'],
    FAILED: ['Failed', 'alert'],
    EXCEPTION: ['Failed', 'alert']
};

function assMailsPageContent() {
    return `<h2 class="ass-heading">Email Log</h2>
        <div class="ass-note"><b>Every Student Services email that was made for a real student, parent, teacher or admin</b>, newest first. <b>Not sent</b> means that the email was made, but sending is switched off on this server or for that address.</div>
        <form id="assMailSearch" class="ass-filters">
            <label>Search<input type="text" name="search" placeholder="Student, REQ number, email"></label>
            <button type="submit" class="btn btn-primary">Search</button>
            <button type="reset" class="btn btn-dark">Reset</button>
        </form>
        <div id="assMailLog"><div class="ass-empty">Loading…</div></div>`;
}

/* state: assMailLogState of adminStudentServicesMails.js */
function assMailLogContent(state) {
    if (state.error) {
        return `<div class="ass-empty" role="alert">${assEscape(state.error)}
            <div class="mt-2"><button type="button" class="btn btn-light" data-ass-mail-log="reload">Try again</button></div></div>`;
    }
    if (!state.mails.length) {
        return `<div class="ass-empty">${state.search ? 'No email matches this search.' : 'No email yet.'}</div>`;
    }
    return `<div class="ass-table-wrap ass-mail-log"><table>
        <thead><tr><th>Time (SGT)</th><th>Student</th><th>Email</th><th>Sent to</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${state.mails.map(assMailLogRowContent).join('')}</tbody>
    </table></div>${assPagesContent(state, 'data-ass-mail-log')}`;
}

function assMailLogRowContent(mail) {
    var status = ASS_MAIL_STATUS[mail.status] || ['Not sent', 'off'];
    return `<tr>
        <td class="ass-nowrap">${assTime(mail.at)}</td>
        <td>${mail.studentName ? `<b>${assEscape(mail.studentName)}</b>` : '—'}</td>
        <td><b>${assEscape(mail.subject)}</b><div class="ass-small">${assEscape(mail.title)}</div></td>
        <td>${assEscape((mail.sentTo || '').split(',').join(', '))}</td>
        <td><span class="ass-status ass-status-${status[1]}">${status[0]}</span></td>
        <td><button type="button" class="btn btn-light" data-ass-mail-log="letter" data-id="${mail.id}" aria-expanded="false">View mail</button></td>
    </tr>`;
}

/* letter: the server lets only harmless HTML through (StudentServiceMailCatalogUtil) */
function assLoggedLetterContent(id, letter) {
    return `<tr id="assLoggedLetter-${id}"><td colspan="6"><div class="ass-letter">${letter}</div></td></tr>`;
}
