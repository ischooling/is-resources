/*
 * Admin page "Teacher Leave Requests" (65_2_0 phase 4; phase 5 "Add leave on behalf of teacher") - the behaviour.
 * HTML is built in teacherLeaveRequestsContent.js. All work is done by the server
 * ({schoolId}/dashboard/teacher-leave-requests/..., TeacherLeaveAdminController -> TeacherLeaveAdminUtil);
 * this file only collects the choices, calls the API and draws the answer.
 *
 * The Review panel never sends classes: it sends only the keys of the classes left ticked (cancelKeys), and for the
 * group classes that are rescheduled the new teacher, date and time (reschedules: {key: {teacherUserId, date, startTime,
 * endTime}}, SGT). The server reads the classes again itself, so a class booked or cancelled meanwhile is handled
 * correctly, and it checks every new time again before approving.
 *
 * Reschedule of a group class works like the batch calendar's: "Validate classes" asks the server (the calendar's own
 * check) and shows "Class Validation Details". Approve stays off until every rescheduled class is available; any change
 * to one of them needs a new validation. A time outside the teacher's availability is only a warning, as there.
 *
 * Phase 5: the Add panel (lrOpenAdd) works the same way: admin picks the teacher and the dates, the server lists the
 * teacher's future classes, and only the ticks and reschedules are sent back (add). LR.mode says which panel is open
 * ('REVIEW' or 'ADD'), so the shared tick / reschedule functions work inside that panel only (lrRoot).
 */

/* Page state: chip = chosen chip, canDecide = the admin may approve / reject (UPDATE right),
   review = the Review answer on screen, unticked = keys admin unticked (kept when the dates are changed),
   seq = number of the last Review call (older answers are ignored), confirmAction = what Yes runs, busy = a call is running,
   moves = group class choices by class key: {choice: 'CANCEL' | 'RESCHEDULE', teacherUserId (0 = not chosen), date, startTime,
   endTime, message: the answer of the last validation, tone: 'ok' (green) or 'bad' (red: not available, or the warning)},
   teachers = [{userId, name}] of the batch calendar's teacher list, or null when not read yet (read once),
   validated = every rescheduled class is available, outside = how many of them are outside the teacher's availability,
   validateMsg / validateSeq = the text next to "Validate classes" / the newest validation (older answers are ignored).
   Phase 5: mode = 'REVIEW' or 'ADD' (the open panel), canAdd = the ADD right, informedVia = [{code, text}] from the list,
   add = the Add panel: {teacher: {userId, name, email, zone} or null, found: last search answer, classes: last classes answer
   or null, classesError: why the dates cannot be used, proofFile: upload key, timer / searchSeq / classesSeq: newest call only}. */
var LR = { chip: 'PENDING', canDecide: false, review: null, unticked: {}, seq: 0, confirmAction: null, busy: false, moves: {},
	teachers: null, validated: false, outside: 0, validateMsg: '', validateSeq: 0,
	mode: 'REVIEW', canAdd: false, informedVia: [], leaveTypes: [], longLeaveTypes: [], add: null };

/** Calls one admin leave API with a JSON body; gives back a promise of the answer. */
function lrCall(path, body) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/teacher-leave-requests/' + path,
		data: JSON.stringify(body || {}),
		dataType: 'json'
	});
}

/** Shows the server's message: green when status is 1, red otherwise. */
function lrShowMessage(data) {
	showMessageTheme2(data && data.status == '1' ? 1 : 0, data && data.message ? data.message : 'Something went wrong. Please try again.', '', true);
}

/* ================================================================== */
/* Page start and list                                                 */
/* ================================================================== */

/** Starts the page: date pickers of the filter, the first chip, then the list. */
function lrInit() {
	LR.chip = 'PENDING';
	$('.lr-filter-date').datepicker({ autoclose: true, format: 'yyyy-mm-dd' });
	lrMarkChip();
	lrLoadList();
}

/** Loads the list and the tiles with the chosen chip and filters. */
function lrLoadList() {
	var body = {
		chip: LR.chip,
		period: $('#lrPeriod').val(),
		from: $('#lrFrom').val(),
		to: $('#lrTo').val(),
		search: $.trim($('#lrSearch').val())
	};
	$('#lrListTable tbody').html('<tr><td colspan="10" class="text-center">Loading...</td></tr>');
	lrCall('list', body).done(function (data) {
		if (data.status != '1') {
			$('#lrListTable tbody').html('<tr><td colspan="10" class="text-center">' + lrEscape(data.message) + '</td></tr>');
			return;
		}
		LR.canDecide = !!data.canDecide;
		LR.canAdd = !!data.canAdd;
		LR.informedVia = data.informedViaOptions || [];
		LR.leaveTypes = data.leaveTypeOptions || [];
		LR.longLeaveTypes = data.longLeaveTypes || [];
		$('#lrAddBtn').toggle(LR.canAdd);
		lrDrawTiles(data.tiles || {});
		var html = '';
		$.each(data.rows || [], function (i, row) { html += lrRowHtml(row, LR.canDecide); });
		$('#lrListTable tbody').html(html || '<tr><td colspan="10" class="text-center">No leave requests found.</td></tr>');
	}).fail(function () {
		$('#lrListTable tbody').html('<tr><td colspan="10" class="text-center">The list could not be loaded. Please try again.</td></tr>');
	});
}

