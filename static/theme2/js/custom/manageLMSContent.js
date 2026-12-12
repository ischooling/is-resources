
var LMS_ROLE_MODULE='';
var LMS_LEARNING_PROGRAM_OPTIONS = '';
var LMS_SEARCH_ARGS = null;

// "Students by Learning Platform" cards under the filter form. Cards come from the same
// learning-program options as #learningProgram (per-school mapping); counts follow the filters.
var LMS_PLATFORM_CLS = {
	ONE_TO_ONE: 'one-to-one', BATCH: 'group', SCHOLARSHIP: 'self-study',
	SSP: 'self-study-plus', ONE_TO_ONE_FLEX: 'flexy', DUAL_DIPLOMA: 'dual-diploma'
};

function lmsPlatformSectionHtml(optionsHtml) {
	var cards = '';
	var re = /<option\s+value="([^"]*)"[^>]*>([^<]*)<\/option>/g;
	var m;
	while ((m = re.exec(optionsHtml || '')) !== null) {
		if (!m[1]) { continue; }
		cards += '<div class="mu-platform-card mu-platform-card-' + (LMS_PLATFORM_CLS[m[1]] || 'default') + '" data-enroll-type="' + m[1] + '" onclick="lmsSelectPlatformCard(this)">'
			+ '<div class="mu-platform-card-icon"><i class="fa fa-user"></i></div>'
			+ '<div>'
				+ '<div class="mu-platform-card-count" id="lmsPlatformCount-' + m[1] + '">0</div>'
				+ '<div class="mu-platform-card-label">' + m[2] + '</div>'
			+ '</div>'
		+ '</div>';
	}
	return '<div class="mu-platform-section mt-3" id="lmsPlatformSection" style="display:none;">'
		+ '<div class="mu-platform-section-head">'
			+ '<h6 class="mu-platform-title">Students by Learning Platform</h6>'
			+ '<div class="mu-platform-total">Total<span class="mu-platform-total-count" id="lmsPlatformTotalCount">0</span></div>'
		+ '</div>'
		+ '<div class="mu-platform-cards" id="lmsPlatformCards">' + cards + '</div>'
	+ '</div>';
}

// Clicking a card filters the list to that learning program; clicking it again clears it.
function lmsSelectPlatformCard(cardEl) {
	var wasActive = cardEl.classList.contains('active');
	$('#lmsPlatformCards .mu-platform-card').removeClass('active');
	if (!wasActive) {
		cardEl.classList.add('active');
	}
	$('#lmsStudentFilter #learningProgram').val(wasActive ? '' : cardEl.getAttribute('data-enroll-type')).trigger('change');
	if (LMS_SEARCH_ARGS) {
		advanceLMSUSerSearchPost('lmsStudentFilter', LMS_SEARCH_ARGS.moduleId, LMS_SEARCH_ARGS.userId, LMS_SEARCH_ARGS.role);
	}
}
function getLMSClassroomHeader(role){
	var html=''
	if(role!='TEACHER'){
		html='<th>S.No.</th>'
			+'<th>LMS Platform/Learning Program</th>'
			+'<th>Student Details</th>'
			+'<th>Parent Details</th>'
			+'<th>SMS/LMS Profile Status</th>'
			+'<th>Student Academic Year Start Date</th>'
			+'<th>Action</th>';
	}else{
		html='<th>S.No.</th>'
			+'<th>Student Name</th>'
			+'<th>Course Name/Grade</th>'
			+'<th>Student Timezone</th>'
			+'<th>Teacher Timezone</th>'
			+'<th>Link Generation Status</th>'
			+'<th>Join Class</th>'
			+'<th>Update Class Status</th>'
			+'<th>Class Status</th>'
			+'<th>Action</th>';
	}
	return '<thead class="bg-primary text-white"><tr>'+html+'</tr></thead><tbody></tbody>';
}

