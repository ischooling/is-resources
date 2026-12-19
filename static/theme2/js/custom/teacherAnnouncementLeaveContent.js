/*
 * Teacher page "Announcements & Leave" (65_2_0) - the HTML only.
 * The behaviour (API calls, buttons) is in teacherAnnouncementLeave.js.
 * Page link: teacher-announcements-leave (pageConfig.js + adminController.js contentHandlers).
 * Every function that builds HTML starts with "ta" and returns a string; texts from the server go through taEscape.
 */

/** Opens the page: draws the frame, then teacherAnnouncementLeave.js loads the data (taInit). */
function getTeacherAnnouncementLeaveContent(title, roleAndModule) {
	$('#dashboardContentInHTML').html(taPageHtml(title) + taFormPanelHtml() + taLeavePanelHtml() + taUsersModalHtml() + taViewModalHtml()
		+ taLeaveViewModalHtml() + taConfirmModalHtml());
	taInit();
}

/** Title, buttons, "How it works", filters and the list table. */
function taPageHtml(title) {
	return ''
	+ '<div class="app-page-title mb-3 py-2">'
		+ '<div class="page-title-wrapper">'
			+ '<div class="page-title-heading">'
				+ '<div class="page-title-icon"><i class="pe-7s-speaker text-primary"></i></div>'
				+ '<div>' + taEscape(title) + '</div>'
			+ '</div>'
			+ '<div class="page-title-actions">'
				+ '<button type="button" id="taNewAnnouncementBtn" class="btn btn-primary btn-sm mr-2" style="display:none" onclick="taOpenForm()">'
					+ '<i class="fa fa-plus mr-1"></i>New announcement</button>'
				+ '<button type="button" id="taApplyLeaveBtn" class="btn btn-outline-primary btn-sm" style="display:none" onclick="taOpenLeaveForm()">'
					+ '<i class="fa fa-calendar mr-1"></i>Apply for leave</button>'
			+ '</div>'
		+ '</div>'
	+ '</div>'
	+ '<div class="alert alert-info py-2" style="font-size:13px">'
		+ '<strong>How it works</strong> Announcements are posted to dashboards right away; the email goes out when you click '
		+ '<em>Send mail</em>. Leave goes to admin; on approval your classes are handled, your availability is blocked and the '
		+ 'students of the changed classes (and their parents) get an announcement from you.'
	+ '</div>'
	+ '<div class="main-card mb-3 card"><div class="card-body">'
		+ taFiltersHtml()
		+ '<div class="table-responsive mt-3" id="taListWrap">'
			+ '<table class="table table-bordered table-hover mb-0" id="taListTable" style="font-size:13px">'
				+ '<thead><tr>'
					+ '<th>Date</th><th>Type</th><th>Subject</th><th>Sent to</th><th>Grade / Batch | Students</th>'
					+ '<th>Status</th><th>Sent | Seen | Ack.</th><th>Important</th><th>Actions</th>'
				+ '</tr></thead>'
				+ '<tbody><tr><td colspan="9" class="text-center">Loading...</td></tr></tbody>'
			+ '</table>'
		+ '</div>'
	+ '</div></div>';
}

