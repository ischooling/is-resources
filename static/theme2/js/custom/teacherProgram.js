/*
 * Admin page "Teacher Excellence" - the behaviour. HTML is built in teacherProgramContent.js. The server
 * ({schoolId}/dashboard/teacher-excellence/..., TeacherProgramUtil) checks every right and every choice again.
 */

/* rows = every teacher, canAdd and canTakeBack = the rights of the user, data = the teacher who is open (null on the list),
   month = whose entries are shown, entries = {points, hours} of it, back = the entry whose form is open,
   activities = what points can be entered for, token = of the open form: the server saves a token once only,
   rewards = the requests shown, next = where the older ones begin, reward = the request and the decision whose form is open. */
var TEP = { rows: [], canAdd: false, canTakeBack: false, data: null, month: '', entries: null, back: null, activities: [], token: '', rewards: [], next: 0, reward: null };

var TEP_ON_A_PAGE = 25;

function tepCall(path, body) {
	return tcqCall('teacher-excellence/' + path, body);
}

function tepInit() {
	TEP.data = TEP.back = TEP.reward = null;
	tepLoadList();
	tepLoadRewards();
}

function tepTab(name) {
	$.each(['Teachers', 'Rewards'], function (i, one) {
		$('#tep' + one + 'Tab').toggle(one === name);
		$('#tep' + one + 'Link').toggleClass('active', one === name).attr('aria-selected', String(one === name));
	});
	if (name === 'Rewards') {
		tepLoadRewards();
	}
}

/* ---------- What teachers want for their points ---------- */

/** @param older true adds the next ones below, otherwise the list begins anew */
function tepLoadRewards(older) {
	var newest = tcqNewest('tepRewards');
	var more = older === true;
	var line = function (text) { $('#tepRewardRows').html(tepLineRow(7, text)); };
	var failed = function (text) { return more ? tcqMessage({ message: text }) : line(text); };
	if (!more) {
		TEP.rewards = [];
		line('Loading...');
		$('#tepRewardOlder').hide();
	}
	tepCall('rewards', $.extend({ show: $('#tepRewardShow').val() }, more ? { before: TEP.next } : {})).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			failed(data.message);
			return;
		}
		TEP.rewards = TEP.rewards.concat(data.rows || []);
		TEP.next = data.next;
		$('#tepRewardRows').html(TEP.rewards.map(function (row) { return tepRewardRowHtml(row, data.canDecide); }).join('') || tepLineRow(7, 'No request here.'));
		$('#tepRewardOlder').toggle(data.next > 0);
		$('#tepRewardsWaiting').text(data.waiting).toggle(data.waiting !== '0');
	}).fail(function () {
		if (newest()) {
			failed('The requests could not be loaded. Please try again.');
		}
	});
}

/** @param decision APPROVE, REFUSE or DONE */
function tepReward(id, decision) {
	var row = $.grep(TEP.rewards, function (one) { return one.id === id; })[0];
	if (row) {
		tcqOpen({ APPROVE: 'Approve the reward', REFUSE: 'Refuse the reward', DONE: 'The teacher has got it' }[decision], tepRewardHtml(row, decision));
		TEP.reward = { id: row.id, teacherId: row.teacherId, decision: decision };
	}
}

function tepSendReward() {
	tcqSend('#tepDecideBtn', 'teacher-excellence/reward-decision', $.extend({ reason: $.trim($('#tepReason').val()) }, TEP.reward), tepLoadRewards);
}

/* ---------- All teachers ---------- */

function tepLoadList() {
	var newest = tcqNewest('tepList');
	var line = function (text) { $('#tepRows').html(tepLineRow(7, text)); };
	if (!TEP.rows.length) {
		line('Loading...');
	}
	tepCall('list').done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			TEP.rows = [];
			line(data.message);
			return;
		}
		TEP.rows = data.rows || [];
		TEP.canAdd = !!data.canAdd;
		TEP.canTakeBack = !!data.canTakeBack;
		tepShow(1);
	}).fail(function () {
		if (newest()) {
			TEP.rows = [];
			line('The list could not be loaded. Please try again.');
		}
	});
}

