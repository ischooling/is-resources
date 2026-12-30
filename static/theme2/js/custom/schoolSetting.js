var _glacierArchiveDaysLocal = null;
function getGlacierArchiveDaysLocal() {
	if (_glacierArchiveDaysLocal !== null) return _glacierArchiveDaysLocal;
	try {
		var res = getSettingsByTypeAndKey("CONFIGURATION", "GLACIER_ARCHIVE_DAYS", false);
		if (typeof res === 'string') res = JSON.parse(res);
		_glacierArchiveDaysLocal = parseInt(res.data.metaValue) || 15;
	} catch (e) {
		_glacierArchiveDaysLocal = 15;
	}
	return _glacierArchiveDaysLocal;
}

// Day-level compare: a recording dated on or before (today - archiveDays) is archived.
function isArchivedByDateLocal(dateValue) {
	if (!dateValue) return false;
	var d;
	var s = typeof dateValue === 'string' ? dateValue.trim() : '';
	if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
		var p = s.split('-');
		d = new Date(+p[0], +p[1] - 1, +p[2]);
	} else {
		d = dateValue instanceof Date ? dateValue : new Date(dateValue);
	}
	if (isNaN(d.getTime())) return false;
	var cutoff = new Date();
	cutoff.setHours(0, 0, 0, 0);
	cutoff.setDate(cutoff.getDate() - getGlacierArchiveDaysLocal());
	return new Date(d.getFullYear(), d.getMonth(), d.getDate()) <= cutoff;
}

function getSchoolSettingCurrentSchoolId() {
	var selectedSchoolId = "";
	if (window.schoolSettingPageState && window.schoolSettingPageState.data && window.schoolSettingPageState.data.selectedSchoolId) {
		selectedSchoolId = window.schoolSettingPageState.data.selectedSchoolId;
	} else if ($("#schoolSettigsSelection").length && $("#schoolSettigsSelection").val()) {
		selectedSchoolId = $("#schoolSettigsSelection").val();
	}
	return parseInt(selectedSchoolId, 10) || parseInt(SCHOOL_ID, 10) || 0;
}

function resolveSchoolSettingLmsProviderId(lmsProviderValue) {
	if (lmsProviderValue === "BUZZ") {
		return 36;
	}
	var parsedProviderId = parseInt(lmsProviderValue, 10);
	if (!isNaN(parsedProviderId) && parsedProviderId > 0) {
		return parsedProviderId;
	}
	var providerKey = String(lmsProviderValue || "").trim().toLowerCase();
	var providerMap = {
		"agilix buzz": 1,
		"odysseyware": 2,
		"buzz": 31,
		"buzz-gc": 37,
		"buzz-gr": 38,
		"exact-path": 39,
		"edmentum-canvas": 40,
		"courseware": 41
	};
	return providerMap[providerKey] || 41;
}

