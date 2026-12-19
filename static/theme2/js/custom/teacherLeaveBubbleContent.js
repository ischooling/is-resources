/*
 * Teacher "Leave updates" panel (65_2_0 phase 5B) - the HTML only. The behaviour is in teacherLeaveBubble.js.
 * The right rail button (#leaveUpdatesBtn) and the empty slide-out panel (#leaveUpdatesDiv) are in masterContent.js
 * (teachers only). Every text comes from the server (TeacherLeaveBubbleUtil); nothing here holds a leave reason.
 */

/** The whole panel: a heading, then one card per bubble (or "No new leave updates."). */
function tlbPanelHtml(data) {
	var bubbles = data && data.bubbles ? data.bubbles : [];
	var html = '<div class="p-3 mt-3">'
		+ '<h5 class="font-weight-bold mb-1">Leave updates</h5>'
		+ '<p class="text-muted font-12 mb-3">Decisions on your leave requests, and classes given to you as a substitute. '
		+ 'Click an update to mark it as seen.</p>';
	if (!bubbles.length) {
		html += '<div class="text-center text-muted p-4 border rounded">No new leave updates.</div>';
	}
	for (var i = 0; i < bubbles.length; i++) {
		html += tlbBubbleHtml(bubbles[i]);
	}
	return html + '</div>';
}

/** One bubble card. A decision opens the request; a substitute class is only marked as seen. */
function tlbBubbleHtml(bubble) {
	var decision = bubble.kind == 'DECISION';
	var icon = decision ? 'fa-calendar-check-o' : 'fa-user-plus';
	var click = "tlbOpen('" + (decision ? 'DECISION' : 'SUBSTITUTE') + "'," + Number(bubble.id) + ',' + Number(bubble.requestId) + ')';
	return '<a href="javascript:void(0);" class="d-block border rounded p-2 mb-2 text-dark text-decoration-none" onclick="' + click + '">'
		+ '<div class="d-flex align-items-start">'
		+ '<i class="fa ' + icon + ' text-primary mr-2 mt-1"></i>'
		+ '<div class="flex-grow-1">'
		+ '<div class="font-weight-bold">' + tlbEscape(bubble.title)
		+ (bubble.ref ? ' <span class="text-muted font-12 font-weight-normal">' + tlbEscape(bubble.ref) + '</span>' : '') + '</div>'
		+ '<div class="font-12">' + tlbEscape(bubble.text) + '</div>'
		+ (bubble.at ? '<div class="text-muted font-11 mt-1">' + tlbEscape(bubble.at) + '</div>' : '')
		+ '<div class="font-12 text-primary mt-1">' + (decision ? 'Open request' : 'Mark as seen') + '</div>'
		+ '</div></div></a>';
}

/** Text for HTML: < > & " ' are escaped (the texts include class and batch names). */
function tlbEscape(value) {
	return String(value == null ? '' : value)
		.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
