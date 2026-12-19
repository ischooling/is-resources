// The picker screen has no sidebar content to show, so collapse the space
// that `.closed-sidebar.fixed-sidebar .app-main__outer` normally reserves for
// the icon rail (new-theme-style.css), and hide the sidebar-toggle hamburger
// in the header since there's nothing left for it to toggle.
function hideParentChildPickerChrome(){
    $('.app-sidebar').hide();
    $('.app-header .close-sidebar-btn').hide();
    $('.app-main__outer').css('padding-left', '0');
}

function restoreParentDashboardChrome(){
    $('.app-sidebar').show();
    $('.app-header .close-sidebar-btn').show();
    $('.app-main__outer').css('padding-left', '');
}

async function renderParentDashboardContent(){
    // Show the right skeleton shape up front — a child already selected this
    // session means we're about to land straight on their dashboard, not the
    // picker, so don't flash the card-grid skeleton first.
    var alreadySelectedIdForSkeleton = (typeof ACTIVE_STUDENT_ID !== "undefined" && ACTIVE_STUDENT_ID) ? ACTIVE_STUDENT_ID : null;
    if(alreadySelectedIdForSkeleton){
        restoreParentDashboardChrome();
        $('#dashboardContentInHTML').html(getParentChildDashboardSkeleton());
    }else{
        hideParentChildPickerChrome();
        $('#dashboardContentInHTML').html(getParentDashboardPageSkeleton());
    }
    var payload = {userId:USER_ID}
    var ajaxReqDetails = {
        method: "POST",
        url: APP_BASE_URL + SCHOOL_UUID + "/dashboard/parent/get-students-by-parent",
        body: payload,
        global: true,
        showMessage: false,
        onFaildResolved: true,
        onSuccessResolved: true
    }
    var getStudentList = await dummyGetParentStudentList(ajaxReqDetails);
    if(!commonProfileDTO){
        commonProfileDTO = await getUserShortProfile(USER_ID);
    }
    STUDENT_LIST = getStudentList;
    // console.log(getStudentList);
    var students = (STUDENT_LIST && STUDENT_LIST.studentBasicDetails) || [];
    if(students.length === 0){
        $('#dashboardContentInHTML').html(getParentDashboardContent(getStudentList,'getStudentDetailsByStudentID'));
        return;
    }
    $('#dashboardContentInHTML').html(getParentDashboardContent(getStudentList,'getStudentDetailsByStudentID'));
    // A child already picked this session (either earlier via this same flow,
    // or restored below) stays picked — re-opening the Parent Dashboard module
    // from the sidebar must not bounce the parent back to the picker; only
    // "Select Another Child" should do that.
    var alreadySelectedId = (typeof ACTIVE_STUDENT_ID !== "undefined" && ACTIVE_STUDENT_ID) ? ACTIVE_STUDENT_ID : null;
    // Nothing picked yet: land on the "which dashboard would you like to
    // open" picker first — even for a single-child account, so the flow is
    // consistent — unless a specific child was deep-linked in via the demo
    // panel's ?demoStudentName= param.
    var isDemoStudentDeepLink = /[?&]demoStudentName=/.test(window.location.search || "");
    if(!alreadySelectedId && !isDemoStudentDeepLink){
        renderParentChildSelectionScreen();
        return;
    }
    await openParentChildDashboard(alreadySelectedId || students[0].userId);
    // A child was already picked (no picker, so no contact check here): the pop-up still waits for any other pop-up.
    startTeacherAnnouncementPopup();
}

// Important teacher announcements pop-up "1 of N" (65_2_0, teacherAnnouncementPopup.js). Its two files are loaded
// here the first time: the parent dashboard is first drawn by the JSP (DashboardRightSideContent.jsp), not through
// pageConfig.js. It shows once per page load and waits while another pop-up is open.
async function startTeacherAnnouncementPopup(){
    try{
        if(typeof tapStart !== 'function' && typeof loadScript === 'function'){
            await loadScript([{ role: "", fileName: ["teacherAnnouncementPopupContent.js", "teacherAnnouncementPopup.js"] }]);
        }
        if(typeof tapStart === 'function'){
            tapStart();
        }
    }catch(e){
        console.error('startTeacherAnnouncementPopup', e);
    }
}

function renderParentChildSelectionScreen(){
    hideParentChildPickerChrome();
    $('#dashboardContentInHTML').html(getParentChildSelectionContent(STUDENT_LIST));
    // Contact check first; the app-install popup follows once it is closed (or has nothing to show), then the
    // important teacher announcements (they wait until the app-install popup is closed).
    if(typeof initAppInstallNotification === 'function'){
        if(typeof contactCheckThen === 'function'){
            contactCheckThen(function(){ initAppInstallNotification(); startTeacherAnnouncementPopup(); });
        }else{
            initAppInstallNotification();
            startTeacherAnnouncementPopup();
        }
    }
}