async function saveSchoolSettingData(formId, moduleName, settingId,schoolId){

	$("#errMsg").text('');
	var normalizedSettingId = parseInt(settingId, 10);
	if (isNaN(normalizedSettingId) || normalizedSettingId < 0) {
		normalizedSettingId = 0;
	}
	if (moduleName === "PG" && (!normalizedSettingId || normalizedSettingId <= 0)) {
		var pgStateId = window.schoolSettingPageState
			&& window.schoolSettingPageState.data
			&& window.schoolSettingPageState.data.pgsettings
			? parseInt(window.schoolSettingPageState.data.pgsettings.id, 10)
			: 0;
		if (!isNaN(pgStateId) && pgStateId > 0) {
			normalizedSettingId = pgStateId;
		}
	}
	var normalizedSchoolId = parseInt(schoolId, 10);
	if (isNaN(normalizedSchoolId) || normalizedSchoolId <= 0) {
		normalizedSchoolId = getSchoolSettingCurrentSchoolId();
	}
	var saveSchoolSettingURL = getURLForHTML('dashboard','save-school-setting-lms-role-pg-data');
	if(moduleName == 'FB'){
		saveSchoolSettingURL = getURLForHTML('dashboard','save-school-setting-feedback-data');
	}
	var data = await callCommonAjax({
		method: "POST",
		url: saveSchoolSettingURL,
		body: getRequestForSaveSchoolSettingData(formId,moduleName, normalizedSettingId, normalizedSchoolId),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if(moduleName == 'FB'){
		if (data['status'] == '0' || data['status'] == '2') {
			showMessageTheme2(0, data['message'], '', true);
		} else {
			showMessageTheme2(1, data['message'], '', true);
		}
		return false;
	}
	if (data['status'] == '0' || data['status'] == '2') {
		$("#errMsg").text(data['message'])
		$("body,html").animate({scrollTop: $("#errMsg").offset().top -70}, 800);
	} else {
		$("#errMsg").text(data['message'])
		$("body,html").animate({scrollTop: $("#errMsg").offset().top -70}, 800);
	}
	return false;
}

function getRequestForSaveSchoolSettingData(formId,moduleName,settingId,schoolId){
	request = {};
	var authentication = {};
	//var requestData = {};
	var schoolSettingLmsDTO = {};
	if(moduleName=='PG'){
		schoolSettingLmsDTO['gatewayName'] = $("#"+formId+" #paymentGateway").val();
		schoolSettingLmsDTO['gatewayMode'] = $("#"+formId+" #gatewayMode").val();
		schoolSettingLmsDTO['endpointUrl'] = $("#"+formId+" #endPointUrl").val();
		schoolSettingLmsDTO['merchantEmail'] = $("#"+formId+" #merchantEmail").val();
		schoolSettingLmsDTO['secretKey'] = $("#"+formId+" #secretKey").val();
		schoolSettingLmsDTO['clientId'] = $("#"+formId+" #clientId").val();
		schoolSettingLmsDTO['paymentModeIp'] =$("#"+formId+" #paymentModeIp").val();
		if($("#"+formId+" #pgStatus").val() =='ACTIVE'){
			schoolSettingLmsDTO['status'] = 'Y';
		}else{
			schoolSettingLmsDTO['status'] = 'N';
		}
	}else if(moduleName=='FB'){
		var schoolSettingFeedbackDTO = {};
		var feedbackSettingId = parseInt($("#"+formId+" #feedbackSettingId").val(), 10);
		if (isNaN(feedbackSettingId) || feedbackSettingId <= 0) {
			feedbackSettingId = parseInt(settingId, 10);
		}
		if (isNaN(feedbackSettingId) || feedbackSettingId < 0) {
			feedbackSettingId = 0;
		}
		var feedbackVendorId = parseInt($("#"+formId+" #feedbackVendorId").val(), 10);
		schoolSettingFeedbackDTO['id'] = feedbackSettingId;
		schoolSettingFeedbackDTO['schoolId'] = schoolId;
		schoolSettingFeedbackDTO['vendorId'] = isNaN(feedbackVendorId) ? null : feedbackVendorId;
		schoolSettingFeedbackDTO['apiKey'] = $("#"+formId+" #feedbackApiKey").val();
		schoolSettingFeedbackDTO['feedbackApiUrl'] = $("#"+formId+" #feedbackApiUrl").val();
		schoolSettingFeedbackDTO['feedbackDashboardUrl'] = $("#"+formId+" #feedbackDashboardUrl").val();
		schoolSettingFeedbackDTO['activated'] = 'Y';
		request['schoolSettingFeedbackDTO'] = schoolSettingFeedbackDTO;
		return request;
	}else if(moduleName=='LMSSM'){
		schoolSettingLmsDTO['domainId'] = $("#"+formId+" #domainId").val();
		schoolSettingLmsDTO['domainName'] = $("#"+formId+" #domainName").val();
		schoolSettingLmsDTO['lmsLoginUrl'] = $("#"+formId+" #lmsLoginUrl").val();
		schoolSettingLmsDTO['userSpace'] = $("#"+formId+" #userSpace").val();
		schoolSettingLmsDTO['prefixStudent'] = $("#"+formId+" #prefixStudent").val();
		schoolSettingLmsDTO['prefixTeacher'] = $("#"+formId+" #prefixTeacher").val();
		schoolSettingLmsDTO['prefixAdmin'] = $("#"+formId+" #prefixAdmin").val();
		if($("#"+formId+" #schoolLmsStatus").val() =='ACTIVE'){
			schoolSettingLmsDTO['status'] = 'Y';
		}else{
			schoolSettingLmsDTO['status'] = 'N';
		}
		schoolSettingLmsDTO['lmsProviderId'] = resolveSchoolSettingLmsProviderId($("#"+formId+" #lmsProviderId").val());
	}else if(moduleName=='LMSRM'){
		schoolSettingLmsDTO['roleName'] = $("#"+formId+" #rolelmsRoleName"+settingId).val();
		schoolSettingLmsDTO['roleLmsId'] = $("#"+formId+" #roleLmsId"+settingId).val();
		if($("#"+formId+" #roleLmsStatus"+settingId).val() =='ACTIVE'){
			schoolSettingLmsDTO['status'] = 'Y';
		}else{
			schoolSettingLmsDTO['status'] = 'N';
		}
		schoolSettingLmsDTO['lmsProviderId'] = resolveSchoolSettingLmsProviderId($("#"+formId+" #rolelmsProvider"+settingId).val());
	}else if(moduleName=='SSO'){
		schoolSettingLmsDTO['schoolUuid'] = $("#"+formId+" #schoolUuid").val();
		schoolSettingLmsDTO['schoolName'] = $("#"+formId+" #schoolDisplayName").val();
		schoolSettingLmsDTO['address'] = $("#"+formId+" #schoolAddress").val();
		schoolSettingLmsDTO['contactEmail'] = $("#"+formId+" #contactEmail").val();
		schoolSettingLmsDTO['whatsAppCode'] = $("#"+formId+" #whatsAppCode").val();
		schoolSettingLmsDTO['whatsAppContact'] = $("#"+formId+" #whatsAppContact").val();
		schoolSettingLmsDTO['schoolContactCode'] = $("#"+formId+" #schoolContactCode").val();
		schoolSettingLmsDTO['schoolContact'] = $("#"+formId+" #contactNumber").val();
		schoolSettingLmsDTO['landlineCode'] = $("#"+formId+" #lanlineCode").val();
		schoolSettingLmsDTO['landlineContact'] = $("#"+formId+" #landlineContact").val();
		schoolSettingLmsDTO['schoolTimeZone'] = $("#"+formId+" #schoolTimezone").val();

	}else if(moduleName=='SSL'){
		schoolSettingLmsDTO['schoolWebsite'] = $("#"+formId+" #website").val();
		schoolSettingLmsDTO['logoUrl'] = $("#"+formId+" #logoUrl").val();
		schoolSettingLmsDTO['emailLogoUrl'] = $("#"+formId+" #emailLogoUrl").val();
		schoolSettingLmsDTO['favIconUrl'] = $("#"+formId+" #favUrl").val();
		schoolSettingLmsDTO['signupUrl'] = $("#"+formId+" #signupUrl").val();
		schoolSettingLmsDTO['ticketRaisedUrl'] = $("#"+formId+" #ticketRaisedUrl").val();
		schoolSettingLmsDTO['termsOfUserUrl'] = $("#"+formId+" #termsUrl").val();
		schoolSettingLmsDTO['privacyPolicyUrl'] = $("#"+formId+" #privacyPolicyUrl").val();
		schoolSettingLmsDTO['contactUsActive'] = $("#"+formId+" #contactUsStatus").val();
		schoolSettingLmsDTO['contactUsUrl'] = $("#"+formId+" #contactUsUrl").val();
		schoolSettingLmsDTO['instagramUrl'] = $("#"+formId+" #instagramUrl").val();
		schoolSettingLmsDTO['fbUrl'] = $("#"+formId+" #facebookUrl").val();
		schoolSettingLmsDTO['pintrestUrl'] = $("#"+formId+" #pintrestUrl").val();
		schoolSettingLmsDTO['twitterUrl'] = $("#"+formId+" #twitterUrl").val();
		schoolSettingLmsDTO['linkdinUrl'] = $("#"+formId+" #linkedinUrl").val();
		schoolSettingLmsDTO['codeConductUrl'] = $("#"+formId+" #codeConductUrl").val();
		schoolSettingLmsDTO['studHBookUrl'] = $("#"+formId+" #stdtHandbokUrl").val();
		schoolSettingLmsDTO['chatBoatActive'] = $("#"+formId+" #chatbotStatus").val();
		schoolSettingLmsDTO['chatBoatUrl'] = $("#"+formId+" #chatbotUrl").val();

	}else if(moduleName=='SSM'){
		schoolSettingLmsDTO['senderEmail'] = $("#"+formId+" #senderEmail").val();
		schoolSettingLmsDTO['emailForClassRoomSession'] = $("#"+formId+" #classroomEmail").val();
		schoolSettingLmsDTO['emailForDemoCouncelling'] = $("#"+formId+" #demoEmail").val();
		schoolSettingLmsDTO['emailForStudentInstallmentFee'] = $("#"+formId+" #feeEmail").val();
		schoolSettingLmsDTO['emailForPpcRequest'] = $("#"+formId+" #ppcEmail").val();
		schoolSettingLmsDTO['emailForClientSignup'] = $("#"+formId+" #signupEmail").val();
		schoolSettingLmsDTO['emailForHiring'] = $("#"+formId+" #hiringEmail").val();
		schoolSettingLmsDTO['emailAccountName'] = $("#"+formId+" #accountNameEmail").val();
		schoolSettingLmsDTO['emailAccountAdminName'] = $("#"+formId+" #accountAdminEmail").val();
		schoolSettingLmsDTO['emailAccountSupport'] = $("#"+formId+" #supportEmail").val();
		schoolSettingLmsDTO['emailOtherAdmin'] = $("#"+formId+" #otherAdminEmail").val();
		schoolSettingLmsDTO['technicalEmail'] = $("#"+formId+" #technicalEmail").val();
		schoolSettingLmsDTO['emailAccountForAuditor'] = $("#"+formId+" #auditorEmail").val();
		schoolSettingLmsDTO['withdrawalRequestAdmin'] = $("#"+formId+" #withdrawalRequestAdmin").val();

	}else if(moduleName=='SST'){
		schoolSettingLmsDTO['vendorId'] = $("#"+formId+" #vendorId").val();
		schoolSettingLmsDTO['showSubjectCostOnSignup'] = $("#"+formId+" #showSubjectCost").val();
		schoolSettingLmsDTO['flexEnrollment'] = $("#"+formId+" #flexEnrollment").val();
		schoolSettingLmsDTO['schoolEnrollment'] = $("#"+formId+" #schoolEnrollment").val();
		schoolSettingLmsDTO['letterHeadImg'] = $("#"+formId+" #letterHead").val();
		schoolSettingLmsDTO['teachAgreementSign'] = $("#"+formId+" #teacherAgreementSign").val();
		schoolSettingLmsDTO['courseProviderName'] = $("#"+formId+" #coureProviderName").val();

	}
	schoolSettingLmsDTO['schoolId'] = schoolId;
	schoolSettingLmsDTO['moduleName'] = moduleName;
	schoolSettingLmsDTO['id'] = settingId;
	request['schoolSettingLmsDTO'] = schoolSettingLmsDTO;
	authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
	request['authentication'] = authentication;
	//request['requestData'] = requestData;

	return request;
}
function getSchoolSettingDetails() {
	var schoolId = $("#schoolSettigsSelection").val();
	if (!schoolId) {
		return false;
	}
	var title = (window.schoolSettingPageState && window.schoolSettingPageState.title) || "School Setting";
	renderSchoolSettingDashboard(title, roleAndModule, schoolId, USER_ID, USER_ROLE);
	return false;
}

function getSchoolSettingDefaultData(selectedSchoolId) {
	var schoolOptions = [];
	var resolvedSchoolId = parseInt(selectedSchoolId, 10) || parseInt(SCHOOL_ID, 10) || 0;
	if (Array.isArray(window.schoolList) && window.schoolList.length > 0) {
		$.each(window.schoolList, function(index, school) {
			schoolOptions.push({
				schoolId: school.schoolId || school.id || resolvedSchoolId,
				schoolName: school.schoolName || school.name || SCHOOL_NAME
			});
		});
	}
	if (schoolOptions.length < 1) {
		schoolOptions.push({
			schoolId: resolvedSchoolId,
			schoolName: typeof SCHOOL_NAME !== "undefined" ? SCHOOL_NAME : "School"
		});
	}
	resolvedSchoolId = resolvedSchoolId || schoolOptions[0].schoolId || 0;
	return {
		selectedSchoolId: resolvedSchoolId,
		schoolSettingses: schoolOptions,
		pgsettings: {},
		paymentGatewayNames: [],
		schoolSettingsLms: {},
		schoolSettingsOffice: {},
		schoolSettingsLinks: {},
		schoolSettingsMails: {},
		schoolSettingFeedback: {},
		lmsProvideres: [],
		roleLms: [],
		sessionList: [],
		showSettingTab: resolvedSchoolId == 1,
		showAdmissionCycleTab: resolvedSchoolId == 5
	};
}

function renderSchoolSettingDashboard(title, roleAndModuleParam, schoolId, userId, userRole) {
	ROLE_MODULE = roleAndModuleParam;
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	window.schoolSettingPageState.title = title;
	var data = getSchoolSettingDefaultData(schoolId);
	data.selectedSchoolId = parseInt(schoolId, 10) || data.selectedSchoolId;
	window.schoolSettingPageState.data = data;
	$("#dashboardContentInHTML").html(getSchoolSettingDashboardHtml(title, data));
	schoolSettingPageLoadEvent(data);
}

function schoolSettingPageLoadEvent(data) {
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	window.schoolSettingPageState.data = data;
	bindSchoolSettingEvents();
	initializeSchoolSettingUIPlugins();
	if (data && data.schoolSettingsTechnical) {
		renderSchoolSettingTechnicalData(data.schoolSettingsTechnical);
	}
	if (data && data.schoolSettingsOffice) {
		renderSchoolSettingOfficeData(data.schoolSettingsOffice);
	}
	if (data && data.schoolSettingsLinks) {
		renderSchoolSettingLinksData(data.schoolSettingsLinks);
	}
	if (data && data.schoolSettingsMails) {
		renderSchoolSettingMailsData(data.schoolSettingsMails);
	}
	if (data && data.schoolSettingFeedback) {
		renderSchoolSettingFeedbackData(data.schoolSettingFeedback);
	}
	loadSchoolSettingPageData();
	getSchoolSettingData("STG");
}

function bindSchoolSettingEvents() {
	$("#schoolSettingForm .ss-nav-list .ss-nav-link[data-tab]").off("click").on("click", function() {
		getSchoolSettingData($(this).attr("data-tab"));
	});

	// Setting table search
	$(document).off("input.settingSearch", "#settingTableSearch").on("input.settingSearch", "#settingTableSearch", function() {
		applySettingTableSearch();
	});
	$(document).off("click.settingSearchClear", "#settingTableSearchClear").on("click.settingSearchClear", "#settingTableSearchClear", function() {
		$("#settingTableSearch").val("").trigger("input");
	});
	$("#schoolSettingForm").off("click.schoolSettingOfficeSubTab", "#schoolOfficeTabBtn").on("click.schoolSettingOfficeSubTab", "#schoolOfficeTabBtn", function() {
		openSchoolSettingsSubTab("OFFICE");
		return false;
	});
	$("#schoolSettingForm").off("click.schoolSettingLinksSubTab", "#schoolLinksTabBtn").on("click.schoolSettingLinksSubTab", "#schoolLinksTabBtn", function() {
		openSchoolSettingsSubTab("SL");
		return false;
	});
	$("#schoolSettingForm").off("click.schoolSettingMailsSubTab", "#schoolMailsTabBtn").on("click.schoolSettingMailsSubTab", "#schoolMailsTabBtn", function() {
		openSchoolSettingsSubTab("SM");
		return false;
	});
	$("#schoolSettingForm").off("click.schoolSettingFeedbackIntegrationSubTab", "#schoolFeedbackTabBtn").on("click.schoolSettingFeedbackIntegrationSubTab", "#schoolFeedbackTabBtn", function() {
		openSchoolSettingsIntegrationSubTab("FB");
		return false;
	});
	$("#schoolSettingForm").off("click.schoolSettingPgIntegrationSubTab", "#schoolIntegrationPgTabBtn").on("click.schoolSettingPgIntegrationSubTab", "#schoolIntegrationPgTabBtn", function() {
		openSchoolSettingsIntegrationSubTab("IPG");
		return false;
	});
	$("#schoolSettingForm").off("click.settingAllDataList", "#settingAllDataTabBtn").on("click.settingAllDataList", "#settingAllDataTabBtn", function() {
		openSchoolSettingDataSubTab("LIST", true);
		return false;
	});
	$("#schoolSettingForm").off("click.settingAllDataAdd", "#settingAddDataTabBtn").on("click.settingAllDataAdd", "#settingAddDataTabBtn", function() {
		openSchoolSettingDataSubTab("ADD");
		return false;
	});
	$("#schoolSettingForm").off("click.settingAllDataCancel", "#cancelForm").on("click.settingAllDataCancel", "#cancelForm", function() {
		openSchoolSettingDataSubTab("LIST", false);
		return false;
	});
	$("#schoolSettingForm").off("click.settingAllDataSave", "#settingDataSaveBtn").on("click.settingAllDataSave", "#settingDataSaveBtn", function() {
		if (typeof saveSetting === "function") {
			saveSetting("schoolSettingForm");
		} else {
			showMessageTheme2(0, "Save action is currently unavailable. Please refresh and try again.", "", true);
		}
		return false;
	});

	$("#schoolSettingForm").off("click.feeGradeSubTab", ".FeeGrade").on("click.feeGradeSubTab", ".FeeGrade", function() {
		showSchoolSettingGradeSubTab(true);
		return false;
	});
	$("#schoolSettingForm").off("click.feeApplyGradeSubTab", ".FeeApplyGrade").on("click.feeApplyGradeSubTab", ".FeeApplyGrade", function() {
		showSchoolSettingGradeSubTab(false);
		loadSchoolSettingActiveFeePlan();
		return false;
	});
	$("#schoolSettingForm").off("click.gradeSearch", "#gradeSearch").on("click.gradeSearch", "#gradeSearch", function() {
		searchSchoolSettingStandardGrade();
		return false;
	});
	$("#schoolSettingForm").off("click.addStandardFee", "#addFormHide").on("click.addStandardFee", "#addFormHide", function() {
		$("#standardFeeAddDiv").removeClass("d-none");
		$(".standardFeeStructureTableWrapper").addClass("d-none");
		return false;
	});
	$("#schoolSettingForm").off("click.cancelStandardFee", "#formHide").on("click.cancelStandardFee", "#formHide", function() {
		$("#standardFeeAddDiv").addClass("d-none");
		$(".standardFeeStructureTableWrapper").removeClass("d-none");
		return false;
	});
	$("#schoolSettingForm").off("click.saveStandardFee", "#saveStandardFeeData").on("click.saveStandardFee", "#saveStandardFeeData", function() {
		if (typeof getSavePlanData === "function") {
			getSavePlanData("schoolSettingForm");
		} else {
			showMessageTheme2(0, "Save action is currently unavailable. Please refresh and try again.", "", true);
		}
		return false;
	});
	$("#schoolSettingForm").off("click.saveApplyGradeFee", "#saveApplyGradeFee").on("click.saveApplyGradeFee", "#saveApplyGradeFee", function() {
		if (typeof sendHolidayActivWarning === "function") {
			return sendHolidayActivWarning("Are you sure you want to Apply?", "saveApplyPlan()");
		}
		if (typeof saveApplyPlan === "function") {
			saveApplyPlan();
		}
		return false;
	});
	$("#schoolSettingForm").off("change.standardGradeId", "#standardGradeId").on("change.standardGradeId", "#standardGradeId", function() {
		getSchoolSettingLearningPlanOptions($(this).val());
	});
	$("#schoolSettingForm").off("change.gradePlan", "#gradePlan").on("change.gradePlan", "#gradePlan", function() {
		getSchoolSettingLearningPlanOptions($(this).val());
	});
	$("#schoolSettingForm").off("change.standardGradeIdOption", "#standardGradeIdOption").on("change.standardGradeIdOption", "#standardGradeIdOption", function() {
		refreshSchoolSettingGradeOptions();
	});
	$("#schoolSettingForm").off("change.learningPlan", "#learningPlan").on("change.learningPlan", "#learningPlan", function() {
		refreshSchoolSettingGradeOptions();
	});
	$("#schoolSettingForm").off("input.halfFee", "#regFull, #crFull, #advFull, #honFull, #apFull").on("input.halfFee", "#regFull, #crFull, #advFull, #honFull, #apFull", function() {
		var halfId = $(this).attr("id").replace("Full", "Half");
		var fullFee = parseFloat($(this).val());
		$("#" + halfId).val(isNaN(fullFee) ? "" : (fullFee / 2).toFixed(2));
	});

	$("#schoolSettigsSelection").off("change").on("change", function() {
		if (!window.schoolSettingPageState) {
			window.schoolSettingPageState = {};
		}
		if (!window.schoolSettingPageState.data) {
			window.schoolSettingPageState.data = {};
		}
		window.schoolSettingPageState.data.selectedSchoolId = $(this).val();
		$("#errMsg").text("");
		getSchoolSettingDetails();
	});

	$("#lmsProviderId").off("change").on("change", function() {
		getSchoolSettingLmsDetails($(this).val());
	});

	$("#refreshTechnicalSettings").off("click").on("click", function() {
		getSchoolSettingTechnicalDetails();
	});

	$("#refreshOfficeSettings").off("click").on("click", function() {
		getSchoolSettingOfficeDetails();
	});

	$("#apiCallDetailsSearch").off("click").on("click", function() {
		applyApiCallDetailsClientFilterAndRender();
	});

	$("#apiCallDetailsReset").off("click").on("click", function() {
		if (!window.schoolSettingPageState) {
			window.schoolSettingPageState = {};
		}
		window.schoolSettingPageState.apiCallDetailsSelectedVendor = "";
		window.schoolSettingPageState.apiCallDetailsSelectedStatus = "";
		window.schoolSettingPageState.apiCallDetailsSelectedLimit = 250;
		if ($("#apiCallVendorFilter").length) {
			$("#apiCallVendorFilter").val("");
			if ($("#apiCallVendorFilter").data("select2")) {
				$("#apiCallVendorFilter").trigger("change");
			}
		}
		if ($("#apiCallStatusFilter").length) {
			$("#apiCallStatusFilter").val("");
			if ($("#apiCallStatusFilter").data("select2")) {
				$("#apiCallStatusFilter").trigger("change");
			}
		}
		if ($("#apiCallPageFilter").length) {
			$("#apiCallPageFilter").val("250");
			if ($("#apiCallPageFilter").data("select2")) {
				$("#apiCallPageFilter").trigger("change");
			}
		}
		applyApiCallDetailsClientFilterAndRender();
	});

	$(document).off("click.logSub", "#logSubApiCallDetails").on("click.logSub", "#logSubApiCallDetails", function() {
		// Keep sub-head visible and just reveal the content.
		if ($("#apiCallDetailsDiv").length) {
			$("#apiCallDetailsDiv").show();
		}
		// Load base data (once) and render.
		getSchoolSettingApiCallDetailsList(false);
	});

	// Persist current selections (select2 sometimes reports empty right after DOM updates).
	$(document)
		.off("change.apiCall", "#apiCallVendorFilter")
		.on("change.apiCall", "#apiCallVendorFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedVendor = ($(this).val() || "");
		})
		.off("select2:select.apiCall", "#apiCallVendorFilter")
		.on("select2:select.apiCall", "#apiCallVendorFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedVendor = ($(this).val() || "");
		});

	$(document)
		.off("change.apiCall", "#apiCallStatusFilter")
		.on("change.apiCall", "#apiCallStatusFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedStatus = ($(this).val() || "");
		})
		.off("select2:select.apiCall", "#apiCallStatusFilter")
		.on("select2:select.apiCall", "#apiCallStatusFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedStatus = ($(this).val() || "");
		});

	$(document)
		.off("change.apiCall", "#apiCallPageFilter")
		.on("change.apiCall", "#apiCallPageFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedLimit = parseInt($(this).val(), 10) || 250;
			applyApiCallDetailsClientFilterAndRender();
		})
		.off("select2:select.apiCall", "#apiCallPageFilter")
		.on("select2:select.apiCall", "#apiCallPageFilter", function() {
			window.schoolSettingPageState = window.schoolSettingPageState || {};
			window.schoolSettingPageState.apiCallDetailsSelectedLimit = parseInt($(this).val(), 10) || 250;
			applyApiCallDetailsClientFilterAndRender();
		});
}

