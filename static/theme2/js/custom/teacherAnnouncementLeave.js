/*
 * Teacher page "Announcements & Leave" (65_2_0) - the behaviour.
 * HTML is built in teacherAnnouncementLeaveContent.js. All work is done by the server
 * ({schoolId}/dashboard/teacher-announce/..., TeacherAnnounceController -> TeacherAnnounceUtil);
 * this file only collects the form, calls the API and draws the answer.
 */

/* Page state: page = page-data answer, rows = list rows, chip = chosen chip, attachment = uploaded file. */
var TA = { page: null, rows: [], chip: 'ALL', attachment: null, usersId: null, confirmAction: null };

/* Leave form state: seq = number of the last class-list call (older answers are ignored), classes = its classes,
   dateError = the server's date message ("" when fine), datesText = "Dec 15–20, 2026 (6 days)". */
var TL = { seq: 0, classes: [], dateError: '', datesText: '' };

/** Calls one teacher-leave API ({schoolId}/dashboard/teacher-leave/..., TeacherLeaveController). */
function tlCall(path, body) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/teacher-leave/' + path,
		data: JSON.stringify(body || {}),
		dataType: 'json'
	});
}

/** Calls one teacher-announce API with a JSON body; gives back a promise of the answer. */
function taCall(path, body) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/teacher-announce/' + path,
		data: JSON.stringify(body || {}),
		dataType: 'json'
	});
}

/** Shows the server's message: green when status is 1, red otherwise. */
function taShowMessage(data) {
	showMessageTheme2(data && data.status == '1' ? 1 : 0, data && data.message ? data.message : 'Something went wrong. Please try again.', '', true);
}

/* ================================================================== */
/* Page start                                                          */
/* ================================================================== */

/** Loads the switches and the form choices, then the list. */
function taInit() {
	$('.ta-date').datepicker({ autoclose: true, format: 'yyyy-mm-dd' });
	// The list scrolls sideways (table-responsive), which cuts off an open row menu. While a menu is open the
	// scroll is switched off, so every menu item shows (same idea as manageTeacherAvailability.js).
	$('#taListWrap').on('show.bs.dropdown', function () {
		$(this).css('overflow', 'visible');
	}).on('hide.bs.dropdown', function () {
		$(this).css('overflow', '');
	});
	taCall('page-data').done(function (data) {
		if (data.status != '1') {
			$('#taListTable tbody').html('<tr><td colspan="9" class="text-center">' + taEscape(data.message) + '</td></tr>');
			return;
		}
		TA.page = data;
		if (data.announcementEnabled) {
			$('#taNewAnnouncementBtn').show();
		}
		if (data.leaveEnabled) {
			$('#taApplyLeaveBtn').show();
			taLeaveFormSetup();
		}
		taFillFormChoices();
		taLoadList();
		taOpenFromBubble();
	}).fail(function () {
		taShowMessage(null);
	});
}

/**
 * Phase 5B: the teacher clicked a "Leave updates" bubble on another page (teacherLeaveBubble.js); that bubble's
 * request opens in View now that this page is ready.
 */
function taOpenFromBubble() {
	if (typeof TLB === 'undefined' || !TLB.openRequestId) {
		return;
	}
	var id = TLB.openRequestId;
	TLB.openRequestId = null;
	taLeaveView(id);
}

/** Fills Grade and Learning program once, and turns the three pickers into select2 boxes. */
function taFillFormChoices() {
	var grades = '';
	$.each(TA.page.grades, function (i, grade) {
		grades += '<option value="' + grade.id + '">' + taEscape(grade.name) + '</option>';
	});
	$('#taGrades').html(grades);
	var programs = '';
	$.each(TA.page.programs, function (i, program) {
		programs += '<option value="' + program.value + '">' + taEscape(program.label) + '</option>';
	});
	$('#taProgram').html(programs);
	$('#taGrades').select2({ theme: 'bootstrap4', placeholder: 'All my grades', dropdownParent: $('#taPanel') });
	$('#taBatches').select2({ theme: 'bootstrap4', placeholder: 'All batches', dropdownParent: $('#taPanel') });
	$('#taStudents').select2({ theme: 'bootstrap4', placeholder: 'All', dropdownParent: $('#taPanel') });
	$('#taGrades, #taProgram, #taBatches').on('change', taRefreshChoices);
	taRefreshChoices();
	taAudienceChanged();
}

