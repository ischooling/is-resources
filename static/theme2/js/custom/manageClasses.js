var CLASS_CANCEL_CUTOFF_HOURS = 24;
$(document).ready(function () {
	getWaringContent1();
});

function renderManageClassContent(title, roleAndModule, schoolId, userId, role){
	var html=
	`<div class="app-page-title mb-3 py-2">
		<div class="page-title-wrapper">
			<div class="page-title-heading">
				<div class="page-title-icon"> <i class="fa fa-user-plus text-primary"> </i> </div>
				<div>${title}</div>
			</div>
		</div>
	</div>
	<div class="main-card mt-3 mb-3 card body-tabs-shadow">
		<div class="card-body ">
				<div class="row">
					<div class="col-lg-12 col-md-12">
						<div class="d-flex align-items-center flex-wrap justify-content-end" style="gap:0.5rem">
							<input type="text" name="extraDetailSearch" id="extraDetailSearch" class="width:fit-content" placeholder="Search by Student ID" />
						</div>
						<table class="table table-bordered table-striped responsive nowrap" id="extraClassListTbl" style="width:100%">
						<thead>
							<tr class="bg-primary text-white">
							<th>S.No</th>
							<th>Student Name</th>
							<th>Student ID</th>
							<th>Grade</th>
							<th>Transaction Reference no</th>
							<th>Payment Date</th>
							<th>Total Amount</th>
							<th>Course PlanDetails</th>
						</tr>
						</thead>
						<tbody class="extraSessionDetails"></tbody>
					</table>
				</div>
			</div>
			<div class="extraPaging"></div>
		</div>
	</div>`;
	html+=getClassMeetingUrlModal();
	return html;
}

function extraCourseView(extraCourse){
		$('#meetingUrlModal').modal('show');
		$('#meetingUrlForm #extraCourse').html(extraCourse);
		$('#meetingUrlForm #extraCourse > table').addClass('table table-bordered responsive');
	}

function getClassMeetingUrlModal(){
	var html=`<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="meetingUrlModal">
	<div class="modal-dialog modal-xl">
		<form name="meetingUrlForm" id="meetingUrlForm">
			<div class="modal-content">
				<div class="modal-header py-2 bg-primary text-white">
					<h5 class="modal-title" id="myLargeModalLabel">Extra Class Details</h5>
				</div>
				<div class="modal-body">
					<div class="col-md-12 col-sm-12 col-xs-12">
						<style>
						table, th, td {
							border: 1px solid black;
							border-collapse: collapse;
						}
						</style>
						<div class="form-group">
							<div id="extraCourse" name="extraCourse"></div>
						</div>
					</div>

				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">Close</button>
				</div>
			</div>
		</form>
	</div>
</div>`;
return html;
}	

function advanceClassroomSearch(formId, moduleId, userId, userRole) {
	checkTextBox(formId);
	if ($('#' + formId + ' #classStartDate').val() == '' && $('#' + formId + ' #classEndDate').val() != '') {
		if (tt == 'theme1') {
			showMessage(false, 'Please select start date');
		} else {
			showMessageTheme2(0, 'Please select start date', '', true);
		}
		return false;
	} else if ($('#' + formId + ' #classStartDate').val() != '' && $('#' + formId + ' #classEndDate').val() == '') {
		if (tt == 'theme1') {
			showMessage(false, 'Please select end date');
		} else {
			showMessageTheme2(0, 'Please select end date', '', true);
		}
		return false;
	}
	var argument = '?moduleId=' + moduleId + '&schoolId=' + SCHOOL_ID + '&' +decodeURIComponent($('#'+formId).serialize());
	if ($('#mcPlatformSection').length) {
		mcLoadPlatformCounts(formId, moduleId);
	}
	classroomSessionsData(formId, 'classroomSessionsList', moduleId, argument, userId, userRole);
}
function getRequestForClassroomSessionsData(formId, moduleId){
	var data={}
	data["schoolId"]=SCHOOL_ID;
	data["moduleId"]=moduleId;
	data["classCreateFor"]=$('#'+formId+' #classCreateFor').val();
	data["enrollmentType"]=$('#'+formId+' #enrollmentType').val();
	data["standardId"]=$('#'+formId+' #standardId').val();
	data["courseProviderId"]=$('#'+formId+' #courseProviderId').val();
	data["studentName"]=$('#'+formId+' #studentName').val();
	data["studentId"]=$('#'+formId+' #studentId').val();
	data["studentEmailSearch"]=$('#'+formId+' #studentEmailSearch').val() ? $('#'+formId+' #studentEmailSearch').val().trim() : '';
	data["applicationNo"]=$('#'+formId+' #applicationNo').val();
	data["teacherName"]=$('#'+formId+' #teacherName').val();
	data["teacherEmail"]=$('#'+formId+' #teacherEmail').val();
	data["classStatus"]=$('#'+formId+' #classStatus').val();
	data["markStatus"]=$('#'+formId+' #markStatus').val();
	data["classStartDate"]=$('#'+formId+' #classStartDate').val();
	data["classEndDate"]=$('#'+formId+' #classEndDate').val();
	data["classStartTime"]=$('#'+formId+' #classStartTime').val();
	data["classEndTime"]=$('#'+formId+' #classEndTime').val();
	data["sessionId"]=$('#'+formId+' #sessionId').val();
	data["searchBy"]=$('#'+formId+' #searchBy').val();
	data["sortBy"]=$('#'+formId+' #sortBy').val();
	data["pageSize"]=$('#'+formId+' #pageSize').val();
return data;
	
}
function classroomSessionsData(formId, elementId, moduleId, argument, userId, role) {
	customLoader(true);
	//var data = parseUrlToJson(argument);
	$.ajax({
		type: "POST",
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + "/dashboard/student-teacher-sessions-report-data/" + UNIQUEUUID,
		data: JSON.stringify(getRequestForClassroomSessionsData(formId, moduleId)),
		dataType: 'json',
		global: false,
		success: function (data) {
			$('#' + elementId + ' > tbody').html('');
			if (data['status'] == '0' || data['status'] == '2' || data['status'] == '3') {
				if (data['status'] == '3') {
					redirectLoginPage();
				} else {
					if (tt == 'theme1') {
						showMessage(false, data['message']);
					} else {
						showMessageTheme2(0, data['message'], '', true);
					}
				}
			} else {
				$('#manageSessionContentDiv').html(manageClassroomTable(elementId, role));
				if (data.classCancelCutoffHours) {
					CLASS_CANCEL_CUTOFF_HOURS = data.classCancelCutoffHours;
				}
				$('#' + elementId + ' > tbody').append(getClassroomBody(data.sessions, userId, role, data.resetMeetingRights, data.showClassCancelOption));
				generateTinyUrls();
				var isDataTable = $.fn.dataTable.isDataTable('#' + elementId);
				if (isDataTable) {
					$('#' + elementId).dataTable().fnDestroy();
				}
				$('#' + elementId).DataTable({
					"drawCallback": function (settings) {
						$('#' + elementId + ' tbody tr td:first-child').addClass('dtr-control');
					}
				});
				$('#' + elementId + ' tbody tr td:first-child').click(function(){
					setTimeout(function(){
						$(".class-copy-button").prop("disabled", false).css("pointer-events", "").css("opacity", "");
					},500)
				});
			}
			customLoader(false);
			return false;
		},
		error: function (e) {
			if (checkonlineOfflineStatus()) {
				return;
			}
			customLoader(false);
			return false;
		}
	});
}

