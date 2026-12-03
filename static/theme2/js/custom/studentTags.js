/*
 * Student tags on the profile (staff only: admins and the student's assigned teachers).
 *   5. Sport & Extra Curriculars - the activity table, weekly commitment and the stored Yes/No toggle
 *   6. Learning Diversity        - languages, preferred teaching language, English proficiency
 *   7. Learning Pace & Support   - pace, gifted, special educational needs
 * The server (ClientStudentTagController) checks every rule again; this file only helps fill the forms.
 * Each section keeps its own unsaved draft, so saving one section never drops edits in another.
 */
var STUDENT_TAGS_STATE = null;
var STUDENT_TAGS_CTX = { userId: null, moduleId: null, editable: false };
var STUDENT_TAG_SPORT_DRAFT = null;
var STUDENT_TAG_DIVERSITY_DRAFT = null;
var STUDENT_TAG_PACE_DRAFT = null;
var STUDENT_TAG_MAX_FILE_BYTES = 10 * 1024 * 1024;

var STUDENT_TAG_PACES = [["FAST", "Fast learner"], ["ON_TRACK", "On track"], ["SLOW", "Slow learner"]];
var STUDENT_TAG_PROFICIENCIES = [["BEGINNER", "Beginner"], ["INTERMEDIATE", "Intermediate"], ["ADVANCED", "Advanced"], ["NATIVE", "Native"]];

function stEsc(value) {
    return $("<div>").text(value == null ? "" : String(value)).html();
}

function stOpts(listKey) {
    return (STUDENT_TAGS_STATE && STUDENT_TAGS_STATE.options && STUDENT_TAGS_STATE.options[listKey]) || [];
}

function stOpt(listKey, id) {
    id = parseInt(id, 10);
    return stOpts(listKey).find(function (o) { return o.id === id; }) || null;
}

/** <option>s of a list: active values, plus the saved one if it has since been turned off. */
function stOptionTags(listKey, selectedId, placeholder) {
    var sel = selectedId == null || selectedId === "" ? null : parseInt(selectedId, 10);
    var html = `<option value="">${stEsc(placeholder || "Select")}</option>`;
    stOpts(listKey).forEach(function (o) {
        if (!o.active && o.id !== sel) {
            return;
        }
        html += `<option value="${o.id}" ${o.id === sel ? "selected" : ""}>${stEsc(o.label)}${o.active ? "" : " (no longer offered)"}</option>`;
    });
    return html;
}

function stHeader(step, icon, title) {
    return `<div class="col-12 mb-2">
            <h5 class="text-dark font-weight-semi-bold d-flex align-items-center">
                <span class="bg-light-primary border border-primary text-primary d-inline-flex justify-content-center align-items-center mr-1 rounded" style="width:20px;height:20px">
                    <i class="fa ${icon} font-12"></i>
                </span>
                <span>${step}. ${title}</span>
            </h5>
        </div>`;
}

function stTagChips(tags, emptyText) {
    if (!tags || !tags.length) {
        return emptyText ? `<span class="text-muted font-12">${stEsc(emptyText)}</span>` : "";
    }
    return tags.map(function (t) {
        return `<span class="badge badge-light border border-primary text-primary mr-1 mb-1 px-2 py-1">${stEsc(t)}</span>`;
    }).join("");
}

/** Sections 6 and 7 (filled by loadStudentTags). Section 5's activity part lives in #studentTagActivityMount. */
function studentTagSectionsShell() {
    return `<div class="card mt-3 mb-4 profile-section" id="learning_diversity_information">
            <div class="card-body"><div class="form-row">
                ${stHeader(6, "fa-language", "Learning Diversity")}
                <div class="col-12" id="studentTagDiversityMount"><div class="text-muted font-12">Loading…</div></div>
            </div></div>
        </div>
        <div class="card mt-3 mb-4 profile-section" id="learning_pace_support_information">
            <div class="card-body"><div class="form-row">
                ${stHeader(7, "fa-line-chart", "Learning Pace & Support")}
                <div class="col-12" id="studentTagPaceMount"><div class="text-muted font-12">Loading…</div></div>
            </div></div>
        </div>`;
}

function studentTagsSidebarItems() {
    function item(href, title) {
        return `<li class="bg-white border border-top-left-rounded">
                <a href="#${href}" class="d-flex align-items-center py-1 px-3 text-decoration-none bg-light-hover profile-selection-list-anchor">
                    <div class="text-dark font-weight-bold flex-grow-1 py-2">${title}</div>
                </a>
            </li>`;
    }
    return item("learning_diversity_information", "6. Learning Diversity")
        + item("learning_pace_support_information", "7. Learning Pace & Support");
}

/** Section completion as 0..1 for the sidebar circles, or null before the tags are loaded. */
function studentTagSectionPercent(section) {
    if (!STUDENT_TAGS_STATE || !STUDENT_TAGS_STATE[section]) {
        return null;
    }
    return (STUDENT_TAGS_STATE[section].percent || 0) / 100;
}

/** Whether section 5 counts in the overall profile % (unchanged rule: toggle Yes and at least one activity). */
function studentTagSportCountsForOverall() {
    if (!STUDENT_TAGS_STATE || !STUDENT_TAGS_STATE.sport) {
        return null;
    }
    return STUDENT_TAGS_STATE.sport.participates === "Y" && STUDENT_TAGS_STATE.sport.activities.length > 0;
}

async function studentTagCall(path, body) {
    var resp;
    try {
        resp = await callCommonAjax({
            method: "POST",
            url: APP_BASE_URL + SCHOOL_UUID + "/dashboard/student-tags/" + path,
            body: Object.assign({ studentUserId: parseInt(STUDENT_TAGS_CTX.userId, 10), moduleId: parseInt(STUDENT_TAGS_CTX.moduleId, 10) || null }, body || {}),
            global: true,
            showMessage: false
        });
    } catch (e) {
        var msg = e && e.xhr && e.xhr.responseJSON && e.xhr.responseJSON.message;
        showMessageTheme2(0, msg || "The student tags could not be saved. Please try again.", "", true);
        return null;
    }
    if (!resp || resp.status === "3") {
        if (resp) { redirectLoginPage(); }
        return null;
    }
    if (resp.status !== "1") {
        showMessageTheme2(0, resp.message || "The student tags could not be saved.", "", true);
        return null;
    }
    return resp.data;
}

async function loadStudentTags(userId, moduleId, editable) {
    STUDENT_TAGS_CTX = { userId: userId, moduleId: moduleId, editable: !!editable, inModal: $("#studentTagsModal .modal-body #studentTagActivityMount").length > 0 };
    var data = await studentTagCall("get", {});
    if (!data) {
        $("#studentTagActivityMount, #studentTagDiversityMount, #studentTagPaceMount")
            .html(`<div class="text-danger font-12">The student tags could not be loaded.</div>`);
        return;
    }
    STUDENT_TAGS_CTX.editable = !!data.canEdit;
    studentTagApply(data, ["sport", "diversity", "pace"]);
}