/** The four tiles (counts of the whole school, not of the filter). */
function lrDrawTiles(tiles) {
	$('#lrTilePending').text(tiles.pending || 0);
	$('#lrTilePendingSub').text((tiles.classesWaiting || 0) + ' classes waiting');
	$('#lrTileApproved').text(tiles.approved || 0);
	$('#lrTileApprovedSub').text((tiles.classesHandled || 0) + ' classes handled');
	$('#lrTileRejected').text(tiles.rejectedThisMonth || 0);
	$('#lrTileRejectedSub').text('this month');
	$('#lrTileToday').text(tiles.onLeaveToday || 0);
	$('#lrTileTodaySub').text('approved leave right now (SGT)');
}

function lrChooseChip(chip) {
	LR.chip = chip;
	lrMarkChip();
	lrLoadList();
}

/** Colours the chosen chip. */
function lrMarkChip() {
	$('.lr-chip').removeClass('btn-primary').addClass('btn-outline-primary');
	$('.lr-chip[data-chip="' + LR.chip + '"]').removeClass('btn-outline-primary').addClass('btn-primary');
}

/** Shows From / To only for a custom period. */
function lrPeriodChanged() {
	$('.lr-custom').toggle($('#lrPeriod').val() === 'CUSTOM');
}

function lrResetFilters() {
	$('#lrPeriod').val('ALL');
	$('#lrFrom, #lrTo').val('').datepicker('update');
	$('#lrSearch').val('');
	lrPeriodChanged();
	LR.chip = 'PENDING';
	lrMarkChip();
	lrLoadList();
}

/* ================================================================== */
/* Review panel                                                        */
/* ================================================================== */

/** Opens the Review panel of a pending request with the requested dates. */
function lrOpenReview(id) {
	LR.mode = 'REVIEW';
	LR.review = null;
	LR.unticked = {};
	LR.moves = {};
	$('input[name="lrDecision"]').prop('checked', false);
	$('#lrDecisionAPPROVE').prop('checked', true);
	$('#lrNote').val('');
	$('#lrClasses').html('<tr><td colspan="6" class="text-center">Loading...</td></tr>');
	$('#lrPanelBackdrop, #lrPanel').show();
	$('body').css('overflow', 'hidden');
	lrLoadReview(id, '', '');
}

function lrCloseReview() {
	$('#lrPanelBackdrop, #lrPanel').hide();
	$('body').css('overflow', '');
	$('.lr-approved-date').datepicker('destroy');
	LR.review = null;
}

/** Reads the request and the classes of these dates (blank = the requested dates) and draws them. */
function lrLoadReview(id, approvedFrom, approvedTo) {
	var seq = ++LR.seq;
	lrCall('review', { id: id, approvedFrom: approvedFrom, approvedTo: approvedTo }).done(function (data) {
		if (seq !== LR.seq) {
			return; // an older answer: the dates were changed again meanwhile
		}
		if (data.status != '1') {
			lrShowMessage(data);
			if (data.reload) {
				lrCloseReview();
				lrLoadList();
			}
			return;
		}
		var first = LR.review == null;
		LR.review = data;
		lrDrawReview(data, first);
	}).fail(function () {
		lrShowMessage(null);
	});
}

/** Draws the Review answer. first = the panel was just opened (then the date pickers are set up). */
function lrDrawReview(r, first) {
	$('#lrPanelSub').text(r.ref + ' · ' + r.teacherName + ' · submitted ' + r.submittedAt);
	$('#lrRequestedText').text(r.datesText);
	$('#lrRequestedSgt').text('Teacher: ' + r.teacherZone + ' · ' + r.sgtText);
	$('#lrReasonText').text(r.reason);
	if (first) {
		lrFillLeaveTypes('#lrLeaveType', r.leaveType);
		$('.lr-approved-date').datepicker('destroy');
		$('#lrApprovedFrom').val(r.approvedFrom);
		$('#lrApprovedTo').val(r.approvedTo);
		$('.lr-approved-date').datepicker({ autoclose: true, format: 'yyyy-mm-dd', startDate: r.requestedFrom, endDate: r.requestedTo })
			.on('changeDate', lrApprovedDatesChanged);
	}
	if (r.rangeError) {
		$('#lrRangeError').text(r.rangeError).show();
	} else {
		$('#lrRangeError').hide().text('');
	}
	var rows = '';
	$.each(r.classes || [], function (i, c) {
		if (LR.unticked[c.key]) {
			c.ticked = false;
		}
		rows += lrClassRowHtml(c);
	});
	$('#lrClasses').html(rows || '<tr><td colspan="6" class="text-center">'
		+ (r.rangeError ? 'Fix the dates to see the classes.' : 'No classes on these dates.') + '</td></tr>');
	lrRestoreMoves();
	$('#lrAnnSubject').text(r.announcementSubject || '');
	$('#lrAnnText').text(r.announcementText || '');
	// 65_2_0 BRD 11: the leave announcement goes only to the students and parents of the classes that change
	$('#lrAnnImportant').text(r.important
		? 'Goes only to the students and parents of the classes you change. Marked important by the teacher, so they also see it as a pop-up and must acknowledge it. If no class changes, it is not posted.'
		: 'Goes only to the students and parents of the classes you change (shown in their announcements list and emailed). If no class changes, it is not posted.');
	lrDecisionChanged();
	lrTickChanged();
}