function classroomSessionsForOther(elementId, argument) {
	var isDataTable = $.fn.dataTable.isDataTable('#' + elementId);
	if (isDataTable) {
		$('#' + elementId).dataTable().fnDestroy();
	}
	$('#' + elementId).DataTable({
		"stateSave": true,
		"searching": true,
		"processing": true,
		"serverSide": true,
		"pagingType": "full",
		"searching": true,
		"pageLength": 10,
		"stateLoadParams": function (settings, data) {
			if (!DEFAULT_SEARCH_STATE) {
				return false;
			}
		},
		"ajax": {
			"url": CONTEXT_PATH + UNIQUEUUID + "/dashboard/student-teacher-sessions-report-data" + argument,
			"data": function (data) {
				console.log('data ' + data)
			}
		},
		"fnRowCallback": function (nRow, aData, iDisplayIndex, iDisplayIndexFull) {
			$(nRow).find('td:eq(3)').css('text-align', 'left');
			$(nRow).find('td:eq(4)').css('text-align', 'left');
			$(nRow).find('td:eq(5)').css('text-align', 'left');
			//$('tr').addClass('success');
		},
		"columns": [
			{ "data": "sno", "name": "sno", "title": "S. No" },
			{ "data": "subjectName", "name": "subjectName", "title": "Course Name" },//standardName
			{ "data": "teacherName", "name": "teacherName", "title": "Teacher Details" },//teacherEmail
			{ "data": "studentName", "name": "studentName", "title": "Student Details" },//studentEmail
			{ "data": "studentDateTime", "name": "studentDateTime", "title": "Student Time Zone" },//studentTimezone studentDaylightResponse
			{ "data": "teacherDateTime", "name": "teacherTimeZone", "title": "Teacher Time Zone" },//teacherTimezone teacherDaylightResponse
			{ "data": "adminDateTime", "name": "adminDateTime", "title": "Admin Time Zone" },//adminDateTime
			{ "data": "recordingUrl", "name": "recordingUrl", "title": "Join/View Class" },
			//{ "data": "moderator", "name" : "moderator", "title" : "Join Class"},
			//{ "data": "attendee", "name" : "attendee", "title" : "Join/View Class As Attendee"},
			{ "data": "attendeeStatus", "name": "attendeeStatus", "title": "Link Generation Status" },
			{ "data": "sessionLink", "name": "sessionLink", "title": "Class Link" },
			{ "data": "sendMail", "name": "sendMail", "title": "Send Mail" },
			{ "data": "markSession", "name": "markSession", "title": "Mark Session" },
			{ "data": "status", "name": "status", "title": "Session Status" },
			{ "data": "createdDate", "name": "createdDate", "title": "Created Date / Booked Date" },//bookedDate
			//        	 { "data": "recordingPublished", "name" : "recordingPublished", "title" : "Action"},
			//        	 { "data": "endMeeting", "name" : "endMeeting", "title" : "End meeting"},
		],
	});
	$('#' + elementId).dataTable().fnSetFilteringEnterPress();
}




