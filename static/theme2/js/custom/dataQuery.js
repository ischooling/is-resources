/*
 * Data Query — run a SELECT on the live DB, page through it server-side (phpMyAdmin style), export CSV.
 * HTML builders are in dataQueryContent.js.
 */
var dataQueryState = { sql: null, firstPage: null, total: -1, filtered: -1, filterKey: '' };
var dataQueryEditor = null;
var dataQuerySchema = {};

function dataQuerySql() {
	return dataQueryEditor ? dataQueryEditor.getValue() : $('#dqSql').val();
}

/** SQL editor with phpMyAdmin-style suggestions: keywords, tables, and columns of the table after FROM / JOIN. */
function dataQueryInitEditor() {
	if (typeof CodeMirror === 'undefined') {
		return; // CDN blocked: the plain textarea still works
	}
	dataQueryEditor = CodeMirror.fromTextArea(document.getElementById('dqSql'), {
		mode: 'text/x-mariadb',
		lineNumbers: true,
		indentWithTabs: false,
		smartIndent: true,
		matchBrackets: true,
		extraKeys: {
			'Ctrl-Enter': dataQueryRun,
			'Cmd-Enter': dataQueryRun,
			'Ctrl-Space': function (cm) { dataQueryShowHint(cm); }
		}
	});
	dataQueryEditor.on('inputRead', function (cm, change) {
		var typed = change.text.join('');
		var token = cm.getTokenAt(cm.getCursor());
		if (/^[\w.`]$/.test(typed) && token.type !== 'string' && token.type !== 'comment') {
			dataQueryShowHint(cm);
		}
	});
	$.ajax({
		url: dataQueryUrl('data-query-schema'),
		type: 'GET',
		dataType: 'json',
		success: function (schema) { dataQuerySchema = schema || {}; },
		error: function () { dataQuerySchema = {}; }
	});
}

function dataQueryShowHint(cm) {
	// Columns of the first table after FROM / JOIN are offered without a "table." prefix.
	var defaultTable = null;
	var re = /\b(?:FROM|JOIN)\s+`?(\w+)`?/gi, m;
	var text = cm.getValue();
	while ((m = re.exec(text)) !== null) {
		if (dataQuerySchema[m[1]]) { defaultTable = m[1]; break; }
	}
	cm.showHint({
		hint: CodeMirror.hint.sql,
		completeSingle: false,
		tables: dataQuerySchema,
		defaultTable: defaultTable
	});
}

function dataQueryUrl(path) {
	return CONTEXT_PATH + SCHOOL_UUID + '/dashboard/' + path;
}

function dataQueryEncode(sql) {
	return btoa(unescape(encodeURIComponent(sql)));
}

function dataQueryShowError(message) {
	var box = $('#dqError');
	if (message) {
		box.text(message).show();
	} else {
		box.text('').hide();
	}
}

function dataQueryColumnFilters() {
	var filters = {};
	$('#dqResult .dq-col-filter').each(function () {
		var v = $.trim($(this).val());
		if (v) {
			filters['cf_' + $(this).data('col')] = v;
		}
	});
	return filters;
}

/** One page from the server. Counts are sent back when already known, so paging does not count again. */
function dataQueryFetch(sql, start, length, search, order, draw, done) {
	var filters = dataQueryColumnFilters();
	var filterKey = JSON.stringify(filters) + '|' + (search || '');
	var payload = $.extend({
		q: dataQueryEncode(sql), draw: draw, start: start, length: length, search: search || '',
		order: order || '',
		knownTotal: dataQueryState.total,
		knownFiltered: filterKey === dataQueryState.filterKey ? dataQueryState.filtered : -1
	}, filters);
	$.ajax({
		url: dataQueryUrl('data-query-data'),
		type: 'POST',
		data: payload,
		dataType: 'json',
		success: function (resp) {
			if (resp && !resp.error) {
				dataQueryState.total = resp.recordsTotal;
				dataQueryState.filtered = resp.recordsFiltered;
				dataQueryState.filterKey = filterKey;
			}
			done(resp || { error: 'Empty response from server.' });
		},
		error: function (xhr) {
			var resp = xhr.responseJSON;
			done({ error: (resp && resp.error) || ('Request failed: ' + xhr.status + ' ' + xhr.statusText) });
		}
	});
}

function dataQueryRun() {
	var sql = $.trim(dataQuerySql());
	if (!sql) {
		dataQueryShowError('Enter a query first.');
		return;
	}
	dataQueryShowError('');
	$('#dqRun').prop('disabled', true).html('<i class="fa fa-spinner fa-spin mr-1" aria-hidden="true"></i>Running…');
	$('#dqStatus').text('Running query…');
	dataQueryState.total = -1;
	dataQueryState.filtered = -1;
	dataQueryState.filterKey = '';

	if ($.fn.DataTable.isDataTable('#dqTableResult')) {
		$('#dqTableResult').DataTable().destroy();
	}
	$('#dqResult').html('');

	dataQueryFetch(sql, 0, 25, '', '', 1, function (resp) {
		$('#dqRun').prop('disabled', false).html('<i class="fa fa-play mr-1" aria-hidden="true"></i>Run');
		if (resp.error) {
			// Editor stays open so the query can be fixed.
			dataQueryShowError(resp.error);
			$('#dqStatus').text('');
			$('#dqQueryBar').hide();
			$('#dqResult').html('<div class="dq-empty">No results.</div>');
			return;
		}
		dataQueryState.sql = sql;
		dataQueryState.firstPage = resp;
		$('#dqQueryText').text(sql);
		$('#dqQueryBar').show();
		$('#dqEditorCard').slideUp(150); // phpMyAdmin style: result moves up, "Edit query" opens it again
		dataQueryBuildTable(resp.columns, resp.indexes);
	});
}

/*
 * A sort is kept as text in one format everywhere (the server's "order" parameter and the Sort-by option
 * values): "column:direction" steps joined by commas, e.g. "3:desc,5:asc" = column 3 descending, then
 * column 5 ascending. DataTables itself keeps the same sort as [[3, 'desc'], [5, 'asc']].
 */
function dataQuerySortToText(sort) {
	var steps = [];
	for (var i = 0; i < sort.length; i++) {
		steps.push(sort[i][0] + ':' + sort[i][1]);
	}
	return steps.join(',');
}

function dataQuerySortFromText(text) {
	var sort = [];
	if (!text) {
		return sort;
	}
	var steps = text.split(',');
	for (var i = 0; i < steps.length; i++) {
		var columnAndDirection = steps[i].split(':');
		sort.push([parseInt(columnAndDirection[0], 10), columnAndDirection[1]]);
	}
	return sort;
}

function dataQueryEditQuery() {
	$('#dqEditorCard').slideDown(150, function () {
		if (dataQueryEditor) {
			dataQueryEditor.refresh(); // CodeMirror must re-measure after being hidden
			dataQueryEditor.focus();
			dataQueryEditor.setCursor(dataQueryEditor.lineCount(), 0);
		} else {
			$('#dqSql').trigger('focus');
		}
	});
}

function dataQueryBuildTable(columns, indexes) {
	$('#dqResult').html(dataQueryTableContent(columns));
	var columnDefs = [];
	for (var i = 0; i < columns.length; i++) {
		columnDefs.push({ targets: i, render: function (data) { return dataQueryCellContent(data); } });
	}
	var table = $('#dqTableResult').DataTable({
		serverSide: true,
		processing: true,
		orderCellsTop: true,
		order: [],
		autoWidth: false,
		searchDelay: 500,
		pageLength: 25,
		lengthMenu: [[25, 50, 100, 500], [25, 50, 100, 500]],
		pagingType: 'full_numbers',
		columnDefs: columnDefs,
		initComplete: dataQueryEnableColumnResize,
		language: { search: 'Search all columns:', processing: 'Loading…' },
		// Only the table scrolls sideways; length, sort-by and search stay in place.
		dom: '<"row mb-2 align-items-center"<"col-lg-3"l><"col-lg-5 dq-sortbar"><"col-lg-4"f>>r<"dq-scroll"t><"row mt-2"<"col-sm-5"i><"col-sm-7"p>>',
		ajax: function (data, callback) {
			// The first draw uses the page the Run click already fetched.
			if (dataQueryState.firstPage) {
				var first = dataQueryState.firstPage;
				dataQueryState.firstPage = null;
				dataQueryDraw(data, first, callback);
				return;
			}
			var sort = [];
			for (var s = 0; s < (data.order || []).length; s++) {
				sort.push([data.order[s].column, data.order[s].dir]);
			}
			dataQueryFetch(dataQueryState.sql, data.start, data.length, data.search.value,
				dataQuerySortToText(sort), data.draw,
				function (resp) { dataQueryDraw(data, resp, callback); });
		}
	});

	// phpMyAdmin "Sort by key": indexes of the table (or columns), kept in step with header clicks.
	$('#dqResult .dq-sortbar').html(dataQuerySortBarContent(columns, indexes));
	$('#dqSortBy').val('').on('change', function () {
		var value = $(this).val();
		table.order(value === 'custom' ? table.order() : dataQuerySortFromText(value)).draw();
	});
	table.on('order.dt', function () {
		var value = dataQuerySortToText(table.order());
		var $select = $('#dqSortBy');
		$select.val(!value ? '' : ($select.find('option[value="' + value + '"]').length ? value : 'custom'));
	});

	var timer = null;
	$('#dqResult').off('keyup change click', '.dq-col-filter');
	$('#dqResult').on('keyup change', '.dq-col-filter', function () {
		clearTimeout(timer);
		timer = setTimeout(function () { table.draw(); }, 500);
	});
	$('#dqResult').on('click', '.dq-col-filter', function (e) { e.stopPropagation(); });
}

/**
 * Drag a header's right edge to widen or narrow that column. After the first page is drawn the current
 * widths are frozen (table-layout: fixed) so a column keeps its width across pages, sorts and filters.
 */
function dataQueryEnableColumnResize() {
	var $table = $('#dqTableResult');
	var $ths = $table.find('thead tr:first-child th');
	var total = 0;
	$ths.each(function () {
		var w = Math.max(80, Math.min($(this).outerWidth(), 400));
		$(this).css('width', w + 'px');
		total += w;
	});
	$table.addClass('dq-fixed').css({ tableLayout: 'fixed', width: total + 'px' });
	$ths.append('<span class="dq-resizer" aria-hidden="true" title="Drag to resize"></span>');

	var resizedAt = 0;
	$table.on('mousedown', '.dq-resizer', function (e) {
		e.preventDefault();
		e.stopPropagation();
		var $handle = $(this).addClass('is-active');
		var $th = $handle.parent();
		var startX = e.pageX, startW = $th.outerWidth(), startTable = $table.outerWidth();
		$('body').addClass('dq-resizing');
		$(document).on('mousemove.dqResize', function (ev) {
			var w = Math.max(50, startW + ev.pageX - startX);
			$th.css('width', w + 'px');
			$table.css('width', (startTable + w - startW) + 'px');
		}).on('mouseup.dqResize', function () {
			$(document).off('.dqResize');
			$('body').removeClass('dq-resizing');
			$handle.removeClass('is-active');
			resizedAt = Date.now();
		});
	});
	// Letting go of a drag fires a click on the header, which DataTables would take as "sort": swallow it.
	$table[0].addEventListener('click', function (e) {
		if (Date.now() - resizedAt < 300 || $(e.target).hasClass('dq-resizer')) {
			e.stopPropagation();
			e.preventDefault();
		}
	}, true);
}

function dataQueryDraw(data, resp, callback) {
	if (resp.error) {
		dataQueryShowError(resp.error);
		callback({ draw: data.draw, recordsTotal: 0, recordsFiltered: 0, data: [] });
		return;
	}
	dataQueryShowError('');
	var status = resp.recordsTotal + ' rows';
	if (resp.recordsFiltered !== resp.recordsTotal) {
		status = resp.recordsFiltered + ' of ' + status + ' (filtered)';
	}
	$('#dqStatus').text(status + ' · ' + resp.tookMs + ' ms');
	callback({ draw: data.draw, recordsTotal: resp.recordsTotal, recordsFiltered: resp.recordsFiltered, data: resp.data });
}

/** Plain form POST, so the browser downloads the streamed CSV itself. */
function dataQueryDownload(path, fields) {
	var form = $('<form method="POST" style="display:none"></form>').attr('action', dataQueryUrl(path));
	$.each(fields, function (name, value) {
		form.append($('<input type="hidden">').attr('name', name).val(value));
	});
	form.appendTo('body').trigger('submit');
	setTimeout(function () { form.remove(); }, 1000);
}

$(function () {
	$('#dqRun').on('click', dataQueryRun);
	$('#dqSql').on('keydown', function (e) {
		if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
			e.preventDefault();
			dataQueryRun();
		}
	});
	dataQueryInitEditor();
	$('#dqEditQuery').on('click', dataQueryEditQuery);
	// Export = the last query that ran, all of its rows, in its own order; the table's filters are not applied.
	$('#dqExport').on('click', function () {
		if (dataQueryState.sql) {
			// A form POST sends no X-Account header, so the account goes in the URL (two accounts in one browser).
			dataQueryDownload('data-query-export/' + UNIQUEUUID, { q: dataQueryEncode(dataQueryState.sql) });
		}
	});
});
