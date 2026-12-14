function getPaymentReportContent(){
	$('#dashboardContentInHTML').html(paymentReport());
	paymentReportEventLoad()
}

function paymentFeeMode(){
	try{
		var ps = $('#paymentStatus').val() || [];
		var hasODUE = ps.indexOf('ODUE') !== -1;
		var hasDUE = ps.indexOf('DUE') !== -1;
		if(hasODUE && !hasDUE){ return 'ODUE'; }
		if(hasDUE && !hasODUE){ return 'DUE'; }
		return '';
	}catch(e){
		return '';
	}
}

function paymentFeeClass(overDue){
	var od = Number(overDue || 0);
	var mode = paymentFeeMode();
	if(mode === 'ODUE'){ return 'text-danger'; }
	if(mode === 'DUE'){ return 'text-success'; }
	return (od > 0 ? 'text-success' : 'text-danger');
}

function paymentFeeText(overDue){
	var od = Number(overDue || 0);
	var mode = paymentFeeMode();
	if(mode === 'ODUE'){ return 'Overdue by ' + Math.abs(od); }
	if(mode === 'DUE'){ return 'Scheduled in ' + Math.abs(od); }
	return (od > 0 ? ('Scheduled in ' + Math.abs(od)) : ('Overdue by ' + od));
}

function getPaymentReportWhatsAppContact(item){
	var dto = item.updateProfileStudentDTO || {};
	var phone = '';
	if(dto.guardianContactCodeNo && dto.guardianContactNo){
		phone = dto.guardianContactCodeNo + ' ' + dto.guardianContactNo;
	}else if(dto.guardianWorkCodeNo && dto.guardianWorkContactNo){
		phone = dto.guardianWorkCodeNo + ' ' + dto.guardianWorkContactNo;
	}else if(dto.phoneCode && dto.phoneNo){
		phone = dto.phoneCode + ' ' + dto.phoneNo;
	}
	return {
		name: dto.guardianName || item.studentName || '',
		phone: phone
	};
}

function getPaymentReportWhatsAppButton(name, phone, className){
	if(!phone){
		return '';
	}
	return `&nbsp;<a href='javascript:void(0)' class='${className || 'ml-1 text-success'}' onclick="return openWhatsAppChatInFrame('${paymentReportEscapeSingleQuote(name || '')}','${paymentReportEscapeSingleQuote(phone)}')" data-toggle="tooltip" data-placement="top" data-original-title="Open WhatsApp chat"><img src="${PATH_FOLDER_IMAGE2}watsapp-icon.png" width="16px" alt="WhatsApp"/>&nbsp;</a>`;
}

function paymentReport(){
	var html =
	'<div class="w-100">'
		+'<div class="main-card mb-3">'
			+'<div class="full">'
				+'<div class="d-flex justify-content-between align-items-center mb-3">'
					+'<h5 class="text-primary font-weight-semi-bold">STUDENT LIST</h5>'
					+'<div id="userActivtyTimerWrapper"></div>'
				+'</div>'
				+'<div class="d-flex border-bottom full pb-2 border-primary">'
					+'<div class="search full mr-auto" style="max-width:450px">'
						+'<input type="text" id="studentName"  placeholder="Search by Student Name, Email, Country/ City or Student-Id" class="form-control border-0 text-primary" style="background: #f0f9ff;"/>'
					+'</div>'
					+'<button class=" btn btn-primary  text-white  btn-full-mobile mr-2" onclick="getWatiBroadcastTemplates(\'WATI\')">Wati Broadcast</button>'
					+'<button class=" btn btn-success text-white  btn-full-mobile mr-2" onclick="getWatiBroadcastTemplates(\'GUPSHUP\')">Gupshup Broadcast</button>'
					+'<button class=" btn btn-primary  text-white  btn-full-mobile mr-2" onclick="getWatiLogsFilterRecords()">Broadcast Logs</button>'
					+'<button class=" btn btn-focus text-white btn-full-mobile mr-2" onclick="getEmailBroadcastTemplates()">Email Broadcast</button>'
					+'<button class=" btn btn-focus text-white btn-full-mobile mr-2" onclick="getMailLogsFilterRecords()">Email Logs</button>'
					+'<div class="filter-btn ml-2 d-inline-flex align-items-center">'
						+'<a href="javascript:void(0)" class="btn btn-outline-primary mr-1 showFilterForm" >'
							+'<i class="fa fa-filter"></i>'
						+'</a>'
						// +'<a href="javascript:void(0)" class="btn btn-outline-primary" onclick="downloadStudentPaymentReport(\'\',false,1)">'
						// 	+'<i class="fa fa-download"></i>'
						// +'</a>'
					+'</div>'
				+'</div>'
				+filterStudentPaymentReportForm()
			+'</div>'
			+'<div class="row m-0" id="consolidate">'
				
			+'</div>'
			+updateRefferelCode()
			+'<div class="full mt-2 overflow-x-auto" id="studentPaymentReport">'
			+'<div id="selectStudentAllDiv" class="hidden"><input type="checkbox" id="selectStudentAll" class="ml-2">&nbsp; All</div>'
			+'<input type="hidden" name="studentIdMove" id="studentIdMove" value="">'
				+'<table id="studentPaymentReportTable" class="table table-hover table-striped table-bordered">'
					// +'<thead>'
					// 	+'<tr>'
					// 		+'<th>&nbsp;</th>'
					// 	+'</tr>'
					// +'</thead>'
					+'<tbody>'
					+'</tbody>'
				+'</table>'
				+'<div class="full mt-2">'
					+'<ul id="pagination" class="pagination-sm"></ul>'
				+'</div>'
			+'</div>'
		+'</div>'
	+'</div>'
		+deleteWarning();
	return html;
}
function paymentReportTabNavigation(item, activeTabKey){
	var studentStandardId = item.studentStandardId;
	var userId = item.userId;
	var activeKey = activeTabKey || 'summary';
	var tabs = [
		{ index: 0, key: 'summary', label: 'Summary' },
		{ index: 1, key: 'basic-detail', label: 'Basic Detail' },
		{ index: 2, key: 'parent-detail', label: 'Parent Detail' },
		{ index: 3, key: 'contact-info', label: 'Contact Info' },
		{ index: 4, key: 'academic-detail', label: 'Academic Detail' },
		{ index: 5, key: 'payment', label: 'Payment' },
		{ index: 6, key: 'communication-log', label: 'Communication Log' },
		{ index: 7, key: 'log-reports', label: 'Log Reports' }
	];
	var html = '';
	for (var t = 0; t < tabs.length; t++) {
		var tab = tabs[t];
		var activeClass = tab.key === activeKey ? ' active' : '';
		html += `<li class="nav-item"><a data-toggle="tab" href="#tab-eg5-${tab.index}${studentStandardId}" id="payment-report-tab-${tab.key}-${studentStandardId}" data-tab-key="${tab.key}" data-student-standard-id="${studentStandardId}" data-user-id="${userId}" class="nav-link show payment-report-tab-link${activeClass}">${tab.label}</a></li>`;
	}
	return html;
}

function paymentReportLazyTabPlaceholder(title){
	return `<div class="text-center text-muted py-4 payment-report-tab-placeholder">Click ${title} to load data.</div>`;
}

function paymentReportDomValue(value){
	if(value === null || value === undefined){
		return '';
	}
	var text = String(value).trim();
	if(text === '' || text.toLowerCase() === 'null' || text.toLowerCase() === 'undefined' || text === 'N/A'){
		return '';
	}
	return text;
}

function paymentReportJoinContact(code, number){
	var left = paymentReportDomValue(code);
	var right = paymentReportDomValue(number);
	return (left + ' ' + right).trim();
}

function paymentReportHiddenContactMeta(item){
	var profile = item.updateProfileStudentDTO || {};
	return `<div class="d-none payment-report-hidden-meta">
		<span class="field-value trans5s parent-email-${item.userId}" useremail="${paymentReportDomValue(profile.guardianEmail)}">${paymentReportDomValue(profile.guardianEmail)}</span>
		<span class="field-value trans5s parent-phone-${item.userId}" number="${paymentReportJoinContact(profile.guardianContactCodeNo, profile.guardianContactNo)}">${paymentReportJoinContact(profile.guardianContactCodeNo, profile.guardianContactNo)}</span>
		<span class="field-value trans5s parent-phone-alt-${item.userId}" number="${paymentReportJoinContact(profile.guardianWorkCodeNo, profile.guardianWorkContactNo)}">${paymentReportJoinContact(profile.guardianWorkCodeNo, profile.guardianWorkContactNo)}</span>
		<span class="field-value trans5s student-email-${item.userId}" useremail="${paymentReportDomValue(profile.emailId)}">${paymentReportDomValue(profile.emailId)}</span>
		<span class="field-value trans5s student-phone-${item.userId}" number="${paymentReportJoinContact(profile.phoneCode, profile.phoneNo)}" isdnumber="${paymentReportDomValue(profile.phoneCode)}">${paymentReportJoinContact(profile.phoneCode, profile.phoneNo)}</span>
		<span class="field-value trans5s student-phone-alt-${item.userId}" number="${paymentReportJoinContact(profile.altPhoneCode, profile.altPhoneNo)}">${paymentReportJoinContact(profile.altPhoneCode, profile.altPhoneNo)}</span>
	</div>`;
}

function cardDetailsSummary(data){
	var html = '';
	$.each(data.reports, function(key, item) {
		var profile = item.updateProfileStudentDTO || {};
		var param = btoa(unescape(encodeURIComponent(`{"actionType":"1a","studentStandardId":'${item.studentStandardId}',"moduleId":8,"userId":'${item.userId}'}`)));
		var whatsappContact = getPaymentReportWhatsAppContact(item);
		var whatsappButton = getPaymentReportWhatsAppButton(whatsappContact.name, whatsappContact.phone);
		var sprogress = 0;
		sprogress = item.progressReport == 'N/A' ? 0.0 : item.progressReport.replace("%", "");
		html += `<tr id="payment-report-row-${item.studentStandardId}" data-student-standard-id="${item.studentStandardId}" data-report-mode="summary">
				<td class="p-0">
					<div class="mb-3 card" style="min-width:1600px">
						<div class="card-header-tab card-header">
							<div class="card-header-title">
								<input type="checkbox" class="checkStudent" id="student-${item.userId}" name="student-move-another" value="${item.userId}" />
								<span class="mx-2">${item.sno}.</span>`;
								if(profile.profileImage=='' || profile.profileImage==null){
									html += `<img id="profileImageStudent" name="profileImageStudent" width="42" class="rounded-circle user-header-img" src="${PATH_FOLDER_IMAGE2}profile-picture.jpg${SCRIPT_VERSION}" alt="image" thumbType=""/>`;
								}else{
									html += `<img id="profileImageStudent" name="profileImageStudent" width="42" class="rounded-circle user-header-img" src="${profile.profileImage}" alt="image" title="Profile Image" thumbType=""/>`;
								}
								html += `<div class="px-2 mb-0 w-100 rounded" style="background:#f0f9ff">
									<h6 class="full">
										<span class="text-uppercase font-weight-semi-bold d-inline-block" style="font-size:11px">
											${item.rollNumber} | ${item.enrolledStatus} | ${item.gradeName} | ${item.learningPlan} | ${item.lmsPlatform}
										</span>
									</h6>
									<h5 class="mb-1 font-16">
										<span class="font-weight-bold text-primary student-name-${item.userId}" studentname="${profile.faName || ''}" studentgrade="${item.gradeName}" parentname="${profile.guardianName || ''}">${item.studentName}&nbsp;&nbsp;
											<a href='javascript:void(0)' onclick="callSchoolInneraction('profile-view', '${param}', '', '8')" data-toggle="tooltip" data-placement="top" data-original-title="view profile"><i class='fa fa-eye'></i>&nbsp;</a>${whatsappButton}
										</span>
									</h5>
								</div>
							</div>
							<ul class="nav">${paymentReportTabNavigation(item, 'summary')}</ul>
						</div>
						<div class="card-body">
							${paymentReportHiddenContactMeta(item)}
							<div class="tab-content">
								<div class="tab-pane p-2 show active" id="tab-eg5-0${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Gender:</label>
											<span class="field-value trans5s">${profile.gender || ''}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">LMS Status:</label>
											<span class="field-value trans5s ${profile.lmsUserStatus==1?'text-success':'text-danger'}">${profile.lmsUserStatus==1?'Enabled':(profile.lmsUserId!=null && profile.lmsUserId!='')?'Disabled':'Not Created'}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrollment Date:</label>
											<span class="field-value trans5s">${item.semesterStartDate}</span>
										</div>
										<!-- <div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Overall Progress Report:</label>
										</div> -->
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrolled Status:</label>
											<span class="field-value trans5s ${item.enrolledStatus=='Withdrawn'?'text-danger':'text-success'}">${item.enrolledStatus}</span>`;
											if(item.advBookSeat==1){
												html += `<br/><span class="field-value trans5s text-success">Reserve a Seat for Next Grade</span>`;
											}
											if(item.advPayment==1){
												html += `<br/><span class="field-value trans5s text-success">Advance payment for Next Grade</span>`;
											}
										html += `</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Nationality:</label>
											<span class="field-value trans5s">${profile.nationality || ''}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Lms UserId :</label>
											<span class="field-value trans5s">${profile.lmsUserId==null || profile.lmsUserId==''?'N/A':profile.lmsUserId}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Academic Start - End Dates:</label>
											<span class="field-value trans5s"><br/>${item.enrollmentStartDate=='N/A'?'N/A':(item.enrollmentStartDate+' - '+item.enrollmentEndDate)}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Payment Plan:</label>
											<span class="field-value trans5s">${item.paymentPlanName}</span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrollment | Recommended By:</label>`;
											if(item.counselorName!='N/A'){
												html += `<span class="field-value trans5s">${item.counselorName}</span>`;
											}else{
												html += `<a href="javascript:void(0);" class="btn btn-primary" onclick="return callUserReferralUpdatePaymentWindow('formId','${item.studentStandardId}','8');"><i class="fa fa-cogs"></i>&nbsp;Update Referral Code</a>`;
											}
										html += `</div>`;
										if(item.progressReport!='N/A' && item.progressReport!='Not Started'){
											html += `<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
												<label class="label bold">Overall Progress Report:</label>
												<span class="field-value trans5s ${sprogress>=0 && sprogress<60 ?'text-danger':'text-success'}">${item.progressReport}`;
											html += `&nbsp;&nbsp;<a href='javascript:void(0)' data-toggle="tooltip" data-placement="top" data-original-title="Overall Progress Report" onclick="openManageUserStudentPerformanceModal('18','${item.userId}','${paymentReportEscapeSingleQuote(item.studentName || "")}','${item.lmsProviderId || ""}','${item.studentStandardId || ""}')" class=''><i class='fa fa-eye'></i>&nbsp;</a></span>`;
											html += `</div>`;
										}
										html += `<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Remaining Days:</label>
											<span class="field-value trans5s ${(item.remainingDays.indexOf("Academic Year End")!=-1 || item.remainingDays=='N/A')?'text-danger':'text-success'}">${item.remainingDays}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Fee Details:</label>
											<span class="field-value trans5s"><span class="font-weight-semi-bold d-inline-block float-right font-size-md ${paymentFeeClass(item.overDue)}">${paymentFeeText(item.overDue)} days</span></span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">System Orientation:
												<span class="ml-2">${item.assignUserName=='' || item.assignUserName==null ? 'N/A' : item.assignUserName}</span>
											</label><br/>
											<span class="field-value trans5s ${item.systemOrientStatus!='COMPLETED' ? 'text-danger' : 'text-success'}">${item.systemOrientStatus} - ${item.systemOrientDate=='' ? 'Not selected' : item.systemOrientDate}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Teacher / Batch Mapping:</label>
											<span class="field-value trans5s">${(item.teacherMapStaus==0 && (item.learningPlan=='SelfStudy' || item.learningPlan=='Flexy' || item.learningPlan=='Dual Diploma')) ? 'N/A' : (item.teacherMapStaus==2?'Ended':(item.teacherMapStaus==1?'Completed':'Pending'))}</span>
											<div class="mt-1">
												<label class="label bold">Last Active Time:</label>
												<span class="field-value trans5s">${item.lastLoginDateTime==null?'N/A': item.lastLoginDateTime}</span>
											</div>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Transcript Publish:</label>
											<span class="field-value trans5s ${item.marksheetStatus!='Y'?'text-danger':'text-success'}">${item.marksheetStatus=='Y'?'Yes':'No'}</span>
											<div class="mt-1">
												<label class="label bold">Documents:</label>
												<span class="field-value trans5s"><a href="javascript:void(0);" onclick="viewStudentDocuments(${item.userId})"><i class='fa fa-eye'></i>&nbsp;</a></span>
											</div>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Last Follows:</label>
											<span class="field-value trans5s">${item.lastFollowby==null?'No Followup': item.lastFollowby +' - '+item.lastFollowDate}</span>
										</div>
									</div>
								</div>
								<div class="tab-pane p-2 show" id="tab-eg5-1${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Basic Detail')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-2${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Parent Detail')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-3${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Contact Info')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-4${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Academic Detail')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-5${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Payment')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-6${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Communication Log')}</div>
								<div class="tab-pane p-2 show" id="tab-eg5-7${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">${paymentReportLazyTabPlaceholder('Log Reports')}</div>
							</div>
						</div>
					</div>
				</td>
			</tr>`;
	});
	return html;
}

