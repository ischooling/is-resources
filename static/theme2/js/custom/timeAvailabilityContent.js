
var schoolSettingsLinks;
var meetingPhoneInputObserver = null;
// (async function() {
    
// })();

function sanitizeMeetingPhoneValue(phoneValue) {
	if (phoneValue == undefined || phoneValue == null) {
		return '';
	}
	return String(phoneValue).replace(/\D/g, '');
}

function applySanitizedMeetingPhoneValue(phoneInput, phoneValue) {
	var sanitizedPhoneValue = sanitizeMeetingPhoneValue(phoneValue);
	if (!phoneInput) {
		return sanitizedPhoneValue;
	}
	$(phoneInput).val(sanitizedPhoneValue);
	$(phoneInput).attr('value', sanitizedPhoneValue);
	return sanitizedPhoneValue;
}

function getPreferredTimeOptions() {
	var html = '<option value="">Start Time</option>';
	for (var hour = 0; hour < 24; hour++) {
		for (var minute = 0; minute < 60; minute += 30) {
			var currentHour = hour % 12 === 0 ? 12 : hour % 12;
			var currentMinute = minute.toString().padStart(2, '0');
			var meridiem = hour >= 12 ? 'PM' : 'AM';
			var valueTime = hour.toString().padStart(2, '0') + ':' + currentMinute;
			var displayTime = currentHour + ':' + currentMinute + ' ' + meridiem;
			html += '<option value="' + displayTime + '">' + displayTime + '</option>';
		}
	}
	return html;
}

function getPreferredTimeEndOptions() {
	return getPreferredTimeOptions().replace('Start Time', 'End Time');
}


async function renderCounselorCotent(data){
	schoolSettingsLinks = await getSchoolSettingsLinks(SCHOOL_ID);
	$("#timeAvailabilityUIContent").html(getCounselorCotent(data)+serverMessageContent());
	callLocationDetails('meetingBookSlotForm');
	$('.time-slot-radio').change(function() {
		$('.custom-btn').hide();
		$(this).siblings('.custom-btn').show();
	});

	$("#meetingPreCalMonth").unbind('click').bind("click", function(){
		var firstDatePreMonth=$("#meetingFirstDatePreMonth").val();
		getTimeZonesList("bookSlotForEventForm","countryTimezoneId","meetingZoneId",firstDatePreMonth)+' 00:00:00';
		getCalendarForMeeting("bookMeetingCalendar",""+firstDatePreMonth+"","Month", $("#meetingZoneId").val());
	});
	$("#meetingNextCalMonth").unbind('click').bind("click", function(){
		var firstDateNextMonth=$("#meetingFirstDateNextMonth").val();
		getTimeZonesList("bookSlotForEventForm","countryTimezoneId","meetingZoneId",firstDateNextMonth+' 00:00:00');
		getCalendarForMeeting("bookMeetingCalendar",""+firstDateNextMonth+"","Month", $("#meetingZoneId").val());
	});
	getTimeZonesList("bookSlotForEventForm","countryTimezoneId","meetingZoneId",changeDateFormat(new Date(),'yyyy-mm-dd hh:mm:ss'));
	
	$("#bookSlotForEventForm #countryTimezoneId").on('change', function(){
		$(".slot-wrapper").hide();
		$("#bookSlotForEventForm #meetingZoneId").val($(this).val());
		var selectDate=$("#meetingTodayDate").val();
		var timezone = $(this).val();
		var timezoneId = $(this).find(":selected").attr("custom_timezone_id");
		if($("#applicationStatus").val() == "Final Round of Interview"){
			getFinalSlotsToBook("bookMeetingCalendar", timezone, timezoneId)
		}else{
			getCalendarForMeeting("bookMeetingCalendar",""+selectDate+"","Month", timezone);
		}
		// if($("#meetingFor").val() == "Interview" || $("#meetingFor").val() == "Initial-Interview"){
		// 	selectDate = new Date()
		// 	getCalendarForMeeting("bookMeetingCalendar",""+selectDate+"","Week", ""+$(this).val()+"");
		// }else{
		// 	getCalendarForMeeting("bookMeetingCalendar",""+selectDate+"","Month", ""+$(this).val()+"");
		// }
	});
	$("#countryTimezoneId").select2({
		theme:"bootstrap4",
		placeholder:"Select Time Zone"
	})
	
	$("#meetingBookSlotForm #gradeId").select2({
		theme:"bootstrap4"
	});
	getAllCountryList('meetingBookSlotForm','countryId');
	$("#meetingBookSlotForm #countryId").select2({
		theme:"bootstrap4"
	});
	$("#meetingBookSlotForm #preferredStartTime").select2({
		theme:"bootstrap4",
		placeholder:"Start Time",
		width:"100%"
	});
	$("#meetingBookSlotForm #preferredEndTime").select2({
		theme:"bootstrap4",
		placeholder:"End Time",
		width:"100%"
	});
	$('.scrollbar-container').each(function () {
		const ps = new PerfectScrollbar($(this)[0], {
			wheelSpeed: 2,
			wheelPropagation: false,
			minScrollbarLength: 20
		});
	});
	$('#phoneNo').on('input', function(e) {
		inputNumberValidation(e)
	});
	$('#sendToPhone').val(sanitizeMeetingPhoneValue($('#sendToPhone').val()));

	// var phoneNumber = document.querySelector("#meetingBookSlotForm #phoneNo");
	// phoneNumber.addEventListener('countrychange', function(e) {
	// 	$('#meetingBookSlotForm  #pCountryCode').val(itiPhoneNumber.getSelectedCountryData().iso2);
	// 	$('#meetingBookSlotForm  #isdCode').val(itiPhoneNumber.getSelectedCountryData().dialCode);
	// });
	
	$('#meetingBookSlotForm  #pCountryCode').val((data.isdCodeIso || '').toLowerCase());
	$('#meetingBookSlotForm  #isdCode').val(data.isdCode);
	applySanitizedMeetingPhoneValue(document.querySelector("#meetingBookSlotForm #phoneNo"), $('#meetingBookSlotForm #phoneNo').val());
	
	initializeMeetingPhoneInput((data.isdCodeIso || '').toLowerCase());
	var windowWidth = $(window).width();
	if(windowWidth < 990 && $("#meetingBookSlotForm").css("display") == "none"){
		$(".meeting-details").addClass("order-2");
		$(".meeting-details").removeClass("order-0");
		$(".hide-div-according-to-condition").hide();
	}else{
		$(".meeting-details").removeClass("order-2");
		$(".meeting-details").addClass("order-0");
		$(".hide-div-according-to-condition").show();
	}
	$("#counselorLeadSource").select2({
		theme:"bootstrap4",
	})
	getLeadSourceList('meetingBookSlotForm','counselorLeadSource');
	// setTimeout(function() {
	// 	if($("#meetingBookSlotForm #location").val()!=undefined 
	// 		&& $("#meetingBookSlotForm #location").val()!=''){
	// 		var location = JSON.parse($("#meetingBookSlotForm #location").val());
	// 		$("#bookSlotForEventForm #meetingZoneId").val(location.timezone);
	// 		getCalendarForMeeting("bookMeetingCalendar","","Month", location.timezone);
	// 	}
	// }, 1000);
	if(data.thanksStaus == "Y"){
		$("#thankyouContent").show();
	}
}

