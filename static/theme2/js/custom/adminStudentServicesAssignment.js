/*
 * adminStudentServicesAssignment.js
 * Logic of "Assign Admins": every change is saved at once, and the server answers with the table as it is now.
 * Markup is in adminStudentServicesAssignmentContent.js. Only for a Director and the emails in the setting.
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
        .on('change', 'input[data-ass-setting]:not([data-ass-group])', function () {
            // an empty field is no number: the server says what is allowed
            assSaveSetting(assSettingAdminId(this), $(this).attr('data-ass-setting'), this.value === '' ? null : Number(this.value));
        })
        .on('change', 'input[data-ass-group]', function () {
            assSaveGroup(assSettingAdminId(this), $(this).attr('data-ass-group'), this);
        })
        .on('click', function (event) {
            var $list = $(event.target).closest('.ass-pick');
            $('#assSettings .ass-pick').not($list).prop('open', false);
            // the browser opens the list only after this click
            if ($list.length) { setTimeout(function () { $list[0].scrollIntoView({ block: 'nearest' }); }); }
        })
        .on('keydown', '.ass-drawer', function (event) {
            if (event.key !== 'Escape') { return; }
            var $open = $('#assSettings .ass-pick[open]');
            if ($open.length) { $open.prop('open', false).find('summary').trigger('focus'); } else { assCloseSettings(); }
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
    var openTypesOf = $('#assSettings .ass-pick[open]').closest('tr').attr('data-id');
    var scrolled = $('#assSettings .ass-drawer').scrollTop();
    $('#assSettings').html(assSettingsContent(settings));
    $('#assSettings .ass-drawer').scrollTop(scrolled);
    // several types are ticked one after the other
    if (openTypesOf) { $('#assSettings tr[data-id="' + openTypesOf + '"] .ass-pick').prop('open', true); }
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
    return assSaveSettings('assignment/save', changed);
}

/* input: the tick or the limit of one request type. An empty limit is none: only the total counts. */
function assSaveGroup(adminId, code, input) {
    var admin = assSettings.admins.find(function (one) { return one.adminId === adminId; });
    var group = admin.groups.find(function (one) { return one.code === code; });
    var changed = { adminId: adminId, group: code, ticked: group.ticked, limit: group.limit };
    if (input.type === 'checkbox') {
        changed.ticked = input.checked;
    } else if (input.validity.badInput) {
        changed.limit = -1;   // letters: the server says what is allowed
    } else {
        changed.limit = input.value === '' ? null : Number(input.value);
    }
    return assSaveSettings('assignment/save-group', changed);
}

function assSaveSettings(path, changed) {
    return assPost(path, changed).then(function (response) {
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
    return result.assigned + ' assigned' + (result.left ? ', ' + result.left + ' still unassigned: nobody who takes their type has room.' : '.');
}
