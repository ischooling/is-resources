/*
 * adminStudentServicesDigitalContent.js
 * What the review drawer shows only for a digital document request (TC, CC, own documents) and for a transcript request.
 * Logic lives in adminStudentServicesDigital.js.
 */

// what can be done with a file besides downloading it: [the action, its button, the button's colour]
var ASS_SIGN_FILE = ['sign', 'Sign & stamp', 'primary'];
var ASS_REMOVE_FILE = ['remove', 'Remove', 'light'];

/* for everybody who may see the request */
function assDigitalFilesContent(detail) {
    var canSign = assRequestState.canChange && detail.request.open && detail.digitalDocuments.OWN_DOCUMENT;
    var complete = canSign && assOnlyOwnDocuments(detail) ? assCompleteContent(detail) : '';
    // it is for the whole request: beside the buttons of a single file, below those of several
    var besideFile = detail.studentFiles.length === 1;
    return assFilesContent("⬇ Download student's file(s)", detail.studentFiles, canSign && ASS_SIGN_FILE, besideFile ? complete : '')
        + (complete && !besideFile ? `<div class="ass-actions justify-content-end mt-2">${complete}</div>` : '')
        + (detail.request.open ? '' : assFilesContent('Signed & stamped copies', detail.signedFiles));
}

/* for the admins who may act on it */
function assDigitalActionsContent(detail) {
    var signed = assFilesContent('Signed & stamped copies — the student gets them when you mark the request as ready', detail.signedFiles, ASS_REMOVE_FILE);
    if (assOnlyOwnDocuments(detail)) { return signed && `<div class="ass-box">${signed}</div>`; }
    var documents = assDocumentsToUpload(detail);
    return `<div class="ass-box">
        ${signed}
        <div class="ass-actions">
            ${assUploadSignedContent(documents)}
            ${assCompleteContent(detail)}
        </div>
        <div class="ass-small mt-1">${$.isEmptyObject(documents) ? 'Every document is uploaded. To replace one, remove it first.' : 'PDF, JPG or PNG, up to 10 MB each. Choose all pages of a document together.'}</div>
    </div>`;
}

/* the school has nothing to upload: it signs the student's files on the screen */
function assOnlyOwnDocuments(detail) {
    return Object.keys(detail.digitalDocuments).join() === 'OWN_DOCUMENT';
}

function assCompleteContent(detail) {
    return `<button type="button" class="btn btn-success" data-ass-service="complete" ${detail.signedFiles.length ? '' : 'disabled'}>Mark ready / complete</button>`;
}

/* what the school uploads, by its code: only what is not uploaded yet. The student's own files are signed on the screen instead (ASS_SIGN_FILE) */
function assDocumentsToUpload(detail) {
    var documents = $.extend({}, detail.documentsToUpload);
    delete documents.OWN_DOCUMENT;
    return documents;
}

/* nothing when every document has its signed copy */
function assUploadSignedContent(documents) {
    if ($.isEmptyObject(documents)) { return ''; }
    return `${assSignedDocumentContent(documents)}<label class="btn btn-light mb-0">Upload signed &amp; stamped scans
                <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" class="sr-only" data-ass-service-files="upload">
            </label>`;
}

/* which document the next upload is */
function assSignedDocumentContent(documents) {
    var codes = Object.keys(documents);
    // the last one is chosen already
    return `<label class="mb-0" for="assSignedDocument">Document type *</label>
            <select id="assSignedDocument" data-ass-signed-document>${codes.length > 1 ? '<option value="">Select document type</option>' : ''}${codes.map(function (code) {
        return `<option value="${code}">${assEscape(documents[code])}</option>`;
    }).join('')}</select>`;
}

/* a transcript that is published but hidden from the student */
function assTranscriptRequestContent() {
    return `<div class="ass-box">
        <div class="ass-actions"><button type="button" class="btn btn-success" data-ass-service="approve">Approve &amp; show transcript</button></div>
        <div class="ass-small mt-1">Approving turns on <b>Show to student</b> for this transcript, the same switch as on the Student Transcript page.</div>
        <div class="ass-ask mt-3">
            <input type="text" id="assDeclineReason" maxlength="1900" aria-label="Reason for declining" placeholder="Reason for declining: the student reads it">
            <button type="button" class="btn btn-danger" data-ass-service="decline">Decline</button>
        </div>
    </div>`;
}

/* action: ASS_SIGN_FILE, ASS_REMOVE_FILE or nothing; lastButton: one more button in every row, may be left out */
function assFilesContent(title, files, action, lastButton) {
    if (!files.length) { return ''; }
    return `<h3>${assEscape(title)}</h3>${files.map(function (file) {
        return `<div class="ass-file-row"><span>📎 ${assEscape(file.name)}</span><span class="ass-actions">
            <button type="button" class="btn btn-light" data-ass-file="${file.id}">Download<span class="sr-only"> ${assEscape(file.name)}</span></button>
            ${action ? `<button type="button" class="btn btn-${action[2]}" data-ass-service="${action[0]}" data-id="${file.id}">${assEscape(action[1])}<span class="sr-only"> ${assEscape(file.name)}</span></button>` : ''}
            ${lastButton || ''}
        </span></div>`;
    }).join('')}`;
}