/* ================================================================== */
/* List page                                                           */
/* ================================================================== */

/** Loads the list with the period and search filters. */
function taLoadList() {
	var body = { period: $('#taPeriod').val(), from: $('#taFrom').val(), to: $('#taTo').val(), search: $('#taSearch').val() };
	taCall('list', body).done(function (data) {
		if (data.status != '1') {
			taShowMessage(data);
			return;
		}
		TA.rows = data.rows;
		$('#taChipCountALL').text(data.countAll);
		$('#taChipCountGENERAL').text(data.countGeneral);
		$('#taChipCountLEAVE').text(data.countLeave);
		$('#taChipCountPENDING').text(data.countPending);
		taDrawRows();
	}).fail(function () {
		taShowMessage(null);
	});
}

/** Draws the rows of the chosen chip. */
function taDrawRows() {
	$('.ta-chip').removeClass('btn-primary').addClass('btn-outline-primary');
	$('.ta-chip[data-chip="' + TA.chip + '"]').removeClass('btn-outline-primary').addClass('btn-primary');
	var html = '';
	$.each(TA.rows, function (i, row) {
		// All = every row; General = announcements; Leave = leave requests; Pending approval = pending leave requests.
		var isLeave = row.kind == 'LEAVE';
		if (TA.chip == 'ALL' || (TA.chip == 'GENERAL' && !isLeave) || (TA.chip == 'LEAVE' && isLeave)
			|| (TA.chip == 'PENDING' && isLeave && row.pending)) {
			html += taRowHtml(row);
		}
	});
	$('#taListTable tbody').html(html || '<tr><td colspan="9" class="text-center">Nothing found.</td></tr>');
}

function taChooseChip(chip) {
	TA.chip = chip;
	taDrawRows();
}

function taPeriodChanged() {
	$('.ta-custom-dates').toggle($('#taPeriod').val() == 'CUSTOM');
}

function taResetFilters() {
	$('#taPeriod').val('ALL');
	$('#taFrom, #taTo, #taSearch').val('');
	taPeriodChanged();
	TA.chip = 'ALL';
	taLoadList();
}

/* ================================================================== */
/* New announcement form                                               */
/* ================================================================== */

function taOpenForm() {
	$('#taPanelBackdrop, #taPanel').show();
}

function taCloseForm() {
	$('#taPanelBackdrop, #taPanel').hide();
}

/** Reset clears the form and stays in it. */
function taResetForm() {
	$('#taForSTUDENTS_PARENTS').prop('checked', true);
	$('#taGrades').val(null).trigger('change.select2');
	$('#taProgram').val('ALL');
	$('#taBatches').val(null).trigger('change.select2');
	$('#taStudents').val(null).trigger('change.select2');
	$('#taSubject').val('');
	$('#taText').html('');
	$('#taImportant').prop('checked', false);
	taRemoveFile();
	taRefreshChoices();
	taAudienceChanged();
	taTextChanged();
}

/** "Announcement for" renames the Students field (Students, Parents or Students / Parents). */
function taAudienceChanged() {
	var announceFor = $('input[name="taAnnounceFor"]:checked').val();
	if (announceFor == 'STUDENTS') {
		$('#taStudentsLabel').text('Students');
		$('#taStudentsHint').text('Leave empty for all.');
	} else if (announceFor == 'PARENTS') {
		$('#taStudentsLabel').text('Parents');
		$('#taStudentsHint').text('Pick students to reach their parents; leave empty for all.');
	} else {
		$('#taStudentsLabel').text('Students / Parents');
		$('#taStudentsHint').text('Pick students to reach them and their parents; leave empty for all.');
	}
}

/**
 * After a grade, program or batch change: the Batch box shows only for All or Group, lists the batches of the
 * chosen grades, and the Students box lists only the students who match. Choices that no longer fit are dropped.
 */
