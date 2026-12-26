
function meetingDataByType(data, userId){
	$('#classroomSessionFilter #meetingSubject').val('');
	$('#classroomSessionFilter #meetingDate').val('');
	$('#classroomSessionFilter #duration').val('50');
	if(data=='SELF'){
		$('#studentNameDiv').hide();
		$('#courseNameDiv').hide();
		$('#meetingTypeDiv').hide();
		$('#classroomSessionFilter #meetingSubject').prop('disabled',false);
		$('#classroomSessionFilter #meetingSubject').val("");
		$('#classroomSessionFilter #standardIdDiv').hide();
		$('#manageSessionContentDiv').hide();
		$(".countryTimezoneWrapper, .meetingDateWrapper, .startTimeHoursWrapper, .durationWrapper").show();
	}else{
		$('#studentNameDiv').show();
		$('#courseNameDiv').show();
		$('#meetingTypeDiv').show();
		$('#classroomSessionFilter #standardIdDiv').show();
		$('#classroomSessionFilter #meetingSubject').prop('disabled',true);
		if($('#classroomSessionFilter #meetingFor').val()=='RM'){
			$('#manageSessionContentDiv').show();
			$(".countryTimezoneWrapper, .meetingDateWrapper, .startTimeHoursWrapper, .durationWrapper").hide();
		}
		
	}
	refreshScheduleCustomFields('classroomSessionFilter');
}

function getMeetingTitle(){
	refreshSecondSubjectField('classroomSessionFilter');
	setScheduleMeetingTitle();
	var subjectId = $('#classroomSessionFilter #subjectIds').val();
	var studentUserId = $('#classroomSessionFilter #studentName option:selected').attr('data-studentid');
	if($('#classroomSessionFilter #meetingFor').val()=='RM' && subjectId && studentUserId && typeof callTeacherBySubject === 'function'){
		callTeacherBySubject('classroomSessionFilter', subjectId, studentUserId, 'RM', '');
	}
	refreshScheduleCustomFields('classroomSessionFilter');
	// getTeacherList('classroomSessionFilter');
}

// "Student | Course" in the hidden Meeting Title; "Student | A + B" when an Elementary second subject is picked.
function setScheduleMeetingTitle(){
	var stname = $('#classroomSessionFilter #studentName option:selected').text().split('(')[0].trim();
	var subjectName =$('#classroomSessionFilter #subjectIds option:selected').text();
	//var meetingSubject = "Student Doubt Class - " + stname + " (" + subjectName + ")";
	var secondSubjectName = getSecondSubjectNameForForm('classroomSessionFilter');
	// No second subject (always so while the switch is N): exactly the old title, subject text untouched.
	var meetingSubject =  stname + " | " + (secondSubjectName ? withSecondSubject($.trim(subjectName), secondSubjectName) : subjectName);
	$('#classroomSessionFilter #meetingSubject').val(meetingSubject);
}

// Elementary 1:1 class shown as one hour (display only). A 1:1 class of an Elementary student (STANDARD_ID 11-17, or
// 19 Flexy) is saved 50 minutes long; screens show it as 60 (4:00-4:50 is shown 4:00-5:00). Same rule as
// ElementaryClassTime.java (mails and the server-built screens). The Duration field keeps the real value 50 (that is
// what is sent and saved) and only its text reads "60"; a real 60 is not offered for these classes, so a "60" there
// always means the saved 50. Logic (overlap, status, live checks) keeps using the real times.
var ELEMENTARY_SHOWN_AS_HOUR_MINUTES = 50;
var ELEMENTARY_EXTRA_MINUTES = 10;

// Kept here (not only isElementaryStandard in jquery.commonFunction.js) because this file loads fresh on every page
// open while that one stays cached until SETTINGS SCRIPT_VERSION changes.
function isElementaryHourStandard(standardId){
	var id = parseInt(standardId, 10);
	return (id >= 11 && id <= 17) || id === 19;
}

// The end time ("HH:mm") to show for a class of this grade from startHHmm to endHHmm: 10 minutes later when the grade
// is Elementary and the class is exactly 50 minutes (a class past midnight counts its real length), else endHHmm.
function elementaryShownEnd(standardId, startHHmm, endHHmm){
	if(!isElementaryHourStandard(standardId)){
		return endHHmm;
	}
	var s = /^\s*(\d{1,2}):(\d{2})/.exec(startHHmm || '');
	var e = /^\s*(\d{1,2}):(\d{2})/.exec(endHHmm || '');
	if(!s || !e){
		return endHHmm;
	}
	var startMin = parseInt(s[1], 10) * 60 + parseInt(s[2], 10);
	var endMin = parseInt(e[1], 10) * 60 + parseInt(e[2], 10);
	if((endMin - startMin + 1440) % 1440 != ELEMENTARY_SHOWN_AS_HOUR_MINUTES){
		return endHHmm;
	}
	var shown = (endMin + ELEMENTARY_EXTRA_MINUTES) % 1440;
	var hh = Math.floor(shown / 60), mm = shown % 60;
	return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}

// The same for a 12-hour range as the availability table shows it ("04:00 PM - 04:50 PM" reads "04:00 PM - 05:00 PM").
// Anything else comes back unchanged.
function elementaryShownRange12h(standardId, range){
	var m = /^(\s*(\d{1,2}):(\d{2}) ?([AaPp][Mm])\s*-\s*)(\d{1,2}):(\d{2}) ?([AaPp][Mm])(\s*)$/.exec(range || '');
	if(!m || !isElementaryHourStandard(standardId)){
		return range;
	}
	var toMinutes = function(h, mi, ampm){
		return (parseInt(h, 10) % 12 + (ampm.toUpperCase() == 'PM' ? 12 : 0)) * 60 + parseInt(mi, 10);
	};
	var startMin = toMinutes(m[2], m[3], m[4]);
	var endMin = toMinutes(m[5], m[6], m[7]);
	if((endMin - startMin + 1440) % 1440 != ELEMENTARY_SHOWN_AS_HOUR_MINUTES){
		return range;
	}
	var shown = (endMin + ELEMENTARY_EXTRA_MINUTES) % 1440;
	var h24 = Math.floor(shown / 60), mm = shown % 60, h12 = h24 % 12 || 12;
	return m[1] + (h12 < 10 ? '0' : '') + h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h24 >= 12 ? 'PM' : 'AM') + m[8];
}

// Whether this create form is a 1:1 class of an Elementary student: the admin Recurring Class page (recurringClass,
// One-Day or Recurring Meeting) or the Book a Class form (classroomSessionFilter, One Day or Recurring Class).
function isElementaryHourForm(formId){
	var form = $('#'+formId);
	if(form.length == 0){
		return false;
	}
	var type = formId == 'recurringClass' ? form.find('#meetingType').val() : form.find('#meetingFor').val();
	return (type == 'ODM' || type == 'RM') && isElementaryHourStandard(form.find('#standardId').val());
}

// The real minutes of a Duration field (select #classDuration or input #duration): a "60" on an Elementary 1:1 form is
// the shown text of the saved 50.
function realDurationOf(formId, field){
	var value = field.val();
	return (value == '60' && isElementaryHourForm(formId)) ? String(ELEMENTARY_SHOWN_AS_HOUR_MINUTES) : value;
}

// Shows the Duration fields of one form as described above. Select #classDuration: the 50 option reads "60" and the
// 60 option is hidden (a picked 60 becomes 50, which reads "60"). Input #duration: 50 reads "60" (not while it is
// being typed in); back to 50 when the form stops being an Elementary 1:1 class. Nothing changes on other forms.
function refreshElementaryHourDuration(formId){
	var form = $('#'+formId);
	if(form.length == 0){
		return;
	}
	var on = isElementaryHourForm(formId);
	var select = form.find('select#classDuration');
	if(select.length){
		var fifty = select.find('option[value="50"]');
		var sixty = select.find('option[value="60"]');
		// read the pick from :selected: jQuery val() skips a disabled option and would return null
		var picked = select.find('option:selected').val();
		fifty.text(on ? '60' : '50');
		sixty.prop('hidden', on).prop('disabled', on);
		if(on && picked == '60'){
			select.val('50');
		}
		if(select.hasClass('select2-hidden-accessible')){
			select.trigger('change.select2');
		}
	}
	var input = form.find('input#duration');
	if(input.length){
		if(on){
			if(input.val() == '50' && !input.is(':focus')){
				input.val('60');
			}
			input.attr('data-elementary-hour', '1');
		}else if(input.attr('data-elementary-hour')){
			if(input.val() == '60'){
				input.val('50');
			}
			input.removeAttr('data-elementary-hour');
		}
	}
}

function refreshElementaryHourDurations(){
	refreshElementaryHourDuration('recurringClass');
	refreshElementaryHourDuration('classroomSessionFilter');
}

$(document).on('change', '#classroomSessionFilter #standardId, #classroomSessionFilter #meetingFor, #classroomSessionFilter #duration, #recurringClass #meetingType, #recurringClass #classDuration', function(){
	setTimeout(refreshElementaryHourDurations, 0);
});
// The admin form fills its hidden #standardId after the student lookup, and both forms reset Duration in ajax callbacks.
$(document).ajaxComplete(function(){
	setTimeout(refreshElementaryHourDurations, 0);
});

// Elementary two-subject class: the "Second Course" field (required once offered, see secondSubjectRequiredMessage) is offered only when the switch
// (SETTINGS ELEMENTARY_TWO_SUBJECT_CLASS) is Y, the grade is Elementary (11-17, 19) and the class is a 1:1
// one-day or recurring class. The server checks the same rules again and silently drops a second subject it
// does not allow, so the class is then booked with the first subject only.
function isSecondSubjectAllowedForForm(formId){
	var form = $('#'+(formId || 'classroomSessionFilter'));
	var meetingFor = form.find('#meetingFor').val();
	return form.find('#secondSubjectId').length > 0
		&& (meetingFor == 'ODM' || meetingFor == 'RM')
		&& typeof isElementaryStandard === 'function' && isElementaryStandard(form.find('#standardId').val())
		&& typeof isElementaryTwoSubjectClassOn === 'function' && isElementaryTwoSubjectClassOn();
}

