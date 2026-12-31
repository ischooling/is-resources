/*
 * adminStudentServicesSignContent.js
 * Markup of "Sign & stamp": the window where the school's stamp and signature are uploaded once, and the one where an admin puts
 * them on a student's document. Logic lives in adminStudentServicesSign.js.
 */

// SignMark.java
var ASS_SIGN_NAMES = { STAMP: 'Stamp', SIGNATURE: 'Signature' };

function assPictureUrl(picture) {
    return 'data:image/png;base64,' + picture;
}

/* pictures: SignMark -> the picture in base64, only those that are uploaded */
function assSignPicturesContent(pictures) {
    return `<div class="ass-drawer-back" data-ass-sign-pictures="close"></div>
        <div class="ass-drawer ass-sign-pictures" role="dialog" aria-modal="true" aria-labelledby="assSignPicturesTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <h2 id="assSignPicturesTitle">Sign &amp; stamp</h2>
                <button type="button" class="ass-drawer-close" data-ass-sign-pictures="close" aria-label="Close">✕</button>
            </div>
            <p class="ass-small my-2">Upload once. Every admin uses these on the students' documents.</p>
            <div class="ass-sign-cards">${Object.keys(ASS_SIGN_NAMES).map(function (mark) { return assSignPictureContent(mark, pictures[mark]); }).join('')}</div>
            <div class="ass-small mt-2">PNG or JPG, up to 5 MB, on a clear or plain white background.</div>
        </div>`;
}

function assSignPictureContent(mark, picture) {
    var name = ASS_SIGN_NAMES[mark];
    return `<div class="ass-sign-card">
        <h3>${name}</h3>
        <div class="ass-sign-picture">${picture ? `<img src="${assPictureUrl(picture)}" alt="${name}">` : '<span class="ass-small">Not uploaded yet</span>'}</div>
        <div class="ass-actions">
            <label class="btn ${picture ? 'btn-light' : 'btn-primary'} mb-0">${picture ? 'Change' : 'Upload'}<span class="sr-only"> ${name}</span>
                <input type="file" accept=".png,.jpg,.jpeg" class="sr-only" data-ass-sign-upload="${mark}">
            </label>
            ${picture ? `<button type="button" class="btn btn-light" data-ass-sign-pictures="remove" data-mark="${mark}">Remove<span class="sr-only"> ${name}</span></button>` : ''}
        </div>
    </div>`;
}

/* the window with the document. sign: assSign; detail: AdminRequestDetailDTO */
function assSignContent(sign, detail) {
    var wishes = detail.lines.filter(function (line) { return /^(Documents|Your documents?|Custom instructions)$/.test(line.label); });
    return `<div class="ass-drawer-back ass-sign-back" data-ass-sign="close"></div>
        <div class="ass-drawer ass-sign" role="dialog" aria-modal="true" aria-labelledby="assSignTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <h2 id="assSignTitle">Sign &amp; stamp — ${assEscape(sign.fileName)}</h2>
                <button type="button" class="ass-drawer-close" data-ass-sign="close" aria-label="Close">✕</button>
            </div>
            <div class="ass-sign-body">
                <div class="ass-sign-area"><div class="ass-sign-page"></div></div>
                <div class="ass-sign-side">
                    <div class="ass-facts">${wishes.map(function (line) {
                        return `<div class="ass-line"><b>${assEscape(line.label)}:</b> ${assEscape(line.value)}</div>`;
                    }).join('')}</div>
                    <div id="assSignTools"></div>
                </div>
            </div>
        </div>`;
}

/* everything beside the page that changes while the admin works */
function assSignToolsContent(sign) {
    var pages = Array.from({ length: sign.pdf.numPages }, function (none, index) { return index + 1; });
    var selected = sign.selected;
    return `<div class="ass-actions">${Object.keys(ASS_SIGN_NAMES).map(function (mark) {
            return `<button type="button" class="btn btn-light" data-ass-sign="add" data-value="${mark}" ${sign.pictures[mark] ? '' : 'disabled title="Not uploaded yet"'}>+ ${ASS_SIGN_NAMES[mark]}</button>`;
        }).join('')}</div>
        ${pages.length > 1 ? `<h3>Page ${sign.page} of ${pages.length}</h3>
        <div class="ass-sign-pages">${pages.map(function (page) {
            var marked = sign.marks.some(function (mark) { return mark.page === page; });
            return `<button type="button" class="${marked ? 'ass-sign-marked' : ''}" data-ass-sign="page" data-value="${page}" aria-label="Page ${page}${marked ? ', signed or stamped' : ''}" aria-pressed="${page === sign.page}">${page}</button>`;
        }).join('')}</div>` : ''}
        ${selected ? `<h3>${ASS_SIGN_NAMES[selected.mark]}</h3>
        <div class="ass-actions">
            ${pages.length > 1 ? '<button type="button" class="btn btn-light" data-ass-sign="every-page">Same place on every page</button>' : ''}
            <button type="button" class="btn btn-light" data-ass-sign="remove">Remove</button>
        </div>` : ''}
        <div class="ass-small mt-3">${sign.marks.length ? 'Drag it to the right place.' : 'Add the stamp or the signature to the page.'}</div>
        <button type="button" class="btn btn-success ass-sign-save" data-ass-sign="save" ${sign.marks.length ? '' : 'disabled'}>Save signed copy</button>`;
}

/* index: its place in sign.marks */
function assSignMarkContent(sign, mark, index) {
    return `<div class="ass-sign-mark ${mark === sign.selected ? 'ass-sign-selected' : ''}" data-ass-sign-mark="${index}" tabindex="0" role="button"
        aria-label="${ASS_SIGN_NAMES[mark.mark]}. Arrow keys move it, Delete removes it.">
        <img src="${assPictureUrl(sign.pictures[mark.mark])}" alt="" draggable="false"></div>`;
}