function initializeMeetingPhoneInput(defaultIsoCode, retryCount) {
	var formElement = $("#meetingBookSlotForm");
	var phoneNumber = document.querySelector("#meetingBookSlotForm #phoneNo");
	if (!phoneNumber) {
		return;
	}
	retryCount = retryCount || 0;
	if (!formElement.is(":visible")) {
		watchMeetingPhoneInputVisibility(defaultIsoCode);
		if (retryCount < 20) {
			setTimeout(function() {
				initializeMeetingPhoneInput(defaultIsoCode, retryCount + 1);
			}, 150);
		}
		return;
	}

	var existingPhoneValue = sanitizeMeetingPhoneValue($("#sendToPhone").val() || $(phoneNumber).val());
	var existingItiInstance = null;
	existingItiInstance = itiGetInstance(phoneNumber);
	if (!existingItiInstance && phoneNumber.intlTelInputInstance && typeof phoneNumber.intlTelInputInstance.destroy === 'function') {
		existingItiInstance = phoneNumber.intlTelInputInstance;
	}
	if (existingItiInstance && typeof existingItiInstance.destroy === 'function') {
		existingItiInstance.destroy();
	}
	while ($(phoneNumber).parent().hasClass('iti')) {
		$(phoneNumber).unwrap();
	}

	initializeIntelInput('meetingBookSlotForm', 'phoneNo', null, (defaultIsoCode || '').toLowerCase(), '', '', '');
	applySanitizedMeetingPhoneValue(phoneNumber, existingPhoneValue);
	setTimeout(function() {
		applySanitizedMeetingPhoneValue(phoneNumber, existingPhoneValue);
	}, 0);
	setTimeout(function() {
		applySanitizedMeetingPhoneValue(phoneNumber, existingPhoneValue);
	}, 300);
	$(phoneNumber).css('width', '100%');
	$(phoneNumber).closest('.iti').css('width', '100%');
	if (meetingPhoneInputObserver) {
		meetingPhoneInputObserver.disconnect();
		meetingPhoneInputObserver = null;
	}
}

function watchMeetingPhoneInputVisibility(defaultIsoCode) {
	var formNode = document.querySelector("#meetingBookSlotForm");
	if (!formNode || meetingPhoneInputObserver || typeof MutationObserver === 'undefined') {
		return;
	}
	meetingPhoneInputObserver = new MutationObserver(function() {
		if ($("#meetingBookSlotForm").is(":visible")) {
			initializeMeetingPhoneInput(defaultIsoCode);
		}
	});
	meetingPhoneInputObserver.observe(formNode, {
		attributes: true,
		attributeFilter: ['style', 'class']
	});
}
function getLocationAndSelectCountry() {
	return new Promise(function (resolve, reject) {
		hideMessageTheme2("");
		$.ajax({
			type: "GET",
			contentType: "application/json",
			url: PRO_IP_API_URL,
			success: function (data) {
				resolve(JSON.stringify(data));
			},
			error: function (e) {
				resolve(DEFAULT_LOCATION);
				if (checkonlineOfflineStatus()) {
					return;
				}
			},
		});
	});
}

function getLocationAndSelectCountryFill(formId, locationData, uiData) {
	if (locationData != undefined && locationData != '') {
		if ($("#" + formId + " #countryTimezoneId").length) {
			if(uiData.sendUserEmail){
				if(uiData.newFormateTimeZone!=undefined && uiData.newFormateTimeZone!=""){
					$('#countryTimezoneId').val(uiData.newFormateTimeZone).trigger('change')	
				}else{
					$('#countryTimezoneId').val(locationData.timezone).trigger('change')
				}
			}else{
				$('#countryTimezoneId').val(locationData.timezone).trigger('change')
			}
		}
		$('#countryId').val(locationData.country);//.trigger('change')
		$("#location").val(JSON.stringify(locationData));
		//getCalendarForMeeting("bookMeetingCalendar","","Month", ""+data.timezone+"");
	}
}




function skeleton(){
	var html=
		'<div class="app-container" id="skeletonTimeavailability">'
			+'<div class="app-main">'
				+'<div class="app-main__inner m-auto px-0">'
					+'<div class="col-xl-10 col-lg-12 col-md-12 col-sm-12 col-12 px-md-3 px-0 mr-auto ml-auto  mt-md-4 mt-0 mb-4">'
						+'<h4 class="text-center font-weight-bold skeleton mb-2" style="width:100%;max-width:100%; height:25px;"></h4>'
						+'<div class="text-center mb-2"><h4 class="text-center font-weight-bold skeleton d-inline-block" style="width:100%;max-width:250px; height:25px;"></h4></div>'
						+'<div class="d-flex card flex-row counselor-slot-ui-flex">'
							+skeletonleftSide()
							+skeletonleftright()
						+'</div>'
					+'</div>';
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}