function taRefreshChoices() {
	var grades = ($('#taGrades').val() || []).map(Number);
	var program = $('#taProgram').val() || 'ALL';
	var batchAllowed = program == 'ALL' || program == 'BATCH';
	$('#taBatchGroup').toggle(batchAllowed);

	var chosenBatches = ($('#taBatches').val() || []).map(Number);
	var batches = '';
	$.each(TA.page.batches, function (i, batch) {
		var inGrade = grades.length == 0 || batch.gradeIds.some(function (id) { return grades.indexOf(id) >= 0; });
		if (batchAllowed && inGrade) {
			batches += '<option value="' + batch.id + '"' + (chosenBatches.indexOf(batch.id) >= 0 ? ' selected' : '') + '>' + taEscape(batch.name) + '</option>';
		}
	});
	// change.select2 only redraws the box; it does not run this function again.
	$('#taBatches').html(batches).trigger('change.select2');
	chosenBatches = ($('#taBatches').val() || []).map(Number);

	var chosenStudents = ($('#taStudents').val() || []).map(Number);
	var students = '';
	$.each(TA.page.students, function (i, student) {
		var okGrade = grades.length == 0 || grades.indexOf(student.gradeId) >= 0;
		var okProgram = program == 'ALL' || program == student.program;
		var okBatch = chosenBatches.length == 0 || student.batchIds.some(function (id) { return chosenBatches.indexOf(id) >= 0; });
		if (okGrade && okProgram && okBatch) {
			students += '<option value="' + student.userId + '"' + (chosenStudents.indexOf(student.userId) >= 0 ? ' selected' : '') + '>'
				+ taEscape(student.name) + ' (' + taEscape(student.gradeName) + ')</option>';
		}
	});
	$('#taStudents').html(students).trigger('change.select2');
}

/** Editor buttons (bold, italic, underline, lists, link). */
function taFormat(command) {
	if (command == 'createLink') {
		var link = prompt('Link (https://...)');
		if (!link) {
			return;
		}
		document.execCommand('createLink', false, link);
	} else {
		document.execCommand(command, false, null);
	}
	$('#taText').focus();
	taTextChanged();
}

/** Counts the text as the reader sees it (no formatting), like the server does. */
function taTextChanged() {
	var count = $.trim($('#taText').text().replace(/ /g, ' ')).length;
	$('#taTextCount').text(count).toggleClass('text-danger', count > 500);
}

/** Uploads the chosen file at once (category 51, like admin announcements); keeps its key for Post. */
function taUpload(input) {
	var file = input.files && input.files[0];
	if (!file) {
		return;
	}
	var extension = file.name.split('.').pop().toLowerCase();
	if (['pdf', 'jpg', 'jpeg', 'png'].indexOf(extension) < 0) {
		showMessageTheme2(0, 'Please attach a PDF, JPEG or PNG file.', '', true);
		input.value = '';
		return;
	}
	if (file.size > 5 * 1024 * 1024) {
		showMessageTheme2(0, 'The file is larger than 5 MB.', '', true);
		input.value = '';
		return;
	}
	var form = new FormData();
	form.append('file', file);
	form.append('payload', JSON.stringify(getFinalValue({ uploadCategory: '51', uploadUserId: USER_ID })));
	$('#taFileInfo').text('Uploading...');
	$.ajax({
		type: 'POST',
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/api/upload/' + UNIQUEUUID,
		data: form,
		processData: false,
		contentType: false,
		dataType: 'json'
	}).done(function (data) {
		var uploaded = data && data.uploadFiles && data.uploadFiles[0];
		if (!uploaded || uploaded.status != '1') {
			$('#taFileInfo').text('');
			input.value = '';
			showMessageTheme2(0, data && data.message ? data.message : 'The file could not be uploaded.', '', true);
			return;
		}
		TA.attachment = { key: uploaded.fileName, name: file.name, size: file.size };
		$('#taFileInfo').html(taEscape(file.name) + ' <a href="javascript:void(0)" class="text-danger ml-2" onclick="taRemoveFile()">Remove</a>');
	}).fail(function () {
		$('#taFileInfo').text('');
		input.value = '';
		showMessageTheme2(0, 'The file could not be uploaded.', '', true);
	});
}

function taRemoveFile() {
	TA.attachment = null;
	$('#taFile').val('');
	$('#taFileInfo').html('');
}