/** Takes the server's state and redraws the given sections from it (their drafts are reset). */
function studentTagApply(data, sections) {
    STUDENT_TAGS_STATE = data;
    if (sections.indexOf("sport") >= 0) {
        STUDENT_TAG_SPORT_DRAFT = {
            participates: data.sport.participates || "",
            weeklyCommitmentOptionId: data.sport.weeklyCommitmentOptionId,
            activities: data.sport.activities.map(function (a) { return Object.assign({}, a); }),
            dirty: false
        };
        renderStudentTagSport();
    }
    if (sections.indexOf("diversity") >= 0) {
        STUDENT_TAG_DIVERSITY_DRAFT = {
            languages: data.diversity.languages.map(function (l) { return { languageId: l.languageId, otherLanguage: l.otherLanguage, label: l.label }; }),
            preferred: data.diversity.preferredLanguageId ? "L" + data.diversity.preferredLanguageId
                : (data.diversity.preferredLanguageOther ? "O" + data.diversity.preferredLanguageOther : "EN"),
            englishProficiency: data.diversity.englishProficiency || ""
        };
        renderStudentTagDiversity();
    }
    if (sections.indexOf("pace") >= 0) {
        STUDENT_TAG_PACE_DRAFT = {
            learningPace: data.pace.learningPace || "ON_TRACK",
            gifted: data.pace.gifted || "N",
            specialNeeds: data.pace.specialNeeds || "N",
            senConditionOptionId: data.pace.senConditionOptionId,
            senConditionOther: data.pace.senConditionOther || "",
            accommodationOptionIds: (data.pace.accommodationOptionIds || []).slice(),
            senRemarks: data.pace.senRemarks || ""
        };
        renderStudentTagPace();
    }
    // The profile page's circles; the teacher's Student Tags modal has none.
    if (!STUDENT_TAGS_CTX.inModal && typeof calculateSectionPercentage === "function") {
        calculateSectionPercentage();
    }
}

// ------------------------------------------------------------------ teacher: Student Tags modal (Assigned Student page)

/**
 * Sections 5, 6 and 7 for one assigned student, in a modal, with the student's Special help status and buttons
 * (specialHelp.js handles those: its buttons look for the .sh-status cell in their own row). The server checks the
 * teacher is assigned to the student on every call.
 */
function openStudentTagsModal(button, moduleId) {
    var userId = $(button).closest("tr").find(".sh-status").attr("data-sh-user");
    // The same student can be listed more than once; the first row holds the live Special help state.
    var $status = $('.sh-status[data-sh-user="' + userId + '"]').not(".sh-dup").first();
    var name = $status.attr("data-sh-name") || "";
    if (!userId || userId === "0") {
        return;
    }
    if (!$("#studentTagsModal").length) {
        $("body").append(`<div class="modal fade" id="studentTagsModal" tabindex="-1" role="dialog" aria-labelledby="studentTagsModalTitle">
            <div class="modal-dialog modal-xl modal-dialog-scrollable" role="document"><div class="modal-content">
                <div class="modal-header"><h5 class="modal-title" id="studentTagsModalTitle"></h5>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>
                <div class="modal-body bg-light"></div>
                <div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-dismiss="modal">Close</button></div>
            </div></div></div>`);
        $("#studentTagsModal").on("hide.bs.modal", function (e) {
            if (e.target === this && STUDENT_TAG_SPORT_DRAFT && STUDENT_TAG_SPORT_DRAFT.dirty && !confirm("Sport & Extra Curriculars has unsaved changes. Close anyway?")) {
                e.preventDefault();
            }
        });
        // Empty it when closed: its ids (#participateActivities, #studentTagActivityMount, ...) are the profile page's too.
        $("#studentTagsModal").on("hidden.bs.modal", function (e) {
            if (e.target === this) {
                $(this).find(".modal-body").empty();
                STUDENT_TAGS_STATE = null;
            }
        });
        // Special help opens its own dialog on top of this one.
        // So do Special help and the system confirmation dialog (Mark verified).
        $(document).on("shown.bs.modal", "#shModal, #remarksresetDelete1", function () {
            if ($("#studentTagsModal").hasClass("show")) {
                $(this).css("z-index", 1070);
                $(".modal-backdrop").last().css("z-index", 1065);
            }
        }).on("hidden.bs.modal", "#shModal, #remarksresetDelete1", function () {
            if ($("#studentTagsModal").hasClass("show")) {
                $("body").addClass("modal-open");
            }
        });
    }
    var $modal = $("#studentTagsModal");
    $modal.find(".modal-title").text("Student Tags – " + name);
    var tabs = [
        ["#stPaneSpecialHelp", "fa-life-ring", "Special help"],
        ["#stPaneSport", "fa-futbol-o", "Sport & Extra Curriculars"],
        ["#learning_diversity_information", "fa-language", "Learning Diversity"],
        ["#learning_pace_support_information", "fa-line-chart", "Learning Pace & Support"],
    ];
    $modal.find(".modal-body").html(`<div class="row">
        <div class="col-md-3 mb-3">
            <div class="nav flex-column nav-pills bg-white rounded shadow-sm p-2" role="tablist" aria-orientation="vertical" id="studentTagsTabs">
                ${tabs.map(function (t, i) {
                    return `<a href="javascript:void(0)" class="nav-link font-weight-bold mb-1${i === 0 ? " active" : ""}" role="tab"
                        aria-selected="${i === 0}" data-st-pane="${t[0]}" onclick="studentTagsShowTab(this)"><i class="fa ${t[1]} mr-2"></i>${t[2]}</a>`;
                }).join("")}
            </div>
        </div>
        <div class="col-md-9" id="studentTagsPanes">
        <div class="card mb-3" id="stPaneSpecialHelp"><div class="card-body"><div class="form-row">
            ${stHeader("", "fa-life-ring", "Special help").replace("<span>. ", "<span>")}
            <div class="col-12"><table class="table table-borderless mb-0 font-14"><tbody><tr>
                <td class="sh-status align-middle pl-0" style="width:1%;white-space:nowrap" data-sh-user="${stEsc(userId)}" data-sh-name="${stEsc(name)}"
                    data-sh-state="${stEsc($status.attr("data-sh-state") || "N")}" data-sh-by="${stEsc($status.attr("data-sh-by") || "")}"
                    data-sh-allowed="${stEsc($status.attr("data-sh-allowed") || "true")}"></td>
                <td class="sh-action align-middle"></td>
            </tr></tbody></table></div>
        </div></div></div>
        <div class="card mb-3" id="stPaneSport"><div class="card-body"><div class="form-row">
            ${stHeader(5, "fa-futbol-o", "Sport & Extra Curriculars")}
            <div class="col-12">
                <div class="font-weight-semi-bold text-dark">Please click 'Yes' if the student participates in any sport or extracurricular activities.</div>
                <label class="switch mt-1">
                    <input class="switch-input participateActivities" id="participateActivities" type="checkbox" onclick="studentTagsToggleParticipation(this);" data-size="mini">
                    <span class="switch-label" data-on="Yes" data-off="No"></span>
                    <span class="switch-handle"></span>
                </label>
                <div id="studentTagActivityMount" class="mb-2"><div class="text-muted font-12">Loading activities…</div></div>
            </div>
        </div></div></div>
        ${studentTagSectionsShell().replace(/mt-3 mb-4/g, "mb-3")}
        </div></div>`);
    studentTagsShowTab($modal.find("#studentTagsTabs .nav-link").first());
    // Paint the Special help row the same way as the list (status badge + Enable / Settings / Turn off).
    if (typeof SpecialHelp !== "undefined") {
        SpecialHelp.renderAll();
    }
    $modal.modal("show");
    loadStudentTags(userId, moduleId, true);
}

