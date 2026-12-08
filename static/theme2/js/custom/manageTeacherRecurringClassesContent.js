function getRecurringClassesFilter(roleAndModule, schoolId, userId, role){
	var emailFilterField = (typeof isEmailSearchFilterAllowed === 'function' && isEmailSearchFilterAllowed())
		? '<div class="col-md-3 col-sm-3 col-xs-12">'
			+'<label class="mb-0">Email ID</label>'
			+'<input type="text" class="form-control" id="studentEmailSearch" maxlength="100">'
		+'</div>'
		: '';
	var html=
	'<div class="filter-wrapper">'
		+'<div class="full">'
		+'<button class="btn btn-sm btn-primary float-right show-filter" onClick="toggleFilter(\'recurringClassFilter\')"><i class="fa fa-filter"></i>&nbsp;Filter</button>'
		+'</div>'
		    +'<form name="recurringClassFilter" class="full" id="recurringClassFilter" action="javascript:void(0)">'
			      +'<div class="filter-fields d-flex flex-wrap">';
                html+= '<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label class="mb-0">Academic Session</label>'
                            +'<select id="activeSession" name="activeSession"'
                                +'class="multiselect-dropdown form-control">'
                            +'</select>'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label class="mb-0">Enroll Type</label>'
                            +'<select name="filterEnrollType" id="filterEnrollType" class="form-control">'
                                +'<option value="">Select Enroll type</option>'
                                +getLearningProgramContent(SCHOOL_ID)
                            +'</select>'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label>Grade</label>'
                            +'<select name="standardId" id="standardId" class="form-control">'
                            +'</select>'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label class="mb-0">Student Id</label>'
                            +'<input type="text" class="form-control" id="studentId">'
                        +'</div>'
                        +emailFilterField
                        +'<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label class="mb-0">Student Name</label>'
                            +'<input type="text" class="form-control" id="studentName">'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-3 col-xs-12">'
                            +'<label class="mb-0">Created By</label>'
                            +'<select name="createdBy" id="createdBy" class="form-control">'
                                +'<option value="" selected>Select Created by</option>'
                                +'<option value="admin">Admin</option>'
                                +'<option value="teacher">Teacher</option>'
                            +'</select>'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-6 col-xs-12">'
                            +'<label>Start Date</label>'
                            +'<input type="text" name="startDate" id="startDate" class="form-control filterDates" value="" maxlength="10" readonly onkeydown="return false" />'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-6 col-xs-12">'
                            +'<label>End Date</label>'
                            +'<input type="text" name="endDate" id="endDate" class="form-control filterDates" value="" maxlength="10" readonly onkeydown="return false" />'
                        +'</div>'
                        +'<div class="col-md-3 col-sm-6 col-xs-12">'
                            +'<label>Page Size</label>'
                            +'<input type="text" name="pageSize" id="pageSize" class="form-control" value="25"/>'
                        +'</div>'
                        +'<div class="col-md-12 col-sm-12 col-xs-12 mt-2 text-right">'
                            +'<button class="btn btn-sm btn-success mr-2" onclick="getRecurringClassesData(\'recurringClassFilter\',\'recurringClassesTable\');"><i class="fa fa-search"></i>&nbsp;Search</button>'
                            +'<button class="btn btn-sm btn-danger" onclick="getActiveSessionReset(\'recurringClassFilter\')"><i class="fa fa-undo"></i>&nbsp;Reset</button>'
                        +'</div>'
                    +'</div>'
				+'</form>'
			+'</div>';
	return html;
}



