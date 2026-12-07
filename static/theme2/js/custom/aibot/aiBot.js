// AI bot widget (com.c2e.is.v1.aibot). Server decides who may use it; nothing heavy runs until the panel opens.
(function ($) {
	'use strict';

	var API = $('#aiBotBtn').attr('data-api') || 'dashboard/student/ai-bot';
	var STAFF = API.indexOf('/staff') > -1;
	var LINK_HOSTS = [window.location.hostname, 'internationalschooling.org'];
	var state = { conversationId: null, loaded: false, busy: false, supportUrl: '', language: 'en', name: 'Navi', file: null, pinned: null };

	function url(action) {
		return getURLForHTML(API, action);
	}

	function post(action, data, done, fail) {
		$.ajax({
			type: 'POST',
			contentType: APPLICATION_JSON_VALUE,
			url: url(action),
			data: JSON.stringify(data || {}),
			dataType: 'json',
			cache: false,
			global: false,
			timeout: 120000,
			success: function (res) { done && done(res || {}); },
			error: function (xhr, status) { fail && fail(status); }
		});
	}

	// Same as post, with a file: the encoded payload goes as a form field next to it.
	function postFile(action, data, file, done, fail) {
		var form = new FormData();
		form.append('payload', encode(JSON.stringify(data || {})));
		form.append('file', file);
		$.ajax({
			type: 'POST',
			url: url(action + '-file'),
			data: form,
			processData: false,
			contentType: false,
			dataType: 'json',
			cache: false,
			global: false,
			timeout: 180000,
			success: function (res) { done && done(res || {}); },
			error: function () { fail && fail(); }
		});
	}

	function esc(text) {
		return $('<div/>').text(text == null ? '' : String(text)).html();
	}

	function allowedHost(href) {
		try {
			var host = new URL(href).hostname;
			return LINK_HOSTS.some(function (h) { return host === h || host.endsWith('.' + h); });
		} catch (e) {
			return false;
		}
	}

	function inline(html) {
		return html.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/https?:\/\/[^\s<|]+[^\s<|.,;:!?)\]'"]/g, function (link) {
			var raw = $('<textarea/>').html(link).text();
			return allowedHost(raw) ? '<a href="' + link + '" target="_blank" rel="noopener noreferrer">' + link + '</a>' : link;
		});
	}

	function tableCells(line) {
		return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); });
	}

	// Safe markdown subset for bot replies: text is escaped first, then lists, tables, headings, bold and allow-listed links.
	function render(text) {
		var lines = esc(text).split('\n');
		var html = '';
		var i = 0;
		while (i < lines.length) {
			var line = lines[i];
			if (/^\s*\|.*\|\s*$/.test(line)) {
				var rows = [];
				while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
					if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i])) {
						rows.push(tableCells(lines[i]));
					}
					i++;
				}
				html += '<div class="aib-table-wrap"><table class="aib-table">';
				rows.forEach(function (r, idx) {
					var tag = idx === 0 ? 'th' : 'td';
					html += '<tr>' + r.map(function (c) { return '<' + tag + '>' + inline(c) + '</' + tag + '>'; }).join('') + '</tr>';
				});
				html += '</table></div>';
				continue;
			}
			var bullet = /^\s*[-*•]\s+(.*)$/;
			var number = /^\s*\d+[.)]\s+(.*)$/;
			if (bullet.test(line) || number.test(line)) {
				var ordered = number.test(line) && !bullet.test(line);
				var re = ordered ? number : bullet;
				html += ordered ? '<ol>' : '<ul>';
				while (i < lines.length && re.test(lines[i])) {
					html += '<li>' + inline(lines[i].replace(re, '$1')) + '</li>';
					i++;
				}
				html += ordered ? '</ol>' : '</ul>';
				continue;
			}
			var heading = /^\s*#{1,4}\s+(.*)$/.exec(line);
			if (heading) {
				html += '<div class="aib-h">' + inline(heading[1]) + '</div>';
			} else if ($.trim(line)) {
				html += '<p>' + inline(line) + '</p>';
			}
			i++;
		}
		return html;
	}

	function scrollDown() {
		var body = document.getElementById('aiBotBody');
		body.scrollTop = body.scrollHeight;
	}

	var SPARK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/></svg>';
	var TYPE_TICK_MS = 28;
	var TYPE_MAX_TICKS = 110;

	/** Shows an already-safe reply word by word, the way an AI writes; the text itself is complete from the start. */
	function typeIn($bubble, html, done) {
		$bubble.html(html);
		// Browsers slow timers in a hidden tab, which would keep the chat busy.
		if (document.hidden || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
			done();
			return;
		}
		var walker = document.createTreeWalker($bubble[0], NodeFilter.SHOW_TEXT);
		var nodes = [];
		while (walker.nextNode()) {
			nodes.push(walker.currentNode);
		}
		var words = [];
		nodes.forEach(function (node) {
			var frag = document.createDocumentFragment();
			node.nodeValue.split(/(\s+)/).forEach(function (part) {
				if (!part.trim()) {
					frag.appendChild(document.createTextNode(part));
					return;
				}
				var span = document.createElement('span');
				span.className = 'aib-w';
				span.textContent = part;
				frag.appendChild(span);
				words.push(span);
			});
			node.parentNode.replaceChild(frag, node);
		});
		var perTick = Math.max(1, Math.ceil(words.length / TYPE_MAX_TICKS));
		var at = 0;
		var body = document.getElementById('aiBotBody');
		var timer = setInterval(function () {
			var follow = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
			for (var i = 0; (i < perTick || document.hidden) && at < words.length; i++, at++) {
				words[at].classList.add('on');
			}
			if (follow) {
				scrollDown();
			}
			if (at >= words.length) {
				clearInterval(timer);
				$bubble.html(html);
				done();
			}
		}, TYPE_TICK_MS);
	}

	var ICON_TICK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 13l4 4L16 7M12 16l1 1L22 7"/></svg>';
	var ICON_COPY = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
	var ICON_REWIND = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';

	function timeAgo(ms) {
		var minutes = Math.floor((Date.now() - ms) / 60000);
		if (minutes < 1) {
			return 'Just now';
		}
		if (minutes < 60) {
			return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
		}
		var hours = Math.floor(minutes / 60);
		if (hours < 24) {
			return hours + (hours === 1 ? ' hour ago' : ' hours ago');
		}
		var days = Math.floor(hours / 24);
		return days + (days === 1 ? ' day ago' : ' days ago');
	}

	function fullTime(ms) {
		return new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
	}

	function copyText(text, done) {
		function fallback() {
			var $area = $('<textarea style="position:fixed;opacity:0"></textarea>').val(text).appendTo('body');
			$area[0].select();
			document.execCommand('copy');
			$area.remove();
			done();
		}
		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(text).then(done, fallback);
		} else {
			fallback();
		}
	}

	/** Question and all that followed leave the chat; the question goes back to the text box. */
	function rewindQuestion($row, content, $button) {
		var id = $row.data('messageId');
		function tell(text) {
			$button.attr('data-tip', text);
			setTimeout(function () { $button.attr('data-tip', 'Ask again'); }, 2500);
		}
		if (state.busy) {
			tell('Wait for the reply to finish');
			addMessage('BOT', 'Please wait for the current reply to finish, then press Ask again.');
			return;
		}
		tell('Working…');
		// a question whose reply never arrived (e.g. it took too long) has no id here: the server finds it by its text
		post('rewind', { conversationId: state.conversationId, messageId: id || 0, text: id ? '' : content }, function (res) {
			if (res.statusCode !== '1') {
				tell(res.message || 'Could not ask again');
				addMessage('BOT', 'Could not ask that again: ' + (res.message || 'please try once more.'));
				return;
			}
			$row.nextAll().addBack().remove();
			$('#aiBotInput').val(content).trigger('input').focus();
		}, function () {
			tell('Could not reach the server');
			addMessage('BOT', 'Could not reach the server. Please try again.');
		});
	}

	function questionMeta($row, content, createdAt) {
		var ms = createdAt || Date.now();
		var $time = $('<span class="aib-time aib-tip"></span>').attr('data-ms', ms).attr('data-tip', fullTime(ms)).text(timeAgo(ms));
		var $copy = $('<button type="button" class="aib-tip" data-tip="Copy" aria-label="Copy"></button>').html(ICON_COPY).on('click', function () {
			copyText(content, function () {
				$copy.attr('data-tip', 'Copied');
				setTimeout(function () { $copy.attr('data-tip', 'Copy'); }, 1500);
			});
		});
		var $rewind = $('<button type="button" class="aib-tip" data-tip="Ask again" aria-label="Ask again"></button>').html(ICON_REWIND)
			.on('click', function () { rewindQuestion($row, content, $rewind); });
		return $('<div class="aib-meta"></div>').append($('<span class="aib-tick"></span>').html(ICON_TICK), $time, '<span>·</span>', $copy, $rewind);
	}

	// Stored attachment notes shown as a short label instead of the text the model reads.
	function attachmentLabel(text) {
		return String(text || '').replace(/\n?\[Uploaded list #\d+: ([^,\]]+),[^\]]*\]/g, '\n📎 $1').replace(/\n?\[Image attached: ([^\]]+)\]/g, '\n🖼 $1');
	}

	function addMessage(role, content, id, feedback, onTyped, createdAt) {
		var isUser = role === 'USER';
		var $row = $('<div class="aib-msg"></div>').addClass(isUser ? 'aib-user' : 'aib-bot');
		var $wrap = $('<div></div>');
		var $bubble = $('<div class="aib-bubble"></div>');
		$wrap.append($bubble);
		if (!onTyped) {
			$bubble.html(isUser ? esc(attachmentLabel(content)) : render(content));
		}
		if (!isUser && id) {
			var $fb = $('<div class="aib-fb"></div>');
			['UP', 'DOWN'].forEach(function (v) {
				var $b = $('<button type="button"></button>').text(v === 'UP' ? '👍' : '👎')
					.attr('title', v === 'UP' ? 'Helpful' : 'Not helpful').toggleClass('on', feedback === v);
				$b.on('click', function () {
					post('feedback', { messageId: id, feedback: v });
					$fb.find('button').removeClass('on');
					$b.addClass('on');
				});
				$fb.append($b);
			});
			$wrap.append($fb.toggle(!onTyped));
		}
		if (!isUser) {
			$row.append($('<span class="aib-avatar"></span>').html(SPARK));
		}
		if (isUser && STAFF) {
			$row.data('messageId', id);
			$wrap.append(questionMeta($row, content, createdAt));
		}
		$row.append($wrap);
		$('#aiBotBody').append($row);
		scrollDown();
		if (onTyped) {
			typeIn($bubble, render(content), function () {
				$wrap.find('.aib-fb').show();
				onTyped();
				scrollDown();
			});
		}
		return $row;
	}

	// While the chat works, the dashboard's full-page loader stays hidden (whatever triggers it) and the chat shows its own dots.
	var busyCount = 0;

	function setBusy(delta) {
		busyCount = Math.max(0, busyCount + delta);
		$('body').toggleClass('aib-busy', busyCount > 0);
	}

	var THINKING_KID = '<svg class="aib-kid" viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">'
		+ '<g class="aib-kid-thought"><circle cx="45" cy="29" r="2"/><circle cx="51" cy="21" r="3"/><circle cx="57" cy="10" r="5"/></g>'
		+ '<g class="aib-kid-head">'
		+ '<circle cx="25" cy="39" r="16" fill="#ffd8b1"/>'
		+ '<path d="M10 36c2-9 8-13 15-13s13 4 15 13c-5-4-10-5-15-5s-10 1-15 5z" fill="#5b3a29"/>'
		+ '<polygon points="25,12 47,21 25,30 3,21" fill="#1f2a3d"/>'
		+ '<path d="M13 24v5c0 2 6 4 12 4s12-2 12-4v-5l-12 5z" fill="#2f3f5c"/>'
		+ '<path d="M43 21v9" stroke="#f5b82e" stroke-width="1.6" fill="none"/><circle cx="43" cy="31" r="1.8" fill="#f5b82e"/>'
		+ '<g class="aib-kid-eyes"><circle cx="20" cy="39" r="2.2" fill="#1f2a3d"/><circle cx="30" cy="39" r="2.2" fill="#1f2a3d"/></g>'
		+ '<path d="M22 47c2 1.6 4 1.6 6 0" stroke="#a8603a" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
		+ '</g></svg>';
	// loader lines by the user's language and the topic of the question; no topic match keeps the default three
	var THINKING = {
		en: {
			def: ['Thinking…', 'Looking at your details…', 'Connecting the dots…', 'Checking a few more things…', 'Putting it together…', 'Almost there…'],
			long: ['This one needs a bit more digging…', 'Still working, big one this…'],
			teacher: ["Checking who's free in that slot…", 'Matching timezones, one sec…', 'Finding the right fit for this course…', 'Looking through the teacher list…'],
			student: ["Pulling up the student's file…", 'Flipping through the records…', 'Finding the right student…', 'Opening the profile…'],
			payment: ['Checking the payment trail carefully…', 'Going through the invoices…', 'Matching payments to invoices…'],
			lead: ['Scanning the pipeline…', "Checking today's demos…", 'Going through the leads…'],
			klass: ['Looking at the class register…', 'Checking who showed up…', 'Going through the class schedule…'],
			lms: ['Opening the gradebook…', 'Spotting who needs a nudge…', 'Checking the LMS progress…'],
			chart: ['Drawing your chart…', 'Crunching the numbers…', 'Sorting the data…'],
			change: ['Preparing the change card for you to check…', 'Getting the current values…', 'Setting up the card carefully…']
		},
		hinglish: {
			def: ['Soch raha hoon…', 'Aapki details dekh raha hoon…', 'Kadiyan jod raha hoon…', 'Kuch aur cheezein check kar raha hoon…', 'Sab ek saath rakh raha hoon…', 'Bas ho gaya…'],
			long: ['Isme thoda zyada dhoondhna pad raha hai…', 'Abhi bhi kaam chal raha hai, bada sawal hai…'],
			teacher: ['Us slot me kaun free hai, dekh raha hoon…', 'Timezones mila raha hoon…', 'Course ke liye sahi teacher dhoondh raha hoon…'],
			student: ['Student ki file khol raha hoon…', 'Records palat raha hoon…', 'Sahi student dhoondh raha hoon…'],
			payment: ['Payment dhyan se check kar raha hoon…', 'Invoices dekh raha hoon…', 'Hisaab dhyan se mila raha hoon…'],
			lead: ['Pipeline dekh raha hoon…', 'Aaj ke demos check kar raha hoon…', 'Leads dekh raha hoon…'],
			klass: ['Class register dekh raha hoon…', 'Kaun aaya, check kar raha hoon…', 'Class schedule dekh raha hoon…'],
			lms: ['Gradebook khol raha hoon…', 'Kisko nudge chahiye, dekh raha hoon…', 'LMS progress check kar raha hoon…'],
			chart: ['Chart bana raha hoon…', 'Numbers jod raha hoon…', 'Data sort kar raha hoon…'],
			change: ['Change card taiyar kar raha hoon…', 'Abhi ki values la raha hoon…']
		},
		hi: {
			def: ['सोच रहा हूँ…', 'आपकी जानकारी देख रहा हूँ…', 'कड़ियाँ जोड़ रहा हूँ…', 'कुछ और बातें जाँच रहा हूँ…', 'सब एक साथ रख रहा हूँ…', 'बस हो गया…'],
			long: ['इसमें थोड़ा ज़्यादा समय लग रहा है…', 'अभी भी काम चल रहा है…'],
			teacher: ['उस समय कौन खाली है, देख रहा हूँ…', 'कोर्स के लिए सही टीचर ढूँढ रहा हूँ…'],
			student: ['छात्र की फ़ाइल खोल रहा हूँ…', 'रिकॉर्ड देख रहा हूँ…'],
			payment: ['भुगतान ध्यान से जाँच रहा हूँ…', 'इनवॉइस देख रहा हूँ…'],
			lead: ['लीड्स देख रहा हूँ…', 'आज के डेमो जाँच रहा हूँ…'],
			klass: ['क्लास रजिस्टर देख रहा हूँ…', 'कौन आया, जाँच रहा हूँ…'],
			lms: ['ग्रेडबुक खोल रहा हूँ…', 'LMS प्रगति जाँच रहा हूँ…'],
			chart: ['चार्ट बना रहा हूँ…', 'आँकड़े जोड़ रहा हूँ…'],
			change: ['बदलाव कार्ड तैयार कर रहा हूँ…', 'अभी की जानकारी ला रहा हूँ…']
		},
		ja: {
			def: ['考え中…', '詳細を確認しています…', '情報をつなげています…', 'もう少し確認しています…', 'まとめています…', 'もう少しです…'],
			long: ['少し時間がかかっています…', 'まだ作業中です…'],
			teacher: ['その時間に空いている先生を確認中…', 'コースに合う先生を探しています…'],
			student: ['生徒のファイルを開いています…', '記録を確認しています…'],
			payment: ['支払い履歴を丁寧に確認中…', '請求書を確認しています…'],
			lead: ['リードを確認しています…', '今日のデモを確認中…'],
			klass: ['出席簿を確認しています…', '授業の予定を確認中…'],
			lms: ['成績表を開いています…', 'LMSの進捗を確認中…'],
			chart: ['グラフを作成中…', '数字を集計しています…'],
			change: ['変更カードを準備しています…', '現在の値を取得中…']
		},
		ru: {
			def: ['Думаю…', 'Смотрю ваши данные…', 'Связываю факты…', 'Проверяю ещё кое-что…', 'Собираю ответ…', 'Почти готово…'],
			long: ['Это займёт чуть больше времени…', 'Всё ещё работаю…'],
			teacher: ['Смотрю, кто свободен в это время…', 'Подбираю учителя для курса…'],
			student: ['Открываю карточку ученика…', 'Просматриваю записи…'],
			payment: ['Внимательно проверяю платежи…', 'Просматриваю счета…'],
			lead: ['Просматриваю лиды…', 'Проверяю сегодняшние демо…'],
			klass: ['Смотрю журнал занятий…', 'Проверяю посещаемость…'],
			lms: ['Открываю журнал оценок…', 'Проверяю прогресс в LMS…'],
			chart: ['Строю график…', 'Считаю цифры…'],
			change: ['Готовлю карточку изменений…', 'Загружаю текущие данные…']
		},
		ar: {
			def: ['أفكر…', 'أراجع بياناتك…', 'أربط المعلومات…', 'أتحقق من بعض الأمور…', 'أجمع الإجابة…', 'اقتربنا…'],
			long: ['يستغرق هذا وقتًا أطول قليلًا…', 'ما زلت أعمل…'],
			teacher: ['أتحقق من المعلمين المتاحين في هذا الوقت…', 'أبحث عن المعلم المناسب للمادة…'],
			student: ['أفتح ملف الطالب…', 'أراجع السجلات…'],
			payment: ['أراجع المدفوعات بعناية…', 'أراجع الفواتير…'],
			lead: ['أراجع العملاء المحتملين…', 'أتحقق من العروض التجريبية اليوم…'],
			klass: ['أراجع سجل الحصص…', 'أتحقق من الحضور…'],
			lms: ['أفتح دفتر الدرجات…', 'أتحقق من التقدم في نظام التعلم…'],
			chart: ['أرسم المخطط…', 'أحسب الأرقام…'],
			change: ['أجهز بطاقة التغيير…', 'أجلب القيم الحالية…']
		}
	};
	// first match wins, so the more specific topics come first
	var THINKING_TOPICS = [
		['payment', /pay|fee|invoice|refund|collection|amount|paisa|भुगतान|फीस|支払|料金|плат|оплат|دفع|رسوم/i],
		['chart', /chart|graph|trend|grafik|चार्ट|グラフ|график|مخطط/i],
		['lms', /\blms\b|\bgrades\b|gradebook|marks|score|buzz|risk|assignment|ग्रेड|成績|оцен|درجات/i],
		['lead', /lead|demo|counsel|campaign|enquir|referral|\bcalls?\b|लीड|リード|лид|عملاء/i],
		['change', /\b(edit|change|update|assign|map|delete|remove|move|add|create|withdraw|end|badal\w*|hata\w*)\b|बदल|変更|измен|تغيير/i],
		['teacher', /teacher|tutor|faculty|शिक्षक|टीचर|先生|учител|معلم/i],
		['klass', /class|attendance|absent|schedule|session|recording|क्लास|授業|出席|урок|занят|حصة|حضور/i],
		['student', /student|parent|profile|detail|family|login|bachch|छात्र|生徒|ученик|студент|طالب|طلاب/i]
	];
	var HINGLISH = /\b(kya|kaun|kitne|kitna|dikhao|dikha|batao|bata|karo|kijiye|chahiye|mujhe|kaise|wala|wale|nahi|sabhi|hai|hain)\b/gi;

	/** The language the user writes in: script first, then common Hinglish words; anything else is English. */
	function thinkingLang(text) {
		if (/[぀-ヿ一-龯]/.test(text)) {
			return 'ja';
		}
		if (/[Ѐ-ӿ]/.test(text)) {
			return 'ru';
		}
		if (/[؀-ۿ]/.test(text)) {
			return 'ar';
		}
		if (/[ऀ-ॿ]/.test(text)) {
			return 'hi';
		}
		return (text.match(HINGLISH) || []).length >= 2 ? 'hinglish' : 'en';
	}

	function thinkingTopic(text) {
		for (var i = 0; i < THINKING_TOPICS.length; i++) {
			if (THINKING_TOPICS[i][1].test(text)) {
				return THINKING_TOPICS[i][0];
			}
		}
		return '';
	}

	function agentLoader(label, question, lang) {
		setBusy(1);
		var set = THINKING[lang] || THINKING.en;
		var topic = label ? '' : thinkingTopic(question || '');
		var lines = topic ? set[topic] : set.def;
		var $row = $('<div class="aib-msg aib-bot aib-agent"></div>');
		var $text = $('<span class="aib-agent-label" dir="auto"></span>').text(label ? label + '…' : lines[0]);
		$('#aiBotBody').append($row.append($('<div class="aib-bubble"></div>').append(THINKING_KID, $text)));
		scrollDown();
		var step = 0;
		var ticks = 0;
		var timer = label ? null : setInterval(function () {
			ticks++;
			if (ticks === 6 || ticks === 12) {
				// about 15 and 30 seconds: say honestly that it is a long one
				$text.text(set.long[ticks === 6 ? 0 : 1]);
				return;
			}
			step++;
			// the default lines go once in order, then keep turning through the middle ones so it never sits on one line
			$text.text(topic ? lines[step % lines.length] : step < lines.length ? lines[step] : lines[1 + (step - lines.length) % (lines.length - 2)]);
		}, 2500);
		var done = false;
		return {
			remove: function () {
				if (!done) {
					done = true;
					clearInterval(timer);
					$row.remove();
					setBusy(-1);
				}
			}
		};
	}

	function addChips() {
		var chips = STAFF ? [
			['What can I access?', 'access'],
			['Show details of a student', 'student'],
			['What is the refund policy?', 'policy']
		] : [
			['How much fee is pending?', 'fees'],
			['When is my next class?', 'class'],
			['Book a class', 'book'],
			['Join a club', 'club'],
			['Show my enrollment details', 'profile'],
			['What is the refund policy?', 'policy'],
			['Talk to a person', 'human']
		];
		var $box = $('<div class="aib-chips"></div>');
		chips.forEach(function (c) {
			$box.append($('<button type="button"></button>').text(c[0]).on('click', function () {
				$box.remove();
				send(c[0]);
			}));
		});
		$('#aiBotBody').append($box);
	}

	function showHandoff(summary) {
		if (!state.supportUrl) {
			return;
		}
		var $note = $('<div class="aib-note"></div>');
		$note.append($('<div></div>').text('Our support team can help you with this.'));
		if (summary) {
			$note.append($('<div class="text-muted mt-1"></div>').text(summary));
		}
		$note.append($('<button type="button" class="btn btn-sm btn-primary"></button>').text('Talk to our team')
			.on('click', function () { window.open(state.supportUrl, '_blank', 'noopener'); }));
		if (summary && navigator.clipboard) {
			$note.append($('<button type="button" class="btn btn-sm btn-light"></button>').text('Copy summary')
				.on('click', function () { navigator.clipboard.writeText(summary); }));
		}
		$('#aiBotBody').append($note);
		scrollDown();
	}

	// ---- Class booking inside the chat: dashboard booking endpoints, student picks the slot and confirms here ----

	var MAX_WEEK_OFFSET = 3;
	var BOOK_SCRIPTS = [{ role: '', fileName: ['studentBookClassContent.js', 'studentBookClass.js', 'manageTeacherAvailability.js'] }];

	/** Module id of a left-menu page, read from its sidebar link; null when the student has no such menu. */
	function menuModuleId(pageLink) {
		var found = null;
		$('a[onclick*="callDashboardPageSchool"]').each(function () {
			var m = (this.getAttribute('onclick') || '').match(/callDashboardPageSchool\('(\d+)','([^']+)'/);
			if (m && m[2] === pageLink) {
				found = m[1];
				return false;
			}
		});
		return found;
	}

	function bookingNote(text, buttonText, onClick) {
		var $note = $('<div class="aib-note"></div>').append($('<div></div>').text(text));
		if (buttonText) {
			$note.append($('<button type="button" class="btn btn-sm btn-primary"></button>').text(buttonText).on('click', onClick));
		}
		$('#aiBotBody').append($note);
		scrollDown();
		return $note;
	}

	function openMenuPage(moduleId, pageLink) {
		$('#aiBotPanel').hide();
		return callDashboardPageSchool(moduleId, pageLink, '', '?moduleId=' + moduleId);
	}

	async function showBookingCard(wantedSubject) {
		clearBookingCards();
		var moduleId = menuModuleId('book-a-session');
		var addonId = menuModuleId('student-addon');
		var buyMore = addonId ? function () { openMenuPage(addonId, 'student-addon'); } : null;
		if (!moduleId || typeof callDashboardPageSchool !== 'function') {
			bookingNote('Class booking is not available on your account.', buyMore ? 'Buy Extra Classes' : '', buyMore);
			return;
		}
		var $loading = agentLoader('Getting your subjects');
		try {
			if (['checkdateIsPastOrNot', 'checkDateAndTimeIsPastOrNot', 'calculateEndDateTime'].some(function (f) { return typeof window[f] !== 'function'; })) {
				await loadScript(BOOK_SCRIPTS);
			}
			var plan = await quietPost(getURLForHTML('dashboard', 'book-a-class'),
				{ schoolId: SCHOOL_ID, userTimezone: USER_TIMEZONE, userId: USER_ID });
			if (plan.statusCode === 'AY_NOT_STARTED') {
				bookingNote(plan.message || 'Your academic year has not started yet, so classes cannot be booked.');
				return;
			}
			if (plan.statusCode === 'BUY_A_CLASS') {
				bookingNote('You have no classes left to book in your plan.', buyMore ? 'Buy Extra Classes' : '', buyMore);
				return;
			}
			if (failed(plan) || !plan.details) {
				bookingNote(plan.status == '3' ? 'Your session has expired. Please log in again.' : (plan.message || 'Could not load booking right now.'));
				return;
			}
			var data = await quietPost(getURLForHTML('dashboard', 'student-book-a-class-details?payload=' + encode(JSON.stringify({
				studentStandardId: plan.details.studentStandardId, schoolId: SCHOOL_ID, sessionUserId: USER_ID, bookingDate: ''
			}))));
			if (failed(data)) {
				bookingNote(data.message || 'Could not load your subjects.');
				return;
			}
			renderSubjects(data, moduleId, buyMore, wantedSubject);
		} catch (e) {
			bookingNote('Could not load booking right now.', 'Try again', function () { showBookingCard(wantedSubject); });
		} finally {
			$loading.remove();
		}
	}

	/** POST without the dashboard's full-page loader (global:false); always resolves or rejects. */
	function quietPost(fullUrl, data) {
		return $.ajax({
			type: 'POST',
			contentType: APPLICATION_JSON_VALUE,
			url: fullUrl,
			data: data === undefined ? undefined : JSON.stringify(data),
			dataType: 'json',
			cache: false,
			global: false,
			timeout: 120000
		});
	}

	function dashboardGet(endpoint, data) {
		return $.ajax({
			type: 'GET',
			contentType: APPLICATION_JSON_VALUE,
			url: getURLForHTML('dashboard', endpoint + '?payload=' + encode(JSON.stringify(data))),
			dataType: 'json',
			cache: false,
			global: false,
			timeout: 120000
		});
	}

	function failed(res) {
		return !res || res.status == '0' || res.status == '2' || res.status == '3';
	}

	function subjectButton(name, meta, disabled, onClick) {
		var $btn = $('<button type="button" class="aib-book-btn"></button>').prop('disabled', !!disabled);
		$btn.append($('<span class="aib-book-name"></span>').text(name));
		if (meta) {
			$btn.append($('<span class="aib-book-meta"></span>').text(meta));
		}
		return $btn.on('click', onClick);
	}

	function blockReason(v) {
		if (!v.teacherName) {
			return 'No teacher assigned yet';
		}
		return Number(v.weekLeftClass || 0) < 1 ? 'All classes booked this week' : '';
	}

	function openSubject(v, moduleId) {
		var booking = { moduleId: moduleId, studentStandardId: v.studentStandardId, subjectId: String(v.subjectId) };
		if (booking.subjectId === '0') {
			chooseElementaryCourse(booking);
		} else {
			booking.subjectName = v.name;
			showSlots(booking, 0, true);
		}
	}

	function renderSubjects(data, moduleId, buyMore, wantedSubject) {
		var subjects = (data && data.subjectList) || [];
		// Subject named in the message: go straight to its slots.
		if (wantedSubject) {
			var wanted = wantedSubject.toLowerCase();
			var match = subjects.filter(function (v) {
				var name = (v.name || '').toLowerCase();
				return name === wanted || name.indexOf(wanted) >= 0 || wanted.indexOf(name) >= 0;
			});
			if (match.length === 1) {
				var reason = blockReason(match[0]);
				if (!reason) {
					openSubject(match[0], moduleId);
					return;
				}
				bookingNote(match[0].name + ': ' + reason + '.');
			}
		}
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Choose a subject to book'));
		state.$subjectCard = $card;
		if (!subjects.length) {
			$card.append($('<div></div>').text('No subjects are available for booking.'));
		}
		subjects.forEach(function (v) {
			var reason = blockReason(v);
			var meta = reason || (v.teacherName + ' · ' + Number(v.weekLeftClass || 0) + ' left this week');
			var $btn = subjectButton(v.name || 'Course', meta, reason, function () {
				$card.find('.aib-book-btn').removeClass('on');
				$btn.addClass('on');
				openSubject(v, moduleId);
			});
			$card.append($btn);
		});
		if (buyMore) {
			$card.append($('<button type="button" class="btn btn-sm btn-light mt-1"></button>').text('Buy Extra Classes').on('click', buyMore));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	/** Elementary plans book under "All Courses": pick the course first. */
	async function chooseElementaryCourse(booking) {
		var $loading = agentLoader('Getting your courses');
		try {
			var res = await dashboardGet('student-subject-session-booking-elementry',
				{ userId: USER_ID, roleModuleId: booking.moduleId, studentStandardId: booking.studentStandardId });
			if (failed(res)) {
				bookingNote((res && res.message) || 'Could not load your courses.');
				return;
			}
			var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Choose a course'));
			(res.studentSubjectList || []).forEach(function (c) {
				$card.append(subjectButton(c.subjectName, c.teacherName, false, function () {
					showSlots($.extend({}, booking, { subjectId: String(c.subjectId), subjectName: c.subjectName }), 0, true);
				}));
			});
			$('#aiBotBody').append($card);
			scrollDown();
		} catch (e) {
			bookingNote('Could not load your courses right now.');
		} finally {
			$loading.remove();
		}
	}

	/** Teacher's free slots for a week, shown as time chips (same rules as the booking window). */
	async function showSlots(booking, weekOffset, findFirst) {
		var $loading = agentLoader('Checking free slots');
		try {
			var teacher = await dashboardGet('student-subject-session-booking-new', {
				userId: USER_ID, subjectId: booking.subjectId, roleModuleId: booking.moduleId, studentStandardId: booking.studentStandardId
			});
			if (failed(teacher) || teacher.teacherAssigned !== 'YES') {
				bookingNote((teacher && teacher.message) || 'No teacher is assigned for this subject yet.');
				return;
			}
			var start = new Date();
			start.setDate(start.getDate() + 7 * weekOffset);
			var avail = await quietPost(getURLForHTML('teacherautoassign', 'get-teacher-time-to-show-weekly-calendar'), {
				userId: teacher.assignedTeacherUserId, userRole: 'STUDENT', schoolId: SCHOOL_ID, callType: 'WEEK', startDate: start,
				subjectid: booking.subjectId, dataType: 'CUSTOM', studentStandardId: teacher.studentStandardId, sessionUserId: USER_ID
			});
			if (failed(avail) || !avail.teacherWeeklyTimeCurrLiveClass) {
				bookingNote((avail && avail.message) || 'Could not load free slots right now.');
				return;
			}
			renderSlots(booking, avail, weekOffset, findFirst);
		} catch (e) {
			bookingNote('Could not load free slots right now.');
		} finally {
			$loading.remove();
		}
	}

	function renderSlots(booking, avail, weekOffset, findFirst) {
		var subjectName = avail.subjectName || booking.subjectName;
		var teacherName = avail.teacherName || '';
		var skip = avail.skipDateList || [];
		var weeks = (avail.teacherWeeklyTimeCurrLiveClass && avail.teacherWeeklyTimeCurrLiveClass.teacherAssignTimeWeekList) || [];
		var days = [];
		weeks.forEach(function (week) {
			(week.teacherAllDataInOneList || []).forEach(function (day) {
				var slots = (day.dayWiseAllData || []).filter(function (v) {
					return v.status === 'Available' && !skip.includes(v.bookedDate)
						&& !checkdateIsPastOrNot(day.displayStartDateWithoutDay)
						&& !checkDateAndTimeIsPastOrNot(v.bookedStartDate, avail.timeZoneName, avail.showSlotAfter);
				});
				if (slots.length) {
					days.push({ day: day, slots: slots });
				}
			});
		});
		// First open: move forward on our own until a week with free slots is found.
		if (findFirst && !days.length && weekOffset < MAX_WEEK_OFFSET) {
			showSlots(booking, weekOffset + 1, true);
			return;
		}
		if (findFirst) {
			booking.firstOffset = days.length ? weekOffset : 0;
		}
		var firstOffset = booking.firstOffset || 0;

		clearSlotCards();
		var $card = $('<div class="aib-note aib-book"></div>');
		state.$slotCard = $card;
		$card.append($('<div class="font-weight-bold"></div>').text(subjectName + (teacherName ? ' with ' + teacherName : '')));
		if (findFirst && days.length && weekOffset > 0) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('No free slots this week, showing the next available week.'));
		}
		days.forEach(function (d) {
			var $day = $('<div class="aib-slot-day"></div>').append($('<div class="aib-slot-date"></div>').text(d.day.displayStartDate));
			var $times = $('<div class="aib-slot-times"></div>');
			d.slots.forEach(function (v) {
				var $chip = $('<button type="button" class="aib-slot"></button>').text(v.displayStartTime);
				$chip.on('click', function () {
					$card.find('.aib-slot').removeClass('on');
					$chip.addClass('on');
					confirmSlot(booking, avail, d.day, v, subjectName, teacherName, $chip);
				});
				$times.append($chip);
			});
			$card.append($day.append($times));
		});
		if (!days.length) {
			$card.append($('<div class="mt-1"></div>').text(findFirst ? 'No free slots in the next 4 weeks.' : 'No free slots in this week.'));
		}
		$card.append($('<div class="aib-book-meta mt-1"></div>').text('Times are in ' + avail.timeZoneName + ' · each class is ' + avail.classDuration + ' minutes'));
		var $nav = $('<div class="mt-1"></div>');
		if (weekOffset > firstOffset) {
			$nav.append($('<button type="button" class="btn btn-sm btn-light mr-1"></button>').text('‹ Previous week')
				.on('click', function () { showSlots(booking, weekOffset - 1, false); }));
		}
		if (weekOffset < MAX_WEEK_OFFSET && (days.length || !findFirst)) {
			$nav.append($('<button type="button" class="btn btn-sm btn-light"></button>').text('Next week ›')
				.on('click', function () { showSlots(booking, weekOffset + 1, false); }));
		}
		$('#aiBotBody').append($card.append($nav));
		scrollDown();
	}

	function clearSlotCards() {
		if (state.$slotCard) {
			state.$slotCard.remove();
			state.$slotCard = null;
		}
		if (state.$confirmCard) {
			state.$confirmCard.remove();
			state.$confirmCard = null;
		}
	}

	/** New booking request: old subject list, slots and confirm card go away. */
	function clearBookingCards() {
		clearSlotCards();
		if (state.$subjectCard) {
			state.$subjectCard.remove();
			state.$subjectCard = null;
		}
	}

	/** Only the last chosen slot has a confirm card. */
	function confirmSlot(booking, avail, day, slot, subjectName, teacherName, $chip) {
		if (state.$confirmCard) {
			state.$confirmCard.remove();
		}
		var end = calculateEndDateTime(day.displayStartDateWithoutDay + ' ' + slot.displayStartTime, avail.classDuration);
		var $card = $('<div class="aib-note aib-book"></div>');
		state.$confirmCard = $card;
		$card.append($('<div class="font-weight-bold mb-1"></div>').text('Confirm your class'));
		$card.append($('<div></div>').text('Course: ' + subjectName));
		if (teacherName) {
			$card.append($('<div></div>').text('Teacher: ' + teacherName));
		}
		$card.append($('<div></div>').text('When: ' + day.displayStartDate + ', ' + slot.displayStartTime + ' – ' + end.endTime + ' (' + avail.timeZoneName + ')'));
		var $error = $('<div class="text-danger mt-1"></div>').hide();
		var $confirm = $('<button type="button" class="btn btn-sm btn-success"></button>').text('Confirm booking');
		var $back = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Back');
		$back.on('click', function () {
			$chip.removeClass('on');
			$card.remove();
			state.$confirmCard = null;
		});
		$confirm.on('click', function () {
			$error.hide();
			$confirm.prop('disabled', true).text('Booking…');
			$back.prop('disabled', true);
			setBusy(1);
			submitBooking(booking, avail, slot, end, $card, $confirm, $back, $error);
		});
		$('#aiBotBody').append($card.append($error, $('<div class="mt-1"></div>').append($confirm, ' ', $back)));
		scrollDown();
	}

	/** Same request the dashboard booking window sends (getRequestForStudentBookClassSlots). */
	function submitBooking(booking, avail, slot, end, $card, $confirm, $back, $error) {
		var request = {
			authentication: { hash: getHash(), schoolId: SCHOOL_ID, schoolUUID: SCHOOL_UUID, userType: 'STUDENT', userId: USER_ID },
			meetingSlotDTO: {
				meetingPersoneId: USER_ID,
				meetingDate: slot.bookedStartDate,
				meetingEndDate: end.endDateTime,
				meetingType: 'STUDENT_DOUBT_SESSION',
				subjectId: booking.subjectId,
				studentStandardId: booking.studentStandardId,
				teachUserId: avail.teacherUserId,
				schoolPersonId: avail.teacherUserId,
				schoolId: SCHOOL_ID,
				meetingVendor: 'LENS'
			}
		};
		$.ajax({
			type: 'POST',
			contentType: APPLICATION_JSON_VALUE,
			url: getURLForHTML('dashboard', 'student-book-session-slots-submit-new'),
			data: JSON.stringify(request),
			dataType: 'json',
			cache: false,
			global: false,
			timeout: 120000,
			complete: function () { setBusy(-1); },
			success: function (res) {
				if (failed(res)) {
					$confirm.prop('disabled', false).text('Confirm booking');
					$back.prop('disabled', false);
					$error.text(res && res.message ? res.message : 'This slot could not be booked. Please choose another one.').show();
					scrollDown();
					return;
				}
				if (state.$slotCard) {
					state.$slotCard.remove();
					state.$slotCard = null;
				}
				state.$confirmCard = null;
				$card.find('button').remove();
				$card.append($('<div class="text-success font-weight-bold mt-1"></div>').text('✓ ' + (res.message || 'Your class is booked.')));
				$card.append($('<div class="aib-book-meta"></div>').text('It will show on your dashboard calendar.'));
				scrollDown();
			},
			error: function () {
				// Outcome unknown: the class may already be booked, so do not allow a second try from here.
				$confirm.text('Not confirmed');
				$error.text('We could not confirm whether your class was booked. Please check your dashboard calendar before trying again.').show();
				scrollDown();
			}
		});
	}

	// ---- Clubs inside the chat: list with status, the student confirms joining here ----

	function clearClubCards() {
		[state.$clubCard, state.$clubConfirm].forEach(function ($c) {
			if ($c) {
				$c.remove();
			}
		});
		state.$clubCard = state.$clubConfirm = null;
	}

	// ---- Staff booking for a student: course, then slot, then Book ----

	function staffPost(action, data) {
		return new Promise(function (resolve) {
			post(action, data, resolve, function () { resolve({ statusCode: '0', message: 'Could not reach the server. Nothing was booked.' }); });
		});
	}


	/** LMS login loaded from the server on click, shown in a small popup that closes itself after a minute. */
	// LMS login shown in the card as it opens (each view is logged on the server); copy buttons, no popup.
	async function showCredentialsCard(data) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('LMS login of ' + (data.name || 'the student')));
		var $rows = $('<div></div>').append($('<div class="aib-book-meta"></div>').text('Loading…'));
		$('#aiBotBody').append($card.append($rows));
		scrollDown();
		if (data.teacherId) {
			// a teacher has one account per LMS platform
			var res = await staffPost('lms/credentials', { teacherId: data.teacherId });
			$rows.empty();
			if (res.statusCode !== '1') {
				$rows.append($('<div class="aib-book-meta"></div>').text(res.message || 'Could not load the accounts.').css('color', '#dc2626'));
				return;
			}
			if (!(res.accounts || []).length) {
				$rows.append($('<div class="aib-book-meta"></div>').text('No LMS account yet.'));
			}
			(res.accounts || []).forEach(function (a) {
				$rows.append($('<div class="aib-book-meta mt-1 font-weight-bold"></div>').text((a.platform || 'LMS') + (a.active ? '' : ' (inactive)')),
					credentialRow('LMS User Id', a.lmsUserId), credentialRow('Username', a.username));
				if (res.passwordShown) {
					$rows.append(credentialRow('Password', a.password));
				}
			});
			$rows.append($('<div class="aib-book-meta mt-1"></div>').text(res.passwordShown ? 'Do not share it in chats or emails.' : 'Passwords are shown only to users allowed to see them.'));
			scrollDown();
			return;
		}
		var out = await staffPost('lms/credentials', { studentId: data.studentId });
		$rows.empty();
		if (out.statusCode !== '1') {
			$rows.append($('<div class="aib-book-meta"></div>').text(out.message || 'Could not load the login.').css('color', '#dc2626'));
			return;
		}
		$rows.append(credentialRow('LMS User Id', out.lmsUserId), credentialRow('Username', out.username), credentialRow('Password', out.password),
			$('<div class="aib-book-meta mt-1"></div>').text('Do not share it in chats or emails.'));
		scrollDown();
	}

	function credentialRow(label, value) {
		var $copy = $('<button type="button" class="aib-tip" data-tip="Copy" aria-label="Copy"></button>').html(ICON_COPY).on('click', function () {
			copyText(value, function () {
				$copy.attr('data-tip', 'Copied');
				setTimeout(function () { $copy.attr('data-tip', 'Copy'); }, 1500);
			});
		});
		return $('<div class="aib-creds-row"></div>').append($('<span class="aib-creds-label"></span>').text(label), $('<code></code>').text(value || '—'), $copy);
	}

	/** Phone edit for a student and their parents; saved by the Enrollment Dashboard's contact save. */
	function showContactCard(data) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Phone numbers of ' + (data.name || 'the student')));
		var people = [{ label: 'Student', parentId: 0, code: data.code, number: data.number }];
		(data.parents || []).forEach(function (p) {
			people.push({ label: (p.relation || 'Parent') + (p.name ? ' · ' + p.name : ''), parentId: p.parentId, code: p.code, number: p.number });
		});
		people.forEach(function (p) {
			var $row = $('<div class="aib-contact"></div>');
			var $code = $('<input type="text" class="form-control form-control-sm aib-code" maxlength="5" placeholder="Code">').val(p.code || '');
			var $num = $('<input type="text" class="form-control form-control-sm" maxlength="20" placeholder="Number">').val(p.number || '');
			var $msg = $('<div class="aib-book-meta"></div>');
			var $save = $('<button type="button" class="btn btn-sm btn-success"></button>').text('Save').prop('disabled', !data.canEdit);
			var $confirm = $('<div></div>');
			$save.on('click', function () {
				var oldPhone = p.number ? '+' + String(p.code || '').replace(/^\+/, '') + ' ' + p.number : 'none';
				var newPhone = '+' + String($code.val() || '').replace(/^\+/, '') + ' ' + $.trim($num.val());
				if (!$.trim($num.val())) {
					$msg.text('Enter the new number.').css('color', '#dc2626');
					return;
				}
				$msg.text('');
				$confirm.empty().append(criticalConfirm({
					title: 'Change ' + p.label + ' phone?',
					from: oldPhone,
					to: newPhone,
					impact: 'Calls, WhatsApp and SMS will go to the new number. The old number stops getting messages.',
					undo: 'Yes: save the old number again.',
					consent: p.parentId ? data.consentParent : data.consentStudent,
					onConfirm: async function ($btn) {
						$btn.prop('disabled', true).text('Saving…');
						var out = await staffPost('contact/save', { studentId: data.studentId, parentId: p.parentId, code: $code.val(), number: $num.val(), consent: true });
						$confirm.empty();
						if (out.statusCode === '1') {
							p.code = $code.val();
							p.number = $.trim($num.val());
						}
						$msg.text(out.message || (out.statusCode === '1' ? 'Saved.' : 'Could not save.')).css('color', out.statusCode === '1' ? '#06640a' : '#dc2626');
					},
					onCancel: function () { $confirm.empty(); }
				}));
				scrollDown();
			});
			$row.append($('<div class="aib-book-name"></div>').text(p.label), $('<div class="aib-contact-fields"></div>').append('+', $code, $num, $save), $confirm, $msg);
			$card.append($row);
		});
		if ((data.emails || []).length) {
			$card.append($('<div class="font-weight-bold mt-2 mb-1"></div>').text('Parent emails'));
			data.emails.forEach(function (e) { $card.append(emailRow(data, e)); });
		}
		if (!data.canEdit) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('Saving needs the update right of Student Management > Dashboard.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	// One parent email with Save; the primary parent's email is the parent login, so the red box says so.
	function emailRow(data, e) {
		var $row = $('<div class="aib-contact"></div>');
		var $email = $('<input type="email" class="form-control form-control-sm" maxlength="100" placeholder="Email">').val(e.email || '');
		var $msg = $('<div class="aib-book-meta"></div>');
		var $confirm = $('<div></div>');
		var $save = $('<button type="button" class="btn btn-sm btn-success"></button>').text('Save').prop('disabled', !data.canEdit);
		async function send($btn, linkExisting) {
			$btn.prop('disabled', true).text('Saving…');
			var out = await staffPost('contact/email/save', { studentId: data.studentId, relation: e.relation, email: $.trim($email.val()), consent: true, linkExisting: linkExisting });
			$confirm.empty();
			if (out.statusCode === 'W001') {
				var $yes = $('<button type="button" class="btn btn-sm btn-danger mr-1"></button>').text('Yes, link');
				$yes.on('click', function () { send($yes, true); });
				$confirm.append($('<div class="aib-critical"></div>').append($('<div class="aib-critical-impact"></div>').text(out.message),
						$('<div class="aib-critical-actions"></div>').append($('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel')
								.on('click', function () { $confirm.empty(); }), $yes)));
				scrollDown();
				return;
			}
			var ok = out.statusCode === '1';
			if (ok) {
				e.email = $.trim($email.val());
			}
			$msg.text(out.message || (ok ? 'Saved.' : 'Could not save.')).css('color', ok ? '#06640a' : '#dc2626');
		}
		$save.on('click', function () {
			var value = $.trim($email.val());
			if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
				$msg.text('Enter a valid email.').css('color', '#dc2626');
				return;
			}
			$msg.text('');
			$confirm.empty().append(criticalConfirm({
				title: 'Change ' + e.relation + ' email?',
				from: e.email || 'none',
				to: value,
				impact: e.primary ? 'This is the primary parent: the parent login, receipts and school emails move to the new email. The old email stops working for login.'
						: 'School emails for the ' + e.relation.toLowerCase() + ' will go to the new email.',
				consent: data.consentEmail,
				undo: e.primary ? 'Yes: save the old email again; the parent login moves back with it.' : 'Yes: save the old email again.',
				onConfirm: function ($btn) { send($btn, false); },
				onCancel: function () { $confirm.empty(); }
			}));
			scrollDown();
		});
		$row.append($('<div class="aib-book-name"></div>').text(e.relation + (e.primary ? ' · primary' : '') + (e.name ? ' · ' + e.name : '')),
				$('<div class="aib-contact-fields"></div>').append($email, $save), $confirm, $msg);
		return $row;
	}

	// One muted line: what else happens and how to undo it. Only a change that cannot be undone keeps its own bold red line.
	function detailLines(impact, undo, notUndoable, extra) {
		var text = [impact, extra].filter(Boolean).join(' ');
		var how = String(undo || '').replace(/^(yes|partly)\s*:\s*/i, function (m, w) { return /partly/i.test(w) ? 'Partly undoable: ' : 'Undo: '; });
		if (undo && notUndoable) {
			return $('<div class="aib-critical-impact"></div>').text(text).add($('<div class="aib-critical-undo aib-critical-undo-no"></div>')
				.text('Cannot be undone: ' + String(undo).replace(/^no\s*:\s*/i, '')));
		}
		return $('<div class="aib-critical-impact"></div>').text(text + (undo ? ' ' + how : ''));
	}

	// The tick, a short log note and the buttons on one row.
	function consentRow($tick, consent, $no, $yes) {
		return $('<div class="aib-critical-row"></div>').append(
			$('<label class="aib-critical-consent"></label>').append($tick, $('<span></span>').text(consent || 'I have checked this'),
				$('<span class="aib-critical-note"></span>').text(' · saved in the activity log')),
			$('<div class="aib-critical-actions"></div>').append($no, $yes));
	}

	// Turns a form's confirm step red: the question as the heading, what else happens and how to undo it, a tick before Confirm, the log note.
	function redStep($confirm, $yes, $no, o) {
		var $tick = $('<input type="checkbox">');
		$yes.removeClass('btn-success').addClass('btn-danger').prop('disabled', true);
		$tick.on('change', function () { $yes.prop('disabled', !this.checked); });
		// the form's own question becomes the heading; what follows it is dropped when the impact line already says it (e.g. the emails)
		var $summary = $confirm.children('.aib-book-meta').first();
		var summary = $summary.length ? $summary.text() : '';
		var cut = summary.indexOf('?');
		var question = cut >= 0 ? summary.slice(0, cut + 1) : summary;
		var rest = cut >= 0 ? $.trim(summary.slice(cut + 1)) : '';
		if (rest && /email/i.test(rest) && /email/i.test(o.impact || '')) {
			rest = '';
		}
		$summary.remove();
		$confirm.addClass('aib-critical').prepend($('<div class="aib-critical-title"></div>').text('⚠ ' + (question || o.title)))
			.append(detailLines(o.impact, o.undo, o.notUndoable, rest), consentRow($tick, o.consent, $no, $yes));
		return $confirm;
	}

	// Red box for a change that affects how a person is reached or logs in: old -> new, the impact, and a consent tick before saving.
	function criticalConfirm(o) {
		var $box = $('<div class="aib-critical" role="alertdialog"></div>');
		var $tick = $('<input type="checkbox">');
		var $ok = $('<button type="button" class="btn btn-sm btn-danger"></button>').text('Confirm & save').prop('disabled', true);
		$tick.on('change', function () { $ok.prop('disabled', !this.checked); });
		$ok.on('click', function () { o.onConfirm($ok); });
		$box.append($('<div class="aib-critical-title"></div>').text('⚠ ' + o.title),
				$('<div class="aib-critical-change"></div>').append($('<s></s>').text(o.from), ' → ', $('<b></b>').text(o.to)),
				detailLines(o.impact, o.undo, o.notUndoable),
				consentRow($tick, o.consent, $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', o.onCancel), $ok));
		return $box;
	}

	/** PTM for a student (Manage Recurring Classes > PTM): course, teacher, date, time in the student's time zone, duration, vendor; confirm books it. */
	async function showPtmCard(want) {
		var $loading = agentLoader('Getting the courses and teachers');
		var data = await staffPost('ptm/options', { studentId: want.studentId });
		$loading.remove();
		if (data.statusCode !== '1') {
			bookingNote(data.message || 'Could not load the courses right now.');
			return;
		}
		var courses = data.courses || [];
		var named = String(want.course || '').toLowerCase().trim();
		var wantedTeacher = String(want.teacher || '').toLowerCase().trim();
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Book a PTM · ' + (data.name || '')));
		var $course = $('<select class="form-control form-control-sm"></select>');
		courses.forEach(function (c, i) {
			var $o = $('<option></option>').val(i).text(c.course);
			if (named && c.course.toLowerCase().indexOf(named) >= 0 && !$course.find('option[selected]').length) {
				$o.attr('selected', 'selected');
			}
			$course.append($o);
		});
		var $teacher = $('<select class="form-control form-control-sm"></select>');
		function fillTeachers() {
			var c = courses[Number($course.val())] || {};
			$teacher.empty();
			(c.teachers || []).forEach(function (t) {
				var $o = $('<option></option>').val(t.teacherId).text((t.withdrawn ? '(WITHDRAWN) ' : '') + t.name);
				var pick = wantedTeacher ? t.name.toLowerCase().indexOf(wantedTeacher) >= 0 : t.teacherId === c.currentTeacherId && !c.endedOn;
				if (pick && !$teacher.find('option[selected]').length) {
					$o.attr('selected', 'selected');
				}
				$teacher.append($o);
			});
		}
		$course.on('change', fillTeachers);
		fillTeachers();
		var today = new Date();
		var todayIso = [today.getFullYear(), ('0' + (today.getMonth() + 1)).slice(-2), ('0' + today.getDate()).slice(-2)].join('-');
		var $date = $('<input type="date" class="form-control form-control-sm">').attr('min', todayIso).val(want.date || todayIso);
		var $time = $('<input type="time" class="form-control form-control-sm">').val(want.time || '');
		var $duration = $('<select class="form-control form-control-sm"></select>');
		for (var m = 5; m <= 90; m += 5) {
			$duration.append($('<option></option>').val(m).text(m + ' min'));
		}
		$duration.val(String(want.duration || 30));
		var $vendor = $('<select class="form-control form-control-sm"></select>').append($('<option value="LENS">LENS</option>'), $('<option value="ZOOM">ZOOM</option>'));
		var $msg = $('<div class="aib-book-meta"></div>');
		var $confirm = $('<div class="mt-1"></div>').hide();
		var $book = $('<button type="button" class="btn btn-sm btn-primary"></button>').text('Book PTM').prop('disabled', !data.canEdit || !courses.length);
		$book.on('click', function () {
			if (!$teacher.val() || !$date.val() || !$time.val()) {
				$msg.text('Choose the teacher, date and time.').css('color', '#dc2626');
				return;
			}
			var c = courses[Number($course.val())];
			$msg.text('');
			$confirm.empty().append($('<div class="aib-book-meta"></div>').text('Book a PTM for ' + (data.name || 'the student') + ' with ' + $teacher.find('option:selected').text()
				+ ' (' + c.course + ') on ' + $date.val() + ' at ' + $time.val() + ' ' + (data.timezone || 'student time') + ', ' + $duration.val()
				+ ' minutes on ' + $vendor.val() + '? The teacher and the student will get an email.'));
			var $yes = $('<button type="button" class="btn btn-sm btn-success mr-1"></button>').text('Confirm');
			var $no = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', function () { $confirm.hide(); });
			$yes.on('click', async function () {
				$yes.prop('disabled', true).text('Booking…');
				var out = await staffPost('ptm/save', { consent: true, studentId: want.studentId, subjectId: c.subjectId, teacherId: Number($teacher.val()), date: $date.val(),
					time: $time.val(), duration: Number($duration.val()), vendor: $vendor.val() });
				$confirm.hide();
				var ok = out.statusCode === '1';
				$msg.text(out.message || (ok ? 'PTM booked.' : 'Could not book the PTM.')).css('color', ok ? '#06640a' : '#dc2626');
				if (ok) {
					$book.prop('disabled', true);
				}
			});
			redStep($confirm, $yes, $no, { title: 'Book this PTM?', impact: 'The teacher and the student get the meeting email and it goes on both calendars.', undo: 'Yes: cancel the PTM on Manage Recurring Classes; the email already sent stays sent.', notUndoable: false }).show();
			scrollDown();
		});
		$card.append($('<div class="aib-contact-fields"></div>').append($course), $('<div class="aib-contact-fields"></div>').append($teacher),
			$('<div class="aib-contact-fields"></div>').append($date, $time),
			$('<div class="aib-contact-fields"></div>').append($duration, $vendor, $book),
			$('<div class="aib-book-meta"></div>').text('Time is in the student\'s time zone' + (data.timezone ? ' (' + data.timezone + ')' : '') + '. A PTM uses no class.'),
			$confirm, $msg);
		if (!data.canEdit) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('Booking needs the add right of LMS Management > Manage Recurring Classes.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	/** Class status (Manage Classes > Mark Session) for a student's or teacher's classes on a day; Confirm saves it. */
	async function showClassStatusCard(want) {
		var $loading = agentLoader('Getting the classes');
		var data = await staffPost('class-status/options', { personId: want.personId, teacher: !!want.teacher, date: want.date });
		$loading.remove();
		if (data.statusCode !== '1') {
			bookingNote(data.message || 'Could not load the classes right now.');
			return;
		}
		var wanted = String(want.status || '').toLowerCase();
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Class status · ' + (data.name || '') + ' · ' + data.day));
		(data.classes || []).forEach(function (c) {
			var $row = $('<div class="aib-contact"></div>');
			var $select = $('<select class="form-control form-control-sm"></select>').append($('<option value=""></option>').text('-- New status --'));
			(c.statuses || []).forEach(function (st) {
				var $o = $('<option></option>').val(st).text(st === 'Cancelled' ? 'Cancel class' : st);
				if (wanted && st.toLowerCase().indexOf(wanted) >= 0) {
					$o.attr('selected', 'selected');
				}
				$select.append($o);
			});
			var $now = $('<div class="aib-book-meta"></div>').text(c.type + ' · ' + c.time + (c.with ? ' · with ' + c.with : '') + ' · now: ' + c.status);
			var $msg = $('<div class="aib-book-meta"></div>');
			var $confirm = $('<div class="mt-1"></div>').hide();
			var $save = $('<button type="button" class="btn btn-sm btn-primary"></button>').text('Update').prop('disabled', !data.canEdit);
			$save.on('click', function () {
				if (!$select.val()) {
					$msg.text('Choose the new status.').css('color', '#dc2626');
					return;
				}
				$msg.text('');
				$confirm.empty().append($('<div class="aib-book-meta"></div>').text('Mark ' + (c.course || 'this class') + ' at ' + c.time + ' as "' + $select.val()
					+ '"? The class counts are updated and the teacher and the student get an email.'));
				var $yes = $('<button type="button" class="btn btn-sm btn-success mr-1"></button>').text('Confirm');
				var $no = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', function () { $confirm.hide(); });
				$yes.on('click', async function () {
					$yes.prop('disabled', true).text('Saving…');
					var out = await staffPost('class-status/save', { consent: true, meetingId: c.meetingId, result: $select.val() });
					$confirm.hide();
					var ok = out.statusCode === '1';
					$msg.text(out.message || (ok ? 'Class updated.' : 'Could not update the class.')).css('color', ok ? '#06640a' : '#dc2626');
					if (ok) {
						c.status = $select.val();
						$now.text(c.type + ' · ' + c.time + (c.with ? ' · with ' + c.with : '') + ' · now: ' + c.status);
					}
				});
				redStep($confirm, $yes, $no, { title: 'Change this class\'s result?', impact: 'The class counts change and the teacher and the student get an email.', undo: 'Yes: set the result again; the email already sent stays sent.', notUndoable: false }).show();
				scrollDown();
			});
			$row.append($('<div class="aib-book-name"></div>').text(c.course || c.type), $now, $('<div class="aib-contact-fields"></div>').append($select, $save), $confirm, $msg);
			$card.append($row);
		});
		$card.append($('<div class="aib-book-meta"></div>').text('Times are in ' + (data.name || 'the person') + '\'s time zone' + (data.timezone ? ' (' + data.timezone + ')' : '') + '.'));
		if (!data.canEdit) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('Updating needs the update right of Manage Classes.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	var WEEK_DAYS = [['Sun', 1], ['Mon', 2], ['Tue', 3], ['Wed', 4], ['Thu', 5], ['Fri', 6], ['Sat', 7]];

	/** Classes a series makes, counted as the server counts them (1 Sunday ... 7 Saturday). */
	function seriesCount(startIso, endIso, days) {
		if (!startIso || !endIso || !days.length) {
			return 0;
		}
		var d = new Date(startIso + 'T00:00:00');
		var end = new Date(endIso + 'T00:00:00');
		var n = 0;
		for (; d <= end; d.setDate(d.getDate() + 1)) {
			if (days.indexOf(d.getDay() + 1) >= 0) {
				n++;
			}
		}
		return n;
	}

	/** Recurring class for a student (Manage Recurring Classes): course, teacher, days, time in the student's time zone, dates; confirm creates it. */
	async function showRecurringCard(want) {
		var $loading = agentLoader('Getting the courses and teachers');
		var data = await staffPost('recurring/options', { studentId: want.studentId });
		$loading.remove();
		if (data.statusCode !== '1') {
			bookingNote(data.message || 'Could not load the courses right now.');
			return;
		}
		var courses = data.courses || [];
		var named = String(want.course || '').toLowerCase().trim();
		var wantedTeacher = String(want.teacher || '').toLowerCase().trim();
		var wantedDays = String(want.days || '').toLowerCase();
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Recurring class · ' + (data.name || '')));
		var $course = $('<select class="form-control form-control-sm"></select>');
		courses.forEach(function (c, i) {
			var $o = $('<option></option>').val(i).text(c.course);
			if (named && c.course.toLowerCase().indexOf(named) >= 0 && !$course.find('option[selected]').length) {
				$o.attr('selected', 'selected');
			}
			$course.append($o);
		});
		var $teacher = $('<select class="form-control form-control-sm"></select>');
		function fillTeachers() {
			var c = courses[Number($course.val())] || {};
			$teacher.empty();
			(c.teachers || []).forEach(function (t) {
				var $o = $('<option></option>').val(t.teacherId).text((t.withdrawn ? '(WITHDRAWN) ' : '') + t.name);
				var pick = wantedTeacher ? t.name.toLowerCase().indexOf(wantedTeacher) >= 0 : t.teacherId === c.currentTeacherId && !c.endedOn;
				if (pick && !$teacher.find('option[selected]').length) {
					$o.attr('selected', 'selected');
				}
				$teacher.append($o);
			});
		}
		$course.on('change', fillTeachers);
		fillTeachers();
		var $days = $('<div class="aib-contact-fields flex-wrap"></div>');
		WEEK_DAYS.forEach(function (d) {
			var $box = $('<input type="checkbox">').val(d[1]).prop('checked', wantedDays.indexOf(d[0].toLowerCase()) >= 0);
			$days.append($('<label class="aib-book-meta mr-1 mb-0"></label>').append($box, ' ' + d[0]));
		});
		var today = new Date();
		var todayIso = [today.getFullYear(), ('0' + (today.getMonth() + 1)).slice(-2), ('0' + today.getDate()).slice(-2)].join('-');
		var $time = $('<input type="time" class="form-control form-control-sm">').val(want.time || '');
		var $start = $('<input type="date" class="form-control form-control-sm">').attr('min', todayIso).val(want.startDate || todayIso);
		var $end = $('<input type="date" class="form-control form-control-sm">').attr('min', todayIso).val(want.endDate || data.sessionEnd || '');
		var $duration = $('<select class="form-control form-control-sm"></select>');
		for (var m = 5; m <= 90; m += 5) {
			$duration.append($('<option></option>').val(m).text(m + ' min'));
		}
		$duration.val(String(want.duration || 30));
		var $vendor = $('<select class="form-control form-control-sm"></select>').append($('<option value="LENS">LENS</option>'), $('<option value="ZOOM">ZOOM</option>'));
		var $count = $('<div class="aib-book-meta"></div>');
		function chosenDays() {
			return $days.find('input:checked').map(function () { return Number(this.value); }).get();
		}
		function recount() {
			var n = seriesCount($start.val(), $end.val(), chosenDays());
			$count.text(n ? 'Makes ' + n + ' classes and uses the student\'s complimentary or extra classes.' : 'Choose days and dates to see how many classes it makes.');
			return n;
		}
		$days.on('change', 'input', recount);
		$start.on('change', recount);
		$end.on('change', recount);
		recount();
		var $msg = $('<div class="aib-book-meta"></div>');
		var $confirm = $('<div class="mt-1"></div>').hide();
		var $create = $('<button type="button" class="btn btn-sm btn-primary"></button>').text('Create').prop('disabled', !data.canEdit || !courses.length);
		$create.on('click', function () {
			var n = recount();
			if (!$teacher.val() || !$time.val() || !n) {
				$msg.text('Choose the teacher, days, time and dates.').css('color', '#dc2626');
				return;
			}
			var c = courses[Number($course.val())];
			var dayNames = WEEK_DAYS.filter(function (d) { return chosenDays().indexOf(d[1]) >= 0; }).map(function (d) { return d[0]; }).join(', ');
			$msg.text('');
			$confirm.empty().append($('<div class="aib-book-meta"></div>').text('Create ' + n + ' classes of ' + c.course + ' for ' + (data.name || 'the student') + ' with '
				+ $teacher.find('option:selected').text() + ', every ' + dayNames + ' at ' + $time.val() + ' ' + (data.timezone || 'student time') + ' for ' + $duration.val()
				+ ' minutes, ' + $start.val() + ' to ' + $end.val() + ' on ' + $vendor.val() + '?'));
			var $yes = $('<button type="button" class="btn btn-sm btn-success mr-1"></button>').text('Confirm');
			var $no = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', function () { $confirm.hide(); });
			$yes.on('click', async function () {
				$yes.prop('disabled', true).text('Creating…');
				var out = await staffPost('recurring/save', { consent: true, studentId: want.studentId, subjectId: c.subjectId, teacherId: Number($teacher.val()), startDate: $start.val(),
					endDate: $end.val(), days: chosenDays(), time: $time.val(), duration: Number($duration.val()), vendor: $vendor.val() });
				$confirm.hide();
				var ok = out.statusCode === '1';
				$msg.text(out.message || (ok ? 'Recurring class created.' : 'Could not create it.')).css('color', ok ? '#06640a' : '#dc2626');
				if (ok) {
					$create.prop('disabled', true);
				}
			});
			redStep($confirm, $yes, $no, { title: 'Create these classes?', impact: "Every class goes on the teacher's and the student's calendars and uses the student's classes.", undo: 'Yes: inactivate the series on Manage Recurring Classes.', notUndoable: false }).show();
			scrollDown();
		});
		$card.append($('<div class="aib-contact-fields"></div>').append($course), $('<div class="aib-contact-fields"></div>').append($teacher), $days,
			$('<div class="aib-contact-fields"></div>').append($time, $duration, $vendor),
			$('<div class="aib-contact-fields"></div>').append($start, $end, $create),
			$('<div class="aib-book-meta"></div>').text('Time is in the student\'s time zone' + (data.timezone ? ' (' + data.timezone + ')' : '') + '.'),
			$count, $confirm, $msg);
		if (!data.canEdit) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('Creating needs the add right of LMS Management > Manage Recurring Classes.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	/** Recommended teachers per course (Teacher Availability Management) for the student's time window; Map opens the mapping card. */
	function showBestTeacherCard(data) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Best teachers · ' + (data.student || '')),
			$('<div class="aib-book-meta mb-1"></div>').text('Window ' + (data.window || '') + ' · next 7 days'));
		(data.courses || []).forEach(function (c) {
			var $course = $('<div class="aib-contact"></div>').append($('<div class="aib-book-name"></div>').text(c.course));
			if (!(c.teachers || []).length) {
				$course.append($('<div class="aib-book-meta"></div>').text(c.note || 'No teacher is free in this window.'));
			}
			if ((c.noAvailability || []).length) {
				$course.append($('<div class="aib-book-meta"></div>').css('color', '#b45309')
					.text('⚠ Availability not set: ' + c.noAvailability.join(', ')));
			}
			// list only: mapping opens after the staff member picks a teacher in the chat
			if (c.need) {
				$course.append($('<div class="aib-book-meta"></div>').text('Needs ' + c.need));
			}
			(c.teachers || []).forEach(function (t) {
				var $tags = $('<span></span>');
				(t.tags || []).forEach(function (tag) {
					$tags.append($('<span class="aib-tag"></span>').addClass('aib-tag-' + tag.toLowerCase().replace(/\s+/g, '-')).text(tag));
				});
				var $who = $('<div class="aib-best"></div>').append(
					$('<div></div>').append($('<b></b>').text(t.name), document.createTextNode(' · ' + [t.country, t.timezone].filter(Boolean).join(', ') + ' '), $tags),
					$('<div class="aib-book-meta"></div>').text(t.why || ''));
				(t.times || []).forEach(function (line) {
					$who.append($('<div class="aib-book-meta"></div>').text('🕒 ' + line));
				});
				$course.append($who);
			});
			$card.append($course);
		});
		$('#aiBotBody').append($card);
		scrollDown();
	}

	/** Teacher mapping for a student (Manage LMS Users > Assign Teacher): pick a teacher and start date, then confirm. The portal emails the teacher and the student. */
	async function showMappingCard(want) {
		// the reply carries the card the tool just read; older replies (or a missing card) read it here
		var data = want.card;
		if (!data) {
			var $loading = agentLoader('Getting the courses and teachers');
			data = await staffPost('mapping/courses', { studentId: want.studentId });
			$loading.remove();
		}
		if (data.statusCode !== '1') {
			bookingNote(data.message || 'Could not load the courses right now.');
			return;
		}
		var courses = data.courses || [];
		var named = String(want.course || '').toLowerCase().trim();
		var matches = named ? courses.filter(function (c) { return c.course.toLowerCase().indexOf(named) >= 0; }) : [];
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Teacher mapping · ' + (data.name || '')));
		var $list = $('<div></div>');
		function render(list) {
			$list.empty();
			list.forEach(function (c) { $list.append(mappingRow(c, data, want)); });
		}
		render(matches.length ? matches : courses);
		$card.append($list);
		// a named course gets its card only; the bot asks for the next course
		if (!named && matches.length && matches.length < courses.length) {
			$card.append($('<a href="javascript:void(0);" class="aib-book-meta"></a>').text('Show all courses').on('click', function () {
				render(courses);
				$(this).remove();
			}));
		}
		if (!courses.length) {
			$card.append($('<div class="aib-book-meta"></div>').text('No courses in the current enrollment.'));
		}
		if (!data.canEdit) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('Mapping needs the update right of LMS Management > Manage LMS Users.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	function mappingRow(c, data, want) {
		var $row = $('<div class="aib-contact"></div>');
		var $now = $('<div class="aib-book-meta"></div>').text(!c.currentTeacher ? 'No teacher mapped'
			: c.endedOn ? c.currentTeacher + ' · ended ' + c.endedOn + (c.endReason ? ' (' + c.endReason + ')' : '')
			: 'Now: ' + c.currentTeacher + (c.since ? ' · since ' + c.since : ''));
		var $teacher = $('<select class="form-control form-control-sm"></select>').append($('<option value="0"></option>').text('-- Select teacher --'));
		var wantedTeacher = String(want.teacher || '').toLowerCase().trim();
		var wantedWords = wantedTeacher.split(/\s+/).filter(function (w) { return w; });
		var chosen = null;
		(c.teachers || []).forEach(function (t) {
			var $o = $('<option></option>').val(t.teacherId).text((t.withdrawn ? '(WITHDRAWN) ' : '') + t.name);
			// the id a tool gave, or every word of the name the user said (a middle name may be left out)
			var name = String(t.name || '').toLowerCase();
			var hit = (want.teacherId && Number(t.teacherId) === Number(want.teacherId))
				|| (wantedWords.length > 0 && wantedWords.every(function (w) { return name.indexOf(w) >= 0; }));
			if (hit && !chosen) {
				$o.attr('selected', 'selected');
				chosen = t;
			}
			$teacher.append($o);
		});
		var today = new Date();
		var iso = want.startDate || [today.getFullYear(), ('0' + (today.getMonth() + 1)).slice(-2), ('0' + today.getDate()).slice(-2)].join('-');
		var $date = $('<input type="date" class="form-control form-control-sm">').val(iso);
		// optional end in the same save, as the popup allows; shown only when the user spoke of an end date
		var $endBox = $('<div class="aib-end"></div>').hide();
		var $endDate = $('<input type="date" class="form-control form-control-sm">').val(!want.end && want.endDate ? want.endDate : '');
		var $endReason = $('<select class="form-control form-control-sm"></select>').append($('<option value=""></option>').text('-- Reason --'));
		(data.endReasons || []).forEach(function (r) { $endReason.append($('<option></option>').val(r).text(r)); });
		var $endOther = $('<input type="text" class="form-control form-control-sm mt-1" maxlength="499" placeholder="Write the reason">').hide();
		$endReason.on('change', function () { $endOther.toggle($endReason.val() === 'Other'); });
		var $endInactive = $('<input type="checkbox">');
		$endBox.append($('<div class="aib-contact-fields"></div>').append($endDate, $endReason), $endOther,
			$('<label class="aib-book-meta d-block mt-1"></label>').append($endInactive, ' Inactive Future Classes'));
		var $msg = $('<div class="aib-book-meta"></div>');
		var $assign = $('<button type="button" class="btn btn-sm btn-primary"></button>').text(c.currentTeacherId ? 'Change' : 'Assign').prop('disabled', !data.canEdit);
		var $confirm = $('<div class="mt-1"></div>').hide();
		$assign.on('click', function () {
			var teacherId = Number($teacher.val());
			if (!teacherId) {
				$msg.text('Choose a teacher first.').css('color', '#dc2626');
				return;
			}
			if (!$date.val()) {
				$msg.text('Choose a start date.').css('color', '#dc2626');
				return;
			}
			var ending = $endBox.is(':visible') && $endDate.val();
			if (ending && (!$endReason.val() || ($endReason.val() === 'Other' && !$.trim($endOther.val())))) {
				$msg.text('Reason for ending enrollment is required.').css('color', '#dc2626');
				return;
			}
			if (ending && $endDate.val() < $date.val()) {
				$msg.text('The end date must be after the start date.').css('color', '#dc2626');
				return;
			}
			var name = $teacher.find('option:selected').text();
			var same = Number(c.currentTeacherId) === teacherId && !c.endedOn;
			$msg.text('');
			// the full course name is right above on the card, so the question uses the short one
			$confirm.empty().append($('<div class="aib-book-meta"></div>').text((same ? 'Change the start date of ' + name + ' for ' + shortCourse(c.course) + ' to ' + $date.val()
				: 'Map ' + name + ' to ' + (data.name || 'the student') + ' for ' + shortCourse(c.course) + ' from ' + $date.val())
				+ (ending ? ' and end it on ' + $endDate.val() + ' (' + ($endReason.val() === 'Other' ? $.trim($endOther.val()) : $endReason.val()) + ')' : '')
				+ '?' + (same ? '' : ' The teacher and the student will get an email.')));
			var $yes = $('<button type="button" class="btn btn-sm btn-success mr-1"></button>').text('Confirm');
			var $no = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', function () { $confirm.hide(); });
			$yes.on('click', async function () {
				$yes.prop('disabled', true).text('Saving…');
				// the portal save can take a few seconds; say it is still going
				var slow = setTimeout(function () { $yes.text('Still saving, almost done…'); }, 4000);
				var out = await staffPost('mapping/save', { consent: true, studentId: want.studentId, subjectId: c.subjectId, teacherId: teacherId, startDate: $date.val(),
					endDate: ending ? $endDate.val() : '', reason: ending ? $endReason.val() : '', otherReason: ending ? $.trim($endOther.val()) : '',
					inactiveFutureClasses: ending && $endInactive.is(':checked') });
				clearTimeout(slow);
				$confirm.hide();
				var ok = out.statusCode === '1';
				$msg.text(out.message || (ok ? 'Saved.' : 'Could not save.')).css('color', ok ? '#06640a' : '#dc2626');
				if (ok) {
					c.currentTeacherId = teacherId;
					c.since = $date.val();
					var who = name.replace('(WITHDRAWN) ', '');
					$now.text('Now: ' + who + ' · since ' + $date.val() + (ending ? ' · ends ' + $endDate.val() : ''));
					$assign.text('Change');
					$cancel.hide();
					var student = data.name || 'the student';
					var next = (data.courses || []).filter(function (o) { return o !== c && (!o.currentTeacherId || o.endedOn); });
					savedFollowUp(same ? 'Done! ' + who + "'s start date for **" + c.course + '** is now ' + $date.val() + '. Thank you for keeping it up to date.'
						: pick(['All set! 🎉 **' + who + '** is now ' + student + "'s teacher for **" + c.course + '** from ' + $date.val()
							+ '. Both of them have been emailed. Thank you for taking care of this!',
							'Done! ' + student + ' and **' + who + '** are now matched for **' + c.course + '** from ' + $date.val()
							+ '. The welcome emails are on their way. Thanks a lot!']), function () {
						// the card comes below this message with the teacher list and the date open to change
						$who.filter('.aib-book-name').hide();
						$teacher.show();
						$msg.text('');
						$cancel.show();
						state.mapping = api;
						api.toBottom();
						$teacher.trigger('focus');
					}, function () {
						if (!next.length) {
							return false;
						}
						addMessage('ASSISTANT', 'Shall we find a teacher for ' + student + "'s next course?");
						var $next = $('<div class="aib-choices" role="group" aria-label="Quick replies"></div>');
						next.slice(0, 4).forEach(function (o) {
							var short = shortCourse(o.course);
							$next.append($('<button type="button" class="aib-choice"></button>').text(short).on('click', function () {
								if (!state.busy) {
									send('Best teacher for ' + student + ' in ' + short);
								}
							}));
						});
						$('#aiBotBody').append($next);
						scrollDown();
						return true;
					});
				}
			});
			redStep($confirm, $yes, $no, { title: 'Map this teacher?', impact: 'The teacher sees the student for this course and both get an email.', undo: 'Yes: end the mapping; the email already sent stays sent.', notUndoable: false }).show();
			scrollDown();
		});
		// a teacher the user already chose is shown as text, not a list to pick from again
		var $who = chosen ? $('<div class="aib-book-name flex-grow-1"></div>').text(chosen.name).add($teacher.hide()) : $teacher;
		// shown only when the card is opened again after a save: leaves the mapping as it is
		var $cancel = $('<button type="button" class="btn btn-sm btn-light ml-1"></button>').text('Cancel').hide().on('click', function () {
			$teacher.val(String(c.currentTeacherId || 0));
			$date.val(c.since || $date.val());
			$confirm.hide();
			$msg.text('');
			$cancel.hide();
			if (chosen) {
				$teacher.hide();
				$who.filter('.aib-book-name').text($teacher.find('option:selected').text().replace('(WITHDRAWN) ', '')).show();
			}
			addMessage('ASSISTANT', (THANKS[state.lang] || THANKS.en).kept);
		});
		var $warn = !chosen && wantedWords.length ? $('<div class="aib-book-meta"></div>').css('color', '#b45309')
			.text((want.teacher || 'This teacher') + ' is not in this course\'s Available Teacher list, so they cannot be mapped here. Pick from the list.') : $();
		// the end date shows only when the user spoke of one
		var withEnd = want.withEnd || (!want.end && want.endDate);
		if (withEnd) {
			$endBox.show();
		}
		$row.append($('<div class="aib-book-name"></div>').text(c.course), $now, $warn,
			$('<div class="aib-contact-fields"></div>').append($who, $date, $assign, $cancel), withEnd ? $endBox : $(), $confirm, $msg);
		// reply buttons like 'Start today' act on this row in the widget, not through Navi
		var api = {
			alive: function () {
				return $.contains(document.documentElement, $row[0]);
			},
			toBottom: function () {
				$('#aiBotBody').append($row.closest('.aib-book'));
				scrollDown();
			},
			startToday: function () {
				var d = new Date();
				$date.val([d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-'));
				api.toBottom();
				$assign.trigger('click');
			},
			confirm: function () {
				api.toBottom();
				$assign.trigger('click');
			},
			cancel: function () {
				$row.closest('.aib-book').remove();
				state.mapping = null;
			},
			pickDate: function () {
				api.toBottom();
				$date.trigger('focus');
				try {
					$date[0].showPicker();
				} catch (e) {
					// older browsers: the focused box is enough
				}
			}
		};
		if (chosen) {
			state.mapping = api;
		}
		$teacher.on('change', function () { state.mapping = api; });
		if (c.currentTeacherId && !c.endedOn) {
			$row.append(mappingEnd(c, data, want, $now));
		}
		return $row;
	}

	var END_WARNING_REASONS = ['Teacher Replaced', 'Teacher Withdrawn', 'Student Withdrawn'];

	/** End mapping: the popup's end date (not before the start), reason and Inactive Future Classes, with the popup's warnings. No email is sent. */
	function mappingEnd(c, data, want, $now) {
		var $box = $('<div class="mt-1"></div>');
		var $open = $('<a href="javascript:void(0);" class="aib-book-meta"></a>').text('End mapping');
		var $panel = $('<div class="aib-end"></div>').hide();
		var today = new Date();
		var todayIso = [today.getFullYear(), ('0' + (today.getMonth() + 1)).slice(-2), ('0' + today.getDate()).slice(-2)].join('-');
		var $date = $('<input type="date" class="form-control form-control-sm">').attr('min', c.since || '').val(want.endDate || todayIso);
		var $reason = $('<select class="form-control form-control-sm"></select>').append($('<option value=""></option>').text('-- Reason --'));
		(data.endReasons || []).forEach(function (r) {
			$reason.append($('<option></option>').val(r).text(r));
		});
		if (want.reason) {
			var wanted = String(want.reason).toLowerCase();
			$reason.find('option').each(function () {
				if ($(this).val().toLowerCase() === wanted) {
					$reason.val($(this).val());
				}
			});
		}
		var $other = $('<input type="text" class="form-control form-control-sm mt-1" maxlength="499" placeholder="Write the reason">').toggle($reason.val() === 'Other');
		$reason.on('change', function () { $other.toggle($reason.val() === 'Other'); });
		var $inactive = $('<input type="checkbox">');
		var $msg = $('<div class="aib-book-meta"></div>');
		var $confirm = $('<div class="mt-1"></div>').hide();
		var $end = $('<button type="button" class="btn btn-sm btn-danger"></button>').text('End').prop('disabled', !data.canEdit);
		$end.on('click', function () {
			if (!$date.val() || !$reason.val() || ($reason.val() === 'Other' && !$other.val().trim())) {
				$msg.text('Choose the end date and the reason.').css('color', '#dc2626');
				return;
			}
			$msg.text('');
			var text = END_WARNING_REASONS.indexOf($reason.val()) >= 0
				? 'You are about to end mapping between ' + (data.name || 'the student') + ' and ' + c.currentTeacher + ' for ' + c.course + '. Please note that any recurring class created for this mapping will be deactivated after the enrollment end date. If for any reason the class is not deactivated, kindly do the same from the Recurring Class menu.'
				: $inactive.is(':checked')
					? 'Please note that any class created for this mapping will be deactivated after the enrollment end date. If for any reason the class is not deactivated, kindly do the same from the Recurring Class menu.'
					: 'End the mapping of ' + (data.name || 'the student') + ' with ' + c.currentTeacher + ' for ' + c.course + ' on ' + $date.val() + '?';
			$confirm.empty().append($('<div class="aib-book-meta"></div>').text(text + ' No email is sent.'));
			var $yes = $('<button type="button" class="btn btn-sm btn-danger mr-1"></button>').text('Confirm end');
			var $no = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Cancel').on('click', function () { $confirm.hide(); });
			$yes.on('click', async function () {
				$yes.prop('disabled', true).text('Ending…');
				var out = await staffPost('mapping/end', { consent: true, studentId: want.studentId, subjectId: c.subjectId, endDate: $date.val(), reason: $reason.val(),
					otherReason: $other.val(), inactiveFutureClasses: $inactive.is(':checked') });
				$confirm.hide();
				var ok = out.statusCode === '1';
				$msg.text(out.message || (ok ? 'Mapping ended.' : 'Could not end the mapping.')).css('color', ok ? '#06640a' : '#dc2626');
				if (ok) {
					c.endedOn = $date.val();
					$now.text(c.currentTeacher + ' · ended ' + $date.val() + ' (' + ($reason.val() === 'Other' ? $other.val() : $reason.val()) + ')');
					$open.remove();
					$panel.find('input,select,button').prop('disabled', true);
				}
			});
			redStep($confirm, $yes, $no, { title: 'End this mapping?', impact: 'The teacher stops teaching this student for the course; with the box ticked, future classes are inactivated.', undo: 'Partly: map the teacher again, but inactivated classes must be set up again.', notUndoable: true }).show();
			scrollDown();
		});
		$open.on('click', function () { $panel.toggle(); scrollDown(); });
		$panel.append($('<div class="aib-contact-fields"></div>').append($date, $reason), $other,
			$('<label class="aib-book-meta d-block mt-1"></label>').append($inactive, ' Inactive Future Classes'),
			$('<div class="aib-contact-fields"></div>').append($end), $confirm, $msg);
		if (want.end) {
			$panel.show();
		}
		return $box.append($open, $panel);
	}

	/** Portal pages opened in a new tab, e.g. a student's transcript. Only same-site links are shown. */
	function showLinksCard(data) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text(data.title || 'Links'));
		if (data.status) {
			var ok = data.status === 'Published';
			$card.append($('<span class="aib-status-badge mr-1"></span>').text(data.status).css({ background: ok ? '#e5f4e4' : '#f9eeda', color: ok ? '#06640a' : '#8a5a00' }));
		}
		if (data.note) {
			$card.append($('<div class="aib-book-meta mb-1"></div>').text(data.note));
		}
		var links = (data.links || []).map(function (l) {
			try {
				var url = new URL(l.url, window.location.href);
				return url.origin === window.location.origin ? { label: l.label || 'Open', sub: l.sub, href: url.href } : null;
			} catch (e) {
				return null;
			}
		}).filter(Boolean);
		if (links.length === 1) {
			$card.append($('<a class="aib-link-btn" target="_blank" rel="noopener"></a>').attr('href', links[0].href).text(links[0].label));
		} else {
			// several pages: one row each, "Type · details" shown as a tag and the details, View on the right
			var $list = $('<div class="aib-link-list"></div>');
			links.forEach(function (l, i) {
				var parts = l.label.split(' · ');
				var $text = $('<div class="aib-link-text"></div>');
				if (parts.length > 1) {
					$text.append($('<span class="aib-link-tag"></span>').text(parts.shift()));
				}
				$text.append($('<span class="aib-link-name"></span>').text(parts.join(' · ')));
				if (l.sub) {
					$text.append($('<div class="aib-book-meta"></div>').text(l.sub));
				}
				$list.append($('<div class="aib-link-row"></div>').toggle(i < 5).append($text,
					$('<a class="aib-link-open" target="_blank" rel="noopener">View</a>').attr('href', l.href)));
			});
			$card.append($list);
			if (links.length > 5) {
				var $more = $('<button type="button" class="aib-link-more"></button>').text('Show ' + (links.length - 5) + ' more');
				$more.on('click', function () {
					$list.children().show();
					$more.remove();
				});
				$card.append($more);
			}
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	/** Same counts and colours as the course card on the Book Classes page. */
	function classCounts(c) {
		var $row = $('<span class="aib-counts"></span>');
		[['Left', c.left, '#f0b93a'], ['Missed by You', c.missedByYou, '#343a40'], ['Missed by Teacher', c.missedByTeacher, '#d6438a'],
			['Rescheduled', c.rescheduled, '#f39c4a'], ['Completed', c.completed, '#6f4f8f']].forEach(function (k) {
			$row.append($('<span class="aib-count"></span>').append(document.createTextNode(k[0] + ': '),
				$('<b></b>').text(Number(k[1] || 0)).css('background', k[2])));
		});
		return $row;
	}

	async function showStaffBooking(student) {
		clearBookingCards();
		var $loading = agentLoader('Getting ' + (student.name || 'the student') + "'s courses");
		var res = await staffPost('booking/courses', { studentId: student.studentId });
		$loading.remove();
		if (res.statusCode !== '1') {
			bookingNote(res.message || 'Could not load the courses.');
			return;
		}
		if (!res.found) {
			bookingNote(res.reason || 'Booking is not available for this student.');
			return;
		}
		var courses = res.courses || [];
		var wanted = (student.course || '').toLowerCase();
		var match = wanted ? courses.filter(function (c) {
			var name = (c.course || '').toLowerCase();
			return name === wanted || name.indexOf(wanted) >= 0 || wanted.indexOf(name) >= 0;
		}) : [];
		// A named course shows on its own; the rest stay one click away.
		renderStaffCourses(student, match.length === 1 ? match : courses, courses, res.canBook);
		if (match.length === 1 && !match[0].blockedReason) {
			staffSlots(student, match[0], 0, true, res.canBook);
		}
	}

	function renderStaffCourses(student, shown, all, canBook) {
		if (state.$subjectCard) {
			state.$subjectCard.remove();
		}
		var single = shown.length === 1 && all.length > 1;
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>')
			.text((single ? 'Course' : 'Choose a course') + ' for ' + (student.name || 'the student')));
		state.$subjectCard = $card;
		if (!all.length) {
			$card.append($('<div></div>').text('No courses are available for booking.'));
		}
		shown.forEach(function (c) {
			var meta = c.blockedReason || (c.teacher + ' · ' + Number(c.leftToBookThisWeek || 0) + ' can be booked this week');
			var $btn = subjectButton(c.course || 'Course', meta, c.blockedReason, function () {
				$card.find('.aib-book-btn').removeClass('on');
				$btn.addClass('on');
				staffSlots(student, c, 0, true, canBook);
			}).toggleClass('on', single);
			$btn.append(classCounts(c));
			$card.append($btn);
		});
		if (single) {
			$card.append($('<button type="button" class="btn btn-sm btn-light mt-1"></button>').text('Show all ' + all.length + ' courses')
				.on('click', function () {
					clearSlotCards();
					renderStaffCourses(student, all, all, canBook);
				}));
		}
		if (!canBook) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('You can see the slots, but booking needs the add right of Manage Classes.'));
		}
		var $after = state.$slotCard;
		if ($after) {
			$after.before($card);
		} else {
			$('#aiBotBody').append($card);
		}
		scrollDown();
	}

	async function staffSlots(student, course, weekOffset, findFirst, canBook) {
		var $loading = agentLoader('Checking free slots');
		var res = await staffPost('booking/slots', { studentId: student.studentId, subjectId: course.subjectId, weekOffset: weekOffset });
		$loading.remove();
		if (res.statusCode !== '1' || !res.found) {
			bookingNote(res.reason || res.message || 'Could not load free slots right now.');
			return;
		}
		var slots = res.slots || [];
		if (findFirst && !slots.length && weekOffset < MAX_WEEK_OFFSET) {
			staffSlots(student, course, weekOffset + 1, true, canBook);
			return;
		}
		clearSlotCards();
		var $card = $('<div class="aib-note aib-book"></div>');
		state.$slotCard = $card;
		$card.append($('<div class="font-weight-bold"></div>').text((res.course || course.course) + (res.teacher ? ' with ' + res.teacher : '')));
		if (findFirst && slots.length && weekOffset > 0) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text('No free slots this week, showing the next week that has some.'));
		}
		var days = [];
		slots.forEach(function (v) {
			var last = days[days.length - 1];
			if (!last || last.day !== v.day) {
				days.push(last = { day: v.day, slots: [] });
			}
			last.slots.push(v);
		});
		days.forEach(function (d) {
			var $times = $('<div class="aib-slot-times"></div>');
			d.slots.forEach(function (v) {
				var $chip = $('<button type="button" class="aib-slot"></button>').text(v.time);
				$chip.on('click', function () {
					$card.find('.aib-slot').removeClass('on');
					$chip.addClass('on');
					staffConfirm(student, course, res, d.day, v, canBook, weekOffset);
				});
				$times.append($chip);
			});
			$card.append($('<div class="aib-slot-day"></div>').append($('<div class="aib-slot-date"></div>').text(d.day), $times));
		});
		if (!slots.length) {
			$card.append($('<div class="mt-1"></div>').text('No free slots in this week.'));
		}
		$card.append($('<div class="aib-book-meta mt-1"></div>').text('Times are in the student\'s time zone, ' + res.timezone + ' · each class is ' + res.classMinutes + ' minutes'));
		var $nav = $('<div class="mt-1"></div>');
		if (weekOffset > 0) {
			$nav.append($('<button type="button" class="btn btn-sm btn-light mr-1"></button>').text('‹ Previous week')
				.on('click', function () { staffSlots(student, course, weekOffset - 1, false, canBook); }));
		}
		if (weekOffset < MAX_WEEK_OFFSET) {
			$nav.append($('<button type="button" class="btn btn-sm btn-light"></button>').text('Next week ›')
				.on('click', function () { staffSlots(student, course, weekOffset + 1, false, canBook); }));
		}
		$('#aiBotBody').append($card.append($nav));
		scrollDown();
	}

	function staffConfirm(student, course, res, day, slot, canBook, weekOffset) {
		if (state.$confirmCard) {
			state.$confirmCard.remove();
		}
		var $card = $('<div class="aib-note aib-book"></div>');
		state.$confirmCard = $card;
		// one heading with course, teacher and time; then the usual red lines
		$card.append($('<div class="aib-critical-title"></div>').text('⚠ Book ' + (res.course || course.course) + (res.teacher ? ' with ' + res.teacher : '') + ' for '
			+ (student.name || 'the student') + ' on ' + day + ', ' + slot.time + ' (' + res.timezone + ')?'));
		var $tick = $('<input type="checkbox">');
		$card.addClass('aib-critical').append(detailLines('It uses one of the student\'s classes and both get the usual booking email.',
			'Yes: cancel the class on Manage Classes; the email stays sent.'));
		var $error = $('<div class="text-danger mt-1"></div>').hide();
		var $book = $('<button type="button" class="btn btn-sm btn-danger"></button>').text('Confirm & book').prop('disabled', true);
		$tick.on('change', function () { $book.prop('disabled', !canBook || !this.checked); });
		$book.on('click', async function () {
			$error.hide();
			$book.prop('disabled', true).text('Booking… this takes a few seconds');
			setBusy(1);
			var out = await staffPost('booking/book', { consent: true, conversationId: state.conversationId, studentId: student.studentId, subjectId: course.subjectId, start: slot.start, weekOffset: weekOffset });
			setBusy(-1);
			if (out.statusCode !== '1') {
				$book.prop('disabled', !$tick.prop('checked')).text('Confirm & book');
				$error.text(out.message || 'The class could not be booked.').show();
				scrollDown();
				return;
			}
			if (state.$slotCard) {
				state.$slotCard.remove();
				state.$slotCard = null;
			}
			state.$confirmCard = null;
			$card.find('button').remove();
			$card.append($('<div class="text-success font-weight-bold mt-1"></div>').text('✓ ' + out.message));
			scrollDown();
		});
		if (!canBook) {
			$card.append($('<div class="aib-book-meta"></div>').text('Booking needs the add right of Manage Classes.'));
		}
		$('#aiBotBody').append($card.append(consentRow($tick, 'I have checked the course, teacher and time with the family', $(), $book), $error));
		scrollDown();
	}

	/** Staff change proposed by the bot as one sentence (note, booking): the same red card with a tick. */
	function showConfirmCard(actionId, subject) {
		showChangeCard(actionId, { level: 'CRITICAL', title: 'Please confirm', text: subject, impact: 'This is saved on the portal straight away.',
			undo: 'It can be changed again on the portal page.' });
	}

	// A change to save: what changes (old -> new), what else it does, whether it can be undone. Always red with a tick; DOUBLE also needs a typed word.
	function showChangeCard(actionId, c) {
		var level = c.level === 'DOUBLE' ? 'DOUBLE' : 'CRITICAL';
		var red = true;
		var $card = $('<div class="aib-note aib-book aib-change"></div>').toggleClass('aib-critical', red)
			.append($('<div class="font-weight-bold mb-1"></div>').toggleClass('aib-critical-title', red).text((red ? '⚠ ' : '') + (c.title || 'Change')));
		(c.rows || []).forEach(function (r) {
			var $row = $('<div class="aib-change-row"></div>').append($('<div class="aib-book-name"></div>').text(r.label),
				$('<div></div>').append($('<s></s>').text(r.from || '(empty)'), ' → ', $('<b></b>').text(r.to)));
			if (r.note) {
				$row.append($('<div class="aib-book-meta"></div>').text(r.note));
			}
			$card.append($row);
		});
		if (c.text) {
			$card.append($('<div class="aib-critical-change"></div>').text(c.text));
		}
		$card.append(detailLines(c.impact || 'This is saved on the portal straight away.', c.undo, c.notUndoable));
		var $tick = $('<input type="checkbox">');
		var $typed = $('<input type="text" class="form-control form-control-sm mb-1" autocomplete="off">').attr('placeholder', 'Type ' + (c.typeWord || '') + ' to confirm');
		if (level === 'DOUBLE') {
			$card.append($typed);
		}
		var $msg = $('<div class="aib-book-meta"></div>');
		var $ok = $('<button type="button" class="btn btn-sm"></button>').addClass(red ? 'btn-danger' : 'btn-primary').text(red ? 'Confirm & save' : 'Confirm');
		var $no = $('<button type="button" class="btn btn-sm btn-outline-secondary">Cancel</button>');
		function ready() {
			$ok.prop('disabled', (red && !$tick.prop('checked')) || (level === 'DOUBLE' && $.trim($typed.val()).toUpperCase() !== String(c.typeWord || '').toUpperCase()));
		}
		$tick.on('change', ready);
		$typed.on('input', ready);
		ready();
		function resolve(confirm) {
			$card.find('button').prop('disabled', true);
			post('action/resolve', { actionId: actionId, confirm: confirm, consent: $tick.prop('checked'), typed: $typed.val() }, function (res) {
				$card.find('button, input').remove();
				$msg.text(res.message || 'Something went wrong. Please try again.').css('color', res.statusCode === '1' ? '#06640a' : '#dc2626');
				if (confirm && res.statusCode === '1') {
					savedFollowUp(pick(['Saved! ✅ ', 'All done! ', 'Done and logged. ']) + (res.message || '') + ' Thank you!');
				}
			}, function () {
				ready();
				$no.prop('disabled', false);
				$msg.text('Could not reach the server. Nothing was changed.').css('color', '#dc2626');
			});
		}
		$ok.on('click', function () { resolve(true); });
		$no.on('click', function () { resolve(false); });
		$card.append(consentRow($tick, c.consent, $no, $ok), $msg);
		$('#aiBotBody').append($card);
		scrollDown();
	}

	async function showClubsCard(wantedClub) {
		clearClubCards();
		var $loading = agentLoader('Getting the clubs');
		try {
			var res = await quietPost(url('clubs'), {});
			if (res.statusCode !== '1') {
				bookingNote(res.message || 'Could not load the clubs right now.');
				return;
			}
			var clubs = res.clubs || [];
			if (!clubs.length) {
				bookingNote('No clubs are available on your account.');
				return;
			}
			renderClubs(clubs, wantedClub);
		} catch (e) {
			bookingNote('Could not load the clubs right now.', 'Try again', function () { showClubsCard(wantedClub); });
		} finally {
			$loading.remove();
		}
	}

	function renderClubs(clubs, wantedClub) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text('Choose a club to join'));
		state.$clubCard = $card;
		var chips = {};
		var groups = {};
		clubs.forEach(function (c) {
			if (!groups[c.group]) {
				groups[c.group] = $('<div class="aib-slot-times"></div>');
				$card.append($('<div class="aib-slot-day"></div>').append($('<div class="aib-slot-date"></div>').text(c.group), groups[c.group]));
			}
			var $chip = $('<button type="button" class="aib-slot aib-club"></button>').text((c.joined ? '✓ ' : '') + c.name).prop('disabled', c.joined);
			$chip.on('click', function () {
				$card.find('.aib-club').removeClass('on');
				$chip.addClass('on');
				confirmClub(c, $chip);
			});
			groups[c.group].append($chip);
			chips[c.clubName] = $chip;
		});
		$('#aiBotBody').append($card);
		scrollDown();
		if (wantedClub) {
			var wanted = wantedClub.toLowerCase().replace(/\bclub\b/g, '').trim();
			var match = clubs.filter(function (c) { return c.name.toLowerCase().replace(/\bclub\b/g, '').trim() === wanted; });
			if (match.length !== 1) {
				match = clubs.filter(function (c) { return c.name.toLowerCase().indexOf(wanted) >= 0; });
			}
			if (match.length === 1) {
				if (match[0].joined) {
					bookingNote('You have already joined ' + match[0].name + '.');
				} else {
					chips[match[0].clubName].trigger('click');
				}
			}
		}
	}

	function confirmClub(club, $chip) {
		if (state.$clubConfirm) {
			state.$clubConfirm.remove();
		}
		var $card = $('<div class="aib-note aib-book"></div>');
		state.$clubConfirm = $card;
		$card.append($('<div class="font-weight-bold mb-1"></div>').text('Join ' + club.name + '?'));
		$card.append($('<div class="aib-book-meta"></div>').text('You are registered straight away. Clubs cannot be left from your dashboard.'));
		var $error = $('<div class="text-danger mt-1"></div>').hide();
		var $yes = $('<button type="button" class="btn btn-sm btn-success"></button>').text('Confirm');
		var $back = $('<button type="button" class="btn btn-sm btn-light"></button>').text('Back');
		$back.on('click', function () {
			$chip.removeClass('on');
			$card.remove();
			state.$clubConfirm = null;
		});
		$yes.on('click', async function () {
			$error.hide();
			$yes.prop('disabled', true).text('Joining…');
			$back.prop('disabled', true);
			setBusy(1);
			try {
				var res = await quietPost(url('join-club'), { clubName: club.clubName });
				if (res.statusCode === '1') {
					$chip.removeClass('on').text('✓ ' + club.name).prop('disabled', true);
					$card.find('button').remove();
					$card.append($('<div class="text-success font-weight-bold mt-1"></div>').text('✓ ' + res.message));
					state.$clubConfirm = null;
				} else {
					$error.text(res.message || 'Could not register you right now.').show();
					$yes.prop('disabled', false).text('Confirm');
					$back.prop('disabled', false);
				}
			} catch (e) {
				$error.text('Could not confirm your registration. Please check again before retrying.').show();
				$yes.text('Not confirmed');
			} finally {
				setBusy(-1);
				scrollDown();
			}
		});
		$('#aiBotBody').append($card.append($error, $('<div class="mt-1"></div>').append($yes, ' ', $back)));
		scrollDown();
	}

	function showLanguageSuggestion(lang) {
		if (!lang || !lang.suggested) {
			return;
		}
		var $note = $('<div class="aib-note"></div>').append($('<div></div>').text('Continue in ' + lang.suggestedName + '?'));
		$note.append($('<button type="button" class="btn btn-sm btn-primary"></button>').text(lang.suggestedName).on('click', function () {
			setLanguage(lang.suggested);
			$note.remove();
		}));
		$note.append($('<button type="button" class="btn btn-sm btn-light"></button>').text('Keep English').on('click', function () {
			setLanguage('en');
			$note.remove();
		}));
		$('#aiBotBody').append($note);
	}

	function setLanguage(code) {
		state.language = code;
		$('#aiBotLang').val(code);
		post('language', { language: code });
	}

	function load() {
		$('#aiBotBody').empty().append($('<div class="aib-typing" style="display:block"></div>').text('Loading…'));
		post('init', {}, function (res) {
			$('#aiBotBody').empty();
			if (res.statusCode !== '1') {
				addMessage('BOT', res.message || 'The assistant is not available right now.');
				return;
			}
			state.loaded = true;
			state.conversationId = res.conversationId;
			state.supportUrl = res.humanSupportUrl || '';
			var lang = res.language || {};
			state.language = lang.current || 'en';
			var $sel = $('#aiBotLang').empty().toggle(!STAFF);
			(lang.options || []).forEach(function (o) { $sel.append($('<option></option>').val(o.code).text(o.name)); });
			$sel.val(state.language);

			var name = res.firstName ? ' ' + res.firstName : '';
			// greeting by the viewer's own clock; the intro on the next line
			var hour = new Date().getHours();
			var hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
			addMessage('BOT', hello + name + '!\n\nI\'m ' + state.name + '. ' + (STAFF ? 'I work on the rights of your role. I can look up students, show what you can access and answer guide and policy questions.'
				: 'I can help with your fees, classes, enrollment and school policies.') + ' What would you like to know?');
			var messages = res.messages || [];
			messages.forEach(function (m) { addMessage(m.role, m.content, m.id, m.feedback, null, m.createdAt); });
			if (!messages.length) {
				addChips();
			}
			if (res.status === 'HANDOFF') {
				showHandoff('');
			}
			(res.downloads || []).forEach(showDownloadState);
			showLanguageSuggestion(lang);
		}, function () {
			$('#aiBotBody').empty();
			addMessage('BOT', 'Could not connect. Please try again.');
		});
	}

	function send(text) {
		text = $.trim(text);
		// a typed "confirm" / "cancel" while a mapping card is open is done on the card, like its buttons
		if (text && !state.busy && mappingChoice(text)) {
			$('#aiBotInput').val('').trigger('input');
			$('#aiBotBody .aib-choices').addClass('used').find('button').prop('disabled', true);
			return;
		}
		if (!text && state.file) {
			text = isImage(state.file) ? 'What does this show?' : 'Please check this list.';
		}
		if (!text || state.busy || !state.conversationId) {
			return;
		}
		state.busy = true;
		$('#aiBotSend').prop('disabled', true);
		$('#aiBotInput').val('').trigger('input');
		// earlier reply buttons stay visible but can no longer be used; the picked one stays marked
		var picked = $('#aiBotBody .aib-choices').addClass('used').find('button').prop('disabled', true).filter(function () {
			return $(this).text() === text;
		}).addClass('picked').length > 0;
		var file = state.file;
		var $question = addMessage('USER', text + (file ? '\n' + (isImage(file) ? '🖼 ' : '📎 ') + file.name : ''));
		// a reply button is English text, so it keeps the language the user was writing in
		var lang = thinkingLang(text);
		if (lang !== 'en' || !picked) {
			state.lang = lang;
		}
		var loader = agentLoader('', text, state.lang || 'en');
		var body = { conversationId: state.conversationId, text: text, pinnedStudentId: state.pinned ? state.pinned.id : 0 };
		setFile(null);
		var call = file ? function (a, d, done, fail) { postFile(a, d, file, done, fail); } : post;
		call('message', body, function (res) {
			loader.remove();
			if (res.statusCode !== '1') {
				state.busy = false;
				$('#aiBotSend').prop('disabled', false);
				addMessage('BOT', res.message || 'Something went wrong. Please try again.');
				return;
			}
			$question.data('messageId', res.questionId);
			if (res.conversationId) {
				// The server started a new chat (long chat, 4 hours idle or a new day): only this question stays.
				state.conversationId = res.conversationId;
				if (STAFF) {
					// staff keep what they were reading; a line marks where the new chat starts
					$question.before($('<div class="aib-divider"></div>').text('New chat · earlier messages are above'));
				} else {
					$question.prevAll().remove();
				}
			}
			addMessage('BOT', res.reply, res.messageId, null, function () {
				state.busy = false;
				$('#aiBotSend').prop('disabled', false);
				if (res.action === 'BOOK_CLASS') {
					showBookingCard(res.actionSubject);
				}
				if (res.action === 'JOIN_CLUB') {
					showClubsCard(res.actionSubject);
				}
				if (res.action === 'STAFF_LMS_CREDENTIALS') {
					showCredentialsCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_CLASS_STATUS') {
					showClassStatusCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_RECURRING') {
					showRecurringCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_PTM') {
					showPtmCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_BEST_TEACHER') {
					showBestTeacherCard(JSON.parse(res.actionSubject || '{}'));
				}
				var cardShown = null;
				if (res.action === 'STAFF_TEACHER_MAPPING') {
					cardShown = showMappingCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_EDIT_CONTACT') {
					showContactCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.chart && res.chart.labels) {
					showChartCard(res.chart);
				}
				if (res.table && res.table.rows) {
					showTableCard(res.table);
				}
				if (res.choices && res.choices.length) {
					// buttons that act on a card (Start today, Pick another date) come after it
					if (cardShown) {
						cardShown.then(function () { showChoices(res.choices); });
					} else {
						showChoices(res.choices);
					}
				}
				if (res.download) {
					showDownloadState(res.download);
				}
				if (res.action === 'OPEN_LINKS') {
					showLinksCard(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'STAFF_BOOK_CLASS') {
					showStaffBooking(JSON.parse(res.actionSubject || '{}'));
				}
				if (res.action === 'CONFIRM_ACTION') {
					showConfirmCard(res.actionId, res.actionSubject);
				}
				if (res.action === 'CHANGE_CARD') {
					showChangeCard(res.actionId, JSON.parse(res.actionSubject || '{}'));
				}
				if (res.handoff && res.summary !== undefined) {
					if (res.humanSupportUrl) {
						state.supportUrl = res.humanSupportUrl;
					}
					showHandoff(res.summary);
				}
			});
		}, function (status) {
			loader.remove();
			state.busy = false;
			$('#aiBotSend').prop('disabled', false);
			// a timeout is a question too big for one go, not a lost connection
			addMessage('BOT', status === 'timeout' ? 'That one took too long, so I stopped. Try a smaller part, for example one student, one course or one week.'
				: 'Could not connect. Please try again.');
		});
	}

	// ---- Panel size: drag the top-left corner or use the expand button; remembered in this browser ----

	var SIZE_KEY = 'aiBotPanelSize';
	var COMPACT_SIZE = { w: 380, h: 560 };
	var MIN_SIZE = { w: 320, h: 380 };

	function maxSize() {
		return { w: window.innerWidth - 48, h: window.innerHeight - 120 };
	}

	function applySize(w, h, save) {
		var max = maxSize();
		w = Math.max(MIN_SIZE.w, Math.min(w, max.w));
		h = Math.max(MIN_SIZE.h, Math.min(h, max.h));
		$('#aiBotPanel').css({ width: w + 'px', height: h + 'px' });
		if (save) {
			try {
				localStorage.setItem(SIZE_KEY, JSON.stringify({ w: w, h: h }));
			} catch (e) { /* size just will not be remembered */ }
		}
	}

	/** Default size: wide panel, as tall as the screen allows. */
	function largeSize() {
		var max = maxSize();
		return { w: Math.min(760, max.w), h: max.h };
	}

	function restoreSize() {
		var size = largeSize();
		try {
			var saved = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
			if (saved && saved.w && saved.h) {
				size = saved;
			}
		} catch (e) { /* use the default size */ }
		applySize(size.w, size.h, false);
	}

	// The panel sits bottom-right, so it grows from the left edge (width), the top edge (height) or the top-left corner (both).
	function bindResize() {
		var panel = document.getElementById('aiBotPanel');
		[['aiBotResize', true, true], ['aiBotResizeW', true, false], ['aiBotResizeN', false, true]].forEach(function (h) {
			var handle = document.getElementById(h[0]);
			if (!handle) {
				return;
			}
			handle.addEventListener('pointerdown', function (e) {
				e.preventDefault();
				var box = panel.getBoundingClientRect();
				handle.setPointerCapture(e.pointerId);
				panel.classList.add('aib-resizing');
				function move(ev) {
					applySize(h[1] ? box.right - ev.clientX : box.width, h[2] ? box.bottom - ev.clientY : box.height, false);
				}
				function up() {
					handle.removeEventListener('pointermove', move);
					handle.removeEventListener('pointerup', up);
					panel.classList.remove('aib-resizing');
					var now = panel.getBoundingClientRect();
					applySize(now.width, now.height, true);
				}
				handle.addEventListener('pointermove', move);
				handle.addEventListener('pointerup', up);
			});
		});
		$('#aiBotExpand').on('click', function () {
			var big = largeSize();
			if ($('#aiBotPanel').outerWidth() >= big.w - 2) {
				applySize(COMPACT_SIZE.w, COMPACT_SIZE.h, true);
			} else {
				applySize(big.w, big.h, true);
			}
			scrollDown();
		});
		restoreSize();
	}

	function bind() {
		$('#aiBotBtn').css('display', 'flex').on('click', function () {
			var $p = $('#aiBotPanel');
			var open = $p.css('display') !== 'none';
			$p.css('display', open ? 'none' : 'flex');
			if (!open && !state.loaded) {
				load();
			}
			if (!open) {
				$('#aiBotInput').trigger('focus');
			}
		});
		bindResize();
		$('#aiBotClose').on('click', function () { $('#aiBotPanel').hide(); });
		$('#aiBotNew').on('click', function () {
			if (!state.conversationId || state.busy) {
				return;
			}
			post('close', { conversationId: state.conversationId }, function () {
				state.loaded = false;
				load();
			});
		});
		$('#aiBotLang').on('change', function () { setLanguage($(this).val()); });
		$('#aiBotSend').on('click', function () { send($('#aiBotInput').val()); });
		$('#aiBotInput').on('keydown', function (e) {
			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				send($(this).val());
			}
		}).on('input', function () { growInput(this); });
		bindMic();
		bindAttach();
		// A Bootstrap modal open on the page pulls focus back to itself on every focusin; keep Navi's own focus inside the panel.
		var panel = document.getElementById('aiBotPanel');
		if (panel) {
			panel.addEventListener('focusin', function (e) { e.stopPropagation(); });
		}
	}

	function isImage(file) {
		return /^image\//.test(file.type || '') || /\.(png|jpe?g|webp|gif)$/i.test(file.name || '');
	}

	// The chosen file waits as a chip above the box until the next question is sent.
	function setFile(file) {
		state.file = file;
		renderChips();
	}

	function renderChips() {
		var $chips = $('#aiBotChips').empty();
		if (state.pinned) {
			$chips.append(chip('📌 ' + state.pinned.name, 'pin', function () {
				state.pinned = null;
				try { sessionStorage.removeItem('aiBotPin'); } catch (e) { }
				renderChips();
			}));
		}
		if (state.file) {
			var kb = Math.max(1, Math.round(state.file.size / 1024));
			$chips.append(chip((isImage(state.file) ? '🖼 ' : '📎 ') + state.file.name + ' · ' + (kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'), '', function () {
				setFile(null);
			}));
		}
	}

	function chip(label, kind, onRemove) {
		var $c = $('<span class="aib-chip"></span>').addClass(kind).append($('<span></span>').text(label).attr('title', label));
		return $c.append($('<button type="button" aria-label="Remove">&times;</button>').on('click', onRemove));
	}

	function pickFile(file, image) {
		if (!file) {
			return;
		}
		var max = 5 * 1024 * 1024;
		if (file.size > max) {
			addMessage('BOT', 'That file is larger than 5 MB. Please send a smaller one.');
			return;
		}
		if (image && !isImage(file)) {
			addMessage('BOT', 'Please choose a PNG, JPG, WEBP or GIF image.');
			return;
		}
		setFile(file);
		$('#aiBotInput').trigger('focus');
	}

	function bindAttach() {
		var $menu = null;
		function closeMenu() {
			if ($menu) {
				$menu.remove();
				$menu = null;
				$('#aiBotPlus').removeClass('open').attr('aria-expanded', 'false');
			}
		}
		function item(icon, title, note, onClick) {
			return $('<button type="button" role="menuitem"></button>').append($('<span></span>').text(icon),
					$('<span></span>').append($('<span></span>').text(title), $('<small></small>').text(note))).on('click', function () {
						closeMenu();
						onClick();
					});
		}
		$('#aiBotPlus').on('click', function (e) {
			e.stopPropagation();
			if ($menu) {
				closeMenu();
				return;
			}
			$menu = $('<div class="aib-menu" role="menu"></div>').append(
					item('🖼', 'Attach image', 'Screenshot or photo, up to 5 MB', function () { $('#aiBotImageFile').val('').trigger('click'); }),
					item('📎', 'Upload student list', 'CSV or Excel with Student ID, email, phone or name', function () { $('#aiBotListFile').val('').trigger('click'); }),
					item('📌', 'Pin a student', 'Next questions are about this student', openPinSearch));
			$('.aib-compose').append($menu);
			$(this).addClass('open').attr('aria-expanded', 'true');
		});
		$(document).on('click', function (e) {
			if ($menu && !$(e.target).closest('.aib-menu').length) {
				closeMenu();
			}
		});
		$('#aiBotImageFile').on('change', function () { pickFile(this.files[0], true); });
		$('#aiBotListFile').on('change', function () { pickFile(this.files[0], false); });
		// a screenshot pasted into the box is attached like a picked image
		$('#aiBotInput').on('paste', function (e) {
			var items = (e.originalEvent.clipboardData || {}).items || [];
			for (var i = 0; i < items.length; i++) {
				if (items[i].kind === 'file' && /^image\//.test(items[i].type)) {
					var f = items[i].getAsFile();
					if (f) {
						e.preventDefault();
						pickFile(new File([f], 'screenshot.png', { type: f.type }), true);
					}
					return;
				}
			}
		});
		try {
			var saved = JSON.parse(sessionStorage.getItem('aiBotPin') || 'null');
			if (saved && saved.id) {
				state.pinned = saved;
				renderChips();
			}
		} catch (e) { }
	}

	function openPinSearch() {
		$('#aiBotPinBox').remove();
		var $box = $('<div class="aib-pin" id="aiBotPinBox"></div>');
		var $input = $('<input type="search" placeholder="Student name, email or Student ID" aria-label="Find a student to pin">');
		var $list = $('<div class="aib-pin-list"></div>');
		var timer = null;
		$input.on('input', function () {
			clearTimeout(timer);
			var q = $.trim($input.val());
			if (q.length < 2) {
				$list.empty();
				return;
			}
			timer = setTimeout(function () {
				post('students/search', { q: q }, function (res) {
					$list.empty();
					var rows = res.students || [];
					if (!rows.length) {
						$list.append($('<div class="small text-muted px-2 py-1"></div>').text('No student found.'));
					}
					rows.forEach(function (r) {
						$list.append($('<button type="button"></button>').append(document.createTextNode(r.name + ' '),
								$('<small></small>').text([r.grade, r.email].filter(Boolean).join(' · '))).on('click', function () {
									state.pinned = { id: r.id, name: r.name };
									try { sessionStorage.setItem('aiBotPin', JSON.stringify(state.pinned)); } catch (e) { }
									$box.remove();
									renderChips();
									$('#aiBotInput').trigger('focus');
								}));
					});
				});
			}, 300);
		}).on('keydown', function (e) {
			if (e.key === 'Escape') {
				$box.remove();
			}
		});
		$box.append($input, $list);
		$('#aiBotChips').after($box);
		$input.trigger('focus');
	}

	// Reply buttons under Navi's answer: a click sends the label as the user's message.
	function showChoices(labels) {
		var $row = $('<div class="aib-choices" role="group" aria-label="Quick replies"></div>');
		labels.forEach(function (label) {
			$row.append($('<button type="button" class="aib-choice"></button>').text(label).on('click', function () {
				if (state.busy) {
					return;
				}
				if (mappingChoice(label)) {
					$row.addClass('used').find('button').prop('disabled', true);
					$(this).addClass('picked');
					return;
				}
				send(label);
			}));
		});
		$('#aiBotBody').append($row);
		scrollDown();
	}

	var THANKS = {
		en: { yes: 'Yes, change it', no: 'No, all good', again: 'Sure, change it on the card below and confirm again.',
			next: ['Great! What else can I help you with?', "Perfect. What's next on your list?", 'Glad that is sorted. Anything else I can do?'],
			ask: 'Do you want to change anything in it?', kept: 'No problem, I kept it as it is. What else can I help you with?' },
		hinglish: { yes: 'Haan, badalna hai', no: 'Nahi, sab theek hai', again: 'Theek hai, neeche card me badal kar dobara confirm kar dijiye.',
			next: ['Badhiya! Aur kya madad karun?', 'Perfect. Ab agla kya dekhna hai?', 'Ho gaya. Aur kuch?'],
			ask: 'Isme kuch badalna hai?', kept: 'Koi baat nahi, jaisa tha waisa hi rakha hai. Aur kya madad karun?' }
	};

	// 'C-MSLA 07-24 - Middle School Language Arts II v24 (Master) (Regular)' -> 'Middle School Language Arts II'
	function shortCourse(name) {
		return String(name || '').replace(/^.*?\s-\s/, '').replace(/\s+v\d+\b.*$/, '').trim() || name;
	}

	// date buttons under a mapping card are done on the card itself, so the red confirm opens there and nothing is guessed
	function mappingChoice(label) {
		if (!state.mapping || !state.mapping.alive()) {
			return false;
		}
		var today = /\b(start|map)\b.*\btoday\b|\bfrom today\b|aaj se/i.test(label);
		var other = /another date|other date|pick a date|different date|doosri date|date badal/i.test(label);
		// "Confirm" opens the card's own red confirm (it emails both), "Cancel" drops the card; nothing is saved from the chat
		var confirm = /^\s*(confirm|save)\b|map kar ?do|map karo/i.test(label) && !today && !other;
		var cancel = /^\s*cancel\b|mapping mat|rehne do/i.test(label);
		if (confirm || cancel) {
			addMessage('USER', label);
			if (cancel) {
				state.mapping.cancel();
				addMessage('ASSISTANT', 'Okay, the mapping was not made. Nothing changed. What else can I help with?');
			} else {
				addMessage('ASSISTANT', 'Please check the details on the card below and press Confirm there. The teacher and the student will get an email.');
				state.mapping.confirm();
			}
			return true;
		}
		if (!today && !other) {
			return false;
		}
		addMessage('USER', label);
		addMessage('ASSISTANT', today ? 'Okay, from today. Please check the details below and confirm.' : 'Choose the date on the card below and press Assign.');
		if (today) {
			state.mapping.startToday();
		} else {
			state.mapping.pickDate();
		}
		return true;
	}

	function pick(list) {
		return list[Math.floor(Math.random() * list.length)];
	}

	// After a save: a warm thank-you, then Yes / No to change it. Yes runs onChange on the card; with no onChange it asks Navi for a new card.
	function savedFollowUp(text, onChange, onNo) {
		var t = THANKS[state.lang] || THANKS.en;
		addMessage('ASSISTANT', text + '\n\n' + t.ask);
		var $row = $('<div class="aib-choices" role="group" aria-label="Quick replies"></div>');
		[[t.yes, true], [t.no, false]].forEach(function (b) {
			$row.append($('<button type="button" class="aib-choice"></button>').text(b[0]).on('click', function () {
				if (b[1] && !onChange) {
					if (!state.busy) {
						send(b[0]);
					}
					return;
				}
				$row.addClass('used').find('button').prop('disabled', true);
				$(this).addClass('picked');
				addMessage('USER', b[0]);
				if (b[1]) {
					addMessage('ASSISTANT', t.again);
					onChange();
				} else if (!onNo || !onNo()) {
					addMessage('ASSISTANT', pick(t.next));
				}
			}));
		});
		$('#aiBotBody').append($row);
		scrollDown();
	}

	// The server sends one page; total is how many there are (the bot asks before showing more).
	function shownCount(t, shown) {
		var total = t.total || shown;
		return shown < total ? shown + ' of ' + total + ' shown' : total + (total === 1 ? ' result' : ' results');
	}

	function listItem(cols, r) {
		var rest = r.slice(1).map(function (v, i) {
			return v === '' || v == null ? '' : (cols.length > 3 && i > 0 ? cols[i + 1] + ': ' : '') + v;
		}).filter(Boolean).join(' · ');
		return $('<li></li>').append($('<b></b>').text(r[0] || ''), rest ? document.createTextNode(' — ' + rest) : null);
	}

	function tableRow(r) {
		var $tr = $('<tr></tr>');
		r.forEach(function (v) { $tr.append($('<td></td>').text(v == null ? '' : v)); });
		return $tr;
	}

	function showListCard(t, cols, rows) {
		var $list = $('<ul class="aib-rows"></ul>');
		rows.forEach(function (r) { $list.append(listItem(cols, r)); });
		var $count = $('<span class="aib-book-meta"></span>').text(shownCount(t, rows.length));
		var $card = $('<div class="aib-list-card"></div>').append(
				$('<div class="aib-table-head"></div>').append($('<span class="font-weight-bold"></span>').text(t.title || 'List'), $count),
				$('<div class="aib-rows-wrap"></div>').append($list));
		$('#aiBotBody').append($card);
		scrollDown();
	}

	// A download is a request: ready (approved, or the user has the rights) shows a button the server answers once; otherwise it waits for approval.
	function showDownloadState(d) {
		var $card = $('<div class="aib-note aib-book"></div>').append($('<div class="font-weight-bold mb-1"></div>').text(d.title || 'Download'),
				$('<div class="aib-book-meta"></div>').text((d.rows || 0) + ' rows'));
		var $msg = $('<div class="aib-book-meta mt-1"></div>');
		if (d.state === 'READY') {
			var $btn = $('<button type="button" class="btn btn-sm btn-primary mt-1"></button>').text('Download CSV');
			$btn.on('click', async function () {
				$btn.prop('disabled', true).text('Downloading…');
				var out = await staffPost('download/file', { requestId: d.requestId });
				if (out.statusCode === '1') {
					saveCsv(out.fileName, [out.csv]);
					$btn.text('Downloaded');
					$msg.text('Saved. This download works only once.');
				} else {
					$btn.text('Download CSV');
					$msg.text(out.message || 'Could not download.').css('color', '#dc2626');
				}
			});
			$card.append($btn, $msg.text('Only you can download this, once, within 24 hours.'));
		} else if (d.state === 'PENDING') {
			$card.append($msg.text('Download requested. It needs approval by a user with download rights; they got a mail. '
				+ 'When it is approved you get a mail, and the Download button appears here.'));
		} else {
			$card.append($msg.text('This download is ' + String(d.state || '').toLowerCase() + '.'));
		}
		$('#aiBotBody').append($card);
		scrollDown();
	}

	function saveCsv(fileName, lines) {
		var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
		var a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = fileName || 'list.csv';
		document.body.appendChild(a);
		a.click();
		setTimeout(function () {
			URL.revokeObjectURL(a.href);
			a.remove();
		}, 1000);
	}

	// A list the server sends as data, never retyped by the model: one line per row (first value bold) or, when asked, a table.
	// A chart a report tool sent (bar, line or donut), drawn with the dashboard's ApexCharts; no toolbar, no download, no buttons.
	function showChartCard(c) {
		var $card = $('<div class="aib-note aib-book aib-chart"></div>').append($('<div class="font-weight-bold"></div>').text(c.title || 'Chart'));
		if (c.period) {
			$card.append($('<div class="aib-book-meta"></div>').text(c.period));
		}
		var $plot = $('<div class="aib-chart-plot"></div>');
		$card.append($plot);
		if (c.total) {
			$card.append($('<div class="aib-book-meta mt-1"></div>').text(c.total));
		}
		$('#aiBotBody').append($card);
		if (typeof ApexCharts === 'undefined') {
			$plot.replaceWith($('<div class="aib-book-meta"></div>').text('Charts cannot be drawn on this page.'));
			scrollDown();
			return;
		}
		var donut = c.type === 'donut';
		var options = {
			chart: { type: donut ? 'donut' : c.type, height: 260, toolbar: { show: false }, zoom: { enabled: false }, fontFamily: 'inherit', animations: { enabled: false } },
			labels: c.labels,
			series: donut ? (c.series[0] || {}).data || [] : c.series,
			legend: { position: 'bottom', show: donut || c.series.length > 1 },
			dataLabels: { enabled: donut },
			stroke: { width: c.type === 'line' ? 3 : 0 },
			plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
			xaxis: donut ? undefined : { categories: c.labels, labels: { rotate: -40, trim: true, maxHeight: 90 } },
			tooltip: { y: { formatter: function (v) { return v == null ? '' : Number(v).toLocaleString(); } } }
		};
		new ApexCharts($plot[0], options).render();
		scrollDown();
	}

	function showTableCard(t) {
		var cols = t.columns || [];
		var rows = t.rows || [];
		if (t.view !== 'table') {
			showListCard(t, cols, rows);
			return;
		}
		var $table = $('<table class="aib-grid"></table>');
		var $head = $('<tr></tr>');
		cols.forEach(function (c) { $head.append($('<th></th>').text(c)); });
		var $body = $('<tbody></tbody>');
		rows.forEach(function (r) { $body.append(tableRow(r)); });
		$table.append($('<thead></thead>').append($head), $body);
		var $count = $('<span class="aib-book-meta"></span>').text(shownCount(t, rows.length));
		var $card = $('<div class="aib-note aib-table-card"></div>').append(
				$('<div class="aib-table-head"></div>').append($('<span class="font-weight-bold"></span>').text(t.title || 'List'), $count),
				$('<div class="aib-grid-wrap"></div>').append($table));
		$('#aiBotBody').append($card);
		scrollDown();
	}

	// Box grows with the text up to its CSS max-height, then scrolls.
	function growInput(box) {
		if (!box.value) {
			box.style.height = '';
			return;
		}
		box.style.height = 'auto';
		box.style.height = Math.min(box.scrollHeight, 160) + 'px';
	}

	// Speech to text where the browser has it; the mic stays hidden elsewhere.
	function bindMic() {
		var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
		var $mic = $('#aiBotMic');
		if (!Speech || !$mic.length) {
			return;
		}
		$mic.prop('hidden', false);
		var rec = null;
		$mic.on('click', function () {
			if (rec) {
				rec.stop();
				return;
			}
			var $box = $('#aiBotInput');
			var before = $box.val() ? $box.val().replace(/\s+$/, '') + ' ' : '';
			rec = new Speech();
			rec.lang = navigator.language || 'en-US';
			rec.interimResults = true;
			rec.onresult = function (e) {
				var text = '';
				for (var i = 0; i < e.results.length; i++) {
					text += e.results[i][0].transcript;
				}
				$box.val(before + text);
				growInput($box[0]);
			};
			rec.onend = function () {
				rec = null;
				$mic.removeClass('on').attr('title', 'Speak');
				$box.trigger('focus');
			};
			rec.onerror = rec.onend;
			$mic.addClass('on').attr('title', 'Stop');
			rec.start();
		});
	}

	$(function () {
		if (!document.getElementById('aiBotBtn') || typeof getURLForHTML !== 'function') {
			return;
		}
		setInterval(function () {
			$('#aiBotBody .aib-time').each(function () { $(this).text(timeAgo(Number($(this).attr('data-ms')))); });
		}, 60000);
		// Small delay so the dashboard's own calls go first.
		setTimeout(function () {
			post('status', {}, function (res) {
				if (res.name) {
					state.name = res.name;
					$('.aib-name').text(res.name);
					$('#aiBotPanel').attr('aria-label', res.name);
					$('#aiBotBtn').attr('title', 'Ask ' + res.name).attr('aria-label', 'Ask ' + res.name);
				}
				if (res.enabled === true) {
					bind();
				}
			});
		}, 1500);
	});
})(jQuery);