/** Teacher's Student Tags modal: the left tabs show one section at a time (the others stay loaded, only hidden). */
function studentTagsShowTab(link) {
    var $link = $(link);
    var $tabs = $link.closest("#studentTagsTabs");
    $tabs.find(".nav-link").removeClass("active").attr("aria-selected", "false");
    $link.addClass("active").attr("aria-selected", "true");
    var $panes = $("#studentTagsPanes");
    $panes.children(".card").addClass("d-none");
    $panes.children($link.attr("data-st-pane")).removeClass("d-none");
    $panes.closest(".modal-body").scrollTop(0);
}

// ------------------------------------------------------------------ section 5: activities

function studentTagsToggleParticipation(input) {
    var d = STUDENT_TAG_SPORT_DRAFT;
    if (!d) {
        return;
    }
    if (!input.checked && d.activities.length) {
        var locked = d.activities.some(function (a) { return a.locked; });
        if (locked) {
            input.checked = true;
            showMessageTheme2(0, "This student has an activity from a verified Student Athlete request, so the answer stays Yes.", "", true);
            return;
        }
        if (!confirm("Answering No removes the " + d.activities.length + " activit" + (d.activities.length === 1 ? "y" : "ies") + " listed (after you save). Continue?")) {
            input.checked = true;
            return;
        }
        d.activities = [];
    }
    d.participates = input.checked ? "Y" : "N";
    if (input.checked && !d.activities.length) {
        d.activities.push(studentTagEmptyRow());
    }
    d.dirty = true;
    renderStudentTagSport();
}

function studentTagEmptyRow() {
    return { id: null, activityOptionId: null, activityOther: "", sportOptionId: null, disciplineText: "", levelOptionId: null, sinceYear: null, status: "UNVERIFIED", locked: false, certificate: null };
}

function studentTagIsAthlete(activityOptionId) {
    var o = stOpt("ACTIVITY", activityOptionId);
    return !!(o && o.code === "ATHLETE");
}

function renderStudentTagSport() {
    var d = STUDENT_TAG_SPORT_DRAFT;
    var s = STUDENT_TAGS_STATE.sport;
    var edit = STUDENT_TAGS_CTX.editable;
    $("#participateActivities").prop("checked", d.participates === "Y").prop("disabled", !edit);
    var html = "";
    if (d.participates === "Y") {
        html += `<div class="table-responsive mt-2">
            <table class="table table-bordered font-12 mb-2" id="studentTagActivityTable">
                <thead class="bg-primary text-white"><tr>
                    <th style="min-width:160px">Activity</th>
                    <th style="min-width:170px">Sport / discipline</th>
                    <th style="min-width:140px">Level</th>
                    <th style="width:90px">Since</th>
                    <th style="min-width:150px">Certificate</th>
                    <th style="min-width:120px">Status</th>
                    ${edit ? "<th></th>" : ""}
                </tr></thead><tbody>`;
        if (!d.activities.length) {
            html += `<tr><td colspan="7" class="text-muted">No activities yet.</td></tr>`;
        }
        d.activities.forEach(function (a, i) {
            html += studentTagActivityRow(a, i, edit);
        });
        html += `</tbody></table></div>`;
        if (edit) {
            html += `<a href="javascript:void(0)" class="btn btn-outline-primary btn-sm" onclick="studentTagAddActivity()"><i class="fa fa-plus"></i>&nbsp;Add activity</a>`;
        }
        html += `<div class="form-row mt-3">
                <div class="col-xl-4 col-lg-6 col-md-6 col-12">
                    <label class="font-weight-semi-bold text-dark mb-1">Weekly commitment</label>
                    <select class="form-control form-control-sm" ${edit ? "" : "disabled"} onchange="STUDENT_TAG_SPORT_DRAFT.weeklyCommitmentOptionId=this.value?parseInt(this.value,10):null;STUDENT_TAG_SPORT_DRAFT.dirty=true;">
                        ${stOptionTags("WEEKLY_COMMITMENT", d.weeklyCommitmentOptionId, "Select hours per week")}
                    </select>
                </div>
            </div>`;
    }
    html += `<div class="d-flex flex-wrap align-items-center mt-2">
            <div class="flex-grow-1">${s.tags && s.tags.length ? `<span class="font-12 text-muted mr-1">Tags</span>${stTagChips(s.tags)}` : ""}</div>
            ${edit ? `<a href="javascript:void(0)" class="btn btn-success btn-sm" onclick="saveStudentTagSport()">Save Sport &amp; Extra Curriculars</a>` : ""}
        </div>`;
    $("#studentTagActivityMount").html(html);
}