/** The Leave type choices with the one that is set, "Select" when none is. */
function lrFillLeaveTypes(select, chosen) {
	var options = '<option value="">Select</option>';
	$.each(LR.leaveTypes, function (i, option) {
		options += '<option value="' + lrEscape(option.code) + '">' + lrEscape(option.text) + '</option>';
	});
	$(select).html(options).val(chosen || '');
	lrLeaveTypeChanged($(select)[0]);
}

/** Says what long leave does to the teacher's points. */
function lrLeaveTypeChanged(select) {
	$('#' + select.id + 'Note').text($.inArray(select.value, LR.longLeaveTypes) >= 0
		? 'Long leave: in every whole month of it the teacher gets no points and no deductions in the Excellency Program, and hours do not count.' : '');
}

/** Admin changed an approved date: read the classes of the new dates (only for "Approve with changes"). */
function lrApprovedDatesChanged() {
	if (!LR.review || $('input[name="lrDecision"]:checked').val() !== 'APPROVE_WITH_CHANGES') {
		return; // the dates are only changed by admin for "Approve with changes"
	}
	var from = $('#lrApprovedFrom').val();
	var to = $('#lrApprovedTo').val();
	if (from && to) {
		lrLoadReview(LR.review.id, from, to);
	}
}

/** The chosen decision shows / hides the approve part and names the button. */
function lrDecisionChanged() {
	var decision = $('input[name="lrDecision"]:checked').val() || 'APPROVE';
	var reject = decision === 'REJECT';
	$('#lrApproveBlock').toggle(!reject);
	$('.lr-approved-date').prop('disabled', decision !== 'APPROVE_WITH_CHANGES');
	if (decision === 'APPROVE' && LR.review
		&& ($('#lrApprovedFrom').val() !== LR.review.requestedFrom || $('#lrApprovedTo').val() !== LR.review.requestedTo)) {
		// Back to the full leave: put the requested dates back and read their classes again.
		$('#lrApprovedFrom').datepicker('update', LR.review.requestedFrom);
		$('#lrApprovedTo').datepicker('update', LR.review.requestedTo);
		lrLoadReview(LR.review.id, '', '');
	}
	$('#lrDecideBtn').text(reject ? 'Reject' : (decision === 'APPROVE_WITH_CHANGES' ? 'Approve with changes' : 'Approve'))
		.toggleClass('btn-danger', reject).toggleClass('btn-primary', !reject);
	$('#lrWillDo').html(lrWillDoHtml(decision));
	lrDrawValidation();
}

/** The open panel (Review or Add): the tick and reschedule functions only look inside it. */
function lrRoot() {
	return $(LR.mode === 'ADD' ? '#lrAddPanel' : '#lrPanel');
}

/** A tick was clicked. A rescheduled class that is ticked or unticked needs a new validation. */
function lrTickClicked(input) {
	var move = LR.moves[$(input).val()];
	if (move && move.choice === 'RESCHEDULE') {
		lrResetValidation();
	}
	lrTickChanged();
}

/** Remembers the ticks, counts the classes to handle, and fills the Action and new time columns. */
function lrTickChanged() {
	var root = lrRoot();
	root.find('.lr-tick').each(function () {
		var key = $(this).val();
		if ($(this).is(':checked')) {
			delete LR.unticked[key];
		} else {
			LR.unticked[key] = true;
		}
	});
	root.find('.lr-to-handle').text(root.find('.lr-tick:checked').length);
	root.find('.lr-classes tr').each(function () {
		var cell = $(this).find('.lr-action');
		if (!cell.length) {
			return;
		}
		var tick = $(this).find('.lr-tick');
		var ticked = !(cell.data('can-untick') === 'Y' && !tick.is(':checked'));
		var move = LR.moves[$(this).data('key')];
		var moved = ticked && !!move && move.choice === 'RESCHEDULE';
		cell.find('.lr-action-text').text(!ticked ? 'Teacher takes it (no change)'
			: (moved ? 'Will be rescheduled (students emailed)' : cell.data('action')));
		cell.find('.lr-choice').toggle(ticked);
		$(this).find('.lr-move').toggle(moved);
		$(this).find('.lr-no-move').toggle(!moved);
	});
	lrDrawValidation();
}

/* ================================================================== */
/* Reschedule of a group class: new teacher, date and time             */
/* ================================================================== */