// Lists the student's courses (all Course Name options, the first one too, since the same course may be picked) and
// shows the field only when it is allowed and the student has another course. Keeps the current pick if it is still
// in the list. Picking the same course sends no second subject (getSecondSubjectIdForForm), so the class is one course.
function refreshSecondSubjectField(formId){
	formId = formId || 'classroomSessionFilter';
	var form = $('#'+formId);
	var dropdown = form.find('#secondSubjectId');
	if(dropdown.length == 0){
		return;
	}
	var allowed = isSecondSubjectAllowedForForm(formId);
	if(!allowed && form.find('#secondSubjectDiv').css('display') == 'none' && !dropdown.val()){
		// Not allowed and already hidden and empty (always so while the switch is N): leave the form untouched.
		return;
	}
	var primary = form.find('#subjectIds').val();
	var previous = dropdown.val();
	dropdown.html('<option value="">Select</option>');
	var otherCourses = 0;
	if(allowed){
		form.find('#subjectIds option').each(function(){
			var value = $(this).val();
			if(value){
				dropdown.append($('<option>').val(value).text($.trim($(this).text())));
				if(value != primary){
					otherCourses++;
				}
			}
		});
	}
	if(previous && dropdown.find('option').filter(function(){ return $(this).val() == previous; }).length > 0){
		dropdown.val(previous);
	}else{
		dropdown.val('');
	}
	form.find('#secondSubjectDiv').toggle(allowed && otherCourses > 0);
	refreshScheduleCustomFields(formId);
}

// The second subject id to send, or null when none is picked or it is not allowed for this class.
function getSecondSubjectIdForForm(formId){
	formId = formId || 'classroomSessionFilter';
	if(!isSecondSubjectAllowedForForm(formId)){
		return null;
	}
	var form = $('#'+formId);
	var value = form.find('#secondSubjectId').val();
	return value && value != form.find('#subjectIds').val() ? value : null;
}

// The picked second subject's name ('' when none), for the title and the recurring preview.
function getSecondSubjectNameForForm(formId){
	formId = formId || 'classroomSessionFilter';
	return getSecondSubjectIdForForm(formId) ? $.trim($('#'+formId+' #secondSubjectId option:selected').text()) : '';
}

// The "Second Course" field (#secondSubjectId) is required on the teacher Book a Class form (classroomSessionFilter)
// and the admin Recurring Class page (recurringClass), for One-Day and Recurring 1:1 classes, whenever the field is
// offered: switch Y, Elementary grade, a course chosen and at least one other course to pick. The list also holds the
// first course, and picking it is allowed (the class is then one course). Returns the message to show, or '' when
// nothing is missing. While the switch is N the field is never offered, so this always returns '' and the forms
// behave as before.
// It lives here, not in jquery.commonFunction.js: this file loads fresh on every page open (scriptLoad.js adds ?t=),
// while the JSP-loaded common file stays cached until SETTINGS SCRIPT_VERSION changes. An old cached copy there
// refused the same course ("Second Course is required"); this definition loads later and replaces it.
function secondSubjectRequiredMessage(formId) {
	var form = $('#' + formId);
	var dropdown = form.find('#secondSubjectId');
	if (dropdown.length == 0 || !form.find('#subjectIds').val()) {
		return '';
	}
	var allowed = formId == 'recurringClass'
		? typeof isRecurringSecondSubjectAllowed === 'function' && isRecurringSecondSubjectAllowed(formId)
		: typeof isSecondSubjectAllowedForForm === 'function' && isSecondSubjectAllowedForForm(formId);
	// Any pick counts, the first course too: picking the same course books a one-course class (only one name shows).
	var picked = allowed && !!dropdown.val();
	// Required only when the student has another course to pick (the field is hidden otherwise).
	var primary = form.find('#subjectIds').val();
	var choices = dropdown.find('option').filter(function () { return $(this).val() && $(this).val() != primary; }).length;
	return allowed && !picked && choices > 0 ? 'Second Course is required' : '';
}

/** 'LEAD_DEMO', 'SEGMENT_EXAM' or '': the two Custom classes of the admin's form that are for a lead or an exam (RecurringClass.jsp). */
function adminBookingKind(formId){
	var kind = formId == 'recurringClass' ? $('#recurringClass #meetingKind').val() : '';
	return kind == 'LEAD_DEMO' || kind == 'SEGMENT_EXAM' ? kind : '';
}

/** What is still missing for one of them, or ''. The rest of the form is checked as for a Custom class. */
function adminBookingProblem(formId){
	var kind = adminBookingKind(formId);
	if(kind == 'LEAD_DEMO'){
		return !$('#recurringClass #customTeacherId').val() ? 'Please select the teacher.' : /^\s*\d[\d\s]*$/.test($('#recurringClass #leadNo').val()) ? '' : 'Please enter the lead number.';
	}
	if(kind == 'SEGMENT_EXAM'){
		return !$('#recurringClass #studentStandardId').val() ? 'Student Id is required' : !$('#recurringClass #subjectIds').val() ? 'Course Name required'
			: !$('#recurringClass #teacherId').val() ? 'Please select the teacher.' : !$('#recurringClass #examId').val() ? 'Please select an exam.' : '';
	}
	return '';
}

function getRequestForSubmitMeetingForStudentSessionSlotsNew(formId,moduleId,controllType, requestType){
	var request = {};
	var authentication = {};
	var dashboardCommonDTO = {}
	var meetingSlotDTO= {};
	var subjectId = $('#'+formId+' #subjectIds').val();
	var mTitle = $('#'+formId+' #meetingSubject').val();
	var mType ='STUDENT_DOUBT_SESSION';
	var mFor=$('#'+formId+' #meetingFor').val();
	if(mFor=="PTM" || mFor=="DEMO_TRANSLATION"){
		mType =mFor;
	}
	if(formId=='recurringClass'){
		if($('#'+formId+' #meetingType').val()=="PTM"){
			mType='PTM';
		}
		if($('#'+formId+' #meetingType').val()=="CUSTOM"){
			mType='CUSTOM';
		}
		meetingSlotDTO['durationMins'] = $('#'+formId+' #classDuration').val();
		meetingSlotDTO['timezone'] = $('#'+formId+' #countryTimezoneFromId').val();
		meetingSlotDTO['studentTimezone'] = $("#" + formId + " #studentTimezoneId").val();
		meetingSlotDTO['meetingPersoneId'] = $("#" + formId + " #studentId").val();
		meetingSlotDTO['schoolPersonId'] = $("#" + formId + " #teacherId").val();
		meetingSlotDTO['paymentCheck'] = $("#" + formId + " #paymentCheck").val();
		authentication['userId'] = $("#" + formId + " #teacherId").val();
		if($("#" + formId + " #teacherId").val()==null || $("#" + formId + " #teacherId").val()==undefined || $("#" + formId + " #teacherId").val()=='' ){
			if(mType=='CUSTOM'){
				authentication['userId'] = $("#" + formId + " #customTeacherId").val();
			}
		}
		meetingSlotDTO['subjectId'] = $("#" + formId + " #subjectIds").val();
		meetingSlotDTO['meetingVendor'] = $("#" + formId + " #meetingVendor").val();
		meetingSlotDTO['studentStandardId'] = $("#" + formId + " #studentStandardId").val();
		meetingSlotDTO['studentStandardId'] = $("#" + formId + " #studentStandardId").val();
		if( $("#" + formId + " #boughtWeek").val()!=undefined &&  $("#" + formId + " #boughtWeek").val()!=''){
			meetingSlotDTO['anotherWeekStartDate'] = $("#" + formId + " #boughtWeek").val().split(" - ")[0];
			meetingSlotDTO['anotherWeekEndDate'] = $("#" + formId + " #boughtWeek").val().split(" - ")[1];
		}
		// Elementary two-subject class (admin Recurring Class page, One-Day Meeting): sent only when one is picked,
		// so the request is unchanged otherwise. getRecurringSecondSubjectId is in dashboardRecurring.js.
		var adminSecondSubjectId = typeof getRecurringSecondSubjectId === 'function' ? getRecurringSecondSubjectId(formId) : null;
		if(adminSecondSubjectId){
			meetingSlotDTO['secondSubjectId'] = adminSecondSubjectId;
		}
	}else{
		 mType = $('#classroomSessionFilter #meetingType').val();
		var studentStandardId = $('#classroomSessionFilter #studentName').val();
		var stndard = $('#classroomSessionFilter #standardId').val();
		if(mFor=="PTM" || mFor=="CUSTOM" || mFor=="DEMO_TRANSLATION"){
			mType =mFor;
		}
		if(mType==null || mType==undefined || mType=='0' ||mType=='' ){
			mType = 'STUDENT_DOUBT_SESSION'
		}
			
		meetingSlotDTO['studentStandardId'] = studentStandardId;
		meetingSlotDTO['standardId'] = stndard;
		meetingSlotDTO['timezone'] = $("#classroomSessionFilter #countryTimezone").val();
		// realDurationOf: an Elementary 1:1 class shows its saved 50 minutes as "60" (display only).
		meetingSlotDTO['durationMins'] = mFor=="PTM" ? 15 : realDurationOf('classroomSessionFilter', $('#classroomSessionFilter #duration'));
		meetingSlotDTO['subjectId'] = $("#classroomSessionFilter #subjectIds").val();
		meetingSlotDTO['secondSubjectId'] = getSecondSubjectIdForForm('classroomSessionFilter');
		authentication['userId'] = $("#classroomSessionFilter #userId").val().trim();
	}
	
	meetingSlotDTO['meetingType'] = mType;//"STUDENT_DOUBT_SESSION";
	if($('#'+formId+' #meetingType').val()=="ODM"){
		meetingSlotDTO['week']=$('#' + formId +' #boughtWeek').val();
	}
	var  mDtae= $('#' + formId +' #meetingDate').val();
	
	mDtae=changeDateFormat(new Date(mDtae), 'dd-mm-yyyy');
	
	meetDate = mDtae.split("-");
	meetingDate = meetDate[2]+"-"+meetDate[1]+"-"+meetDate[0];
	meetingSlotDTO['meetingDate'] = meetingDate;
	meetingSlotDTO['subject'] = mType;
	if(mType=="CUSTOM"){
		meetingSlotDTO['subject']=$('#'+formId+' #customTitle').val();
	}
	meetingSlotDTO['timeHrsFrom'] = $('#'+formId+' #startTimeHours').val();
	meetingSlotDTO['timeMinFrom'] = $('#'+formId+' #startTimeMins').val();
	
	authentication['hash'] = getHash();
	authentication['schoolId'] = SCHOOL_ID;
	authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = moduleId;
	
	request['authentication'] = authentication;
	if(typeof ADMIN_CREATE_OVER_LIMIT !== 'undefined' && ADMIN_CREATE_OVER_LIMIT){
		meetingSlotDTO['createOverLimit'] = true;
		meetingSlotDTO['overLimitReason'] = adminOverLimitReason();
	}
	// reason for a class from another week's classes (showAnotherWeekReason in dashboardRecurring.js); sent only when one is needed
	if(typeof anotherWeekReason === 'function' && anotherWeekReason()){
		meetingSlotDTO['anotherWeekReason'] = anotherWeekReason();
	}
	request['meetingSlotsDTO'] = meetingSlotDTO;
	var kind = adminBookingKind(formId);
	if(kind){
		request['bookingKind'] = kind;
		if(kind == 'LEAD_DEMO'){
			request['leadNo'] = $.trim($('#recurringClass #leadNo').val());
			authentication['userId'] = $('#recurringClass #customTeacherId').val();
		}else{
			request['examId'] = $('#recurringClass #examId').val();
		}
	}
	return request;
}