function initializeSchoolSettingUIPlugins() {
	if ($("#schoolSettigsSelection").length) {
		$("#schoolSettigsSelection").select2({
			theme: "bootstrap4"
		});
	}
	$("#paymentGateway, #gatewayMode, #pgStatus, #lmsProviderId, #schoolLmsStatus, #sessionList, #admissionStatus, #standardGradeId, #standardGradeIdOption, #allGradeId, #learningPlan, #standardId, #paymode, #sfStatus, #gradePlan, #gradePlanOption, #activated, #schoolType").each(function() {
		if ($(this).length) {
			var dropdownParent = $(this).closest(".modal");
			$(this).select2({
				theme: "bootstrap4",
				dropdownParent: dropdownParent.length ? dropdownParent : $(document.body)
			});
		}
	});
	$("#apiCallVendorFilter, #apiCallStatusFilter").each(function() {
		if ($(this).length) {
			$(this).select2({
				theme: "bootstrap4",
				dropdownParent: "#schoolSettingForm"
			});
		}
	});
	$("#apiCallPageFilter").each(function() {
		if ($(this).length) {
			$(this).select2({
				theme: "bootstrap4",
				dropdownParent: "#schoolSettingForm"
			});
		}
	});
	$("#semesterStartDate1, #semesterEndDate1, #semesterStartDate2, #semesterEndDate2, #LateAppFeeDate, #LateAppFeeDateEnd").datepicker({
		autoclose: true,
		format: "mm-dd-yyyy"
	});
}

async function loadSchoolSettingPageData() {
	await getSchoolSettingPaymentGatewayDetails();
	await getSchoolSettingAllDataList();
	await getSchoolSettingLmsDetails();
}

function renderSchoolSettingAllDataTable(details) {
	// cache full list for client-side search
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	window.schoolSettingPageState.settingAllDataList = details || [];
	applySettingTableSearch();
}

function applySettingTableSearch() {
	var allList = (window.schoolSettingPageState && window.schoolSettingPageState.settingAllDataList) || [];
	var query = ($("#settingTableSearch").val() || "").trim().toLowerCase();

	var filtered = query
		? allList.filter(function(row) {
			return (
				String(row.metaType  || "").toLowerCase().indexOf(query) > -1 ||
				String(row.metaKey   || "").toLowerCase().indexOf(query) > -1 ||
				String(row.metaValue || "").toLowerCase().indexOf(query) > -1
			);
		})
		: allList;

	$("#settingTable tbody").html(getSchoolSettingAllDataTableRows(filtered));

	if (filtered.length === 0 && query) {
		$("#settingTableNoResult").show();
		$("#settingTable").hide();
	} else {
		$("#settingTableNoResult").hide();
		$("#settingTable").show();
	}
}

async function getSchoolSettingAllDataList() {
	var responseData = null;
	try {
		responseData = await getSchoolSettingAllData();
	} catch (error) {
		if ($("#settingTable tbody").length) {
			$("#settingTable tbody").html("");
		}
		showMessageTheme2(0, "Unable to load setting data right now. Please try again.", "", true);
		return;
	}
	var details = getSchoolSettingAllDataRows(responseData);
	if (!$.isArray(details)) {
		$("#settingTable tbody").html("");
		showMessageTheme2(0, getActualErrorMessage(responseData, null, null, "No setting data available."), "", true);
		return;
	}
	renderSchoolSettingAllDataTable(details);
}

function getSchoolSettingAllData() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId(),
		lmsProviderId: ""
	};
	return callCommonAjax({
		method: "POST",
		url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-settings",
		body: payloadData,
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
}

function getSchoolSettingAllDataRows(responseData) {
	if ($.isArray(responseData)) {
		return responseData;
	}
	if (responseData && $.isArray(responseData.details)) {
		return responseData.details;
	}
	if (responseData && $.isArray(responseData.data)) {
		return responseData.data;
	}
	return null;
}

function renderSchoolSettingPaymentGatewayData(details) {
	var paymentGatewaySettings = details && details.paymentGatewaySettings ? details.paymentGatewaySettings : {};
	var paymentGateways = details && details.paymentGateways ? details.paymentGateways : [];
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.pgsettings = paymentGatewaySettings;
	window.schoolSettingPageState.data.paymentGatewayNames = paymentGateways;
	renderSchoolSettingPaymentGatewayFields(paymentGatewaySettings, paymentGateways);
}

function renderSchoolSettingPaymentGatewayFields(paymentGatewaySettings, paymentGateways) {
	if ($("#paymentGateway").length) {
		var selectedGateway = paymentGatewaySettings && paymentGatewaySettings.gatewayName ? paymentGatewaySettings.gatewayName : $("#paymentGateway").val();
		$("#paymentGateway").html(getSchoolSettingGatewayOptions(paymentGateways, selectedGateway));
		if (selectedGateway) {
			$("#paymentGateway").val(String(selectedGateway));
		}
	}
	if ($("#endPointUrl").length) {
		$("#endPointUrl").val((paymentGatewaySettings && paymentGatewaySettings.endpointUrl) || "");
	}
	if ($("#merchantEmail").length) {
		$("#merchantEmail").val((paymentGatewaySettings && paymentGatewaySettings.merchantEmail) || "");
	}
	if ($("#secretKey").length) {
		$("#secretKey").val((paymentGatewaySettings && paymentGatewaySettings.secretKey) || "");
	}
	if ($("#clientId").length) {
		$("#clientId").val((paymentGatewaySettings && paymentGatewaySettings.clientId) || "");
	}
	if ($("#paymentModeIp").length) {
		$("#paymentModeIp").val((paymentGatewaySettings && paymentGatewaySettings.paymentModeIp) || "");
	}
	if ($("#gatewayMode").length) {
		$("#gatewayMode").val((paymentGatewaySettings && paymentGatewaySettings.gatewayMode) || "TEST");
	}
	if ($("#pgStatus").length) {
		$("#pgStatus").val(paymentGatewaySettings && paymentGatewaySettings.active == "Y" ? "ACTIVE" : "INACTIVE");
	}
	if ($("#paymentGateway").data("select2")) {
		$("#paymentGateway").trigger("change.select2");
	}
	if ($("#gatewayMode").data("select2")) {
		$("#gatewayMode").trigger("change.select2");
	}
	if ($("#pgStatus").data("select2")) {
		$("#pgStatus").trigger("change.select2");
	}
}

async function getSchoolSettingPaymentGatewayDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId(),
		pgName: ""
	};
	var responseData = await callCommonAjax({
		method: "POST",
		url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-pg",
		body: payloadData,
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!responseData || responseData.status != "1" || !responseData.details) {
		return;
	}
	renderSchoolSettingPaymentGatewayData(responseData.details);
}

function renderSchoolSettingLmsData(details) {
	var schoolSettingsLms = details && details.schoolSettingsLms ? details.schoolSettingsLms : {};
	var lmsProviders = details && details.lmsProviders ? details.lmsProviders : [];
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	if (!Array.isArray(lmsProviders) || lmsProviders.length < 1) {
		lmsProviders = window.schoolSettingPageState.data.lmsProvideres || [];
	}
	window.schoolSettingPageState.data.schoolSettingsLms = schoolSettingsLms;
	window.schoolSettingPageState.data.lmsProvideres = lmsProviders;
	renderSchoolSettingLmsFields(schoolSettingsLms, lmsProviders);
}

function renderSchoolSettingLmsFields(schoolSettingsLms, lmsProviders) {
	if ($("#lmsProviderId").length) {
		var selectedProviderId = schoolSettingsLms && schoolSettingsLms.lmsProviderId ? schoolSettingsLms.lmsProviderId : $("#lmsProviderId").val();
		$("#lmsProviderId").html(getSchoolSettingLmsProviderOptions(lmsProviders, selectedProviderId));
		if (selectedProviderId) {
			$("#lmsProviderId").val(String(selectedProviderId));
		}
	}
	if ($("#domainId").length) {
		$("#domainId").val((schoolSettingsLms && schoolSettingsLms.domainId) || "");
	}
	if ($("#domainName").length) {
		$("#domainName").val((schoolSettingsLms && schoolSettingsLms.domainName) || "");
	}
	if ($("#userSpace").length) {
		$("#userSpace").val((schoolSettingsLms && schoolSettingsLms.userSpace) || "");
	}
	if ($("#lmsLoginUrl").length) {
		$("#lmsLoginUrl").val((schoolSettingsLms && schoolSettingsLms.lmsLoginUrl) || "");
	}
	if ($("#prefixStudent").length) {
		$("#prefixStudent").val((schoolSettingsLms && schoolSettingsLms.prefixStudent) || "");
	}
	if ($("#prefixTeacher").length) {
		$("#prefixTeacher").val((schoolSettingsLms && schoolSettingsLms.prefixTeacher) || "");
	}
	if ($("#prefixAdmin").length) {
		$("#prefixAdmin").val((schoolSettingsLms && schoolSettingsLms.prefixAdmin) || "");
	}
	if ($("#schoolLmsStatus").length) {
		$("#schoolLmsStatus").val(schoolSettingsLms && schoolSettingsLms.active == "Y" ? "ACTIVE" : "INACTIVE");
	}
	if ($("#lmsProviderId").data("select2")) {
		$("#lmsProviderId").trigger("change.select2");
	}
	if ($("#schoolLmsStatus").data("select2")) {
		$("#schoolLmsStatus").trigger("change.select2");
	}
}

async function getSchoolSettingLmsDetails(lmsProviderId) {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	if (lmsProviderId) {
		payloadData.lmsProviderId = String(lmsProviderId);
	}
	var responseData = await callCommonAjax({
		method: "POST",
		url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-lms",
		body: payloadData,
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!responseData || responseData.status != "1" || !responseData.details) {
		return;
	}
	renderSchoolSettingLmsData(responseData.details);
}

function renderSchoolSettingRoleData(roleLms) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.roleLms = roleLms || [];
	if ($("#roleLms tbody").length) {
		$("#roleLms tbody").html(getLmsRoleMappingRows(roleLms || []));
	}
}

function renderSchoolSettingSessionData(sessionList) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.sessionList = sessionList || [];
	if ($("#sessionList").length) {
		$("#sessionList").html(getSchoolSettingSimpleOptions(sessionList || [], $("#sessionList").val()));
	}
	if ($("#sessionList").data("select2")) {
		$("#sessionList").trigger("change.select2");
	}
}

async function getSchoolSettingRoleDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData = await callCommonAjax({
		method: "POST",
		url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-roles",
		body: payloadData,
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!responseData || responseData.status != "1" || !responseData.details) {
		return;
	}
	renderSchoolSettingRoleData(responseData.details);
}

function getSchoolSettingData(tabCode) {
	var activeMainTabCode = getSchoolSettingMainTabCode(tabCode);
	$("#schoolSettingForm .ss-nav-link[data-tab]").removeClass("ss-nav-link--active");
	$('#schoolSettingForm .ss-nav-link[data-tab="' + activeMainTabCode + '"]').addClass("ss-nav-link--active");
	// keep icon colour in sync
	$("#schoolSettingForm .ss-nav-link[data-tab]").find(".ss-nav-icon").css({background: "", color: ""});
	$('#schoolSettingForm .ss-nav-link[data-tab="' + activeMainTabCode + '"]').find(".ss-nav-icon").css({background: "#e5f6ec", color: "#27ae60"});
	$("#errMsg").text("");
	$("#paymentGatewayInfoDiv, #lmsSchoolMappingInfoDiv, #lmsRoleMappingInfoDiv, #cycleIntakeInfoDiv, #standardFeeInfoDiv, #settingAllData, #apiCallDetailsDiv, #LogDiv, #templateDiv, #sessionDiv, #TechnicalDiv, #SchoolSettingsDiv, #IntegrationMainDiv, #IntegrationPaymentGatewayDiv, #SchoolFeedbackDiv, #SchoolWorkflowDiv, #SchoolCrmDiv, #GlacierDiv").hide();

	if (tabCode == "PG") {
		$("#IntegrationMainDiv").show();
		openSchoolSettingsIntegrationSubTab("IPG");
	} else if (tabCode == "LMSSM") {
		$("#lmsSchoolMappingInfoDiv").show();
		getSchoolSettingLmsDetails(37);
	} else if (tabCode == "LMSRM") {
		$("#lmsRoleMappingInfoDiv").show();
		getSchoolSettingRoleDetails();
	} else if (tabCode == "CI") {
		$("#cycleIntakeInfoDiv").show();
	} else if (tabCode == "SF") {
		$("#standardFeeInfoDiv").show();
		showSchoolSettingGradeSubTab(true);
		initSchoolSettingGradeFeeTab();
	} else if (tabCode == "STG") {
		$("#settingAllData").show();
		openSchoolSettingDataSubTab("LIST", true);
	} else if (tabCode == "API_CALL_DETAILS") {
		// Backward compatibility: API Call Details lives under LOG now.
		$("#LogDiv").show();
		$("#apiCallDetailsDiv").show();
		getSchoolSettingApiCallDetailsList(true);
	} else if (tabCode == "TECH") {
		$("#TechnicalDiv").show();
		getSchoolSettingTechnicalDetails();
	} else if (tabCode == "SS") {
		$("#SchoolSettingsDiv").show();
		openSchoolSettingsSubTab("OFFICE");
	} else if (tabCode == "OFFICE") {
		$("#SchoolSettingsDiv").show();
		openSchoolSettingsSubTab("OFFICE");
	} else if (tabCode == "SL") {
		$("#SchoolSettingsDiv").show();
		openSchoolSettingsSubTab("SL");
	} else if (tabCode == "SM") {
		$("#SchoolSettingsDiv").show();
		openSchoolSettingsSubTab("SM");
	} else if (tabCode == "INTEGRATION") {
		$("#IntegrationMainDiv").show();
		openSchoolSettingsIntegrationSubTab("IPG");
	} else if (tabCode == "FB") {
		$("#IntegrationMainDiv").show();
		openSchoolSettingsIntegrationSubTab("FB");
	} else if (tabCode == "WF") {
		$("#IntegrationMainDiv").show();
		openSchoolSettingsIntegrationSubTab("WF");
	} else if (tabCode == "IPG") {
		$("#IntegrationMainDiv").show();
		openSchoolSettingsIntegrationSubTab("IPG");
	} else if (tabCode == "LOG") {
		$("#LogDiv").show();
		if ($("#apiCallDetailsDiv").length) {
			$("#apiCallDetailsDiv").hide();
		}
	} else if (tabCode == "GLACIER") {
		$("#GlacierDiv").show();
	}
}

function getSchoolSettingMainTabCode(tabCode) {
	if (tabCode == "OFFICE" || tabCode == "SL" || tabCode == "SM") {
		return "SS";
	}
	if (tabCode == "FB" || tabCode == "WF" || tabCode == "IPG" || tabCode == "PG") {
		return "INTEGRATION";
	}
	return tabCode;
}

