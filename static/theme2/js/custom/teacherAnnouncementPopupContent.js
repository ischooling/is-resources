/*
 * Important teacher announcement pop-up on the parent dashboard (65_2_0 Phase 2) - the HTML.
 * The behaviour is in teacherAnnouncementPopup.js. The student sees the same card in sms-next
 * (components/dashboard/TeacherAnnouncementPopup.jsx).
 */

/** Text made safe to put inside HTML. */
function tapEscape(value) {
	return $('<div>').text(value === undefined || value === null ? '' : String(value)).html();
}

/** The pop-up shell: header with "1 of N", the card, then Previous / Next and Close / Acknowledge. */
function tapModalHtml() {
	return ''
	+ '<div class="modal fade" id="tapModal" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="tapHeading">'
		+ '<div class="modal-dialog modal-dialog-centered" role="document" style="max-width:540px;width:calc(100% - 20px)">'
			+ '<div class="modal-content border-0 shadow" style="border-radius:14px;overflow:hidden">'
				+ '<div class="modal-header bg-primary text-white py-2 px-4 d-flex align-items-center">'
					+ '<h5 class="modal-title mb-0" id="tapHeading">Important announcement</h5>'
					+ '<span class="ml-auto" id="tapCount" aria-live="polite" style="font-size:13px"></span>'
				+ '</div>'
				+ '<div class="modal-body px-4" id="tapBody"></div>'
				+ '<div class="modal-footer bg-white d-flex align-items-center">'
					+ '<div class="mr-auto" id="tapPager">'
						+ '<button type="button" class="btn btn-light btn-sm mr-1" id="tapPrev" onclick="tapMove(-1)">'
							+ '<i class="fa fa-angle-left" aria-hidden="true"></i> Previous</button>'
						+ '<button type="button" class="btn btn-light btn-sm" id="tapNext" onclick="tapMove(1)">'
							+ 'Next <i class="fa fa-angle-right" aria-hidden="true"></i></button>'
					+ '</div>'
					+ '<button type="button" class="btn btn-link text-dark font-weight-bold" data-dismiss="modal">Close</button>'
					+ '<button type="button" class="btn btn-primary" id="tapAckBtn" onclick="tapAcknowledge(this)">Acknowledge</button>'
				+ '</div>'
			+ '</div>'
		+ '</div>'
	+ '</div>';
}

/**
 * One card. card = one item of announce-popup/list (AnnouncePopupUtil.card).
 * text is shown as HTML: the server cleaned it when the teacher posted it (only simple formatting is left).
 */
function tapCardHtml(card) {
	var attachment = '';
	if (card.attachmentLink) {
		attachment = '<div class="mt-3" style="font-size:13px">'
			+ (card.isImage
				? '<a href="' + tapEscape(card.attachmentLink) + '" target="_blank" rel="noopener">'
					+ '<img src="' + tapEscape(card.attachmentLink) + '" alt="Attachment" class="img-fluid rounded border d-block mb-1" style="max-height:220px"></a>'
				: '')
			+ '<i class="fa fa-paperclip" aria-hidden="true"></i> '
			+ '<a href="' + tapEscape(card.attachmentLink) + '" target="_blank" rel="noopener">Open the attachment</a>'
			+ '</div>';
	}
	return ''
	+ '<div class="d-flex align-items-center mb-3">'
		+ '<span class="d-flex align-items-center justify-content-center rounded-circle mr-3" aria-hidden="true" '
			+ 'style="width:40px;height:40px;background:#fde2e4;color:#000"><i class="fa fa-user"></i></span>'
		+ '<div>'
			+ '<strong style="font-size:14px">' + tapEscape(card.teacherName) + '</strong>'
			+ '<div style="font-size:12px;color:#000">Your teacher &middot; ' + tapEscape(card.dateText) + '</div>'
		+ '</div>'
	+ '</div>'
	+ (card.childName
		? '<span class="badge badge-light border mb-2" style="font-size:12px">For ' + tapEscape(card.childName) + '</span>'
		: '')
	+ '<div style="font-size:15px;font-weight:600" class="mb-2">' + tapEscape(card.title) + '</div>'
	+ '<div style="font-size:14px;color:#000;line-height:1.55;white-space:pre-line;word-break:break-word">' + (card.text || '') + '</div>'
	+ attachment;
}
