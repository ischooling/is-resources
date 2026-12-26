/*
 * Admin page "Teacher Complaints" - the behaviour. HTML is built in teacherComplaintsContent.js. The server
 * ({schoolId}/dashboard/teacher-complaints/..., TeacherComplaintUtil) checks every right and every choice again.
 */

/* form = the complaint being recorded: {ticketKey, ticketNo, raisedBy, channel, studentUserId, teacherId, evidenceFile}, or null while no form is open.
   seq = number of the last call of each kind, so an older answer is ignored.
   questions = the teachers' questions in the list, next = where the older ones begin, or 0.
   teacher = whose points are shown, points = their entries, back = the entry whose form is open: {teacherId, month, id}. */
var TCQ = { options: {}, form: null, canRecord: false, canDecide: false, questions: [], canAnswer: false, next: 0, teacher: null, points: [], back: null, timer: null, seq: {}, busy: false };

/** @param path of this page, or with a slash one of another page that uses these functions (teacherProgram.js) */
function tcqCall(path, body) {
	return $.ajax({
		type: 'POST', contentType: APPLICATION_JSON_VALUE, dataType: 'json',
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/' + (path.indexOf('/') < 0 ? 'teacher-complaints/' : '') + path, data: JSON.stringify(body || {})
	});
}

function tcqMessage(data) {
	showMessageTheme2(data && data.status == '1' ? 1 : 0, tcqEscape(data && data.message ? data.message : 'Something went wrong. Please try again.'), '', true);
}

/** True for the answer of the newest call of this kind only. */
function tcqNewest(kind) {
	var mine = TCQ.seq[kind] = (TCQ.seq[kind] || 0) + 1;
	return function () { return TCQ.seq[kind] === mine; };
}

/** Loads the list, and opens the form when a ticket of the chat asked for it. */
function tcqInit() {
	TCQ.form = TCQ.teacher = TCQ.back = null;
	tcqLoadQuestions();
	var asked = new URLSearchParams(window.location.search || '');
	var fromTicket = asked.get('openPage') === 'teacher-complaints' && asked.get('ticket');
	tcqLoadList(function () {
		if (!fromTicket) {
			return;
		}
		// Only once: not again when the page is opened from the menu or loaded again.
		window.history.replaceState(null, '', window.location.pathname);
		if (TCQ.canRecord) {
			tcqOpenRecord({ ticketKey: asked.get('ticket'), ticketNo: asked.get('no') || '', raisedBy: asked.get('by') || '', channel: 'CHAT' }, asked.get('student'), asked.get('teacher'), asked.get('studentId'));
		} else {
			tcqMessage({ message: 'You do not have the right to record complaints.' });
		}
	});
}

function tcqLoadList(then) {
	var newest = tcqNewest('list');
	var line = function (text) { $('#tcqRows').html('<tr><td colspan="8" class="text-center">' + tcqEscape(text) + '</td></tr>'); };
	line('Loading...');
	tcqCall('list', { show: $('#tcqShow').val(), search: $.trim($('#tcqSearch').val()) }).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			line(data.message);
			return;
		}
		TCQ.options = data.options || {};
		TCQ.canRecord = !!data.canRecord;
		TCQ.canDecide = !!data.canDecide;
		$('#tcqRecordBtn').toggle(TCQ.canRecord && $('#tcqComplaintsTab').is(':visible'));
		$('#tcqCounts').html('<strong>' + Number(data.open) + '</strong> open' + (data.overdue ? ', <strong class="text-danger">' + Number(data.overdue) + ' overdue</strong>' : ''));
		$('#tcqRows').html((data.rows || []).map(tcqRowHtml).join(''));
		if (!(data.rows || []).length) {
			line('No complaints found.');
		}
		if (typeof then === 'function') {
			then();
		}
	}).fail(function () {
		if (newest()) {
			line('The list could not be loaded. Please try again.');
		}
	});
}

function tcqOpen(title, html) {
	$('#tcqPanelTitle').text(title);
	$('#tcqPanelBody').html(html);
	$('#tcqBackdrop, #tcqPanel').show();
	$('body').css('overflow', 'hidden');
}

function tcqClose() {
	$('#tcqBackdrop, #tcqPanel').hide();
	$('#tcqPanelBody').html('');
	$('body').css('overflow', '');
	TCQ.form = TCQ.back = null;
}

