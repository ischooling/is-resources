/*
 * adminStudentServicesDigital.js
 * What an admin does with a digital document request: open the student's files, sign them on the screen (adminStudentServicesSign.js) or
 * upload the signed copies, complete.
 * And with a transcript request: show the transcript to the student, or decline.
 * Markup is in adminStudentServicesDigitalContent.js; how a service joins the drawer: adminStudentServicesRequests.js.
 */

var ASS_SCAN_MAX_BYTES = 10 * 1024 * 1024;
var ASS_UPLOAD_MAX_BYTES = 45 * 1024 * 1024;   // the server takes 50 MB in one go

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

assRequestServices.DIGITAL_DOCUMENT = {
    viewContent: function (detail) { return assDigitalFilesContent(detail); },
    content: function (detail) { return assDigitalActionsContent(detail); },
    actions: {
        upload: function ($input, detail) {
            var files = Array.from($input[0].files);
            var $document = $input.closest('.ass-box').find('[data-ass-signed-document]');
            var problem = $document.val() ? assScanProblem(files) : 'Please select the document type first.';
            if (problem) {
                $input.val('');
                showMessageTheme2(0, problem);
                return;
            }
            var form = new FormData();
            form.append('id', detail.request.id);
            form.append('document', $document.val());
            files.forEach(function (file) { form.append('files', file); });
            assShowChange(assPostForm('requests/upload-files', form));
        },
        sign: function ($button, detail) {
            assOpenSign(detail, Number($button.attr('data-id')));
        },
        remove: function ($button) {
            assChangeRequest('requests/remove-file', { fileId: Number($button.attr('data-id')) });
        },
        complete: function ($button, detail) {
            showConfirmTheme2(detail.signedFiles.length + ' file(s) go to ' + detail.request.studentName
                + ', and the request is closed. This cannot be undone.', function () {
                assChangeRequest('requests/complete', {});
            }, { title: 'Mark as ready?', confirmLabel: 'Mark ready' });
        }
    }
};

assRequestServices.TRANSCRIPT_ACCESS = {
    content: function () { return assTranscriptRequestContent(); },
    actions: {
        approve: function ($button, detail) {
            showConfirmTheme2(detail.request.studentName + ' can download the transcript at once and is told by email. The request is closed.', function () {
                assChangeRequest('transcript/approve', {});
            }, { title: 'Show this transcript?', confirmLabel: 'Approve & show' });
        },
        decline: function ($button, detail) {
            var reason = $('#assDeclineReason').val().trim();
            if (!reason) {
                showMessageTheme2(0, 'Please type the reason first. The student reads it.');
                return;
            }
            showConfirmTheme2('The transcript stays hidden. ' + detail.request.studentName + ' is told the reason by email, and the request is closed.', function () {
                assChangeRequest('transcript/decline', { reason: reason });
            }, { title: 'Decline this request?', confirmLabel: 'Decline' });
        }
    }
};

/* why these files cannot be uploaded, or ''; the server looks inside them again */
function assScanProblem(files) {
    var total = 0;
    for (var i = 0; i < files.length; i++) {
        if (!/\.(pdf|jpe?g|png)$/i.test(files[i].name)) { return 'File ' + (i + 1) + ' must be a PDF, JPG or PNG file.'; }
        if (files[i].size > ASS_SCAN_MAX_BYTES) { return 'File ' + (i + 1) + ' is too big. Each file can be up to 10 MB.'; }
        total += files[i].size;
    }
    if (!files.length) { return 'Please choose a file.'; }
    return total > ASS_UPLOAD_MAX_BYTES ? 'These files are too big together. Please upload them in smaller groups.' : '';
}
