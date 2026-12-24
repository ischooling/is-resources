function renderUserApplicationContent(title){
    appendUserApplicationCustomCss();
    var html=
        `<div class="app-page-title mb-3 py-2">
            <div class="page-title-wrapper">
                <div class="page-title-heading">
                    <div class="page-title-icon"><i class="pe-7s-display2 text-primary"></i></div>
                    <div>${title}</div>
                </div>
            </div>
        </div>
        <div class="ja-tabs mb-3">
            <button type="button" class="ja-tab active" data-pane="jaApplicationsPane" onclick="switchJobApplicantsTab(this);">
                <i class="pe-7s-note2"></i> Applications
            </button>
            <button type="button" class="ja-tab" data-pane="jaHiredPane" onclick="switchJobApplicantsTab(this);">
                <i class="pe-7s-medal"></i> Hired via Careers <span class="ja-tab-count" id="jaHiredCount"></span>
            </button>
        </div>
        <div id="jaHiredPane" style="display:none;">${hiredViaCareersContent()}</div>
        <div id="jaApplicationsPane">
        <div class="d-flex align-items-center justify-content-end gap-5">
            <a href="javascript:void(0)" onclick="showAddQuestionsModal();" class="btn btn-outline-primary">
                View/Add Questions
            </a>
            <a href="javascript:void(0)" onclick="showFilterUserApplication();" class="btn btn-primary">
                <i class="fa fa-filter"></i> Filter
            </a>
        </div>`
        +userScreeningFilter()
        +userApplicationTableContent()
        +`</div>`
        +viewApplicantsAttachementModalContent()
    return html;
}

function hiredViaCareersContent(){
    return `
        <form id="hiredViaCareersFilterForm" class="border rounded-10 bg-white p-3 mb-3 custom-field-scope" onsubmit="searchHiredViaCareers(); return false;">
            <div class="row align-items-start">
                <div class="col-xl-3 col-lg-3 col-md-6 col-12 custom-field">
                    <input type="text" class="form-control" id="hiredFromDate" placeholder=" " readonly onkeydown="return false" />
                    <label for="hiredFromDate">Hired From</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-12 custom-field">
                    <input type="text" class="form-control" id="hiredToDate" placeholder=" " readonly onkeydown="return false" />
                    <label for="hiredToDate">Hired To</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-12 custom-field">
                    <input type="text" class="form-control" id="hiredEmail" placeholder=" " />
                    <label for="hiredEmail">Candidate Email</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-12 d-flex justify-content-end gap-5">
                    <button type="button" class="btn btn-danger" onclick="resetHiredViaCareers();"><i class="fa fa-undo"></i>&nbsp;Reset</button>
                    <button type="submit" class="btn btn-success ml-2"><i class="fa fa-search"></i>&nbsp;Search</button>
                </div>
            </div>
        </form>
        <div class="d-flex align-items-center justify-content-between flex-wrap mb-2">
            <span class="text-muted font-12">Everyone hired here is saved in the Applications tab with status <b>Hired</b>, so contract and the next steps can be sent from there.</span>
            <button type="button" id="hiredSyncBtn" class="btn btn-outline-primary btn-sm" onclick="syncHiredViaCareers(true);"><i class="fa fa-refresh"></i>&nbsp;Sync to Job Applicants</button>
        </div>
        <div class="table-responsive bg-white p-2">
            <table id="hiredViaCareersTable" class="table table-bordered font-12 mb-0">
                <thead class="bg-primary text-white">
                    <tr>
                        <th class="text-center">S.No.</th>
                        <th style="min-width:110px;">Hired On<br/>Applied On</th>
                        <th style="min-width:180px;">Candidate</th>
                        <th style="min-width:160px;">Job</th>
                        <th style="min-width:170px;">Offer</th>
                        <th style="min-width:140px;">Experience</th>
                        <th>Documents</th>
                        <th>Source</th>
                    </tr>
                </thead>
                <tbody><tr><td colspan="8" class="text-center text-muted">Loading...</td></tr></tbody>
            </table>
        </div>
        <div id="hiredViaCareersPagination" class="d-flex align-items-center justify-content-between mt-2"></div>`;
}

function hiredViaCareersRow(item, serial){
    var e = screeningEscape;
    var c = item.candidate || {};
    var job = item.job || {};
    var offer = item.offer;
    var place = [c.city && c.city.name, c.state && c.state.name, c.country && c.country.name].filter(Boolean).join(", ");
    var phone = c.phoneNumber ? ((c.phoneIsd ? "+" + String(c.phoneIsd).replace(/^\+/, "") + " " : "") + c.phoneNumber) : "";
    var offerHtml = '<span class="text-muted">No offer</span>';
    if (offer) {
        var salary = offer.salaryAmount != null
            ? `${e(offer.salaryCurrency || "")} ${Number(offer.salaryAmount).toLocaleString()}${offer.salaryPeriod ? " / " + e(hiredLabel(offer.salaryPeriod)) : ""}`
            : "";
        offerHtml = `<div class="font-weight-bold">${e(offer.position || "")}</div>
            ${salary ? `<div>${salary}</div>` : ""}
            ${offer.joiningDate ? `<div>Joining: ${e(hiredDate(offer.joiningDate))}</div>` : ""}
            ${offer.status ? `<span class="ja-chip ja-chip-green">${e(hiredLabel(offer.status))}</span>` : ""}`;
    }
    var docs = [
        c.resume && c.resume.url ? hiredDocLink(c.resume.url, "Resume") : "",
        offer && offer.letter && offer.letter.url ? hiredDocLink(offer.letter.url, "Offer Letter") : "",
        offer && offer.signedLetter && offer.signedLetter.url ? hiredDocLink(offer.signedLetter.url, "Signed Letter") : ""
    ].filter(Boolean).join("");
    return `<tr>
        <td class="text-center">${serial}</td>
        <td><div class="font-weight-bold">${e(hiredDate(item.hiredAt))}</div><div class="text-muted">${e(hiredDate(item.appliedAt))}</div></td>
        <td>
            <div class="font-weight-bold">${e(c.fullName || [c.firstName, c.lastName].filter(Boolean).join(" "))}</div>
            ${c.email ? `<div><a href="mailto:${e(c.email)}">${e(c.email)}</a></div>` : ""}
            ${phone ? `<div>${e(phone)}${c.whatsapp ? ' <i class="fa fa-whatsapp text-success" title="WhatsApp"></i>' : ""}</div>` : ""}
            ${place ? `<div class="text-muted">${e(place)}</div>` : ""}
        </td>
        <td>
            <div class="font-weight-bold">${e(job.title || "")}</div>
            <div class="text-muted">${e([job.role && job.role.name, job.department && job.department.name].filter(Boolean).join(" | "))}</div>
            <div>${e([hiredLabel(job.employmentType || item.employmentType), hiredLabel(job.workMode)].filter(Boolean).join(" | "))}</div>
            ${job.code ? `<span class="ja-chip">${e(job.code)}</span>` : ""}
        </td>
        <td>${offerHtml}</td>
        <td>
            ${c.experienceYears != null ? `<div>${e(c.experienceYears)} yrs</div>` : ""}
            ${c.lastOrganization ? `<div class="text-muted">${e(c.lastOrganization)}</div>` : ""}
            ${c.headline ? `<div class="text-muted font-italic">${e(c.headline)}</div>` : ""}
        </td>
        <td>${docs || '<span class="text-muted">-</span>'}</td>
        <td><span class="ja-chip">${e(hiredLabel(item.source || ""))}</span><div class="text-muted mt-1">${e(item.applicationCode || "")}</div></td>
    </tr>`;
}

function hiredDocLink(url, label){
    var safe = /^https?:\/\//i.test(url) ? url : "#";
    return `<div><a href="${screeningEscape(safe)}" target="_blank" rel="noopener noreferrer"><i class="fa fa-file-text-o"></i> ${label}</a></div>`;
}

function hiredLabel(value){
    return String(value || "").toLowerCase().replace(/_/g, " ").replace(/\b\w/g, function(ch){ return ch.toUpperCase(); });
}

