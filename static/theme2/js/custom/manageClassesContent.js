function getClassroomHeader(role){
	var html=''
	var showEmail = (USER_ROLE=='DIRECTOR' || isEmailSearchFilterAllowed());
	if(role!='TEACHER'){
		html='<th>S.No.</th><th>'+(USER_ROLE=='DIRECTOR'?"ID/":"")+'Student ID/Student Name'+(showEmail?"/Email":"")+'/Application No/Teacher Name'+(USER_ROLE=='DIRECTOR'?"/Email":"")+'</th><th>Course Name/Grade</th><th>Title</th><th>Student Timezone</th><th>Teacher Timezone</th><th>Admin Timezone</th><th width="175px">Join Class/Class ID/Passcode</th><th>Update Class Status</th><th>Added By</th><th>Added By</th>';
	}else{
		html='<th>S.No.</th><th>Student Name'+(showEmail?"/Email":"")+'</th><th>Course Name/Grade</th><th>Title</th><th>Student Timezone</th><th>Teacher Timezone</th><th>Update Class Status</th><th>Added By</th><th>Added By</th>';
	}
	return '<thead class="bg-primary text-white"><tr>'+html+'</tr></thead><tbody></tbody>';
}

// Teacher view: a 50-minute One-to-One class (STUDENT_DOUBT_SESSION) is shown as 60 minutes. Display only, the backend value is untouched.
// "Dec 04,2026 08:00 AM-Dec 04,2026 08:50 AM<br/>tz" -> the end moves 10 minutes later when the range is exactly 50 minutes.
function stretchClassTimeText(text){
	return String(text || '').replace(/([A-Za-z]{3} \d{1,2},\s?\d{4}) (\d{1,2}:\d{2} [AP]M)(\s*-\s*)([A-Za-z]{3} \d{1,2},\s?\d{4}) (\d{1,2}:\d{2} [AP]M)/, function(all, d1, t1, sep, d2, t2){
		var fmt = 'MMM D YYYY h:mm A';
		var s = moment(d1.replace(',', ' ') + ' ' + t1, fmt), e = moment(d2.replace(',', ' ') + ' ' + t2, fmt);
		if (!s.isValid() || !e.isValid() || e.diff(s, 'minutes') !== 50) { return all; }
		var n = s.clone().add(60, 'minutes');
		return d1 + ' ' + t1 + sep + n.format('MMM DD,YYYY') + ' ' + n.format('hh:mm A');
	});
}