function getExtraSessionDetails(elementId, startLimit,  moduleId) {
	var data={};
	data['moduleId']=moduleId;
	data['userId']=USER_ID;
	data['currentPage']=startLimit;
	data['classSearch']=$("#extraDetailSearch").val();
	data['studentId']=$("#extraDetailSearch").val();
	$.ajax({
		type : "POST",
		contentType: APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','get-extra-session-details-data'),
		data : JSON.stringify(data),
		dataType : 'json',
		success : function(data) {
			console.log(data);
			if (data['status'] == '0' || data['status'] == '2' || data['status'] == '3') {
				if(data['status'] == '3'){
					redirectLoginPage();
				}else{
					showMessageTheme2(0, data['message'],'',true);
				}
			} else {
				var html =getExtraClassTblHtml(data);
        		$('.'+elementId).html(html);
				var htmlpage=dataExtraPagging(data, moduleId);
                $(".extraPaging").html(htmlpage);

				
			}
		}
	});
	// var isDataTable = $.fn.dataTable.isDataTable('#' + elementId);
	// if (isDataTable) {
	// 	$('#' + elementId).dataTable().fnDestroy();
	// }
	// $('#' + elementId).DataTable({
	// 	"stateSave": true,
	// 	"searching": true,
	// 	"processing": true,
	// 	"serverSide": true,
	// 	"pagingType": "full",
	// 	"searching": true,
	// 	"pageLength": 10,
	// 	"stateLoadParams": function (settings, data) {
	// 		if (!DEFAULT_SEARCH_STATE) {
	// 			return false;
	// 		}
	// 	},
	// 	"ajax": {
	// 		"url": CONTEXT_PATH + UNIQUEUUID + "/dashboard/extra-session-details-data" + argument,
	// 		"data": function (data) {
	// 			console.log('data ' + data)
	// 		}
	// 	},
	// 	"fnRowCallback": function (nRow, aData, iDisplayIndex, iDisplayIndexFull) {
	// 		$(nRow).find('td:eq(3)').css('text-align', 'left');
	// 		$(nRow).find('td:eq(4)').css('text-align', 'left');
	// 		$(nRow).find('td:eq(5)').css('text-align', 'left');
	// 		//$('tr').addClass('success');
	// 	},
	// 	"columns": [
	// 		{ "data": "sno", "name": "sno", "title": "S. No" },
	// 		{ "data": "studentName", "name": "studentName", "title": "Student Name" },
	// 		{ "data": "studentStringId", "name": "studentStringId", "title": "Student ID" },
	// 		{ "data": "email", "name": "email", "title": "Email" },
	// 		{ "data": "grade", "name": "grade", "title": "Grade" },
	// 		{ "data": "referenceNo", "name": "referenceNo", "title": "Transaction Reference no" },
	// 		{ "data": "paymentDate", "name": "paymentDate", "title": "Payment Date" },
	// 		{ "data": "totalAmount", "name": "totalAmount", "title": "Total Amount" },
	// 		{ "data": "courseDetails", "name": "courseDetails", "title": "Course PlanDetails" },
	// 		//       	 { "data": "attendeeStatus", "name" : "attendeeStatus", "title" : "Link Generation Status"},
	// 		//       	 { "data": "sessionLink", "name" : "sessionLink", "title" : "Session Link"},
	// 		//       	 { "data": "sendMail", "name" : "sendMail", "title" : "Send Mail"},
	// 		//       	 { "data": "markSession", "name" : "markSession", "title" : "Mark Session"},
	// 		//       	 { "data": "status", "name" : "status", "title" : "Session Status"},
	// 		//       	 { "data": "createdDate", "name" : "createdDate", "title" : "Created Date / Booked Date"},//bookedDate
	// 		//       	 { "data": "recordingPublished", "name" : "recordingPublished", "title" : "Action"},
	// 		//       	 { "data": "endMeeting", "name" : "endMeeting", "title" : "End meeting"},

	// 	],
	// });
	// $('#' + elementId).dataTable().fnSetFilteringEnterPress();
}

