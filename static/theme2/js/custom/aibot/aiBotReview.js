// AI bot review menu (com.c2e.is.v1.aibot). The server checks the menu right on every call.
var AI_BOT_REVIEW = { filter: 'OPEN', page: 0, total: 0, canAdd: false, rows: [], gapStatus: 'OPEN', gapCategory: 'ALL', activity: {} };
var AI_BOT_GAP_CATEGORIES = { NO_FEATURE: 'No feature', NO_DATA: 'No data', NO_GUIDE: 'No guide rule', TOOL_ERROR: 'Tool failed',
	CHAT_ERROR: 'Chat failed', THUMBS_DOWN: 'Thumbs down', NO_RIGHT: 'No right' };

function aiBotReviewPost(action, data, done, base) {
	$.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: getURLForHTML(base || 'dashboard/ai-bot/staff/review', action),
		data: JSON.stringify(data || {}),
		dataType: 'json',
		cache: false,
		global: false,
		timeout: 60000,
		success: function (res) {
			if (!res || res.status != '1') {
				aiBotReviewError(res && res.message ? res.message : 'Something went wrong. Please try again.');
				return;
			}
			done(res);
		},
		error: function () { aiBotReviewError('Something went wrong. Please try again.'); }
	});
}

function aiBotReviewError(message) {
	$('#aiBotReviewMsg').text(message).show();
}

function aiBotReviewEsc(text) {
	return $('<div/>').text(text == null ? '' : String(text)).html();
}

// Injected into <head>, not into the content container: renderAiBotReview rebuilds that
// container on every visit, so a <style> inside it would be wiped while the guard below still
// saw it as present.
function aiBotReviewStyles() {
	if ($('#aib-review-styles').length) { return; }
	$('head').append('<style id="aib-review-styles">'
		+ '.aib-wrap{padding:2px 0 24px;}'
		+ '.aib-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;}'
		+ '.aib-head h5{margin:0;font-weight:700;color:#1a2233;}'
		+ '.aib-head .aib-sub{font-size:12px;color:#5b6577;margin-top:2px;}'
		+ '.aib-tabsbar{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin:0 0 14px;}'
		+ '.aib-tabgroup{display:flex;flex-wrap:wrap;background:#f1f3f7;border:1px solid #e3e7ef;border-radius:8px;padding:3px;gap:2px;}'
		+ '.aib-tabgroup-lbl{font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#8a93a3;margin-right:2px;align-self:center;}'
		+ '.aib-tab{border:0;background:transparent;font-size:12.5px;font-weight:500;color:#44506b;padding:6px 12px;border-radius:6px;white-space:nowrap;}'
		+ '.aib-tab:hover{background:#e4e8f1;color:#1a2233;}'
		+ '.aib-tab.active{background:#fff;color:#1a2233;font-weight:600;box-shadow:0 1px 3px rgba(16,24,40,.12);}'
		+ '.aib-tab .badge{margin-left:5px;font-size:10px;font-weight:600;}'
		+ '.aib-note{font-size:11.5px;color:#5b6577;margin:0 0 10px;line-height:1.5;}'
		+ '.aib-tbl{font-size:12.5px;width:100%;table-layout:auto;}'
		+ '.aib-tbl thead th{background:#f7f9fc;border-bottom:2px solid #e3e7ef!important;font-size:11px;font-weight:600;'
		+ 'letter-spacing:.03em;text-transform:uppercase;color:#5b6577;white-space:nowrap;vertical-align:middle;}'
		+ '.aib-tbl tbody td{vertical-align:top;}'
		+ '.aib-tbl tbody tr:hover{background:#f9fbff;}'
		+ '.aib-sr{width:48px;text-align:right;color:#8a93a3;font-variant-numeric:tabular-nums;}'
		+ '.aib-when{white-space:nowrap;color:#44506b;font-variant-numeric:tabular-nums;}'
		+ '.aib-long{min-width:170px;white-space:pre-wrap;word-break:break-word;}'
		+ '.aib-acts{white-space:nowrap;}'
		+ '.aib-cap{font-size:11.5px;color:#b45309;margin-top:6px;}'
		+ '.aib-filterbar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px;margin-bottom:10px;}'
		+ '.aib-dtwrap{padding-bottom:22px;}'
		+ '.aib-dtwrap .dataTables_wrapper{font-size:12.5px;}'
		+ '.aib-dtwrap .dataTables_filter input{border:1px solid #d7dce7;border-radius:6px;padding:4px 10px;font-size:12.5px;min-width:220px;margin-left:6px;}'
		+ '.aib-dtwrap .dataTables_length select{border:1px solid #d7dce7;border-radius:6px;font-size:12.5px;height:30px;padding:2px 8px;}'
		+ '.aib-dtwrap .dataTables_length label,.aib-dtwrap .dataTables_filter label{display:flex;align-items:center;gap:4px;margin-bottom:0;}'
		+ '.aib-dtwrap .dataTables_info,.aib-dtwrap .dataTables_paginate{font-size:11.5px;margin-top:10px;}'
		+ '.aib-dtwrap .dataTables_paginate{padding-bottom:6px;}'
		+ '.aib-dtwrap .dataTables_paginate .pagination{margin-bottom:0;flex-wrap:wrap;}'
		+ '</style>');
}

/**
 * One place that builds a records table, so every tab gets the same serial number, the same
 * search box and the same sort behaviour instead of each one hand-rolling a <table>.
 *
 * cfg.head: [{label, cls, noSort}]  — the serial column is added here, never by the caller
 * cfg.rows: [[cell, ...]]           — a cell is HTML, or {html, sort} when it must sort on
 *                                     something other than what it displays (dates, durations)
 */
