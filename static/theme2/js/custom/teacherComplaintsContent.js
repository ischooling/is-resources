/*
 * Admin page "Teacher Complaints" - the HTML only. The behaviour (API calls, buttons) is in teacherComplaints.js.
 * Page link: teacher-complaints (pageConfig.js + adminController.js contentHandlers; 67_0_0 SQL part 7).
 * Every function starts with "tcq" and returns a string; everything from the server goes through tcqEscape.
 */

/** Opens the page: draws the frame, then teacherComplaints.js loads the list (tcqInit). */
function getTeacherComplaintsContent(title) {
	$('#dashboardContentInHTML').html(tcqPageHtml(title) + tcqPanelHtml());
	tcqInit();
}

function tcqEscape(text) {
	return $('<i>').text(text == null ? '' : String(text)).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Title, the two numbers, filters and the list. */
function tcqPageHtml(title) {
	return ''
	+ '<div class="app-page-title mb-3 py-2"><div class="page-title-wrapper">'
		+ '<div class="page-title-heading"><div class="page-title-icon"><i class="pe-7s-comment text-primary"></i></div>'
			+ '<div>' + tcqEscape(title) + '<div class="page-title-subheading">Complaints about teachers, what teachers ask about their points, and the points themselves.</div></div></div>'
		+ '<div class="page-title-actions"><button type="button" class="btn btn-primary" id="tcqRecordBtn" style="display:none" onclick="tcqOpenRecord()">'
			+ '<i class="fa fa-plus mr-1"></i>Record complaint</button></div>'
	+ '</div></div>'
	+ '<ul class="nav nav-tabs mb-3" role="tablist">' + tcqTabHtml('Complaints', 'Complaints', true) + tcqTabHtml('Questions', 'Teacher questions', false) + tcqTabHtml('Points', 'Teacher points', false) + '</ul>'
	+ '<div class="main-card mb-3 card" id="tcqComplaintsTab" role="tabpanel" aria-labelledby="tcqComplaintsLink"><div class="card-body">'
		+ '<div class="form-row align-items-end">'
			+ '<div class="col-md-3 mb-2"><label class="mb-1" for="tcqShow">Show</label><select id="tcqShow" class="form-control form-control-sm" onchange="tcqLoadList()">'
				+ '<option value="OPEN">Open</option><option value="CLOSED">Closed</option><option value="ALL">All</option></select></div>'
			+ '<div class="col-md-4 mb-2"><label class="mb-1" for="tcqSearch">Search</label><input type="text" id="tcqSearch" class="form-control form-control-sm" maxlength="100" '
				+ 'placeholder="Teacher, student, C-12 or ticket number" onkeydown="if(event.key===\'Enter\'){tcqLoadList();}"></div>'
			+ '<div class="col-md-2 mb-2"><button type="button" class="btn btn-primary btn-sm" onclick="tcqLoadList()">Search</button></div>'
			+ '<div class="col-md-3 mb-2 text-right"><span id="tcqCounts"></span></div>'
		+ '</div>'
		+ '<div class="table-responsive mt-2"><table class="table table-bordered table-hover mb-0" style="font-size:13px">'
			+ '<thead><tr><th>Ref</th><th>Teacher</th><th>Raised by</th><th>About</th><th>Recorded (UTC)</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>'
			+ '<tbody id="tcqRows"></tbody></table></div>'
	+ '</div></div>'
	+ '<div class="main-card mb-3 card" id="tcqQuestionsTab" role="tabpanel" aria-labelledby="tcqQuestionsLink" style="display:none"><div class="card-body">'
		+ '<div class="form-row"><div class="col-md-3 mb-2"><label class="mb-1" for="tcqQuestionShow">Show</label>'
			+ '<select id="tcqQuestionShow" class="form-control form-control-sm" onchange="tcqLoadQuestions()">'
			+ '<option value="WAITING">Waiting for an answer</option><option value="ANSWERED">Answered</option></select></div></div>'
		+ '<div class="table-responsive mt-2"><table class="table table-bordered table-hover mb-0" style="font-size:13px">'
			+ '<thead><tr><th>Teacher</th><th>About</th><th>Question</th><th>Asked (UTC)</th><th>Status</th><th>Action</th></tr></thead>'
			+ '<tbody id="tcqQuestionRows"></tbody></table></div>'
		+ '<button type="button" class="btn btn-link btn-sm mt-2" id="tcqOlderBtn" style="display:none" onclick="tcqLoadQuestions(true)">Older questions</button>'
	+ '</div></div>'
	+ tcqPointsHtml();
}

/** The points of one teacher in a month. */
function tcqPointsHtml() {
	var months = '';
	var now = new Date();
	for (var i = 0; i < 12; i++) {
		// UEP's days are in UTC.
		var month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
		months += '<option value="' + month.toISOString().substring(0, 7) + '">' + month.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + '</option>';
	}
	return '<div class="main-card mb-3 card" id="tcqPointsTab" role="tabpanel" aria-labelledby="tcqPointsLink" style="display:none"><div class="card-body">'
		+ '<div class="form-row">'
			+ '<div class="col-md-5 mb-2" style="position:relative"><label class="mb-1" for="tcqPointsSearch">Teacher</label>'
				+ '<input type="text" id="tcqPointsSearch" class="form-control form-control-sm" autocomplete="off" maxlength="100" placeholder="On Boarded teacher, 2 or more letters" oninput="tcqPointsTyped()">'
				+ '<div id="tcqPointsFound" class="list-group shadow-sm" style="display:none;position:absolute;z-index:5;left:5px;right:5px;max-height:240px;overflow-y:auto"></div>'
				+ '<small class="text-muted d-block" id="tcqPointsNote" role="status"></small></div>'
			+ '<div class="col-md-3 mb-2"><label class="mb-1" for="tcqPointsMonth">Month</label>'
				+ '<select id="tcqPointsMonth" class="form-control form-control-sm" onchange="tcqLoadPoints()">' + months + '</select></div>'
			+ '<div class="col-md-4 mb-2 text-right align-self-end"><span id="tcqPointsTotal"></span></div>'
		+ '</div>'
		+ '<div class="table-responsive mt-2"><table class="table table-bordered table-hover mb-0" style="font-size:13px">'
			+ '<thead><tr><th>Date (UTC)</th><th>What for</th><th class="text-right">Points</th><th>Action</th></tr></thead>'
			+ '<tbody id="tcqPointsRows"><tr><td colspan="4" class="text-center">Choose a teacher.</td></tr></tbody></table></div>'
	+ '</div></div>';
}

function tcqSigned(points) {
	return (points > 0 ? '+' : '') + Number(points);
}

/** What the button on an entry says. */
function tcqBackLabel(row) {
	return (row.points < 0 ? 'Give back' : 'Take back') + (Math.abs(row.points) > 1 ? ' or adjust' : '');
}

/** @param back what the button calls with the ID, on another page */
function tcqPointsRowHtml(row, canTakeBack, back) {
	return '<tr><td style="white-space:nowrap">' + tcqEscape(row.date) + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + tcqEscape(row.activity) + (row.remark ? '<br><small class="text-muted">' + tcqEscape(row.remark) + '</small>' : '') + '</td>'
		+ '<td class="text-right" style="white-space:nowrap">' + (row.takenBack ? '<del class="text-muted">' + tcqSigned(row.points) + '</del>' : tcqSigned(row.points)) + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + (row.takenBack ? tcqBackDoneHtml(row)
			: canTakeBack && row.canBeTakenBack && row.points ? '<button type="button" class="btn btn-outline-primary btn-sm" aria-label="' + tcqBackLabel(row) + ' the points of ' + tcqEscape(row.date + ', ' + row.activity)
				+ '" onclick="' + (back || 'tcqBack') + '(' + Number(row.id) + ')">' + tcqBackLabel(row) + '</button>' : '') + '</td></tr>';
}

function tcqBackDoneHtml(row) {
	return '<span class="badge badge-success">' + (row.adjustedTo ? 'Adjusted to ' + tcqSigned(row.adjustedTo) : row.points < 0 ? 'Given back' : 'Taken back') + '</span><br><small class="text-muted">' + tcqEscape(row.takenBack)
		+ (row.takenBackBy ? '<br>' + tcqEscape(row.takenBackBy) : '') + '</small>';
}

/** Asks for the reason. @param teacher the name */
function tcqBackHtml(row, teacher) {
	return '<dl class="row mb-2">' + tcqLineHtml('Teacher', teacher) + tcqLineHtml('Date', row.date) + tcqLineHtml('What for', row.activity + (row.remark ? '\n' + row.remark : '')) + tcqLineHtml('Points', tcqSigned(row.points)) + '</dl>'
		+ tcqBackFormHtml(row);
}

/**
 * What happens to the points of an entry: all of them go, or a part stays. Read with tcqPointsChosen(name).
 * @param keep true when they can also stay as they are, and then nothing is chosen yet
 */
function tcqPointsChoiceHtml(name, points, keep) {
	var all = Math.abs(points);
	var taken = points < 0;
	return (keep ? tcqRadioHtml(name, 'KEEP', 'Keep', 'The ' + all + ' points stay as they are.', false) : '')
		+ tcqRadioHtml(name, 'BACK', taken ? 'Give all back' : 'Take all back', taken ? 'The teacher gets the ' + all + ' points back.' : 'The teacher loses the ' + all + ' points.', !keep)
		+ (all > 1 ? tcqRadioHtml(name, 'PART', 'Adjust', taken ? 'Only a part stays deducted, for example when both sides were at fault.' : 'Only a part stays.', false)
			+ '<div class="form-inline ml-4 mt-1" data-part-of="' + name + '" style="display:none"><label class="mr-2" for="' + name + 'Left">' + (taken ? 'Points that stay deducted' : 'Points that stay') + '</label>'
				+ '<input type="number" id="' + name + 'Left" class="form-control form-control-sm" style="width:90px" min="1" max="' + (all - 1) + '" step="1"><span class="ml-2">of ' + all + '</span></div>' : '');
}

/** @param send what the button calls, and @param title, on another page */
function tcqBackFormHtml(row, send, title) {
	return '<form class="border rounded p-3" onsubmit="return false;"><h6>' + (title || (row.points < 0 ? 'Change the deduction of ' + -row.points + ' points' : 'Change the ' + Number(row.points) + ' points')) + '</h6>'
		+ (title ? '' : '<fieldset class="form-group"><legend class="sr-only">Points</legend>' + tcqPointsChoiceHtml('tcqBackPoints', row.points, false) + '</fieldset>')
		+ '<div class="form-group"><label class="mb-1" for="tcqReason">Reason <span class="text-danger">*</span></label>'
			+ '<textarea id="tcqReason" class="form-control" rows="3" maxlength="500"></textarea>'
			+ '<small class="text-muted">The teacher reads this below the entry. Your name is not shown to them.</small></div>'
		+ '<p class="text-muted">This cannot be changed here afterwards.</p>'
		+ '<div class="text-right"><button type="button" class="btn btn-primary" id="tcqBackBtn" onclick="' + (send || 'tcqSendBack') + '()">' + (title ? 'Take back' : 'Save') + '</button></div></form>';
}

/** Below the decision that took points for the complaint itself. */
function tcqPostedHtml(data) {
	var row = data.posted;
	if (!row) {
		return '';
	}
	if (!row.id) {
		return '<div class="alert alert-info mt-3">The points of this complaint are not in the points program yet, or it cannot be reached. They are sent every night until they are there.</div>';
	}
	if (row.takenBack) {
		return '<div class="border rounded p-3 mt-3"><h6>Points</h6><del class="text-muted">' + tcqSigned(row.points) + '</del> ' + tcqBackDoneHtml(row) + '</div>';
	}
	return '<div class="border rounded p-3 my-3"><h6>Points</h6>' + tcqSigned(row.points) + ' on ' + tcqEscape(row.date) + '</div>'
		+ (data.cannotGiveBack ? '<div class="alert alert-warning">The points can be given back, but not by you. ' + tcqEscape(data.cannotGiveBack) + '</div>' : row.canBeTakenBack ? tcqBackFormHtml(row) : '');
}

function tcqTabHtml(name, label, active) {
	return '<li class="nav-item"><a href="#" class="nav-link' + (active ? ' active' : '') + '" id="tcq' + name + 'Link" role="tab" aria-selected="' + active + '" aria-controls="tcq' + name + 'Tab" '
		+ 'onclick="tcqTab(\'' + name + '\');return false;">' + label + (name === 'Questions' ? ' <span class="badge badge-danger" id="tcqWaiting" style="display:none"></span>' : '') + '</a></li>';
}

function tcqQuestionRowHtml(row) {
	return '<tr><td>' + tcqEscape(row.teacher) + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + tcqEscape(row.about) + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + tcqEscape(row.text.length > 120 ? row.text.substring(0, 120) + '...' : row.text)
			+ (row.files.length ? '<br><small class="text-muted">' + row.files.length + (row.files.length === 1 ? ' file' : ' files') + '</small>' : '') + '</td>'
		+ '<td style="white-space:nowrap">' + tcqEscape(row.askedAt.replace(' UTC', '')) + '</td>'
		+ '<td><span class="badge ' + (row.answer ? 'badge-secondary">Answered' : 'badge-info">Waiting') + '</span></td>'
		+ '<td><button type="button" class="btn btn-outline-primary btn-sm" aria-label="View the question of ' + tcqEscape(row.teacher) + '" onclick="tcqQuestion(' + Number(row.id) + ')">View</button></td></tr>';
}

/** One question, and the answer: what it was, or the form for it. */
function tcqQuestionHtml(row, canAnswer) {
	var files = $.map(row.files, function (file) {
		return /^https:\/\//i.test(file.address) ? '<a href="' + tcqEscape(file.address) + '" target="_blank" rel="noopener noreferrer">' + tcqEscape(file.name) + '</a>' : null;
	}).join('<br>');
	return '<dl class="row mb-2">' + tcqLineHtml('Teacher', row.teacher) + tcqLineHtml('About', row.about) + tcqLineHtml('Question', row.text)
			+ (files ? '<dt class="col-sm-4">Attached</dt><dd class="col-sm-8" style="overflow-wrap:anywhere">' + files + '</dd>' : '') + tcqLineHtml('Asked', row.askedAt) + '</dl>'
		+ (row.answer
			? '<div class="border rounded p-3"><h6>Answer</h6><dl class="row mb-0">' + tcqLineHtml('To the teacher', row.answer) + tcqLineHtml('Answered', row.answeredAt + ', ' + row.answeredBy) + '</dl></div>'
			: canAnswer ? tcqAnswerHtml(row) : '<div class="alert alert-warning">You do not have the right to answer questions.</div>');
}

function tcqAnswerHtml(row) {
	return '<form class="border rounded p-3" onsubmit="return false;"><h6>Decision</h6>'
		+ (row.canGiveBack
			? '<fieldset class="form-group"><legend class="sr-only">Points</legend>' + (row.points ? tcqPointsChoiceHtml('tcqGiveBack', row.points, true)
				: tcqRadioHtml('tcqGiveBack', 'BACK', 'Give all back', '', false) + tcqRadioHtml('tcqGiveBack', 'KEEP', 'Keep', '', false)) + '</fieldset>'
			: '<p class="text-muted">There are no points to change here, so only the answer is sent.</p>')
		+ '<div class="form-group"><label class="mb-1" for="tcqAnswer">Answer to the teacher <span class="text-danger">*</span></label>'
			+ '<textarea id="tcqAnswer" class="form-control" rows="4" maxlength="1000"></textarea>'
			+ '<small class="text-muted">The teacher reads this below the entry. Your name is not shown to them.</small></div>'
		+ '<p class="text-muted">An answer cannot be changed afterwards.</p>'
		+ '<div class="text-right"><button type="button" class="btn btn-primary" id="tcqAnswerBtn" onclick="tcqSendAnswer(' + Number(row.id) + ')">Send answer</button></div></form>';
}

function tcqRowHtml(row) {
	return '<tr>'
		+ '<td style="white-space:nowrap">' + tcqEscape(row.ref) + '</td>'
		+ '<td>' + tcqEscape(row.teacher) + '</td>'
		+ '<td>' + tcqEscape(row.raisedBy) + (row.student ? ': ' + tcqEscape(row.student) : '') + '<br><small class="text-muted">' + tcqEscape(row.channel)
			+ (row.ticketNo ? ', ' + tcqEscape(row.ticketNo) : '') + '</small></td>'
		+ '<td>' + tcqEscape(row.about) + '<br><small class="text-muted">' + tcqEscape(row.link) + '</small></td>'
		+ '<td style="white-space:nowrap">' + tcqEscape(row.recordedAt.replace(' UTC', '')) + '<br><small class="text-muted">' + tcqEscape(row.recordedBy) + '</small></td>'
		+ '<td style="white-space:nowrap"' + (row.overdue ? ' class="text-danger font-weight-bold"' : '') + '>' + (row.outcome ? '-' : tcqEscape(row.due) + (row.overdue ? '<br>Overdue' : '')) + '</td>'
		+ '<td>' + tcqBadge(row) + '</td>'
		+ '<td><button type="button" class="btn btn-outline-primary btn-sm" aria-label="View ' + tcqEscape(row.ref) + '" onclick="tcqView(' + Number(row.id) + ')">View</button></td></tr>';
}

function tcqBadge(row) {
	var colour = { 'Upheld': 'badge-danger', 'Partly upheld': 'badge-warning', '': 'badge-info' }[row.outcome] || 'badge-secondary';
	return '<span class="badge ' + colour + '">' + tcqEscape(row.outcome || 'Open') + '</span>';
}

/** The right-side panel. tcqOpenRecord and tcqView fill it. */
function tcqPanelHtml() {
	return '<div id="tcqBackdrop" onclick="tcqClose()" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.35);z-index:1040"></div>'
	+ '<div id="tcqPanel" role="dialog" aria-modal="true" aria-labelledby="tcqPanelTitle" style="display:none;position:fixed;top:0;right:0;width:720px;max-width:100%;height:100%;'
		+ 'background:#fff;z-index:1045;box-shadow:-4px 0 16px rgba(0,0,0,.2);overflow-y:auto">'
		+ '<div class="d-flex justify-content-between align-items-center p-3 border-bottom"><h5 class="mb-0" id="tcqPanelTitle"></h5>'
			+ '<button type="button" class="close" onclick="tcqClose()" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
		+ '<div class="p-3" id="tcqPanelBody"></div></div>';
}

function tcqSelectHtml(id, label, options, chosen, change) {
	var html = '<option value="">Select</option>';
	$.each(options || [], function (i, option) {
		html += '<option value="' + tcqEscape(option.code) + '"' + (option.code === chosen ? ' selected' : '') + '>' + tcqEscape(option.text) + '</option>';
	});
	return '<div class="form-group col-md-6"><label class="mb-1" for="' + id + '">' + label + ' <span class="text-danger">*</span></label>'
		+ '<select id="' + id + '" class="form-control"' + (change ? ' onchange="' + change + '"' : '') + '>' + html + '</select></div>';
}

/** The box in which a person is searched, and then the one who was chosen. */
function tcqPersonHtml(kind, label) {
	return '<div class="form-group col-md-6" style="position:relative" id="tcq' + kind + 'Box"><label class="mb-1" for="tcq' + kind + 'Search">' + label + '</label>'
		+ '<input type="text" id="tcq' + kind + 'Search" class="form-control" autocomplete="off" maxlength="100" placeholder="Type 2 or more letters" oninput="tcqSearchTyped(\'' + kind + '\')">'
		+ '<div id="tcq' + kind + 'Found" class="list-group shadow-sm" style="display:none;position:absolute;z-index:5;left:5px;right:5px;max-height:240px;overflow-y:auto"></div>'
		+ '<div id="tcq' + kind + 'Chosen" class="border rounded p-2" style="display:none;background:#f8f9fa"></div>'
		+ '<small class="text-muted d-block" id="tcq' + kind + 'Note"></small></div>';
}

function tcqRecordHtml(options, form) {
	return '<form onsubmit="return false;" autocomplete="off">'
		+ (form.ticketKey ? '<div class="alert alert-info py-2">From chat ticket <strong>' + tcqEscape(form.ticketNo || form.ticketKey) + '</strong></div>' : '')
		+ '<div class="form-row">'
			+ tcqSelectHtml('tcqRaisedBy', 'Raised by', options.raisedBy, form.raisedBy)
			+ tcqSelectHtml('tcqChannel', 'Channel', options.channels, form.channel)
		+ '</div><div class="form-row">'
			+ tcqPersonHtml('Student', 'Student')
			+ tcqPersonHtml('Teacher', 'Teacher <span class="text-danger">*</span>')
		+ '</div><div class="form-row">'
			+ tcqSelectHtml('tcqAbout', 'About', options.about, '')
			+ tcqSelectHtml('tcqLinkType', 'What is it about', options.links, 'GENERAL', 'tcqLoadLinks()')
		+ '</div>'
		+ '<div class="form-group" id="tcqLinkBox" style="display:none"><label class="mb-1" for="tcqLink">Which one <span class="text-danger">*</span></label>'
			+ '<select id="tcqLink" class="form-control" onchange="tcqLinkChanged()"></select><small class="text-muted" id="tcqLinkNote"></small>'
			+ '<input type="text" id="tcqLinkText" class="form-control mt-1" maxlength="200" style="display:none" aria-label="Title of the assignment" placeholder="Title of the assignment"></div>'
		+ '<div class="form-group"><label class="mb-1" for="tcqSummary">What happened <span class="text-danger">*</span></label>'
			+ '<textarea id="tcqSummary" class="form-control" rows="4" maxlength="2000"></textarea></div>'
		+ '<div class="form-group"><label class="mb-1" for="tcqEvidence">Evidence</label>'
			+ '<input type="text" id="tcqEvidence" class="form-control" maxlength="500" placeholder="A link or a short note"></div>'
		+ '<div class="form-group"><label class="mb-1" for="tcqFile">Evidence file</label>'
			+ '<input type="file" id="tcqFile" class="form-control-file" accept=".pdf,.jpg,.jpeg,.png" onchange="tcqUpload(this)">'
			+ '<small class="text-muted" id="tcqFileNote">PDF, JPEG or PNG, at most 5 MB</small></div>'
		+ '<p class="text-muted">No points are taken yet. That is decided in the next step, within 7 days.</p>'
		+ '<div class="d-flex justify-content-end border-top pt-3"><button type="button" class="btn btn-secondary mr-2" onclick="tcqClose()">Cancel</button>'
			+ '<button type="button" class="btn btn-primary" id="tcqSaveBtn" onclick="tcqRecord()">Record complaint</button></div></form>';
}

function tcqLineHtml(label, value) {
	return value ? '<dt class="col-sm-4">' + label + '</dt><dd class="col-sm-8" style="white-space:pre-wrap;overflow-wrap:anywhere">' + tcqEscape(value) + '</dd>' : '';
}

/** One complaint, and the decision: what it was, or the form for it. */
function tcqViewHtml(data, options) {
	var c = data.complaint;
	var evidence = /^https?:\/\//i.test(c.evidenceUrl) ? '<dt class="col-sm-4">Evidence file</dt><dd class="col-sm-8"><a href="' + tcqEscape(c.evidenceUrl) + '" target="_blank" rel="noopener">Open</a></dd>' : '';
	return '<dl class="row mb-2">' + tcqLineHtml('Teacher', c.teacher) + tcqLineHtml('Raised by', c.raisedBy) + tcqLineHtml('Student', c.student)
			+ tcqLineHtml('Channel', c.channel + (c.ticketNo ? ', ' + c.ticketNo : '')) + tcqLineHtml('About', c.about) + tcqLineHtml('Linked to', c.link)
			+ tcqLineHtml('What happened', c.summary) + tcqLineHtml('Evidence', c.evidenceText) + evidence + tcqLineHtml('Recorded', c.recordedAt + ', ' + c.recordedBy)
			+ (c.outcome ? '' : tcqLineHtml('Decide until', c.due + (c.overdue ? ' (overdue)' : ''))) + '</dl>'
		+ (c.outcome
			? '<div class="border rounded p-3"><h6>Decision: ' + tcqBadge(c) + '</h6><dl class="row mb-0">' + tcqLineHtml('Points', c.points) + tcqLineHtml('Reason', c.note)
				+ tcqLineHtml('Decided', c.decidedAt + ', ' + c.decidedBy) + '</dl></div>' + tcqPostedHtml(data)
			: data.cannotDecide ? '<div class="alert alert-warning">' + tcqEscape(data.cannotDecide) + '</div>' : tcqDecideHtml(data, options));
}

function tcqRadioHtml(name, value, label, hint, checked) {
	return '<div class="custom-control custom-radio"><input type="radio" class="custom-control-input" name="' + name + '" id="' + name + value + '" value="' + value + '"'
		+ (checked ? ' checked' : '') + ' onchange="tcqDecisionChanged()"><label class="custom-control-label" for="' + name + value + '">' + tcqEscape(label)
		+ (hint ? ' <small class="text-muted">' + tcqEscape(hint) + '</small>' : '') + '</label></div>';
}

function tcqDecideHtml(data, options) {
	var outcomes = '';
	$.each(options.outcomes || [], function (i, option) { outcomes += tcqRadioHtml('tcqOutcome', option.code, option.text, '', false); });
	// Points were taken for this class, so the complaint takes none. What happens to them is decided here.
	var taken = (data.taken || []).map(function (row) {
		return '<fieldset class="form-group border rounded p-2"><legend class="w-auto px-1 mb-0" style="font-size:14px">' + tcqEscape(tcqSigned(row.points) + ' on ' + row.date + ': ' + row.activity) + '</legend>'
			+ (row.remark ? '<small class="text-muted d-block mb-1">' + tcqEscape(row.remark) + '</small>' : '') + tcqPointsChoiceHtml('tcqTaken' + Number(row.id), row.points, true) + '</fieldset>';
	}).join('');
	return '<form class="border rounded p-3" onsubmit="return false;"><h6>Decision</h6>'
		+ '<fieldset class="form-group mb-2"><legend class="sr-only">Decision</legend>' + outcomes + '</fieldset>'
		+ (taken ? '<p class="mb-1">Points were taken for this class already, so the complaint itself takes none. What happens to them?</p>' + taken
			: '<fieldset class="form-group" id="tcqCountedBox" style="display:none"><legend style="font-size:14px">Does the points program take points for the same thing already?</legend>'
			+ tcqRadioHtml('tcqCounted', 'Y', 'Yes', 'such as a late start, a no-show, leave without notice or overdue grading. No points for the complaint.', data.likelyCounted)
			+ tcqRadioHtml('tcqCounted', 'N', 'No', 'such as behaviour. Upheld takes 30 points and partly upheld 15, unless the settings of the program say otherwise.', false)
			+ '<small class="text-muted">Late starts and no-shows of a month are counted from the 5th of the next month on. Say Yes for them also before that day.</small></fieldset>')
		+ '<div class="form-group"><label class="mb-1" for="tcqNote">Reason <span class="text-danger">*</span></label>'
			+ '<textarea id="tcqNote" class="form-control" rows="3" maxlength="2000"></textarea>'
			+ '<small class="text-muted">When points are taken or changed, the teacher reads this with them, in the daily activity and in the monthly statement. Please name no student and no family. Your name is not shown.</small></div>'
		+ '<p class="text-muted">A decision cannot be changed afterwards. Points taken for the complaint can be given back or adjusted here.</p>'
		+ '<div class="text-right"><button type="button" class="btn btn-primary" id="tcqDecideBtn" onclick="tcqDecide(' + Number(data.complaint.id) + ')">Close the complaint</button></div></form>';
}