function toggleFilter(elementID) {
	$('#'+elementID).stop().slideToggle();
}
function saveClassroomSessionMeetingUrl(moduleId, role) {
	submitMeetingForStudentSessionSlots("meetingUrlForm", "SCHOOL", "ADDURL", moduleId, "STUDENT_DOUBT_SESSION", role);
}
function sendClassroomSessionMail(moduleId, role) {
	submitMeetingForStudentSessionSlots("sendMailForm", "SCHOOL", "SENDMAIL", moduleId, "showCanSTUDENT_DOUBT_SESSION", role);
}
function publishClassroomSession(moduleId, role) {
	submitMeetingForStudentSessionSlots("publishRecordForm", "SCHOOL", "PUBLISH_RECORD", moduleId, "STUDENT_DOUBT_SESSION", role);
}
function revokeClassroomSession(moduleId, role) {
	submitMeetingForStudentSessionSlots("revokeForm", "SCHOOL", "REVOKE", moduleId, "STUDENT_DOUBT_SESSION", role);
}
function updateClassroomSession(moduleId, role) {
	var selectedResult = $('#meetingResult').val();
	if (selectedResult == "N/A" || selectedResult == "") {
		showMessage(true, 'Please Choose Mark Session');
	} else if ((selectedResult == 'Cancelled' || selectedResult == 'Reschedule Session') && $.trim($('#updateMeetingResultForm #meetingReason').val()) == '') {
		showMessageTheme2(0, 'Please enter the reason.', '', true);
	} else if (selectedResult == 'Cancelled') {
		showWarningMessage('Are you sure you want to cancel class? Once cancelled, you would not be able to change class status again.', 'submitMeetingForStudentSessionSlots("updateMeetingResultForm","SCHOOL","UPDATE",' + moduleId + ', "STUDENT_DOUBT_SESSION", \'' + role + '\')');
	} else {
		submitMeetingForStudentSessionSlots("updateMeetingResultForm", "SCHOOL", "UPDATE", moduleId, "STUDENT_DOUBT_SESSION", role);
	}
}
function validateRequestForSubmitMeetingForStudentSessionSlots(formId, moduleId, controllType) {
	if (controllType == 'UPDATE') {
		if ($('#meetingResult').val() == '' || $('#meetingResult').val() == undefined) {
			if (tt == 'theme1') {
				showMessage(true, 'Session Status is required');
			} else {
				showMessageTheme2(0, 'Session Status is required', '', true);
			}
			return false;
		}
	} else if (controllType == 'ADDURL') {
		if ($('#meetingUrl').val() == '' || $('#meetingUrl').val() == undefined) {
			if (tt == 'theme1') {
				showMessage(true, 'Class Link is required');
			} else {
				showMessageTheme2(0, 'Class Link is required', '', true);
			}
			return false;
		}
	}
	return true;
}
function submitMeetingForStudentSessionSlots(formId, moduleId, controllType, roleModuleId, requestType, role) {

	$(".meetingSave").prop("disabled", true);
	hideMessageTheme2('');
	if (!validateRequestForSubmitMeetingForStudentSessionSlots(formId, moduleId, controllType)) {
		$(".meetingSave").prop("disabled", true);
		return true;
	}
	$.ajax({
		type: "POST",
		contentType: APPLICATION_JSON_VALUE,
		url: getURLFor('dashboard', 'meetingslots-new-submit'),
		data: JSON.stringify(getRequestForSubmitMeetingForStudentSessionSlots(formId, moduleId, controllType, requestType)),
		dataType: 'json',
		success: function (data) {
			if (data['status'] == '0' || data['status'] == '2') {
				$(".meetingSave").prop("disabled", false);
				if (tt == 'theme1') {
					showMessage(true, data['message']);
				} else {
					showMessageTheme2(0, data['message'], '', true);
				}
			} else {

				if (tt == 'theme1') {
					showMessage(false, data['message']);
				} else {
					showMessageTheme2(1, data['message'], '', true);
				}
				if (requestType == 'COUNSELORMEET') {
					if ("ADD" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#teacherMeetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'counselor-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'counselor-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
					$('body').removeClass('modal-open');
				} else if (requestType == 'REQUESTDEMO') {
					if ("ADD" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#teacherMeetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'student-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'student-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
					$('body').removeClass('modal-open');
				} else if (requestType == 'CONNECTMEET') {
					if ("ADD" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#teacherMeetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'Connect-to-impact-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'Connect-to-impact-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
					$('body').removeClass('modal-open');
				} else {
					if (controllType == 'ADD') {
						$('#teacherMeetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'create-manage-sessions', ''); }, 1000);
					}
					else if (controllType == 'UPDATE') {
						meetingId = $('#updateMeetingResultForm #meetingId').val();
						userId = $('#updateMeetingResultForm #userId').val();
						meetingCurStatus = $('#updateMeetingResultForm #meetingCurStatus').val();
						meetingResult = $('#updateMeetingResultForm #meetingResult').val();
						if(meetingResult == "Reschedule Session"){
							meetingResult ="Reschedule Class";
						}
						var statusCell = $('.markSession' + meetingId);
						// Same look as the table (mcStatusCellHtml in manageClassesContent.js): status, then the buttons.
						var savedResult = $('#updateMeetingResultForm #meetingResult').val();
						var savedActions = [];
						if ('TEACHER' != role && savedResult != 'Cancelled') {
							savedActions.push(mcStatusButton('updateStatus' + meetingId, 'meetingResultModal(' + meetingId + ',' + userId + ',\'' + savedResult + '\',\'' + meetingCurStatus + '\',\'' + role + '\',\'' + statusCell.attr('data-showClassCancelOption') + '\',\'' + statusCell.attr('data-meeting-type') + '\')', 'Change', 'fa-pencil-alt', 'btn-outline-primary'));
						}
						if ('TEACHER' != role && 'STUDENT' != role && 'PARENT' != role) {
							savedActions.push(mcStatusButton('', 'showClassHistory(\'class\', ' + meetingId + ')', 'History', 'fa-history', 'btn-outline-secondary'));
						}
						statusCell.html(mcStatusCellHtml(mcStatusBadge(savedResult), savedActions));

						$('#updateMeetingResultModal').modal('toggle');
						$('#' + formId)[0].reset();
					} else if (controllType == 'ADDURL') {
						meetingId = $('#meetingUrlForm #meetingId').val();
						mailSendStatus = $('#meetingUrlForm #mailSendStatus').val();
						userId = $('#meetingUrlForm #userId').val();
						meetingUrl = $('#meetingUrlForm #meetingUrl').val();
						remarks = $('#meetingUrlForm #remarks').val();
						var joinClass = '<a id="joinClass' + meetingId + '" href="' + meetingUrl + '" target="_blank"><i data-toggle="tooltip" title="Join class" class="fa fa-video"></i></a>';
						var viewComment = '<a id="_createLink' + meetingId + '" href="javascript:void(0);" onclick="meetingUrlModalTeacher(' + meetingId + ',' + userId + ',\'' + meetingUrl + '\',\'' + mailSendStatus + '\',\'' + remarks + '\')"><i data-toggle="tooltip" title="View Comments" class="fa fa-eye"></i></a>';

						$('.linkStatus' + meetingId).html('External Link Added');
						$('.joinView' + meetingId).html(joinClass + ' | ' + viewComment)
						var sendMail = '<a id="sendMail' + meetingId + '" href="javascript:void(0);" onclick="sendMailModel(' + meetingId + ',' + userId + ',\'' + meetingUrl + '\',\'N\')"><i data-toggle="tooltip" title="Send Mail" class="fa fa-paper-plane"></i></a>';
						$('.classAction' + meetingId).html(sendMail + ' | ' + $('.classAction' + meetingId).html());

						$('#meetingUrlModal').modal('toggle');
						$('#' + formId)[0].reset();
					} else if (controllType == 'SENDMAIL') {
						meetingId = $('#sendMailForm #meetingId').val();
						userId = $('#sendMailForm #userId').val();
						$('#updateStatus' + meetingId).before('<i data-toggle="tooltip" title="Mail Already Sent" class="fa fa-check"></i>|');
						$('#updateStatus' + meetingId).html('<i data-toggle="tooltip" title="ReSend Mail" class="fa fa-paper-plane"></i>');
						$('#sendMailModal').modal('toggle');
						$('#' + formId)[0].reset();
					} else if (controllType == 'PUBLISH_RECORD') {
						$('#publishRecordModal').modal('toggle');
						$('#' + formId)[0].reset();
					} else if (controllType == 'REVOKE') {
						$('#revokeModal').modal('toggle');
						$('#' + formId)[0].reset();
						// if(moduleId=='SCHOOL'){
						// 	setTimeout(function(){ callDashboardPageSchool(roleModuleId,'student-teacher-sessions'); }, 1000);
						// }else {
						// 	setTimeout(function(){ callDashboardPageTeacher(roleModuleId,'create-manage-sessions',''); }, 1000);
						// }
					} else if (controllType == 'RESET') {
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'student-teacher-sessions'); }, 1000);
					}
				}
			}
			return false;
		}
	});
}

function getRequestForSubmitMeetingForStudentSessionSlots(formId, moduleId, controllType, requestType) {
	var request = {};
	var authentication = {};
	var dashboardCommonDTO = {}
	var meetingSlotDTOList = [];

	if (controllType == 'ADD') {
		//		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		//
		//		meetingSlotDTO['timezone'] = $('#countryTimezoneId option:selected').attr('custom_timezone_id');
		//		meetingSlotDTO['timeZoneCheck'] = $('#countryTimezoneId').val().trim();
		//		var meetDate = $("#"+formId+" #meetingDate").val().trim();
		//		meetDate = meetDate.split("-");
		//		meetingDate = meetDate[2]+"-"+meetDate[0]+"-"+meetDate[1];
		//
		//		meetingSlotDTO['meetingDate'] = meetingDate;
		//
		//		meetingSlotDTO['weekID'] = $("#"+formId+" #weekPickerId").val().trim();
		//		var startTime = $("#"+formId+" #startTime").val().trim();
		//		meetingSlotDTO['startTime'] = startTime;
		//
		//		var interval = $("#"+formId+" #timeInterval option:selected").val().trim();
		//		var endTime= new Date("2016/09/12 "+startTime+":00");
		//		endTime.setMinutes(endTime.getMinutes() + parseInt(interval));
		//		endTime = endTime.getHours()+":"+endTime.getMinutes();
		//
		//		meetingSlotDTO['endTime'] = endTime;
		//		meetingSlotDTO['subject'] = "STUDENT_DOUBT_SESSION";
		//		meetingSlotDTO['status'] = "0";

		$("#" + formId + " .slotDate").each(function () {
			var enabledTimeSlotsDTO = [];
			meetingSlotDTO = {};
			meetingSlotDTO['meetingType'] = requestType;//"STUDENT_DOUBT_SESSION";
			meetingSlotDTO['timezone'] = $("#" + formId + " #timeZoneId").val();
			meetingSlotDTO['weekCount'] = $("#" + formId + " #weekCount").val();
			meetingSlotDTO['inActDate'] = $("#" + formId + " #inActDate").val();
			meetingSlotDTO['dateCategory'] = $("#" + formId + " #dateCategory").val();
			if ($("#" + formId + " #slotCtFor").length > 0) {
				meetingSlotDTO['slotCtFor'] = $("#" + formId + " #slotCtFor").val().trim();
			}
			var meetDate = $(this).attr('data-text');
			meetDate = meetDate.split("-");
			meetingDate = meetDate[2] + "-" + meetDate[0] + "-" + meetDate[1];
			meetingSlotDTO['meetingDate'] = meetingDate;
			meetingSlotDTO['subject'] = requestType;

			$("#" + formId + " .slotTime" + $(this).attr('id')).each(function () {
				enabledTimeSlots = {};
				enabledTimeSlots['dayTime1'] = $(this).attr("data-starttime");
				enabledTimeSlots['dayTime2'] = $(this).attr("data-endtime");
				enabledTimeSlotsDTO.push(enabledTimeSlots);
			});
			meetingSlotDTO['enabledTimeSlotsDTO'] = enabledTimeSlotsDTO;
			meetingSlotDTOList.push(meetingSlotDTO);
		});
	} else if (controllType == 'UPDATE') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = $("#" + formId + " #meetingId").val().trim();
		meetingSlotDTO['meetingResult'] = $("#" + formId + " #meetingResult option:selected").val().trim();
		meetingSlotDTO['reason'] = $.trim($("#" + formId + " #meetingReason").val());
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	} else if (controllType == 'RESET') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = formId;
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	} else if (controllType == 'ADDURL') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = $("#" + formId + " #meetingId").val().trim();
		meetingSlotDTO['meetingUrl'] = $("#" + formId + " #meetingUrl").val().trim();
		meetingSlotDTO['urlRemarks'] = escapeCharacters($("#" + formId + " #remarks").val().trim());
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	} else if (controllType == 'SENDMAIL') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = $("#" + formId + " #meetingId").val().trim();
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	} else if (controllType == 'PUBLISH_RECORD') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = $("#" + formId + " #meetingId").val().trim();
		meetingSlotDTO['meetingStrId'] = $("#" + formId + " #meetingStrId").val().trim();
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	} else if (controllType == 'REVOKE') {
		meetingSlotDTO = {};
		meetingSlotDTO['controllType'] = controllType;
		meetingSlotDTO['meetingType'] = "STUDENT_DOUBT_SESSION";
		meetingSlotDTO['meetingId'] = $("#" + formId + " #meetingId").val().trim();
		meetingSlotDTO['meetingStrId'] = $("#" + formId + " #meetingStrId").val().trim();
		meetingSlotDTO['userType'] = moduleId;
		meetingSlotDTOList.push(meetingSlotDTO);
	}

	dashboardCommonDTO['meetingSlotDTO'] = meetingSlotDTOList;
	request['dashboardCommonDTO'] = dashboardCommonDTO;
	// requestData['dashboardCommonDTO'] = dashboardCommonDTO;
	authentication['hash'] = getHash(); authentication['schoolId'] = SCHOOL_ID;
	authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = moduleId;
	authentication['userId'] = USER_ID;
	request['authentication'] = authentication;
	//request['requestData'] = requestData;

	return request;
}

