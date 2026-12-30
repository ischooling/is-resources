/*
 * adminStudentServicesDigitalContent.js
 * What the review drawer shows only for a digital document request (TC, CC, own documents) and for a transcript request.
 * Logic lives in adminStudentServicesDigital.js.
 */

/* for everybody who may see the request */
function assDigitalFilesContent(detail) {
    return assFilesContent("⬇ Download student's file(s)", detail.studentFiles, false)
        + (detail.request.open ? '' : assFilesContent('Signed & stamped copies', detail.signedFiles, false));
}

/* for the admins who may act on it */
function assDigitalActionsContent(detail) {
    return `<div class="ass-box">
        ${assFilesContent('Signed & stamped copies — the student gets them when you mark the request as ready', detail.signedFiles, true)}
        <div class="ass-actions">
            ${assUploadSignedContent(detail)}
            <button type="button" class="btn btn-success" data-ass-service="complete" ${detail.signedFiles.length ? '' : 'disabled'}>Mark ready / complete</button>
        </div>
        <div class="ass-small mt-1">${$.isEmptyObject(detail.documentsToUpload) ? 'Every document is uploaded. To replace one, remove it first.' : 'PDF, JPG or PNG, up to 10 MB each. Choose all pages of a document together.'}</div>
    </div>`;
}

/* nothing when every document has its signed copy */
function assUploadSignedContent(detail) {
    if ($.isEmptyObject(detail.documentsToUpload)) { return ''; }
    return `${assSignedDocumentContent(detail)}<label class="btn btn-light mb-0">Upload signed &amp; stamped scans
                <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" class="sr-only" data-ass-service-files="upload">
            </label>`;
}

/* which document the next upload is, by its code: only those not uploaded yet */
function assSignedDocumentContent(detail) {
    var codes = Object.keys(detail.documentsToUpload);
    // the last one is chosen already
    return `<label class="mb-0" for="assSignedDocument">Document type *</label>
            <select id="assSignedDocument" data-ass-signed-document>${codes.length > 1 ? '<option value="">Select document type</option>' : ''}${codes.map(function (code) {
        return `<option value="${code}">${assEscape(detail.documentsToUpload[code])}</option>`;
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

function assFilesContent(title, files, canRemove) {
    if (!files.length) { return ''; }
    return `<h3>${assEscape(title)}</h3>${files.map(function (file) {
        return `<div class="ass-file-row"><span>📎 ${assEscape(file.name)}</span><span class="ass-actions">
            <button type="button" class="btn btn-light" data-ass-file="${file.id}">Download<span class="sr-only"> ${assEscape(file.name)}</span></button>
            ${canRemove ? `<button type="button" class="btn btn-light" data-ass-service="remove" data-id="${file.id}">Remove<span class="sr-only"> ${assEscape(file.name)}</span></button>` : ''}
        </span></div>`;
    }).join('')}`;
}
