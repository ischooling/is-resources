// Page-load-only de-dup (never persisted, so no staleness risk): controller.js's initiateSetting() and
// each dashboard's own render function (e.g. rendereTeacherHomeContent) independently call
// getUserShortProfile(USER_ID) for the same user on the same page load - the second caller reuses the
// first's in-flight request instead of firing a second get-user-short-profile network call.
var _userShortProfileInFlight = {};
async function getUserShortProfile(userId){
	// var responseData = await  getDesiredObject('profile'+userId);
	// if(typeof responseData =='object'){
	// 	if(!responseData.ntc){
	// 		return responseData;
	// 	}
	// }
	if(typeof isDemoUser !== "undefined" && (isDemoUser === true || isDemoUser === "true")){
		var data={};
		const [type, entityId, counselorUserId] = DEMO_DASHBOARD_USER.split("|");
		data['entityId']=entityId;
		data['type']=type;
		data['counselorUserId']=counselorUserId;
		var responseData = await getDataBasedUrlAndPayload('get-demo-dashboard-user-details', data);
		if(responseData && responseData.profileName){
			window.DEMO_DASHBOARD_PROFILE_NAME = responseData.profileName;
		}
		window.DEMO_DASHBOARD_USER_DETAILS = responseData;
		if(typeof window.updateDemoDashboardProfile === "function"){
			window.updateDemoDashboardProfile(responseData);
		}
		return responseData;
	}
	if(_userShortProfileInFlight[userId]){
		return _userShortProfileInFlight[userId];
	}
	var data={};
	data['userId']=userId;
	_userShortProfileInFlight[userId] = getDataBasedUrlAndPayload('get-user-short-profile', data).then(function(responseData){
		localStorage.setItem('profile'+userId,JSON.stringify(responseData));
		return responseData;
	});
	return _userShortProfileInFlight[userId];
}
window.getUserShortProfile = getUserShortProfile;

async function getOfflineSchoolList(userId){
	// var responseData = await  getDesiredObject('profile'+userId);
	// if(typeof responseData =='object'){
	// 	if(!responseData.ntc){
	// 		return responseData;
	// 	}
	// }
	var data={};
	data['userId']=userId;
	var responseData = await getDataBasedUrlAndPayload('school-list', data);
	//localStorage.setItem('profile'+userId,JSON.stringify(responseData));
	return responseData;
}
window.getOfflineSchoolList = getOfflineSchoolList;