function getClassroomBody(result, userId, role, resetMeetingRights, showClassCancelOption){
	var html='';
	$.each(result, function(k, v) {
		if('TEACHER'==role && v.meetingType=='STUDENT_DOUBT_SESSION' && [11,12,13,14,15,16,17,19].indexOf(Number(v.standardId))>-1 && !v.__timeStretched){
			v.studentTimezone=stretchClassTimeText(v.studentTimezone);
			v.teacherTimezone=stretchClassTimeText(v.teacherTimezone);
			v.__timeStretched=true;
		}
		joinClassStatus = "Link not generated yet";
		if (v.externalMeetingUrl!='' && v.externalMeetingUrlCreated!='') {
			joinClassStatus = "External Link Added<br/> Link created On: " + v.externalMeetingUrlCreated;
		}else if (v.externalMeetingUrl!='' && v.externalMeetingUrlCreated=='') {
			joinClassStatus = "External Link Added";
		}else if(v.meetingUrl!='') {
			joinClassStatus = "Successfully Generated";
		}

		joinClass='';
		if(SCHOOL_ID==1){
			if(v.meetingCurStatus=='Y'){
				if(v.meetingUrl!==''){
					if(v.meetingVendor=='ZOOM'){
						if('TEACHER'==role){
							joinClass+='<a href="javascript:void(0);" onclick="classDetailsOnModal(\''+v.eventUrl+'\');">Join Class</a>';
						}else{
							joinClass+='<a href="javascript:void(0);" onclick="classDetailsOnModal(\''+v.meetingUrl+'\');">Start Class as Teacher</a>';
							joinClass+='<br><a href="javascript:void(0);" onclick="classDetailsOnModal(\''+v.eventUrl+'\');">Start Class as Admin</a>';
						}
						joinClass+='<br/>ID: '+v.meetingIdVendor+'<br/>PWD: '+v.meetingPassword;
					}else{
						joinClass+='<a href="javascript:void(0);" onclick="classDetailsOnModal(\''+v.meetingUrl+'\');">Join Class</a>';
					}
				}
			}else if(v.meetingCurStatus=='N'){
				if(v.studentName!='N/A'){
					joinClass+='Class not started yet'+'<br/>';
				}
			}else if(v.meetingCurStatus=='E'){
				if(v.meetingIdVendor!=''){
					joinClass+='Class ended'+'<br/>';
				}else{
					joinClass+='Class did not happen'+'<br/>';
				}
			}else if(v.meetingCurStatus=='F'){
				joinClass+='Class Scheduled'+'<br/>';
			}
		}else{
			if(v.externalMeetingUrl!=''){
				joinClass+='<a id="joinClass'+v.meetingId+'" href="'+v.externalMeetingUrl+'" target="_blank"><i data-toggle="tooltip" title="Join Class" class="fa fa-video-camera"></i></a>';
				joinClass+=' | ';
				joinClass+='<a id="_createLink'+v.meetingId+'" href="javascript:void(0);"  onclick="meetingUrlModalTeacher('+v.meetingId+','+userId+',\''+v.externalMeetingUrl+'\',\''+v.mailSendStatus+'\',\''+ v.urlRemarks+'\')"><i data-toggle="tooltip" title="View Comments" class="fa fa-eye"></i></a>';
			}else{
				if(v.meetingCurStatus=='Y'){
					if(v.meetingUrl!==''){
						if(v.meetingVendor=='ZOOM'){
							if('TEACHER'==role){
								joinClass+='<a href="'+v.eventUrl+'" target="_blank">Join Class</a>';
							}else{
								joinClass+='<a href="'+v.eventUrl+'" target="_blank">Join Class</a>';
								joinClass+='<a href="'+v.meetingUrl+'" target="_blank">Start Class</a>';
							}
							joinClass+='<br/>('+v.meetingIdVendor+'/'+v.meetingPassword+')';
						}else{
							joinClass+='<a href="'+v.meetingUrl+'" target="_blank">Join Class</a>';
						}
					}
				}else if(v.meetingCurStatus=='N'){
					if(v.studentName!='N/A'){
						joinClass+='Class not started yet'+'<br/>';
					}
				}else if(v.meetingCurStatus=='E'){
					if(v.meetingIdVendor!=''){
						joinClass+='Class ended'+'<br/>';
					}else{
						joinClass+='Class did not happen'+'<br/>';
					}
				}else if(v.meetingCurStatus=='F'){
					joinClass+='CLass Scheduled'+'<br/>';
				}
			}
		}
		
		if(v.meetingCurStatus=='N' || v.meetingCurStatus=='Y'){
			if(v.externalMeetingUrl!=''){
				if(v.meetingType=='CUSTOM'){
					joinClass += '<input class="tinyUrl" type="text" id="hiddenForCopy'+v.meetingId+'" class="position-absolute" value="'+v.externalMeetingUrl+'" style="opacity:0;top:0;left:0"/>';
					joinClass += '<a href="' + v.meetingUrl + '" target="_blank">Join Class</a>';
					joinClass+=' | ';
					joinClass+='<b class="copy-msg-'+v.meetingId+' text-success ml-1"></b>'
					joinClass+='<a id="_createLink'+v.meetingId+'" href="javascript:void(0);"  class="btn btn-sm btn-primary class-copy-button" onclick="copyURL(\'hiddenForCopy'+v.meetingId+'\', \'copy-msg-'+v.meetingId+'\')">Copy Custom URL</a>';
				}else{
					joinClass+='<a id="joinClass'+v.meetingId+'" href="'+v.externalMeetingUrl+'"  class="btn btn-sm btn-success" target="_blank"><i data-toggle="tooltip" title="Join Class" class="fa fa-video"></i></a>';
					joinClass+=' | ';
					joinClass+='<a id="_createLink'+v.meetingId+'" href="javascript:void(0);"  class="btn btn-sm btn-primary" onclick="meetingUrlModalTeacher('+v.meetingId+','+userId+',\''+v.externalMeetingUrl+'\',\''+v.mailSendStatus+'\',\''+ v.urlRemarks+'\')"><i data-toggle="tooltip" title="View Comments" class="fa fa-eye"></i></a>';
				}
			}else if(v.externalUserLink!==''){
				var subjectBaseName = (v.subjectName||'').split('(')[0].trim().replace(/\s+v\d+$/i, '');
				if(v.secondSubjectName && typeof withSecondSubject === 'function'){
					// Elementary two-subject class: "A + B" in the invitation text
					subjectBaseName = withSecondSubject(subjectBaseName, v.secondSubjectName.split('(')[0].trim().replace(/\s+v\d+$/i, ''));
				}
				joinClass+='<br/>'
				+'<input class="tinyUrl" style="display: none;" type="text" id="copyURL'+k+'" value="'+v.externalUserLink+'">'
				+'<b class="copy-msg-'+k+'"></b>'
				+'<button id="copyURL'+k+'" onclick="copyURL(\'copyURL'+k+'\',\'copy-msg-'+k+'\')" class="btn btn-primary btn-sm mt-2 class-copy-button">Copy link</a>'
				+'<button id="copyInvitationBtn'+k+'" onclick="copyClassInvitation(\''+subjectBaseName.replace(/'/g,"\\'")+'\',\''+(v.teacherName||'').replace(/'/g,"\\'")+'\', document.getElementById(\'copyURL'+k+'\').value)" class="btn btn-primary btn-sm mt-2 class-copy-button ml-2">Copy Invitation</button>'
				// joinClass+='<a href="'+v.externalUserLink+'">'+v.externalUserLink+'</a>';
			}else if(v.meetingCurStatus!='F'){
				if(v.studentName!='N/A'){
					// joinClass+='<a id="createLink'+v.meetingId+'" href="javascript:void(0);"  onclick="meetingUrlModalTeacher('+v.meetingId+','+userId+',\''+v.externalMeetingUrl+'\',\''+v.mailSendStatus+'\',\''+v.urlRemarks+'\')"><i data-toggle="tooltip" title="Create Class Link" class="fa fa-plus"></i></a>';
					if('STUDENT'!=role){
						createClassroomSessionContent='| <a id="createClassLink'+v.meetingId+'" href="javascript:void(0);" onclick="createGotoMeetingLink('+userId+','+v.meetingId+','+roleAndModule.moduleId+',\''+v.meetingType+'\')">Create Meeting Link</a>';
						joinClass+=createClassroomSessionContent;
					}
				}
			}
		}
		var statusModalCall = 'meetingResultModal('+v.meetingId+','+userId+',\''+v.meetingResult+'\',\''+v.meetingCurStatus+'\',\''+role+'\',\''+showClassCancelOption+'\',\''+v.meetingType+'\')';
		updateClassroomSessionContent='';
		resetClassroomSessionContent='';
		meetingResultContent='';
		if(v.meetingResult!=''){
			meetingResultContent=mcStatusBadge(v.meetingResult)+classStatusInfoHtml(v);
			if(v.meetingResult != "Cancelled"){
				updateClassroomSessionContent=mcStatusButton('updateStatus'+v.meetingId, statusModalCall, 'Change', 'fa-pencil-alt', 'btn-outline-primary');
				if(resetMeetingRights=='Y'){
					resetClassroomSessionContent=mcStatusButton('resetClass'+v.meetingId, 'submitMeetingForStudentSessionSlots(\''+v.meetingId+'\',\'SCHOOL\',\'RESET\',\''+roleAndModule.moduleId+'\', \'STUDENT_DOUBT_SESSION\',\''+role+'\');', 'Reset Class', 'fa-undo', 'btn-outline-danger');
				}
			}
		}else{
			updateClassroomSessionContent=mcStatusButton('updateStatus'+v.meetingId, statusModalCall, 'Update Class Status', 'fa-edit', 'btn-primary');
		}
		// Which links a row gets is unchanged; they are collected as buttons instead of being joined with " | " and <br/>.
		var statusText='';
		var statusActions=[];
		if(meetingResultContent=='' || 'TEACHER'!=role){
			isUpdate = false;
			if (v.bookedDate=='N/A') {
				statusText=v.bookedDate;
			}else{
				if(v.meetingResult!=''){
					statusText=meetingResultContent;
					if (v.revokeChangedStatus=='Y') {
						if ('ADMIN'==role || 'SUPER_ADMIN' == role || 'SCHOOL' == role || 'DIRECTOR' == role || 'SCHOOL_ADMIN' == role ) {
							statusActions.push(updateClassroomSessionContent);
						}
						// Reset depends only on the RESET-MEETING-RIGHTS email list, not on the role.
						statusActions.push(resetClassroomSessionContent);
						isUpdate = true;
					}else{
						if ('ADMIN'==role || 'SUPER_ADMIN' == role || 'SCHOOL' == role || 'DIRECTOR' == role || 'SCHOOL_ADMIN' == role ) {
							statusActions.push(updateClassroomSessionContent);
							isUpdate = true;
						} else {
							if (v.isStatusUpdate == 1 && !isUpdate) {
								statusActions.push(updateClassroomSessionContent);
								isUpdate = true;
							} else if (roleAndModule.updated=='Y' && !isUpdate) {
								statusActions.push(updateClassroomSessionContent);
								isUpdate = true;
							}
							if ((v.meetingCurStatus=='F' || v.meetingCurStatus=='E') && roleAndModule.updated=='Y' && !isUpdate) {
								statusActions.push(updateClassroomSessionContent);
								isUpdate = true;
							}
							if (v.externalMeetingUrl!='' && roleAndModule.updated=='Y' && v.mailSendStatus=='Y' && !isUpdate) {
								statusActions.push(updateClassroomSessionContent);
								isUpdate = true;
							}
							if(resetClassroomSessionContent!=''){
								// Reset depends only on the RESET-MEETING-RIGHTS email list, not on the role.
								markSession+=(isUpdate && !/<br\/>$/.test(markSession) ? ' | ' : '')+resetClassroomSessionContent;
							}
						}
						// Reset depends only on the RESET-MEETING-RIGHTS email list, not on the role.
						statusActions.push(resetClassroomSessionContent);
					}
				}else{
					statusActions.push(updateClassroomSessionContent);
					isUpdate = true;
				}
			}
		}else{
			statusText=meetingResultContent;
		}
		// History: admins, and teachers for their own classes (ClassHistoryUtil.canViewMeeting); never a student or parent
		if(role!='STUDENT' && role!='PARENT'){
			statusActions.push(mcStatusButton('', 'showClassHistory(\'class\', '+v.meetingId+')', 'History', 'fa-history', 'btn-outline-secondary'));
		}
		// Teacher leave (65_2_0): this class is on the dates of the teacher's pending leave request. The teacher sees
		// why instead of the status buttons (the server refuses the change too); History stays.
		if(v.leaveLock){
			statusActions=statusActions.filter(function(btn){ return btn && btn.indexOf('showClassHistory')>-1; });
			statusText+=(statusText?'<br/>':'')+'<span class="text-warning small"><i class="fa fa-lock"></i> '+$('<span>').text(v.leaveLock).html()+'</span>';
		}
		markSession=mcStatusCellHtml(statusText, statusActions);

		action='';
		if(v.externalMeetingUrl!=''){
			if(v.mailSendStatus=='Y'){
				action+='<i data-toggle="tooltip" title="Mail Already Sent" class="fa fa-check"></i> | <a id="sendMail'+v.meetingId+'" href="javascript:void(0);" onclick="sendMailModel('+v.meetingId+','+userId+',\'' +v.externalMeetingUrl+'\',\'' +v.mailSendStatus+'\')"><i data-toggle="tooltip" title="ReSend Mail" class="fa fa-paper-plane"></i></a>';
			}else if(v.mailSendStatus=='N' || mailSendStatus=='N/A'){
				action+='<a id="sendMail'+v.meetingId+'" href="javascript:void(0);" onclick="sendMailModel('+v.meetingId+','+userId+',\'' +v.externalMeetingUrl+'\',\''+v.mailSendStatus+'\')"><i data-toggle="tooltip" title="Send Mail\" class="fa fa-paper-plane"></i></a>';
			}
			action+=' | ';
		}
		if(roleAndModule.deleted=='Y'){
			if (v.bookedDate=='N/A') {
				action+='<a href="javascript:void(0);" onclick="showWarningMessage(\'Are you sure you want to delete?\',\'submitRequestDemoMeetingSlots(\\\'teacherMeetingSlotsForm\\\',\\\'TEACHER\\\',\\\'EDIT\\\',\\\''+v.meetingId+'\\\',\\\'DELETESLOTFROMTEACHER\\\','+roleAndModule.moduleId+','+userId+')\')"><i class="fa fa-trash"></i></a>';
			}
		}
		if(action=='' || v.meetingType == 'CUSTOM'){
			action='N/A';
		}
		// className=k%2==0?'even':'odd';
		className='';
		studentTeacher='';
		if('TEACHER'==role){
			studentTeacher=v.studentName+(isEmailSearchFilterAllowed() ? '<br/>'+(v.studentEmail || '') : '');
		}else{
			var showStudentEmail = (USER_ROLE=='DIRECTOR' || isEmailSearchFilterAllowed());
			studentTeacher=(USER_ROLE=='DIRECTOR'?v.meetingId+' | '+v.meetingIdVendor+'<br><br>':'') +v.studentStringId+"<br/>" +v.studentName+(showStudentEmail ? '<br/>'+(v.studentEmail || '') : '')+'<br><br>'+v.applicationNo+"<br/>"+v.teacherName+'<br>'+v.teacherOfficialEmail+'<br>'+(USER_ROLE=='DIRECTOR'?v.teacherEmail:'')+'<br>';
		}
		courseStandard=(v.secondSubjectName && typeof withSecondSubject === 'function' ? withSecondSubject(v.subjectName, v.secondSubjectName) : v.subjectName)+'<br>'+v.standardName;
		//'/'+v.meetingId+'/'+v.bookedDate+
		html+=
			'<tr id="classrommTr'+v.meetingId+'" class="'+className+'">'
				+'<td>'+v.sno;
				// if(USER_ROLE=='DIRECTOR'){
				// 	html+='/'+v.meetingId;
				// }else{
				// 	html+='/'+v.meetingId;
				// }
				html+='</td>'
				+'<td>'+studentTeacher+'</td>'
				+'<td>'+courseStandard+'</td>'
				+'<td>'+v.meetingSubject+'</td>'
				+'<td>'+v.studentTimezone+'</td>'
				+'<td>'+v.teacherTimezone+'</td>';
				if('TEACHER'!=role){
					html+='<td>'+v.adminTimezone+'</td>'
					// +'<td><span class="linkStatus'+v.meetingId+'">'+joinClassStatus+'</span></td>'
					+'<td class="joinView'+v.meetingId+'">'+joinClass+'</td>';
				}
				var classDateTime = v.adminTimezone.split("-")
				html+='<td class="markSession'+v.meetingId+'" data-showClassCancelOption="'+showClassCancelOption+'" data-start-dateTime="'+classDateTime[0]+'" data-minutes-to-start="'+v.minutesToStart+'" data-loaded-at="'+Date.now()+'" data-meeting-type="'+v.meetingType+'">'+markSession+'</td>';
				// if('TEACHER'!=role){
				// 	html+='<td>'+v.classStatus+'</td>';
				// }
				html+='<td>'+v.addedBy+'</td>'
				+'<td>'+v.classType+'</td>'
				// +'<td class="classAction'+v.meetingId+'">'+action+'</td>'
			'</td>';
	});
	return html;
}
function addManageClassesFilterCss(){
	if($('#manageClassesFilterCss').length > 0){
		return;
	}
	$('head').append('<style id="manageClassesFilterCss">'
		+'#classroomSessionFilter #standardIdDiv .custom-field:has(#standardId option:checked[value=""]) label:not(.error-msg){top:48% !important;transform:translateY(-50%) !important;font-size:16px !important;font-weight:400 !important;color:var(--custom-field-default-text) !important;background:var(--custom-field-bg) !important;z-index:5;}'
		+'#classroomSessionFilter #standardIdDiv .custom-field:has(#standardId option:checked[value=""]) .select2-selection--single{border-color:var(--custom-field-default) !important;}'
		+'#classroomSessionFilter #standardIdDiv .custom-field:has(#standardId option:checked[value=""]) .select2-selection__rendered{color:transparent !important;}'
		+'#classroomSessionFilter #standardIdDiv .custom-field:has(#standardId option:checked[value=""]) select{border-color:var(--custom-field-default) !important;}'
	+'</style>');
}
function initManageClassesFilterSelect2(){
	setTimeout(function(){
		$('#classroomSessionFilter #enrollmentType').select2();
		$('#classroomSessionFilter #classCreateFor').select2();
		$('#classroomSessionFilter #standardId').select2();
		$('#classroomSessionFilter #courseProviderId').select2();
		$('#classroomSessionFilter #markStatus').select2();
		$('#classroomSessionFilter #classStatus').select2();
		$('#classroomSessionFilter #searchBy').select2();
		$('#classroomSessionFilter #sortBy').select2();
		if(typeof refreshCustomFieldState == 'function'){
			refreshCustomFieldState($('#classroomSessionFilter'));
		}
	}, 0);
}
var MC_LEARNING_PROGRAM_OPTIONS = '';
var MC_SEARCH_ARGS = null;
var MC_PLATFORM_CLS = {
	ONE_TO_ONE: 'one-to-one', BATCH: 'group', SCHOLARSHIP: 'self-study',
	SSP: 'self-study-plus', ONE_TO_ONE_FLEX: 'flexy', DUAL_DIPLOMA: 'dual-diploma'
};

// "Students by Learning Platform" cards under the filter form, hidden until the first Search.
// Cards come from the same options as #enrollmentType; counts are classes matching the filters.
function mcPlatformSectionHtml(optionsHtml) {
	var cards = '';
	var re = /<option\s+value="([^"]*)"[^>]*>([^<]*)<\/option>/g;
	var m;
	while ((m = re.exec(optionsHtml || '')) !== null) {
		if (!m[1]) { continue; }
		cards += '<div class="mu-platform-card mu-platform-card-' + (MC_PLATFORM_CLS[m[1]] || 'default') + '" data-enroll-type="' + m[1] + '" onclick="mcSelectPlatformCard(this)">'
			+ '<div class="mu-platform-card-icon"><i class="fa fa-user"></i></div>'
			+ '<div>'
				+ '<div class="mu-platform-card-count" id="mcPlatformCount-' + m[1] + '">0</div>'
				+ '<div class="mu-platform-card-label">' + m[2] + '</div>'
			+ '</div>'
		+ '</div>';
	}
	return '<div class="mu-platform-section mt-3" id="mcPlatformSection" style="display:none;">'
		+ '<div class="mu-platform-section-head">'
			+ '<h6 class="mu-platform-title">Students by Learning Platform</h6>'
			+ '<div class="mu-platform-total">Total Classes<span class="mu-platform-total-count" id="mcPlatformTotalCount">0</span></div>'
		+ '</div>'
		+ '<div class="mu-platform-cards" id="mcPlatformCards">' + cards + '</div>'
	+ '</div>';
}