/** Chips All / General / Leave / Pending approval, period, search. */
function taFiltersHtml() {
	return ''
	+ '<div class="mb-2" id="taChips">'
		+ taChipHtml('ALL', 'All') + taChipHtml('GENERAL', 'General') + taChipHtml('LEAVE', 'Leave') + taChipHtml('PENDING', 'Pending approval')
	+ '</div>'
	+ '<div class="form-row align-items-end">'
		+ '<div class="col-md-2 mb-2"><label class="mb-1">Period</label>'
			+ '<select id="taPeriod" class="form-control form-control-sm" onchange="taPeriodChanged()">'
				+ '<option value="ALL">All dates</option><option value="TODAY">Today</option>'
				+ '<option value="WEEK">This week</option><option value="MONTH">This month</option>'
				+ '<option value="CUSTOM">Custom</option>'
			+ '</select></div>'
		+ '<div class="col-md-2 mb-2 ta-custom-dates" style="display:none"><label class="mb-1">Start date</label>'
			+ '<input type="text" id="taFrom" class="form-control form-control-sm ta-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
		+ '<div class="col-md-2 mb-2 ta-custom-dates" style="display:none"><label class="mb-1">End date</label>'
			+ '<input type="text" id="taTo" class="form-control form-control-sm ta-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
		+ '<div class="col-md-3 mb-2"><label class="mb-1">Search</label>'
			+ '<input type="text" id="taSearch" class="form-control form-control-sm" placeholder="Subject, grade, batch or student"></div>'
		+ '<div class="col-md-3 mb-2">'
			+ '<button type="button" class="btn btn-primary btn-sm mr-2" onclick="taLoadList()">Search</button>'
			+ '<button type="button" class="btn btn-secondary btn-sm" onclick="taResetFilters()">Reset</button>'
		+ '</div>'
	+ '</div>';
}

function taChipHtml(value, label) {
	return '<button type="button" class="btn btn-sm btn-outline-primary mr-2 mb-1 ta-chip" data-chip="' + value + '" onclick="taChooseChip(\'' + value + '\')">'
		+ label + ' <span class="badge badge-light ta-chip-count" id="taChipCount' + value + '">0</span></button>';
}

/** One row of the list: a leave request (kind LEAVE) or a General announcement. */
function taRowHtml(row) {
	if (row.kind == 'LEAVE') {
		return taLeaveRowHtml(row);
	}
	var status = '<span class="badge ' + (row.active ? 'badge-success' : 'badge-secondary') + '">' + taEscape(row.status) + '</span>'
		+ '<br><small>' + (row.mailSent ? 'Mail sent' : 'Mail not sent') + '</small>'
		+ (row.marquee ? '<br><span class="badge badge-warning">Marquee</span>' : '');
	var counts = '<a href="javascript:void(0)" onclick="taUsers(' + row.id + ',\'SENT\')">' + row.sent + '</a> | '
		+ '<a href="javascript:void(0)" onclick="taUsers(' + row.id + ',\'SEEN\')">' + row.seen + '</a> | '
		+ '<a href="javascript:void(0)" onclick="taUsers(' + row.id + ',\'ACK\')">' + row.acked + '</a>';
	return '<tr>'
		+ '<td style="white-space:nowrap">' + taEscape(row.date) + '<br><small>' + taEscape(row.time) + '</small></td>'
		+ '<td>' + taEscape(row.type) + '</td>'
		+ '<td>' + taEscape(row.subject) + '</td>'
		+ '<td>' + taEscape(row.sentTo) + '</td>'
		+ '<td>' + taEscape(row.gradeBatchStudents) + '</td>'
		+ '<td>' + status + '</td>'
		+ '<td style="white-space:nowrap">' + counts + '</td>'
		+ '<td>' + (row.important ? 'Yes' : 'No') + '</td>'
		+ '<td>' + taRowMenuHtml(row) + '</td>'
		+ '</tr>';
}