async function openParentChildDashboard(studentUserId){
    if(!studentUserId){
        return;
    }
    restoreParentDashboardChrome();
    $('#dashboardContentInHTML').html(getParentDashboardContent(STUDENT_LIST,'getStudentDetailsByStudentID'));
    await getStudentDetailsByStudentID(studentUserId);
    parentDashbaordOnLoadEvent();
}

function getParentChildSelectionContent(studentList){
    var students = (studentList && studentList.studentBasicDetails) || [];
    var parentFirstName = (typeof USER_FULL_NAME !== "undefined" && USER_FULL_NAME) ? getStudentFirstfName(USER_FULL_NAME) : "";
    var addAnotherChildSetting = getSettingsByTypeAndKey('CONFIGURATION', 'ADD_ANOTHER_CHILD_BTN', false);
    var showAddAnotherChildButton = String(getSettingMetaValue(addAnotherChildSetting) || '').trim().toLowerCase() === 'true';
    var html =
    `<div class="parent-child-selection text-center py-4">
        <h4 class="text-dark font-weight-bold mb-1">Hi ${parentFirstName ? parentFirstName : 'there'}, which dashboard would you like to open?</h4>
        <p class="text-gray mb-3">You have <b>${students.length}</b> ${students.length === 1 ? 'child' : 'children'} linked to this account. Pick one to continue.</p>
        <div class="form-row justify-content-center">`;

    $.each(students, function(i, v){
        var studentName = v.studentName || v.fullName || v.userFullName || "";
        var hasProfilePic = v.profilePic != null && v.profilePic != undefined && $.trim(v.profilePic) != "";
        html +=
        `<div class="col-xl-3 col-lg-4 col-md-6 col-12 mb-3">
            <div class="card rounded-10 h-100 cursor" onclick="openParentChildDashboard('${v.userId}')">
                <!-- Mobile (<768px): compact, image left / name+grade+link right. A fixed-width inner
                     wrapper is centered in the card (instead of centering the row itself) so the avatar
                     lands at the same x position on every card regardless of how long each name/grade is. -->
                <div class="card-body d-flex d-md-none p-2">
                    <div class="d-flex align-items-center" style="width:100%;max-width:260px;">
                        <div class="avatar-icon-wrapper mr-2 flex-shrink-0" style="width:40px;height:40px;">
                            <div class="avatar-icon rounded-circle d-flex align-items-center justify-content-center ${hasProfilePic ? '' : 'bg-light-primary'}" style="width:40px;height:40px;">
                                ${hasProfilePic ? `<img src="${v.profilePic}" alt="Profile Image">` : `<span class="font-weight-bold text-primary font-12">${getUserInitialsCommon(studentName, '?')}</span>`}
                            </div>
                        </div>
                        <div class="text-left" style="min-width:0;flex:1;">
                            <h6 class="text-dark font-weight-bold mb-0 text-break" style="line-height:1.3;">${studentName}</h6>
                            ${v.standardName ? `<div class="text-gray font-11 mb-1 text-truncate"><i class="fa fa-graduation-cap mr-1 text-primary"></i>${v.standardName}</div>` : ''}
                            <a href="javascript:void(0)" class="text-primary font-weight-semi-bold font-11" onclick="event.stopPropagation(); openParentChildDashboard('${v.userId}')">View Dashboard</a>
                        </div>
                    </div>
                </div>
                <!-- Tablet/desktop (>=768px): centered, avatar above name -->
                <div class="card-body text-center d-none d-md-block">
                    <div class="avatar-icon-wrapper avatar-icon-xl mx-auto mb-2">
                        <div class="avatar-icon rounded-circle d-flex align-items-center justify-content-center ${hasProfilePic ? '' : 'bg-light-primary'}">
                            ${hasProfilePic ? `<img src="${v.profilePic}" alt="Profile Image">` : `<span class="font-weight-bold text-primary font-20">${getUserInitialsCommon(studentName, '?')}</span>`}
                        </div>
                    </div>
                    <h5 class="text-dark font-weight-bold mb-1">${studentName}</h5>
                    ${v.standardName ? `<div class="text-gray mb-2"><i class="fa fa-graduation-cap mr-1 text-primary"></i>${v.standardName}</div>` : ''}
                    <a href="javascript:void(0)" class="text-primary font-weight-semi-bold" onclick="event.stopPropagation(); openParentChildDashboard('${v.userId}')">View Dashboard</a>
                </div>
            </div>
        </div>`;
    });

    html += `</div>${showAddAnotherChildButton ? `<div class="mt-2 mb-2">${getAddChildButtonHtml('Add Another Child')}</div>` : ''}</div>`;
    return html;
}