/* ---------- Record ---------- */

/** @param form what is known from the ticket, @param studentUserId the ticket's student, @param teacherUserId whom the family named in the chat,
    @param studentId such as IS-11, when the ticket has nothing else of the student */
function tcqOpenRecord(form, studentUserId, teacherUserId, studentId) {
	TCQ.form = $.extend({ ticketKey: '', ticketNo: '', raisedBy: '', channel: '', studentUserId: 0, teacherId: 0, evidenceFile: '' }, form || {});
	tcqOpen('Record complaint', tcqRecordHtml(TCQ.options, TCQ.form));
	if (studentUserId || studentId) {
		tcqChooseStudent(studentUserId, studentId);
	}
	if (teacherUserId) {
		tcqNamedTeacher(teacherUserId);
	}
}

/** Fills in the teacher whom the family named. Whoever records the complaint can still change it. */
function tcqNamedTeacher(userId) {
	var form = TCQ.form;
	tcqCall('people', { kind: 'TEACHER', userId: userId }).done(function (data) {
		if (TCQ.form === form && !form.teacherId && (data.people || []).length) {
			tcqChosen('Teacher', data.people[0]);
			$('#tcqTeacherNote').text('Named by the family in the chat.');
		}
	});
}

function tcqSearchTyped(kind) {
	clearTimeout(TCQ.timer);
	var newest = tcqNewest(kind);
	var search = $.trim($('#tcq' + kind + 'Search').val());
	$('#tcq' + kind + 'Found').hide().html('');
	if (search.length < 2) {
		$('#tcq' + kind + 'Note').text('');
		return;
	}
	TCQ.timer = setTimeout(function () {
		tcqCall('people', { kind: kind.toUpperCase(), search: search }).done(function (data) {
			if (!newest() || !TCQ.form) {
				return;
			}
			var people = data.people || [];
			$('#tcq' + kind + 'Note').text(data.status == '1' ? (people.length ? '' : 'Nobody found.') : data.message);
			tcqOffer(kind, people);
		}).fail(function () { $('#tcq' + kind + 'Note').text('The search did not work. Please try again.'); });
	}, 300);
}

/** Shows people to choose from under the box. */
function tcqOffer(kind, people) {
	var list = $('#tcq' + kind + 'Found').html('');
	$.each(people, function (i, person) {
		$('<button type="button" class="list-group-item list-group-item-action py-2"></button>').text(person.name + (person.detail ? ' (' + person.detail + ')' : ''))
			.on('click', function () { kind === 'Student' ? tcqChooseStudent(person.id) : tcqChosen('Teacher', person); }).appendTo(list);
	});
	list.toggle(people.length > 0);
}

/** Reads the student with their teachers, who are offered at once. */
function tcqChooseStudent(userId, studentId) {
	var newest = tcqNewest('Student');
	tcqCall('student', userId ? { studentUserId: userId } : { studentId: studentId }).done(function (data) {
		if (!newest() || !TCQ.form) {
			return;
		}
		if (data.status != '1') {
			$('#tcqStudentNote').text(data.message + (userId ? '' : ' The ticket has the student ID ' + studentId + '.'));
			return;
		}
		tcqChosen('Student', data.student);
		if (!TCQ.form.teacherId) {
			$('#tcqTeacherNote').text(data.teachers.length ? 'These teach the student now. You can also search.' : 'No teacher has the student now. Please search.');
			tcqOffer('Teacher', data.teachers);
			// In the form's flow, so that the open list hides nothing below it.
			$('#tcqTeacherFound').css('position', 'static');
		}
	}).fail(function () { $('#tcqStudentNote').text('The student could not be loaded. Please search.'); });
}

function tcqChosen(kind, person) {
	TCQ.form[kind === 'Student' ? 'studentUserId' : 'teacherId'] = person.id;
	$('#tcq' + kind + 'Search').val('').hide();
	$('#tcq' + kind + 'Found').hide().html('').css('position', 'absolute');
	$('#tcq' + kind + 'Note').text('');
	$('#tcq' + kind + 'Chosen').html(tcqEscape(person.name) + (person.detail ? ' <small class="text-muted">' + tcqEscape(person.detail) + '</small>' : '')
		+ ' <button type="button" class="btn btn-link btn-sm p-0 ml-2" onclick="tcqForget(\'' + kind + '\')">Change</button>').show();
	tcqLoadLinks();
}

