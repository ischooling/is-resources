/*
 * adminStudentServicesMailsContent.js
 * Markup of the "Email Templates & Log" tab. Logic lives in adminStudentServicesMails.js.
 */

// MailTemplateDTO.audience -> the badge of the letter
var ASS_MAIL_VERSIONS = { STUDENT: 'STUDENT / PARENT VERSION', ADMIN: 'ADMIN VERSION', TEACHER: 'TEACHER VERSION', SUPER_ADMIN: 'SUPER ADMIN VERSION' };

// LoggedMailDTO.status (EMAIL_SEND_LOG.MAIL_STATUS) -> what the admin reads, and the color of the badge. Any other status: "Not sent".
var ASS_MAIL_STATUS = {
    SUCCESS: ['Sent', 'done'],
    QUEUED: ['Sending', 'work'],
    FAILED: ['Failed', 'alert'],
    EXCEPTION: ['Failed', 'alert']
};

function assMailsPageContent() {
    return `<h2 class="ass-heading">Email Templates &amp; Log</h2>
        <div class="ass-pills" role="group" aria-label="Show">
            <button type="button" class="ass-pill" data-ass-mail-view="log" aria-pressed="true">Email log</button>
            <button type="button" class="ass-pill" data-ass-mail-view="templates" aria-pressed="false">Templates</button>
        </div>
        <div id="assMailLogView">
            <div class="ass-note"><b>Every Student Services email that was made for a real student, parent, teacher or admin</b>, newest first. <b>Not sent</b> means that the email was made, but sending is switched off on this server or for that address.</div>
            <form id="assMailSearch" class="ass-filters">
                <label>Search<input type="text" name="search" placeholder="Student, REQ number, email"></label>
                <button type="submit" class="btn btn-primary">Search</button>
                <button type="reset" class="btn btn-dark">Reset</button>
            </form>
            <div id="assMailLog"><div class="ass-empty">Loading…</div></div>
        </div>
        <div id="assMailTemplatesView" style="display:none">
            <div class="ass-note">These are <b>every email the Student Services workflows send</b> — to students &amp; parents and to admins. Each card notes <b>when it goes out</b> and <b>who it goes to</b>. The names and numbers are samples, and the school's logo and address are added when a mail is sent. The emails of real students are in the <b>Email log</b>.</div>
            <div id="assMails"><div class="ass-empty">Loading…</div></div>
        </div>`;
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

function assMailsErrorContent(message) {
    return `<div class="ass-empty" role="alert">${assEscape(message)}
        <div class="mt-2"><button type="button" class="btn btn-light" data-ass-mails="reload">Try again</button></div></div>`;
}

/* mails: MailTemplateDTO list, the mails of a group follow each other */
function assMailTemplatesContent(mails) {
    return mails.map(function (mail, index) {
        var newGroup = index === 0 || mails[index - 1].group !== mail.group;
        return (newGroup ? `<h3 class="ass-mail-group">${assEscape(mail.group)}</h3>` : '') + assMailTemplateContent(mail, index + 1);
    }).join('');
}

function assMailTemplateContent(mail, number) {
    return `<div class="ass-mail">
        <div class="ass-mail-head">
            <div><h4>${number} · ${assEscape(mail.title)}</h4><div class="ass-small">${assEscape(mail.about)}</div></div>
            <span class="ass-mail-to">→ ${assEscape(mail.sentTo)}</span>
        </div>
        <div class="ass-mail-subject">Subject: <b>${assEscape(mail.subject)}</b></div>
        ${mail.letter
            // the server lets only harmless HTML through (StudentServiceMailCatalogUtil)
            ? `<details open><summary>${ASS_MAIL_VERSIONS[mail.audience]}</summary><div class="ass-letter">${mail.letter}</div></details>`
            : '<div class="ass-small" role="alert">⚠️ The text of this mail is missing in the database, so it is not sent. Please tell the tech team.</div>'}
    </div>`;
}