function skeletonleftSide(){
	var html = 
		'<div class="counselor-slot-ui-column border-right pr-0 meeting-details">'
			+'<div class="full text-center p-4 border-bottom mt-4">'
				+'<div class="form-holder skeleton d-inline-block" style="width:100%;max-width:300px; height:35px;"></div>'
			+'</div>'
			+'<div class="full py-sm-4 px-4 pt-2 pb-0">'
				+'<div class="full">'
					+'<div class="form-holder skeleton mb-2" style="width:100%;max-width:300px;height:25px;"></div>'
					// +'<div class="form-holder skeleton" style="width:100%;max-width:200px;height:30px;"></div>'
				+'</div>'
				+'<div class="full mt-3">'
					+'<span class="meeting-duration text-gray font-weight-semi-bold full mb-3">'
						+'<div class="form-holder skeleton" style="width:100%;max-width:200px;height:25px;"></div>'
					+'</span>'
					+'<span class="meeting-date-and-time text-gray font-weight-semi-bold full mb-3" style="display: none;">'
						+'<div class="form-holder skeleton" style="width:100%;max-width:100px;height:25px;"></div>'
					+'</span>'
					+'<span class="meeting-time-zone text-gray font-weight-semi-bold full mb-3" style="display: none;">'
						+'<div class="form-holder skeleton" style="width:100%;max-width:100px;height:25px;"></div>'
					+'</span>'
					+'<div class="mb-2 skeleton mb-2" style="width:100%;height:25px;"></div>'
					+'<ul class="m-0 pl-0">'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
						+'<li class="skeleton mb-1" style="width:100%;height:20px;"></li>'
					+'</ul>'
					+'<div class="skeleton my-2" style="width:100%;height:40px;"></div>'
					+'<div class="skeleton mt-1" style="width:100%;height:40px;"></div>'
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}

function skeletonleftright(){
	var html = 
		'<div class="counselor-slot-ui-column pb-4 date-picker-wrapper">'
			+'<form id="bookSlotForEventForm" class="custom-field-scope">'
				+'<div class="date-calendar">'
					+'<div class="full py-sm-4 px-4 pt-3">'
						+'<div class="form-holder skeleton" style="width:100%;max-width:200px;height:30px;"></div>'
					+'</div>'
					+'<div class="full px-4 pt-2 mt-2">'
						+'<h6 class="font-weight-bold text-black">'
							+'<div class="form-holder skeleton" style="width:100%;max-width:200px; height:30px;"></div>'
						+'</h6>'
						+'<div class="form-holder skeleton mt-2" style="height:30px;"></div>'
					+'</div>'
					+'<div class="full px-4 pt-3">'
						+'<div class="row">'
							+'<div>'
								+'<h3 class="cal-title font-12px">'
									+'<div class="form-holder skeleton" style="width:100%;max-width:200px;height:30px;"></div>'
								+'</h3>'
							+'</div>'
							+'<div class="arrowBtn ml-auto">'
								+'<button type="button"  class="mb-2 mr-2 btn-icon btn-pill btn" >'
									+'<div class="form-holder skeleton" style="width:100%;max-width:30px;height:30px;"></div>'
								+'</button>'
								+'<button type="button"  class="mb-2 mr-2 btn-icon btn-pill btn" >'
									+'<div class="form-holder skeleton" style="width:100%;max-width:30px;height:30px;"></div>'
								+'</button>'
							+'</div>'
						+'</div>'
					+'</div>'
					+calenderSkeleton()
				+'</div>'
			+'</form>'
		+'</div>';
	return html;
}

function calenderSkeleton(){
	var html='<div class="form-holder skeleton" style="height:318px;"></div>';
	return html;
}

function thankyouPageSkeleton(){
	var html=
			'<div class="col-xl-6 col-lg-7 col-md-10 col-sm-12 col-12 px-md-3 px-0 mr-auto ml-auto mt-md-5 mt-0 mb-4" id="thankyouPageSkeleton" style="display:none">'
				+'<div class="d-flex card flex-row counselor-slot-ui-flex">'
					+'<div class="w-100 p-4">'
						+'<div class="full text-center">'
							+'<div class="form-holder skeleton d-inline-block" style="width:100%;max-width:300px; height:30px;"></div>'
						+'</div>'
						+'<div class="full text-center my-4">'
							+'<div class="form-holder skeleton d-inline-block" style="width:100%;max-width:300px; height:30px;"></div>'
							+'<div class="form-holder skeleton d-inline-block mt-2" style="width:100%;max-width:400px; height:30px;"></div>'
						+'</div>'
						+'<div class="full px-4">'
							+'<div class="full">'
								+'<ul class="p-3 m-0 border rounded-10">'
									+'<li>'
										+'<div class="form-holder skeleton d-inline-block mb-2" style="width:100%;max-width:200px; height:30px;"></div>'
									+'</li>'
									+'<li>'
										+'<div class="form-holder skeleton d-inline-block mb-2" style="width:100%;max-width:200px; height:30px;"></div>'
									+'</li>'
									+'<li>'
										+'<div class="form-holder skeleton d-inline-block mb-2" style="width:100%;max-width:200px; height:30px;"></div>'
									+'</li>'
									+'<li class="mb-0">'
										+'<div class="form-holder skeleton d-inline-block mb-2" style="width:100%;max-width:200px; height:30px;"></div>'
									+'</li>'
								+'</ul>'
							+'</div>'
						+'</div>'
					+'</div>'
				+'</div>'
			+'</div>'
		return html;
}


