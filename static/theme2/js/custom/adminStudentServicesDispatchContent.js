/*
 * adminStudentServicesDispatchContent.js
 * What the review drawer shows only for a hard copy: what goes to whom, the two-leg tracker and the next step.
 * Logic lives in adminStudentServicesDispatch.js.
 */

// Courier.java
var ASS_COURIERS = { DHL: 'DHL Express', SINGPOST: 'SingPost', FEDEX: 'FedEx', ARAMEX: 'Aramex', OTHER: 'Other' };
var ASS_DISPATCH_STAGES = ['PRINTED', 'TO_SINGAPORE', 'NOTARIZED', 'SHIPPED', 'DELIVERED'];

/* for everybody who may see the request. dispatch: DispatchDTO */
function assDispatchTrackerContent(dispatch) {
    if (!dispatch) { return ''; }
    var reached = function (stage) {
        return ASS_DISPATCH_STAGES.indexOf(dispatch.stage) >= ASS_DISPATCH_STAGES.indexOf(stage);
    };
    var toPartner = dispatch.toPartner || {};
    var toStudent = dispatch.toStudent || {};
    var studentSees = dispatch.studentSees + (dispatch.stage === 'SHIPPED' ? ' + tracking no.' : '');
    return `<div class="ass-dispatch">
        <div class="ass-dispatch-what">
            <div><b>📄 What is being dispatched:</b><br>${assEscape(dispatch.documents)}
                <div class="ass-small">Notarization: <b>${assEscape(dispatch.notarization)}</b></div></div>
            <div><b>📮 To whom:</b>${dispatch.receiver.map(function (line, index) {
                return `<div class="${index ? 'ass-small' : ''}">${assEscape(line.value)}</div>`;
            }).join('')}</div>
        </div>
        <div class="ass-actions mb-2"><b>📋 Dispatch tracker</b> <span class="ass-status ass-status-off">Student sees: ${assEscape(studentSees)}</span></div>
        <div class="ass-table-wrap"><table class="ass-tracker">
            <thead><tr><th>Leg</th><th>Dispatched on (SGT)</th><th>Courier</th><th>Tracking no.</th><th>Status</th></tr></thead>
            <tbody>
                <tr>
                    <td>1 · India → ${toPartner.partnerName ? assEscape(toPartner.partnerName) + ', ' : ''}Singapore
                        ${toPartner.partnerAddress ? `<div class="ass-small">${assEscape(toPartner.partnerAddress)}</div>` : ''}</td>
                    ${assParcelCells(toPartner, '')}
                    <td>${assTicksContent([['Printed', reached('PRINTED')], ['Dispatched', reached('TO_SINGAPORE')], ['Received in Singapore', toPartner.receivedAt]])}</td>
                </tr>
                <tr>
                    <td>⚖️ Notarization &amp; apostille — Singapore</td>
                    <td colspan="3">${assEscape(dispatch.notarization)}</td>
                    <td>${dispatch.notarized ? assTicksContent([['Notarized', reached('NOTARIZED')]]) : '➖ Not needed'}</td>
                </tr>
                <tr>
                    <td>2 · Singapore → student</td>
                    ${assParcelCells(toStudent, assJoin([
                        toStudent.chargesUsd != null && 'charges USD ' + toStudent.chargesUsd, toStudent.invoiceNo && 'invoice ' + toStudent.invoiceNo]))}
                    <td>${assTicksContent([['Shipped', reached('SHIPPED')], ['Delivered', reached('DELIVERED')]])}</td>
                </tr>
            </tbody>
        </table></div>
    </div>`;
}

/* leg: DispatchLegDTO, {} before it is dispatched; more: escaped text below the tracking number */
function assParcelCells(leg, more) {
    return `<td>${assTime(leg.dispatchedAt) || '—'}</td><td>${assEscape(leg.courierName || '—')}</td>
        <td>${assEscape(leg.trackingNo || '—')}${more ? `<div class="ass-small">${more}</div>` : ''}</td>`;
}

/* ticks: [name, done] */
function assTicksContent(ticks) {
    return ticks.map(function (tick) {
        return `<div>${tick[1] ? '✅' : '⬜'} ${tick[0]}${tick[1] ? '' : '<span class="sr-only"> not yet</span>'}</div>`;
    }).join('');
}