function studentTagActivityRow(a, i, edit) {
    var locked = !!a.locked;
    var canEditClaim = edit && !locked;
    var athlete = studentTagIsAthlete(a.activityOptionId);
    var activityOpt = stOpt("ACTIVITY", a.activityOptionId);
    var sportOpt = stOpt("SPORT", a.sportOptionId);
    var dis = canEditClaim ? "" : "disabled";

    var activityCell = `<select class="form-control form-control-sm" ${dis} onchange="studentTagRowSet(${i},'activityOptionId',this.value,true)">${stOptionTags("ACTIVITY", a.activityOptionId, "Select activity")}</select>`;
    if (activityOpt && activityOpt.other) {
        activityCell += `<input type="text" maxlength="200" class="form-control form-control-sm mt-1" placeholder="Describe the activity" ${dis} value="${stEsc(a.activityOther)}" oninput="studentTagRowSet(${i},'activityOther',this.value)">`;
    }
    var sportCell;
    if (athlete) {
        sportCell = `<select class="form-control form-control-sm" ${dis} onchange="studentTagRowSet(${i},'sportOptionId',this.value,true)">${stOptionTags("SPORT", a.sportOptionId, "Select sport")}</select>`;
        if (sportOpt && sportOpt.other) {
            sportCell += `<input type="text" maxlength="200" class="form-control form-control-sm mt-1" placeholder="Type the sport" ${dis} value="${stEsc(a.disciplineText)}" oninput="studentTagRowSet(${i},'disciplineText',this.value)">`;
        }
    } else {
        sportCell = `<input type="text" maxlength="200" class="form-control form-control-sm" placeholder="e.g. Piano, Boxing" ${dis} value="${stEsc(a.disciplineText)}" oninput="studentTagRowSet(${i},'disciplineText',this.value)">`;
    }
    var levelCell = `<select class="form-control form-control-sm" ${dis} onchange="studentTagRowSet(${i},'levelOptionId',this.value)">${stOptionTags("LEVEL", a.levelOptionId, "Select level")}</select>`;
    var sinceCell = `<input type="number" min="1950" max="${new Date().getFullYear()}" class="form-control form-control-sm" placeholder="Year" ${edit ? "" : "disabled"} value="${a.sinceYear || ""}" oninput="studentTagRowSet(${i},'sinceYear',this.value)">`;

    var certCell;
    if (a.certificate) {
        certCell = `<span class="badge badge-light border px-2 py-1 d-inline-flex align-items-center" style="max-width:180px">
                <a href="${stEsc(a.certificate.url)}" target="_blank" rel="noopener" class="text-truncate" title="${stEsc(a.certificate.name)}"><i class="fa fa-file-o mr-1"></i>${stEsc(a.certificate.name)}</a>
                ${edit ? `<a href="javascript:void(0)" class="text-danger ml-2" title="Remove" onclick="removeStudentTagDocument('CERTIFICATE', ${a.id})">&times;</a>` : ""}
            </span>`;
    } else if (edit && a.id) {
        certCell = `<label class="btn btn-outline-secondary btn-sm mb-0"><i class="fa fa-upload"></i>&nbsp;Upload
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" onchange="uploadStudentTagDocument(this, 'CERTIFICATE', ${a.id})"></label>`;
    } else if (edit) {
        certCell = `<span class="text-muted">Save the row first</span>`;
    } else {
        certCell = `<span class="text-muted">—</span>`;
    }

    var statusCell;
    if (a.status === "VERIFIED") {
        statusCell = `<span class="badge badge-success">Verified</span>${a.verifiedBy ? `<div class="text-muted mt-1">${stEsc(a.verifiedBy)}${a.verifiedAt ? ", " + stEsc(a.verifiedAt) : ""}</div>` : ""}`;
    } else {
        statusCell = `<span class="badge badge-warning">Unverified</span>`;
        if (edit && a.id) {
            statusCell += `<div><a href="javascript:void(0)" class="font-12" onclick="verifyStudentTagActivity(${a.id})">Mark verified</a></div>`;
        }
    }
    if (locked) {
        statusCell += `<div class="text-muted mt-1" title="From a verified Student Athlete request"><i class="fa fa-lock"></i> Locked</div>`;
    }
    var removeCell = edit ? `<td class="text-center">${locked ? "" : `<a href="javascript:void(0)" class="btn btn-danger btn-sm" title="Remove" onclick="studentTagRemoveActivity(${i})"><i class="fa fa-trash"></i></a>`}</td>` : "";
    return `<tr><td>${activityCell}</td><td>${sportCell}</td><td>${levelCell}</td><td>${sinceCell}</td><td>${certCell}</td><td>${statusCell}</td>${removeCell}</tr>`;
}

function studentTagRowSet(i, field, value, redraw) {
    var row = STUDENT_TAG_SPORT_DRAFT.activities[i];
    if (!row) {
        return;
    }
    if (field === "activityOptionId" || field === "sportOptionId" || field === "levelOptionId" || field === "sinceYear") {
        value = value === "" ? null : parseInt(value, 10);
    }
    row[field] = value;
    if (field === "activityOptionId" && !studentTagIsAthlete(value)) {
        row.sportOptionId = null;
    }
    STUDENT_TAG_SPORT_DRAFT.dirty = true;
    if (redraw) {
        renderStudentTagSport();
    }
}

function studentTagAddActivity() {
    STUDENT_TAG_SPORT_DRAFT.activities.push(studentTagEmptyRow());
    STUDENT_TAG_SPORT_DRAFT.dirty = true;
    renderStudentTagSport();
}

function studentTagRemoveActivity(i) {
    var row = STUDENT_TAG_SPORT_DRAFT.activities[i];
    if (row && row.id && !confirm("Remove this activity (and its certificate) when you save?")) {
        return;
    }
    STUDENT_TAG_SPORT_DRAFT.activities.splice(i, 1);
    STUDENT_TAG_SPORT_DRAFT.dirty = true;
    renderStudentTagSport();
}

/** Browser-side checks only; the server checks the same and more. */
function studentTagSportProblem(d) {
    if (d.participates !== "Y" && d.participates !== "N") {
        return "Please answer whether the student participates in any sport or extracurricular activities.";
    }
    for (var i = 0; i < d.activities.length; i++) {
        var a = d.activities[i];
        var n = "Row " + (i + 1) + ": ";
        if (!a.activityOptionId) { return n + "choose the activity."; }
        var act = stOpt("ACTIVITY", a.activityOptionId);
        if (act && act.other && !$.trim(a.activityOther || "")) { return n + "describe the activity."; }
        if (studentTagIsAthlete(a.activityOptionId)) {
            if (!a.sportOptionId) { return n + "choose the sport."; }
            var sp = stOpt("SPORT", a.sportOptionId);
            if (sp && sp.other && !$.trim(a.disciplineText || "")) { return n + "type the sport."; }
        }
        if (!a.levelOptionId && !(a.id && a.source === "LEGACY")) { return n + "choose the level."; }
        var y = a.sinceYear;
        if (y && (y < 1950 || y > new Date().getFullYear())) { return n + "since must be a year between 1950 and " + new Date().getFullYear() + "."; }
    }
    return null;
}

