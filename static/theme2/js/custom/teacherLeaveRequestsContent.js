/*
 * Admin page "Teacher Leave Requests" (65_2_0 phase 4; phase 5 adds "Add leave on behalf of teacher") - the HTML only.
 * The behaviour (API calls, buttons) is in teacherLeaveRequests.js.
 * Page link: teacher-leave-requests (pageConfig.js + adminController.js contentHandlers; SQL part 12).
 * Every function that builds HTML starts with "lr" and returns a string; texts from the server go through lrEscape.
 * Times on this page are Singapore time (SGT); the teacher's own zone is shown next to the leave dates.
 */

/** Opens the page: draws the frame, then teacherLeaveRequests.js loads the list (lrInit). */
function getTeacherLeaveRequestsContent(title, roleAndModule) {
	$('#dashboardContentInHTML').html(lrPageHtml(title) + lrReviewPanelHtml() + lrAddPanelHtml() + lrViewModalHtml() + lrValidationModalContent() + lrConfirmModalHtml());
	lrInit();
}

/** Title, tiles, chips, filters and the list table. */
function lrPageHtml(title) {
	return ''
	+ '<div class="app-page-title mb-3 py-2">'
		+ '<div class="page-title-wrapper">'
			+ '<div class="page-title-heading">'
				+ '<div class="page-title-icon"><i class="pe-7s-date text-primary"></i></div>'
				+ '<div>' + lrEscape(title)
					+ '<div class="page-title-subheading">Approve, change or reject leave. The affected classes are changed from here and everyone is emailed.</div>'
				+ '</div>'
			+ '</div>'
			// Phase 5: shown by lrLoadList only when the role has the ADD right on this menu.
			+ '<div class="page-title-actions"><button type="button" class="btn btn-primary" id="lrAddBtn" style="display:none" onclick="lrOpenAdd()">'
				+ '<i class="fa fa-plus mr-1"></i>Add leave on behalf of teacher</button></div>'
		+ '</div>'
	+ '</div>'
	+ '<div class="row" id="lrTiles">'
		+ lrTileHtml('PENDING', 'Pending', 'lrTilePending', 'lrTilePendingSub', 'text-warning')
		+ lrTileHtml('APPROVED', 'Approved', 'lrTileApproved', 'lrTileApprovedSub', 'text-success')
		+ lrTileHtml('REJECTED', 'Rejected', 'lrTileRejected', 'lrTileRejectedSub', 'text-danger')
		+ lrTileHtml('TODAY', 'Teachers on leave today', 'lrTileToday', 'lrTileTodaySub', 'text-primary')
	+ '</div>'
	+ '<div class="main-card mb-3 card"><div class="card-body">'
		+ lrFiltersHtml()
		+ '<div class="table-responsive mt-3">'
			+ '<table class="table table-bordered table-hover mb-0" id="lrListTable" style="font-size:13px">'
				+ '<thead><tr>'
					+ '<th>Ref</th><th>Teacher</th><th>Leave dates</th><th>Leave type</th><th>Classes affected</th><th>Reason</th>'
					+ '<th>Submitted (SGT)</th><th>Status</th><th>Decision</th><th>Action</th>'
				+ '</tr></thead>'
				+ '<tbody><tr><td colspan="9" class="text-center">Loading...</td></tr></tbody>'
			+ '</table>'
		+ '</div>'
	+ '</div></div>';
}

/** One clickable tile (it chooses the same chip). */
function lrTileHtml(chip, label, valueId, subId, colour) {
	return '<div class="col-md-3 mb-3"><div class="card main-card h-100" style="cursor:pointer" onclick="lrChooseChip(\'' + chip + '\')">'
		+ '<div class="card-body py-3">'
			+ '<div class="text-muted text-uppercase" style="font-size:12px">' + lrEscape(label) + '</div>'
			+ '<div class="' + colour + '" style="font-size:26px;font-weight:600" id="' + valueId + '">-</div>'
			+ '<small class="text-muted" id="' + subId + '"></small>'
		+ '</div></div></div>';
}