function tcqForget(kind) {
	TCQ.form[kind === 'Student' ? 'studentUserId' : 'teacherId'] = 0;
	$('#tcq' + kind + 'Chosen').hide().html('');
	$('#tcq' + kind + 'Search').show().focus();
	tcqLoadLinks();
}

/** The student's classes with the teacher, or what the student handed in. */
function tcqLoadLinks() {
	var newest = tcqNewest('links');
	var type = $('#tcqLinkType').val();
	var needed = type === 'CLASS' || type === 'ASSIGNMENT';
	$('#tcqLinkBox').toggle(needed);
	$('#tcqLink').html('').hide();
	$('#tcqLinkText').hide().val('');
	if (!needed) {
		return;
	}
	if (!TCQ.form.studentUserId || (type === 'CLASS' && !TCQ.form.teacherId)) {
		$('#tcqLinkNote').text(type === 'CLASS' ? 'Choose the student and the teacher first.' : 'Choose the student first.');
		return;
	}
	$('#tcqLinkNote').text('Loading...');
	tcqCall('links', { linkType: type, studentUserId: TCQ.form.studentUserId, teacherId: TCQ.form.teacherId }).done(function (data) {
		if (!newest() || !TCQ.form) {
			return;
		}
		var links = data.links || [];
		var html = '<option value="">Select</option>' + links.map(function (link) { return '<option value="' + tcqEscape(link.ref) + '">' + tcqEscape(link.text) + '</option>'; }).join('')
			+ (type === 'ASSIGNMENT' ? '<option value="OTHER">Not in the list</option>' : '');
		$('#tcqLink').html(html).toggle(links.length > 0);
		$('#tcqLinkNote').text(data.status != '1' ? data.message : links.length ? 'The last 60 days' : type === 'CLASS' ? 'No class of these two in the last 60 days. Choose General instead.'
			: 'Nothing found in the last 60 days. Write the title.');
		if (type === 'ASSIGNMENT' && !links.length) {
			$('#tcqLink').val('OTHER');
			tcqLinkChanged();
		}
	}).fail(function () { $('#tcqLinkNote').text('The list could not be loaded. Choose it again.'); });
}

function tcqLinkChanged() {
	$('#tcqLinkText').toggle($('#tcqLink').val() === 'OTHER');
}

/** Uploaded at once, as the proof of Teacher Leave Requests (category 51). */
function tcqUpload(input) {
	var file = input.files && input.files[0];
	var form = TCQ.form;
	form.evidenceFile = '';
	if (!file) {
		return;
	}
	if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
		input.value = '';
		$('#tcqFileNote').text('Please attach a PDF, JPEG or PNG file of at most 5 MB.');
		return;
	}
	var body = new FormData();
	body.append('file', file);
	body.append('payload', JSON.stringify(getFinalValue({ uploadCategory: '51', uploadUserId: USER_ID })));
	$('#tcqFileNote').text('Uploading...');
	$('#tcqSaveBtn').prop('disabled', true);
	$.ajax({ type: 'POST', url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/api/upload/' + UNIQUEUUID, data: body, processData: false, contentType: false, dataType: 'json' }).done(function (data) {
		var uploaded = data && data.uploadFiles && data.uploadFiles[0];
		var done = uploaded && uploaded.status == '1';
		form.evidenceFile = done ? uploaded.fileName : '';
		$('#tcqFileNote').text(done ? 'Uploaded.' : 'The file could not be uploaded.');
	}).fail(function () {
		$('#tcqFileNote').text('The file could not be uploaded.');
	}).always(function () { $('#tcqSaveBtn').prop('disabled', false); });
}

function tcqRecord() {
	var other = $('#tcqLink').val() === 'OTHER';
	tcqSend('#tcqSaveBtn', 'record', $.extend({}, TCQ.form, {
		raisedBy: $('#tcqRaisedBy').val(), channel: $('#tcqChannel').val(), about: $('#tcqAbout').val(), linkType: $('#tcqLinkType').val(),
		linkRef: other ? '' : $('#tcqLink').val() || '', linkText: other ? $.trim($('#tcqLinkText').val()) : '',
		summary: $.trim($('#tcqSummary').val()), evidenceText: $.trim($('#tcqEvidence').val())
	}), function (data) {
		tcqLoadList();
		// Whoever may decide does it right away, or closes it and decides later.
		if (TCQ.canDecide) {
			tcqView(data.id);
		}
	});
}

