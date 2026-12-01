/*
 * Reports › Workflow & AI (JS-rendered module, no JSP).
 *
 *  Tabs:
 *   - Connection: the AI on/off (off = workflow gets no student signals and cannot write AI results),
 *     whether the workflow key is set, the lead / demo message switch (School Settings › Workflow).
 *   - Endpoints: everything workflow-api calls here — what it pulls and pushes, with 90-day counts.
 *   - Data log: each call workflow-api made (90 days).
 *   - AI: what workflow's AI suggested / did for students (re-enrolment, booking trouble, at risk).
 *
 *  Rendered from adminController.js contentHandlers ('workflow-ai'). POSTs send plain JSON and
 *  override the global encrypt-wrap beforeSend (the controller reads @RequestBody directly).
 */

var __wfai = { tab: 'connection', summary: null, logOffset: 0, aiOffset: 0 };
var WFAI_PAGE = 50;

function wfaiUrl(action) {
	return BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/workflow-ai/' + action + '/' + UNIQUEUUID;
}

function wfaiEsc(v) {
	if (v === undefined || v === null) { return ''; }
	return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function wfaiDash(v) { return (v === undefined || v === null || v === '') ? '<span class="text-muted">—</span>' : wfaiEsc(v); }

function wfaiDate(ts) {
	if (!ts) { return ''; }
	var d = new Date(typeof ts === 'string' && ts.indexOf('T') < 0 ? ts.replace(' ', 'T') + 'Z' : ts);
	return isNaN(d.getTime()) ? wfaiEsc(ts) : d.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function wfaiPost(action, body) {
	return new Promise(function (resolve, reject) {
		$.ajax({
			url: wfaiUrl(action), type: 'POST', contentType: 'application/json',
			data: body ? JSON.stringify(body) : '{}', dataType: 'json', global: false,
			beforeSend: function (xhr) { xhr.setRequestHeader('UNIQUEUUID', UNIQUEUUID); },
			success: function (res) {
				if (res && res.status == '3') { redirectLoginPage(); return; }
				resolve(res);
			},
			error: function (xhr, s, e) { reject(e); }
		});
	});
}

/* ------------------------------------------------------------------ entry */
async function renderWorkflowAi(title, roleAndModule, schoolId, userId, userRole) {
	__wfai.tab = 'connection';
	wfaiInjectCss();
	try {
		customLoader(true);
		var sum = await wfaiPost('summary');
		customLoader(false);
		if (!sum || sum.status != '1') {
			$('#dashboardContentInHTML').html('<div class="main-card mb-3 card"><div class="card-body">'
				+ wfaiEsc((sum && sum.message) || 'Unable to load Workflow & AI. Please try again.') + '</div></div>');
			return;
		}
		__wfai.summary = sum;
		$('#dashboardContentInHTML').html(wfaiShell(title || 'Workflow & AI'));
		wfaiBind();
		wfaiShow('connection');
	} catch (e) {
		customLoader(false);
		showMessageTheme2(0, 'Unable to load Workflow & AI. Please check your connection and try again.');
	}
}

function wfaiInjectCss() {
	if ($('#workflowAiCss').length) { return; }
	$('head').append('<style id="workflowAiCss">'
		+ '.wfai-tabs .nav-link{cursor:pointer;color:var(--gray-dark)}'
		+ '.wfai-tabs .nav-link.active{color:var(--pc);border-bottom:2px solid var(--pc);font-weight:600}'
		+ '.wfai-row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid var(--light)}'
		+ '.wfai-row:last-child{border-bottom:0}'
		+ '.wfai-hint{font-size:12px;color:var(--gray)}'
		+ '.wfai-pill{display:inline-block;border-radius:10px;padding:1px 8px;font-size:11px;font-weight:600}'
		+ '.wfai-pill.ok{background:#e6f6ec;color:#1e7b3c}.wfai-pill.no{background:#fdecec;color:#b42318}.wfai-pill.mid{background:#eef0f4;color:#475467}'
		+ '.wfai-table td,.wfai-table th{font-size:13px;vertical-align:top}'
		+ '</style>');
}

function wfaiShell(title) {
	return '<div class="main-card mb-3 card"><div class="card-body">'
		+ '<h5 class="card-title mb-1">' + wfaiEsc(title) + '</h5>'
		+ '<div class="wfai-hint mb-3">What Workflow reads from and writes to this school, and what its AI did for students. '
		+ 'Student data stays here and in Workflow; it is never sent to the lead CRM.</div>'
		+ '<ul class="nav wfai-tabs mb-3">'
		+ '<li class="nav-item"><a class="nav-link" data-wfai-tab="connection">Connection</a></li>'
		+ '<li class="nav-item"><a class="nav-link" data-wfai-tab="endpoints">Endpoints</a></li>'
		+ '<li class="nav-item"><a class="nav-link" data-wfai-tab="logs">Data log</a></li>'
		+ '<li class="nav-item"><a class="nav-link" data-wfai-tab="ai">AI</a></li>'
		+ '</ul><div id="wfaiBody"></div></div></div>';
}

function wfaiBind() {
	$('#dashboardContentInHTML').off('.wfai')
		.on('click.wfai', '[data-wfai-tab]', function () { wfaiShow($(this).data('wfai-tab')); })
		.on('change.wfai', '#wfaiAiSwitch', function () { wfaiSaveSwitch($(this).is(':checked')); })
		.on('click.wfai', '#wfaiLogSearch', function () { wfaiLoadLogs(true); })
		.on('click.wfai', '#wfaiLogMore', function () { wfaiLoadLogs(false); })
		.on('change.wfai', '#wfaiAiKind', function () { wfaiLoadAi(true); })
		.on('click.wfai', '#wfaiAiMore', function () { wfaiLoadAi(false); });
}

function wfaiShow(tab) {
	__wfai.tab = tab;
	$('[data-wfai-tab]').removeClass('active');
	$('[data-wfai-tab="' + tab + '"]').addClass('active');
	if (tab === 'connection') { $('#wfaiBody').html(wfaiConnection(__wfai.summary.connection || {})); }
	if (tab === 'endpoints') { $('#wfaiBody').html(wfaiEndpoints(__wfai.summary.endpoints || [])); }
	if (tab === 'logs') {
		$('#wfaiBody').html('<div class="d-flex mb-2" style="gap:8px;max-width:520px">'
			+ '<input id="wfaiLogFilter" class="form-control form-control-sm" placeholder="Endpoint contains… e.g. student-ai">'
			+ '<button id="wfaiLogSearch" class="btn btn-sm btn-outline-secondary">Search</button></div>'
			+ '<table class="table table-sm wfai-table"><thead><tr><th>When</th><th>Call</th><th>Data</th><th>Result</th><th>Time</th></tr></thead>'
			+ '<tbody id="wfaiLogRows"></tbody></table><div id="wfaiLogFoot"></div>');
		wfaiLoadLogs(true);
	}
	if (tab === 'ai') {
		$('#wfaiBody').html('<div class="mb-2" style="max-width:260px"><select id="wfaiAiKind" class="form-control form-control-sm">'
			+ '<option value="">All kinds</option><option value="reenrolment">Re-enrolment</option>'
			+ '<option value="booking">Class booking trouble</option><option value="at_risk">At risk</option></select></div>'
			+ '<table class="table table-sm wfai-table"><thead><tr><th>When</th><th>Student</th><th>Kind</th><th>AI said</th><th>Done</th></tr></thead>'
			+ '<tbody id="wfaiAiRows"></tbody></table><div id="wfaiAiFoot"></div>');
		wfaiLoadAi(true);
	}
}

function wfaiPill(on, yes, no) { return '<span class="wfai-pill ' + (on ? 'ok' : 'no') + '">' + wfaiEsc(on ? yes : no) + '</span>'; }

function wfaiConnection(c) {
	return '<div style="max-width:760px">'
		+ '<div class="wfai-row"><div><b>Workflow AI for students</b><div class="wfai-hint">On: once a day Workflow reads students due to re-enrol, '
		+ 'with class booking trouble or at risk, and its AI suggests (or does, per Workflow › Settings › AI) the next step. '
		+ 'Off: Workflow gets no student signals.</div></div>'
		+ '<div class="custom-control custom-switch"><input type="checkbox" class="custom-control-input" id="wfaiAiSwitch"' + (c.aiEnabled ? ' checked' : '') + '>'
		+ '<label class="custom-control-label" for="wfaiAiSwitch"></label></div></div>'
		+ '<div class="wfai-row"><div><b>Workflow key</b><div class="wfai-hint">workflow.internal-api-key in this server\'s settings; Workflow sends it on every call.</div></div>'
		+ wfaiPill(c.internalKeySet, 'Set', 'Not set') + '</div>'
		+ '<div class="wfai-row"><div><b>Lead / demo messages</b><div class="wfai-hint">School Settings › Integration › Workflow. '
		+ wfaiDash(c.workflowUrl) + '</div></div>' + wfaiPill(c.leadMessagesByWorkflow, 'Sent by Workflow', 'Sent by leadapi') + '</div>'
		+ '</div>';
}

function wfaiEndpoints(rows) {
	var h = '<table class="table table-sm wfai-table"><thead><tr><th>Call</th><th>Data</th><th>What</th><th>Calls (90 days)</th><th>Last call</th></tr></thead><tbody>';
	rows.forEach(function (r) {
		h += '<tr><td><code>' + wfaiEsc(r.method) + ' ' + wfaiEsc(r.path) + '</code></td>'
			+ '<td><span class="wfai-pill ' + (r.direction === 'PUSH' ? 'ok' : 'mid') + '">' + (r.direction === 'PUSH' ? 'Workflow writes' : 'Workflow reads') + '</span></td>'
			+ '<td>' + wfaiEsc(r.what) + '</td>'
			+ '<td>' + wfaiEsc(r.calls || 0) + (Number(r.failed) > 0 ? ' <span class="wfai-pill no">' + wfaiEsc(r.failed) + ' failed</span>' : '') + '</td>'
			+ '<td>' + (r.lastCall ? wfaiDate(r.lastCall) : '<span class="text-muted">—</span>') + '</td></tr>';
	});
	return h + '</tbody></table>';
}

async function wfaiSaveSwitch(on) {
	try {
		var res = await wfaiPost('ai-switch', { enabled: on });
		if (!res || res.status != '1') { showMessageTheme2(0, (res && res.message) || 'Could not save'); $('#wfaiAiSwitch').prop('checked', !on); return; }
		__wfai.summary.connection.aiEnabled = res.aiEnabled;
		showMessageTheme2(1, on ? 'Workflow AI is on for students' : 'Workflow AI is off for students');
	} catch (e) {
		$('#wfaiAiSwitch').prop('checked', !on);
		showMessageTheme2(0, 'Could not save. Please try again.');
	}
}

async function wfaiLoadLogs(reset) {
	if (reset) { __wfai.logOffset = 0; $('#wfaiLogRows').html(''); }
	try {
		var res = await wfaiPost('logs', { offset: __wfai.logOffset, limit: WFAI_PAGE, endpoint: $('#wfaiLogFilter').val() || '' });
		if (!res || res.status != '1') { $('#wfaiLogFoot').html(wfaiEsc((res && res.message) || 'Could not load the log')); return; }
		var h = '';
		(res.rows || []).forEach(function (r) {
			var ok = Number(r.STATUS_CODE) < 400;
			h += '<tr><td>' + wfaiDate(r.CREATED_DATE) + '</td><td><code>' + wfaiEsc(r.METHOD) + ' ' + wfaiEsc(r.ENDPOINT) + '</code></td>'
				+ '<td>' + (r.DIRECTION === 'PUSH' ? 'Workflow wrote' : 'Workflow read') + '</td>'
				+ '<td><span class="wfai-pill ' + (ok ? 'ok' : 'no') + '">' + wfaiEsc(r.STATUS_CODE) + '</span></td>'
				+ '<td>' + wfaiEsc(r.DURATION_MS) + ' ms</td></tr>';
		});
		$('#wfaiLogRows').append(h);
		__wfai.logOffset += (res.rows || []).length;
		$('#wfaiLogFoot').html(res.hasMore ? '<button id="wfaiLogMore" class="btn btn-sm btn-outline-secondary">Load more</button>'
			: (__wfai.logOffset ? '' : '<div class="text-muted">No calls from Workflow in the last 90 days.</div>'));
	} catch (e) {
		$('#wfaiLogFoot').html('Could not load the log. Please try again.');
	}
}

var WFAI_KINDS = { reenrolment: 'Re-enrolment', booking: 'Class booking', at_risk: 'At risk' };

async function wfaiLoadAi(reset) {
	if (reset) { __wfai.aiOffset = 0; $('#wfaiAiRows').html(''); }
	try {
		var res = await wfaiPost('actions', { offset: __wfai.aiOffset, limit: WFAI_PAGE, kind: $('#wfaiAiKind').val() || '' });
		if (!res || res.status != '1') { $('#wfaiAiFoot').html(wfaiEsc((res && res.message) || 'Could not load')); return; }
		var h = '';
		(res.rows || []).forEach(function (r) {
			var status = r.STATUS === 'APPLIED' ? ['ok', 'Done: ' + (r.ACTION || '')] : r.STATUS === 'FAILED' ? ['no', 'Failed']
				: r.STATUS === 'DISMISSED' ? ['mid', 'Dismissed'] : ['mid', 'Suggested'];
			h += '<tr><td>' + wfaiDate(r.CREATED_DATE) + '</td><td>' + wfaiDash(r.USER_FULL_NAME) + '<div class="wfai-hint">#' + wfaiEsc(r.STUDENT_STANDARD_ID) + '</div></td>'
				+ '<td>' + wfaiEsc(WFAI_KINDS[r.KIND] || r.KIND) + '</td>'
				+ '<td>' + wfaiDash(r.SUMMARY) + (r.SUGGESTION ? '<div class="wfai-hint">Next: ' + wfaiEsc(r.SUGGESTION) + '</div>' : '') + '</td>'
				+ '<td><span class="wfai-pill ' + status[0] + '">' + wfaiEsc(status[1]) + '</span><div class="wfai-hint">'
				+ (r.DECIDED_BY ? 'by ' + wfaiEsc(r.DECIDED_BY) + ' · ' : '') + wfaiEsc(r.MODEL || '') + '</div></td></tr>';
		});
		$('#wfaiAiRows').append(h);
		__wfai.aiOffset += (res.rows || []).length;
		$('#wfaiAiFoot').html(res.hasMore ? '<button id="wfaiAiMore" class="btn btn-sm btn-outline-secondary">Load more</button>'
			: (__wfai.aiOffset ? '' : '<div class="text-muted">Nothing from the AI yet. Turn it on in Connection, and in Workflow › Settings › AI.</div>'));
	} catch (e) {
		$('#wfaiAiFoot').html('Could not load. Please try again.');
	}
}