function getMinutesToClassStart(meetingId) {
	var cell = $('.markSession' + meetingId);
	var minutes = cell.attr('data-minutes-to-start');
	var loadedAt = cell.attr('data-loaded-at');
	if (minutes === undefined || minutes === null || minutes === '' || minutes === 'null' || minutes === 'undefined') {
		return null;
	}
	return parseInt(minutes, 10) - Math.floor((Date.now() - parseInt(loadedAt, 10)) / 60000);
}

function toggleMeetingReason() {
	var result = $('#updateMeetingResultForm #meetingResult').val();
	if (result == 'Cancelled' || result == 'Reschedule Session') {
		$('#updateMeetingResultForm .meeting-reason-group').show();
	} else {
		$('#updateMeetingResultForm .meeting-reason-group').hide();
	}
	$('#updateMeetingResultForm .late-cancel-note').remove();
	var meetingId = $('#updateMeetingResultForm #meetingId').val();
	var minutes = getMinutesToClassStart(meetingId);
	var classType = $('#updateMeetingResultForm').attr('data-class-type');
	// A teacher's cancel always gives the class back (only an admin's late cancel keeps it), so no warning for teachers.
	var byTeacher = $('#updateMeetingResultForm').attr('data-by-teacher') == 'Y';
	if (result == 'Cancelled' && !byTeacher && minutes !== null && minutes > 0 && minutes < CLASS_CANCEL_CUTOFF_HOURS * 60 && (classType == '' || classType == 'STUDENT_DOUBT_SESSION' || classType === undefined)) {
		$('#updateMeetingResultForm #meetingResult').after('<p class="late-cancel-note mt-2 mb-0 p-2 rounded font-weight-bold" style="background:#fff3cd;color:#212529">This class is within ' + CLASS_CANCEL_CUTOFF_HOURS + ' hours of its start. Cancelling now will not return the class to the student.</p>');
	}
}

