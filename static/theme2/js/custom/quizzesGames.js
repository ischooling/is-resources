/*
 * Games & Quizzes on the student and teacher dashboards (Quiz, a connected system).
 *
 * After the dashboard has drawn: one background call (me/ensure) gives an eligible person their access on their first
 * visit and says whether to show the Games card. Students also see "Live now" (their classes' open games, from
 * me/live) and get a toast the moment their teacher opens a class game, over the notification socket
 * (/{school}/ws/notify/{account}). "Join" signs them in to Quiz in this tab and straight into the game, with no
 * PIN and no name to type.
 *
 * Everything the server sends is put on the page with textContent, never as HTML.
 */
var QuizzesGames = (function () {
	var state = { launchPath: null, role: null, games: {}, socket: null, retry: 0, pingTimer: null, started: false };

	function api(path) {
		return BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/api/v1/quizzes-games/' + path;
	}

	function launchUrl(joinPath) {
		var url = BASE_URL + CONTEXT_PATH + state.launchPath.substring(1);
		return joinPath ? url + '?next=' + encodeURIComponent(joinPath) : url;
	}

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text != null) e.textContent = text;
		return e;
	}

	/** The card's and toast's styles, in the school's own colours (theme variables), added once. */
	function ensureStyles() {
		if (document.getElementById('qg-styles')) return;
		var css = el('style');
		css.id = 'qg-styles';
		css.textContent = [
			'.qg-card{background:#fff;border-radius:10px;padding:16px;margin:0 0 16px;box-shadow:0 1px 4px rgb(0 0 0/.08)}',
			'.qg-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
			'.qg-card-title{font-size:1.1rem;margin:0;color:var(--sc,#001b47)}',
			'.qg-live-title{font-size:.95rem;margin:14px 0 6px;color:var(--sc,#001b47)}',
			'.qg-live{list-style:none;margin:0;padding:0}',
			'.qg-game{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--plc,#eaf2fa)}',
			'.qg-game-text{min-width:0;overflow-wrap:anywhere}',
			'.qg-empty{color:#5b6573;padding:6px 0}',
			'.qg-btn{display:inline-block;padding:7px 16px;border-radius:6px;background:var(--pc,#2862c5);color:#fff!important;border:0;font:inherit;cursor:pointer;text-decoration:none;white-space:nowrap}',
			'.qg-btn:focus-visible{outline:3px solid var(--sc,#001b47);outline-offset:2px}',
			'.qg-btn-light{background:var(--plc,#eaf2fa);color:var(--sc,#001b47)!important}',
			'.qg-toast{margin:0;inset:auto 16px 16px auto;max-width:min(360px,calc(100vw - 32px));padding:14px 16px;border:0;border-radius:10px;background:#fff;color:#1f2937;box-shadow:0 6px 24px rgb(0 0 0/.18)}',
			'.qg-toast-fixed{position:fixed;right:16px;bottom:16px;z-index:2000}',
			'.qg-toast+.qg-toast{margin-bottom:8px}',
			'.qg-toast-text{margin:0 0 10px}',
			'.qg-toast-actions{display:flex;gap:8px;justify-content:flex-end}'
		].join('\n');
		document.head.appendChild(css);
	}

	/** The Games card at the top of the dashboard, with "Live now" for students. */
	function renderCard() {
		var host = document.getElementById('dashboardContentInHTML');
		if (!host || document.getElementById('qg-card')) return;
		ensureStyles();
		var card = el('section', 'qg-card');
		card.id = 'qg-card';
		card.setAttribute('aria-labelledby', 'qg-card-title');
		var head = el('div', 'qg-card-head');
		head.appendChild(el('h2', 'qg-card-title', 'Games & Quizzes')).id = 'qg-card-title';
		var open = el('a', 'qg-btn', state.role === 'STUDENT' ? 'Open Games' : 'Open Quiz');
		open.href = launchUrl(null);
		open.target = '_blank';
		open.rel = 'noopener';
		head.appendChild(open);
		card.appendChild(head);
		if (state.role === 'STUDENT') {
			card.appendChild(el('h3', 'qg-live-title', 'Live now'));
			var list = el('ul', 'qg-live');
			list.id = 'qg-live';
			card.appendChild(list);
		}
		host.insertBefore(card, host.firstChild);
		renderLive();
	}

	function renderLive() {
		var list = document.getElementById('qg-live');
		if (!list) return;
		list.textContent = '';
		var ids = Object.keys(state.games);
		if (!ids.length) {
			list.appendChild(el('li', 'qg-empty', 'No live game right now. When your teacher starts one, it shows up here.'));
			return;
		}
		ids.forEach(function (id) {
			var g = state.games[id];
			var item = el('li', 'qg-game');
			var text = el('span', 'qg-game-text');
			text.appendChild(el('strong', null, g.quizTitle || 'A live game'));
			if (g.teacherName) text.appendChild(document.createTextNode(' · ' + g.teacherName));
			item.appendChild(text);
			var join = el('a', 'qg-btn', 'Join');
			join.href = launchUrl(g.joinPath);
			join.setAttribute('aria-label', 'Join ' + (g.quizTitle || 'the live game'));
			item.appendChild(join);
			list.appendChild(item);
		});
	}

	/** A toast that stays until the student joins or closes it (popover="manual"; fixed position without popover). */
	function showToast(g) {
		if (document.getElementById('qg-toast-' + g.gameId)) return;
		var toast = el('div', 'qg-toast');
		toast.id = 'qg-toast-' + g.gameId;
		toast.setAttribute('role', 'status');
		var hasPopover = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
		if (hasPopover) toast.setAttribute('popover', 'manual'); else toast.classList.add('qg-toast-fixed');
		toast.appendChild(el('p', 'qg-toast-text', (g.teacherName || 'Your teacher') + ' started ' + (g.quizTitle || 'a live game') + '.'));
		var actions = el('div', 'qg-toast-actions');
		var join = el('a', 'qg-btn', 'Join');
		join.href = launchUrl(g.joinPath);
		actions.appendChild(join);
		var close = el('button', 'qg-btn qg-btn-light', 'Close');
		close.type = 'button';
		close.addEventListener('click', function () { hideToast(g.gameId); });
		actions.appendChild(close);
		toast.appendChild(actions);
		document.body.appendChild(toast);
		if (hasPopover) toast.showPopover();
	}

	function hideToast(gameId) {
		var toast = document.getElementById('qg-toast-' + gameId);
		if (!toast) return;
		try { if (toast.hidePopover) toast.hidePopover(); } catch (e) { /* not open */ }
		toast.remove();
	}

	function loadLive() {
		return fetch(api('me/live'), { credentials: 'same-origin' })
			.then(function (r) { return r.ok ? r.json() : { games: [] }; })
			.then(function (d) {
				state.games = {};
				(d.games || []).forEach(function (g) { if (g && g.gameId) state.games[g.gameId] = g; });
				renderLive();
			})
			.catch(function () { /* the card stays as it is */ });
	}

	/** The notification socket; reconnects with growing waits, and after a token renewal when the server asks. */
	function connect() {
		if (state.socket || typeof WebSocket === 'undefined' || typeof UNIQUEUUID !== 'string' || !UNIQUEUUID) return;
		var base = (BASE_URL + CONTEXT_PATH).replace(/^http/, 'ws');
		var socket = new WebSocket(base + SCHOOL_UUID + '/ws/notify/' + encodeURIComponent(UNIQUEUUID));
		state.socket = socket;
		socket.onopen = function () {
			state.retry = 0;
			state.pingTimer = setInterval(function () {
				if (socket.readyState === WebSocket.OPEN) socket.send('ping');
			}, 25000);
		};
		socket.onmessage = function (m) {
			var msg;
			try { msg = JSON.parse(m.data); } catch (e) { return; }
			if (!msg || msg.type !== 'quizzes-games.game' || !msg.data || !msg.data.gameId) return;
			var g = msg.data;
			if (g.event === 'started') {
				state.games[g.gameId] = g;
				showToast(g);
			} else {
				delete state.games[g.gameId];
				hideToast(g.gameId);
			}
			renderLive();
		};
		socket.onclose = function (e) {
			clearInterval(state.pingTimer);
			state.socket = null;
			// 4001: the sign-in token's life is up. A normal call renews it (accountAuth.js), then reconnect.
			var wait = Math.min(60000, 2000 * Math.pow(2, state.retry++)) + Math.floor(Math.random() * 1000);
			setTimeout(function () {
				(e.code === 4001 ? loadLive() : Promise.resolve()).then(connect);
			}, e.code === 4001 ? 500 : wait);
		};
	}

	/** Call once the dashboard has drawn. Never delays the page; a failure leaves the dashboard as it was. */
	function start() {
		if (state.started || typeof SCHOOL_UUID !== 'string') return;
		state.started = true;
		fetch(api('me/ensure'), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' })
			.then(function (r) { return r.ok ? r.json() : null; })
			.then(function (d) {
				if (!d || !d.on || !d.launchPath) return;
				state.launchPath = d.launchPath;
				state.role = d.role;
				renderCard();
				if (d.role === 'STUDENT') {
					loadLive();
					connect();
				}
			})
			.catch(function () { /* no Games card this time */ });
	}

	return { start: start };
})();