/** Searches, sorts and shows one page of what was loaded. Those without a level come last. */
function tepShow(page) {
	var words = $.trim($('#tepSearch').val()).toLowerCase().split(/\s+/);
	var level = $('#tepLevel').val(), sort = $('#tepSort').val();
	var found = $.grep(TEP.rows, function (row) {
		var text = (row.name + ' ' + row.id).toLowerCase();
		return (!level || row.level === level) && words.every(function (word) { return text.indexOf(word) >= 0; });
	});
	found.sort(function (a, b) {
		var first = (a.level ? 0 : 1) - (b.level ? 0 : 1)
			|| (sort === 'level' ? TEP_LEVELS.indexOf(b.level) - TEP_LEVELS.indexOf(a.level) : sort === 'name' ? 0 : b[sort] - a[sort]);
		return first || a.name.localeCompare(b.name);
	});
	var pages = Math.max(1, Math.ceil(found.length / TEP_ON_A_PAGE));
	page = Math.min(pages, Math.max(1, page));
	$('#tepRows').html(found.slice((page - 1) * TEP_ON_A_PAGE, page * TEP_ON_A_PAGE).map(tepRowHtml).join('') || tepLineRow(7, 'No teacher found.'));
	$('#tepCount').html('<strong>' + tepNumber(found.length) + '</strong> ' + (found.length === 1 ? 'teacher' : 'teachers'));
	$('#tepPages').html(tepPagesHtml(page, pages));
}

/* ---------- One teacher ---------- */

/** @param month to show, or nothing for the newest */
function tepOpen(id, month) {
	var newest = tcqNewest('tepTeacher');
	var again = TEP.data && TEP.data.teacher.id == id;
	if (!again) {
		TEP.data = null;
		$('#tepList').hide();
		$('#tepTeacher').html('<div class="main-card mb-3 card"><div class="card-body text-center">Loading...</div></div>').show();
	}
	var failed = function (text) {
		if (!newest()) {
			return;
		}
		if (!again) {
			tepBack();
		}
		tcqMessage({ message: text });
	};
	tepCall('teacher', { teacherId: id }).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			failed(data.message);
			return;
		}
		TEP.data = data;
		$('#tepTeacher').html(tepTeacherHtml(data, TEP.canAdd));
		if (!again) {
			window.scrollTo(0, 0);
			$('#tepName').trigger('focus');
		}
		var shown = $.grep(data.statements, function (one) { return one.month === month; })[0] || data.statements[0];
		if (shown) {
			tepMonth(shown.month, true);
		}
	}).fail(function () { failed('The teacher could not be loaded. Please try again.'); });
}

function tepBack() {
	tcqNewest('tepTeacher');
	tcqNewest('tepMonth');
	TEP.data = null;
	$('#tepTeacher').hide().html('');
	$('#tepList').show();
	// What was entered meanwhile has to be in the list.
	tepLoadList();
}

/** The newest month is open from the start, so its button closes it. Otherwise pressing it would change nothing that can be seen. */
function tepMonthPressed(month) {
	if (TEP.month !== month) {
		tepMonth(month);
		return;
	}
	tcqNewest('tepMonth');
	TEP.month = '';
	TEP.entries = null;
	$('#tepMonth').html('');
	tepMarkMonth('');
}

/** @param month the one that is open, or '' for none */
function tepMarkMonth(month) {
	$('#tepTeacher tr[data-month]').each(function () {
		var open = $(this).attr('data-month') === month;
		var text = open ? 'Hide' : 'Show';
		$(this).toggleClass('table-active', open).find('button').text(text)
			.attr({ 'aria-expanded': String(open), 'aria-label': text + ' ' + tepMonthName($(this).attr('data-month')) });
	});
}

/** @param quiet true when nobody pressed the button, so the page stays where it is */
function tepMonth(month, quiet) {
	var newest = tcqNewest('tepMonth');
	var statement = $.grep(TEP.data.statements, function (one) { return one.month === month; })[0];
	var line = function (text) { $('#tepMonth').html('<div class="main-card mb-3 card"><div class="card-body text-center">' + tcqEscape(text) + '</div></div>'); };
	TEP.month = month;
	tepMarkMonth(month);
	line('Loading...');
	tepCall('entries', { teacherId: TEP.data.teacher.id, month: month }).done(function (data) {
		if (!newest()) {
			return;
		}
		if (data.status != '1') {
			line(data.message);
			return;
		}
		TEP.entries = data;
		$('#tepMonth').html(tepMonthHtml(statement, data, TEP.canTakeBack));
		if (!quiet) {
			$('#tepMonthTitle').trigger('focus')[0].scrollIntoView({ block: 'start' });
		}
	}).fail(function () {
		if (newest()) {
			line('The month could not be loaded. Please try again.');
		}
	});
}

/* ---------- Taking back ---------- */

function tepTakeBack(id) {
	tepAskBack('POINTS', $.grep(TEP.entries.points, function (one) { return one.id === id; })[0]);
}

function tepTakeHoursBack(id) {
	tepAskBack('HOURS', $.grep(TEP.entries.hours, function (one) { return one.id === id; })[0]);
}