function meetingResultModal(meetingId, userId, meetingresult, meetingCurStatus, role, showClassCancelOption, classType) {
	$('#updateMeetingResultModal').modal('show');
	$('#updateMeetingResultForm #userId').val(userId);
	$('#updateMeetingResultForm #meetingId').val(meetingId);
	$('#updateMeetingResultForm #meetingCurStatus').val(meetingCurStatus);
	$('#updateMeetingResultForm #meetingReason').val('');
	$('#updateMeetingResultForm').attr('data-class-type', classType || '');

	var isTeacher = 'TEACHER' == role;
	$('#updateMeetingResultForm').attr('data-by-teacher', isTeacher ? 'Y' : 'N');
	var isPTM = (classType == 'PTM' || classType == 'Parent Teacher Meeting');
	var cancelOnly = isPTM || classType == 'CUSTOM' || classType == 'DEMO_TRANSLATION';
	var minutesToStart = getMinutesToClassStart(meetingId);
	var started = minutesToStart !== null && minutesToStart <= 0;
	var canCancel = minutesToStart === null || minutesToStart > 0;
	if (isTeacher) {
		// showClassCancelOption is Y for a teacher when SETTINGS TEACHER-CLASS-CANCEL-RIGHTS is Y.
		canCancel = canCancel && (isPTM || classType == 'CUSTOM' || showClassCancelOption == 'Y');
	} else {
		canCancel = canCancel && showClassCancelOption == 'Y';
	}

	var html = '<option value="" selected>Select Status</option>';
	if (!cancelOnly && (minutesToStart === null || started)) {
		html += '<option value="Reschedule Session">Reschedule Class</option>';
	}
	html += '<option value="Missed by Student">Missed by Student</option>';
	if (!isTeacher && !cancelOnly) {
		html += '<option value="Missed by Teacher">Missed by Teacher</option>';
	}
	html += '<option value="Completed">Completed</option>';
	if (canCancel) {
		html += '<option value="Cancelled">' + (isPTM ? 'Cancel Meeting' : 'Cancel Class') + '</option>';
	}
	$('#updateMeetingResultForm #meetingResult').html(html);
	if (meetingresult != '' && $('#updateMeetingResultForm #meetingResult option[value="' + meetingresult + '"]').length) {
		$('#updateMeetingResultForm #meetingResult').val(meetingresult);
	}
	toggleMeetingReason();
}