async function getRecurringClassesContentTeacher(titlle, roleAndModule, schoolId, userId, role){
	var html=
	'<div class="app-page-title mb-3 py-2">'
	+'<div class="page-title-wrapper">'
		+'<div class="page-title-heading">'
		+'<div class="page-title-icon"><i class="fas fa-user-cog text-primary"></i></div>'
		+'<div>'+titlle+'</div>'
			+'</div>';
		if(roleAndModule.added=='Y'){
			html+='<div class="page-title-actions">';
			html+='<div class="d-inline-block dropdown"> ';
			html+='</div>';
			html+='</div>';
		}
		html+='</div>'
	+'</div>'
        +'<div class="main-card mb-3 card">'
            +'<div class="card-body">'
                +getRecurringClassesFilter(roleAndModule,schoolId,userId,role)
                +'<br>'
                +'<div class="col-md-12 mt-3 p-0">'
                    +'<div id="manageRecurringClassesList" style="width:100%;display:inline-block">'
                    +'</div>'
                +'</div>'
            +'</div>'
        +'</div>'
	$('#dashboardContentInHTML').html(html);
    if(!$('#remarksresetDelete1').length && typeof getWaringContent1 === 'function'){
        getWaringContent1();
    }
    getSessionMasterList('recurringClassFilter','activeSession', false)
    await getTeacherAssignedGrade('recurringClassFilter', USER_ID)
    $(".filterDates").datepicker("destroy");
    $('.filterDates').datepicker({
        autoclose: true,
        format: 'yyyy-mm-dd',

    });
    $("#classStatus").select2({
        theme:"bootstrap4",
        minimumResultsForSearch:Infinity

    });
    $("#markStatus").select2({
        theme:"bootstrap4",
    });
    $("#sortBy").select2({
        theme:"bootstrap4",
        minimumResultsForSearch:Infinity

    });
}


function getRecurringClassesHeaderData(){
	var html='<th>S.No.</th><th>Student Name/Timezone</th><th>Learning Program/LMS Platform</th><th>Grade/Course Name</th><th>Start Date - End Date/Timezone<br />Timings/Session Count</th><th>Class Duration</th><th>Added By/Added Date Time</th><th>Status</th><th>Action</th>';
	return '<thead><tr>'+html+'</tr></thead><tbody></tbody>';
}

function getRecurringClassesTable(tableId){
	html='<table id="'+tableId+'" class="table table-striped table-bordered responsive dt-responsive" style="width:100%;">'
		+getRecurringClassesHeaderData()
	+'</table><br/>';
	return html;
}

// Teacher view: a 50-minute One-to-One recurring class is shown as 60 minutes (display only, nothing is saved).
function isTeacherOneToOneRecurring(v){
	return typeof USER_ROLE !== 'undefined' && USER_ROLE === 'TEACHER'
		&& String(v.enrollType || '').toLowerCase().indexOf('one-to-one') === 0
		&& String(v.enrollType || '').toLowerCase().indexOf('flex') === -1
		&& [11, 12, 13, 14, 15, 16, 17, 19].indexOf(Number(v.standardId)) > -1
		&& String(v.classDuration) === '50';
}

// "Mon (09:00 AM-09:50 AM), Wed (...)" -> every 50-minute range gets its end moved 10 minutes later.
function stretchRecurringTimings(timings){
	return String(timings || '').replace(/(\d{1,2}):(\d{2})\s*(AM|PM)(\s*-\s*)(\d{1,2}):(\d{2})\s*(AM|PM)/gi, function(all, h1, m1, p1, sep, h2, m2, p2){
		var to24 = function(h, m, p){ return ((parseInt(h, 10) % 12) + (/pm/i.test(p) ? 12 : 0)) * 60 + parseInt(m, 10); };
		var start = to24(h1, m1, p1), end = to24(h2, m2, p2);
		if (((end - start) + 1440) % 1440 !== 50) { return all; }
		var newEnd = (end + 10) % 1440;
		var hh = Math.floor(newEnd / 60), mm = newEnd % 60;
		var h12 = hh % 12 === 0 ? 12 : hh % 12;
		return h1 + ':' + m1 + ' ' + p1 + sep + (h12 < 10 ? '0' : '') + h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (hh >= 12 ? 'PM' : 'AM');
	});
}