function showSchoolSettingGradeSubTab(showGrade) {
	$("#FeeGrade").toggle(!!showGrade);
	$("#FeeApplyGrade").toggle(!showGrade);
	$(".FeeGrade").toggleClass("active", !!showGrade);
	$(".FeeApplyGrade").toggleClass("active", !showGrade);
}

function initSchoolSettingGradeFeeTab() {
	$("#standardFeeStructureTable tbody").html("");
	$("#standardFeeAddDiv").addClass("d-none");
	$(".standardFeeStructureTableWrapper").removeClass("d-none");
	$("#standardGradeId, #learningPlan, #gradePlan").each(function() {
		$(this).val("");
		if ($(this).data("select2")) {
			$(this).trigger("change.select2");
		}
	});
	$("#standardGradeIdOption, #gradePlanOption, #allGradeId, #standardId").each(function() {
		$(this).html("");
		if ($(this).data("select2")) {
			$(this).trigger("change.select2");
		}
	});
	if (typeof getLearningProgramContent === "function") {
		var learningProgramOptions = getLearningProgramContent(getSchoolSettingCurrentSchoolId());
		$("#standardGradeId, #learningPlan, #gradePlan").each(function() {
			$(this).html(learningProgramOptions);
			if ($(this).data("select2")) {
				$(this).trigger("change.select2");
			}
		});
	}
}

function getSchoolSettingLearningPlanOptions(learningPlanValue) {
	if (typeof getLearningPlanName === "function") {
		getLearningPlanName(getSchoolSettingCurrentSchoolId(), learningPlanValue);
	}
}

function refreshSchoolSettingGradeOptions() {
	var learningPlanValue = $("#standardGradeId").val() || $("#learningPlan").val();
	var requiredGrades = (learningPlanValue == "ONE_TO_ONE_FLEX")
		? ["13", "14", "15", "16", "17"]
		: ["N", "KG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
	if (typeof getGrades !== "function" || typeof getGradesData !== "function") {
		return;
	}
	var gradeOptions = getGrades(getGradesData(requiredGrades));
	$("#allGradeId, #standardId").each(function() {
		$(this).html(gradeOptions);
		if ($(this).data("select2")) {
			$(this).trigger("change.select2");
		}
	});
}

function searchSchoolSettingStandardGrade() {
	if (typeof getStandardGrade !== "function") {
		return;
	}
	getStandardGrade(
		getSchoolSettingCurrentSchoolId(),
		$("#standardGradeId").val(),
		$("#standardGradeIdOption").val(),
		$("#allGradeId").val(),
		"standardFeeStructureTable",
		"standardFeeStructureTableWrapper"
	);
}

function loadSchoolSettingActiveFeePlan() {
	if (typeof getActiveFeeData === "function") {
		getActiveFeeData("activeFeePlanTable", false);
	}
}

function openSchoolSettingsSubTab(tabCode) {
	var activeSubTabCode = (tabCode == "SL" || tabCode == "SM") ? tabCode : "OFFICE";
	$("#schoolOfficeTabBtn, #schoolLinksTabBtn, #schoolMailsTabBtn").removeClass("active");
	if (activeSubTabCode == "OFFICE") {
		$("#schoolOfficeTabBtn").addClass("active");
	} else if (activeSubTabCode == "SL") {
		$("#schoolLinksTabBtn").addClass("active");
	} else if (activeSubTabCode == "SM") {
		$("#schoolMailsTabBtn").addClass("active");
	}
	$("#OfficeDiv, #SchoolLinksDiv, #SchoolMailsDiv").hide();

	if (activeSubTabCode == "OFFICE") {
		$("#OfficeDiv").show();
		getSchoolSettingOfficeDetails();
	} else if (activeSubTabCode == "SL") {
		$("#SchoolLinksDiv").show();
		getSchoolSettingLinksDetails();
	} else if (activeSubTabCode == "SM") {
		$("#SchoolMailsDiv").show();
		getSchoolSettingMailsDetails();
	}
}

function openSchoolSettingsIntegrationSubTab(tabCode) {
	var activeSubTabCode = tabCode == "FB" || tabCode == "WF" || tabCode == "CRM" ? tabCode : "IPG";
	$("#schoolIntegrationPgTabBtn, #schoolFeedbackTabBtn, #schoolWorkflowTabBtn, #schoolCrmTabBtn").removeClass("active");
	if (activeSubTabCode == "IPG") {
		$("#schoolIntegrationPgTabBtn").addClass("active");
	}
	if (activeSubTabCode == "FB") {
		$("#schoolFeedbackTabBtn").addClass("active");
	}
	if (activeSubTabCode == "WF") {
		$("#schoolWorkflowTabBtn").addClass("active");
	}
	if (activeSubTabCode == "CRM") {
		$("#schoolCrmTabBtn").addClass("active");
	}
	$("#IntegrationPaymentGatewayDiv, #SchoolFeedbackDiv, #SchoolWorkflowDiv, #SchoolCrmDiv").hide();
	if (activeSubTabCode == "IPG") {
		$("#IntegrationPaymentGatewayDiv").show();
		if ($("#paymentGatewayInfoDiv").length) {
			$("#paymentGatewayInfoDiv").show();
		}
		getSchoolSettingPaymentGatewayDetails();
	}
	if (activeSubTabCode == "FB") {
		$("#SchoolFeedbackDiv").show();
		getSchoolSettingFeedbackDetails();
	}
	if (activeSubTabCode == "WF") {
		$("#SchoolWorkflowDiv").show();
		getSchoolSettingWorkflowLinkDetails();
		getSchoolSettingWorkflowUsersDetails();
		getSchoolSettingWorkflowMessagesDetails();
	}
	if (activeSubTabCode == "CRM") {
		$("#SchoolCrmDiv").show();
		getSchoolSettingCrmDetails();
	}
}

// ── Integration › CRM ────────────────────────────────────────────────────

async function getSchoolSettingCrmDetails() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'school-setting-crm-data'),
		body: {},
		dataType: "json",
		global: false,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	renderSchoolSettingCrmFields(data && data['status'] == '1' ? data.details : {});
	getSchoolSettingCrmLeadSync();
}

/** Small POST to a School Settings › CRM endpoint; null when it can't be reached. */
function callSchoolSettingCrm(path, body) {
	return callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', path),
		body: body || {},
		dataType: "json",
		global: false,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
}

var CRM_SWITCH_NAMES = {
	FB_LEAD_SYNC: "Facebook Lead Ads › Auto lead & demo sync", FB_CRM_MESSAGES: "Facebook Lead Ads › CRM sends messages",
	OTHER_LEAD_SYNC: "Other sources › Auto lead & demo sync", OTHER_CRM_MESSAGES: "Other sources › CRM sends messages",
	B2B_LEAD_SYNC: "B2B › Auto lead & demo sync", B2B_CRM_MESSAGES: "B2B › CRM sends messages",
	SMS_LEAD_MESSAGES: "SMS sends B2C lead and demo messages",
	SMS_B2B_LEAD_MESSAGES: "SMS sends B2B lead and demo messages",
	CRM_LEAD_ASSIGN: "CRM assigns leads",
	LEAD_LIST_NEW_CRM: "B2C Lead List opens the new CRM screen"
};

/** "Sync counselor time": the CRM takes the counselors' weekly slots, date slots and approved leave from the SMS. */
async function syncSchoolSettingCrmCounselorTime(btn) {
	$(btn).prop("disabled", true).text("Syncing…");
	var data = await callSchoolSettingCrm('school-setting-crm-counselor-time');
	$(btn).prop("disabled", false).text("Sync counselor time");
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data.message) || 'Could not sync the counselor time', '', true);
		return;
	}
	var counts = $("#crmTimeSyncCounts").empty();
	[["Counselors synced", data.counselors], ["Schedules changed", data.schedulesChanged], ["Dates with their own hours", data.dateDays],
		["Leave days", data.leaveDays]].forEach(function (c) {
		$("<div class='d-flex justify-content-between border-bottom py-2'>").append($("<span>").text(c[0]), $("<b>").text(c[1] || 0)).appendTo(counts);
	});
	var missing = data.notFound || [];
	$("#crmTimeMissing").toggleClass("d-none", !missing.length);
	$("#crmTimeMissingCount").text(missing.length + (missing.length === 1 ? " user" : " users"));
	$("#crmTimeMissingSearch").val("");
	$("#crmTimeMissingBody").removeClass("show");
	$("#crmTimeMissing .crm-fold").attr("aria-expanded", "false");
	$("#crmTimeMissingList").empty().append(missing.map(function (email) { return $("<li>").text(email); }));
	$("#crmTimeSyncModal").modal("show");
}

function filterSchoolSettingCrmMissing() {
	var q = $.trim($("#crmTimeMissingSearch").val()).toLowerCase();
	$("#crmTimeMissingList li").each(function () {
		$(this).toggleClass("d-none", $(this).text().toLowerCase().indexOf(q) < 0);
	});
}

/** Copies the emails the search leaves in the list. */
function copySchoolSettingCrmMissing() {
	copySchoolSettingCrmText($("#crmTimeMissingList li:not(.d-none)").map(function () { return $(this).text(); }).get().join("\n"),
		'Emails copied', 'Copy is not available here; select the emails and copy them by hand', "#crmTimeSyncModal");
}

/** The CRM switches are kept here; the CRM reads the sync ones. */
async function getSchoolSettingCrmLeadSync() {
	renderSchoolSettingCrmSwitches(await callSchoolSettingCrm('school-setting-crm-lead-sync'));
}

async function saveSchoolSettingCrmSwitch(input) {
	var body = {};
	body[input.id] = input.checked;
	var data = await callSchoolSettingCrm('save-school-setting-crm-lead-sync', body);
	if (!data || data['status'] != '1') {
		input.checked = !input.checked;
		showMessageTheme2(0, (data && data.message) || 'Could not save the switch', '', true);
		return;
	}
	renderSchoolSettingCrmSwitches(data);
	showMessageTheme2(1, CRM_SWITCH_NAMES[input.id] + " is " + (input.checked ? "on" : "off"), '', true);
}

function renderSchoolSettingCrmSwitches(data) {
	var ok = data && data['status'] == '1';
	var sw = (ok && data.switches) || {};
	Object.keys(CRM_SWITCH_NAMES).forEach(function (key) {
		$("#" + key).prop("checked", sw[key] === true).prop("disabled", !ok);
	});
	["FB", "OTHER", "B2B"].forEach(function (s) {
		// sync off but the CRM sends the messages: nobody messages these leads
		$("#" + s + "_LEAD_SYNC_warn").toggleClass("d-none", !(sw[s + "_LEAD_SYNC"] === false && sw[s + "_CRM_MESSAGES"] === true));
	});
	$("#crmSwitchLogList").data("log", ((ok && data.log) || []).slice().reverse());
	drawSchoolSettingCrmLog();
}

/** Switch changes by day, newest first: the latest few until "Show all". */
function drawSchoolSettingCrmLog() {
	var latest = 7;
	var table = $("#crmSwitchLogList").empty();
	var log = table.data("log") || [];
	var all = table.data("all") === true;
	var lastDay = null;
	log.slice(0, all ? log.length : latest).forEach(function (e) {
		var when = schoolSettingCrmWhen(e.at);
		if (when.day !== lastDay) {
			$("<tr>").append($("<th colspan='4'>").text(when.day)).appendTo(table);
			lastDay = when.day;
		}
		var name = (CRM_SWITCH_NAMES[e.key] || e.key).split(" › ");
		var label = $("<td>").text(name.pop());
		if (name.length) label.prepend($("<span class='text-muted'>").text(name[0] + " › "));
		$("<tr>").append($("<td class='crm-log-time text-muted'>").text(when.time), label,
			$("<td class='crm-log-state'>").append($("<span class='crm-pill'>").toggleClass("on", e.to === true).text(e.to ? "Turned on" : "Turned off")),
			$("<td class='text-muted text-right d-none d-sm-table-cell'>").text(e.by)).appendTo(table);
	});
	if (!log.length) $("<tr>").append($("<td class='text-muted'>").text("No changes yet")).appendTo(table);
	var last = log.length ? schoolSettingCrmWhen(log[0].at) : null;
	$("#crmSwitchLogLast").text(last ? "Last: " + last.day + " " + last.time : "");
	$("#crmSwitchLogMore").toggleClass("d-none", log.length <= latest).find("button").text(all ? "Show less" : "Show all " + log.length);
}

function toggleSchoolSettingCrmLog() {
	var table = $("#crmSwitchLogList");
	table.data("all", table.data("all") !== true);
	drawSchoolSettingCrmLog();
}

/** {day: "Sun, 27 Dec 2026", time: "7:33 PM"} in the viewer's own time. */
function schoolSettingCrmWhen(at) {
	var d = new Date(at);
	var part = function (o) { return d.toLocaleString("en-US", o); };
	return {
		day: part({ weekday: "short" }) + ", " + d.getDate() + " " + part({ month: "short" }) + " " + d.getFullYear(),
		time: part({ hour: "numeric", minute: "2-digit" })
	};
}

/** The eye: shows the typed key, or the saved one (read from the server), and hides it again. */
async function toggleSchoolSettingCrmKey(id, which) {
	var input = $("#" + id);
	var eye = $("#" + id + "Eye");
	if (input.attr("type") === "text") {
		if (input.data("revealed")) input.val("").data("revealed", false);
		input.attr("type", "password");
		eye.removeClass("fa-eye-slash").addClass("fa-eye");
		return;
	}
	if (!$.trim(input.val() || "")) {
		var key = await revealSchoolSettingCrmKey(which);
		if (!key) return;
		input.val(key).data("revealed", key);
	}
	input.attr("type", "text");
	eye.removeClass("fa-eye").addClass("fa-eye-slash");
}

async function revealSchoolSettingCrmKey(which) {
	var data = await callSchoolSettingCrm('reveal-school-setting-crm-key', { which: which });
	if (!data || data['status'] != '1' || !data.key) {
		showMessageTheme2(0, which === 'sync' && $("#crmSyncKey").data("set")
			? 'This key was made before keys could be shown again. Make a new one.' : 'No key is saved yet', '', true);
		return null;
	}
	return data.key;
}

function newSchoolSettingCrmSyncKey() {
	if (!$("#crmSyncKey").data("set")) { // no key saved yet, so the CRM has nothing to lose
		return makeSchoolSettingCrmSyncKey();
	}
	$("#crmSyncKeyConfirmModal").modal("show");
	return false;
}