function cardDetails(data){
	//(l==0?'fa-angle-up':'fa-angle-down')
	var html = '';
	$.each(data.reports, function(key, item) {
		
		var param = btoa(unescape(encodeURIComponent(`{"actionType":"1a","studentStandardId":'${item.studentStandardId}',"moduleId":8,"userId":'${item.userId}'}`)));
		var whatsappContact = getPaymentReportWhatsAppContact(item);
		var whatsappButton = getPaymentReportWhatsAppButton(whatsappContact.name, whatsappContact.phone);
		var parentWhatsAppButton = getPaymentReportWhatsAppButton(item.updateProfileStudentDTO.guardianName || item.studentName || '', `${item.updateProfileStudentDTO.guardianContactCodeNo || ''} ${item.updateProfileStudentDTO.guardianContactNo || ''}`.trim(), 'ml-1 text-success align-middle');
		var studentWhatsAppButton = getPaymentReportWhatsAppButton(item.studentName || '', `${item.updateProfileStudentDTO.phoneCode || ''} ${item.updateProfileStudentDTO.phoneNo || ''}`.trim(), 'ml-1 text-success align-middle');
		var sprogress =0;
		sprogress=item.progressReport=='N/A'?0.0:item.progressReport.replace("%","");
		html+=`<tr id="payment-report-row-${item.studentStandardId}" data-student-standard-id="${item.studentStandardId}" data-report-mode="full">
				<td class="p-0">
					<div class="mb-3 card" style="min-width:1600px">
						<div class="card-header-tab card-header">
							<div class="card-header-title">
								<input type="checkbox" class="checkStudent" id="student-${item.userId}" name="student-move-another" value="${item.userId}" /> 
								<span class="mx-2">${item.sno}.</span>`;
								if(item.updateProfileStudentDTO.profileImage=='' || item.updateProfileStudentDTO.profileImage==null){
									html+=`<img  id="profileImageStudent" name="profileImageStudent" width="42" class="rounded-circle user-header-img" src="${PATH_FOLDER_IMAGE2}profile-picture.jpg${SCRIPT_VERSION}" alt="image"  thumbType=""/>`;
								}else{
									html+=`<img id="profileImageStudent" name="profileImageStudent" width="42" class="rounded-circle user-header-img" src="${item.updateProfileStudentDTO.profileImage}" alt="image" title="Profile Image" thumbType=""/>`;
								}
								html+=`<div class="px-2 mb-0 w-100 rounded" style="background:#f0f9ff">
									<h6 class="full">
										<span class="text-uppercase font-weight-semi-bold d-inline-block" style="font-size:11px">
											${item.rollNumber} | ${item.enrolledStatus} | ${item.gradeName} | ${item.learningPlan} | ${item.lmsPlatform}
										</span>
									</h6>
										<h5 class="mb-1 font-16">
											<span class="font-weight-bold text-primary student-name-${item.userId}" studentname="${item.updateProfileStudentDTO.faName}" studentgrade="${item.gradeName}" parentname="${item.updateProfileStudentDTO.guardianName || ''}">${item.studentName}&nbsp;&nbsp;
												${/*<a href='javascript:void(0)' onclick='getAsPost(\"/dashboard/profile-view-content?userId=${item.userId}&moduleId=8&studentStandardId=${item.studentStandardId}&actionType=1a\")' data-toggle="tooltip" data-placement="top" data-original-title="view profile"><i class='fa fa-eye'></i>&nbsp;</a>*/''}
												<a href='javascript:void(0)' onclick="callSchoolInneraction('profile-view', '${param}', '', '8')" data-toggle="tooltip" data-placement="top" data-original-title="view profile"><i class='fa fa-eye'></i>&nbsp;</a>${whatsappButton}
											</span>
										</h5>
									</div>
							</div>
							<ul class="nav">${paymentReportTabNavigation(item, 'summary')}</ul>							
						</div>
						<div class="card-body">
							<div class="tab-content">
							<div class="tab-pane p-2 show active" id="tab-eg5-0${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Gender:</label>
											<span class="field-value trans5s">${item.updateProfileStudentDTO.gender}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">LMS Status:</label>
											<span class="field-value trans5s  ${item.updateProfileStudentDTO.lmsUserStatus==1?'text-success':'text-danger'}">${item.updateProfileStudentDTO.lmsUserStatus==1?'Enabled': (item.updateProfileStudentDTO.lmsUserId!=null)?'Disabled':'Not Created'}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrollment Date:</label>
											<span class="field-value trans5s">${item.semesterStartDate}</span>
										</div>
										<!-- <div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
										  <label class="label bold">Overall Progress Report:</label>
										</div> -->
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrolled Status:</label>
											<span class="field-value trans5s ${item.enrolledStatus=='Withdrawn'?'text-danger':'text-success'}">${item.enrolledStatus}</span>`;
											if(item.advBookSeat==1){
												html+=`<br/><span class="field-value trans5s ${item.advBookSeat==1?'text-success':''}">${item.advBookSeat==1?'Reserve a Seat for Next Grade':''}</span>`;
											}
											if(item.advPayment==1){
												html+=`<br/><span class="field-value trans5s ${item.advPayment==1?'text-success':''}">${item.advPayment==1?'Advance payment for Next Grade':''}</span>`;
											}
										html+=`</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Nationality:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.nationality}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Lms UserId :</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.lmsUserId==null?'N/A':item.updateProfileStudentDTO.lmsUserId}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Academic Start - End Dates:</label>
											<span class="field-value trans5s "><br/>${item.enrollmentStartDate=='N/A'?'N/A':(item.enrollmentStartDate+' - '+item.enrollmentEndDate)}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Payment Plan:</label>
											<span class="field-value trans5s ">${item.paymentPlanName}</span>
										</div>
									</div>	
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrollment | Recommended By:</label>`;
											if(item.counselorName!='N/A'){
												html+=`<span class="field-value trans5s ">${item.counselorName}</span>`;
											}else{
												html+=`<a href="javascript:void(0);" class="btn btn-primary" onclick="return callUserReferralUpdatePaymentWindow('formId','${item.studentStandardId}','8');"><i class="fa fa-cogs"></i>&nbsp;Update Referral Code</a>`;
											}
											
										html+=`</div>`;
										if(item.progressReport!='N/A' && item.progressReport!='Not Started'){
											html+=`<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
												<label class="label bold">Overall Progress Report:</label>
												<span class="field-value trans5s ${sprogress>=0 && sprogress<60 ?'text-danger':'text-success'}">${item.progressReport}`;
											html+=`&nbsp;&nbsp;<a href='javascript:void(0)' data-toggle="tooltip" data-placement="top" data-original-title="Overall Progress Report" onclick="openManageUserStudentPerformanceModal('18','${item.userId}','${paymentReportEscapeSingleQuote(item.studentName || "")}','${item.lmsProviderId || ""}','${item.studentStandardId || ""}')" class=''><i class='fa fa-eye'></i>&nbsp;</a></span>`;
											html+=`</div>`;
										}
										html+=`<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Remaining Days:</label>
											<span class="field-value trans5s ${(item.remainingDays.indexOf("Academic Year End")!=-1 || item.remainingDays=='N/A')?'text-danger':'text-success'} ">${item.remainingDays}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Fee Details:</label>
											<span class="field-value trans5s "><span class="font-weight-semi-bold  d-inline-block float-right font-size-md ${paymentFeeClass(item.overDue)} ">${paymentFeeText(item.overDue)} days</span></span>
										</div>
									</div>	
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">System Orientation:
												<span class="ml-2">${item.assignUserName=='' || item.assignUserName==null ? 'N/A' : item.assignUserName}</span>
											</label><br/>
											<span class="field-value trans5s ${item.systemOrientStatus!='COMPLETED' ? 'text-danger' : 'text-success'}">${item.systemOrientStatus} - ${item.systemOrientDate=='' ? 'Not selected' : item.systemOrientDate}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Teacher / Batch Mapping:</label>
											<span class="field-value trans5s ">${(item.teacherMapStaus==0 && (item.learningPlan=='SelfStudy' || item.learningPlan=='Flexy' || item.learningPlan=='Dual Diploma')) ? 'N/A' : (item.teacherMapStaus==2?'Ended':(item.teacherMapStaus==1?'Completed':'Pending'))}`;
											// if(item.teacherMapStaus==0){
											// 	html+=`&nbsp;&nbsp;<a href="javascript:void(0);" class="" onclick="return callAssignStudentTeacher('formId','${item.studentId}','true','true','true','${item.updateProfileStudentDTO.standardId}');"><i class="fa fa-eye"></i></a>`;
											// }
											html+=`</span>
											<div class="mt-1">
												<label class="label bold">Last Active Time:</label>
												<span class="field-value trans5s ">${item.lastLoginDateTime==null?'N/A': item.lastLoginDateTime}</span>
											</div>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Transcript Publish:</label>
											<span class="field-value trans5s ${item.marksheetStatus!='Y'?'text-danger':'text-success'}">${item.marksheetStatus=='Y'?'Yes':'No'}</span>
											<div class="mt-1">
												<label class="label bold">Documents:</label>
												<span class="field-value trans5s"><a href="javascript:void(0);" onclick="viewStudentDocuments(${item.userId})"><i class='fa fa-eye'></i>&nbsp;</a></span>
											</div>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Last Follows:</label>
											<span class="field-value trans5s ">${item.lastFollowby==null?'No Followup': item.lastFollowby +' - '+item.lastFollowDate}</span>
										</div>
									</div>
								</div>
								<div class="tab-pane p-2 show" id="tab-eg5-1${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Gender:</label>
											<span class="field-value trans5s">${item.updateProfileStudentDTO.gender}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Date of Birth:</label>
											<span class="field-value trans5s dobViewDate">${item.updateProfileStudentDTO.dateOfBirth}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Birth Place(City):</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.birthPlace!=''?item.updateProfileStudentDTO.birthPlace:'N/A'}</span>
										</div>
										
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">TimeZone:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.timeZoneName}</span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Nationality:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.nationality}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Hobbies:</label>
											<span class="field-value trans5s">${item.updateProfileStudentDTO.hobbies}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Blood Group:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.bloodGroup}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">City | Country:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.city} | ${item.updateProfileStudentDTO.country}</span>
										</div>
									</div>	`;
										// <div class="row">
										// 	<div class="col-md-3 col-sm-6 col-xs-12 text-center proof-flex-item mb-3 mb-sm-0">
										// 		<label class="label bold">Age Proof :</label>`
										// 		if(item.updateProfileStudentDTO.ageProofDocs=='' || item.updateProfileStudentDTO.ageProofDocs==null){
										// 			html+=`<a id="fileupload2img" href="javascript:void('0');" class="full mt-1 1 border" onclick="viewAttachment(this, 'uploadFile','I')">
										// 					<img  id="fileupload2imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}no-image.jpg${SCRIPT_VERSION}" alt=""  thumbType=""/>
										// 				</a>`;
										// 		}else if(item.updateProfileStudentDTO.ageProofDocs.indexOf(".pdf")!=-1){
										// 			html+=`<a id="fileupload2img" href="javascript:void(0);" data-PDFURL="${item.updateProfileStudentDTO.ageProofDocs}" class="full mt-1 2 border" onclick="viewAttachment(this, 'uploadFile','P')" >
										// 					<img id="fileupload2imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}pdf.jpg${SCRIPT_VERSION}" alt="" title="" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 				</a>`;
										// 		}else{
										// 			html+=`<a id="fileupload2img" href="javascript:void(0);" class="full mt-1 3 border" onclick="viewAttachment(this, 'uploadFile','I')" >
										// 				<img id="fileupload2imgIcon" width="100" class="crop-uplod-img" src="${item.updateProfileStudentDTO.ageProofDocs}" alt="" title="Birth Certificate" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 			</a>`;
										// 		}
												
										// 	html+=`</div>
										// 	<div class="col-md-3 col-sm-6 col-xs-12 text-center proof-flex-item mb-3 mb-sm-0">
										// 		<label class="label bold">Address Proof:</label>`;
										// 			if(item.updateProfileStudentDTO.addressProofDocs=='' || item.updateProfileStudentDTO.addressProofDocs==null){
										// 				html+=`<a id="fileupload3img" href="javascript:void('0');" class="full mt-1 1 border" onclick="viewAttachment(this, 'uploadFile','I')">
										// 						<img  id="fileupload3imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}no-image.jpg${SCRIPT_VERSION}" alt=""  thumbType=""/>
										// 					</a>`;
										// 			}else if(item.updateProfileStudentDTO.addressProofDocs.indexOf(".pdf")!=-1){
										// 				html+=`<a id="fileupload3img" href="javascript:void(0);" data-PDFURL="${item.updateProfileStudentDTO.addressProofDocs}" class="full mt-1 2 border" onclick="viewAttachment(this, 'uploadFile','P')" >
										// 						<img id="fileupload3imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}pdf.jpg${SCRIPT_VERSION}" alt="" title="" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 					</a>`;
										// 			}else{
										// 				html+=`<a id="fileupload3img" href="javascript:void(0);" class="full mt-1 3 border" onclick="viewAttachment(this, 'uploadFile','I')" >
										// 					<img id="fileupload3imgIcon" width="100" class="crop-uplod-img" src="${item.updateProfileStudentDTO.addressProofDocs}" alt="" title="Birth Certificate" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 				</a>`;
										// 			}
										// 		html+=`</div>
										// 		<div class="col-md-3 col-sm-6 col-xs-12 text-center proof-flex-item mb-3 mb-sm-0">
										// 			<label class="label bold">Parent Passport:</label>`;
										// 			if(item.updateProfileStudentDTO.signatureDocs=='' || item.updateProfileStudentDTO.signatureDocs==null){
										// 				html+=`<a id="fileupload4img" href="javascript:void('0');" class="full mt-1 1 border" onclick="viewAttachment(this, 'uploadFile','I')">
										// 						<img  id="fileupload4imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}no-image.jpg${SCRIPT_VERSION}" alt=""  thumbType=""/>
										// 					</a>`;
										// 			}else if(item.updateProfileStudentDTO.signatureDocs.indexOf(".pdf")!=-1){
										// 				html+=`<a id="fileupload4img" href="javascript:void(0);" data-PDFURL="${item.updateProfileStudentDTO.signatureDocs}" class="full mt-1 2 border" onclick="viewAttachment(this, 'uploadFile','P')" >
										// 						<img id="fileupload4imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}pdf.jpg${SCRIPT_VERSION}" alt="" title="" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 					</a>`;
										// 			}else{
										// 				html+=`<a id="fileupload4img" href="javascript:void(0);" class="full mt-1 3 border" onclick="viewAttachment(this, 'uploadFile','I')" >
										// 					<img id="fileupload4imgIcon" width="100" class="crop-uplod-img" src="${item.updateProfileStudentDTO.signatureDocs}" alt="" title="Birth Certificate" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 				</a>`;
										// 			}

										// 	html+=`</div>
										// 	<div class="col-md-3 col-sm-6 col-xs-12 text-center proof-flex-item mb-3 mb-sm-0">
										// 		<label class="label bold">Last Academic Proof:</label>`;
										// 			if(item.updateProfileStudentDTO.lastAcadmeicProofDocs=='' || item.updateProfileStudentDTO.lastAcadmeicProofDocs==null){
										// 				html+=`<a id="fileupload5img" href="javascript:void('0');" class="full mt-1 1 border" onclick="viewAttachment(this, 'uploadFile','I')">
										// 						<img  id="fileupload5imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}no-image.jpg${SCRIPT_VERSION}" alt=""  thumbType=""/>
										// 					</a>`;
										// 			}else if(item.updateProfileStudentDTO.lastAcadmeicProofDocs.indexOf(".pdf")!=-1){
										// 				html+=`<a id="fileupload5img" href="javascript:void(0);" data-PDFURL="${item.updateProfileStudentDTO.lastAcadmeicProofDocs}" class="full mt-1 2 border" onclick="viewAttachment(this, 'uploadFile','P')" >
										// 						<img id="fileupload5imgIcon" width="100" class="crop-uplod-img" src="${PATH_FOLDER_IMAGE2}pdf.jpg${SCRIPT_VERSION}" alt="" title="" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 					</a>`;
										// 			}else{
										// 				html+=`<a id="fileupload5img" href="javascript:void(0);" class="full mt-1 3 border" onclick="viewAttachment(this, 'uploadFile','I')" >
										// 					<img id="fileupload5imgIcon" width="100" class="crop-uplod-img" src="${item.updateProfileStudentDTO.lastAcadmeicProofDocs}" alt="" title="Birth Certificate" style="height: 125px;object-fit: contain;" thumbType=""/>
										// 				</a>`;
										// 			}
												
										// 	html+=`</div>
										// 	<p id="allDocsUploaded" style="${(item.updateProfileStudentDTO.lastAcadmeicProofDocs!='' && item.updateProfileStudentDTO.lastAcadmeicProofDocs != null && item.updateProfileStudentDTO.signatureDocs!='' && item.updateProfileStudentDTO.signatureDocs != null && item.updateProfileStudentDTO.addressProofDocs!='' && item.updateProfileStudentDTO.addressProofDocs != null && item.updateProfileStudentDTO.ageProofDocs!='' && item.updateProfileStudentDTO.ageProofDocs != null)? 'display:block':'display:none'}" class="col-md-12 col-sm-12 col-xs-12 text-success text-center my-2">All documents uploaded.</p>
										// 	<p id="allDocsNotUploaded" style="${(item.updateProfileStudentDTO.lastAcadmeicProofDocs=='' || item.updateProfileStudentDTO.lastAcadmeicProofDocs == null ||  item.updateProfileStudentDTO.signatureDocs=='' || item.updateProfileStudentDTO.signatureDocs == null ||  item.updateProfileStudentDTO.addressProofDocs=='' || item.updateProfileStudentDTO.addressProofDocs == null || item.updateProfileStudentDTO.ageProofDocs=='' || item.updateProfileStudentDTO.ageProofDocs == null)? 'display:block':'display:none'}" class="col-md-12 col-sm-12 col-xs-12 text-primary text-center my-2">Please upload files in following formats (<b>jpg, jpeg, pdf or png</b>) with max size <b>5 MB</b> </p>
										// </div>
								html+=`</div>
								<div class="tab-pane p-2 show" id="tab-eg5-2${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent/Guardian Name:</label>
											<span class="field-value trans5s">${item.updateProfileStudentDTO.guardianName}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Type of Relation:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.guardianTypeOfRelation}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">City | Country:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.cityParent} | ${item.updateProfileStudentDTO.countryParent}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Gender:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.guardianGender}</span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent SMS Created?:</label>
											<span class="field-value trans5s">${item.updateProfileStudentDTO.parentSmsCreated!=''?item.updateProfileStudentDTO.parentSmsCreated:'N/A'}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent LMS Created?:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.parentLmsCreated!=''?item.updateProfileStudentDTO.parentLmsCreated:'N/A'}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent LMS Status:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.parentLmsStatus!=''?item.updateProfileStudentDTO.parentLmsStatus:'N/A'}</span>
										</div>
										<!-- <div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Overall Progress Report:</label>
											<span class="field-value trans5s ">${item.updateProfileStudentDTO.parentLmsStatus!=''?item.updateProfileStudentDTO.parentLmsStatus:'N/A'}</span>
										</div> -->
									</div>	
								</div>
								<div class="tab-pane p-2 show" id="tab-eg5-3${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent Email:</label>
											<span class="field-value trans5s parent-email-${item.userId}" useremail="${paymentReportDomValue(item.updateProfileStudentDTO.guardianEmail)}">${item.updateProfileStudentDTO.guardianEmail}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Parent Contact No:</label>
											<span class="field-value trans5s parent-phone-${item.userId}" number="${paymentReportJoinContact(item.updateProfileStudentDTO.guardianContactCodeNo, item.updateProfileStudentDTO.guardianContactNo)}">${item.updateProfileStudentDTO.guardianContactCodeNo} ${item.updateProfileStudentDTO.guardianContactNo} ${parentWhatsAppButton}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Alternate Phone:</label>
											<span class="field-value trans5s parent-phone-alt-${item.userId}" number="${paymentReportJoinContact(item.updateProfileStudentDTO.guardianWorkCodeNo, item.updateProfileStudentDTO.guardianWorkContactNo)}" >${item.updateProfileStudentDTO.guardianWorkCodeNo} ${item.updateProfileStudentDTO.guardianWorkContactNo}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Your Preferred Communication:</label>
											<span class="field-value trans5s">
												<label for="pcWhatsappView" class="radio d-inline-flex align-items-center px-2 cursor">
													<input class="mr-1" type="checkbox" id="pcWhatsappView" name="pcWhatsappView" value="WhatsApp" ${item.updateProfileStudentDTO.communicationWhatsApp == "Y" ?"checked":""} disabled=""> 
													<span>WhatsApp&nbsp;</span>
													<img src="${PATH_FOLDER_IMAGE2}watsapp-icon.png" width="16px"> 
												</label>
												<label for="pcCallView" class="radio d-inline-flex align-items-center px-2 cursor">
													<input class="mr-1" type="checkbox" id="pcCallView" name="pcCallView" value="Call" ${item.updateProfileStudentDTO.communicationCall == "Y" ?"checked":""} disabled="">
													<span>Call&nbsp;</span><i class="fa fa-phone"></i>
												</label>
												<label for="pcEmailView" class="radio d-inline-flex align-items-center px-2 cursor">
													<input class="mr-1" type="checkbox" id="pcEmailView" name="pcEmailView" value="Email" ${item.updateProfileStudentDTO.communicationEmail == "Y" ?"checked":""} disabled="">
													<span>Email&nbsp;</span><i class="fa fa-envelope"></i>
												</label>
											</span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Student Email/ Username:</label>
											<span class="field-value trans5s student-email-${item.userId}" useremail="${paymentReportDomValue(item.updateProfileStudentDTO.emailId)}">${item.updateProfileStudentDTO.emailId}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Student Phone No:</label>
											<span class="field-value trans5s student-phone-${item.userId}" number="${paymentReportJoinContact(item.updateProfileStudentDTO.phoneCode, item.updateProfileStudentDTO.phoneNo)}" isdnumber="${paymentReportDomValue(item.updateProfileStudentDTO.phoneCode)}" >${item.updateProfileStudentDTO.phoneCode} ${item.updateProfileStudentDTO.phoneNo} ${studentWhatsAppButton}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Student Alternate Phone:</label>
											<span class="field-value trans5s student-phone-alt-${item.userId}" number="${paymentReportJoinContact(item.updateProfileStudentDTO.altPhoneCode, item.updateProfileStudentDTO.altPhoneNo)}">${item.updateProfileStudentDTO.altPhoneCode} ${item.updateProfileStudentDTO.altPhoneNo}</span>
										</div>
									</div>
								</div>
								<div class="tab-pane p-2 show" id="tab-eg5-4${item.studentStandardId}" role="tabpanel" style="background:#f0f9ff;">
									<div class="row">
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Enrollment Date:</label>
											<span class="field-value trans5s">${item.semesterStartDate}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Academic Dates:</label>
											<span class="field-value trans5s ">${item.enrollmentStartDate} - ${item.enrollmentEndDate}</span>
										</div>
										<div class="col-xl-3 col-lg-6 col-md-12 col-sm-12 col-12">
											<label class="label bold">Remaining Days:</label>
											<span class="field-value trans5s  ${(item.remainingDays.indexOf("Academic Year End")!=-1 || item.remainingDays=='N/A')?'text-danger':'text-success'} ">${item.remainingDays}</span>
										</div>
									</div>
									<div class="row">
										<div class="col-xl-12">
											<div class="user-course-details">
												<div class="Profile-field-row compulsorySubjectsdiv ">`;
													if(item.updateProfileStudentDTO.standardId != 9 && item.updateProfileStudentDTO.standardId != 10 ){
														html+=`<p class="m-0"><b>Courses (`;
															if(item.updateProfileStudentDTO.courseProviderId == 39 && (USER_ROLE == 'STUDENT' || USER_ROLE == 'PARENT')){
																html+=`${item.updateProfileStudentDTO.courseProviderName}`;
															}else{
																html+=`${item.updateProfileStudentDTO.standardName}`;
															}
																	
															html+=`)</b></p>`;
													}
													if(item.updateProfileStudentDTO.standardId == 9 || item.updateProfileStudentDTO.standardId == 10 ){
														html+=`<p class="m-0"><b>${item.updateProfileStudentDTO.standardName}</b></p>`;
													}
													html+=`<div class="scroll-course-list scrollbar-container ps--active-y ps">`;
														// <ol class="ml-0">`;
														// 	if(item.creditDetails){
														// 		for (let index = 0; index < item.creditDetails.length; index++) {
														// 			const element = item.creditDetails[index];
														// 			html+=`<li>${element.subjectName} (${element.progress}%) </li>`;
														// 		}
														// 	}
															
														// html+=`</ol>
														html+=`
															<table class="table table-bordered table-striped border-radius-table font-12 responsive nowrap">
																<thead>
																	<tr>
																		<th>Course Name</th>
																		<th>Score</th>
																		<th>Teacher</th>
																		<th>Start Date</th>
																		<th>End Date</th>
																		<th>Progress (gradable)</th>
																		<th>Progress (All Activity)</th>
																		<th>Credit</th>
																	</tr>
																</thead>	
																<tbody>	`;
																if(item.creditDetails){
																	for (let index = 0; index < item.creditDetails.length; index++) {
																		const element = item.creditDetails[index];
																		html+=`<tr>
																			<td>${element.subjectName}</td>
																			<td class="text-center">${element.progress}%</td>
																			<td>${(element.teacherName==null || element.teacherName=='')?'N/A':element.teacherName}</td>
																			<td>${item.enrollmentStartDate}</td>
																			<td>${item.enrollmentEndDate=='Dec 31,2999'?'On Going':item.enrollmentEndDate}</td>
																			<td class="text-center">${element.progressGradable==null || element.progressGradable==''?'N/A':element.progressGradable+'%'}</td>
																			<td class="text-center">${element.allActivity}%</td>
																			<td class="text-center">${element.credits}</td>
																		</tr>`;
																	}
																}
																html+=`</tbody>	
															</table>
													</div>
												</div>							
											</div>

										</div>
									
									</div>
								</div>
								<div class="tab-pane show" id="tab-eg5-5${item.studentStandardId}" role="tabpanel">
									<div class="row">
										<div class="col-xl-4 col-lg-6 col-md-12 col-sm-12 col-12">
											<div class="p-2 mb-2" style="background:#f0f9ff">
												<h5 class="font-weight-semi-bold">Past</h5>
												<span class="font-weight-semi-bold opacity-7 font-size-sm">Past -&nbsp;</span>
												<span class="opacity-7 font-size-sm">${item.paid.date} | ${item.paid.amount}</span>
												<div>
													<span class="font-weight-semi-bold opacity-7 font-size-sm">Plan -&nbsp;</span>
													<span class="opacity-7 font-size-sm">${item.paymentPlanName}</span>
												</div>
												<div>
													<span class="font-weight-semi-bold opacity-7 font-size-sm">Payment Title -&nbsp;</span>
													<span class="opacity-7 font-size-sm">${item.paid.paymentTitle}</span>
												</div>
											</div>
											<div class="p-2 mb-2" style="background:#f0f9ff">
												<h5 class="font-weight-semi-bold">Fee Details <span class="font-weight-semi-bold  d-inline-block float-right font-size-md ${paymentFeeClass(item.overDue)} ">${paymentFeeText(item.overDue)} days</span></h5>
 												<div>
 													<span class="font-weight-semi-bold opacity-7 font-size-sm">Total -&nbsp;</span>
 													<span class="opacity-7 font-size-sm">${item.totalFee} | Pending - ${item.pendingFee}</span>
 												</div>
											</div>
										</div>
										<div class="col-xl-4 col-lg-6 col-md-12 col-sm-12 col-12">`;
										if(item.upcoming.paymentType!='--'){
											html+=`<div class="p-2 mb-2" style="background:#f0f9ff">
												<h5 class="font-weight-semi-bold">Upcoming</h5>
												<span class="font-weight-semi-bold opacity-7 font-size-sm">Upcoming -&nbsp;</span>
												<span class="opacity-7 font-size-sm">${item.upcoming.date} | ${item.upcoming.amount}</span>
												<div>
													<span class="font-weight-semi-bold opacity-7 font-size-sm">Payment Title -&nbsp;</span>
													<span class="opacity-7 font-size-sm">${item.upcoming.paymentTitle}</span>
												</div>
											</div>`;
										}
										html+=`</div>
										<div class="col-xl-4 col-lg-6 col-md-12 col-sm-12 col-12">`
											if(item.paymentList!=null){
												html+=`<ul class="follow-up-accordian m-0 p-0 overflow-auto" style="min-height: 180px;max-height: 180px;">`;
												var srNo=1;
												var callcss=1;
												for (let sc = 0; sc < item.paymentList.length; sc++) {
													var srStr="";
													if(srNo==1){
														srStr=srNo+'st';
													}else if(srNo==2){
														srStr=srNo+'nd';
													}else if(srNo==3){
														srStr=srNo+'rd';
													}else{
														srStr=srNo+'th';
													}
													const stuSchedule = item.paymentList[sc];
													var classActive='';
													var classActiveCss='none';
													
														paymentList=false;
														if(stuSchedule.status=='SCHEDULED'){
															if(callcss==1){
																classActive ="follow-up-accordian-active";
																classActiveCss = "block";
																callcss=0;
															}
														}	
														var liHeading=srStr+" Installment";
														if(stuSchedule.payScheduleType=='One-time payment'){
															liHeading=stuSchedule.payScheduleType;
															classActive ="follow-up-accordian-active";
															classActiveCss = "block";
															callcss=0;
														}
														html+='<li class="'+classActive+'">'
															+'<span class="cursor follow-up-no text-primary p-2 text-center border-primary full bold">'+liHeading+'<i class="fa '+(stuSchedule.status=='SCHEDULED'?"fa-angle-up":"fa-angle-down")+' float-right" style="line-height: 20px;"></i>'
															+'</span>'
															+'<div class="follow-up-content text-center" style="display:'+classActiveCss+'">'
																+'<div class="bg-light-primary p-2 m-2 rounded text-left">'
																	+'<span class="full d-block"><strong>Fee:</strong>'+stuSchedule.amount+'</span>'
																	+'<span class="full d-block"><strong>Payment Status:</strong> '+stuSchedule.status+'</span>'
																	+'<span class="full d-block"><strong>Schedule Date:</strong> '+stuSchedule.scheduleDate+'</span>';
																	if(stuSchedule.payDate!=''){
																		html+='<span class="full d-block"><strong>Payment Date:</strong> '+stuSchedule.payDate+'</span>';
																	}
																+'</div>'
															+'</div>'
														+'</li>'
														//callcss=callcss+1;
													//}
													srNo=srNo+1;
												}
												html+='</ul>';
											}
										html+=`</div>
									</div>		
								</div>
								<div class="tab-pane show " id="tab-eg5-6${item.studentStandardId}" role="tabpanel">
									<div class="row">
										<div class="col-xl-4 col-lg-6 col-md-12 col-sm-12 col-12">
											<ul class="follow-up-accordian m-0 p-0 overflow-auto followup-remark-${item.studentStandardId}" style="max-height: 325px;"></ul>
										</div>
										<div class="col-xl-8 col-lg-6 col-md-12 col-sm-12 col-12">
												<div class="row">
													<div class="col-lg-12 col-md-6 col-sm-12 col-12">
														<div class="d-flex flex-wrap align-items-end" style="gap:8px;">
															<div style="width:180px;">
																<label class="">Status</label>
																<select name="leadStatus-${item.studentStandardId}" id="leadStatus-${item.studentStandardId}" class="form-control form-control-sm re-leadstatus" style="width:100%;">
																	<option value="">Select Status</option>`;
																for (let s = 0; s < item.leadStatusList.length; s++) {
																	const statusL = item.leadStatusList[s];
																	html+='<option value="'+statusL.value+'">'+statusL.value+'</option>';
																}
																const hasInactiveStatus = item.leadStatusList.some(function(statusL){
																	return statusL.value === 'Inactive';
																});
																if (!hasInactiveStatus) {
																	html+='<option value="Inactive">Inactive</option>';
																}
																html+=`</select>
															</div>
															<div style="width:150px;">
																<label class="">Next Followup</label>
																<select class="form-control form-control-sm" id="nextFollowup-${item.studentStandardId}" onchange="toggleNextFollowup('${item.studentStandardId}')">
																	<option value="">--Select--</option>
																	<option value="TODAY">Today</option>
																	<option value="TOMORROW">Tomorrow</option>
																	<option value="CUSTOM">Choose Date</option>
																	<option value="NO FOLLOWUP">No Followup</option>
																</select>
															</div>
															<div class="nextFollowupDateWrap-${item.studentStandardId}" style="display:none; gap:8px; flex-wrap:nowrap; align-items:flex-end;">
																<div style="width:150px;">
																	<label class="">Date</label>
																	<input type="text" id="nextFollowupDate-${item.studentStandardId}" class="form-control form-control-sm nextFollowupDatePicker" autocomplete="off" readonly onkeydown="return false" placeholder="Date">
																</div>
																<div style="width:60px;">
																	<label class="">HH</label>
																	<select class="form-control form-control-sm" id="nextFollowupHH-${item.studentStandardId}">${commLogHourOptions()}</select>
																</div>
																<div style="width:60px;">
																	<label class="">MM</label>
																	<select class="form-control form-control-sm" id="nextFollowupMM-${item.studentStandardId}">${commLogMinOptions()}</select>
																</div>
																<div style="width:72px;">
																	<label class="">AM/PM</label>
																	<select class="form-control form-control-sm" id="nextFollowupAMPM-${item.studentStandardId}"><option value="AM">AM</option><option value="PM">PM</option></select>
																</div>
															</div>
														</div>
														<div class="position-relative form-group">
															<label for="title" class="">Remark</label>
															<textarea class="form-control" name="followupRemarks-${item.studentStandardId}" id="followupRemarks-${item.studentStandardId}" rows="2" style="height: 50px !important;"></textarea>
														</div>
														<button class="ml-2 mr-1 btn btn-sm btn-info float-right" id="updateFollowup" onclick="submitCommunicationLog(\'${item.studentStandardId}\',\'${item.userId}\')">Follow-up</button>
													</div>
												</div>
										</div>
									</div>
								</div>
								<div class="tab-pane show " id="tab-eg5-7${item.studentStandardId}" role="tabpanel">
									<div class="scroll-course-list scrollbar-container ps--active-y ps">
										<table class="table table-bordered table-striped border-radius-table font-12 responsive nowrap">
										<thead>
												<tr>
													<th>Platform</th>
													<th style="width:250px">Count</th>
													<th style="width:100px">Action</th>
												</tr>
											</thead>
											<tbody>`;
											if(item.watibroadcastCount > 0){
												html+=`<tr>
															<td><img src="${PATH_FOLDER_IMAGE2}leadlist_icons/Wati.svg${SCRIPT_VERSION}" style="width:16px;" /> Wati Broadcast </td>
															<td>${item.watibroadcastCount}</td>
															<td><button class="ml-2 mr-1 btn btn-sm btn-info float-right" onclick="showWatiLogDetailsByStudentUserId('${item.userId}')" >View</button></td>
														</tr>`;
											}
											if(item.brevobroadcastCount > 0){
												html+=`<tr>
															<td><i class="fa fa-envelope" aria-hidden="true" style="font-size:16px;"></i> Brevo Broadcast </td>
															<td>${item.brevobroadcastCoun}</td>
															<td><button class="ml-2 mr-1 btn btn-sm btn-info float-right" onclick="getMailLogUser(${item.userId})" >View</button></td>
														</tr>`;
											}
											if(item.updateProfileStudentDTO.callhippoCount > 0){
												html+=`<tr>
															<td><img src="${PATH_FOLDER_IMAGE2}leadlist_icons/CallHippo.svg${SCRIPT_VERSION}" style="width:16px;" /> Callhippo Broadcast </td>
															<td>${item.updateProfileStudentDTO.callhippoCount}</td>
															<td><button class="ml-2 mr-1 btn btn-sm btn-info float-right" onclick="getCallHippoLogs('${item.updateProfileStudentDTO.phoneNo}')" >View</button></td>
														</tr>`;
											}
											if(item.updateProfileStudentDTO.zadarmaCount > 0){
												html+=`<tr>
															<td><img src="${PATH_FOLDER_IMAGE2}leadlist_icons/Zadarma.svg${SCRIPT_VERSION}" style="width:16px;" /> Zadarma Broadcast </td>
															<td>${item.updateProfileStudentDTO.zadarmaCount}</td>
															<td><button class="ml-2 mr-1 btn btn-sm btn-info float-right" onclick="getZadarmaLogs('${item.updateProfileStudentDTO.phoneNo}')" >View</button></td>
														</tr>`;
											}
											html+=`
											</tbody>	
										</table>
									</div>
								</div>
							</div>
						</div>
					</div>
				</td>
			</tr>`;
	});	
	return html;
}
function filterStudentPaymentReportForm(){
	var html = 
	'<div class="filterStudentPaymentReportForm" style="display:block">'
		+'<div class="card">'
			+'<div class="card-body">'
				+'<form id="studentPaymentForm" class="custom-field-scope">'
					+'<div class="row">'
							+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
								+'<div class="form-group custom-field">'
									+'<select id="sessionId" class="form-control selectReset">'
									+'</select>'
									+'<label>Academic Session</label>'
								+'</div>'
							+'</div>'
							+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
								+'<div class="form-group custom-field">'
									+'<select id="dateType" class="form-control">'
										+'<option value="PAYMENT_DATE" selected>Payment Date</option>'
										+'<option value="ACADEMIC_YEAR">Academic Year Start</option>'
										+'<option value="ACADEMIC_YEAR_END">Academic Year End</option>'
									+'</select>'
									+'<label>Date Type</label>'
								+'</div>'
							+'</div>'
							+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
								+'<div class="form-group custom-field">'
									+'<input type="text" id="startDate" class="form-control" placeholder=" " readonly onkeydown="return false" >'
									+'<label id="startDateLabel">Payment Start Date</label>'
								+'</div>'
							+'</div>'
							+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
								+'<div class="form-group custom-field">'
									+'<input type="text" id="endDate" class="form-control" placeholder=" " readonly onkeydown="return false" >'
									+'<label id="endDateLabel">Payment End Date</label>'
								+'</div>'
							+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="paymentStatus" class="form-control selectReset multiple-select-option" multiple="multiple">'
									+'<option value="SUCCESS">Success</option>'
									+'<option value="ODUE">Overdue</option>'
									+'<option value="DUE">Upcoming</option>'
									+'<option value="AP">Advance Payment</option>'
									+'<option value="ABS">Advance Book Seat </option>'
								+'</select>'
								+'<label>Payment Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<input type="text" id="overDueBy" class="form-control" placeholder=" " value="">'
								+'<label>Over Due By (Days in Numbers)</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="learningPlatform" class="form-control selectReset multiple-select-option" multiple="multiple">'
									+getLmsPlatformContent(SCHOOL_ID)
								+'</select>'
								+'<label>Select LMS Platform</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="systemTrainStatus" id="systemTrainStatus" class="form-control">'
									+'<option value="">Select System Training</option>'
									+'<option value="COMPLETED">Completed</option>'
									+'<option value="PENDING">Pending</option>'
								+'</select>'
								+'<label>System Training</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="teacherMapStaus" id="teacherMapStaus" class="form-control">'
									+'<option value="">Select Teacher Mapping</option>'
									+'<option value="2">Mapping End</option>'
									+'<option value="1">Completed</option>'
									+'<option value="0">Pending</option>'
								+'</select>'
								+'<label>Teacher / Batch Mapping</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="learningProgram" class="form-control selectReset multiple-select-option" multiple="multiple">'
									+getLearningProgramContent(SCHOOL_ID)
								+'</select>'
								+'<label>Select Enroll Type</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="gradeId" class="form-control selectReset multiple-select-option" multiple="multiple">'
								+'</select>'
								+'<label>Grade</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="countryId" class="form-control selectReset multiple-select-option" multiple="multiple">'
								+'</select>'
								+'<label>Country</label>'
							+'</div>'
						+'</div>'
			
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="lmsStatus" id="lmsStatus" class="form-control">'
									+'<option value="">Select LMS Status</option>'
									+'<option value="1">Active</option>'
									+'<option value="0">Inactive</option>'
								+'</select>'
								+'<label>LMS Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="academicYearStatus" id="academicYearStatus" class="form-control">'
									+'<option value="">Select Academic Year Selected Status</option>'
									+'<option value="Y">Yes</option>'
									+'<option value="N">No</option>'
								+'</select>'
								+'<label>Academic Year Selected</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="reEnrollStatus" class="form-control selectReset multiple-select-option">'
									+'<option value="">Select Re-Enroll Status</option>'
									+'<option value="YEAREND">Academic Year End</option>'
									+'<option value="ONGOING">Ongoing</option>'
								+'</select>'
								+'<label>Select Status</label>'
							+'</div>'
						+'</div>'

						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<input type="text" id="remainingDueBy" class="form-control" placeholder=" " value="">'
								+'<label>Re-Enroll Remaining (Days in Numbers)</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
						+'<div class="form-group custom-field-scope spf-progress-group">'
							+'<label class="spf-progress-label">Overall Progress Report</label>'
							+'<div class="row">'
								+'<div class="col-6 custom-field">'
									+'<select id="progressMin" class="form-control">'
										+'<option value="">Min</option>'
										+'<option value="">N/A</option>'
										+'<option value="0.00">0</option>'
										+'<option value="10.00">10</option>'
										+'<option value="20.00">20</option>'
										+'<option value="30.00">30</option>'
										+'<option value="40.00">40</option>'
										+'<option value="50.00">50</option>'
										+'<option value="60.00">60</option>'
										+'<option value="70.00">70</option>'
										+'<option value="80.00">80</option>'
										+'<option value="90.00">90</option>'
										+'<option value="100.00">100</option>'
									+'</select>'
									+'<label for="progressMin" style="left:20px;">MIN</label>'
								+'</div>'
								+'<div class="col-6 custom-field">'
									+'<select id="progressMax" class="form-control">'
										+'<option value="">Max</option>'
										+'<option value="">N/A</option>'
										+'<option value="0.00">0</option>'
										+'<option value="10.00">10</option>'
										+'<option value="20.00">20</option>'
										+'<option value="30.00">30</option>'
										+'<option value="40.00">40</option>'
										+'<option value="50.00">50</option>'
										+'<option value="60.00">60</option>'
										+'<option value="70.00">70</option>'
										+'<option value="80.00">80</option>'
										+'<option value="90.00">90</option>'
										+'<option value="100.00">100</option>'
									+'</select>'
									+'<label for="progressMax" style="left:20px;">MAX</label>'
								+'</div>'
							+'</div>'
						+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="studentStatus" id="studentStatus" class="form-control">'
									+'<option value="">Select Student Status</option>'
									+'<option value="1">Active</option>'
									+'<option value="0">Inactive</option>'
								+'</select>'
								+'<label>Student Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="transcriptStatus" id="transcriptStatus" class="form-control">'
									+'<option value="">Select Status</option>'
									+'<option value="Y">Published</option>'
									+'<option value="N">Not Published</option>'
								+'</select>'
								+'<label>Transcript Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-4 col-lg-4 col-md-6 col-sm-12 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="enrollStatus" class="form-control selectReset multiple-select-option" multiple="multiple">'
									+'<option value="0">Completed- New enrollment</option>'
									+'<option value="4">Completed- Re enrollment</option>'
									+'<option value="1">Withdrawn</option>'
									+'<option value="2">Partial entry - New enrollment</option>'
									+'<option value="3">Partial entry - Re-enrollment</option>'
								+'</select>'
								+'<label>Enroll Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="reasonFilter" id="reasonFilter" class="form-control">'
									+'<option value="">Select Transcript Condition</option>'
									+'<option value="MDP">Document Pending</option>'
									+'<option value="FPD">Fee Payment Due</option>'
									+'<option value="IP">Incomplete Progress (less than 100% in all courses)</option>'
									+'<option value="FP">Full Progress (100% in all courses)</option>'
									+'<option value="AFP">All Fee Paid</option>'
								+'</select>'
								+'<label>Transcript Condition</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12" id="documentTypesWrapper" style="display:none">'
							+'<div class="form-group custom-field">'
								+'<select id="documentTypes" class="form-control selectReset multiple-select-option" multiple="multiple">'
									+'<option value="14">Age Proof</option>'
									+'<option value="15">Address Proof</option>'
									+'<option value="16">Parent Passport</option>'
									+'<option value="17">Last Academic Proof</option>'
								+'</select>'
								+'<label>Documents</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12" id="documentUploadedWrapper" style="display:none">'
							+'<div class="form-group d-flex align-items-center" style="height:52px;">'
								+'<label class="mb-0 mr-3" for="documentUploaded" style="cursor:pointer;font-size:14px;">Uploaded</label>'
								+'<input type="checkbox" id="documentUploaded" style="width:20px;height:20px;cursor:pointer;position:relative;left:-10px;">'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="recordingStatus" id="recordingStatus" class="form-control">'
									+'<option value="">Select Status</option>'
									+'<option value="Y">Yes</option>'
									+'<option value="N">No</option>'
								+'</select>'
								+'<label>Call Recording Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select name="emailStatus" id="emailStatus" class="form-control" title="Status of the student\'s profile email in SendGrid.">'
									+'<option value="">Select Email Status</option>'
									+'<option value="VERIFIED">Verified</option>'
									+'<option value="NOT_VERIFIED">Not Verified</option>'
									+'<option value="UNSUBSCRIBED">Unsubscribed</option>'
								+'</select>'
								+'<label>Email Status</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="userId" class="form-control selectReset multiple-select-option">'
									+'<option value="">ALL</option>'
									+getUserBasedOnCriteria('USER_LIST_BY_ROLE_SCHOOL', SCHOOL_ID, '', '')
								+'</select>'
								+'<label>Enrolled By</label>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="form-group custom-field">'
								+'<select id="reLeadStatus" class="form-control selectReset multiple-select-option" multiple="multiple">'
								
								+'</select>'
								+'<label>Communication Log Status</label>'
							+'</div>'
						+'</div>'
						
						
						
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12 d-none">'
							+'<label>Page Number</label>'
							+'<input type="text" id="pageNumber" value="0" class="form-control" placeholder="Page Number">'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12">'
							+'<div class="row">'
								+'<div class="col-xl-6 col-lg-6 col-md-6 col-sm-6 col-12">'
									+'<div class="form-group custom-field">'
										+'<select id="pageSize" class="form-control">'
											+'<option value="10">10</option>'
											+'<option value="25">25</option>'
											+'<option value="50">50</option>'
											+'<option value="100">100</option>'
											+'<option value="150">150</option>'
											+'<option value="200">200</option>'
										+'</select>'
										+'<label>Page Size</label>'
									+'</div>'
								+'</div>'
								+'<div class="col-xl-6 col-lg-6 col-md-6 col-sm-6 col-12" style="padding-right:24px !important;">'
									+'<div class="form-group d-flex align-items-center" style="height:52px;">'
										+'<label class="mb-0 mr-3" for="reenrollPreset" style="cursor:pointer;font-size:18px;">ReEnroll</label>'
										+'<input type="checkbox" id="reenrollPreset" style="width:20px;height:20px;cursor:pointer;position:relative;left:-10px;">'
									+'</div>'
								+'</div>'
							+'</div>'
						+'</div>'
						+'<div class="col-xl-2 col-lg-2 col-md-4 col-sm-6 col-12 text-right ml-auto">'
							+'<label class="full">&nbsp;</label>'
							+'<a href="javascript:void(0)" class="btn btn-danger mr-1 resetStudentPaymentRecord" onClick="resetStudentPaymentForm(\'studentPaymentForm\');" ><i class="fa fa-undo"></i>&nbsp;Reset</a>'
							+'<a href="javascript:void(0)" class="btn btn-success searchStudentPaymentRecord" onClick="getPaymentReportData(\'studentPaymentForm\',false,1, \'search\');" ><i class="fa fa-search"></i>&nbsp;Search</a>'
						+'</div>'
					+'</div>'
				+'</form>'
			+'</div>'
		+'</div>'
	+'</div>';
	return html;
}
function consolidateContent(data, count){
	html =  
		'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded" style="background:#eef1f6">'
				+'<h5 class="font-weight-semi-bold font-16">Total Count</h5>'
				+'<div class="opacity-7 font-size-sm">'+count+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-one-to-one">'
				+'<h5 class="font-weight-semi-bold font-16">One-to-One Learning</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.oneToOneCount+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-group">'
				+'<h5 class="font-weight-semi-bold font-16">Group Learning</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.groupCount+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-self-study">'
				+'<h5 class="font-weight-semi-bold font-16">Self Study Learning</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.scholarshipCount+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-flexy">'
				+'<h5 class="font-weight-semi-bold font-16">Flexy Learning Program</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.flexyCount+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-self-study-plus">'
				+'<h5 class="font-weight-semi-bold font-16">Self Study Plus</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.sspCount+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded mu-platform-card mu-platform-card-dual-diploma">'
				+'<h5 class="font-weight-semi-bold font-16">Dual Diploma</h5>'
				+'<div class="opacity-7 font-size-sm">'+(data.dualDiplomaCount || 0)+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
			+'<div class="full p-2 mb-2 rounded" style="background:#f0f9ff">'
				+'<h5 class="font-weight-semi-bold font-16">Total Call | Today Call</h5>'
				+'<div class="opacity-7 font-size-sm">'+data.totalCall+' | '+data.todayCall+'</div>'
			+'</div>'
		+'</div>';
		// +'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
		// 	+'<div class="full p-2 mb-2 rounded" style="background:#f0f9ff">'
		// 		+'<h5 class="font-weight-semi-bold">Already Paid</h5>'
		// 		+'<div class="opacity-7 font-size-sm">'+data.paidFee+'</div>'
		// 	+'</div>'
		// +'</div>'
		// +'<div class="col-xl-2 col-lg-3 col-md-4 col-sm-4 col-6 px-1 mt-2">'
		// 	+'<div class="full p-2 mb-2 rounded" style="background:#f0f9ff">'
		// 		+'<h5 class="font-weight-semi-bold">Overdue/Upcoming</h5>'
		// 		+'<div class="opacity-7 font-size-sm">'+data.dueOrUpcomingFee+'</div>'
		// 	+'</div>'
		// +'</div>';
	return html;
}
function updateRefferelCode(){
	var html=`<div class="modal fade bd-example-modal-lg fade-scale" id="updateReferralCodeModal" tabindex="-1" aria-hidden="true">
		<div class="modal-dialog modal-md" role="document">
			<div class="modal-content">
				
				<div class="modal-header py-2 bg-primary text-white">
					<h5 class="modal-title">Update Referral Code</h5>
					<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>
				</div>
				<div class="modal-body">
					<div class="full">
						<input type="hidden" name="studentStandardId" id="studentStandardId"/>
						<select id="newReferralCode" name="newReferralCode" class="form-control selectReset multiple-select-option">
								<option value="">ALL</option>`;
								html+=getUserBasedOnCriteria('USER_LIST_BY_ROLE_SCHOOL', SCHOOL_ID, '', '');
							html+=`</select>
					</div>
					<div class="full text-right mt-1">
						<a href="javascript:void(0)" class="btn btn-primary" onclick="saveReferralCodeFromPaymentWindow();">Update</a>
					</div>
				</div>
			</div>
		</div>
	</div>`;
	return html
}
function swatiBroadcastContentModal(data){
	//console.log('all data : ' + JSON.stringify(data));
	var html=`<style>
				#watiBroadcastTable {
					border-collapse: collapse;
					border-radius: 10px;
				}
				#watiBroadcastTable td, th {
					border: 1px solid #f7f7f7;
				}
			</style>
			<div id="swatiBroadcastContent" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
				<div class="modal-dialog modal-xl">
					<div class="d-flex flex-wrap wati-wrapper">
						<div class="modal-content border-0 watiBroadcastTableDiv">
							<div class="modal-body pt-1">
								<div class="flex-grow-1">
									<div class="text-right full">
										<button type="button" class="close text-dark" onclick="selfModalHide('swatiBroadcastContent')">
											<span aria-hidden="true">&times;</span>
										</button>
									</div>
									<form class="full" action="javascript:void(0);">
										<div class="full mb-1 mt-1 table-responsive">
											<table class="table" id="watiBroadcastTable" style="font-size:14px;min-width:450px">
												<thead>
													<tr class="bg-primary">
														<th class="border text-white rounded-top-left-5">S. No.</th>
														<th class="border text-white">Name</th>
														<th class="border text-white text-center">View</th>
														<th class="border text-white text-center rounded-top-right-5">Send Broadcast</th>
													</tr>
												</thead>
												<tbody>`;
												var index = 1;
												if(data.messageTemplates){
													const dataArray = data.messageTemplates;
													dataArray.forEach(element => {
													var templateName = element.elementName;
													html+=`<tr>
															<td class="font-weight-bold">`+(index++)+`</td>
															<td class="font-weight-bold">`+element.elementName+`</td>
															<td class="text-center">
																<a href="javascript:void(0)" class="btn btn-outline-dark btn-sm" onclick="viewWatiTemplate(true, `+index+` ,'`+templateName+`')">
																	View<i class="fa fa-eye ml-1"></i>
																</a>
															</td>
															<td class="text-center">`;
																html+=`<a href="javascript:void(0)" class="btn btn-primary btn-sm" onclick="sendWatiNotification(\'`+templateName+`\',`+index+`)">
																	Select<i class="pe-7s-paper-plane font-size-lg ml-1"></i>
																</a>`;
															html+=`</td>
														</tr>`;
													});
												}
												html+=`</tbody>
											</table>  
										</div>	          
									</form>
								</div>
							</div>
						</div>
						<div id="previewWatiModal" class="modal-content border-0 wati-template hide-wati-template" style="max-width:300px;">
							<div class="modal-header py-1 text-white bg-primary">
								<p class="modal-title" id="modalLabel" class="fsize-1 m-0">Preview</p>
								<button type="button" class="close" onclick="viewWatiTemplate(false)"><span aria-hidden="true">&times;</span></button>
							</div>
							<div class="modal-body px-1">
								<div class="mobile-frame mx-auto">
									<div class="mobile-frame-top-bar">
										<div class="status-bar">
											<div class="time">`;
												var D = new Date();
												var H = D.getHours();
												var M = D.getMinutes(); 
													H>12?H=H -12:H;
													M<10?M='0'+M:M;
											html+=`${H}:${M}</div>
											<div class="icons">
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
													<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
												</svg>
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
													<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
												</svg>
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
													<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
												</svg>
											</div>
										</div>
										<div class="header">
											<span class="d-inline-block" style="line-height: 0px;">
												<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
													<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
												</svg>
											</span>
											<span class="circle whatsapp-provider-label">Wati</span>
											<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
												<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
													<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
												</svg>
											</span>
										</div>
									</div>
									<div class="screen">
										<div class="content">
											<div class="full" id="priviewTemplate" style="font-size:13px"></div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>`;
		return html;
}

