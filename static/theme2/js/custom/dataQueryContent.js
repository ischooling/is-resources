/* Data Query — HTML builders. Logic is in dataQuery.js. */

function dataQueryEscape(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function dataQueryTableContent(columns) {
	var head = '', filters = '';
	for (var i = 0; i < columns.length; i++) {
		var name = dataQueryEscape(columns[i]);
		head += '<th>' + name + '</th>';
		filters += '<th><input type="text" class="form-control dq-col-filter" data-col="' + i + '"'
			+ ' placeholder="filter" aria-label="Filter ' + name + '"></th>';
	}
	return '<table id="dqTableResult" class="table table-sm table-bordered table-hover dq-table">'
		+ '<thead><tr>' + head + '</tr><tr class="dq-filters">' + filters + '</tr></thead><tbody></tbody></table>';
}

/**
 * phpMyAdmin "Sort by key" list. When the query reads one table, its indexes are listed (indexes come from
 * the server as {name, columnIndexes}); otherwise every result column is listed.
 * Each option's value is the sort itself in the server's format, see dataQuerySortToText().
 */
function dataQuerySortBarContent(columns, indexes) {
	var options = '';
	if (indexes && indexes.length) {
		for (var i = 0; i < indexes.length; i++) {
			options += dataQuerySortOptionsContent(indexes[i].name, indexes[i].columnIndexes);
		}
	} else {
		for (var c = 0; c < columns.length; c++) {
			options += dataQuerySortOptionsContent(columns[c], [c]);
		}
	}
	// "Column sort" is picked automatically when a header click matches no option above.
	options += '<option value="custom" hidden>Column sort</option>';
	options += '<option value="">None</option>';
	return '<label for="dqSortBy">Sort by key:</label>'
		+ '<select id="dqSortBy" class="form-control form-control-sm">' + options + '</select>';
}

/** Two options, "LABEL (ASC)" and "LABEL (DESC)", that sort by these result columns. */
function dataQuerySortOptionsContent(label, columnIndexes) {
	var ascending = [], descending = [];
	for (var i = 0; i < columnIndexes.length; i++) {
		ascending.push([columnIndexes[i], 'asc']);
		descending.push([columnIndexes[i], 'desc']);
	}
	var name = dataQueryEscape(label);
	return '<option value="' + dataQuerySortToText(ascending) + '">' + name + ' (ASC)</option>'
		+ '<option value="' + dataQuerySortToText(descending) + '">' + name + ' (DESC)</option>';
}

function dataQueryCellContent(value) {
	if (value === null || value === undefined) {
		return '<span class="dq-null">NULL</span>';
	}
	var text = dataQueryEscape(value);
	return '<span title="' + text + '">' + text + '</span>';
}