/** The saved choice of one class key. On first use the date and times are the class's own (SGT). */
function lrMove(key) {
	if (!LR.moves[key]) {
		var answer = LR.mode === 'ADD' ? LR.add.classes : LR.review;
		var own = $.grep((answer && answer.classes) || [], function (c) { return c.key === key; })[0] || {};
		LR.moves[key] = { choice: 'CANCEL', teacherUserId: 0, date: own.date || '', startTime: own.startTime || '',
			endTime: own.endTime || '', message: '', tone: '' };
	}
	return LR.moves[key];
}

/** The table was drawn again (panel opened or dates changed): put the saved choices back; they need a new validation. */
function lrRestoreMoves() {
	lrRoot().find('.lr-choice').each(function () {
		var key = $(this).data('key');
		if (LR.moves[key]) {
			$(this).val(LR.moves[key].choice);
			lrDrawMove(key);
		}
	});
	lrResetValidation();
}

/** "Cancel class" / "Reschedule" changed. */
function lrChoiceChanged(select) {
	var key = $(select).data('key');
	lrMove(key).choice = $(select).val();
	if (LR.moves[key].choice === 'RESCHEDULE') {
		lrDrawMove(key);
		lrLoadTeachers();
	}
	lrResetValidation();
	lrTickChanged();
}

/** Teacher, date, start or end of one class changed. */
function lrMoveChanged(input) {
	var box = $(input).closest('.lr-move');
	var move = lrMove(box.data('key'));
	move.teacherUserId = parseInt(box.find('.lr-move-teacher').val(), 10) || 0;
	move.date = box.find('.lr-move-date').val();
	move.startTime = box.find('.lr-move-start').val();
	move.endTime = box.find('.lr-move-end').val();
	lrResetValidation();
}

/** Reads the teachers once: the same list as Reschedule on the batch calendar. */
function lrLoadTeachers() {
	if (LR.teachers !== null) {
		return;
	}
	LR.teachers = [];
	getMasterListCached('formId', 'TEACHER_LIST', SCHOOL_ID).then(function (data) {
		LR.teachers = $.map((data && data.mastersData && data.mastersData.data) || [], function (item) {
			return { userId: item.key, name: item.value };
		});
		if (!LR.teachers.length) {
			lrTeachersFailed();
			return;
		}
		lrRoot().find('.lr-move').each(function () {
			var key = $(this).data('key');
			if (LR.moves[key] && LR.moves[key].choice === 'RESCHEDULE') {
				lrDrawMove(key);
			}
		});
	}).catch(lrTeachersFailed);
}

/** The teacher list did not come: choosing "Reschedule" again reads it again. */
function lrTeachersFailed() {
	LR.teachers = null;
	clearMasterCache('TEACHER_LIST');
	showMessageTheme2(0, 'The teachers could not be loaded. Please choose Reschedule again.', '', true);
}

/** Draws one class's fields from LR.moves: the teacher list with search, the date picker and the times. */
function lrDrawMove(key) {
	var move = lrMove(key);
	var box = lrRoot().find('.lr-move').filter(function () { return $(this).data('key') === key; });
	box.find('.lr-move-teacher').html(lrTeacherOptionsContent(LR.teachers)).val(String(move.teacherUserId || 0))
		.select2({ theme: 'bootstrap4', width: '100%', dropdownParent: lrRoot().find('form') });
	box.find('.lr-move-date').datepicker('destroy').off('changeDate').val(move.date)
		.datepicker({ autoclose: true, format: 'yyyy-mm-dd', startDate: '0d' }).on('changeDate', function () { lrMoveChanged(this); });
	box.find('.lr-move-start').val(move.startTime);
	box.find('.lr-move-end').val(move.endTime);
}

/** The ticked group classes that are rescheduled: {key: {teacherUserId, date, startTime, endTime}}. */
function lrCollectMoves() {
	var moves = {};
	lrRoot().find('.lr-tick:checked').each(function () {
		var move = LR.moves[$(this).val()];
		if (move && move.choice === 'RESCHEDULE') {
			moves[$(this).val()] = { teacherUserId: move.teacherUserId, date: move.date, startTime: move.startTime, endTime: move.endTime };
		}
	});
	return moves;
}

/** Puts the ticked classes and their new times into body. False, with a message, while a moved class is not validated. */
function lrCollectClasses(body) {
	body.cancelKeys = lrTickedKeys();
	body.reschedules = lrCollectMoves();
	if ($.isEmptyObject(body.reschedules) || LR.validated) {
		return true;
	}
	showMessageTheme2(0, 'Please click Validate classes first.', '', true);
	return false;
}

/** Something changed: the last validation does not count any more. */
function lrResetValidation() {
	LR.validateSeq++;
	LR.validated = false;
	LR.outside = 0;
	LR.validateMsg = '';
	$.each(LR.moves, function (key, move) {
		move.message = '';
		move.tone = '';
	});
	lrDrawValidation();
}

/**
 * Draws the validation state: the "Validate classes" button and its text (only when a class is rescheduled), the text
 * under each class, and Approve / Add, which stay off until the rescheduled classes are validated.
 */
