/**
 * Add Extra Classes (Manage Enrollments > the row's Action menu). An admin adds a Custom Plan (extra classes)
 * for a student by hand, after taking the money outside the site. The server does every check again on save.
 *
 * - The server adds the menu item (ExtraClassesUtil.menuLink) only for admins in the SETTINGS list and only for
 *   an ongoing enrolment whose courses have not ended.
 * - The popup shows the student's name with the grade, and lists the courses that can get classes (one
 *   "All courses" row for Elementary and SSP). Per course: a pack of the grade (10 / 30 / 50 ...) or
 *   "Custom number" (any whole number from 1).
 * - The note "can't be deleted once added" stays next to Save (user, 21 Dec 2026); Save saves at once.
 *   Save stays disabled until at least one course is chosen and every "Custom number" box has a number.
 * - Below: the plans added here (given / booked / left, who added them and when). "Inactivate" shows only when
 *   the server allows it (hidden switch), for a plan with no class booked.
 *
 * Loaded by pageConfig.js on the "manage-session" page.
 */

var EXTRA_CLASSES = { studentStandardId: 0, data: null, saving: false };

// Step 1: open the popup for one enrolment.
function openExtraClassesPopup(studentStandardId) {
	EXTRA_CLASSES.studentStandardId = studentStandardId;
	extraClassesCall('details', { studentStandardId: studentStandardId }, function (res) {
		EXTRA_CLASSES.data = res;
		EXTRA_CLASSES.saving = false;
		$('#extraClassesModal').remove();
		$('body').append(extraClassesModalContent(res));
		$('#extraClassesModal').modal({ backdrop: 'static', keyboard: false });
	});
	return false;
}

// One call to the server; onSuccess runs only when the answer's status is "success".
function extraClassesCall(action, data, onSuccess, onFail) {
	$.ajax({
		type: 'POST',
		url: CONTEXT_PATH + SCHOOL_UUID + '/dashboard/extra-classes/' + action + '/' + UNIQUEUUID,
		data: data,
		dataType: 'json',
		success: function (res) {
			if (res && res.status === 'success') {
				onSuccess(res);
			} else {
				showMessageTheme2(0, (res && res.message) ? res.message : 'Something went wrong. Please try again.');
				if (onFail) { onFail(); }
			}
		},
		error: function () {
			showMessageTheme2(0, 'Something went wrong. Please try again.');
			if (onFail) { onFail(); }
		}
	});
}

function extraClassesModalContent(data) {
	var courseRows = (data.courses || []).map(function (course) {
		return `<tr class="extra-classes-course" data-subject-id="${course.subjectId}" data-course="${extraClassesEscape(course.name)}">
				<td class="align-middle">${extraClassesEscape(course.name)}</td>
				<td class="align-middle text-nowrap">${extraClassesEscape(course.endDate)}</td>
				<td class="align-middle">
					<div class="d-flex align-items-center">
						<select class="form-control form-control-sm extra-classes-pack" style="width: 160px;" onchange="extraClassesPackChanged(this);">
							${extraClassesPackOptions(data.packs || [])}
						</select>
						<input type="text" inputmode="numeric" class="form-control form-control-sm ml-2 extra-classes-number" style="width: 100px; display: none;"
							placeholder="Classes" oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 6); extraClassesUpdateSave();">
					</div>
				</td>
			</tr>`;
	}).join('');
	var grade = data.gradeName ? ` <span class="font-weight-normal text-muted">(${extraClassesEscape(data.gradeName)})</span>` : ``;
	return `<div class="modal fade fade-scale" id="extraClassesModal" tabindex="-1" aria-hidden="true">
			<div class="modal-dialog modal-dialog-centered modal-lg" role="document">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary">
						<h5 class="modal-title text-white">Add Extra Classes</h5>
						<button type="button" class="close" aria-label="Close" onclick="closeExtraClassesPopup();">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body">
						<div class="mb-3">
							<div class="font-weight-bold" style="font-size: 15px;">${extraClassesEscape(data.studentName)}${grade}</div>
							<div class="small text-muted">
								${data.rollNo ? `Student ID: ${extraClassesEscape(data.rollNo)} &nbsp;|&nbsp; ` : ``}Extra classes can be booked until ${extraClassesEscape(data.endDate)}
							</div>
						</div>
						<div class="font-weight-semi-bold mb-2">Add classes</div>
						<div class="table-responsive" style="float: none;">
							<table class="table table-bordered table-sm mb-0" style="font-size: 13px;">
								<thead class="thead-light">
									<tr>
										<th>Course</th>
										<th style="width: 140px;">Course ends on</th>
										<th style="width: 290px;">Extra classes</th>
									</tr>
								</thead>
								<tbody>${courseRows}</tbody>
							</table>
						</div>
						<div class="font-weight-semi-bold mt-4 mb-2">Extra classes added by admins</div>
						<div id="extraClassesPlans">${extraClassesPlansContent(data.plans || [])}</div>
					</div>
					<div class="modal-footer justify-content-between align-items-center">
						<div class="small text-danger pr-3" style="max-width: 70%;">
							<i class="fa fa-info-circle"></i>&nbsp;${extraClassesEscape(data.warning)}
						</div>
						<button type="button" id="extraClassesSaveBtn" class="btn btn-success" disabled onclick="saveExtraClasses();">Save</button>
					</div>
				</div>
			</div>
		</div>`;
}

// The classes dropdown of a course: nothing, the grade's packs, then a typed number.
function extraClassesPackOptions(packs) {
	var options = '<option value="">Select</option>';
	packs.forEach(function (pack) {
		options += `<option value="${pack.planId}" data-classes="${pack.classes}">${pack.classes} classes</option>`;
	});
	return options + '<option value="custom">Custom number</option>';
}