async function saveStudentTagSport() {
    var d = STUDENT_TAG_SPORT_DRAFT;
    var problem = studentTagSportProblem(d);
    if (problem) {
        showMessageTheme2(0, problem, "", true);
        return;
    }
    var body = {
        participates: d.participates,
        weeklyCommitmentOptionId: d.participates === "Y" ? d.weeklyCommitmentOptionId : null,
        activities: d.participates === "Y" ? d.activities.map(function (a) {
            return {
                id: a.id || null,
                activityOptionId: a.activityOptionId,
                activityOther: a.activityOther || null,
                sportOptionId: a.sportOptionId || null,
                disciplineText: a.disciplineText || null,
                levelOptionId: a.levelOptionId || null,
                sinceYear: a.sinceYear || null
            };
        }) : []
    };
    var data = await studentTagCall("save-sport", body);
    if (data) {
        studentTagApply(data, ["sport"]);
        showMessageTheme2(1, "Sport & Extra Curriculars saved.", "", true);
    }
}

function studentTagSportUnsaved() {
    if (STUDENT_TAG_SPORT_DRAFT && STUDENT_TAG_SPORT_DRAFT.dirty) {
        showMessageTheme2(0, "Save Sport & Extra Curriculars first, then try again.", "", true);
        return true;
    }
    return false;
}

function verifyStudentTagActivity(activityId) {
    if (studentTagSportUnsaved()) {
        return;
    }
    var activityIdNum = parseInt(activityId, 10);
    if (!(activityIdNum > 0)) {
        return;
    }
    showWarningMessageShow("Are you sure you want to mark this activity as verified? The student will no longer be able to change it.",
        "studentTagVerifyConfirmed(" + activityIdNum + ")");
}

async function studentTagVerifyConfirmed(activityId) {
    var data = await studentTagCall("verify-activity", { activityId: activityId });
    if (data) {
        studentTagApply(data, ["sport"]);
    }
}

// ------------------------------------------------------------------ documents

function uploadStudentTagDocument(input, kind, activityId) {
    var file = input.files && input.files[0];
    input.value = "";
    if (!file) {
        return;
    }
    if (kind === "CERTIFICATE" && studentTagSportUnsaved()) {
        return;
    }
    var ext = (file.name.split(".").pop() || "").toLowerCase();
    if (["pdf", "jpg", "jpeg", "png"].indexOf(ext) < 0) {
        showMessageTheme2(0, "Only PDF, JPG and PNG files can be uploaded.", "", true);
        return;
    }
    if (file.size > STUDENT_TAG_MAX_FILE_BYTES) {
        showMessageTheme2(0, "The file is larger than 10 MB.", "", true);
        return;
    }
    var reader = new FileReader();
    reader.onload = async function () {
        var data = await studentTagCall("upload-document", { kind: kind, activityId: activityId || null, fileName: file.name, fileData: reader.result });
        if (data) {
            studentTagApply(data, [kind === "CERTIFICATE" ? "sport" : "pace"]);
            showMessageTheme2(1, "File uploaded.", "", true);
        }
    };
    reader.readAsDataURL(file);
}

async function removeStudentTagDocument(kind, activityId) {
    if (kind === "CERTIFICATE" && studentTagSportUnsaved()) {
        return;
    }
    if (!confirm("Remove this file?")) {
        return;
    }
    var data = await studentTagCall("remove-document", { kind: kind, activityId: activityId || null });
    if (data) {
        studentTagApply(data, [kind === "CERTIFICATE" ? "sport" : "pace"]);
    }
}

// ------------------------------------------------------------------ section 6: learning diversity

function studentTagDiversityTag(count) {
    return count <= 0 ? null : (count === 1 ? "Bilingual" : "Multilingual");
}

function renderStudentTagDiversity() {
    var d = STUDENT_TAG_DIVERSITY_DRAFT;
    var edit = STUDENT_TAGS_CTX.editable;
    var dis = edit ? "" : "disabled";
    var chosen = {};
    d.languages.forEach(function (l) { if (l.languageId) { chosen[l.languageId] = true; } });
    var langOptions = `<option value="">Select a language</option>`;
    (STUDENT_TAGS_STATE.languages || []).forEach(function (l) {
        if (!chosen[l.id]) {
            langOptions += `<option value="${l.id}">${stEsc(l.name)}</option>`;
        }
    });
    langOptions += `<option value="OTHER">Other…</option>`;

    var chips = d.languages.map(function (l, i) {
        return `<span class="badge badge-primary mr-1 mb-1 px-2 py-2 font-12">${stEsc(l.label)}${edit ? ` <a href="javascript:void(0)" class="text-white ml-1" title="Remove" onclick="removeStudentTagLanguage(${i})">&times;</a>` : ""}</span>`;
    }).join("");

    var preferred = `<option value="EN" ${d.preferred === "EN" ? "selected" : ""}>English</option>`;
    d.languages.forEach(function (l) {
        var key = l.languageId ? "L" + l.languageId : "O" + l.otherLanguage;
        preferred += `<option value="${stEsc(key)}" ${d.preferred === key ? "selected" : ""}>${stEsc(l.label)}</option>`;
    });
    var tag = studentTagDiversityTag(d.languages.length);
    var prof = STUDENT_TAG_PROFICIENCIES.map(function (p) {
        var on = d.englishProficiency === p[0];
        return `<button type="button" class="btn btn-sm ${on ? "btn-primary" : "btn-outline-secondary"} mr-1 mb-1" ${dis} onclick="STUDENT_TAG_DIVERSITY_DRAFT.englishProficiency=(STUDENT_TAG_DIVERSITY_DRAFT.englishProficiency==='${p[0]}'?'':'${p[0]}');renderStudentTagDiversity();">${p[1]}</button>`;
    }).join("");

    var html = `<div class="mb-2">Languages the student speaks other than English <span class="text-muted font-12">at home or at school · leave empty if none</span></div>
        <div class="form-row">
            <div class="col-xl-6 col-lg-12 col-12 mb-3">
                <label class="font-weight-semi-bold text-dark mb-1">Languages spoken</label>
                ${edit ? `<div class="d-flex">
                    <select class="form-control form-control-sm mr-2" id="studentTagLanguageSelect" onchange="$('#studentTagLanguageOtherWrap').toggle(this.value==='OTHER')">${langOptions}</select>
                    <a href="javascript:void(0)" class="btn btn-primary btn-sm" onclick="addStudentTagLanguage()">Add</a>
                </div>
                <div id="studentTagLanguageOtherWrap" style="display:none" class="mt-1">
                    <input type="text" maxlength="100" class="form-control form-control-sm" id="studentTagLanguageOther" placeholder="Type the language">
                </div>` : ""}
                <div class="mt-2">${chips || `<span class="text-muted font-12">None</span>`}</div>
            </div>
            <div class="col-xl-6 col-lg-12 col-12 mb-3">
                <label class="font-weight-semi-bold text-dark mb-1">Tag <span class="text-muted font-12 font-weight-normal">set automatically</span></label>
                <div class="mb-2">${tag ? stTagChips([tag]) : `<span class="text-muted font-12">No tag</span>`}</div>
                <label class="font-weight-semi-bold text-dark mb-1">Preferred teaching language</label>
                <select class="form-control form-control-sm" ${dis} onchange="STUDENT_TAG_DIVERSITY_DRAFT.preferred=this.value">${preferred}</select>
                <div class="text-muted font-12 mt-1">Used when matching a teacher who speaks the same language.</div>
            </div>
            <div class="col-12 mb-2">
                <label class="font-weight-semi-bold text-dark mb-1 d-block">English proficiency <span class="text-muted font-12 font-weight-normal">as assessed at admission</span></label>
                ${prof}
            </div>
        </div>
        ${edit ? `<div class="text-right"><a href="javascript:void(0)" class="btn btn-success btn-sm" onclick="saveStudentTagDiversity()">Save Learning Diversity</a></div>` : ""}`;
    $("#studentTagDiversityMount").html(html);
}

