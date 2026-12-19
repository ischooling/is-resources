/**
 * Demo user switch on Manage User, Student tab. Only a student can be a demo user.
 *
 * - The row's Action menu has "Make Demo User" (for a school user) or "Make School User" (for a demo user).
 *   The server builds that item (DemoUserUtil.menuLink).
 * - Only the emails in the SETTINGS key PERMISSION_DEMO_USER get the item; the server checks it again on save.
 * - A demo student gets a "Demo" badge after the name. The list draws the badge for every row, hidden for a
 *   school user, so a switch can show or hide it without reloading the list.
 *
 * Loaded by pageConfig.js on the "manage-user-list" page.
 */

// The "Demo" badge after a user's name (hidden for a school user).
function demoUserBadge(userId, isDemo) {
	return '<span class="badge badge-warning ml-1 demo-user-badge" data-demo-user-id="' + userId + '"'
		+ (isDemo ? '' : ' style="display:none;"') + '>Demo</span>';
}

// Step 1: ask first. el is the clicked menu item; its data-demo says what the user is now.
function askDemoUserChange(el) {
	var userId = $(el).attr('data-demo-user-id');
	var makeDemo = $(el).attr('data-demo') !== 'Y';
	var message = makeDemo
		? 'Make this student a demo user? They will see the dummy dashboard and a demo LMS account from their next login. Do not do this for a real student.'
		: 'Make this student a normal school user again? They will be counted in reports again from their next login.';
	showWarningMessage(message, "changeDemoUserStatus('" + userId + "','" + (makeDemo ? 'Y' : 'N') + "')");
	return false;
}

// Step 2: save (demo 'Y' = demo user, 'N' = school user), then update this user's menu items and badges.
function changeDemoUserStatus(userId, demo) {
	$.ajax({
		type: 'POST',
		url: CONTEXT_PATH + SCHOOL_UUID + '/dashboard/demo-user-status/' + UNIQUEUUID,
		data: { userId: userId, demo: demo },
		dataType: 'json',
		success: function (res) {
			if (res && res.status === 'success') {
				showDemoUserState(userId, res.demo === 'Y');
				showMessageTheme2(1, res.message);
			} else {
				showMessageTheme2(0, (res && res.message) ? res.message : 'Could not save. Please try again.');
			}
		},
		error: function () {
			showMessageTheme2(0, 'Could not save. Please try again.');
		}
	});
}

// Shows the user's new state everywhere on the page: the menu item's text and the Demo badge.
function showDemoUserState(userId, isDemo) {
	var $links = $('.demo-user-link[data-demo-user-id="' + userId + '"]');
	$links.attr('data-demo', isDemo ? 'Y' : 'N');
	$links.find('span').text(isDemo ? 'Make School User' : 'Make Demo User');
	$('.demo-user-badge[data-demo-user-id="' + userId + '"]').toggle(isDemo);
}