// Clicking a card filters the list to that learning program; clicking it again clears it.
function mcSelectPlatformCard(cardEl) {
	var wasActive = cardEl.classList.contains('active');
	$('#mcPlatformCards .mu-platform-card').removeClass('active');
	if (!wasActive) {
		cardEl.classList.add('active');
	}
	$('#classroomSessionFilter #enrollmentType').val(wasActive ? '' : cardEl.getAttribute('data-enroll-type')).trigger('change');
	if (MC_SEARCH_ARGS) {
		advanceClassroomSearch('classroomSessionFilter', MC_SEARCH_ARGS.moduleId, MC_SEARCH_ARGS.userId, MC_SEARCH_ARGS.role);
	}
}

function getClassroomSessionFilter(roleAndModule, schoolId, userId, role){
	addManageClassesFilterCss();
	MC_SEARCH_ARGS = { moduleId: roleAndModule.moduleId, userId: userId, role: role };
	MC_LEARNING_PROGRAM_OPTIONS = role != 'TEACHER' ? getLearningProgramContent(schoolId) : '';
	function classroomFilterField(colClass, fieldHtml, styleAttr, fieldClass){
		return '<div class="'+colClass+'" '+(styleAttr || '')+'>'
			+'<div class="input-group position-relative custom-field '+(fieldClass || '')+' mb-2 mt-3 p-0">'
				+fieldHtml
			+'</div>'
		+'</div>';
	}
	var searchByOptions = role!='TEACHER'
		? '<option value="A">Admin</option><option value="S">Student</option><option value="T">Teacher</option>'
		: '<option value="S">Student</option>';
	var html=
	'<div class="filter-wrapper">'
		+'<div class="full">'
		+'<button class="btn btn-sm btn-primary float-right show-filter" onClick="toggleFilter(\'classroomSessionFilter\')"><i class="fa fa-filter"></i>&nbsp;Advance Search</button>'
		+'</div>'
		+'<form name="classroomSessionFilter" id="classroomSessionFilter" action="javascript:void(0)">'
			+'<div class="filter-fields d-flex flex-wrap custom-field-scope">';
				if(role!='TEACHER'){
					html+=classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="sessionId" id="sessionId" class="form-control-field" multiple></select>'
						+'<label for="sessionId">Select Academic Year</label>', '', 'active')
					+classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="enrollmentType" id="enrollmentType" class="form-control-field">'
							+'<option value="">Select Learning Program</option>'
							+MC_LEARNING_PROGRAM_OPTIONS
						+'</select>'
						+'<label for="enrollmentType">Select Learning Program</label>');
				}
				html+=classroomFilterField('col-md-3 col-sm-3 col-xs-12',
					'<select name="classCreateFor" id="classCreateFor" class="form-control-field">'
							+'<option value="ALL" selected>ALL</option>'
							+'<option value="STUDENT_DOUBT_SESSION">One Day Class</option>'
							+'<option value="PTM">PTM</option>'
							+'<option value="CUSTOM">CUSTOM</option>'
							+'<option value="DEMO_TRANSLATION">DEMO/TRANSLATION</option>'
						+'</select>'
						+'<label for="classCreateFor">Select Class For</label>');
				html+=classroomFilterField('col-md-3 col-sm-3 col-xs-12',
					'<select name="standardId" style="text:black;" id="standardId" class="form-control-field">'
							+'<option value="" disabled selected>Grade</option>'
							+getStandardContent(schoolId,false, false)
						+'</select>'
						+'<label for="standardId">Grade</label>', 'id="standardIdDiv"');
				if(role!='TEACHER'){
					html+=classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="courseProviderId" id="courseProviderId" class="form-control-field">'
									+getLmsPlatformContent(schoolId)
								+'</select>'
								+'<label for="courseProviderId">Select LMS Platform</label>');
				}
				if(role!='TEACHER'){
					html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
						'<input type="text" name="studentId" id="studentId" class="form-control-field" value="" maxlength="100" placeholder=" ">'
						+'<label for="studentId">Student ID</label>');
				}
				if(role!='TEACHER' && isEmailSearchFilterAllowed()){
					html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
						'<input type="text" name="studentEmailSearch" id="studentEmailSearch" class="form-control-field" value="" maxlength="100" placeholder=" ">'
						+'<label for="studentEmailSearch">Student Email</label>');
				}
				html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
					'<input type="text" name="studentName" id="studentName" class="form-control-field" value="" maxlength="100" placeholder=" " onkeydown="return M.isChars(event);">'
					+'<label for="studentName">Student Name</label>');
				html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
					'<input type="text" name="subjectIds" id="subjectIds" class="form-control-field" value="" maxlength="40" placeholder=" " onkeydown="return M.isChars(event);">'
					+'<label for="subjectIds">Course Name</label>');
				if(role!='TEACHER'){
					html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
						'<input type="text" name="teacherName" id="teacherName" class="form-control-field" value="" maxlength="100" placeholder=" " onkeydown="return M.isChars(event);">'
						+'<label for="teacherName">Teacher Name</label>')
					+classroomFilterField('col-md-3 col-sm-6 col-xs-12',
						'<input type="text" name="employeeId" id="employeeId" class="form-control-field" value="" maxlength="100" placeholder=" "/>'
						+'<label for="employeeId">Employee ID</label>')
					+classroomFilterField('col-md-3 col-sm-6 col-xs-12',
						'<input type="text" name="teacherEmail" id="teacherEmail" class="form-control-field" value="" maxlength="100" placeholder=" " onkeydown="return M.isEmail(event);"/>'
						+'<label for="teacherEmail">Teacher Email</label>')
					+classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="classStatus" id="classStatus" class="form-control-field">'
							+'<option value="">Select Booking Status</option>'
							+'<option value="B">Booked</option>'
							// +'<option value="A">Available</option>'
						+'</select>'
						+'<label for="classStatus">Booking Status</label>')
					+classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="markStatus" id="markStatus" class="form-control-field">'
							+'<option value="">Select Class Status</option>'
							+'<option value="NU">Not Updated</option>'
							+'<option value="Completed">Completed</option>'
							+'<option value="Reschedule Session">Reschedule Class</option>'
							+'<option value="Missed by Student">Missed by Student</option>'
							+'<option value="Missed by Teacher">Missed by Teacher</option>'
							+'<option value="Cancelled">Cancelled</option>'
						+'</select>'
						+'<label for="markStatus">Class Status</label>');
				}
				if(role=='TEACHER'){
					html+=classroomFilterField('col-md-3 col-sm-3 col-xs-12',
						'<select name="markStatus" id="markStatus" class="form-control-field">'
							+'<option value="">Select Class Status</option>'
							+'<option value="NU">Not Updated</option>'
							+'<option value="Completed">Completed</option>'
							+'<option value="Reschedule Session">Reschedule Class</option>'
							+'<option value="Missed by Student">Missed by Student</option>'
							+'<option value="Cancelled">Cancelled</option>'
						+'</select>'
						+'<label for="markStatus">Class Status</label>');
				}
				html+=classroomFilterField('col-md-3 col-sm-6 col-xs-12',
					'<input type="text" name="classStartDate" id="classStartDate" class="form-control-field filterDates" value="" maxlength="10" placeholder=" " readonly onkeydown="return false"/>'
					+'<label for="classStartDate">Class Start Date</label>')
				// +'<div class="col-md-3 col-sm-6 col-12 mb-2">'
				// 	+'<label>Class Start Time</label>'
				// 	+'<select name="classStartTime" id="classStartTime" class="form-control">'
				// 	+'<option value="" disabled selected>HH</option>'
				// 		+getHoursAndMins(23,1)
				// 	+'</select>'
				// +'</div>'
				+classroomFilterField('col-md-3 col-sm-6 col-12 mb-2',
					'<input type="text" name="classEndDate" id="classEndDate" class="form-control-field filterDates" value="" maxlength="10" placeholder=" " readonly onkeydown="return false"/>'
					+'<label for="classEndDate">Class End Date</label>')
				// +'<div class="col-md-3 col-sm-6 col-12 mb-2">'
				// 	+'<label>Class End Time</label>'
				// 	+'<select name="classEndTime" id="classEndTime" class="form-control">'
				// 	+'<option value="" disabled selected>HH</option>'
				// 		+getHoursAndMins(23,1)
				// 	+'</select>'
				// +'</div>'
				+classroomFilterField('col-md-3 col-sm-3 col-xs-12',
					'<select name="searchBy" id="searchBy" class="form-control-field">'
						+searchByOptions
					+'</select>'
					+'<label for="searchBy">Search By</label>', 'style="display:'+(role=='TEACHER'?'none':'block')+';"')
				+classroomFilterField('col-md-3 col-sm-3 col-xs-12',
					'<select name="sortBy" id="sortBy" class="form-control-field">'
						+'<option value="DESC">Descending</option>'
						+'<option value="ASC">Ascending</option>'
					+'</select>'
					+'<label for="sortBy">Sort By</label>')
				+classroomFilterField('col-md-3 col-sm-6 col-xs-12',
					'<input type="text" name="pageSize" id="pageSize" class="form-control-field" value="25" placeholder=" "/>'
					+'<label for="pageSize">Page Size</label>')
						+'<div class="col-md-12 col-sm-12 col-xs-12 mt-2 text-right">'
							+'<button class="btn btn-sm btn-danger mr-2" onclick="advanceManageClassroomSearchReset(\'classroomSessionFilter\')"><i class="fa fa-undo"></i>&nbsp;Reset</button>'
							+'<button class="btn btn-sm btn-success" onclick="advanceClassroomSearch(\'classroomSessionFilter\',\''+roleAndModule.moduleId+'\','+userId+',\''+role+'\');"><i class="fa fa-search"></i>&nbsp;Search</button>'
						+'</div>'
					+'</div>'
				+'</form>'
			+'</div>';
	initManageClassesFilterSelect2();
	return html;
}

