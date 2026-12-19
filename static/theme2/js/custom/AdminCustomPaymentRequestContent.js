/* ============================================================================================
   Admin — Custom Payment Requests (the teacher "Custom payment plan" requests)

   Entry point: renderAdminCustomPaymentRequests()   (page link "custom-payment-request")
   Endpoints (POST, standard payload envelope): custom-payment-request-data / -review / -approve / -reject.
   Tabs Pending | Approved | Rejected; Review dialog with a Request tab (plan + fee schedule + teacher note) and an
   Email content tab (the email the teacher will get). Approve creates the student's advance payment plan; Reject needs a note.
   ============================================================================================ */

var CPR = { tab: 'P', request: 0, current: null };

function renderAdminCustomPaymentRequests() {
  CPR.tab = 'P';
  $('#cpr-modal').remove();
  $('body').removeClass('modal-open').css({ overflow: '', paddingRight: '' });
  $('#dashboardContentInHTML').html(
    '<div class="app-page-title mb-3 py-2"><div class="page-title-wrapper"><div class="page-title-heading">'
    + '<div class="page-title-icon"><i class="fa fa-file-text-o text-primary"></i></div><div>Custom Payment Requests</div></div></div></div>'
    + '<div class="main-card mb-3 card"><div class="card-body">'
    + '<ul class="nav nav-tabs mb-3" id="cprTabs" role="tablist"></ul>'
    + '<div id="cprList" aria-live="polite"></div></div></div>');
  cprLoad();
}

