var RESOURCE_PATH = PATH_FOLDER_JS2+RESOURCES_FROM_MIN_LOCATION;
// function loadScript(srcArray) {
//     $.each(srcArray, function(index, value){
//         $.each(value.fileName, function(index, fileName){
//             loadScriptCall(value.role, fileName)
//         })
//     });
// }



// function loadScriptCall(role, src){
//     if(src!=''){
//         var id = src.split(".");
//         id = id[0]+"JS";
//         if(role == "js"){
//             var cacheBustedSrc = RESOURCE_PATH+src + "?t=" + new Date().getTime();
//         }else{
//             var cacheBustedSrc = RESOURCE_PATH+"custom/"+src + "?t=" + new Date().getTime();
//         }
//         if($('head #'+ id).length <1){
//             if($("#" + src).length === 0 && $("#"+id).length<1) {  // Check if the script is already added
//                 var script = $("<script>")
//                     .attr("type", "text/javascript")
//                     .attr("src", cacheBustedSrc)
//                     .attr("id", id)  // Add a unique ID to each script without .js
//                     .on("load", function() {  // Execute callback when script is loaded
//                         console.log(`Script ${cacheBustedSrc} loaded.`);
//                     })
//                     .on("error", function() {  // Handle script load error
//                         console.error(`Failed to load script: ${src}`);
//                     });
//                 $("head").append(script);
//             } else {
//                 console.log(`Script ${cacheBustedSrc} already loaded.`);
//             }
//         }
//     }
// }

async function loadScript(files) {
    var promises = [];

    for (var i = 0; i < files.length; i++) {
        var role = files[i].role;
        var fileNames = files[i].fileName;

        for (var j = 0; j < fileNames.length; j++) {
            if (fileNames[j]) {
                promises.push(loadScriptCall(role, fileNames[j]));
            }
        }
    }

    await Promise.all(promises); // wait till ALL scripts are loaded
}


var _scriptPromiseCache = {};

var _SCRIPT_GLOBAL_CHECKS = {
    "noticeWorkspaceContent.js": function () { return typeof renderNoticeWorkspaceContent === "function"; },
    "noticeWorkspace.js": function () { return typeof renderWorkspace === "function"; },
    "noticeComposeContent.js": function () { return typeof renderNoticeComposeContent === "function"; },
    "noticeCompose.js": function () { return typeof renderCompose === "function"; },
    "noticeDashboardContent.js": function () { return typeof renderNoticeDashboardContent === "function"; },
    "noticeDashboard.js": function () { return typeof renderDashboard === "function"; },
    "noticeTemplatesContent.js": function () { return typeof renderNoticeTemplatesContent === "function"; },
    "noticeCommon.js": function () { return typeof toast === "function" && typeof inlineAttrs === "function"; },
    "noticeConstants.js": function () { return typeof STATUS_MAP !== "undefined"; }
};

function scriptUrlMatchesFile(scriptSrc, src) {
    if (!scriptSrc) {
        return false;
    }
    var escaped = src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(?:^|[/\\\\])" + escaped + "(?:\\?|#|$)").test(scriptSrc);
}

function scriptTagPresent(src, id) {
    if (document.getElementById(id)) {
        return true;
    }
    var scripts = document.getElementsByTagName("script");
    for (var i = 0; i < scripts.length; i++) {
        if (scriptUrlMatchesFile(scripts[i].getAttribute("src") || "", src)) {
            return true;
        }
    }
    return false;
}

function scriptGlobalsReady(src) {
    var check = _SCRIPT_GLOBAL_CHECKS[src];
    return check ? check() : true;
}

function removeScriptTagsForFile(src, id) {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i--) {
        var scriptSrc = scripts[i].getAttribute("src") || "";
        if (scriptUrlMatchesFile(scriptSrc, src) || scripts[i].id === id) {
            scripts[i].parentNode.removeChild(scripts[i]);
        }
    }
    delete _scriptPromiseCache[id];
}

/** True when this file is present in the DOM and its globals are defined. */
function scriptAlreadyLoaded(src, id) {
    if (!scriptTagPresent(src, id)) {
        return false;
    }
    if (scriptGlobalsReady(src)) {
        return true;
    }
    removeScriptTagsForFile(src, id);
    return false;
}

function loadScriptCall(role, src) {
    if (!src) return Promise.resolve();

    var id = src.split(".")[0] + "JS";

    if (_scriptPromiseCache[id] && scriptTagPresent(src, id) && scriptGlobalsReady(src)) {
        return _scriptPromiseCache[id];
    }
    if (_scriptPromiseCache[id] && (!scriptGlobalsReady(src) || !scriptTagPresent(src, id))) {
        removeScriptTagsForFile(src, id);
    }

    var promise = attemptLoadScript(role, src, id, 1);
    _scriptPromiseCache[id] = promise;
    return promise;
}