// Pink background and a red border for a validate row whose slot is outside the teacher's availability; the text keeps
// its own colour. The border is drawn with inset shadows, not borders: in a collapsed table the header's bottom border
// wins over the row's top border and hides it. The "table " prefix makes these rules beat the teal another-week row
// style (same selectors otherwise), so a row that is both stays pink; its "From another week" tag still shows.
function ensureOutOfAvailabilityRowStyle(){
	if(document.getElementById('outOfAvailabilityRowStyle')){
		return;
	}
	var red = '#dc3545';
	var topBottom = 'inset 0 2px 0 ' + red + ',inset 0 -2px 0 ' + red;
	var row = 'table #trRecurring > tr.rc-out-of-availability';
	$('<style id="outOfAvailabilityRowStyle"></style>').text(
		row + ',' + row + ':hover,'
		+ row + ' > td{background:#f5c6cb !important}'
		+ row + ' > td{box-shadow:' + topBottom + ' !important}'
		+ row + ' > td:first-child{box-shadow:' + topBottom + ',inset 2px 0 0 ' + red + ' !important}'
		+ row + ' > td:last-child{box-shadow:' + topBottom + ',inset -2px 0 0 ' + red + ' !important}'
	).appendTo('head');
}

function meetingSlotModalForValidateScheduleClass(formId,moduleId){
	$(".meetingSlotAdd").prop("disabled", true);
	var controllType ='VALIDATE';
	if(formId=='recurringClass'){
		var meetingType = $('#'+formId+' #meetingType').val();
		if(meetingType == null || meetingType == undefined || meetingType == ""){
			showMessageTheme2(0, "Meeting Type is required");
			return false;
		}
		var bookingProblem = adminBookingProblem(formId);
		if(bookingProblem){
			$(".meetingSlotAdd").prop("disabled", false);
			showMessageTheme2(0, bookingProblem);
			return false;
		}
	}
	var tZone = $('#'+formId+' #countryTimezone').val();
	var mDate = $('#'+formId+' #meetingDate').val();
	var sTimeHours = $('#'+formId+' #startTimeHours').val();
	var sTimeMins = $('#'+formId+' #startTimeMins').val();
	var duration = $('#'+formId+' #duration').val();
	var mTitle = $('#'+formId+' #meetingSubject').val();
	var meetingVendor = $("#" + formId + " #meetingVendor").val();
	var meetingFor = $("#" + formId + " #meetingFor").val();
	var classDuration = $("#" + formId + " #classDuration").val();
	$("#teacherAvailabilityTable").hide();
	$(".proceedRecurringClassbtn").hide();	
	if(formId=='recurringClass'){
		meetingFor=meetingType;
		duration = $('#'+formId+' #classDuration').val();
		var userNameOrEmail = $('#'+formId+' #studentId').val();
		if(meetingType!="CUSTOM"){
			if(userNameOrEmail==undefined  || userNameOrEmail==null || userNameOrEmail==0 || userNameOrEmail==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student Id is required");
				return false;
	
			}
			var sName = $('#recurringClass #studentName').val();
			if(sName==undefined  || sName==null || sName==0 || sName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student Name is required");
				return false;
			}
			var cName = $('#recurringClass #subjectIds').val();
			if(cName==undefined || cName==null ||  cName==0 || cName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Course Name required");
				return false;
			}
		}else{
			var teacherId = $("#" + formId + " #customTeacherId").val();
			if(teacherId == undefined || teacherId == null ||  teacherId == 0 || teacherId == ''){
				teacherId = $("#" + formId + " #teacherId").val();
			}
			if(teacherId == undefined || teacherId == null ||  teacherId == 0 || teacherId == ''){
				showMessageTheme2(0, "Please select teacher to create custom class.");
				return false;
			}
		}
		// if($("#" + formId + " #recurringType").val()==undefined || $("#" + formId + " #recurringType").val()==''){
		// 	showMessageTheme2(0, "Class Type is required.");
		// 	return false;
		// }
		if(meetingVendor==undefined  || meetingVendor==null || meetingVendor==0 || meetingVendor==''){
			showMessageTheme2(0, "Meeting Vendor is required.");
			return false;
		}
		if(classDuration==undefined  || classDuration==null || classDuration==0 || classDuration==''){
			showMessageTheme2(0, "Classroom Duration is required.");
			return false;
		}

	}else{
		meetingType = 'STUDENT_DOUBT_SESSION';
		if(meetingFor=="CUSTOM"){
			meetingType ="CUSTOM";
		}
		if(meetingType=='STUDENT_DOUBT_SESSION'){
			var sName = $('#classroomSessionFilter #studentName').val();
			var cName = $('#classroomSessionFilter #subjectIds').val();
			var stndard = $('#classroomSessionFilter #standardId').val();
			if(stndard==undefined  || stndard=='' || stndard==0){
				$(".meetingSlotAdd").prop("disabled", false);
				if(USER_ROLE == 'TEACHER'){
					showMessageTheme2(0, "Grade field is required")
				}else{
					showMessage(true, "Grade field is required");
				}
				return false;
			}
			if(sName==undefined  || sName==null || sName==0 || sName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student Name required")
				return false;
			}
			if($('#classroomSessionFilter #meetingFor').val()!='PTM' && $('#classroomSessionFilter #meetingFor').val()!='DEMO_TRANSLATION'){
				if(cName==undefined || cName==null ||  cName==0 || cName==''){
					$(".meetingSlotAdd").prop("disabled", false);
					showMessageTheme2(0, "Course Name required");
					return false;
				}
			}else{
				cName=0;
			}
			
		}
		// if(mTitle==undefined || mTitle==null ||  mTitle==''){
		// 	$(".meetingSlotAdd").prop("disabled", false);
		// 	showMessage(true, "Meeting Title field is required");
		// 	return false;
		// }
		if(duration==undefined || duration==null || duration==0 || duration==''){
			$(".meetingSlotAdd").prop("disabled", false);
			showMessageTheme2(0, "Duration field is required");
			return false;
		}
	}
	if(meetingFor=="CUSTOM" && !adminBookingKind(formId)){
		var customTitleVal = $("#" + formId + " #customTitle").val();
		if(customTitleVal==undefined || customTitleVal==''){
			showMessageTheme2(0, "Class Title is required");
			return false;
		}
	}
	if(mDate==undefined || mDate==null || mDate==0 || mDate==''){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Meeting Date field is required");
		return false;
	}
	if(sTimeHours==undefined || sTimeHours==null || sTimeHours==''){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Start Time field is required");
		return false;
	}
	if(sTimeMins==undefined || sTimeMins==null || sTimeMins=='' ){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Start Time field is required");
		return false;
	}
	// Elementary two-subject class: the Second Course is required when it is offered (One-Day and Recurring)
	var secondSubjectMessage = typeof secondSubjectRequiredMessage === 'function' ? secondSubjectRequiredMessage(formId) : '';
	if(secondSubjectMessage){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, secondSubjectMessage);
		return false;
	}
	$(".meetingSlotAdd").prop("disabled", true);
	hideMessageTheme2('');
	customLoader(true);
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLFor('dashboard','validate-meetingslots-new-submit-by-teacher'),
		data : JSON.stringify(getRequestForSubmitMeetingForStudentSessionSlotsNew(formId, moduleId,controllType, meetingType)),
		dataType : 'json',
		success : function(data) {
			if (data['status'] == '0' || data['status'] == '2') {
				customLoader(false);
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, data['message']);
			} else {
				$('.meetingSlotAdd').show();
				customLoader(false);
				var meetingTypeValue = $("#meetingType").val();
				if(meetingTypeValue==null || meetingTypeValue==undefined || meetingTypeValue==''){
					meetingTypeValue =meetingType;
				}
				var recurringclassForAA = data['recurringClassListForAvailability'];
				if(meetingTypeValue != "RM" && USER_ROLE != 'TEACHER'){
					$("#recurringClassShowModel").modal("hide");
					$("#recurringClassShowModelValidation").modal("show");
					if(recurringclassForAA.length > 0){
						$("#teacherAvailabilityWarningTitle").html(`<h4 class="text-center bold text-danger">This slot is not in teacher's availability. If you book this class a date-specific availability will be created for this date.</h4>`);
						
					}else{
						$("#teacherAvailabilityWarningTitle").html(``);
					}
				}else{
					$("#recurringClassShowModel").modal('show');
					if(recurringclassForAA.length > 0){
						$("#teacherAvailabilityWarningTitle").html(`<h5 class="text-center bold text-danger">This slot is not in teacher's availability. If you book this class a date-specific availability will be created for this date.</h5>`);
						$(".meetingSlotAdd > span").text("Save anyway");
					}else{
						$("#teacherAvailabilityWarningTitle").html(``);
						$(".meetingSlotAdd > span").text("Save");
					}
				}
				var recurringclass = data['recurringClassList'];
				var htmlRecu = "";
				var inc=1;
				var totalAvailableClass = $('#totalClass').html() - $('#totalBookedClass').html();
				var saveForcefullyIfClassCountExceeds = data['saveForcefullyIfClassCountExceeds'];
				var validRecurringClass=true;
				var showValidatemessage=true;
				var notAvailabileClassCount=0;
				$('.meetingSlotAdd').html('<i class="fa fa-check"></i> Create Class');
				$('#recurringClassShowModel .proceedRecurringClassbtn').hide();
				var plannedRows = recurringclass.some(function(r){ return !!r['bookingStatus']; });
				// One-day class (ODM, PTM, CUSTOM), admin and teacher: a non-empty recurringClassListForAvailability means this slot
				// is outside the teacher's availability. That row gets a red background (text colour unchanged) and "Out of Availability".
				var outOfAvailability = meetingTypeValue != "RM" && recurringclassForAA.length > 0;
				if(outOfAvailability){
					ensureOutOfAvailabilityRowStyle();
				}
				for(var i=0;i<recurringclass.length;i++){
					var bookingStatus = recurringclass[i]['bookingStatus'];
					var bookableByPlan = bookingStatus=='Can be booked';
					var rowBlocked = bookingStatus ? !bookableByPlan : (recurringclass[i]['slotAvailable']!='Available' || recurringclass[i]['classBookedStatus']=='NA');
					var rowOutOfAvailability = outOfAvailability && recurringclass[i]['slotAvailable']=='Available';
					var outOfAvailabilityClass = rowOutOfAvailability ? ' rc-out-of-availability' : '';
					if(rowBlocked){
						//$("#teacherAvailabilityWarningTitle").html(``);
						htmlRecu = htmlRecu +"<tr class='text-danger"+outOfAvailabilityClass+"'>";
						if(recurringclass[i]['slotAvailable']!='Available'){
							notAvailabileClassCount++;
						}
					}else{
						htmlRecu = htmlRecu +"<tr class='"+outOfAvailabilityClass.trim()+"'>";
					}
					htmlRecu = htmlRecu +" <td>"+(inc++)+"</td>";
					// Course: an Elementary two-course class shows "A + B", as in the recurring preview. Other grades (and switch N): as before.
					htmlRecu = htmlRecu +"<td>"
					+'<p class="mb-0">'+recurringclass[i]['studentName']+'</p>'
					+'<p class="mb-0">'+recurringclass[i]['teachName']+'</p>'
					+'<p class="mb-0">'+(typeof recurringPreviewSubjects === 'function' ? recurringPreviewSubjects(formId, recurringclass[i]['subjects']) : recurringclass[i]['subjects'])+'</p>'
					+"</td>";
					htmlRecu = htmlRecu +"<td>"
						+'<p class="mb-0"><b>Teacher Timezone: </b>'+recurringclass[i]['teacherTime']+'</p>'
						var studentTime = recurringclass[i]['studentTime'];
						if(studentTime!=null && studentTime!=undefined && studentTime!=''){
							htmlRecu +='<p class="mb-0"><b>Student Timezone: </b>'+studentTime+'</p>';
						}
						if(USER_ROLE == 'TEACHER'){
						}else{
							htmlRecu +='<p class="mb-0"><b>Admin Timezone: </b>'+recurringclass[i]['meetingDate']+" ("+recurringclass[i]['startTime']+" - "+recurringclass[i]['endTime']+')</p>';
						}
					htmlRecu +="</td>";
					htmlRecu = htmlRecu +" <td>"+(rowOutOfAvailability ? '<b>Out of Availability</b>' : recurringclass[i]['slotAvailable'])+"</td>";
					var reason =recurringclass[i]['slotAvailableReason'];
					if(recurringclass[i]['slotAvailable']=='Available' && (reason==null || reason=='' || reason=='NA' || reason=='N/A')){
						reason='Available';
					}
					if(reason!=null && reason!='' && reason!='NA' && reason!=undefined){
						htmlRecu = htmlRecu +" <td>"+reason.replaceAll("~","<br>")+"</td>";
					}else{
						htmlRecu = htmlRecu +" <td>"+reason+"</td>";
					}
					var weekClassStatus =recurringclass[i]['classBookedStatus'];
					if(bookableByPlan && (totalAvailableClass == 0 || weekClassStatus=="NA")){
						htmlRecu = htmlRecu +" <td>Booked from "+(typeof escapeTeacherText === 'function' ? escapeTeacherText(recurringclass[i]['drawsFrom']||'other balance') : (recurringclass[i]['drawsFrom']||'other balance'))+"</td>";
					}else if(totalAvailableClass == 0 || weekClassStatus=="NA"){
						htmlRecu = htmlRecu +" <td>Student does not have any classes to book</td>";
					}else{
						htmlRecu = htmlRecu +" <td>"+weekClassStatus+"</td>";
					}
					
					htmlRecu = htmlRecu +"</tr>";
					if(rowBlocked){
						validRecurringClass=false;
						
						if(recurringclass[i]['classBookedStatus']=='NA'){
							showValidatemessage=false;
						}
					}
					if(!plannedRows && saveForcefullyIfClassCountExceeds == 'Y' && recurringclass[i]['classBookedStatus']=='NA' && recurringclass[i]['slotAvailable']=='Available'){
						validRecurringClass = true;
						$('.meetingSlotAdd').html('<i class="fa fa-check"></i> Create Class anyway');
					}
				}
				if(validRecurringClass){
					$('.meetingSlotAdd').show();
					$(".validator-message").hide()
				}else{
					$('.meetingSlotAdd').hide();
					if(showValidatemessage){
						$(".validator-message").show()
					}else{
						$(".validator-message").hide()
					}
				}
				$("#trRecurring").html(htmlRecu);
				if(typeof enhanceTeacherValidation === 'function'){
					enhanceTeacherValidation(recurringclass, {oneDay: true, formId: formId, moduleId: moduleId, meetingType: meetingType});
				}
				if(USER_ROLE != 'TEACHER'){
					if(!plannedRows && totalAvailableClass<=0 && saveForcefullyIfClassCountExceeds=='N'){
						$('.meetingSlotAdd').hide();
						$(".validator-message-count").show()
					}else{
						$(".validator-message-count").hide()
					}
					if(typeof adminOverLimitControls === 'function'){
						adminOverLimitControls(recurringclass, true);
					}
					if(typeof tidyAdminValidation === 'function'){
						tidyAdminValidation(recurringclass, true);
					}
				}

				if(meetingTypeValue==null || meetingTypeValue==undefined || meetingTypeValue==''){
					meetingTypeValue ="ODM";
				}
				if(meetingTypeValue == "ODM" || meetingTypeValue == "PTM" || meetingTypeValue == "DEMO_TRANSLATION"){
					if(formId!='classroomSessionFilter'){
						$("#meetingType").val(meetingTypeValue);
					}
					$(".hide-on-odm").hide();
					$(".hide-on-rm, #meetingTypeNote").show();
				}else if(meetingTypeValue == "RM"){
					$(".hide-on-odm").show();
					$(".hide-on-rm, #meetingTypeNote").hide();
				}
				$(".meetingSlotAdd").prop("disabled", false);
				// teal rows + reason box for a class from another week's classes; locks the Book button again until it is filled
				if(typeof showAnotherWeekReason === 'function'){
					showAnotherWeekReason(recurringclass);
				}
				// if(USER_ROLE == 'TEACHER'){
				// 	showMessageTheme2(0, data['message']);
				// }else{
				// 	showMessage(false, data['message']);
				// }
				
				if(controllType=='ADD'){
					$('#'+formId)[0].reset();
					meetingDataByType('STUDENT_DOUBT_SESSION');
					
					// setTimeout(function(){ callDashboardPageSchool(moduleId,'schedule-a-session',''); }, 1000);
				}
		
			}
			customLoader(false);
			return false;
		}
	});
	$(".meetingSlotAdd").prop("disabled", false);
}