/** Everything the form sends to the server. */
function taFormBody() {
	return {
		announceFor: $('input[name="taAnnounceFor"]:checked').val(),
		grades: ($('#taGrades').val() || []).map(Number),
		program: $('#taProgram').val() || 'ALL',
		batches: $('#taBatchGroup').is(':visible') ? ($('#taBatches').val() || []).map(Number) : [],
		students: ($('#taStudents').val() || []).map(Number),
		subject: $.trim($('#taSubject').val()),
		text: $('#taText').html(),
		attachment: TA.attachment ? TA.attachment.key : '',
		attachmentName: TA.attachment ? TA.attachment.name : '',
		attachmentSize: TA.attachment ? TA.attachment.size : 0,
		important: $('#taImportant').is(':checked') ? 'Y' : 'N'
	};
}

/** The chosen items of a picker as "A, B, C" (empty text when none is chosen). */
function taChosenText(selector) {
	return $(selector + ' option:selected').map(function () { return $(this).text(); }).get().join(', ');
}

/** Post: quick checks here (the server checks again), a confirmation, then the call. */
function taSubmit() {
	var body = taFormBody();
	if (!body.subject) {
		showMessageTheme2(0, 'Please write the subject.', '', true);
		return;
	}
	var textLength = $.trim($('#taText').text()).length;
	if (textLength == 0) {
		showMessageTheme2(0, 'Please write the announcement text.', '', true);
		return;
	}
	if (textLength > 500) {
		showMessageTheme2(0, 'The announcement text can have at most 500 characters.', '', true);
		return;
	}
	var who = $('label[for="taFor' + body.announceFor + '"]').text();
	// The narrowest choice tells the teacher best who gets it: named students, else batches, else grades.
	var where = taChosenText('#taStudents') || taChosenText('#taBatches') || taChosenText('#taGrades') || 'all your grades';
	taConfirm('Post this announcement? It will be posted to the dashboards of ' + who + ' &mdash; ' + taEscape(where)
		+ ' right away. Email is sent only when you click Send mail on it. Posted announcements cannot be edited.', 'Yes, post', function () {
		$('#taPostBtn').prop('disabled', true);
		taCall('submit', body).done(function (data) {
			taShowMessage(data);
			if (data.status == '1') {
				taResetForm();
				taCloseForm();
				taLoadList();
			}
		}).fail(function () {
			taShowMessage(null);
		}).always(function () {
			$('#taPostBtn').prop('disabled', false);
		});
	});
}

/* ================================================================== */
/* Apply for leave (phase 3)                                           */
/* ================================================================== */

/** Once, when leave is on: date pickers start at the earliest allowed date (the first day at least the notice hours away, your timezone). */
function taLeaveFormSetup() {
	// The picker fires "change" on the box when a date is picked; typing fires it when the box loses focus.
	$('.tl-date').datepicker({ autoclose: true, format: 'yyyy-mm-dd', startDate: TA.page.leaveEarliest })
		.on('change', taLeaveDatesChanged);
	$('#tlZoneText').text('(your timezone · ' + TA.page.timezone + ')');
	$('#tlEarliestText').text('Earliest start: ' + TA.page.leaveEarliest + '.');
	taResetLeaveForm();
}

function taOpenLeaveForm() {
	$('#tlPanelBackdrop, #tlPanel').show();
}

function taCloseLeaveForm() {
	$('#tlPanelBackdrop, #tlPanel').hide();
}

/** Reset clears the form and stays in it. */
function taResetLeaveForm() {
	$('#tlFrom, #tlTo').val('').datepicker('update');
	$('#tlReason').val('');
	$('#tlImportant').prop('checked', false);
	TL.seq++;
	TL.classes = [];
	TL.dateError = '';
	TL.datesText = '';
	taLeaveDrawClasses('Pick the dates to see your classes.');
	taLeaveShowDateError();
}

/**
 * A date changed: asks the server for the classes on these dates and whether the dates are allowed (earliest
 * start, To not before From, no overlap with your pending or approved leave). Submit stays off while there is an error.
 */