function getParentDashboardContent(studentList, funName){
    var html=
    `<div class="main-card mb-3 pr-4 parent-dashboard">
        ${getParentDashboardSelectedChildHeader()+getStudentDetailsByIDWrapper()+getAnnouncementAndNewsContent()+getMobileBottomControlViewContent()}
    </div>`;

    return html;
}

function getParentDashboardSelectedChildHeader(){
    return `<div class="parent-tab-slider-wrapper">
        <span id="currentTimeForUser" class="d-none"></span>
        <div class="d-flex justify-content-end">
            ${getSelectAnotherChildButtonHtml()}
        </div>
    </div>`;
}

function getParentChildDashboardSkeleton(){
    return `<div class="main-card mb-3 pr-4 parent-dashboard">
        ${getParentDashboardSelectedChildHeader()}
        <div class="form-row">
            <div class="col-xl-8 col-lg-8 col-md-12 col-sm-12 col-12">
                ${getParentPerformanceOverviewSkeletonCard()}
            </div>
            <div class="col-xl-4 col-lg-4 col-md-12 col-sm-12 col-12">
                <div class="row">
                    <div class="col-xl-12 col-lg-12 col-md-6 col-sm-12 col-12 mt-3 mt-lg-0">
                        <div class="card rounded-10">
                            <div class="card-header rounded-top-left-10 rounded-top-right-10">
                                <div class="">
                                    <h4 class="text-dark font-weight-semi-bold font-20 text-transform-none m-0">Upcoming ${ACTIVITIES_WITH_CLASS?'Classes & ':''}Activities</h4>
                                </div>
                            </div>
                            <div class="card-body py-3 overflow-y-auto" style="max-height:250px">
                                ${getParentRightCardSkeletonRows(4)}
                            </div>
                        </div>
                    </div>
                    <div class="col-xl-12 col-lg-12 col-md-6 col-sm-12 col-12 mt-3">
                        <div class="card rounded-10">
                            <div class="card-header rounded-top-left-10 rounded-top-right-10">
                                <div class="">
                                    <h4 class="text-dark font-weight-semi-bold font-20 text-transform-none m-0">Due & Upcoming Payment</h4>
                                </div>
                            </div>
                            <div class="card-body py-3 overflow-y-auto" style="max-height:250px">
                                ${getParentRightCardSkeletonRows(3)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>`;
}

function getParentDashboardPageSkeleton(){
    var html=
    `<div class="parent-child-selection text-center py-4">
        <div class="skeleton mx-auto mb-2" style="height:26px;max-width:380px;"></div>
        <div class="skeleton mx-auto mb-3" style="height:16px;max-width:300px;"></div>
        <div class="skeleton mx-auto mb-4" style="height:34px;width:200px;border-radius:20px;"></div>
        <div class="form-row justify-content-center">`;

    for(var i = 0; i < 4; i++){
        html +=
        `<div class="col-xl-3 col-lg-4 col-md-6 col-12 mb-3">
            <div class="card rounded-10 h-100">
                <div class="card-body d-flex d-md-none align-items-center justify-content-center p-2">
                    <div class="skeleton mr-2 flex-shrink-0" style="width:40px;height:40px;border-radius:50%;"></div>
                    <div>
                        <div class="skeleton mb-1" style="height:13px;width:110px;"></div>
                        <div class="skeleton mb-1" style="height:10px;width:75px;"></div>
                        <div class="skeleton" style="height:10px;width:65px;"></div>
                    </div>
                </div>
                <div class="card-body text-center d-none d-md-block">
                    <div class="skeleton mx-auto mb-2" style="width:64px;height:64px;border-radius:50%;"></div>
                    <div class="skeleton mx-auto mb-2" style="height:16px;max-width:140px;"></div>
                    <div class="skeleton mx-auto mb-2" style="height:12px;max-width:90px;"></div>
                    <div class="skeleton mx-auto" style="height:12px;max-width:80px;"></div>
                </div>
            </div>
        </div>`;
    }

    html += `</div></div>`;
    return html;
}