function meetingSlotModalForScheduleClass(formId,moduleId){
	if(typeof anotherWeekReasonOk === 'function' && !anotherWeekReasonOk()){
		showMessageTheme2(0, "Please enter at least " + ANOTHER_WEEK_REASON_MIN + " characters in the reason for booking from another week's classes");
		return false;
	}
	$(".meetingSlotAdd").prop("disabled", true);
	var controllType ='ADD';
	var meetingType = $('#'+formId+' #meetingType').val();
	var tZone = $('#'+formId+' #countryTimezone').val();
	var mDate = $('#'+formId+' #meetingDate').val();
	var sTimeHours = $('#'+formId+' #startTimeHours').val();
	var sTimeMins = $('#'+formId+' #startTimeMins').val();
	var duration = $('#'+formId+' #duration').val();
	var mTitle = $('#'+formId+' #meetingSubject').val();
	var meetingFor = $("#" + formId + " #meetingFor").val();
	if((meetingType == null || meetingType == undefined || meetingType == '') && USER_ROLE == "TEACHER"){
		if(meetingFor == 'ODM'){
			meetingType = "STUDENT_DOUBT_SESSION";
		}else{
			meetingType = meetingFor;
		}
	}
	var bookingKind = adminBookingKind(formId);
	if(formId=='recurringClass'){
		var bookingProblem = adminBookingProblem(formId);
		if(bookingProblem){
			$(".meetingSlotAdd").prop("disabled", false);
			showMessageTheme2(0, bookingProblem);
			return false;
		}
		duration = $('#'+formId+' #classDuration').val();
		var userNameOrEmail = $('#'+formId+' #studentId').val();
		if(meetingType!="CUSTOM"){
			if(userNameOrEmail==undefined  || userNameOrEmail==null || userNameOrEmail==0 || userNameOrEmail==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student ID is required");
				return false;
			}
			var sName = $('#recurringClass #studentName').val();
			if(sName==undefined  || sName==null || sName==0 || sName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student Name is required");
				return false;
			}
			var cName = $('#recurringClass #subjectIds').val();
			if(cName==undefined || cName==null ||  cName==0 || cName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Course Name required");
				return false;
			}
		}else{
			if(userNameOrEmail==undefined  || userNameOrEmail==null || userNameOrEmail==0 || userNameOrEmail==''){
				if($("#" + formId + " #customTeacherId").val()==undefined || $("#" + formId + " #customTeacherId").val()==''){
					showMessageTheme2(0, "Please Select teacher to create custom class");
					return false;
				}
			}
		}
		// 	showMessageTheme2(0, "Class Type is required.");
		// 	return false;
		// }

	}else{
		if(meetingFor=="PTM" || meetingFor == "CUSTOM" || meetingFor == "DEMO_TRANSLATION"){
			meetingType =meetingFor;
		}
		if(meetingType==null || meetingType==undefined || meetingType=='0' ||meetingType=='' ){
			mType = 'STUDENT_DOUBT_SESSION'
		}
		if(meetingType=='STUDENT_DOUBT_SESSION'){
			var sName = $('#classroomSessionFilter #studentName').val();
			var cName = $('#classroomSessionFilter #subjectIds').val();
			var stndard = $('#classroomSessionFilter #standardId').val();
			if(stndard=='' || stndard==0){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Grade field is required");
				return false;
			}
			if(sName==undefined  || sName==null || sName==0 || sName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Student Name required");
				return false;
			}
			if(cName==undefined || cName==null ||  cName==0 || cName==''){
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, "Course Name required");
				return false;
			}
		}
		
		if(duration==undefined || duration==null || duration==0 || duration==''){
			$(".meetingSlotAdd").prop("disabled", false);
			showMessageTheme2(0, "Duration field is required");
			return false;
		}
	}
	if(mDate==undefined || mDate==null || mDate==0 || mDate==''){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Meeting Date field is required");
		return false;
	}
	if(sTimeHours==undefined || sTimeHours==null || sTimeHours==''){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Start Time field is required");
		return false;
	}
	if(sTimeMins==undefined || sTimeMins==null || sTimeMins=='' ){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, "Start Time field is required");
		return false;
	}
	// Elementary two-subject class: checked again here, in case the Second Course was cleared after Validate
	var secondSubjectMessage = typeof secondSubjectRequiredMessage === 'function' ? secondSubjectRequiredMessage(formId) : '';
	if(secondSubjectMessage){
		$(".meetingSlotAdd").prop("disabled", false);
		showMessageTheme2(0, secondSubjectMessage);
		return false;
	}
	$(".meetingSlotAdd").prop("disabled", true);
	hideMessage('');
	customLoader(true);
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLFor('dashboard','meetingslots-new-submit-by-teacher'),
		data : JSON.stringify(getRequestForSubmitMeetingForStudentSessionSlotsNew(formId, moduleId,controllType, meetingType)),
		dataType : 'json',
		success : function(data) {
			$("#booksclassOutsideAvailabilityConfirmationModal").modal("hide");
			if (data['status'] == '0' || data['status'] == '2') {
				customLoader(false);
				$(".meetingSlotAdd").prop("disabled", false);
				showMessageTheme2(0, data['message']);
			} else {
				customLoader(false);
				$(".meetingSlotAdd").prop("disabled", false);
				if(data['message']=='MEETING SAVED SUCCESSFULLY'){
					showMessageTheme2(1, data['message']);
				}else{
					showMessageTheme2(0, data['message']);
				}
				if(controllType=='ADD'){
					$('#'+formId)[0].reset();
					$("#standardId").val('');
					$("#startTimeHours").val('');
					$("#startTimeMins").val('');
					$('#studentName').empty().trigger("change");
					$('#subjectIds').find('option').remove();
					$('#studentId').val('');
					meetingDataByType('STUDENT_DOUBT_SESSION');
					if(formId=='recurringClass' && typeof refreshRecurringSecondSubjectField === 'function'){
						// Elementary two-subject class: hide the admin page's second subject again with the rest of the reset form
						refreshRecurringSecondSubjectField(formId);
					}
					$("#recurringClassShowModel").modal('hide');
					// The student of an exam joins like any other class, so there is no link to pass on.
					if(meetingType=="CUSTOM" && bookingKind != 'SEGMENT_EXAM'){
						$("#meetingLinkInput").val(data.extra);
						if(!$("#copyMeetingLinkModal").hasClass("show")){
							$(".meeting-link-copy-btn").html('Copy Link<i class="fa fa-copy ml-2"></i>');
							$(".meeting-link-copy-btn").removeClass("btn-success");
							$(".meeting-link-copy-btn").addClass("btn-primary");
						}
						$("#copyMeetingLinkModal").modal("show");
					}
					generateTinyUrls();
					$("#customTitleDiv").hide();
				}
				$(".classRecodsTumbs").hide();
			}
			customLoader(false);
			$("#modalMessage, #recurringClassShowModelValidation").modal("hide");
			return false;
		}
	});
	$(".meetingSlotAdd").prop("disabled", false);
}

