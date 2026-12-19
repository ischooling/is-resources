function getAddPaymentSearchResult(data) {
    var html = ``;
    $.each(data.results, function (k, v) {
        var rowClass = ``;
        if (data.results.length == (k + 1)) {
            rowClass = 'rounded-bottom-left-10';
        }
		var lastColumnClass = '';
        if (data.results.length == (k + 1)) {
            lastColumnClass = 'rounded-bottom-right-10';
        }
		html += 
		`<tr>
			<td class="${rowClass}">${v.fullName}</td>
			<td>${v.studentStringId}</td>
			<td>${v.standard}</td>
			<td class="${lastColumnClass}">`;
				if(v.fullName !== '' && v.standard != null) {
					html += `<a id="addPaymentId" class="btn btn-primary btn-sm m-0 text-white mr-2" onClick="addPayment('addStudentPaymentForm','${v.studentStringId}',${v.studentStandardId},'${v.advanceOrCustom}', true, '${v.eligibleForAdvance}', '${v.email}')">&nbsp;Add Payment</a>`;
					if(v.advanceOrCustom == 'C') {
						var url = `/dashboard/fee-calculation?type=C&studentStandardId=${v.studentStandardId}`;
						html += `<a class="btn btn-primary btn-sm m-0 text-white mr-2" href="javascript:void(0)" onClick="getAsPost('${url}')">&nbsp;Custom Payment Details</a>`;
					} else if (v.advanceOrCustom == 'A') {
						var url = `/dashboard/fee-calculation?type=A&studentStandardId=${v.studentStandardId}`;
						html += `<a class="btn btn-primary btn-sm m-0 text-white" href="javascript:void(0)" onClick="getAsPost('${url}')">&nbsp;Advance Payment Details</a>`;
					}
				} else {
					html += 'Not eligible for Add payment';
				}
			html += `</td>
		</tr>`;
    });
    return html;
}

function verifyStripePayment(userPaymentDetailsId, serialNum) {
	const btnId = `#stripe-verify-btn-${serialNum}`;
	const msgId = `#stripe-verify-msg-${serialNum}`;
	$(msgId).css('color', '#555').text('Verifying...');
	$(btnId).addClass('disabled').prop('disabled', true);

	$.ajax({
		type: "GET",
		url: `/crons/stripe-verify-payment?userPaymentDetailsId=${userPaymentDetailsId}&dryRun=false`,
		dataType: "json",
		success: function (resp) {
			try {
				const details = resp && resp.details ? resp.details : null;
				const status = details && details.status ? details.status : (resp && resp.statusCode ? resp.statusCode : 'UNKNOWN');
				if (status === 'ALREADY_VERIFIED') {
					const txnId = resp && resp.details && resp.details.transactionId ? resp.details.transactionId : null;
					$(msgId).css('color', 'green').text('Success ✓');
					if (txnId) { $(`#trans-ref-${serialNum}`).text(txnId); }
					$(btnId).hide();
				} else if (status === 'PROCESSED') {
					$(msgId).css('color', 'green').text('Paid ✓ (processed)');
					$(`#payment-status-${serialNum}`).removeClass().addClass('fa fa-check text-success');
					$(`#payment-status-message-${serialNum}`).text(' SUCCESS');
					$(btnId).hide();
					if (details && details.paymentIntentId) {
						$(`#trans-ref-${serialNum}`).text(details.paymentIntentId);
					}
				} else if (status === 'UNPAID') {
					const paymentStatus = details && details.paymentStatus ? details.paymentStatus : 'unpaid';
					const sessionStatus = details && details.sessionStatus ? details.sessionStatus : '';
					$(msgId).css('color', '#d39e00')
						.text(`${paymentStatus}`);
				} else if (status === 'SKIP') {
					$(msgId).css('color', '#d39e00').text((details && details.reason) ? details.reason : (resp && resp.message ? resp.message : 'Skipped'));
				} else {
					const fullReason = (details && details.reason) ? details.reason : (resp && resp.message ? resp.message : status);
					let shortReason = fullReason;
					if (details && details.stripeErrorType === 'AuthenticationException') {
						shortReason = 'Stripe auth failed (check key)';
					} else if (details && details.stripeErrorType === 'MissingApiKey') {
						shortReason = 'Stripe key missing';
					} else if (fullReason && fullReason.length > 80) {
						shortReason = fullReason.substring(0, 80) + '…';
					}
					$(msgId).css('color', 'red').text(shortReason).attr('title', fullReason);
				}
			} catch (e) {
				$(msgId).css('color', 'red').text('Verify failed');
			}
		},
		error: function () {
			$(msgId).css('color', 'red').text('Verify failed');
		},
		complete: function () {
			$(btnId).removeClass('disabled').prop('disabled', false);
		}
	});
}

function verifyAirwallexPayment(userPaymentDetailsId, serialNum) {
	const btnId = `#airwallex-verify-btn-${serialNum}`;
	const msgId = `#airwallex-verify-msg-${serialNum}`;
	$(msgId).css('color', '#555').text('Verifying...');
	$(btnId).addClass('disabled').prop('disabled', true);

	$.ajax({
		type: "GET",
		url: `/crons/airwallex-verify-payment?userPaymentDetailsId=${userPaymentDetailsId}&dryRun=false`,
		dataType: "json",
		success: function (resp) {
			try {
				const details = resp && resp.details ? resp.details : null;
				const status = details && details.status ? details.status : (resp && resp.statusCode ? resp.statusCode : 'UNKNOWN');
				if (status === 'ALREADY_VERIFIED') {
					const txnId = resp && resp.details && resp.details.transactionId ? resp.details.transactionId : null;
					$(msgId).css('color', 'green').text('Payment already verified.');
					if (txnId) { $(`#trans-ref-${serialNum}`).text(txnId); }
					$(btnId).hide();
				} else if (status === 'PROCESSED') {
					$(msgId).css('color', 'green').text('Paid ✓ (processed)');
					$(`#payment-status-${serialNum}`).removeClass().addClass('fa fa-check text-success');
					$(`#payment-status-message-${serialNum}`).text(' SUCCESS');
					$(btnId).hide();
				} else if (status === 'UNPAID') {
					const intentStatus = details && details.paymentIntentStatus ? details.paymentIntentStatus : 'UNPAID';
					$(msgId).css('color', '#d39e00').text(`Unpaid (${intentStatus})`);
				} else if (status === 'SKIP') {
					$(msgId).css('color', '#d39e00').text((details && details.reason) ? details.reason : (resp && resp.message ? resp.message : 'Skipped'));
				} else {
					const fullReason = (details && details.reason) ? details.reason : (resp && resp.message ? resp.message : status);
					let shortReason = fullReason;
					if (fullReason && fullReason.length > 80) {
						shortReason = fullReason.substring(0, 80) + '…';
					}
					$(msgId).css('color', 'red').text(shortReason).attr('title', fullReason);
				}
			} catch (e) {
				$(msgId).css('color', 'red').text('Verify failed');
			}
		},
		error: function () {
			$(msgId).css('color', 'red').text('Verify failed');
		},
		complete: function () {
			$(btnId).removeClass('disabled').prop('disabled', false);
		}
	});
}

/* Duplicate gateway payments (directors only): payment-attempt-duplicates lists unrefunded
   second charges; each matching row gets a "Duplicate" badge and a "Refund duplicate" button. */
var DUPLICATE_PAYMENT_ATTEMPTS = {};

function escapeDuplicatePaymentText(value) {
	return $('<div>').text(value == null ? '' : String(value)).html();
}

function getDuplicatePaymentAmountText(dup) {
	var amount = Number(dup.amount);
	var amountText = isNaN(amount) ? (dup.amount == null ? '' : String(dup.amount))
		: amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	return ((dup.currency || '') + ' ' + amountText).trim();
}

function getDuplicatePaymentBadgeText(prefix, dup) {
	return `${prefix}: ${getDuplicatePaymentAmountText(dup)} · ${dup.gateway || ''} ${dup.gatewayPaymentId || ''}`.trim();
}