function paymentReportPhoneKey(value) {
	return String(value || "").replace(/\D/g, "");
}

function paymentReportEmailKey(value) {
	return String(value || "").trim().toLowerCase();
}

function swatiBroadcastSendMobileModal(data){
	
	var html =
			`<style>
				#mbroadcastWatiSendTable {
					border-collapse: collapse;
				}
				#mbroadcastWatiSendTable td, th {
					border: 1px solid #f7f7f7;
				}
			</style>
			<div id="mswatiBroadcastSendThroughMobile" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" data-backdrop="static" aria-hidden="true">
				<div class="modal-dialog modal-lg">
					<div class="d-flex flex-wrap wati-wrapper">
						<div class="modal-content border-0">
							<div class="modal-header py-1 bg-primary text-white">
								<div class="fsize-1 mb-0">
									<span class="">Selected Template: </span>
									<span class="" id="templateName"></span>
									<span class="" id="viewMethodCalling"></span>
								</div>
								<div class="d-flex align-items-center">
										<button type="button" class="btn btn-primary btn-sm d-flex align-items-center" style='gap:5px;' onclick="gotoBackWatiModal()">
											<svg style='width:15px;' xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
												<path stroke-linecap="round" stroke-linejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" />
											</svg>
											<span>Back</span>
										</button>
										<button id="mswatiBroadcastSendThroughMobileClose" style='width:16px;height:16px;font-size:22px;display:flex;justify-content:center;align-items:center;padding:0px 10px 4px;' type="button" class="btn btn-danger " onclick="selfModalHide('mswatiBroadcastSendThroughMobile'); closeModalAndFlushData();">&times;</button>
									</div>
							</div>
							<div class="modal-body pt-1">
								<div id="gupshupParamMappingWrap" class="full mb-2" style="display:none;">
									<div class="font-weight-bold mb-1" style="font-size:13px;">Map template placeholders:</div>
									<div id="gupshupParamMapping" class="d-flex flex-wrap" style="gap:8px;"></div>
								</div>
								<form id="sendWatiBroadcastMessage" class="full d-flex flex-column" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive" style='max-height: 500px;overflow-y: auto;'>
										<table id="mbroadcastWatiSendTable" class="table" style="font-size:14px;min-width:450px;">
											<thead>
												<tr style='background-color:#E7F3FF'>
													<th style='width:60px;' class="rounded-top-left-5 text-primary">
														<span style='margin-left:-5px;' class="custom-checkbox custom-control d-inline-block" id="allcheckedDiv"> 
															<input type="checkbox" id="allchecked" value="" class="custom-control-input"> 
															<label class="custom-control-label bold" for="allchecked">All</label> 
														</span>
													</th>
													<th style='width:70px;' class="text-primary">S. No.</th>
													<th class="px-1 text-primary">Name</th>
													<th class="px-1 text-primary">Parent Name</th>
													<th class="rounded-top-right-5 text-primary">Phone Number</th>
												</tr>
											</thead>
											<tbody>`;
											var seenBroadcastUserIds = {};
											var seenBroadcastPhones = {};
											var broadcastRowCount = 0;
											$.each($("input[name='student-move-another']:checked"), function(index, checkbox) {
												var userId = $(checkbox).val();
												if (!userId || seenBroadcastUserIds[userId]) {
													return;
												}
												seenBroadcastUserIds[userId] = true;
												var name = $(".student-name-" + userId).attr("studentname") || '';
												var grade = $(".student-name-" + userId).attr("studentgrade") || '';
												var parentName = $(".student-name-" + userId).attr("parentname") || '';

												var phones = [];
												$(".parent-phone-" + userId + ", .parent-phone-alt-" + userId +
												", .student-phone-" + userId + ", .student-phone-alt-" + userId).each(function() {
													var num = ($(this).attr("number") || "").trim();
													var phoneKey = paymentReportPhoneKey(num);
													if (!num || num === "null null" || phoneKey.length <= 3 || seenBroadcastPhones[phoneKey]) {
														return;
													}
													seenBroadcastPhones[phoneKey] = true;
													phones.push(num);
												});

												if (phones.length > 0) {
													broadcastRowCount += 1;
													var count = broadcastRowCount;

													html += `<tr id="esmsgcol_${userId}">
																<td>
																	<div class="custom-checkbox custom-control">
																		<input type="checkbox" name="chk-users-lead" 
																			id="${userId}" 
																			value="${userId}" 
																			class="custom-control-input checkToSend">
																		<label id="label_${userId}" 
																			class="custom-control-label" 
																			for="${userId}"></label>
																	</div>
																</td>
																<td class="font-weight-bold">${count}</td>
																<td class="font-weight-bold">
																	<input type="hidden" name="name" value="${name}" class="name">
																	<input type="hidden" name="grade" value="${grade}" class="grade">
																	<input type="hidden" name="parentName" value="${parentName}" class="parentName">
																	${name}
																	<span class="stmsg" id="esmsg_${userId}"></span>
																</td>
																<td class="font-weight-bold">${parentName || '-'}</td>
																<td>
																	${phones.map(p => `
																		<input type="hidden" name="mobileNo" value="+${p}" class="mobileNo">
																		<div data-contact-phone="+${p}">+${p}</div>
																	`).join('')}
																</td> 
															</tr>`;
												}
											});
											html+=`</tbody>
										</table>  
									</div>`;
									html+=`
									<div class="d-flex justify-content-between align-items-center">
										<div id="selectedMessageCount">
											<span id="selectionCount" class="mb-2 bg-primary text-white px-3 p-2 rounded-5"></span>
										</div>
										<div id="confirm_btn_data"></div>
									</div>	
								</form>
							</div>
						</div>
					</div>

					<div id="previewWatiModal" class="modal-content border-0 wati-template hide-wati-template" style="max-width:300px;">
						<div class="modal-header text-white bg-primary" style='padding: 6.5px;'>
							<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
							<button type="button" class="close text-white" onclick="viewWatiTemplate(false)"><span aria-hidden="true">&times;</span></button>
						</div>
						<div class="modal-body px-1">
							<div class="mobile-frame mx-auto">
								<div class="mobile-frame-top-bar">
									<div class="status-bar">
										<div class="time">`;
											var D = new Date();
											var H = D.getHours();
											var M = D.getMinutes(); 
												H>12?H=H -12:H;
												M<10?M='0'+M:M;
										html+=`${H}:${M}</div>
										<div class="icons">
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
												<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
											</svg>
										</div>
									</div>
									<div class="header">
										<span class="d-inline-block" style="line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
												<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
											</svg>
										</span>
										<span class="circle whatsapp-provider-label">Wati</span>
										<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
												<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
											</svg>
										</span>
									</div>
								</div>
								<div class="screen">
									<div class="content">
										<div class="full" id="priviewTemplateSecond" style="font-size:13px"></div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>`;
		return html;
}
function getWatiTemplatesHtml(){
	var html='';
	html+='<div class="for_watiLogsTableData done" id="logData"> </div>'
	+'<div class="for_allWatiTemplatesList done" id="allWatiTemplatesList"> </div>'
	+'<div class="for_mbroadcastWatiSendTable done" id="usrPopData"> </div>'
	+'<div class="for_userPopDataEmaildone" id="userPopDataEmail"> </div>'
	+'<div id="allWatiUsersList"> </div>'
	+'<div class="for_successFailedWatiMessagesModal done" id="usrPopDataOnResend"> </div>'
	+'<div class="for_successFailedEmailMessagesModal done" id="usrPopDataOnResendEmail"> </div>'
	+'<div class="for_allEmailTemplatesList done" id="allEmailTemplatesList"></div>';
	return html;
}