function addStudentTagLanguage() {
    var d = STUDENT_TAG_DIVERSITY_DRAFT;
    var v = $("#studentTagLanguageSelect").val();
    if (!v) {
        return;
    }
    if (v === "OTHER") {
        var text = $.trim($("#studentTagLanguageOther").val() || "").replace(/\s+/g, " ");
        if (!text) {
            showMessageTheme2(0, "Type the language name.", "", true);
            return;
        }
        if (text.toLowerCase() === "english") {
            showMessageTheme2(0, "List only the languages other than English.", "", true);
            return;
        }
        var known = (STUDENT_TAGS_STATE.languages || []).find(function (l) { return l.name.toLowerCase() === text.toLowerCase(); });
        if (known) {
            v = String(known.id);
        } else {
            if (d.languages.some(function (l) { return !l.languageId && (l.otherLanguage || "").toLowerCase() === text.toLowerCase(); })) {
                return;
            }
            d.languages.push({ languageId: null, otherLanguage: text, label: text });
            renderStudentTagDiversity();
            return;
        }
    }
    var id = parseInt(v, 10);
    if (d.languages.some(function (l) { return l.languageId === id; })) {
        return;
    }
    var lang = (STUDENT_TAGS_STATE.languages || []).find(function (l) { return l.id === id; });
    d.languages.push({ languageId: id, otherLanguage: null, label: lang ? lang.name : "" });
    renderStudentTagDiversity();
}

function removeStudentTagLanguage(i) {
    var d = STUDENT_TAG_DIVERSITY_DRAFT;
    var l = d.languages[i];
    if (!l) {
        return;
    }
    var key = l.languageId ? "L" + l.languageId : "O" + l.otherLanguage;
    if (d.preferred === key) {
        d.preferred = "EN";
    }
    d.languages.splice(i, 1);
    renderStudentTagDiversity();
}

async function saveStudentTagDiversity() {
    var d = STUDENT_TAG_DIVERSITY_DRAFT;
    var preferredId = null;
    var preferredOther = null;
    if (d.preferred && d.preferred.indexOf("L") === 0) {
        preferredId = parseInt(d.preferred.substring(1), 10);
    } else if (d.preferred && d.preferred.indexOf("O") === 0) {
        preferredOther = d.preferred.substring(1);
    }
    var data = await studentTagCall("save-learning-diversity", {
        languages: d.languages.map(function (l) { return { languageId: l.languageId || null, otherLanguage: l.languageId ? null : l.otherLanguage }; }),
        preferredLanguageId: preferredId,
        preferredLanguageOther: preferredOther,
        englishProficiency: d.englishProficiency || null
    });
    if (data) {
        studentTagApply(data, ["diversity"]);
        showMessageTheme2(1, "Learning Diversity saved.", "", true);
    }
}

// ------------------------------------------------------------------ section 7: learning pace & support

function stYesNoSwitch(id, value, onchange, edit) {
    return `<label class="switch mb-0">
            <input class="switch-input" id="${id}" type="checkbox" ${value === "Y" ? "checked" : ""} ${edit ? `onchange="${onchange}"` : "disabled"} data-size="mini">
            <span class="switch-label" data-on="Yes" data-off="No"></span>
            <span class="switch-handle"></span>
        </label>`;
}