function taLeaveDatesChanged() {
	var from = $('#tlFrom').val();
	var to = $('#tlTo').val();
	var seq = ++TL.seq;
	TL.classes = [];
	TL.dateError = '';
	TL.datesText = '';
	if (!from || !to) {
		taLeaveDrawClasses('Pick the dates to see your classes.');
		taLeaveShowDateError();
		return;
	}
	taLeaveDrawClasses('Loading...');
	$('#tlSubmitBtn').prop('disabled', true); // until the answer is in
	tlCall('classes', { from: from, to: to }).done(function (data) {
		if (seq != TL.seq) {
			return; // the dates changed again; a newer answer is on its way
		}
		if (data.status != '1') {
			TL.dateError = data.message;
		} else {
			TL.classes = data.classes || [];
			TL.dateError = data.dateError || '';
			TL.datesText = data.datesText || '';
		}
		taLeaveDrawClasses('No classes on these dates.');
		taLeaveShowDateError();
	}).fail(function () {
		if (seq == TL.seq) {
			TL.dateError = 'Could not load your classes. Please try again.';
			taLeaveDrawClasses('');
			taLeaveShowDateError();
		}
	});
}

/** Draws the class table (every class ticked = to cancel), or the message when there is none. */
function taLeaveDrawClasses(emptyText) {
	var html = '';
	$.each(TL.classes, function (i, leaveClass) {
		html += taLeaveClassRowHtml(leaveClass);
	});
	$('#tlClasses').html(html || '<tr><td colspan="5" class="text-center">' + taEscape(emptyText) + '</td></tr>');
	$('#tlClassFound').text(TL.classes.length ? '— ' + TL.classes.length + ' found' : '');
	taLeaveCountChanged();
}

/** "N class(es): X to cancel, Y you will still take." */
function taLeaveCountChanged() {
	if (!TL.classes.length) {
		$('#tlClassCount').text('');
		return;
	}
	var kept = $('#tlClasses .tl-tick:not(:checked)').length;
	$('#tlClassCount').text(TL.classes.length + ' class(es): ' + (TL.classes.length - kept) + ' to cancel, ' + kept + ' you will still take.');
}

/** Shows the date error under the dates; Submit works only with two dates and no error. */
function taLeaveShowDateError() {
	$('#tlDateError').text(TL.dateError).toggle(!!TL.dateError);
	$('#tlSubmitBtn').prop('disabled', !!TL.dateError || !$('#tlFrom').val() || !$('#tlTo').val());
}

/** Submit: the reason is required, then a confirmation, then the call. The server checks everything again. */
function taLeaveSubmit() {
	var reason = $.trim($('#tlReason').val());
	if (!reason) {
		showMessageTheme2(0, 'Please write the reason for your leave.', '', true);
		return;
	}
	var keep = $('#tlClasses .tl-tick:not(:checked)').map(function () { return $(this).val(); }).get();
	var body = { from: $('#tlFrom').val(), to: $('#tlTo').val(), reason: reason, important: $('#tlImportant').is(':checked') ? 'Y' : 'N', keep: keep };
	var toCancel = TL.classes.length - keep.length;
	taConfirm('Submit leave request for ' + taEscape(TL.datesText) + '? ' + toCancel + ' class(es) will be cancelled and rescheduled by admin once approved. '
		+ 'Until a decision is made, the classes on these dates are blocked.', 'Yes, submit', function () {
		$('#tlSubmitBtn').prop('disabled', true);
		tlCall('submit', body).done(function (data) {
			taShowMessage(data);
			if (data.status == '1') {
				taResetLeaveForm();
				taCloseLeaveForm();
				taLoadList();
			} else {
				taLeaveShowDateError();
			}
		}).fail(function () {
			taShowMessage(null);
			taLeaveShowDateError();
		});
	});
}

/** Leave View panel. */
function taLeaveView(id) {
	tlCall('view', { id: id }).done(function (data) {
		if (data.status != '1') {
			taShowMessage(data);
			return;
		}
		$('#tlViewBody').html(taLeaveViewHtml(data));
		$('#tlViewModal').modal('show');
		// The server marked a decided request as seen: its "Leave updates" bubble goes too (phase 5B).
		if (typeof tlbSeenElsewhere === 'function') {
			tlbSeenElsewhere('DECISION', id);
		}
	}).fail(function () {
		taShowMessage(null);
	});
}

