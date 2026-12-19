
//ADD PROVIDERID 01-06-2020 BY VIPIN
// function addSemesterMarks(formId, userId, studentId, semesterType,standardId,studentStandardId,studentSessionId, providerId) {
// 	hideMessage('');
// 	var postData = "userId="+userId+"&studentId="+studentId+"&semesterType="+semesterType+"&standardId="+standardId+"&studentStandardId="+studentStandardId+"&studentSessionId="+studentSessionId+"&providerId="+providerId;
// 	$.ajax({
// 		type : "GET",
// 		url : getURLForHTML('dashboard','get-semester-marks'),
// 		data : postData,
// 		dataType : 'html',
// 		cache : false,
// 		timeout : 600000,
// 		success : function(htmlContent) {
// 			if(htmlContent!=""){
//             	var stringMessage = [];
//             	stringMessage = htmlContent.split("|");
//         		if(stringMessage[0] == "FAILED" || stringMessage[0] == "EXCEPTION" || stringMessage[0] == "SESSIONOUT" ){
//         			if(stringMessage[0] == "SESSIONOUT"){
//         				redirectLoginPage();
//         			}else {
//         				showMessage(true, stringMessage[1]);
//         			}
//         		} else {
//         			$('#semesterMarksUploadContents').html(htmlContent);
//         		}
//         		return false;
// 			}
// 		}
// 	});
// }

function requestForSaveSemesterData(formId, submitType, courseProviderId, semSubjectStatus){
	var request = {};
	var marksRepresentDTO = {};
	marksRepresentDTO['submitType']=submitType;
	marksRepresentDTO['schoolId']=SCHOOL_ID;
	marksRepresentDTO['userId']=$('#'+formId+' #userId').val();
	marksRepresentDTO['studentId']=$('#'+formId+' #studentId').val();
	marksRepresentDTO['standardId']=$('#'+formId+' #standardId').val();
	marksRepresentDTO['studentStandardId']=$('#'+formId+' #studentStandardId').val();
	marksRepresentDTO['studentSessionId']=$('#'+formId+' #studentSessionId').val();
	marksRepresentDTO['courseProviderId']=$('#'+formId+' #courseProviderId').val();
	marksRepresentDTO['studentName']=$('#'+formId+' #studentName').val();
	marksRepresentDTO['guardianName']=$('#'+formId+' #parentName').val();
	// var dob = new Date($('#'+formId+' #birthDate').val());
	marksRepresentDTO['dateOfBirth']=$('#'+formId+' #birthDate').val();//changeDateFormat(dob, 'yyyy-mm-dd');
	marksRepresentDTO['gender']=$('#'+formId+' #gender').val();
	marksRepresentDTO['parentGender']=$('#'+formId+' #parentGender').val();
	marksRepresentDTO['nationality']=$('#'+formId+' #nationality').val();
	marksRepresentDTO['programStatus']=$('#'+formId+' #programStatus').val();
	marksRepresentDTO['semSubjectStatus']=semSubjectStatus;
	if($('#'+formId+' #progressionGrade').val()!=''){
		marksRepresentDTO['progressionGrade']=$('#'+formId+' #progressionGrade').val();
	}else{
		marksRepresentDTO['progressionGrade']=parseInt($('#'+formId+' #standardId').val())+1;
	}
	var semesterMarksDTO=[];

	var semesterMarksA={};
		if(editor1!=undefined){
			marksRepresentDTO['marksRemarks']=escapeCharacters(editor1.getData());
		}
//	if(!semSubjectStatus){
		//	marksRepresentDTO['marksRemarks']=$('#'+formId+' #marksRemarks').val();

			marksRepresentDTO['semesterGraduateDateT']=$('#'+formId+' #semesterBGraduateDate').val();
			marksRepresentDTO['semesterIssueDateT']=$('#'+formId+' #semesterBIssueDate').val();
			semesterMarksA['semester']='Semester A';
			if($("#currentSemesterMarks").attr('session_id')!=undefined){
				semesterMarksA['sessionId']= $("#currentSemesterMarks").attr('session_id');
			}else{
				semesterMarksA['sessionId']= $('#'+formId+' #studentSessionId').val();
			}

			var semesterMarks=[];
			$("#currentSemesterMarks tbody tr").each(function() {
				var marksDTO = {};
				marksDTO['courseType']=$(this).find(".courseType").val();
				marksDTO['marksId']=$(this).find(".marksId").val();
				marksDTO['subjectId']=$(this).find(".subjectId").val();
				var percentageObtained = $(this).find(".percentageObtained").val()
				marksDTO['percentageObtained']=$(this).find(".percentageObtained").val();
				marksDTO['courseProgress']=$(this).find(".courseProgress").val();
				marksDTO['gradeObtained']=$(this).find(".gradeCalculated").val();
				marksDTO['gradeCalculated']=$(this).find(".gradeCalculated").text();
				marksDTO['credits']=$(this).find(".credit").text();
				console.log("currentSemesterMarks=> ",$(this).find(".credit").text());
				marksDTO['status']=$(this).find(".status").val();
				marksDTO['gpaCalculated']=$(this).find(".gpaCalculated").text();
				semesterMarks.push(marksDTO);
			});
		semesterMarksA['semesterMarks']=semesterMarks;
		semesterMarksDTO.push(semesterMarksA);

		marksRepresentDTO['cumulativeGpa']=$('#'+formId+' #cumulativeGrade').html();
		marksRepresentDTO['marks']=semesterMarksDTO;
		request['marksRepresentDTO'] = marksRepresentDTO;
		request['sessionUserId'] = USER_ID;
	return request;
}