async function makeSchoolSettingCrmSyncKey() {
	$("#crmSyncKeyConfirmModal").modal("hide");
	var data = await callSchoolSettingCrm('new-school-setting-crm-sync-key');
	if (!data || data['status'] != '1' || !data.key) {
		showMessageTheme2(0, (data && data.message) || 'Could not make the API key', '', true);
		return false;
	}
	renderSchoolSettingCrmSyncKey(data.details || {});
	$("#crmSyncKey").val(data.key).data("revealed", data.key).attr("type", "text");
	$("#crmSyncKeyEye").removeClass("fa-eye").addClass("fa-eye-slash");
	showMessageTheme2(1, data.message, '', true);
	return false;
}

async function copySchoolSettingCrmSyncKey() {
	var key = $.trim($("#crmSyncKey").val() || "") || await revealSchoolSettingCrmKey('sync');
	if (!key) return;
	copySchoolSettingCrmText(key, 'Key copied', 'Copy is not available here; use the eye and copy the key by hand', 'body');
}

/** {@code holder}: where the copy box goes; an open popup keeps the focus inside itself. */
function copySchoolSettingCrmText(text, done, failed, holder) {
	if (navigator.clipboard) {
		navigator.clipboard.writeText(text).then(function () {
			showMessageTheme2(1, done, '', true);
		});
		return;
	}
	// plain http pages have no navigator.clipboard; the old copy command still works there
	var box = $('<textarea readonly style="position:fixed;top:0;left:0;opacity:0"></textarea>').val(text).appendTo(holder);
	box[0].select();
	var copied = false;
	try { copied = document.execCommand('copy'); } catch (e) { }
	box.remove();
	showMessageTheme2(copied ? 1 : 0, copied ? done : failed, '', true);
}

function renderSchoolSettingCrmFields(details) {
	var settings = details || {};
	$("#crmBaseUrl").val(settings.baseUrl || "");
	["crmApiKey", "crmBridgeKey", "crmSsoSecret"].forEach(hideSchoolSettingCrmKey);
	$("#crmWebUrl").val(settings.webUrl || "");
	$("#crmWebUrlHint").text(settings.workspace ? "Workspace (from the CRM): " + settings.workspace
		: "The CRM address users open, not the API URL.");
	$("#crmSsoSecret").attr("placeholder", settings.ssoSecretSet
		? "Saved " + (settings.ssoSecretHint || "") + " (leave blank to keep)" : "At least 32 characters");
	renderSchoolSettingCrmSyncKey(settings);
	$("#crmBridgeKey").attr("placeholder", settings.bridgeKeySet
		? "Saved " + (settings.bridgeKeyHint || "") + " (leave blank to keep)" : "At least 16 characters");
	if (settings.apiKeySet) {
		$("#crmApiKey").attr("placeholder", "Saved " + (settings.apiKeyHint || "") + " (leave blank to keep)");
		$("#crmApiKeyHint").text(settings.fromServer
			? "Taken from the server settings. Saving here replaces them."
			: "A key is saved; the eye shows it. Paste a new one only to replace it.");
	} else {
		$("#crmApiKey").attr("placeholder", "Paste the key from the CRM");
		$("#crmApiKeyHint").text("Create it in the CRM › Settings › APIs and paste it here.");
	}
}

function getSchoolSettingCrmRequest() {
	return {
		baseUrl: $.trim($("#crmBaseUrl").val() || ""),
		// a shown saved key is not a new one; a key typed or pasted over it is
		apiKey: typedSchoolSettingCrmKey("crmApiKey"),
		bridgeKey: typedSchoolSettingCrmKey("crmBridgeKey"),
		webUrl: $.trim($("#crmWebUrl").val() || ""),
		ssoSecret: typedSchoolSettingCrmKey("crmSsoSecret")
	};
}

/** A random 48-character sign-in secret, shown so it can be copied into the CRM; saved with Save. */
function newSchoolSettingCrmSsoSecret() {
	var chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
	var bytes = new Uint8Array(48);
	window.crypto.getRandomValues(bytes);
	var secret = Array.prototype.map.call(bytes, function (b) { return chars[b % chars.length]; }).join("");
	$("#crmSsoSecret").val(secret).data("revealed", false).attr("type", "text");
	$("#crmSsoSecretEye").removeClass("fa-eye").addClass("fa-eye-slash");
	showMessageTheme2(1, 'Secret made. Copy it into the CRM, then Save here.', '', true);
}

function hideSchoolSettingCrmKey(id) {
	$("#" + id).val("").attr("type", "password").data("revealed", false);
	$("#" + id + "Eye").removeClass("fa-eye-slash").addClass("fa-eye");
}

function renderSchoolSettingCrmSyncKey(settings) {
	hideSchoolSettingCrmKey("crmSyncKey");
	$("#crmSyncKey").data("set", settings.syncKeySet === true).attr("placeholder", settings.syncKeySet
		? "Saved " + (settings.syncKeyHint || "") : "No key yet");
	$("#crmSyncKeyNew").text(settings.syncKeySet ? "New API key" : "Generate API key");
}

function typedSchoolSettingCrmKey(id) {
	var typed = $.trim($("#" + id).val() || "");
	return typed === $("#" + id).data("revealed") ? "" : typed;
}

async function saveSchoolSettingCrmData() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-crm-data'),
		body: getSchoolSettingCrmRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save the CRM settings', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingCrmFields(data.details);
	getSchoolSettingCrmLeadSync(); // the switch is read through the CRM, so it works once the URL and key are saved
	return false;
}

async function testSchoolSettingCrmConnection() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'test-school-setting-crm'),
		body: getSchoolSettingCrmRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not reach the CRM', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	return false;
}

// ── Integration › Workflow ──────────────────────────────────────────────

async function getSchoolSettingWorkflowDetails() {
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: getURLForHTML('dashboard', 'school-setting-workflow-data'),
			body: {},
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingWorkflowFields({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingWorkflowFields({});
		return;
	}
	renderSchoolSettingWorkflowFields(responseData.details);
}

function renderSchoolSettingWorkflowFields(details) {
	var settings = details && typeof details === "object" ? details : {};
	$("#workflowEnabled").prop("checked", settings.enabled === true);
	$("#workflowBaseUrl").val(settings.baseUrl || "");
	$("#workflowApiKey").val("");
	if (settings.apiKeySet) {
		$("#workflowApiKey").attr("placeholder", "Saved " + (settings.apiKeyHint || "") + " (leave blank to keep)");
		$("#workflowApiKeyHint").text("A key is saved. Enter a new one only to replace it.");
	} else {
		$("#workflowApiKey").attr("placeholder", "wsms_…");
		$("#workflowApiKeyHint").text("Create the key in Workflow › Settings › Integrations › SMS lead API.");
	}
}

function getSchoolSettingWorkflowRequest() {
	return {
		enabled: $("#workflowEnabled").is(":checked"),
		baseUrl: $.trim($("#workflowBaseUrl").val() || ""),
		apiKey: $.trim($("#workflowApiKey").val() || "")
	};
}

async function saveSchoolSettingWorkflowData() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-workflow-data'),
		body: getSchoolSettingWorkflowRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save the Workflow settings', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingWorkflowFields(data.details);
	return false;
}

async function testSchoolSettingWorkflowConnection() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'test-school-setting-workflow'),
		body: getSchoolSettingWorkflowRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not reach Workflow', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	return false;
}

// ── School Settings › Workflow › School events ──

async function getSchoolSettingWorkflowEventsDetails() {
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: getURLForHTML('dashboard', 'school-setting-workflow-events-data'),
			body: {},
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingWorkflowEventsFields({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingWorkflowEventsFields({});
		return;
	}
	renderSchoolSettingWorkflowEventsFields(responseData.details);
}

function renderSchoolSettingWorkflowEventsFields(details) {
	var settings = details && typeof details === "object" ? details : {};
	$("#workflowEventsEnabled").prop("checked", settings.enabled === true);
	$("#workflowEventsBaseUrl").val(settings.baseUrl || "");
	$("#workflowEventsKey").val("").attr("type", "password");
	if (settings.keySet) {
		$("#workflowEventsKey").attr("placeholder", "Saved " + (settings.keyHint || "") + " (leave blank to keep)");
		$("#workflowEventsKeyHint").text("A key is saved. Enter or generate a new one only to replace it.");
	} else if (settings.serverKeySet) {
		$("#workflowEventsKey").attr("placeholder", "Set in the server settings (leave blank to keep)");
		$("#workflowEventsKeyHint").text("The key from this server's settings is used. Save a key here to manage it on this page.");
	} else {
		$("#workflowEventsKey").attr("placeholder", "Generate or paste the key");
		$("#workflowEventsKeyHint").text("The same value goes into Workflow's WORKFLOW_IS_REST_INTERNAL_KEY.");
	}
	var select = $("#workflowEventsServiceUser");
	select.empty().append($("<option>").val("0").text("Select an admin"));
	(settings.admins || []).forEach(function (admin) {
		var label = (admin.name || ("User " + admin.id)) + (admin.email ? " (" + admin.email + ")" : "");
		select.append($("<option>").val(String(admin.id)).text(label));
	});
	select.val(String(settings.serviceUserId || 0));
}

// ── School Settings › Workflow: one link (URL + key), two switches ──

async function getSchoolSettingWorkflowLinkDetails() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'school-setting-workflow-link-data'),
		body: {},
		dataType: "json",
		global: false,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	renderSchoolSettingWorkflowLinkFields(data && data['status'] == '1' ? data.details : {});
}

function renderSchoolSettingWorkflowLinkFields(details) {
	var settings = details || {};
	$("#workflowLinkLeads").prop("checked", settings.leadsEnabled === true);
	$("#workflowLinkEvents").prop("checked", settings.enabled === true);
	$("#workflowLinkUrl").val(settings.baseUrl || "");
	$("#workflowLinkKey").val("").attr("type", "password");
	$("#workflowLinkKey").data("revealed", false);
	$("#workflowLinkKeyEye").removeClass("fa-eye-slash").addClass("fa-eye");
	if (settings.keySet) {
		$("#workflowLinkKey").attr("placeholder", "Saved " + (settings.keyHint || "") + " (leave blank to keep)");
		$("#workflowLinkKeyHint").text("The key from Workflow is saved. Paste a new one only to replace it; the eye shows it.");
	} else {
		$("#workflowLinkKey").attr("placeholder", "Paste the key from Workflow");
		$("#workflowLinkKeyHint").text("Paste the key from Workflow › Settings › Integrations › SMS lead API.");
	}
	var select = $("#workflowEventsServiceUser");
	select.empty().append($("<option>").val("0").text("Select an admin"));
	(settings.admins || []).forEach(function (admin) {
		var label = (admin.name || ("User " + admin.id)) + (admin.email ? " (" + admin.email + ")" : "");
		select.append($("<option>").val(String(admin.id)).text(label));
	});
	select.val(String(settings.serviceUserId || 0));
}

/** The eye: shows the typed key, or the saved one (read from the server), and hides it again. */
async function toggleSchoolSettingWorkflowLinkKey() {
	var input = $("#workflowLinkKey");
	if (input.attr("type") === "text") {
		if (input.data("revealed")) input.val("").data("revealed", false);
		input.attr("type", "password");
		$("#workflowLinkKeyEye").removeClass("fa-eye-slash").addClass("fa-eye");
		return;
	}
	if (!$.trim(input.val() || "")) {
		var data = await callCommonAjax({
			method: "POST",
			url: getURLForHTML('dashboard', 'reveal-school-setting-workflow-key'),
			body: {},
			dataType: "json",
			global: false,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
		if (!data || data['status'] != '1' || !data.key) {
			showMessageTheme2(0, 'No Workflow key is saved yet', '', true);
			return;
		}
		input.val(data.key).data("revealed", data.key);
	}
	input.attr("type", "text");
	$("#workflowLinkKeyEye").removeClass("fa-eye").addClass("fa-eye-slash");
}

function getSchoolSettingWorkflowLinkRequest() {
	return {
		leadsEnabled: $("#workflowLinkLeads").is(":checked"),
		eventsEnabled: $("#workflowLinkEvents").is(":checked"),
		baseUrl: $.trim($("#workflowLinkUrl").val() || ""),
		// the shown saved key is not a new one; a key typed or pasted over it is
		key: (function () {
			var typed = $.trim($("#workflowLinkKey").val() || "");
			return typed === $("#workflowLinkKey").data("revealed") ? "" : typed;
		})(),
		serviceUserId: parseInt($("#workflowEventsServiceUser").val() || "0", 10) || 0
	};
}

async function saveSchoolSettingWorkflowLinkData() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-workflow-link-data'),
		body: getSchoolSettingWorkflowLinkRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save the Workflow settings', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingWorkflowLinkFields(data.details);
	return false;
}

async function testSchoolSettingWorkflowLinkConnection() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'test-school-setting-workflow-link'),
		body: getSchoolSettingWorkflowLinkRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not reach Workflow', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	return false;
}

// ── School Settings › Workflow › Workflow users ──

async function getSchoolSettingWorkflowUsersDetails() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'school-setting-workflow-users-data'),
		body: {},
		dataType: "json",
		global: false,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	renderSchoolSettingWorkflowUsersFields(data && data['status'] == '1' ? data.details : {});
}

// all admin / staff users (for the suggestions) and the picked ones {id: role}, in pick order
var WORKFLOW_USERS_ALL = [];
var WORKFLOW_USERS_PICKED = [];

function workflowUserLabel(user) {
	return (user.name || ("User " + user.id)) + (user.email ? " (" + user.email + ")" : "") + (user.type === "staff" ? " · staff" : " · admin");
}

function renderSchoolSettingWorkflowUsersFields(details) {
	var settings = details || {};
	var roles = settings.roles || {};
	WORKFLOW_USERS_ALL = settings.users || [];
	WORKFLOW_USERS_PICKED = (settings.userIds || []).map(function (id) { return { id: String(id), role: roles[id] || roles[String(id)] || "director" }; });
	$("#workflowUsersAppUrl").val(settings.appUrl || "");
	$("#workflowUsersSearch").val("");
	$("#workflowUsersSuggest").hide().empty();
	renderSchoolSettingWorkflowUsersPicked();
	// close the suggestions when clicking elsewhere
	$(document).off("mousedown.workflowUsers").on("mousedown.workflowUsers", function (event) {
		if (!$(event.target).closest("#workflowUsersSearch, #workflowUsersSuggest").length) $("#workflowUsersSuggest").hide();
	});
}