function aibRenderTable(target, cfg) {
	var id = cfg.id;
	var head = '<th class="aib-sr">#</th>';
	cfg.head.forEach(function (h) {
		head += '<th' + (h.cls ? ' class="' + h.cls + '"' : '') + '>' + h.label + '</th>';
	});
	var body = '';
	cfg.rows.forEach(function (row) {
		body += '<tr><td class="aib-sr"></td>';
		row.forEach(function (cell, i) {
			var h = cfg.head[i] || {};
			var val = (cell && typeof cell === 'object') ? cell.html : cell;
			var sort = (cell && typeof cell === 'object' && cell.sort != null) ? ' data-order="' + aiBotReviewEsc(cell.sort) + '"' : '';
			body += '<td' + (h.cls ? ' class="' + h.cls + '"' : '') + sort + '>' + (val == null ? '' : val) + '</td>';
		});
		body += '</tr>';
	});
	var html = (cfg.above || '')
		+ '<div class="aib-dtwrap"><table id="' + id + '" class="table table-sm table-hover aib-tbl" style="width:100%">'
		+ '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>'
		+ (cfg.below || '');
	$(target).html(html);

	if (!($.fn && $.fn.DataTable)) { return; }
	try {
		if ($.fn.DataTable.isDataTable('#' + id)) { $('#' + id).DataTable().destroy(); }
	} catch (e) { /* a stale instance must not stop the table rendering */ }
	var noSort = [0];
	cfg.head.forEach(function (h, i) { if (h.noSort) { noSort.push(i + 1); } });
	try {
		$('#' + id).DataTable({
			pageLength: cfg.pageLength || 25,
			lengthMenu: [[10, 25, 50, 100, -1], [10, 25, 50, 100, 'All']],
			order: cfg.order || [],
			columnDefs: [{ orderable: false, targets: noSort }],
			autoWidth: false, destroy: true,
			paging: true, info: true, pagingType: 'simple_numbers',
			// the serial number follows the current page and the current sort, instead of being
			// baked into the row when it was built
			drawCallback: function () {
				var api = this.api();
				var start = api.page.info().start;
				api.column(0, { page: 'current' }).nodes().each(function (c, i) { c.innerHTML = start + i + 1; });
			},
			language: {
				search: '', searchPlaceholder: cfg.searchPlaceholder || 'Search…',
				emptyTable: cfg.empty || 'Nothing here.',
				zeroRecords: 'Nothing matches that search.',
				lengthMenu: '_MENU_ per page'
			}
		});
	} catch (e) { console.error('aib table ' + id, e); }
}

/** Shows the portal's own time, with the raw instant kept for sorting. */
function aibWhen(text, sortKey) {
	return { html: aiBotReviewEsc(text || ''), sort: sortKey || text || '' };
}

function aibCapNote(res, noun) {
	if (!res || !res.capped) { return ''; }
	return '<div class="aib-cap">Showing the newest ' + (res.shown || 0) + ' of ' + (res.total || 0) + ' '
		+ noun + '. Narrow the tab or the filters to see the rest.</div>';
}

