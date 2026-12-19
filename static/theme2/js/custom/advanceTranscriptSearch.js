function advanceTranscriptSearchStudent(formId, moduleId) {
	customLoader(true);
	hideMessageTheme2('');
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','advance-transcript-search-content'),
		data : JSON.stringify(getCallRequestForAdvanceTranscriptSearchStudent(formId, moduleId)),
		dataType : 'html',
		async:true,
		success : function(htmlContent) {
			if(htmlContent!=""){
            	var stringMessage = [];
            	stringMessage = htmlContent.split("|");
        		if(stringMessage[0] == "FAILED" || stringMessage[0] == "EXCEPTION" || stringMessage[0] == "SESSIONOUT"){
        			if(stringMessage[0] == "SESSIONOUT"){
        				redirectLoginPage();
        			}else{
        				showMessageTheme2(0, stringMessage[1]);
						customLoader(false);
        			}
        		} else {
    				$('#advTranscriptSearch').modal('hide');
    				$('#advance-search-content').html(htmlContent);
					customLoader(false);
        		}
				customLoader(false);
        		return false;
			}
		}
	});
}

function getCallRequestForAdvanceTranscriptSearchStudent(formId, moduleId){
	var requestTranscriptSearch = {};
	var authentication = {};
	var advanceTranscriptSearchDTO = {};
	var studentId = ($("#"+formId+" #studentId").val() || '').trim();
	advanceTranscriptSearchDTO['moduleId'] = moduleId;
	advanceTranscriptSearchDTO['gradeId'] = $("#"+formId+" #gradeId").select2('val');
	advanceTranscriptSearchDTO['studentName'] = ($("#"+formId+" #studentName").val() || '').trim();
	advanceTranscriptSearchDTO['studentEmail'] = studentId;
	advanceTranscriptSearchDTO['studentId'] = studentId;
	advanceTranscriptSearchDTO['studentEmailSearch'] = ($("#"+formId+" #studentEmailSearch").val() || '').trim();
	advanceTranscriptSearchDTO['countryId'] = $("#"+formId+" #countryId").select2('val');
	advanceTranscriptSearchDTO['studentRollNumber'] = ($("#"+formId+" #studentRollNumber").val() || '').trim();
	advanceTranscriptSearchDTO['sortBy'] = $("#"+formId+" #sortBy").select2('val');
	advanceTranscriptSearchDTO['startPosition'] = ($("#"+formId+" #startPosition").val() || '0').trim();
	advanceTranscriptSearchDTO['activeSession'] = $("#"+formId+" #activeSession").val();
	advanceTranscriptSearchDTO['numberOfRecords'] = ($("#"+formId+" #numberOfRecords").val() || '25').trim();
	advanceTranscriptSearchDTO['schoolUUID'] = SCHOOL_UUID;
	advanceTranscriptSearchDTO['schoolId'] = SCHOOL_ID;
	advanceTranscriptSearchDTO['transcriptStatus'] = $("#"+formId+" #transcriptStatus").select2('val');
	advanceTranscriptSearchDTO['transcriptHoldReasonId'] = $("#"+formId+" #transcriptHoldReasonId").select2('val');
	requestTranscriptSearch['advanceTranscriptSearchDTO'] = advanceTranscriptSearchDTO;
	authentication['hash'] = getHash();
	authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = "SCHOOL";
	authentication['schoolId'] = SCHOOL_ID;
	authentication['userId'] = USER_ID;
	authentication['schoolUUID'] = SCHOOL_UUID;
	requestTranscriptSearch['authentication'] = authentication;

	return requestTranscriptSearch;

}

function advanceTranscriptSearchStudentReset(formId){
	$("#"+formId+" #schoolId").val(SCHOOL_ID).trigger('change');
	$("#"+formId+" #gradeId").val('').trigger('change');
	$("#"+formId+" #activeSession").val('').trigger('change');
	$("#"+formId+" #studentName").val('');
	$("#"+formId+" #studentId").val('');
	$("#"+formId+" #studentEmailSearch").val('');
	$("#"+formId+" #countryId").val('').trigger('change');
	$("#"+formId+" #studentRollNumber").val('');
	$("#"+formId+" #sortBy").val('DESC').trigger('change');
	$("#"+formId+" #transcriptHoldReasonId").val('0').trigger('change');

	$("#"+formId+" #startPosition").val('0');
	$("#"+formId+" #numberOfRecords").val('25');
}