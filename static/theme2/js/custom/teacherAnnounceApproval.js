/*
 * Admin "Announcements" list (page school-announce-list): Approve / Reject a teacher's announcement that waits for
 * approval (65_2_0, 16 Dec 2026, the manager's change: a teacher's announcement reaches students and parents only after
 * School Administration approves it).
 *
 * The row menu of a "Pending approval" row (SchoolAnnounceListTable.jsp) calls taaOpen. A small pop-up asks for the
 * note (required to reject, optional to approve) and Yes sends it to {schoolId}/dashboard/teacher-announce-approval/decide
 * (TeacherAnnounceApprovalController -> TeacherAnnounceApprovalUtil). All the rules are on the server: the UPDATE right
 * on this menu, decided once, the students found again on approval, the mail to the teacher. This file only collects the
 * note, calls the API, shows the answer and reloads the list (refreshAnnouncementList, SchoolAnnounceList.jsp).
 */

/* Page state: id = the announcement in the pop-up, decision = 'APPROVE' or 'REJECT', busy = a call is running. */
var TAA = { id: null, decision: null, busy: false };

/** Most characters of the note (SCHOOL_ANNOUNCE.APPROVAL_NOTE). */
var TAA_NOTE_MAX = 500;

/** Calls the decide API with a JSON body; gives back a promise of the answer. */
function taaCall(body) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/teacher-announce-approval/decide',
		data: JSON.stringify(body || {}),
		dataType: 'json'
	});
}

/** The pop-up, added to the page once. Texts are set by taaOpen with .text(), never as HTML. */
function taaModalHtml() {
	return ''
	+ '<div class="modal fade" id="taaModal" tabindex="-1" role="dialog" aria-labelledby="taaTitle" aria-hidden="true" style="z-index:1060">'
		+ '<div class="modal-dialog" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title" id="taaTitle"></h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body">'
				+ '<p class="mb-1 font-weight-bold" id="taaSubject"></p>'
				+ '<p class="text-muted small" id="taaHelp"></p>'
				+ '<label for="taaNote" class="font-weight-semi-bold mb-1" id="taaNoteLabel"></label>'
				+ '<textarea class="form-control" id="taaNote" rows="3" maxlength="' + TAA_NOTE_MAX + '" oninput="taaCount()"></textarea>'
				+ '<div class="text-right text-muted small" id="taaCount"></div>'
			+ '</div>'
			+ '<div class="modal-footer">'
				+ '<button type="button" class="btn btn-secondary" data-dismiss="modal">No</button>'
				+ '<button type="button" class="btn" id="taaYesBtn" onclick="taaSend()"></button>'
			+ '</div>'
		+ '</div></div>'
	+ '</div>';
}

/**
 * Opens the pop-up for one row. link = the menu item clicked (the subject is read from its row), id = the
 * announcement, decision = 'APPROVE' or 'REJECT'.
 */
function taaOpen(link, id, decision) {
	if ($('#taaModal').length === 0) {
		$('body').append(taaModalHtml());
	}
	TAA.id = id;
	TAA.decision = decision === 'REJECT' ? 'REJECT' : 'APPROVE';
	var reject = TAA.decision === 'REJECT';
	// The subject is the row's 2nd cell, without its "By teacher" badge.
	var subject = $.trim($(link).closest('tr').children('td').eq(1).clone().children('.badge').remove().end().text());
	$('#taaTitle').text(reject ? 'Reject teacher announcement' : 'Approve teacher announcement');
	$('#taaSubject').text(subject);
	$('#taaHelp').text(reject
		? 'Students and parents will not see it. The teacher is emailed with your note.'
		: 'It goes now to the teacher\'s students (and their parents, as the teacher chose) who fit the teacher\'s choices today. The teacher is emailed.');
	$('#taaNoteLabel').text(reject ? 'Note to the teacher (required)' : 'Note to the teacher (optional)');
	$('#taaNote').val('');
	taaCount();
	$('#taaYesBtn').text(reject ? 'Yes, reject' : 'Yes, approve')
		.removeClass('btn-danger btn-success').addClass(reject ? 'btn-danger' : 'btn-success').prop('disabled', false);
	$('#taaModal').modal('show');
	return false;
}

/** The "12 / 500" line under the note. */
function taaCount() {
	$('#taaCount').text(($('#taaNote').val() || '').length + ' / ' + TAA_NOTE_MAX);
}

/** Yes: checks the note, sends the decision, shows the server's answer and reloads the list (whatever the answer). */
function taaSend() {
	if (TAA.busy || !TAA.id) {
		return;
	}
	var note = $.trim($('#taaNote').val());
	if (TAA.decision === 'REJECT' && !note) {
		showMessageTheme2(0, 'Please write a note for the teacher: why it is rejected.', '', true);
		return;
	}
	TAA.busy = true;
	$('#taaYesBtn').prop('disabled', true).text('Please wait...');
	taaCall({ id: TAA.id, decision: TAA.decision, note: note }).done(function (data) {
		showMessageTheme2(data && data.status == '1' ? 1 : 0, data && data.message ? data.message : 'Something went wrong. Please try again.', '', true);
	}).fail(function () {
		showMessageTheme2(0, 'Something went wrong. Please try again.', '', true);
	}).always(function () {
		TAA.busy = false;
		TAA.id = null;
		$('#taaModal').modal('hide');
		// The row's status may have changed (or another admin decided it meanwhile): show the list as it is now.
		if (typeof window.refreshAnnouncementList === 'function') {
			window.refreshAnnouncementList();
		}
	});
}