function attemptLoadScript(role, src, id, attempt) {
    var cacheBustedSrc = role === "js"
        ? RESOURCE_PATH + src + "?t=" + Date.now()
        : RESOURCE_PATH + "custom/" + src + "?t=" + Date.now();

    var cacheBustedSrcPart2 = role === "js"
        ? BASE_URL + "/static/theme2/js/" + src + "?t=" + Date.now()
        : BASE_URL + "/static/theme2/js/custom/" + src + "?t=" + Date.now();

    return new Promise((resolve, reject) => {
        if (scriptAlreadyLoaded(src, id)) {
            // console.log("Script already loaded: " + src);
            resolve();
            return;
        }
        function appendScript(url, onError) {
            var script = document.createElement("script");
            script.type = "text/javascript";
            script.src = url;
            script.id = id;
            script.onload = () => {
                // console.log(`Script loaded: ${src}`);
                resolve();
            };
            script.onerror = onError;
            document.head.appendChild(script);
        }

        appendScript(cacheBustedSrc, () => {
            console.error(`Failed to load script: ${src}, retrying with fallback URL`);
            document.getElementById(id)?.remove();
            appendScript(cacheBustedSrcPart2, () => {
                console.error(`Failed to load script from fallback URL: ${src}`);
                delete _scriptPromiseCache[id]; // allow retry on error
                reject(`Failed to load script: ${src}`);
            });
        });
    });
}


function callForDashboardData(formId, actionUrl, replaceDiv, subPage) {
	return new Promise((resolve, reject) => {
		if (!validateRequestForDashboardData(formId)) {
			reject("Validation failed");
			return;
		}

		let flag = replaceDiv !== 'section-linebox';
		customLoader(true);

		$.ajax({
			global: flag,
			type: "POST",
			contentType: APPLICATION_JSON_VALUE,
			url: getURLForHTML('dashboard', actionUrl.split('?')[0]),
			data: JSON.stringify(parseUrlToJson(actionUrl)),
			dataType: 'html',
			async: true,
			success: function (htmlContent) {
				customLoader(false);

				if (!htmlContent) {
					reject("Empty response");
					return;
				}

				const stringMessage = htmlContent.split("|");

				// Handle known response types
				if (["FAILED", "EXCEPTION", "SESSIONOUT"].includes(stringMessage[0])) {
					if (stringMessage[0] === "SESSIONOUT") {
						redirectLoginPage();
					} else {
						showMessageTheme2(0, stringMessage[1]);
					}
					reject(stringMessage[1]);
					return;
				}

				if (stringMessage[0] === "SUCCESS") {
					showMessageTheme2(0, stringMessage[1]);
					if (stringMessage[1].includes("Counselor")) {
						callDashboardPageSchool('mc30');
					}
					resolve(stringMessage[1]);
					return;
				}
                // Otherwise, update the HTML content dynamically
				if (!replaceDiv) {
                    if(subPage){
                        $('#dashboardContentInHTML').hide();
                        $('#dashboardContentInHTMLAdditional').html(htmlContent).show();
                    }else{
                        $('#dashboardContentInHTML').html(htmlContent);
                    }
				} else {
					switch (replaceDiv) {
						case 'section-linebox':
							$('#teacherAgreementModal').modal('show');
							break;
						case 'subject-plan':
							$('#bookSessionPaymentModal').modal('show');
							break;
						case 'changePasswordContent':
							$('#changePasswordModal').modal({ backdrop: 'static', keyboard: false });
							break;
						case 'select-parent-student-id':
							window.location.reload();
							break;
					}
					$('#' + replaceDiv).html(htmlContent);
				}

				resolve(htmlContent);
			},
			error: function (xhr, status, error) {
				customLoader(false);
				showMessageTheme2(0, "An error occurred: " + error);
				reject(error);
			}
		});
	});
}


async function callForDashboardJsonData(formId, actionUrl, replaceDiv) {
    return new Promise(function(resolve, reject){
        try{
            customLoader(true);
            if (!validateRequestForDashboardData(formId)) {
                customLoader(false);
                return resolve(false); // Resolve with false if validation fails
            }
            var flag = true;
            if (replaceDiv == 'section-linebox') {
                flag = false;
            }
           // responseData = await getDashboardDataBasedUrlAndPayload(false, false, 'parent/select-student-by-parent', payload);
            $.ajax({
                global: flag,
                type: "POST",
                contentType: "application/json",
                url: getURLForHTML('dashboard', actionUrl.split('?')[0]),
                data: JSON.stringify(parseUrlToJson(actionUrl)),
                dataType: 'json',
                async: true,
                success: function (data) {
                    if (data.status == '0' || data.status == '2' || data.status == '3') {
                        if(data.status == '3'){
                            redirectLoginPage();
                        }else{
                            showMessageTheme2(0, data.message, '', true);
                        }
                    }else{
                        customLoader(false);
                        return resolve(data); // Resolve with true on other cases
                    }
                },
                error: function (e) {
                    customLoader(false);
                    return reject(e); // Reject the Promise on error
                }
            });
        } catch (e) {
            customLoader(false);
            return reject(e); // Reject the Promise on exception
        }
    });
}

function getCurrentTimeOnlyFromDate(date){
    // FORMAT = MM/DD/YYYY
    var currentDate = new Date();
    if(date!=undefined  && date!=null && date!=''){
        currentDate = new Date(date);
    }
    return currentDate.getHours()+":"+currentDate.getMinutes()+":"+currentDate.getSeconds();
}


function queryStringToObject (queryString)
{
    let obj = {}
    if(queryString) {
        queryString.slice(1).split('&').map((item) => {
        const [ k, v ] = item.split('=')
        v ? obj[k] = v : null
        })
    }
    return obj
}

function getDataTablePageLength(totalCounts){
    var lengthArray = [10, 25, 50, 100];
    if(totalCounts > 100){
        lengthArray.push(totalCounts);
    }
    return lengthArray;
}

function backToMianPage(){
    $('#dashboardContentInHTML').show();
    $('#dashboardContentInHTMLAdditional').hide();
}