function renderStudentTagPace() {
    var d = STUDENT_TAG_PACE_DRAFT;
    var p = STUDENT_TAGS_STATE.pace;
    var edit = STUDENT_TAGS_CTX.editable;
    var dis = edit ? "" : "disabled";
    var pace = STUDENT_TAG_PACES.map(function (x) {
        var on = d.learningPace === x[0];
        return `<button type="button" class="btn btn-sm ${on ? "btn-primary" : "btn-outline-secondary"} mr-1 mb-1" ${dis} onclick="STUDENT_TAG_PACE_DRAFT.learningPace='${x[0]}';renderStudentTagPace();">${x[1]}</button>`;
    }).join("");

    var sen = "";
    if (d.specialNeeds === "Y") {
        var cond = stOpt("SEN_CONDITION", d.senConditionOptionId);
        var accommodations = stOpts("ACCOMMODATION").filter(function (o) {
            return o.active || d.accommodationOptionIds.indexOf(o.id) >= 0;
        }).map(function (o) {
            var checked = d.accommodationOptionIds.indexOf(o.id) >= 0;
            return `<div class="custom-checkbox custom-control mb-1">
                    <input type="checkbox" class="custom-control-input" id="stAcc${o.id}" ${checked ? "checked" : ""} ${dis} onchange="studentTagToggleAccommodation(${o.id}, this.checked)">
                    <label class="custom-control-label cursor" for="stAcc${o.id}">${stEsc(o.label)}</label>
                </div>`;
        }).join("");
        var doc;
        if (p.document) {
            doc = `<span class="badge badge-light border px-2 py-1"><a href="${stEsc(p.document.url)}" target="_blank" rel="noopener"><i class="fa fa-file-o mr-1"></i>${stEsc(p.document.name)}</a>
                ${edit ? `<a href="javascript:void(0)" class="text-danger ml-2" title="Remove" onclick="removeStudentTagDocument('SEN_DOCUMENT', null)">&times;</a>` : ""}</span>`;
        } else if (edit && p.specialNeeds === "Y") {
            doc = `<label class="btn btn-outline-secondary btn-sm mb-0"><i class="fa fa-upload"></i>&nbsp;Upload
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" onchange="uploadStudentTagDocument(this, 'SEN_DOCUMENT', null)"></label>
                    <span class="text-muted font-12 ml-1">PDF, JPG or PNG, up to 10 MB</span>`;
        } else if (edit) {
            doc = `<span class="text-muted font-12">Save first, then upload the document.</span>`;
        } else {
            doc = `<span class="text-muted font-12">None</span>`;
        }
        sen = `<div class="border rounded p-3 mt-2 bg-light">
                <div class="form-row">
                    <div class="col-xl-6 col-12 mb-3">
                        <label class="font-weight-semi-bold text-dark mb-1">Condition <span class="text-danger">*</span></label>
                        <select class="form-control form-control-sm" ${dis} onchange="STUDENT_TAG_PACE_DRAFT.senConditionOptionId=this.value?parseInt(this.value,10):null;renderStudentTagPace();">
                            ${stOptionTags("SEN_CONDITION", d.senConditionOptionId, "Select condition")}
                        </select>
                        ${cond && cond.other ? `<input type="text" maxlength="200" class="form-control form-control-sm mt-1" placeholder="Describe the condition" ${dis} value="${stEsc(d.senConditionOther)}" oninput="STUDENT_TAG_PACE_DRAFT.senConditionOther=this.value">` : ""}
                    </div>
                    <div class="col-xl-6 col-12 mb-3">
                        <label class="font-weight-semi-bold text-dark mb-1 d-block">Supporting document</label>
                        ${doc}
                    </div>
                    <div class="col-xl-6 col-12 mb-3">
                        <label class="font-weight-semi-bold text-dark mb-1">Accommodations</label>
                        ${accommodations || `<div class="text-muted font-12">None offered</div>`}
                    </div>
                    <div class="col-xl-6 col-12 mb-3">
                        <label class="font-weight-semi-bold text-dark mb-1">Remarks if any</label>
                        <textarea class="form-control form-control-sm" rows="3" maxlength="2000" ${dis} oninput="STUDENT_TAG_PACE_DRAFT.senRemarks=this.value">${stEsc(d.senRemarks)}</textarea>
                    </div>
                </div>
            </div>`;
    }

    var html = `<div class="form-row">
            <div class="col-12 mb-3">
                <label class="font-weight-semi-bold text-dark mb-1 d-block">Learning pace <span class="text-danger">*</span></label>
                ${pace}
            </div>
            <div class="col-xl-4 col-md-6 col-12 mb-3">
                <label class="font-weight-semi-bold text-dark mb-1 d-block">Gifted learner</label>
                ${stYesNoSwitch("stGifted", d.gifted, "STUDENT_TAG_PACE_DRAFT.gifted=this.checked?'Y':'N'", edit)}
            </div>
            <div class="col-xl-4 col-md-6 col-12 mb-3">
                <label class="font-weight-semi-bold text-dark mb-1 d-block">Special educational needs</label>
                ${stYesNoSwitch("stSen", d.specialNeeds, "STUDENT_TAG_PACE_DRAFT.specialNeeds=this.checked?'Y':'N';renderStudentTagPace();", edit)}
            </div>
            <div class="col-12">${sen}</div>
        </div>
        <div class="d-flex flex-wrap align-items-center mt-2">
            <div class="flex-grow-1">${p.tags && p.tags.length ? `<span class="font-12 text-muted mr-1">Tags</span>${stTagChips(p.tags)}` : ""}</div>
            ${edit ? `<a href="javascript:void(0)" class="btn btn-success btn-sm" onclick="saveStudentTagPace()">Save Learning Pace &amp; Support</a>` : ""}
        </div>`;
    $("#studentTagPaceMount").html(html);
}

function studentTagToggleAccommodation(id, on) {
    var list = STUDENT_TAG_PACE_DRAFT.accommodationOptionIds;
    var at = list.indexOf(id);
    if (on && at < 0) { list.push(id); }
    if (!on && at >= 0) { list.splice(at, 1); }
}

async function saveStudentTagPace() {
    var d = STUDENT_TAG_PACE_DRAFT;
    var cond = stOpt("SEN_CONDITION", d.senConditionOptionId);
    if (d.specialNeeds === "Y" && !d.senConditionOptionId) {
        showMessageTheme2(0, "Choose the condition.", "", true);
        return;
    }
    if (d.specialNeeds === "Y" && cond && cond.other && !$.trim(d.senConditionOther || "")) {
        showMessageTheme2(0, "Describe the condition.", "", true);
        return;
    }
    var p = STUDENT_TAGS_STATE.pace;
    if (d.specialNeeds !== "Y" && p.specialNeeds === "Y" && (p.senConditionOptionId || p.document)
            && !confirm("Answering No clears the condition, accommodations, remarks and supporting document. Continue?")) {
        return;
    }
    var sen = d.specialNeeds === "Y";
    var data = await studentTagCall("save-learning-pace", {
        learningPace: d.learningPace,
        gifted: d.gifted,
        specialNeeds: d.specialNeeds,
        senConditionOptionId: sen ? d.senConditionOptionId : null,
        senConditionOther: sen && cond && cond.other ? d.senConditionOther : null,
        accommodationOptionIds: sen ? d.accommodationOptionIds : [],
        senRemarks: sen ? d.senRemarks : null
    });
    if (data) {
        studentTagApply(data, ["pace"]);
        showMessageTheme2(1, "Learning Pace & Support saved.", "", true);
    }
}

// ------------------------------------------------------------------ admin: the dropdown lists

var STUDENT_TAG_ADMIN = { moduleId: null, list: "ACTIVITY", data: null, canEdit: false };
var STUDENT_TAG_ADMIN_LISTS = [
    ["ACTIVITY", "Activities"], ["SPORT", "Sports"], ["LEVEL", "Levels"], ["WEEKLY_COMMITMENT", "Weekly commitment"],
    ["SEN_CONDITION", "SEN conditions"], ["ACCOMMODATION", "Accommodations"], ["LANGUAGE", "Languages"]
];

async function studentTagAdminCall(path, body) {
    try {
        var resp = await callCommonAjax({
            method: "POST",
            url: APP_BASE_URL + SCHOOL_UUID + "/dashboard/student-tags/" + path + "?moduleId=" + encodeURIComponent(STUDENT_TAG_ADMIN.moduleId || ""),
            body: body || {},
            global: true,
            showMessage: false
        });
        if (resp && resp.status === "3") { redirectLoginPage(); return null; }
        if (!resp || resp.status !== "1") {
            showMessageTheme2(0, (resp && resp.message) || "The lists could not be saved.", "", true);
            return null;
        }
        return resp.data;
    } catch (e) {
        var msg = e && e.xhr && e.xhr.responseJSON && e.xhr.responseJSON.message;
        showMessageTheme2(0, msg || "The lists could not be loaded.", "", true);
        return null;
    }
}