// Every other parent module (Class Schedule, Fee Details, Attendance, ...)
// used to show a clickable strip of every child's tab here, letting the
// parent silently switch the active child mid-report. That switching now
// only happens through "Select Another Child" on the Parent Dashboard, so
// this is a read-only label of whichever child is currently selected
// (ACTIVE_STUDENT_ID) — no tabs, nothing to click.
function getStudentTabSliderContent(data, clickFunctionName, showAddChildBtn){
    STUDENT_LIST = data;
    var students = data.studentBasicDetails || [];
    var activeStudent = students.find(function(s){ return String(s.userId) === String(ACTIVE_STUDENT_ID); }) || students[0];
    var studentName = activeStudent ? (activeStudent.studentName || activeStudent.fullName || activeStudent.userFullName || "") : "";

    var html =
    `<div class="parent-tab-slider-wrapper">
        <span id="currentTimeForUser" class="d-none"></span>
        <div class="d-flex align-items-center">`;

    if(activeStudent){
        html +=
        `<div class="nav-link p-1 pr-3 bg-white gap-5 d-flex align-items-center active-student" style="padding-left:30px !important">
            <img src="${activeStudent.profilePic}" class="circle" style="width:25px;height:25px">
            <span>${studentName}${activeStudent.standardName ? ` <span class="font-12">. ${activeStudent.standardName}</span>` : ''}</span>
        </div>`;
    }

    html += `</div></div>`;

    return html;
}
function getStudentDetailsByIDWrapper(){
    var html=
    `<div class="form-row">
        <div class="col-xl-8 col-lg-8 col-md-12 col-sm-12 col-12" id="studentPerformanceDetails">
            ${getParentPerformanceOverviewSkeletonCard()}
        </div>
        <div class="col-xl-4 col-lg-4 col-md-12 col-sm-12 col-12">
            <div class="row">
                <div class="col-xl-12 col-lg-12 col-md-6 col-sm-12 col-12 mt-lg-0 mt-3 mobile-slide-up upcoming-classess-mobile-view">
                    <div class="card rounded-10">
                        <div class="card-header rounded-top-left-10 rounded-top-right-10">
                            <div class=""> 
                                <h4 class="text-dark font-weight-semi-bold font-20 text-transform-none m-0" class="upcommingClassesActivites">Upcoming ${ACTIVITIES_WITH_CLASS?'Classes & ':''}Activities</h4>
                            </div>
                        </div>
                        <div class="card-body py-3 overflow-y-auto" id="studentUpcomingClassActivityWrapper" style="max-height:250px">
                            ${getParentRightCardSkeletonRows(4)}
                        </div>
                    </div>
                </div>
                <div class="col-xl-12 col-lg-12 col-md-6 col-sm-12 col-12 mt-3 mobile-slide-up payment-mobile-view">
                    <div class="card rounded-10">
                        <div class="card-header rounded-top-left-10 rounded-top-right-10">
                            <div class=""> 
                                <h4 class="text-dark font-weight-semi-bold font-20 text-transform-none m-0">Due & Upcoming Payment</h4>
                            </div>
                        </div>
                        <div class="card-body py-3 overflow-y-auto" id="studentPaymentListingWrapper" style="max-height:250px">
                            ${getParentRightCardSkeletonRows(3)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>`;
    return html;
}

function getParentPerformanceOverviewSkeletonCard(){
    var html =
    `<div class="card rounded-10">
        <div class="card-body">
            <div class="d-flex mb-3">
                <div class="skeleton mr-2" style="width:64px;height:64px;border-radius:50%;"></div>
                <div style="flex:1">
                    <div class="skeleton mb-2" style="height:18px;max-width:220px;"></div>
                    <div class="skeleton mb-1" style="height:14px;max-width:180px;"></div>
                    <div class="skeleton" style="height:14px;max-width:200px;"></div>
                </div>
            </div>
            <div class="form-row mt-3">
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-2"><div class="skeleton" style="height:84px;border-radius:10px;"></div></div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-2"><div class="skeleton" style="height:84px;border-radius:10px;"></div></div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-2"><div class="skeleton" style="height:84px;border-radius:10px;"></div></div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-2"><div class="skeleton" style="height:84px;border-radius:10px;"></div></div>
            </div>
            <div class="mt-4 mb-3">
                <div class="skeleton" style="height:22px;max-width:220px;"></div>
            </div>
            <div class="card p-4">
                <div class="d-flex mb-2">
                    <div class="skeleton mr-2" style="width:110px;height:32px;border-radius:20px;"></div>
                    <div class="skeleton" style="width:90px;height:32px;border-radius:20px;"></div>
                </div>
                <div class="skeleton" style="height:260px;border-radius:8px;"></div>
            </div>
        </div>
    </div>`;
    return html;
}

function getParentLoaderLikeSkeleton(){
    return `<div class="row m-0">
        <div class="col-4 px-1 mb-2"><div class="skeleton" style="height:42px;"></div></div>
        <div class="col-4 px-1 mb-2"><div class="skeleton" style="height:24px;width:35%;"></div></div>
        <div class="col-4 px-1 mb-2"></div>
        <div class="col-4 px-1 mb-2"></div>
        <div class="col-4 px-1 mb-2"><div class="skeleton" style="height:42px;"></div></div>
    </div>`;
}

