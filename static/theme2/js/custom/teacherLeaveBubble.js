/*
 * Teacher "Leave updates" bubbles (65_2_0 phase 5B) - the behaviour. The HTML is in teacherLeaveBubbleContent.js.
 * Both files are loaded by masterContent.js (startTeacherLeaveBubbles) on teacher pages, the first time only.
 * Server: {schoolId}/dashboard/teacher-leave/bubbles and /bubble-seen (TeacherLeaveController -> TeacherLeaveBubbleUtil).
 *
 * Steps:
 * 1. tlbStart asks for the bubbles. The button shows only while the leave switch is on (answer "enabled").
 * 2. The badge shows the count; the panel lists the bubbles (tlbDraw).
 * 3. A click marks the bubble seen on the server (no wait) and takes it off the list at once. A decision then opens
 *    the request in View on the "Announcements & Leave" page (tlbOpenRequest).
 */

/* data = the last /bubbles answer; openRequestId = a request the "Announcements & Leave" page opens in View once it
   has loaded (read by taOpenFromBubble in teacherAnnouncementLeave.js). */
var TLB = { data: null, openRequestId: null };

/** Calls one teacher-leave API with a JSON body (same address as tlCall of the leave page, which may not be loaded). */
function tlbCall(path, body) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/teacher-leave/' + path,
		data: JSON.stringify(body || {}),
		dataType: 'json'
	});
}

/** Step 1: asks for the bubbles, then shows or hides the button. A failed call only hides the button. */
function tlbStart() {
	tlbCall('bubbles').done(function (data) {
		if (!data || data.status != '1' || !data.enabled) {
			$('#leaveUpdatesBtn').addClass('d-none');
			return;
		}
		TLB.data = data;
		$('#leaveUpdatesBtn').removeClass('d-none');
		tlbSetCount();
		tlbDraw();
	}).fail(function () {
		$('#leaveUpdatesBtn').addClass('d-none');
	});
}

/** Step 2: the red badge on the button (hidden at 0). */
function tlbSetCount() {
	var count = TLB.data && TLB.data.bubbles ? TLB.data.bubbles.length : 0;
	$('#leaveUpdatesBadge').text(count > 0 ? count : '').toggleClass('d-none', count <= 0);
}

/** Step 2: draws the panel from the last answer. */
function tlbDraw() {
	$('#leaveUpdatesDiv').html(tlbPanelHtml(TLB.data));
}

/** Step 3: one bubble clicked. requestId = the leave request to open (decisions only). */
function tlbOpen(kind, id, requestId) {
	tlbCall('bubble-seen', { kind: kind, id: id });
	tlbSeenElsewhere(kind, id);
	if (kind == 'DECISION') {
		openRightSideBar('leaveUpdates_side_wrapper');
		tlbOpenRequest(requestId);
	}
}

/**
 * Takes one bubble off the list and the badge. Also called by the leave page when the teacher opens a decided
 * request in View from the list (the server marks it seen there too).
 */
function tlbSeenElsewhere(kind, id) {
	if (!TLB.data || !TLB.data.bubbles) {
		return;
	}
	TLB.data.bubbles = $.grep(TLB.data.bubbles, function (bubble) {
		return !(bubble.kind == kind && Number(bubble.id) == Number(id));
	});
	TLB.data.count = TLB.data.bubbles.length;
	tlbSetCount();
	tlbDraw();
}

/**
 * Opens a request in View on the "Announcements & Leave" page. When the page is already open, View opens at once;
 * otherwise its menu link is clicked and the page opens View after it has loaded (taOpenFromBubble). Since 15 Dec 2026
 * the menu has two links to that page, "Leave Management" (tried first) and "Announcements"; either one is shown only
 * while its own switch is on.
 */
function tlbOpenRequest(requestId) {
	if (typeof taLeaveView === 'function' && $('#tlViewModal').length) {
		taLeaveView(requestId);
		return;
	}
	var link = $('a[onclick*="\'teacher-leave-management\'"]').first();
	if (!link.length) {
		link = $('a[onclick*="\'teacher-announcements-leave\'"]').first();
	}
	if (!link.length) {
		showMessageTheme2(0, 'Please open "Leave Management" to see this request.', '', true);
		return;
	}
	TLB.openRequestId = requestId;
	link.trigger('click');
}