async function markDuplicatePaymentRows(tableId) {
	// Only directors see duplicates and refund them; the server checks the role again.
	if (typeof USER_ROLE === 'undefined' || USER_ROLE != 'DIRECTOR') {
		return;
	}
	var responseData;
	try {
		responseData = await getDashboardDataBasedUrlAndPayloadWithParentUrl(false, false, 'payment-attempt-duplicates', {}, 'common');
	} catch (e) {
		console.error('payment-attempt-duplicates failed:', e);
		return;
	}
	// FORBIDDEN (not a director) or nothing to refund: leave the table as it is.
	if (!responseData || responseData.status != '1' || !Array.isArray(responseData.details)) {
		return;
	}
	// Rows on other DataTable pages are detached from the DOM, so search the table's own nodes.
	var $rows = $.fn.dataTable.isDataTable('#' + tableId)
		? $($('#' + tableId).DataTable().rows().nodes())
		: $('#' + tableId + ' tbody tr');
	$.each(responseData.details, function (k, dup) {
		var attemptId = parseInt(dup.attemptId, 10);
		var userPaymentDetailsId = parseInt(dup.userPaymentDetailsId, 10);
		if (isNaN(attemptId) || isNaN(userPaymentDetailsId)) {
			return;
		}
		var $slot = $rows.filter(`[data-user-payment-details-id="${userPaymentDetailsId}"]`).find('.payment-duplicate-slot');
		if ($slot.length === 0 || $slot.find(`#duplicate-attempt-${attemptId}`).length > 0) {
			return;
		}
		DUPLICATE_PAYMENT_ATTEMPTS[attemptId] = dup;
		$slot.append(`
			<div id="duplicate-attempt-${attemptId}" class="mt-1 mb-2">
				<span id="duplicate-badge-${attemptId}" class="badge text-white" style="background:var(--danger);white-space:normal;text-align:left;">${escapeDuplicatePaymentText(getDuplicatePaymentBadgeText('Duplicate', dup))}</span>
				<a href="javascript:void(0)" id="duplicate-refund-btn-${attemptId}" class="btn btn-sm btn-outline-danger ml-1 mt-1" onclick="confirmRefundDuplicatePayment(${attemptId});">Refund duplicate</a>
				<span id="duplicate-refund-msg-${attemptId}" style="display:block;font-weight:600;margin-top:4px;"></span>
			</div>`);
	});
}

function confirmRefundDuplicatePayment(attemptId) {
	var dup = DUPLICATE_PAYMENT_ATTEMPTS[attemptId];
	if (!dup) {
		return;
	}
	var amountText = escapeDuplicatePaymentText(getDuplicatePaymentAmountText(dup));
	var payer = dup.payerName ? ` to ${escapeDuplicatePaymentText(dup.payerName)}` : '';
	var paymentId = escapeDuplicatePaymentText(`${dup.gateway || ''} ${dup.gatewayPaymentId || ''}`.trim());
	showWarningMessageShow(`Refund the duplicate payment of <b>${amountText}</b>${payer} (${paymentId})? The original payment for this fee stays paid.`, `refundDuplicatePayment(${attemptId})`, '');
}

async function refundDuplicatePayment(attemptId) {
	var btnSel = `#duplicate-refund-btn-${attemptId}`;
	var msgSel = `#duplicate-refund-msg-${attemptId}`;
	if ($(btnSel).hasClass('disabled')) {
		return;
	}
	$(btnSel).addClass('disabled').prop('disabled', true);
	$(msgSel).css('color', 'var(--gray)').text('Refunding...');
	var responseData;
	try {
		responseData = await getDashboardDataBasedUrlAndPayloadWithParentUrl(true, false, 'payment-attempt-refund', { attemptId: attemptId }, 'common');
	} catch (e) {
		console.error('payment-attempt-refund failed:', e);
		$(msgSel).css('color', 'var(--danger)').text("We couldn't reach the server, so the refund was not started. Please check your internet connection and try again.");
		$(btnSel).removeClass('disabled').prop('disabled', false);
		return;
	}
	if (responseData && responseData.statusCode == 'REFUNDED') {
		$(btnSel).remove();
		$(`#duplicate-badge-${attemptId}`).css('background', 'var(--success)')
			.text(getDuplicatePaymentBadgeText('Refunded', DUPLICATE_PAYMENT_ATTEMPTS[attemptId] || {}));
		$(msgSel).css('color', 'var(--success)').text(responseData.message || 'The duplicate payment was refunded.');
	} else {
		$(msgSel).css('color', 'var(--danger)').text((responseData && responseData.message) ? responseData.message
			: 'The refund did not go through and no money was moved. Please try again in a minute.');
		$(btnSel).removeClass('disabled').prop('disabled', false);
	}
}