function getRecurringClassesBodyData(dataList){
    console.log(dataList);

    var html='';
	$.each(dataList, function(k, v) {
		var oneToOneStretch = isTeacherOneToOneRecurring(v);
		var shownTimings = oneToOneStretch ? stretchRecurringTimings(v.timings) : v.timings;
		var shownDuration = oneToOneStretch ? 60 : v.classDuration;
        html+='<tr>'
                +'<td>'+(k+1)+'</td>'
                // +'<td id="recurring_class_'+v.id+'}" class="recurring_class_'+v.id+'">('+v.meetingVendor+')<br/>';
                // if(v.joiningLink != undefined && v.joiningLink != null && v.joiningLink != ""){
                //     if(v.meetingVendor == 'ZOOM'){
                //         html+='<button value="'+v.joiningLink+'" id="start_url_'+(k+1)+'"'
                //             +'onclick="copyURL(\'start_url_'+(k+1)+'\', \'start-copy-msg-'+(k+1)+'\')"'
                //             +'class="btn btn-primary btn-sm">Copy Start URL</button> <b'
                //             +'class="start-copy-msg-'+(k+1)+'"></b>'
                //         +'<br>'
                //         +'<button value="${rdata.startLink}" id="join_url_'+(k+1)+'"'
                //             +'onclick="copyURL(\'join_url_'+(k+1)+'\', \'join-copy-msg-'+(k+1)+'\')"'
                //             +'class="btn btn-primary btn-sm">Copy Join URL</button> <b'
                //             +'class="join-copy-msg-'+(k+1)+'"></b>';
                //     }else{
                //         html+='<button value="${rdata.joiningLink}" id="external_url_'+(k+1)+'"'
                //                     +'onclick="copyURL(\'external_url_'+(k+1)+'\', \'external-copy-msg-'+(k+1)+'\')"'
                //                     +'class="btn btn-primary btn-sm">Copy URL</button> <b'
                //                 +'class="external-copy-msg-'+(k+1)+'"></b>';
                //     }
                // }else{
                //     html+='Link not generated yet';
                // }
           html+='</td>'
                +'<td>'+v.studentName+'<br/>'+v.timezoneStudent+(isEmailSearchFilterAllowed() ? '<br/>'+(v.studentEmail || '') : '')+'</td>'
                +'<td>'+v.enrollType+'<br/>'+v.lmsPlatformString+'</td>'
                // shownSubjects = "first course + second course" for an Elementary two-subject series (from its meetings)
                +'<td><br/>'+v.grades+'<br/>'+(v.shownSubjects || v.subjects)+'</td>'
                +'<td>'+v.startDate+'-'+v.endDate+'<br/>('+v.timezone+')<br/><br/>'+shownTimings+'<br/>'+v.sessionCount+' session</td>'
                // No "Joining Link Before" column and no buffer time (user, 8 Dec 2026)
                +'<td>'+shownDuration+' Mins</td>'
                +'<td>'+v.createdByName+' / '+v.createdAt+'</td>'
                +'<td>'+v.active+'</td>'
                +'<td>';
                if(v.active == 'Active'){
                html+='<div class="btn-group">'
                        +'<button type="button" class="btn btn-primary  dropdown-toggle  btn-sm"'
                            +'data-toggle="dropdown" aria-haspopup="true" aria-expanded="false"'
                            +'data-toggle="tooltip" title="Action">'
                            +'<i class="fa fa-ellipsis-v"></i>'
                        +'</button>'
                        +'<div class="dropdown-menu">';
                    html+= '<a href="javascript:void(0);" class="dropdown-item"'
                        +'onclick="return confirmTeacherRecurringInactivate(\''+v.id+'\')">'
                        +'<i class=\'fa fa-circle inactive m-r-10\'></i>&nbsp;Inactive'
                        +'</a>';
                    if(v.mailSent == 'Y'){
                        html+= '<a href="javascript:void(0);" class="dropdown-item"'
                            +'onclick="return sendRecurringWarning(\'Are you sure you want to resend mail?\', \'recurringMail(\\\''+v.id+'\\\',\\\''+v.moduleId+'\\\')\')">'
                            +'<i class=\'fa fa-envelope-open m-r-10\'></i>&nbsp;Resend Mail'
                        +'</a>';
                    }else{
                        html+= '<a href="javascript:void(0);" class="dropdown-item"'
                        +'onclick="return sendRecurringWarning(\'Are you sure you want to send mail?\', \'recurringMail(\\\''+v.id+'\\\',\\\''+v.moduleId+'\\\')\')">'
                        +'<i class=\'fa fa-envelope m-r-10\'></i>&nbsp;Send Mail'
                        +'</a>';
                    }
                    html += '</div>'
                    +'</div>';
                }else{
                    html+='N/A';
                }
          html+='</td>'
            +'</tr>'
    });
    return html;
}