function meetingUrlModalTeacher(meetingId, userId, meetingUrl, mailSendStatus, urlRemarks) {
	if (meetingUrl == 'N/A') {
		meetingUrl = ''
	}
	if (mailSendStatus == 'N/A') {
		mailSendStatus = 'N'
	}
	if (urlRemarks == 'N/A') {
		urlRemarks = ''
	}
	$('#meetingUrlForm #meetingUrl').attr('disabled', false);
	$('#meetingUrlForm #remarks').attr('disabled', false);
	$('#meetingUrlForm #saveMeetingUrl').show();
	$('#meetingUrlForm #note').show();

	$('#meetingUrlModal').modal('show');
	$('#meetingUrlForm #meetingId').val(meetingId);
	$('#meetingUrlForm #userId').val(userId);
	$('#meetingUrlForm #meetingUrl').val(meetingUrl);
	$('#meetingUrlForm #mailSendStatus').val(mailSendStatus);
	$('#meetingUrlForm #remarks').val(urlRemarks);
	if (mailSendStatus == 'Y' || meetingUrl != '') {
		$('#meetingUrlForm #meetingUrl').attr('disabled', true);
		$('#meetingUrlForm #remarks').attr('disabled', true);
		$('#meetingUrlForm #saveMeetingUrl').hide();
		$('#meetingUrlForm #note').hide();
	}
}


