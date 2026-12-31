/*
 * adminStudentServicesAssignmentContent.js
 * Markup of "Assign Admins": the settings of the auto-assignment. Logic lives in adminStudentServicesAssignment.js.
 */

/* settings: AssignmentSettingsDTO */
function assSettingsContent(settings) {
    return `<div class="ass-drawer-back" data-ass-settings="close"></div>
        <div class="ass-drawer ass-settings" role="dialog" aria-modal="true" aria-labelledby="assSettingsTitle" tabindex="-1">
            <div class="ass-drawer-head">
                <h2 id="assSettingsTitle">🏛️ Assign Admins</h2>
                <div class="ass-drawer-side">
                    ${settings.canEdit ? '<button type="button" class="btn btn-primary" data-ass-settings="assign-now">Assign unassigned now</button>' : ''}
                    <button type="button" class="ass-drawer-close" data-ass-settings="close" aria-label="Close">✕</button>
                </div>
            </div>
            <p class="ass-small my-2">Requests auto-assign <b>one by one (round-robin)</b> within the lowest active <b>Order</b> group, to admins who are Active, not on leave, <b>with the request type selected</b>, and under their total and the limit of that type (empty = no limit). Inactive / on-leave admins get nothing new; their open requests stay until moved. Only the Super Admin sees unassigned requests.${settings.canEdit ? '' : ' <b>Only the Super Admin can change these settings.</b>'}</p>
            <p class="ass-small my-2">Listed here: admins with the Role Representive <b>Student Service</b> (user form), whose role may work on this page.</p>
            ${settings.admins.length ? assSettingsTableContent(settings) : '<div class="ass-empty">No admin here yet. Open an admin’s user form and choose “Student Service” in Role Representive.</div>'}
        </div>`;
}

function assSettingsTableContent(settings) {
    return `<div class="ass-table-wrap"><table>
        <thead><tr><th>S. No.</th><th>Admin Name</th><th>Order</th><th>Total Request Assign</th><th>Request Types</th><th>Active/ Inactive</th><th>Assign/ Total</th><th>On Leave</th></tr></thead>
        <tbody>${settings.admins.map(function (admin, index) { return assSettingsRowContent(admin, index + 1, settings.canEdit); }).join('')}</tbody>
    </table></div>`;
}

function assSettingsRowContent(admin, rowNo, canEdit) {
    return `<tr data-id="${admin.adminId}">
        <td>${rowNo}</td>
        <td class="ass-settings-name"><b>${assEscape(admin.name)}</b><div class="ass-small">${assJoin([admin.department, admin.location])}</div></td>
        <td>${assSettingNumberContent('orderNo', 'Order of ' + admin.name, admin.orderNo, 1, 9, canEdit && admin.active)}</td>
        <td>${assSettingNumberContent('capacity', 'Total requests of ' + admin.name, admin.capacity, 0, '', canEdit && admin.active)}</td>
        <td class="ass-types">${assSettingTypesContent(admin, canEdit && admin.active)}</td>
        <td>${assSettingToggleContent('active', admin.name + ' is active', admin.active, canEdit)}</td>
        <td><b class="${admin.taken >= admin.capacity ? 'ass-full' : 'ass-room'}">${admin.taken}/${admin.capacity}</b></td>
        <td>${assSettingToggleContent('onLeave', admin.name + ' is on leave', admin.onLeave, canEdit)}</td>
    </tr>`;
}

/* a dropdown with a tick for every request type, and below it the selected ones with their limit */
function assSettingTypesContent(admin, enabled) {
    var selected = admin.groups.filter(function (group) { return group.ticked; });
    return `<details class="ass-pick">
            <summary aria-label="${assAttribute('Request types of ' + admin.name)}">${selected.length ? selected.length + ' selected' : 'Select request types'}</summary>
            <div class="ass-pick-list">${admin.groups.map(function (group) {
                return `<label><input type="checkbox" data-ass-group="${group.code}" data-ass-setting="ticked-${group.code}" ${group.ticked ? 'checked' : ''} ${enabled ? '' : 'disabled'}> ${assEscape(group.label)}</label>`;
            }).join('')}</div>
        </details>
        ${selected.map(function (group) { return assSettingGroupContent(admin, group, enabled); }).join('')}`;
}

/* one selected request type of an admin: its own limit and how many they hold. group: AssignmentGroupDTO */
function assSettingGroupContent(admin, group, enabled) {
    var hasLimit = group.limit !== null;
    return `<div class="ass-type">
        <span>${assEscape(group.label)}</span>
        <input type="number" data-ass-group="${group.code}" data-ass-setting="limit-${group.code}" aria-label="${assAttribute('Limit of ' + group.label + ' for ' + admin.name)}" min="0" placeholder="No limit" value="${hasLimit ? group.limit : ''}" ${enabled ? '' : 'disabled'}>
        <b title="Open requests of this type now" class="${hasLimit && group.taken >= group.limit ? 'ass-full' : 'ass-room'}">${group.taken}${hasLimit ? '/' + group.limit : ''}</b>
    </div>`;
}

function assSettingNumberContent(field, label, value, min, max, enabled) {
    return `<input type="number" data-ass-setting="${field}" aria-label="${assAttribute(label)}" min="${min}" max="${max}" value="${value}" ${enabled ? '' : 'disabled'}>`;
}

function assSettingToggleContent(field, label, on, enabled) {
    return `<button type="button" class="ass-toggle ${field === 'onLeave' ? 'ass-leave' : ''}" data-ass-setting="${field}" aria-label="${assAttribute(label)}" aria-pressed="${on}" ${enabled ? '' : 'disabled'}>${on ? 'YES' : 'NO'}</button>`;
}