function lrDrawValidation() {
	var root = lrRoot();
	var needed = !$.isEmptyObject(lrCollectMoves());
	root.find('.lr-validate-bar').toggle(needed);
	root.find('.lr-validate-msg').text(LR.validateMsg || 'Validate the rescheduled classes before you approve.')
		.toggleClass('text-success', LR.validated).toggleClass('text-danger', !LR.validated && !!LR.validateMsg)
		.toggleClass('text-muted', !LR.validateMsg);
	root.find('.lr-move').each(function () {
		var move = LR.moves[$(this).data('key')] || {};
		$(this).find('.lr-move-msg').text(move.message || '').toggleClass('text-success', move.tone === 'ok')
			.toggleClass('text-danger', move.tone === 'bad');
	});
	var waiting = LR.busy || (needed && !LR.validated);
	if (LR.mode === 'ADD') {
		$('#lrAddSubmitBtn').prop('disabled', waiting);
	} else {
		var reject = $('input[name="lrDecision"]:checked').val() === 'REJECT';
		$('#lrDecideBtn').prop('disabled', LR.busy || !LR.review || !LR.review.canDecide || (waiting && !reject));
	}
}

/** "Validate classes": the server checks every rescheduled class; the answer opens "Class Validation Details". */
function lrValidateClasses() {
	var add = LR.mode === 'ADD';
	if (LR.busy || (add ? !LR.add.classes : !LR.review)) {
		return;
	}
	if (!add && LR.review.rangeError) {
		showMessageTheme2(0, LR.review.rangeError, '', true);
		return;
	}
	var body = add
		? { teacherUserId: LR.add.teacher ? LR.add.teacher.userId : 0, fromDate: $('#lrAddFrom').val(), toDate: $('#lrAddTo').val() }
		: { id: LR.review.id, approvedFrom: $('#lrApprovedFrom').val(), approvedTo: $('#lrApprovedTo').val() };
	body.cancelKeys = lrTickedKeys();
	body.reschedules = lrCollectMoves();
	lrResetValidation();
	var seq = LR.validateSeq;
	var button = lrRoot().find('.lr-validate-btn').prop('disabled', true).text('Validating...');
	lrCall(add ? 'add-validate-classes' : 'validate-classes', body).done(function (data) {
		if (seq !== LR.validateSeq) {
			return; // a class was changed meanwhile: this answer is old
		}
		if (data.status != '1') {
			lrShowMessage(data);
			if (data.reload) {
				lrCloseReview();
				lrLoadList();
			}
			return;
		}
		lrShowValidation(data);
	}).fail(function () {
		lrShowMessage(null);
	}).always(function () {
		button.prop('disabled', false).text('Validate classes');
	});
}

/** Keeps the validation answer (LR.moves, LR.validated) and shows it in the pop-up and under each class. */
function lrShowValidation(data) {
	LR.validated = data.allAvailable === true;
	LR.validateMsg = data.message;
	var rows = '';
	$.each(data.rows || [], function (i, row) {
		var move = lrMove(row.key);
		move.tone = row.available && !row.warning ? 'ok' : 'bad';
		move.message = !row.available ? row.reason : row.availability + (row.warning ? '. ' + row.warning : '');
		LR.outside += row.available && row.warning ? 1 : 0;
		rows += lrValidationRowContent(row, i);
	});
	$('#lrValidationMsg').text(data.message).toggleClass('text-success', LR.validated).toggleClass('text-danger', !LR.validated);
	$('#lrValidationRows').html(rows);
	$('#lrValidationModal').modal('show');
	lrDrawValidation();
}

/** Keys of the ticked classes of the open panel. */
function lrTickedKeys() {
	return lrRoot().find('.lr-tick:checked').map(function () { return $(this).val(); }).get();
}

/** Collects the decision, asks Yes / No, then sends it. */
function lrSubmitDecision() {
	if (!LR.review || LR.busy) {
		return;
	}
	var decision = $('input[name="lrDecision"]:checked').val();
	var note = $.trim($('#lrNote').val());
	if (!decision) {
		showMessageTheme2(0, 'Please choose a decision.', '', true);
		return;
	}
	if (!note) {
		showMessageTheme2(0, 'Please write a note to the teacher.', '', true);
		return;
	}
	var body = { id: LR.review.id, decision: decision, note: note, cancelKeys: [] };
	if (decision !== 'REJECT') {
		body.leaveType = $('#lrLeaveType').val();
		if (!body.leaveType) {
			showMessageTheme2(0, 'Please choose the type of leave.', '', true);
			return;
		}
		if (LR.review.rangeError) {
			showMessageTheme2(0, LR.review.rangeError, '', true);
			return;
		}
		body.approvedFrom = $('#lrApprovedFrom').val();
		body.approvedTo = $('#lrApprovedTo').val();
		if (!lrCollectClasses(body)) {
			return;
		}
	}
	var question = decision === 'REJECT'
		? 'Reject ' + lrEscape(LR.review.ref) + ' of ' + lrEscape(LR.review.teacherName) + '? The teacher is emailed with your note.'
		: 'Approve ' + lrEscape(LR.review.ref) + ' of ' + lrEscape(LR.review.teacherName) + ' for <strong>' + lrEscape(LR.review.approvedDatesText)
			+ '</strong>?<br>' + body.cancelKeys.length + ' class(es) will be rescheduled or cancelled now.'
			+ lrMovesNoteContent(Object.keys(body.reschedules).length) + ' ' + lrAnnounceNote(body.cancelKeys.length) + ' This cannot be undone from this page.';
	lrConfirm(question, decision === 'REJECT' ? 'Yes, reject' : 'Yes, approve', function () {
		lrSendDecision(body);
	});
}