/** Chips, period, teacher search, Search and Reset. */
function lrFiltersHtml() {
	return ''
	+ '<div class="mb-2" id="lrChips">'
		+ lrChipHtml('PENDING', 'Pending') + lrChipHtml('APPROVED', 'Approved') + lrChipHtml('REJECTED', 'Rejected')
		+ lrChipHtml('TODAY', 'On leave today') + lrChipHtml('ALL', 'All')
	+ '</div>'
	+ '<div class="form-row align-items-end">'
		+ '<div class="col-md-2 mb-2"><label class="mb-1">Period (leave dates)</label>'
			+ '<select id="lrPeriod" class="form-control form-control-sm" onchange="lrPeriodChanged()">'
				+ '<option value="ALL">All dates</option><option value="TODAY">Today</option>'
				+ '<option value="WEEK">This week</option><option value="MONTH">This month</option>'
				+ '<option value="CUSTOM">Custom</option>'
			+ '</select></div>'
		+ '<div class="col-md-2 mb-2 lr-custom" style="display:none"><label class="mb-1">From</label>'
			+ '<input type="text" id="lrFrom" class="form-control form-control-sm lr-filter-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
		+ '<div class="col-md-2 mb-2 lr-custom" style="display:none"><label class="mb-1">To</label>'
			+ '<input type="text" id="lrTo" class="form-control form-control-sm lr-filter-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
		+ '<div class="col-md-3 mb-2"><label class="mb-1">Teacher</label>'
			+ '<input type="text" id="lrSearch" class="form-control form-control-sm" placeholder="Teacher name or LR-ref" '
				+ 'onkeydown="if(event.key===\'Enter\'){lrLoadList();}"></div>'
		+ '<div class="col-md-3 mb-2">'
			+ '<button type="button" class="btn btn-primary btn-sm mr-2" onclick="lrLoadList()">Search</button>'
			+ '<button type="button" class="btn btn-secondary btn-sm" onclick="lrResetFilters()">Reset</button>'
		+ '</div>'
	+ '</div>';
}

function lrChipHtml(value, label) {
	return '<button type="button" class="btn btn-sm btn-outline-primary mr-2 mb-1 lr-chip" data-chip="' + value + '" onclick="lrChooseChip(\''
		+ value + '\')">' + lrEscape(label) + '</button>';
}

/** One row of the list. Pending + the right to decide = Review; otherwise View. */
function lrRowHtml(row, canDecide) {
	var action = row.pending && canDecide
		? '<button type="button" class="btn btn-primary btn-sm" onclick="lrOpenReview(' + row.id + ')">Review</button>'
		: '<button type="button" class="btn btn-outline-primary btn-sm" onclick="lrView(' + row.id + ')">View</button>';
	return '<tr>'
		+ '<td style="white-space:nowrap">' + lrEscape(row.ref) + (row.important ? '<br><span class="badge badge-danger">Important</span>' : '') + '</td>'
		+ '<td>' + lrEscape(row.teacherName) + '</td>'
		+ '<td style="white-space:nowrap">' + lrEscape(row.datesText) + '<br><small class="text-muted">Teacher: '
			+ lrEscape(row.teacherZone) + '</small><br><small class="text-muted">' + lrEscape(row.sgtText) + '</small></td>'
		+ '<td>' + lrEscape(row.leaveTypeText || '-') + '</td>'
		+ '<td>' + lrEscape(row.classesText) + '</td>'
		+ '<td><div style="max-width:220px;max-height:60px;overflow:hidden;white-space:pre-wrap" title="' + lrEscape(row.reason) + '">'
			+ lrEscape(row.reason) + '</div></td>'
		+ '<td style="white-space:nowrap">' + lrEscape(row.submittedAt) + '</td>'
		+ '<td><span class="badge ' + lrBadge(row.status) + '">' + lrEscape(row.statusLabel) + '</span>'
			+ (row.sourceText ? '<br><span class="badge badge-dark mt-1">' + lrEscape(row.sourceText) + '</span>' : '') + '</td>'
		+ '<td><small>' + lrEscape(row.decisionText) + '</small></td>'
		+ '<td>' + action + '</td>'
		+ '</tr>';
}

/** Badge colour of a leave status. */
function lrBadge(status) {
	return { PENDING: 'badge-warning', PROCESSING: 'badge-info', APPROVED: 'badge-success', APPROVED_WITH_CHANGES: 'badge-success',
		REJECTED: 'badge-danger', AUTO_REJECTED: 'badge-danger', WITHDRAWN: 'badge-secondary' }[status] || 'badge-secondary';
}

