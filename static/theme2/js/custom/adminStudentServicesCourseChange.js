/*
 * adminStudentServicesCourseChange.js
 * Teacher, batch, courses, learning program and re-enrollment: one approval that completes the request.
 * Extra classes and course extension: the system does them alone, so an open one is paid but could not be done.
 * How a service joins the drawer: adminStudentServicesRequests.js.
 */

// the files load side by side: this one may run first
var assRequestServices = window.assRequestServices || {};

// service -> what the admin has to know before approving; byHand: arranged on the usual screens first
var ASS_COURSE_CHANGES = {
    TEACHER_CHANGE: { byHand: true, text: 'Assign the new teacher in <b>Manage Enrollments</b> first. Approving here completes the request.' },
    BATCH_CHANGE: { byHand: true, text: 'Move the student to the new batch first. Approving here completes the request.' },
    COURSE_WITHDRAW: { text: 'Approving withdraws the course <b>at once</b>: its coming classes are cancelled. It cannot be undone, and there is no refund.' },
    COURSE_SWAP: { byHand: true, text: 'The old course is withdrawn and the new one is added already. Assign the teacher, then complete the request.' },
    COURSE_ADD: { byHand: true, text: 'The course is paid and added already. Assign a teacher if needed, then complete the request.' },
    PROGRAM_CHANGE: { byHand: true, text: 'Change the learning program in <b>Manage Enrollments</b> first. The system checks it when you approve.' },
    RE_ENROLLMENT: { byHand: true, text: 'The next grade is paid. Set up its courses first, then complete the request.' }
};

function assCourseChangeContent(change) {
    return `<div class="ass-box">
        <div class="ass-actions"><button type="button" class="btn btn-success" data-ass-service="approve">Approve &amp; complete</button></div>
        <div class="ass-small mt-1">${change.text}</div>
    </div>`;
}

Object.keys(ASS_COURSE_CHANGES).forEach(function (serviceType) {
    var change = ASS_COURSE_CHANGES[serviceType];
    assRequestServices[serviceType] = {
        content: function () { return assCourseChangeContent(change); },
        actions: {
            approve: function ($button, detail) {
                var question = change.byHand ? 'Is everything arranged in the system? ' : 'The course is withdrawn at once and this cannot be undone. ';
                showConfirmTheme2(question + detail.request.studentName + ' is told by email, and the request is closed.', function () {
                    assChangeRequest('course-change/approve', {});
                }, { title: 'Approve and complete?', confirmLabel: 'Approve & complete' });
            }
        }
    };
});

['EXTRA_CLASSES', 'COURSE_EXTENSION'].forEach(function (serviceType) {
    assRequestServices[serviceType] = {
        content: function () {
            return `<div class="ass-box">
                <div class="ass-actions"><button type="button" class="btn btn-success" data-ass-service="retry">Try again &amp; complete</button></div>
                <div class="ass-small mt-1">This is paid, but the system could not add it by itself: the updates say why. Fix that first, then try again.</div>
            </div>`;
        },
        actions: {
            retry: function () { assChangeRequest('paid/retry', {}); }
        }
    };
});
