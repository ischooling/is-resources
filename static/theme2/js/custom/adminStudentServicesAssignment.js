/*
 * adminStudentServicesAssignment.js
 * Logic of "Assign Admins": every change is saved at once, and the server answers with the table as it is now.
 * Markup is in adminStudentServicesAssignmentContent.js. Members may look, the Super Admin changes.
 */

var assSettings = { admins: [], canEdit: false };

function assAssignmentOnLoad() {
    $('#assSettingsOpen').off('click').on('click', assOpenSettings);
    $('#assSettings').off()
        .on('click', '[data-ass-settings]', function () {
            if ($(this).attr('data-ass-settings') === 'close') { assCloseSettings(); } else { assAssignUnassigned(); }
        })
        .on('click', 'button[data-ass-setting]', function () {
            assSaveSetting(assSettingAdminId(this), $(this).attr('data-ass-setting'), $(this).attr('aria-pressed') !== 'true');
        })
        .on('change', 'input[data-ass-setting]', function () {
            // an empty field is no number: the server says what is allowed
            assSaveSetting(assSettingAdminId(this), $(this).attr('data-ass-setting'), this.value === '' ? null : Number(this.value));
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key === 'Escape') { assCloseSettings(); }
        });
}

function assSettingAdminId(control) {
    return Number($(control).closest('tr').attr('data-id'));
}

function assOpenSettings() {
    return assLoadSettings().then(function () {
        $('#assSettings .ass-drawer').trigger('focus');
    });
}

function assLoadSettings() {
    return assPost('assignment/list').then(function (response) {
        assShowSettings(response.details);
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

function assShowSettings(settings) {
    assSettings = settings;
    // the table is drawn anew: whoever works with the keyboard stays on the same field
    var $focused = $(document.activeElement);
    var field = $focused.attr('data-ass-setting');
    var adminId = field && $focused.closest('tr').attr('data-id');
    $('#assSettings').html(assSettingsContent(settings));
    if (field) { $('#assSettings tr[data-id="' + adminId + '"] [data-ass-setting="' + field + '"]').trigger('focus'); }
}

/* closed first, then the list is read again: requests may have got an admin */
function assCloseSettings() {
    $('#assSettings').empty();
    $('#assSettingsOpen').trigger('focus');
    assLoadRequests({});
}

function assSaveSetting(adminId, field, value) {
    var admin = assSettings.admins.find(function (one) { return one.adminId === adminId; });
    var changed = { adminId: adminId, orderNo: admin.orderNo, capacity: admin.capacity, active: admin.active, onLeave: admin.onLeave };
    changed[field] = value;
    return assPost('assignment/save', changed).then(function (response) {
        assShowSettings(response.details);
        showMessageTheme2(1, response.message);
    }).catch(function (error) {
        assShowSettings(assSettings);   // back to what is saved
        showMessageTheme2(0, error.message);
    });
}

function assAssignUnassigned() {
    return assPost('assignment/assign-unassigned').then(function (response) {
        showMessageTheme2(1, assAssignedNowText(response.details));
        return assLoadSettings();
    }).catch(function (error) {
        showMessageTheme2(0, error.message);
    });
}

/* result: AssignedNowDTO */
function assAssignedNowText(result) {
    if (!result.assigned && !result.left) { return 'There is no unassigned request.'; }
    return result.assigned + ' assigned' + (result.left ? ', ' + result.left + ' still unassigned: nobody has room for them.' : '.');
}