/** The right-side Review panel (filled by lrDrawReview). */
function lrReviewPanelHtml() {
	return ''
	+ '<div id="lrPanelBackdrop" onclick="lrCloseReview()" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.35);z-index:1040"></div>'
	+ '<div id="lrPanel" style="display:none;position:fixed;top:0;right:0;width:860px;max-width:100%;height:100%;background:#fff;z-index:1045;box-shadow:-4px 0 16px rgba(0,0,0,.2);overflow-y:auto">'
		+ '<div class="d-flex justify-content-between align-items-center p-3 border-bottom">'
			+ '<div><h5 class="mb-0">Leave request review</h5><small class="text-muted" id="lrPanelSub"></small></div>'
			+ '<button type="button" class="close" onclick="lrCloseReview()" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
		+ '</div>'
		+ '<form class="p-3" style="position:relative" onsubmit="return false;">'
			+ '<div class="form-row">'
				+ '<div class="col-md-6 mb-2"><div class="border rounded p-2 h-100" style="background:#f8f9fa">'
					+ '<div class="text-muted text-uppercase" style="font-size:11px">Leave requested (teacher\'s timezone)</div>'
					+ '<div id="lrRequestedText" style="font-weight:600"></div><small class="text-muted" id="lrRequestedSgt"></small></div></div>'
				+ '<div class="col-md-6 mb-2"><div class="border rounded p-2 h-100" style="background:#f8f9fa">'
					+ '<div class="text-muted text-uppercase" style="font-size:11px">Reason (teacher)</div>'
					+ '<div id="lrReasonText" style="white-space:pre-wrap;max-height:90px;overflow:auto"></div></div></div>'
			+ '</div>'
			+ '<div class="form-group mt-2"><label class="mb-1">Decision <span class="text-danger">*</span></label>'
				+ lrDecisionRadioHtml('APPROVE', 'Approve full leave', 'All requested dates')
				+ lrDecisionRadioHtml('APPROVE_WITH_CHANGES', 'Approve with changes', 'Fewer dates within the request')
				+ lrDecisionRadioHtml('REJECT', 'Reject', 'The teacher is emailed with your note')
			+ '</div>'
			+ '<div id="lrApproveBlock">'
				+ lrLeaveTypeHtml('lrLeaveType')
				+ '<div class="form-row">'
					+ '<div class="form-group col-md-4 mb-1"><label>Approved from</label>'
						+ '<input type="text" id="lrApprovedFrom" class="form-control lr-approved-date" placeholder="yyyy-mm-dd" autocomplete="off" disabled></div>'
					+ '<div class="form-group col-md-4 mb-1"><label>Approved to</label>'
						+ '<input type="text" id="lrApprovedTo" class="form-control lr-approved-date" placeholder="yyyy-mm-dd" autocomplete="off" disabled></div>'
				+ '</div>'
				+ '<small class="text-muted d-block mb-1">Dates can only be within the requested range. For extra days the teacher applies again.</small>'
				+ '<div class="text-danger mb-2" id="lrRangeError" style="display:none;font-size:13px"></div>'
				+ '<div class="form-group"><label class="mb-0">Classes on approved dates &mdash; <span id="lrToHandle" class="lr-to-handle">0</span> to handle</label>'
					+ '<small class="text-muted d-block mb-1">Times in SGT &middot; untick a class the teacher will still take (status becomes Approved with changes)</small>'
					// new-theme-style.css floats every .table-responsive left; then the next .form-group (position: relative) lies over
					// this table and its ticks / selects cannot be clicked. float:none keeps the table inside its own .form-group.
					+ '<div class="table-responsive" style="float:none"><table class="table table-bordered table-sm mb-1" style="font-size:13px">'
						+ '<thead><tr><th>Cancel</th><th>Original class (SGT)</th><th>Type</th><th>Student / batch</th><th>Action</th><th>Teacher &middot; new date &middot; time (SGT)</th></tr></thead>'
						+ '<tbody id="lrClasses" class="lr-classes"></tbody>'
					+ '</table></div>' + lrValidateBarContent() + '</div>'
				+ '<div class="form-group"><label class="mb-1">Announcement to students / parents <small class="text-muted">(system text &middot; not editable)</small></label>'
					+ '<div class="border rounded p-2" style="background:#f8f9fa">'
						+ '<div><strong>Subject:</strong> <span id="lrAnnSubject"></span></div>'
						+ '<div class="mt-1" id="lrAnnText" style="white-space:pre-wrap"></div>'
						+ '<small class="text-muted d-block mt-1" id="lrAnnImportant"></small>'
					+ '</div></div>'
			+ '</div>'
			+ '<div class="form-group"><label>Note to teacher <span class="text-danger">*</span> <small class="text-muted">(goes in the decision email)</small></label>'
				+ '<textarea id="lrNote" class="form-control" rows="3" maxlength="2000"></textarea></div>'
			+ '<div class="alert alert-light border py-2" style="font-size:13px" id="lrWillDo"></div>'
			+ '<div class="d-flex justify-content-end border-top pt-3">'
				+ '<button type="button" class="btn btn-secondary mr-2" onclick="lrCloseReview()">Cancel</button>'
				+ '<button type="button" class="btn btn-primary" id="lrDecideBtn" onclick="lrSubmitDecision()">Approve</button>'
			+ '</div>'
		+ '</form>'
	+ '</div>';
}

/** The Leave type dropdown of the Review and the Add panel; lrFillLeaveTypes fills it. */
function lrLeaveTypeHtml(id) {
	return '<div class="form-group"><label class="mb-1" for="' + id + '">Leave type <span class="text-danger">*</span></label>'
		+ '<select id="' + id + '" class="form-control" onchange="lrLeaveTypeChanged(this)"></select>'
		+ '<small class="text-info d-block" id="' + id + 'Note"></small></div>';
}