function getCounselorCotent(data){
	var html = 
		'<div class="app-container">'
			+'<div class="app-main">'
				+'<div class="app-main__inner m-auto px-0">'
				if(data.thanksStaus=='N'){
					if(data.leadType!=undefined && data.leadType=='B2B'){
						html+='';
					}else{
						if(data.timePreferenceSlotName == 'Interview' || data.timePreferenceSlotName == 'Initial-Interview'){
							html+='';
						}else if(data.timePreferenceSlotName && data.timePreferenceSlotName != 'School Demo'){ // any other slot type (Follow-up Meeting, School Meeting, ...) shows its own name
							html+='<h4 class="text-center font-weight-bold px-3 bg-primary-gradient text-white py-3">Book Your '+data.timePreferenceSlotName+'</h4>';
						}else{
							html+='<h4 class="text-center font-weight-bold px-3 bg-primary-gradient text-white py-3">Book Your FREE Live School Demo</h4>';
						}
						
					}
				}
				if(data.thanksStaus=='N'){
					html+='<div class="col-xl-10 col-lg-12 col-md-12 col-sm-12 col-12 px-md-3 px-0 mr-auto ml-auto  mt-md-4 mt-0 mb-4" id="meetingScheduleform">';
					if(data.leadType!=undefined && data.leadType=='B2B'){
						html+='';
					}
					
					html+='<div class="d-flex card flex-row counselor-slot-ui-flex">'
							+getCounselorMeetingDetailsCotent(data)
							+getCounselorDatePickerCotent(data)
							+getCounselorScheduleEventCotent(data)
							+getCounselorSlotCotent(data)
						+'</div>'
					+'</div>';
				}else{
					html+=thankyouPageContent(data)
				}
				html+=thankyouPageSkeleton()	
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}

function getCounselorMeetingDetailsCotent(data){
	var firstName = '';
	if(data.forAllCounselor == 'false'){
		firstName = data.userName.split(" ");
		firstName = firstName[0];
	}
	var html = 
		'<div class="counselor-slot-ui-column border-right pr-0 meeting-details order-lg-0 order-2">'
			+'<div class="back-btn-to-change-date" onclick="backToReschedule()">'
				+'<i class="fa fa-arrow-left"></i>'
			+'</div>'
			+'<div class="w-100 text-center p-4 border-bottom mt-4 hide-div-according-to-condition">'
				+'<a href="'+schoolSettingsLinks.schoolWebsite+'" target="blank" class="d-inline-block mb-4">'
					+'<img src="'+schoolSettingsLinks.logoUrl+''+SCRIPT_VERSION+'" style="max-width: 300px;width: 100%;" />'
				+'</a>'
			+'</div>'
			+'<div class="full py-sm-4 px-4 pt-2 pb-0">'
		// 		+'<div class="full">';
		// 		if(data.leadType!=undefined && data.leadType=='B2B'){
		// 			html += '<label class="name font-weight-bold text-dark font-size-lg cName">'+data.timePreferenceSlotName+'</label>';
		// 		}else{
		// 			if(data.forAllCounselor == 'true'){
		// 				html += '<label class="name font-weight-bold text-dark font-size-lg cName">'+data.timePreferenceSlotName+' with Counselor </label>';
		// 			}else{
		// 				if(data.demoRoleId == 0){
		// 					html += '<label class="name font-weight-bold text-dark font-size-lg cName">'+data.timePreferenceSlotName+' with Counselor </label>';
		// 				}else{
		// 					html += '<label class="name font-weight-bold text-dark font-size-lg cName">'+data.timePreferenceSlotName+' with '+data.userName+'</label>';
		// 				}
		// 			}
		// 		}
		// 			// +'<h3 class="font-weight-bold text-black partner-discussion">'+data.timePreferenceSlotName+'</h3>'
		// html += '</div>'
				+'<div class="full mt-3">'
					+'<span class="meeting-duration text-gray font-weight-semi-bold full  mb-3 ">'
						+'<div class="d-flex align-items-top flex-wrap">'
							+'<span class="font-weight-bold text-dark font-size-lg"><i class="fa fa-clock mr-1" style="line-height:22px"></i>Duration:</span>'
							+'<label class="m-0 ml-1  font-weight-bold text-dark font-size-lg" id="meetingTimeDuration">'+data.timeDuration+' minutes</label>'
						+'</div>'
					+'</span>'
					+'<span class="meeting-date-and-time text-gray font-weight-semi-bold full  mb-3 " style="display: none;">'
						+'<div class="d-flex align-items-top flex-wrap">'
							+'<span><i class="fa fa-calendar mr-1" style="line-height:22px"></i>Selected Date & Time: </span>'
							+'<label class="m-0 ml-1" id="meetingTimeAndDate"></label>'
						+'</div>'
					+'</span>'
					+'<span class="meeting-time-zone text-gray font-weight-semi-bold full  mb-3 " style="display: none;">'
						+'<div class="d-flex align-items-top flex-wrap">'
							+'<span><i class="fa fa-globe mr-1" style="line-height:22px"></i>Selected Time Zone: </span>'
							+'<label class="m-0 ml-1" id="meetingSelectTimeZone"></label>'
						+'</div>'
					+'</span>'
					;
					if(data.leadType!=undefined && data.leadType=='B2B'){}
					else if(data.timePreferenceSlotName == 'Interview' || data.timePreferenceSlotName == 'Initial-Interview'){}
					else{
						html += 
						'<div class="full hide-on-second-step rounded border p-3 mt-2">'
							+'<div class="mb-2 font-weight-bold text-primary" style="font-size:24px">Meet our Academic Expert to know more:</div>';
							// if(data.forAllCounselor == 'true'){
							// 	html += '<div class="mb-2 font-weight-bold">During these '+data.timeDuration+' minutes, Counselor will cover the below-mentioned points:</div>';
							// }else{
							// 	if(data.demoRoleId == 0){
							// 		html += '<div class="mb-2 font-weight-bold">During these '+data.timeDuration+' minutes, Counselor will cover the below-mentioned points:</div>';
							// 	}else{
							// 		html += '<div class="mb-2 font-weight-bold">During these '+data.timeDuration+' minutes, '+data.userName+' will cover the below-mentioned points:</div>';
							// 	}
							// }
							// html += 
							// '<ol class="m-0 pl-3">'
							// 	+'<li>School Accreditation | Recognition | Approval</li>'
							// 	+'<li>School Curriculum</li>'
							// 	+'<li>Teaching Methods</li>'
							// 	+'<li>Assessment | Examination</li>'
							// 	+'<li>Transcripts | Certification awarded by the school</li>'
							// 	+'<li>Fee Structure</li>'
							// 	+'<li>Enrollment Process</li>'
							// +'</ol>';
							// if(data.forAllCounselor != 'true'){
							// 	if(data.demoRoleId == 0){
							// 	}else{
							// 		html += '<div class="my-2 text-justify">'+firstName+' is the best counselor to answer all your questions. You are welcome to ask any additional queries or information during the '+data.timePreferenceSlotName+'.</div>';
							// 	}
							// }
							// html += '<div class="mb-2 text-justify">Please be mindful that the '+data.timePreferenceSlotName+' is limited to 30 minutes. We look forward to meeting with you soon!</div>';
							html+=
							'<ul class="m-0 pl-0">'
								+'<li class="font-size-lg mb-2"><i class="fa fa-check-circle mr-1 text-success" style="line-height:22px"></i> 11 years of parents\' trust</li>'
								+'<li class="font-size-lg mb-2"><i class="fa fa-check-circle mr-1 text-success" style="line-height:22px"></i> 14000+ Students across 190+ countries</li>'
								+'<li class="font-size-lg mb-2"><i class="fa fa-check-circle mr-1 text-success" style="line-height:22px"></i> Trusted and recommended by thousands of parents</li>'
								+'<li class="font-size-lg mb-2"><i class="fa fa-check-circle mr-1 text-success" style="line-height:22px"></i> Fully Accredited | Approved | Recognized</li>'
							+'</ul>'
						html += '</div>';
					}
				html += '</div>'
			+'</div>'
			if(data.leadType!=undefined && data.leadType=='B2B'){}
			else{
				html += '<div class="full py-sm-4 px-4 pt-2 pb-0 font-20 bold" id="eventOffMessage"></div>';
			}

		html += '</div>';
	return html;
}