function renderAiBotReview(title) {
	aiBotReviewStyles();
	// Nine tabs in one row read as a wall of buttons; they are two different jobs, so they are
	// shown as two groups: what the bot said to students, and what staff did with it.
	var groups = [
		['Student replies', [['OPEN', 'Needs review'], ['DOWN', 'Thumbs down'], ['HANDOFF', 'Asked for a human'], ['ALL', 'All replies'], ['ANSWERS', 'Approved answers']]],
		['Staff & cost', [['GAPS', 'Unanswered'], ['ACTIVITY', 'Activity'], ['DOWNLOADS', 'Downloads'], ['USAGE', 'Usage & cost']]]
	];
	var tabs = groups.map(function (g) {
		return '<div class="aib-tabgroup"><span class="aib-tabgroup-lbl">' + g[0] + '</span>'
			+ g[1].map(function (f) {
				return '<button type="button" class="aib-tab aib-review-tab" data-filter="' + f[0] + '">' + f[1] + '</button>';
			}).join('') + '</div>';
	}).join('');
	$('#dashboardContentInHTML').html('<div class="main-card mb-3 card"><div class="card-body aib-wrap">'
		+ '<div class="aib-head"><div>'
			+ '<h5>' + aiBotReviewEsc(title) + '</h5>'
			+ '<div class="aib-sub">What Navi answered, what it could not, and what it cost'
				+ ' &middot; times in <span id="aiBotReviewTz">your timezone</span></div>'
		+ '</div></div>'
		+ '<div class="aib-tabsbar">' + tabs + '</div>'
		+ '<div id="aiBotReviewMsg" class="alert alert-danger" style="display:none"></div>'
		+ '<div id="aiBotReviewBody"></div>'
		+ '<div id="aiBotReviewPager" class="mt-2"></div>'
		+ '</div></div>'
		+ '<div class="modal fade" id="aiBotReviewModal" tabindex="-1" role="dialog"><div class="modal-dialog modal-lg" role="document"><div class="modal-content">'
		+ '<div class="modal-header"><h5 class="modal-title" id="aiBotReviewModalTitle"></h5>'
		+ '<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
		+ '<div class="modal-body" id="aiBotReviewModalBody" style="max-height:65vh;overflow:auto"></div>'
		+ '<div class="modal-footer" id="aiBotReviewModalFoot"></div>'
		+ '</div></div></div>');
	$('#dashboardContentInHTML').off('click.aibreview')
		.on('click.aibreview', '.aib-review-tab', function () { aiBotReviewOpen($(this).attr('data-filter'), 0); })
		.on('click.aibreview', '.aib-review-chat', function () { aiBotReviewChat(Number($(this).attr('data-id'))); })
		.on('click.aibreview', '.aib-review-mark', function () { aiBotReviewMark(Number($(this).attr('data-id'))); })
		.on('click.aibreview', '.aib-review-approve', function () { aiBotReviewApproveForm(Number($(this).attr('data-i'))); })
		.on('click.aibreview', '.aib-review-remove', function () { aiBotReviewRemove(Number($(this).attr('data-id'))); })
		.on('click.aibreview', '#aiBotReviewSave', function () { aiBotReviewSave(Number($(this).attr('data-id'))); })
		.on('change.aibreview', '#aiBotGapStatus', function () { AI_BOT_REVIEW.gapStatus = $(this).val(); aiBotReviewOpen('GAPS', 0); })
		.on('click.aibreview', '.aib-gap-cat', function () { AI_BOT_REVIEW.gapCategory = $(this).attr('data-cat'); aiBotReviewOpen('GAPS', 0); })
		.on('click.aibreview', '.aib-gap-guide', function () { aiBotGapGuideForm(Number($(this).attr('data-i'))); })
		.on('click.aibreview', '.aib-gap-resolve', function () { aiBotGapResolve(Number($(this).attr('data-id')), $(this).attr('data-status')); })
		.on('click.aibreview', '#aiBotGapSave', function () { aiBotGapGuideSave(Number($(this).attr('data-id'))); })
		.on('click.aibreview', '#aiBotActApply', function () { aiBotActivityRead(); aiBotReviewOpen('ACTIVITY', 0); })
		.on('click.aibreview', '.aib-act-page', function () { aiBotReviewOpen('ACTIVITY', Number($(this).attr('data-page'))); })
		.on('click.aibreview', '.aib-dl-decide', function () { aiBotDownloadDecide(Number($(this).attr('data-id')), $(this).attr('data-approve') === 'Y'); })
		.on('click.aibreview', '#aiBotUsageApply', function () {
			AI_BOT_REVIEW.usagePeriod = { from: $('#aiBotUsageFrom').val(), to: $('#aiBotUsageTo').val() };
			aiBotReviewOpen('USAGE', 0);
		})
		.on('click.aibreview', '.aib-usage-answers', function () { aiBotUsageAnswers(Number($(this).attr('data-page'))); })
		.on('click.aibreview', '.aib-usage-summary', function () { aiBotReviewOpen('USAGE', 0); })
		.on('change.aibreview', '#aiBotDlStatus', function () { AI_BOT_REVIEW.downloadStatus = $(this).val(); aiBotReviewOpen('DOWNLOADS', 0); });
	aiBotReviewOpen('OPEN', 0);
}

function aiBotReviewOpen(filter, page) {
	AI_BOT_REVIEW.filter = filter;
	AI_BOT_REVIEW.page = page;
	$('#aiBotReviewMsg').hide();
	$('.aib-review-tab').removeClass('active');
	$('.aib-review-tab[data-filter="' + filter + '"]').addClass('active');
	if (filter === 'USAGE') {
		$('#aiBotReviewPager').empty();
		aiBotReviewPost('usage', AI_BOT_REVIEW.usagePeriod || {}, aiBotUsageShow);
		return;
	}
	if (filter === 'DOWNLOADS') {
		$('#aiBotReviewPager').empty();
		aiBotReviewPost('requests', { status: AI_BOT_REVIEW.downloadStatus || 'PENDING' }, aiBotDownloadShow, 'dashboard/ai-bot/staff/download');
		return;
	}
	if (filter === 'ACTIVITY') {
		aiBotReviewPost('activity', $.extend({ page: page }, AI_BOT_REVIEW.activity), aiBotActivityShow);
		return;
	}
	if (filter === 'GAPS') {
		aiBotReviewPost('gaps', { status: AI_BOT_REVIEW.gapStatus, category: AI_BOT_REVIEW.gapCategory, page: page }, aiBotGapShowRows);
		return;
	}
	if (filter === 'ANSWERS') {
		aiBotReviewPost('answers', {}, aiBotReviewShowAnswers);
		return;
	}
	aiBotReviewPost('list', { filter: filter, page: page }, aiBotReviewShowRows);
}