function getManageLMSUserTableBody(result, userId, role){

	var html='';
	$.each(result, function(k, v) {
		action='';
		html+=
			'<tr id="lmsUserTr'+v.studentId+'">'
				+'<td>'+v.sno+'</td>'
				+'<td>'
					+'LMS Platform: '+v.courseProviderName+'<br/>'
					+'Learning Program: '+v.registrationType+'<br/>'
					+'Enrollment Type: '+v.enrollementType+'<br/>'
				+'</td>'
				+'<td>'
					+'Student Id: '+v.studentStringId+'<br/>'
					+'Name: '+v.name+'<br/>'
					+'User Name: '+v.lmsUserName+'<br/>'
					+'Grade: '+v.gradeName+'<br/>'
					+(isEmailSearchFilterAllowed() ? 'Email: '+(v.email || '')+'<br/>' : '')
				+'</td>'
				+'<td>'
					+'Name: '+v.parentName+'<br/>'
					+'Email: '+v.parentEmail+'<br/>'
					+'Contact No: '+v.parentContact+'<br/>'
					+'Preferred Communication: '+v.communication+'<br/>'
				+'</td>'
				+'<td>'+v.userProfileStatus+'</td>'
				+'<td>'+v.semesterStartDate+'</td>'
		html+=	'<td>'+v.action+'</td>'
			'</tr>';
	});
	return html;
}