/** Sends a form once. It stays open with what was typed when the server refuses. @param reload gets the answer, without it the list is loaded */
function tcqSend(button, path, body, reload) {
	if (TCQ.busy) {
		return;
	}
	TCQ.busy = true;
	$(button).prop('disabled', true);
	tcqCall(path, body).done(function (data) {
		tcqMessage(data);
		if (data.status == '1') {
			tcqClose();
			reload ? reload(data) : tcqLoadList();
		}
	}).fail(function () { tcqMessage(null); }).always(function () {
		TCQ.busy = false;
		$(button).prop('disabled', false);
	});
}

/* ---------- View and decide ---------- */

function tcqView(id) {
	var newest = tcqNewest('view');
	tcqCall('view', { id: id }).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			tcqMessage(data);
			return;
		}
		tcqOpen('Complaint ' + data.complaint.ref, tcqViewHtml(data, TCQ.options));
		TCQ.taken = data.taken || [];
		TCQ.back = data.posted && data.posted.id ? { teacherId: data.complaint.teacherId, month: data.posted.month, id: data.posted.id } : null;
	}).fail(function () { tcqMessage(null); });
}

function tcqChoice(name) {
	return $('input[name="' + name + '"]:checked').val() || '';
}

/** What was chosen with tcqPointsChoiceHtml: {giveBack, left}. A part without a proper number is 0, which the server refuses. */
function tcqPointsChosen(name) {
	var choice = tcqChoice(name);
	var left = $.trim($('#' + name + 'Left').val());
	return $.extend({ giveBack: choice ? (choice === 'KEEP' ? 'N' : 'Y') : '' }, choice === 'PART' ? { left: /^\d{1,6}$/.test(left) ? Number(left) : 0 } : {});
}

function tcqDecisionChanged() {
	$('[data-part-of]').each(function () { $(this).toggle(tcqChoice($(this).data('part-of')) === 'PART'); });
	$('#tcqCountedBox').toggle(['UPHELD', 'PARTLY_UPHELD'].indexOf(tcqChoice('tcqOutcome')) >= 0);
}

function tcqDecide(id) {
	var points = $.map(TCQ.taken, function (row) { return $.extend({ id: row.id }, tcqPointsChosen('tcqTaken' + row.id)); });
	tcqSend('#tcqDecideBtn', 'decide', { id: id, outcome: tcqChoice('tcqOutcome'), counted: points.length ? 'Y' : tcqChoice('tcqCounted'), note: $.trim($('#tcqNote').val()), points: points });
}

/* ---------- What teachers ask about their points ---------- */

function tcqTab(name) {
	$.each(['Complaints', 'Questions', 'Points'], function (i, one) {
		$('#tcq' + one + 'Tab').toggle(one === name);
		$('#tcq' + one + 'Link').toggleClass('active', one === name).attr('aria-selected', String(one === name));
	});
	$('#tcqRecordBtn').toggle(TCQ.canRecord && name === 'Complaints');
	if (name === 'Questions') {
		tcqLoadQuestions();
	}
}

/** @param older true adds the next ones below, otherwise the list begins anew */
function tcqLoadQuestions(older) {
	var newest = tcqNewest('questions');
	var more = older === true;
	var line = function (text) { $('#tcqQuestionRows').html('<tr><td colspan="6" class="text-center">' + tcqEscape(text) + '</td></tr>'); };
	var failed = function (text) { more ? tcqMessage({ message: text }) : line(text); };
	if (!more) {
		line('Loading...');
		$('#tcqOlderBtn').hide();
	}
	tcqCall('questions', $.extend({ show: $('#tcqQuestionShow').val() }, more ? { before: TCQ.next } : {})).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			failed(data.message);
			return;
		}
		TCQ.questions = (more ? TCQ.questions : []).concat(data.rows || []);
		TCQ.canAnswer = !!data.canAnswer;
		TCQ.next = Number(data.next) || 0;
		$('#tcqWaiting').text(data.waiting).toggle(data.waiting > 0);
		$('#tcqOlderBtn').toggle(TCQ.next > 0);
		$('#tcqQuestionRows').html(TCQ.questions.map(tcqQuestionRowHtml).join(''));
		if (!TCQ.questions.length) {
			line('No questions found.');
		}
	}).fail(function () {
		if (newest()) {
			failed('The questions could not be loaded. Please try again.');
		}
	});
}