/* for the admins who may act on it: the next step, and a correction of what is recorded */
function assDispatchActionsContent(detail) {
    var dispatch = detail.dispatch;
    if (!dispatch) { return ''; }
    return `<div class="ass-box">
            ${detail.request.status === 'ACTION_NEEDED'
                ? '<div class="ass-small mb-2">A question to the student is out. The next step closes it, and the student can no longer reply.</div>' : ''}
            ${assNextStepContent(dispatch)}
        </div>
        ${dispatch.toPartner ? assEditLegContent(1, assPartnerFields(dispatch.toPartner)) : ''}
        ${dispatch.toStudent ? assEditLegContent(2, assStudentLegFields(dispatch.toStudent)) : ''}`;
}

function assNextStepContent(dispatch) {
    if (dispatch.stage === 'PENDING' || dispatch.stage === 'IN_REVIEW') {
        return assStepButton('printed', 'Mark printed (India)');
    }
    if (dispatch.stage === 'PRINTED') {
        return `<div data-ass-leg-form><b>Leg 1 · India → Singapore</b>${assPartnerFields({})}
            ${assStepButton('to-partner', 'Dispatch to notarization partner')}</div>`;
    }
    if (dispatch.stage === 'TO_SINGAPORE') {
        return dispatch.toPartner && dispatch.toPartner.receivedAt
            ? assStepButton('notarized', dispatch.notarized ? 'Mark notarized &amp; apostilled' : 'Mark done in Singapore — no notarization needed')
            : assStepButton('received', 'Mark received in Singapore');
    }
    if (dispatch.stage === 'NOTARIZED') {
        return `<div data-ass-leg-form><b>Leg 2 · Singapore → student</b>${assStudentLegFields({})}
            ${assStepButton('ship', 'Ship to student (from Singapore)')}</div>`;
    }
    return dispatch.stage === 'SHIPPED' ? assStepButton('delivered', 'Mark delivered') : '';
}

function assStepButton(action, label) {
    return `<button type="button" class="btn btn-primary" data-ass-service="${action}">${label}</button>`;
}

function assEditLegContent(legNo, fields) {
    return `<details><summary>Edit leg ${legNo}</summary>
        <div data-ass-leg-form>${fields}
            <button type="button" class="btn btn-light" data-ass-service="edit-leg" data-leg="${legNo}">Save correction</button>
            <span class="ass-small">Logged in the updates.${legNo === 2 ? ' A new courier or tracking number is emailed to the student.' : ''}</span>
        </div></details>`;
}

/* leg: what is filled in already */
function assPartnerFields(leg) {
    return `<div class="ass-leg-form">
        ${assLegInput('partnerName', 'Dispatch to — partner name *', leg.partnerName, 200)}
        ${assLegInput('partnerAddress', 'Partner address (Singapore)', leg.partnerAddress, 500)}
        ${assCourierContent(leg.courier)}
        ${assLegInput('trackingNo', 'Tracking no. → Singapore *', leg.trackingNo, 100)}
    </div>`;
}

function assStudentLegFields(leg) {
    return `<div class="ass-leg-form">
        ${assCourierContent(leg.courier)}
        ${assLegInput('trackingNo', 'Tracking no. → student *', leg.trackingNo, 100)}
        ${assLegInput('chargesUsd', 'Courier charges (USD)', leg.chargesUsd, 8)}
        ${assLegInput('invoiceNo', 'Invoice number', leg.invoiceNo, 100)}
    </div>`;
}

function assLegInput(name, label, value, maxLength) {
    return `<label>${label}<input type="text" name="${name}" maxlength="${maxLength}" value="${assAttribute(value)}"></label>`;
}

/* saved: the courier of a leg, a key of ASS_COURIERS or the name that was typed for "Other" */
function assCourierContent(saved) {
    var typed = saved && !ASS_COURIERS[saved] ? saved : '';
    var chosen = typed ? ASS_OTHER : saved;
    return `<label>Courier service *<select name="courier" data-ass-with-other>${Object.keys(ASS_COURIERS).map(function (code) {
        return `<option value="${code}" ${code === chosen ? 'selected' : ''}>${ASS_COURIERS[code]}</option>`;
    }).join('')}</select></label>
        ${assOtherContent('courier', assLegInput('courierOther', 'Courier service name *', typed, 100), typed)}`;
}