function getManageLMSFilter(roleAndModule, schoolId, userId, role){
	LMS_ROLE_MODULE=roleAndModule;
	LMS_SEARCH_ARGS = { moduleId: roleAndModule.moduleId, userId: userId, role: role };
	LMS_LEARNING_PROGRAM_OPTIONS = getLearningProgramContent(schoolId);
	if($('#manageLMSFilterSelect2Css').length < 1){
		$('head').append('<style id="manageLMSFilterSelect2Css">#lmsStudentFilter .custom-field .select2-container .select2-selection--single .select2-selection__rendered{line-height:40px !important;}</style>');
	}
	var emailFilterField = isEmailSearchFilterAllowed()
		? '<div class="col-md-3 col-sm-6 col-xs-12">'
			+'<div class="input-group position-relative form-group custom-field">'
				+'<input type="text" name="studentEmailSearch" id="studentEmailSearch" class="form-control" value="" maxlength="100" placeholder=" ">'
				+'<label for="studentEmailSearch">Email ID</label>'
			+'</div>'
		+'</div>'
		: '';
	var html=
	'<div class="filter-wrapper">'
		+'<div class="full">'
			+'<button class="btn btn-sm btn-primary float-right show-filter" onClick="toggleFilter(\'lmsStudentFilter\')"><i class="fa fa-filter"></i>&nbsp;Filter</button>'
		+'</div>'
		
		+'<form name="lmsStudentFilter" id="lmsStudentFilter" class="custom-field-scope" action="javascript:void(0)">'
			+'<div class="filter-fields d-flex flex-wrap custom-field-scope">'
				html+='<div class="col-md-3 col-sm-3 col-xs-12">'
						+'<div class="input-group position-relative form-group custom-field">'
							+'<select name="activeSession" id="activeSession" class="form-control"></select>'
							+'<label for="activeSession">Academic Year</label>'
						+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-6 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<input type="text" name="academicYearStartDate" id="academicYearStartDate" class="form-control filterDates" value="" maxlength="10" readonly onkeydown="return false" placeholder=" " />'
						+'<label for="academicYearStartDate">Start Date</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-6 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<input type="text" name="academicYearEndDate" id="academicYearEndDate" class="form-control filterDates" value="" maxlength="10" readonly onkeydown="return false" placeholder=" " />'
						+'<label for="academicYearEndDate">End Date</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="learningProgram" id="learningProgram" class="form-control">'
							+'<option value="">Select Learning Program</option>'
							+LMS_LEARNING_PROGRAM_OPTIONS
						+'</select>'
						+'<label for="learningProgram">Select Learning Program</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="standardId" id="standardId" multiple="multiple" class="form-control">'
							+'<option value="" disabled>Select Grade*</option>'
							+getStandardContent(schoolId,true, false)
						+'</select>'
						+'<label for="standardId">Grade</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="courseProviderId" id="courseProviderId" class="form-control">'
							+getLmsPlatformContent(schoolId)
						+'</select>'
						+'<label for="courseProviderId">Select LMS Platform</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-6 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<input type="text" name="studentId" id="studentId" class="form-control" value="" maxlength="100" placeholder=" ">'
						+'<label for="studentId">Student Id</label>'
					+'</div>'
				+'</div>'
				+emailFilterField
				+'<div class="col-md-3 col-sm-6 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<input type="text" name="studentName" id="studentName" class="form-control" value="" maxlength="100" onkeydown="return M.isChars(event);" placeholder=" ">'
						+'<label for="studentName">Student Name</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="academicYearStatus" id="academicYearStatus" class="form-control">'
							+'<option value="">Select Academic Year Selected Status</option>'
							+'<option value="Y">Yes</option>'
							+'<option value="N">No</option>'
						+'</select>'
						+'<label for="academicYearStatus">Academic Year Selected</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="lmsStatus" id="lmsStatus" class="form-control">'
							+'<option value="">Select LMS Status</option>'
							+'<option value="1">Active</option>'
							+'<option value="0">Inactive</option>'
						+'</select>'
						+'<label for="lmsStatus">LMS Status</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12" style="display:'+(role=='TEACHER'?'none':'block')+';">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="profileStatus" id="profileStatus" class="form-control">'
							+'<option value="">Select Profile Status</option>'
							+'<option value="0">Completed</option>'
							+'<option value="1">Withdrawn</option>'
						+'</select>'
						+'<label for="profileStatus">Profile Status</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="parentDetailsAdded" id="parentDetailsAdded" class="form-control">'
							+'<option value="">Select</option>'
							+'<option value="N">None or Partially Added (One or two details missing)</option>'
							//+'<option value="P">Partially Added</option>'
							+'<option value="A">All added</option>'
						+'</select>'
						+'<label for="parentDetailsAdded">Parent Details added?</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="enrollmentType" id="enrollmentType" class="form-control">'
							+'<option value="">Select</option>'
							+'<option value="N">New</option>'
							+'<option value="R">Re-Enrollment</option>'
						+'</select>'
						+'<label for="enrollmentType">Enrollment Type</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
						+'<div class="input-group position-relative form-group custom-field">'
							+'<select name="ongoingStudents" id="ongoingStudents" class="form-control">'
								+'<option value="">Select Ongoing Students Status</option>'	
								+'<option value="Y">Yes</option>'
								+'<option value="N">No</option>'
							+'</select>'
							+'<label for="ongoingStudents">Ongoing Students</label>'
						+'</div>'
					+'</div>'
				+'<div class="col-md-3 col-sm-3 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<select name="sortBy" id="sortBy" class="form-control">'
							+'<option value="DESC">Descending</option>'
							+'<option value="ASC">Ascending</option>'
						+'</select>'
						+'<label for="sortBy">Sort By</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-3 col-sm-6 col-xs-12">'
					+'<div class="input-group position-relative form-group custom-field">'
						+'<input type="text" name="pageSize" id="pageSize" class="form-control" value="25" placeholder=" "/>'
						+'<label for="pageSize">Page Size</label>'
					+'</div>'
				+'</div>'
				+'<div class="col-md-12 col-sm-12 col-xs-12 mt-2 text-right">'
					+'<button class="btn btn-danger  mr-2" onclick="advanceLMSUserSearchReset(\'lmsStudentFilter\')"><i class="fa fa-undo"></i>&nbsp;Reset</button>'
					+'<button class="btn btn-success  mr-2" onclick="advanceLMSUSerSearchPost(\'lmsStudentFilter\',\''+roleAndModule.moduleId+'\','+userId+',\''+role+'\');"><i class="fa fa-search"></i>&nbsp;Search</button>'
				+'</div>'
			+'</div>'
		+'</form>'
	+'</div>';
	
	return html;
}