async function getAdvancePaymentSearchResult(formId, data, moduleId) {
    const isCopyLinkAllowed = data && data.copyLinkAllowed === true;
    const allowedUsers = getSettingsByTypeAndKey('CONFIGURATION','ALLOW_EDIT_CUSTOM_PAYMENTS');
    var allowedUserIds = JSON.parse(allowedUsers).data.metaValue.split(",").map(id => id.trim());
    const isUserAllowed = allowedUserIds.includes(USER_ID.toString());
    const hidePaymentsAmount =  JSON.parse(getSettingsByTypeAndKey('CONFIGURATION','PAYMENT_AMOUNT_HIDE')).data.metaValue;
    const paymentShowingUsers = getSettingsByTypeAndKey('CONFIGURATION','ALLOW_SHOWING_PAYMENTS_AMOUNT');
    var paymentShowingUsersIds = JSON.parse(paymentShowingUsers).data.metaValue.split(",").map(id => id.trim());
    const isUserAllowedToSeePayments = paymentShowingUsersIds.includes(USER_ID.toString());
	let isPaymentVerifyAllowedUser = false;
	try {
		const paymentVerifySetting = getSettingsByTypeAndKey('CONFIGURATION', 'PAYMENY_VERIFY');
		const paymentVerifyValue = paymentVerifySetting ? JSON.parse(paymentVerifySetting).data.metaValue : '';
		isPaymentVerifyAllowedUser = paymentVerifyValue
			? paymentVerifyValue.split(',').map(id => id.trim()).includes(USER_ID.toString())
			: false;
	} catch (e) {
		isPaymentVerifyAllowedUser = false;
	}
	const roleAndModule = await getUserRights(SCHOOL_ID, USER_ROLE_ID, USER_ID, moduleId);
	let html = '';
	$.each(data.advancePaymentSearchResponseDTO, function (k, apsrSingle) {
		const serialNum = apsrSingle.serialNum;
		let paymentStatusIcon = '';
		let paymentStatusText = apsrSingle.paymentStatus;
		if (paymentStatusText === 'SUCCESS') {
			paymentStatusIcon = 'fa-check';
		} else if (paymentStatusText === 'SCHEDULED') {
			paymentStatusIcon = 'fa-calendar-check-o';
		} else if (paymentStatusText === 'INITIATED') {
			paymentStatusIcon = 'fa-hourglass-start';
		} else if (paymentStatusText === 'REJECTED') {
			paymentStatusIcon = 'fa-times';
		}

		html += `
			<tr id="row_${k}" data-user-payment-details-id="${apsrSingle.userPaymentDetailsId}">
				<td>${serialNum}</td>
				<td>
					<span>
						${(apsrSingle.shareLink && isCopyLinkAllowed) ? `
							<input type="text" id="copyId${serialNum}" style="float:right; opacity:0; height:0;padding:0;" value="${apsrSingle.shareLink}">
							<div class="d-flex align-items-center mb-2 flex-wrap">
								<a href="javascript:void(0)" class="btn btn-primary btn-sm mr-1" onclick="copyPaymentLink('copyId${serialNum}', copyToClipboardNew, 'copy-message${serialNum}')">
									Copy Payment Link <i class="pe-7s-copy-file" aria-hidden="true"></i>
								</a>
								<span id="copy-message${serialNum}" style="display:block; color: green; margin-left: 6px; font-weight:600;"></span>
							</div>` : ''
						}
						${apsrSingle.paymentStatus !== 'SUCCESS' ? `
							<div class="d-flex align-items-center mb-3 flex-wrap">
								<a href="javascript:void(0)" id="send-mail-btn-${serialNum}" class="btn btn-success btn-sm mr-1" onclick="showWarningMessageShow('Are you sure you want to send the payment link email to the student?', 'sendPaymentLinkEmail(${apsrSingle.userPaymentDetailsId}, ${serialNum})', '')">
									Send Mail <i class="pe-7s-mail" aria-hidden="true"></i>
								</a>
								<span id="send-mail-message-${serialNum}" style="display:block; margin-left: 6px; font-weight:600;"></span>
							</div>` : ''
						}
						<strong>Trans. Ref. No.:</strong> <span id="trans-ref-${serialNum}">${apsrSingle.transactionRefNumber}</span>
						${
							apsrSingle.transactionRefNumber && apsrSingle.transactionRefNumber.toLowerCase().includes('cs_')
							&& apsrSingle.paymentStatus !== 'SUCCESS' && apsrSingle.paymentStatus !== 'SCHEDULED' && isPaymentVerifyAllowedUser
							? `<a href=\"javascript:void(0)\" id=\"stripe-verify-btn-${serialNum}\" class=\"btn btn-sm btn-warning ml-2\" onclick=\"verifyStripePayment(${apsrSingle.userPaymentDetailsId}, ${serialNum});\">Verify</a>
							   <span id=\"stripe-verify-msg-${serialNum}\" style=\"margin-left:6px;font-weight:600;\"></span>`
							: ''
						}
						${
							apsrSingle.pgName && apsrSingle.pgName.toUpperCase() === 'AIRWALLEX'
							&& apsrSingle.transactionRefNumber && apsrSingle.transactionRefNumber.toLowerCase().startsWith('int_')
							&& apsrSingle.paymentStatus !== 'SUCCESS' && apsrSingle.paymentStatus !== 'SCHEDULED' && isPaymentVerifyAllowedUser
							? `<a href=\"javascript:void(0)\" id=\"airwallex-verify-btn-${serialNum}\" class=\"btn btn-sm btn-warning ml-2\" onclick=\"verifyAirwallexPayment(${apsrSingle.userPaymentDetailsId}, ${serialNum});\">Verify</a>
							   <span id=\"airwallex-verify-msg-${serialNum}\" style=\"margin-left:6px;font-weight:600;\"></span>`
							: ''
						}
						<br>
						<strong>User Ref. No.:</strong> ${apsrSingle.userRefNumber}<br>
						${apsrSingle.signupUrl ? `
							<input type="text" id="signupCopyId${serialNum}" style="float:right; opacity:0; height:0;padding:0;" value="${apsrSingle.signupUrl}">
							<br><a href="javascript:void(0)" class="btn btn-primary btn-sm" onclick="copyToClipboard('signupCopyId${serialNum}')">
								Copy Signup Url <i class="pe-7s-copy-file" aria-hidden="true"></i><i class="fa fa-clone" aria-hidden="true"></i>
							</a>` : ''
						}
					</span>
				</td>
				<td>
					<span>
						<strong>Student ID:</strong> ${apsrSingle.studentRollNumber}<br>
						<strong>Name:</strong> ${apsrSingle.studentName}<br>
						${isEmailSearchFilterAllowed() ? '<strong>Email:</strong> '+(apsrSingle.studentEmail || '')+'<br>' : ''}
						<strong>Grade:</strong> ${apsrSingle.gradeName}<br>
						<strong>Learning Program:</strong> ${apsrSingle.registrationType}<br>
						<strong>LMS Platform:</strong> ${apsrSingle.lmsPlatform}<br>
					</span>
				</td>
				<td>
					<span>
						<strong>Plan Name:</strong> ${apsrSingle.planName}<br>
						<strong>Payment Name:</strong> ${apsrSingle.paymentName}<br>
						<strong>Payment Title:</strong> ${apsrSingle.paymentTitleLabel}<br>
						<strong>Scheduled Payment Date:</strong> ${apsrSingle.scheduledPayDate}<br>
						<strong>Payment Date:</strong> ${apsrSingle.payDate}
					</span>
				</td>
				<td>
					<span>
                        ${hidePaymentsAmount === "true"
                            ? (isUserAllowedToSeePayments
                                ? `<strong>Payment Amount:</strong> ${apsrSingle.payAmount}<br>`
                                : '')
                            : `<strong>Payment Amount:</strong> ${apsrSingle.payAmount}<br>`
                        }
                        <strong>Additional Amount:</strong> ${apsrSingle.additionalPayment}<br>
                        ${apsrSingle.selectedCurrency && apsrSingle.payCurrency != null && apsrSingle.conversionRation != null ? `
                            <strong>Selected Currency:</strong> ${apsrSingle.selectedCurrency}-${apsrSingle.payCurrency} (${apsrSingle.conversionRation})<br>` : ''
                        }
                        <strong>Payment Via:</strong> ${apsrSingle.paymentTransferType}<br>
                        <strong>Payment Gateway Used:</strong> ${
                            apsrSingle.pgName.toUpperCase() === 'WIRETRANSFER' ? 'Bank Transfer' :
                            apsrSingle.pgName.toUpperCase() === 'CASH' ? 'Cash' :
                            apsrSingle.pgName
                        }
                    </span>
				</td>
				<td>
					<span>
						<i id="payment-status-${serialNum}" class="fa ${paymentStatusIcon} text-success"></i>
						<span id="payment-status-message-${serialNum}">&nbsp;${paymentStatusText}</span><br>
						<div class="payment-duplicate-slot"></div>
						<strong>Receipt:</strong>
						${apsrSingle.recieptLink !== 'N/A' ? `
							<a href="${apsrSingle.recieptLink}" target="_blank" class="btn btn-outline-info">
								<i class="fa fa-eye"></i>&nbsp;View Receipt
							</a>
							${SCHOOL_ID == 1 ? `
								<a href="${apsrSingle.recieptLink}&withStamp=Y" target="_blank" class="btn btn-outline-info">
									<i class="fa fa-eye"></i>&nbsp;View Receipt with Authorized Signatory and School Stamp
								</a>` : ''
							}` : apsrSingle.recieptLink
						}
						<br>
						${$(`#${formId} #paymentGateway`).select2('val') == 'CONVERA' ? `
							<strong>Convera Pay Status:</strong>
							${apsrSingle.wurecieptLink !== 'N/A' ? `
								<a href="${apsrSingle.wurecieptLink}" target="_blank">
									<i class="fa fa-eye"></i>&nbsp;Convera Pay Receipt
								</a>` : apsrSingle.wurecieptLink
							}
							<br>` : ''
						}
						<strong>Proof of Payment:</strong>
						${
							(apsrSingle.paymentTransferType !== 'Credit Card/Debit Card' || apsrSingle.pgName === 'CASH') ?
							`${apsrSingle.proofOfPayment}<br>` : 'N/A'
						}
					</span>
				</td>
				<td>
					<span>
						<strong>Added By:</strong> ${apsrSingle.paymentAddedBy}<br>
						<strong>Updated By:</strong> ${apsrSingle.paymentUpdatedBy}<br>
						<strong>Remarks:</strong><span id="remarks-${serialNum}">${apsrSingle.remarks}</span><br>
						<strong>Review Payment:</strong>
						<span id="review-${serialNum}">
							${
								(apsrSingle.paymentTransferType !== 'Credit Card/Debit Card' && apsrSingle.paymentStatus === 'INITIATED' && (roleAndModule.updated === 'Y' || roleAndModule.added === 'Y')) ||
								(apsrSingle.pgName === 'CASH' && apsrSingle.paymentStatus === 'INITIATED' && (roleAndModule.updated === 'Y' || roleAndModule.added === 'Y')) ?
								`<a onclick="return showPaymentRemarksModal('paymentRemarksForm','STUDENT',${apsrSingle.userId},${apsrSingle.userPaymentDetailsId},'${apsrSingle.studentName}','${apsrSingle.paymentTitleLabel}',${serialNum});" href="javascript:void(0);">Review</a>` : ' - '
							}
						</span>
					</span>
				</td><td>`;
                if(apsrSingle.entityType != "INVOICE"){
                    html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'V\');">View</span>';
                }
		if (roleAndModule.added == 'Y' || roleAndModule.updated == 'Y') {
			if(apsrSingle.paymentTitle=='CUSTOMIZED_REGISTRATION_SUBJECT_FEE' 
				|| apsrSingle.paymentTitle=='CUSTOMIZED_SUBJECT_FEE'
				){
				var eligibleForEdit=false;	
				if(apsrSingle.standardStatus==1 || isUserAllowed){
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessage(\'This is a customized payment plan. Would you like to make changes?\',\'getAsPost(\\\'/dashboard/fee-calculation?type=C&studentStandardId='+ apsrSingle.studentStandardId + '\\\')\'); ">Edit Custom Payment</span>';
                    html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'E\');">Edit</span>';
				}else if(apsrSingle.standardStatus==0){
					if (apsrSingle.paymentStatus != 'SUCCESS') {
						eligibleForEdit=true;
					}else{
						if(USER_ROLE=='DIRECTOR'){
							eligibleForEdit=true;
						}
					}
					if(eligibleForEdit || isUserAllowed){
						html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'E\');">Edit</span>';
					}
				}
			}else if(apsrSingle.paymentTitle=='REGISTRATION_SUBJECT_FEE_ADV' 
				|| apsrSingle.paymentTitle=='SUBJECT_FEE_ADV'
				){
				var eligibleForEdit=false;
				if(apsrSingle.standardStatus==3 || isUserAllowed){
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessage(\'This is a advanced payment plan. Would you like to make changes?\',\'getAsPost(\\\'/dashboard/fee-calculation?type=A&studentStandardId='+ apsrSingle.studentStandardId + '\\\')\'); ">Edit Advance Payment</span>';
				}else if(apsrSingle.standardStatus==0){
					if (apsrSingle.paymentStatus != 'SUCCESS') {
						eligibleForEdit=true;
					}else{
						if(USER_ROLE=='DIRECTOR'){
							eligibleForEdit=true;
						}
					}
				}
				if(eligibleForEdit || isUserAllowed){
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'E\');">Edit</span>';
				}
			}else if(apsrSingle.paymentTitle=='REGISTRATION_SUBJECT_FEE' 
				|| apsrSingle.paymentTitle=='SUBJECT_FEE'
				){
				var eligibleForEdit=false;
				if(apsrSingle.standardStatus==0){
					if (apsrSingle.paymentStatus != 'SUCCESS') {
						eligibleForEdit=true;
					}else{
						if(USER_ROLE=='DIRECTOR'){
							eligibleForEdit=true;
						}
					}
				}else{
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessage(\'Once you create a custom payment, it can not be changed. If you need to make changes, you will have to create a new one. Would you like to continue?\',\'getAsPost(\\\'/dashboard/fee-calculation?type=C&studentStandardId='+ apsrSingle.studentStandardId + '\\\')\'); ">Create Custom Payment</span>';
				}
				if(eligibleForEdit || isUserAllowed){
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'E\');">Edit</span>';
				}
			}
            else if(apsrSingle.paymentTitle=='EXTERNAL_PAYMENT'){
				var eligibleForEdit=false;
				if (apsrSingle.paymentStatus != 'SUCCESS') {
					eligibleForEdit=true;
				}else{
					if(USER_ROLE=='DIRECTOR'){
						eligibleForEdit=true;
					}
				}
				if(eligibleForEdit || isUserAllowed){
					html += '<span class="btn btn-sm btn-warning  mr-1" onclick="goToEditInvoice(' + apsrSingle.userPaymentDetailsId + ');">Edit Invoice</span>';
				}
			}
            else{
				var eligibleForEdit=false;
				if (apsrSingle.paymentStatus != 'SUCCESS') {
					eligibleForEdit=true;
				}else{
					if(USER_ROLE=='DIRECTOR'){
						eligibleForEdit=true;
					}
				}
				if(eligibleForEdit || isUserAllowed){
					html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentPopup(' + apsrSingle.userPaymentDetailsId + ',\'E\');">Edit</span>';
				}
			}
		}
		if (roleAndModule.deleted == 'Y') {
			html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessage(\'Are you sure you want to delete?\',\'deletePayment(' + apsrSingle.userPaymentDetailsId + ', \\\'row_'+k+'\\\')\'); ">Delete</span>';
		}
		if (roleAndModule.added == 'Y' || roleAndModule.updated == 'Y') {
			if (apsrSingle.paymentStatus == "SUCCESS") {
				html += '<span class="btn btn-sm btn-primary  mr-1"  onclick="return showWarningMessageShow(\'Are you sure you want to re-send mail?\',\'sendmail(' + apsrSingle.userPaymentDetailsId + ')\'); ">Resend Mail</span>';
			}
			html += '<span class="btn btn-sm btn-primary  mr-1" onclick="showPaymentInitiationLog(' + apsrSingle.userPaymentDetailsId + ');">Log</span>';
			if (null != apsrSingle.signupUrl && apsrSingle.signupUrl != '') {
				html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return mapUnregisteredUserPayment(\'mapStudentForm\',' + apsrSingle.entityId + ',' + SCHOOL_ID + ',\'STUDENT\',\'10,11,12,13,14,15,16\',\'' + apsrSingle.studentName + '\',\'' + apsrSingle.studentEmail + '\'); ">Map to Student</span>';
			}
			if (apsrSingle.isPaymentFailed != null && apsrSingle.paymentStatus != "SUCCESS") {
				html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessageShow(\'Are you sure you want to approve payment and send mails?\',\'callStudentRedirectToDashboard(' + apsrSingle.userId + ',' + apsrSingle.userPaymentDetailsId + ',\\\'Y\\\', function(){ var table = $(\\\'#advPaymentSearch\\\').DataTable(); table.row($(\\\'#row_' + k + '\\\')).remove().draw(false); showMessageTheme2(1, \\\'Payment Approve successfully\\\', \\\'\\\', true); })\',false);">Approve Payment With Mail</span>';
				html += '<span class="btn btn-sm btn-primary  mr-1" onclick="return showWarningMessageShow(\'Are you sure you want to approve payment witout sending mails?\',\'callStudentRedirectToDashboard(' + apsrSingle.userId + ',' + apsrSingle.userPaymentDetailsId + ',\\\'N\\\', function(){ var table = $(\\\'#advPaymentSearch\\\').DataTable(); table.row($(\\\'#row_' + k + '\\\')).remove().draw(false); showMessageTheme2(1, \\\'Payment Approve successfully\\\', \\\'\\\', true); })\',false);">Approve Payment Without Mail</span>';
			}
		}
		html += '</td></tr>';
	});
	return html;
}


function mapStudentModal() {
    const html = `
        <div id="mapStudentModal" class="modal fade bd-example-modal-lg fade-scale square-field" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-md">
                <div class="modal-content border-0">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Student Payment Mapping</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <form action="javascript:void(0);" id="mapStudentForm" name="mapStudentForm" autocomplete="off">
                        <div class="modal-body custom-field-scope">
                            <div class="col-lg-12 col-md-12 col-sm-12 col-12">
                                <div class="form-row">
                                    <div class="col-lg-12 col-md-12 col-sm-12 col-12 mb-3">
                                        <p><i></i></p>
                                        <h3 class="text-center" id="mapToStudentId"></h3>
                                        <input type="hidden" id="unregistredPaymentId" name="unregistredPaymentId" value="" class="form-control">
                                        <div class="custom-field">
                                            <input id="mapToUsers" name="mapToUsers" class="form-control" value="" placeholder=" ">
                                            <label>Map To User</label>
                                        </div>
                                    </div>
                                    <div class="col-md-12">
                                        <button type="button" class="btn btn-sm btn-primary  float-right pr-4 pl-4 ml-2" onclick="mapUnregisteredUserPaymentProcess('mapStudentForm')">Map</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
    return html;
}

function getManagePaymentContent(title, roleAndModule, schoolId, userId, role) {
  var html = `
    <div class="app-page-title mb-3 py-2">
		<div class="page-title-wrapper">
			<div class="page-title-heading">
			<div class="page-title-icon">
				<img src="${PATH_FOLDER_IMAGE2}/Icon/sidebar/Payment_Management 1.png" style="max-width:200px; width: 90%; margin-right: auto; display: flex;">
				</div>
			<div>${title}</div>
			</div>
			<div class="page-title-actions">`;
				if(roleAndModule.viewed == 'Y') {
					html += `
					<a href="javascript:void(0)" class="btn btn-primary mr-1" data-toggle="modal" onClick="advancePaymentSerch()">
						<i class="fa fa-search"></i>&nbsp;Advanced Search
					</a>`;
				}
				if (SCHOOL_ID == 1) {
					if (roleAndModule.added == 'Y') {
					html += `
					<a href="javascript:void(0)" class="btn btn-primary  mr-1" onclick="addExternalPayment('addStudentPaymentForm','REGISTRATION_FEE')">
						Add Unregistered Student Payment
					</a>`;
					}
				}
				if (roleAndModule.added == 'Y') {
					html += `
					<a href="javascript:void(0)" class="btn btn-primary " onclick="addCustomPayment()">
						Add Payment/Custom Payment
					</a>`;
				}
				if (roleAndModule.added == 'Y') {
					html += `
					<a href="javascript:void(0);" onclick="getContent('54', 'invoice', '', '');" class="btn btn-primary">
						Add External Payment
					</a>`;
				}
			html += `
			</div>
		</div>
	</div>
	<div class="main-card mb-3 card responsive-adv-payment">
		<div class="card-body">
			<div class="full" style="overflow-x:inherit">`;
				if(roleAndModule.added == 'Y') {
					html += `
					<div class="addPayment-wrapper row custom-field-scope">
						<div class="col-md-3 col-sm-6 col-12">
						<div class="custom-field">
						<select name="schoolId" id="schoolId" class="multiselect-dropdown form-control">
							${getSchoolContent(SCHOOL_ID)}
						</select>
						<label>School Name</label>
						</div>
						</div>
						<div class="col-md-3 col-sm-6 col-12">
						<div class="custom-field">
						<input type="text" name="studentId" id="studentId" style="text-transform:capitalize" class="form-control" placeholder=" ">
						<label>Student ID</label>
						</div>
						</div>
						<div class="col-md-3 col-sm-6 col-12">
						<div class="custom-field">
						<input type="text" name="firstName" id="searchName" style="text-transform:capitalize" class="form-control" placeholder=" ">
						<label>Name</label>
						</div>
						</div>
                        <div class="col-md-3 col-sm-6 col-12" id="paymentEmailFilterDiv" style="display:none;">
                        <div class="custom-field">
						<input type="text" name="searchEmail" id="searchEmail" style="text-transform:capitalize" class="form-control" placeholder=" ">
						<label>Student Email</label>
						</div>
						</div>
						<div class="col-md-12 col-sm-12 col-12 mt-2">
						<a href="javascript:void(0)" class="btn btn-success pull-right mt-2" onclick="searchStudentByNameAndEmail();">
							<i class="fa fa-search"></i>&nbsp;Search
						</a>
						</div>
					</div>
					<div class="payment-search-table my-3" id="paymentTableSearch">
						<table class="table table-bordered font-12 border-radius-table" id="paymentTable" style="width:100%">
						<thead>
							<tr>
							<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10">Name</th>
							<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Student ID</th>
							<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Grade</th>
							<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">Action</th>
							</tr>
						</thead>
						<tbody>
							<tr>
							<td colspan="4" class="text-center font-weight-semi-bold rounded-bottom-left-10 rounded-bottom-right-10">No Record</td>
							</tr>
						</tbody>
						</table>
					</div>
					`;
				}
  			html += `
			<div id="advance-serach-content" style="width:100%;display:inline-block;overflow-x:hidden">
				<table id="advPaymentSearch" class="table table-bordered responsive border-radius-table nowrap font-12" style="width:100%">
				<thead>
					<tr>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10">S.No</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Copy link.<br>Transaction Reference No.<br>User Reference No.
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Student ID/Name/Grade/Learning Program/LMS Platform
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Payment Name<br>Payment Title<br>Scheduled Payment Date<br>Payment Date
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Plan Name<br>Payment Amount<br>Additional Amount<br>Payment Via<br>Payment Gateway Used
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Payment Status<br>Receipt<br>Proof of Payment
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">
						Added By<br>Updated By<br>Remarks<br>Review Payment
					</th>
					<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">
						Edit
					</th>
					</tr>
				</thead>
				<tbody>
					<tr>
					    <td colspan="8" class="text-center font-weight-semi-bold rounded-bottom-left-10 rounded-bottom-right-10">No Record</td>
					</tr>
				</tbody>
				</table>
				<br/>
			</div>
		</div>
	</div>
	<div id="showEditPopupContainer"></div>
	${getAddPaymentModal(schoolId, roleAndModule.moduleId)}
	${getAdvancePaymentSearch(schoolId, roleAndModule.moduleId)}
	${getPaymentRemark(schoolId, moduleId)}
	${mapStudentModal()}`;
	return html;
}
function getAddPaymentModal(schoolId, moduleId) {
    var html = `
        <div id="addPaymentModal" class="modal fade bd-example-modal-lg fade-scale square-field" tabindex="" data-backdrop="static" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-xl" style="max-width:calc(100vw - 12px);width:calc(100vw - 12px);margin:0.5rem auto;">
                <div class="modal-content border-0">
                    <div class="modal-header py-2 bg-primary">
                        <h5 class="modal-title text-white">Payment Details</h5>
                    </div>
                    <form action="javascript:void(0);" id="addStudentPaymentForm" name="addStudentPaymentForm" autocomplete="off">
                        <div class="modal-body custom-field-scope" style="padding:1.5rem 2rem;">
                            <div class="col-lg-12 col-md-12 col-sm-12 col-12">
                                <div class="form-row">
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12" style="display:none">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="studentStandardId" name="studentStandardId" type="text" class="form-control" placeholder=" ">
                                            <label class="mb-0">Student Standard Id</label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12" id="studentIdDiv">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="studentId1" name="studentId1" type="text" class="form-control" style="padding-right:22px" placeholder=" ">
                                            <label class="mb-0">Student ID<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12" id="studentEmailDiv">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="studentEmail" name="studentEmail" type="text" class="form-control" style="padding-right:22px" placeholder=" ">
                                            <label class="mb-0">Student Email<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="studentName1" name="studentName1" type="text" class="form-control" onkeydown="return M.isNameWithNoSpecialCharacter(event);" placeholder=" ">
                                            <label class="mb-0">Student Name<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div id="learningProgramWrapper" class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="learningProgram1" name="learningProgram1" class="multiselect-dropdown form-control">
                                                <option value="">Select Learning Program</option>
                                                ${getLearningProgramContent(schoolId)}
                                            </select>
                                            <label class="mb-0">Learning Program<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div id="gradeWrapper" class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="standardId1" name="standardId1" class="multiselect-dropdown form-control">
                                                <option value="" disabled>Select Grade*</option>
                                                ${getStandardContent(schoolId, false, false)}
                                            </select>
                                            <label class="mb-0">Grade<sup class="text-danger hideWhenlearningProgramFlexy">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="paymentType1" name="paymentType" class="multiselect-dropdown form-control">
                                                <!-- Payment Titles go here -->
                                            </select>
                                            <label class="mb-0">Fee Title<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="paymentName1" name="paymentName1" type="text" class="form-control" placeholder=" ">
                                            <label class="mb-0">Payment Name<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div id="alternatePaymentWrapper" class="col-xl-4 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3">
                                            <label class="mb-0 d-block ml-3">Alternate Payment Name</label>
                                            <div class="d-flex align-items-center gap-10">
                                                <div class="flex-grow-1 mb-4"><span id="paymentAlternateName"></span> - </div>
                                                <div class="flex-grow-1">
                                                    <div class="custom-field">
                                                    <select id="installmentNumber1" name="installmentNumber1" class="form-control">
                                                        ${getIntallmentNumbre()}
                                                    </select>
                                                    <label>Installment</label>
                                                    </div>
                                                </div>
                                                <div class="mb-4">of</div>
                                                <div class="flex-grow-1">
                                                    <div class="custom-field">
                                                    <select id="numberOfMonth1" name="numberOfMonth1" class="form-control">
                                                        ${getNumberOfMonths()}
                                                    </select>
                                                    <label>Months</label>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div id="userReferenceNoWrapper" class="col-xl-2 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field mt-4">
                                            <input id="userRefNumber1" name="userRefNumber" type="text" class="form-control" placeholder=" ">
                                            <label class="mb-0">User Reference No.</label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="payableAmount" name="payableAmount" type="tel" class="form-control" onkeydown="return M.floatDigit(event);" placeholder=" ">
                                            <label class="mb-0">Fee Amount<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div id="additionalFeeWrapper" class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="additionalAmount" name="additionalAmount" type="tel" class="form-control" onkeydown="return M.floatDigit(event);" disabled placeholder=" ">
                                            <label class="mb-0">Additional Fee</label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="currency1" name="currency" class="multiselect-dropdown form-control">
                                                ${getCurrenciesBySchoolId(schoolId)}
                                            </select>
                                            <label class="mb-0">Currency<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="paymentGateway1" name="paymentGateway" class="multiselect-dropdown form-control">
                                                ${getPaymentGateway(schoolId)}
                                            </select>
                                            <label class="mb-0">Payment Gateway Used</label>
                                        </div>
                                    </div>

                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <select id="status1" name="status" class="multiselect-dropdown form-control">
                                                <option value="0" selected>Select Status</option>
                                                <option value="SCHEDULED">SCHEDULED</option>
                                                <option value="SUCCESS">SUCCESS</option>
                                            </select>
                                            <label class="mb-0">Status<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input type="text" id="paymentDate1" name="paymentDate1" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly disabled placeholder=" ">
                                            <label class="mb-0">Payment Date<sup class="text-danger hideWhenStatusScheduled">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input type="text" id="scheduleDate1" name="scheduleDate1" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly placeholder=" ">
                                            <label class="mb-0">Schedule Date<sup class="text-danger">*</sup></label>
                                        </div>
                                    </div>
                                    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                        <div class="form-group mb-3 custom-field">
                                            <input id="transactionNumber" name="transactionNumber" type="text" class="form-control" placeholder=" ">
                                            <label class="mb-0">Transaction No.</label>
                                        </div>
                                    </div>
                                    <div class="col-xl-12 col-lg-12 col-md-12 col-sm-12 col-12 mb-3">
                                        <label class="mb-0">Add Description(If any):</label>
                                        <div name="descriptionDiv" id="descriptionDiv" style="max-height:100px"></div>
                                    </div>
                                    <div class="col-md-12">
                                        <div class="d-flex flex-wrap align-items-center">
                                            <div style="flex:1;width:1080" id="viewPaymentUrlElementWrapper" style="display:none">
                                                <input class="full border-0" id="viewPaymentUrlElement" readonly style="outline:none">
                                            </div>
                                            <div style="margin-left:auto;min-width:fit-content">
                                                <button type="button" class="btn btn-danger  float-right pr-4 pl-4 ml-2" data-dismiss="modal" id="closePaymentModal">Close</button>
                                                <button type="button" class="btn btn-success  float-right pr-4 pl-4 ml-2" id="addStudentPaymentbtn" onclick="addStudentPayment('addStudentPaymentForm', ${moduleId})">Add</button>
                                                <button type="button" class="btn btn-primary  float-right pr-4 pl-4" id="copyViewPaymentUrlElement" style="display:none" onclick="copyToClipboard('viewPaymentUrlElement', 'closePaymentModal')">Copy Payment Url</button>
                                                <button type="button" class="btn btn-success  float-right pr-4 pl-4 mr-2" id="sendPaymentUrlMailElement" style="display:none" onclick="">Send Mail</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;
    return html;
}


function getAdvancePaymentSearch(schoolId, moduleId) {
  var html = `
    <div id="advSerch" class="modal fade bd-example-modal-lg fade-scale square-field" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
      <div class="modal-dialog modal-xl" style="max-width:calc(100vw - 12px);width:calc(100vw - 12px);margin:0.5rem auto;">
        <div class="modal-content border-0">
          <div class="modal-header py-2 bg-primary">
            <h5 class="modal-title text-white">Advance Search</h5>
            <button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>
          </div>
          <form action="javascript:void(0);" id="advancePaymentSearchForm" name="advancePaymentSearchForm" autocomplete="off">
            <div class="modal-body custom-field-scope" style="padding:2rem 2.25rem;">
              <div class="row">
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 schoolName custom-field">
                    <select name="schoolId" id="schoolId" class="multiselect-dropdown form-control">
                      ${getSchoolContent(schoolId)}
                    </select>
                    <label>School Name</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <select id="academicSession" name="academicSession" class="multiselect-dropdown form-control"></select>
                    <label>Academic Session</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 registeredStudent custom-field">
                    <select id="userRegistrationType" name="userRegistrationType" class="multiselect-dropdown form-control">
                      <option value="Registered">Registered</option>
                      <option value="Unregistered">Unregistered</option>
                      <option value="INVOICE">Invoice</option>
                    </select>
                    <label>Unregistered/Registered Student</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 paymentType custom-field">
                    <select id="paymentType" name="paymentType" multiple="multiple" class="multiselect-dropdown form-control">
                    </select>
                    <label>Payment Title</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 paymentVia custom-field">
                    <select id="paymentVia" name="paymentVia" multiple="multiple" class="multiselect-dropdown form-control">
                      ${paymentVia(schoolId)}
                    </select>
                    <label>Payment Via</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 paymentGateway custom-field">
                    <select id="paymentGateway" name="paymentGateway" class="multiselect-dropdown form-control">
                      ${getPaymentGateway(schoolId)}
                    </select>
                    <label>Payment Gateway Used</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 enrollmentType custom-field">
                    <select name="registrationType" id="registrationType" class="multiselect-dropdown form-control">
                      <option value="">Select Learning Program</option>
                      ${getLearningProgramContent(schoolId)}
                    </select>
                    <label>Select Enrollment Type</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 gradeID custom-field">
                    <select id="gradeId" name="gradeId" multiple="multiple" class="multiselect-dropdown form-control">
                      <option value="" disabled>Select Grade*</option>
                      ${getStandardContent(schoolId, true, false)}
                    </select>
                    <label>Grade</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12 enrollStatus">
                  <div class="form-group mb-4 custom-field">
                    <select name="enrollStatus" id="enrollStatus" class="multiselect-dropdown form-control">
                      <option value="">Enroll Status</option>
                      <option value="0">Completed</option>
                      <option value="1">Withdrawn</option>
                      <option value="2">Partial entry - New enrollment</option>
                      <option value="3">Partial entry - Re-enrollment</option>
                    </select>
                    <label>Enroll Status</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input id="studentId" name="studentId" type="text" class="form-control" autocomplete="off" placeholder=" ">
                    <label>Student Id</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input id="studentName" name="studentName" type="text" class="form-control" autocomplete="off" placeholder=" ">
                    <label>Name</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input id="studentEmail" name="studentEmail" type="text" class="form-control" autocomplete="off" placeholder=" ">
                    <label>Email</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 countryId custom-field">
                    <select id="countryId" name="countryId" multiple="multiple" class="multiselect-dropdown form-control"></select>
                    <label>Country</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 paymentMode custom-field">
                    <select id="paymentMode" name="paymentMode" multiple="multiple" class="multiselect-dropdown form-control">
                      ${getPaymentMode(schoolId)}
                    </select>
                    <label>Student's Selected Payment Mode</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input id="transactionRefNumber" name="transactionRefNumber" type="text" class="form-control" placeholder=" ">
                    <label>Transaction Reference No.</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input id="userRefNumber" name="userRefNumber" type="text" class="form-control" placeholder=" ">
                    <label>User Reference No.</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 paymentStatus custom-field">
                    <select id="paymentStatus" name="paymentStatus" multiple="multiple" class="multiselect-dropdown form-control">
                      <option value="SUCCESS">SUCCESS</option>
                      <option value="INITIATED">INITIATED</option>
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                    <label>Payment Status</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input type="text" id="paymentDateFrom" name="paymentDateFrom" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly placeholder=" ">
                    <label>Payment Date From</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input type="text" id="paymentDateTo" name="paymentDateTo" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly placeholder=" ">
                    <label>Payment Date To</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12" id="counselorUserIdWrapper" style="display:none">
                  <div class="form-group mb-4 custom-field">
                    <select name="counselorUserId" id="counselorUserId" class="multiselect-dropdown form-control">
                      <option value="">Select User</option>
                    </select>
                    <label>Payment Added By</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 sortBy custom-field">
                    <select id="sortBy" name="sortBy" class="multiselect-dropdown form-control">
                      <option value="DESC">Descending</option>
                      <option value="ASC">Ascending</option>
                    </select>
                    <label>Sort in</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 orderBy custom-field">
                    <select id="orderBy" name="orderBy" class="multiselect-dropdown form-control">
                      <option value="PAY_DATE">Payment Date</option>
                      <option value="SCHEDULED_PAY_DATE">Scheduled Payment Date</option>
                    </select>
                    <label>Order by</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input type="text" id="startPosition" name="startPosition" class="form-control" value="0" onkeydown="return M.digit(event);" placeholder=" ">
                    <label>Start Position</label>
                  </div>
                </div>
                <div class="col-md-4 col-sm-6 col-12">
                  <div class="form-group mb-4 custom-field">
                    <input type="text" id="numberOfRecords" name="numberOfRecords" class="form-control" value="25" onkeydown="return M.digit(event);" placeholder=" ">
                    <label>No of Records</label>
                  </div>
                </div>
              </div>
            </div>
          </form>
          <div class="modal-footer">
            <button type="button" class="btn btn-danger  float-right pr-4 pl-4 ml-2" onclick="advancePaymentSearchStudentReset('advancePaymentSearchForm')"><i class="fa fa-undo"></i>&nbsp;Reset</button>
            <button type="button" class="btn btn-info  float-right pr-4 pl-4 ml-2" data-dismiss="modal">Close</button>
            <button type="button" class="btn btn-success  float-right pr-4 pl-4" onclick="advancePaymentSearchStudent('advancePaymentSearchForm', ${moduleId});" id="advSearchSubmitButtion"><i class="fa fa-search"></i>&nbsp;Search</button>
          </div>
        </div>
      </div>
    </div>
  `;
  return html;
}


function getPaymentRemark(schoolId, moduleId) {
    var html = `
    <div class="modal fade" id="paymentRemarks" tabindex="-1" role="dialog" aria-labelledby="paymentRemarksTitle">
        <div id="proileApproval" class="modal-dialog" role="document">
            <div class="modal-content">
                <div class="modal-header py-2 bg-primary text-white">
                    <h5 class="modal-title" id="paymentRemarksTitle">Payment Approval - Student Name - Payment Title</h5>
                    <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                
                <div class="modal-body custom-field-scope">
                    <form autocomplete="off" id="paymentRemarksForm">
                        <input type="hidden" id="userPaymentDetailsId" value="">
                        <input type="hidden" id="userId" value="">
                        <input type="hidden" id="moduleId" value="">
                        <input type="hidden" id="serialNumber" value="">
						
						<div class="form-group custom-field">
                            <select class="form-control" name="remarksStatus" id="remarksStatus" onchange="changeRemark();">
                                <option value="">Select status</option>
                                <option value="Approve">Approve</option>
                                <option value="Decline">Reject</option>
                            </select>
                            <label for="remarksStatus" class="control-label">Status:</label>
                        </div>

                        <div id="pendingRemark" class="form-group custom-field">
                            <textarea class="form-control" id="remarks" maxlength="200" placeholder=" "></textarea>
                            <label for="message-text" class="control-label">Remarks:</label>
                        </div>

                        <div>
                            <span>
                                <strong style="color:green">Note:</strong>
                                Review once submitted will not be editable until user makes payment again.
                            </span>
                        </div>
                    </form>
                </div>

                <div id="showRemark" class="modal-footer">
                    <button type="button" class="btn btn-danger " data-dismiss="modal">Close</button>
                    <button type="button" class="btn btn-primary" id="addApproveRejectRemarks" onclick="return updatePaymentRemarks('paymentRemarksForm', '${moduleId}');">
                        Add Remarks
                    </button>
                </div>
            </div>
        </div>
    </div>`;
    return html;
}

function editPaymentContent(moduleId, userPayment, controlType, standardName) {
    var html = `
    <div id="editPaymentModal" class="modal fade bd-example-modal-lg fade-scale square-field" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-xl" style="max-width:calc(100vw - 12px);width:calc(100vw - 12px);margin:0.5rem auto;">
            <div class="modal-content border-0">
                <div class="modal-header py-2 theme-bg text-white">
                    <h5 class="modal-title">Payment Details</h5>
                    <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>

                <form action="javascript:void(0);" id="addStudentPaymentForm" name="addStudentPaymentForm" autocomplete="off">
                    <div class="modal-body custom-field-scope" style="padding:1.5rem 2rem;">
                        <div class="col-12">
                            <div class="form-row">
                                
                                <!-- Fee Title -->
                                <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <select id="paymentType2" name="paymentType" class="multiselect-dropdown form-control" disabled>
                                            ${getPaymentTitle('addStudentPaymentForm',userPayment.schoolId)}
                                        </select>
                                        <label class="mb-0">Fee Title</label>
                                    </div>
                                </div>

                                <!-- Payment Name -->
                                <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input id="paymentName2" name="paymentName2" type="text" value="${userPayment.paymentName}" class="form-control" ${userPayment.paymentName.includes('Reserve an Enrollment Seat') ? 'disabled' : ''} placeholder=" ">
                                        <label class="mb-0">Payment Name</label>
                                    </div>
                                </div>

                                <!-- Alternate Payment Name -->
                                <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3">
                                        <label class="mb-0 d-block ml-3">Alternate Payment Name</label>
                                        <div class="d-flex align-items-center gap-10">
                                            <div class="flex-grow-1 mb-4"><span>${standardName}</span> - </div>
                                            <div class="flex-grow-1">
                                                <div class="custom-field">
                                                    <select id="installmentNumber2" name="installmentNumber2" class="form-control">
                                                        ${getIntallmentNumbre()}
                                                    </select>
                                                    <label>Installment</label>
                                                </div>
                                            </div>
                                            <div class="mb-4">of</div>
                                            <div class="flex-grow-1">
                                                <div class="custom-field">
                                                    <select id="numberOfMonth2" name="numberOfMonth2" class="form-control">
                                                        ${getNumberOfMonths()}
                                                    </select>
                                                    <label>Months</label>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- User Reference No. -->
                                <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field mt-2">
                                        <input id="userRefNumber2" name="userRefNumber" type="text" class="form-control" value="${userPayment.referenceNumber}" placeholder=" ">
                                        <label class="mb-0">User Reference No.</label>
                                    </div>
                                </div>

                                <!-- Fee Amount -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input id="payableAmount2" name="payableAmount" type="tel" class="form-control" onkeydown="return M.floatDigit(event);" value="${userPayment.payAmount}" placeholder=" ">
                                        <label class="mb-0">Fee Amount</label>
                                    </div>
                                </div>

                                <!-- Additional Fee -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input id="additionalAmount2" name="additionalAmount" type="tel" class="form-control" onkeydown="return M.floatDigit(event);" value="${userPayment.additionalPayment}" disabled placeholder=" ">
                                        <label class="mb-0">Additional Fee</label>
                                    </div>
                                </div>

                                <!-- Currency -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <select id="currency2" name="currency2" class="multiselect-dropdown form-control">
                                            ${getCurrenciesBySchoolId(userPayment.schoolId)}
                                        </select>
                                        <label class="mb-0">Currency</label>
                                    </div>
                                </div>

                                <!-- Payment Gateway -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <select id="paymentGateway2" name="paymentGateway2" class="multiselect-dropdown form-control">
                                            ${getPaymentGateway(userPayment.schoolId)}
                                        </select>
                                        <label class="mb-0">Payment Gateway Used</label>
                                    </div>
                                </div>

                                <!-- Status -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <select id="status2" name="status2" class="multiselect-dropdown form-control">
                                            ${getPaymentStatus()}
                                        </select>
                                        <label class="mb-0">Status</label>
                                    </div>
                                </div>

                                <!-- Payment Date -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input type="text" id="paymentDate2" name="paymentDate2" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly placeholder=" ">
                                        <label class="mb-0">Payment Date</label>
                                    </div>
                                </div>
										
                                <!-- Schedule Date -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input type="text" id="scheduleDate2" name="scheduleDate2" class="form-control" data-toggle="datepicker" onkeydown="return false" readonly placeholder=" ">
                                        <label class="mb-0">Schedule Date</label>
                                    </div>
                                </div>

                                <!-- Transaction No. -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12">
                                    <div class="form-group mb-3 custom-field">
                                        <input id="transactionNumber2" name="transactionNumber2" type="text" class="form-control" value="${userPayment.transactionId != null ? userPayment.transactionId : ''}" placeholder=" ">
                                        <label class="mb-0">Transaction No.</label>
                                    </div>
                                </div>

                                <!-- Hidden: User ID -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12" style="display: none">
                                    <div class="form-group mb-2 p-0">
                                        <label class="mb-0">User Id</label>
                                        <input id="userIdSearch" name="userId2" type="text" class="form-control" value="${userPayment.userId}">
                                    </div>
                                </div>

                                <!-- Hidden: User Payment ID -->
                                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-12 col-12" style="display: none">
                                    <div class="form-group mb-2 p-0">
                                        <label class="mb-0">User Payment Id</label>
                                        <input id="userPayId" name="userPayId" type="text" class="form-control" value="${userPayment.id}">
                                    </div>
                                </div>

                                <!-- Description -->
                                <div class="col-12">
                                    <label class="mb-0">Add Description (If any):</label>
                                    <div id="descriptionDivBox" name="descriptionDiv" style="max-height:100px" onkeydown="return M.isampersandDisable(event);">
                                        ${userPayment.description != null ? userPayment.description : ''}
                                    </div>
                                </div>

                                <!-- Buttons -->
                                <div class="col-12 mt-3">
                                    
                                </div>

                            </div>
                        </div>
                    </div>
					<div class="modal-footer text-right">
						<button type="button" class="btn btn-danger  float-right pr-4 pl-4 ml-2" data-dismiss="modal">Close</button>
						${
							controlType !== 'V'
								? `<button type="button" class="btn btn-success  float-right pr-4 pl-4" onclick="editStudentPayment('editPaymentModal', ${moduleId});">Save</button>`
								: ''
						}
					</div>
                </form>
            </div>
        </div>
    </div>`;

    return html;
}

$(document).on('shown.bs.modal', '#mapStudentModal, #addPaymentModal, #advSerch, #paymentRemarks, #editPaymentModal', function () {
    if (typeof refreshCustomFieldState === 'function') {
        refreshCustomFieldState($(this));
    }
});

function showPaymentInitiationLog(userPaymentDetailsId) {
    var existingModal = document.getElementById('paymentInitiationLogModal');
    if (existingModal) existingModal.remove();

    var modalHtml = '<div class="modal fade" id="paymentInitiationLogModal" tabindex="-1" role="dialog">'
        + '<div class="modal-dialog modal-xl" role="document">'
        + '<div class="modal-content">'
        + '<div class="modal-header bg-primary text-white">'
        + '<h5 class="modal-title">Payment Initiation Log</h5>'
        + '<button type="button" class="close text-white" data-dismiss="modal"><span>&times;</span></button>'
        + '</div>'
        + '<div class="modal-body" id="paymentInitiationLogBody">'
        + '<div class="text-center"><i class="fa fa-spinner fa-spin fa-2x"></i> Loading...</div>'
        + '</div>'
        + '<div class="modal-footer">'
        + '<button type="button" class="btn btn-secondary" data-dismiss="modal">Close</button>'
        + '</div></div></div></div>';
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    $('#paymentInitiationLogModal').modal('show');

    $.ajax({
        url: '/' + SCHOOL_UUID + '/dashboard/payment-initiation-log?userPaymentDetailsId=' + userPaymentDetailsId,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            if (response.status === 'SUCCESS' && response.data && response.data.length > 0) {
                var html = '<div class="table-responsive"><table class="table table-bordered table-sm font-12">';
                html += '<thead class="bg-light"><tr>';
                html += '<th>S.N.</th><th>Date</th><th>Payment Details</th><th>Payer / Student</th><th>Transaction Details</th><th>Status</th>';
                html += '</tr></thead><tbody>';
                var sn = 1;
                response.data.forEach(function(log) {
                    html += '<tr>';
                    html += '<td>' + sn++ + '</td>';
                    html += '<td style="white-space:nowrap">' + (log.createdDate || '-') + '</td>';
                    html += '<td>';
                    html += '<b>Gateway:</b> ' + (log.pgName || '-');
                    html += '<br><b>Amount:</b> ' + (log.amount || '-') + ' ' + (log.currency || '');
                    html += '<br><b>Payment:</b> ' + (log.paymentName || '-');
                    html += '<br><b>Via:</b> ' + (log.initiatedVia || '-');
                    if (log.browserDetails) html += '<br><b>Browser:</b> <small>' + log.browserDetails + '</small>';
                    html += '</td>';
                    html += '<td>';
                    html += '<b>' + (log.payerName || '-') + '</b>';
                    html += '<br><small>' + (log.payerEmail || '') + '</small>';
                    if (log.payerPhone) html += '<br><small>' + log.payerPhone + '</small>';
                    html += '<hr class="my-1">';
                    html += '<b>Student:</b> ' + (log.studentName || '-');
                    if (log.studentGrade) html += '<br><small>' + log.studentGrade + '</small>';
                    html += '</td>';
                    html += '<td style="word-break:break-all">';
                    html += '<b>Ref:</b> ' + (log.referenceNumber || '-');
                    html += '<br><b>Session ID:</b> ' + (log.gatewaySessionId || '-');
                    html += '<br><b>Txn ID:</b> ' + (log.gatewayPaymentId || '-');
                    html += '<br><b>IP:</b> ' + (log.ipAddress || '-');
                    html += '</td>';
                    html += '<td><span class="badge badge-' + getLogStatusBadge(log.logStatus) + '">' + (log.logStatus || '-') + '</span>';
                    if (log.failureReason) html += '<br><small class="text-danger">' + $('<div>').text(log.failureReason).html() + '</small>';
                    html += '</td>';
                    html += '</tr>';
                });
                html += '</tbody></table></div>';
                $('#paymentInitiationLogBody').html(html);
            } else {
                $('#paymentInitiationLogBody').html('<div class="text-center text-muted">No payment initiation logs found.</div>');
            }
        },
        error: function() {
            $('#paymentInitiationLogBody').html('<div class="text-center text-danger">Error loading payment logs.</div>');
        }
    });
}

function getLogStatusBadge(status) {
    if (status === 'SUCCESS') return 'success';
    if (status === 'FAILURE') return 'danger';
    if (status === 'INITIATED') return 'warning';
    return 'secondary';
}