function showHideMeetingCreationForm(data, moduleId){
	$('#classroomSessionFilter #standardId').val('');
	$('#classroomSessionFilter #batchId').html('<option value="0" selected>Select</option>');
	$('#classroomSessionFilter #batchIdDiv').toggle(data=="PTM");
	// drop the old student/course options too: the list differs by type (PTM adds batch students) and reloads on grade pick
	$('#classroomSessionFilter #studentName').html('');
	$('#classroomSessionFilter #subjectIds').html('');
	$('#classroomSessionFilter #meetingSubject').val('');
	$('#classroomSessionFilter #duration').val('50');
	$("#studentName").val(null).trigger('change');
	$("#meetingDate").datepicker('update','');
	$("#startTimeHours").val('');
	$("#startTimeMins").val('');
	$("#customTitle").val('');
	if(data=="ODM" || data=="PTM" || data=="CUSTOM" || data=="DEMO_TRANSLATION"){
		$('#showMeetingModalDiv').show()
		$('#manageSessionContentDiv').hide();
		$(".countryTimezoneWrapper, .meetingDateWrapper, .startTimeHoursWrapper, .durationWrapper").show();
		$(".hide-on-odm").hide();
		if(data=="PTM" || data=="DEMO_TRANSLATION"){
			$('#classroomSessionFilter #courseNameDiv').hide();
		}else{
			$('#classroomSessionFilter #courseNameDiv').show();
		}
		if(data=="DEMO_TRANSLATION"){
			$('#classroomSessionFilter #duration').val('30');
		}
		applyPtmDateAndDuration(data=="PTM");
		if(data=="CUSTOM"){
			$('#classroomSessionFilter #customTitleDiv').show();
		}else{
			$('#classroomSessionFilter #customTitleDiv').hide();
		}
	}else{
		applyPtmDateAndDuration(false);
		$('#classroomSessionFilter #customTitleDiv').hide();
		$('#manageSessionContentDiv').show();
		$('#showMeetingModalDiv').hide();
		$(".countryTimezoneWrapper, .meetingDateWrapper, .startTimeHoursWrapper, .durationWrapper").hide();
		customLoader(true);
		var data={};
		data['moduleId']=147;
		data['callFrom']='classroomSessionFilter';
		data['userId']=USER_ID;
		$(".hide-on-odm").show();
		$("#timeSlotSession").hide();
		
		customLoader(false);
	}

	refreshSecondSubjectField('classroomSessionFilter');
	refreshScheduleCustomFields('classroomSessionFilter');
}
function getScheduleCustomField(columnClass, label, fieldHtml, wrapperAttr){
	wrapperAttr = wrapperAttr == undefined ? '' : wrapperAttr;
	return '<div class="'+columnClass+'" '+wrapperAttr+'>'
		+'<div class="custom-field">'
			+fieldHtml
			+'<label>'+label+'</label>'
		+'</div>'
	+'</div>';
}

function getScheduleTextInput(name, id, value, extraAttr){
	value = value == undefined ? '' : value;
	extraAttr = extraAttr == undefined ? '' : extraAttr;
	return '<input type="text" name="'+name+'" id="'+id+'" class="form-control" value="'+value+'" placeholder=" " '+extraAttr+'>';
}

function getScheduleInput(type, name, id, value, extraAttr){
	type = type == undefined ? 'text' : type;
	value = value == undefined ? '' : value;
	extraAttr = extraAttr == undefined ? '' : extraAttr;
	return '<input type="'+type+'" name="'+name+'" id="'+id+'" class="form-control" value="'+value+'" placeholder=" " '+extraAttr+'>';
}

function getScheduleSelect(name, id, options, extraAttr){
	extraAttr = extraAttr == undefined ? '' : extraAttr;
	return '<select name="'+name+'" id="'+id+'" class="form-control" '+extraAttr+'>'
		+options
	+'</select>';
}

function refreshScheduleCustomFields(formId){
	if(typeof refreshCustomFieldState == 'function'){
		setTimeout(function(){
			refreshCustomFieldState($('#'+formId));
		}, 0);
	}
}

function initScheduleClassSelect2(){
	// These fields are plain inputs now, so no Select2 setup is needed here.
}