function customWatiTemplatesList(tdata){

	var html=
		`<style>
			#watiBroadcastTable {
				border-collapse: collapse;
				border-radius: 10px;
			}
			#watiBroadcastTable td, th {
				border: 1px solid #f7f7f7;
			}
		</style>
		<div id="mcustomWatiTemplatesList" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" data-backdrop="static" aria-hidden="true">
			<div class="modal-dialog modal-lg">
				<div class="d-flex flex-wrap wati-wrapper">
					<div class="modal-content border-0 watiBroadcastTableDiv">
						<div class="modal-header py-1 bg-primary text-white">
							<div class="">
								<p class="fsize-1 mb-0 font-weight-bold">Wati Broadcast</p>
							</div>
							<button type="button" class="close text-white" onclick="selfModalHide('mcustomWatiTemplatesList'); closeModalAndFlushData();">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1" style='max-height: 500px;overflow-y: auto;'>
							<div class="flex-grow-1">
								<form class="full" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive">
										<table class="table" id="mwatiBroadcastTable" style="font-size:14px;min-width:450px">
											<thead>
												<tr style='background-color:#E7F3FF;'>
													<th style="width: 15%;color:#007EFF !important;" class="border text-white rounded-top-left-5">S. No.</th>
													<th style="width: 40%;color:#007EFF !important;" class="border text-white">Template Name</th>
													<th style="color:#007EFF !important;" class="border text-white text-center">View</th>
													<th style="color:#007EFF !important;" class="border text-white text-center rounded-top-right-5">Send Broadcast</th>
												</tr>
											</thead>
											<tbody>`;
											
											if(tdata.messageTemplates){
												var srNo = 1;
												$.each(tdata.messageTemplates, function(index, element) { //console.log('ALL DATA :: '+ JSON.stringify(element)); console.log('element.customParams :: '+ JSON.stringify(element.customParams));
													var templateName = element.elementName;
													if(element.status=="APPROVED"){
														html+=`<tr id="table_row_`+element.elementName+`">
																<td style="vertical-align: middle !important;" class="font-weight-bold">`+ srNo +`</td>
																<td style="vertical-align: middle !important;" class="font-weight-bold">`+element.elementName+`</td>
																<td style="vertical-align: middle !important;" class="text-center">
																	<a href="javascript:void(0)" class="btn btn-outline-dark btn-sm" onclick="viewWatiTemplate(true, `+index+`, '`+templateName+`')">
																		View<i class="fa fa-eye ml-1"></i>
																	</a>
																</td>
																<td style="vertical-align: middle !important;" class="text-center">`;
																	html+=`<a href="javascript:void(0)" class="btn btn-primary btn-sm" onclick="sendWatiNotification(\'`+templateName+`\',`+index+`)">
																		Select<i class="pe-7s-paper-plane font-size-lg ml-1"></i>
																	</a>`;
																html+=`</td>
															</tr>`;
														srNo++;
													}
												});
											}
											html+=`</tbody>
										</table>  
									</div>	          
								</form>
							</div>
						</div>
					</div>
					<div id="previewWatiModal" class="modal-content border-0 wati-template hide-wati-template" style="max-width:300px;">
						<div class="modal-header py-1 text-white bg-primary">
							<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
							<button type="button" class="close text-white" onclick="viewWatiTemplate(false)"><span aria-hidden="true">&times;</span></button>
						</div>
						<div class="modal-body px-1">
							<div class="mobile-frame mx-auto">
								<div class="mobile-frame-top-bar">
									<div class="status-bar">
										<div class="time">`;
											var D = new Date();
											var H = D.getHours();
											var M = D.getMinutes(); 
												H>12?H=H -12:H;
												M<10?M='0'+M:M;
										html+=`${H}:${M}</div>
										<div class="icons">
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
												<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
											</svg>
										</div>
									</div>
									<div class="header">
										<span class="d-inline-block" style="line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
												<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
											</svg>
										</span>
										<span class="circle whatsapp-provider-label">Wati</span>
										<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
												<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
											</svg>
										</span>
									</div>
								</div>
								<div class="screen">
									<div class="content">
										<div class="full" id="priviewTemplate" style="font-size:13px"></div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function successFailedWatiMessagesModal(allData) {
	// console.log(" successFailedWatiMessagesModal data :: " + JSON.stringify(allData));
	
	sData = [];
	fData = [];
	// Gupshup only: always show as sent — the per-recipient failed split is
	// intentionally not surfaced there; real delivery status comes back later
	// via the WhatsApp status webhook, not this response. Wati keeps the real
	// per-recipient success/failed split below.
	var isGupshupResult = (typeof STUDENT_BROADCAST_PROVIDER !== 'undefined')
		&& STUDENT_BROADCAST_PROVIDER === 'GUPSHUP';
	if(allData!=null && allData!=undefined){
		//console.log('having data');
		allData.forEach(leadElement => {
			// $("#wati_logs_link_"+leadElement.leadID).show();
			if(isGupshupResult || leadElement.status=='success'){
				sDataObj={};
				//console.log("leadElement at successFailedWatiMessagesModal :: " + leadElement);
				sDataObj["phoneNumber"]=leadElement.phoneNumber;
				sDataObj["leadId"]=leadElement.leadID;
				sDataObj["name"]=leadElement.name;
				sDataObj["mobileNo"]=leadElement.mobileNo;
				sDataObj["grade"]=leadElement.grade;
				sDataObj["leadVerifiedStatus"]=leadElement.leadVerifiedStatus;
				sData.push(sDataObj);
			}else{
				fDataObj={};
				//console.log("leadElement at successFailedWatiMessagesModal :: " + leadElement);
				fDataObj["phoneNumber"]=leadElement.phoneNumber;
				fDataObj["leadId"]=leadElement.leadID;
				fDataObj["name"]=leadElement.name;
				fDataObj["mobileNo"]=leadElement.mobileNo;
				fDataObj["grade"]=leadElement.grade;
				fDataObj["leadVerifiedStatus"]=leadElement.leadVerifiedStatus;
				fData.push(fDataObj);
			}
		});
	}
	var html = 
			`
			<style>
				#successWatiTable, failedWatiTable {
					border-collapse: collapse;
					border-radius: 10px;
				}
				#successWatiTable td, th , #failedWatiTable td, th {
					border: 1px solid #f7f7f7;
				}
				#successWatiTable tr:nth-child(odd), #failedWatiTable tr:nth-child(odd) {
					background-color: #F7F7F7;
				}
			</style>
				<div id="successFailedWatiMessagesModal" class="modal fade bd-example-modal-lg fade-scale" tabindex="-1" role="dialog" aria-labelledby="myLargeModalLabel" data-backdrop="static" aria-hidden="true">
					<div class="modal-dialog modal-lg">
						<div class="d-flex flex-wrap wati-wrapper">
							<div class="modal-content border-0">
								<div class="modal-header py-1 bg-primary text-white">
									<div class="fsize-1 mb-0">
										<span class="">Selected Template: </span>
										<span class="" id="templateNameSF"></span>
										<span class="" id="viewMethodCallingSF"></span>
									</div>
									<div class="d-flex align-items-center">
										<button type="button" class="btn btn-primary btn-sm d-flex align-items-center" style='gap:5px;' onclick="selfModalHide('successFailedWatiMessagesModal');gotoBackWatiModal()">
											<svg style='width:15px;' xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
												<path stroke-linecap="round" stroke-linejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" />
											</svg>
											<span>Back</span>
										</button>
										<button id="successFailedWatiMessagesModalClose" style='width:16px;height:16px;font-size:22px;display:flex;justify-content:center;align-items:center;padding:0px 10px 4px;' type="button" class="btn btn-danger " onclick="selfModalHide('successFailedWatiMessagesModal'); closeModalAndFlushData();">&times;</button>
									</div>
								</div>

								<div class="modal-body pt-1" style='max-height: 500px;overflow-y: auto;'>
									<div class="d-flex flex-column" style='gap: 10px;'>
										<div id="successWatiDiv" class="border border-success rounded-10">
											<div class="d-flex justify-content-between align-items-center">
												<p class="m-0 p-1 d-flex align-items-center" style='gap:5px;'>
													<span style='padding: 1px 5px;font-size:10px;' class="bg-primary rounded-5 text-white">`+ sData.length +`</span>
													<span class="font-weight-bold">Message Sent</span>
													<i class="fa fa-solid fa-check bg-success text-white rounded-circle" style='width:16px;height:16px;text-align:center;padding: 3px;font-size: 10px;'></i>
												</p>
												<i id='chevron_success' class="fa fa-solid fa-chevron-down text-success px-2"></i>
											</div>	
											<div id='successWatiTableDiv' class="full table-responsive px-1 font-12">
												<table id="successWatiTable" class="table mt-1 mb-0" style="font-size:14px;min-width:450px;">
													<thead>
														<tr style='background-color:#E7F3FF'>
															<th style='width:80px;' class="rounded-top-left-5 px-1 text-primary">S. No.</th>
															<th class="px-1 text-primary">Name</th>
															<th class="rounded-top-right-5 text-primary">Phone Number</th>
														</tr>
													</thead>
													<tbody class="lead-table-css">`
													if(sData != null){
															$.each(sData, function(index, value){
																var count = index + 1;
																if(value.mobileNo != null && value.mobileNo != ''){
																	html+=`<tr id="esmsgcol_`+value.leadId+`">
																		<td>
																			<p class="m-0 font-weight-bold font-12">`+count+`</p>
																		</td>
																		<td>
																			<p class="m-0 font-weight-bold font-12"><span id="esmsg_`+value.leadId+`">`+value.name+`</span></p>
																		</td>
																		<td>
																			<p class="m-0 font-12">`+value.phoneNumber+`</p>
																		</td>
																	</tr>`;
																}
															});
														}
													html+=`</tbody>
												</table>
											</div>
										</div>
										
										<form id="resendWatiMessages" class="full d-flex flex-column" action="javascript:void(0);"`+(fData.length === 0 ? ' style="display:none;"' : '')+`>
											<div id='failedWatiDiv' class='border border-danger rounded-10'>
												<div class="d-flex justify-content-between align-items-center">
													<p class="m-0 p-1 d-flex align-items-center" style='gap:5px;'>
														<span style='padding: 1px 5px;font-size:10px;' class="bg-danger rounded-5 text-white">`+ fData.length +`</span>
														<span class="font-weight-bold">Message Not Sent</span>
														<i class="fa fa-solid fa-exclamation text-white bg-danger rounded-circle" style='width:16px;height:16px;text-align:center;padding: 3px;font-size: 10px;'></i>
													</p>
													<i id='chevron_failed' class="fa fa-solid fa-chevron-down text-danger px-2"></i>
												</div>

												<div id='failedWatiTableDiv' class="full table-responsive px-1 font-12">
													<table id="failedWatiTable" class="table mt-1 mb-0" style="font-size:14px;min-width:450px;">
														<thead>
															<tr style='background-color:#E7F3FF'>
																<th style='width:40px;' class="rounded-top-left-5 text-primary">
																	<span style='margin-left:-5px;' class="custom-checkbox custom-control d-inline-block" id="allcheckedDivFailed"> 
																		<input type="checkbox" id="allcheckedFailed" value="" class="custom-control-input"> 
																		<label class="custom-control-label bold" for="allcheckedFailed">All</label> 
																	</span>
																</th>
																<th style='width:50px;' class="text-primary">S. No.</th>
																<th class="px-1 text-primary">Name</th>
																<th class="rounded-top-right-5 text-primary">Phone Number</th>
															</tr>
														</thead>
														<tbody class="lead-table-css">`
															if(fData != null){
																$.each(fData, function(index, value){
																	var count = index + 1;
																	if(value.mobileNo != null && value.mobileNo != ''){
																		html+=`<tr id="esmsgcol_`+value.leadId+`">
																			<td>
																				<div class="custom-checkbox custom-control">
																					<input type="checkbox" name="chk-users-lead-resend" id="failed_`+value.leadId+`" value="`+value.leadId+`" class="custom-control-input checkToSendFailed">
																					<label id="label_failed_`+value.leadId+`" class="custom-control-label" for="failed_`+value.leadId+`"></label>
																				</div>
																			</td>
																			<td class="font-weight-bold">
																				`+count+`
																			</td>
																			<td class="font-weight-bold">
																				<input type="hidden" name="name" value="`+value.name+`" class="name font-12">
																				`+value.name+`
																			</td>
																			<td>
																			<input type="hidden" name="mobileNo" value="`+value.mobileNo+`" class="mobileNo font-12">
																				`+value.phoneNumber+`
																			</td>	
																		</tr>`;
																	}
																});
															}
														html+=`</tbody>
													</table>  
													<div id="selectedMessageCountOnFailed" class="my-2">
														<span id="selectionCountOnFailed" class="mb-2 bg-primary text-white px-3 p-2 rounded-5 font-12"></span>
													</div>
												</div>
											</div>
											<div id="resendWatiMessagesData">Resend</div>
										</form>
									</div>
								</div>
							</div>
						</div>

						<div id="previewWatiModal" class="modal-content border-0 wati-template hide-wati-template" style="max-width:300px;">
							<div class="modal-header text-white bg-primary" style='padding: 6.5px;'>
								<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
								<button type="button" class="close text-white" onclick="viewWatiTemplate(false)"><span aria-hidden="true">&times;</span></button>
							</div>
							<div class="modal-body px-1">
								<div class="mobile-frame mx-auto">
									<div class="mobile-frame-top-bar">
										<div class="status-bar">
											<div class="time">`;
												var D = new Date();
												var H = D.getHours();
												var M = D.getMinutes(); 
													H>12?H=H -12:H;
													M<10?M='0'+M:M;
											html+=`${H}:${M}</div>
											<div class="icons">
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
													<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
												</svg>
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
													<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
												</svg>
												<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
													<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
												</svg>
											</div>
										</div>
										<div class="header">
											<span class="d-inline-block" style="line-height: 0px;">
												<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
													<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
												</svg>
											</span>
											<span class="circle whatsapp-provider-label">Wati</span>
											<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
												<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
													<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
												</svg>
											</span>
										</div>
									</div>
									<div class="screen">
										<div class="content">
											<div class="full" id="priviewTemplateThird" style="font-size:13px"></div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>`;
		return html;
}


function viewWatiTemplate(flag, indexNumber, templateName){ //console.log("flag ::" + flag + " indexNumber :: "+indexNumber + " templateName:: "+templateName);
	if(flag){
		$("#table_row_"+ templateName).addClass('selected_row').siblings().removeClass('selected_row');
		$(".wati-wrapper").addClass("active-wati-template");
		$(".wati-template").removeClass("hide-wati-template");
		$(".wati-template").addClass("show-wati-template");
		$("#priviewTemplate").html('');
		$("#priviewTemplateSecond").html('');
		$("#priviewTemplateThird").html('');
		setTimeout(function(){
			$("#priviewTemplate").html(getViewTemplate(watiTemplateContent.messageTemplates[indexNumber]));
			$("#priviewTemplateSecond").html(getViewTemplate(watiTemplateContent.messageTemplates[indexNumber]));
			$("#priviewTemplateThird").html(getViewTemplate(watiTemplateContent.messageTemplates[indexNumber]));
			var previewProviderLabel = 'Wati';
			if (typeof getCurrentWhatsappBroadcastProviderMeta === 'function') {
				previewProviderLabel = getCurrentWhatsappBroadcastProviderMeta().label || previewProviderLabel;
			} else if (typeof STUDENT_BROADCAST_PROVIDER !== 'undefined' && STUDENT_BROADCAST_PROVIDER === 'GUPSHUP') {
				previewProviderLabel = 'Gupshup';
			}
			$('.whatsapp-provider-label').text(previewProviderLabel);
		},200)
	}else{
		$(".wati-wrapper").removeClass("active-wati-template");
		$(".wati-template").addClass("hide-wati-template");
		$(".wati-template").removeClass("show-wati-template");
	}
}

function getViewTemplate(data){ //console.log("inside getViewTemplate data :: " + JSON.stringify(data));
    var jsonData= [data] //console.log("inside getViewTemplate jsonData :: " + JSON.stringify(jsonData));
	var html =  '';
	var imgURL = '';
	var providerMeta = (typeof getCurrentWhatsappBroadcastProviderMeta === 'function') ? getCurrentWhatsappBroadcastProviderMeta() : null;
	var isGupshupPreview = (providerMeta && providerMeta.key === 'GUPSHUP')
		|| (typeof STUDENT_BROADCAST_PROVIDER !== 'undefined' && STUDENT_BROADCAST_PROVIDER === 'GUPSHUP');
        $.each(jsonData, function(index, value){ //console.log('value : '+ JSON.stringify(value.header));
            html+='<div class="main-card card mx-auto mb-3" style="max-width:300px;">'
            +'<div class="card-body p-2">'
				if(value.header != null && value.header.mediaUrl){
					html+='<img src="'+value.header.mediaUrl+'" class="w-100 mb-3" style="max-width:250px">'
				}else if(value.header != null && value.header.mediaFromPC!=null && value.header.mediaFromPC!=''){
					html+='<img src="/'+ imgURL+value.header.mediaFromPC+'" class="w-100 mb-3" style="max-width:250px">'
				}
                html+='<ul class="p-0">';
					var previewBody = value.bodyOriginal;
					if (isGupshupPreview && Array.isArray(value.customParams)) {
						$.each(value.customParams, function(_, param) {
							var placeholder = "{{" + param.paramName + "}}";
							if (param.paramValue) {
								var boldVal = "<b>" + param.paramValue + "</b>";
								previewBody = previewBody.split(boldVal).join("<b>" + placeholder + "</b>");
								previewBody = previewBody.split(param.paramValue).join(placeholder);
							}
						});
					}
					var list = previewBody.split("\n");
                    $.each(list, function(i, item){
                        html+='<li class="'+(i<5? "mb-3":(i==15? "mb-3":""))+'">'+item+'</li>';
                    });
                html+='</ul>'
                +'<div class="mt-3">'
                    +value.footer
                +'</div>'
                +'<hr class="mb-0"/>'
                +'<div class="full">';
					if(value.buttons != null && value.buttons != ''){
						$.each(value.buttons, function(i, item){
							html+='<div class="full font-weight-semi-bold text-primary text-center py-1">'+item.parameter.text+'</div>';
						});
					}
				html+='</div>'
            +'</div>'
        +'</div>';
        });
    return html;
}

function gotoBackWatiModal(){
	$('#allchecked').prop('checked',false);
	$('input[name="chk-users-lead"]').prop('checked',false);
	$('#allcheckedFailed').prop('checked',false);
	$('input[name="chk-users-lead-resend"]').prop('checked',false);
	$("#mswatiBroadcastSendThroughMobile").modal("hide");
	$("#successFailedWatiMessagesModal").modal("hide");
	$("#mcustomWatiTemplatesList").modal("show");
	viewWatiTemplate(false);
}

function getSelectedUsersData() {
    var selectedUsers = [];
    var seenSendPhones = {};

    $.each($("input[name='chk-users-lead']:checked"), function() {
        var row = $(this).closest("tr");
        var userId = $(this).val();   // <-- this is leadId
        var name = row.find("input.name").val() || '';
        var grade = row.find("input.grade").val() || '';
        var parentName = row.find("input.parentName").val() || '';

        // collect hidden mobile numbers in this row

        row.find("input.mobileNo").each(function() {
            var num = ($(this).val() || "").trim();
            var phoneKey = paymentReportPhoneKey(num);
            if (!num || !phoneKey || seenSendPhones[phoneKey]) {
				return;
            }
			seenSendPhones[phoneKey] = true;
			selectedUsers.push({
				userId: userId,
				name: name,
				grade:grade,
				parentName: parentName,
				mobileNo: num
			});
        });  
    });

    return selectedUsers;
}


function sendWatiNotification(templateName, index){
	var request={};
	$("#table_row_"+ templateName).addClass('selected_row').siblings().removeClass('selected_row');
	$('#templateName').html('<b>' + templateName + '</b> '); //$('#confirm_btn_data').html('<a id="confirm_btn" class="btn btn-primary mr-2" href="javascript:void(0);"  onclick="return showWarningMessageShow(\'Are you sure you want to send this data?\',\'sendWatiNotification( \\\''+templateName+'\\\','+index+') \');">SEND MSG</a>');
	boolval =true;
	$('#viewMethodCalling').html('<a href="javascript:void(0)" class="btn btn-primary btn-sm rounded-circle" onclick="viewWatiTemplate('+boolval+','+index+', `'+templateName+'`);" > <i class="fa fa-eye text-white"></i> </a>');

	$('#confirm_btn_data').html('<a id="confirm_btn" class="btn btn-primary mr-2" href="javascript:void(0);" >SEND</a>');
	$('#selectionCount').html('<span>Selected- </span><span id="selectedCount">0</span> / <span id="totalCount">0</span>');
	if (typeof renderGupshupParamMapping === 'function' && typeof getSelectedWhatsappBroadcastTemplate === 'function') {
		renderGupshupParamMapping(getSelectedWhatsappBroadcastTemplate(index));
	}
	$("#mswatiBroadcastSendThroughMobile").modal("show");

	// var table = $('#mbroadcastWatiSendTable').DataTable(); 
    // if (table) {
    //     table.destroy();
    // }
	// $("#mbroadcastWatiSendTable").dataTable({
	// 	columnDefs: [
	// 		{ orderable: false, targets: 0 }
	// 	]
	// });
	$("#mcustomWatiTemplatesList").modal("hide");

	var totalCheckboxes = $(".checkToSend").length;
    $("#totalCount").text(totalCheckboxes);
	
	$("#confirm_btn").click(function () {
		console.log("Confirm btn clicked::");
		var sleads ='';
		var leadNo='';
		$.each($("input[name='chk-users-lead']:checked"), function(){
			leadNo = leadNo+','+$(this).val();
		});
		
		sleads = sleads + leadNo;
		var selectedLeads = sleads.substring(1,sleads.length); 
		//console.log("selectedLeads:::" + selectedLeads);
		if(selectedLeads==''){ 
			// $('#remarksresetDelete1').modal('hide');
			$('#remarksresetDelete2').modal('hide');
			showMessageTheme2(0, 'Please check any one user to send message','',false);
			return false;
		}else{
			// Keep the payload out of the inline onclick string: names/template names containing
			// quotes or backslashes would otherwise break the generated JS (SyntaxError).
			window.pendingWatiBroadcast = {index: index, templateName: templateName, selectedUsers: JSON.stringify(getSelectedUsersData())};
			showWarningMessageShow('Are you sure you want to send this data?','sendWatiNotificationToUserForStudent(window.pendingWatiBroadcast.index,window.pendingWatiBroadcast.templateName,window.pendingWatiBroadcast.selectedUsers,\'send\')', 'info-modal-sm');
		}

	});
	//viewWatiTemplate(false);

	$(".checkToSend").click(function(){
		updateSelectionCount();
		var arrChkBox = [];
		if($(".checkToSend:checked").length>0){
			if($(".checkToSend:checked").length == $(".checkToSend").length){
				$("#allchecked").prop("checked",true);
			}else{
				$("#allchecked").prop("checked",false);
			}
			// $("#allcheckedDiv").addClass("d-inline-block").removeClass("d-none");
		}else{
			// $("#allcheckedDiv").addClass("d-none").removeClass("d-inline-block");
			$("#allchecked").prop("checked",false);
		}
	});
	$("#allchecked").click(function(){
		if($(this).prop("checked")){
			$(".checkToSend").prop("checked",true);
		}else{
			$(".checkToSend").prop("checked",false);
		}
		updateSelectionCount();
	});

	function updateSelectionCount(){
        var selectedCount = $(".checkToSend:checked").length;
        $("#selectedCount").text(selectedCount);
    }
}

function gotoBackWatiModal(){
	$('#allchecked').prop('checked',false);
	$('input[name="chk-users-lead"]').prop('checked',false);
	$('#allcheckedFailed').prop('checked',false);
	$('input[name="chk-users-lead-resend"]').prop('checked',false);
	$("#mswatiBroadcastSendThroughMobile").modal("hide");
	$("#successFailedWatiMessagesModal").modal("hide");
	$("#mcustomWatiTemplatesList").modal("show");
	viewWatiTemplate(false);
}

function selfModalHide(modalID){
	$("#"+modalID).modal("hide");
	viewWatiTemplate(false);
}
function deleteWarning(warningMessage, callbackFunction) {
	var html =
		'<div class="modal fade fade-scale mt-3" id="remarksresetDelete2" tabindex="-1" aria-hidden="true" >'
			+'<div class="modal-dialog modal-sm" role="document">'
				+'<div class="modal-content shadow-lg">'
					+'<div class="modal-header pt-2 pb-2 bg-primary justify-content-center">'
						+'<h5 class="heading text-white text-center" id="warningMessage2">' + warningMessage + '</h5>'
					+'</div>'
					+'<div id="statusMessage-2" class="modal-body delete-modal text-center">'
						+'<i class="fas fa-sync fa-4x text-primary"></i>'
					+'</div>'
					+'<div class="modal-footer">'
						+'<div class="m-auto">'
							+'<button id="resetDeleteErrorWarningYes2" type="button" class="btn btn-outline-primary mr-2">Yes</button>'
							+'<button id="resetDeleteErrorWarningNo2" type="button" class="btn btn-primary mr-1" data-dismiss="modal">No</button>'
							+'<button id="resetDeleteErrorWarningCancel2" type="button" class="btn btn-success mr-1" data-dismiss="modal" style="display: none;">Close</button>'
						+'</div>'
					+'</div>'
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}


function getWatiLogsRecordsFilterModal(){
	var html=
		`<div class="modal fade" id="watiLogsRecordsFilterModal" role="dialog">
			<div class="modal-dialog modal-xl">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary text-white">
						<h5 class="modal-title ">Broadcast Logs</h5>
						<button type="button" class="close text-white" data-dismiss="modal">&times;</button>
					</div>
					<div class="modal-body" style="margin-top: 0 !important; position: relative; padding: 15px !important;">
						<form class="form-row custom-field-scope" id="watiLogsRecords" autocomplete="off">
						<div class="col-md-12 col-lg-2">
							<div class="form-group custom-field">
								<select name="counsolerToSearch" id="counsolerToSearch" class="form-control" multiple>'
									<option value="">Select Counsoler</option>'
								</select>
								<label>Counsoler Name</label>
							</div>
						</div>
							<div class="col-md-12 col-lg-2">
								<div class="form-group custom-field">
									<select class="form-control mr-1" id="searchDateType" name="searchDateType">
										<option value="DAY">Today</option>
										<option value="WEEK">Week</option>
										<option value="MONTH">Month</option>
										<option value="CUSTOM">Custom</option>
									</select>
									<label>Fillter</label>
								</div>
							</div>
							<div class="col-md-12 col-lg-2" id="endDateDiv">
								<div class="form-group custom-field">
									<input class="form-control" name="startDate" id="startDate" placeholder=" "/>    
									<label>Start Date<sup class="text-danger">*</sup></label>
								</div>
							</div> 
							<div class="col-md-12 col-lg-2" id="endDateDiv">
								<div class="form-group custom-field">
									<input class="form-control" name="endDate" id="endDate" placeholder=" "/>    
									<label>End Date<sup class="text-danger">*</sup></label>
								</div>
							</div>
							<div class="col-md-12 col-lg-1">
								<div class="form-group custom-field">
									<input class="form-control" name="pageSize" id="pageSize" value="10" placeholder=" " onkeydown="return M.digit(event);"/>    
									<label>Page Size<sup class="text-danger">*</sup></label>
								</div>
							</div>
						</form>
						<hr/>
						<div id="watilogsRecordsWrapper">
							<table class="table table-bordered font-12 border-radius-table" id="watilogsRecordsTable" style="width:100%">
								<thead>
									<tr>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10" style="5% !important">Sr no.</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Counselor Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Student Name | Student ID</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Provider</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Template Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Status</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Delivered Date Time</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">Action</th>
									</tr>
								</thead>
								<tbody id="watilogsRecordsTbody"></tbody>
							</table>
						</div>
						<div class="watiRecordsListPagging"></div>
					</div>
					<div class="modal-footer">
						<button type="button" class="btn btn-danger" data-dismiss="modal">Cancel</button>
						<button type="button" class="btn btn-success" onclick="getWatiLogsRecords(\'watiLogsRecords\', \'1\');">Search</button>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function getWatiRecordsList(data){
	var html=``;
	if(data.details.length>0){
		$.each(data.details, function(i, v){
			var providerVal = v.provider || 'WATI';
			var providerBadgeClass = providerVal === 'GUPSHUP' ? 'badge-success' : 'badge-info';
			html+=
			`<tr>
				<td>${((data.pageNo-1)*10)+(i+1)}</td>
				<td>${v.counselorName}</td>
				<td>${v.studentName} | <b>${v.rollNo}</b></td>
				<td><span class="badge ${providerBadgeClass} text-white">${providerVal}</span></td>
				<td>${v.templateName}</td>
				<td>${v.status}</td>
				<td>${convertDatetimeWithFormat(v.deliveredDateTime, 'Asia/Kolkata', USER_TIMEZONE, 'MMM DD, YYYY hh:mm a')}</td>
				<td>
					<a href="javascript:void(0)" class="btn btn-sm btn-primary" onclick="showWatiLogDetails(\'${v.id}\',\'${v.watiContactNo}\', \'${v.templateName}\')">View</a>
				</td>
			</tr>`;
		});
	}else{
		html+=
			`<tr>
				<td colspan="8" class="font-weight-bold text-center">No record found</td>
			</tr>`;
	}
	return html;
}