function submitRequestDemoMeetingSlots(formId, moduleId, controllType, meetingId, requestType, roleModuleId, userId) {
	hideMessage('');
	console.log("submitRequestDemoMeetingSlots ", requestType);
	if (!validateRequestDemoMeetingSlots(formId, moduleId, controllType, requestType)) {
		return false;
	}
	$.ajax({
		type: "POST",
		contentType: APPLICATION_JSON_VALUE,
		url: getURLFor('dashboard', 'meetingslots-submit'),
		data: JSON.stringify(getRequestForSubmitRequestDemoMeetingSlots(formId, moduleId, controllType, meetingId, requestType, userId)),
		dataType: 'json',
		cache: false,
		timeout: 600000,
		success: function (data) {
			if (data['status'] == '0' || data['status'] == '2' || data['status'] == '3') {
				if (data['status'] == '3') {
					redirectLoginPage();
				} else {
					if (tt == 'theme1') {
						showMessage(false, data['message']);
					} else {
						showMessageTheme2(0, data['message'], '', true);
					}
				}
			} else {
				if (requestType == 'COUNSELORMEET') {
					if ("ADD" == controllType) {
						showMessage(false, data['message']);
						$('#meetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'counselor-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						showMessage(false, data['message']);
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'counselor-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
				} else if (requestType == 'REQUESTDEMO') {
					if ("ADD" == controllType) {
						showMessage(false, data['message']);
						$('#meetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'student-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						showMessage(false, data['message']);
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'student-meet-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
				} else if (requestType == 'CONNECTMEET') {
					if ("ADD" == controllType) {
						showMessage(false, data['message']);
						$('#meetingSlotsModal').modal('toggle');
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'Connect-to-impact-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					} else if ("EDIT" == controllType) {
						showMessage(false, data['message']);
						$('#' + formId)[0].reset();
						setTimeout(function () { callDashboardPageSchool(roleModuleId, 'Connect-to-impact-slot', '', '?moduleId=' + roleModuleId + '&requestType=' + requestType); }, 1000);
					}
				} else {
					if ("EDIT" == controllType) {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(1, data['message'], '', true);
						}
						// if($('#'+formId).length>0){
						// 	$('#'+formId)[0].reset();
						// }
						$('#classrommTr' + meetingId).remove();
						//setTimeout(function(){ callDashboardPageSchool(roleModuleId, 'create-manage-sessions','',''); }, 1000);
					}
				}
			}
			return false;
		}
	});
}

function getRequestForSubmitRequestDemoMeetingSlots(formId, moduleId, controllType, meetingId, requestType, userId) {
	var request = {};
	var authentication = {};
	var requestData = {};
	var meetingSlotDTO = {};
	if ("ADD" == controllType) {
		meetingSlotDTO['meetingType'] = requestType;
		var meetDate = $("#" + formId + " #meetingDate").val();
		meetDate = meetDate.split("-");
		meetingDate = meetDate[2] + "-" + meetDate[0] + "-" + meetDate[1];
		meetingSlotDTO['meetingDate'] = meetingDate;
		var startTime = $("#" + formId + " #startTime").val();
		var interval = $("#" + formId + " #timeInterval option:selected").val();
		meetingSlotDTO['startTime'] = startTime;

		var endTime = new Date("2016/09/12 " + startTime + ":00");
		endTime.setMinutes(endTime.getMinutes() + parseInt(interval));
		endTime = endTime.getHours() + ":" + endTime.getMinutes();

		meetingSlotDTO['endTime'] = endTime;
		meetingSlotDTO['subject'] = requestType;
		meetingSlotDTO['status'] = "0";
		meetingSlotDTO['controllType'] = controllType;
	} else if ("EDIT" == controllType) {
		meetingSlotDTO['meetingType'] = requestType;
		meetingSlotDTO['meetingId'] = meetingId;
		meetingSlotDTO['controllType'] = controllType;
	}
	authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = moduleId;
	authentication['userId'] = userId;//$("#teacherMeetingSlotsForm #userId").val();
	request['authentication'] = authentication;
	request['meetingSlotDTO'] = meetingSlotDTO;
	return request;
}

function advanceManageClassroomSearchReset(formId) {
	$('#' + formId)[0].reset();
	$('#' + formId + ' #standardId, #' + formId + ' #classStatus,#' + formId + ' #markStatus').val("").trigger("change");
	$('#sortBy').val("ASC").trigger("change");
	$('#mcPlatformCards .mu-platform-card').removeClass('active');
}

// Per-learning-program class counts for the current filters (learning-program filter and page
// size ignored server-side); a program with no matching classes is absent from the response -> 0.
function mcLoadPlatformCounts(formId, moduleId) {
	$.ajax({
		type: "POST",
		contentType: APPLICATION_JSON_VALUE,
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + "/dashboard/student-teacher-sessions-platform-counts/" + UNIQUEUUID,
		data: JSON.stringify(getRequestForClassroomSessionsData(formId, moduleId)),
		dataType: 'json',
		global: false,
		success: function (resp) {
			if (!resp || resp.status != "1") {
				return;
			}
			var counts = resp.counts || {};
			$('#mcPlatformCards .mu-platform-card').each(function () {
				var type = this.getAttribute('data-enroll-type');
				$('#mcPlatformCount-' + type).text(counts[type] || 0);
			});
			$('#mcPlatformTotalCount').text(resp.total != null ? resp.total : 0);
			$('#mcPlatformSection').show();
		}
	});
}

function showAggrigatorStatusPopup(message, status, aggregatorId, aggrigatorUserId, aggrigatorMeetingVendor, userKey, groupId) {
	$('#aggregatorId').val(aggregatorId);
	$('#aggrigatorUserId').val(aggrigatorUserId);
	$('#aggrigatorMeetingVendor').val(aggrigatorMeetingVendor);
	$('#aggrigatorCurrentStatus').val(status);
	$('#userKey').val(status);
	$('#groupId').val(status);
	if (status == "activate" || status == "active") {
		$('#aggrigatorStatusIcon').html('<i class="fa fa-user-plus text-primary fa-4x"></i>');
		$('#showMessageCreateUser .modal-header').addClass('bg-primary').removeClass('bg-danger, bg-success');
		$("#resetAggregatorWarningNo").text("Create").addClass('btn-primary').removeClass('btn-danger,btn-success');
	} else if (status == "inactive" || status == "unlink") {
		$('#aggrigatorStatusIcon').html('<i class="fa fa-times text-danger fa-4x"></i>');
		$('#showMessageCreateUser .modal-header').addClass('bg-danger').removeClass('bg-success, bg-primary');
		$("#resetAggregatorWarningNo").text("Unlink").addClass('btn-danger').removeClass('btn-success, btn-primary');;
	} else if (status == "create") {
		$('#aggrigatorStatusIcon').html('<i class="fa fa-check text-success fa-4x"></i>');
		$('#showMessageCreateUser .modal-header').addClass('bg-success').removeClass('bg-danger, bg-primary');
		$("#resetAggregatorWarningNo").text("Create").addClass('btn-success').removeClass('btn-danger, btn-primary');
	}
	$('#aggrigatorStatus').html(message);
	$('#aggregatorUserModel').modal('show');
}

function saveUpdateAggregatorUser(callFrom, moduleId) {
	var aggregatorId = $('#aggregatorId').val();
	var aggrigatorUserId = $('#aggrigatorUserId').val();
	var aggrigatorMeetingVendor = $('#aggrigatorMeetingVendor').val();
	var aggrigatorCurrentStatus = $('#aggrigatorCurrentStatus').val();
	var userKey = $('#userKey').val();
	var groupId = $('#groupId').val();
	var data = {};
	data['meetingVendor'] = aggrigatorMeetingVendor;
	data['userId'] = aggrigatorUserId;
	data['UNIQUEUUID'] = UNIQUEUUID;
	if (gotoMeetingId == '' || gotoMeetingId == '0') {
		$.ajax({
			type: "POST",
			contentType: APPLICATION_JSON_VALUE,
			url: getURLForHTML('gotomeeting', 'createUser'),
			data: JSON.stringify(data),
			dataType: 'json',
			success: function (data) {
				if (data['status'] == '0' || data['status'] == '2' || data['status'] == '3') {
					if (data['status'] == '3') {
						redirectLoginPage();
					} else {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(0, data['message'], '', true);
						}
					}
				} else {
					if ('manageSession' == callFrom) {
						var createGotoUserResponseDTO = data.createGotoUserResponseDTO;
						var zoomCommand = getZoomCommandContent('A', createGotoUserResponseDTO.id, aggrigatorUserId, createGotoUserResponseDTO.key, createGotoUserResponseDTO.groupId);
						$('#aggrigatorUserId_' + aggrigatorUserId).html(zoomCommand);
					}
					showMessage(true, data['message']);
				}
			}
		});
	} else {
		$.ajax({
			type: "POST",
			contentType : APPLICATION_JSON_VALUE,
			url: getURLForHTML('gotomeeting', 'update-goto-meeting-user'),
			data: JSON.stringify({"gotoMeetingUserId" : aggregatorId}),
			dataType: 'json',
			success: function (data) {
				if (data['status'] == '0' || data['status'] == '2' || data['status'] == '3') {
					if (data['status'] == '3') {
						redirectLoginPage();
					} else {
						if (tt == 'theme1') {
							showMessage(false, data['message']);
						} else {
							showMessageTheme2(0, data['message'], '', true);
						}
					}
				} else {
					if ('manageSession' == callFrom) {
						var gotoMeetingUserDTO = data.gotoMeetingUserDTO;
						var zoomCommand = getZoomCommandContent(gotoMeetingUserDTO.status, aggregatorId, aggrigatorUserId);
						$('#aggrigatorUserId_' + aggrigatorUserId).html(zoomCommand);
					}
					showMessage(true, data['message']);
				}
			}
		});
	}
}