function getScheduleSessionFilter(roleAndModule, schoolId, userId, role){
	var html=
	'<div class="filter-wrapper custom-field-scope">'
		// +'<div class="full">'
		// +'<button class="btn btn-sm btn-primary float-right show-filter" onClick="toggleFilter(\'classroomSessionFilter\')"><i class="fa fa-filter"></i>&nbsp;Filter</button>'
		// +'</div>'
		+'<form name="classroomSessionFilter" id="classroomSessionFilter" action="javascript:void(0)">'
			+'<div class="filter-fields d-flex flex-wrap">';
				html+='<input type="hidden" name="userId" id="userId" class="form-control" value="'+userId+'">';
				html+='<input type="hidden" name="meetingSubject" id="meetingSubject" class="form-control" value="">';
				html+='<input type="hidden" id="userId" name="userId" value="${userId}" />';
				html+='<input type="hidden" id="schoolId" name="schoolId" value="${schoolId}" />';
				html+='<input type="hidden" id="recurringId" name="recurringId" value="" />';
				html+='<input type="hidden" id="studentId" name="studentId" value="" />';
				html+='<input type="hidden" id="studentTimezoneId" name="studentTimezoneId" value="" />';
				html+='<input type="hidden" id="gradeName" name="gradeName" value="" />';
				html+='<input type="hidden" id="controlType" name="controlType" value="${controlType}" />';
				if(role!='TEACHER'){
					html+=getScheduleCustomField(
						'col-lg-3 col-md-4 col-sm-3 col-12',
						'Select Learning Program',
						getScheduleSelect('enrollmentType', 'enrollmentType', getLearningProgramContent(schoolId))
					);
				}
				if(role=='TEACHER'){
					html+=getScheduleCustomField(
						'col-lg-3 col-md-4 col-sm-3 col-12 d-none',
						'Create Class For',
						getScheduleSelect('meetingType', 'meetingType', '<option value="STUDENT_DOUBT_SESSION" selected disabled>Student</option>', 'onchange=" meetingDataByType(this.value)" disabled')
					);
				}
						
				html+=getScheduleCustomField(
					'col-lg-3 col-md-4 col-sm-6 col-12',
					'Type of Class',
					getScheduleSelect('meetingFor', 'meetingFor', '<option value="ODM" selected>One Day Class</option><option value="RM">Recurring Class</option><option value="PTM">Book a PTM</option><option value="CUSTOM">Create Custom Class</option>' + (role=='TEACHER' ? '' : '<option value="DEMO_TRANSLATION">Book a Demo/Translation Class</option>'), 'onchange="showHideMeetingCreationForm(this.value, '+roleAndModule.moduleId+')"'),
					'id="meetingTypeDiv"'
				);
				html+=getScheduleCustomField(
					'col-lg-3 col-md-4 col-sm-3 col-12',
					'Class Title',
					getScheduleTextInput('customTitle', 'customTitle', '', 'maxlength="100" onkeydown="return M.isEmail(event);"'),
					'id="customTitleDiv" style="display:none;"'
				);
				html+='<div class="col-lg-3 col-md-4 col-sm-3 col-12" id="standardIdDiv">'
					+'<div class="custom-field">'
						+getScheduleSelect('standardId', 'standardId', '<option value="" selected disabled hidden></option>'+getStandardContent(schoolId,false,false), 'onchange="return getTeacherAssignedStudent(this.value,'+userId+');" style="color:#000 !important;padding-left:16px !important;line-height:18px !important;"')
					+'</div>'
				+'</div>';
				if(role=='TEACHER'){
					// Batch filter (PTM only): Select (0) = one-to-one + batch students of the grade; a batch = only that batch's students
					html+=getScheduleCustomField(
						'col-lg-3 col-md-4 col-sm-3 col-12',
						'Batch',
						getScheduleSelect('batchId', 'batchId', '<option value="0" selected>Select</option>', 'onchange="return getTeacherAssignedStudent($(\'#classroomSessionFilter #standardId\').val(),'+userId+', this.value);"'),
						'id="batchIdDiv" style="display:none;"'
					);
				}
					
					if(role!='TEACHER'){
						html+=getScheduleCustomField(
							'col-lg-3 col-md-4 col-sm-3 col-12',
							'Select LMS Platform',
							getScheduleSelect('courseProviderId', 'courseProviderId', getLmsPlatformContent(schoolId))
						);
					}
						if(role!='TEACHER'){
							html+=getScheduleCustomField(
								'col-lg-3 col-md-4 col-sm-6 col-12',
								'Student ID',
								getScheduleTextInput('studentIdSearch', 'studentIdSearch', '', 'maxlength="100"')
							);
							if(typeof isEmailSearchFilterAllowed === 'function' && isEmailSearchFilterAllowed()){
								html+=getScheduleCustomField(
									'col-lg-3 col-md-4 col-sm-6 col-12',
									'Email ID',
									getScheduleTextInput('studentEmailSearch', 'studentEmailSearch', '', 'maxlength="100"')
								);
							}
						}
					html+=getScheduleCustomField(
						'col-lg-3 col-md-4 col-sm-6 col-12',
						'Student Name',
						role=='TEACHER'
							? getScheduleSelect('studentName', 'studentName', '', 'onchange="return callCoursesAssignedToteacher(this.value,'+userId+')" style="height:23px !important;line-height:23px !important;"')
							: getScheduleTextInput('studentName', 'studentName', '', 'maxlength="100" onkeydown="return M.isChars(event);" style="height:23px !important;line-height:23px !important;"'),
						'id="studentNameDiv"'
					);
					html+=getScheduleCustomField(
						'col-lg-3 col-md-4 col-sm-6 col-12',
						'Course Name',
						role=='TEACHER'
							? getScheduleSelect('subjectIds', 'subjectIds', '', 'onchange="getMeetingTitle()"')
							: getScheduleTextInput('subjectIds', 'subjectIds', '', 'maxlength="40" onkeydown="return M.isChars(event);"'),
						'id="courseNameDiv"'
					);
					if(role=='TEACHER'){
						// Elementary only, when SETTINGS ELEMENTARY_TWO_SUBJECT_CLASS is Y (see refreshSecondSubjectField)
						html+=getScheduleCustomField(
							'col-lg-3 col-md-4 col-sm-6 col-12',
							'Second Course',
							getScheduleSelect('secondSubjectId', 'secondSubjectId', '<option value="">Select</option>', 'onchange="setScheduleMeetingTitle()"'),
							'id="secondSubjectDiv" style="display:none;"'
						);
						html+='<div class="col-12" id="teacherFormBalanceTiles"></div>';
					}
					if(role!='TEACHER'){
						html+=getScheduleCustomField(
							'col-lg-3 col-md-4 col-sm-6 col-12',
							'Meeting Title',
							getScheduleTextInput('meetingSubject', 'meetingSubject', '', 'maxlength="200" disabled'),
							'id="meetingSubjectDiv"'
						);
					}
					html+=getScheduleCustomField(
						'col-lg-2 col-md-4 col-sm-6 col-12 meetingDateWrapper',
						'Meeting Date',
						getScheduleTextInput('meetingDate', 'meetingDate', '', 'onchange="createClassButtonHide()" readonly onkeydown="return false"')
					);
					html+='<div class="col-lg-2 col-md-4 col-sm-6 col-12 startTimeHoursWrapper">'
							+'<div class="d-flex align-items-center w-100">'
								+'<div class="custom-field flex-grow-1 mb-0">'
								+getScheduleSelect('startTimeHours', 'startTimeHours', '<option value="" disabled selected style="color:#000 !important;">HH</option>'+getHoursAndMins(23,1), 'onchange="createClassButtonHide()" style="color:#000 !important;-webkit-text-fill-color:#000 !important;opacity:1;"')
								+'<label>HH</label>'
							+'</div>'
							+'<span class="d-inline-block mx-1">:</span>'
							+'<div class="custom-field flex-grow-1 mb-0">'
								+getScheduleSelect('startTimeMins', 'startTimeMins', '<option value="" disabled selected style="color:#000 !important;">MM</option>'+getHoursAndMins(55,5), 'onchange="createClassButtonHide()" style="color:#000 !important;-webkit-text-fill-color:#000 !important;opacity:1;"')
								+'<label>MM</label>'
							+'</div>'
						+'</div>'
					+'</div>';
							html+=getRecurringClassContent(roleAndModule.moduleId);
					html+=getScheduleCustomField(
						'col-lg-2 col-md-4 col-sm-6 col-12 durationWrapper',
						'Duration (mins)',
						getScheduleTextInput('duration', 'duration', '50', 'disabled')
					);
					html+='<div class="col-md-12 col-sm-12 col-12 mt-2 text-right" id="showMeetingModalDiv">'
							+'<button class="btn btn-primary mr-1 validationBtn" onclick="return meetingSlotModalForValidateScheduleClass(\'classroomSessionFilter\','+roleAndModule.moduleId+');">Validate Class</button>'
							+'<button class="btn btn-danger" type="button" onclick="resetRecurring(\'classroomSessionFilter\','+roleAndModule.moduleId+')"><i class="fa fa-undo"></i>&nbsp;Reset</button>'
						+'</div>'
						+(USER_ROLE == 'TEACHER' ? '<div class="col-12 mt-3">'+teacherBookingRulesCard()+'</div>' : '')
			+'</div>'
		+'</form>'
	+'</div>'
	initScheduleClassSelect2();
	refreshScheduleCustomFields('classroomSessionFilter');
	return html;
}



function getRecurringClassContent(moduleId){
			var html = 	
				getScheduleCustomField(
					'col-md-3 col-sm-6 col-12',
					'TimeZone (Teacher)',
					getScheduleSelect('countryTimezoneFromId', 'countryTimezoneFromId', ''),
					'style="display: none;"'
				)
				+getScheduleCustomField(
					'col-md-2 col-sm-6 col-12 hide-on-odm',
					'Classroom Duration',
					getScheduleSelect('classDuration', 'classDuration', '<option value="50" selected>50</option>', 'onchange="createClassButtonHide()"'),
					'style="display: none;"'
				)
				// Buffer Time stays in the form with its only value, 10 (the RM slot split and the
				// "Please select buffer Time" checks read it), but the box is never shown: d-none and
				// no hide-on-odm, so switching to RM does not bring it back. All students, all grades.
				+getScheduleCustomField(
					'col-md-2 col-sm-6 col-12 d-none bufferTimeWrapper',
					'Buffer Time',
					getScheduleSelect('bufferTime', 'bufferTime', '<option value="10" selected>10</option>'),
					'style="display: none;"'
				)
				+getScheduleCustomField(
					'col-md-2 col-sm-6 col-12 hide-on-odm',
					'Start From Time',
					getScheduleSelect('startFromTime', 'startFromTime', '<option value="00">00</option><option value="15">15</option><option value="30">30</option><option value="45">45</option>', 'multiple="multiple"'),
					'style="display: none;"'
				)
				+'<div class="col-md-4 col-sm-6 col-12 hide-on-odm" style="display: none;">'
					+'<div class="d-flex align-items-center">'
							+'<span class="custom-field mb-0" style="padding:0 5px">'
								+'<input type="text" class="teachStartDate form-control" name="classStartDate" placeholder=" " id="classStartDate" value="" autocomplete="off" readonly onkeydown="return false" />'
								+'<label>Start Date</label>'
							+'</span>'
							+'<span class="custom-field mb-0" style="padding:0 5px">'
								+'<input type="text" class="teachEndDate form-control " name="classEndDate" placeholder=" " id="classEndDate" value="" autocomplete="off" readonly onkeydown="return false" />'
								+'<label>End Date</label>'
							+'</span>'
							+'<a href="javascript:void(0);" class="btn btn-sm bg-primary text-white" onclick="getSplitTime(\'classroomSessionFilter\');"> <i class="pe-7s-refresh-2"></i></a>  '
					+'</div>'
				+'</div>'
				+'<div class="row hide-on-odm col-12 row" id="timeSlotSession" style="display:none"></div>'
				+'<div class="col-md-12 text-right hide-on-odm" style="display: none;">'
					+'<button class="btn btn-primary mr-1" type="button" onclick="callRecurringShow(\'classroomSessionFilter\')">Check Class Availability</button>'
					+'<button class="btn btn-success proceedRecurringClassbtn mr-1" type="submit" onclick="booksclassOutsideAvailabilityConfirmationModal(\'hide-on-odm\',\'classroomSessionFilter\','+moduleId+');" style="display: none;"> <i class="fa fa-check"></i> Save</button>'
					+'<button class="btn btn-danger" type="button" onclick="resetRecurring(\'classroomSessionFilter\','+moduleId+')">Reset</button>'
				+'</div>'
			return html;
}