function getWatiLogDetailsModal(){
	var html=
		`<div class="modal fade" id="watiLogDetailsModal" role="dialog">
			<div class="modal-dialog modal-xl">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary text-white">
						<h5 class="modal-title ">Logs Details</h5>
						<button type="button" class="close text-white" data-dismiss="modal">&times;</button>
					</div>
					<div class="modal-body" style="margin-top: 0 !important; position: relative; padding: 15px !important;">
						<div id="watiLogDetailsWrapper">
							<table class="table table-bordered font-12 border-radius-table" id="watiLogDetailsTable" style="width:100%">
								<thead>
									<tr>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10" style="5% !important">Sr no.</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Template Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Delivered Date Time</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">Action</th>
									</tr>
								</thead>
								<tbody id="watiLogDetailsTbody"></tbody>
							</table>
						</div>
					</div>
					<div class="modal-footer">
						<button type="button" class="btn btn-danger" data-dismiss="modal">Cancel</button>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function getMailLogsRecordsFilterModal(){
	var html=
		`<div class="modal fade" id="mailLogsRecordsFilterModal" role="dialog">
			<div class="modal-dialog modal-xl">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary text-white">
						<h5 class="modal-title ">Mail Logs</h5>
						<button type="button" class="close text-white" data-dismiss="modal">&times;</button>
					</div>
					<div class="modal-body" style="margin-top: 0 !important; position: relative; padding: 15px !important;">
						<form class="form-row custom-field-scope" id="mailLogsRecords" autocomplete="off">
						<div class="col-md-12 col-lg-2">
							<div class="form-group custom-field">
								<select name="counsolerToSearch" id="counsolerToSearch" class="form-control" multiple>'
									<option value="">Select Counsoler</option>'
								</select>
								<label>Counsoler Name</label>
							</div>
						</div>
							<div class="col-md-12 col-lg-2">
								<div class="form-group custom-field">
									<select class="form-control mr-1" id="searchDateType" name="searchDateType">
										<option value="DAY">Today</option>
										<option value="WEEK">Week</option>
										<option value="MONTH">Month</option>
										<option value="CUSTOM">Custom</option>
									</select>
									<label>Fillter</label>
								</div>
							</div>
							<div class="col-md-12 col-lg-2" id="endDateDiv">
								<div class="form-group custom-field">
									<input class="form-control" name="startDate" id="startDate" placeholder=" "/>    
									<label>Start Date<sup class="text-danger">*</sup></label>
								</div>
							</div> 
							<div class="col-md-12 col-lg-2" id="endDateDiv">
								<div class="form-group custom-field">
									<input class="form-control" name="endDate" id="endDate" placeholder=" "/>    
									<label>End Date<sup class="text-danger">*</sup></label>
								</div>
							</div>
							<div class="col-md-12 col-lg-1">
								<div class="form-group custom-field">
									<input class="form-control" name="pageSize" id="pageSize" value="10" placeholder=" " onkeydown="return M.digit(event);"/>    
									<label>Page Size<sup class="text-danger">*</sup></label>
								</div>
							</div>
						</form>
						<hr/>
						<div id="maillogsRecordsWrapper">
							<table class="table table-bordered font-12 border-radius-table" id="maillogsRecordsTable" style="width:100%">
								<thead>
									<tr>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10" style="5% !important">Sr no.</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Student Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Counsoler Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Subject</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Status</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Delivered Date Time</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">Action</th>
									</tr>
								</thead>
								<tbody id="maillogsRecordsTbody"></tbody>
							</table>
						</div>
						<div class="mailRecordsListPagging"></div>
					</div>
					<div class="modal-footer">
						<button type="button" class="btn btn-danger" data-dismiss="modal">Cancel</button>
						<button type="button" class="btn btn-success" onclick="getMailLogsRecords(\'mailLogsRecords\', \'1\');">Search</button>
					</div>
				</div>
			</div>
		</div>
		<div id="emailBroadcastLogsTemplate2" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-md" style='width: 80% !important;'>
                <div class="modal-content border-0">
                    <div class="modal-header py-1 text-white bg-primary">
                        <p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
                        <button type="button" class="close text-white" onclick="hideEmailTemplate()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <div class="modal-body px-1">
                        <div class="mx-auto">
                            <div class="screen">
                                <div class="content">
                                    <div class="full" id="emailBroadcastLogsTemplatePreview2" style="font-size:13px"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
	return html;
}