/** Sends the decision. The button stays off until the answer comes (approve can take a while with many classes). */
function lrSendDecision(body) {
	LR.busy = true;
	$('#lrDecideBtn').prop('disabled', true).text('Please wait...');
	lrCall('decide', body).done(function (data) {
		lrShowMessage(data);
		if (data.status == '1' || data.reload) {
			lrCloseReview();
			lrLoadList();
		} else {
			lrResetValidation(); // for example a new time was booked meanwhile: validate again
		}
	}).fail(function () {
		lrShowMessage(null);
		lrLoadList();
	}).always(function () {
		LR.busy = false;
		if (LR.review) {
			lrDecisionChanged();
		}
	});
}

/* ================================================================== */
/* Phase 5: Add leave on behalf of teacher                             */
/* ================================================================== */

/** Opens an empty Add panel. The "How was it informed" choices come from the list answer. */
function lrOpenAdd() {
	if (!LR.canAdd) {
		return;
	}
	LR.mode = 'ADD';
	LR.unticked = {};
	LR.moves = {};
	LR.add = { teacher: null, found: [], classes: null, classesError: '', proofFile: '', timer: null, searchSeq: 0, classesSeq: 0 };
	var options = '<option value="">Select</option>';
	$.each(LR.informedVia, function (i, option) {
		options += '<option value="' + lrEscape(option.code) + '">' + lrEscape(option.text) + '</option>';
	});
	$('#lrAddInformed').html(options);
	lrFillLeaveTypes('#lrAddLeaveType', '');
	$('#lrAddSearch').val('').show();
	$('#lrAddSearchMsg').text('');
	$('#lrAddTeacherList').hide().html('');
	$('#lrAddChosen').hide().html('');
	$('#lrAddFrom, #lrAddTo, #lrAddReason, #lrAddProofText, #lrAddNote').val('');
	$('#lrAddProofFile').val('');
	$('#lrAddProofInfo').text('');
	$('#lrAddImportant').prop('checked', false);
	lrAddClearClasses('Choose the teacher and the dates.');
	// Today or later; the server checks the teacher's own "today" (their timezone may be a day behind).
	$('.lr-add-date').datepicker('destroy');
	$('.lr-add-date').datepicker({ autoclose: true, format: 'yyyy-mm-dd', startDate: '-1d' }).on('changeDate', lrAddDatesChanged);
	$('#lrAddSubmitBtn').prop('disabled', false).text('Add leave and reschedule classes');
	$('#lrAddBackdrop, #lrAddPanel').show();
	$('body').css('overflow', 'hidden');
	$('#lrAddSearch').focus();
}

function lrCloseAdd() {
	$('#lrAddBackdrop, #lrAddPanel').hide();
	$('body').css('overflow', '');
	$('.lr-add-date').datepicker('destroy');
	LR.mode = 'REVIEW';
	LR.add = null;
}

/** Typing in the teacher box: search 0.3 s after the last key, only with 2+ letters. */
function lrAddSearchTyped() {
	clearTimeout(LR.add.timer);
	var search = $.trim($('#lrAddSearch').val());
	if (search.length < 2) {
		$('#lrAddTeacherList').hide().html('');
		$('#lrAddSearchMsg').text(search ? 'Type at least 2 letters.' : '');
		return;
	}
	LR.add.timer = setTimeout(function () { lrAddSearch(search); }, 300);
}

/** Asks the server for up to 20 active teachers matching the text and shows them under the box. */
function lrAddSearch(search) {
	var seq = ++LR.add.searchSeq;
	$('#lrAddSearchMsg').text('Searching...');
	lrCall('add-teachers', { search: search }).done(function (data) {
		if (!LR.add || seq !== LR.add.searchSeq) {
			return; // the panel was closed, or a newer search is running
		}
		LR.add.found = data.status == '1' ? (data.teachers || []) : [];
		$('#lrAddSearchMsg').text(data.message || '');
		var html = '';
		$.each(LR.add.found, function (i, teacher) { html += lrAddTeacherItemHtml(teacher, i); });
		$('#lrAddTeacherList').html(html).toggle(!!html);
	}).fail(function () {
		$('#lrAddSearchMsg').text('The search did not work. Please type again.');
	});
}

/** A teacher was picked from the list: show it, and read the classes when the dates are set. */
function lrAddPickTeacher(index) {
	var teacher = LR.add.found[index];
	if (!teacher) {
		return;
	}
	LR.add.teacher = teacher;
	LR.unticked = {};
	LR.moves = {};
	$('#lrAddTeacherList').hide().html('');
	$('#lrAddSearch').hide();
	$('#lrAddSearchMsg').text('');
	$('#lrAddChosen').html(lrAddChosenHtml(teacher)).show();
	lrAddLoadClasses();
}

