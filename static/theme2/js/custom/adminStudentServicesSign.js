/*
 * adminStudentServicesSign.js
 * "Sign & stamp": the school's stamp and signature are uploaded once (button on top of the page, for a Director and the emails in the
 * setting), and an admin puts them on a student's document, on any page. The server draws them into the file; the signed copy then
 * stands in the request like an uploaded one. Markup is in adminStudentServicesSignContent.js.
 */

/* ---- the school's stamp and signature: every change is saved at once, and the server answers with both ---- */

function assSignOnLoad() {
    $('#assSignPicturesOpen').off('click').on('click', function () {
        assShowSignPictures(assPost('sign-pictures/list')).then(function () { $('#assSignPictures .ass-drawer').trigger('focus'); });
    });
    $('#assSignPictures').off()
        .on('click', '[data-ass-sign-pictures=close]', assCloseSignPictures)
        .on('click', '[data-ass-sign-pictures=remove]', function () {
            var mark = $(this).attr('data-mark');
            var name = ASS_SIGN_NAMES[mark].toLowerCase();
            showConfirmTheme2('The admins cannot use the ' + name + ' until a new one is uploaded. Documents that are signed already keep it.', function () {
                assShowSignPictures(assPost('sign-pictures/remove', { mark: mark }), true);
            }, { title: 'Remove the ' + name + '?', confirmLabel: 'Remove' });
        })
        .on('change', '[data-ass-sign-upload]', function () {
            if (!this.files.length) { return; }
            var form = new FormData();
            form.append('mark', $(this).attr('data-ass-sign-upload'));
            form.append('file', this.files[0]);
            this.value = '';   // the same file can be chosen again after an error
            assShowSignPictures(assPostForm('sign-pictures/save', form), true);
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseSignPictures(); }
        });
    $('#assSign').off()
        .on('click', '[data-ass-sign]', function () {
            assOnSignAction($(this).attr('data-ass-sign'), $(this).attr('data-value'));
        })
        .on('pointerdown', '[data-ass-sign-mark]', assStartDrag)
        .on('pointermove', '[data-ass-sign-mark]', assDrag)
        .on('pointerup pointercancel', '[data-ass-sign-mark]', function () { assSign.drag = null; })
        .on('focusin', '[data-ass-sign-mark]', function () { assSelectMark(assSign.marks[$(this).attr('data-ass-sign-mark')]); })
        .on('keydown', '[data-ass-sign-mark]', assOnMarkKey)
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseSign(); }
        });
}