/** The picked users: name, role (Director / Admin / Monitor) and remove. */
function renderSchoolSettingWorkflowUsersPicked() {
	var box = $("#workflowUsersPicked").empty();
	if (!WORKFLOW_USERS_PICKED.length) {
		box.append($("<div>").addClass("text-muted small p-2").text("No users yet — search above and pick the ones who may use Workflow."));
	}
	WORKFLOW_USERS_PICKED.forEach(function (picked) {
		var user = WORKFLOW_USERS_ALL.find(function (u) { return String(u.id) === picked.id; }) || { id: picked.id, name: "User " + picked.id + " (no longer an active admin / staff)" };
		var row = $("<div>").addClass("d-flex align-items-center justify-content-between py-1 border-bottom");
		var role = $("<select>").addClass("form-control form-control-sm ml-2").css("width", "120px").attr("aria-label", "Workflow role")
			.append($("<option>").val("admin").text("Admin"), $("<option>").val("director").text("Director"), $("<option>").val("monitor").text("Monitor"))
			.val(picked.role).on("change", function () { picked.role = $(this).val(); });
		var remove = $("<button>").attr({ type: "button", title: "Remove" }).addClass("btn btn-sm btn-link text-danger ml-1").html("&times;")
			.on("click", function () {
				WORKFLOW_USERS_PICKED = WORKFLOW_USERS_PICKED.filter(function (p) { return p.id !== picked.id; });
				renderSchoolSettingWorkflowUsersPicked();
			});
		row.append($("<span>").text(workflowUserLabel(user)), $("<span>").addClass("d-flex align-items-center").append(role, remove));
		box.append(row);
	});
	var count = WORKFLOW_USERS_PICKED.length;
	$("#workflowUsersCount").text(count + " user" + (count === 1 ? "" : "s") + " picked — Save to push them to Workflow");
}

/** Suggestions while typing: admins / staff matching the name or email, not picked yet (up to 10). */
function suggestSchoolSettingWorkflowUsers() {
	var query = $.trim($("#workflowUsersSearch").val() || "").toLowerCase();
	var box = $("#workflowUsersSuggest").empty();
	if (!query) { box.hide(); return; }
	var pickedIds = WORKFLOW_USERS_PICKED.map(function (p) { return p.id; });
	var matches = WORKFLOW_USERS_ALL.filter(function (user) {
		return pickedIds.indexOf(String(user.id)) < 0 && workflowUserLabel(user).toLowerCase().indexOf(query) >= 0;
	}).slice(0, 10);
	if (!matches.length) {
		box.append($("<div>").addClass("list-group-item small text-muted").text("No admin or staff user matches"));
	}
	matches.forEach(function (user) {
		box.append($("<button>").attr("type", "button").addClass("list-group-item list-group-item-action small").text(workflowUserLabel(user))
			.on("mousedown", function (event) {
				event.preventDefault();
				WORKFLOW_USERS_PICKED.push({ id: String(user.id), role: "admin" });
				renderSchoolSettingWorkflowUsersPicked();
				$("#workflowUsersSearch").val("").focus();
				box.hide().empty();
			}));
	});
	box.show();
}

async function saveSchoolSettingWorkflowUsersData() {
	var users = WORKFLOW_USERS_PICKED.map(function (picked) { return { id: parseInt(picked.id, 10), role: picked.role || "admin" }; });
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-workflow-users-data'),
		body: { users: users, appUrl: $.trim($("#workflowUsersAppUrl").val() || "") },
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save the Workflow users', '', true);
		if (data && data.details) renderSchoolSettingWorkflowUsersFields(data.details);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingWorkflowUsersFields(data.details);
	return false;
}

// ── School Settings › Workflow › Workflow messages ──

async function getSchoolSettingWorkflowMessagesDetails() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'school-setting-workflow-messages-data'),
		body: {},
		dataType: "json",
		global: false,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	renderSchoolSettingWorkflowMessages(data && data['status'] == '1' ? data.details : {});
}

function workflowMessagesText(value) {
	return $("<div>").text(value == null ? "" : String(value)).html();
}

function renderSchoolSettingWorkflowMessages(details) {
	var settings = details || {};
	var on = settings.flowsReplace !== false;
	$("#workflowMessagesReplace").prop("checked", on);
	if (settings.problem) {
		$("#workflowMessagesProblem").text("Workflow could not be read: " + settings.problem + ". Until it can, SMS sends every message itself.").show();
	} else {
		$("#workflowMessagesProblem").hide();
	}
	var rows = "";
	$.each(settings.events || [], function (index, row) {
		var flows = row.flows || [];
		var status;
		if (!flows.length) {
			status = '<span class="badge badge-secondary">No flow on</span> <small class="text-muted">SMS sends</small>';
		} else if (on) {
			status = '<span class="badge badge-success">Flow on</span> <small class="text-muted">Workflow sends: ' + workflowMessagesText(flows.join(", ")) + '</small>';
		} else {
			status = '<span class="badge badge-warning">Flow on</span> <small class="text-muted">SMS sends too (switch above is off): ' + workflowMessagesText(flows.join(", ")) + '</small>';
		}
		rows += "<tr><td><code>" + workflowMessagesText(row.event) + "</code></td><td>" + workflowMessagesText(row.smsMessages) + "</td><td>" + status + "</td></tr>";
	});
	$("#workflowMessagesRows").html(rows || '<tr><td colspan="3" class="text-muted">No events</td></tr>');
	var leadRows = "";
	var leadOn = settings.leadFlowsReplace === true;
	$("#workflowLeadMessagesReplace").prop("checked", leadOn);
	$.each(settings.leadEvents || [], function (index, row) {
		var status = !settings.leadsOn
			? '<span class="badge badge-secondary">Switch off</span> <small class="text-muted">SMS sends</small>'
			: !row.flowOn
				? '<span class="badge badge-secondary">No flow on</span> <small class="text-muted">SMS sends</small>'
				: leadOn
					? '<span class="badge badge-success">Flow on</span> <small class="text-muted">Workflow sends</small>'
					: '<span class="badge badge-warning">Flow on</span> <small class="text-muted">SMS sends too (switch above is off)</small>';
		leadRows += "<tr><td><code>" + workflowMessagesText(row.event) + "</code></td><td>" + workflowMessagesText(row.smsMessages) + "</td><td>" + status + "</td></tr>";
	});
	if (settings.leadsProblem) {
		leadRows = '<tr><td colspan="3" class="text-warning small">Workflow could not be read: ' + workflowMessagesText(settings.leadsProblem) + '. The last list read is used.</td></tr>' + leadRows;
	}
	$("#workflowLeadMessagesRows").html(leadRows || '<tr><td colspan="3" class="text-muted">No events</td></tr>');
}

async function saveSchoolSettingWorkflowMessagesData() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-workflow-messages-data'),
		body: { flowsReplace: $("#workflowMessagesReplace").is(":checked"), leadFlowsReplace: $("#workflowLeadMessagesReplace").is(":checked") },
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save Workflow messages', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingWorkflowMessages(data.details);
	return false;
}

function generateSchoolSettingWorkflowEventsKey() {
	var bytes = new Uint8Array(32);
	window.crypto.getRandomValues(bytes);
	var key = "wfk_" + Array.from(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
	// shown once so it can be copied into Workflow; it is hidden again after Save
	$("#workflowEventsKey").val(key).attr("type", "text");
	$("#workflowEventsKeyHint").text("Copy this key into Workflow's WORKFLOW_IS_REST_INTERNAL_KEY, then Save here.");
}

function getSchoolSettingWorkflowEventsRequest() {
	return {
		enabled: $("#workflowEventsEnabled").is(":checked"),
		baseUrl: $.trim($("#workflowEventsBaseUrl").val() || ""),
		key: $.trim($("#workflowEventsKey").val() || ""),
		serviceUserId: parseInt($("#workflowEventsServiceUser").val() || "0", 10) || 0
	};
}

async function saveSchoolSettingWorkflowEventsData() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'save-school-setting-workflow-events-data'),
		body: getSchoolSettingWorkflowEventsRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not save the School events settings', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	renderSchoolSettingWorkflowEventsFields(data.details);
	return false;
}

async function testSchoolSettingWorkflowEventsConnection() {
	var data = await callCommonAjax({
		method: "POST",
		url: getURLForHTML('dashboard', 'test-school-setting-workflow-events'),
		body: getSchoolSettingWorkflowEventsRequest(),
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	});
	if (!data || data['status'] != '1') {
		showMessageTheme2(0, (data && data['message']) || 'Could not reach Workflow', '', true);
		return false;
	}
	showMessageTheme2(1, data['message'], '', true);
	return false;
}

function openSchoolSettingDataSubTab(tabCode, reloadData) {
	var activeTab = tabCode == "ADD" ? "ADD" : "LIST";
	$("#settingAllDataTabBtn, #settingAddDataTabBtn").removeClass("active");
	if (activeTab == "ADD") {
		$("#settingAddDataTabBtn").addClass("active");
		$(".settingTableWrapper").hide();
		$("#settingDataSave").show();
		return;
	}
	$("#settingAllDataTabBtn").addClass("active");
	$(".settingTableWrapper").show();
	$("#settingDataSave").hide();
	if (reloadData !== false) {
		getSchoolSettingAllDataList();
	}
}

function getSchoolSettingApiCallDetailsList(forceReload) {
	window.schoolSettingPageState = window.schoolSettingPageState || {};

	if (!forceReload && Array.isArray(window.schoolSettingPageState.apiCallDetailsAllList)) {
		applyApiCallDetailsClientFilterAndRender();
		return Promise.resolve();
	}


	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId(),
		apiVendor: "",
		status: ""
	};
	return callCommonAjax({
		method: "POST",
		url: BASE_URL + CONTEXT_PATH + "api/v1/settings/api-call-details",
		body: payloadData,
		dataType: "json",
		global: true,
		showMessage: false,
		onFaildResolved: true,
		onSuccessResolved: true
	}).then(function(responseData) {
		var list = (responseData && responseData.status == "1" && Array.isArray(responseData.details)) ? responseData.details : [];
		window.schoolSettingPageState.apiCallDetailsAllList = list;
		// Initialize dropdown options from the base list (do this once per reload).
		syncApiCallDetailsFilters(list, getApiCallDetailsSelectedVendor(), getApiCallDetailsSelectedStatus());
		updateApiCallDetailsPageOptions(list.length, 250);
		applyApiCallDetailsClientFilterAndRender();
	});
}

function getApiCallDetailsSelectedVendor() {
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	return ($("#apiCallVendorFilter").length ? ($("#apiCallVendorFilter").val() || "") : (window.schoolSettingPageState.apiCallDetailsSelectedVendor || ""));
}

function getApiCallDetailsSelectedStatus() {
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	return ($("#apiCallStatusFilter").length ? ($("#apiCallStatusFilter").val() || "") : (window.schoolSettingPageState.apiCallDetailsSelectedStatus || ""));
}

function renderSchoolSettingApiCallDetailsTable(details) {
	$("#apiCallDetailsTable tbody").html(getSchoolSettingApiCallDetailsTableRows(details));
}

function applyApiCallDetailsClientFilterAndRender() {
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	var allList = Array.isArray(window.schoolSettingPageState.apiCallDetailsAllList) ? window.schoolSettingPageState.apiCallDetailsAllList : [];
	var selectedVendor = getApiCallDetailsSelectedVendor();
	var selectedStatus = getApiCallDetailsSelectedStatus();
	var selectedLimit = window.schoolSettingPageState.apiCallDetailsSelectedLimit || parseInt($("#apiCallPageFilter").val(), 10) || 250;

	// Persist last selections
	window.schoolSettingPageState.apiCallDetailsSelectedVendor = selectedVendor || "";
	window.schoolSettingPageState.apiCallDetailsSelectedStatus = selectedStatus || "";
	window.schoolSettingPageState.apiCallDetailsSelectedLimit = selectedLimit || 250;

	var filtered = allList.filter(function(row) {
		if (!row) {
			return false;
		}
		// Match behavior similar to backend LIKE '%value%'.
		if (selectedVendor) {
			var v = (row.apiVendor || "");
			if (String(v).toLowerCase().indexOf(String(selectedVendor).toLowerCase()) === -1) {
				return false;
			}
		}
		if (selectedStatus) {
			var s = (row.status || "");
			if (String(s).toLowerCase().indexOf(String(selectedStatus).toLowerCase()) === -1) {
				return false;
			}
		}
		return true;
	});

	// Client-side "paging" (cumulative): 1..250, 1..500, 1..750 ...
	var total = filtered.length;
	if (!selectedLimit || selectedLimit < 250) {
		selectedLimit = 250;
		window.schoolSettingPageState.apiCallDetailsSelectedLimit = 250;
	}
	updateApiCallDetailsPageOptions(total, selectedLimit);
	if ($("#apiCallPageFilter").length) {
		$("#apiCallPageFilter").val(String(selectedLimit));
	}

	var paged = filtered.slice(0, Math.min(selectedLimit, total));

	if (typeof window.renderSchoolSettingApiCallDetailsTable === "function") {
		window.renderSchoolSettingApiCallDetailsTable(paged);
	} else if (typeof renderSchoolSettingApiCallDetailsTable === "function") {
		renderSchoolSettingApiCallDetailsTable(paged);
	}
}

function updateApiCallDetailsPageOptions(totalCount, selectedLimit) {
	var total = parseInt(totalCount, 10) || 0;
	var pageSize = 250;
	var maxPage = Math.max(1, Math.ceil(total / pageSize));
	var html = "";
	for (var p = 1; p <= maxPage; p++) {
		var end = Math.min(p * pageSize, total);
		html += '<option value="' + end + '">1 to ' + end + "</option>";
	}
	if ($("#apiCallPageFilter").length) {
		$("#apiCallPageFilter").html(html || '<option value="250">1 to 250</option>');
		$("#apiCallPageFilter").val(String(selectedLimit || 250));
		if ($("#apiCallPageFilter").data("select2")) {
			$("#apiCallPageFilter").trigger("change.select2");
		}
	}
}

// openApiCallDetailsFromLog removed: API call details now stays under LOG.