/** "Change": back to the search box (the class table is cleared). */
function lrAddClearTeacher() {
	LR.add.teacher = null;
	LR.unticked = {};
	LR.moves = {};
	$('#lrAddChosen').hide().html('');
	$('#lrAddSearch').val('').show().focus();
	lrAddClearClasses('Choose the teacher and the dates.');
}

function lrAddDatesChanged() {
	lrAddLoadClasses();
}

/** Empties the class table and the announcement, with a message in the table. */
function lrAddClearClasses(message) {
	LR.add.classes = null;
	$('#lrAddClasses').html('<tr><td colspan="6" class="text-center">' + lrEscape(message) + '</td></tr>');
	$('#lrAddAnnSubject, #lrAddAnnText, #lrAddDatesText').text('');
	$('#lrAddPanel .lr-to-handle').text('0');
	lrResetValidation(); // no classes on the page: hides "Validate classes" and drops an answer still on its way
}

/** With a teacher and both dates: the server checks the dates and lists the teacher's future classes on them. */
function lrAddLoadClasses() {
	var from = $('#lrAddFrom').val();
	var to = $('#lrAddTo').val();
	LR.add.classesError = '';
	$('#lrAddError').hide().text('');
	if (!LR.add.teacher || !from || !to) {
		lrAddClearClasses('Choose the teacher and the dates.');
		return;
	}
	var seq = ++LR.add.classesSeq;
	lrAddClearClasses('Loading...');
	lrCall('add-classes', { teacherUserId: LR.add.teacher.userId, fromDate: from, toDate: to }).done(function (data) {
		if (!LR.add || seq !== LR.add.classesSeq) {
			return; // closed, or the teacher / dates were changed again meanwhile
		}
		if (data.status != '1') {
			LR.add.classesError = data.message || 'These dates cannot be used.';
			$('#lrAddError').text(LR.add.classesError).show();
			lrAddClearClasses('Fix the dates to see the classes.');
			return;
		}
		LR.add.classes = data;
		var rows = '';
		$.each(data.classes || [], function (i, c) {
			if (LR.unticked[c.key]) {
				c.ticked = false;
			}
			rows += lrClassRowHtml(c);
		});
		$('#lrAddClasses').html(rows || '<tr><td colspan="6" class="text-center">No future classes on these dates.</td></tr>');
		$('#lrAddDatesText').text(data.datesText + ' · teacher: ' + data.teacherZone);
		$('#lrAddAnnSubject').text(data.announcementSubject || '');
		$('#lrAddAnnText').text(data.announcementText || '');
		if (!$.trim($('#lrAddNote').val())) {
			$('#lrAddNote').val(data.defaultNote || '');
		}
		lrRestoreMoves();
		lrTickChanged();
	}).fail(function () {
		lrAddClearClasses('The classes could not be loaded. Change a date to try again.');
	});
}

/** Proof file: pdf / JPEG / PNG up to 5 MB, uploaded at once (category 51, as the announcement attachment). */
function lrAddUpload(input) {
	var file = input.files && input.files[0];
	LR.add.proofFile = '';
	if (!file) {
		$('#lrAddProofInfo').text('');
		return;
	}
	var extension = file.name.split('.').pop().toLowerCase();
	if (['pdf', 'jpg', 'jpeg', 'png'].indexOf(extension) < 0 || file.size > 5 * 1024 * 1024) {
		showMessageTheme2(0, 'Please attach a PDF, JPEG or PNG file of at most 5 MB.', '', true);
		input.value = '';
		return;
	}
	var form = new FormData();
	form.append('file', file);
	form.append('payload', JSON.stringify(getFinalValue({ uploadCategory: '51', uploadUserId: USER_ID })));
	$('#lrAddProofInfo').removeClass('text-danger').text('Uploading...');
	$.ajax({
		type: 'POST',
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/api/upload/' + UNIQUEUUID,
		data: form,
		processData: false,
		contentType: false,
		dataType: 'json'
	}).done(function (data) {
		var uploaded = data && data.uploadFiles && data.uploadFiles[0];
		if (!LR.add) {
			return;
		}
		if (!uploaded || uploaded.status != '1') {
			input.value = '';
			$('#lrAddProofInfo').addClass('text-danger').text(data && data.message ? data.message : 'The file could not be uploaded.');
			return;
		}
		LR.add.proofFile = uploaded.fileName;
		$('#lrAddProofInfo').removeClass('text-danger').html(lrEscape(file.name)
			+ ' <a href="javascript:void(0)" class="text-danger ml-2" onclick="lrAddRemoveFile()">Remove</a>');
	}).fail(function () {
		input.value = '';
		$('#lrAddProofInfo').addClass('text-danger').text('The file could not be uploaded.');
	});
}

function lrAddRemoveFile() {
	LR.add.proofFile = '';
	$('#lrAddProofFile').val('');
	$('#lrAddProofInfo').text('');
}