function cprEsc(value) {
  return $('<div>').text(value == null ? '' : value).html().replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function cprPayload(extra) {
  return Object.assign({ userId: USER_ID, schoolId: SCHOOL_ID, schoolUUID: SCHOOL_UUID, moduleId: MODULE_ID }, extra || {});
}

function cprWhen(value) {
  return value ? String(value).slice(0, 16) : '';
}

function cprMoney(value) {
  var n = parseFloat(value);
  return isNaN(n) ? '' : n.toFixed(2);
}

var CPR_TABS = [['P', 'Pending'], ['A', 'Approved'], ['R', 'Rejected']];

function cprLoad() {
  var seq = ++CPR.request;
  $('#cprList').html('<p class="text-muted">Loading requests…</p>');
  getDashboardDataBasedUrlAndPayload(false, true, 'custom-payment-request-data', cprPayload({ status: CPR.tab })).then(function (res) {
    if (seq !== CPR.request || !res) {
      return;
    }
    var counts = res.counts || {};
    $('#cprTabs').html(CPR_TABS.map(function (t) {
      return '<li class="nav-item"><a class="nav-link' + (t[0] === CPR.tab ? ' active' : '') + '" href="javascript:void(0)" data-cpr-tab="' + t[0] + '">'
        + t[1] + ' <span class="badge badge-pill badge-secondary">' + (counts[t[0]] || 0) + '</span></a></li>';
    }).join(''));
    $('#cprTabs [data-cpr-tab]').off('click').on('click', function () {
      CPR.tab = $(this).attr('data-cpr-tab');
      cprLoad();
    });
    cprRender(res.data || []);
  });
}

function cprRender(rows) {
  if (!rows.length) {
    $('#cprList').html('<p class="text-muted mb-0">No requests here.</p>');
    return;
  }
  var decided = CPR.tab !== 'P';
  var html = '<div class="table-responsive"><table class="table table-bordered table-striped font-13"><thead><tr class="bg-primary text-white">'
    + '<th>Request</th><th>Student</th><th>Teacher</th><th>Plan</th><th class="text-right">Final payable</th><th>Requested</th>'
    + (decided ? '<th>Decided</th>' : '') + '<th>Action</th></tr></thead><tbody>';
  rows.forEach(function (r) {
    html += '<tr><td>' + cprEsc(r.requestNo) + '</td><td>' + cprEsc(r.studentName) + '<br><small class="text-muted">' + cprEsc(r.gradeName) + '</small></td>'
      + '<td>' + cprEsc(r.teacherName) + '</td><td>' + cprEsc(String(r.planType || '').replace(/_/g, ' ').toLowerCase()) + '</td>'
      + '<td class="text-right">' + cprEsc(cprMoney(r.finalPayable)) + '</td><td>' + cprEsc(cprWhen(r.createdAt)) + '</td>'
      + (decided ? '<td>' + cprEsc(cprWhen(r.decidedAt)) + '<br><small class="text-muted">' + cprEsc(r.decidedByName) + '</small></td>' : '')
      + '<td><button type="button" class="btn btn-primary btn-sm" data-cpr-review="' + r.id + '">' + (decided ? 'View' : 'Review') + '</button></td></tr>';
  });
  $('#cprList').html(html + '</tbody></table></div>');
  $('#cprList [data-cpr-review]').off('click').on('click', function () {
    cprReview(parseInt($(this).attr('data-cpr-review'), 10));
  });
}

function cprFeeRows(plan) {
  var fee = plan.saveAdvanceFee || {};
  var lines = [['Learning program', fee.learningProgram], ['Fee plan', fee.paymentMode], ['Course fee', cprMoney(fee.courseFee)],
    ['Transaction charges', cprMoney(fee.transactionCharge)], ['Transaction charge reason', fee.transactionChargeReason],
    ['Progression discount', cprMoney(fee.progressionDiscount)], ['Plan discount', cprMoney(fee.planDiscount)], ['Discount reason', fee.discountReason],
    ['Additional discount', cprMoney(fee.additionalDiscount)], ['Already paid', cprMoney(fee.alreadyPaid)], ['Payable before additional discount', cprMoney(fee.payableFee)]];
  var partial = plan.saveAdvanceFeePartial;
  if (partial) {
    lines.push(['Installments', partial.noOfInstallment], ['Period (months)', partial.durationWithin], ['Gap (days)', partial.gapBetweenTwoIntstallment],
      ['Additional discount applies to', partial.discountApplicableFor === 'D' ? 'All remaining installments' : 'Installment ' + partial.discountApplicableFor]);
  }
  return lines.map(function (l) {
    return '<tr><th class="w-50 font-weight-normal text-muted">' + cprEsc(l[0]) + '</th><td>' + cprEsc(l[1] == null ? '' : l[1]) + '</td></tr>';
  }).join('');
}

function cprSchedule(plan) {
  var rows = (plan.schedulePayments || []).map(function (s, i) {
    return '<tr><td>' + (i + 1) + '</td><td>' + cprEsc(s.schedulePayDate) + '</td><td>' + cprEsc(s.paymentTitle) + '</td><td class="text-right">' + cprEsc(cprMoney(s.payAmount)) + '</td></tr>';
  }).join('');
  return '<table class="table table-sm table-bordered font-13 mb-0"><thead><tr><th>#</th><th>Schedule date</th><th>Payment title</th><th class="text-right">Paying now</th></tr></thead><tbody>'
    + rows + '<tr class="font-weight-bold"><td colspan="3" class="text-right">Final payable fee</td><td class="text-right">' + cprEsc(cprMoney(plan.finalPayable)) + '</td></tr></tbody></table>';
}

function cprMailBox(title, mail) {
  var values = mail.values || {};
  var rows = Object.keys(values).map(function (k) {
    return '<tr><th class="w-25 font-weight-normal text-muted">' + cprEsc(k.replace(/_/g, ' ').toLowerCase()) + '</th><td>' + cprEsc(values[k]) + '</td></tr>';
  }).join('');
  return '<h6 class="mt-3">' + cprEsc(title) + '</h6><p class="mb-1 font-13"><strong>To:</strong> ' + cprEsc(mail.to) + '<br><strong>Subject:</strong> ' + cprEsc(mail.subject)
    + '</p><table class="table table-sm table-bordered font-13">' + rows + '</table>';
}

function cprReview(id) {
  getDashboardDataBasedUrlAndPayload(false, true, 'custom-payment-request-review', cprPayload({ id: id })).then(function (res) {
    if (!res || !res.request) {
      return;
    }
    var r = res.request;
    CPR.current = r;
    var plan = r.plan || {};
    var pending = r.status === 'P';
    $('#cpr-modal').remove();
    $('body').append(
      '<div class="modal fade" id="cpr-modal" tabindex="-1" role="dialog" aria-labelledby="cprTitle"><div class="modal-dialog modal-lg" role="document"><div class="modal-content">'
      + '<div class="modal-header bg-primary text-white py-2"><h5 class="modal-title" id="cprTitle">' + cprEsc(r.requestNo) + ' · ' + cprEsc(r.studentName) + '</h5>'
      + '<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>'
      + '<div class="modal-body"><ul class="nav nav-tabs mb-3"><li class="nav-item"><a class="nav-link active" data-toggle="tab" href="#cprTabRequest">Request</a></li>'
      + '<li class="nav-item"><a class="nav-link" data-toggle="tab" href="#cprTabEmail">Email content</a></li></ul>'
      + '<div class="tab-content"><div class="tab-pane active" id="cprTabRequest">'
      + '<p class="font-13 mb-2"><strong>Teacher:</strong> ' + cprEsc(r.teacherName) + ' · <strong>Requested:</strong> ' + cprEsc(cprWhen(r.createdAt))
      + ' · <strong>Grade:</strong> ' + cprEsc(r.gradeName) + '</p>'
      + '<table class="table table-sm table-bordered font-13">' + cprFeeRows(plan) + '</table>'
      + '<h6>Fee schedule</h6>' + cprSchedule(plan)
      + '<h6 class="mt-3">Note from the teacher</h6><p class="font-13">' + (cprEsc(r.teacherNote) || '<span class="text-muted">—</span>') + '</p>'
      + (pending ? '' : '<h6>Decision note</h6><p class="font-13">' + (cprEsc(r.decisionNote) || '<span class="text-muted">—</span>') + '</p>')
      + '</div><div class="tab-pane" id="cprTabEmail"><p class="font-13 text-muted mb-0">The teacher is emailed when you decide. Your decision note replaces the note line.</p>'
      + cprMailBox('If approved', (r.email || {}).approve || {}) + cprMailBox('If rejected', (r.email || {}).reject || {}) + '</div></div>'
      + (pending ? '<div class="form-group mt-3"><label for="cprNote">Decision note <small class="text-muted">(required to reject)</small></label>'
        + '<textarea id="cprNote" class="form-control" rows="2" maxlength="2000"></textarea></div>' : '')
      + '</div><div class="modal-footer py-2">'
      + (pending ? '<button type="button" class="btn btn-danger" id="cprReject">Reject</button><button type="button" class="btn btn-success" id="cprApprove">Approve</button>' : '')
      + '<button type="button" class="btn btn-secondary" data-dismiss="modal">Close</button></div></div></div></div>');
    $('#cprApprove').on('click', function () {
      showConfirmTheme2('Approve ' + r.requestNo + '? This creates the payment plan for ' + r.studentName + ' and emails the teacher.', function () { cprDecide('approve', r.id); });
    });
    $('#cprReject').on('click', function () {
      if (!$.trim($('#cprNote').val())) {
        showMessageTheme2(0, 'Add a decision note for the teacher.', '', true);
        return;
      }
      showConfirmTheme2('Reject ' + r.requestNo + '? The teacher is emailed and the student\'s payment links unlock.', function () { cprDecide('reject', r.id); });
    });
    $('#cpr-modal').modal('show');
  });
}

function cprDecide(kind, id) {
  $('#cprApprove, #cprReject').prop('disabled', true);
  getDashboardDataBasedUrlAndPayload(true, true, 'custom-payment-request-' + kind, cprPayload({ id: id, note: $('#cprNote').val() || '' })).then(function (res) {
    if (res) {
      showMessageTheme2(1, res.message || 'Done.', '', false);
      $('#cpr-modal').modal('hide');
      cprLoad();
    } else {
      $('#cprApprove, #cprReject').prop('disabled', false);
    }
  }).catch(function () {
    $('#cprApprove, #cprReject').prop('disabled', false);
  });
}