function getParentRightCardSkeletonRows(totalRows){
    var html = '';
    for(var i = 0; i < totalRows; i++){
        html += `<div class="mb-2">
            <div style="height:16px;" class="mb-1 skeleton"></div>
            <div style="height:12px;width:70%;" class="skeleton"></div>
        </div>`;
    }
    return html;
}

function getParentGreetingIconByMessage(welcomeMessage){
    var normalizedMessage = (welcomeMessage || "").toLowerCase();
    var timeOfDay = new Date().getHours();
    var iconPath = PATH_FOLDER_IMAGE2 + "good_morning_good_evening.svg";
    var extraClass = "";

    if(normalizedMessage.indexOf("afternoon") > -1){
        iconPath = PATH_FOLDER_IMAGE2 + "good_afternoon.svg";
    }else if(timeOfDay >= 21 && timeOfDay < 24){
        iconPath = PATH_FOLDER_IMAGE2 + "good_evening.svg";
    }else if((timeOfDay >= 0 && timeOfDay < 12) || (timeOfDay >= 16 && timeOfDay < 21)){
        extraClass = "mb-2";
    }
    return `<img src="${iconPath}" alt="Greeting Icon" class="${extraClass}" style="width:20px;height:20px;object-fit:contain;">`;
}

function getStudentPerformanceDetailsCard(data){
    var parentName = (typeof USER_FULL_NAME !== "undefined" && USER_FULL_NAME) ? USER_FULL_NAME : "Parent";
    var welcomeMessage = getWelcomeMessage();
    var showGreetingBanner = !(typeof window !== "undefined" && window.PARENT_DASHBOARD_GREETING_SHOWN_ONCE === true);
    var salutation = getSalutationByGender(GENDER) 
    var dashboardDate = dummyGetParentDashboardCurrentDate(new Date());
    var html=
    `<div class="card rounded-10 overflow-hidden"data>
        ${showGreetingBanner ? `
        <div class="js-parent-greeting-banner-wrap" style="overflow:hidden;max-height:260px;opacity:1;transform:translateY(0);margin-bottom:0;transition:max-height 0.55s ease,opacity 0.45s ease,transform 0.55s ease,margin 0.55s ease;">
            <div class="bg-primary-green-gradient text-center text-white py-3 px-2">
                <div class="d-inline-flex align-items-center px-3 py-1 rounded-pill mb-2" style="background:rgba(0,0,0,0.15);">
                    <span class="font-22 mr-1 d-inline-flex align-items-center" style="line-height:1;">${getParentGreetingIconByMessage(welcomeMessage)}</span>
                    <span class="font-weight-semi-bold font-16">${welcomeMessage}</span>
                </div>
                <h4 class="font-weight-bold m-0 text-white">${salutation} ${parentName}</h4>
                <p class="m-0 text-white">Thank you for standing strong in your child&#39;s journey.</p>
            </div>
        </div>
        ` : ""}
        <div class="card-body pt-3">
            <div class="d-flex">
                <div class="avatar-icon-wrapper mr-2 avatar-icon-xl">
                    <div class="avatar-icon">
                        <img src="${data.student.profilePic}" alt="Profile Image">
                    </div>
                </div>
                <div>
                    <h5 class="text-dark font-weight-bold mb-1">${data.student.studentName}</h5>
                    <div>
                        <span class="text-gray d-block d-md-inline">
                            <i class="fa fa-graduation-cap mr-1 text-primary"></i>${data.student.grade}
                        </span>
                        <span class="text-gray d-block d-md-inline">
                            <i class="fa fa-users mr-1 text-primary"></i>${getLearningProgramLabel(data.student.learningProgram)}
                        </span>
                         <div class="position-absolute text-gray font-12 last-active" style="right:1.25rem">
                             <span class="bg-gray d-inline-block rounded-circle" style="width:10px;height:10px;"></span>&nbsp; Last active: ${data.student.lastActive}
                         </div>
                    </div>
                </div>    
            </div>
            <div class="form-row mt-3">
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-lg-0 mb-2">
                    <div class="card rounded-10 h-100">
                        <div class="card-body py-2">
                            <a href="javascript:void(0)" class="d-inline-block text-center text-decoration-none w-100" onclick="callDashboardPageSchool(247,'parent-syllabus-assigned-teacher')">
                                <h4 class="text-secondary font-weight-bold font-26 mb-1">${data.summary.totalCourses}</h4>
                                <p class="m-0 text-secondary">Courses</p>
                            </a>
                        </div>
                    </div>
                </div>
                
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-lg-0 mb-2">
                    <div class="card rounded-10 h-100">
                        <div class="card-body py-2">
                            <a href="javascript:void(0)" class="d-inline-block text-center text-decoration-none w-100" onclick="callDashboardPageSchool(251,'parent-class-schedule')">
                                <h4 class="text-review-dark font-weight-bold font-26 mb-1">${data.summary.totalClassesThisMonth}</h4>
                                <p class="m-0 text-review-dark">No. of ${ACTIVITIES_WITH_CLASS?'Classes & ':''}Activities ${dashboardDate.toLocaleString('en-US', { month: 'long' })} ${dashboardDate.getFullYear().toString()}</p>
                            </a>
                        </div>
                    </div>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-lg-0 mb-2">
                    <div class="card rounded-10 h-100">
                        <div class="card-body py-2">
                            <a href="javascript:void(0)" class="d-inline-block text-center text-decoration-none w-100" onclick="callDashboardPageSchool(253,'parent-attendance')">
                                <h4 class="text-success font-weight-bold font-26 mb-1">${data.summary.attendancePercentThisMonth}%</h4>
                                <p class="m-0 text-success">Attendance</p>
                                <div class="text-dark d-flex align-items-center justify-content-center mt-1">`
                                    if(data.summary.attendanceDeltaFromLastMonth < 1){
                                        html+=
                                        `<span class="bg-light-danger circle mr-1 d-inline-flex justify-content-center align-items-center p-1" style="width:20px;height:20px;">    
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" class="bg-light-danger circle m-0" style="width:15px;height:15px;fill:#d92550">
                                                <path d="M384 352c-17.7 0-32 14.3-32 32s14.3 32 32 32l160 0c17.7 0 32-14.3 32-32l0-160c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 82.7-169.4-169.4c-12.5-12.5-32.8-12.5-45.3 0L192 242.7 54.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0L320 205.3 466.7 352 384 352z"/>
                                            </svg>
                                        </span>
                                        &nbsp;${data.summary.attendanceDeltaFromLastMonth}% ${dashboardDate.toLocaleString('en-US', { month: 'long' })} ${dashboardDate.getFullYear().toString()}`;
                                    }else{
                                        html+=
                                        `<span class="bg-light-success circle mr-1 d-inline-flex justify-content-center align-items-center p-1" style="width:20px;height:20px;">    
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" class="bg-light-success circle m-0" style="width:15px;height:15px;fill:#1fc747">
                                                <path d="M384 160c-17.7 0-32-14.3-32-32s14.3-32 32-32l160 0c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-82.7-169.4 169.4c-12.5 12.5-32.8 12.5-45.3 0L192 269.3 54.6 406.6c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3l160-160c12.5-12.5 32.8-12.5 45.3 0L320 306.7 466.7 160 384 160z"/>
                                            </svg>
                                        </span>
                                        &nbsp;${data.summary.attendanceDeltaFromLastMonth}% ${dashboardDate.toLocaleString('en-US', { month: 'long' })} ${dashboardDate.getFullYear().toString()}`;
                                    }
                                html+=`</div>
                            </a>
                        </div>
                    </div>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 mb-lg-0 mb-2">
                    <div class="card rounded-10 h-100">
                        <div class="card-body py-2">
                            <a href="javascript:void(0)" class="d-inline-block text-center text-decoration-none w-100" onclick="callDashboardPageSchool(254,'parent-academic-performance')">
                                <h4 class="text-primart font-weight-bold font-26 mb-1">${getGradeFromPercentage(data.summary.avgGradeThisMonth)}</h4>
                                <p class="m-0 text-primart">Performance</p>
                                <div class="text-dark d-flex align-items-center justify-content-center mt-1" id="gradeCompare">`;
                                    
                                html+=`</div>
                            </a>
                        </div>
                    </div>
                </div>
                
            </div>
            <div class="mt-4 mb-3">
                <h4 class="text-dark font-weight-semi-bold font-20 text-center text-md-left">Performance Overview</h4>
            </div>
            <div class="card p-4">
                <!-- Tabs -->
                <ul class="nav nav-pills mb-2 justify-content-center justify-content-md-start">
                    <li class="nav-item btn-group-sm">
                        <a href="#attendanceChartTab" class="nav-link btn active attendance-tab" data-toggle="tab" role="tab" aria-controls="attendanceChartTab" aria-selected="true">Attendance</a>
                    </li>
                    <li class="nav-item btn-group-sm ml-2">
                        <a href="#gradesChartTab" class="nav-link btn grade-tab" data-toggle="tab" role="tab" aria-controls="gradesChartTab" aria-selected="false">Grades</a>
                    </li>
                </ul>
                <div class="tab-content">
                    <div class="tab-pane fade show active" id="attendanceChartTab">
                        <div id="attendanceChart"></div>
                    </div>
                    <div class="tab-pane fade" id="gradesChartTab">
                        <div id="gradesChart"></div>
                    </div>
                </div>
            </div>
        </div>  
    </div> `;   
    return html;
}