/** Row menu of a General announcement. */
function taRowMenuHtml(row) {
	var html = '<div class="btn-group">'
		+ '<button type="button" class="btn btn-primary btn-sm dropdown-toggle" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false" title="Action">'
		+ '<i class="fa fa-ellipsis-v"></i></button>'
		+ '<div class="dropdown-menu dropdown-menu-right">'
		+ '<a href="javascript:void(0)" class="dropdown-item" onclick="taView(' + row.id + ')"><i class="fa fa-eye mr-2"></i>View</a>';
	if (row.active) {
		html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taChangeStatus(' + row.id + ',\'N\')"><i class="fa fa-circle inactive mr-2"></i>Inactivate announcement</a>';
	} else {
		html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taChangeStatus(' + row.id + ',\'Y\')"><i class="fa fa-circle active mr-2"></i>Activate announcement</a>';
	}
	html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taUsers(' + row.id + ',\'SENT\')"><i class="fa fa-users mr-2"></i>View acknowledgement</a>';
	if (row.active) {
		html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taSendMail(' + row.id + ',' + (row.mailSent ? 'true' : 'false') + ')">'
			+ '<i class="fa fa-envelope mr-2"></i>' + (row.mailSent ? 'Send mail again' : 'Send mail') + '</a>';
	}
	if (row.marquee) {
		html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taChangeMarquee(' + row.id + ',\'N\')"><i class="fa fa-stop mr-2"></i>Stop marquee</a>';
	} else if (row.active) {
		html += '<a href="javascript:void(0)" class="dropdown-item" onclick="taChangeMarquee(' + row.id + ',\'Y\')"><i class="fa fa-play mr-2"></i>Start marquee</a>';
	}
	return html + '</div></div>';
}

/* ================================================================== */
/* Leave request (phase 3)                                             */
/* ================================================================== */

/** One leave request in the list. It has no audience and no counts, so those cells show a dash. */
function taLeaveRowHtml(row) {
	var badge = { PENDING: 'badge-warning', PROCESSING: 'badge-info', APPROVED: 'badge-success', APPROVED_WITH_CHANGES: 'badge-success',
		REJECTED: 'badge-danger', AUTO_REJECTED: 'badge-danger', WITHDRAWN: 'badge-secondary' }[row.statusCode] || 'badge-secondary';
	var menu = '<div class="btn-group">'
		+ '<button type="button" class="btn btn-primary btn-sm dropdown-toggle" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false" title="Action">'
		+ '<i class="fa fa-ellipsis-v"></i></button>'
		+ '<div class="dropdown-menu dropdown-menu-right">'
		+ '<a href="javascript:void(0)" class="dropdown-item" onclick="taLeaveView(' + row.id + ')"><i class="fa fa-eye mr-2"></i>View</a>'
		+ (row.pending ? '<a href="javascript:void(0)" class="dropdown-item" onclick="taLeaveWithdraw(' + row.id + ')"><i class="fa fa-undo mr-2"></i>Withdraw</a>' : '')
		+ '</div></div>';
	return '<tr>'
		+ '<td style="white-space:nowrap">' + taEscape(row.date) + '<br><small>' + taEscape(row.time) + '</small></td>'
		+ '<td>' + taEscape(row.type) + '</td>'
		+ '<td>' + taEscape(row.subject) + '<br><small class="text-muted">' + taEscape(row.ref) + '</small></td>'
		+ '<td>School Administration</td>'
		+ '<td>&ndash;</td>'
		+ '<td><span class="badge ' + badge + '">' + taEscape(row.status) + '</span></td>'
		+ '<td>&ndash;</td>'
		+ '<td>' + (row.important ? 'Yes' : 'No') + '</td>'
		+ '<td>' + menu + '</td>'
		+ '</tr>';
}

/** Right-side panel with the Apply for leave form. */
function taLeavePanelHtml() {
	return ''
	+ '<div id="tlPanelBackdrop" onclick="taCloseLeaveForm()" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.35);z-index:1040"></div>'
	+ '<div id="tlPanel" style="display:none;position:fixed;top:0;right:0;width:720px;max-width:100%;height:100%;background:#fff;z-index:1045;box-shadow:-4px 0 16px rgba(0,0,0,.2);overflow-y:auto">'
		+ '<div class="d-flex justify-content-between align-items-center p-3 border-bottom">'
			+ '<h5 class="mb-0">Apply for leave</h5>'
			+ '<button type="button" class="close" onclick="taCloseLeaveForm()" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
		+ '</div>'
		+ '<form id="tlForm" class="p-3" onsubmit="return false;">'
			+ '<div class="form-row">'
				+ '<div class="form-group col-md-6 mb-1"><label>Leave from <span class="text-danger">*</span> <small class="text-muted" id="tlZoneText"></small></label>'
					+ '<input type="text" id="tlFrom" class="form-control tl-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
				+ '<div class="form-group col-md-6 mb-1"><label>Leave to <span class="text-danger">*</span></label>'
					+ '<input type="text" id="tlTo" class="form-control tl-date" placeholder="yyyy-mm-dd" autocomplete="off"></div>'
			+ '</div>'
			+ '<small class="text-muted d-block mb-2" id="tlEarliestText"></small>'
			+ '<div class="text-danger mb-2" id="tlDateError" style="display:none;font-size:13px"></div>'
			+ '<div class="form-group"><label>Reason <span class="text-danger">*</span></label>'
				+ '<textarea id="tlReason" class="form-control" rows="3" maxlength="1000"></textarea>'
				+ '<small class="text-muted">Only School Administration sees the reason.</small></div>'
			+ '<div class="form-group"><label class="mb-0">Classes on these dates <span id="tlClassFound"></span></label>'
				+ '<small class="text-muted d-block mb-1">Untick any class you will still take &middot; these classes are blocked while the request is pending</small>'
				// new-theme-style.css floats every .table-responsive left; then the next .form-group (position: relative) lies over
				// this table and its ticks / selects cannot be clicked. float:none keeps the table inside its own .form-group.
				+ '<div class="table-responsive" style="float:none"><table class="table table-bordered table-sm mb-1" style="font-size:13px">'
					+ '<thead><tr><th>Cancel</th><th>Date &amp; time (your timezone)</th><th>Class</th><th>Type</th><th>Student / batch</th></tr></thead>'
					+ '<tbody id="tlClasses"></tbody>'
				+ '</table></div>'
				+ '<small id="tlClassCount" class="text-muted"></small></div>'
			+ '<div class="form-group form-check">'
				+ '<input type="checkbox" class="form-check-input" id="tlImportant">'
				+ '<label class="form-check-label" for="tlImportant">Mark as important &mdash; when approved, the leave announcement shows a pop-up on student / parent dashboards</label></div>'
			+ '<div class="d-flex justify-content-end border-top pt-3">'
				+ '<button type="button" class="btn btn-secondary mr-2" onclick="taResetLeaveForm()">Reset</button>'
				+ '<button type="button" class="btn btn-primary" id="tlSubmitBtn" onclick="taLeaveSubmit()" disabled>Submit leave request</button>'
			+ '</div>'
		+ '</form>'
	+ '</div>';
}

/** One class of the leave form. MYC / Activity has no tick: admin handles it (info row). */
function taLeaveClassRowHtml(leaveClass) {
	var tick = leaveClass.canUntick
		? '<input type="checkbox" class="tl-tick" value="' + taEscape(leaveClass.key) + '" checked onchange="taLeaveCountChanged()">'
		: '<small class="text-muted">Info</small>';
	return '<tr>'
		+ '<td class="text-center">' + tick + '</td>'
		+ '<td style="white-space:nowrap">' + taEscape(leaveClass.day) + '<br><small>' + taEscape(leaveClass.time) + '</small></td>'
		+ '<td>' + taEscape(leaveClass.className) + '</td>'
		+ '<td>' + taEscape(leaveClass.typeLabel) + '</td>'
		+ '<td>' + taEscape(leaveClass.who) + '</td>'
		+ '</tr>';
}

/** The leave View panel (one modal; the body is drawn by taLeaveViewHtml). */
function taLeaveViewModalHtml() {
	return ''
	+ '<div class="modal fade" id="tlViewModal" tabindex="-1" role="dialog" aria-hidden="true">'
		+ '<div class="modal-dialog modal-lg" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Leave request</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body" id="tlViewBody"></div>'
		+ '</div></div>'
	+ '</div>';
}

/** Body of the leave View panel: dates, status, reason, classes with the teacher's ticks, timeline. */
function taLeaveViewHtml(l) {
	// Phase 4: once approved, each class has a result (what admin did with it).
	var withResult = (l.classes || []).some(function (c) { return !!c.result; });
	var classes = '';
	$.each(l.classes || [], function (i, c) {
		classes += '<tr><td>' + taEscape(c.tickText) + '</td>'
			+ '<td style="white-space:nowrap">' + taEscape(c.day) + '<br><small>' + taEscape(c.time) + '</small></td>'
			+ '<td>' + taEscape(c.className) + '</td><td>' + taEscape(c.typeLabel) + '</td><td>' + taEscape(c.who) + '</td>'
			+ (withResult ? '<td>' + taEscape(c.result) + '</td>' : '') + '</tr>';
	});
	var timeline = '';
	$.each(l.timeline || [], function (i, item) {
		timeline += '<li><small class="text-muted">' + taEscape(item.at) + ' &middot; ' + taEscape(item.by) + '</small> &mdash; '
			+ '<strong>' + taEscape(item.action) + '</strong> ' + taEscape(item.detail) + '</li>';
	});
	return ''
	+ '<p><span class="badge badge-primary">Leave</span> <span class="badge badge-secondary">' + taEscape(l.statusLabel) + '</span> '
		+ (l.important ? '<span class="badge badge-danger">Important</span>' : '') + '</p>'
	+ '<h5>' + taEscape(l.ref) + ' &middot; ' + taEscape(l.datesText) + '</h5>'
	+ '<p class="mb-1"><strong>Dates:</strong> ' + taEscape(l.fromText) + ' &ndash; ' + taEscape(l.toText) + ' (' + taEscape(l.days) + ', '
		+ taEscape(l.timezone) + ')</p>'
	+ (l.approvedText ? '<p class="mb-1"><strong>Approved dates:</strong> ' + taEscape(l.approvedText) + '</p>' : '')
	+ '<p class="mb-1"><strong>' + (l.addedByAdmin ? 'Recorded:' : 'Submitted:') + '</strong> ' + taEscape(l.submittedAt) + '</p>'
	// Phase 5: leave added by School Administration on the teacher's behalf (no reason shown: it is admin's own note).
	+ (l.addedByAdmin ? '<p class="mb-1"><strong>Added by School Administration</strong>'
		+ (l.informedText ? ' &middot; informed by ' + taEscape(l.informedText) : '') + '</p>'
		: '<p class="mb-1"><strong>Reason:</strong></p><div class="border rounded p-2 mb-2" style="white-space:pre-wrap">' + taEscape(l.reason) + '</div>')
	+ (l.noteToTeacher ? '<p class="mb-1"><strong>Note from School Administration:</strong> ' + taEscape(l.noteToTeacher) + '</p>' : '')
	+ '<h6 class="mt-3">Classes on these dates</h6>'
	+ '<div class="table-responsive"><table class="table table-bordered table-sm" style="font-size:13px">'
		+ '<thead><tr><th>' + (l.addedByAdmin ? 'Admin&#39;s choice' : 'Your choice') + '</th><th>Date &amp; time</th><th>Class</th><th>Type</th><th>Student / batch</th>'
			+ (withResult ? '<th>Result</th>' : '') + '</tr></thead>'
		+ '<tbody>' + (classes || '<tr><td colspan="6" class="text-center">No classes on these dates.</td></tr>') + '</tbody>'
	+ '</table></div>'
	+ '<h6 class="mt-3">Timeline</h6><ul class="pl-3">' + timeline + '</ul>'
	+ (l.canWithdraw ? '<div class="text-right"><button type="button" class="btn btn-outline-danger btn-sm" onclick="taLeaveWithdraw(' + l.id + ')">Withdraw</button></div>' : '');
}

/** Right-side panel with the New announcement form. */
function taFormPanelHtml() {
	return ''
	+ '<div id="taPanelBackdrop" onclick="taCloseForm()" style="display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.35);z-index:1040"></div>'
	+ '<div id="taPanel" style="display:none;position:fixed;top:0;right:0;width:560px;max-width:100%;height:100%;background:#fff;z-index:1045;box-shadow:-4px 0 16px rgba(0,0,0,.2);overflow-y:auto">'
		+ '<div class="d-flex justify-content-between align-items-center p-3 border-bottom">'
			+ '<h5 class="mb-0">New announcement</h5>'
			+ '<button type="button" class="close" onclick="taCloseForm()" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
		+ '</div>'
		+ '<form id="taForm" class="p-3" onsubmit="return false;">'
			+ '<div class="form-group"><label>Announcement for <span class="text-danger">*</span></label><div>'
				+ taRadioHtml('STUDENTS_PARENTS', 'Students &amp; Parents', true)
				+ taRadioHtml('STUDENTS', 'Students only', false)
				+ taRadioHtml('PARENTS', 'Parents only', false)
			+ '</div></div>'
			+ '<div class="form-group"><label>Grade</label>'
				+ '<select id="taGrades" class="form-control" multiple="multiple" style="width:100%"></select></div>'
			+ '<div class="form-group"><label>Learning program</label>'
				+ '<select id="taProgram" class="form-control"></select></div>'
			+ '<div class="form-group" id="taBatchGroup"><label>Batch</label>'
				+ '<select id="taBatches" class="form-control" multiple="multiple" style="width:100%"></select></div>'
			+ '<div class="form-group"><label id="taStudentsLabel">Students / Parents</label>'
				+ '<select id="taStudents" class="form-control" multiple="multiple" style="width:100%"></select>'
				+ '<small class="text-muted" id="taStudentsHint">Leave empty for all.</small></div>'
			+ '<div class="form-group"><label>Subject (character limit is 100) <span class="text-danger">*</span></label>'
				+ '<input type="text" id="taSubject" class="form-control" maxlength="100"></div>'
			+ '<div class="form-group"><label>Announcement text (character limit is 500) <span class="text-danger">*</span></label>'
				+ taEditorHtml()
				+ '<small class="text-muted"><span id="taTextCount">0</span> / 500</small></div>'
			+ '<div class="form-group"><label>Attachment (pdf, JPEG, PNG &middot; max 5 MB)</label>'
				+ '<input type="file" id="taFile" class="form-control-file" accept=".pdf,.jpg,.jpeg,.png" onchange="taUpload(this)">'
				+ '<div id="taFileInfo" class="mt-1" style="font-size:13px"></div></div>'
			+ '<div class="form-group form-check">'
				+ '<input type="checkbox" class="form-check-input" id="taImportant">'
				+ '<label class="form-check-label" for="taImportant">Mark as important &mdash; shows a pop-up on student / parent dashboards</label></div>'
			+ '<div class="d-flex justify-content-end border-top pt-3">'
				+ '<button type="button" class="btn btn-secondary mr-2" onclick="taResetForm()">Reset</button>'
				+ '<button type="button" class="btn btn-primary" id="taPostBtn" onclick="taSubmit()">Post announcement</button>'
			+ '</div>'
		+ '</form>'
	+ '</div>';
}

function taRadioHtml(value, label, checked) {
	return '<div class="form-check form-check-inline">'
		+ '<input class="form-check-input" type="radio" name="taAnnounceFor" id="taFor' + value + '" value="' + value + '"' + (checked ? ' checked' : '') + ' onchange="taAudienceChanged()">'
		+ '<label class="form-check-label" for="taFor' + value + '">' + label + '</label></div>';
}

/** A small rich-text box: Bold, Italic, Underline, bullet list, numbered list, link. */
function taEditorHtml() {
	var button = function (command, icon, title) {
		return '<button type="button" class="btn btn-light btn-sm mr-1" title="' + title + '" onmousedown="event.preventDefault()" onclick="taFormat(\'' + command + '\')">'
			+ '<i class="fa ' + icon + '"></i></button>';
	};
	return '<div class="border rounded">'
		+ '<div class="border-bottom p-1 bg-light">'
			+ button('bold', 'fa-bold', 'Bold') + button('italic', 'fa-italic', 'Italic') + button('underline', 'fa-underline', 'Underline')
			+ button('insertUnorderedList', 'fa-list-ul', 'List') + button('insertOrderedList', 'fa-list-ol', 'Numbered list')
			+ button('createLink', 'fa-link', 'Link')
		+ '</div>'
		+ '<div id="taText" contenteditable="true" class="p-2" style="min-height:120px;outline:none" oninput="taTextChanged()"></div>'
	+ '</div>';
}

/** User list (from the counts or View acknowledgement): Students and Parents tables. */
function taUsersModalHtml() {
	return ''
	+ '<div class="modal fade" id="taUsersModal" tabindex="-1" role="dialog" aria-hidden="true">'
		+ '<div class="modal-dialog modal-lg" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title" id="taUsersTitle">Acknowledgement</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body">'
				+ '<div class="mb-2" id="taUsersShow">'
					+ '<button type="button" class="btn btn-sm btn-outline-primary mr-2" data-show="SENT" onclick="taUsersShow(\'SENT\')">Sent</button>'
					+ '<button type="button" class="btn btn-sm btn-outline-primary mr-2" data-show="SEEN" onclick="taUsersShow(\'SEEN\')">Seen</button>'
					+ '<button type="button" class="btn btn-sm btn-outline-primary" data-show="ACK" onclick="taUsersShow(\'ACK\')">Acknowledged</button>'
				+ '</div>'
				+ '<h6>Students</h6><div class="table-responsive"><table class="table table-bordered table-sm" style="font-size:13px">'
					+ '<thead><tr><th>S.No</th><th>Reply By</th><th>Seen</th><th>Seen Time</th><th>Acknowledgement</th><th>Acknowledge Date &amp; Time</th></tr></thead>'
					+ '<tbody id="taUsersStudents"></tbody></table></div>'
				+ '<h6>Parents</h6><div class="table-responsive"><table class="table table-bordered table-sm" style="font-size:13px">'
					+ '<thead><tr><th>S.No</th><th>Reply By</th><th>Parent of</th><th>Seen</th><th>Seen Time</th><th>Acknowledgement</th><th>Acknowledge Date &amp; Time</th></tr></thead>'
					+ '<tbody id="taUsersParents"></tbody></table></div>'
			+ '</div>'
		+ '</div></div>'
	+ '</div>';
}

/** View panel: Teacher view and Student / Parent view tabs. */
function taViewModalHtml() {
	return ''
	+ '<div class="modal fade" id="taViewModal" tabindex="-1" role="dialog" aria-hidden="true">'
		+ '<div class="modal-dialog modal-lg" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Announcement</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body">'
				+ '<ul class="nav nav-tabs mb-3">'
					+ '<li class="nav-item"><a class="nav-link active" data-toggle="tab" href="#taViewTeacher">Teacher view</a></li>'
					+ '<li class="nav-item"><a class="nav-link" data-toggle="tab" href="#taViewFamily">Student / Parent view</a></li>'
				+ '</ul>'
				+ '<div class="tab-content">'
					+ '<div class="tab-pane fade show active" id="taViewTeacher"></div>'
					+ '<div class="tab-pane fade" id="taViewFamily"></div>'
				+ '</div>'
			+ '</div>'
		+ '</div></div>'
	+ '</div>';
}

/** Teacher view tab of the View panel. */
function taViewTeacherHtml(a) {
	var timeline = '';
	$.each(a.timeline || [], function (i, item) {
		timeline += '<li><small class="text-muted">' + taEscape(item.at) + '</small> &mdash; ' + taEscape(item.text) + '</li>';
	});
	return ''
	+ '<p><span class="badge badge-primary">' + taEscape(a.type) + '</span> '
		+ '<span class="badge ' + (a.announceStatus == 'Live' ? 'badge-success' : 'badge-secondary') + '">' + taEscape(a.announceStatus) + '</span> '
		+ (a.important ? '<span class="badge badge-danger">Important</span> ' : '')
		+ (a.marquee ? '<span class="badge badge-warning">Marquee</span>' : '') + '</p>'
	+ '<h5>' + taEscape(a.subject) + '</h5>'
	+ '<p class="mb-1"><strong>Sent to:</strong> ' + taEscape(a.sentTo) + '</p>'
	+ '<p class="mb-1"><strong>Grade / Batch | Students:</strong> ' + taEscape(a.gradeBatchStudents) + '</p>'
	+ '<p><strong>Sent | Seen | Ack.:</strong> ' + a.sent + ' | ' + a.seen + ' | ' + a.acked + '</p>'
	+ '<div class="border rounded p-2 mb-2">' + a.text + '</div>'
	+ (a.attachment ? '<p><a href="' + taEscape(a.attachment) + '" target="_blank" rel="noopener">Open the attachment</a></p>' : '')
	+ '<h6 class="mt-3">Timeline</h6><ul class="pl-3">' + timeline + '</ul>';
}

/** Student / Parent view tab: the announcement as the family sees it. */
function taViewFamilyHtml(a) {
	return ''
	+ '<div class="card"><div class="card-body">'
		+ (a.important ? '<span class="badge badge-danger mb-2">Important</span>' : '')
		+ '<h5 class="card-title">' + taEscape(a.subject) + '</h5>'
		+ '<p class="text-muted mb-2" style="font-size:13px">From ' + taEscape(a.teacherName) + ' &middot; ' + taEscape(a.postedOn) + '</p>'
		+ '<div class="mb-2">' + a.text + '</div>'
		+ (a.attachment ? '<p><a href="' + taEscape(a.attachment) + '" target="_blank" rel="noopener">Open the attachment</a></p>' : '')
		+ '<button type="button" class="btn btn-primary btn-sm" disabled>Acknowledge</button>'
	+ '</div></div>';
}

/** One question before an action that cannot be undone (Yes runs taConfirmYes). */
function taConfirmModalHtml() {
	return ''
	+ '<div class="modal fade" id="taConfirmModal" tabindex="-1" role="dialog" aria-hidden="true">'
		+ '<div class="modal-dialog" role="document"><div class="modal-content">'
			+ '<div class="modal-header"><h5 class="modal-title">Please confirm</h5>'
				+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
			+ '<div class="modal-body" id="taConfirmText"></div>'
			+ '<div class="modal-footer">'
				+ '<button type="button" class="btn btn-secondary" data-dismiss="modal">No</button>'
				+ '<button type="button" class="btn btn-primary" id="taConfirmYesBtn" onclick="taConfirmYes()">Yes</button>'
			+ '</div>'
		+ '</div></div>'
	+ '</div>';
}

/** One row of the user list tables. */
function taUserRowHtml(user, withParentOf) {
	return '<tr><td>' + user.sNo + '</td><td>' + taEscape(user.name) + '</td>'
		+ (withParentOf ? '<td>' + taEscape(user.parentOf) + '</td>' : '')
		+ '<td>' + user.seen + '</td><td>' + taEscape(user.seenAt) + '</td>'
		+ '<td>' + user.acknowledged + '</td><td>' + taEscape(user.acknowledgedAt) + '</td></tr>';
}

/** Text from the server shown as text, never as HTML (also safe inside an attribute in double quotes). */
function taEscape(value) {
	return $('<div>').text(value == null ? '' : String(value)).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