function syncApiCallDetailsFilters(list, selectedVendor, selectedStatus) {
	if (!Array.isArray(list)) {
		list = [];
	}
	window.schoolSettingPageState = window.schoolSettingPageState || {};
	window.schoolSettingPageState.apiCallDetailsFilters = window.schoolSettingPageState.apiCallDetailsFilters || {};
	var filterState = window.schoolSettingPageState.apiCallDetailsFilters;

	var shouldInitializeCache = !filterState.initialized && !selectedVendor && !selectedStatus;
	var vendors = Array.isArray(filterState.vendors) ? filterState.vendors.slice() : [];
	var statuses = Array.isArray(filterState.statuses) ? filterState.statuses.slice() : [];

	// If cache isn't initialized yet, derive from current list (but only "lock" it when no filter applied).
	if (vendors.length === 0 || statuses.length === 0 || shouldInitializeCache) {
		var derivedVendors = [];
		var derivedStatuses = [];
		$.each(list, function(_, row) {
			if (row && row.apiVendor && derivedVendors.indexOf(row.apiVendor) === -1) {
				derivedVendors.push(row.apiVendor);
			}
			if (row && row.status && derivedStatuses.indexOf(row.status) === -1) {
				derivedStatuses.push(row.status);
			}
		});
		derivedVendors.sort();
		derivedStatuses.sort();
		if (shouldInitializeCache) {
			filterState.vendors = derivedVendors;
			filterState.statuses = derivedStatuses;
			filterState.initialized = true;
			vendors = derivedVendors.slice();
			statuses = derivedStatuses.slice();
		} else if (vendors.length === 0 && statuses.length === 0) {
			vendors = derivedVendors;
			statuses = derivedStatuses;
		}
	}

	// Make sure currently selected values exist in the dropdown options to avoid empty `.val()`.
	if (selectedVendor && vendors.indexOf(selectedVendor) === -1) {
		vendors.push(selectedVendor);
		vendors.sort();
	}
	if (selectedStatus && statuses.indexOf(selectedStatus) === -1) {
		statuses.push(selectedStatus);
		statuses.sort();
	}

	if ($("#apiCallVendorFilter").length) {
		var vendorHtml = '<option value="">All</option>';
		$.each(vendors, function(_, v) {
			vendorHtml += '<option value="' + v + '">' + v + "</option>";
		});
		$("#apiCallVendorFilter").html(vendorHtml);
		$("#apiCallVendorFilter").val(selectedVendor || "");
		if ($("#apiCallVendorFilter").data("select2")) {
			$("#apiCallVendorFilter").trigger("change");
		}
	}

	if ($("#apiCallStatusFilter").length) {
		var statusHtml = '<option value="">All</option>';
		$.each(statuses, function(_, s) {
			statusHtml += '<option value="' + s + '">' + s + "</option>";
		});
		$("#apiCallStatusFilter").html(statusHtml);
		$("#apiCallStatusFilter").val(selectedStatus || "");
		if ($("#apiCallStatusFilter").data("select2")) {
			$("#apiCallStatusFilter").trigger("change");
		}
	}
}

async function getSchoolSettingTechnicalDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-technical",
			body: payloadData,
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingTechnicalData({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingTechnicalData({});
		return;
	}
	renderSchoolSettingTechnicalData(responseData.details);
}

function renderSchoolSettingTechnicalData(details) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.schoolSettingsTechnical = details;
	renderSchoolSettingTechnicalFields(details);
	renderSchoolSettingTechnicalTable(details);
}

function renderSchoolSettingTechnicalFields(details) {
	var technical = details && typeof details === "object" ? details : {};
	var fieldMap = {
		technicalSettingId: "schoolSettingsTechnicalId",
		showSubjectCostOnSignup: "showSubjectCostOnSignup",
		flexEnrollment: "flexEnrollment",
		schoolEnrollment: "schoolEnrollment",
		letterHeadImg: "letterHeadImg",
		teachAgreementSign: "teachAgreementSign",
		authorizedPersonName: "authorizedPersonName",
		courseProviderId: "courseProviderId",
		courseProviderIdBatch: "courseProviderIdBatch",
		courseProviderName: "courseProviderName",
		showCourseInManageCourse: "showCourseInManageCourse",
		currencyIsoCode: "currencyIsoCode",
		currencySymbol: "currencySymbol",
		cssFile: "cssFile",
		loginBgImage: "loginBgImage",
		signupTeacherImage: "signupTeacherImage",
		schoolTimeZone: "schoolTimeZone",
		allowedTimezone: "allowedTimezone",
		meetingLinkProvider: "meetingLinkProvider",
		meetingProvServiceReq: "meetingProvServiceReq",
		batchTimeZoneUTC1: "batchTimeZoneUTC1",
		batchTimeZoneUTC2: "batchTimeZoneUTC2",
		copyrightYear: "copyrightYear",
		copyrightUrl: "copyrightUrl",
		copyrightName: "copyrightName",
		sessionDurationElementry: "sessionDurationElementry",
		sessionDurationMiddle: "sessionDurationMiddle",
		sessionDurationHigh: "sessionDurationHigh",
		oneToOneSignupLabel: "oneToOneSignupLabel",
		batchSignupLabel: "batchSignupLabel",
		scholarshipSignupLabel: "scholarshipSignupLabel",
		bookEnrollmentDuration: "bookEnrollmentDuration",
		discoveryEducationAddon: "discoveryEducationAddon",
		discoveryEducationOneToOne: "discoveryEducationOneToOne",
		discoveryEducationBatch: "discoveryEducationBatch",
		discoveryEducationScholarship: "discoveryEducationScholarship",
		batchClosedFrom: "batchClosedFrom",
		showStudentCourseSelectionStatus: "showStudentCourseSelectionStatus",
		lmsUserProvider: "lmsUserProvider",
		elligiblityStatusToSendMail: "elligiblityStatusToSendMail",
		evaluationTestFee: "evaluationTestFee",
		meetingAutoDays: "meetingAutoDays",
		commonPaymentUserId: "commonPaymentUserId",
		evaluationModuleName: "evaluationModuleName",
		evaluationModTermsName: "evaluationModTermsName",
		evaluationModEnabled: "evaluationModEnabled",
		evaluationModSlotTime: "evaluationModSlotTime",
		evalModSlotBufTime: "evalModSlotBufTime",
		evalSlotCronTime: "evalSlotCronTime",
		evalSlotViewTimeDiff: "evalSlotViewTimeDiff",
		paymentReminderService: "paymentReminderService",
		paymentReminderBefore: "paymentReminderBefore",
		paymentReminderMaximumDays: "paymentReminderMaximumDays",
		paymentReminderFrequency: "paymentReminderFrequency",
		lmsAccountLocService: "lmsAccountLocService",
		accountLockInDays: "accountLockInDays",
		transcriptSignature: "transcriptSignature",
		bookAnEnrollmentService: "bookAnEnrollmentService",
		flexSignupLabel: "flexSignupLabel",
		curseProviderIdScholarship: "curseProviderIdScholarship",
		oneRoasterUploadService: "oneRoasterUploadService"
	};
	$.each(fieldMap, function(fieldId, fieldKey) {
		if ($("#" + fieldId).length) {
			var value = technical && Object.prototype.hasOwnProperty.call(technical, fieldKey) ? technical[fieldKey] : "";
			$("#" + fieldId).val(value === null || typeof value === "undefined" ? "" : value);
		}
	});
	syncSchoolSettingTechnicalImageField("letterHeadImg", "letterHeadImgDisplay");
	syncSchoolSettingTechnicalImageField("teachAgreementSign", "teachAgreementSignDisplay");
	syncSchoolSettingTechnicalImageField("loginBgImage", "loginBgImageDisplay");
	syncSchoolSettingTechnicalImageField("signupTeacherImage", "signupTeacherImageDisplay");
	syncSchoolSettingTechnicalImageField("transcriptSignature", "transcriptSignatureDisplay");
}

function renderSchoolSettingTechnicalTable(details) {
	var technicalData = Array.isArray(details) ? details[0] : details;
	var $tableHead = $("#technicalSettingsTable thead");
	var $tableBody = $("#technicalSettingsTable tbody");
	if (!$tableHead.length || !$tableBody.length) {
		return;
	}
	if (!technicalData || typeof technicalData !== "object") {
		$tableHead.html("");
		$tableBody.html('<tr><td class="text-center text-muted">No technical settings found.</td></tr>');
		return;
	}
	var keys = Object.keys(technicalData);
	if (!keys.length) {
		$tableHead.html("");
		$tableBody.html('<tr><td class="text-center text-muted">No technical settings found.</td></tr>');
		return;
	}
	var headHtml = "<tr>";
	$.each(keys, function(index, key) {
		headHtml += '<th style="font-weight:bold;white-space:nowrap;">' + getSchoolSettingTechnicalColumnLabel(key) + "</th>";
	});
	headHtml += "</tr>";
	var bodyHtml = "<tr>";
	$.each(keys, function(index, key) {
		bodyHtml += '<td style="white-space:nowrap;">' + getSchoolSettingTechnicalDisplayValue(technicalData[key]) + "</td>";
	});
	bodyHtml += "</tr>";
	$tableHead.html(headHtml);
	$tableBody.html(bodyHtml);
}

function getSchoolSettingTechnicalColumnLabel(key) {
	if (!key) {
		return "";
	}
	return key
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.replace(/_/g, " ")
		.replace(/\b\w/g, function(letter) {
			return letter.toUpperCase();
		});
}

function getSchoolSettingTechnicalDisplayValue(value) {
	if (value === null || typeof value === "undefined") {
		return "-";
	}
	if (value instanceof Date) {
		return value.toISOString();
	}
	return String(value);
}

function syncSchoolSettingTechnicalImageField(fieldId, displayId) {
	var $field = $("#" + fieldId);
	var $display = $("#" + displayId);
	if (!$field.length || !$display.length) {
		return;
	}
	var value = $field.val() || "";
	var fileName = value ? String(value).split(/[\\/]/).pop() : "";
	$display.find(".technical-file-name").text(fileName);
	if (value) {
		$display.removeClass("d-none");
	} else {
		$display.addClass("d-none");
	}
}

async function getSchoolSettingOfficeDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-office",
			body: payloadData,
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingOfficeData({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingOfficeData({});
		return;
	}
	renderSchoolSettingOfficeData(responseData.details);
}

function renderSchoolSettingOfficeData(details) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.schoolSettingsOffice = details;
	renderSchoolSettingOfficeFields(details);
}

function renderSchoolSettingOfficeFields(details) {
	var office = details && typeof details === "object" ? details : {};
	var fieldMap = {
		officeSettingId: "schoolSettingsOfficeId",
		schoolId: "schoolId",
		schoolType: "schoolType",
		parentSchoolId: "parentSchoolId",
		uuid: "uuid",
		userId: "userId",
		schoolName: "schoolName",
		address: "address",
		alternateAddress: "alternateAddress",
		contactEmail: "contactEmail",
		whatsAppCode: "whatsAppCode",
		whatsAppContact: "whatsAppContact",
		schoolContactCode: "schoolContactCode",
		schoolContact: "schoolContact",
		landlineCode: "landlineCode",
		landlineContact: "landlineContact",
		contactForCertificate: "contactForCertificate",
		demoContact: "demoContact",
		whatsAppCodeTeacher: "whatsAppCodeTeacher",
		whatsAppContactTeacher: "whatsAppContactTeacher",
		whatsappContactWithFormat: "whatsappContactWithFormat",
		whatsappContactTeacherWithFormat: "whatsappContactTeacherWithFormat",
		officeContactNumWtsCheck: "officeContactNumWtsCheck",
		supportNumWtsCheck: "supportNumWtsCheck",
		isSchoolSetupComplete: "isSchoolSetupComplete",
		supportContactCode: "supportContactCode",
		supportContact: "supportContact",
		countryCode: "countryCode",
		supportContactCountryCode: "supportContactCountryCode",
		modulePermissions: "modulePermissions"
	};
	$.each(fieldMap, function(fieldId, fieldKey) {
		if ($("#" + fieldId).length) {
			var value = office && Object.prototype.hasOwnProperty.call(office, fieldKey) ? office[fieldKey] : "";
			$("#" + fieldId).val(value === null || typeof value === "undefined" ? "" : value);
		}
	});
	if ($("#schoolType").data("select2")) {
		$("#schoolType").trigger("change.select2");
	}
}

async function getSchoolSettingLinksDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-links",
			body: payloadData,
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingLinksData({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingLinksData({});
		return;
	}
	renderSchoolSettingLinksData(responseData.details);
}

async function getSchoolSettingFeedbackDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-feedback",
			body: payloadData,
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingFeedbackData({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingFeedbackData({});
		return;
	}
	renderSchoolSettingFeedbackData(responseData.details);
}

function renderSchoolSettingFeedbackData(details) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.schoolSettingFeedback = details;
	renderSchoolSettingFeedbackFields(details);
}

function renderSchoolSettingFeedbackFields(details) {
	var feedbackSettings = details && typeof details === "object" ? details : {};
	var fieldMap = {
		feedbackSettingId: "id",
		feedbackVendorId: "vendorId",
		feedbackApiKey: "apiKey",
		feedbackApiUrl: "feedbackApiUrl",
		feedbackDashboardUrl: "feedbackDashboardUrl"
	};
	$.each(fieldMap, function(fieldId, fieldKey) {
		if ($("#" + fieldId).length) {
			var value = feedbackSettings && Object.prototype.hasOwnProperty.call(feedbackSettings, fieldKey) ? feedbackSettings[fieldKey] : "";
			$("#" + fieldId).val(value === null || typeof value === "undefined" ? "" : value);
		}
	});
}

function renderSchoolSettingLinksData(details) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.schoolSettingsLinks = details;
	renderSchoolSettingLinksFields(details);
}

function renderSchoolSettingLinksFields(details) {
	var schoolLinks = details && typeof details === "object" ? details : {};
	var fieldMap = {
		schoolSettingsLinksId: "schoolSettingsLinksId",
		schoolId: "schoolId",
		schoolWebsite: "schoolWebsite",
		logoUrl: "logoUrl",
		receiptLogoUrl: "receiptLogoUrl",
		emailLogoUrl: "emailLogoUrl",
		favIconUrl: "favIconUrl",
		signupUrl: "signupUrl",
		ticketRaisedUrl: "ticketRaisedUrl",
		termasOfUserUrl: "termasOfUserUrl",
		contactUsUrl: "contactUsUrl",
		contactUsActive: "contactUsActive",
		privacyPolicyUrl: "privacyPolicyUrl",
		instagramUrl: "instagramUrl",
		fbUrl: "fbUrl",
		pintrestUrl: "pintrestUrl",
		twitterUrl: "twitterUrl",
		linkdinUrl: "linkdinUrl",
		codeConductUrl: "codeConductUrl",
		chatBoatActive: "chatBoatActive",
		chatBoatUrl: "chatBoatUrl",
		studHBookUrl: "studHBookUrl",
		batchStudHBookUrl: "batchStudHBookUrl",
		enrollmentPolicyUrl: "enrollmentPolicyUrl",
		studentPolicytUrl: "studentPolicytUrl",
		schoolPolicyUrl: "schoolPolicyUrl",
		ytUrl: "ytUrl",
		whiteLogoUrl: "whiteLogoUrl",
		dashboardVideoUrl: "dashboardVideoUrl",
		schoolStamp: "schoolStamp"
	};
	$.each(fieldMap, function(fieldId, fieldKey) {
		if ($("#" + fieldId).length) {
			var value = schoolLinks && Object.prototype.hasOwnProperty.call(schoolLinks, fieldKey) ? schoolLinks[fieldKey] : "";
			$("#" + fieldId).val(value === null || typeof value === "undefined" ? "" : value);
		}
	});
}