function lrDecisionRadioHtml(value, label, hint) {
	return '<div class="custom-control custom-radio">'
		+ '<input type="radio" class="custom-control-input" name="lrDecision" id="lrDecision' + value + '" value="' + value
			+ '" onchange="lrDecisionChanged()">'
		+ '<label class="custom-control-label" for="lrDecision' + value + '"><strong>' + lrEscape(label) + '</strong> '
			+ '<small class="text-muted">' + lrEscape(hint) + '</small></label>'
		+ '</div>';
}

/** One class of the Review panel. MYC / Activity has no tick (info only). */
function lrClassRowHtml(c) {
	var tick = c.canUntick
		? '<input type="checkbox" class="lr-tick" value="' + lrEscape(c.key) + '"' + (c.ticked ? ' checked' : '') + ' onchange="lrTickClicked(this)">'
		: '<small class="text-muted">Info</small>';
	var tags = (c.teacherKeeps ? '<br><span class="badge badge-info">Teacher keeps this class</span>' : '')
		+ (c.bookedAfter ? '<br><span class="badge badge-light border">Booked after the request</span>' : '')
		+ (c.started ? '<br><span class="badge badge-warning">Started, not marked yet</span>' : '');
	return '<tr data-key="' + lrEscape(c.key) + '">'
		+ '<td class="text-center">' + tick + '</td>'
		+ '<td><strong>' + lrEscape(c.className) + '</strong><br><span style="white-space:nowrap">' + lrEscape(c.day) + '</span><br>'
			+ '<small style="white-space:nowrap">' + lrEscape(c.time) + '</small>' + tags + '</td>'
		+ '<td>' + lrEscape(c.typeLabel) + '</td>'
		+ '<td>' + lrEscape(c.who) + '</td>'
		+ '<td class="lr-action" data-action="' + lrEscape(c.actionText) + '" data-can-untick="' + (c.canUntick ? 'Y' : 'N') + '">'
			+ (c.canReschedule ? lrChoiceContent(c.key) : '')
			+ '<small class="lr-action-text"></small>'
		+ '</td>'
		+ '<td>' + (c.canReschedule ? lrMoveContent(c.key) : '') + '<span class="lr-no-move text-muted">&mdash;</span></td>'
		+ '</tr>';
}

/** Action of a group class: cancel it, or reschedule it (then lrMoveContent is filled). The choice is kept in LR.moves. */
function lrChoiceContent(key) {
	return '<select class="form-control form-control-sm lr-choice" data-key="' + lrEscape(key) + '" onchange="lrChoiceChanged(this)">'
		+ '<option value="CANCEL">Cancel class</option><option value="RESCHEDULE">Reschedule</option></select>';
}

/**
 * Reschedule of a group class, as on the batch calendar: teacher, date, start and end time (all SGT here). The date and
 * times start as the class's own (lrMove). The small text below is the answer of "Validate classes" for this class.
 */
function lrMoveContent(key) {
	var k = lrEscape(key);
	return '<div class="lr-move" data-key="' + k + '" style="display:none;min-width:230px">'
		+ '<select class="form-control form-control-sm lr-move-teacher" onchange="lrMoveChanged(this)"></select>'
		+ '<input type="text" class="form-control form-control-sm mt-1 lr-move-date" placeholder="yyyy-mm-dd" autocomplete="off" onchange="lrMoveChanged(this)">'
		+ '<div class="d-flex align-items-center mt-1">'
			+ '<input type="time" class="form-control form-control-sm lr-move-start" onchange="lrMoveChanged(this)" aria-label="Start time (SGT)">'
			+ '<span class="mx-1">&ndash;</span>'
			+ '<input type="time" class="form-control form-control-sm lr-move-end" onchange="lrMoveChanged(this)" aria-label="End time (SGT)">'
		+ '</div>'
		+ '<small class="lr-move-msg d-block" style="white-space:pre-line"></small>'
	+ '</div>';
}

/** The teacher list of a moved group class; "Loading teachers..." until the teachers are read. */
function lrTeacherOptionsContent(teachers) {
	var options = '<option value="0">' + (teachers && teachers.length ? 'Select teacher' : 'Loading teachers...') + '</option>';
	$.each(teachers || [], function (i, teacher) {
		options += '<option value="' + lrEscape(teacher.userId) + '">' + lrEscape(teacher.name) + '</option>';
	});
	return options;
}

/** "Validate classes" under the class table: shown when a ticked group class is rescheduled (lrDrawValidation). */
function lrValidateBarContent() {
	return '<div class="lr-validate-bar mt-2" style="display:none">'
		+ '<button type="button" class="btn btn-outline-primary btn-sm lr-validate-btn" onclick="lrValidateClasses()">Validate classes</button>'
		+ '<small class="lr-validate-msg ml-2"></small></div>';
}