function getCounselorDatePickerCotent(data){
	var html = 
		'<div class="counselor-slot-ui-column pb-4 date-picker-wrapper">'
			+'<form id="bookSlotForEventForm" class="custom-field-scope">'
				+'<div class="w-100 text-center p-4 border-bottom mt-4 d-lg-none d-block">'
					+'<a href="'+schoolSettingsLinks.schoolWebsite+'" target="blank" class="d-inline-block mb-4">'
						+'<img src="'+schoolSettingsLinks.logoUrl+''+SCRIPT_VERSION+'" style="max-width: 300px;width: 100%;" />'
					+'</a>'
				+'</div>'
				+'<div class="date-calendar">'
					+'<div class="full pt-sm-4 px-4 pt-3">';
					if(data.forAllCounselor != 'true'){
						if(data.leadType!=undefined && data.leadType=='B2B'){
							html += '<h5 class="text-black font-weight-bold">Select the Date & Time for the Partnership Discussion</h5>';
						}else{
							if(data.timePreferenceSlotName == 'Interview' || data.timePreferenceSlotName == 'Initial-Interview'){
								html += '<h5 class="text-black font-weight-bold">Select the Date & Time for the Interview</h5>';
							}else if(data.timePreferenceSlotName && data.timePreferenceSlotName != 'School Demo'){
								html += '<h5 class="text-black font-weight-bold">Select the Date & Time for the '+data.timePreferenceSlotName+'</h5>';
							}else{
								html += '<h5 class="text-black font-weight-bold">Select the Date & Time for the School Demo</h5>';
							}
						}
						
					}else{
						if(data.counselorAutoSelect == 'true'){
							html += '<h5 class="text-black font-weight-bold">Select Date & Time as per your availability</h5>';
						}else{
							if(data.sendUserName != null && data.sendUserName != undefined && data.sendUserName != ''){
								html += '<h5 class="text-black font-weight-bold">Select Date & Time for '+data.sendUserName+'</h5>';
							}else{
								html += '<h5 class="text-black font-weight-bold">Select Date & Time for the Lead</h5>';
							}
						}
					}
					html += '</div>'
					+'<div class="full px-4 pt-2 mt-2 mb-5">';
					if(data.forAllCounselor != 'true' || data.counselorAutoSelect == 'true'){
						html += '<h6 class="font-weight-bold text-black mb-4"> </h6>'
					}
				html += '<div class="form-group position-relative custom-field mb-0">'
						+'<select name="countryTimezoneId" id="countryTimezoneId" class="form-control">'
						+'</select>'
						+'<label for="countryTimezoneId" class="font-weight-bold text-black">Your current time zone is</label>'
					+'</div>'
					+'</div>'
					+'<div class="full px-4">'
						+'<div class="calender-nav d-none">'
							+'<div>'
							+'<h3 class="cal-title font-12px" id="meetingcalMonthYear"></h3>'
							+'</div>'
							+'<div class="arrowBtn ml-auto">'
								+'<button type="button" id="meetingPreCalMonth" class="mb-2 mr-2 btn-icon btn-pill btn" >'
									+'<i class="fa fa-angle-left" style="font-size:25px"></i> '
								+'</button>'
								+'<button type="button" id="meetingNextCalMonth" class="mb-2 mr-2 btn-icon btn-pill btn" >'
									+'<i class="fa fa-angle-right" style="font-size:25px"></i> '
								+'</button>'
							+'</div>'
						+'</div>'
						+'<input type="hidden" name="meetingTodayDate" id="meetingTodayDate" value="" />'
						+'<input type="hidden" name="meetingFirstDate" id="meetingFirstDate" value="" />'
						+'<input type="hidden" name="meetingFirstDatePreMonth" id="meetingFirstDatePreMonth" value="" />'
						+'<input type="hidden" name="meetingFirstDateNextMonth" id="meetingFirstDateNextMonth" value="" />'
						+'<input type="hidden" name="meetingZoneId" id="meetingZoneId" value="" />'
					+'</div>'
					// +'<input type="text" id="datepicker-input" style="height: 0px;width: 0px; visibility: hidden;">'
					+'<div class="full bookMeetingCalendar" id="date-wrapper" style="min-height:347px">'
						+calenderSkeleton()
					+'</div>'
				+'</div>'
			+'</form>'
		+'</div>';
	return html;
}
function getCounselorScheduleEventCotent(data){
	var html = 
		'<div class="counselor-slot-ui-column pb-4 schedule-event-wrapper custom-field-scope" id="meetingBookSlotForm" style="display: none;">';
			// +'<div class="back-btn-to-change-date on-mobile-view position-relative" onclick="backToReschedule()">'
			// 	+'<i class="fa fa-arrow-left"></i>'
			// +'</div>'
			if(data.forAllCounselor == 'true' && data.counselorAutoSelect != 'true'){
					html +='<div class="row">';
					if(data.userFindStatus=='N'){
						html +='<div class="col-lg-6">';
					}else{
						html +='<div class="col-lg-12">';
					}
						html +='<div class="full px-4 mt-3">'
								+'<div class="full mb-3">'
									+'<div class="form-group position-relative custom-field mb-0">'
										+'<select class="form-control" name="counselorName" id="counselorName"></select>'
										+'<label for="counselorName" class="font-weight-bold text-black">Academic Counselor*</label>'
									+'</div>'
								+'</div>'
							+'</div>'
						+'</div>';
					if(data.userFindStatus=='N'){
						html +='<div class="col-lg-6">' 
							+'<div class="full px-4 mt-3">'
								+'<div class="full mb-3">'
									+'<div class="form-group position-relative custom-field mb-0">'
										+'<select class="form-control" name="counselorLeadSource" id="counselorLeadSource"></select>'
										+'<label for="counselorLeadSource" class="font-weight-bold text-black">Lead Source*</label>'
									+'</div>'
								+'</div>'
							+'</div>'
						+'</div>';
					}
				html +='</div>';
			}
			html +='<div class="full px-4 pt-4">';
			if(data.leadType!=undefined && data.leadType=='B2B'){
				html +='<h5 class="text-black font-weight-bold">Individual/Organization Details</h5>';
			}else if(data.timePreferenceSlotName == 'Interview' || data.timePreferenceSlotName == 'Initial-Interview'){
				html +='<h5 class="text-black font-weight-bold">Attendee Details</h5>';
			}else{
				html +='<h5 class="text-black font-weight-bold">Parent Details</h5>';
			}
			html +='</div>'
			+'<input type="hidden" name="meetingSlotType" id="meetingSlotType" value="" />'
			+'<input type="hidden" name="meetingSelectDateWeekId" id="meetingSelectDateWeekId" value="" />'
			+'<input type="hidden" name="meetingSelectDate" id="meetingSelectDate" value="" />'
			+'<input type="hidden" name="meetingStartTime" id="meetingStartTime" value="" />'
			+'<input type="hidden" name="meetingEndTime" id="meetingEndTime" value="" />'
			+'<input type="hidden" name="meetingTimzoneId" id="meetingTimzoneId" value="" />'
			+'<input type="hidden" name="userTimeZone" id="userTimeZone" value="" />'
			+'<input type="hidden" name="schoolPersonId" id="schoolPersonId" value="" />'
			+'<input type="hidden" name="slotTypeId" id="slotTypeId" value="'+data.slotTypeId+'" />'
			+'<input type="hidden" name="pCountryCode" id="pCountryCode" value="" />'
			+'<input type="hidden" name="isdCode" id="isdCode" value="" />'
			+'<div class="full px-4 mt-3">'
				+'<div class="full mb-3">'
					+'<div class="form-group position-relative custom-field mb-0">'
						+'<input type="text" name="name" id="name"  value="'+data.sendUserName+'" class="form-control" '+(data.sendUserName != ""?"disabled":"")+' onkeydown="return M.isChars(event);" placeholder=" ">'
						+'<label for="name" class="font-weight-bold text-black">Name*</label>'
					+'</div>'
				+'</div>'
				+'<div class="full mb-3">'
					+'<div class="form-group position-relative custom-field mb-0">'
						+'<input type="text" name="email" id="email" value="'+data.sendUserEmail+'" class="form-control" '+(data.sendUserEmail != ""?"disabled":"")+' pattern="^([A-Za-z0-9_\\-\\.])+@([A-Za-z0-9_\\-\\.])+\\.([A-Za-z]{2,4})$" placeholder=" ">'
						+'<label for="email" class="font-weight-bold text-black">Email*</label>'
					+'</div>'
				+'</div>';
				if(data.timePreferenceSlotName == 'Follow-up Meeting' && data.userFindStatus!='N'){
					html+='<div class="full mb-3">'
						+'<div class="form-group position-relative custom-field mb-0">'
							+'<input type="text" name="phoneNo" id="phoneNo"  value="'+sanitizeMeetingPhoneValue(data.sendUserPhone)+'" class="form-control" maxlength="12" onkeydown="return M.digit(event);" placeholder=" ">'
							+'<label for="phoneNo" class="font-weight-bold text-black">Phone No.*</label>'
						+'</div>'
					+'</div>';
					html+='<div class="full mb-4">'
						+'<label class="font-weight-bold text-black d-block mb-2">Connect with </label>'
						+'<div class="d-flex flex-wrap align-items-center">'
							+'<label for="communicationWhatsApp" class="d-inline-flex align-items-center mr-4 mb-2 cursor-pointer">'
								+'<input type="checkbox" id="communicationWhatsApp" name="communicationWhatsApp" class="mr-2" value="Y">'
								+'<span class="text-primary font-weight-bold"><img src="'+PATH_FOLDER_IMAGE2+'watsapp-icon.png" width="16px" /> Whatsapp</span>'
							+'</label>'
							+'<label for="communicationCall" class="d-inline-flex align-items-center mb-2 cursor-pointer">'
								+'<input type="checkbox" id="communicationCall" name="communicationCall" class="mr-2" value="Y">'
								+'<span class="text-primary font-weight-bold"><i class="fa fa-phone-alt mr-1"></i>Call</span>'
							+'</label>'
						+'</div>'
					+'</div>';
					html+='<div class="full mb-4">'
						+'<label class="font-weight-bold text-black d-block mb-2">Preferred Time</label>'
						+'<div class="row mx-n2 align-items-center">'
							+'<div class="col-12 col-md-4 px-2 mb-2">'
								+'<div class="form-group position-relative custom-field mb-0">'
									+'<select class="form-control" name="preferredStartTime" id="preferredStartTime">'
										+getPreferredTimeOptions()
									+'</select>'
									+'<label for="preferredStartTime" class="font-weight-bold text-black">Start Time</label>'
								+'</div>'
							+'</div>'
							+'<div class="col-12 col-md-1 px-2 mb-2 text-center font-weight-bold text-black">-</div>'
							+'<div class="col-12 col-md-4 px-2 mb-2">'
								+'<div class="form-group position-relative custom-field mb-0">'
									+'<select class="form-control" name="preferredEndTime" id="preferredEndTime">'
										+getPreferredTimeEndOptions()
									+'</select>'
									+'<label for="preferredEndTime" class="font-weight-bold text-black">End Time</label>'
								+'</div>'
							+'</div>'
						+'</div>'
					+'</div>';
				}

				if(data.userFindStatus=='N'){
					if(data.leadType!=undefined && data.leadType=='B2B'){
						html+='<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<select class="form-control" name="countryId" id="countryId">'
								+'</select>'
								+'<label for="countryId" class="font-weight-bold text-black">Country*</label>'
							+'</div>'
						+'</div>'
						+'<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<input type="text" name="phoneNo" id="phoneNo"  value="" class="form-control" maxlength="12" onkeydown="return M.digit(event);" placeholder=" ">'
								+'<label for="phoneNo" class="font-weight-bold text-black">Phone No.*</label>'
							+'</div>'
						+'</div>';
					}else if(data.timePreferenceSlotName == 'Interview'){
						html+='<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<select class="form-control" name="countryId" id="countryId">'
								+'</select>'
								+'<label for="countryId" class="font-weight-bold text-black">Country*</label>'
							+'</div>'
						+'</div>'
						+'<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<input type="text" name="phoneNo" id="phoneNo"  value="" class="form-control" maxlength="12" onkeydown="return M.digit(event);" placeholder=" ">'
								+'<label for="phoneNo" class="font-weight-bold text-black">Phone No.*</label>'
							+'</div>'
						+'</div>';
					}else{
						html+='<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<select class="form-control" name="gradeId" id="gradeId">'+getStandardContent(SCHOOL_ID, false, true)+'</select>'
								+'<label for="gradeId" class="font-weight-bold text-black">Grade*</label>'
							+'</div>'
						+'</div>'
						+'<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<select class="form-control" name="countryId" id="countryId">'
								+'</select>'
								+'<label for="countryId" class="font-weight-bold text-black">Country*</label>'
							+'</div>'
						+'</div>'
						+'<div class="full mb-3">'
							+'<div class="form-group position-relative custom-field mb-0">'
								+'<input type="text" name="phoneNo" id="phoneNo"  value="" class="form-control" maxlength="12" onkeydown="return M.digit(event);" placeholder=" ">'
								+'<label for="phoneNo" class="font-weight-bold text-black" >Phone No.*</label>'
							+'</div>'
						+'</div>';
					}
				}
				
				var slotname=data.timePreferenceSlotName;
				if(data.timePreferenceSlotName=='Follow-up Meeting'){
					slotname='Now';
				}
				html+='<div class="full mt-4 text-right">'
					+'<a href="javascript:void(0)" class="btn btn-primary btn-pill py-2 px-4 font-size-lg scheduleMeeting" onclick="scheduleMeetingForEvent(\'meetingBookSlotForm\');" >Book '+slotname+'</a>'
				+'</div>'
			+'</div>'
		+'</div>';
	return html;
}
function getCounselorSlotCotent(){
var html = 
	'<div class="counselor-slot-ui-column slot-wrapper pr-1 mt-4" style="display: none;min-width:200px">'
		+'<div class="full slot-gap" style="opacity: 0;height:170px">'
			+'<h5 class="text-black font-weight-bold">&nbsp;</h5>'
		+'</div>'
		+'<div class="back-btn-to-change-date" onclick="backToChangeDate()">'
			+'<i class="fa fa-arrow-left"></i>'
		+'</div>'
		+'<div class="full">'
			// +'<h6 class="mt-1 day-and-date text-center"><span class="day-name">Tuesday,</span> April 30, 2024</h6>'
			+'<h6 class="mt-1 day-and-date text-center"></h6>'
		+'</div>'
		+'<ul class="p-0 m-0 slot-rapper-scroll scrollbar-container"></ul>'
	+'</div>';
return html;
}
function serverMessageContent(){
	var html=
		'<div class="server-message">'
			+'<span class="msg" id="msgTheme2"></span>'
		+'</div>';
	return html;	
}
function thankyouPageContent(data){
	var counsellorName = '';
	if(data.forAllCounselor == 'true'){
		if(data.counselorAutoSelect == 'true'){
			counsellorName = data.timePreferenceSlotName || 'School Demo';
		}else{
			counsellorName = data.userName.replace('Academic Counselor', data.counselorName.trim());
		}
	}else{
		counsellorName = data.userName
	}
	var html=
	`<div class="col-xl-6 col-lg-7 col-md-10 col-sm-12 col-12 px-md-3 px-0 mr-auto ml-auto mt-md-5 mt-0 mb-4" id="thankyouContent" style="display:none">
		<div class="d-flex card flex-row counselor-slot-ui-flex">
			<div class="w-100 p-4">
				<div class="full text-center">
					<a href="${schoolSettingsLinks.schoolWebsite}" target="blank">
						<img src="${schoolSettingsLinks.logoUrl + SCRIPT_VERSION}" style="max-width: 300px;width: 100%;" />
					</a>
				</div>
				<div class="full text-center my-4">
					<h4 class="text-center font-weight-bold"><i class="fa fa-check-circle text-success"></i>&nbsp;Your ${data.meetingFor == 'Initial-Interview' ? 'Interview' : data.meetingFor} is booked</h4>
					<p class="font-size-lg mb-0">A calendar invitation has been sent to your email address.</p>
				</div>
				<div class="full px-md-4 px-0">
					<div class="full">
						<ul class="p-3 m-0 border rounded-10">
							<li>
								<label class="name font-weight-bold text-dark font-size-lg cName full mb-3">${counsellorName}</label>
							</li>
							<li>
								<span class="text-gray font-weight-semi-bold full mb-3">
									<div class="d-flex align-items-top flex-wrap">
										<span>
											<i class="fa fa-clock mr-1" style="line-height:22px"></i>Duration:
										</span>	
										<label class="m-0 ml-1" id="thankUserName">${data.timeDuration}</label>
									</div>
								</span>
							</li>
							${/*<li>
								<span class="text-gray font-weight-semi-bold full mb-3">
									<div class="d-flex align-items-top">	
										<i class="fa fa-user mr-2" style="line-height:22px"></i><label class="m-0" id="thankUserName">+data.userName</label>
									</div>
								</span>
							</li>*/''}
							<li>
								<span class="text-gray font-weight-semi-bold full mb-3">
									<div class="d-flex align-items-top flex-wrap">	
										<span>
											<i class="fa fa-calendar mr-1" style="line-height:22px"></i>Selected Date & Time:
										</span>	
										<label class="m-0 ml-1" id="thankTimeAndDate">${data.selectTimeDate}</label>
									</div>
								</span>
							</li>
							<li class="mb-0">
								<span class="text-gray font-weight-semi-bold full mb-3">
									<div class="d-flex align-items-top flex-wrap">	
										<span>
											<i class="fa fa-globe mr-1" style="line-height:22px"></i>Selected Time Zone:
										</span>	
										<label class="m-0 ml-1" id="thankSelectTimeZone">${data.selectTimeZone.replaceAll('  ','+')}</label>
									</div>
								</span>
							</li>`;
							if(data.preferenceTime!=''){

							html+=`<li class="mb-0">
								<span class="text-gray font-weight-semi-bold full mb-3">
									<div class="d-flex align-items-top flex-wrap">	
										<span>
											<i class="fa fa-globe mr-1" style="line-height:22px"></i>Communication Prefrence Time::
										</span>	
										<label class="m-0 ml-1" id="thankpreferenceTime">${data.preferenceTime}</label>
									</div>
								</span>
							</li>`;
							}
						html+=`</ul>
						<p class="full font-size-lg mt-2 mb-0 text-center"> Please check your email to join the ${data.meetingFor == 'Initial-Interview' ? 'Interview' : data.meetingFor}.</p>
					</div>
				</div>
			</div>
		</div>
	</div>`
	return html;
}