async function openStudentTagOptions(moduleId) {
    STUDENT_TAG_ADMIN.moduleId = moduleId;
    if (!$("#studentTagOptionsModal").length) {
        $("body").append(`<div class="modal fade" id="studentTagOptionsModal" tabindex="-1" role="dialog" aria-hidden="true">
            <div class="modal-dialog modal-lg" role="document"><div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Student Tag Lists</h5>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>
                </div>
                <div class="modal-body" id="studentTagOptionsBody"><div class="text-muted">Loading…</div></div>
            </div></div>
        </div>`);
    }
    $("#studentTagOptionsModal").modal("show");
    var data = await studentTagAdminCall("options/list", {});
    if (data) {
        STUDENT_TAG_ADMIN.data = data;
        STUDENT_TAG_ADMIN.canEdit = !!data.canEdit;
        renderStudentTagOptions();
    }
}

function renderStudentTagOptions() {
    var a = STUDENT_TAG_ADMIN;
    var isLanguage = a.list === "LANGUAGE";
    var rows = isLanguage ? a.data.languages : a.data.options.filter(function (o) { return o.listKey === a.list; });
    var dis = a.canEdit ? "" : "disabled";
    var tabs = STUDENT_TAG_ADMIN_LISTS.map(function (l) {
        return `<li class="nav-item"><a href="javascript:void(0)" class="nav-link ${l[0] === a.list ? "active" : ""}" onclick="STUDENT_TAG_ADMIN.list='${l[0]}';renderStudentTagOptions();">${l[1]}</a></li>`;
    }).join("");
    var body = rows.map(function (o) {
        var name = isLanguage ? o.name : o.label;
        var note = isLanguage ? (o.name === "English" ? "Used by the tag rules" : "")
            : (o.other ? "Asks for free text" : (o.listKey === "ACTIVITY" && o.code === "ATHLETE" ? "Needs a sport" : ""));
        return `<tr data-id="${o.id}">
                <td><input type="text" class="form-control form-control-sm st-name" maxlength="${isLanguage ? 100 : 120}" value="${stEsc(name)}" ${dis}>
                    ${note ? `<div class="text-muted font-12 mt-1">${stEsc(note)}</div>` : ""}</td>
                ${isLanguage ? `<td style="width:90px"><input type="text" class="form-control form-control-sm st-iso" maxlength="10" value="${stEsc(o.isoCode || "")}" ${dis}></td>` : ""}
                <td style="width:90px"><input type="number" class="form-control form-control-sm st-order" value="${o.displayOrder == null ? "" : o.displayOrder}" ${dis}></td>
                <td style="width:110px"><select class="form-control form-control-sm st-active" ${dis}><option value="Y" ${o.active ? "selected" : ""}>Active</option><option value="N" ${o.active ? "" : "selected"}>Off</option></select></td>
                <td style="width:80px">${a.canEdit ? `<a href="javascript:void(0)" class="btn btn-success btn-sm" onclick="saveStudentTagOptionRow(this)">Save</a>` : ""}</td>
            </tr>`;
    }).join("");
    var add = a.canEdit ? `<div class="form-row align-items-end mt-3">
            <div class="col-md-5 col-12"><label class="mb-1 font-weight-semi-bold">Add a value</label>
                <input type="text" class="form-control form-control-sm" id="studentTagNewName" maxlength="${isLanguage ? 100 : 120}" placeholder="Name"></div>
            ${isLanguage ? `<div class="col-md-2 col-6"><input type="text" class="form-control form-control-sm" id="studentTagNewIso" maxlength="10" placeholder="ISO code"></div>`
                : `<div class="col-md-4 col-12"><div class="custom-checkbox custom-control"><input type="checkbox" class="custom-control-input" id="studentTagNewOther"><label class="custom-control-label" for="studentTagNewOther">Asks for free text (like "Other")</label></div></div>`}
            <div class="col-md-2 col-6"><a href="javascript:void(0)" class="btn btn-primary btn-sm" onclick="addStudentTagOption()">Add</a></div>
        </div>` : `<div class="text-muted font-12 mt-2">You can view these lists; changing them needs the update right on Manage Users.</div>`;
    $("#studentTagOptionsBody").html(`<ul class="nav nav-tabs mb-3">${tabs}</ul>
        <div class="text-muted font-12 mb-2">Values are never deleted: turn one off to hide it from the dropdowns. Students who already have it keep it.</div>
        <div class="table-responsive"><table class="table table-bordered font-12 mb-0">
            <thead class="bg-light"><tr><th>Name</th>${isLanguage ? "<th>ISO</th>" : ""}<th>Order</th><th>Status</th><th></th></tr></thead>
            <tbody>${body || `<tr><td colspan="5" class="text-muted">No values yet.</td></tr>`}</tbody>
        </table></div>${add}`);
}

async function saveStudentTagOptionRow(button) {
    var tr = $(button).closest("tr");
    var id = parseInt(tr.attr("data-id"), 10);
    var order = tr.find(".st-order").val();
    var isLanguage = STUDENT_TAG_ADMIN.list === "LANGUAGE";
    var body = isLanguage
        ? { id: id, name: tr.find(".st-name").val(), isoCode: tr.find(".st-iso").val(), displayOrder: order === "" ? null : parseInt(order, 10), active: tr.find(".st-active").val() }
        : { id: id, label: tr.find(".st-name").val(), displayOrder: order === "" ? null : parseInt(order, 10), active: tr.find(".st-active").val() };
    var data = await studentTagAdminCall(isLanguage ? "languages/save" : "options/save", body);
    if (data) {
        STUDENT_TAG_ADMIN.data[isLanguage ? "languages" : "options"] = data;
        renderStudentTagOptions();
        showMessageTheme2(1, "Saved.", "", true);
    }
}

async function addStudentTagOption() {
    var name = $.trim($("#studentTagNewName").val() || "");
    if (!name) {
        showMessageTheme2(0, "Type the name of the value.", "", true);
        return;
    }
    var isLanguage = STUDENT_TAG_ADMIN.list === "LANGUAGE";
    var body = isLanguage
        ? { id: null, name: name, isoCode: $("#studentTagNewIso").val() || null, active: "Y" }
        : { id: null, listKey: STUDENT_TAG_ADMIN.list, label: name, isOther: $("#studentTagNewOther").prop("checked") ? "Y" : "N", active: "Y" };
    var data = await studentTagAdminCall(isLanguage ? "languages/save" : "options/save", body);
    if (data) {
        STUDENT_TAG_ADMIN.data[isLanguage ? "languages" : "options"] = data;
        renderStudentTagOptions();
        showMessageTheme2(1, "Added.", "", true);
    }
}