/** The "Class Validation Details" pop-up, with the same columns as on the batch calendar (rows: lrValidationRowContent). */
function lrValidationModalContent() {
	return ''
	+ '<div class="modal fade" id="lrValidationModal" tabindex="-1" role="dialog" aria-hidden="true" style="z-index:1060">'
		+ '<div class="modal-dialog modal-xl" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Class Validation Details</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body">'
				+ '<div id="lrValidationMsg" class="mb-2" style="font-weight:600"></div>'
				+ '<div class="table-responsive" style="float:none"><table class="table table-bordered table-sm mb-0" style="font-size:13px">'
					+ '<thead><tr><th>S.No.</th><th>Class</th><th>Teacher</th><th>Teacher meeting time</th><th>Availability status</th><th>Reason</th></tr></thead>'
					+ '<tbody id="lrValidationRows"></tbody>'
				+ '</table></div>'
			+ '</div>'
			+ '<div class="modal-footer"><button type="button" class="btn btn-secondary" data-dismiss="modal">Close</button></div>'
		+ '</div></div>'
	+ '</div>';
}

/** One row of "Class Validation Details": red when not available; a time outside the availability shows its warning. */
function lrValidationRowContent(row, index) {
	return '<tr' + (row.available ? '' : ' class="table-danger"') + '>'
		+ '<td>' + (index + 1) + '</td>'
		+ '<td>' + lrEscape(row.className) + '<br><small>' + lrEscape(row.who) + '</small></td>'
		+ '<td>' + lrEscape(row.teacherName) + '</td>'
		+ '<td>' + lrEscape(row.teacherTime) + '</td>'
		+ '<td>' + lrEscape(row.availability) + '</td>'
		+ '<td style="white-space:pre-line">' + lrEscape(row.reason)
			+ (row.warning ? '\n<span class="text-danger">' + lrEscape(row.warning) + '</span>' : '') + '</td>'
		+ '</tr>';
}

/** The "On confirm, the system will" list for the chosen decision. */
function lrWillDoHtml(decision) {
	if (decision === 'REJECT') {
		return '<strong>On confirm, the system will:</strong><ul class="mb-0 pl-3">'
			+ '<li>Email the teacher your note, word for word</li>'
			+ '<li>Unblock the teacher\'s classes on these dates; no class changes and nothing is posted</li></ul>';
	}
	return '<strong>On confirm, the system will:</strong><ul class="mb-0 pl-3">'
		+ '<li>Reschedule the ticked 1:1 classes (back to the student\'s balance) and cancel the ticked Group, PTM and Custom classes, '
			+ 'with reason "Teacher leave - approved"</li>'
		+ '<li>Move each group class set to Reschedule to its new teacher, date and time (students and the teacher are emailed)</li>'
		+ '<li>Email each student and parent about their class</li>'
		+ '<li>Block new bookings of the teacher on the approved dates (an unticked class stays as it is)</li>'
		+ '<li>Email the teacher the decision with every class and its result, and unblock the classes</li>'
		+ '<li>Publish the announcement to the teacher\'s students and parents (email, and pop-up if important)</li>'
		+ '<li>Log every change on this request</li></ul>';
}

/** The View panel (one modal; the body is drawn by lrViewHtml). */
function lrViewModalHtml() {
	return ''
	+ '<div class="modal fade" id="lrViewModal" tabindex="-1" role="dialog" aria-hidden="true">'
		+ '<div class="modal-dialog modal-xl" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Leave request</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body" id="lrViewBody"></div>'
		+ '</div></div>'
	+ '</div>';
}