function getMailRecordsList(data){
	var html=``;
	if(data.details.length>0){
		$.each(data.details, function(i, v){
			html+=
			`<tr>
				<td>${((data.pageNo-1)*10)+(i+1)}</td>
				<td>${v.receiver}</td>
				<td>${v.sender}</b></td>
				<td>${v.subject}</td>
				<td>${v.status}</td>
				<td>${v.createdAt}</td>
				<td>
					<a href="javascript:void(0)" class="btn btn-sm btn-primary" onclick="getEmailBroadcastLogsTemplate2(\'${v.actionId}\',\'${v.reciverId}\')">View</a>
				</td>
			</tr>`;
		});
	}else{
		html+=
			`<tr>
				<td colspan="7" class="font-weight-bold text-center">No record found</td>
			</tr>`;
	}
	return html;
}


function getViewWatiTemplateModal(templates = []) {
	if (!Array.isArray(templates) || templates.length === 0) {
		return `
			<div id="viewWatiTemplateModal" class="modal fade bd-example-modal-lg fade-scale" role="dialog" aria-hidden="true">
				<div class="modal-dialog modal-xl" style="width: 80% !important;">
					<div class="modal-content border-0">
						<div class="modal-header py-1 bg-primary text-white">
							<h5 class="modal-title font-weight-bold">Wati Logs</h5>
							<button type="button" class="close text-white" data-dismiss="modal">
								<span aria-hidden="true">×</span>
							</button>
						</div>
						<div class="modal-body text-center">
							<h5>No Chat Yet.</h5>
						</div>
					</div>
				</div>
			</div>`;
	}
	let html = `<div id="viewWatiTemplateModal" class="modal fade bd-example-modal-lg fade-scale" tabindex="-1" role="dialog" aria-labelledby="myLargeModalLabel" style="display: none; z-index: 1050;" aria-hidden="true">
					<div class="modal-dialog modal-xl" style="width: 80% !important;">
						<div class="modal-content border-0">
							<div class="modal-header py-1 bg-primary text-white">
								<h5 class="modal-title font-weight-bold">Wati Logs</h5>
								<button type="button" class="close text-white" data-dismiss="modal">
									<span aria-hidden="true">×</span>
								</button>
							</div>
							<div class="modal-body pt-1">
								<div class="chat-body">`;
									templates.forEach((t) => {
										let msg = (t.template || "").replace(/\n\n/g, "<p>") + "<p>";
										let date = new Date(t.dateTime);
										let currentDateStr = date.toLocaleDateString("en-US", {
											weekday: "long",
											year: "numeric",
											month: "long",
											day: "numeric",
										});
										let timeString = date.toLocaleTimeString("en-US", {
											hour: "numeric",
											minute: "2-digit",
											hour12: true,
										});

										html += `
											<div class="date-separator">
												<span>${currentDateStr}</span>
											</div>
											<div class="message sent">
												<div class="message-bubble">
													 ${t.sentBy ? `<div class="message-time">${t.sentBy}</div>` : ''}
													${msg}
													<div class="message-time">${timeString}</div>
												</div>
											</div>
										`;
									});
							html += `
								</div>
							</div>
						</div>
					</div>
				</div>`;
	return html;
}