/** Withdraw a pending request: a confirmation, then the call; the classes unlock at once. */
function taLeaveWithdraw(id) {
	// From the View panel: close it first, then ask (two Bootstrap modals must not open at the same moment).
	if ($('#tlViewModal').hasClass('show')) {
		$('#tlViewModal').one('hidden.bs.modal', function () { taLeaveWithdraw(id); }).modal('hide');
		return;
	}
	taConfirm('Withdraw this leave request? Allowed only while it is pending. The blocked classes are unblocked immediately and no classes change.',
		'Yes, withdraw', function () {
		tlCall('withdraw', { id: id }).done(function (data) {
			taShowMessage(data);
			taLoadList();
		}).fail(function () {
			taShowMessage(null);
		});
	});
}

/* ================================================================== */
/* Row actions                                                         */
/* ================================================================== */

function taChangeStatus(id, active) {
	var question = active == 'Y' ? 'Activate this announcement? It shows on dashboards again.'
		: 'Inactivate this announcement? It is hidden from dashboards and the Inbox. Mails already sent are not recalled.';
	taConfirm(question, 'Yes, continue', function () {
		taCall('status', { id: id, active: active }).done(function (data) {
			taShowMessage(data);
			taLoadList();
		}).fail(function () {
			taShowMessage(null);
		});
	});
}

function taChangeMarquee(id, marquee) {
	var question = marquee == 'Y' ? 'Start the marquee for this announcement on the student dashboard?' : 'Stop the marquee for this announcement?';
	taConfirm(question, 'Yes, continue', function () {
		taCall('marquee', { id: id, marquee: marquee }).done(function (data) {
			taShowMessage(data);
			taLoadList();
		}).fail(function () {
			taShowMessage(null);
		});
	});
}

function taSendMail(id, again) {
	var question = (again ? 'Send the mail again?' : 'Send the mail?')
		+ ' It goes to everyone this announcement is for right now (each student and/or their parent, as you chose).';
	taConfirm(question, again ? 'Yes, send again' : 'Yes, send', function () {
		taCall('send-mail', { id: id }).done(function (data) {
			taShowMessage(data);
			taLoadList();
		}).fail(function () {
			taShowMessage(null);
		});
	});
}

/** View panel. */
function taView(id) {
	taCall('view', { id: id }).done(function (data) {
		if (data.status != '1') {
			taShowMessage(data);
			return;
		}
		$('#taViewTeacher').html(taViewTeacherHtml(data));
		$('#taViewFamily').html(taViewFamilyHtml(data));
		$('#taViewModal .nav-link').first().tab('show');
		$('#taViewModal').modal('show');
	}).fail(function () {
		taShowMessage(null);
	});
}

/** User list, opened from a count (SENT / SEEN / ACK) or View acknowledgement. */
function taUsers(id, show) {
	TA.usersId = id;
	taUsersShow(show);
	$('#taUsersModal').modal('show');
}

function taUsersShow(show) {
	$('#taUsersShow button').removeClass('btn-primary').addClass('btn-outline-primary');
	$('#taUsersShow button[data-show="' + show + '"]').removeClass('btn-outline-primary').addClass('btn-primary');
	taCall('users', { id: TA.usersId, show: show }).done(function (data) {
		if (data.status != '1') {
			taShowMessage(data);
			return;
		}
		$('#taUsersTitle').text(data.subject);
		var students = '';
		$.each(data.students, function (i, user) { students += taUserRowHtml(user, false); });
		var parents = '';
		$.each(data.parents, function (i, user) { parents += taUserRowHtml(user, true); });
		$('#taUsersStudents').html(students || '<tr><td colspan="6" class="text-center">None</td></tr>');
		$('#taUsersParents').html(parents || '<tr><td colspan="7" class="text-center">None</td></tr>');
	}).fail(function () {
		taShowMessage(null);
	});
}

/* ================================================================== */
/* Confirmation                                                        */
/* ================================================================== */

/** Shows the question; onYes runs only when Yes is clicked. message may contain simple HTML. */
function taConfirm(message, yesLabel, onYes) {
	TA.confirmAction = onYes;
	$('#taConfirmText').html(message);
	$('#taConfirmYesBtn').text(yesLabel || 'Yes');
	$('#taConfirmModal').modal('show');
}

function taConfirmYes() {
	$('#taConfirmModal').modal('hide');
	if (TA.confirmAction) {
		var action = TA.confirmAction;
		TA.confirmAction = null;
		action();
	}
}