/** Body of the View panel: request, decision, classes with results, announcement, change log. */
function lrViewHtml(v) {
	var classes = '';
	$.each(v.classes || [], function (i, c) {
		classes += '<tr' + (c.failed ? ' class="table-danger"' : '') + '>'
			+ '<td style="white-space:nowrap">' + lrEscape(c.day) + '<br><small>' + lrEscape(c.time) + '</small></td>'
			+ '<td>' + lrEscape(c.className) + '</td><td>' + lrEscape(c.typeLabel) + '</td><td>' + lrEscape(c.who) + '</td>'
			+ '<td>' + lrEscape(c.teacherChoice) + '</td><td>' + lrEscape(c.result) + '</td></tr>';
	});
	var timeline = '';
	$.each(v.timeline || [], function (i, item) {
		timeline += '<li><small class="text-muted">' + lrEscape(item.at) + ' SGT &middot; ' + lrEscape(item.by) + '</small> &mdash; '
			+ '<strong>' + lrEscape(item.action) + '</strong> ' + lrEscape(item.detail) + '</li>';
	});
	var decision = v.decidedAt
		? '<div class="border rounded p-2 mb-2"><strong>Decision:</strong> ' + lrEscape(v.statusLabel) + ' by ' + lrEscape(v.decidedBy)
			+ ' &middot; ' + lrEscape(v.decidedAt) + ' SGT'
			+ (v.approvedDatesText ? '<br><strong>Approved dates:</strong> ' + lrEscape(v.approvedDatesText) : '')
			+ (v.noteToTeacher ? '<br><strong>Note to teacher:</strong><div style="white-space:pre-wrap">' + lrEscape(v.noteToTeacher) + '</div>' : '')
			+ '</div>'
		: '';
	var announcement = v.announcementSubject
		? '<h6 class="mt-3">Announcement ' + (v.announcementPosted ? '<span class="badge badge-success">Posted</span>' : '<span class="badge badge-secondary">Not posted</span>') + '</h6>'
			+ '<div class="border rounded p-2" style="background:#f8f9fa"><strong>' + lrEscape(v.announcementSubject) + '</strong>'
			+ '<div style="white-space:pre-wrap">' + lrEscape(v.announcementText) + '</div></div>'
		: '';
	return ''
	+ '<p><span class="badge ' + lrBadge(v.requestStatus) + '">' + lrEscape(v.statusLabel) + '</span> '
		+ (v.important ? '<span class="badge badge-danger">Important</span> ' : '')
		+ (v.sourceText ? '<span class="badge badge-dark">' + lrEscape(v.sourceText) + '</span>' : '') + '</p>'
	+ '<h5>' + lrEscape(v.ref) + ' &middot; ' + lrEscape(v.teacherName) + '</h5>'
	+ '<p class="mb-1"><strong>' + (v.sourceText ? 'Leave dates' : 'Leave requested') + ':</strong> ' + lrEscape(v.datesText)
		+ ' (teacher: ' + lrEscape(v.teacherZone) + ')<br><small class="text-muted">' + lrEscape(v.sgtText) + '</small></p>'
	+ '<p class="mb-1"><strong>' + (v.sourceText ? 'Added' : 'Submitted') + ':</strong> ' + lrEscape(v.submittedAt) + '</p>'
	+ (v.leaveTypeText ? '<p class="mb-1"><strong>Leave type:</strong> ' + lrEscape(v.leaveTypeText) + '</p>' : '')
	+ '<p class="mb-1"><strong>Reason' + (v.sourceText ? ' (admin only)' : '') + ':</strong></p>'
		+ '<div class="border rounded p-2 mb-2" style="white-space:pre-wrap">' + lrEscape(v.reason) + '</div>'
	// Phase 5: proof / reference of leave added by admin (the file opens in a new tab).
	+ (v.proofText ? '<p class="mb-1"><strong>Proof / reference:</strong> ' + lrEscape(v.proofText) + '</p>' : '')
	+ (v.proofUrl ? '<p class="mb-1"><strong>Proof file:</strong> <a href="' + lrEscape(v.proofUrl) + '" target="_blank" rel="noopener">Open</a></p>' : '')
	+ decision
	+ '<h6 class="mt-3">Classes</h6>'
	+ '<div class="table-responsive"><table class="table table-bordered table-sm" style="font-size:13px">'
		+ '<thead><tr><th>Date &amp; time (SGT)</th><th>Class</th><th>Type</th><th>Student / batch</th><th>Teacher\'s choice</th><th>Result</th></tr></thead>'
		+ '<tbody>' + (classes || '<tr><td colspan="6" class="text-center">No classes on these dates.</td></tr>') + '</tbody>'
	+ '</table></div>'
	+ (v.canRetry ? '<div class="text-right mb-2"><button type="button" class="btn btn-warning btn-sm" onclick="lrRetry(' + v.id + ')">'
		+ '<i class="fa fa-refresh mr-1"></i>Try again</button></div>' : '')
	+ announcement
	+ '<h6 class="mt-3">Change log</h6><ul class="pl-3">' + timeline + '</ul>';
}

/* ================================================================== */
/* Phase 5: Add leave on behalf of teacher (right-side panel)          */
/* ================================================================== */

/**
 * The add panel (BRD 3.4). Filled by teacherLeaveRequests.js: lrOpenAdd, lrAddSearch, lrAddLoadClasses, lrAddSubmit.
 * Its class table uses the same rows, ticks and Reschedule fields as the Review panel (lrClassRowHtml).
 */