/** Checks the form, asks Yes / No, then adds the leave. The server checks everything again. */
function lrAddSubmit() {
	if (!LR.add || LR.busy) {
		return;
	}
	var body = {
		teacherUserId: LR.add.teacher ? LR.add.teacher.userId : 0,
		informedVia: $('#lrAddInformed').val(),
		leaveType: $('#lrAddLeaveType').val(),
		fromDate: $('#lrAddFrom').val(),
		toDate: $('#lrAddTo').val(),
		reason: $.trim($('#lrAddReason').val()),
		proofText: $.trim($('#lrAddProofText').val()),
		proofFile: LR.add.proofFile,
		important: $('#lrAddImportant').is(':checked') ? 'Y' : 'N',
		note: $.trim($('#lrAddNote').val())
	};
	var error = !body.teacherUserId ? 'Please choose a teacher from the list.'
		: !body.informedVia ? 'Please choose how this leave was informed.'
		: !body.leaveType ? 'Please choose the type of leave.'
		: !body.fromDate || !body.toDate ? 'Please choose the leave from and to dates.'
		: LR.add.classesError ? LR.add.classesError
		: !LR.add.classes ? 'Please wait until the classes are loaded.'
		: !body.reason ? 'Please write the reason for the leave.'
		: $.inArray(body.leaveType, LR.longLeaveTypes) >= 0 && !body.proofText && !body.proofFile ? 'Please add the medical certificate or the HR letter as proof.'
		: !body.note ? 'Please write a note to the teacher.' : '';
	if (error) {
		showMessageTheme2(0, error, '', true);
		return;
	}
	if (!lrCollectClasses(body)) {
		return;
	}
	var question = 'Add leave for <strong>' + lrEscape(LR.add.teacher.name) + '</strong> (' + lrEscape(LR.add.classes.datesText) + ')?<br>'
		+ 'This is approved immediately: ' + body.cancelKeys.length + ' class(es) will be rescheduled or cancelled now.'
		+ lrMovesNoteContent(Object.keys(body.reschedules).length) + ' ' + lrAnnounceNote(body.cancelKeys.length) + ' This cannot be undone from this page.';
	lrConfirm(question, 'Yes, add leave', function () {
		lrAddSend(body);
	});
}

/** Sends the new leave. The button stays off until the answer comes (it can take a while with many classes). */
function lrAddSend(body) {
	LR.busy = true;
	$('#lrAddSubmitBtn').prop('disabled', true).text('Please wait...');
	lrCall('add', body).done(function (data) {
		lrShowMessage(data);
		if (data.status == '1') {
			lrCloseAdd();
			LR.chip = 'APPROVED';
			lrMarkChip();
			lrLoadList();
		} else {
			lrResetValidation();
		}
	}).fail(function () {
		lrShowMessage(null);
		lrLoadList();
	}).always(function () {
		LR.busy = false;
		$('#lrAddSubmitBtn').text('Add leave and reschedule classes');
		if (LR.add) {
			lrDrawValidation();
		}
	});
}

/* ================================================================== */
/* View panel and Try again                                            */
/* ================================================================== */

function lrView(id) {
	$('#lrViewBody').html('<div class="text-center p-4">Loading...</div>');
	$('#lrViewModal').modal('show');
	lrCall('view', { id: id }).done(function (data) {
		if (data.status != '1') {
			$('#lrViewBody').html('<div class="text-center p-4">' + lrEscape(data.message) + '</div>');
			return;
		}
		$('#lrViewBody').html(lrViewHtml(data));
	}).fail(function () {
		$('#lrViewBody').html('<div class="text-center p-4">The request could not be loaded. Please try again.</div>');
	});
}

/** Runs the failed classes again (or finishes a request left half-way), then shows the request again. */
function lrRetry(id) {
	if (LR.busy) {
		return;
	}
	lrConfirm('Try again to change the classes that are not done yet?', 'Yes, try again', function () {
		LR.busy = true;
		lrCall('retry', { id: id }).done(function (data) {
			lrShowMessage(data);
			lrView(id);
			lrLoadList();
		}).fail(function () {
			lrShowMessage(null);
		}).always(function () {
			LR.busy = false;
		});
	});
}

/* ================================================================== */
/* Confirmation                                                        */
/* ================================================================== */

/**
 * 65_2_0 BRD 11: who is emailed, and who gets the leave announcement, for the approve / add confirm.
 * count = the classes that will change (ticked). With none, no announcement is posted.
 */
function lrAnnounceNote(count) {
	return count > 0
		? 'The teacher is emailed, and the students and parents of these classes are emailed and get the leave announcement.'
		: 'The teacher is emailed. No class changes, so no leave announcement is posted.';
}

/** Shows the question; onYes runs only when Yes is clicked. message may contain simple HTML (escape server text). */
function lrConfirm(message, yesLabel, onYes) {
	LR.confirmAction = onYes;
	$('#lrConfirmText').html(message);
	$('#lrConfirmYesBtn').text(yesLabel || 'Yes');
	$('#lrConfirmModal').modal('show');
}

function lrConfirmYes() {
	$('#lrConfirmModal').modal('hide');
	if (LR.confirmAction) {
		var action = LR.confirmAction;
		LR.confirmAction = null;
		action();
	}
}