function assShowSignPictures(call, tell) {
    return call.then(function (response) {
        $('#assSignPictures').html(assSignPicturesContent(response.details));
        if (tell) { showMessageTheme2(1, response.message); }
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assCloseSignPictures() {
    $('#assSignPictures').empty();
    $('#assSignPicturesOpen').trigger('focus');
}

/* ---- the window with the document ---- */

// the document that is open: its marks are SignMarkDTO (x and y are parts of the page, 0 to 1)
var assSign = null;
// the marks of the documents that were open before, by file: whoever corrects a signed copy does not start again
var assSignMarksOf = {};

function assOpenSign(detail, fileId) {
    assPost('requests/sign-sheet', { id: detail.request.id, fileId: fileId }).then(function (response) {
        var sheet = response.details;
        customLoader(true);
        return Promise.all([assOpenPdf(sheet.pdf), assPictureShapes(sheet.pictures)]).then(function (opened) {
            assSign = {
                requestId: detail.request.id,
                fileId: fileId,
                fileName: detail.studentFiles.find(function (file) { return file.id === fileId; }).name,
                replaces: sheet.replaces,
                pdf: opened[0],
                pictures: sheet.pictures,
                widths: sheet.widths,   // the school's fixed size: parts of the page's shorter side
                shapes: opened[1],   // height / width of each picture
                pageShape: 1,        // width / height of the page that is shown
                marks: (assSignMarksOf[fileId] || sheet.marks).filter(function (mark) { return sheet.pictures[mark.mark]; }),
                selected: null,
                drag: null
            };
            assSign.page = assSign.marks.length ? assSign.marks[0].page : 1;
            $('#assSign').html(assSignContent(assSign, detail)).find('.ass-drawer').trigger('focus');
            $(window).off('resize.assSign').on('resize.assSign', assShowSignPage);
            assShowSignPage();
        }).finally(function () { customLoader(false); });
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assCloseSign() {
    assSignMarksOf[assSign.fileId] = assSign.marks;
    assSign.pdf.loadingTask.destroy();
    assSign = null;
    $(window).off('resize.assSign');
    $('#assSign').empty();
    $('#assRequestDrawer .ass-drawer').trigger('focus');
}

/* the PDF viewer the portal has already, without its own page around it */
function assOpenPdf(base64) {
    var folder = new URL(APP_BASE_URL + 'static/pdfjs/', location.href).href;
    return import(folder + 'build/pdf.mjs').then(function (pdfjs) {
        pdfjs.GlobalWorkerOptions.workerSrc = folder + 'build/pdf.worker.mjs';
        return pdfjs.getDocument({
            data: Uint8Array.from(atob(base64), function (letter) { return letter.charCodeAt(0); }),
            standardFontDataUrl: folder + 'web/standard_fonts/',
            wasmUrl: folder + 'web/wasm/',
            iccUrl: folder + 'web/iccs/'
        }).promise;
    });
}

function assPictureShapes(pictures) {
    var shapes = {};
    return Promise.all(Object.keys(pictures).map(function (mark) {
        var image = new Image();
        image.src = assPictureUrl(pictures[mark]);
        return image.decode().then(function () { shapes[mark] = image.naturalHeight / image.naturalWidth; });
    })).then(function () { return shapes; });
}

/* the whole page fits into the window, so a mark is seen in relation to all of it */
function assShowSignPage() {
    var sign = assSign;
    var pageNo = sign.page;
    assShowSignTools();
    return sign.pdf.getPage(pageNo).then(function (page) {
        if (assSign !== sign || sign.page !== pageNo) { return; }   // another page was chosen meanwhile
        var $area = $('#assSign .ass-sign-area');
        var size = page.getViewport({ scale: 1 });
        var scale = Math.min($area.width() / size.width, $area.height() / size.height);
        var viewport = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });
        var canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        sign.pageShape = size.width / size.height;
        $area.find('.ass-sign-page').css({ width: size.width * scale, height: size.height * scale }).html(canvas);
        assShowSignMarks();
        return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
    }).catch(function (error) {
        if (assSign === sign) { showMessageTheme2(0, 'This page could not be shown: ' + error.message); }
    });
}

function assShowSignTools() {
    $('#assSignTools').html(assSignToolsContent(assSign));
}

function assShowSignMarks() {
    var $page = $('#assSign .ass-sign-page');
    $page.find('.ass-sign-mark').remove();
    assSign.marks.forEach(function (mark, index) {
        if (mark.page !== assSign.page) { return; }
        $page.append(assSignMarkContent(assSign, mark, index));
        assPlaceMark(mark, {});   // one copied from a page of another shape may hang over the edge here
    });
}

/* change: the new x or y. The mark stays inside the page. */
function assPlaceMark(mark, change) {
    var width = assSign.widths[mark.mark] * Math.min(1, 1 / assSign.pageShape);
    var height = width * assSign.pageShape * assSign.shapes[mark.mark];
    $.extend(mark, change);
    mark.x = Math.max(Math.min(mark.x, 1 - width), 0);
    mark.y = Math.max(Math.min(mark.y, 1 - height), 0);
    assMarkElement(mark).css({ left: mark.x * 100 + '%', top: mark.y * 100 + '%', width: width * 100 + '%' });
}

function assMarkElement(mark) {
    return $('#assSign [data-ass-sign-mark="' + assSign.marks.indexOf(mark) + '"]');
}

function assSelectMark(mark) {
    if (assSign.selected === mark) { return; }
    assSign.selected = mark;
    $('#assSign .ass-sign-mark').removeClass('ass-sign-selected');
    if (mark) { assMarkElement(mark).addClass('ass-sign-selected'); }
    assShowSignTools();
}

function assStartDrag(event) {
    var mark = assSign.marks[$(this).attr('data-ass-sign-mark')];
    this.setPointerCapture(event.originalEvent.pointerId);
    assSelectMark(mark);
    assSign.drag = { mark: mark, left: event.clientX, top: event.clientY, x: mark.x, y: mark.y };
}

function assDrag(event) {
    var drag = assSign.drag;
    if (!drag) { return; }
    var $page = $('#assSign .ass-sign-page');
    var right = (event.clientX - drag.left) / $page.width();
    var down = (event.clientY - drag.top) / $page.height();
    assPlaceMark(drag.mark, { x: drag.x + right, y: drag.y + down });
}

function assOnMarkKey(event) {
    var mark = assSign.marks[$(this).attr('data-ass-sign-mark')];
    var change = {
        ArrowLeft: { x: mark.x - 0.01 }, ArrowRight: { x: mark.x + 0.01 }, ArrowUp: { y: mark.y - 0.01 }, ArrowDown: { y: mark.y + 0.01 }
    }[event.key];
    if (change) {
        event.preventDefault();
        assPlaceMark(mark, change);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        assOnSignAction('remove');
    }
}

function assOnSignAction(action, value) {
    if (action === 'close') { assCloseSign(); }
    if (action === 'page') {
        assSign.page = Number(value);
        assSign.selected = null;
        assShowSignPage();
    }
    if (action === 'add') { assAddMark(value); }
    if (action === 'every-page') { assMarkEveryPage(assSign.selected); }
    if (action === 'remove') {
        assSign.marks = assSign.marks.filter(function (mark) { return mark !== assSign.selected; });
        assSelectMark(null);
        assShowSignMarks();
        assShowSignTools();
    }
    if (action === 'save') { assSaveSigned(); }
}

/* where the last one of its kind is, so that it stands in the same place on several pages */
function assAddMark(kind) {
    var others = assSign.marks.filter(function (mark) { return mark.mark === kind; });
    var added = $.extend({ x: 0.4, y: 0.4 }, others[others.length - 1], { mark: kind, page: assSign.page });
    if (others.some(function (mark) { return mark.page === added.page; })) {
        added.x = Math.abs(added.x - 0.06);   // beside it, not on top of it
        added.y = Math.abs(added.y - 0.06);
    }
    assSign.marks.push(added);
    assShowSignMarks();
    assSelectMark(added);
}

function assMarkEveryPage(selected) {
    assSign.marks = assSign.marks.filter(function (mark) { return mark.page === selected.page || mark.mark !== selected.mark; });
    for (var page = 1; page <= assSign.pdf.numPages; page++) {
        if (page !== selected.page) { assSign.marks.push($.extend({}, selected, { page: page })); }
    }
    assShowSignMarks();
    assShowSignTools();
}

function assSaveSigned() {
    var save = function () {
        assPost('requests/sign-file', { id: assSign.requestId, fileId: assSign.fileId, marks: assSign.marks }).then(function (response) {
            assCloseSign();
            assShowDetail(response.details);
            showMessageTheme2(1, response.message);
        }).catch(function (error) {
            showMessageTheme2(0, error.message);
        });
    };
    if (!assSign.replaces) { return save(); }
    showConfirmTheme2(assSign.replaces + ' is on the request already. The new copy takes its place.', save,
        { title: 'Replace the signed copy?', confirmLabel: 'Replace' });
}