function hiredDate(value){
    if (!value) return "";
    var d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T00:00:00") : new Date(value);
    return isNaN(d.getTime()) ? String(value) : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function appendUserApplicationCustomCss(){
    if(typeof $ !== "undefined" && $("#userApplicationCustomCss").length < 1){
        $("head").append(`<style id="userApplicationCustomCss">${getUserApplicationCustomCss()}</style>`);
    }
}

function getUserApplicationCustomCss(){
    return `
.ja-tabs{display:flex;gap:6px;border-bottom:2px solid #e3e8f4;}
.ja-tabs .ja-tab{border:0;background:transparent;padding:9px 16px;font-weight:600;font-size:14px;color:#6a7086;border-bottom:3px solid transparent;margin-bottom:-2px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}
.ja-tabs .ja-tab:hover{color:#0b65ff;}
.ja-tabs .ja-tab.active{color:#0b65ff;border-bottom-color:#0b65ff;}
.ja-tab-count{background:#0b65ff;color:#fff;border-radius:10px;padding:0 7px;font-size:11px;line-height:18px;}
.ja-tab-count:empty{display:none;}
.ja-chip{display:inline-block;margin-top:4px;padding:1px 8px;border-radius:10px;background:#eef3ff;color:#0b65ff;font-size:11px;font-weight:600;}
.ja-chip-green{background:#e6f6ea;color:#1d963a;}
#hiredViaCareersFilterForm.custom-field-scope .custom-field{margin-bottom:0;}
@media (max-width:767.98px){#hiredViaCareersFilterForm.custom-field-scope .custom-field{margin-bottom:14px;}}

#userScreeningFilterForm.custom-field-scope .custom-field label:not(.error-msg),
#userApplicationProfileStatusForm.custom-field-scope .custom-field label:not(.error-msg),
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field label:not(.error-msg){
    left:25px;
    z-index:7;
}

#userScreeningFilterForm.custom-field-scope .custom-field:has(.select2-container--focus) label:not(.error-msg),
#userScreeningFilterForm.custom-field-scope .custom-field.has-value:has(.select2-container) label:not(.error-msg),
#userScreeningFilterForm.custom-field-scope .custom-field.is-filled:has(.select2-container) label:not(.error-msg),
#userScreeningFilterForm.custom-field-scope .custom-field.active:has(.select2-container) label:not(.error-msg),
#userApplicationProfileStatusForm.custom-field-scope .custom-field:has(.select2-container--focus) label:not(.error-msg),
#userApplicationProfileStatusForm.custom-field-scope .custom-field.has-value:has(.select2-container) label:not(.error-msg),
#userApplicationProfileStatusForm.custom-field-scope .custom-field.is-filled:has(.select2-container) label:not(.error-msg),
#userApplicationProfileStatusForm.custom-field-scope .custom-field.active:has(.select2-container) label:not(.error-msg),
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field:has(.select2-container--focus) label:not(.error-msg),
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field.has-value:has(.select2-container) label:not(.error-msg),
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field.is-filled:has(.select2-container) label:not(.error-msg),
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field.active:has(.select2-container) label:not(.error-msg){
    top:0;
    transform:translateY(-46%);
    font-size:12px;
    font-weight:500;
    color:var(--custom-field-active);
    background:var(--custom-field-bg);
    z-index:8;
}

#userScreeningFilterForm.custom-field-scope .custom-field .select2-container,
#userApplicationProfileStatusForm.custom-field-scope .custom-field .select2-container,
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field .select2-container{
    position:relative;
    z-index:1;
    height:44px !important;
    min-height:44px !important;
}

#userScreeningFilterForm.custom-field-scope .custom-field .select2-container .select2-selection--single,
#userApplicationProfileStatusForm.custom-field-scope .custom-field .select2-container .select2-selection--single,
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field .select2-container .select2-selection--single{
    height:44px !important;
    min-height:44px !important;
    padding:0 !important;
    display:flex !important;
    align-items:center !important;
}

#userScreeningFilterForm.custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__rendered,
#userApplicationProfileStatusForm.custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__rendered,
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__rendered{
    line-height:40px !important;
    height:40px !important;
    padding-top:0 !important;
    padding-bottom:0 !important;
}

#userScreeningFilterForm.custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__arrow,
#userApplicationProfileStatusForm.custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__arrow,
#userApplicationCommunicationLogsModal .custom-field-scope .custom-field .select2-container .select2-selection--single .select2-selection__arrow{
    height:42px !important;
}

#userScreeningFilterForm .user-application-date-fields{
    align-items:flex-start;
}

#userScreeningFilterForm.custom-field-scope .user-application-date-field{
    flex:1 1 0;
    min-width:0;
    margin-bottom:0;
}

#userApplicationProfileStatusForm.custom-field-scope .custom-field textarea#userApplicationProfileRemarks{
    height:auto;
    min-height:88px;
    padding-top:16px;
}

#userApplicationCommunicationLogsModal .user-application-upload-field .upload-input{
    position:absolute;
    inset:0;
    z-index:2;
    opacity:0;
    cursor:pointer;
}

#userApplicationCommunicationLogsModal .user-application-upload-field .upload-label{
    cursor:pointer;
}

@media (max-width:575.98px){
    #userScreeningFilterForm .user-application-date-fields{
        flex-direction:column;
        gap:0 !important;
    }

    #userScreeningFilterForm.custom-field-scope .user-application-date-field{
        margin-bottom:18px;
    }
}
`;
}

function initUserApplicationSelect2Fields(context){
    if(typeof $ === "undefined" || !$.fn.select2){
        return;
    }
    var parent = context ? $(context) : $(document);
    var modalParent = parent.closest(".modal");
    var select2Configs = {
        filterCountryId: { placeholder: "Select Country", theme: "bootstrap4" },
        filterAssignedTo: { placeholder: "Select Assign To", theme: "bootstrap4" },
        filterAppliedUserRole: { placeholder: "Select Applied User Role", theme: "bootstrap4" },
        filterEmployeeType: { placeholder: "Select Employment Type", theme: "bootstrap4", minimumResultsForSearch: Infinity },
        applicantsStatus: { placeholder: "Select Status", theme: "bootstrap4" },
        filterDateDuration: { placeholder: "Select Duration", theme: "bootstrap4", minimumResultsForSearch: Infinity },
        eventStatus: { placeholder: "Select Interview Status", theme: "bootstrap4" },
        userApplicationProfileStatus: { placeholder: "Select Status", theme: "bootstrap4" },
        assignedToInterview: { placeholder: "Select Assign To", theme: "bootstrap4" },
        duration: { placeholder: "Select Duration", theme: "bootstrap4", minimumResultsForSearch: Infinity }
    };

    parent.find("select").each(function(){
        var select = $(this);
        var config = select2Configs[select.attr("id")];
        if(!config){
            return;
        }
        if(!select.hasClass("select2-hidden-accessible")){
            var options = $.extend({}, config);
            if(modalParent.length > 0){
                options.dropdownParent = modalParent;
            }
            select.select2(options);
        }
        if(typeof refreshCustomFieldState === "function"){
            refreshCustomFieldState(select.closest(".custom-field"));
        }
    });
}

function userScreeningFilter(){
    appendUserApplicationCustomCss();
    var html=
        `<form id="userScreeningFilterForm" class="border rounded-10 bg-white p-3 mb-3 mt-2 custom-field-scope">
            <div class="row">
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <input type="text" id="filterName" class="form-control" placeholder=" ">
                    <label for="filterName">Name</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <input type="text" id="filterPhone" class="form-control" placeholder=" " onkeydown="return M.digit(event);">
                    <label for="filterPhone">Phone</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <input type="text" id="filterEmail" class="form-control" placeholder=" ">
                    <label for="filterEmail">Email</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <select name="filterCountryId" id="filterCountryId" class="form-control">
                        <option value="0">Select country</option>
                    </select>
                    <label>Country</label>
                </div>
            </div>
            <div class="row">
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <select id="filterAssignedTo" class="form-control">
                        <option value="">All</option>
                    </select>
                    <label>Assigned To</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <select name="filterAppliedUserRole" id="filterAppliedUserRole" class="form-control">
                        <option value=""></option>`
                        +getAllHiringRoles('GET-ALL-HIRING-ROLES')
                    html+=`</select>
                    <label>Applied User Role</label>
                </div>
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <select name="filterEmployeeType" id="filterEmployeeType" class="form-control">
                        <option value=""></option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Full-Time">Full-Time</option>
                    </select>
                    <label>Employment Type</label>
                </div>
                ${/*<div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12">
                    <label>No. of records</label>
                    <input type="text" id="pageSize" class="form-control" onkeydown="return M.digit(event);" value="10">
                </div>*/''}
                <div class="col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12 custom-field">
                    <select name="applicantsStatus" id="applicantsStatus" class="form-control">
                        <option value="">Select Status</option>
                        <option value="Applied">Applied</option>
                        <option value="Step 2 | Few Questions">Step 2 | Few Questions</option>
                        <option value="Few Questions Submitted">Few Questions Submitted</option>
                        <option value="New Applications">New Applications</option>
                        <option value="Approved For Interview">Approve For Interview</option>
                        <option value="Accepted for Contract">Accepted for Contract</option>
                        <option value="Professional Details Step">Professional Details Step</option>
                        <option value="Professional Details Submitted">Professional Details Submitted</option>
                        <option value="Another Round of Interview">Another Round of Interview</option>
                        <option value="Final Round of Interview">Final Round of Interview</option>
                        <option value="Hired">Hired</option>
                        <option value="On Hold">On Hold</option>
                        <option value="Contract Drafted">Contract Drafted</option>
                        <option value="Initiated Contract - Acceptance Pending">Initiated Contract - Acceptance Pending</option>
                        <option value="Contract Accepted & Police Verification Pending">Contract Accepted & Police Verification Pending</option>
                        <option value="Police Verification Submitted">Police Verification Submitted</option>
                        <option value="Bank Details Pending">Bank Details Pending</option>
                        <option value="Ready for Training & Onboarding">Ready for Training & Onboarding</option>
                        <option value="Reject">Rejected</option>
                    </select>
                    <label>Status</label>
                </div>
                <div class="col-xl-6 col-lg-6 col-md-6 col-sm-6 col-12">
                    <label class="mb-2">Date</label>
                    <div class="d-flex gap-5 user-application-date-fields">
                        <div class="custom-field user-application-date-field">
                            <select onchange="setFilterDatesAccordingly(this, '#filterStartDate', '#filterEndDate')" id="filterDateDuration" name="filterDateDuration" class="form-control font-14">
                                <option value="Today">Today</option>  
                                <option value="Yesterday">Yesterday</option>
                                <option value="Week">Week</option>
                                <option value="Month">Month</option>
                                <option value="Custom" selected>Custom</option>
                            </select>
                            <label>Duration</label>
                        </div>
                        <div class="custom-field user-application-date-field">
                            <input type="text" class="form-control" id="filterStartDate" placeholder=" " readonly onkeydown="return false" />
                            <label for="filterStartDate">Start Date</label>
                        </div>
                        <div class="custom-field user-application-date-field">
                            <input type="text" class="form-control" id="filterEndDate" placeholder=" " readonly onkeydown="return false" />
                            <label for="filterEndDate">End Date</label>
                        </div>
                    </div>
                </div>
            </div>
            ${screeningLanguageAvailabilityFilterHtml(false)}
            <div class="d-flex justify-content-end mt-3">
                <button type="button" class="btn btn-danger" onclick="resetUserApplication();"><i class="fa fa-undo"></i>&nbsp;Reset</button>
                <button type="button" class="btn btn-success ml-2" onclick="applyFilterUserApplication();"><i class="fa fa-search"></i>&nbsp;Search</button>
            </div>
        </form>`
    return html;
}

function userApplicationTableContent(){
    var html=
        `<div class="d-flex flex-column">
            <div class="d-flex align-items-center gap-10">
                <div class="d-flex justify-content-between align-items-center w-fit-content mb-3" style="background-color: #C6E2FF;border-radius: 5px;padding: 5px 10px;font-weight: bold;border: 1.5px solid #027FFF">
                    <p class="mb-0">Total Applications | Today's Applications</p>
                    <p class="mb-0 text-white bg-primary px-2 rounded ml-2"><a href="javascript:void(0);" id="totalRecordsJA" onclick="loadUserApplicationData(false, 'card');" class="text-white">0</a> | <a href="javascript:void(0);" id="todayRecordsJA" onclick="loadUserApplicationData(true, 'card');" class="text-white">0</a></p>
                </div>
                <div class="d-flex justify-content-between align-items-center w-fit-content mb-3" style="background-color: #FFFFDE;border-radius: 5px;padding: 5px 10px;font-weight: bold;border: 1.5px solid #d4d481">
                    <p class="mb-0">Teacher | Other Roles</p>
                    <p class="mb-0 text-dark px-2 rounded ml-2" style="background-color: #F3F39E"><a href="javascript:void(0);" id="teachingRecordsJA" onclick="loadUserApplicationData(false, 'teachingCard', 'true');" class="text-dark">0</a> | <a href="javascript:void(0);" id="nonTeachingRecordsJA" onclick="loadUserApplicationData(false, 'teachingCard', false);" class="text-dark">0</a></p>
                </div>
            </div> 
            <div class="form-inline">
                <label class="mr-2">Show</label>
                <select id="recordsPerPageJA" class="form-control form-control-sm" onchange="loadUserApplicationData(false, 'records')">
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                </select>
                <label class="ml-2">entries</label>
            </div>
        </div>
        <div class="table-responsive mt-3 bg-white p-2">
            <table id="userApplicationTable" class="table table-bordered font-12">
                <thead class="bg-primary text-white">
                    <tr>
                        <th style="white-space: nowrap;" class="text-center">
                            <span class="user-application-sort-icons d-block mb-1">
                                <i class="fa fa-arrow-up user-application-sort-icon text-white" data-sort="id" title="Ascending" style="cursor:pointer;" onclick="applyUserApplicationSort('id');"></i>
                                <i class="fa fa-arrow-down user-application-sort-icon text-white" data-sort="latestEntry" title="Latest Entry" style="cursor:pointer;" onclick="applyUserApplicationSort('latestEntry');"></i>
                                <i class="fa fa-undo user-application-sort-icon text-white" data-sort="" title="Default" style="cursor:pointer;" onclick="applyUserApplicationSort('');"></i>
                            </span>
                            S.No.
                        </th>
                        <th style="min-width: 130px;">
                            Applied Date<br/>
                            Name<br/>
                            Phone Number<br/>
                            Email<br/> 
                            Source
                        </th>
                        <th>Country | Province | City</th>
                        <th>Last/Current Salary (per annum)<br>Last/Current Organization Name</th>
                        <th>Applied User Role | Employment Type</th>
                        <th>Resume/CV</th>
                        <th>Recent Photograph</th>
                        <th>Linkedin Profile</th>
                        <th>Professional Details</th>
                        <th>Q/A</th>
                        <th>Assigned To</th>
                        <th>Applicants Status</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
        </div>
        <div id="userApplicationPagination"></div>`
    return html;
}

function userApplicationProfileStatusModal(id, status, role, interviewStatus){
    appendUserApplicationCustomCss();
    var html=
        `<div class="modal right-slide-modal fade" id="userApplicationProfileStatusModal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel1">
            <div class="modal-dialog" role="document">
                <div class="modal-content">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Update Application Status</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body overflow-auto">
                        <div class="table-responsive full">
                            <table class="table table-bordered font-12 border-radius-table" id="jobApplicationMeetingsTable">
                                <thead class="bg-primary text-white">
                                    <tr>
                                        <th>Interview Details</th>
                                        <th>Interview Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                        <form class="full custom-field-scope" autocomplete="off" id="userApplicationProfileStatusForm">`;
                        html+=`<input type="hidden" id="uaRole" value="${role}">
                            <input type="hidden" id="uaCurrentStatus" value="${status}">`;
                            if(interviewStatus == "Booked"){
                                html+=
                                `<div class="form-group custom-field">
                                    <select id="eventStatus" class="form-control" onchange="eventStatuschangeEvent(this, \'${status}\')">
                                        <option value="">Select Interview Status</option>
                                        <option value="COMPLETED">Completed</option>
                                        <option value="CANCELLED">Cancelled</option>
                                        <option value="RESCHEDULE">Reschedule</option>
                                        <option value="NOTATTENDED">No Show</option>
                                    </select>
                                    <label>Interview Status</label>
                                </div>`
                            }
                            html+=`<div class="form-group custom-field">
                                <select class="form-control" name="userApplicationProfileStatus" id="userApplicationProfileStatus" onchange="applicantsViewAssignToListForInterview('${role}');">
                                    <option value="0">Select Status</option>`
                                    if(TEACHER_SUB_ROLES.includes(role)){
                                        if(status == "Applied"){
                                            html+=`<option value="Step 2 | Few Questions">Step 2 | Few Questions</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Approved For Interview"){
                                            html+=`<option value="Approved for Selection Process">Approve for Selection Process</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Approved for Selection Process"){
                                            html+=`<option value="Hired">Hired</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "On Hold"){
                                            html+=`<option value="Step 2 | Few Questions">Step 2 | Few Questions</option>
                                            <option value="Approved For Interview">Approve For Interview</option>
                                            <option value="Approved for Selection Process">Approve for Selection Process</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Step 2 | Few Questions"){
                                            html+=`<option value="Approved For Interview">Approve For Interview</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Few Questions Submitted"){
                                            html+=`<option value="Approved For Interview">Approve For Interview</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Another Round of Interview"){
                                           html+=`<option value="Approved for Selection Process">Approve for Selection Process</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Final Round of Interview"){
                                           html+=`<option value="Approved for Selection Process">Approve for Selection Process</option>
                                            <option value="Hired">Hired</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Hired"){
                                           html+=`<option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }
                                    }else{
                                        if(status == "Applied"){
                                            html+=`<option value="Step 2 | Few Questions">Step 2 | Few Questions</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Approved For Interview"){
                                            html+=`<option value="Professional Details Step">Professional Details Step</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Professional Details Step"){
                                            html+=`<option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Professional Details Submitted"){
                                            html+=`<option value="Accepted for Contract">Accepted for Contract</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Accepted for Contract"){
                                            html+=`<option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "On Hold"){
                                            html+=`<option value="Step 2 | Few Questions">Step 2 | Few Questions</option>
                                            <option value="Approved For Interview">Approve For Interview</option>
                                            <option value="Professional Details Step">Professional Details Step</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Step 2 | Few Questions"){
                                            html+=`<option value="Approved For Interview">Approve For Interview</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Few Questions Submitted"){
                                            html+=`<option value="Approved For Interview">Approve For Interview</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Another Round of Interview"){
                                           html+=`<option value="Professional Details Step">Professional Details Step</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Final Round of Interview"){
                                           html+=`<option value="Hired">Hired</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Hired"){
                                           html+=`<option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else if(status == "Police Verification Submitted"){
                                            // have to verify is the value is correct or not 
                                            html+=`<option value="Verification Accepted & Redirect to Bank Details">Verification Accepted & Redirect to Bank Details</option>
                                            <option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }else{
                                            html+=`<option value="On Hold">On Hold</option>
                                            <option value="Reject">Reject</option>`;
                                        }
                                    }
                                    if(USER_ROLE == 'DIRECTOR'){
                                        html+=`<option value="Update Assign To">Update Assign To</option>`;
                                    }
                               html+=`</select>
                                <label for="userApplicationProfileStatus" class="control-label">Application Status</label>
                            </div>
                            <div id="assignedToInterviewDiv" class="form-group" style="display: none;">
                                <div class="row">
                                    <div class="col-md-6 col-12 custom-field">
                                        <select id="assignedToInterview" class="form-control"></select>
                                        <label>Assigned To</label>
                                    </div>

                                    <div class="col-md-6 col-12 custom-field">
                                        <input type="text" class="form-control" id="interviewValidDate" placeholder=" " readonly onkeydown="return false" disabled />
                                        <label for="interviewValidDate" class="control-label">Interview link is valid till</label>
                                    </div>
                                </div>
                            </div>
                            <div id="durationDiv" class="form-group custom-field" style="display: none;">
                                <select id="duration" class="form-control">
                                    <option value="15">15 Min</option>
                                    <option value="30">30 Min</option>
                                </select>
                                <label>Duration</label>
                            </div>

                            <div id="finalInterviewSlotsWrapper" style="display: none;"></div>
                            
                            <div id="questionsDiv" class="form-group" style="display:none;">
                                <label>Questions</label>

                                <p class="text-secondary mb-2 font-14 font-weight-semi-bold">
                                    Note- Drag the questions you want to send to user
                                </p>

                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="d-flex align-items-center gap-5 mb-2">
                                            <h6 class="text-muted">Available Questions</h6>
                                            <a href="javascript:void(0);" id="addAllQuestionsBtn" class="btn btn-outline-primary btn-sm" onclick="addAllQuestions();" style="display:none;">Add All →</a>
                                        </div>
                                        <ul id="availableQuestions"
                                            class="list-group sortable-group p-2 border rounded"
                                            style="height: 40vh; overflow-y: auto;">
                                        </ul>
                                    </div>

                                    <div class="col-md-6">
                                        <div class="d-flex align-items-center gap-5 mb-2">
                                            <h6 class="text-primary">Selected Questions (Priority Order)</h6>
                                            <a href="javascript:void(0);" id="removeAllQuestionsBtn" class="btn btn-outline-danger btn-sm" onclick="removeAllQuestions();" style="display:none;">← Remove All</a>
                                        </div>
                                        <ul id="selectedQuestions"
                                            class="list-group sortable-group p-2 border rounded"
                                            style="height: 40vh; overflow-y: auto;">
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div class="form-group custom-field">
                                <textarea id="userApplicationProfileRemarks" class="form-control px-2" placeholder=" " minlength="25" maxlength="200" oninput="wordsCountValidate(this, \'userApplicationProfileRemarksCounter\');" required></textarea>
                                <label for="userApplicationProfileRemarks" class="control-label">Remarks</label>
                                <small id="userApplicationProfileRemarksCounter" class="text-muted">0 / 25</small>
                                <p id="remarksPara" class="text-secondary mb-0 font-14 ml-1 mt-1 font-weight-semi-bold d-none">Note- Remarks will be sent to the applicant via email.</p>
                            </div>
                        </form>
                        <div class="d-flex justify-content-end">
                            <button type="button" class="btn btn-danger mr-2" data-dismiss="modal">Close</button>
                            <button id="updateUserApplicationProfileBtn" type="button" class="btn btn-primary" onclick="updateUserApplicationProfile(${id},'${interviewStatus}');">Save</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`
    return html;
}

function viewApplicantsAttachementModalContent(){
	var html=
	'<div class="modal fade fade-scale" id="viewApplicantsAttachementModal" tabindex="-1">'
		+'<div class="modal-dialog modal-md modal-dialog-centered box-shadow-none" role="document">'
			+'<div class="modal-content">'
				+'<div class="modal-header pt-2 pb-2 bg-primary justify-content-between flex-wrap">'
					+'<h6 class="heading text-white">Preview File</h6>'
					+'<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
				+'</div>'
				+'<div class="modal-body m-0 py-2" style="margin-top:0 !important">'
					+'<div id="pre_upload_image_div" class="full text-center upload_img d-none">'
						+'<img id="pre_upload_image" style="max-width:100%;max-height:70vh;object-fit:contain;" src="" />'
					+'</div>'
                    +'<div id="pre_upload_pdf_div" class=" full text-center upload_pdf d-none">'
                        +'<div class="full">'
                            +'<a href="" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary open-pdf-btn mb-2 mr-2 pull-left">Open PDF</a>'
                            +'<a href="" target="_blank" class="btn btn-sm btn-primary download-pdf-btn mb-2 pull-right" download="file.pdf">Download PDF</a>'
                        +'</div>'
                        +'<object type="application/pdf" class="pre_upload_pdf full" style="height: 400px;" data=""></object>'
                    +'</div>'
				+'</div>'
			+'</div>'
		+'</div>'
	+'</div>';
	return html;
}

function communicationLogsContentForUserApplication(userId, useRole, callFrom){
    appendUserApplicationCustomCss();
    var html=
        `<div class="modal fade show" id="userApplicationCommunicationLogsModal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel1">
            <div class="modal-dialog modal-xl" role="document">
                <div class="modal-content">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Communication Log</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true"><i class="fa fa-times" aria-hidden="true"></i></span>
                        </button>
                    </div>
                    <div class="modal-body">
                        <form autocomplete="off" id="userScreeningProfileStatusForm" class="custom-field-scope">
                            <div class="row">
                                <div class="col-lg-4 col-md-6 col-sm-12 col-12">
                                    <div class="position-relative form-group custom-field">
                                        <input name="logTitle" id="logTitle" placeholder=" " type="text" value="" class="form-control">
                                        <label for="logTitle" class="">Remark Title</label>
                                    </div>
                                </div>
                                ${/*<div class="col-lg-4 col-md-6 col-sm-12 col-12">
                                    <div class="position-relative form-group">
                                        <label for="title" class="">Status</label>
                                        <select id="reLeadStatus" class="form-control"></select>
                                    </div>
                                </div>*/''}
                                <div class="col-xl-3 col-lg-3 col-md-4 col-sm-6 col-12 mb-1 mt-1">
                                    <label class="m-0 full">&nbsp;Attachment (if any)</label>
                                    <div class="full position-relative user-application-upload-field" 
                                        id="fileuploadLog7div" 
                                        uploaded="" 
                                        fileName="" 
                                        docType="communicationLog" 
                                        thumbType="" 
                                        data-PDFURL="">
                                        
                                        <input type="file" id="fileuploadLog7" class="upload-input form-control"
                                            onchange="cropImageChatSupport(event,'fileuploadLog7','fileuploadLog7Icon','fileuploadLog7div','communicationLog','','fileuploadLog7ViewAndRemoveBtn',3)">
                                        
                                        <label class="upload-label form-control mb-0 btn btn-primary px-2">
                                            <i class="fa fa-upload mr-2"></i>Upload
                                        </label>
                                    </div>

                                    <div class="full" id="fileuploadLog7ViewAndRemoveBtn" style="display: none;">
                                        <a id="fileuploadLog7View" href="javascript:void(0);"
                                            class="btn btn-outline-success mr-2"
                                            onclick="viewAttachmentChatSupport(this, 'uploadFile','I','fileuploadLog7div')">
                                            <i class="fa fa-eye mr-2"></i>View
                                        </a>

                                        <button type="button" id="fileuploadLog7Remove" class="btn btn-outline-danger"
                                            onclick="showWarningMessageShow(
                                                'Are you sure you want to remove this document?',
                                                'removeUploadImageChatSupport(this, \\'fileuploadLog7\\', \\'fileuploadLog7Icon\\', \\'communicationLog\\', \\'\\', \\'fileuploadLog7div\\', \\'fileuploadLog7ViewAndRemoveBtn\\',3)'
                                            )">
                                            <i class="fa fa-trash mr-2"></i>Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="position-relative form-group">
                                <label for="title" title="Mandatory field">Comment<sup class="text-danger font-size-md"><b>*</b></sup></label>
                                <div id="commentEditorJA"></div>
                                <small id="commentEditorJACounter" class="text-muted">0 / 25</small>
                            </div>
                            <div class="position-relative form-group text-right mb-0">
                                <a href="javascript:void(0)" class="btn btn-sm btn-primary px-4" onclick="saveCommunicationLogJA('userScreeningProfileStatusForm', '${userId}', '${useRole}', '${callFrom}')">Add</a>
                            </div>
                        </form>`
                        +getAddCommunicationLogTableJA()
                        +getCommunicationAttchFileModalJA();
                    html+=`</div>
                </div>
            </div>
        </div>`
    return html; 
}

function getAddCommunicationLogTableHeaderJA(){
	var html = 
        `<thead>
            <tr>	
                <td>S.No.</td>
                <td>Title</td>
                ${/*<td>Status</td>*/''}
                <td>Comments</td>
                <td>Attachment</td>
                <td>Added by/Added At</td>
            </tr>
        </thead>`;
	return html;
}

function getAddCommunicationLogTablebodyJA(result){
	var html='';
    $.each(result.commonCommentsDTO, function(k, v) {
        html+=
        `<tr id="commLog${v.commentId}">
            <td>${k+1}</td>
            <td>${v.title}</td>
            ${/*<td>${v.status}</td>*/''}
            <td>${v.comments}</td>
            <td class="text-center">`
                if(v.uploadFile != '' && v.uploadFile != 'No file chosen...'){
                    html+=`<a target="_blank" href="${FILE_UPLOAD_PATH}${v.uploadFile}" ><i class="fa fa-eye"></i></a>`;
                }else{
                    html+=`N/A`;
                }
            html+=`</td>
            <td>${v.addedByName}/${v.createdAt}</td>'
        </tr>`;
    });
	return html;
}

function getAddCommunicationLogTableJA(){
	html=`<table class="table table-hover table-striped table-bordered responsive dt-responsive mt-3" id="communicationLogTableJA" style="width:100%;">`
			+getAddCommunicationLogTableHeaderJA()
			html+=`<tbody>
			</tbody>
		</table>`;
	return html;
}

function getCommunicationAttchFileModalJA(){
	var html=
        `<div class="modal fade" id="communicationattachModal" tabindex="-1">
            <div class="modal-dialog modal-sm modal-notify" role="document">
                <div class="modal-content text-center">
                    <div class="modal-header">
                        <h5 class="modal-title" >Attachment</h5>
                        <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body delete-modal" style="padding-top:12px">
                    </div>
                    <div class="modal-footer text-right">
                        <button type="button" class="btn bg-primary " data-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        </div>`
	return html;
}

function getChatImageCropContentJA(){
	var html=
	'<div class="modal fade" id="cropModalChatSuport" tabindex="-1" role="dialog" aria-labelledby="modalLabel" aria-hidden="true" data-backdrop="static">'
		+'<div class="modal-dialog modal-lg p-0" role="document">'
			+'<div class="modal-content">'
				+'<div class="modal-header">'
					+'<h5 class="modal-title" id="modalLabel">Crop the image</h5>'
					// +'<button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
					+'<div class="ml-auto">'
						+'<button type="button" class="btn btn-secondary  mr-1" data-dismiss="modal">Cancel</button>'
						+'<button type="button" class="btn btn-primary mr-1" id="cropChatSupportDoc" onclick="cropImgfun()">Crop</button>'
						+'<button type="button" class="btn btn-primary" onclick="rotateImage()">Rotate</button>'
					+'</div>'
				+'</div>'
				+'<div class="modal-body">'
					+'<div class="img-container">'
						+'<img id="cropModalImgChatSuport" src="https://avatars0.githubusercontent.com/u/3456749" width="100%" style="width:100%">'
					+'</div>'
				+'</div>'
				// +'<div class="modal-footer">'
				// 	+'<button type="button" class="btn btn-secondary " data-dismiss="modal">Cancel</button>'
				// 	+'<button type="button" class="btn btn-primary" id="cropChatSupportDoc" onclick="cropImgfun()">Crop</button>'
				// 	+'<button type="button" class="btn btn-primary" onclick="rotateImage()">Rotate</button>'
				// +'</div>'
			+'</div>'
		+'</div>'
	+'</div>';
	return html;
}

function pdfPreviewJA(){
	var html=
	'<div class="modal fade fade-scale" id="uploadFile" tabindex="-1">'
		+'<div class="modal-dialog modal-md  box-shadow-none" role="document">'
			+'<div class="modal-content">'
				+'<div class="modal-header pt-2 pb-2 bg-primary justify-content-between flex-wrap">'
					+'<h6 class="heading text-white">Preview File</h6>'
					+'<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>'
				+'</div>'
				+'<div class="modal-body m-0 py-2" style="margin-top:0 !important">'
					+'<div id="pre_upload_image_div" class="full text-center upload_img d-none">'
						+'<img id="pre_upload_image" class="w-100" src="" />'
					+'</div>'
					+'<div id="pre_upload_pdf_div" class=" full text-center upload_pdf d-none">'
						+'<div class="full">'
							+'<a href="" target="_blank" class="btn btn-sm btn-primary download-pdf-btn mb-2 pull-right" download="file.pdf">Download PDF</a>'
						+'</div>'
						+'<object type="application/pdf" class="pre_upload_pdf full" style="height: 400px;" data=""></object>'
					+'</div>'
				+'</div>'
			+'</div>'
		+'</div>'
	+'</div>';
	return html;
}

function addQuestionsModal(){
    var html=
        `<div class="modal right-slide-modal fade" id="addQuestionsModal" tabindex="-1">
            <div class="modal-dialog" role="document">
                <div class="modal-content text-center">
                    <div class="modal-header">
                        <h5 class="modal-title">View/Add Question</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body" style="padding-top:12px">
                        <ul class="nav nav-tabs" id="questionTabs" role="tablist">
                            <li class="nav-item">
                                <a class="nav-link font-weight-semi-bold active" id="view-tab" data-toggle="tab" href="#viewQuestionsTab" onclick="getAllQuestions();" role="tab">View Questions</a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link font-weight-semi-bold" id="add-tab" data-toggle="tab" href="#addQuestionsTab" role="tab">Add Question</a>
                            </li>
                        </ul>
                        <div class="tab-content mt-3 custom-field-scope">
                            <div class="tab-pane fade show active" id="viewQuestionsTab" role="tabpanel">
                                <div class="col-xl-4 col-lg-4 col-md-4 col-sm-12 col-12 text-left p-0 custom-field">
                                    <select name="filterRoleType" onchange="getAllQuestions();" id="filterRoleType" class="form-control">
                                        <option value="">All</option>
                                        <option value="Common">Common</option>`
                                            +getAllHiringRoles('GET-ALL-HIRING-ROLES')
                                    html+=`</select>
                                    <label for="filterRoleType">Filter Role</label>
                                </div>
                                <p class="mt-2 mb-0 text-danger font-weight-semi-bold text-left px-2 py-1 rounded font-12">Note: <span class="font-weight-bold">*</span> are mandatory questions</p>
                                <div id="allQuestionsWrapper" style="max-height: 60vh; overflow-y: auto;"></div>
                                <div id="changeQuesPriorityBtnWrapper" class="d-flex gap-10 justify-content-end align-items-center">
                                    <a href="javascript:void(0);" id="changePriorityBtn" class="btn btn-primary mr-2" onclick="enablePriorityChange();">Change questions priority</a>
                                    <a href="javascript:void(0);" id="saveOrderBtn" class="btn btn-success mr-2 d-none" onclick="saveNewOrder();">Save New Order</a>
                                    <a href="javascript:void(0);" id="cancelOrderBtn" class="btn btn-secondary mr-2 d-none" onclick="cancelPriorityChange();">Cancel</a>
                                </div>
                            </div>
                            <div class="tab-pane fade" id="addQuestionsTab" role="tabpanel">
                                <div class="row custom-field-scope">
                                    <div class="col-xl-6 col-lg-6 col-md-6 col-sm-6 col-12 text-left custom-field">
                                        <select name="roleType" id="roleType" class="form-control">
                                            <option value="Common">Common</option>`
                                                +getAllHiringRoles('GET-ALL-HIRING-ROLES')
                                        html+=`</select>
                                        <label for="roleType">User Role</label>
                                    </div>
                                    <div class="col-xl-6 col-lg-6 col-md-6 col-sm-6 col-12 text-left">
                                        <label>Question Type</label><br>
                                        <label class="mr-3 mt-2">
                                            <input type="radio" name="questionType" value="M" checked> Mandatory
                                        </label>
                                        <label>
                                            <input type="radio" name="questionType" value="N"> Non-Mandatory
                                        </label>
                                    </div>
                                    <div class="col-12 mt-3 text-left custom-field">
                                        <textarea id="questionText" class="form-control" rows="3" placeholder=" "></textarea>
                                        <label for="questionText">Question</label>
                                    </div>
                                    <div class="col-12 mt-3">
                                        <button class="btn btn-primary float-right" onclick="saveQuestion('addQuestionsModal')">Save Question</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`
    return html;
}

function qaModalContent(responseData){
    var html=
        `<div id="qaModal" class="modal fade fade-scale" tabindex="" role="dialog" aria-labelledby="myLargeModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-md modal-dialog-centered box-shadow-none">
                <div class="modal-content border-0">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Questions & Answers</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body overflow-y-auto" style="max-height: 80vh;">`
                        responseData.data.forEach(function(item){
                            html+=
                            `<div class="mb-3 p-3 border rounded">
                                <p class="mb-1 font-weight-bold">
                                    Q${item.displayOrder}. ${item.questionText}
                                    ${item.questionType === "M" ? `<span class="text-danger">*</span>` : ""}
                                </p>
                                <p class="mb-0 pl-2">${item.answerText || "<em class='text-muted'>No answer</em>"}</p>
                            </div>`
                        })
                    html+=`</div>
                </div>
            </div>
        </div>`
    return html;
}

function allQuestionsContent(data) {
    var html=``;
    if (data.commonQuestions && data.commonQuestions.length > 0) {
        if($("#addQuestionsModal #filterRoleType").val() == "" || $("#addQuestionsModal #filterRoleType").val() == "Common"){
            html+=`<h6 class="text-primary font-weight-bold my-2 text-left">Common Questions 
                <a href="javascript:void(0)" class="btn btn-sm btn-outline-primary d-none revert-role-btn" onclick="revertSingleRole('Common')"><i class="fa fa-refresh" aria-hidden="true"></i> Revert</a>
            </h6>
            <ul class="list-group mb-3 w-75 sortable-group" data-role="Common">`;
                data.commonQuestions.forEach(q => {
                    html+=
                    `<li class="list-group-item text-left sortable-item" data-id="${q.id}" data-role="${q.roleType}">
                        <div><i class="fa fa-arrows-v text-primary d-none" aria-hidden="true"></i> <strong>Q.${q.displayOrder}</strong> ${q.questionText} <span class="text-danger font-weight-semi-bold">${q.questionType == "M" ? "*" : ""}</span></div>
                    </li>`;
                });
            html+=`</ul>`;
        }
    }
    if(data.roleQuestions && data.roleQuestions.length > 0) {
        var grouped = {};
        data.roleQuestions.forEach(q => {
            if (!grouped[q.roleType]) grouped[q.roleType] = [];
            grouped[q.roleType].push(q);
        });
        Object.keys(grouped).forEach(role => {
            html+=
            `<h6 class="text-primary font-weight-bold mt-4 mb-2 text-left">${role} Questions
                <a href="javascript:void(0)" class="btn btn-sm btn-outline-primary d-none revert-role-btn" onclick="revertSingleRole('${role}')"><i class="fa fa-refresh" aria-hidden="true"></i> Revert</a>
            </h6>
            <ul class="list-group mb-3 w-75 sortable-group" data-role="${role}">`;
            grouped[role].forEach(q => {
                html += `
                    <li class="list-group-item text-left sortable-item" data-id="${q.id}" data-role="${q.roleType}">
                        <div><i class="fa fa-arrows-v text-primary d-none" aria-hidden="true"></i> <strong>Q.${q.displayOrder}</strong> ${q.questionText} <span class="text-danger font-weight-semi-bold">${q.questionType == "M" ? "*" : ""}</span></div>
                    </li>`;
                });
            html+=`</ul>`;
        });
    }
    if (html.trim() === "") {
        html = `<p class="text-muted">No questions available.</p>`;
    }
    return html;
}

function resendInterviewModalContent(userId, mailName, status){
    var html=
        `<div class="modal fade show" id="resendInterviewModal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel1">
            <div class="modal-dialog" style="max-width: ${status == 'Final Round of Interview' ? '768px;' : '500px;'}" role="document">
                <div class="modal-content">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Resend Interview Link</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true"><i class="fa fa-times" aria-hidden="true"></i></span>
                        </button>
                    </div>
                    <div class="modal-body">

                        <form class="row ${status == 'Final Round of Interview' ? '' : 'justify-content-center'} custom-field-scope" id="resendInterviewForm">`
                            if(status == "Final Round of Interview"){
                                html+=
                                `<div class="col-md-6 col-12 custom-field">
                                    <select id="assignedToInterview" class="form-control"></select>
                                    <label for="assignedToInterview">Assigned To</label>
                                </div>
                                <div class="col-md-6 col-12 custom-field">
                                    <input type="text" class="form-control" id="interviewBookLinkExpireDate" readonly onkeydown="return false" placeholder=" "/>
                                    <label for="interviewBookLinkExpireDate">Interview Link is valid till <i class="fa fa-exclamation-triangle text-danger ml-2 font-20 d-none" aria-hidden="true"></i></label>
                                </div>
                                <div class="col-md-6 col-12 mt-1 custom-field">
                                    <select id="duration" class="form-control" disabled>
                                        <option value="30">30 Min</option>
                                    </select>
                                    <label for="duration">Duration</label>
                                </div>

                                <div id="finalInterviewSlotsWrapper" style="display: none;" class="col-12 mt-1"></div>`
                            }else{
                                html+=
                                `<div class="col-12 d-flex justify-content-center align-items-center">
                                    <div class="custom-field col-5 mb-0">
                                        <input type="text" class="form-control" id="interviewBookLinkExpireDate" readonly onkeydown="return false" placeholder=" "/>
                                        <label for="interviewBookLinkExpireDate">Interview Link is valid till:</label>
                                    </div>
                                    <i class="fa fa-exclamation-triangle text-danger ml-2 font-26 d-none" aria-hidden="true"></i>
                                </div>`
                            }
                        html+=`</form>
                        <div class="float-right mt-3">
                            <a href="javascript:void(0);" class="btn btn-primary" onclick="resendInterviewLinkJA('${userId}', '${mailName}', '${status}')">Resend Link</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>`
    return html;
}


function addUserContractModal(data, userId, name, email, contractId, role) {
    var dayOptions = '';
    for (var i = 1; i <= 30; i++) {
        dayOptions += `<option value="${i}">${i} Day${i > 1 ? 's' : ''}</option>`;
    }
    var contractDate = data?.agreementDate ? changeDateFormat(new Date(data.agreementDate), "MMM-dd-yyyy") : changeDateFormat(new Date(), "MMM-dd-yyyy");
    var validityStartDate = data?.validityStart ? changeDateFormat(new Date(data.validityStart), "MMM-dd-yyyy") : "";
    var validityEndDate = data?.validityEnd ? changeDateFormat(new Date(data.validityEnd), "MMM-dd-yyyy") : "";
    var validityDuration = 0;
    if (data?.validityStart && data?.validityEnd) {
        var start = new Date(data.validityStart);
        var end = new Date(data.validityEnd);
        validityDuration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    }
    var isContractFilled = data?.content && data.content.trim() !== "";
    var html =
        `<div class="modal right-slide-modal fade show" id="addUserContractModal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel1">
            <div class="modal-dialog modal-xl" role="document">
                <div class="modal-content">
                    <div class="modal-header py-2 bg-primary text-white">
                        <h5 class="modal-title">Add Contract</h5>
                        <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true"><i class="fa fa-times" aria-hidden="true"></i></span>
                        </button>
                    </div>
                    <div class="modal-body overflow-auto">
                        <form autocomplete="off" id="userContractForm">
                            <input type="hidden" id="contractId" value="${contractId}">
                            <h6 class="font-weight-bold mb-2">Contract Details</h6>
                            <div class="border border-primary rounded p-3 mb-3 bg-light-primary mb-3">
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Reference Number</label>
                                        <input type="text" class="form-control" id="referenceNumber" value="${data?.agreementRefNumber || ''}">
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Contract Creation Date</label>
                                        <input type="text" class="form-control" id="contractDate" value="${contractDate}" readonly onkeydown="return false" disabled>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Role Type</label>
                                        <input type="text" class="form-control" value="${data?.roleType || role || ''}" id="roleType" ${role || data?.roleType ? "disabled" : ""}>
                                    </div>
                                </div>
                            </div>

                            <h6 class="font-weight-bold mb-2">First Party Representative Details</h6>
                            <div class="border border-primary rounded p-3 mb-3 bg-light-primary mb-3">
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Name</label>
                                        <input type="text" class="form-control" id="firstPartyName" value="${data?.firstPartyRepresentative || ''}">
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Designation</label>
                                        <input type="text" class="form-control" id="firstPartyDesignation" value="${data?.firstPartyDesignation || ''}">
                                    </div>
                                </div>
                            </div>

                            <h6 class="font-weight-bold mb-2">Second Party Representative Details</h6>
                            <div class="border border-primary rounded p-3 mb-3 bg-light-primary mb-3">
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Name</label>
                                        <input type="text" class="form-control" value="${data?.name || name || ''}" id="userName" ${name || data?.name ? "disabled" : ""}>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Email</label>
                                        <input type="email" class="form-control" value="${email || ''}" id="userEmail" ${email ? "disabled" : ""}>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Designation</label>
                                        <input type="text" class="form-control" id="userDesignation" value="${data?.secondPartyDesignation || ''}">
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Department</label>
                                        <input type="text" class="form-control" id="userDepartment" value="${data?.department || ''}">
                                    </div>
                                </div>

                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Employment Type</label>
                                        <select class="form-control" id="employmentType">
                                            <option value="">Select Employment Type</option>
                                            <option value="Part-Time" ${data?.employeeType === 'Part-Time' ? 'selected' : ''}>Part-Time</option>
                                            <option value="Full-Time" ${data?.employeeType === 'Full-Time' ? 'selected' : ''}>Full-Time</option>
                                        </select>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Agreed Working Hours per Month</label>
                                        <input type="text" class="form-control" id="workingHours" onkeydown="return M.digit(event);" maxlength="3" value="${data?.workingHours || ''}">
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Monthly Salary</label>
                                        <input type="text" class="form-control" id="monthlySalary" onkeydown="return M.digit(event);" value="${data?.payOut || ''}">
                                    </div>
                                </div>
								
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Country</label>
                                        <select class="form-control" id="userContractCountry"></select>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>State / Province</label>
                                        <select class="form-control" id="userContractState"></select>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>City</label>
                                        <select class="form-control" id="userContractCity"></select>
                                    </div>
                                </div>
                            </div>

                            <h6 class="font-weight-bold mb-2">Contract Duration</h6>
                            <div class="border border-primary rounded p-3 mb-3 bg-light-primary mb-3">
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Starting Date of Contract</label>
                                        <input
                                            onchange="calculateEndDate(
                                                'userContractForm',
                                                'contractStartDate',
                                                'contractDuration',
                                                'contractEndDate',
                                                'YEAR'
                                            )"
                                            type="text" class="form-control" id="contractStartDate" readonly onkeydown="return false" value="${contractDate}"
                                        >
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Contract Duration</label>
                                        <select 
                                            onchange="calculateEndDate(
                                                'userContractForm',
                                                'contractStartDate',
                                                'contractDuration',
                                                'contractEndDate',
                                                'YEAR'
                                            )"
                                            class="form-control" id="contractDuration"
                                        >
                                            <option value="0">Select Duration</option>
                                            <option value="1" ${data?.durationYears == 1 ? 'selected' : ''}>1 Year</option>
                                            <option value="2" ${data?.durationYears == 2 ? 'selected' : ''}>2 Years</option>
                                            <option value="3" ${data?.durationYears == 3 ? 'selected' : ''}>3 Years</option>
                                            <option value="4" ${data?.durationYears == 4 ? 'selected' : ''}>4 Years</option>
                                            <option value="5" ${data?.durationYears == 5 ? 'selected' : ''}>5 Years</option>
                                            <option value="6" ${data?.durationYears == 6 ? 'selected' : ''}>6 Years</option>
                                            <option value="7" ${data?.durationYears == 7 ? 'selected' : ''}>7 Years</option>
                                            <option value="8" ${data?.durationYears == 8 ? 'selected' : ''}>8 Years</option>
                                            <option value="9" ${data?.durationYears == 9 ? 'selected' : ''}>9 Years</option>
                                            <option value="10" ${data?.durationYears == 10 ? 'selected' : ''}>10 Years</option>
                                        </select>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Effective End Date</label>
                                        <input type="text" class="form-control" id="contractEndDate" readonly onkeydown="return false" disabled>
                                    </div>
                                </div>
                                <div class="form-row">
                                    <div id="userContractCommentData"></div>
                                </div>
                                <div class="form-row">
                                    <div class="d-flex align-items-center gap-10 mt-2">
                                        <div>
                                            <label class="font-weight-bold d-block mb-2">Upload Your Signature</label>
                                            <div class="custom-file" style="max-width: 400px;">
                                                <input type="file" class="custom-file-input" id="recipientSignatureUpload" accept="image/*" onchange="signatureTableUser('userContractForm'); handleRecipientSignatureUpload(this, 'leftSignatureBox'); updateFileName(this); handleFileInputCancel('userContractForm', 'recipientSignatureUpload', 'leftSignatureBox');" ${isContractFilled ? 'disabled' : ''}>
                                                <label class="custom-file-label text-truncate" for="recipientSignatureUpload">Choose file...</label>
                                            </div>
                                            <small class="form-text text-danger font-12 mt-1" style="max-width: 75%;">
                                                Please upload your signature image (PNG/JPG only, white/transparent background, max size: 300KB).
                                            </small>
                                        </div>
                                        <div>
                                            <button type="button" id="previewUserContractBtn" class="btn btn-success mb-3" style="display:none;" onclick="previewContractPdf('USER');">Preview Contract</button>
                                        </div>
										${/*<label class="font-weight-bold d-block mb-2">Signature</label>
										<button id="uploadUserSignatureBtn" type="button" class="btn btn-primary" onclick="insertUserSignature('userContractForm')">Upload Signature</button>
										<button id="previewUserContractBtn" type="button" class="btn btn-success" style="display: none;" onclick="previewContractPdf('USER');">Preview Contract</button>*/''}
                                    </div>
                                </div>
                            </div>

                            <h6 class="font-weight-bold mb-2">Set the Validity for Offer of Acceptance</h6>
                            <div class="border border-primary rounded p-3 mb-3 bg-light-primary mb-3">
                                <div class="form-row">
                                    <div class="form-group col-md-3 col-12">
                                        <label>Starting Date of Validity</label>
                                        <input
                                            onchange="calculateEndDate(
                                                'userContractForm',
                                                'contractValidityStartDate',
                                                'contractValidityDuration',
                                                'contractValidityEndDate',
                                                'DAY'
                                            )"
                                            type="text" class="form-control" id="contractValidityStartDate" readonly onkeydown="return false" value="${validityStartDate}"
                                        >
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Valid Till (Days)</label>
                                        <select
                                            onchange="calculateEndDate(
                                                'userContractForm',
                                                'contractValidityStartDate',
                                                'contractValidityDuration',
                                                'contractValidityEndDate',
                                                'DAY'
                                            )"
                                            class="form-control" id="contractValidityDuration">
                                            <option value="0">Select Days</option>
                                            ${dayOptions}
                                        </select>
                                    </div>
                                    <div class="form-group col-md-3 col-12">
                                        <label>Effective Validity End Date</label>
                                        <input type="text" class="form-control" id="contractValidityEndDate" readonly onkeydown="return false" disabled value="${validityEndDate}">
                                    </div>
                                </div>
                            </div>
                        </form>
                        <div class="d-flex justify-content-end gap-10">
                            <button type="button" class="btn btn-success" onclick="saveUserContract('userContractForm', '${userId}');">Save Draft</button>
                            <button type="button" class="btn btn-primary" id="publishUserContractBtn" data-contract-Id="" onclick="publishUserContract('userContractForm', '${userId}');" style="display: ${isContractFilled ? 'block' : 'none'};">Initiate Contract</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    return html;
}

async function openVerficationModalForOtherRoles(entityId) {
    var payload = {
        entityId: entityId,
		entityType: "USER_SCREENING"
    }
    var ajaxReqDetails = {
        method: "POST",
        url: APP_BASE_URL + SCHOOL_UUID + "/get-verification-details",
        body: payload,
        global: true,
        showMessage: false,
        onFaildResolved: true,
        onSuccessResolved: true
    }
    var responseData = await callCommonAjax(ajaxReqDetails);
    if(responseData.status == 1){
        if($("#verificationOtherRolesModal").length == 1){
            $("#verificationOtherRolesModal").remove();
        }
        $("body").append(`
            <div class="modal fade" id="verificationOtherRolesModal" tabindex="-1" role="dialog" aria-labelledby="verificationOtherRolesModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-xl" role="document">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title" id="verificationOtherRolesLabel">Verification Details</h5>
                            <button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
                                <span aria-hidden="true">&times;</span>
                            </button>
                        </div>
                        <div class="modal-body" id="verificationOtherRolesModalBody" style="max-height: 600px; overflow: auto;">
                            <!-- Content will be injected here -->
                        </div>
                    </div>
                </div>
            </div>
        `);
        $("#verificationOtherRolesModalBody").html(getVerificationOtherRolesModalContent(responseData.details));
        $("#verificationOtherRolesModal").modal("show");
    }else{
        showMessageTheme2(0, responseData.message);
    }
}

function getVerificationOtherRolesModalContent(data) {
    var html=
		`<div>
			<h5 class="text-left font-weight-bold">COMPLETE SOCIAL MEDIA DETAILS (BACKGROUND CHECK)</h5>
			<div style="border: #eee 2px solid; border-radius: 5px; padding: 10px; margin-bottom: 15px;">
				<p style="color: red; margin-bottom: 15px">
					You can add links to all your social media profiles. However, adding at least one profile link is mandatory(*).
				</p>
				<div class="form-row mb-2">
					<div class="form-holder" style="flex: 1; min-width: 250px;">
						<label><b>LinkedIn Profile URL:</b></label>
						<p>${checkValueValidation(data.teacherVerification.linkedIn, "-")}</p>
					</div>
					<div class="form-holder" style="flex: 1; min-width: 250px;">
						<label><b>Facebook Profile URL:</b></label>
						<p>${checkValueValidation(data.teacherVerification.facebook, "-")}</p>
					</div>
					<div class="form-holder" style="flex: 1; min-width: 250px;">
						<label><b>Instagram Profile URL:</b></label>
						<p>${checkValueValidation(data.teacherVerification.instagram, "-")}</p>
					</div>
				</div>
				<div class="form-row mt-2">
					<div class="form-holder" style="width: 500px !important;">
						<label><b>X (Twitter) Profile URL:</b></label>
						<p>${checkValueValidation(data.teacherVerification.twitter, "-")}</p>
					</div>
				</div>`;
				if(data.teacherVerification?.haveSocialMediaAccount == "Y"){
					html+=
					`<div class="form-row">
						<div class="form-holder">
                        	<div class="custom-checkbox-policy" style="align-items: center !important;">
                            	<input type="checkbox" class="mb-2" name="socialMediaCheckbox" id="socialMediaCheckbox" checked disabled>
                            	<label for="socialMediaCheckbox" class="" style="color:gray;font-size:15px;">I hereby declare that I do not have any active social media accounts.</label>
                        	</div>
                    	</div>
					</div>`
				}
			html+=`</div>
		</div>

		<div>
			<h5 class="text-left font-weight-bold">RECOMMENDATION LETTER OR ANY REFERENCE</h5>
			<div style="border: #eee 2px solid; border-radius: 5px; padding: 10px; margin-bottom: 15px;">
				<p style="color: red; margin-bottom: 15px">
					NOTE:- Files uploaded (jpg, jpeg, pdf, png). Max size 10 MB.
				</p>
				<div class="form-row">
					<div class="form-holder">
						<label><b>Recommendation Letter 1:</b></label>
						<p>${checkValueValidation(data.attachments.recommendationLetter1Name, "-")}`;
							if(data.attachments.recommendationLetter1URL != null && data.attachments.recommendationLetter1URL != undefined && data.attachments.recommendationLetter1URL != "" ){
								if(data.attachments.recommendationLetter1URL.split('.').pop() == "pdf"){
									html+=`<a href="${data.attachments.recommendationLetter1URL}" target="_blank" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1">
										<i class="fa fa-eye"></i>
									</a>`;
								}else{
									html+=
									`<a href="javascript:void(0);" target="_self" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1" onclick="viewResumeAndPhoto('${data.attachments.recommendationLetter1URL}','viewApplicantsAttachementModal')">
										<i class="fa fa-eye"></i>
									</a>`;
								}
							}
						html+=`</p>
					</div>
					<div class="form-holder">
						<label><b>Recommendation Letter 2:</b></label>
						<p>${checkValueValidation(data.attachments.recommendationLetter2Name, "-")}`;
							if(data.attachments.recommendationLetter2URL != null && data.attachments.recommendationLetter2URL != undefined && data.attachments.recommendationLetter2URL != "" ){
								if(data.attachments.recommendationLetter2URL.split('.').pop() == "pdf"){
									html+=`<a href="${data.attachments.recommendationLetter2URL}" target="_blank" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1">
										<i class="fa fa-eye"></i>
									</a>`;
								}else{
									html+=
									`<a href="javascript:void(0);" target="_self" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1" onclick="viewResumeAndPhoto('${data.attachments.recommendationLetter2URL}','viewApplicantsAttachementModal')">
										<i class="fa fa-eye"></i>
									</a>`;
								}
							}
						html+=`</p>
					</div>
				</div>
				<div>
					<h6 class="mb-1" style="font-weight: bold;color: gray;">Reference 1</h6>
					<p><b>Name:</b> ${data.employeeReference?.[0]?.name || "-"}</p>
					<p><b>Email:</b> ${data.employeeReference?.[0]?.email || "-"}</p>
					<p><b>Phone:</b> ${data.employeeReference?.[0]?.number || "-"}</p>
					<p><b>Designation:</b> ${data.employeeReference?.[0]?.designation || "-"}</p>

					<h6 class="mt-2 mb-1" style="font-weight: bold;color: gray;">Reference 2</h6>
					<p><b>Name:</b> ${data.employeeReference?.[1]?.name || "-"}</p>
					<p><b>Email:</b> ${data.employeeReference?.[1]?.email || "-"}</p>
					<p><b>Phone:</b> ${data.employeeReference?.[1]?.number || "-"}</p>
					<p><b>Designation:</b> ${data.employeeReference?.[1]?.designation || "-"}</p>
				</div>
			</div>
		</div>

		<div>
			<h5 class="text-left font-weight-bold">POLICE VERIFICATION</h5>
			<div style="border: #eee 2px solid; border-radius: 5px; padding: 10px; margin-bottom: 15px; color: gray;">
				<p class="mb-2">I, ${USER_FULL_NAME} do hereby declare and undertake that:</p>
				<p class="mb-2">I have undergone a police verification process in my city/town of residence and obtained a valid police clearance certificate.</p>
				<p class="mb-2">The verification confirms that I do not have any criminal record, and I am eligible for employment as per the institution's requirements.</p>
				<p class="mb-2">I take full responsibility for the accuracy of this information and understand that any false declaration may result in disciplinary action, including termination of employment.</p>
				<p class="mb-4">I also undertake to notify the institution immediately in case of any legal proceedings initiated against me in the future.</p>
				<div class="form-row">
                    <div class="form-holder">
                        <div class="custom-checkbox-policy" style="align-items: center !important;">
                            <input type="checkbox" class="mb-2" name="policeVerificationCheck" id="policeVerificationCheck" disabled ${data.teacherVerification?.policeVerificationAcceptance == "Y" ? "checked": ""}>
                            <label for="policeVerificationCheck" class="" style="color:gray;font-size:15px;">I declare that the above statements are true and correct to the best of my knowledge and belief.</label>
                        </div>
                    </div>
                </div>
			</div>

		</div>

		<div>
			<h5 class="text-left font-weight-bold">UPLOAD DOCUMENTS</h5>
			<div style="border: #eee 2px solid; border-radius: 5px; padding: 10px; margin-bottom: 15px;">
				<p style="color: red; margin-bottom: 15px">
					NOTE:- Files uploaded (jpg, jpeg, pdf, png). Max size 10 MB.
				</p>
				<div class="form-row">
					<div class="form-holder">
						<label><b>Police Verification:</b></label>
						<p>${checkValueValidation(data.attachments.policeVerificationName, "-")}`;
							if(data.attachments.policeVerificationURL != null && data.attachments.policeVerificationURL != undefined && data.attachments.policeVerificationURL != "" ){
								if(data.attachments.policeVerificationURL.split('.').pop() == "pdf"){
									html+=`<a href="${data.attachments.policeVerificationURL}" target="_blank" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1">
										<i class="fa fa-eye"></i>
									</a>`;
								}else{
									html+=
									`<a href="javascript:void(0);" target="_self" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1" onclick="viewResumeAndPhoto('${data.attachments.policeVerificationURL}','viewApplicantsAttachementModal')">
										<i class="fa fa-eye"></i>
									</a>`;
								}
							}
						html+=`</p>
					</div>
					<div class="form-holder">
						<label><b>Last Salary Slip:</b></label>
						<p>${checkValueValidation(data.attachments.previousSalarySlipName, "-")}`;
							if(data.attachments.previousSalarySlipURL != null && data.attachments.previousSalarySlipURL != undefined && data.attachments.previousSalarySlipURL != "" ){
								if(data.attachments.previousSalarySlipURL.split('.').pop() == "pdf"){
									html+=`<a href="${data.attachments.previousSalarySlipURL}" target="_blank" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1">
										<i class="fa fa-eye"></i>
									</a>`;
								}else{
									html+=
									`<a href="javascript:void(0);" target="_self" data-toggle="tooltip" title="View" class="btn btn-primary mt-1 ml-1" onclick="viewResumeAndPhoto('${data.attachments.previousSalarySlipURL}','viewApplicantsAttachementModal')">
										<i class="fa fa-eye"></i>
									</a>`;
								}
							}
						html+=`</p>
					</div>
				</div>
			</div>
		</div>`;
    return html;
}

/* ---------------------------------------------------------------------------
   Teacher languages + part-time availability (filters and list display).
   Shared by the all-applicants list (userApplication*) and the teacher list
   (teacherScreeningProfile*). Values match LANGUAGE_MASTER / the website form.
--------------------------------------------------------------------------- */
var SCREENING_LANGUAGE_OPTIONS = ["English", "Hindi", "Arabic", "Spanish", "French", "Portuguese", "Mandarin", "Urdu",
    "Bengali", "Tamil", "Telugu", "Marathi", "Gujarati", "Punjabi", "Malayalam", "Kannada", "German", "Italian",
    "Russian", "Japanese", "Korean", "Turkish", "Indonesian", "Malay", "Filipino", "Swahili", "Persian"];
var SCREENING_DAY_OPTIONS = [["MON", "Mon"], ["TUE", "Tue"], ["WED", "Wed"], ["THU", "Thu"], ["FRI", "Fri"], ["SAT", "Sat"], ["SUN", "Sun"]];

function screeningEscape(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function screeningTimeLabel(hhmm) {
    var parts = String(hhmm || "").split(":");
    var h = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return "";
    return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
}

function screeningTimeOptions() {
    var html = `<option value=""></option>`;
    for (var mins = 0; mins < 24 * 60; mins += 30) {
        var value = String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
        html += `<option value="${value}">${screeningTimeLabel(value)}</option>`;
    }
    return html;
}

function screeningViewerTimezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; }
}

/* nested=true wraps each field as col > .custom-field (teacher list markup). */
function screeningLanguageAvailabilityFilterHtml(nested) {
    function col(cls, inner) {
        return nested
            ? `<div class="${cls}"><div class="custom-field">${inner}</div></div>`
            : `<div class="${cls} custom-field">${inner}</div>`;
    }
    var colCls = "col-xl-3 col-lg-3 col-md-6 col-sm-6 col-12";
    return `<div class="row mt-3">
        ${col(colCls, `<select id="filterLanguages" multiple="" class="form-control">
                ${SCREENING_LANGUAGE_OPTIONS.map(l => `<option value="${l}">${l}</option>`).join("")}
            </select>
            <label>Languages</label>`)}
        ${col(colCls, `<select id="filterMinLevel" class="form-control">
                <option value=""></option>
                <option value="Basic">Basic or higher</option>
                <option value="Fluent">Fluent or higher</option>
                <option value="Native">Native</option>
            </select>
            <label>Language Level</label>`)}
        ${col(colCls, `<select id="filterAvailableDays" multiple="" class="form-control">
                ${SCREENING_DAY_OPTIONS.map(d => `<option value="${d[0]}">${d[1]}</option>`).join("")}
            </select>
            <label>Available On (Part-Time)</label>`)}
        <div class="${colCls}">
            <div class="d-flex gap-5">
                <div class="custom-field flex-fill"><select id="filterAvailableFrom" class="form-control">${screeningTimeOptions()}</select><label>Free From</label></div>
                <div class="custom-field flex-fill"><select id="filterAvailableTo" class="form-control">${screeningTimeOptions()}</select><label>Free To</label></div>
            </div>
            <small class="text-muted">Your time (${screeningEscape(screeningViewerTimezone())})</small>
        </div>
    </div>`;
}

function initScreeningLanguageAvailabilityFilters(formId) {
    var f = "#" + formId;
    $(`${f} #filterLanguages`).select2({ placeholder: "Select Languages", theme: "bootstrap4", allowClear: true, multiple: true });
    $(`${f} #filterMinLevel`).select2({ placeholder: "Any Level", theme: "bootstrap4", minimumResultsForSearch: Infinity, allowClear: true });
    $(`${f} #filterAvailableDays`).select2({ placeholder: "Any Day", theme: "bootstrap4", allowClear: true, multiple: true });
    $(`${f} #filterAvailableFrom`).select2({ placeholder: "From", theme: "bootstrap4", allowClear: true });
    $(`${f} #filterAvailableTo`).select2({ placeholder: "To", theme: "bootstrap4", allowClear: true });
}

function readScreeningLanguageAvailabilityFilters(formId) {
    var f = "#" + formId;
    var from = $(`${f} #filterAvailableFrom`).val() || "";
    var to = $(`${f} #filterAvailableTo`).val() || "";
    return {
        languages: $(`${f} #filterLanguages`).val() || [],
        minLevel: $(`${f} #filterMinLevel`).val() || "",
        availableDays: $(`${f} #filterAvailableDays`).val() || [],
        // Both ends needed; "To" must be after "From" (backend ignores it otherwise).
        availableFrom: from && to && to > from ? from : "",
        availableTo: from && to && to > from ? to : "",
        viewerTimezone: screeningViewerTimezone()
    };
}

function resetScreeningLanguageAvailabilityFilters(formId) {
    var f = "#" + formId;
    ["#filterLanguages", "#filterMinLevel", "#filterAvailableDays", "#filterAvailableFrom", "#filterAvailableTo"]
        .forEach(id => $(`${f} ${id}`).val(null).trigger("change"));
}

/* Part-Time days/time line + language badges for one applicant row. */
function renderScreeningLanguageAvailability(applicant) {
    var html = "";
    var a = applicant && applicant.availability;
    if (a && a.days) {
        var dayLabels = String(a.days).split(",").map(d => {
            var match = SCREENING_DAY_OPTIONS.find(x => x[0] === d);
            return match ? match[1] : d;
        }).join(", ");
        html += `<div class="mt-1 font-12"><i class="fa fa-clock-o"></i> ${screeningEscape(dayLabels)} · `
            + `${screeningEscape(screeningTimeLabel(a.startTime))}–${screeningEscape(screeningTimeLabel(a.endTime))} `
            + `<span class="text-muted">(${screeningEscape(a.timezone)})</span></div>`;
    }
    var langs = (applicant && applicant.speakingLanguages) || [];
    if (langs.length) {
        html += `<div class="mt-1">` + langs.map(l =>
            `<span class="badge badge-light border mr-1 mb-1 font-11" style="text-transform:none;letter-spacing:0;font-weight:500;">${screeningEscape(l.language)} (${screeningEscape(l.proficiency)})</span>`
        ).join("") + `</div>`;
    }
    return html;
}