function getWatiRecordsListPagging(datalimit){
	var noOfPages = datalimit.totalPages;
	var currentPage = datalimit.pageNo;
	var showPageLimit = 2;
	var leftLimit=currentPage-showPageLimit;
	var rightLimit=currentPage+showPageLimit+1;
	var startPageLimit=5;
	var html='';
	if(noOfPages>1){
		html+='<ul class="pagination">';
			if(currentPage != 1){
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getWatiLogsRecords(\'watiLogsRecords\', \''+(currentPage-1)+'\')">Previous</a>'
			 	+'</li>';
			 }
			for (let p = 1; p <= noOfPages; p++) {
				if(p < startPageLimit || p > (noOfPages -1) || (p>=leftLimit && p<rightLimit) ){
					if(p > (noOfPages -1) || (p<leftLimit && p>rightLimit)){
						html+='...';
					}
					html+='<li class="page-item">'
					+'<a href="javascript:void(0);" onclick="getWatiLogsRecords(\'watiLogsRecords\', \''+(p)+'\');" class="page-link '+(p==currentPage?'page-link-active':'')+'">'+p+'</a>'
					+'</li>';
				}else{

				}
			}
			if(currentPage<noOfPages){
				var nextPage=parseInt(currentPage)+1;
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getWatiLogsRecords(\'watiLogsRecords\', \''+nextPage+'\');">Next</a>'
				+'</li>';
			}
		html+='</ul>';
	}
	return html;
}

function getMailRecordsListPagging(datalimit){
	var noOfPages = datalimit.totalPages;
	var currentPage = datalimit.pageNo;
	var showPageLimit = 2;
	var leftLimit=currentPage-showPageLimit;
	var rightLimit=currentPage+showPageLimit+1;
	var startPageLimit=5;
	var html='';
	if(noOfPages>1){
		html+='<ul class="pagination">';
			if(currentPage != 1){
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getMailLogsRecords(\'mailLogsRecords\', \''+(currentPage-1)+'\')">Previous</a>'
			 	+'</li>';
			 }
			for (let p = 1; p <= noOfPages; p++) {
				if(p < startPageLimit || p > (noOfPages -1) || (p>=leftLimit && p<rightLimit) ){
					if(p > (noOfPages -1) || (p<leftLimit && p>rightLimit)){
						html+='...';
					}
					html+='<li class="page-item">'
					+'<a href="javascript:void(0);" onclick="getMailLogsRecords(\'mailLogsRecords\', \''+(p)+'\');" class="page-link '+(p==currentPage?'page-link-active':'')+'">'+p+'</a>'
					+'</li>';
				}else{

				}
			}
			if(currentPage<noOfPages){
				var nextPage=parseInt(currentPage)+1;
				html+='<li class="page-item">'
				+'<a class="page-link" href="javascript:void(0);" onclick="getMailLogsRecords(\'mailLogsRecords\', \''+nextPage+'\');">Next</a>'
				+'</li>';
			}
		html+='</ul>';
	}
	return html;
}

function btoaUtf8(str) {
  let bytes = new TextEncoder().encode(str);
  let binary = Array.from(bytes, b => String.fromCharCode(b)).join('');
  return btoa(binary);
}


function customEmailTemplatesList(tdata) {
	var html=
		`<style>
			#emailBroadcastTable {
				border-collapse: collapse;
				border-radius: 10px;
			}
			#emailBroadcastTable td, th {
				border: 1px solid #f7f7f7;
			}
		</style>
		<div id="customEmailTemplatesList" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" data-backdrop="static" aria-hidden="true">
			<div class="modal-dialog">
				<div class="d-flex flex-wrap email-wrapper">
					<div class="modal-content border-0 emailBroadcastTableDiv">
						<div class="modal-header py-2 theme-bg text-white">
							<h5 class="modal-title">Email Broadcast</h5>
							<button type="button" class="close text-white" onclick="selfModalHide('customEmailTemplatesList'); closeModalAndFlushData();">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1" style='max-height: 500px;overflow-y: auto;'>
							<div class="flex-grow-1">
								<form class="full" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive">
										<table class="table" id="emailBroadcastTable" style="font-size:14px;min-width:450px">
											<thead>
												<tr style='background-color:#E7F3FF;'>
													<th style="width: 15%;color:#007EFF !important;" class="border text-white rounded-top-left-5">S. No.</th>
													<th style="width: 40%;color:#007EFF !important;" class="border text-white">Template Name</th>
													<th style="color:#007EFF !important;" class="border text-white text-center">View</th>
													<th style="color:#007EFF !important;" class="border text-white text-center rounded-top-right-5">Send Broadcast</th>
												</tr>
											</thead>
											<tbody>`;
											
											if(tdata.templates){
												const userFirstName = USER_FULL_NAME.split(" ")[0];
												let indexValue = 0;
												$.each(tdata.templates, function(index, element) {
													// if (element.name.toLowerCase().includes(userFirstName.toLowerCase())) {
														indexValue++
														var templateName = element.name;
														let subject = element.subject;
														html+=`<tr id="table_row_`+templateName+`">
															<td style="vertical-align: middle !important;" class="font-weight-bold">`+ indexValue+`</td>
															<td style="vertical-align: middle !important;" class="font-weight-bold">`+templateName+`</td>
															<td style="vertical-align: middle !important;" class="text-center">
																<a href="javascript:void(0)" class="btn btn-outline-dark btn-sm" style="text-decoration: none !important;" onclick="viewEmailTemplate(true, `+index+`, '`+templateName+`')">
																	View<i class="fa fa-eye ml-1"></i>
																</a>
															</td>
															<td style="vertical-align: middle !important;" class="text-center">
																<a href="javascript:void(0)" class="btn btn-primary btn-sm text-white" style="text-decoration: none !important;" onclick="sendEmailNotification(\'`+btoaUtf8(templateName)+`\','`+btoaUtf8(subject)+`',`+index+`,\'`+element.id+`\')">
																	Select<i class="pe-7s-paper-plane font-size-lg ml-1"></i>
																</a>
															</td>
														</tr>`;
													// }
												});
											}
											html+=`</tbody>
										</table>  
									</div>	          
								</form>
							</div>
						</div>
					</div>
					
					<div id="previewEmailModal" class="modal-content border-0 email-template hide-email-template" style="max-width:450px;">
						<div class="modal-header py-1 text-white bg-primary">
							<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
							<button type="button" class="close text-white" onclick="viewEmailTemplate(false)"><span aria-hidden="true">&times;</span></button>
						</div>
						<div class="modal-body px-1">
							<div class="mx-auto">
								${/*<div class="mobile-frame-top-bar">
									<div class="status-bar">
										<div class="time">`;
											var D = new Date();
											var H = D.getHours();
											var M = D.getMinutes(); 
												H>12?H=H -12:H;
												M<10?M='0'+M:M;
										html+=`${H}:${M}</div>
										<div class="icons">
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
												<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
											</svg>
										</div>
									</div>
									<div class="header">
										<span class="d-inline-block" style="line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
												<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
											</svg>
										</span>
										<span class="circle">Email</span>
										<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
												<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
											</svg>
										</span>
									</div>
								</div>*/''}
								<div class="screen">
									<div class="content">
										<div class="full" id="previewEmailTemplate" style="font-size:13px"></div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function emailBroadcastSendModal(data){
	var html =
			`<style>
				#emailBroadcastSendTable {
					border-collapse: collapse;
				}
				#emailBroadcastSendTable td, th {
					border: 1px solid #f7f7f7;
				}
			</style>
			<div id="emailBroadcastSendModal" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" data-backdrop="static" aria-hidden="true">
				<div class="modal-dialog" style="width:40%;">
					<div class="d-flex flex-wrap email-wrapper">
						<div class="modal-content border-0">
							<div class="modal-header py-1 bg-primary text-white align-items-center">
								<div class="d-flex fsize-1 mb-0 align-items-center">
									<button type="button" class="btn mr-2 btn-primary btn-sm d-flex align-items-center" style='gap:5px;' onclick="gotoBackEmailModal()">
										<svg style='width:15px;' xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
											<path stroke-linecap="round" stroke-linejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" />
										</svg>
										<span>Back</span>
									</button>
									<span class="">Selected Template: </span>
									<span class="" id="templateNameEmail"></span>
									<span class="" id="viewMethodCallingEmail"></span>
								</div>
								<div class="d-flex align-items-center">
									<button id="emailBroadcastSendModalClose" style='width:16px;height:16px;font-size:22px;display:flex;justify-content:center;align-items:center;padding:0px 10px 4px;' type="button" class="btn btn-danger " onclick="selfModalHide('emailBroadcastSendModal'); closeModalAndFlushData();">&times;</button>
								</div>
							</div>
							<div class="modal-body pt-1">
								<div id="emailParamMappingWrap" class="full mb-2" style="display:none;">
									<div class="font-weight-bold mb-1" style="font-size:13px;">Map template placeholders:</div>
									<div id="emailParamMapping" class="d-flex flex-wrap" style="gap:8px;"></div>
								</div>
								<form id="sendEmailBroadcastMessage" class="full d-flex flex-column" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive" style='max-height: 500px;overflow-y: auto;'>
										<table id="emailBroadcastSendTable" class="table" style="font-size:14px;min-width:450px;">
											<thead>
												<tr style='background-color:#E7F3FF'>
													<th style='width:60px;' class="rounded-top-left-5 text-primary">
														<span style='margin-left:-5px;' class="custom-checkbox custom-control d-inline-block" id="allcheckedEmailDiv"> 
															<input type="checkbox" id="allCheckedEmail" value="" class="custom-control-input"> 
															<label class="custom-control-label bold" for="allCheckedEmail">All</label> 
														</span>
													</th>
													<th style='width:70px;' class="text-primary">S. No.</th>
													<th class="px-1 text-primary">Name</th>
													<th class="rounded-top-right-5 text-primary">Email</th>
												</tr>
											</thead>
											<tbody>`;
											var seenEmailBroadcastUserIds = {};
											var seenBroadcastEmails = {};
											var emailBroadcastRowCount = 0;
											$.each($("input[name='student-move-another']:checked"), function(index, checkbox) {
                                                var userId = $(checkbox).val();
												if (!userId || seenEmailBroadcastUserIds[userId]) {
													return;
												}
												seenEmailBroadcastUserIds[userId] = true;
                                                var name = $(".student-name-" + userId).attr("studentname") || '';
                                                var grade = $(".student-name-" + userId).attr("studentgrade") || '';
                                                var parentName = $(".student-name-" + userId).attr("parentname") || '';
												var num1 = $(".parent-phone-" + userId ).attr("number")?.trim();
												var num2 = $(".student-phone-" + userId).attr("number")?.trim();
												var isd = $(".student-phone-" + userId).attr("isdnumber")?.trim();

                                                var emails = [];
                                                $(".parent-email-" + userId + ", .student-email-" + userId).each(function() {
													var email = ($(this).attr("useremail") || "").trim();
													var emailKey = paymentReportEmailKey(email);
                                                    if (!email || email === "null" || email.indexOf("@") === -1 || seenBroadcastEmails[emailKey]) {
                                                        return;
                                                    }
													seenBroadcastEmails[emailKey] = true;
													emails.push(email);
                                                });

                                                if (emails.length > 0) {
													emailBroadcastRowCount += 1;
													var count = emailBroadcastRowCount;
													var primaryEmail = emails[0] || "";
													var secondaryEmail = emails.length > 1 ? emails[1] : "";
													
													html+=`<tr id="esmsgcol_`+userId+`">
															<td>
																<div class="custom-checkbox custom-control">
																	<input type="checkbox"
																		name="chk-users-lead-email"
																		id="` + userId + `"
																		value="` + userId + `"
																		data-email="` + primaryEmail + `"
																		data-parentemail="` + secondaryEmail + `"
																		data-name="` + name + `"
																		data-grade="` + grade + `"
																		data-parentname="` + parentName + `"
																		data-leadVerifiedStatus="Y"
																		data-mobile="` + num1 + `"
																		data-phone="` + num2 + `"
																		data-isdcode="` + isd + `"
																		class="custom-control-input checkToSendEmail"
																	>
																	<label id="label_email_`+userId+`" class="custom-control-label" for="`+userId+`"></label>
																</div>
															</td>
															<td class="font-weight-bold">
																`+count+`
															</td>
															<td class="font-weight-bold">
																<input type="hidden" name="name" value="`+name+`" class="name">
																`+name+`
																<span class="stmsg" id="esmsg_`+userId+`"></span> 
															</td>
															<td>
															${emails.map(p => `
																<input type="hidden" name="email" value="${p}" class="email">
																<div data-contact-email="${p}">${p}</div>
															`).join('')}
															</td>	
														</tr>`;

                                                   
                                                }
                                            });
											html+=`</tbody>
										</table>  
									</div>`;
									html+=`
									<div class="d-flex justify-content-between align-items-center">
										<div id="selectedMessageCountEmail">
											<span id="selectionCountEmail" class="mb-2 bg-primary text-white px-3 p-2 rounded-5"></span>
										</div>
										<div class="d-flex justify-content-center align-items-center">
											<input type="radio" name="mailBroadcastTime" value="now" checked><p class="mb-0 ml-1"> Send Now </p>
											<input type="radio" name="mailBroadcastTime" class="ml-3" value="bestTime"><p class="mb-0 ml-1"> Send At Best Time </p>
										</div>
										<div id="confirm_btn_data_email"></div>
									</div>	
								</form>
							</div>
						</div>
					</div>

					<div id="previewEmailModalSecond" class="modal-content border-0 email-template hide-email-template" style="max-width:450px;">
						<div class="modal-header text-white bg-primary" style='padding: 6.5px;'>
							<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
							<button type="button" class="close text-white" onclick="viewEmailTemplate(false)"><span aria-hidden="true">&times;</span></button>
						</div>
						<div class="modal-body px-1">
							<div class="mx-auto">
								${/*<div class="mobile-frame-top-bar">
									<div class="status-bar">
										<div class="time">`;
											var D = new Date();
											var H = D.getHours();
											var M = D.getMinutes(); 
												H>12?H=H -12:H;
												M<10?M='0'+M:M;
										html+=`${H}:${M}</div>
										<div class="icons">
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M576 0c17.7 0 32 14.3 32 32l0 448c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-448c0-17.7 14.3-32 32-32zM448 96c17.7 0 32 14.3 32 32l0 352c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-352c0-17.7 14.3-32 32-32zM352 224l0 256c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32s32 14.3 32 32zM192 288c17.7 0 32 14.3 32 32l0 160c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-160c0-17.7 14.3-32 32-32zM96 416l0 64c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32s32 14.3 32 32z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 576 512">
												<path d="M464 160c8.8 0 16 7.2 16 16l0 160c0 8.8-7.2 16-16 16L80 352c-8.8 0-16-7.2-16-16l0-160c0-8.8 7.2-16 16-16l384 0zM80 96C35.8 96 0 131.8 0 176L0 336c0 44.2 35.8 80 80 80l384 0c44.2 0 80-35.8 80-80l0-16c17.7 0 32-14.3 32-32l0-64c0-17.7-14.3-32-32-32l0-16c0-44.2-35.8-80-80-80L80 96zm368 96L96 192l0 128 352 0 0-128z"/>
											</svg>
											<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 640 512">
												<path d="M54.2 202.9C123.2 136.7 216.8 96 320 96s196.8 40.7 265.8 106.9c12.8 12.2 33 11.8 45.2-.9s11.8-33-.9-45.2C549.7 79.5 440.4 32 320 32S90.3 79.5 9.8 156.7C-2.9 169-3.3 189.2 8.9 202s32.5 13.2 45.2 .9zM320 256c56.8 0 108.6 21.1 148.2 56c13.3 11.7 33.5 10.4 45.2-2.8s10.4-33.5-2.8-45.2C459.8 219.2 393 192 320 192s-139.8 27.2-190.5 72c-13.3 11.7-14.5 31.9-2.8 45.2s31.9 14.5 45.2 2.8c39.5-34.9 91.3-56 148.2-56zm64 160a64 64 0 1 0 -128 0 64 64 0 1 0 128 0z"/>
											</svg>
										</div>
									</div>
									<div class="header">
										<span class="d-inline-block" style="line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="17px" fill="#fff" viewBox="0 0 448 512">
												<path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288 416 288c17.7 0 32-14.3 32-32s-14.3-32-32-32l-306.7 0L214.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/>
											</svg>
										</span>
										<span class="circle">Email</span>
										<span class="d-inline-block ml-auto" style="margin-left: auto;line-height: 0px;">
											<svg xmlns="http://www.w3.org/2000/svg" width="4px" fill="#fff" viewBox="0 0 128 512">
												<path d="M64 360a56 56 0 1 0 0 112 56 56 0 1 0 0-112zm0-160a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z"/>
											</svg>
										</span>
									</div>
								</div>*/''}
								<div class="screen">
									<div class="content">
										<div class="full" id="previewEmailTemplateSecond" style="font-size:13px"></div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>`;
		return html;
}


function successEmailTableContent(){
	var html=
		`<table id="successEmailTable" class="table mt-1 mb-0" style="font-size:14px;min-width:450px;">
			<thead>
				<tr style='background-color:#E7F3FF'>
					<th style='width:80px;' class="rounded-top-left-5 px-1 text-primary">S. No.</th>
					<th class="px-1 text-primary">Name</th>
					<th class="rounded-top-right-5 text-primary">Email</th>
				</tr>
			</thead>
			<tbody class="lead-table-css">`
				$.each(successfulEmails, function(index, value){
					var count = index + 1;
					if(value.email != null && value.email != ''){
						html+=`<tr id="esmsgcol_`+value.leadId+`">
							<td>
								<p class="m-0 font-weight-bold font-12">`+count+`</p>
							</td>
							<td>
								<p class="m-0 font-weight-bold font-12"><span id="esmsg_`+value.leadId+`">`+value.name+`</span></p>
							</td>
							<td>
								<p class="m-0 font-12">`+value.email+`</p>
							</td>
						</tr>`;
					}
				});
			html+=`</tbody>
		</table>`
	return html;
}

function failedEmailTableContent(){
	var html=
		`<table id="failedEmailTable" class="table mt-1 mb-0" style="font-size:14px;min-width:450px;">
			<thead>
				<tr style='background-color:#E7F3FF'>
					<th style='width:40px;' class="rounded-top-left-5 text-primary">
						<span style='margin-left:-5px;' class="custom-checkbox custom-control d-inline-block" id="allcheckedEmailDivFailed"> 
							<input type="checkbox" id="allCheckedFailedEmail" value="" class="custom-control-input"> 
							<label class="custom-control-label bold" for="allCheckedFailedEmail">All</label> 
						</span>
					</th>
					<th style='width:70px;' class="text-primary">S. No.</th>
					<th class="px-1 text-primary">Name</th>
					<th class="rounded-top-right-5 text-primary">Email</th>
				</tr>
			</thead>
			<tbody class="lead-table-css">`
				$.each(failedOrOtherEmails, function(index, value){
					var count = index + 1;
					if(value.email != null && value.email != ''){
						html+=`<tr id="esmsgcol_`+value.leadId+`">
							<td>
								<div class="custom-checkbox custom-control">
									<input type="checkbox" name="chk-users-lead-email-resend" id="failed_`+value.leadId+`" value="`+value.leadId+`" data-email="`+value.email+`" class="custom-control-input checkToSendEmailFailed">
									<label id="label_failed_`+value.leadId+`" class="custom-control-label" for="failed_`+value.leadId+`"></label>
								</div>
							</td>
							<td class="font-weight-bold">
								`+count+`
							</td>
							<td class="font-weight-bold">
								<input type="hidden" name="name" value="`+value.name+`" class="name font-12">
								`+value.name+`
							</td>
							<td>
							<input type="hidden" name="email" value="`+value.email+`" class="email font-12">
								`+value.email+`
							</td>	
						</tr>`;
					}
				});
			html+=`</tbody>
		</table>
		<div id="selectedMessageCountOnFailedEmail" class="my-2">
			<span id="selectionCountOnFailedEmail" class="mb-2 bg-primary text-white px-3 p-2 rounded-5 font-12"></span>
		</div>`;
	return html;
}

function emailBroadcastLogsModal(data, name, email) {
	let html = `
		<style>
			#emailBroadcastLogsModal {
				border-collapse: collapse;
				border-radius: 10px;
			}
			#emailBroadcastLogsModal td, th {
				border: 1px solid #f7f7f7;
			}
		</style>
		<div id="emailBroadcastLogsModal" class="modal fade fade-scale" role="dialog" aria-labelledby="emailBroadcastLogs" aria-hidden="true">
			<div class="modal-dialog" style='width: 70%;'>
				<div class="d-flex flex-wrap email-wrapper">
					<div class="modal-content border-0">
						<div class="modal-header py-1 bg-primary text-white">
							<h5 class="modal-title">Email Broadcast Logs </h5>
							<button type="button" class="close text-white" onclick="selfModalHide('emailBroadcastLogsModal')">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1">
							<div class="flex-grow-1">
								<div class="full mb-1 mt-1 table-responsive" style="max-height:80vh !important;">
									<table class="table" id="emailBroadcastLogsTableData" style="font-size:14px; min-width:450px">
										<thead style="position:sticky;top:0;z-index:10;">
											<tr style='background-color:#E7F3FF'>
												<th class="border text-primary">S.No.</th>
												<th class="border text-primary">Sender</th>
												<th class="border text-primary">Email Subject</th>
												<th class="border text-primary">Sent Time</th>
												<th class="border text-primary">Action</th>
											</tr>
										</thead>
										<tbody>`;
											if(data.length > 0){
												$.each(data, function(index, item){
													var parsedData = JSON.parse(data[index])
													html+=`<tr>
														<td>${index + 1}</td>
														<td>${parsedData.senderName}</td>
														<td>${parsedData.subject}</td>
														<td>${parsedData.time}</td>
														<td>
															<button class="btn btn-primary btn-sm" onclick="getEmailBroadcastLogsTemplate(${parsedData.actionExecutionId},'${email}')">View Template</button>
														</td>
													<tr>`
												})
											}else{
												html+=`<tr colspan="5">No Email Logs Found</tr>`
											}
										html+=`</tbody>
									</table>
								</div>
							</div>
						</div>
					</div>
					<div id="emailBroadcastLogsTemplateWrapper"></div> 
				</div>
			</div>
		</div>`;
	return html;
}

function emailBroadcastLogsTemplateContent(){
	var html=
		`<div id="emailBroadcastLogsTemplate" class="modal fade fade-scale" tabindex="-1" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
			<div class="modal-dialog modal-md" style='width: 80% !important;'>
				<div  class="modal-content border-0 email-template" style="max-width:450px;">
					<div class="modal-header py-1 text-white bg-primary">
						<p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
						<button type="button" class="close text-white" onclick="viewEmailTemplate(false)"><span aria-hidden="true">&times;</span></button>
					</div>
					<div class="modal-body px-1">
						<div class="mx-auto">
							<div class="screen">
								<div class="content">
									<div class="full" id="emailBroadcastLogsTemplatePreview" style="font-size:13px"></div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function sendConfirmationModal(functionName){
	var html =
		`<div class="modal fade" id="sendConfirmationModal">
			<div class="modal-dialog modal-sm" role="document" style="box-shadow: none; width: 450px; max-width: 100%; margin-top: 8%;">
				<div class="modal-content text-center">
					<div class="modal-header justify-content-center bg-primary" style="width: 100% !important; padding: 0 0 !important; height: 45px; border: none;"></div>
					<div class="modal-body delete-modal">
						<p class="heading" style="color: #027FFF; font-family: arial; font-size: 18px; line-height: 28px; letter-spacing: 0.3px;">Are you sure you want to send this data?</p>
					</div>
					<div class="modal-footer text-center" style="border: none; padding: 0; margin-bottom: 15px;">
						<div class="text-center" style="margin: 0 auto;">
							<button onclick="${functionName}" type="button" class="btn mr-1" style="color: #027FFF !important; border: 1px solid #027FFF !important; background: transparent !important;">Yes</button>
							<button type="button" class="btn text-white" style="background:#027FFF" data-dismiss="modal">No</button>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function viewEmailTemplate(flag, indexNumber, templateName){
	if(flag){
		$("#table_row_"+ templateName).addClass('selected_row').siblings().removeClass('selected_row');
		$(".email-wrapper").addClass("active-email-template");
		$(".email-template").removeClass("hide-email-template").addClass("show-email-template");
		$("#customEmailTemplatesList > .modal-dialog").css({
			"transition": "transform 0.3s ease",
			"transform": "translateX(-200px)"
		});
		$("#previewEmailTemplate, #previewEmailTemplateSecond, #previewEmailTemplateThird").html('');
		setTimeout(function(){
			$("#previewEmailTemplate").html(getViewTemplateEmail(emailTemplateContent.responseBody.templates[indexNumber]));
            $("#previewEmailTemplateSecond").html(getViewTemplateEmail(emailTemplateContent.responseBody.templates[indexNumber]));
            $("#previewEmailTemplateThird").html(getViewTemplateEmail(emailTemplateContent.responseBody.templates[indexNumber]))
		},200);
	}else{
		$(".email-wrapper").removeClass("active-email-template");
		$(".email-template").addClass("hide-email-template").removeClass("show-email-template");
		$(".modal-dialog").css({
			"transform": "translateX(0)"
		});
	}
}

function getViewTemplateEmail(data){
	const iframeId = "templatePreviewFrame_" + Date.now();
	var html=
		`<div class="main-card card mx-auto" style="height: 400px;">
			<iframe id="${iframeId}" style="width:100%; height:100%; border:none;"></iframe>
		</div>`

		setTimeout(() => {
			const iframe = document.getElementById(iframeId);
			if (iframe && iframe.contentWindow) {
				const doc = iframe.contentWindow.document;
				doc.open();
				doc.write(data.htmlContent);
				doc.close();
			}
		}, 0);
    return html;
}

function sendEmailNotification(templateName, subject, index, templateId){
	templateName = atob(templateName)
	subject = atob(subject);
	var request={};
	$("#table_row_"+ templateName).addClass('selected_row').siblings().removeClass('selected_row');
	$('#templateNameEmail').html('<b>' + templateName + '</b> ');
	boolval =true;
	$('#viewMethodCallingEmail').html('<a href="javascript:void(0)" class="btn btn-primary btn-sm rounded-circle" onclick="viewEmailTemplate('+boolval+','+index+', `'+templateName+'`);" > <i class="fa fa-eye text-white"></i> </a>');
	$('#confirm_btn_data_email').html('<a id="confirm_btn_email" class="btn btn-primary mr-2" href="javascript:void(0);" >SEND</a>');
	$('#selectionCountEmail').html('<span>Selected- </span><span id="selectedCountEmail">0</span> / <span id="totalCountEmail">0</span>');
	if (typeof renderEmailParamMapping === 'function' && typeof getSelectedEmailBroadcastTemplate === 'function') {
		renderEmailParamMapping(getSelectedEmailBroadcastTemplate(index));
	}
	$("#emailBroadcastSendModal").modal("show");
	$("#customEmailTemplatesList").modal("hide");

	var totalCheckboxes = $(".checkToSendEmail").length;
    $("#totalCountEmail").text(totalCheckboxes);
	
	$("#confirm_btn_email").click(function () {
		var sleads ='';
		var leadNo='';
		var selectedEmails = [];
		$.each($("input[name='chk-users-lead-email']:checked"), function(){
			let leadId = $(this).val();
			let email = $(this).data("email");
			leadNo = leadNo+','+$(this).val();
			if (email) selectedEmails.push(email);
		});
		
		sleads = sleads + leadNo;
		var selectedLeads = sleads.substring(1,sleads.length); 
		if(selectedLeads==''){ 
			$('#remarksresetDelete2').modal('hide');
			showMessageTheme2(0, 'Please check any one user to send message','',false);
			return false;
		}else{
			let selectedUsers = [];
			var seenSendEmails = {};
			$("input[name='chk-users-lead-email']:checked").each(function () {
				let email = $(this).data("email");
				let parentemail = $(this).data("parentemail");
				let leadId = $(this).val();
				let name = $(this).data("name") || '';
				let grade = $(this).data("grade") || '';
				let leadVerifiedStatus = $(this).data("leadverifiedstatus") || '';
				let mobileNo = $(this).data("mobile") || '';
				let phoneNumber = $(this).data("phone") || '';
				let isdCode = $(this).data("isdcode") || '';
				let parentName = $(this).data("parentname") || '';

				const isValidEmail = (str) => str && str.includes("@") && str.includes(".");

				const userData = (mail) => {
					var emailKey = paymentReportEmailKey(mail);
					if (!emailKey || seenSendEmails[emailKey]) {
						return;
					}
					seenSendEmails[emailKey] = true;
					selectedUsers.push({
						email: mail,
						leadId: leadId,
						name: name,
						grade: grade,
						leadVerifiedStatus: leadVerifiedStatus,
						mobileNo: mobileNo,
						phoneNumber: phoneNumber,
						isdCode: isdCode,
						parentName: parentName,
					});
				};

				if (isValidEmail(email) && isValidEmail(parentemail)) {
					userData(email);
					if (paymentReportEmailKey(email) !== paymentReportEmailKey(parentemail)) {
						userData(parentemail);
					}
				} else if (isValidEmail(email)) {
					userData(email);
				} else if (isValidEmail(parentemail)) {
					userData(parentemail);
				}
			});
			emailTemplateContent.users = selectedUsers;
			if($("#sendConfirmationModal").length >= 1){
				$("#sendConfirmationModal").remove();
			}
			$("body").append(sendConfirmationModal(`sendEmailNotificationToUser(${index}, '${encode2(templateName)}', '${encode2(subject)}', '${selectedLeads}', 'send', '${templateId}')`));
			$("#sendConfirmationModal").modal("show");
		}
	});

	$(".checkToSendEmail").click(function(){
		updateSelectionCountEmail();
		var arrChkBox = [];
		if($(".checkToSendEmail:checked").length>0){
			if($(".checkToSendEmail:checked").length == $(".checkToSendEmail").length){
				$("#allCheckedEmail").prop("checked",true);
			}else{
				$("#allCheckedEmail").prop("checked",false);
			}
		}else{
			$("#allCheckedEmail").prop("checked",false);
		}
	});
	$("#allCheckedEmail").click(function(){
		if($(this).prop("checked")){
			$(".checkToSendEmail").prop("checked",true);
		}else{
			$(".checkToSendEmail").prop("checked",false);
		}
		updateSelectionCountEmail();
	});

	function updateSelectionCountEmail(){
        var selectedCount = $(".checkToSendEmail:checked").length;
        $("#selectedCountEmail").text(selectedCount);
    }
}

function gotoBackEmailModal(){
	// if (emailStatusInterval) {
	// 	clearInterval(emailStatusInterval);
	// 	emailStatusInterval = null;
	// }
	$('#allCheckedEmail').prop('checked',false);
	$('input[name="chk-users-lead-email"]').prop('checked',false);
	$('#allCheckedFailedEmail').prop('checked',false);
	$('input[name="chk-users-lead-email-resend"]').prop('checked',false);
	$("#emailBroadcastSendModal").modal("hide");
	$("#customEmailTemplatesList").modal("show");
	viewEmailTemplate(false);
}

function hideEmailTemplate(){
	$('#emailBroadcastLogsTemplate2').modal('hide')
}

function getMailLogUserRecordsModal(){
	var html=
		`<div class="modal fade" id="mailLogUserRecordsModal" role="dialog">
			<div class="modal-dialog modal-xl">
				<div class="modal-content">
					<div class="modal-header py-2 bg-primary text-white">
						<h5 class="modal-title ">Mail Logs</h5>
						<button type="button" class="close text-white" data-dismiss="modal">&times;</button>
					</div>
					<div class="modal-body" style="margin-top: 0 !important; position: relative; padding: 15px !important;">
						<div id="maillogsRecordsWrapper">
							<table class="table table-bordered font-12 border-radius-table" id="maillogUserRecordsTable" style="width:100%">
								<thead>
									<tr>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-left-10" style="5% !important">Sr no.</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Student Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Counsoler Name</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Subject</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Status</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle">Delivered Date Time</th>
										<th class="bg-primary text-white font-weight-normal border-bottom-0 vertical-align-middle rounded-top-right-10">Action</th>
									</tr>
								</thead>
								<tbody id="maillogUserRecordsTbody"></tbody>
							</table>
						</div>
					</div>
				</div>
			</div>
		</div>
		<div id="emailBroadcastLogsTemplate2" class="modal fade bd-example-modal-lg fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-md" style='width: 80% !important;'>
                <div class="modal-content border-0">
                    <div class="modal-header py-1 text-white bg-primary">
                        <p class="modal-title fsize-1 m-0 font-weight-bold" id="modalLabel">Preview</p>
                        <button type="button" class="close text-white" onclick="hideEmailTemplate()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <div class="modal-body px-1">
                        <div class="mx-auto">
                            <div class="screen">
                                <div class="content">
                                    <div class="full" id="emailBroadcastLogsTemplatePreview2" style="font-size:13px"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
	return html;
}