function renderExpiredInterviewContent(){
	var html=
		`<div class="d-flex align-items-center" style="background:url(${PATH_FOLDER_IMAGE2}otp_process_bg.png${SCRIPT_VERSION});background-size:cover;background-repeat:no-repeat; height:100vh; padding-bottom:60px">
			<div class="card mx-3 mx-sm-auto w-100 px-3 py-4 px-md-5 border-primary rounded-15" style="max-width:500px;border-top:7px solid">
				<div class="text-center pb-4">
					<span class="bg-light-danger text-center rounded-circle d-inline-flex align-items-center justify-content-center text-white" style="width:75px;height:75px;">
						<span class="bg-danger text-center rounded-circle d-inline-flex align-items-center justify-content-center text-white" style="width:55px;height:55px;">
							<i class="fa fa-exclamation-triangle font-20" aria-hidden="true"></i>
						</span>
					</span>
				</div>
				<div id="verify-identity" class="full">
					<h5 class="font-weight-bold text-dark text-center">This link has expired</h5>
					<p class="text-dark text-center">Kindly reach out to <a href="mailto:careers@internationalschooling.org" class="font-weight-semi-bold">careers@internationalschooling.org</a> for further assistance.</p>
				</div>
			</div>
		</div>`
	return html;
}

function renderSlotsList(finalSlotList, userId, timezone, timezoneId){
	var meetingType = $("#meetingFor").val();
	var html=``;
	if (!finalSlotList || finalSlotList.length === 0) {
        html = `<p class="text-muted">No slots available</p>`;
        $("#finalSlotsContainer").html(html);
        return;
    }
	html+=`<div class="d-flex justify-content-center align-items-center flex-column">
		<p class="mb-0 col-8 text-left pl-0 font-16"><strong>Available Time Slots: </strong><p>`
		finalSlotList.forEach((slot, index) => {
			var displayDate = convertDatetimeWithFormat(slot.slotDate + " " + slot.startTime, 'UTC', timezone, DISPLAY_DATE_FORMATTER)
			var startTime = convertDatetimeWithFormat(slot.slotDate + " " + slot.startTime, 'UTC', timezone, DISPLAY_TIME_FORMATTER);
			var endTime = convertDatetimeWithFormat(slot.slotEndDate + " " + slot.endTime, 'UTC', timezone, DISPLAY_TIME_FORMATTER);
			var displayLongDate = convertDatetimeWithFormat(slot.slotDate + " " + slot.startTime, 'UTC', timezone, DISPLAY_DATE_FORMATTER_COMPLETE);
			html += `
			<div class="d-flex justify-content-between align-items-center border rounded p-3 mb-2 col-8">
				<div>
					<strong>${displayDate}</strong>
					&nbsp; ${startTime} - ${endTime}
				</div>
				<a href="javascript:void(0);" class="btn btn-primary btn-sm rounded-10" onclick="scheduleEvent('${userId}', '${meetingType}', '${slot.slotDate}', '${slot.startTime}', '${slot.endTime}', '${startTime}', '${endTime}', '${timezone}', '${timezoneId}', '${displayLongDate}')">SELECT</a>
			</div>`;
		});
	html+=`</div>`;
	return html;
}