function parseClassDateTime(value){
    if (value instanceof Date) {
        return isNaN(value.getTime()) ? null : value;
    }
    if (typeof value === "number") {
        var dateFromNumber = new Date(value);
        return isNaN(dateFromNumber.getTime()) ? null : dateFromNumber;
    }
    if (typeof value === "string") {
        var trimmedValue = value.trim();
        if (trimmedValue === "") {
            return null;
        }
        var parsedDate = new Date(trimmedValue);
        if (!isNaN(parsedDate.getTime())) {
            return parsedDate;
        }
        if (trimmedValue.indexOf(" ") > -1 && trimmedValue.indexOf("T") === -1) {
            parsedDate = new Date(trimmedValue.replace(" ", "T"));
            if (!isNaN(parsedDate.getTime())) {
                return parsedDate;
            }
        }
    }
    return null;
}

function formatClassTime(dateValue){
    if (!dateValue) {
        return "--";
    }
    return dateValue.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });
}

function getStudentUpcomingClassActivityListing(data){
    var html=``;
    if(data && Array.isArray(data.details.schedule) && data.details.schedule.length > 0){
        var activeStudentTimezone = STUDENT_LIST?.studentBasicDetails?.find(s => s.userId == ACTIVE_STUDENT_ID) ?.studentTimezone || moment.tz.guess();
        $.each(data.details.schedule, function(i,v){
            var startDate = convertDatetimeWithFormat(v.start, v.timezone, activeStudentTimezone, DATE_UTC+'T'+TIME_UTC);
            var endDate = convertDatetimeWithFormat(v.end, v.timezone, activeStudentTimezone, DATE_UTC+'T'+TIME_UTC)
            startDate = parseClassDateTime(startDate);
            endDate = parseClassDateTime(endDate);
            var startDateForBadge = startDate ? startDate.toISOString() : "";
            var endDateForBadge = endDate ? endDate.toISOString() : "";
            var classStatusForBadge = v.classStatus ? String(v.classStatus).replace(/"/g, '&quot;') : "";
            html+=
            `<div class="card rounded-10 mb-2 class-card" data-start="${startDateForBadge}" data-end="${endDateForBadge}" data-class-status="${classStatusForBadge}">
                <a href="javascript:void(0)" class="card-body p-2" onclick="callDashboardPageSchool(251,'parent-class-schedule')">
                    <div class="widget-content p-0">
                        <div class="widget-content-wrapper">
                            <div class="widget-content-left mr-2">
                                <div class="widget-content-left">
                                    <img width="40" height="40" class="rounded-5" src="${v.icon != null && v.icon != undefined && v.icon != ""? v.icon : ''}" alt="" style="object-fit: cover;">
                                </div>
                            </div>
                            <div class="widget-content-left flex2">
                                <div class="widget-heading font-weight-semi-bold text-dark">${v.courseName}</div>
                                <div class="d-flex">
                                    <div class="widget-subheading opacity-6 text-dark">${convertDatetimeWithFormat(v.start, v.timezone, activeStudentTimezone, DISPLAY_TIME_FORMATTER)} to ${convertDatetimeWithFormat(v.end, v.timezone, activeStudentTimezone, DISPLAY_TIME_FORMATTER)}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </a>
            </div>`;
        });
        var card = $("#studentUpcomingClassActivityWrapper").closest(".card");
        card.find(".card-footer").remove();
        if(data && Array.isArray(data.details.schedule) && data.details.schedule.length > 0){
            card.append(`
                <div class="card-footer rounded-bottom-left-10 rounded-bottom-right-10">
                    <a href="javascript:void(0)" class="text-primary ml-auto font-weight-semi-bold" onclick="callDashboardPageSchool(251,'parent-class-schedule')">
                        View All <i class="fa fa-arrow-right ml-1"></i>
                    </a>
                </div>
            `);
        }
    }else{
        html+=`<div class="full font-14 font-weight-semi-bold text-dark text-center">No classes or activities today</div>`
    }
    
    
    return html;
}



// attendance page content //

function getStudentPaymentListing(data) {
    var feebadgeCount=0;
    var html = "";
    var today = new Date();
    today.setHours(0, 0, 0, 0);

    var cardFooterFlag = true;

    // ✅ Check if all payments are SUCCESS
    var allSuccessFlag = data.length > 0 &&  data.every(item => item.status === "SUCCESS");

    if (data.length > 0) {

        $.each(data, function (i, v) {

            // ✅ Only show cards for SCHEDULED payments
            if (v.status === "SCHEDULED" && v.scheduledPayDate) {

                var scheduledDate = new Date(v.scheduledPayDate);
                scheduledDate.setHours(0, 0, 0, 0);
                feebadgeCount++;
                var badgeHtml = "";

                if (scheduledDate <= today) {
                    badgeHtml = `
                        <div class="badge-pill bg-light-danger text-danger ml-auto font-12 font-weight-semi-bold">
                            <span class="badge badge-dot badge-dot-lg badge-danger blink mr-1"></span>Due
                        </div>`;
                } else {
                    badgeHtml = `
                        <div class="badge-pill bg-light-warning text-dark ml-auto font-12 font-weight-semi-bold">
                            <span class="badge badge-dot badge-dot-lg badge-warning mr-1"></span>Upcoming
                        </div>`;
                }
                
                html += `
                <div class="card rounded-10 mb-2">
                    <a href="javascript:void(0)" class="card-body p-2">
                        <div class="widget-content p-0">
                            <div class="widget-content-wrapper">
                                <div class="widget-content-left mr-2">
                                    <i class="doller-icon d-inline-block" style="width:30px;height:30px"></i>
                                </div>
                                <div class="widget-content-left flex2">
                                    <div class="widget-heading font-weight-semi-bold text-dark">
                                        ${v.paymentName}
                                    </div>
                                    <div class="d-flex">
                                        <div class="widget-subheading opacity-6 text-dark">
                                            ${v.scheduledPayDate}
                                        </div>
                                        ${badgeHtml}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </a>
                </div>`;
            }
        });

        // ✅ Show Ribbon ONLY if all payments SUCCESS
        if (allSuccessFlag) {
            cardFooterFlag = false;

            html = `
                <div class="mb-2">
                    <div class="full text-center">
                        <img src="${PATH_FOLDER_IMAGE2}badge_ribbon.png" 
                             alt="Payment" style="width:50px;"/>
                    </div>
                    <div class="text-dark opacity-8 text-center font-16">
                        Your punctual payments reflect your strong commitment 
                        to your child’s education. Thank you for your continued trust and support.
                    </div>
                </div>`;
        }

        var card = $("#studentPaymentListingWrapper").closest(".card");
        card.find(".card-footer").remove();

        if (data && data.length > 0 && cardFooterFlag && !allSuccessFlag) {
            card.append(`
                <div class="card-footer rounded-bottom-left-10 rounded-bottom-right-10">
                    <a href="javascript:void(0)" class="text-primary ml-auto font-weight-semi-bold"
                       onclick="callDashboardPageSchool(104,'parent-fee-details');">
                        View All <i class="fa fa-arrow-right ml-1"></i>
                    </a>
                </div>
            `);
        }
    }

    if (html === "") {
        html = `<div class="text-center font-weight-semi-bold font-14 text-dark">
                    No upcoming or due payments
                </div>`;
    }
    $(".feeBadge").text(feebadgeCount);
    return html;
}


function getMobileBottomControlViewContent(){
    var html=
    `<div class="mobileBottomNav justify-content-around">
        <a href="javascript:void(0)" class="position-relative" onclick="slideUp(\'upcoming-classess-mobile-view\')">
            <img src="${PATH_FOLDER_IMAGE2}Icon/sidebar/Examination_Schedule_icon.png" style="width:30px"/>
            <span class="counts-badge badge badge-pill badge-danger ml-0 mr-2 upcomingClasessBadge" id="">0</span>
        </a>
        <a href="javascript:void(0)" class="position-relative" onclick="slideUp(\'payment-mobile-view\')">
            <img src="${PATH_FOLDER_IMAGE2}Icon/sidebar/Fee_Details.webp" style="width:30px"/>
            <span class="counts-badge badge badge-pill badge-danger ml-0 mr-2 feeBadge" id="">0</span>
        </a>
        <a href="javascript:void(0)" class="position-relative" onclick="openRightSideBar('announcement_side_wrapper')">
            <img src="${PATH_FOLDER_IMAGE2}announcements_Icon.png" style="width:30px"/>
            <span class="counts-badge badge badge-pill badge-danger ml-0 mr-2 announcementBadge">0</span>
        </a>
        <a href="javascript:void(0)" class="position-relative" onclick="openRightSideBar('schoolDiary_side_wrapper')">
            <img src="${PATH_FOLDER_IMAGE2}diary.png" style="width:30px"/>
            <span class="counts-badge badge badge-pill badge-danger ml-0 mr-2 schoolDiaryBadge">0</span>
        </a>`;
        if(CHAT_URL != "") {
                // Through the portal: it mints a one-time sign-in code for the chat (ChatSsoController).
                const chatUrl = `${BASE_URL}${CONTEXT_PATH}${SCHOOL_UUID}/chat-sso/sign-in/${UNIQUEUUID}`;
                html += `<a href="${chatUrl}" type="button" target="_blank" class="position-relative">
                            <img src="${PATH_FOLDER_IMAGE2}Icon/sidebar/Wati.png" style="width:30px"/>
                        </a>`;
            }
        
    html+=`</div>`;
    return html;
}