function zadarmaLogsDataModal(data) {
	let html = `
		<style>
			#zadarmaLogsTable {
				border-collapse: collapse;
				border-radius: 10px;
			}
			#zadarmaLogsTable td, th {
				border: 1px solid #f7f7f7;
			}
		</style>
		<div id="zadarmaLogsContent" class="modal fade bd-example-modal-lg fade-scale" role="dialog" aria-labelledby="zadarmaLogsLabel" aria-hidden="true">
			<div class="modal-dialog modal-xl" style='width: 80% !important;'>
				<div class="d-flex flex-wrap zadarma-wrapper">
					<div class="modal-content border-0 zadarmaLogsTableDiv">
						<div class="modal-header py-1 bg-primary text-white">
							<h5 class="modal-title font-weight-bold">Zadarma Logs</h5>
							<button type="button" class="close text-white" onclick="selfModalHide('zadarmaLogsContent')">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1">
							<div class="flex-grow-1">
								<form class="full" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive" style="max-height:80vh !important;">
										<table class="table" id="zadarmaLogsTableData" style="font-size:14px; min-width:450px">
											<thead style="position:sticky;top:0;z-index:10;">
												<tr style='background-color:#E7F3FF'>
													<th class="border text-primary">S.No.</th>
													<th class="border text-primary">Caller</th>
													<th class="border text-primary">Dailled No.</th>
													<th class="border text-primary">Type</th>
													<th class="border text-primary">Call Start</th>
													<th class="border text-primary">Duration (in sec)</th>
													<th class="border text-primary">Status</th>
													<th class="border text-primary">Action</th>
												</tr>
											</thead>
											<tbody>`;
	
	if (data.length > 0) {
		data.forEach((value, index) => {
			html += `
				<tr>
					<td>${index + 1}</td>
					<td>${value.caller}</td>
					<td>${value.dialledNumber}</td>
					<td>${value.type == "I" ? "Incoming" : "Outgoing"}</td>
					<td>${changeDateFormat(new Date(value.callStart), 'MMM-dd-yyyy hh:mm:ss')}</td>
					<td>${value.seconds}</td>
					<td style="text-transform: capitalize;">${value.status}</td>
					<td>`;
						if(value.recordings != null || value.recordings != undefined){
							html+=`<button onclick="viewCallRecording('${value.recordings}');" class='btn btn-primary btn-sm'>View Recording</button>`;
						}else{
							html+=``;
						}
					html+=`</td>
				</tr>`;
		});
	} else {
		html += `<tr><td colspan="8" class="text-center">No logs available</td></tr>`;
	}
	html += `</tbody>
										</table>
									</div>	          
								</form>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function studentDocumentsDataModal(data) {
	let html = `
		<div id="studentDocumentsContent" class="modal fade bd-example-modal-lg fade-scale" role="dialog" aria-labelledby="studentDocumentsLabel" aria-hidden="true">
			<div class="modal-dialog modal-md" style='width: 50% !important;'>
				<div class="d-flex flex-wrap">
					<div class="modal-content border-0">
						<div class="modal-header py-1 bg-primary text-white">
							<h5 class="modal-title font-weight-bold">Documents</h5>
							<button type="button" class="close text-white" onclick="selfModalHide('studentDocumentsContent')">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1">
							<div class="flex-grow-1">
								<table class="table" style="font-size:14px;">
									<thead>
										<tr style='background-color:#E7F3FF'>
											<th class="border text-primary">Document</th>
											<th class="border text-primary">Status</th>
											<th class="border text-primary">Action</th>
										</tr>
									</thead>
									<tbody>`;
	if (data && data.length > 0) {
		data.forEach((doc) => {
			html += `
									<tr>
										<td>${doc.label}</td>
										<td>${doc.uploaded ? '<i class="fa fa-check-circle text-success"></i>' : '<i class="fa fa-times-circle text-danger"></i>'}</td>
										<td>${doc.uploaded ? `<button type="button" class="btn btn-primary btn-sm" data-doc-url="${doc.url}" data-doc-type="${doc.fileType}" onclick="viewDocumentPreview(this)">View</button>` : ''}</td>
									</tr>`;
		});
	} else {
		html += `<tr><td colspan="3" class="text-center">No documents found</td></tr>`;
	}
	html += `</tbody>
								</table>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function documentPreviewModal(){
	return `
		<div id="studentDocPreviewContent" class="modal fade fade-scale" tabindex="-1" role="dialog">
			<div class="modal-dialog modal-md box-shadow-none" role="document">
				<div class="modal-content">
					<div class="modal-header py-1 bg-primary text-white">
						<h6 class="heading text-white mb-0">Preview File</h6>
						<button type="button" class="close text-white" onclick="selfModalHide('studentDocPreviewContent')">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body m-0 py-2">
						<div id="studentDocPreviewImage" class="full text-center d-none">
							<img class="w-100" src="" />
						</div>
						<div id="studentDocPreviewPdf" class="full text-center d-none">
							<object type="application/pdf" class="w-100" style="height:70vh" data=""></object>
						</div>
					</div>
				</div>
			</div>
		</div>`;
}

function viewDocumentPreview(el){
	var url = $(el).attr('data-doc-url');
	var fileType = $(el).attr('data-doc-type');
	if($("#studentDocPreviewContent").length > 0){
		$("#studentDocPreviewContent").remove();
	}
	$("body").append(documentPreviewModal());
	if(fileType == 'P'){
		$("#studentDocPreviewPdf object").attr('data', url);
		$("#studentDocPreviewPdf").removeClass('d-none');
		$("#studentDocPreviewImage").addClass('d-none');
	}else{
		$("#studentDocPreviewImage img").attr('src', url);
		$("#studentDocPreviewImage").removeClass('d-none');
		$("#studentDocPreviewPdf").addClass('d-none');
	}
	$("#studentDocPreviewContent").modal("show");
}

function callHippoLogsDataModal(data) {
	let html = `
		<style>
			#callHippoLogsTable {
				border-collapse: collapse;
				border-radius: 10px;
			}
			#callHippoLogsTable td, th {
				border: 1px solid #f7f7f7;
			}
		</style>
		<div id="callHippoLogsContent" class="modal fade bd-example-modal-lg fade-scale" role="dialog" aria-labelledby="callHippoLogsLabel" aria-hidden="true">
			<div class="modal-dialog modal-xl" style='width: 80% !important;'>
				<div class="d-flex flex-wrap zadarma-wrapper">
					<div class="modal-content border-0 callHippoLogsTableDiv">
						<div class="modal-header py-1 bg-primary text-white">
							<h5 class="modal-title font-weight-bold">Call Hippo Logs</h5>
							<button type="button" class="close text-white" onclick="selfModalHide('callHippoLogsContent')">
								<span aria-hidden="true">&times;</span>
							</button>
						</div>
						<div class="modal-body pt-1">
							<div class="flex-grow-1">
								<form class="full" action="javascript:void(0);">
									<div class="full mb-1 mt-1 table-responsive" style="max-height:80vh !important;">
										<table class="table" id="callHippoLogsTableData" style="font-size:14px; min-width:450px">
											<thead style="position:sticky;top:0;z-index:10;">
												<tr style='background-color:#E7F3FF'>
													<th class="border text-primary">S.No.</th>
													<th class="border text-primary">Caller</th>
													<th class="border text-primary">Dailled No.</th>
													<th class="border text-primary">Type</th>
													<th class="border text-primary">Call Start</th>
													<th class="border text-primary">Duration</th>
													<th class="border text-primary">Status</th>
													<th class="border text-primary">Action</th>
												</tr>
											</thead>
											<tbody>`;
	if (data.length > 0) {
		data.forEach((value, index) => {
			html += `
				<tr>
					<td>${index + 1}</td>
					<td>${value.callerName}</td>
					<td>${value.type == "Outgoing" ? value.toNumber : value.fromNumber}</td>
					<td>${value.type}</td>
					<td>${changeDateFormat(new Date(value.startDate), 'MMM-dd-yyyy hh:mm:ss')}</td>
					<td>${value.duration}</td>
					<td style="text-transform: capitalize;">${value.status != ""?value.status: value.recordingUrl!=""?"Completed": "No Answer"}</td>
					<td>`;
						if(value.recordingUrl != null && value.recordingUrl != undefined && value.recordingUrl != ""){
							html+=`<button onclick="viewCallRecording('${value.recordingUrl}');" class='btn btn-primary btn-sm'>View Recording</button>`;
						}else{
							html+=``;
						}
					html+=`</td>
				</tr>`;
		});
	} else {
		html += `<tr><td colspan="8" class="text-center">No logs available</td></tr>`;
	}
	html += `</tbody>
										</table>
									</div>	          
								</form>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>`;
	return html;
}

function viewCallRecording(url) {
    let modalId = "callRecordingModal";
    $("#" + modalId).remove();

    let html = `
        <div id="${modalId}" class="modal fade bd-example-modal-lg fade-scale" tabindex="-1" role="dialog" aria-labelledby="callRecordingLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content border-0">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title font-weight-bold">Call Recording</h5>
                        <button type="button" onClick="removeRecordingModel('${modalId}')" class="close text-white" data-dismiss="modal">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body text-center">
                        <p>Click play to listen to the recording.</p>
                        <audio controls class="w-100">
                            <source src="${url}" type="audio/mpeg">
                            Your browser does not support the audio element.
                        </audio>
                    </div>
                </div>
            </div>
        </div>`;

    $("body").append(html);
    $("#" + modalId).modal("show");
}

function paymentReportEscapeSingleQuote(value){
    return (value || "").toString().replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

// Next Followup time option builders for the Communication Log (re-enrolled list)
function commLogHourOptions() {
	var h = '<option value="00">00</option>';
	for (var i = 1; i <= 12; i++) { var v = i < 10 ? '0' + i : '' + i; h += '<option value="' + v + '">' + v + '</option>'; }
	return h;
}
function commLogMinOptions() {
	var h = '<option value="00">00</option>';
	for (var i = 1; i <= 59; i++) { var v = i < 10 ? '0' + i : '' + i; h += '<option value="' + v + '">' + v + '</option>'; }
	return h;
}