function lrAddPanelHtml() {
	return ''
	+ '<div id="lrAddBackdrop" onclick="lrCloseAdd()" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.35);z-index:1040"></div>'
	+ '<div id="lrAddPanel" style="display:none;position:fixed;top:0;right:0;width:860px;max-width:100%;height:100%;background:#fff;z-index:1045;box-shadow:-4px 0 16px rgba(0,0,0,.2);overflow-y:auto">'
		+ '<div class="d-flex justify-content-between align-items-center p-3 border-bottom">'
			+ '<div><h5 class="mb-0">Add leave on behalf of teacher</h5><small class="text-muted">Times in the class table are SGT</small></div>'
			+ '<button type="button" class="close" onclick="lrCloseAdd()" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
		+ '</div>'
		+ '<form class="p-3" style="position:relative" onsubmit="return false;" autocomplete="off">'
			+ '<div class="alert alert-info py-2" style="font-size:13px"><strong>Leave added by admin is approved immediately</strong> &mdash; no request '
				+ 'goes to the teacher. The teacher is emailed, marked unavailable, and the announcement is sent to students and parents.</div>'
			+ '<div class="form-row">'
				+ '<div class="form-group col-md-6 mb-2" style="position:relative"><label class="mb-1">Teacher <span class="text-danger">*</span></label>'
					+ '<input type="text" id="lrAddSearch" class="form-control" placeholder="Type 2 or more letters of the name or email" oninput="lrAddSearchTyped()">'
					+ '<div id="lrAddTeacherList" class="list-group shadow-sm" style="display:none;position:absolute;z-index:5;left:5px;right:5px;max-height:240px;overflow-y:auto"></div>'
					+ '<small class="text-muted d-block" id="lrAddSearchMsg"></small>'
					+ '<div id="lrAddChosen" class="border rounded p-2 mt-1" style="display:none;background:#f8f9fa"></div></div>'
				+ '<div class="form-group col-md-6 mb-2"><label class="mb-1" for="lrAddInformed">How was this leave informed? <span class="text-danger">*</span></label>'
					+ '<select id="lrAddInformed" class="form-control"></select></div>'
			+ '</div>'
			+ lrLeaveTypeHtml('lrAddLeaveType')
			+ '<div class="form-row">'
				+ '<div class="form-group col-md-4 mb-1"><label class="mb-1">Leave from <span class="text-danger">*</span></label>'
					+ '<input type="text" id="lrAddFrom" class="form-control lr-add-date" placeholder="yyyy-mm-dd"></div>'
				+ '<div class="form-group col-md-4 mb-1"><label class="mb-1">Leave to <span class="text-danger">*</span></label>'
					+ '<input type="text" id="lrAddTo" class="form-control lr-add-date" placeholder="yyyy-mm-dd"></div>'
				+ '<div class="col-md-4 mb-1 d-flex align-items-end"><small class="text-muted" id="lrAddDatesText"></small></div>'
			+ '</div>'
			+ '<small class="text-muted d-block mb-2">The teacher\'s own days (their timezone). Today or later; no past date.</small>'
			+ '<div class="text-danger mb-2" id="lrAddError" style="display:none;font-size:13px"></div>'
			+ '<div class="form-group"><label class="mb-1">Reason <span class="text-danger">*</span> <small class="text-muted">(admin only; never emailed)</small></label>'
				+ '<textarea id="lrAddReason" class="form-control" rows="2" maxlength="2000"></textarea></div>'
			+ '<div class="form-group"><label class="mb-1">Proof / reference <small class="text-muted">(needed for medical, maternity and paternity leave)</small></label>'
				+ '<input type="text" id="lrAddProofText" class="form-control mb-1" maxlength="500" placeholder="e.g. call at 9:10 AM, ticket number">'
				+ '<input type="file" id="lrAddProofFile" class="form-control-file" accept=".pdf,.jpg,.jpeg,.png" onchange="lrAddUpload(this)">'
				+ '<small class="text-muted d-block">pdf / JPEG / PNG &middot; max 5 MB</small>'
				+ '<small class="d-block" id="lrAddProofInfo"></small></div>'
			+ '<div class="form-group"><label class="mb-0">Classes on these dates &mdash; <span class="lr-to-handle">0</span> to handle</label>'
				+ '<small class="text-muted d-block mb-1">Classes not started yet, and today\'s 1:1 / PTM / Custom classes that started but are not '
					+ 'marked yet (ticked = marked here) &middot; a class already marked stays as marked &middot; untick a class the teacher will still take</small>'
				// new-theme-style.css floats every .table-responsive left; then the next .form-group (position: relative) lies over
				// this table and its ticks / selects cannot be clicked. float:none keeps the table inside its own .form-group.
				+ '<div class="table-responsive" style="float:none"><table class="table table-bordered table-sm mb-1" style="font-size:13px">'
					+ '<thead><tr><th>Cancel</th><th>Original class (SGT)</th><th>Type</th><th>Student / batch</th><th>Action</th><th>Teacher &middot; new date &middot; time (SGT)</th></tr></thead>'
					+ '<tbody id="lrAddClasses" class="lr-classes"><tr><td colspan="6" class="text-center">Choose the teacher and the dates.</td></tr></tbody>'
				+ '</table></div>' + lrValidateBarContent() + '</div>'
			+ '<div class="form-group"><label class="mb-1">Announcement to students / parents <small class="text-muted">(system text &middot; not editable)</small></label>'
				+ '<div class="border rounded p-2" style="background:#f8f9fa">'
					+ '<div><strong>Subject:</strong> <span id="lrAddAnnSubject"></span></div>'
					+ '<div class="mt-1" id="lrAddAnnText" style="white-space:pre-wrap"></div>'
				+ '</div>'
				+ '<div class="custom-control custom-checkbox mt-1">'
					+ '<input type="checkbox" class="custom-control-input" id="lrAddImportant">'
					+ '<label class="custom-control-label" for="lrAddImportant">Mark as important &mdash; show pop-up on student / parent dashboards</label>'
				+ '</div></div>'
			+ '<div class="form-group"><label>Note to teacher <span class="text-danger">*</span> <small class="text-muted">(goes in the email to the teacher)</small></label>'
				+ '<textarea id="lrAddNote" class="form-control" rows="3" maxlength="2000"></textarea></div>'
			+ '<div class="alert alert-light border py-2" style="font-size:13px">' + lrAddWillDoHtml() + '</div>'
			+ '<div class="d-flex justify-content-end border-top pt-3">'
				+ '<button type="button" class="btn btn-secondary mr-2" onclick="lrCloseAdd()">Cancel</button>'
				+ '<button type="button" class="btn btn-primary" id="lrAddSubmitBtn" onclick="lrAddSubmit()">Add leave and reschedule classes</button>'
			+ '</div>'
		+ '</form>'
	+ '</div>';
}