function aiBotReviewShowRows(res) {
	AI_BOT_REVIEW.rows = res.rows || [];
	AI_BOT_REVIEW.total = res.total || 0;
	AI_BOT_REVIEW.canAdd = !!res.canAdd;
	if (res.timezone) { $('#aiBotReviewTz').text(res.timezone); }
	$('#aiBotReviewPager').empty();
	var rows = AI_BOT_REVIEW.rows.map(function (r, i) {
		var flags = [];
		if (r.feedback) { flags.push('<span class="badge badge-' + (r.feedback === 'DOWN' ? 'danger' : 'success') + '">'
			+ (r.feedback === 'DOWN' ? 'Thumbs down' : 'Thumbs up') + '</span>'); }
		if (r.conversationStatus === 'HANDOFF') { flags.push('<span class="badge badge-warning">Asked for a human</span>'); }
		flags.push('<span class="badge badge-light">' + aiBotReviewEsc(r.reviewStatus || 'NEW') + '</span>');
		var acts = '<button type="button" class="btn btn-sm btn-link p-0 mr-2 aib-review-chat" data-id="' + r.conversationId + '">Chat</button>';
		if (AI_BOT_REVIEW.canAdd) {
			acts += '<button type="button" class="btn btn-sm btn-link p-0 mr-2 aib-review-approve" data-i="' + i + '">Correct</button>'
				+ '<button type="button" class="btn btn-sm btn-link p-0 aib-review-mark" data-id="' + r.messageId + '">Done</button>';
		}
		return [
			aibWhen(r.date, r.dateSort),
			aiBotReviewEsc(r.student),
			aiBotReviewEsc(r.question),
			aiBotReviewEsc(r.reply && r.reply.length > 300 ? r.reply.substring(0, 300) + '…' : r.reply),
			flags.join(' ') + (r.comment ? '<br><small class="text-muted">' + aiBotReviewEsc(r.comment) + '</small>' : ''),
			acts
		];
	});
	aibRenderTable('#aiBotReviewBody', {
		id: 'aiBotReviewTable',
		head: [{ label: 'When', cls: 'aib-when' }, { label: 'Student' }, { label: 'Question', cls: 'aib-long' },
			{ label: 'Bot reply', cls: 'aib-long' }, { label: 'Status' }, { label: '', cls: 'aib-acts', noSort: true }],
		rows: rows,
		order: [[1, 'desc']],
		searchPlaceholder: 'Search student, question or reply…',
		empty: 'No replies in this tab.',
		below: aibCapNote(res, 'replies')
	});
}

function aiBotReviewShowAnswers(res) {
	$('#aiBotReviewPager').empty();
	aibRenderTable('#aiBotReviewBody', {
		id: 'aiBotAnswersTable',
		head: [{ label: 'Question', cls: 'aib-long' }, { label: 'Answer', cls: 'aib-long' },
			{ label: '', cls: 'aib-acts', noSort: true }],
		rows: (res.rows || []).map(function (r) {
			return [aiBotReviewEsc(r.title), aiBotReviewEsc(r.content),
				res.canAdd ? '<button type="button" class="btn btn-sm btn-link p-0 text-danger aib-review-remove" data-id="' + r.id + '">Remove</button>' : ''];
		}),
		order: [[1, 'asc']],
		searchPlaceholder: 'Search the approved answers…',
		empty: 'No answers added yet.'
	});
}

function aiBotReviewChat(conversationId) {
	aiBotReviewPost('conversation', { conversationId: conversationId }, function (res) {
		var html = (res.messages || []).map(function (m) {
			return '<div class="mb-2"><strong>' + (m.role === 'USER' ? 'Student' : 'Bot') + '</strong>'
				+ (m.feedback ? ' <small class="text-muted">(' + aiBotReviewEsc(m.feedback) + ')</small>' : '')
				+ '<div style="white-space:pre-wrap">' + aiBotReviewEsc(m.content) + '</div></div>';
		}).join('');
		$('#aiBotReviewModalTitle').text('Chat');
		$('#aiBotReviewModalBody').html(html);
		$('#aiBotReviewModalFoot').empty();
		$('#aiBotReviewModal').modal('show');
	});
}

function aiBotReviewApproveForm(index) {
	var row = AI_BOT_REVIEW.rows[index];
	$('#aiBotReviewModalTitle').text('Correct this answer');
	$('#aiBotReviewModalBody').html('<div class="form-group"><label>Question</label><input id="aiBotReviewTitle" class="form-control" maxlength="490"></div>'
		+ '<div class="form-group mb-0"><label>Correct answer</label><textarea id="aiBotReviewContent" class="form-control" rows="8" maxlength="5000"></textarea>'
		+ '<small class="text-muted">The bot uses this for all students from their next question. Do not include a student\'s personal details.</small></div>');
	$('#aiBotReviewTitle').val(row.question);
	$('#aiBotReviewContent').val(row.reply);
	$('#aiBotReviewModalFoot').html('<button type="button" class="btn btn-primary" id="aiBotReviewSave" data-id="' + row.messageId + '">Save answer</button>');
	$('#aiBotReviewModal').modal('show');
}

function aiBotReviewSave(messageId) {
	aiBotReviewPost('approve', { messageId: messageId, title: $('#aiBotReviewTitle').val(), content: $('#aiBotReviewContent').val() }, function () {
		$('#aiBotReviewModal').modal('hide');
		aiBotReviewOpen(AI_BOT_REVIEW.filter, AI_BOT_REVIEW.page);
	});
}

function aiBotReviewMark(messageId) {
	aiBotReviewPost('mark', { messageId: messageId }, function () { aiBotReviewOpen(AI_BOT_REVIEW.filter, AI_BOT_REVIEW.page); });
}

function aiBotReviewRemove(id) {
	if (window.confirm('Remove this answer? The bot will stop using it.')) {
		aiBotReviewPost('remove-answer', { id: id }, function () { aiBotReviewOpen('ANSWERS', 0); });
	}
}

// ---- Staff questions Navi could not answer: add a staff guide answer, or mark Fixed / Ignored ----