function tcqQuestion(id) {
	var row = $.grep(TCQ.questions, function (one) { return one.id === id; })[0];
	if (row) {
		tcqOpen('Question of ' + row.teacher, tcqQuestionHtml(row, TCQ.canAnswer));
	}
}

function tcqSendAnswer(id) {
	tcqSend('#tcqAnswerBtn', 'answer', $.extend({ id: id, answer: $.trim($('#tcqAnswer').val()) }, tcqPointsChosen('tcqGiveBack')), tcqLoadQuestions);
}

/* ---------- The points of a teacher ---------- */

function tcqPointsTyped() {
	clearTimeout(TCQ.timer);
	var newest = tcqNewest('pointsTeacher');
	var search = $.trim($('#tcqPointsSearch').val());
	$('#tcqPointsFound').hide().html('');
	$('#tcqPointsNote').text('');
	if (search.length < 2) {
		return;
	}
	TCQ.timer = setTimeout(function () {
		tcqCall('people', { kind: 'TEACHER', search: search, onBoarded: 'Y' }).done(function (data) {
			if (!newest()) {
				return;
			}
			var people = data.people || [];
			$('#tcqPointsNote').text(data.status == '1' ? (people.length ? '' : 'No On Boarded teacher found.') : data.message);
			var list = $('#tcqPointsFound');
			$.each(people, function (i, person) {
				$('<button type="button" class="list-group-item list-group-item-action py-2"></button>').text(person.name + (person.detail ? ' (' + person.detail + ')' : ''))
					.on('click', function () { tcqPointsOf(person); }).appendTo(list);
			});
			list.toggle(people.length > 0);
		}).fail(function () {
			if (newest()) {
				$('#tcqPointsNote').text('The search did not work. Please try again.');
			}
		});
	}, 300);
}

function tcqPointsOf(person) {
	TCQ.teacher = person;
	$('#tcqPointsSearch').val(person.name);
	$('#tcqPointsFound').hide().html('');
	tcqLoadPoints();
}

function tcqLoadPoints() {
	var teacher = TCQ.teacher;
	if (!teacher) {
		return;
	}
	var newest = tcqNewest('points');
	var month = $('#tcqPointsMonth').val();
	var line = function (text) { $('#tcqPointsRows').html('<tr><td colspan="4" class="text-center">' + tcqEscape(text) + '</td></tr>'); };
	line('Loading...');
	$('#tcqPointsTotal').text('');
	tcqCall('points', { teacherId: teacher.id, month: month }).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			line(data.message);
			return;
		}
		TCQ.points = data.rows || [];
		$('#tcqPointsTotal').html(tcqEscape(teacher.name) + ': <strong>' + tcqSigned(data.total) + '</strong> points');
		$('#tcqPointsRows').html(TCQ.points.map(function (row) { return tcqPointsRowHtml(row, data.canTakeBack); }).join(''));
		if (!TCQ.points.length) {
			line('No points in this month.');
		}
	}).fail(function () {
		if (newest()) {
			line('The points could not be loaded. Please try again.');
		}
	});
}

function tcqBack(id) {
	var row = $.grep(TCQ.points, function (one) { return one.id === id; })[0];
	if (row) {
		tcqOpen('Change points', tcqBackHtml(row, TCQ.teacher.name));
		TCQ.back = { teacherId: TCQ.teacher.id, month: row.month, id: row.id };
	}
}

/** From an entry of the list, or from a closed complaint. */
function tcqSendBack() {
	var back = TCQ.back;
	if (back) {
		tcqSend('#tcqBackBtn', 'take-back', $.extend({ reason: $.trim($('#tcqReason').val()) }, tcqPointsChosen('tcqBackPoints'), back), tcqLoadPoints);
	}
}