function getManageLmsUserContent(title, roleAndModule, schoolId, userId, role){
	
	var html=
	`<div class="app-page-title mb-3 py-2">
		<div class="page-title-wrapper">
			<div class="page-title-heading">
				<div class="page-title-icon"> <i class="fa fa-user-plus text-primary"> </i> </div>
				<div>${title}</div>
			</div>
		</div>
	</div>`;
		
	html+='<div class="main-card mt-3 mb-3 card body-tabs-shadow">'
		+'<div class="card-body">'
			+'<div class="row">'
				+'<div class="col-lg-12 col-md-12 col-sm-12 col-xs-12">';

			html+='</div>'
			+'</div>'
			+'<div class="full">'
				+getManageLMSFilter(roleAndModule,schoolId,userId,role)
			+'</div>'
			// +'<div id="sqooraTeacherPendingDiv" class="mt-3"></div>' // SQOORA waiting-for-teacher list: hidden for now
			+lmsPlatformSectionHtml(LMS_LEARNING_PROGRAM_OPTIONS)
			+'<div class="tab-content mt-4">'
				+'<div id="manageLMSUserContentDiv" style="width:100%;display:inline-block"></div>'
				+'<div id="viewStudentLmsContent"></div>'
				+'<div id="studentAssighnTeacherSupportContent"></div>'
			+'</div>'
		+'</div>'
	+'</div>';

	if(typeof refreshCustomFieldState === 'function'){
		setTimeout(function(){
			refreshCustomFieldState($("#lmsStudentFilter"));
		}, 0);
	}
	// setTimeout(loadSqooraTeacherPending, 0); // SQOORA waiting-for-teacher list: hidden for now (no call)

	return html;
}

// SQOORA: courses waiting for a teacher (no default teacher; graded work opens once one is assigned).
// Shown only when there are any; Assign Teacher opens the usual assign modal for the student.
function loadSqooraTeacherPending() {
	var box = $('#sqooraTeacherPendingDiv');
	if (!box.length) { return; }
	$.ajax({
		type: 'GET',
		url: CONTEXT_PATH + UNIQUEUUID + '/dashboard/sqoora-teacher-pending',
		dataType: 'json',
		cache: false,
		success: function (res) {
			if (!res || !res.success || !res.rows || !res.rows.length) { box.html(''); return; }
			var esc = function (v) { return $('<div/>').text(v == null ? '' : String(v)).html(); };
			var rows = '';
			$.each(res.rows, function (i, r) {
				var late = r.daysWaiting >= res.alertDays;
				rows += '<tr>'
					+ '<td>' + esc(r.studentName) + '<br/><span class="text-muted">' + esc(r.email) + '</span></td>'
					+ '<td>' + esc(r.grade) + '</td>'
					+ '<td>' + esc(r.program) + '</td>'
					+ '<td>' + esc(r.course) + '</td>'
					+ '<td' + (late ? ' class="text-danger font-weight-bold"' : '') + '>' + esc(r.daysWaiting) + (late ? ' (late)' : '') + '</td>'
					+ '<td><a href="javascript:void(0);" class="btn btn-sm btn-primary" onclick="return callAssignStudentTeacher(\'formId\',\''
					+ esc(r.studentId) + '\',\'true\',\'true\',\'true\',\'' + esc(r.standardId) + '\');">Assign Teacher</a></td>'
					+ '</tr>';
			});
			box.html('<div class="card"><div class="card-body">'
				+ '<h6 class="mb-1"><i class="fa fa-clock-o text-warning"></i>&nbsp;SQOORA: waiting for a teacher (' + res.rows.length + ')</h6>'
				+ '<p class="text-muted font-12 mb-2">These students can read and practise. Their graded work opens once a teacher is assigned. '
				+ 'Red: waiting ' + esc(res.alertDays) + ' day(s) or more.</p>'
				+ '<div class="table-responsive"><table class="table table-bordered table-striped font-12" style="width:100%">'
				+ '<thead><tr><th>Student</th><th>Grade</th><th>Program</th><th>Course</th><th>Waiting (days)</th><th>Action</th></tr></thead>'
				+ '<tbody>' + rows + '</tbody></table></div></div></div>');
		},
		error: function () { box.html(''); }
	});
}