function extraClassesPackChanged(select) {
	var $number = $(select).closest('td').find('.extra-classes-number');
	if ($(select).val() === 'custom') {
		$number.show().focus();
	} else {
		$number.hide().val('');
	}
	extraClassesUpdateSave();
}

// Save is on only when something is chosen and every "Custom number" box has a number (and nothing is saving).
function extraClassesUpdateSave() {
	$('#extraClassesSaveBtn').prop('disabled', EXTRA_CLASSES.saving || !!extraClassesChosen().problem);
}

function extraClassesPlansContent(plans) {
	if (!plans.length) {
		return '<div class="text-muted small">No extra classes were added by admins yet.</div>';
	}
	var showAction = plans.some(function (plan) { return plan.canInactivate; });
	var rows = plans.map(function (plan) {
		var status = plan.active ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-secondary">Inactive</span>';
		var action = !showAction ? '' : `<td>${plan.canInactivate
			? `<span class="extra-classes-inactivate" data-plan-id="${plan.id}">
					<a href="javascript:void(0);" class="text-danger" onclick="askExtraClassesInactivate(${plan.id});">Inactivate</a>
				</span>`
			: ''}</td>`;
		return `<tr>
				<td>${extraClassesEscape(plan.course)}</td>
				<td class="text-center">${plan.given}</td>
				<td class="text-center">${plan.booked}</td>
				<td class="text-center">${plan.left}</td>
				<td>${extraClassesEscape(plan.addedBy || 'unknown')}</td>
				<td class="text-nowrap">${extraClassesEscape(plan.addedOn)}</td>
				<td>${status}</td>
				${action}
			</tr>`;
	}).join('');
	return `<div class="table-responsive" style="float: none;">
			<table class="table table-bordered table-sm mb-0" style="font-size: 13px;">
				<thead class="thead-light">
					<tr>
						<th>Course</th>
						<th class="text-center">Given</th>
						<th class="text-center">Booked</th>
						<th class="text-center">Left</th>
						<th>Added by</th>
						<th>Added on</th>
						<th>Status</th>
						${showAction ? '<th></th>' : ''}
					</tr>
				</thead>
				<tbody>${rows}</tbody>
			</table>
		</div>`;
}

// The chosen classes: [{subjectId, planId, classes}], or a message when something is missing.
function extraClassesChosen() {
	var items = [];
	var problem = '';
	$('#extraClassesModal .extra-classes-course').each(function () {
		var $row = $(this);
		var value = $row.find('.extra-classes-pack').val();
		if (!value) { return; }
		if (value === 'custom') {
			var typed = $.trim($row.find('.extra-classes-number').val());
			if (!/^\d+$/.test(typed) || parseInt(typed, 10) < 1) {
				problem = problem || ('Enter the number of classes (1 or more) for ' + $row.attr('data-course') + '.');
				return;
			}
			items.push({ subjectId: $row.data('subject-id'), planId: 0, classes: parseInt(typed, 10) });
		} else {
			items.push({ subjectId: $row.data('subject-id'), planId: parseInt(value, 10), classes: $row.find('.extra-classes-pack option:selected').data('classes') });
		}
	});
	if (!problem && !items.length) {
		problem = 'Choose the classes for at least one course.';
	}
	return { items: items, problem: problem };
}

// Step 2: save. The button is disabled at once so a double click can't add the classes twice.
function saveExtraClasses() {
	if (EXTRA_CLASSES.saving) { return; }
	var chosen = extraClassesChosen();
	if (chosen.problem) {
		showMessageTheme2(0, chosen.problem);
		return;
	}
	EXTRA_CLASSES.saving = true;
	$('#extraClassesSaveBtn').prop('disabled', true);
	var done = function () {
		EXTRA_CLASSES.saving = false;
		extraClassesUpdateSave();
	};
	extraClassesCall('save', { studentStandardId: EXTRA_CLASSES.studentStandardId, items: JSON.stringify(chosen.items) }, function (res) {
		$('#extraClassesModal .extra-classes-pack').val('');
		$('#extraClassesModal .extra-classes-number').hide().val('');
		done();
		EXTRA_CLASSES.data.plans = res.plans || [];
		$('#extraClassesPlans').html(extraClassesPlansContent(EXTRA_CLASSES.data.plans));
		showMessageTheme2(1, res.message);
	}, done);
}

// Inactivate (only offered when the server allows it): ask in the row itself, then save.
function askExtraClassesInactivate(planId) {
	$('.extra-classes-inactivate[data-plan-id="' + planId + '"]').html(
		`<span class="small">Sure?</span>
		<a href="javascript:void(0);" class="text-danger ml-1" onclick="inactivateExtraClasses(${planId});">Yes</a>
		<a href="javascript:void(0);" class="ml-1" onclick="$('#extraClassesPlans').html(extraClassesPlansContent(EXTRA_CLASSES.data.plans || []));">No</a>`);
}

function inactivateExtraClasses(planId) {
	extraClassesCall('inactivate', { bookSessionId: planId }, function (res) {
		EXTRA_CLASSES.data.plans = res.plans || [];
		$('#extraClassesPlans').html(extraClassesPlansContent(EXTRA_CLASSES.data.plans));
		showMessageTheme2(1, res.message);
	});
}

function closeExtraClassesPopup() {
	$('#extraClassesModal').modal('hide');
	window.setTimeout(function () { $('#extraClassesModal').remove(); }, 1000);
}

function extraClassesEscape(text) {
	return String(text == null ? '' : text)
		.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