function saveSemesterMarks(formId, submitType, semSubjectStatus,roleModuleId,roundOfRule){
	$('#transcriptErrMsg').text('');
	var validationType='self';
	var courseProviderId = $('#'+formId+' #courseProviderId').val();
	if(semSubjectStatus=='false'){
	validationType='all';
//		if($('#'+formId+' #semesterBGraduateDate').val()=='' || $('#'+formId+' #semesterBGraduateDate').val()==undefined){
//			$('#transcriptErrMsg').text('Graduated Date is mandatory.');
//			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
//			return false;
//		}
		if($('#'+formId+' #semesterBIssueDate').val()=='' || $('#'+formId+' #semesterBGraduateDate').val()==undefined){
			$('#transcriptErrMsg').text('Date of Issuance is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}

		if($('#marksRemarks').val().length>200){
			$('#transcriptErrMsg').text('Remarks can not more than 200 characters.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			 return false;
		}
		if($('#'+formId+' #programStatus').val()=="" || $('#'+formId+' #programStatus').val()==undefined){
			$('#transcriptErrMsg').text('Please choose program status.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			 return false;
		}
		if($('#'+formId+' #standardId').val()!=3 && $('#'+formId+' #standardId').val()!=9 && $('#'+formId+' #standardId').val()!=10 && !$('#'+formId+' #standardId').val()>=19){
			if($('#'+formId+' #progressionGrade').val()=="" || $('#'+formId+' #progressionGrade').val()==undefined){
				$('#transcriptErrMsg').text('Grade for Progression is mandatory');
				 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
				 return false;
			}
		}
		if($('#'+formId+' #studentName').val()=='' || $('#'+formId+' #studentName').val()==undefined){
			$('#transcriptErrMsg').text('Student Name is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		if($('#'+formId+' #parentName').val()=='' || $('#'+formId+' #parentName').val()==undefined){
			$('#transcriptErrMsg').text('Parent Name is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		if($('#'+formId+' #gender').val()=='' || $('#'+formId+' #gender').val()==undefined){
			$('#transcriptErrMsg').text('gender is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		if($('#'+formId+' #nationality').val()=='' || $('#'+formId+' #nationality').val()==undefined){
			$('#transcriptErrMsg').text('Nationality is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		if($('#'+formId+' #birthDate').val()=='' || $('#'+formId+' #birthDate').val()==undefined){
			$('#transcriptErrMsg').text('Date of Birth is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		if($('#'+formId+' #parentGender').val()=='' || $('#'+formId+' #parentGender').val()==undefined){
			$('#transcriptErrMsg').text('Parent gender is mandatory.');
			 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			return false;
		}
		getCumulativeGrade();
		validationFlag = validateSemesterMarks('currentSemesterMarks', submitType, validationType, courseProviderId,roundOfRule);
		if(!validationFlag){
			return false;
		}
	}
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','save-semester-marks'),
		data : JSON.stringify(requestForSaveSemesterData(formId, submitType, courseProviderId, semSubjectStatus)),
		dataType : 'json',
		cache : false,
		timeout : 600000,
		success : function(data) {
			if (data['status'] == '0' || data['status'] == '2') {
				if(data['status'] == '2'){
					redirectLoginPage();
				}else{
					$('#transcriptErrMsg').text(data['message']);
					 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
				}
			} else {
				$('#transcriptErrMsg').text(data['message']);
				$("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
				setTimeout(function(){hideMessage('');}, 3100);

			}
			return false;
		}
	});
}

function validateSemesterMarks(tableId, submitType, validationType, courseProviderId,roundOfRule){
	console.log('validateSemesterMarks :: '+tableId);
	var returnStatus=true;
	var position=1;
	var gradeCount=0;
	var statusCount=0;
	var percentageCount=0;

	var calculatePassingRuleStatus=true;
	var validEntryCount=0;
	$("#"+tableId+ " tbody tr").each(function() {
		$(this).removeClass('tr-red');
		var status = $(this).find(".status").val();
		// var gradeObtained = $(this).find(".gradeObtained").val();
		var credit= $(this).find(".credit").html();
		// console.log('gradeObtained: '+gradeObtained)
		// if(gradeObtained!=''){
		// 	gradeCount+=1;
		// }else{
		 	if(status=='Incomplete'){
				gradeCount+=1;
			}
		// }
		
		var percentageObtained = $(this).find(".percentageObtained").val();
		if(percentageObtained!=''){
			percentageCount+=1;
		}else{
			if(status=='Incomplete'){
				percentageCount+=1;
			}
		}
		if(status=='Completed' || status=='Repeated' || status=='Incomplete'){
			statusCount+=1;
			var ruleStatus=calculateSemesterPassingRule(tableId, position, true, true, submitType, false, courseProviderId,credit,roundOfRule);
			console.log('ruleStatus :: '+ruleStatus);
			if(ruleStatus){
				validEntryCount+=1;
			}
			if(!ruleStatus){
				if(calculatePassingRuleStatus){
					calculatePassingRuleStatus = false;
				}
			}
		}
		position++;
	});
//	if(statusCount == percentageCount && statusCount == gradeCount){
//
//	}else{
//		$('#transcriptErrMsg').text('You have missed some relevant data.');
//		$("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
//		return false;
//	}
//
//	if(statusCount==0){
//		$('#transcriptErrMsg').text('You can not withdraw all courses!');
//		 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
//		return false;
//	}
//	if(validEntryCount==0){
//		$('#transcriptErrMsg').text('Please provide grades for atleast one course.');
//		 $("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top}, 800);
//		return false;
//	}
	return calculatePassingRuleStatus;
}
//submitType==1 save & confirm
//submitType==2 save
function calculateSemesterPassingRule(tableId, position, errorWaring, errorMessage, submitType, needToCalCumuGrade, courseProviderId, credit,roundOfRule){
	var standardId =$('#studentSemesterMarksForm #standardId').val();
	console.log("needToCalCumuGrade=>",needToCalCumuGrade);
	$('#transcriptErrMsg').text('');
	console.log('calculateSemesterPassingRule position: '+position);
	$('#'+tableId+' #tr-'+position).removeClass('tr-red');
	var courseType = $('#'+tableId+' #courseType-'+position).val();
	var marksId = $('#'+tableId+' #marksId-'+position).val();
	var subjectId = $('#'+tableId+' #subjectId-'+position).val();
	var percentageObtained = $('#'+tableId+' #percentageObtained-'+position).val();
	var courseProgress = $('#'+tableId+' #courseProgress-'+position).val();
	var duration = $('#'+tableId+' #percentageObtained-'+position).attr("data-duration");
	// var gradeObtained = $('#'+tableId+' #gradeObtained-'+position +' option:selected').val();
	var gradeCalculated = $('#'+tableId+' #gradeCalculated-'+position).html();
	var credit = credit;
	var status = $('#'+tableId+' #status-'+position +' option:selected').val();
	var checkCondition=true;
	var validationFlag=true;
	console.log("credit=> ", credit);
	console.log("duration=> ", duration);

	if(standardId>3 && standardId<11){
		if(percentageObtained>=50 & percentageObtained<59.5){
			$('#'+tableId+' #tr-'+position).addClass('tr-yellow1');
		}else{
			$('#'+tableId+' #tr-'+position).removeClass('tr-yellow1');
		}
	}
	if(status=='Withdrawn' || status=='Incomplete'){
		checkCondition=false;
	}else{
		if(percentageObtained==''){
			if(submitType==2){
				checkCondition=false;
			}
		}
	}
	
	
	if(checkCondition){
		if (percentageObtained==''){
			validationFlag=false;
			if(errorMessage){
				$('#transcriptErrMsg').text('Percentage scored cannot be blank');
				$("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			}
		}else if (parseFloat(percentageObtained) < 0 ){
			validationFlag=false;
			if(errorMessage){
				$('#transcriptErrMsg').text('Percentage scored cannot be less than 0');
				$("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			}
		}else if (parseFloat(percentageObtained)>110){
			validationFlag=false;
			if(errorMessage){
				$('#transcriptErrMsg').text('Percentage scored cannot be more than 100');
				$("body,html").animate({scrollTop: $("#transcriptErrMsg").offset().top - 70}, 800);
			}
		}
	}
	if(status!='Incomplete'){
		 getSemesterGrade(tableId, courseType, percentageObtained, position, courseProviderId, duration,credit,status, courseProgress,roundOfRule);
	}
	if(courseProgress<100){
		$('#'+tableId+' #status-'+position).val('Incomplete');
		$('#'+tableId+' #credit-'+position).html('0.0');
		$('#'+tableId+' #gpaCalculated-'+position).html('0.0');
		$('#'+tableId+' #gradeCalculated-'+position).html('I');
	}else{
		$('#'+tableId+' #status-'+position).val('Completed');
		status = 'Completed';
		if(!$('#'+tableId+' #courseProgress-'+position).prop('disabled')){
			credit = $('#'+tableId+' #subjectCredit-'+position).html();
		}
		$('#'+tableId+' #credit-'+position).html(credit);
		getSemesterGrade(tableId, courseType, percentageObtained, position, courseProviderId, duration,credit,status, courseProgress,roundOfRule);
	}
	
	if(needToCalCumuGrade){
		getCumulativeGrade();
	}
	if(!validationFlag){
		if(errorWaring){
			$('#'+tableId+' #tr-'+position).addClass('tr-red');
		}
	}
	return validationFlag;
}

function getRemarks(){
	
	customLoader(true);
	var cgpaRemarks = parseFloat($('#cumulativeGrade').html()).toFixed(2);
	var standardId =$('#studentSemesterMarksForm #standardId').val();
	var ProgressionGrade = $('#studentSemesterMarksForm #progressionGrade').val();
	
	var remarks = editor1.getData();
	var ProgressionGradeNm = $('#studentSemesterMarksForm #progressionGrade option:selected').text().replace('GRADE','Grade');
	var updateGrade=true;
	var failstatus = false;
	$("#currentSemesterMarks tbody tr").each(function() {
		var grade = $(this).find(".gradeCalculated").html();
		if(grade=='F' || grade=='I' || grade=='W'){
			failstatus = true;
			updateGrade=false;
		}
	});
	if(standardId==7){
		$('#studentSemesterMarksForm #progressionGrade').val(standardId);
		ProgressionGradeNm = $('#studentSemesterMarksForm #progressionGrade option:selected').text().replace('GRADE','Grade');
		if(failstatus){
			if(cgpaRemarks<1.05){
				editor1.setData('Credit Requirement - Incomplete <br/><br/> Needs to Repeat '+ProgressionGradeNm);
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.05){
				editor1.setData('Academic Performance - Needs Improvement <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.55){
				editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.05){
				editor1.setData('Academic Performance - Good <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.55){
				editor1.setData('Academic Performance - Very Good <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.99){
				editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else {
				editor1.setData('Academic Performance - Outstanding <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}
		}else{

			if(cgpaRemarks<1.05){
				editor1.setData('Credit Requirement - Incomplete <br/><br/> Needs to Repeat '+ProgressionGradeNm);
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.05){
				editor1.setData('Academic Performance - Needs Improvement <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.55){
				editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Complete ');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.05){
				editor1.setData('Academic Performance - Good <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.55){
				editor1.setData('Academic Performance - Very Good <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.99){
				editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else {
				editor1.setData('Academic Performance - Outstanding <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}
		}

	}else if(standardId<7 || (standardId>=11 && standardId<=17) ){
		if(cgpaRemarks<1.05){
			$('#studentSemesterMarksForm #progressionGrade').val(ProgressionGrade - 1);
			if(ProgressionGrade == standardId){
				$('#studentSemesterMarksForm #progressionGrade').val(standardId);
				var pGNew = $('#studentSemesterMarksForm #progressionGrade option:selected').text().split(' ');
				ProgressionGradeNm=pGNew[0].replace('GRADE','Grade')+' '+ ++pGNew[1];
				editor1.setData('Not Eligible for '+ProgressionGradeNm);
			}else{
				editor1.setData('Not Eligible for '+ProgressionGradeNm);
			}
			editor1.execute( 'alignment', { value: 'center' } );
			$('#studentSemesterMarksForm #progressionGrade').val(standardId);
		}else {
			if(updateGrade){
				if(standardId==ProgressionGrade){
					if(standardId==16){
						$('#studentSemesterMarksForm #progressionGrade').val(1);
					}else{
						$('#studentSemesterMarksForm #progressionGrade').val(++ProgressionGrade);
					}
					ProgressionGradeNm = $('#studentSemesterMarksForm #progressionGrade option:selected').text().replace('GRADE','Grade');
				}
			}else{
				if(standardId!=ProgressionGrade){
					$('#studentSemesterMarksForm #progressionGrade').val(standardId);
					var pGNew = $('#studentSemesterMarksForm #progressionGrade option:selected').text().split(' ');
					ProgressionGradeNm=pGNew[0].replace('GRADE','Grade')+' '+ ++pGNew[1];
	
				}else{
					var pGNew = $('#studentSemesterMarksForm #progressionGrade option:selected').text().split(' ');
					ProgressionGradeNm=pGNew[0].replace('GRADE','Grade')+' '+ ++pGNew[1];
				}
			}
			
			if(failstatus){
				if(cgpaRemarks<=2.05){
					editor1.setData('Academic Performance - Needs Improvement <br/> <br/> Credit Requirement - Incomplete <br/><br/> Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=2.55){
					editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Incomplete <br/> <br/> Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.05){
					editor1.setData('Academic Performance - Good <br/> <br/> Credit Requirement - Incomplete <br/> <br/> Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.55){
					editor1.setData('Academic Performance - Very Good <br/> <br/> Credit Requirement - Incomplete <br/><br/>  Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.99){
					editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Incomplete <br/> <br/> Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else {
					editor1.setData('Academic Performance - Outstanding <br/> <br/> Credit Requirement - Incomplete <br/><br/>  Not Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}
			}else{
				if(cgpaRemarks<=2.05){
					editor1.setData('Academic Performance - Needs Improvement <br/><br/>  Credit Requirement - Complete <br/> <br/> Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=2.55){
					editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Complete <br/><br/>  Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.05){
					editor1.setData('Academic Performance - Good <br/><br/>  Credit Requirement - Complete <br/><br/> Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.55){
					editor1.setData('Academic Performance - Very Good <br/><br/>  Credit Requirement - Complete <br/><br/>  Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else if(cgpaRemarks<=3.99){
					editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Complete <br/><br/>  Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}else {
					editor1.setData('Academic Performance - Outstanding <br/><br/>  Credit Requirement - Complete <br/><br/>  Eligible for '+ProgressionGradeNm);
					editor1.execute( 'alignment', { value: 'center' } );
				}
			}
		}
	}else if(standardId==19 || standardId==9 || standardId==10 || standardId==20 || standardId==21){
		$('#studentSemesterMarksForm #progressionGrade').val('');
		if(failstatus){
			if(cgpaRemarks<1.05){
				editor1.setData('Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.05){
				editor1.setData('Academic Performance - Needs Improvement <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.55){
				editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.05){
				editor1.setData('Academic Performance - Good <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.55){
				editor1.setData('Academic Performance - Very Good <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.99){
				editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else {
				editor1.setData('Academic Performance - Outstanding <br/> <br/> Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}
		}else{

			if(cgpaRemarks<1.05){
				editor1.setData('Credit Requirement - Incomplete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.05){
				editor1.setData('Academic Performance - Needs Improvement <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=2.55){
				editor1.setData('Academic Performance - Satisfactory <br/><br/>  Credit Requirement - Complete ');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.05){
				editor1.setData('Academic Performance - Good <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.55){
				editor1.setData('Academic Performance - Very Good <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else if(cgpaRemarks<=3.99){
				editor1.setData('Academic Performance - Excellent <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}else {
				editor1.setData('Academic Performance - Outstanding <br/><br/>  Credit Requirement - Complete');
				editor1.execute( 'alignment', { value: 'center' } );
			}
		}

	}
	customLoader(false);
}

//gradeType = 1 :: FULL-TIME-SUBJECT
//gradeType = 2 :: CREDIT-RECOVERY-SUBJECT
//gradeType = 3 :: Honors Course
function getSemesterGrade(tableId, courseType, percentage, position, courseProviderId, duration,subjectCredit, status, courseProgress,roundOfRule) {
	console.log("getSemesterGrade=> ", courseProviderId);
	console.log("getSemesterGrade duration=> ", duration);
	var gpa = "0.00";
	var grade = "F";
	if(status=='Incomplete'){
		grade = "I";
	}else if(status=='-'){
		grade = "F";
	}else{
		console.log('getSemesterGrade: courseType: '+ courseType+ ' percentage: '+percentage+' position: '+position);
		if(roundOfRule==2){
			percentage = Math.round(percentage);
			console.log('Round off percentge :: ',percentage)
		}
		//apply condition here
		if(courseType == 'FT' || courseType == 'CR'|| courseType == 'CTE'){
			if(percentage>100){
				grade = "A+";
				gpa = 4.00 * subjectCredit;
			}else if(percentage>=95.1){
				grade = "A+";
				gpa = 4.00 * subjectCredit;
			}else if(percentage>=92.1){
				grade = "A";
				gpa = 4.00 * subjectCredit;
			}else if(percentage>=88.1){
				grade = "A-";
				gpa = 3.70 * subjectCredit;
			}else if(percentage>=85.1){
				grade = "B+";
				gpa = 3.30 * subjectCredit;
			}else if(percentage>=82.1){
				grade = "B";
				gpa = 3.00 * subjectCredit;
			}else if(percentage>=78.1){
				grade = "B-";
				gpa = 2.70 * subjectCredit;
			}else if(percentage>=75.1){
				grade = "C+";
				gpa = 2.30 * subjectCredit;
			}else if(percentage>=72.1){
				grade = "C";
				gpa = 2.00 * subjectCredit;
			}else if(percentage>=68.1){
				grade = "C-";
				gpa = 1.70 * subjectCredit;
			}else if(percentage>=65.1){
				grade = "D+";
				gpa = 1.30 * subjectCredit;
			}else if(percentage>=62.1){
				grade = "D";
				gpa = 1.00 * subjectCredit;
			}else if(percentage>=59.1){
				grade = "D-";
				gpa = 0.70 * subjectCredit;
			}else{
				grade = "F";
				gpa = "0.00";
			}
		}else if(courseType == 'AP'){
			if(percentage>100){
				grade = "A+";
				gpa = 5.00 * subjectCredit;
			}else if(percentage>=95.1){
				grade = "A+";
				gpa = 5.00 * subjectCredit;
			}else if(percentage>=92.1){
				grade = "A";
				gpa = 5.00 * subjectCredit;
			}else if(percentage>=88.1){
				grade = "A-";
				gpa = 4.70 * subjectCredit;
			}else if(percentage>=85.1){
				grade = "B+";
				gpa = 4.30 * subjectCredit;
			}else if(percentage>=82.1){
				grade = "B";
				gpa = 4.00 * subjectCredit;
			}else if(percentage>=78.1){
				grade = "B-";
				gpa = 3.70 * subjectCredit;
			}else if(percentage>=75.1){
				grade = "C+";
				gpa = 3.30 * subjectCredit;
			}else if(percentage>=72.1){
				grade = "C";
				gpa = 3.00 * subjectCredit;
			}else if(percentage>=68.1){
				grade = "C-";
				gpa = 2.70 * subjectCredit;
			}else if(percentage>=65.1){
				grade = "D+";
				gpa = 2.30 * subjectCredit;
			}else if(percentage>=62.1){
				grade = "D";
				gpa = 2.00 * subjectCredit;
			}else if(percentage>=59.1){
				grade = "D-";
				gpa = 1.70 * subjectCredit;
			}else{
				grade = "F";
				gpa = 1.00 * subjectCredit;
			}
		}else if(courseType == 'HON' || courseType == 'ADV'){
			if(percentage>100){
				grade = "A+";
				gpa = 4.50 * subjectCredit;
			}else if(percentage>=95.1){
				grade = "A+";
				gpa = 4.50 * subjectCredit;
			}else if(percentage>=92.1){
				grade = "A";
				gpa = 4.50 * subjectCredit;
			}else if(percentage>=88.1){
				grade = "A-";
				gpa = 4.20 * subjectCredit;
			}else if(percentage>=85.1){
				grade = "B+";
				gpa = 3.80 * subjectCredit;
			}else if(percentage>=82.1){
				grade = "B";
				gpa = 3.50 * subjectCredit;
			}else if(percentage>=78.1){
				grade = "B-";
				gpa = 3.20 * subjectCredit;
			}else if(percentage>=75.1){
				grade = "C+";
				gpa = 2.80 * subjectCredit;
			}else if(percentage>=72.1){
				grade = "C";
				gpa = 2.50 * subjectCredit;
			}else if(percentage>=68.1){
				grade = "C-";
				gpa = 2.20 * subjectCredit;
			}else if(percentage>=65.1){
				grade = "D+";
				gpa = 1.80 * subjectCredit;
			}else if(percentage>=62.1){
				grade = "D";
				gpa = 1.50 * subjectCredit;
			}else if(percentage>=59.1){
				grade = "D-";
				gpa = 1.20 * subjectCredit;
			}else{
				grade = "F";
				gpa = 0.5 * subjectCredit;
			}
		}
	}
	$('#'+tableId+' #gradeCalculated-'+position).html(grade);
	$('#'+tableId+' #gpaCalculated-'+position).html(parseFloat(gpa).toFixed(2));
	if(grade=='F'){
		$('#'+tableId+' #credit-'+position).html('0.0');
	}else{
		if(courseProviderId==2 || courseProviderId==31 || courseProviderId==36 || courseProviderId==37 || courseProviderId==38){
			$('#'+tableId+' #credit-'+position).html(subjectCredit);
		}
	}
	return grade;
}

// Percentage-only grade helper (uses FT/CR/CTE threshold mapping).
function getGradeFromPercentage(percentage) {
	var score = parseFloat(percentage);
	if (isNaN(score)) {
		return "F";
	}
	if (score > 100 || score >= 95.1) {
		return "A+";
	} else if (score >= 92.1) {
		return "A";
	} else if (score >= 88.1) {
		return "A-";
	} else if (score >= 85.1) {
		return "B+";
	} else if (score >= 82.1) {
		return "B";
	} else if (score >= 78.1) {
		return "B-";
	} else if (score >= 75.1) {
		return "C+";
	} else if (score >= 72.1) {
		return "C";
	} else if (score >= 68.1) {
		return "C-";
	} else if (score >= 65.1) {
		return "D+";
	} else if (score >= 62.1) {
		return "D";
	} else if (score >= 59.1) {
		return "D-";
	}
	return "F";
}

function getCumulativeGrade(){
	var cumulativeGpa=0.0;
	var sumPreCgpa=0.0;
	var standardId = $('#studentSemesterMarksForm #standardId').val();
	var noOfCourse=0;
	var currentSubjectId=0;
	var cgpaSubjectCreditStaus = $('#cgpaSubjectCreditStaus').val();
	var needTocalculatePrevious =true;
	if(cgpaSubjectCreditStaus=='Apply'){
		$("#currentSemesterMarks tbody tr").each(function() {
			currentSubjectId =$(this).find(".subjectId").val();
			if($(this).find(".status").val()=='Completed' || $(this).find(".status").val()=='Incomplete' ){
				cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
				console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
				noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".subjectCredit").text().trim()) );
			}else if($(this).find(".status").val()=='Repeated'){
				cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
				console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
				noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".subjectCredit").text().trim()) );
			}
			if($('#studentSemesterMarksForm #showPrevMarks').val() == 'show'){
				if(needTocalculatePrevious) {
					$("#prevSemesterMarks tbody tr").each(function() {
						var preSubjectId=$(this).find(".subjectId").val();
						if(preSubjectId!=currentSubjectId){
							cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
							console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
							if($(this).find(".credit").text().trim()!='-'){
								noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".credit").text().trim()) );
							}
						}
						preSubjectId=0;
					});
					needTocalculatePrevious=false;
				}
			}
			currentSubjectId=0;
		});
	}else{
		$("#currentSemesterMarks tbody tr").each(function() {
			currentSubjectId =$(this).find(".subjectId").val();
			if($(this).find(".status").val()=='Completed' || $(this).find(".status").val()=='Incomplete' ){
				cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
				console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
				noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".credit").text().trim()) );
			}else if($(this).find(".status").val()=='Repeated'){
				cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
				console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
				noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".credit").text().trim()) );
			}
			if($('#studentSemesterMarksForm #showPrevMarks').val() == 'show'){
				$("#prevSemesterMarks tbody tr").each(function() {
					var preSubjectId=$(this).find(".subjectId").val();
					if(preSubjectId!=currentSubjectId){
						cumulativeGpa = parseFloat( parseFloat(cumulativeGpa)+ parseFloat($(this).find(".gpaCalculated").text().trim()) );
						console.log('currentSemesterMarks cumulativeGpa '+cumulativeGpa + ' = '+$(this).find(".gpaCalculated").text().trim())
						noOfCourse = parseFloat( parseFloat(noOfCourse)+ parseFloat($(this).find(".credit").text().trim()) );
					}
					preSubjectId=0;
				});
			}
			currentSubjectId=0;
		});
	}

	if(cumulativeGpa==0 && noOfCourse==0){
		$('#cumulativeGrade').html('0.00');
	}else{
		var cumulativeGrade = Math.round(parseFloat(cumulativeGpa/noOfCourse)*Math.pow(10,3))/Math.pow(10,3);
		console.log('final noOfCourse '+noOfCourse +', cumulativeGpa '+cumulativeGpa+', cumulativeGrade '+cumulativeGrade)
		cumulativeGrade = Math.round(parseFloat(cumulativeGrade)*Math.pow(10,2))/Math.pow(10,2);
		$('#cumulativeGrade').html(parseFloat(cumulativeGrade).toFixed(2));
	}
	if(standardId==16 || standardId==3 || standardId==7){
		if(cumulativeGpa!=0){
			var currentGpa = parseFloat(cumulativeGpa/noOfCourse).toFixed(2);
			 sumPreCgpa = $('#studentSemesterMarksForm #cumulativeGpaForPreGrade').val();
			var avgCgpa = parseFloat(sumPreCgpa)+ parseFloat(currentGpa);
			console.log("avg Cgpa", avgCgpa);
			if(standardId==16){
				$('#avgCumulativeGrade').html(parseFloat(avgCgpa/5).toFixed(2));
			}else if(standardId==3){
				$('#avgCumulativeGrade').html(parseFloat(avgCgpa/3).toFixed(2));
			}else if(standardId==7){
				$('#avgCumulativeGrade').html(parseFloat(avgCgpa/4).toFixed(2));
			}else{

			}

		}
	}
}
function publishSemesterMarks(studentId, standardId, studentStandardId){
	// Confirm before publishing; warn that a Show-to-student = Y transcript becomes visible to the student.
	var shownToStudent = ($('#showTranscriptToStudent').val() || '').toUpperCase() === 'Y';
	showConfirmTheme2(
		shownToStudent
			? 'Publish this transcript and make it visible to the student on their dashboard? The student and parent will be able to see it.'
			: 'Publish this transcript now?',
		function() { publishSemesterMarksDo(studentId, standardId, studentStandardId); },
		{ title : 'Publish transcript?', confirmLabel : 'Yes, publish' }
	);
}

function publishSemesterMarksDo(studentId, standardId, studentStandardId){
	$('#publishSemestermarks').attr('disabled','disabled');
	var showTranscriptToStudent = $('#showTranscriptToStudent').val();
	var data={};
	data['studentId']=studentId;
	data['standardId']=standardId;
	data['studentStandardId']=studentStandardId;
	data['showTranscriptToStudent']=showTranscriptToStudent;
	data['userId']=USER_ID;
	$.ajax({
		type : "POST",
		contentType:APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','publish-student-semester-transcript'),
		data : JSON.stringify(data),
		dataType : 'html',
		cache : false,
		timeout : 600000,
		success : function(htmlContent) {
			// The server answers "FAILED|reason" when the transcript may not be published
			// (on hold, documents missing, or progress below the minimum).
			var parts = (htmlContent || '').split('|');
			var status = $.trim(parts[0]);
			if (status == 'FAILED' || status == 'EXCEPTION') {
				showMessageTheme2(0, $.trim(parts.slice(1).join('|')) || 'The transcript could not be published.', '', true);
				$('#publishSemestermarks').removeAttr('disabled');
				return;
			}
			showMessageTheme2(1, 'Student Transcript has been published on student dashboard.', '', true);
			$('#publishSemestermarks').hide();
			// Once published, the "Publish without Show" option no longer applies — hide it immediately
			// (not only after a refresh), the same way the Publish button is hidden.
			$('#btnPublishWithoutShow').hide();
			$('#transcriptHoldControls').empty();
		},
		error : function() {
			// Without this, a network failure or 5xx leaves Publish permanently disabled and silent.
			showMessageTheme2(0, 'The transcript could not be published. Please try again.', '', true);
			$('#publishSemestermarks').removeAttr('disabled');
		}
	});
}

/* ---------------------------------------------------------------------------------------------
   Transcript on Hold / Release hold — admin, on the not-yet-published transcript page.
   The page only carries <span id="transcriptHoldControls" data-ssid="...">; everything else is
   drawn here from /admin-transcript-hold-state, so every transcript format gets the same controls.
   --------------------------------------------------------------------------------------------- */
/* ---- Bottom action bar polish (one place for every transcript format) --------------------------
   The transcript JSPs render the Download / Publish / Publish-without-Show / Show-to-Student / Backstage
   controls as plain green <a> with inline styles. We re-skin them here into a tidy toolbar with a clear
   primary/secondary hierarchy and an accessible select, so no JSP has to change. The Hold/Release button
   is injected by renderTranscriptHoldControls below and uses the same .tx-act classes.
   Kept as separate links (each its own Tab stop), not a role="toolbar" roving group, since these are
   distinct actions rather than a tight set of formatting controls. */
function txActIcon(d) {
	return '<svg class="tx-ico" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
}
var TX_ACT_ICONS = {
	download: '<path d="M12 3v11"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/>',
	hold: '<rect x="7" y="5" width="3.2" height="14" rx="1.1"/><rect x="13.8" y="5" width="3.2" height="14" rx="1.1"/>',
	publish: '<path d="M4 12l5 5L20 6"/>',
	hide: '<path d="M3 3l18 18"/><path d="M10.6 10.7a2 2 0 002.7 2.8"/><path d="M6.6 6.7C4.4 8 2.8 10 2 12c2 4.2 6 7 10 7 1.5 0 3-.3 4.3-.9"/><path d="M9.8 5.1A9.3 9.3 0 0112 5c4 0 8 2.8 10 7a15 15 0 01-2.2 3"/>',
	save: '<path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
	upload: '<path d="M12 16V8"/><path d="M8 11l4-4 4 4"/><path d="M5 19h14"/>',
	doc: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/>'
};

function ensureTranscriptActionBarStyles() {
	if (document.getElementById('transcriptActionBarStyles')) { return; }
	$('head').append('<style id="transcriptActionBarStyles">'
		+ '.downloadpage.tx-bar{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;margin:24px auto 6px}'
		// The publish warning / on-hold notice are flex items too; force them onto their own full-width line
		// below the buttons instead of sitting beside them.
		+ '.downloadpage.tx-bar #transcriptPublishWarning,.downloadpage.tx-bar #transcriptHoldNotice{flex:1 0 100%;inline-size:100%;margin:8px auto 0 !important;text-align:center}'
		+ '.tx-act{box-sizing:border-box !important;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:11px 20px !important;border-radius:12px !important;border:1px solid transparent !important;'
			+ 'font:600 15px/1 "Segoe UI",system-ui,-apple-system,Arial,sans-serif !important;text-decoration:none !important;cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.06);'
			+ 'transition:transform .12s ease,box-shadow .12s ease,background-color .12s ease,border-color .12s ease;margin:0 !important}'
		+ '.tx-act .tx-ico{inline-size:17px;block-size:17px;flex:none}'
		+ '.tx-act:focus-visible{outline:3px solid #9ec3ff;outline-offset:2px}'
		+ '.tx-act--primary{background:linear-gradient(180deg,#2fa24c,#1e7d34) !important;border-color:#1b7030 !important;color:#fff !important}'
		+ '.tx-act--ghost{background:#fff !important;border-color:#cfd6e0 !important;color:#243043 !important;box-shadow:0 1px 2px rgba(16,24,40,.08)}'
		+ '.tx-act--secondary{background:#eafaef !important;border-color:#9bdcac !important;color:#15692c !important;box-shadow:none}'
		+ '.tx-act--hold{background:linear-gradient(180deg,#d98a08,#b9730a) !important;border-color:#a86808 !important;color:#fff !important}'
		+ '@media (hover:hover){.tx-act:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(16,24,40,.16)}'
			+ '.tx-act--ghost:hover{background:#f3f6fb !important;border-color:#b7c0ce !important}'
			+ '.tx-act--secondary:hover{background:#ddf5e4 !important}}'
		+ '@media (prefers-reduced-motion:reduce){.tx-act{transition:none}.tx-act:hover{transform:none}}'
		+ '@media (forced-colors:active){.tx-act{border:1px solid ButtonText !important;color:ButtonText !important;background:ButtonFace !important}}'
		+ '.tx-showbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:16px auto 4px}'
		// color:inherit so the label stays readable on both the white marks pages and the dark view-after-publish page.
		+ '.tx-showbar .tx-showlabel{margin:0 !important;padding:0 !important;font:600 14px/1 "Segoe UI",system-ui,Arial,sans-serif !important;color:inherit !important;inline-size:auto !important;display:inline-flex !important;align-items:center}'
		+ '.tx-select{box-sizing:border-box !important;appearance:none;-webkit-appearance:none;min-inline-size:92px !important;min-block-size:44px !important;inline-size:auto !important;margin:0 !important;padding:9px 36px 9px 13px !important;'
			+ 'border:1px solid #cfd6e0 !important;border-radius:10px !important;font:500 14px/1 inherit !important;color:#1f2937 !important;cursor:pointer;'
			+ 'background:#fff url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2214%22%20height%3D%2214%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%236b7280%22%20stroke-width%3D%222.5%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E") no-repeat right 13px center !important}'
		+ '.tx-select:focus-visible{outline:3px solid #9ec3ff;outline-offset:2px;border-color:#2e7d32 !important}'
		// Card on the bare view-after-publish page (no transcript toolbar there): a white surface with the
		// controls laid out as an aligned 3-column grid (label | select | button) instead of floating rows.
		// display:contents flattens the JSP wrapper divs so each row's label/select/button share the grid.
		+ '.tx-panel{max-inline-size:660px;margin:28px auto 40px;padding:26px 30px 30px;background:#fff;color:#1f2937;border:1px solid #e6e9ef;border-radius:18px;box-shadow:0 18px 48px rgba(16,24,40,.26);'
			+ 'display:grid;grid-template-columns:max-content minmax(120px,1fr) max-content;gap:18px 18px;align-items:center;justify-content:center}'
		+ '.tx-panel>div{display:contents !important}'
		+ '.tx-panel .tx-showbar{display:contents !important}'
		+ '.tx-panel-title{grid-column:1/-1;margin:0 0 4px;padding:0 0 14px;border-bottom:1px solid #eef1f5;font:700 16px/1.3 "Segoe UI",system-ui,-apple-system,Arial,sans-serif;color:#1f2937;text-align:center}'
		+ '.tx-panel .tx-showlabel{justify-self:end;text-align:right}'
		+ '.tx-panel .tx-select{justify-self:stretch;inline-size:100% !important;min-inline-size:0 !important}'
		+ '.tx-panel .tx-act{justify-self:stretch;inline-size:100%;min-height:44px;padding:9px 18px !important;border-radius:10px !important}'
		+ '.tx-panel .tx-act--ghost{grid-column:1/-1;justify-self:center;inline-size:auto;min-inline-size:260px;margin-top:6px}'
		+ '@media (max-width:560px){.tx-panel{grid-template-columns:1fr;justify-items:center}'
			+ '.tx-panel .tx-showlabel{justify-self:center;text-align:center}'
			+ '.tx-panel .tx-select,.tx-panel .tx-act{inline-size:min(260px,80vw) !important}}'
		+ '</style>');
}

/* Re-skin the bottom action controls into one toolbar. Idempotent (adds classes once). */
function enhanceTranscriptActionBar() {
	ensureTranscriptActionBarStyles();
	var deco = function($el, cls, icon) {
		if (!$el || !$el.length) { return; }
		$el.addClass(cls);
		if (icon && !$el.find('svg.tx-ico').length) { $el.prepend(txActIcon(icon)); }
	};
	deco($('.downloadpage a[href*="download-student-semester-transcript"]').first(), 'tx-act tx-act--ghost', TX_ACT_ICONS.download);
	deco($('#btnPublishWithoutShow'), 'tx-act tx-act--secondary', TX_ACT_ICONS.hide);
	deco($('#publishSemestermarks'), 'tx-act tx-act--primary', TX_ACT_ICONS.publish);
	deco($('#backStageStudent'), 'tx-act tx-act--ghost', TX_ACT_ICONS.doc);
	$('.downloadpage').addClass('tx-bar');
	// Backstage Transcript is rendered in its own wrapper div with margin-top:20px — after the toolbar, or (as the
	// browser parses some transcript pages) nested inside it — so after publish it sat beside Download but 20px
	// lower. Make the button a direct child of the toolbar so all actions share one aligned row, and hide the
	// emptied wrapper.
	var $bar0 = $('.downloadpage').first(), $bs = $('#backStageStudent');
	if ($bar0.length && $bs.length && $bs.parent()[0] !== $bar0[0]) {
		var $bsWrap = $bs.closest('.col-md-12');
		$bar0.append($bs);
		if ($bsWrap.length && !$.trim($bsWrap.text())) { $bsWrap.hide(); }
	}
	// Each "label + <select> + button" control becomes one tidy row: Show-to-Student, Grade for
	// Progression and Upload-to-AWS (the latter two only appear on the published view).
	txWrapSelectRow($('#showTranscriptToStudent'), TX_ACT_ICONS.save);
	txWrapSelectRow($('select#progressionGrade'), TX_ACT_ICONS.save);
	txWrapSelectRow($('#sendTranscriptToAwsAgainOption'), TX_ACT_ICONS.upload);
	// On the bare view-after-publish page (no .downloadpage toolbar) the rows otherwise float on the page's
	// dark background: gather them into one clean card. The marks pages keep their existing white layout.
	if (!$('.downloadpage').length) {
		var $rows = $();
		$('.tx-showbar').each(function() { $rows = $rows.add($(this).closest('.col-md-12')); });
		var $bsRow = $('#backStageStudent').closest('.col-md-12');
		if ($bsRow.length) { $rows = $rows.add($bsRow); }
		if ($rows.length && !$rows.first().closest('.tx-panel').length) {
			var $panel = $('<div class="tx-panel"></div>');
			$rows.first().before($panel);
			$panel.append('<h3 class="tx-panel-title">Transcript Actions</h3>');
			$rows.each(function() { $panel.append(this); });
		}
	}
}

/* Wrap a "label + <select> + Save/Upload <a>" trio into one styled .tx-showbar row. The button is
   taken as the select's next sibling link, because the page reuses the id "showTranscriptStudent"
   on more than one of these Save buttons. */
function txWrapSelectRow($select, icon) {
	if (!$select.length || $select.closest('.tx-showbar').length) { return; }
	var $btn = $select.nextAll('a').first();
	var $label = $select.prevAll('label').first();
	var $bar = $('<div class="tx-showbar"></div>');
	$select.before($bar);
	if ($label.length) { $label.addClass('tx-showlabel').removeClass('col-md-12 p-0'); $bar.append($label); }
	$bar.append($select.addClass('tx-select'));
	if ($btn.length) {
		$btn.addClass('tx-act tx-act--primary');
		if (icon && !$btn.find('svg.tx-ico').length) { $btn.prepend(txActIcon(icon)); }
		$bar.append($btn);
	}
}
$(document).ready(enhanceTranscriptActionBar);

function transcriptHoldPost(url, data, done) {
	data['userId'] = USER_ID;
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard', url),
		data : JSON.stringify(data),
		dataType : 'json',
		cache : false,
		success : function(res) { done(res || {}); },
		error : function() { done({ status : '0', message : 'The request could not be completed. Please try again.' }); }
	});
}

function initTranscriptHoldControls() {
	var $slot = $('#transcriptHoldControls');
	if (!$slot.length) {
		return;
	}
	var ssId = $slot.attr('data-ssid');
	transcriptHoldPost('admin-transcript-hold-state', { studentStandardId : ssId }, function(res) {
		if (res.status == '1' && res.state) {
			renderTranscriptHoldControls($slot, ssId, res.state);
		}
	});
}

function transcriptHoldEsc(text) {
	return $('<div>').text(text == null ? '' : text).html();
}

function renderTranscriptHoldControls($slot, ssId, state) {
	var $publish = $('#publishSemestermarks');
	$('#transcriptHoldNotice, #transcriptPublishWarning').remove();
	if (state.published) {
		$slot.empty();
		return;
	}
	if (state.onHold) {
		// While on hold the transcript cannot be published: Publish gives way to Release hold.
		$publish.hide();
		ensureTranscriptActionBarStyles();
		$slot.html('<button type="button" id="transcriptReleaseHoldBtn" class="tx-act tx-act--hold">' + txActIcon(TX_ACT_ICONS.hold) + 'Release hold</button>');
		$slot.closest('.downloadpage').append('<p id="transcriptHoldNotice" style="margin-top:14px;color:#c47a00;font-weight:bold;">Transcript on hold: '
			+ transcriptHoldEsc(state.reason) + (state.note ? ' <span style="font-weight:normal;color:#555;">(' + transcriptHoldEsc(state.note) + ')</span>' : '') + '</p>');
		$('#transcriptReleaseHoldBtn').on('click', function() {
			var btn = this;
			showConfirmTheme2(
				'Releasing the hold returns this transcript to "Not published". You can publish it again once it is ready.',
				function() {
					btn.disabled = true;
					transcriptHoldPost('admin-transcript-release-hold', { studentStandardId : ssId }, function(res) {
						if (res.status == '1') {
							showMessageTheme2(1, 'Hold released. The transcript is back to Not published.', '', true);
							initTranscriptHoldControls();
						} else {
							btn.disabled = false;
							showMessageTheme2(0, res.message || 'The hold could not be released.', '', true);
						}
					});
				},
				{ title : 'Release the hold?', confirmLabel : 'Release hold', cancelLabel : 'Keep on hold', danger : true }
			);
		});
		return;
	}
	$publish.show();
	ensureTranscriptActionBarStyles();
	$slot.html('<button type="button" id="transcriptHoldBtn" class="tx-act tx-act--hold">' + txActIcon(TX_ACT_ICONS.hold) + 'Transcript on Hold</button>');
	$('#transcriptHoldBtn').on('click', function() { openTranscriptHoldDialog($slot, ssId, state); });
	if (state.publishBlocked && $publish.length) {
		// Publishing is refused by the server too; say why here instead of letting the click fail.
		$publish.css({ 'opacity' : '.5', 'pointer-events' : 'none' }).attr('aria-disabled', 'true');
		$slot.closest('.downloadpage').append('<p id="transcriptHoldNotice" style="margin-top:14px;color:#d63333;">Cannot publish yet: '
			+ transcriptHoldEsc(state.publishBlockReason) + '</p>');
	} else {
		$publish.css({ 'opacity' : '', 'pointer-events' : '' }).removeAttr('aria-disabled');
	}
	if (state.publishWarning) {
		// Missing documents never stop publishing: Publish stays enabled, this only tells the admin.
		$slot.closest('.downloadpage').append('<p id="transcriptPublishWarning" role="status" style="margin-top:14px;color:#8a5a00;background:#fff6e5;border:1px solid #f3dfb8;border-radius:6px;padding:8px 12px;display:inline-block;">'
			+ transcriptHoldEsc(state.publishWarning) + '</p>');
	}
}

/* ---- shared bits for the Hold + Publish-without-Show dialogs (multi-select reasons, pending-items
   checklist that feeds the remarks, and the reason collection used on save) ------------------------ */
var TRANSCRIPT_BULLET = '• ';

/* Reason multi-select on Select2: the school's master reasons plus a trailing "Custom" option. The transcript
   pages do not include Select2, so it is lazy-loaded once, the first time a dialog opens. Until it loads (or if
   it cannot load) the plain <select multiple> still works, so saving never breaks. State is kept per prefix so
   transcriptReasonCollect returns the same shape both save handlers already post. */
var TX_REASON = {};
var TX_SELECT2_LOADING = null;

/* Load Select2 JS + CSS once, from the folder this script was served from, so it works for both the plain
   and the min/ resource locations (both ship select2.min.js; the CSS lives in theme2/css/). cb runs when
   Select2 is ready and is skipped if it cannot load. */
function transcriptLoadSelect2(cb) {
	if ($.fn.select2) { cb(); return; }
	if (!TX_SELECT2_LOADING) {
		var loading = TX_SELECT2_LOADING = $.Deferred();
		var src = $('script[src*="dashboardMarks.js"]').attr('src') || '';
		var jsBase = src.substring(0, src.indexOf('custom/dashboardMarks.js'));
		var cssHref = jsBase.substring(0, jsBase.indexOf('/js/') + 1) + 'css/select2.min.css';
		if (!document.getElementById('txSelect2Css')) {
			$('head').append('<link rel="stylesheet" id="txSelect2Css" href="' + cssHref + '">');
		}
		$.ajax({ url: jsBase + 'select2.min.js', dataType: 'script', cache: true })
			.done(function() { loading.resolve(); })
			.fail(function() { TX_SELECT2_LOADING = null; loading.reject(); });
	}
	TX_SELECT2_LOADING.done(cb);
}

function transcriptReasonChipsHtml(prefix) {
	return '<div class="tx-reason" id="' + prefix + 'ReasonSel">'
		+ '<select multiple id="' + prefix + 'ReasonSelect" class="tx-reason-select" aria-label="Reason (select one or more)"></select></div>';
}

/* Wire the reason select for a dialog. reasons = [{id,text}]; onCustom(bool) toggles the custom-reason box. */
function transcriptReasonInit(prefix, reasons, onCustom) {
	var $sel = $('#' + prefix + 'ReasonSelect');
	$.each(reasons || [], function(i, r) { $sel.append($('<option>').val(String(r.id)).text(r.text)); });
	$sel.append($('<option>').val('custom').text('Custom (type your own)'));
	var st = TX_REASON[prefix] = { selected: [], onCustom: onCustom, $sel: $sel };
	// Select2 fires "change" on the original select, so this works with and without Select2.
	$sel.on('change', function() {
		var wasCustom = st.selected.indexOf('custom') !== -1;
		st.selected = $sel.val() || [];
		var isCustom = st.selected.indexOf('custom') !== -1;
		if (wasCustom !== isCustom && st.onCustom) { st.onCustom(isCustom); }
	});
	transcriptLoadSelect2(function() {
		// Skip if Select2 did not attach to this jQuery, or the dialog was closed while it loaded.
		if (!$.fn.select2 || !$.contains(document.documentElement, $sel[0])) { return; }
		$sel.select2({
			placeholder: 'Select one or more',
			closeOnSelect: false,                     // pick several reasons without reopening the list
			width: '100%',
			// The dialog sits in the browser's top layer: a dropdown appended to <body> would render behind it.
			dropdownParent: $sel.closest('dialog')
		});
	});
}

/* Selected master reason ids + whether Custom is chosen — same shape the save handlers posted before. */
function transcriptReasonCollect(prefix) {
	var st = TX_REASON[prefix], ids = [], custom = false;
	$.each(st.$sel.val() || [], function(i, id) { if (id === 'custom') { custom = true; } else { ids.push(parseInt(id, 10)); } });
	return { ids: ids, custom: custom };
}

/* The student's outstanding items as polished, tickable rows (reference design); ticking adds a
   "• item" bullet to the remarks. Keeps the {prefix}-pending class + value for the toggle wiring. */
function transcriptPendingHtml(prefix, items) {
	if (!items || !items.length) {
		return '<p class="tx-empty">No pending items for this student.</p>';
	}
	var html = '';
	$.each(items, function(i, it) {
		html += '<label><input type="checkbox" class="' + prefix + '-pending" value="' + transcriptHoldEsc(it) + '">'
			+ '<span>' + transcriptHoldEsc(it) + '</span></label>';
	});
	return html;
}

/* Tick = add "• item" line to the remarks; untick = remove that exact line. Hand-typed text is kept. */
function transcriptTogglePending($note, item, checked) {
	var lines = ($note.val() || '').split('\n').filter(function(l) { return $.trim(l) !== ''; });
	var line = TRANSCRIPT_BULLET + item;
	var idx = lines.indexOf(line);
	if (checked) {
		if (idx === -1) { lines.push(line); }
	} else {
		lines = lines.filter(function(l) { return l !== line; });
	}
	$note.val(lines.join('\n'));
}

/* One shared style block for the checkbox lists in both dialogs (injected once). */
function ensureTranscriptReasonStyles() {
	if (document.getElementById('transcriptReasonStyles')) {
		return;
	}
	// All rules scoped under both dialog ids so they beat the dialogs' generic "#dialog input/label" rules.
	// --accent/--accent-soft give the hold dialog an amber tone and the publish dialog a green one.
	var D = '#transcriptHoldDialog ', P = '#publishWithoutShowDialog ';
	function dual(sel, body) { return D + sel + body + P + sel + body; }
	$('head').append('<style id="transcriptReasonStyles">'
		+ '#transcriptHoldDialog{--accent:#c47a00;--accent-soft:rgba(197,132,0,.16)}'
		+ '#publishWithoutShowDialog{--accent:#2e7d32;--accent-soft:rgba(46,125,50,.16)}'
		// Reason field = Select2 multi-select, styled to the reference: rounded box, blue pill chips, blue list
		// highlight. The ID-scoped rules beat Select2's default theme, and they also undo the dialogs' generic
		// "#dialog input/textarea{display:block;width:100%;padding;border;min-height}" rules, which would
		// otherwise turn Select2's inline search field into a big bordered box. Covers Select2 4.0 and 4.1 markup.
		+ dual('.tx-reason', '{margin:0 0 16px}')
		+ dual('.tx-reason-select', '{min-block-size:48px;margin:0}')
		+ dual('.select2-container--default .select2-selection--multiple', '{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-block-size:48px;padding:7px 10px 3px;border:1.5px solid #d6dbe3;border-radius:10px;background:#fff;cursor:text;transition:border-color .15s,box-shadow .15s}')
		+ dual('.select2-container--default.select2-container--focus .select2-selection--multiple', '{border:1.5px solid var(--accent);border-radius:10px;box-shadow:0 0 0 4px var(--accent-soft);outline:0}')
		+ dual('.select2-container--default.select2-container--open .select2-selection--multiple', '{border:1.5px solid var(--accent);border-radius:10px;box-shadow:0 0 0 4px var(--accent-soft);outline:0}')
		+ dual('.select2-container--default .select2-selection--multiple .select2-selection__rendered', '{display:contents}')
		+ dual('.select2-container--default .select2-selection--multiple .select2-selection__choice', '{display:inline-flex;align-items:center;gap:6px;float:none;margin:0 0 4px;padding:4px 12px 4px 8px;background:#e8f0fe;color:#1a56c4;border:0;border-radius:16px;font-size:13.5px;font-weight:600;line-height:1.3}')
		+ dual('.select2-container--default .select2-selection--multiple .select2-selection__choice__display', '{padding:0;cursor:default}')
		+ dual('.select2-container--default .select2-selection--multiple .select2-selection__choice__remove', '{position:static;order:-1;display:grid;place-items:center;inline-size:17px;block-size:17px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:inherit;font-size:14px;font-weight:700;line-height:1;cursor:pointer}')
		+ dual('.select2-container--default .select2-selection--multiple .select2-selection__choice__remove:hover', '{background:rgba(26,86,196,.15);color:inherit}')
		+ dual('.select2-search--inline', '{flex:1 1 120px;min-inline-size:120px;float:none;margin:0}')
		+ dual('.select2-search--inline .select2-search__field', '{display:inline-block;inline-size:100% !important;block-size:30px;min-block-size:0;margin:0 0 4px;padding:0 2px;border:0;border-radius:0;background:transparent;font:inherit;font-size:15px;color:#1f2937;resize:none;outline:0;box-shadow:none}')
		+ dual('.select2-search--inline .select2-search__field:focus-visible', '{outline:0;border-color:transparent;box-shadow:none}')
		+ dual('.select2-search--inline .select2-search__field::placeholder', '{color:#9aa3af}')
		+ dual('.select2-dropdown', '{margin-top:4px;border:1px solid #d6dbe3;border-radius:10px;background:#fff;box-shadow:0 10px 28px rgba(16,24,40,.18);overflow:hidden}')
		+ dual('.select2-results > .select2-results__options', '{max-height:230px;padding:4px 0}')
		+ dual('.select2-results__option', '{padding:11px 14px;font-size:14.5px;color:#1f2937}')
		+ dual('.select2-results__option[aria-selected=true]', '{background:#eef3ff;color:#1a56c4;font-weight:600}')
		+ dual('.select2-results__option--selected', '{background:#eef3ff;color:#1a56c4;font-weight:600}')
		+ dual('.select2-results__option--highlighted', '{background:#0d6efd !important;color:#fff !important}')
		// polished pending-items list
		+ dual('.tx-pend', '{border:1px solid #d6dbe3;border-radius:10px;padding:6px;max-height:184px;overflow:auto;background:#fafbfc;margin:0 0 16px}')
		+ dual('.tx-pend label', '{display:flex;align-items:center;gap:12px;margin:0;padding:10px 12px;border-radius:8px;font-weight:500;font-size:14.5px;color:#1f2937;cursor:pointer;transition:background .12s}')
		+ dual('.tx-pend label.checked', '{background:var(--accent-soft)}')
		+ dual('.tx-pend span', '{font-weight:500;color:#1f2937}')
		+ dual('.tx-pend input', '{appearance:none;-webkit-appearance:none;inline-size:20px;block-size:20px;min-inline-size:20px;margin:0;padding:0;border:2px solid #c5ccd6;border-radius:6px;background:#fff;flex:none;display:grid;place-items:center;cursor:pointer;transition:background .12s,border-color .12s}')
		+ dual('.tx-pend input:checked', '{background:var(--accent);border-color:var(--accent)}')
		+ dual('.tx-pend input:checked::after', '{content:"";inline-size:6px;block-size:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:rotate(45deg) translate(-1px,-1px)}')
		// Keyboard focus on a pending checkbox gets a tidy themed ring, not the dialog's big generic outline box.
		+ dual('.tx-pend input:focus-visible', '{outline:0;box-shadow:0 0 0 3px var(--accent-soft)}')
		+ dual('.tx-empty', '{margin:0 0 16px;padding:10px;font-size:13px;color:#6b7280}')
		+ '</style>');
}

function openTranscriptHoldDialog($slot, ssId, state) {
	$('#transcriptHoldDialog').remove();
	ensureTranscriptReasonStyles();
	var pendingChecks = transcriptPendingHtml('thd', state.pendingItems);
	if (!document.getElementById('transcriptHoldStyles')) {
		// Centred on every transcript format: position and margins are set here explicitly, because these
		// pages carry their own old table/layout CSS and a non-standard doctype.
		$('head').append('<style id="transcriptHoldStyles">'
			+ '#transcriptHoldDialog{position:fixed;inset:0;margin:auto;block-size:fit-content;max-block-size:calc(100vh - 32px);inline-size:min(480px,calc(100vw - 32px));'
			+ 'padding:0;border:0;border-radius:14px;overflow:auto;background:#fff;color:#1f2937;text-align:left;font-family:"Segoe UI",system-ui,-apple-system,Arial,sans-serif;font-size:15px;line-height:1.4;box-shadow:0 24px 60px rgba(16,24,40,.35);overscroll-behavior:contain}'
			+ '#transcriptHoldDialog::backdrop{background:rgba(16,24,40,.55);overflow:hidden;overscroll-behavior:contain}'
			+ '#transcriptHoldDialog .thd-head{display:flex;align-items:center;gap:12px;padding:18px 22px;background:#fff6e5;border-bottom:1px solid #f3dfb8}'
			+ '#transcriptHoldDialog .thd-icon{flex:none;inline-size:38px;block-size:38px;border-radius:50%;background:#c47a00;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:700}'
			+ '#transcriptHoldDialog h2{margin:0;font-size:18px;font-weight:700;color:#7a4b00}'
			+ '#transcriptHoldDialog .thd-sub{margin:2px 0 0;font-size:13px;color:#8a6a2f}'
			+ '#transcriptHoldDialog .thd-body{padding:20px 22px 4px}'
			+ '#transcriptHoldDialog label{display:block;margin:0 0 6px;font-size:13px;font-weight:600;color:#374151}'
			+ '#transcriptHoldDialog label span{font-weight:400;color:#6b7280}'
			+ '#transcriptHoldDialog select,#transcriptHoldDialog input,#transcriptHoldDialog textarea{display:block;inline-size:100%;box-sizing:border-box;margin:0 0 16px;padding:10px 12px;'
			+ 'font:inherit;color:inherit;background:#fff;border:1px solid #cbd2dc;border-radius:8px}'
			+ '#transcriptHoldDialog textarea{resize:vertical;min-block-size:84px}'
			+ '#transcriptHoldDialog select:focus-visible,#transcriptHoldDialog input:focus-visible,#transcriptHoldDialog textarea:focus-visible,#transcriptHoldDialog button:focus-visible{outline:3px solid #f5c26b;outline-offset:1px;border-color:#c47a00}'
			+ '#transcriptHoldError{margin:-6px 0 12px;font-size:13px;color:#d63333}'
			+ '#transcriptHoldDialog .thd-sendnote{margin:0 0 8px;font-size:13px;color:#8a6a2f}'
			+ '#transcriptHoldDialog .thd-foot{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px 20px}'
			+ '#transcriptHoldDialog .thd-foot button{min-inline-size:104px;padding:10px 16px;border-radius:8px;font:inherit;font-weight:600;cursor:pointer}'
			+ '#transcriptHoldDialog .thd-cancel{background:#fff;color:#374151;border:1px solid #cbd2dc}'
			+ '#transcriptHoldDialog .thd-save{background:#c47a00;color:#fff;border:1px solid #c47a00}'
			+ '#transcriptHoldDialog .thd-save:disabled{opacity:.6;cursor:progress}'
			+ '</style>');
	}
	var dialog = document.createElement('dialog');
	dialog.id = 'transcriptHoldDialog';
	dialog.setAttribute('aria-labelledby', 'transcriptHoldTitle');
	dialog.innerHTML = '<form method="dialog">'
		+ '<div class="thd-head"><span class="thd-icon" aria-hidden="true">!</span><div>'
		+ '<h2 id="transcriptHoldTitle">Put transcript on hold</h2>'
		+ '<p class="thd-sub">It cannot be published until the hold is released.</p></div></div>'
		+ '<div class="thd-body">'
		+ '<label>Reason <span>(select one or more)</span></label>'
		+ transcriptReasonChipsHtml('thd')
		+ '<div id="transcriptHoldCustomWrap" style="display:none;"><label for="transcriptHoldCustom">Custom reason</label>'
		+ '<input type="text" id="transcriptHoldCustom" maxlength="255" placeholder="Type your reason"></div>'
		+ '<label>Pending items <span>(tick to add to remarks)</span></label>'
		+ '<div class="tx-pend">' + pendingChecks + '</div>'
		+ '<label for="transcriptHoldNote">Remarks <span>(optional, editable)</span></label>'
		+ '<textarea id="transcriptHoldNote" maxlength="1000" rows="3" aria-describedby="transcriptHoldSendNote" placeholder="Items you tick above appear here as bullet points. You can edit the remarks."></textarea>'
			+ '<p class="thd-sendnote" id="transcriptHoldSendNote">The reason and remarks will be sent to the student/parent.</p>'
		+ '<p id="transcriptHoldError" role="alert" style="visibility:hidden;">&nbsp;</p>'
		+ '</div>'
		+ '<div class="thd-foot">'
		+ '<button type="submit" value="cancel" class="thd-cancel">Cancel</button>'
		+ '<button type="button" id="transcriptHoldSave" class="thd-save">Put on hold</button>'
		+ '</div></form>';
	document.body.appendChild(dialog);
	var $holdDlg = $(dialog);
	transcriptReasonInit('thd', state.reasons, function(on) {
		$('#transcriptHoldCustomWrap').toggle(on);
		if (on) { $('#transcriptHoldCustom').focus(); }
	});
	$holdDlg.on('change', 'input.thd-pending', function() {
		$(this).closest('label').toggleClass('checked', this.checked);
		transcriptTogglePending($('#transcriptHoldNote'), this.value, this.checked);
	});
	$('#transcriptHoldSave').on('click', function() {
		var btn = this;
		var picked = transcriptReasonCollect('thd');
		var custom = $.trim($('#transcriptHoldCustom').val());
		var fail = function(message) {
			$('#transcriptHoldError').text(message).css('visibility', 'visible');
		};
		if (!picked.ids.length && !picked.custom) {
			return fail('Please select at least one reason.');
		}
		if (picked.custom && !custom) {
			return fail('Please type your custom reason.');
		}
		// Confirm step repeats that the reason + remarks go to the student/parent before it is sent.
		showConfirmTheme2(
			'The reason and remarks will be sent to the student and parent.',
			function() {
				btn.disabled = true;
				transcriptHoldPost('admin-transcript-hold', {
					studentStandardId : ssId,
					reasonIds : picked.ids,
					customReason : picked.custom ? custom : '',
					note : $.trim($('#transcriptHoldNote').val())
				}, function(res) {
					if (res.status == '1') {
						dialog.close();
						showMessageTheme2(1, res.message || 'Transcript put on hold.', '', true);
						initTranscriptHoldControls();
					} else {
						btn.disabled = false;
						fail(res.message || 'The transcript could not be put on hold.');
					}
				});
			},
			{ title : 'Put this transcript on hold?', confirmLabel : 'Put on hold', cancelLabel : 'Back' }
		);
	});
	dialog.addEventListener('close', function() { $(dialog).remove(); });
	if (typeof dialog.showModal === 'function') {
		dialog.showModal();
	} else {
		dialog.setAttribute('open', 'open');
	}
}

$(document).ready(initTranscriptHoldControls);

/* ---------------------------------------------------------------------------------------------
   Publish without Show — admin publishes the transcript but keeps it hidden from the student.
   A reason is mandatory. The dialog mirrors the Transcript-on-Hold dialog, and its reason list is
   reused from /admin-transcript-hold-state so both share one master list. The confirmed action
   posts to /admin-transcript-publish-without-show (built separately).
   --------------------------------------------------------------------------------------------- */
function initPublishWithoutShow() {
	var $btn = $('#btnPublishWithoutShow');
	if (!$btn.length) {
		return;
	}
	$btn.off('click.pws').on('click.pws', function() {
		var ssId = $(this).attr('data-ssid');
		if (!ssId) {
			return;
		}
		// Reuse the hold-state endpoint for its master reason list + the student's pending items.
		transcriptHoldPost('admin-transcript-hold-state', { studentStandardId : ssId }, function(res) {
			openPublishWithoutShowDialog(ssId, (res && res.state) ? res.state : {});
		});
	});
}

function openPublishWithoutShowDialog(ssId, state) {
	$('#publishWithoutShowDialog').remove();
	ensureTranscriptReasonStyles();
	var pendingChecks = transcriptPendingHtml('pws', state.pendingItems);
	if (!document.getElementById('publishWithoutShowStyles')) {
		// Mirrors #transcriptHoldStyles but in the green "publish" accent; set explicitly because these
		// transcript pages carry their own old table/layout CSS and a non-standard doctype.
		$('head').append('<style id="publishWithoutShowStyles">'
			+ '#publishWithoutShowDialog{position:fixed;inset:0;margin:auto;block-size:fit-content;max-block-size:calc(100vh - 32px);inline-size:min(480px,calc(100vw - 32px));'
			+ 'padding:0;border:0;border-radius:14px;overflow:auto;background:#fff;color:#1f2937;text-align:left;font-family:"Segoe UI",system-ui,-apple-system,Arial,sans-serif;font-size:15px;line-height:1.4;box-shadow:0 24px 60px rgba(16,24,40,.35);overscroll-behavior:contain}'
			+ '#publishWithoutShowDialog::backdrop{background:rgba(16,24,40,.55);overflow:hidden;overscroll-behavior:contain}'
			+ '#publishWithoutShowDialog .pws-head{display:flex;align-items:center;gap:12px;padding:18px 22px;background:#e8f5e9;border-bottom:1px solid #bfe3c2}'
			+ '#publishWithoutShowDialog .pws-icon{flex:none;inline-size:38px;block-size:38px;border-radius:50%;background:#2e7d32;color:#fff;display:grid;place-items:center;font-size:20px;font-weight:700}'
			+ '#publishWithoutShowDialog h2{margin:0;font-size:18px;font-weight:700;color:#1b5e20}'
			+ '#publishWithoutShowDialog .pws-sub{margin:2px 0 0;font-size:13px;color:#3d7a41}'
			+ '#publishWithoutShowDialog .pws-body{padding:20px 22px 4px}'
			+ '#publishWithoutShowDialog label{display:block;margin:0 0 6px;font-size:13px;font-weight:600;color:#374151}'
			+ '#publishWithoutShowDialog label span{font-weight:400;color:#6b7280}'
			+ '#publishWithoutShowDialog select,#publishWithoutShowDialog input,#publishWithoutShowDialog textarea{display:block;inline-size:100%;box-sizing:border-box;margin:0 0 16px;padding:10px 12px;'
			+ 'font:inherit;color:inherit;background:#fff;border:1px solid #cbd2dc;border-radius:8px}'
			+ '#publishWithoutShowDialog textarea{resize:vertical;min-block-size:84px}'
			+ '#publishWithoutShowDialog select:focus-visible,#publishWithoutShowDialog input:focus-visible,#publishWithoutShowDialog textarea:focus-visible,#publishWithoutShowDialog button:focus-visible{outline:3px solid #8bd18f;outline-offset:1px;border-color:#2e7d32}'
			+ '#publishWithoutShowError{margin:-6px 0 12px;font-size:13px;color:#d63333}'
			+ '#publishWithoutShowDialog .pws-sendnote{margin:0 0 8px;font-size:13px;color:#3d7a41}'
			+ '#publishWithoutShowDialog .pws-foot{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px 20px}'
			+ '#publishWithoutShowDialog .pws-foot button{min-inline-size:104px;padding:10px 16px;border-radius:8px;font:inherit;font-weight:600;cursor:pointer}'
			+ '#publishWithoutShowDialog .pws-cancel{background:#fff;color:#374151;border:1px solid #cbd2dc}'
			+ '#publishWithoutShowDialog .pws-save{background:#2e7d32;color:#fff;border:1px solid #2e7d32}'
			+ '#publishWithoutShowDialog .pws-save:disabled{opacity:.6;cursor:progress}'
			+ '</style>');
	}
	var dialog = document.createElement('dialog');
	dialog.id = 'publishWithoutShowDialog';
	dialog.setAttribute('aria-labelledby', 'publishWithoutShowTitle');
	dialog.innerHTML = '<form method="dialog">'
		+ '<div class="pws-head"><span class="pws-icon" aria-hidden="true">&#10003;</span><div>'
		+ '<h2 id="publishWithoutShowTitle">Publish without showing to student</h2>'
		+ '<p class="pws-sub">The transcript is published but stays hidden from the student/parent.</p></div></div>'
		+ '<div class="pws-body">'
		+ '<label>Reason <span>(select one or more)</span></label>'
		+ transcriptReasonChipsHtml('pws')
		+ '<div id="publishWithoutShowCustomWrap" style="display:none;"><label for="publishWithoutShowCustom">Custom reason</label>'
		+ '<input type="text" id="publishWithoutShowCustom" maxlength="255" placeholder="Type your reason"></div>'
		+ '<label>Pending items <span>(tick to add to remarks)</span></label>'
		+ '<div class="tx-pend">' + pendingChecks + '</div>'
		+ '<label for="publishWithoutShowNote">Remarks <span>(optional, editable)</span></label>'
		+ '<textarea id="publishWithoutShowNote" maxlength="1000" rows="3" placeholder="Items you tick above appear here as bullet points. You can edit the remarks."></textarea>'
		+ '<p class="pws-sendnote">The reason and remarks will be sent to the student/parent.</p>'
		+ '<p id="publishWithoutShowError" role="alert" style="visibility:hidden;">&nbsp;</p>'
		+ '</div>'
		+ '<div class="pws-foot">'
		+ '<button type="submit" value="cancel" class="pws-cancel">Cancel</button>'
		+ '<button type="button" id="publishWithoutShowSave" class="pws-save">Publish without Show</button>'
		+ '</div></form>';
	document.body.appendChild(dialog);
	var $pwsDlg = $(dialog);
	transcriptReasonInit('pws', state.reasons, function(on) {
		$('#publishWithoutShowCustomWrap').toggle(on);
		if (on) { $('#publishWithoutShowCustom').focus(); }
	});
	$pwsDlg.on('change', 'input.pws-pending', function() {
		$(this).closest('label').toggleClass('checked', this.checked);
		transcriptTogglePending($('#publishWithoutShowNote'), this.value, this.checked);
	});
	$('#publishWithoutShowSave').on('click', function() {
		var btn = this;
		var picked = transcriptReasonCollect('pws');
		var custom = $.trim($('#publishWithoutShowCustom').val());
		var fail = function(message) {
			$('#publishWithoutShowError').text(message).css('visibility', 'visible');
		};
		// At least one reason is mandatory (a listed reason and/or a custom one).
		if (!picked.ids.length && !picked.custom) {
			return fail('Please select at least one reason.');
		}
		if (picked.custom && !custom) {
			return fail('Please type your custom reason.');
		}
		// Confirm step repeats that the reason + remarks go to the student/parent before it is sent.
		showConfirmTheme2(
			'The transcript will be published but hidden from the student. The reason and remarks will be sent to the student and parent.',
			function() {
				btn.disabled = true;
				transcriptHoldPost('admin-transcript-publish-without-show', {
					studentStandardId : ssId,
					reasonIds : picked.ids,
					customReason : picked.custom ? custom : '',
					note : $.trim($('#publishWithoutShowNote').val())
				}, function(res) {
					if (res.status == '1') {
						dialog.close();
						showMessageTheme2(1, 'Student Transcript has been published (hidden from the student).', '', true);
						// Refresh so the page re-renders in its published state, like a normal publish.
						setTimeout(function() { window.location.reload(); }, 1200);
					} else {
						btn.disabled = false;
						fail(res.message || 'The transcript could not be published.');
					}
				});
			},
			{ title : 'Publish without showing to the student?', confirmLabel : 'Publish without Show', cancelLabel : 'Back' }
		);
	});
	dialog.addEventListener('close', function() { $(dialog).remove(); });
	if (typeof dialog.showModal === 'function') {
		dialog.showModal();
	} else {
		dialog.setAttribute('open', 'open');
	}
}

$(document).ready(initPublishWithoutShow);

function checkStatus(tableId, position, courseProviderId, subjectCredit){
	console.log("checkStatus=> ", courseProviderId);
	var credit = parseFloat(subjectCredit).toFixed(1);
	console.log("nmsacmcbmdnc dcnmdc",credit);
	if($('#'+tableId+' #status-'+position).val()=='Incomplete'){
		$('#'+tableId+' #tr-'+position).removeClass('tr-red');
		// $('#'+tableId+' #gradeObtained-'+position).val('');
		// $('#'+tableId+' #gradeObtained-'+position).prop('disabled', true);
		$('#'+tableId+' #percentageObtained-'+position).val('');
		$('#'+tableId+' #percentageObtained-'+position).prop('disabled', true);
		$('#'+tableId+' #gradeCalculated-'+position).html('I');
		$('#'+tableId+' #credit-'+position).html('0.00');
		$('#'+tableId+' #gpaCalculated-'+position).html('0.00');
	}else if($('#'+tableId+' #status-'+position).val()=='Withdrawn'){
		$('#'+tableId+' #tr-'+position).removeClass('tr-red');
		// $('#'+tableId+' #gradeObtained-'+position).val('');
		// $('#'+tableId+' #gradeObtained-'+position).prop('disabled', true);
		$('#'+tableId+' #percentageObtained-'+position).val('');
		$('#'+tableId+' #percentageObtained-'+position).prop('disabled', true);
		$('#'+tableId+' #gradeCalculated-'+position).html('W');
		$('#'+tableId+' #credit-'+position).html('-');
		$('#'+tableId+' #gpaCalculated-'+position).html('0.00');
	}else if($('#'+tableId+' #status-'+position).val()=='Repeated'){
		// $('#'+tableId+' #gradeObtained-'+position).prop('disabled', false);
		$('#'+tableId+' #percentageObtained-'+position).prop('disabled', false);
		//$('#'+tableId+' #gradeCalculated-'+position).html('');
		$('#'+tableId+' #credit-'+position).html(credit);

	}else{
		// $('#'+tableId+' #gradeObtained-'+position).prop('disabled', false);
		$('#'+tableId+' #percentageObtained-'+position).prop('disabled', false);
		//$('#'+tableId+' #gradeCalculated-'+position).html('');
		if(credit==0.5){
			$('#'+tableId+' #credit-'+position).html(parseFloat(credit));
		}else{
			$('#'+tableId+' #credit-'+position).html(parseFloat(credit)+".0");
		}
	}
	getCumulativeGrade();
}
function checkObtainedGrade(tableId, position){
	if($('#'+tableId+' #gradeObtained-'+position).val()!=''){
		$('#'+tableId+' #tr-'+position).removeClass('tr-red');
	}
}

function submitPreSemesterMark(formId,moduleId) {
	hideMessage('');
	if(!validateRequestForPreSemesterMark(formId,moduleId)){
		return false;
	}
	$.ajax({
		type : "POST",
		contentType : APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','pre-grade-submit'),
		data : JSON.stringify(getRequestForPreSemesterMark(formId, moduleId)),
		dataType : 'json',
		cache : false,
		timeout : 600000,
		success : function(data) {
			if (data['status'] == '0' || data['status'] == '2') {
				showMessageTheme2(0, data['message'],'', false);
			} else {
				showMessageTheme2(1, data['message'],'', false);
				$('#'+formId)[0].reset();
				location.reload();
			}
			return false;
		}
	});
}

function getRequestForPreSemesterMark(formId,moduleId){
	var request = {};
	var authentication = {};
	var marksRepresentDTO = {};
	marksRepresentDTO['schoolId'] = $("#"+formId+" #schoolId").val();
	marksRepresentDTO['studentStandardId'] = $("#"+formId+" #studentStandardId").val();
	marksRepresentDTO['studentId'] = $("#"+formId+" #studentId").val();

	marksRepresentDTO['standardId'] = $("#"+formId+" #standardId").val();
	marksRepresentDTO['gradeCalculated'] = $("#"+formId+" #gradeCalculated").val();
	marksRepresentDTO['gpaCalculated'] = $("#"+formId+" #gpaCalculated").val();
	marksRepresentDTO['preMarksId']  = $("#"+formId+" #marksPreGradeId").val();
	request['marksRepresentDTO'] = marksRepresentDTO;
	authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
	authentication['userType'] = moduleId;
	authentication['userId'] = $("#"+formId+" #userId").val();
	request['authentication'] = authentication;
	return request;
}

function validateRequestForPreSemesterMark(formId){
	var standardId = $("#"+formId+" #standardId").val();
	var gradeCalculated = $("#"+formId+" #gradeCalculated").val();
	var gpaCalculated = $("#"+formId+" #gpaCalculated").val();
	if(standardId==''){
		showMessageTheme2(0, 'Please select grade','', false);
		return false;
	}
	if(gradeCalculated==''){
		showMessageTheme2(0, 'Please select grade Calculated','', false);
		return false;
	}

	if(gpaCalculated==''){
		showMessageTheme2(0, 'Please enter gpa','', false);
		return false;
	}


	return true;
}

function removePreGrade(preGradeId){
		hideMessage('');
		if(preGradeId==''){
			return false;
		}
		$.ajax({
			type : "POST",
			contentType : APPLICATION_JSON_VALUE,
			url : getURLForHTML('dashboard','remove-pre-grade-marks'),
			data : JSON.stringify(getRequestForRemovePreGrade(preGradeId)),
			dataType : 'json',
			cache : false,
			//timeout : 600000,
				success : function(data) {
					if (data['status'] == '0' || data['status'] == '2') {
						showMessageTheme2(0, data['message'],'', false);
					} else {
						showMessageTheme2(1, data['message'],'', false);
						location.reload();
					}
					return false;
			}
		});
	}


	function getRequestForRemovePreGrade(preGradeId){
		var request = {};
		var authentication = {};
		var requestData = {};
		var marksRepresentDTO = {}
		marksRepresentDTO['preMarksId'] = preGradeId;
		requestData['marksRepresentDTO'] = marksRepresentDTO;
		authentication['hash'] = getHash();authentication['schoolId'] = SCHOOL_ID;authentication['schoolUUID'] = SCHOOL_UUID;
		authentication['userType'] = moduleId;
		authentication['userId'] = $("#userId").val();
		request['authentication'] = authentication;
		request['requestData'] = requestData;
		return request;
	}

	function callForBackStageTranscript(studentStandardId) {
	
		if (studentStandardId == null || studentStandardId == undefined || studentStandardId == '') {
			return false;
		}
		var data={};
	data['studentStandardId']=studentStandardId;
	data['UNIQUEUUID']=UNIQUEUUID;
	$.ajax({
		type : "POST",
		url : getURLForHTML('dashboard','go-backstage-transcript'),
		data : JSON.stringify(data),
		contentType : APPLICATION_JSON_VALUE,
		dataType : 'html',
			success : function(htmlContent) {
				if (htmlContent != "") {
					var obj = JSON.parse(htmlContent);
					if (obj.statusResponse.status == "FAILED"
							|| obj.statusResponse.status == "EXCEPTION"
							|| obj.statusResponse.status == "SESSIONOUT") {
						if(obj.statusResponse.status == "SESSIONOUT"){
							redirectLoginPage();
						}else {
							setTimeout(function(){$('#backStageTranscriptMessageDiv').show();
							$('#backStageTranscriptMessage').html(obj.statusResponse.message);}, 3000);
						}
					}else if(obj.statusResponse.status == "SUCCESS"){
						setTimeout(function(){$('#backStageTranscriptMessageDiv').show();
						$('#backStageTranscriptMessage').html(obj.statusResponse.message);}, 3000);
					}
					return false;
				}
			}
		});
	}


function saveShowTranscriptToStudent(studentId, standardId, studentStandardId, saveType){
	var showTranscriptToStudent = $('#showTranscriptToStudent').val();
	var progressionGrade = $('#progressionGrade').val();
	var data={};
	data['studentId']=studentId;
	data['standardId']=standardId;
	data['studentStandardId']=studentStandardId;
	data['showTranscriptToStudent']=showTranscriptToStudent;
	data['progressionGrade']=progressionGrade;
	data['saveType']=saveType;
	data['userId']=USER_ID;
	$.ajax({
		type : "POST",
		contentType:APPLICATION_JSON_VALUE,
		url : getURLForHTML('dashboard','save-show-student-transcript'),
		data : JSON.stringify(data),
		dataType : 'html',
		cache : false,
		timeout : 600000,
		success : function(htmlContent) {
			if(saveType==3) {
				$('#showTranscriptUploadMessage').show();
				setTimeout(function(){
					$('#showTranscriptUploadMessage').hide();
					//callDashboardPageSchool(roleModuleId,'student-transcript')
				}, 3000);
			}else {

				$('#showTranscriptToStudentMessage').show();
				setTimeout(function(){
					$('#showTranscriptToStudentMessage').hide();
					//callDashboardPageSchool(roleModuleId,'student-transcript')
				}, 3000);
			}

		},
		error : function(e) {
			$('#sendSWPR').removeAttr('disabled','disabled');
			//showMessage(true, TECHNICAL_GLITCH);
			return false;
		}
	});
}