function manageLMSUserTable(tableId, role){
	html='<table id="'+tableId+'" class="table table-bordered table-striped border-radius-table font-12 responsive nowrap" style="width:100%;">'
		+getLMSClassroomHeader(role)
	+'</table><br/>';
	return html;
}

function getViewLmsCredaintial(data){
	var studentlmsList= data.studentlmsList;
	var html=
		`<div class="modal fade" id="studentViewLmsEntryModel" role="dialog">
			<div class="modal-dialog modal-xl">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary text-white">
						<h5 class="modal-title ">Manage LMS Content : ${data.userName} </h5>
						<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					 <div id="studentViewEditLMSData"></div>
						<div class="col-lg-12" >
							<p class="full">
								<a id="lmsContentSave" href="javascript:void(0);"  class="btn btn-primary blue-bg pull-right" style="display:none;" onclick="saveUserEditedLmsContent('studentLmsContentForm','SAVE')">Save</a>`;
								if(data.lmsRole == 'TEACHER' || (data.lmsRole != 'STUDENT' && data.lmsRole != 'PARENT')){
									html+=
									`<a id="lmsContentAddNewUser" href="javascript:void(0);"  class="btn btn-primary blue-bg pull-right mt-3" style="display:block;"  onclick="return callForLMSContent('${data.userId}','ADDNEW','0','0')">Add New</a>
									<a id="lmsContentAdd" href="javascript:void(0);"  class="btn btn-primary blue-bg pull-right" style="display:none;" onclick="saveUserEditedLmsContent('studentLmsContentForm','ADD')">Confirm & Add </a>`
								}
							html+=`</p>
						</div>
						<br />
						<div class="col-md-12">
							<div style="full">
								<table class="table table-bordered table-striped border-radius-table font-12 responsive nowrap" id="studentLmsContent" style="width:100%">
									<thead class="bg-primary text-white">
										<tr>
										<th class="text-center">S.No</th>
										<th>LMS Platform</th>
										<th>LMS User Name/LMS User Id ${data.sessionUserRole == 'DIRECTOR'?'<br/>LMS Password':''}</th>
										<th>Created Date</th>
										<th>Mail Sent Status</th>
										<th>Action</th>
									</tr>
								</thead>
								<tbody>`;
								var si=1	
								for (let s = 0; s < studentlmsList.length; s++) {
									const lms = studentlmsList[s];
									html+=`<tr>
										<td style="text-align: center;">${si++}</td>
										<td>${lms.courseProviderName}</td>
										<td>${lms.lmsUserName}/<span class="${lms.lmsId}">${lms.lmsUsrId}</span>${data.lmsPasswordShowPermission ==true?'<br/>'+ lms.password :''}</td>
										<td>${lms.lmsCreatedDate}</td>
										<td>`;
										if(lms.emailSentStatus == 0){
											html+=`No`;
										}else{
											html+=`Yes`;
										}
										html+=`</td>
										<td>
											<div class="btn-group">
												<button type='button' id='lms-button' class='btn btn-primary btn-sm  dropdown-toggle' data-toggle='dropdown' aria-haspopup='true' aria-expanded='false' data-toggle='tooltip' title='Action'><i class='fa fa-ellipsis-v'></i></button>
												<div class='dropdown-menu'>`;
													if(ROLE_MODULE.updated=='Y'){
														if(lms.lmsStatus == 1){
															html+=
															`<a href="javascript:void(0);" class="dropdown-item"  onclick="return callForLMSContent('${lms.userId}','EDIT','${lms.courseProviderId}','${lms.lmsId}')">
																<i class="fa fa-edit"></i>&nbsp;Edit Data
															</a>`;
														}
													}
													if(ROLE_MODULE.updated=='Y'){
														if(lms.courseProviderName!='' && lms.lmsStatus == 1){
															html+=
															`<a href="javascript:void(0);"  class="dropdown-item" onclick="return addlmsContent('emailUser','${lms.userId}','87','${lms.lmsId}')">
																<i class="fa fa-envelope"></i>&nbsp;Send Mail 
															</a>`;
														}
													}
													if(ROLE_MODULE.updated=='Y'){
														if(lms.lmsUsrId!=''){
															if(data.lmsRole == 'STUDENT'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the student in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'UU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync student user
																</a>`;
															}else if(data.lmsRole == 'PARENT'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the parent in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'UU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync parent user
																</a>`;
															}else if(data.lmsRole == 'TEACHER'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the teacher in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'UU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync teacher user
																</a>`;
															}else {
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the admin in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'UU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync admin user
																</a>`;
															}
															html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to verify user mail? After verify user email user will get all notification from LMS.',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'VUM\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="fa fa-check-circle"></i>&nbsp;Verify user email in LMS
																</a>`;
														}else{
															if(data.lmsRole == 'STUDENT'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the student in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'CU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync student user
																</a>`;
															}else if(data.lmsRole == 'PARENT'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the parent in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'CU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync parent user 
																</a>`;
															}else if(data.lmsRole == 'TEACHER'){
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the teacher in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'CU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync teacher user
																</a>`;
															}else {
																html+=
																`<a href="javascript:void(0);" class="dropdown-item" onclick="return showWarningMessageShow('Are you sure you want to sync this data? Syncing this data will create a new user/update user details for the admin in the LMS?',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'UU\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																	<i class="pe-7s-refresh-2 bold"></i>&nbsp;Sync admin user
																</a>`;
															}
														}
														html+=
															`<a href="javascript:void(0);" class="dropdown-item" id="pullDownEnrollment" onclick="return showWarningMessageShow('Are you sure you want to pull down data from LMS? Pull down data will update userlmsid in SMS.',' callAgilixbuzzSyncUser(\\\'\\\',\\\'${data.lmsRole}\\\',\\\'PULLUSER\\\',\\\'${lms.lmsId}\\\',\\\'${lms.courseProviderId}\\\')')">
																<i class="fa fa-angle-double-down"></i>&nbsp;Pull lmsuserid
															</a>
															<a href="javascript:void(0);" class="dropdown-item" id="lmsuserInactive${lms.lmsId}" style="display:${lms.lmsStatus == 1?'inline-block;':'none;'}" onclick="return callForAdminLMSContent('${lms.userId}','INACTIVE','${lms.courseProviderId}','${lms.lmsId}')">
																<i class="fa fa-toggle-on"></i>&nbsp;Inactivate LMS 
															</a>
															<a href="javascript:void(0);" class="dropdown-item" id="lmsuserActive${lms.lmsId}" style="display:${lms.lmsStatus == 0?'inline-block;':'none;'}" onclick="return callForAdminLMSContent('${lms.userId}','ACTIVE','${lms.courseProviderId}','${lms.lmsId}')">
																<i class="fa fa-toggle-off"></i>&nbsp;Activate LMS
															</a>`;
													}
													if(ROLE_MODULE.viewed=='Y'){
														html+=
														`<a href="javascript:void(0);" class="dropdown-item" onclick="return callForLMSContent('${lms.userId}','VIEW','${lms.courseProviderId}','${lms.lmsId}')">
															<i class="fa fa-eye"></i>&nbsp;View
														</a>`;
													}
												html+=`</div>
											</div>
											
										</td>
									</tr>`;
									
								}
									html+=`</tbody>
							</table>
						</div>
					</div>
				</div>
			</div>
		</div>`;
		return html;
}