function booksclassOutsideAvailabilityConfirmationModalContent(){
	var html =
		'<div class="modal fade fade-scale" id="booksclassOutsideAvailabilityConfirmationModal" tabindex="-1">'
			+'<div class="modal-dialog modal-lg modal-dialog-centered box-shadow-none" role="document" style="max-width:600px;">'
				+'<div class="modal-content border-primary" style="border-top: 10px solid;">'
					+'<div class="modal-body">'
						+'<div class="text-center text-warning mb-2"></div>'
						+'<div class="full my-2">'
							+' <p class="text-center mb-1 font-weight-semi-bold text-primary">The class for <span id="studentBatchName"></span> will be scheduled<span id="meetingDateTime"></span>. If this class is outside your current availability, it will be added to your availability. Do you wish to proceed?</p>'
						+'</div>'
					+'</div>'
					+'<div class="modal-footer justify-content-between">'
						+' <button type="button" class="btn btn-outline-danger" data-dismiss="modal">Cancel</button>'
						+'<button type="button" class="btn btn-outline-success" id="confirmationBookClassBtn" data-Url="" onclick="">Confirm</button>'
					+' </div>'
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}

// function getScheduleSessionContent(title, roleAndModule, schoolId, userId, role){
// 	var html=
// 		'<div class="row">'
// 			+'<div class="col-md-12 col-lg-12 col-sm-12">'
// 				+'<div class="card">'
// 					+'<div class="card-header card-header-primary">'
// 						+'<h4 class="card-title">'+title+'</h4>'
// 					+'</div>'
// 					+'<div class="card-body">'
// 						+'<div class="row">'
// 							+'<div class="col-lg-12 col-md-12 col-sm-12 col-12">'
// 							+getScheduleSessionFilter(roleAndModule,schoolId,userId,role)
// 							+'</div>'
// 						+'</div>'
// 						// +'<br>'
// 						// +'<div class="col-md-12">'
// 						// 	+'<div class="row">'
// 						// 		+'<div style="width:100%;">'
// 						// 			+'<div class="tab-content clearfix">'
// 						// 				+'<div class="row">'
// 						// 					+'<div id="manageSessionContentDiv" style="width:100%;display:inline-block">'
// 						// 					+'</div>'
// 						// 				+'</div>'
// 						// 			+'</div>'
// 						// 		+'</div>'
// 						// 	+'</div>'
// 						// +'</div>'
// 					+'</div>'
// 				+'</div>'
// 			+'</div>'
// 		+'</div>';
// 	return html;
// }

function getScheduleSessionContentTeacher(title, roleAndModule, schoolId, userId, role){
	var html=
		//'<style>.sticky-header{z-index:9}</style>'
		'<div class="app-page-title mb-3 py-2">'
			+'<div class="page-title-wrapper">'
				+'<div class="page-title-heading">'
				+'<div class="page-title-icon">'
					+'<img src="'+PATH_FOLDER_IMAGE2+'/Icon/sidebar/Book_a_Class.webp" '
					+'style="width:40px; height:40px; object-fit:contain;">'
			    +'</div>'
					+'<div>'+title+'</div>'
				+'</div>'
			+'</div>'
		+'</div>'
		+'<div class="main-card mb-3 card">'
			+'<div class="card-body">'
				+getScheduleSessionFilter(roleAndModule,schoolId,userId,role)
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
		+'</div>'
		+validateOneDayMeetingByTeacherModal(roleAndModule.moduleId)
		+copyMeetingLink()
		+booksclassOutsideAvailabilityConfirmationModalContent(roleAndModule.moduleId);
	return html;
}


function getUpdateMeetingResultModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="updateMeetingResultModal">'
		+'<div class="modal-dialog modal-md">'
			+'<form name="updateMeetingResultForm" id="updateMeetingResultForm">'
				+'<div class="modal-content" style="border: none; border-radius: 1px">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<input type="hidden" class="form-control" id="meetingCurStatus" name="meetingCurStatus" value="">'
					+'<div class="modal-header py-2 bg-primary text-white">'
						+'<h5 class="modal-title" id="myLargeModalLabel">Update Class Status</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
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
							html+='<button type="button" class="send btn btn-primary  text-left meetingSaveResult" onClick="updateClassroomSession(\''+roleAndModule.moduleId+'\',\''+role+'\', \'updateMeetingResultForm\');"><i class="fa fa-envelope-o"></i> Save</button>';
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
					+'<div class="modal-header py-2 bg-primary text-center">'
						+'<h5 class="modal-title" id="myLargeModalLabel">Class Link</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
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
				+'<div class="modal-content" style="border: none; border-radius: 1px">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<div class="modal-header py-2 bg-primary text-center">'
						+'<h5 class="modal-title" id="myLargeModalLabel">Send Mail</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
					+'</div>'
					+'<div style="text-align:center;">'
						+'<p>Are you sure you want to send this mail?</p>'
					+'</div>'
					+'<div class="modal-footer">';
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

function getPublicRecordModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="publishRecordModal">'
		+'<div class="modal-dialog modal-md">'
			+'<form name="publishRecordForm" id="publishRecordForm">'
				+'<div class="modal-content" style="border: none; border-radius: 1px">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<input type="hidden" class="form-control" id="meetingStrId" name="meetingStrId" value="">'
					+'<div class="modal-header py-2 bg-primary text-center">'
						+'<h5 class="modal-title" id="myLargeModalLabel"><span id="publishHeadId"></span> Recording</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
					+'</div>'
					+'<div style="text-align:center;">'
						+'<p>Are you sure you want to <span id="publishId"></span> Recording?</p>'
					+'</div>'
					+'<div class="modal-footer">';
						if(roleAndModule.added=='Y'){
							html+='<button type="button" class="send btn btn-primary  text-left publishRecord" onClick="publishClassroomSession(\''+roleAndModule.moduleId+'\',\''+role+'\');"><i class="fa fa-envelope-o"></i> Yes</button>';
						}
						html+='<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">No</button>'
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>'
	+'</div>';
	return html;
}

function getRevokeModal(roleAndModule, role){
	var html=
	'<div class="modal fade bs-example-modal-lg" tabindex="-1" role="dialog" id="revokeModal">'
		+'<div class="modal-dialog modal-md">'
			+'<form name="revokeForm" id="revokeForm">'
				+'<div class="modal-content" style="border: none; border-radius: 1px">'
					+'<input type="hidden" class="form-control" id="userId" name="userId" value="">'
					+'<input type="hidden" class="form-control" id="meetingId" name="meetingId" value="">'
					+'<input type="hidden" class="form-control" id="meetingStrId" name="meetingStrId" value="">'
					+'<div class="modal-header py-2 bg-primary text-center">'
						+'<h5 class="modal-title" id="myLargeModalLabel"><span id="publishHeadId"></span> Revoke</h5>'
						+'<button type="button" class="close text-white" data-dismiss="modal" aria-hidden="true">&times;</button>'
					+'</div>'
					+'<div style="text-align:center;">'
						+'<p>Are you sure you want to Revoke?</p>'
					+'</div>'
					+'<div class="modal-footer">';
						if(roleAndModule.added=='Y'){
							html+='<button type="button" class="send btn btn-primary  text-left meetingRevoke" onClick="revokeClassroomSession(\''+roleAndModule.moduleId+'\',\''+role+'\');"><i class="fa fa-envelope-o"></i> Yes</button>';
						}
						html+='<button type="button" class="btn btn-danger  waves-effect text-right" data-dismiss="modal">No</button>'
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>'
	+'</div>';
	return html;
}
function validateOneDayMeetingByTeacherModal(moduleId){
	var html = 
			'<div class="modal fade" id="recurringClassShowModel"  role="dialog" aria-labelledby="recurringClassShowModelLabel">'
				+'<div class="modal-dialog modal-xl" role="document">'
					+'<div class="modal-content">'
						+'<div class="modal-header py-2 bg-primary">'
							+'<h5 class="modal-title text-white" id="recurringClassShowModelLabel">Validate Class</h5>'
							+'<button type="button" class="close remove-backdrop" data-dismiss="modal" aria-label="Close">'
								+'<span aria-hidden="true" class="text-white">&times;</span>'
							+'</button>'
						+'</div>'
						+'<div class="modal-body">'
							+'<div class="col-12" id="teacherAvailabilityWarningTitle"></div>'
							+'<div class="col-12 p-0" id="teacherBookingTiles"></div>'
							+'<div class="col-lg-12 col-md-12 col-sm-12 col-12 p-0">'
								+'<div class="full tb-scroll" style="max-height:55vh;overflow:auto;">'
									+'<table class="table table-bordered nowrap" >'
										+'<thead>'
											+'<tr>'
												+'<th class="" style="text-align: center; font-weight: bold">S.No</th>'
												+'<th class="" style="font-weight: bold">Student Name | Teacher Name | Course Name</th>'
												+'<th class="" style="font-weight: bold">Class Timings</th>'
												+'<th class="" style="font-weight: bold">Slot Available</th>'
												+'<th class="" style="font-weight: bold">Reason for Availability</th>'
												+'<th class="" style="font-weight: bold">Student Class Count Status</th>'
												+'<th class="" style="font-weight: bold">Booking Status</th>'
												+'<th class="" style="font-weight: bold">Draws from</th>'
											+'</tr>'
										+'</thead>'
										+'<tbody id="trRecurring"></tbody>'
									+'</table>'
								+'</div>'
								+'<div class="full" id="teacherBookingFooter"></div>'
								+'<div class="full">'
									+'<button class="btn btn-sm btn-primary float-right ml-2" id="teacherNotifyAdminBtn" style="display:none" disabled onclick="teacherNotifyAdmin();"><i class="fa fa-paper-plane"></i>&nbsp;Notify admin</button>'
									+'<p class="font-weight-bold validator-message">A class has already been scheduled for this time. Please either reschedule the existing class through "Class Status" or choose a different time.</p>'
									+'<button class="btn btn-sm btn-success meetingSlotAdd float-right" style="display:none" onclick="booksclassOutsideAvailabilityConfirmationModal(\'\',\'classroomSessionFilter\','+moduleId+');"><i class="fa fa-check"></i>&nbsp;<span>Save</span></button>'
									+'<button class="btn btn-sm btn-success proceedRecurringClassbtn float-right" style="display:none" onclick="booksclassOutsideAvailabilityConfirmationModal(\'hide-on-odm\',\'classroomSessionFilter\','+moduleId+');"><i class="fa fa-check"></i>&nbsp;<span>Save</span></button>'
								+'</div>'
							+'</div>'
						+'</div>'
					+'</div>'
				+'</div>'
			+'</div>';
		return html;
		
}


