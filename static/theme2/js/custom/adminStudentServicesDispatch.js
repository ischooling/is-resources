/*
 * adminStudentServicesDispatch.js
 * What an admin does with a hard copy: move it one step on (printed, leg 1 to Singapore, received, notarized, leg 2 to the
 * student, delivered) and correct what was recorded for a leg. The server decides which step is allowed.
 * Markup is in adminStudentServicesDispatchContent.js; how a service joins the drawer: adminStudentServicesRequests.js.
 */

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

assRequestServices.HARD_COPY = {
    trackerContent: function (detail) { return assDispatchTrackerContent(detail.dispatch); },
    content: function (detail) { return assDispatchActionsContent(detail); },
    actions: {
        printed: function ($button, detail) {
            assConfirmStep('Mark as printed?', assStudentIsTold(detail, 'the order is in process'), 'dispatch/printed', {});
        },
        'to-partner': function ($button) {
            var leg = assLegFields($button);
            if (assLegProblem(leg)) { return; }
            assConfirmStep('Dispatch leg 1?', leg.trackingNo + ' to ' + leg.partnerName + '. The team is emailed, the student is not.', 'dispatch/to-partner', leg);
        },
        received: function () { assChangeRequest('dispatch/received', {}); },
        notarized: function ($button, detail) {
            var message = detail.dispatch.notarized ? assStudentIsTold(detail, 'the documents are notarized')
                : 'No notarization was ordered, so the student gets no email. This step cannot be undone.';
            assConfirmStep('Is Singapore done?', message, 'dispatch/notarized', {});
        },
        ship: function ($button, detail) {
            var leg = assLegFields($button);
            if (assLegProblem(leg)) { return; }
            assConfirmStep('Ship to the student?', assStudentIsTold(detail, 'the tracking number is ' + leg.trackingNo), 'dispatch/ship', leg);
        },
        delivered: function ($button, detail) {
            assConfirmStep('Mark as delivered?', assStudentIsTold(detail, 'the documents were delivered') + ' The request is closed.', 'dispatch/delivered', {});
        },
        'edit-leg': function ($button) {
            var leg = assLegFields($button);
            if (assLegProblem(leg)) { return; }
            assChangeRequest('dispatch/edit-leg', $.extend({ legNo: Number($button.attr('data-leg')) }, leg));
        }
    }
};

function assStudentIsTold(detail, what) {
    return detail.request.studentName + ' gets an email that ' + what + '. This step cannot be undone.';
}

function assConfirmStep(title, message, path, change) {
    showConfirmTheme2(message, function () { assChangeRequest(path, change); }, { title: title, confirmLabel: 'Yes, continue' });
}

/* what was typed in the form around the button: { trackingNo: '...', courier: '...', ... } */
function assLegFields($button) {
    var fields = {};
    $button.closest('[data-ass-leg-form]').find('[name]').each(function () {
        fields[this.name] = this.value.trim();
    });
    return fields;
}

/* tells the admin what is missing; true when something is */
function assLegProblem(leg) {
    var problem = leg.partnerName === '' ? 'Name the dispatch-to partner.'
        : leg.courier === ASS_OTHER && !leg.courierOther ? 'Name the courier service.'
        : !leg.trackingNo ? 'Enter the tracking number first.'
        : leg.chargesUsd && !/^\d{1,5}(\.\d{1,2})?$/.test(leg.chargesUsd) ? 'Courier charges must be an amount in USD, for example 113.96.' : '';
    if (problem) { showMessageTheme2(0, problem); }
    return problem !== '';
}