function getManageSessionContent(title, roleAndModule, schoolId, userId, role) {
	var html =`<div class="app-page-title mb-3 py-2">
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
							+'<div class="col-lg-12 col-md-12 col-sm-12 col-12">'
							+getClassroomSessionFilter(roleAndModule,schoolId,userId,role)
							+(role != 'TEACHER' ? mcPlatformSectionHtml(MC_LEARNING_PROGRAM_OPTIONS) : '')
							+'</div>'
						+'</div>'
						+'<br>'
						+'<div class="col-md-12">'
							+'<div class="row">'
								+'<div style="width:100%;">'
									+'<div class="tab-content clearfix">'
										+'<div class="row">'
											+'<div id="manageSessionContentDiv" style="width:100%;display:inline-block">'
											+'</div>'
										+'</div>'
									+'</div>'
								+'</div>'
							+'</div>'
						+'</div>'
					+'</div>'
				+'</div>';
	return html;
}

function getManageSessionContentTeacher(title, roleAndModule, schoolId, userId, role){
	var html=
	'<div class="app-page-title mb-3 py-2">'
		+'<div class="page-title-wrapper">'
			+'<div class="page-title-heading">'
				+'<div class="page-title-icon"><i class="fas fa-user-cog text-primary"></i></div>'
				+'<div>'+title+'</div>'
			+'</div>';
			if(roleAndModule.added=='Y'){
				html+='<div class="page-title-actions">';
				html+='<div class="d-inline-block dropdown"> ';
				//html+='<a href="javascript:void(0);" onclick="deletemeetingSlotModal();" class="btn btn-primary  meetingSlotAdd ml-1">Delete Session Slot</a>';
				//html+='<a href="javascript:void(0);" onclick="meetingSlotModal();" class="btn btn-primary meetingSlotAdd ml-1">Add New Session Slot</a></p> ';
				html+='</div>';
				html+='</div>';
			}
		html+='</div>'
	+'</div>'
	+'<div class="main-card mb-3 card">'
		+'<div class="card-body">'
			+getClassroomSessionFilter(roleAndModule,schoolId,userId,role)
			+'<br>'
			+'<div class="col-md-12 mt-3 p-0">'
				+'<div id="manageSessionContentDiv" style="width:100%;display:inline-block">'
				+'</div>'
			+'</div>'
		+'</div>'
	+'</div>'
			
	return html;
}

function manageClassroomTable(tableId, role){
	html='<table id="'+tableId+'" class="table table-bordered table-striped border-radius-table font-12 responsive nowrap" style="width:100%;">'
		+getClassroomHeader(role)
	+'</table><br/>';
	return html;
}
function getUpdateManageMeetingResultModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="updateMeetingResultModal">'
		+'<div class="modal-dialog modal-md">'
			+'<form name="updateMeetingResultForm" id="updateMeetingResultForm">'
				+'<div class="modal-content">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<input type="hidden" class="form-control" id="meetingCurStatus" name="meetingCurStatus" value="">'
					+'<div class="modal-header p-2 bg-primary text-white">'
						+'<h5 class="modal-title" id="myLargeModalLabel">Update Class Status</h5>'
						+'<button type="button" class="close" data-dismiss="modal" aria-hidden="true" style="color:#fff;">&times;</button>'
					+'</div>'
					+'<div class="modal-body">'
						+'<div class="col-md-12 col-sm-12 col-12">'
							+'<div class="form-group">'
								+'<label>Update Class Status</label> '
								+'<select class="form-control" name="meetingResult" id="meetingResult" required onchange="toggleMeetingReason()">'
								+'</select>'
							+'</div>'
							+'<div class="form-group meeting-reason-group" style="display:none;">'
								+'<label>Reason <span class="text-danger">*</span></label>'
								+'<textarea class="form-control" name="meetingReason" id="meetingReason" rows="3" maxlength="1000"></textarea>'
							+'</div>'
						+'</div>'
					+'</div>'
					+'<div class="modal-footer">';
						if(roleAndModule.updated=='Y'){
							html+='<button type="button" class="send btn btn-success  text-left meetingSaveResult" onClick="updateClassroomSession(\''+roleAndModule.moduleId+'\',\''+role+'\', \'updateMeetingResultForm\');"><i class="fa fa-envelope-o"></i> Save</button>';
						}
						html+='<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">Close</button>'
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>'
	+'</div>';
	return html;
}

function getMeetingUrlModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="meetingUrlModal">'
	   +'<div class="modal-dialog modal-md">'
			+'<form name="meetingUrlForm" id="meetingUrlForm">'
				+'<div class="modal-content" style="border: none; border-radius: 1px">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<input type="hidden" class="form-control" id="mailSendStatus" name="mailSendStatus" value="">'
					+'<div class="modal-header text-white theme-bg py-2">'
						+'<h5 class="modal-title" id="myLargeModalLabel">Class Link</h5>'
						+'<button type="button" class="close" data-dismiss="modal" style="color: #fff;">×</button>'
					+' </div>'
					+'<div class="modal-body">'
						+'<div class="col-md-12 col-sm-12 col-12">'
							+'<div class="form-group">'
								+'<label>Class Link</label>'
							   +'<input type="text" class="form-control" id="meetingUrl" name="meetingUrl" maxlength=150 value="">'
							+'</div>'
						+'</div>'
					   +'<div class="col-md-12 col-sm-12 col-12">'
							+'<div class="form-group">'
								+'<label>Remarks</label>'
								+'<input type="text" class="form-control" id="remarks" name="remarks" maxlength=200 value="">'
							+'</div>'
						+'</div>'
				+'</div>'
				+'<div style="text-align:center;"  id="note">'
					+'<p>Note: Once the link is added, you won\'t be able to change the link.</p>'
				+'</div>'
				   +'<div class="modal-footer">';
						if(roleAndModule.added=='Y'){
							html+='<button type="button" id="saveMeetingUrl" class="send btn btn-success text-left meetingUrl" onClick="saveClassroomSessionMeetingUrl(\''+roleAndModule.moduleId+'\',\''+role+'\');"><i class="fa fa-envelope-o"></i> Save</button>';
						}
						html+='<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">Close</button>'
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>'
	+'</div>';
	return html;
}

function getSendMailModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="sendMailModal">'
		+'<div class="modal-dialog modal-md">'
			+'<form name="sendMailForm" id="sendMailForm">'
				+'<div class="modal-content">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<div class="modal-header theme-bg py-2">'
						+'<h5 class="modal-title text-white" id="myLargeModalLabel">Send Mail</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">'
							+'<span aria-hidden="true">&times;</span>'
						+'</button>'
					+'</div>'
					+'<div class="modal-body">'
						+'<h5 class="text-center m-0">Are you sure you want to send this mail?</h5>'
					+'</div>'
					+'<div class="modal-footer py-2">';
						if(roleAndModule.added=='Y'){
							html+='<button type="button" class="send btn btn-primary  text-left sendMail" onClick="sendClassroomSessionMail(\''+roleAndModule.moduleId+'\',\''+role+'\');"><i class="fa fa-envelope-o"></i> Yes</button>';
						}
						html+='<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">No</button>'
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>'
	+'</div>';
	return html;
}

function getPublicRecordModal(roleAndModule, role) {
	var html =
		'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="publishRecordModal">'
		+ '<div class="modal-dialog modal-md">'
		+ '<form name="publishRecordForm" id="publishRecordForm">'
		+ '<div class="modal-content" style="border: none; border-radius: 1px">'
		+ '<input type="hidden" class="form-control" id="userId" name="userId" value="">'
		+ '<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
		+ '<input type="hidden" class="form-control" id="meetingStrId" name="meetingStrId" value="">'
		+ '<div class="modal-header py-2 bg-primary text-center">'
			+ '<h5 class="modal-title" id="myLargeModalLabel"><span id="publishHeadId"></span> Recording</h5>'
			+ '<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
		+ '</div>'
		+ '<div style="text-align:center;">'
		+ '<p>Are you sure you want to <span id="publishId"></span> Recording?</p>'
		+ '</div>'
		+ '<div class="modal-footer">';
	if (roleAndModule.added == 'Y') {
		html += '<button type="button" class="send btn btn-primary  text-left publishRecord" onClick="publishClassroomSession(\'' + roleAndModule.moduleId + '\',\'' + role + '\');"><i class="fa fa-envelope-o"></i> Yes</button>';
	}
	html += '<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">No</button>'
		+ '</div>'
		+ '</div>'
		+ '</form>'
		+ '</div>'
		+ '</div>';
	return html;
}

function getRevokeModal(roleAndModule, role) {
	var html =
		'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="revokeModal">'
		+ '<div class="modal-dialog modal-md">'
		+ '<form name="revokeForm" id="revokeForm">'
		+ '<div class="modal-content" style="border: none; border-radius: 1px">'
		+ '<input type="hidden" class="form-control" id="userId" name="userId" value="">'
		+ '<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
		+ '<input type="hidden" class="form-control" id="meetingStrId" name="meetingStrId" value="">'
		+ '<div class="modal-header py-2 bg-primary text-center">'
			+ '<h5 class="modal-title" id="myLargeModalLabel"><span id="publishHeadId"></span> Revoke</h5>'
			+ '<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
		+ '</div>'
		+ '<div style="text-align:center;">'
		+ '<p>Are you sure you want to Revoke?</p>'
		+ '</div>'
		+ '<div class="modal-footer">';
	if (roleAndModule.added == 'Y') {
		html += '<button type="button" class="send btn btn-primary  text-left meetingRevoke" onClick="revokeClassroomSession(\'' + roleAndModule.moduleId + '\',\'' + role + '\');"><i class="fa fa-envelope-o"></i> Yes</button>';
	}
	html += '<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">No</button>'
		+ '</div>'
		+ '</div>'
		+ '</form>'
		+ '</div>'
		+ '</div>';
	return html;
}


function getAllClassSkeleton(){
	var html=
	`<div class="app-page-title mb-3 py-2">
		<div class="page-title-wrapper">
			<div class="page-title-heading">
				<div class="page-title-icon skeleton"></div>
				<span style="width:75px; height:30px" class="skeleton d-inline-block rounded mr-2"></span>
			</div>
			<div class="page-title-actions">
				<div class="d-inline-block dropdown"></div>
			</div>
		</div>
	</div>
	<div class="main-card mb-3 card">
		<div class="card-body">
			<div class="filter-wrapper">
				<div class="full text-right">
					<span style="width:95px; height:30px" class="skeleton d-inline-block rounded mr-2"></span>
				</div>
				<div>
					<div class="filter-fields d-flex flex-wrap">
						<div class="col-md-3 col-sm-3 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-3 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-6 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-6 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-6 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-6 col-12 mb-2">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-3 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-3 col-sm-6 col-xs-12">
							<div style="height:38px" class="skeleton mb-3"></div>
						</div>
						<div class="col-md-12 col-sm-12 col-xs-12 mt-2 text-right">
							<span style="width:74px; height:30px" class="skeleton d-inline-block rounded mr-2"></span>
							<span style="width:74px; height:30px" class="skeleton d-inline-block rounded"></span>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>`;
	return html;
}

function getExtraClassTblHtml(data){
	var extraSessionDetailsList = data.extraSessionDetailsList;
	var html='';
				var si=1	
				for (let s = 0; s < extraSessionDetailsList.length; s++) {
					const extraSession = extraSessionDetailsList[s];
					html+=`<tr>
						<td style="text-align: center;">${extraSession.sno}</td>
						<td>${extraSession.studentName}</td>
						<td>${extraSession.studentStringId}</td>
						<td>${extraSession.grade}</td>
						<td>${extraSession.referenceNo}</td>
						<td>${extraSession.paymentDate}</td>
						<td>${extraSession.totalAmount}</td>
						<td>${extraSession.courseDetails}</td>
					</tr>`;
					
				}
					
	return html;
}

function dataExtraPagging(datalimit, moduleId){
	var noOfPages = datalimit.noOfPages;
	var currentPage = datalimit.currentPage;
	var showPageLimit = 2;
	var leftLimit=currentPage-showPageLimit;
	var rightLimit=currentPage+showPageLimit+1;
	var startPageLimit=5;
	var html='';
	if(noOfPages>1){
		html+='<ul class="pagination">';
			if(currentPage != 1){
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getExtraSessionDetails(\'extraSessionDetails\', \''+(currentPage-1)+'\', \''+moduleId+'\')">Previous</a>'
			 	+'</li>';
			 }
			for (let p = 1; p <= noOfPages; p++) {
				if(p < startPageLimit || p > (noOfPages -1) || (p>=leftLimit && p<rightLimit) ){
					if(p > (noOfPages -1) || (p<leftLimit && p>rightLimit)){
						html+='...';
					}
					html+='<li class="page-item">'
					+'<a href="javascript:void(0);" onclick="getExtraSessionDetails(\'extraSessionDetails\', \''+(p)+'\', \''+moduleId+'\');" class="page-link '+(p==currentPage?'page-link-active':'')+'">'+p+'</a>'
					+'</li>';
				}else{

				}
			}
			if(currentPage<noOfPages){
				var nextPage=parseInt(currentPage)+1;
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getExtraSessionDetails(\'extraSessionDetails\', \''+nextPage+'\', \''+moduleId+'\');">Next</a>'
				+'</li>';
			}
		html+='</ul>';
	}
	return html;
}


/** One action in the Manage Classes status cell (Update Class Status, Change, Reset Class, History) as a small button. */
function mcStatusButton(id, onclickJs, label, icon, styleClass) {
	return '<a ' + (id ? 'id="' + id + '" ' : '') + 'href="javascript:void(0);" class="btn btn-sm mc-status-btn ' + styleClass + '" onclick="' + onclickJs + '">'
		+ '<i class="fa ' + icon + '" aria-hidden="true"></i><span>' + label + '</span></a>';
}

/** The class result (Completed, Missed by Student, ...) as a tinted chip, so it reads as the column's value, not as a heading. */
function mcStatusBadge(result) {
	var slug = {
		'Completed': 'completed', 'Missed by Student': 'missed-student', 'Missed by Teacher': 'missed-teacher',
		'Reschedule Session': 'reschedule', 'Reschedule Class': 'reschedule', 'Cancelled': 'cancelled'
	}[result] || 'other';
	var label = (result == 'Reschedule Session' ? 'Reschedule Class' : result);
	return '<span class="mc-status-badge mc-status-badge-' + slug + '">' + label + '</span>';
}

/** Status cell: the status (with who/when/reason) on top, then the action buttons in one wrapping row. Empty actions are skipped. */
function mcStatusCellHtml(statusHtml, actions) {
	addManageClassesStatusCss();
	var buttons = (actions || []).filter(function (a) { return a; });
	return '<div class="mc-status-cell">'
		+ (statusHtml ? '<div class="mc-status-result">' + statusHtml + '</div>' : '')
		+ (buttons.length ? '<div class="mc-status-actions">' + buttons.join('') + '</div>' : '')
		+ '</div>';
}

function addManageClassesStatusCss() {
	if ($('#manageClassesStatusCss').length > 0) {
		return;
	}
	$('head').append('<style id="manageClassesStatusCss">'
		+ '.mc-status-cell{display:inline-flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:180px;vertical-align:top;}'
		+ '.mc-status-result{line-height:1.35;}'
		+ '.mc-status-badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;line-height:1.5;background:#e5e7eb;color:#374151;}'
		+ '.mc-status-result .mc-status-badge + small{margin-top:4px;}'
		+ '.mc-status-badge-completed{background:#ede9fe;color:#5b21b6;}'
		+ '.mc-status-badge-reschedule{background:#ffedd5;color:#9a3412;}'
		+ '.mc-status-badge-missed-student{background:#e5e7eb;color:#111827;}'
		+ '.mc-status-badge-missed-teacher{background:#fce7f3;color:#9d174d;}'
		+ '.mc-status-badge-cancelled{background:#fee2e2;color:#991b1b;}'
		+ '.mc-status-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}'
		+ '.mc-status-actions .mc-status-btn{display:inline-flex;align-items:center;gap:5px;margin:0;padding:3px 10px;font-size:12px;font-weight:500;line-height:1.5;border-radius:6px;white-space:nowrap;text-decoration:none;}'
		+ '.mc-status-actions .mc-status-btn i{font-size:12px;line-height:1;}'
		+ 'td.dtr-control + td .mc-status-cell, li .dtr-data .mc-status-cell{margin-top:4px;}'
	+ '</style>');
}

function classStatusInfoHtml(v) {
	if (!v || !v.statusBy) {
		return '';
	}
	var e = function (t) { return $('<div>').text(t == null ? '' : t).html(); };
	return '<small style="display:block;line-height:1.3;color:#212529">By ' + e(v.statusBy) + '<br/>' + e(v.statusAt) + (v.statusReason ? '<br/>Reason: ' + e(v.statusReason) : '') + '</small>';
}