function copyMeetingLink(){
	var html = 
			'<div class="modal fade" id="copyMeetingLinkModal"  role="dialog">'
				+'<div class="modal-dialog modal-sm box-shadow-none modal-dialog-centered" role="document">'
					+'<div class="modal-content">'
						+'<div class="modal-header py-2 bg-primary">'
							+'<h5 class="modal-title text-white" id="recurringClassShowModelLabel">Copy Meeting Link</h5>'
							+'<button type="button" class="close remove-backdrop" data-dismiss="modal" aria-label="Close">'
								+'<span aria-hidden="true" class="text-white">&times;</span>'
							+'</button>'
						+'</div>'
						+'<div class="modal-body">'
							+'<div class="col-lg-12 col-md-12 col-sm-12 col-12 p-0 text-center position-relative">'
								+'<input class="tinyUrl" type="text" value="" id="meetingLinkInput" class="position-absolute" style="top:0;left:0;opacity:0;"/>'
								+'<div class="full text-center my-4">'
								+'<a href="javascript:void(0)" class="btn btn-primary meeting-link-copy-btn" onclick="copyToClipboard(\'meetingLinkInput\',this, true)">Copy Link<i class="fa fa-copy ml-2"></i></a>'			
								+'</div>'
							+'</div>'
						+'</div>'
					+'</div>'
				+'</div>'
			+'</div>';
		return html;
}

function createClassButtonHide(){
	console.log('hide');
	$(".meetingSlotAdd").hide();
}

function lockPtmDuration() {
	if ($('#classroomSessionFilter #meetingFor').val() == 'PTM') {
		var d = $('#classroomSessionFilter #duration');
		if (d.val() != '15') {
			d.val('15');
		}
		d.prop('disabled', true);
	}
}

$(document).on('change input', '#classroomSessionFilter select, #classroomSessionFilter input', lockPtmDuration);
$(document).ajaxComplete(function () {
	setTimeout(lockPtmDuration, 0);
});

var PTM_ONLY_SATURDAY = false;

// Styling for the eligible (selectable) calendar days. Injected once so the
// green highlight ships with this behaviour instead of depending on a CSS build.
(function injectPtmDatepickerStyles() {
	if (document.getElementById('ptmEligibleDatepickerStyles')) {
		return;
	}
	var css =
		// Eligible AND bookable Saturday — vivid green pill.
		'.datepicker td.day.ptm-eligible:not(.disabled){background:#e6f7ec !important;color:#1e7e34 !important;font-weight:600;border-radius:6px;}'
		+ '.datepicker td.day.ptm-eligible:not(.disabled):hover{background:#28a745 !important;color:#fff !important;}'
		+ '.datepicker td.day.ptm-eligible:not(.disabled).active,.datepicker td.day.ptm-eligible:not(.disabled).active:hover,.datepicker td.day.ptm-eligible:not(.disabled).active.focused{background:#1e7e34 !important;color:#fff !important;}'
		// Eligible but not bookable (holiday or past date) — muted green so it reads as blocked; the holiday marker stays visible on top.
		+ '.datepicker td.day.ptm-eligible.disabled,.datepicker td.day.ptm-eligible.disabled:hover{background:#eef7f0 !important;color:#a9ccb5 !important;font-weight:400 !important;border-radius:6px;}';
	var style = document.createElement('style');
	style.id = 'ptmEligibleDatepickerStyles';
	style.type = 'text/css';
	style.appendChild(document.createTextNode(css));
	(document.head || document.getElementsByTagName('head')[0]).appendChild(style);
})();

// Decides, per calendar day, whether it is selectable and how it is marked.
// During PTM only Saturdays are eligible and are highlighted green via the
// `ptm-eligible` class. Returning undefined restores normal (non-PTM) behaviour.
function ptmBeforeShowDay(date) {
	if (!PTM_ONLY_SATURDAY) {
		return;
	}
	if (date.getDay() === 6) {
		// Mark Saturdays eligible (green) but do NOT force-enable them: this way a
		// holiday or past Saturday stays disabled (shown muted green) through the
		// datepicker's own datesDisabled / startDate handling, instead of becoming
		// clickable because beforeShowDay overrode it.
		return { classes: 'ptm-eligible' };
	}
	return { enabled: false };
}

function getMeetingDatePicker() {
	var picker = $('#classroomSessionFilter #meetingDate');
	if (!picker.length) {
		picker = $('#meetingDate');
	}
	return picker;
}

// (Re)initialises the meeting-date picker so bootstrap-datepicker renders the
// eligible-day highlighting and disabling itself through beforeShowDay. This
// replaces the old MutationObserver that re-disabled cells after every render,
// which fought the prev/next month navigation and never highlighted anything.
// The bundled bootstrap-datepicker only treats a click as a month change when
// the clicked cell's className is EXACTLY "prev"/"next" (a full-string switch).
// On this page the arrow cell carries an extra class / nested icon, so that
// match fails and the arrows do nothing (day cells use looser matching, so they
// keep working). We drive the navigation ourselves in the capture phase, which
// works no matter what extra markup sits on the arrow.
function bindRobustMonthNav(picker) {
	var dp = picker.data('datepicker');
	if (!dp || !dp.picker || !dp.picker.length) {
		return;
	}
	var pickerEl = dp.picker[0];
	if (pickerEl.__ptmNavBound) {
		return;
	}
	pickerEl.__ptmNavBound = true;
	// navStep per view: days=1 month, months=1 year, years=10 yrs, decades=100.
	var NAV_STEP = [1, 1, 10, 100];
	pickerEl.addEventListener('click', function (e) {
		var cell = e.target.closest ? e.target.closest('.prev, .next') : null;
		if (!cell || !pickerEl.contains(cell)) {
			return;
		}
		e.preventDefault();
		e.stopPropagation();
		e.stopImmediatePropagation();
		var dir = cell.classList.contains('prev') ? -1 : 1;
		var step = (NAV_STEP[dp.viewMode] || 1) * dir;
		if (dp.viewMode === 0) {
			dp.viewDate = dp.moveMonth(dp.viewDate, step);
		} else {
			dp.viewDate = dp.moveYear(dp.viewDate, step);
		}
		dp.fill();
	}, true);
}

function reinitMeetingDatePicker() {
	var picker = getMeetingDatePicker();
	if (!picker.length) {
		return;
	}
	var current = picker.val();
	if (picker.data('datepicker')) {
		picker.datepicker('destroy');
	}
	picker.datepicker({
		autoclose: true,
		format: 'M dd, yyyy',
		beforeShowDay: ptmBeforeShowDay
	});
	if (current) {
		picker.datepicker('update', current);
	}
	bindRobustMonthNav(picker);
}

// Attach the robust prev/next handler to EVERY #meetingDate picker the moment it
// opens — this covers the recurring-class form and the very first open (before
// any PTM reinit runs), where the bundled arrow handler is otherwise dead here.
// bindRobustMonthNav is idempotent per picker element, so this never double-binds.
$(document).on('show', '#meetingDate', function () {
	bindRobustMonthNav($(this));
});

function applyPtmDateAndDuration(isPtm) {
	var duration = $('#classroomSessionFilter #duration');
	// Drives ptmBeforeShowDay (green highlight + non-Saturday disabling); without
	// this the flag stays false and no eligible-day styling is applied.
	PTM_ONLY_SATURDAY = isPtm;
	if (isPtm) {
		duration.val('15').prop('disabled', true);
	} else if (duration.prop('disabled')) {
		duration.prop('disabled', false);
		if (duration.val() == '15') {
			duration.val('50');
		}
	}
	if (!document.getElementById('ptmSaturdayStyle')) {
		$('<style id="ptmSaturdayStyle"></style>').text('body.ptm-saturday-only .datepicker-days td.day:not(:nth-child(7)){opacity:.3;pointer-events:none;cursor:not-allowed}').appendTo('head');
	}
	$('body').toggleClass('ptm-saturday-only', !!isPtm);
	var picker = getMeetingDatePicker();
	if (isPtm && picker.data('datepicker')) {
		var chosen = picker.datepicker('getDate');
		if (chosen && chosen.getDay() !== 6) {
			$('#classroomSessionFilter #meetingDate').val('');
		}
	}
	reinitMeetingDatePicker();
}


if (!window.__ptmDurationTimer) {
	window.__ptmDurationTimer = setInterval(lockPtmDuration, 300);
}