async function getSchoolSettingMailsDetails() {
	var payloadData = {
		userId: parseInt(USER_ID, 10) || 0,
		schoolId: getSchoolSettingCurrentSchoolId()
	};
	var responseData;
	try {
		responseData = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/school-mails",
			body: payloadData,
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true,
			onSuccessResolved: true
		});
	} catch (error) {
		renderSchoolSettingMailsData({});
		return;
	}
	if (!responseData || responseData.status != "1" || !responseData.details) {
		renderSchoolSettingMailsData({});
		return;
	}
	renderSchoolSettingMailsData(responseData.details);
}

function renderSchoolSettingMailsData(details) {
	if (!window.schoolSettingPageState) {
		window.schoolSettingPageState = {};
	}
	if (!window.schoolSettingPageState.data) {
		window.schoolSettingPageState.data = {};
	}
	window.schoolSettingPageState.data.schoolSettingsMails = details;
	renderSchoolSettingMailsFields(details);
}

function renderSchoolSettingMailsFields(details) {
	var schoolMails = details && typeof details === "object" ? details : {};
	var fieldMap = {
		senderEmail: "senderEmail",
		emailForClassRoomSession: "emailForClassRoomSession",
		emailForDemoCouncelling: "emailForDemoCouncelling",
		emailForStudentInstallmentFee: "emailForStudentInstallmentFee",
		emailForPpcRequest: "emailForPpcRequest",
		emailForClientSignup: "emailForClientSignup",
		emailForHiring: "emailForHiring",
		emailAccountName: "emailAccountName",
		emailAccountAdminName: "emailAccountAdminName",
		emailAccountSupport: "emailAccountSupport",
		emailOtherAdmain: "emailOtherAdmain",
		technicalEmail: "technicalEmail",
		emailAccountForAuditor: "emailAccountForAuditor",
		withdrawalRequestAdmin: "withdrawalRequestAdmin",
		emailOfB2bSchool: "emailOfB2bSchool",
		emailForOtherSchool: "emailForOtherSchool",
		notificationEmail: "notificationEmail",
		careersEmail: "careersEmail"
	};
	$.each(fieldMap, function(fieldId, fieldKey) {
		if ($("#" + fieldId).length) {
			var value = schoolMails && Object.prototype.hasOwnProperty.call(schoolMails, fieldKey) ? schoolMails[fieldKey] : "";
			$("#" + fieldId).val(value === null || typeof value === "undefined" ? "" : value);
		}
	});
}

function clearSchoolSettingTechnicalImage(fieldId, fileInputId, displayId) {
	var $field = $("#" + fieldId);
	var $fileInput = $("#" + fileInputId);
	var $display = $("#" + displayId);
	if ($field.length) {
		$field.val("");
	}
	if ($fileInput.length) {
		$fileInput.val("");
	}
	if ($display.length) {
		$display.find(".technical-file-name").text("");
		$display.addClass("d-none");
	}
}

function uploadSchoolSettingTechnicalImage(inputEl, fieldId, displayId) {
	var file = inputEl && inputEl.files ? inputEl.files[0] : null;
	if (!file) {
		return;
	}
	var allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
	if (allowedTypes.indexOf(file.type) === -1) {
		showMessageTheme2(0, "Please upload JPG, JPEG, PNG, WEBP, or GIF image files only.");
		$(inputEl).val("");
		return;
	}
	if (file.size > 5 * 1024 * 1024) {
		showMessageTheme2(0, "Please upload an image smaller than 5 MB.");
		$(inputEl).val("");
		return;
	}
	var formData = new FormData();
	formData.append("file", file, file.name);
	$.ajax({
		type: "POST",
		url: BASE_URL + CONTEXT_PATH + SCHOOL_UUID + "/api/upload/" + UNIQUEUUID,
		data: formData,
		dataType: "json",
		processData: false,
		contentType: false,
		success: function(responseData) {
			var uploadedFileName = "";
			if (responseData && responseData.status === "1") {
				if (responseData.filename) {
					uploadedFileName = responseData.filename;
				} else if (responseData.uploadFiles && responseData.uploadFiles.length > 0 && responseData.uploadFiles[0].fileName) {
					uploadedFileName = responseData.uploadFiles[0].fileName;
				}
			}
			if (!uploadedFileName) {
				$(inputEl).val("");
				showMessageTheme2(0, getActualErrorMessage(responseData, null, null, "Unable to upload file."));
				return;
			}
			$("#" + fieldId).val(uploadedFileName);
			syncSchoolSettingTechnicalImageField(fieldId, displayId);
			showMessageTheme2(1, "File uploaded successfully.");
		},
		error: function() {
			$(inputEl).val("");
			showMessageTheme2(0, "Unable to upload file.");
		}
	});
}

async function searchGlacierRecordings() {
	var raw = $("#glacierSessionId").val().trim();
	if (!raw) {
		$("#glacierSearchError").text("Please enter at least one Session ID or Meeting ID.").show();
		return;
	}
	var ids = raw.split(/[,\n]+/).map(function(s) { return s.trim(); }).filter(Boolean);
	if (ids.length === 0) {
		$("#glacierSearchError").text("Please enter at least one Session ID or Meeting ID.").show();
		return;
	}
	$("#glacierSearchError, #glacierRecordingsResult, #glacierRestoreMsg").hide();
	stopAllGlacierRestorePolls();
	$("#glacierSearchLoader").show();
	var titles = {
		"shared_screen_with_speaker_view.mp4": "Shared Screen with Speaker View",
		"active_speaker.mp4": "Active Speaker",
		"shared_screen_with_gallery_view.mp4": "Shared Screen With Gallery View",
		"gallery_view.mp4": "Gallery View",
		"shared_screen.mp4": "Shared Screen",
		"-1.1.mp4": "Recording",
		"-1.2.mp4": "Recording 2",
		"audio_only": "Audio File"
	};
	var html = "";
	var rowIndex = 0;
	var errors = [];
	try {
		for (var idx = 0; idx < ids.length; idx++) {
			var sessionId = ids[idx];
			var data = await callCommonAjax({
				method: "POST",
				url: BASE_URL + CONTEXT_PATH + "api/v1/settings/glacier-recordings",
				body: { sessionId: sessionId },
				dataType: "json",
				global: true,
				showMessage: false,
				onFaildResolved: true,
				onSuccessResolved: true
			});
			if (!data || data.status != "1") {
				errors.push(sessionId + ": " + ((data && data.message) || "No recordings found"));
				continue;
			}
			var recordings = data.recordings || [];
			if (recordings.length === 0) {
				errors.push(sessionId + ": No .mp4 recordings found");
				continue;
			}
			var s3Access = data.s3AccessAvailable;
			var sessionDate = data.sessionStartDate || null;
			html += "<tr class='table-secondary'><td colspan='4'><strong>Session: " + sessionId + "</strong>" +
				(data.sessionStartDate ? " <span class='text-muted'>(" + data.sessionStartDate.split("T")[0] + ")</span>" : "") +
				"</td></tr>";
			recordings.forEach(function(rec) {
				var title = "Recording";
				for (var key in titles) {
					if (rec.url && rec.url.includes(key)) { title = titles[key]; break; }
				}
				var sc = rec.storageClass || "UNKNOWN";
				if (sc === "UNKNOWN" && !s3Access && sessionDate) {
					sc = isArchivedByDateLocal(sessionDate) ? "GLACIER" : "STANDARD";
				}
				var cells = glacierStatusCells(sc, rec);
				rowIndex++;
				html += "<tr data-session-id='" + encodeURIComponent(sessionId) + "' data-url='" + encodeURIComponent(rec.url) + "'>" +
					"<td>" + rowIndex + "</td>" +
					"<td style='font-size:12px;'>" + title + "</td>" +
					"<td>" + cells.badge + "</td>" +
					"<td>" + cells.actionBtn + "</td>" +
					"</tr>";
			});
		}
		$("#glacierSearchLoader").hide();
		if (errors.length > 0) {
			$("#glacierSearchError").text(errors.join(" | ")).show();
		}
		if (html) {
			$("#glacierRecordingsBody").html(html);
			$("#glacierRecordingsResult").show();
			$("#glacierRecordingsBody tr[data-url]").each(function() {
				if ($(this).find(".glacier-restoring").length) {
					startGlacierRestorePoll(this);
				}
			});
		} else if (errors.length === 0) {
			$("#glacierSearchError").text("No recordings found for any of the entered IDs.").show();
		}
	} catch (e) {
		$("#glacierSearchLoader").hide();
		console.error("Glacier search error:", e);
		$("#glacierSearchError").text("Unable to connect to the server. Please try again.").show();
	}
}

function glacierStatusCells(sc, rec) {
	var badge = "";
	var actionBtn = "";
	if (sc === "GLACIER" || sc === "DEEP_ARCHIVE") {
		badge = "<span class='badge' style='background:#fff3cd; color:#856404; padding:4px 10px;'><i class='fa fa-snowflake-o mr-1'></i>Archived</span>";
		actionBtn = "<button class='btn btn-sm btn-warning' onclick=\"restoreGlacierRecording('" + encodeURIComponent(rec.url) + "', this)\"><i class='fa fa-undo mr-1'></i>Restore</button>";
	} else if (sc === "RESTORING") {
		badge = "<span class='badge glacier-restoring' style='background:#cce5ff; color:#004085; padding:4px 10px;'><i class='fa fa-spinner fa-spin mr-1'></i>Restoring</span>";
		actionBtn = "<span class='text-info font-weight-bold'>In progress</span>";
	} else if (sc === "RESTORED") {
		badge = "<span class='badge' style='background:#d4edda; color:#155724; padding:4px 10px;'><i class='fa fa-check-circle mr-1'></i>Available</span>";
		var expiry = rec.restoreExpiry ? " (until " + rec.restoreExpiry.split("T")[0] + ")" : "";
		actionBtn = "<span class='text-success font-weight-bold'>Restored" + expiry + "</span>";
	} else if (sc === "UNKNOWN") {
		badge = "<span class='badge' style='background:#e2e3e5; color:#383d41; padding:4px 10px;'><i class='fa fa-question-circle mr-1'></i>Unknown</span>";
		actionBtn = "<span class='text-muted'>Check on production</span>";
	} else {
		badge = "<span class='badge' style='background:#d4edda; color:#155724; padding:4px 10px;'><i class='fa fa-check-circle mr-1'></i>Available</span>";
		actionBtn = "<span class='text-success font-weight-bold'>Ready</span>";
	}
	return { badge: badge, actionBtn: actionBtn };
}

// Re-checks S3 for a restoring recording every minute; the glacier-recordings call
// also saves the confirmed state to LENS_RECORDINGS, so other views pick it up.
var GLACIER_POLL_INTERVAL_MS = 60000;
var GLACIER_POLL_MAX_ATTEMPTS = 20;
var glacierRestorePolls = {};

function stopAllGlacierRestorePolls() {
	for (var key in glacierRestorePolls) {
		clearInterval(glacierRestorePolls[key]);
	}
	glacierRestorePolls = {};
}

function startGlacierRestorePoll(rowEl) {
	var sessionId = decodeURIComponent($(rowEl).attr("data-session-id") || "");
	var url = decodeURIComponent($(rowEl).attr("data-url") || "");
	if (!sessionId || !url || glacierRestorePolls[url]) return;
	var attempts = 0;
	var inFlight = false;
	glacierRestorePolls[url] = setInterval(async function() {
		if (!document.body.contains(rowEl) || ++attempts > GLACIER_POLL_MAX_ATTEMPTS) {
			clearInterval(glacierRestorePolls[url]);
			delete glacierRestorePolls[url];
			return;
		}
		if (inFlight) return;
		inFlight = true;
		try {
			var data = await callCommonAjax({
				method: "POST",
				url: BASE_URL + CONTEXT_PATH + "api/v1/settings/glacier-recordings",
				body: { sessionId: sessionId },
				dataType: "json",
				global: false,
				showMessage: false
			});
			var rec = (data && data.status == "1" && data.recordings || []).find(function(r) { return r.url === url; });
			if (!rec || !rec.storageClass || rec.storageClass === "RESTORING" || rec.storageClass === "UNKNOWN") return;
			clearInterval(glacierRestorePolls[url]);
			delete glacierRestorePolls[url];
			var cells = glacierStatusCells(rec.storageClass, rec);
			$(rowEl).find("td:eq(2)").html(cells.badge);
			$(rowEl).find("td:eq(3)").html(cells.actionBtn);
		} catch (e) {
			console.error("Glacier restore poll error:", e);
		} finally {
			inFlight = false;
		}
	}, GLACIER_POLL_INTERVAL_MS);
}

async function restoreGlacierRecording(encodedUrl, btn) {
	var url = decodeURIComponent(encodedUrl);
	$(btn).prop("disabled", true).html("<i class='fa fa-spinner fa-spin mr-1'></i>Restoring...");
	try {
		var data = await callCommonAjax({
			method: "POST",
			url: BASE_URL + CONTEXT_PATH + "api/v1/settings/glacier-restore",
			body: { url: url },
			dataType: "json",
			global: true,
			showMessage: false,
			onFaildResolved: true
		});
		if (data.status == "1") {
			$("#glacierRestoreMsg").removeClass("alert-danger").addClass("alert-info").text(data.message).show();
			var row = $(btn).closest("tr");
			var cells = glacierStatusCells("RESTORING", {});
			row.find("td:eq(2)").html(cells.badge);
			row.find("td:eq(3)").html("<span class='text-info font-weight-bold'>In progress (1-5 min)</span>");
			startGlacierRestorePoll(row[0]);
		} else {
			$("#glacierRestoreMsg").removeClass("alert-info").addClass("alert-danger").text(data.message || "Restore failed.").show();
			$(btn).prop("disabled", false).html("<i class='fa fa-undo mr-1'></i>Restore");
		}
	} catch (e) {
		$("#glacierRestoreMsg").removeClass("alert-info").addClass("alert-danger").text("Unable to connect to the server. Please try again.").show();
		$(btn).prop("disabled", false).html("<i class='fa fa-undo mr-1'></i>Restore");
	}
}
