/*
 * Admin page "Teacher Excellence" - the HTML only. The behaviour (API calls, buttons) is in teacherProgram.js.
 * Page link: teacher-excellence (pageConfig.js + adminController.js contentHandlers; 67_0_0 SQL part 13).
 * Every function starts with "tep" and returns a string; everything from the server goes through tcqEscape. The right-side panel
 * and the small helpers (tcq...) are those of the page Teacher Complaints, whose two files are loaded before these.
 */

var TEP_LEVELS = ['Blue', 'Silver', 'Gold', 'Platinum'];

/** Opens the page: draws the frame, then teacherProgram.js loads the list (tepInit). */
function getTeacherProgramContent(title) {
	$('#dashboardContentInHTML').html(tepPageHtml(title) + tcqPanelHtml());
	tepInit();
}

function tepNumber(value) {
	return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

/** With its sign, for what is added or taken. */
function tepChange(value) {
	return (value > 0 ? '+' : '') + tepNumber(value);
}

function tepMonthName(month) {
	return new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function tepLevelHtml(level) {
	var colour = { Blue: '#1f5fbf', Silver: '#5f6b7a', Gold: '#8a6100', Platinum: '#4b3f72' }[level];
	return level ? '<span class="badge" style="background:' + (colour || '#5f6b7a') + ';color:#fff">' + tcqEscape(level) + '</span>' : '<span class="badge badge-secondary">Left the school</span>';
}

function tepTableHtml(columns, body, id) {
	return '<div class="table-responsive"><table class="table table-bordered table-hover mb-0" style="font-size:13px"><thead><tr>'
		+ columns.map(function (one) { return '<th' + (one.charAt(0) === '#' ? ' class="text-right">' + one.substring(1) : '>' + one) + '</th>'; }).join('')
		+ '</tr></thead><tbody' + (id ? ' id="' + id + '"' : '') + '>' + body + '</tbody></table></div>';
}

function tepLineRow(columns, text) {
	return '<tr><td colspan="' + columns + '" class="text-center">' + tcqEscape(text) + '</td></tr>';
}

function tepPageHtml(title) {
	return ''
	+ '<div class="app-page-title mb-3 py-2"><div class="page-title-wrapper">'
		+ '<div class="page-title-heading"><div class="page-title-icon"><i class="pe-7s-medal text-primary"></i></div>'
			+ '<div>' + tcqEscape(title) + '<div class="page-title-subheading">The level, points and hours of every teacher. Days and months are in UTC.</div></div></div>'
	+ '</div></div>'
	+ '<ul class="nav nav-tabs mb-3" role="tablist">' + tepTabHtml('Teachers', 'Teachers', true) + tepTabHtml('Rewards', 'Reward requests', false) + '</ul>'
	+ '<div id="tepTeachersTab" role="tabpanel" aria-labelledby="tepTeachersLink">'
	+ '<div class="main-card mb-3 card" id="tepList"><div class="card-body">'
		+ '<div class="form-row">'
			+ '<div class="col-md-4 mb-2"><label class="mb-1" for="tepSearch">Search</label><input type="search" id="tepSearch" class="form-control form-control-sm" maxlength="100" placeholder="Name or teacher ID" oninput="tepShow(1)"></div>'
			+ '<div class="col-md-3 mb-2"><label class="mb-1" for="tepLevel">Level</label><select id="tepLevel" class="form-control form-control-sm" onchange="tepShow(1)"><option value="">All levels</option>'
				+ TEP_LEVELS.map(function (level) { return '<option>' + level + '</option>'; }).join('') + '</select></div>'
			+ '<div class="col-md-3 mb-2"><label class="mb-1" for="tepSort">Order</label><select id="tepSort" class="form-control form-control-sm" onchange="tepShow(1)">'
				+ '<option value="name">Name</option><option value="level">Highest level</option><option value="balance">Highest balance</option><option value="soFar">Most points since then</option><option value="hours">Most hours</option></select></div>'
			+ '<div class="col-md-2 mb-2 text-right align-self-end"><span id="tepCount" role="status"></span></div>'
		+ '</div><div class="mt-2">'
		+ tepTableHtml(['Teacher', 'Level', '#Balance', '#Since then', '#Wallet', '#Hours', 'Action'], '', 'tepRows') + '</div>'
		+ '<small class="text-muted d-block mt-2">The balance is what the closed months have left. Since then are the points of the open months, which can still change. Only On Boarded teachers are shown.</small>'
		+ '<div class="d-flex justify-content-end align-items-center mt-2" id="tepPages"></div>'
	+ '</div></div>'
	+ '<div id="tepTeacher" style="display:none"></div></div>'
	+ '<div class="main-card mb-3 card" id="tepRewardsTab" role="tabpanel" aria-labelledby="tepRewardsLink" style="display:none"><div class="card-body">'
		+ '<div class="form-row"><div class="col-md-3 mb-2"><label class="mb-1" for="tepRewardShow">Show</label><select id="tepRewardShow" class="form-control form-control-sm" onchange="tepLoadRewards()">'
			+ '<option value="WAITING">Waiting for the school</option><option value="APPROVED">Approved, not given yet</option><option value="DONE">Done</option><option value="REFUSED">Refused</option></select></div></div>'
		+ '<div class="mt-2">' + tepTableHtml(['Teacher', 'Reward', '#Points', 'Requested (UTC)', 'With the salary of', 'Decided', 'Action'], '', 'tepRewardRows') + '</div>'
		+ '<div class="text-center mt-2"><button type="button" class="btn btn-outline-primary btn-sm" id="tepRewardOlder" style="display:none" onclick="tepLoadRewards(true)">Show older ones</button></div>'
		+ '<small class="text-muted d-block mt-2">The points are taken when a teacher asks, and come back when the request is refused. Nothing is paid by this page: the school gives the reward itself, then presses "Teacher has it".</small>'
	+ '</div></div>';
}

function tepTabHtml(name, label, active) {
	return '<li class="nav-item"><a href="#" class="nav-link' + (active ? ' active' : '') + '" id="tep' + name + 'Link" role="tab" aria-selected="' + active + '" aria-controls="tep' + name + 'Tab" '
		+ 'onclick="tepTab(\'' + name + '\');return false;">' + label + (name === 'Rewards' ? ' <span class="badge badge-warning" id="tepRewardsWaiting" style="display:none"></span>' : '') + '</a></li>';
}

function tepRewardRowHtml(row, canDecide) {
	var button = function (decision, label, look) {
		return '<button type="button" class="btn btn-' + look + ' btn-sm mr-1 mb-1" aria-label="' + tcqEscape(label + ': ' + row.reward + ' for ' + row.teacher) + '" onclick="tepReward(' + Number(row.id) + ',\'' + decision + '\')">' + label + '</button>';
	};
	var actions = !canDecide ? '' : row.state === 'REQUESTED' ? button('APPROVE', 'Approve', 'primary') + button('REFUSE', 'Refuse', 'outline-danger')
		: row.state === 'APPROVED' ? button('DONE', 'Teacher has it', 'primary') + button('REFUSE', 'Refuse', 'outline-danger') : '';
	return '<tr><td style="overflow-wrap:anywhere"><strong>' + tcqEscape(row.teacher) + '</strong><br><small class="text-muted">' + tcqEscape(row.teacherId) + '</small></td>'
		+ '<td style="overflow-wrap:anywhere">' + tcqEscape(row.reward) + '</td><td class="text-right">' + tepNumber(row.points) + '</td><td>' + tcqEscape(row.askedAt.replace(' UTC', '')) + '</td>'
		+ '<td>' + (row.salaryMonth && row.state !== 'REFUSED' ? tepMonthName(row.salaryMonth) : '') + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + (row.decidedAt ? tcqEscape(row.decidedAt.replace(' UTC', '')) + '<br><small class="text-muted">' + tcqEscape(row.decidedBy) + '</small>' : '')
			+ (row.reason ? '<br>' + tcqEscape(row.reason) : '') + '</td><td>' + actions + '</td></tr>';
}

/** Says once more what is decided, and what follows from it. */
function tepRewardHtml(row, decision) {
	var refuse = decision === 'REFUSE';
	var follows = refuse ? 'The teacher gets the ' + tepNumber(row.points) + ' points back.' : decision === 'DONE' ? 'After this the request cannot be changed any more.'
		: 'The points are taken already. The school gives the reward' + (row.salaryMonth ? ' with the salary of ' + tepMonthName(row.salaryMonth) : '') + '.';
	return '<form onsubmit="return false;" autocomplete="off"><dl class="row mb-2">' + tcqLineHtml('Teacher', row.teacher) + tcqLineHtml('Reward', row.reward) + tcqLineHtml('Points', tepNumber(row.points))
			+ tcqLineHtml('Requested', row.askedAt) + '</dl><p>' + follows + '</p>'
		+ (refuse ? tepFieldHtml('tepReason', 'Reason', '<textarea id="tepReason" class="form-control" rows="3" maxlength="400"></textarea>', 'The teacher reads this. Your name is not shown to them.') : '')
		+ tepButtonsHtml('tepDecideBtn', { APPROVE: 'Approve', REFUSE: 'Refuse', DONE: 'Teacher has it' }[decision], 'tepSendReward') + '</form>';
}

function tepRowHtml(row) {
	return '<tr><td style="overflow-wrap:anywhere"><strong>' + tcqEscape(row.name) + '</strong><br><small class="text-muted">' + tcqEscape(row.id) + (row.leftOn ? ', last day ' + tcqEscape(row.leftOn) : '') + '</small></td>'
		+ '<td>' + tepLevelHtml(row.level) + (row.assigned ? '<br><small class="text-muted">Assigned by the school</small>' : '') + '</td>'
		+ '<td class="text-right">' + tepNumber(row.balance) + '</td><td class="text-right">' + tepChange(row.soFar) + '</td>'
		+ '<td class="text-right">' + tepNumber(row.wallet) + '</td><td class="text-right">' + tepNumber(row.hours) + '</td>'
		+ '<td><button type="button" class="btn btn-outline-primary btn-sm" aria-label="Open ' + tcqEscape(row.name) + '" onclick="tepOpen(' + Number(row.id) + ')">Open</button></td></tr>';
}

function tepPagesHtml(page, pages) {
	return pages < 2 ? '' : '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="tepShow(' + (page - 1) + ')"' + (page < 2 ? ' disabled' : '') + '>Previous</button>'
		+ '<span class="mx-2">Page ' + page + ' of ' + pages + '</span>'
		+ '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="tepShow(' + (page + 1) + ')"' + (page >= pages ? ' disabled' : '') + '>Next</button>';
}

function tepFactHtml(label, value, hint) {
	return '<div class="col-6 col-md-3 mb-2"><div class="text-muted">' + label + '</div><div style="font-size:20px;font-weight:600">' + value + '</div>'
		+ (hint ? '<small class="text-muted">' + tcqEscape(hint) + '</small>' : '') + '</div>';
}

/** One teacher: where they stand, every month, and the entries of the chosen month. */
function tepTeacherHtml(data, canAdd) {
	var one = data.teacher, standing = one.standing, next = standing && standing.next;
	var wanting = next ? $.grep([next.careerHours > 0 ? tepNumber(next.careerHours) + ' career hours' : '', next.extraHours > 0 ? tepNumber(next.extraHours) + ' extra hours' : ''], Boolean).join(' and ') : '';
	return '<div class="main-card mb-3 card"><div class="card-body">'
		+ '<div class="d-flex flex-wrap justify-content-between align-items-start mb-3"><div><button type="button" class="btn btn-link btn-sm p-0" onclick="tepBack()">&larr; All teachers</button>'
			+ '<h5 class="mb-0 mt-1" id="tepName" tabindex="-1" style="outline:none">' + tcqEscape(one.name) + ' ' + tepLevelHtml(standing && standing.level) + '</h5>'
			+ '<small class="text-muted">' + tcqEscape(one.id) + (one.joinedOn ? ', joined on ' + tcqEscape(one.joinedOn) : '') + (one.leftOn ? ', last day ' + tcqEscape(one.leftOn) : '')
				+ (standing && standing.assigned === standing.level ? ', level assigned by the school' : '') + '</small></div>'
			+ (canAdd ? '<div class="mt-2"><button type="button" class="btn btn-primary btn-sm mr-2" onclick="tepAddPoints()"><i class="fa fa-plus mr-1"></i>Add points</button>'
				+ '<button type="button" class="btn btn-primary btn-sm" onclick="tepAddHours()"><i class="fa fa-plus mr-1"></i>Add hours</button></div>' : '') + '</div>'
		+ '<div class="row">' + tepFactHtml('Balance of points', tepNumber(one.balance), 'After the last closed month') + tepFactHtml('Since then', tepChange(one.soFar), 'Can still change')
			+ tepFactHtml('Wallet', tepNumber(one.wallet), 'Points for students who came back')
			+ (standing ? tepFactHtml('Hours that count', tepNumber(standing.careerHours), wanting ? wanting + ' to ' + next.level : next ? '' : 'Highest level') : tepFactHtml('Hours', tepNumber(one.hours), 'All that were taught')) + '</div>'
	+ '</div></div>'
	+ '<div class="main-card mb-3 card"><div class="card-body"><h6 class="mb-3">Months</h6>'
		+ tepTableHtml(['Month', 'Level', '#Earned', '#Level bonus', '#Taken away', '#Corrections', '#Other', '#Balance', '#Hours', 'Action'], tepMonthRowsHtml(data)) + '</div></div>'
	+ '<div id="tepMonth"></div>';
}

/** What a balance is made of besides the rules: the wallet, gifts, rewards, and what ended. */
function tepOther(one) {
	return one.fromWallet + one.gifts - one.spent - one.expired - one.ended;
}

function tepMonthRowsHtml(data) {
	var hours = {};
	$.each(data.hours, function (i, one) { hours[one.month] = one; });
	return data.statements.map(function (one) {
		var number = function (value) { return '<td class="text-right">' + (value ? tepChange(value) : '0') + '</td>'; };
		var taught = hours[one.month];
		return '<tr data-month="' + tcqEscape(one.month) + '"><td style="white-space:nowrap">' + tepMonthName(one.month) + '<br><small class="text-muted">' + (one.closed ? 'Closed' : 'Still open')
				+ (one.onLeave ? ', on long leave' : '') + (one.voided ? ', void' : '') + '</small></td><td>' + tepLevelHtml(one.level) + '</td>'
			+ number(one.earned) + number(one.levelBonus) + number(-one.deducted) + number(one.corrections) + number(tepOther(one)) + '<td class="text-right"><strong>' + tepNumber(one.closing) + '</strong></td>'
			+ '<td class="text-right">' + tepNumber(taught && taught.taught) + '</td>'
			+ '<td><button type="button" class="btn btn-outline-primary btn-sm" aria-label="Show ' + tepMonthName(one.month) + '" aria-expanded="false" onclick="tepMonthPressed(\'' + tcqEscape(one.month) + '\')">Show</button></td></tr>';
	}).join('') || tepLineRow(10, 'No month yet.');
}

/** The lines of the statement, then every single entry. */
function tepMonthHtml(statement, entries, canTakeBack) {
	var name = tepMonthName(statement.month);
	return '<div class="main-card mb-3 card"><div class="card-body"><h6 class="mb-3" id="tepMonthTitle" tabindex="-1" style="outline:none;scroll-margin-top:120px">Statement of ' + name + '</h6>'
			+ tepTableHtml(['What for', '#Points'], (statement.lines || []).map(tepStatementLineHtml).join('') || tepLineRow(2, 'Nothing in this month.')) + '</div></div>'
		+ '<div class="main-card mb-3 card"><div class="card-body"><h6 class="mb-3">Entries of points in ' + name + '</h6>'
			+ tepTableHtml(['Date', 'What for', '#Points', 'Action'], entries.points.map(function (row) { return tcqPointsRowHtml(row, canTakeBack, 'tepTakeBack'); }).join('') || tepLineRow(4, 'No points in this month.')) + '</div></div>'
		+ '<div class="main-card mb-3 card"><div class="card-body"><h6 class="mb-3">Entries of hours in ' + name + '</h6>'
			+ tepTableHtml(['Date', 'What was taught', '#Hours', 'Action'], entries.hours.map(function (row) { return tepHoursRowHtml(row, canTakeBack); }).join('') || tepLineRow(4, 'No hours in this month.')) + '</div></div>';
}

function tepStatementLineHtml(line) {
	var often = line.value == null ? '' : line.unit ? ' (' + tepNumber(line.value) + ' ' + line.unit + ')' : line.value > 1 ? ' (' + tepNumber(line.value) + ' times)' : '';
	return '<tr><td style="overflow-wrap:anywhere">' + tcqEscape(line.name + often) + (line.takenBack ? ' <span class="badge badge-secondary">Correction</span>' : '')
		+ (line.remark ? '<br><small class="text-muted">' + tcqEscape(line.remark) + '</small>' : '') + '</td><td class="text-right">' + tepChange(line.points) + '</td></tr>';
}

function tepHoursRowHtml(row, canTakeBack) {
	return '<tr><td style="white-space:nowrap">' + tcqEscape(row.date) + '</td><td style="overflow-wrap:anywhere">' + tcqEscape(row.remark) + '</td>'
		+ '<td class="text-right">' + (row.takenBack ? '<del class="text-muted">' + tepNumber(row.hours) + '</del>' : tepNumber(row.hours)) + '</td>'
		+ '<td style="overflow-wrap:anywhere">' + (row.takenBack ? tcqBackDoneHtml({ points: 1, takenBack: row.takenBack, takenBackBy: row.takenBackBy })
			: canTakeBack && row.canBeTakenBack ? '<button type="button" class="btn btn-outline-primary btn-sm" aria-label="Take back the hours of ' + tcqEscape(row.date + ', ' + row.remark) + '" onclick="tepTakeHoursBack('
				+ Number(row.id) + ')">Take back</button>' : '') + '</td></tr>';
}

/** Asks why an entry is taken back. */
function tepBackHtml(teacher, row, hours) {
	return '<dl class="row mb-2">' + tcqLineHtml('Teacher', teacher) + tcqLineHtml('Date', row.date) + tcqLineHtml(hours ? 'What was taught' : 'What for', hours ? row.remark : row.activity + (row.remark ? '\n' + row.remark : ''))
			+ tcqLineHtml(hours ? 'Hours' : 'Points', hours ? tepNumber(row.hours) : tcqSigned(row.points)) + '</dl>'
		+ tcqBackFormHtml(row, 'tepSendBack', hours ? 'Take the ' + tepNumber(row.hours) + ' hours back' : '');
}

function tepFieldHtml(id, label, input, hint) {
	return '<div class="form-group"><label class="mb-1" for="' + id + '">' + label + ' <span class="text-danger">*</span></label>' + input + (hint ? '<small class="text-muted d-block">' + hint + '</small>' : '') + '</div>';
}

function tepDateHtml(change) {
	var today = new Date().toISOString().substring(0, 10);
	return tepFieldHtml('tepDate', 'Day (UTC)', '<input type="date" id="tepDate" class="form-control" max="' + today + '" value="' + today + '"' + (change ? ' onchange="' + change + '"' : '') + '>');
}

function tepButtonsHtml(id, label, send) {
	return '<div class="d-flex justify-content-end border-top pt-3"><button type="button" class="btn btn-secondary mr-2" onclick="tcqClose()">Cancel</button>'
		+ '<button type="button" class="btn btn-primary" id="' + id + '" onclick="' + send + '()">' + label + '</button></div>';
}

function tepPointsFormHtml(teacher) {
	return '<form onsubmit="return false;" autocomplete="off"><dl class="row mb-2">' + tcqLineHtml('Teacher', teacher) + '</dl>'
		+ tepDateHtml('tepActivities()')
		+ tepFieldHtml('tepActivity', 'What for', '<select id="tepActivity" class="form-control" onchange="tepActivityChosen()"></select>', 'For a complaint use the page Teacher Complaints.')
		+ '<div id="tepValueBox" style="display:none">' + tepFieldHtml('tepValue', '<span id="tepValueLabel"></span>', '<input type="number" id="tepValue" class="form-control" min="0" oninput="tepGives()">') + '</div>'
		+ '<div class="alert alert-info py-2" id="tepGives" role="status" style="display:none"></div>'
		+ tepFieldHtml('tepRemark', 'Remark', '<textarea id="tepRemark" class="form-control" rows="3" maxlength="500"></textarea>', 'The teacher reads this below the entry. Your name is not shown to them.')
		+ tepButtonsHtml('tepSaveBtn', 'Save', 'tepSavePoints') + '</form>';
}

function tepHoursFormHtml(teacher) {
	return '<form onsubmit="return false;" autocomplete="off"><dl class="row mb-2">' + tcqLineHtml('Teacher', teacher) + '</dl>'
		+ '<p class="text-muted">Only classes, substitute classes, demos and parent meetings count. Classes come by themselves in the night, so do not add those once more.</p>'
		+ tepDateHtml()
		+ tepFieldHtml('tepHours', 'Hours', '<input type="number" id="tepHours" class="form-control" min="0" max="24" step="0.01">', '45 minutes are 0.75.')
		+ tepFieldHtml('tepRemark', 'What was taught', '<textarea id="tepRemark" class="form-control" rows="3" maxlength="500"></textarea>', 'The teacher reads this below the entry. Your name is not shown to them.')
		+ tepButtonsHtml('tepSaveBtn', 'Save', 'tepSaveHours') + '</form>';
}

/** The activities in their groups. @param numbers false when the day is in another month, as its numbers can be others */
function tepActivityOptionsHtml(activities, numbers, chosen) {
	var groups = {};
	$.each(activities, function (i, one) {
		(groups[one.category] = groups[one.category] || []).push('<option value="' + tcqEscape(one.code) + '"' + (one.code === chosen ? ' selected' : '') + '>'
			+ tcqEscape(one.name + (numbers && one.points != null ? ' (' + tepChange(one.points) + ')' : '') + (one.active ? '' : ' (off by now)')) + '</option>');
	});
	return '<option value="">Select</option>' + $.map(groups, function (options, name) { return '<optgroup label="' + tcqEscape(name) + '">' + options.join('') + '</optgroup>'; }).join('');
}
