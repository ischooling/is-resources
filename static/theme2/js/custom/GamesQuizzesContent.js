/*
 * Manage Students → Games & Quizzes (PAGE_LINK games-quizzes), for SUPER_ADMIN and DIRECTOR.
 *   Report:   for a date range, what teachers shared and which games and assignments finished, with students.
 *   Users:    who has access (QUIZ_USER), narrowed by role, access, sync and how they were added.
 *   Settings: this system's base address and the on/off switch, then the values to copy into Quiz.
 * Everything from the server goes on the page with textContent. The server checks the role on every call.
 */
var GamesQuizzes = (function () {
	function api(path) {
		return BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/api/v1/quizzes-games/admin/' + path;
	}

	function el(tag, attrs, text) {
		var e = document.createElement(tag);
		Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
		if (text != null) e.textContent = text;
		return e;
	}

	function call(path, method, body) {
		return fetch(api(path), {
			method: method || 'GET', credentials: 'same-origin',
			headers: body ? { 'Content-Type': 'application/json' } : undefined,
			body: body ? JSON.stringify(body) : undefined
		}).then(function (r) {
			return r.json().catch(function () { return {}; }).then(function (d) {
				if (!r.ok) throw new Error(d.message || 'That did not work. Please try again.');
				return d;
			});
		});
	}

	function notice(box, ok, text) {
		box.textContent = text;
		box.className = 'alert ' + (ok ? 'alert-success' : 'alert-danger');
		box.hidden = !text;
	}

	function field(form, id, label, value, hint, attrs) {
		var wrap = el('div', { 'class': 'form-group' });
		wrap.appendChild(el('label', { 'for': id }, label));
		if (hint) wrap.appendChild(el('p', { 'class': 'text-muted small', id: id + '-hint' }, hint));
		var input = el('input', Object.assign({ id: id, type: 'text', 'class': 'form-control', autocapitalize: 'off',
			autocorrect: 'off', spellcheck: 'false' }, attrs || {}));
		if (hint) input.setAttribute('aria-describedby', id + '-hint');
		input.value = value || '';
		wrap.appendChild(input);
		form.appendChild(wrap);
		return input;
	}

	function copyRow(list, label, value) {
		var row = el('div', { 'class': 'mb-3' });
		row.appendChild(el('div', { 'class': 'font-weight-bold' }, label));
		var code = el(value && value.indexOf('\n') >= 0 ? 'pre' : 'code', { 'class': 'd-block', style: 'white-space:pre-wrap;overflow-wrap:anywhere' },
			value || '(not set on this server yet)');
		row.appendChild(code);
		if (value) {
			var btn = el('button', { type: 'button', 'class': 'btn btn-sm btn-light mt-1' }, 'Copy');
			btn.addEventListener('click', function () {
				navigator.clipboard.writeText(value).then(function () { btn.textContent = 'Copied'; },
					function () { btn.textContent = 'Select and copy it yourself'; });
			});
			row.appendChild(btn);
		}
		list.appendChild(row);
	}

	/** Settings: the base address and the switch in one section, the values to copy into Quiz in the other. */
	function renderSettings(panel, data, which) {
		panel.textContent = '';
		var box = el('div', { role: 'status', hidden: '' });
		var sub = el('div', { role: 'tabpanel', id: 'gq-settings-panel', tabindex: '0' });
		var strip = tabStrip('gq-set-', [['base', 'System Base Address'], ['copy', 'Copy these into Quiz']], sub,
			function (chosen) {
				sub.textContent = '';
				if (chosen === 'copy') {
					renderCopyIntoQuiz(sub, data);
				} else {
					renderBaseAddress(panel, sub, box, data);
				}
			}, true);
		panel.appendChild(strip.element);
		panel.appendChild(box);
		panel.appendChild(sub);
		strip.choose(which || 'base');
		return box;
	}

	/** The second settings section: what to type into Quiz's "Your school's own system" page. */
	function renderCopyIntoQuiz(sub, data) {
		sub.appendChild(el('p', { 'class': 'text-muted' }, 'In Quiz: Get started → Your school\'s own system.'));
		var c = data.forQuiz || {};
		copyRow(sub, 'Issuer', c.issuer);
		copyRow(sub, 'Public key', c.publicKeyPem);
		copyRow(sub, 'Sign-in address', c.signInUrl);
		copyRow(sub, 'Roster address', c.rosterUrl);
		copyRow(sub, 'Events address', c.eventsUrl);
	}

	/** The first settings section: this system's base address, the school's id in Quiz, and the on/off switch. */
	function renderBaseAddress(panel, sub, box, data) {
		if (!data.keyPresent) {
			sub.appendChild(el('div', { 'class': 'alert alert-warning' },
				'This server has no Quiz signing key yet (QUIZ_SSO_PRIVATE_KEY). Ask IT to set it; until then Games & Quizzes stays off.'));
		}
		if (!data.issuerBaseSet) {
			sub.appendChild(el('div', { 'class': 'alert alert-warning' },
				'This system has no base address yet. Type it in the first box below and save; until then Games & Quizzes stays off.'));
		}
		var form = el('form', { novalidate: '' });
		// One base address: the issuer and the sign-in, roster and events addresses below are all built from it.
		var baseUrl = field(form, 'gq-base', 'This system\'s base address', data.baseUrl,
			'The public https:// address Quiz reaches this system on. The issuer and the sign-in, roster and events addresses below are built from it.'
			+ (data.baseUrlDefault ? ' Leave it empty to use this server\'s own: ' + data.baseUrlDefault : ''),
			{ inputmode: 'url', placeholder: data.baseUrlDefault || 'https://sms.yourschool.org' });
		var tenant = field(form, 'gq-tenant', 'School id in Quiz', data.tenantId,
			'Shown on Quiz\'s "Your school\'s own system" page.', { maxlength: '36' });
		var apiUrl = field(form, 'gq-api', 'Quiz address', data.apiUrl,
			'For example https://app.quiz.com', { type: 'url', maxlength: '255' });
		var webUrl = field(form, 'gq-web', 'Quiz web address', data.webUrl,
			'Usually the same as the Quiz address.', { type: 'url', maxlength: '255' });
		var onWrap = el('div', { 'class': 'form-check mb-3' });
		var on = el('input', { id: 'gq-on', type: 'checkbox', 'class': 'form-check-input' });
		on.checked = !!data.activated;
		onWrap.appendChild(on);
		onWrap.appendChild(el('label', { 'for': 'gq-on', 'class': 'form-check-label' }, 'Games & Quizzes is on for this school'));
		form.appendChild(onWrap);
		var save = el('button', { type: 'submit', 'class': 'btn btn-primary' }, 'Save');
		form.appendChild(save);
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			save.disabled = true;
			call('connection', 'PUT', { tenantId: tenant.value, apiUrl: apiUrl.value, webUrl: webUrl.value, activated: on.checked, baseUrl: baseUrl.value })
				.then(function (d) { notice(renderSettings(panel, d, 'base'), true, 'Saved.'); })
				.catch(function (err) { notice(box, false, err.message); save.disabled = false; });
		});
		sub.appendChild(form);
	}

	/** What the Users tab can be narrowed by: [parameter, label, [value, label]…]. "any" means that filter is off. */
	var USER_FILTERS = [
		['role', 'Role here', [['any', 'Any'], ['STUDENT', 'Students'], ['TEACHER', 'Teachers']]],
		['quizRole', 'Quiz role', [['any', 'Any'], ['STUDENT', 'Student'], ['TEACHER', 'Teacher'], ['ADMIN', 'Admin']]],
		['access', 'Access', [['any', 'Any'], ['on', 'Switched on'], ['off', 'Switched off']]],
		['sync', 'Copied to Quiz', [['any', 'Any'], ['SYNCED', 'Copied'], ['PENDING', 'Waiting'], ['FAILED', 'Failed']]],
		['added', 'Added', [['any', 'Any'], ['sms', 'From this system'], ['hand', 'By hand']]]
	];

	function select(bar, id, label, options, value, onChange) {
		var wrap = el('div', { 'class': 'form-group' });
		wrap.appendChild(el('label', { 'for': id }, label));
		var box = el('select', { id: id, 'class': 'form-control' });
		options.forEach(function (o) {
			var opt = el('option', { value: o[0] }, o[1]);
			if (o[0] === value) opt.setAttribute('selected', '');
			box.appendChild(opt);
		});
		box.addEventListener('change', onChange);
		wrap.appendChild(box);
		bar.appendChild(wrap);
		return box;
	}

	function syncLabel(status) {
		return status === 'SYNCED' ? 'Copied' : status === 'PENDING' ? 'Waiting' : status === 'FAILED' ? 'Failed' : (status || '');
	}

	function renderUsers(panel) {
		screenStyles();
		panel.textContent = '';
		var box = el('div', { role: 'status', hidden: '' });
		panel.appendChild(box);
		var add = el('form', { 'class': 'mb-3', novalidate: '' });
		var email = field(add, 'gq-admin-email', 'Add a Quiz admin (their email here)', '',
			'Quiz admins can change the school\'s Quiz settings, so add only people who need it.', { type: 'email' });
		var addBtn = el('button', { type: 'submit', 'class': 'btn btn-primary' }, 'Add admin');
		add.appendChild(addBtn);
		add.addEventListener('submit', function (e) {
			e.preventDefault();
			addBtn.disabled = true;
			call('admins', 'POST', { email: email.value })
				.then(function () { email.value = ''; addBtn.disabled = false; notice(box, true, 'Added as a Quiz admin.'); load(0); })
				.catch(function (err) { addBtn.disabled = false; notice(box, false, err.message); });
		});
		panel.appendChild(add);

		// Every filter is applied by the server, over everyone in the school, not over the page on screen.
		var chosen = { search: '', role: 'any', quizRole: 'any', access: 'any', sync: 'any', added: 'any' };
		var bar = el('form', { 'class': 'gq-f', role: 'search' });
		var q = field(bar, 'gq-search', 'Name or email', '', null, { type: 'search', placeholder: 'Anyone' });
		var pickers = USER_FILTERS.map(function (f) {
			return select(bar, 'gq-f-' + f[0], f[1], f[2], chosen[f[0]], function () {
				chosen[f[0]] = this.value;
				load(0);
			});
		});
		var go = el('div', { 'class': 'gq-f-go' });
		go.appendChild(el('button', { type: 'submit', 'class': 'btn btn-primary' }, 'Search'));
		var clear = el('button', { type: 'button', 'class': 'btn btn-light' }, 'Clear filters');
		go.appendChild(clear);
		bar.appendChild(go);
		bar.addEventListener('submit', function (e) {
			e.preventDefault();
			chosen.search = q.value;
			load(0);
		});
		clear.addEventListener('click', function () {
			q.value = '';
			chosen.search = '';
			USER_FILTERS.forEach(function (f, i) {
				chosen[f[0]] = 'any';
				pickers[i].value = 'any';
			});
			load(0);
		});
		panel.appendChild(bar);

		var count = el('p', { 'class': 'gq-f-count', role: 'status' });
		panel.appendChild(count);
		var table = el('table', { 'class': 'table table-sm' });
		var head = el('tr');
		['Name', 'Email', 'Role here', 'Quiz role', 'Copied to Quiz', 'Access'].forEach(function (h) { head.appendChild(el('th', { scope: 'col' }, h)); });
		table.appendChild(el('thead')).appendChild(head);
		var body = table.appendChild(el('tbody'));
		var wrap = el('div', { style: 'overflow-x:auto' });
		wrap.appendChild(table);
		panel.appendChild(wrap);
		var more = el('button', { type: 'button', 'class': 'btn btn-light mt-2' }, 'Show more');
		more.hidden = true;
		panel.appendChild(more);

		function narrowed() {
			return chosen.search !== '' || USER_FILTERS.some(function (f) { return chosen[f[0]] !== 'any'; });
		}

		function row(u) {
			var tr = el('tr');
			tr.appendChild(el('td', null, u.name || ''));
			tr.appendChild(el('td', null, u.email || ''));
			tr.appendChild(el('td', null, u.smsRole || ''));
			tr.appendChild(el('td', null, u.role + (u.addedByHand ? ' (by hand)' : '')));
			var sync = el('td', { title: u.syncError || '' }, syncLabel(u.syncStatus));
			tr.appendChild(sync);
			var td = el('td');
			var btn = el('button', { type: 'button', 'class': 'btn btn-sm ' + (u.active ? 'btn-light' : 'btn-primary') },
				u.active ? 'Switch off' : 'Switch on');
			btn.setAttribute('aria-label', (u.active ? 'Switch off ' : 'Switch on ') + (u.name || 'this person'));
			btn.addEventListener('click', function () {
				btn.disabled = true;
				call('users/' + u.userId + '/active', 'POST', { active: !u.active })
					.then(function () {
						u.active = !u.active;
						btn.disabled = false;
						btn.textContent = u.active ? 'Switch off' : 'Switch on';
						btn.className = 'btn btn-sm ' + (u.active ? 'btn-light' : 'btn-primary');
						btn.setAttribute('aria-label', (u.active ? 'Switch off ' : 'Switch on ') + (u.name || 'this person'));
						// The server marks them to be copied to Quiz again, so the row says so without a reload.
						sync.textContent = syncLabel('PENDING');
						notice(box, true, (u.name || 'That person') + (u.active ? ' is switched on.' : ' is switched off.'));
					})
					.catch(function (err) { btn.disabled = false; notice(box, false, err.message); });
			});
			td.appendChild(btn);
			tr.appendChild(td);
			body.appendChild(tr);
		}

		function query(page) {
			var parts = ['page=' + page];
			if (chosen.search) parts.push('search=' + encodeURIComponent(chosen.search));
			USER_FILTERS.forEach(function (f) {
				if (chosen[f[0]] !== 'any') parts.push(f[0] + '=' + encodeURIComponent(chosen[f[0]]));
			});
			return 'users?' + parts.join('&');
		}

		function load(page) {
			if (page === 0) body.textContent = '';
			more.hidden = true;
			count.textContent = 'Loading…';
			call(query(page))
				.then(function (d) {
					d.users.forEach(row);
					var shown = body.children.length;
					// An older server on this node sends no total; then say only what is on screen.
					if (typeof d.total !== 'number') {
						count.textContent = shown ? 'Showing ' + shown + (shown === 1 ? ' person.' : ' people.')
							: 'Nobody to show.';
						more.hidden = !d.more;
						more.onclick = function () { load((d.page || 0) + 1); };
						return;
					}
					count.textContent = d.total === 0
						? (narrowed() ? 'Nobody matches these filters. Widen one of them, or clear the filters.'
							: 'Nobody yet: people get access on their first visit to their dashboard.')
						: 'Showing ' + shown + ' of ' + d.total + (d.total === 1 ? ' person' : ' people')
							+ (narrowed() ? ' that match these filters.' : ' with access.');
					more.hidden = !d.more;
					more.onclick = function () {
						more.disabled = true;
						load(d.page + 1);
						more.disabled = false;
					};
				})
				.catch(function (err) {
					count.textContent = '';
					notice(box, false, err.message);
				});
		}
		load(0);
	}

	/** A local calendar day as the yyyy-mm-dd a date input takes. */
	function dayValue(d) {
		return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
	}

	/** A date input's value as the start or the end of that day, in this person's own time zone. */
	function dayInstant(value, end) {
		var p = (value || '').split('-');
		if (p.length !== 3) return null;
		var d = end ? new Date(+p[0], +p[1] - 1, +p[2], 23, 59, 59, 999) : new Date(+p[0], +p[1] - 1, +p[2]);
		return isNaN(d.getTime()) ? null : d;
	}

	function dayText(d) {
		return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
	}

	function momentText(instant) {
		return new Date(instant).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
	}

	/** The chosen days as whole UTC days, which is how Quiz counts, so its own reports page shows the same number. */
	function utcDays(range) {
		var dayAfter = new Date(range.to + 'T00:00:00Z');
		dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
		return '?from=' + range.from + 'T00:00:00Z&to=' + dayAfter.toISOString();
	}

	/** This screen's own look, added once. Colours come from the school's theme variables. */
	function screenStyles() {
		if (document.getElementById('gq-report-style')) return;
		var s = el('style', { id: 'gq-report-style' });
		s.textContent = [
			'.gq-r,.gq-tabs,.gq-f{--gq-line:rgba(0,27,71,.1);--gq-ink:var(--sc,#001b47)}',
			// Tabs: the chosen one is marked by an underline as well as colour, so it reads in forced-colours mode too.
			'.gq-tabs{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;border-bottom:1px solid var(--gq-line);margin-bottom:1.25rem}',
			'.gq-tabs button{position:relative;border:0;background:none;color:var(--gq-ink);font-weight:600;font-size:1rem;padding:.6rem .15rem;min-height:44px;cursor:pointer}',
			'.gq-tabs button:hover{color:var(--pc,#007fff)}',
			'.gq-tabs button[aria-selected=true]{color:var(--pc,#007fff);font-weight:700}',
			'.gq-tabs button[aria-selected=true]::after{content:"";position:absolute;inset:auto 0 -1px;border-block-end:3px solid var(--pc,#007fff)}',
			'.gq-tabs.gq-sub{border-bottom:0;gap:.25rem .9rem;margin-bottom:1rem}',
			'.gq-tabs.gq-sub button{font-size:.95rem}',
			// The Users tab's filter bar, laid out like the Report tab's date bar.
			'.gq-f{display:flex;flex-wrap:wrap;gap:.75rem 1rem;align-items:flex-end;padding:1rem;border-radius:16px;background:var(--plc,#eaf2fa);margin-bottom:1rem}',
			'.gq-f .form-group{margin-bottom:0;min-width:150px}',
			'.gq-f label{font-weight:600;color:var(--gq-ink);margin-bottom:.2rem;display:block}',
			'.gq-f select,.gq-f input{min-height:40px}',
			'.gq-f-go{display:flex;gap:.5rem;align-items:flex-end;margin-left:auto}',
			'.gq-f-count{color:#495057;margin:0 .1rem .75rem}',
			// The Report tab: quiet surfaces, one accent colour, and the numbers in three groups.
			'.gq-r{font-size:.925rem;line-height:1.45;color:var(--gq-ink)}',
			'.gq-r-bar{display:flex;flex-wrap:wrap;gap:.75rem 1.5rem;align-items:center;justify-content:space-between;margin-bottom:1rem}',
			'.gq-r-range{margin:0;font-size:1.05rem;font-weight:700}',
			'.gq-r-chips{display:flex;flex-wrap:wrap;gap:2px;padding:3px;border-radius:10px;background:rgba(0,27,71,.06)}',
			'.gq-r-chip{border:0;background:none;color:var(--gq-ink);font-weight:600;font-size:.875rem;border-radius:8px;padding:.35rem .9rem;min-height:38px;cursor:pointer}',
			'.gq-r-chip:hover{background:rgba(255,255,255,.7)}',
			'.gq-r-chip[aria-pressed=true]{background:#fff;color:#000;box-shadow:0 1px 3px rgba(0,27,71,.22)}',
			'.gq-r-chip:focus-visible,.gq-r summary:focus-visible,.gq-r-scroll:focus-visible{outline:2px solid var(--pc,#007fff);outline-offset:2px}',
			'.gq-r-dates{display:flex;flex-wrap:wrap;gap:.75rem;align-items:flex-end;flex-basis:100%}',
			'.gq-r-dates[hidden]{display:none}',
			'.gq-r-dates .form-group{margin-bottom:0}',
			'.gq-r-dates label{font-weight:600;font-size:.85rem;margin-bottom:.2rem}',
			'.gq-r-groups{display:grid;grid-template-columns:2fr 3fr 2fr;gap:1rem}',
			'.gq-r-group{background:#fff;border:1px solid var(--gq-line);border-radius:12px;padding:1rem 0 1.1rem}',
			'.gq-r-group h3{margin:0 0 .75rem;padding:0 1.15rem;font-size:.85rem;font-weight:600;color:#495057}',
			'.gq-r-stats{display:flex}',
			'.gq-r-stat{flex:1 1 0;min-width:0;padding:0 1.15rem}',
			'.gq-r-stat+.gq-r-stat{border-left:1px solid var(--gq-line)}',
			'.gq-r-num{font-size:1.75rem;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}',
			'.gq-r-lab{font-weight:600;margin-top:.1rem}',
			'.gq-r-sub{font-size:.82rem;color:#495057;margin-top:.15rem;min-height:2.4em}',
			'.gq-r-about{margin-top:.75rem;font-size:.85rem;color:#495057}',
			'.gq-r-about summary{display:inline-block;padding:.4rem .15rem;font-weight:600;color:var(--gq-ink);cursor:pointer;text-decoration:underline;text-underline-offset:3px}',
			'.gq-r-about p{margin:.25rem .15rem 0;max-width:75ch}',
			'.gq-r-card{background:#fff;border:1px solid var(--gq-line);border-radius:12px;margin-top:1rem;overflow:hidden}',
			'.gq-r-card h3{margin:0;padding:1rem 1.15rem .1rem;font-size:1rem;font-weight:700}',
			'.gq-r-card>p{margin:0;padding:0 1.15rem .85rem;color:#495057;font-size:.85rem}',
			'.gq-r-scroll{overflow-x:auto}',
			'.gq-r table{width:100%;border-collapse:collapse;margin:0}',
			'.gq-r thead th{background:rgba(0,27,71,.03);color:#495057;font-size:.8rem;font-weight:600;text-align:left;padding:.55rem 1.15rem;white-space:nowrap;border:0;border-block:1px solid var(--gq-line)}',
			'.gq-r tbody th,.gq-r tbody td{padding:.6rem 1.15rem;border:0;border-top:1px solid var(--gq-line);font-weight:400;vertical-align:middle;text-align:left}',
			'.gq-r tbody tr:first-child>*{border-top:0}',
			'.gq-r tbody th{font-weight:600}',
			'.gq-r tbody tr:hover{background:rgba(0,27,71,.025)}',
			'.gq-r thead th.gq-r-n,.gq-r tbody td.gq-r-n{text-align:right;font-variant-numeric:tabular-nums}',
			'.gq-r-pill{display:inline-block;border-radius:6px;padding:.1rem .5rem;font-size:.82rem;font-weight:700;color:#000;background:var(--plc,#eaf2fa);white-space:nowrap}',
			'.gq-r-pill.gq-r-game{background:var(--flc,#fef5da)}',
			'.gq-r-small{display:block;font-size:.82rem;color:#495057;font-weight:400}',
			'.gq-r-meter{display:flex;align-items:center;gap:.6rem;min-width:130px}',
			'.gq-r-meter span{font-variant-numeric:tabular-nums;min-width:3.2em}',
			'.gq-r-meter i{flex:1;max-width:110px;height:6px;border-radius:999px;background:var(--gq-line);overflow:hidden;display:block}',
			'.gq-r-meter b{display:block;height:100%;border-radius:999px;background:var(--pc,#007fff)}',
			'@media (max-width:1100px){.gq-r-groups{grid-template-columns:1fr 1fr}.gq-r-group:nth-child(2){grid-column:1/-1;grid-row:2}}',
			// On a phone each table row becomes a small block, every value beside its column name.
			'@media (max-width:640px){.gq-r-groups{display:block}.gq-r-group+.gq-r-group{margin-top:.75rem}',
			'.gq-r-stat,.gq-r-group h3{padding-inline:.85rem}.gq-r-chips{width:100%;flex-wrap:nowrap}.gq-r-chip{flex:1 1 auto;min-height:44px;padding-inline:.2rem;font-size:.8rem}',
			'.gq-r thead{display:none}.gq-r table,.gq-r tbody,.gq-r tr,.gq-r tbody th,.gq-r tbody td{display:block}',
			'.gq-r tbody tr{padding:.75rem 1.15rem;border-top:1px solid var(--gq-line)}.gq-r tbody th,.gq-r tbody td{border:0;padding:.15rem 0}',
			'.gq-r tbody td[data-label],.gq-r tbody td.gq-r-n{display:flex;justify-content:space-between;gap:1rem;text-align:right}',
			'.gq-r tbody td[data-label]::before{content:attr(data-label);color:#495057;text-align:left}.gq-r-meter{justify-content:flex-end}.gq-r-meter i{flex:0 0 70px}}',
			'.gq-r-empty{padding:1.25rem 1.15rem;color:#495057}',
			'.gq-r-more{margin:.75rem 1.15rem}'
		].join('');
		document.head.appendChild(s);
	}

	function gradeLabel(grade) {
		return grade == null ? 'Not set' : (grade === 0 ? 'Kindergarten' : 'Grade ' + grade);
	}

	function pill(text, extra) {
		return el('span', { 'class': 'gq-r-pill' + (extra ? ' ' + extra : '') }, text);
	}

	/** The course a quiz is filed under in Quiz, with its subject below; the subject alone when it has no course. */
	function courseCell(course, subject) {
		var box = el('span', null, course || subject || 'Not set');
		if (course && subject) box.appendChild(el('span', { 'class': 'gq-r-small' }, subject));
		return box;
	}

	/** A percent as a number and a bar; the number carries the meaning, the bar only repeats it. */
	function meter(percent) {
		var p = Math.max(0, Math.min(100, Number(percent) || 0));
		var box = el('div', { 'class': 'gq-r-meter' });
		box.appendChild(el('span', null, (Math.round(p * 10) / 10) + '%'));
		var track = el('i', { 'aria-hidden': 'true' });
		track.appendChild(el('b', { style: 'width:' + p + '%' }));
		box.appendChild(track);
		return box;
	}

	/** A titled card holding one table. {@code columns}: [heading, isNumber]. Returns the table body. */
	function reportTable(panel, heading, about, columns) {
		var id = 'gq-report-' + heading.toLowerCase().replace(/[^a-z]+/g, '-');
		var card = el('section', { 'class': 'gq-r-card', 'aria-labelledby': id });
		card.appendChild(el('h3', { id: id }, heading));
		card.appendChild(el('p', null, about));
		var table = el('table');
		var head = el('tr');
		columns.forEach(function (c) { head.appendChild(el('th', c[1] ? { scope: 'col', 'class': 'gq-r-n' } : { scope: 'col' }, c[0])); });
		table.appendChild(el('thead')).appendChild(head);
		var body = table.appendChild(el('tbody'));
		body.gqColumns = columns;
		// Scrolls sideways on a narrow screen; focusable so a keyboard can scroll it too.
		var wrap = el('div', { 'class': 'gq-r-scroll', tabindex: '0', role: 'region', 'aria-labelledby': id });
		wrap.appendChild(table);
		card.appendChild(wrap);
		panel.appendChild(card);
		return body;
	}

	/** One row; a cell is text or an element. The first cell is the row's header. */
	function reportRow(body, cells) {
		var tr = el('tr');
		cells.forEach(function (c, i) {
			var numeric = body.gqColumns[i][1];
			var td = el(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : (numeric ? { 'class': 'gq-r-n' } : null));
			if (c && c.nodeType) td.appendChild(c); else td.textContent = c == null ? '' : String(c);
			if (i > 0) td.setAttribute('data-label', body.gqColumns[i][0]);
			tr.appendChild(td);
		});
		body.appendChild(tr);
	}

	function emptyRow(body, text) {
		var tr = el('tr');
		tr.appendChild(el('td', { colspan: String(body.gqColumns.length), 'class': 'gq-r-empty' }, text));
		body.appendChild(tr);
	}

	function activityRows(body, rows) {
		rows.forEach(function (a) {
			var game = a.source !== 'ASSIGNMENT';
			reportRow(body, [momentText(a.finishedAt), a.quizTitle || '(no title)',
				pill(game ? 'Live game' : 'Assignment', game ? 'gq-r-game' : ''), pill(gradeLabel(a.grade)),
				courseCell(a.course, a.subject), a.students, meter(a.averagePercent)]);
		});
	}

	/** The server lists at most this many teachers who shared (TEACHER_LIMIT in QuizzesGamesReportService). */
	var MOST_SHARERS_LISTED = 200;

	/**
	 * The Teachers table: who shared quizzes from here, joined with who created them in Quiz. {@code authors} is null
	 * until Quiz answers; {@code pending} is what the created column says until then.
	 */
	function teacherRows(body, sharers, authors, pending) {
		body.textContent = '';
		var createdBySub = {};
		(authors || []).forEach(function (a) { if (a.sub) createdBySub[a.sub] = a.created; });
		var sharerSubs = {};
		sharers.forEach(function (r) {
			if (r.sub) sharerSubs[r.sub] = true;
			reportRow(body, [r.teacherName || '(name not found)', authors ? createdBySub[r.sub] || 0 : pending, r.shares,
				r.studentsInvited, r.studentsJoined, meter(r.studentsInvited ? r.studentsJoined * 100 / r.studentsInvited : 0),
				momentText(r.lastSharedAt)]);
		});
		// With a full list, someone missing from it may still have shared, so the row must not say they did not.
		var listMayBeCut = sharers.length >= MOST_SHARERS_LISTED;
		var count = listMayBeCut ? '–' : 0;
		var shared = listMayBeCut ? 'Not in the first ' + MOST_SHARERS_LISTED : 'Nothing shared';
		(authors || []).forEach(function (a) {
			if (!sharerSubs[a.sub]) {
				reportRow(body, [a.name || '(name not found)', a.created, count, count, count, shared, shared]);
			}
		});
		if (!body.rows.length) {
			emptyRow(body, authors ? 'Nobody created or shared a quiz between these dates.'
				: 'No teacher shared a quiz from here between these dates.');
		}
	}

	/** One number with its name and a line that explains it. */
	function stat(label, number, below) {
		var box = el('div', { 'class': 'gq-r-stat' });
		box.appendChild(el('div', { 'class': 'gq-r-num' }, String(number)));
		box.appendChild(el('div', { 'class': 'gq-r-lab' }, label));
		box.appendChild(el('div', { 'class': 'gq-r-sub' }, below));
		return box;
	}

	function statGroup(heading, stats) {
		var group = el('section', { 'class': 'gq-r-group' });
		group.appendChild(el('h3', null, heading));
		var row = el('div', { 'class': 'gq-r-stats' });
		stats.forEach(function (s) { row.appendChild(s); });
		group.appendChild(row);
		return group;
	}

	/** Asks Quiz how many quizzes were created and fills in that number and the Teachers table when it answers. */
	function showQuizzesCreated(created, teachers, sharers, days) {
		var number = created.querySelector('.gq-r-num');
		var below = created.querySelector('.gq-r-sub');
		number.textContent = '…';
		below.textContent = 'asking Quiz';
		teacherRows(teachers, sharers, null, '…');
		call('report/created' + days).then(function (d) {
			number.textContent = d.created;
			below.textContent = d.created ? d.published + ' published, ' + (d.created - d.published) + ' not published yet'
				: 'nobody created a quiz in these days';
			teacherRows(teachers, sharers, d.authors);
		}).catch(function (err) {
			number.textContent = '–';
			below.textContent = err.message + ' The rest of the report is complete. ';
			teacherRows(teachers, sharers, null, '–');
			var again = el('button', { type: 'button', 'class': 'btn btn-light btn-sm' }, 'Try again');
			again.addEventListener('click', function () { showQuizzesCreated(created, teachers, sharers, days); });
			below.appendChild(again);
		});
	}

	/** The Report tab's quick ranges: [key, label, days back the range starts, days back it ends]. */
	var REPORT_PRESETS = [['today', 'Today', 0, 0], ['yesterday', 'Yesterday', 1, 1], ['week', 'Week', 6, 0],
		['month', 'Month', 29, 0]];

	/** Week is the last seven days up to today, Month the last thirty; both count today in. */
	function presetRange(p) {
		var now = new Date();
		var start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - p[2]);
		var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - p[3]);
		return { from: dayValue(start), to: dayValue(end), preset: p[0] };
	}

	function presetByKey(key) {
		var found = REPORT_PRESETS.filter(function (p) { return p[0] === key; })[0];
		return presetRange(found || REPORT_PRESETS[3]);
	}

	function renderReport(panel, range) {
		screenStyles();
		if (!range) range = presetByKey('month');
		panel.textContent = '';
		var root = el('div', { 'class': 'gq-r' });
		panel.appendChild(root);

		var bar = el('form', { 'class': 'gq-r-bar', novalidate: '' });
		var firstDay = dayInstant(range.from, false);
		var lastDay = dayInstant(range.to, true);
		bar.appendChild(el('p', { 'class': 'gq-r-range' }, !firstDay || !lastDay ? 'Choose the dates'
			: range.from === range.to ? dayText(firstDay) : dayText(firstDay) + ' – ' + dayText(lastDay)));
		var chips = el('div', { 'class': 'gq-r-chips', role: 'group', 'aria-label': 'Quick date ranges' });
		REPORT_PRESETS.forEach(function (p) {
			var chip = el('button', { type: 'button', 'class': 'gq-r-chip', 'aria-pressed': range.preset === p[0] ? 'true' : 'false' }, p[1]);
			chip.addEventListener('click', function () { renderReport(panel, presetRange(p)); });
			chips.appendChild(chip);
		});
		// Custom keeps the dates now on screen, so the two boxes open on the range the admin was just looking at.
		var custom = el('button', { type: 'button', 'class': 'gq-r-chip', 'aria-pressed': range.preset === 'custom' ? 'true' : 'false' }, 'Custom');
		custom.addEventListener('click', function () { renderReport(panel, { from: range.from, to: range.to, preset: 'custom' }); });
		chips.appendChild(custom);
		bar.appendChild(chips);
		var dates = el('div', { 'class': 'gq-r-dates' });
		var from = field(dates, 'gq-report-from', 'From', range.from, null, { type: 'date', required: '' });
		var to = field(dates, 'gq-report-to', 'To', range.to, null, { type: 'date', required: '' });
		var go = el('button', { type: 'submit', 'class': 'btn btn-primary' }, 'Show report');
		dates.appendChild(go);
		dates.hidden = range.preset !== 'custom';
		bar.appendChild(dates);
		root.appendChild(bar);
		var box = el('div', { role: 'status', hidden: '' });
		root.appendChild(box);
		var out = el('div');
		root.appendChild(out);

		bar.addEventListener('submit', function (e) {
			e.preventDefault();
			renderReport(panel, { from: from.value, to: to.value, preset: 'custom' });
		});

		var fromAt = dayInstant(range.from, false);
		var toAt = dayInstant(range.to, true);
		if (!fromAt || !toAt) {
			notice(box, false, 'Choose both a From date and a To date for the report.');
			return;
		}
		if (fromAt > toAt) {
			notice(box, false, 'The From date is after the To date. Change one of them and show the report again.');
			return;
		}
		var query = 'report?from=' + encodeURIComponent(fromAt.toISOString()) + '&to=' + encodeURIComponent(toAt.toISOString());
		out.textContent = 'Loading the report…';
		call(query).then(function (d) {
			out.textContent = '';
			var t = d.totals;
			var joinRate = t.studentsInvited ? Math.round(t.studentsJoined * 100 / t.studentsInvited) : 0;
			var created = stat('Quizzes created', '…', '');
			var groups = el('div', { 'class': 'gq-r-groups' });
			groups.appendChild(statGroup('Quizzes', [created,
				stat('Quizzes shared', t.shares, 'by ' + d.teachers.length + (d.teachers.length === 1 ? ' teacher' : ' teachers'))]));
			groups.appendChild(statGroup('Students', [stat('Invited', t.studentsInvited, 'to a shared quiz'),
				stat('Joined', t.studentsJoined, t.studentsInvited ? joinRate + '% of those invited' : 'nobody invited yet'),
				stat('Played', t.studentsAttended, 'a game or an assignment')]));
			groups.appendChild(statGroup('Finished', [stat('Live games', t.games, 'hosted by teachers'),
				stat('Assignments', t.assignments, 'done by students')]));
			out.appendChild(groups);
			var about = el('details', { 'class': 'gq-r-about' });
			about.appendChild(el('summary', null, 'How these numbers are counted'));
			about.appendChild(el('p', null, 'Shared, invited and joined count what teachers shared from here. Played, live games and '
				+ 'assignments are what Quiz reported back when a game or assignment finished.'));
			about.appendChild(el('p', null, 'Quizzes created comes from Quiz: the ones staff wrote, made with AI or copied, school admins and teachers who have left included, '
				+ 'but not the practice sets Quiz makes itself. It is counted in UTC days, and falls when a quiz is deleted for good.'));
			out.appendChild(about);

			var courses = reportTable(out, 'By grade and course',
				'What was played, grouped by the grade and course each quiz is filed under in Quiz.',
				[['Grade'], ['Course'], ['Live games', true], ['Assignments', true], ['Students', true], ['Average score']]);
			if (!(d.courses || []).length) emptyRow(courses, 'Nothing was played between these dates. Try a wider range.');
			(d.courses || []).forEach(function (c) {
				reportRow(courses, [pill(gradeLabel(c.grade)), courseCell(c.course, c.subject), c.games, c.assignments,
					c.students, meter(c.averagePercent)]);
			});

			var teachers = reportTable(out, 'Teachers', 'Quizzes each person created, what they shared with students from here, and how many of those students joined.',
				[['Teacher'], ['Quizzes created', true], ['Quizzes shared', true], ['Students invited', true], ['Students joined', true], ['Join rate'], ['Last shared']]);
			showQuizzesCreated(created, teachers, d.teachers, utcDays(range));

			var activity = reportTable(out, 'Games and assignments finished', 'Each finished live game and assignment, the latest first.',
				[['Finished'], ['Quiz'], ['Type'], ['Grade'], ['Course'], ['Students', true], ['Average score']]);
			if (!d.activity.length) emptyRow(activity, 'No game or assignment finished between these dates. Try a wider range.');
			activityRows(activity, d.activity);
			var page = d.page;
			var more = el('button', { type: 'button', 'class': 'btn btn-light gq-r-more' }, 'Show more');
			more.hidden = !d.more;
			more.addEventListener('click', function () {
				more.disabled = true;
				call(query + '&page=' + (page + 1)).then(function (next) {
					page = next.page;
					activityRows(activity, next.activity);
					more.hidden = !next.more;
					more.disabled = false;
				}).catch(function (err) { notice(box, false, err.message); more.disabled = false; });
			});
			activity.closest('.gq-r-card').appendChild(more);
		}).catch(function (err) {
			out.textContent = '';
			notice(box, false, err.message);
		});
	}

	/**
	 * A row of tabs over one panel. {@code items}: [key, label]; {@code onPick} fills the panel. The arrow keys move
	 * between the tabs and only the chosen one is in the tab order, as a tablist should be. A tab is chosen by
	 * pressing it, not by focus alone, because each panel fetches from the server when it opens.
	 */
	function tabStrip(idPrefix, items, panel, onPick, sub) {
		var tabs = el('div', { role: 'tablist', 'class': 'gq-tabs' + (sub ? ' gq-sub' : ''), 'aria-label': sub ? 'Settings sections' : 'Games & Quizzes sections' });
		var buttons = items.map(function (t, i) {
			var b = el('button', { type: 'button', role: 'tab', id: idPrefix + t[0], 'aria-selected': 'false', tabindex: i === 0 ? '0' : '-1' }, t[1]);
			b.addEventListener('click', function () { choose(t[0]); });
			b.addEventListener('keydown', function (e) {
				var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
				if (!step && e.key !== 'Home' && e.key !== 'End') return;
				e.preventDefault();
				var at = buttons.indexOf(b);
				var next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
					: (at + step + buttons.length) % buttons.length;
				buttons[next].focus();
			});
			tabs.appendChild(b);
			return b;
		});

		function choose(which) {
			buttons.forEach(function (b) {
				var on = b.id === idPrefix + which;
				b.setAttribute('aria-selected', on ? 'true' : 'false');
				b.setAttribute('tabindex', on ? '0' : '-1');
			});
			panel.setAttribute('aria-labelledby', idPrefix + which);
			onPick(which);
		}
		return { element: tabs, choose: choose };
	}

	function render(title) {
		var host = document.getElementById('dashboardContentInHTML');
		if (!host) return;
		screenStyles();
		host.textContent = '';
		var page = el('section', { 'class': 'card p-3' });
		page.appendChild(el('h2', { 'class': 'h4' }, title || 'Games & Quizzes'));
		var panel = el('div', { role: 'tabpanel', id: 'gq-panel', tabindex: '0' });
		var strip = tabStrip('gq-tab-', [['report', 'Report'], ['users', 'Users'], ['settings', 'Settings']], panel,
			function (which) {
				if (which === 'users') {
					renderUsers(panel);
				} else if (which === 'settings') {
					panel.textContent = 'Loading…';
					call('connection').then(function (d) { renderSettings(panel, d); })
						.catch(function (err) { panel.textContent = err.message; });
				} else {
					renderReport(panel, null);
				}
			});
		page.appendChild(strip.element);
		page.appendChild(panel);
		host.appendChild(page);
		strip.choose('report');
	}

	return { render: render };
})();