function aiBotGapShowRows(res) {
	AI_BOT_REVIEW.rows = res.rows || [];
	AI_BOT_REVIEW.total = res.total || 0;
	AI_BOT_REVIEW.canAdd = !!res.canAdd;
	var open = res.openByCategory || {};
	var head = '<div class="d-flex flex-wrap align-items-center mb-2"><select id="aiBotGapStatus" class="form-control form-control-sm mr-2 mb-1" style="width:auto">'
		+ [['OPEN', 'Open'], ['FIXED', 'Fixed'], ['IGNORED', 'Ignored'], ['ALL', 'All']].map(function (o) {
			return '<option value="' + o[0] + '"' + (AI_BOT_REVIEW.gapStatus === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
		}).join('') + '</select>'
		+ '<button type="button" class="btn btn-sm mr-1 mb-1 aib-gap-cat ' + (AI_BOT_REVIEW.gapCategory === 'ALL' ? 'btn-secondary' : 'btn-outline-secondary') + '" data-cat="ALL">All</button>';
	Object.keys(AI_BOT_GAP_CATEGORIES).forEach(function (c) {
		head += '<button type="button" class="btn btn-sm mr-1 mb-1 aib-gap-cat ' + (AI_BOT_REVIEW.gapCategory === c ? 'btn-secondary' : 'btn-outline-secondary') + '" data-cat="' + c + '">'
			+ AI_BOT_GAP_CATEGORIES[c] + (open[c] ? ' <span class="badge badge-light">' + open[c] + '</span>' : '') + '</button>';
	});
	head += '</div><p class="text-muted small mb-2">Staff questions Navi could not answer. Only the question and the reason are kept, never the reply. '
		+ 'Policy or how-to questions: Add to staff guide, and Navi uses it from the next message. Missing features: mark Fixed once they are built.</p>';
	$('#aiBotReviewPager').empty();
	if (res.timezone) { $('#aiBotReviewTz').text(res.timezone); }
	var rows = AI_BOT_REVIEW.rows.map(function (r, i) {
		var acts = '';
		if (AI_BOT_REVIEW.canAdd && r.status === 'OPEN') {
			acts = '<button type="button" class="btn btn-sm btn-link p-0 mr-2 aib-gap-guide" data-i="' + i + '">Add to staff guide</button>'
				+ '<button type="button" class="btn btn-sm btn-link p-0 mr-2 aib-gap-resolve" data-id="' + r.id + '" data-status="FIXED">Fixed</button>'
				+ '<button type="button" class="btn btn-sm btn-link p-0 text-muted aib-gap-resolve" data-id="' + r.id + '" data-status="IGNORED">Ignore</button>';
		} else if (AI_BOT_REVIEW.canAdd) {
			acts = '<button type="button" class="btn btn-sm btn-link p-0 aib-gap-resolve" data-id="' + r.id + '" data-status="OPEN">Reopen</button>';
		}
		return [
			aibWhen(r.dateText, r.dateSort),
			aiBotReviewEsc(r.staff),
			aiBotReviewEsc(r.question),
			'<span class="badge badge-warning">' + aiBotReviewEsc(AI_BOT_GAP_CATEGORIES[r.category] || r.category) + '</span> '
				+ aiBotReviewEsc(r.reason) + (r.tools ? '<br><small class="text-muted">Tools: ' + aiBotReviewEsc(r.tools) + '</small>' : ''),
			'<span class="badge badge-light">' + aiBotReviewEsc(r.status) + '</span>'
				+ (r.note ? '<br><small class="text-muted">' + aiBotReviewEsc(r.note) + '</small>' : ''),
			acts
		];
	});
	aibRenderTable('#aiBotReviewBody', {
		id: 'aiBotGapTable',
		head: [{ label: 'When', cls: 'aib-when' }, { label: 'Staff' }, { label: 'Question', cls: 'aib-long' },
			{ label: 'Why', cls: 'aib-long' }, { label: 'Status' }, { label: '', cls: 'aib-acts', noSort: true }],
		rows: rows,
		order: [[1, 'desc']],
		searchPlaceholder: 'Search staff, question or reason\u2026',
		empty: 'Nothing here.',
		above: head,
		below: aibCapNote(res, 'questions')
	});
}

function aiBotGapGuideForm(index) {
	var row = AI_BOT_REVIEW.rows[index];
	$('#aiBotReviewModalTitle').text('Add to the staff guide');
	$('#aiBotReviewModalBody').html('<div class="form-group"><label>Staff asked</label><div class="text-muted">' + aiBotReviewEsc(row.question) + '</div></div>'
		+ '<div class="form-group"><label>Title (what this answer is about)</label><input id="aiBotGapTitle" class="form-control" maxlength="490"></div>'
		+ '<div class="form-group mb-0"><label>Answer or rule</label><textarea id="aiBotGapContent" class="form-control" rows="8" maxlength="5000"></textarea>'
		+ '<small class="text-muted">Navi uses this for all staff from their next message. Write the rule or the steps; no student\'s personal details.</small></div>');
	$('#aiBotGapTitle').val(row.question);
	$('#aiBotGapContent').val('');
	$('#aiBotReviewModalFoot').html('<button type="button" class="btn btn-primary" id="aiBotGapSave" data-id="' + row.id + '">Save to staff guide</button>');
	$('#aiBotReviewModal').modal('show');
}

function aiBotGapGuideSave(id) {
	aiBotReviewPost('gap-guide', { id: id, title: $('#aiBotGapTitle').val(), content: $('#aiBotGapContent').val() }, function () {
		$('#aiBotReviewModal').modal('hide');
		aiBotReviewOpen('GAPS', AI_BOT_REVIEW.page);
	});
}

function aiBotGapResolve(id, status) {
	var note = status === 'OPEN' ? '' : window.prompt(status === 'FIXED' ? 'Note (e.g. which feature now answers it):' : 'Why ignore it? (optional)', '');
	if (note === null) {
		return;
	}
	aiBotReviewPost('gap-resolve', { id: id, status: status, note: note }, function () { aiBotReviewOpen('GAPS', AI_BOT_REVIEW.page); });
}

// Staff activity: who viewed or changed what through Navi. Critical changes (phone, email) show the consent given.
function aiBotActivityRead() {
	AI_BOT_REVIEW.activity = {
		from: $('#aiBotActFrom').val(), to: $('#aiBotActTo').val(), kind: $('#aiBotActKind').val(), action: $('#aiBotActAction').val(),
		staff: $.trim($('#aiBotActStaff').val()), entity: $.trim($('#aiBotActEntity').val()), criticalOnly: $('#aiBotActCritical').is(':checked')
	};
}

function aiBotActivityShow(res) {
	var f = AI_BOT_REVIEW.activity;
	var actions = (res.actions || []).map(function (a) {
		return '<option value="' + aiBotReviewEsc(a) + '"' + (f.action === a ? ' selected' : '') + '>' + aiBotReviewEsc(a) + '</option>';
	}).join('');
	var bar = '<div class="form-row align-items-end mb-2">'
		+ '<div class="col-auto"><label class="small mb-0">From</label><input type="date" id="aiBotActFrom" class="form-control form-control-sm" value="' + aiBotReviewEsc(res.from) + '"></div>'
		+ '<div class="col-auto"><label class="small mb-0">To</label><input type="date" id="aiBotActTo" class="form-control form-control-sm" value="' + aiBotReviewEsc(res.to) + '"></div>'
		+ '<div class="col-auto"><label class="small mb-0">Type</label><select id="aiBotActKind" class="form-control form-control-sm">'
		+ ['ALL', 'EDIT', 'VIEW'].map(function (k) { return '<option value="' + k + '"' + ((f.kind || 'ALL') === k ? ' selected' : '') + '>' + (k === 'ALL' ? 'Views and edits' : k === 'EDIT' ? 'Edits' : 'Views') + '</option>'; }).join('')
		+ '</select></div>'
		+ '<div class="col-auto"><label class="small mb-0">Action</label><select id="aiBotActAction" class="form-control form-control-sm"><option value="">All</option>' + actions + '</select></div>'
		+ '<div class="col-auto"><label class="small mb-0">Staff</label><input type="search" id="aiBotActStaff" class="form-control form-control-sm" placeholder="Name or email" value="' + aiBotReviewEsc(f.staff || '') + '"></div>'
		+ '<div class="col-auto"><label class="small mb-0">Student / teacher</label><input type="search" id="aiBotActEntity" class="form-control form-control-sm" placeholder="Name or id" value="' + aiBotReviewEsc(f.entity || '') + '"></div>'
		+ '<div class="col-auto"><div class="form-check mb-1"><input type="checkbox" class="form-check-input" id="aiBotActCritical"' + (f.criticalOnly ? ' checked' : '') + '>'
		+ '<label class="form-check-label small" for="aiBotActCritical">Critical only</label></div></div>'
		+ '<div class="col-auto"><button type="button" id="aiBotActApply" class="btn btn-sm btn-primary">Apply</button></div></div>';
	var rows = res.rows || [];
	var html = bar;
	if (!rows.length) {
		html += '<p class="text-muted mb-0">No activity for these filters.</p>';
	} else {
		// This tab keeps its server paging - its own date, staff and action filters are richer than
		// a search box - so the serial number continues from the page offset instead of restarting.
		var srFrom = (res.page || 0) * (res.pageSize || 25);
		html += '<div class="table-responsive"><table class="table table-sm table-hover aib-tbl"><thead><tr>'
			+ '<th class="aib-sr">#</th><th>When</th><th>Staff</th><th>Type</th><th>Action</th><th>About</th><th>Change</th><th>Result</th>'
			+ '</tr></thead><tbody>';
		rows.forEach(function (r, i) {
			var about = r.entity || (r.entityType ? r.entityType + (r.entityId ? ' #' + r.entityId : '') : 'School-wide');
			var change = '';
			if (r.kind === 'EDIT') {
				change = (r.field ? '<div class="small text-muted">' + aiBotReviewEsc(r.field) + '</div>' : '')
					+ (r.oldValue ? '<s class="text-muted">' + aiBotReviewEsc(r.oldValue) + '</s> → ' : '') + '<b>' + aiBotReviewEsc(r.newValue) + '</b>'
					+ (r.detail ? '<div class="small">' + aiBotReviewEsc(r.detail) + '</div>' : '')
					+ (r.consent ? '<div class="small text-danger mt-1">Consent: “' + aiBotReviewEsc(r.consent) + '”</div>' : '');
			}
			var result = r.result === 'SUCCESS' ? '<span class="text-success">Done</span>' : r.result === 'DENIED' ? '<span class="text-warning">No right</span>'
				: '<span class="text-danger">Failed</span>';
			html += '<tr' + (r.critical ? ' style="background:#fff5f5"' : '') + '>'
				+ '<td class="aib-sr">' + (srFrom + i + 1) + '</td>'
				+ '<td class="aib-when">' + aiBotReviewEsc(r.dateText || '') + '</td>'
				+ '<td>' + aiBotReviewEsc(r.staff) + '</td>'
				+ '<td>' + (r.kind === 'EDIT' ? '<span class="badge badge-primary">Edit</span>' : '<span class="badge badge-light">View</span>')
				+ (r.critical ? ' <span class="badge badge-danger">Critical</span>' : '') + '</td>'
				+ '<td>' + aiBotReviewEsc(r.action) + '</td>'
				+ '<td>' + aiBotReviewEsc(about) + (r.entity && r.entityId ? '<div class="small text-muted">#' + aiBotReviewEsc(r.entityId) + '</div>' : '') + '</td>'
				+ '<td class="aib-long">' + change + '</td>'
				+ '<td>' + result + (r.message && r.result !== 'SUCCESS' ? '<div class="small">' + aiBotReviewEsc(r.message) + '</div>' : '') + '</td></tr>';
		});
		html += '</tbody></table></div>';
	}
	$('#aiBotReviewBody').html(html);
	if (res.timezone) { $('#aiBotReviewTz').text(res.timezone); }
	var pager = '<span class="text-muted mr-3">' + (res.total || 0) + ' entries</span>';
	if ((res.page || 0) > 0) {
		pager += '<button type="button" class="btn btn-sm btn-outline-secondary mr-2 aib-act-page" data-page="' + (res.page - 1) + '">Previous</button>';
	}
	if (((res.page || 0) + 1) * (res.pageSize || 25) < (res.total || 0)) {
		pager += '<button type="button" class="btn btn-sm btn-outline-secondary aib-act-page" data-page="' + (res.page + 1) + '">Next</button>';
	}
	$('#aiBotReviewPager').html(pager);
}

// Download requests from the chat: anyone with this page sees them; only users on the download approval list approve or reject.
function aiBotDownloadShow(res) {
	var status = AI_BOT_REVIEW.downloadStatus || 'PENDING';
	var head = '<div class="mb-2"><select id="aiBotDlStatus" class="form-control form-control-sm d-inline-block" style="width:auto">'
		+ [['PENDING', 'Waiting'], ['APPROVED', 'Approved'], ['DOWNLOADED', 'Downloaded'], ['REJECTED', 'Rejected'], ['EXPIRED', 'Expired'], ['ALL', 'All']].map(function (o) {
			return '<option value="' + o[0] + '"' + (o[0] === status ? ' selected' : '') + '>' + o[1] + '</option>';
		}).join('') + '</select>'
		+ (res.canDecide ? '' : ' <span class="text-muted small">Only users on the download approval list can approve.</span>') + '</div>';
	aibRenderTable('#aiBotReviewBody', {
		id: 'aiBotDownloadTable',
		head: [{ label: 'List' }, { label: 'Rows' }, { label: 'Requested by' }, { label: 'Requested on', cls: 'aib-when' },
			{ label: 'Status' }, { label: 'Decided' }, { label: '', cls: 'aib-acts', noSort: true }],
		rows: (res.rows || []).map(function (r) {
			var act = r.status === 'PENDING' && res.canDecide
				? '<button type="button" class="btn btn-sm btn-success mr-1 aib-dl-decide" data-id="' + r.id + '" data-approve="Y">Approve</button>'
					+ '<button type="button" class="btn btn-sm btn-outline-danger aib-dl-decide" data-id="' + r.id + '" data-approve="N">Reject</button>'
				: '';
			return [
				aiBotReviewEsc(r.title),
				{ html: aiBotReviewEsc(r.rows), sort: Number(r.rows) || 0 },
				aiBotReviewEsc(r.requestedBy),
				aibWhen(r.requestedOn, r.requestedOnSort),
				'<span class="badge badge-light">' + aiBotReviewEsc(r.status) + '</span>'
					+ (r.direct ? ' <small class="text-muted">own rights</small>' : ''),
				aiBotReviewEsc(r.decidedBy ? r.decidedBy + ', ' + r.decidedOn : ''),
				act
			];
		}),
		order: [[4, 'desc']],
		searchPlaceholder: 'Search list or requester\u2026',
		empty: 'No requests.',
		above: head
	});
}

function aiBotDownloadDecide(id, approve) {
	if (!confirm(approve ? 'Approve this download? Only the requester can download it, once, within 24 hours.' : 'Reject this download request?')) {
		return;
	}
	aiBotReviewPost('decide', { requestId: id, approve: approve }, function () { aiBotReviewOpen('DOWNLOADS', 0); }, 'dashboard/ai-bot/staff/download');
}

// Usage & cost: tokens and dollars per day from the bot's own answers; rupees only when AI_BOT_USD_INR is set.
function aiBotUsageNum(n) {
	return Number(n || 0).toLocaleString('en-US');
}

function aiBotUsageMoney(r, rate) {
	var text = '$' + Number(r.usd || 0).toFixed(2) + (rate > 0 && r.inr != null ? ' (₹' + aiBotUsageNum(r.inr) + ')' : '');
	return r.estimate ? text + ' <span class="text-muted" title="Cache tokens were not kept for these answers, so all input is priced as fresh input (an upper bound).">*</span>' : text;
}

function aiBotUsageTable(head, rows, cells) {
	if (!rows.length) {
		return '<div class="text-muted mb-3">No answers in this period.</div>';
	}
	// Totals per day, not a list of records, so no serial number and no search box here -
	// only the same look as the other tabs.
	return '<div class="table-responsive"><table class="table table-sm table-hover aib-tbl mb-3"><thead><tr>'
		+ head.map(function (h) { return '<th>' + h + '</th>'; }).join('')
		+ '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('')
		+ '</tbody></table></div>';
}

function aiBotUsageShow(res) {
	var u = res.usage || {};
	var rate = Number(u.usdToInr || 0);
	var t = u.total || {};
	var tokenCells = function (r) {
		return [aiBotUsageNum(r.answers), aiBotUsageNum(r.input), aiBotUsageNum(r.cacheRead), aiBotUsageNum(r.output), aiBotUsageMoney(r, rate)];
	};
	var tokenHead = ['Answers', 'Input tokens', 'From cache', 'Output tokens', 'Cost'];
	var budget = Number(u.dailyBudgetUsd || 0);
	var html = '<div class="form-inline mb-3">'
		+ '<label class="mr-2">From</label><input type="date" id="aiBotUsageFrom" class="form-control form-control-sm mr-2" value="' + aiBotReviewEsc(u.from) + '">'
		+ '<label class="mr-2">To</label><input type="date" id="aiBotUsageTo" class="form-control form-control-sm mr-2" value="' + aiBotReviewEsc(u.to) + '">'
		+ '<button type="button" class="btn btn-sm btn-primary mr-2" id="aiBotUsageApply">Show</button>'
		+ '<button type="button" class="btn btn-sm btn-outline-primary aib-usage-answers" data-page="0">Every question with its price</button></div>'
		+ '<div class="mb-3"><b>' + aiBotUsageMoney(t, rate) + '</b> for ' + aiBotUsageNum(t.answers) + ' answers · ' + aiBotUsageNum(t.input) + ' input tokens ('
		+ aiBotUsageNum(t.cacheRead) + ' from cache) · ' + aiBotUsageNum(t.output) + ' output tokens<br>'
		+ 'Today: $' + Number(u.todayUsd || 0).toFixed(2) + (budget > 0 ? ' of the $' + budget.toFixed(2) + ' daily limit' : ' (no daily limit set)') + '</div>'
		+ (u.estimated ? '<div class="alert alert-warning py-1">* Some days are an estimate: '
			+ (u.cacheSplitKept ? 'answers from before the cache tokens were kept' : 'cache tokens are not kept yet (run external-resource/63_14_0_AI_BOT.sql)')
			+ ' are priced as if all input were fresh, so the real cost is lower.</div>' : '')
		+ '<h6>Per day</h6>' + aiBotUsageTable(['Day'].concat(tokenHead), u.days || [], function (r) { return [aiBotReviewEsc(r.day)].concat(tokenCells(r)); })
		+ '<h6>By model</h6>' + aiBotUsageTable(['Model'].concat(tokenHead), u.models || [], function (r) { return [aiBotReviewEsc(r.model)].concat(tokenCells(r)); })
		+ '<h6>Staff and student chats</h6>' + aiBotUsageTable(['Chat'].concat(tokenHead), u.chats || [], function (r) { return [aiBotReviewEsc(r.chat)].concat(tokenCells(r)); })
		+ '<h6>Heaviest answers</h6>' + aiBotUsageTable(['When', 'Chat', 'Question', 'Input tokens', 'Output tokens', 'Cost'], u.heaviest || [], function (r) {
			return [aiBotReviewEsc(r.date), aiBotReviewEsc(r.chat), aiBotReviewEsc(r.question), aiBotUsageNum(r.input), aiBotUsageNum(r.output), aiBotUsageMoney(r, rate)];
		});
	$('#aiBotReviewBody').html(html);
}

// Every question of the period with its tokens and price, 50 a page, newest first.
function aiBotUsageAnswers(page) {
	var period = AI_BOT_REVIEW.usagePeriod || {};
	aiBotReviewPost('usage', $.extend({ view: 'answers', page: page }, period), function (res) {
		var a = res.answers || {};
		var rate = Number(a.usdToInr || 0);
		var rows = a.rows || [];
		var html = '<div class="mb-2"><button type="button" class="btn btn-sm btn-outline-secondary aib-usage-summary">Back to the summary</button> '
			+ '<span class="text-muted ml-2">' + aiBotReviewEsc(res.from) + ' to ' + aiBotReviewEsc(res.to) + ' · newest first</span></div>'
			+ aiBotUsageTable(['When', 'Chat', 'Who', 'Question', 'Input tokens', 'From cache', 'Output tokens', 'Tools', 'Price'], rows, function (r) {
				var price = '$' + Number(r.usd || 0).toFixed(4) + (rate > 0 && r.inr != null ? ' (₹' + Number(r.inr).toFixed(2) + ')' : '');
				return [aiBotReviewEsc(r.date), aiBotReviewEsc(r.chat), aiBotReviewEsc(r.who), aiBotReviewEsc(r.question), aiBotUsageNum(r.input),
					aiBotUsageNum(r.cacheRead), aiBotUsageNum(r.output), aiBotUsageNum(r.tools), r.estimate ? price + ' *' : price];
			})
			+ (rows.some(function (r) { return r.estimate; }) ? '<div class="text-muted small mb-2">* cache tokens not kept for this answer: all input priced as fresh input, so the real price is lower.</div>' : '');
		var pager = (page > 0 ? '<button type="button" class="btn btn-sm btn-outline-primary mr-2 aib-usage-answers" data-page="' + (page - 1) + '">Newer</button>' : '')
			+ (rows.length === Number(a.pageSize || 50) ? '<button type="button" class="btn btn-sm btn-outline-primary aib-usage-answers" data-page="' + (page + 1) + '">Older</button>' : '');
		$('#aiBotReviewBody').html(html);
		$('#aiBotReviewPager').html(pager);
	});
}