/** The teacher picked in the add panel: name, mail and zone, with "Change". */
function lrAddChosenHtml(teacher) {
	return '<strong>' + lrEscape(teacher.name) + '</strong> <small class="text-muted">' + lrEscape(teacher.email) + ' &middot; '
		+ lrEscape(teacher.zone) + '</small> <a href="javascript:void(0)" class="ml-2" onclick="lrAddClearTeacher()">Change</a>';
}

/** One teacher of the search list (index into LR.add.found). */
function lrAddTeacherItemHtml(teacher, index) {
	return '<a href="javascript:void(0)" class="list-group-item list-group-item-action py-1" onclick="lrAddPickTeacher(' + index + ')">'
		+ lrEscape(teacher.name) + ' <small class="text-muted">' + lrEscape(teacher.email) + ' &middot; ' + lrEscape(teacher.zone) + '</small></a>';
}

/** The "On confirm, the system will" list of the add panel. */
function lrAddWillDoHtml() {
	return '<strong>On confirm, the system will:</strong><ul class="mb-0 pl-3">'
		+ '<li>Record an <strong>approved</strong> leave for the teacher, tagged "Added by admin &middot; [how it was informed]"</li>'
		+ '<li>Reschedule the ticked 1:1 classes and cancel the ticked Group, PTM and Custom classes with reason "Teacher leave - added by admin" '
			+ '(a started class gets the same status); a group class set to Reschedule moves to its new teacher, date and time</li>'
		+ '<li>Email each student and parent about their class</li>'
		+ '<li>Block new bookings of the teacher on these dates</li>'
		+ '<li>Email the teacher "Leave recorded on your behalf" with every class and its result</li>'
		+ '<li>Publish the announcement on the teacher\'s behalf (email, and pop-up if important)</li></ul>';
}

/** For the approve / add question: how many group classes move, and the batch calendar's availability warning. */
function lrMovesNoteContent(count) {
	if (!count) {
		return '';
	}
	return ' ' + count + (count === 1 ? ' group class moves' : ' group classes move') + ' to the new teacher, date and time.'
		+ (LR.outside ? ' <span class="text-danger">' + LR.outside + (LR.outside === 1 ? ' of them is' : ' of them are')
			+ ' not in the teacher\'s availability: a date-specific availability will be created for that date.</span>' : '');
}

/** Yes / No confirmation before approve, reject and Try again. */
function lrConfirmModalHtml() {
	return ''
	+ '<div class="modal fade" id="lrConfirmModal" tabindex="-1" role="dialog" aria-hidden="true" style="z-index:1060">'
		+ '<div class="modal-dialog" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Please confirm</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body" id="lrConfirmText"></div>'
			+ '<div class="modal-footer">'
				+ '<button type="button" class="btn btn-secondary" data-dismiss="modal">No</button>'
				+ '<button type="button" class="btn btn-primary" id="lrConfirmYesBtn" onclick="lrConfirmYes()">Yes</button>'
			+ '</div>'
		+ '</div></div>'
	+ '</div>';
}

/** Text from the server shown as text, never as HTML (also safe inside an attribute in double quotes). */
function lrEscape(value) {
	return $('<div>').text(value == null ? '' : String(value)).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