function tepAskBack(kind, row) {
	if (row) {
		var hours = kind === 'HOURS';
		tcqOpen(hours ? 'Take back hours' : 'Change points', tepBackHtml(TEP.data.teacher.name, row, hours));
		TEP.back = { teacherId: TEP.data.teacher.id, month: row.date.substring(0, 7), kind: kind, id: row.id };
	}
}

function tepSendBack() {
	tcqSend('#tcqBackBtn', 'teacher-excellence/take-back', $.extend({ reason: $.trim($('#tcqReason').val()) }, tcqPointsChosen('tcqBackPoints'), TEP.back), tepAgain);
}

/** The open teacher once more, with the month that was shown. */
function tepAgain() {
	if (TEP.data) {
		tepOpen(TEP.data.teacher.id, TEP.month);
	}
}

/* ---------- Adding ---------- */

function tepNewToken() {
	var random = new Uint32Array(4);
	window.crypto.getRandomValues(random);
	TEP.token = Array.prototype.map.call(random, function (one) { return one.toString(16).padStart(8, '0'); }).join('');
}

function tepAddHours() {
	tepNewToken();
	tcqOpen('Add hours', tepHoursFormHtml(TEP.data.teacher.name));
}

function tepAddPoints() {
	tepNewToken();
	tcqOpen('Add points or take them away', tepPointsFormHtml(TEP.data.teacher.name));
	var token = TEP.token;
	$('#tepActivity').html('<option value="">Loading...</option>');
	tepCall('activities').done(function (data) {
		if (TEP.token !== token) {
			return;
		}
		TEP.activities = data.activities || [];
		tepActivities();
		if (data.status != '1') {
			tcqMessage(data);
		}
	}).fail(function () {
		$('#tepActivity').html('<option value="">Not loaded. Please open the form again.</option>');
	});
}

/** True when the day is in this month, whose numbers are known here. */
function tepIsNow() {
	return ($('#tepDate').val() || '').substring(0, 7) === new Date().toISOString().substring(0, 7);
}

/** What is off by now can only be entered for an earlier month. */
function tepActivities() {
	var now = tepIsNow();
	var choices = $.grep(TEP.activities, function (one) { return one.active || !now; });
	$('#tepActivity').html(tepActivityOptionsHtml(choices, now, $('#tepActivity').val()));
	tepGives();
}

function tepActivity() {
	var code = $('#tepActivity').val();
	return $.grep(TEP.activities, function (one) { return one.code === code; })[0];
}

function tepActivityChosen() {
	var one = tepActivity();
	var asks = !!one && one.highest > 1;
	$('#tepValueBox').toggle(asks);
	$('#tepValueLabel').text(one && one.unit ? 'Number (' + one.unit + ')' : 'How often');
	$('#tepValue').attr({ max: asks ? one.highest : null, step: one && one.unit ? 'any' : 1 }).val(asks && !one.unit ? 1 : '');
	tepGives();
}

/** Says beforehand what will happen. */
function tepGives() {
	var one = tepActivity(), text = '';
	if (one) {
		if (!tepIsNow()) {
			text = 'It gives what the settings say for that month. If the month is closed, it goes into the first open one.';
		} else if (one.unit) {
			text = (one.bands || []).map(function (band) {
				return { AT_LEAST: 'At least ', MORE_THAN: 'More than ', AT_MOST: 'At most ', LESS_THAN: 'Less than ' }[band.compare] + band.edge + (one.unit === '%' ? '' : ' ') + one.unit + ': ' + tepChange(band.points);
			}).join(', ');
		} else {
			var often = one.highest > 1 ? Math.max(1, Math.floor(Number($('#tepValue').val()) || 1)) : 1;
			var points = one.points * (one.mostAtOnce ? Math.min(often, one.mostAtOnce) : often);
			text = points < 0 ? 'This takes ' + tepNumber(-points) + ' points away.' : 'This adds ' + tepNumber(points) + ' points.';
		}
		text += one.note ? ' ' + one.note : '';
	}
	$('#tepGives').text(text).toggle(!!text);
}

function tepSavePoints() {
	tepSave('add-points', { activity: $('#tepActivity').val(), value: $('#tepValueBox').is(':visible') ? $('#tepValue').val() : '' });
}

function tepSaveHours() {
	tepSave('add-hours', { hours: $('#tepHours').val() });
}

function tepSave(path, body) {
	var date = $('#tepDate').val();
	tcqSend('#tepSaveBtn', 'teacher-excellence/' + path, $.extend({ teacherId: TEP.data.teacher.id, date: date, remark: $.trim($('#tepRemark').val()), token: TEP.token }, body), function () {
		TEP.month = date.substring(0, 7);
		tepAgain();
	});
}
