/*
 * Important teacher announcement pop-up on the parent dashboard (65_2_0 Phase 2) - the behaviour.
 * HTML is in teacherAnnouncementPopupContent.js. The server does all the checks
 * ({schoolId}/dashboard/announce-popup/..., AnnouncePopupController -> AnnouncePopupUtil).
 *
 * Rules:
 *  - Shows the important teacher announcements not acknowledged yet, newest first, as "1 of N"
 *    (one card per child: a parent with two children in the audience gets two cards).
 *  - Previous / Next move between cards. Acknowledge saves that card and moves to the next one.
 *  - Close hides the pop-up until the next page load (it comes back until every card is acknowledged).
 *  - A card counts as Seen the first time it is shown.
 *  - Opens once per page load, after the contact check, and only when no other pop-up is open.
 */

/* cards = the list answer, index = the card on screen, started = already asked the server on this page load. */
var TAP = { cards: [], index: 0, started: false };

/**
 * Calls one announce-popup API with a JSON body; gives back a promise of the answer.
 * quiet: a background call (list, seen) that must not show the page's loading screen.
 */
function tapCall(path, body, quiet) {
	return $.ajax({
		type: 'POST',
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + '/dashboard/announce-popup/' + path,
		data: JSON.stringify(body || {}),
		dataType: 'json',
		global: !quiet
	});
}

/** Called by the parent dashboard (parentDashboardContent.js). Asks the server once per page load. */
function tapStart() {
	if (TAP.started) {
		return;
	}
	TAP.started = true;
	tapCall('list', {}, true).done(function (data) {
		if (!data || data.status != '1' || !$.isArray(data.items) || data.items.length === 0) {
			return;
		}
		TAP.cards = data.items;
		TAP.index = 0;
		tapWhenFree(tapOpen);
	});
}

/** Runs open() once no other pop-up is on the screen; looks again every second. */
function tapWhenFree(open) {
	if ($('.modal.show').length || $('body').hasClass('modal-open')) {
		setTimeout(function () {
			tapWhenFree(open);
		}, 1000);
		return;
	}
	open();
}

function tapOpen() {
	if (!$('#tapModal').length) {
		$('body').append(tapModalHtml());
	}
	tapShowCard();
	$('#tapModal').modal({ backdrop: 'static', keyboard: false });
}

/** Draws the card at TAP.index and marks it seen (once). */
function tapShowCard() {
	var card = TAP.cards[TAP.index];
	$('#tapCount').text((TAP.index + 1) + ' of ' + TAP.cards.length);
	$('#tapBody').html(tapCardHtml(card)).scrollTop(0);
	$('#tapPager').toggleClass('d-none', TAP.cards.length < 2);
	$('#tapPrev').prop('disabled', TAP.index === 0);
	$('#tapNext').prop('disabled', TAP.index >= TAP.cards.length - 1);
	if (!card.seen) {
		card.seen = true;
		tapCall('seen', { announceId: card.announceId, studentUserId: card.studentUserId }, true);
	}
}

/** Previous (-1) / Next (+1). */
function tapMove(step) {
	var next = TAP.index + step;
	if (next < 0 || next >= TAP.cards.length) {
		return;
	}
	TAP.index = next;
	tapShowCard();
}

/** Saves the acknowledgement of the card on screen, then shows the next card (or closes when none is left). */
function tapAcknowledge(button) {
	var card = TAP.cards[TAP.index];
	button.disabled = true;
	tapCall('acknowledge', { announceId: card.announceId, studentUserId: card.studentUserId }).done(function (data) {
		if (!data || data.status != '1') {
			showMessageTheme2(0, data && data.message ? data.message : 'Unable to save. Please try again.', '', true);
			return;
		}
		TAP.cards.splice(TAP.index, 1);
		if (TAP.cards.length === 0) {
			$('#tapModal').modal('hide');
			showMessageTheme2(1, data.message, '', true);
			return;
		}
		// The card after it moves into its place; after the last card, show the one before.
		TAP.index = Math.min(TAP.index, TAP.cards.length - 1);
		tapShowCard();
	}).fail(function () {
		showMessageTheme2(0, 'Unable to save. Please try again.', '', true);
	}).always(function () {
		button.disabled = false;
	});
}
