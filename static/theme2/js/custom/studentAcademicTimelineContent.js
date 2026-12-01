var SAT_PHASE_COLORS = { LEAD: "#7c3aed", ENROLLMENT: "#d97706", ACADEMIC: "#2563eb", GRADUATION: "#16a34a", WITHDRAWN: "#dc2626" };
var SAT_CHANNELS = [
    { key: "CALL", label: "Calls", icon: "fa-phone", color: "#0284c7", on: true },
    { key: "WHATSAPP", label: "WhatsApp & SMS", icon: "fa-whatsapp", color: "#16a34a", on: true, includes: ["SMS"] },
    { key: "EMAIL", label: "Email", icon: "fa-envelope", color: "#4f46e5", on: true },
    { key: "DEMO", label: "Demos", icon: "fa-video-camera", color: "#db2777", on: true },
    { key: "PAYMENT", label: "Payments", icon: "fa-credit-card", color: "#b45309", on: true },
    { key: "NOTICE", label: "Notices", icon: "fa-bullhorn", color: "#7c3aed", on: true },
    { key: "ACADEMIC", label: "Academic", icon: "fa-graduation-cap", color: "#2563eb", on: true, includes: ["DOCUMENT"] },
    { key: "LEAD", label: "Lead updates", icon: "fa-flag", color: "#9333ea", on: true },
    { key: "CHAT", label: "Chats & notes", icon: "fa-comments", color: "#0d9488", on: true },
    { key: "CLASS", label: "Classes", icon: "fa-calendar-check-o", color: "#0891b2", on: false },
    { key: "REQUEST", label: "Requests", icon: "fa-inbox", color: "#c026d3", on: true },
    { key: "LMS", label: "LMS activity", icon: "fa-tasks", color: "#7c2d12", on: false },
    { key: "ACCOUNT", label: "Logins & account", icon: "fa-user-circle", color: "#475569", on: false },
    { key: "PUSH", label: "Push", icon: "fa-bell", color: "#64748b", on: false }
];
var SAT_PROBLEM_COLOR = "#dc2626";
var SAT_MILESTONE_ICONS = {
    leadCreated: "fa-user-plus", counselorAssigned: "fa-user", firstContact: "fa-handshake-o", demoBooked: "fa-calendar",
    demoCompleted: "fa-video-camera", positive: "fa-thumbs-up", converted: "fa-check-circle", enrolled: "fa-pencil-square-o",
    onboarding: "fa-list-ul", training: "fa-laptop", term: "fa-book", marks: "fa-star", completed: "fa-trophy",
    withdrawn: "fa-times-circle"
};
var SAT_TRACK = { pad: 80, spacing: 112, rowHeight: 196, top: 78 };
// Certificates render as a full A4-width page; the preview frame is scaled down from this width.
var SAT_DOC_PAGE_WIDTH = 1000;
var satJourneyState = { pageData: {}, filters: {}, sequence: [], resizeTimer: null, documents: [] };

var SAT_LOAD_TIMEOUT_MS = 45000;
var SAT_DRAW_SPEED = 1.5; // px per ms of the filling line

async function renderStudentAcademicTimelinePage(pageData){
    await ensureStudentAcademicTimelineStyles();
    satMount(satSkeletonHtml());
    satRenderSkeletonTrack();
    var resolvedData = await studentAcademicTimelineResolvePageData(pageData);
    satJourneyState = { pageData: resolvedData || {}, pageSource: pageData || {}, filters: {}, sequence: [], resizeTimer: null, documents: [] };
    satDetailCache = {};
    SAT_CHANNELS.forEach(function(channel){ satJourneyState.filters[channel.key] = channel.on; });
    satJourneyState.filters.PROBLEMS = false;
    satMount(getStudentAcademicTimelinePageWrapper(satJourneyState.pageData));
    studentAcademicTimelineBindEvents();
    satRenderTrack(true);
    satLoadAttendance();
}

/** Class attendance is slow to compute, so it arrives after the track is showing and is merged in. */
async function satLoadAttendance(){
    var journey = satJourneyState.pageData.journey;
    if(!journey || journey.error || !journey.attendancePending){
        return;
    }
    var payload = studentAcademicTimelineGetPayloadFromUrl(satJourneyState.pageSource || {});
    var timeout = new Promise(function(resolve){ setTimeout(function(){ resolve(null); }, SAT_LOAD_TIMEOUT_MS + 15000); });
    var data = null;
    try{
        var response = await Promise.race([getDashboardDataBasedUrlAndPayload(false, false, "enrollment-timeline/attendance", payload), timeout]);
        data = response && response.pageData;
    }catch(error){
        console.error("Class attendance fetch failed", error);
    }
    if(satJourneyState.pageData.journey !== journey){
        return;
    }
    journey.attendancePending = false;
    if(data && $.isArray(data.events)){
        journey.events = (journey.events || []).concat(data.events).sort(function(a, b){ return a.at - b.at || String(a.id).localeCompare(String(b.id)); });
    }
    var failed = data ? (data.unavailableSources || []) : ["Class attendance"];
    journey.unavailableSources = (journey.unavailableSources || []).filter(function(label){ return failed.indexOf(label) < 0; }).concat(failed);
    $("#satNotes").html(satNotesHtml(journey));
    satRenderTrack(false);
}

function satMount(html){
    if($("#dashboardContentInHTMLAdditional").length > 0){
        $("#dashboardContentInHTML").hide();
        $("#dashboardContentInHTMLAdditional").html(html).show();
    }else{
        $("#dashboardContentInHTML").html(html);
    }
}

// The shared AJAX helper never settles on a failed response, so the skeleton gets a time limit.
async function studentAcademicTimelineResolvePageData(pageData){
    var payload = studentAcademicTimelineGetPayloadFromUrl(pageData);
    var timeout = new Promise(function(resolve){ setTimeout(function(){ resolve(null); }, SAT_LOAD_TIMEOUT_MS); });
    try{
        var responseData = await Promise.race([getDashboardDataBasedUrlAndPayload(false, true, "enrollment-timeline", payload), timeout]);
        if(responseData && $.isPlainObject(responseData.pageData)){
            return responseData.pageData;
        }
    }catch(error){
        console.error("Enrollment timeline data fetch failed", error);
    }
    return { journey: { error: "Unable to load the student journey. Please refresh to try again." } };
}

function satSkeletonHtml(){
    var bar = function(cls){ return `<span class="sat-skel ${cls}"></span>`; };
    var stat = `<div class="sat-stat">${bar("sat-skel-icon")}<div class="sat-skel-lines">${bar("sat-skel-line sat-skel-w40")}${bar("sat-skel-line sat-skel-lg sat-skel-w60")}${bar("sat-skel-line sat-skel-w50")}</div></div>`;
    return `
        <div class="student-academic-timeline full mt-3" aria-busy="true">
            <span class="sr-only">Loading student journey…</span>
            <div class="main-card mb-3 card rounded-10 border sat-journey-card" aria-hidden="true">
                <div class="card-body">
                    <div class="sat-brand mb-3">${bar("sat-skel-logo")}${bar("sat-skel-line sat-skel-w20")}</div>
                    <div class="sat-profile-card sat-skel-profile">
                        ${bar("sat-skel-avatar")}
                        <div class="sat-skel-lines sat-skel-grow">${bar("sat-skel-line sat-skel-lg sat-skel-w40")}${bar("sat-skel-line sat-skel-w30")}</div>
                        <div class="sat-skel-chips">${bar("sat-skel-pill")}${bar("sat-skel-pill")}${bar("sat-skel-pill")}</div>
                    </div>
                    <div class="sat-stats">${stat}${stat}<div class="sat-stat is-wide">${stat.replace('<div class="sat-stat">', "").replace(/<\/div>$/, "")}</div></div>
                    <div class="sat-counts">${Array(6).fill(bar("sat-skel-count")).join("")}</div>
                    <div class="sat-journey-head">${bar("sat-skel-line sat-skel-lg sat-skel-w15")}</div>
                    <div class="sat-skel-chips sat-journey-chips">${Array(9).fill(bar("sat-skel-chip")).join("")}</div>
                    <div class="sat-track" id="satTrack"></div>
                </div>
            </div>
        </div>`;
}

/** Same layout engine as the real track, so nothing jumps when the data arrives. */
function satRenderSkeletonTrack(){
    var container = $("#satTrack");
    if(container.length < 1){
        return;
    }
    var count = 16;
    var layout = satLayout(count, container.width());
    var paths = "";
    for(var i = 0; i < count - 1; i++){
        paths += `<path d="${satSegmentPath(layout.points[i], layout.points[i + 1])}" class="sat-skel-path"/>`;
    }
    var nodes = layout.points.map(function(point, index){
        var big = index % 3 === 0;
        return `<span class="sat-skel sat-skel-node ${big ? "is-big" : ""}" style="left:${point.x}px;top:${point.y}px"></span>
            ${big ? `<span class="sat-skel sat-skel-node-label" style="left:${point.x}px;top:${point.y}px"></span>` : ""}`;
    }).join("");
    container.css("height", layout.height + "px").html(`<svg class="sat-track-svg" width="100%" height="${layout.height}">${paths}</svg>${nodes}`);
}

function studentAcademicTimelineGetPayloadFromUrl(pageData){
    return {
        moduleId: pageData.moduleId,
        studentStandardId: pageData.studentStandardId,
        studentUserId: pageData.studentUserId
    };
}

/** Resolves once the stylesheet has loaded, so the skeleton never flashes unstyled. */
function ensureStudentAcademicTimelineStyles(){
    if($("#studentAcademicTimelineStyle").length > 0){
        return Promise.resolve();
    }
    var baseCssPath = (typeof BASE_URL !== "undefined" ? BASE_URL : window.location.origin + "/")
        + (typeof CONTEXT_PATH !== "undefined" ? CONTEXT_PATH : "")
        + "static/theme2/css/";
    var scriptVersion = typeof SCRIPT_VERSION !== "undefined" ? SCRIPT_VERSION : "";
    return new Promise(function(resolve){
        var link = document.createElement("link");
        link.id = "studentAcademicTimelineStyle";
        link.rel = "stylesheet";
        link.href = baseCssPath + "studentAcademicTimeline.css" + scriptVersion;
        link.onload = link.onerror = function(){ resolve(); };
        setTimeout(resolve, 3000);
        document.head.appendChild(link);
    });
}

function getStudentAcademicTimelinePageWrapper(pageData){
    return getStudentAcademicTimelineContent(pageData);
}

function backFromStudentAcademicTimelinePage(){
    if($("#dashboardContentInHTMLAdditional").length > 0 && $("#dashboardContentInHTML").length > 0){
        backToMain('manageAdvanceStudentContent');
        return;
    }
    if(window.opener && !window.opener.closed){
        window.close();
        return;
    }
    window.history.back();
}

function getStudentAcademicTimelineContent(pageData){
    var student = studentAcademicTimelineResolveStudentData(pageData);
    return `
        <div class="student-academic-timeline full mt-3">
            <div class="main-card mb-3 card rounded-10 border sat-journey-card">
                <div class="card-body">
                    ${studentAcademicTimelineHeaderHtml(pageData, student)}
                    ${satStatsHtml(pageData.journey)}
                    <div class="sat-journey-head">
                        <div class="sat-section-title">Student journey</div>
                        ${satProblemToggleHtml()}
                    </div>
                    <div class="sat-journey-chips" role="group" aria-label="Show event types">${satChipsHtml()}</div>
                    <div id="satNotes">${satNotesHtml(pageData.journey)}</div>
                    <div class="sat-track" id="satTrack"></div>
                    <div class="sat-legend">${satLegendHtml()}</div>
                </div>
            </div>
            <div class="sat-panel-backdrop sat-hidden" id="satPanelBackdrop"></div>
            <aside class="sat-panel" id="satPanel" aria-hidden="true">
                <div class="sat-panel-head">
                    <div class="sat-panel-title" id="satPanelTitle"></div>
                    <button type="button" class="sat-panel-close" data-sat-close aria-label="Close">&times;</button>
                </div>
                <div class="sat-panel-body" id="satPanelBody"></div>
            </aside>
        </div>`;
}

function studentAcademicTimelineResolveStudentData(pageData){
    var student = $.isPlainObject(pageData.student) ? pageData.student : {};
    var resolvedName = student.name || student.studentName || student.fullName || student.userFullName || student.userName
        || studentAcademicTimelineJoinName(student.fName || student.firstName, student.mName || student.middleName, student.lName || student.lastName)
        || "Student";
    var resolvedStudentId = student.studentId || student.studentCode || student.studentUniqueId || student.userId
        || pageData.studentId || (pageData.currentStandard ? pageData.currentStandard.rollNo : "") || "N/A";
    return {
        initials: student.initials || studentAcademicTimelineBuildInitials(resolvedName),
        name: resolvedName,
        studentId: resolvedStudentId,
        graduationStatus: student.graduationStatus || pageData.graduationStatus || "Enrolled",
        graduationDate: student.graduationDate || pageData.graduationDate || "In progress",
        creditsEarned: pageData.creditsEarned != null ? pageData.creditsEarned : 0,
        creditsTotal: pageData.creditsTotal != null ? pageData.creditsTotal : 0,
        cumulativeGpa: student.cumulativeGpa || pageData.cumulativeGpa || "0.0"
    };
}

function studentAcademicTimelineJoinName(firstName, middleName, lastName){
    return [firstName, middleName, lastName].map(function(value){ return value ? $.trim(String(value)) : ""; })
        .filter(function(value){ return value; }).join(" ");
}

function studentAcademicTimelineBuildInitials(fullName){
    var parts = $.trim(String(fullName || "")).split(/\s+/).filter(function(part){ return part; });
    if(!parts.length){
        return "ST";
    }
    var first = parts[0].charAt(0).toUpperCase();
    return first + (parts.length > 1 ? parts[parts.length - 1].charAt(0).toUpperCase() : first);
}

function studentAcademicTimelineGetLocalAssetUrl(relativePath){
    var baseUrl = (typeof BASE_URL === "string" && BASE_URL) ? BASE_URL : (window.location.origin + "/");
    var contextPath = (typeof CONTEXT_PATH === "string" && CONTEXT_PATH) ? CONTEXT_PATH : "";
    if(baseUrl.charAt(baseUrl.length - 1) !== "/"){
        baseUrl += "/";
    }
    contextPath = contextPath.replace(/^\/+|\/+$/g, "");
    return baseUrl + (contextPath ? contextPath + "/" : "") + (relativePath || "").replace(/^\/+/, "");
}

function studentAcademicTimelineHeaderHtml(pageData, student){
    var logoUrl = studentAcademicTimelineGetLocalAssetUrl("static/theme2/images/is_logo_2026_blue.png");
    return `
        <div class="sat-brand mb-3">
            <div class="sat-brand-logo-wrap"><img class="sat-brand-logo" src="${logoUrl}" alt="International Schooling"></div>
            <div class="sat-page-head">${studentAcademicTimelineEscape(pageData.pageTitle || "Enrollment Timeline")}</div>
        </div>
        <div class="sat-profile-card">
            <div class="sat-profile-main">
                <div class="sat-profile-identify">
                    <div class="sat-avatar">${studentAcademicTimelineEscape(student.initials)}</div>
                    <div>
                        <div class="sat-student-name">${studentAcademicTimelineEscape(student.name)}</div>
                        <div class="sat-student-meta">Student ID: ${studentAcademicTimelineEscape(student.studentId)}</div>
                    </div>
                </div>
                <div class="sat-profile-chips">
                    <span class="sat-chip sat-chip-success">${studentAcademicTimelineEscape(student.graduationStatus)} - ${studentAcademicTimelineEscape(student.graduationDate)}</span>
                    <span class="sat-chip sat-chip-primary">${studentAcademicTimelineEscape(student.creditsEarned)} / ${studentAcademicTimelineEscape(student.creditsTotal)} Credits</span>
                    <span class="sat-chip sat-chip-warning">Cumulative GPA: ${studentAcademicTimelineEscape(student.cumulativeGpa)}</span>
                </div>
            </div>
        </div>`;
}

// ------------------------------------------------------------------ journey: summary strip

function satShortDate(time){
    return time ? String(time).split(" · ")[0] : "";
}

function satShortTitle(title){
    return String(title || "").split(/ · |: /)[0];
}

function satDays(from, to){
    return Math.max(0, Math.round((to - from) / 86400000));
}

function satStatsHtml(journey){
    if(!journey || journey.error || !(journey.milestones || []).length){
        return "";
    }
    var milestones = journey.milestones;
    var events = journey.events || [];
    var firstDated = milestones.find(function(m){ return m.at != null; });
    var lead = milestones.find(function(m){ return m.key === "leadCreated"; });
    var converted = milestones.find(function(m){ return m.key === "converted"; });
    var current = milestones[journey.currentIndex] || milestones[milestones.length - 1];
    var leadDays = lead && converted && lead.at != null && converted.at != null ? satDays(lead.at, converted.at) : null;

    var tiles = [
        { icon: "fa-road", color: "#0f766e", label: "On the journey",
            value: firstDated ? satDays(firstDated.at, Date.now()) + " days" : "-",
            note: firstDated ? "Since " + satShortDate(firstDated.time) : "" },
        { icon: "fa-flag-checkered", color: SAT_PHASE_COLORS.LEAD, label: "Lead to enrollment",
            value: leadDays != null ? leadDays + (leadDays === 1 ? " day" : " days") : "-",
            note: leadDays != null ? "Lead created → converted" : "No lead record" },
        { icon: "fa-map-marker", color: SAT_PHASE_COLORS[current.phase] || "#2563eb", label: "Current stage",
            value: current.title, note: current.time ? satShortDate(current.time) : "In progress", wide: true }
    ];
    var tilesHtml = tiles.map(function(tile){
        return `
            <div class="sat-stat ${tile.wide ? "is-wide" : ""}" style="--stat-color:${tile.color}">
                <span class="sat-stat-icon"><i class="fa ${tile.icon}"></i></span>
                <div class="sat-stat-text">
                    <div class="sat-stat-label">${studentAcademicTimelineEscape(tile.label)}</div>
                    <div class="sat-stat-value">${studentAcademicTimelineEscape(tile.value)}</div>
                    <div class="sat-stat-note">${studentAcademicTimelineEscape(tile.note)}</div>
                </div>
            </div>`;
    }).join("");
    var countsHtml = ["CALL", "WHATSAPP", "EMAIL", "DEMO", "PAYMENT", "NOTICE"].map(function(key){
        var channel = satChannelFor(key);
        var count = events.filter(function(e){ return satChannelFor(e.channel).key === key; }).length;
        return `<div class="sat-count" style="--stat-color:${channel.color}"><i class="fa ${channel.icon}"></i><strong>${count}</strong><span>${studentAcademicTimelineEscape(channel.label)}</span></div>`;
    }).join("");
    var problemCount = events.filter(function(e){ return e.problem; }).length;
    countsHtml += `<div class="sat-count is-problem" style="--stat-color:${SAT_PROBLEM_COLOR}"><i class="fa fa-exclamation-triangle"></i><strong>${problemCount}</strong><span>Problems</span></div>`;
    return `<div class="sat-stats">${tilesHtml}</div><div class="sat-counts">${countsHtml}</div>`;
}

// ------------------------------------------------------------------ journey: chips, notes, legend

function satChannelFor(channelKey){
    return SAT_CHANNELS.find(function(channel){
        return channel.key === channelKey || (channel.includes || []).indexOf(channelKey) >= 0;
    }) || SAT_CHANNELS.find(function(channel){ return channel.key === "CHAT"; });
}

function satEventIcon(channelKey){
    if(channelKey === "DOCUMENT"){
        return "fa-file-text";
    }
    if(channelKey === "SMS"){
        return "fa-commenting";
    }
    return satChannelFor(channelKey).icon;
}

function satChipsHtml(){
    return SAT_CHANNELS.map(function(channel){
        return `<button type="button" class="sat-filter-chip ${channel.on ? "is-on" : ""}" data-sat-filter="${channel.key}"
                    aria-pressed="${channel.on}" style="--chip-color:${channel.color}">
                    <span class="sat-chip-dot" aria-hidden="true"></span>${studentAcademicTimelineEscape(channel.label)}
                </button>`;
    }).join("");
}

function satProblemToggleHtml(){
    return `<button type="button" class="sat-problem-toggle" data-sat-filter="PROBLEMS" aria-pressed="false">
                <span class="sat-switch" aria-hidden="true"></span>Problems only
            </button>`;
}

function satNotesHtml(journey){
    if(!journey || journey.error){
        return "";
    }
    var notes = [];
    if(journey.noLeadRecord){
        notes.push("No lead record, so the journey starts at enrollment");
    }
    if(journey.truncated){
        notes.push("Showing the latest 2,000 events");
    }
    if(journey.attendancePending){
        notes.push("Loading class attendance…");
    }
    if((journey.unavailableSources || []).length){
        notes.push("Couldn't load " + journey.unavailableSources.join(", "));
    }
    if(!notes.length){
        return "";
    }
    return `<div class="sat-journey-note"><i class="fa fa-info-circle" aria-hidden="true"></i>${studentAcademicTimelineEscape(notes.join(" · "))}</div>`;
}

function satLegendHtml(){
    var phases = [["LEAD", "Lead"], ["ENROLLMENT", "Enrollment"], ["ACADEMIC", "Academic"], ["GRADUATION", "Graduation"], ["WITHDRAWN", "Withdrawn"]];
    return phases.map(function(phase){
        return `<span class="sat-legend-item"><span class="sat-legend-swatch" style="background:${SAT_PHASE_COLORS[phase[0]]}"></span>${phase[1]}</span>`;
    }).join("") + `<span class="sat-legend-item"><span class="sat-legend-swatch sat-legend-dashed"></span>Ahead</span>`;
}

// ------------------------------------------------------------------ journey: sequence

function satBuildSequence(journey){
    // "Problems only" ignores the channel chips, so a problem never hides behind a chip that is off.
    var problemsOnly = satJourneyState.filters.PROBLEMS;
    var events = (journey.events || []).filter(function(event){
        return problemsOnly ? event.problem : satJourneyState.filters[satChannelFor(event.channel).key];
    }).slice().sort(function(a, b){ return a.at - b.at; });
    var milestones = journey.milestones || [];
    var sequence = [];
    var cursor = 0;
    var restFlushed = false;

    function flushUntil(limit){
        var gap = [];
        while(cursor < events.length && (limit == null || events[cursor].at < limit)){
            gap.push(events[cursor]);
            cursor++;
        }
        satPushGap(sequence, gap);
    }

    milestones.forEach(function(milestone, index){
        if(milestone.at != null){
            flushUntil(milestone.at);
        }else if(!restFlushed && milestone.status !== "DONE"){
            // Everything after the last dated stop happened during the stage still in progress.
            flushUntil(null);
            restFlushed = true;
        }
        sequence.push({ kind: "milestone", milestone: milestone, index: index });
    });
    flushUntil(null);
    return sequence;
}

// Runs of 3+ same-channel events become one count bubble; a very busy gap collapses to one bubble per channel.
function satPushGap(sequence, gap){
    var nodes = [];
    var i = 0;
    while(i < gap.length){
        var j = i;
        while(j < gap.length && satChannelFor(gap[j].channel).key === satChannelFor(gap[i].channel).key){
            j++;
        }
        var run = gap.slice(i, j);
        if(run.length >= 3){
            nodes.push({ kind: "bubble", channel: run[0].channel, events: run });
        }else{
            run.forEach(function(event){ nodes.push({ kind: "event", event: event }); });
        }
        i = j;
    }
    if(nodes.length > 12){
        var byChannel = {};
        var order = [];
        gap.forEach(function(event){
            var key = satChannelFor(event.channel).key;
            if(!byChannel[key]){
                byChannel[key] = [];
                order.push(key);
            }
            byChannel[key].push(event);
        });
        nodes = order.map(function(key){
            var list = byChannel[key];
            return list.length === 1 ? { kind: "event", event: list[0] } : { kind: "bubble", channel: list[0].channel, events: list };
        });
    }
    nodes.forEach(function(node){ sequence.push(node); });
}

// ------------------------------------------------------------------ journey: layout + render

function satLayout(count, width){
    var pad = width < 600 ? 46 : SAT_TRACK.pad;
    var usable = Math.max(width - pad * 2, SAT_TRACK.spacing);
    var perRow = Math.max(2, Math.floor(usable / SAT_TRACK.spacing) + 1);
    var step = usable / (perRow - 1);
    var points = [];
    for(var i = 0; i < count; i++){
        var row = Math.floor(i / perRow);
        var column = i % perRow;
        if(row % 2 === 1){
            column = perRow - 1 - column;
        }
        points.push({ x: pad + column * step, y: SAT_TRACK.top + row * SAT_TRACK.rowHeight, row: row, bend: pad - 8 });
    }
    var rows = count ? Math.floor((count - 1) / perRow) + 1 : 1;
    return { points: points, step: step, height: SAT_TRACK.top + (rows - 1) * SAT_TRACK.rowHeight + 90 };
}

function satSegmentPath(from, to){
    if(from.row === to.row){
        return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
    }
    // Rows meet at the same edge; a half ellipse bulging into the side padding joins them. Right edge sweeps clockwise.
    var radiusY = (to.y - from.y) / 2;
    var sweep = from.row % 2 === 0 ? 1 : 0;
    return `M ${from.x} ${from.y} A ${from.bend} ${radiusY} 0 0 ${sweep} ${to.x} ${to.y}`;
}

function satRenderTrack(animate){
    var container = $("#satTrack");
    if(container.length < 1){
        return;
    }
    var journey = satJourneyState.pageData.journey;
    if(!journey || journey.error || !(journey.milestones || []).length){
        container.css("height", "auto").html(`<div class="sat-empty">${studentAcademicTimelineEscape(journey && journey.error ? journey.error : "No journey data available for this student.")}</div>`);
        return;
    }
    var sequence = satBuildSequence(journey);
    satJourneyState.sequence = sequence;
    var layout = satLayout(sequence.length, container.width());
    var points = layout.points;

    var currentNode = sequence.findIndex(function(node){ return node.kind === "milestone" && node.index === journey.currentIndex; });
    var phaseAt = [];
    var phase = (journey.milestones[0] || {}).phase || "LEAD";
    sequence.forEach(function(node, index){
        if(node.kind === "milestone"){
            phase = node.milestone.phase;
        }
        phaseAt[index] = phase;
    });

    // Events are always in the past, so the solid line runs to the last event or reached stop, past "you are here" if needed.
    var solidUntil = currentNode;
    sequence.forEach(function(node, index){
        var reached = node.kind !== "milestone" || ["DONE", "CURRENT", "WITHDRAWN"].indexOf(node.milestone.status) >= 0;
        if(reached && index > solidUntil){
            solidUntil = index;
        }
    });
    animate = !!animate && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // reachAt[k]: when the filling line arrives at node k; the line moves at a steady speed along the path.
    var reachAt = [0];
    var paths = "";
    for(var i = 0; i < points.length - 1; i++){
        var d = satSegmentPath(points[i], points[i + 1]);
        var duration = satSegmentLength(points[i], points[i + 1]) / SAT_DRAW_SPEED;
        reachAt[i + 1] = i < solidUntil ? reachAt[i] + duration : reachAt[i];
        paths += i < solidUntil
            ? `<path d="${d}" class="sat-track-solid ${animate ? "sat-draw" : ""}" pathLength="1" stroke="${SAT_PHASE_COLORS[phaseAt[i + 1]] || "#2563eb"}"
                    style="--draw-delay:${Math.round(reachAt[i])}ms;--draw-dur:${Math.round(duration)}ms"/>`
            : `<path d="${d}" class="sat-track-ahead ${animate ? "sat-fade" : ""}"/>`;
    }
    var drawEnd = reachAt[Math.max(0, solidUntil)] || 0;

    var nodesHtml = sequence.map(function(node, index){
        return satNodeHtml(node, index, points[index], layout.step, index === currentNode);
    }).join("");

    container.toggleClass("sat-animate", animate).css({ height: layout.height + "px", "--draw-end": Math.round(drawEnd) + "ms" }).html(`
        <svg class="sat-track-svg" width="100%" height="${layout.height}" aria-hidden="true">${paths}</svg>
        ${nodesHtml}
        <div class="sat-hovercard" id="satHovercard" role="tooltip"></div>`);
    if(animate){
        satScheduleReveal(container, reachAt, solidUntil, drawEnd);
    }
}

// Each stop (and its label) appears when the line reaches it; stops ahead appear one by one after the fill.
function satScheduleReveal(container, reachAt, solidUntil, drawEnd){
    var index = -1;
    container.children().not("svg, .sat-hovercard").each(function(){
        var element = $(this);
        if(element.is("[data-sat-node]")){
            index = parseInt(element.attr("data-sat-node"), 10);
        }
        var delay = index <= solidUntil ? reachAt[index] : drawEnd + (index - solidUntil) * 60;
        if(element.hasClass("sat-here-tag")){
            delay = drawEnd + 150;
        }
        element.addClass("sat-reveal").css("--reveal-delay", Math.round(delay) + "ms");
    });
}

function satSegmentLength(from, to){
    if(from.row === to.row){
        return Math.abs(to.x - from.x);
    }
    // Half of Ramanujan's ellipse perimeter approximation.
    var a = from.bend;
    var b = (to.y - from.y) / 2;
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 2;
}

function satNodeHtml(node, index, point, step, isHere){
    var style = `left:${point.x}px;top:${point.y}px`;
    if(node.kind === "milestone"){
        var milestone = node.milestone;
        var status = String(milestone.status || "PENDING").toLowerCase();
        var baseKey = String(milestone.key || "").split("-")[0];
        var icon = milestone.phase === "GRADUATION" ? "fa-graduation-cap" : (SAT_MILESTONE_ICONS[baseKey] || "fa-circle");
        var color = SAT_PHASE_COLORS[milestone.phase] || "#2563eb";
        var date = milestone.time ? String(milestone.time).split(" · ")[0]
            : ({ current: "In progress", pending: "Ahead", withdrawn: "Withdrawn" }[status] || "Done");
        return `
            <button type="button" class="sat-node sat-node-milestone is-${status} ${isHere ? "is-here" : ""}" style="${style};--node-color:${color}"
                    data-sat-node="${index}" aria-label="${studentAcademicTimelineEscapeAttr(milestone.title + ", " + date)}">
                <i class="fa ${icon}"></i>
            </button>
            ${isHere ? `<div class="sat-here-tag" style="${style};--node-color:${color}">You are here</div>` : ""}
            <div class="sat-node-label ${status === "pending" ? "is-pending" : ""}" style="${style};width:${Math.min(step - 6, 130)}px">
                <span class="sat-node-title">${studentAcademicTimelineEscape(milestone.title)}</span>
                <span class="sat-node-date">${studentAcademicTimelineEscape(date)}</span>
            </div>`;
    }
    var channelKey = node.kind === "bubble" ? node.channel : node.event.channel;
    var channel = satChannelFor(channelKey);
    var labelStyle = `${style};width:${Math.min(step - 8, 112)}px`;
    if(node.kind === "bubble"){
        var firstDate = satShortDate(node.events[0].time);
        var lastDate = satShortDate(node.events[node.events.length - 1].time);
        return `
            <button type="button" class="sat-node sat-node-bubble ${node.events.some(function(e){ return e.problem; }) ? "is-problem" : ""}"
                    style="${style};--node-color:${channel.color}" data-sat-node="${index}"
                    aria-label="${studentAcademicTimelineEscapeAttr(node.events.length + " " + channel.label + ", " + firstDate)}">
                <i class="fa ${satEventIcon(channelKey)}"></i><span>×${node.events.length}</span>
            </button>
            <div class="sat-node-label sat-node-label-event" style="${labelStyle}">
                <span class="sat-event-label-title">${node.events.length} ${studentAcademicTimelineEscape(channel.label.toLowerCase())}</span>
                <span class="sat-node-date">${studentAcademicTimelineEscape(firstDate === lastDate ? firstDate : firstDate + " – " + lastDate)}</span>
            </div>`;
    }
    var event = node.event;
    return `
        <button type="button" class="sat-node sat-node-event ${event.problem ? "is-problem" : ""}" style="${style};--node-color:${channel.color}"
                data-sat-node="${index}" aria-label="${studentAcademicTimelineEscapeAttr((event.problem ? "Problem: " : "") + (event.parent ? "Parent: " : "") + event.title + ", " + event.time)}">
            <i class="fa ${satEventIcon(channelKey)}"></i>${event.parent ? `<span class="sat-node-parent" aria-hidden="true">P</span>` : ""}
        </button>
        <div class="sat-node-label sat-node-label-event" style="${labelStyle}">
            <span class="sat-event-label-title">${studentAcademicTimelineEscape(satShortTitle(event.title))}</span>
            <span class="sat-node-date">${studentAcademicTimelineEscape(satShortDate(event.time))}</span>
        </div>`;
}

function satHovercardHtml(node){
    if(node.kind === "milestone"){
        var m = node.milestone;
        var status = { DONE: "Reached", CURRENT: "In progress", PENDING: "Ahead", WITHDRAWN: "Withdrawn" }[m.status] || m.status;
        return `<div class="sat-hc-kicker" style="color:${SAT_PHASE_COLORS[m.phase] || "#2563eb"}">${studentAcademicTimelineEscape(status)}</div>
            <div class="sat-hc-title">${studentAcademicTimelineEscape(m.title)}</div>
            ${m.time ? `<div class="sat-hc-time">${studentAcademicTimelineEscape(m.time)}</div>` : ""}
            ${(m.details || []).filter(function(row){ return !row.long; }).slice(0, 2).map(function(row){
                return `<div class="sat-hc-detail">${studentAcademicTimelineEscape(row.label)}: ${studentAcademicTimelineEscape(row.value)}</div>`;
            }).join("")}
            <div class="sat-hc-hint">Click for details</div>`;
    }
    if(node.kind === "bubble"){
        var channel = satChannelFor(node.channel);
        var list = node.events.slice(-3).reverse().map(function(e){
            return `<li>${studentAcademicTimelineEscape(satShortTitle(e.title))} <span>${studentAcademicTimelineEscape(satShortDate(e.time))}</span></li>`;
        }).join("");
        return `<div class="sat-hc-kicker" style="color:${channel.color}">${node.events.length} ${studentAcademicTimelineEscape(channel.label)}</div>
            <ul class="sat-hc-list">${list}</ul>
            <div class="sat-hc-hint">Click to see all</div>`;
    }
    var e = node.event;
    var detail = e.detail && e.detail.length > 90 ? e.detail.slice(0, 89) + "…" : e.detail;
    var tags = (e.problem ? ` <span class="sat-hc-tag is-problem">Problem</span>` : "") + (e.parent ? ` <span class="sat-hc-tag">Parent</span>` : "");
    return `<div class="sat-hc-kicker" style="color:${satChannelFor(e.channel).color}">${studentAcademicTimelineEscape(satChannelFor(e.channel).label)}${tags}</div>
        <div class="sat-hc-title">${studentAcademicTimelineEscape(e.title)}</div>
        <div class="sat-hc-time">${studentAcademicTimelineEscape(e.time)}${e.actor ? " · " + studentAcademicTimelineEscape(e.actor) : ""}</div>
        ${detail ? `<div class="sat-hc-detail">${studentAcademicTimelineEscape(detail)}</div>` : ""}`;
}

function satShowHovercard(button){
    var node = satJourneyState.sequence[parseInt($(button).attr("data-sat-node"), 10)];
    var card = $("#satHovercard");
    var track = $("#satTrack");
    if(!node || card.length < 1){
        return;
    }
    card.html(satHovercardHtml(node)).addClass("is-visible");
    var x = parseFloat(button.style.left);
    var y = parseFloat(button.style.top);
    var half = card.outerWidth() / 2;
    var left = Math.max(half + 4, Math.min(track.width() - half - 4, x));
    var below = y - card.outerHeight() - 36 < 0;
    card.toggleClass("is-below", below).css({ left: left + "px", top: (below ? y + 34 : y - 34) + "px" });
}

/** Starts loading an event's detail while the pointer rests on it, so the panel usually opens already filled. */
function satPrefetchNode(index){
    clearTimeout(satJourneyState.prefetchTimer);
    satJourneyState.prefetchTimer = setTimeout(function(){
        var node = satJourneyState.sequence[index];
        var events = !node ? [] : node.kind === "event" ? [node.event]
            : node.kind === "bubble" ? node.events.slice().sort(function(a, b){ return b.at - a.at; }) : [];
        var anchor = node && node.kind === "bubble" ? satChatAnchor(node.events) : null;
        (anchor ? [anchor] : events.filter(satHasDetail).slice(0, 2)).forEach(function(e){ satLoadDetail(e.id); });
    }, 150);
}

function satHideHovercard(){
    $("#satHovercard").removeClass("is-visible");
}

// ------------------------------------------------------------------ journey: side panel

function satOpenPanel(index){
    var node = satJourneyState.sequence[index];
    if(!node){
        return;
    }
    var title = "";
    var body = "";
    if(node.kind === "milestone"){
        title = node.milestone.title;
        body = satMilestonePanelHtml(node.milestone);
    }else if(node.kind === "bubble" && satChannelFor(node.channel).key === "LEAD"){
        title = "Lead updates";
        body = satLeadTrailHtml(node.events);
    }else if(node.kind === "bubble" && node.events.some(satIsMarks)){
        var marks = node.events.filter(satIsMarks);
        var others = node.events.filter(function(e){ return !satIsMarks(e); });
        title = others.length ? node.events.length + " × " + satChannelFor(node.channel).label : "Marks · " + marks.length + (marks.length === 1 ? " course" : " courses");
        body = satMarksAnalyticsHtml(marks)
            + (others.length ? `<div class="sat-panel-section">Other academic activity</div>` + satGroupedEventsHtml(others) : "");
    }else if(node.kind === "bubble" && node.events.every(function(e){ return e.metrics && e.metrics.series !== "aiCall"; })){
        title = satChannelFor(node.channel).label;
        body = satRollupPanelHtml(node.events, satChannelFor(node.channel).color);
        var weeks = node.events.filter(satHasDetail);
        if(weeks.length){
            var monthly = weeks.some(function(e){ return /^mo-at-/.test(e.id); });
            body += `<div class="sat-panel-section">${monthly ? "Classes by month" : "Classes by week"}</div>` + satAccordionHtml(weeks);
        }
    }else if(node.kind === "bubble" && satChatAnchor(node.events)){
        title = "WhatsApp conversation";
        body = `<div data-sat-detail-host data-sat-keep-title></div>`;
    }else if(node.kind === "bubble" && node.events.some(satHasDetail)){
        title = satChannelFor(node.channel).label + " · " + node.events.length + " updates";
        body = satAccordionHtml(node.events);
    }else if(node.kind === "bubble"){
        title = satChannelFor(node.channel).label + " · " + node.events.length + " updates";
        body = satGroupedEventsHtml(node.events);
    }else if(node.event.metrics && node.event.metrics.series !== "aiCall" && !satHasDetail(node.event)){
        title = node.event.title;
        body = satRollupPanelHtml([node.event], satChannelFor(node.event.channel).color);
    }else if(satHasDetail(node.event)){
        title = node.event.title;
        body = `<div data-sat-detail-host></div>`;
    }else{
        title = node.event.title;
        body = satEventCardHtml(node.event);
    }
    $("#satPanelTitle").text(title);
    $("#satPanelBody").html(body).scrollTop(0);
    if(node.kind === "event" && satHasDetail(node.event)){
        satRenderDetailInto($("#satPanelBody [data-sat-detail-host]"), node.event);
    }else if(node.kind === "bubble" && $("#satPanelBody [data-sat-detail-host]").length){
        satRenderDetailInto($("#satPanelBody [data-sat-detail-host]"), satChatAnchor(node.events));
    }
    $("#satPanelBody details[data-sat-acc][open]").each(function(){ satOpenAccordion(this); });
    $("#satPanelBody details[data-sat-acc]:not([open])").slice(0, 3).each(function(){
        var event = satFindEvent($(this).attr("data-sat-acc"));
        if(event && satHasDetail(event)){ satLoadDetail(event.id); }
    });
    // Bubbles show charts, trails or grouped lists, which need the wider panel; single events stay compact.
    var isRollup = node.kind === "bubble" || (node.kind === "event" && (!!node.event.metrics || satHasDetail(node.event)));
    $("#satPanel").toggleClass("is-wide", isRollup || (node.kind === "milestone" && (!!node.milestone.studentStandardId || !!(node.milestone.details || []).length)))
        .addClass("is-open").attr("aria-hidden", "false");
    satLoadDocumentThumbs();
    $("#satPanelBackdrop").removeClass("sat-hidden");
    $("#satPanel .sat-panel-close").trigger("focus");
}

function satClosePanel(){
    $("#satPanel [data-sat-doc-thumb] iframe").attr("src", "about:blank");
    $("#satPanel").removeClass("is-open").attr("aria-hidden", "true");
    $("#satPanelBackdrop").addClass("sat-hidden");
}

function satEventCardHtml(event){
    if(event.metrics && event.metrics.series === "aiCall"){
        return satAiCallCardHtml(event);
    }
    var channel = satChannelFor(event.channel);
    var recording = satSafeUrl(event.recordingUrl);
    return `
        <div class="sat-event-card ${event.problem ? "is-problem" : ""}" style="--node-color:${channel.color}">
            <div class="sat-event-card-head">
                <span class="sat-event-icon"><i class="fa ${satEventIcon(event.channel)}"></i></span>
                <div>
                    <div class="sat-event-title">${studentAcademicTimelineEscape(event.title)}</div>
                    <div class="sat-event-time">${studentAcademicTimelineEscape(event.time)}</div>
                </div>
            </div>
            ${event.detail ? `<div class="sat-event-detail">${studentAcademicTimelineEscape(event.detail)}</div>` : ""}
            <div class="sat-event-meta">
                ${event.actor ? `<span><i class="fa fa-user-o"></i>${studentAcademicTimelineEscape(event.actor)}</span>` : ""}
                ${event.status ? `<span class="sat-event-status">${studentAcademicTimelineEscape(event.status)}</span>` : ""}
                ${event.problem ? `<span class="sat-event-problem">Problem</span>` : ""}
                ${event.parent ? `<span class="sat-event-parent">Parent</span>` : ""}
                ${event.matchedByPhone ? `<span class="sat-event-phone" title="Linked to this student by phone number or email address">Matched by phone/email</span>` : ""}
            </div>
            ${recording ? `<a class="sat-inline-link" href="${studentAcademicTimelineEscapeAttr(recording)}" target="_blank" rel="noopener noreferrer"><i class="fa fa-play"></i> Play recording</a>` : ""}
        </div>`;
}

// ------------------------------------------------------------------ journey: roll-up panel (chart + table)

var SAT_ROLLUP_SERIES = {
    lms: { title: "LMS activity", valueLabel: "Activities", scoreLabel: "Avg score" },
    videos: { title: "Video lessons completed", valueLabel: "Lessons" },
    classes: { title: "Classes attended", valueLabel: "Classes" },
    attendance: { title: "Monthly attendance", valueLabel: "Attended", scoreLabel: "Attendance" },
    logins: { title: "Student logins", valueLabel: "Logins" },
    parentLogins: { title: "Parent logins", valueLabel: "Logins" }
};

function satRollupPanelHtml(events, color){
    var groups = {};
    var order = [];
    events.forEach(function(event){
        var series = event.metrics.series || "other";
        if(!groups[series]){
            groups[series] = [];
            order.push(series);
        }
        groups[series].push(event);
    });
    return order.map(function(series){
        var rows = groups[series].slice().sort(function(a, b){ return a.at - b.at; });
        return satRollupSectionHtml(series, rows, color, order.length > 1);
    }).join("");
}

function satFormatMinutes(minutes){
    return minutes >= 60 ? Math.floor(minutes / 60) + "h " + (minutes % 60) + "m" : minutes + "m";
}

function satRollupSectionHtml(series, rows, color, showTitle){
    var info = SAT_ROLLUP_SERIES[series] || { title: "Activity", valueLabel: "Count" };
    var monthly = series === "attendance";
    var total = rows.reduce(function(sum, e){ return sum + (e.metrics.value || 0); }, 0);
    var held = rows.reduce(function(sum, e){ return sum + (e.metrics.total || 0); }, 0);
    var minutes = rows.reduce(function(sum, e){ return sum + (e.metrics.minutes || 0); }, 0);
    var scored = rows.filter(function(e){ return e.metrics.score != null; });
    var avgScore = monthly
        ? (held > 0 ? Math.round(total * 100 / held) : null)
        : (scored.length ? Math.round(scored.reduce(function(sum, e){ return sum + e.metrics.score * (e.metrics.value || 1); }, 0)
            / scored.reduce(function(sum, e){ return sum + (e.metrics.value || 1); }, 0)) : null);
    var best = rows.reduce(function(top, e){ return !top || e.metrics.value > top.metrics.value ? e : top; }, null);
    var unit = rows[0].metrics.unit || "";

    var stats = [
        { label: "Total", value: total.toLocaleString() + (monthly ? " of " + held.toLocaleString() : "") + " " + unit },
        { label: monthly ? "Months" : "Weeks", value: rows.length },
        avgScore != null ? { label: monthly ? "Overall attendance" : "Avg score", value: avgScore + "%" } : null,
        minutes > 0 ? { label: "Time", value: satFormatMinutes(minutes) } : null,
        !monthly && best && rows.length > 1 ? { label: "Busiest week", value: best.metrics.period + " (" + best.metrics.value + ")" } : null
    ].filter(Boolean);

    var tableRows = rows.slice().reverse().map(function(e){
        var m = e.metrics;
        return `<tr class="${e.problem ? "is-problem" : ""}">
            <td>${studentAcademicTimelineEscape(monthly ? m.period : "Week of " + m.period)}</td>
            <td>${studentAcademicTimelineEscape(m.value)}${m.total != null ? " / " + studentAcademicTimelineEscape(m.total) : ""}</td>
            ${info.scoreLabel ? `<td>${m.score != null ? studentAcademicTimelineEscape(m.score) + "%" : "–"}</td>` : ""}
            ${minutes > 0 ? `<td>${m.minutes ? satFormatMinutes(m.minutes) : "–"}</td>` : ""}
        </tr>`;
    }).join("");

    return `
        <section class="sat-rollup">
            ${showTitle ? `<div class="sat-rollup-title">${studentAcademicTimelineEscape(info.title)}</div>` : ""}
            <div class="sat-rollup-stats">${stats.map(function(stat){
                return `<div><span>${studentAcademicTimelineEscape(stat.label)}</span><strong>${studentAcademicTimelineEscape(stat.value)}</strong></div>`;
            }).join("")}</div>
            ${rows.length > 1 ? satRollupChartSvg(rows, info, color, monthly) : ""}
            <div class="sat-table-wrap"><table class="table sat-table sat-rollup-table">
                <thead><tr><th>${monthly ? "Month" : "Week"}</th><th>${studentAcademicTimelineEscape(info.valueLabel)}</th>
                    ${info.scoreLabel ? `<th>${studentAcademicTimelineEscape(info.scoreLabel)}</th>` : ""}${minutes > 0 ? "<th>Time</th>" : ""}</tr></thead>
                <tbody>${tableRows}</tbody>
            </table></div>
        </section>`;
}

/** Bars for the count (faint "held" bar behind for attendance), an optional 0–100% line for score. */
function satRollupChartSvg(rows, info, color, monthly){
    var width = 600, height = 210;
    var hasScore = rows.some(function(e){ return e.metrics.score != null; });
    var pad = { left: 34, right: hasScore ? 38 : 12, top: 14, bottom: 30 };
    var plotW = width - pad.left - pad.right;
    var plotH = height - pad.top - pad.bottom;
    var maxValue = Math.max(1, Math.max.apply(null, rows.map(function(e){ return Math.max(e.metrics.value || 0, e.metrics.total || 0); })));
    var step = Math.pow(10, Math.floor(Math.log10(maxValue)));
    var niceMax = Math.ceil(maxValue / step) * step;
    var slot = plotW / rows.length;
    var barW = Math.max(6, Math.min(30, slot * 0.6));
    var labelEvery = Math.max(1, Math.ceil(rows.length / 8));
    var y = function(v){ return pad.top + plotH - (v / niceMax) * plotH; };
    var yScore = function(v){ return pad.top + plotH - (v / 100) * plotH; };

    var grid = [0, 0.5, 1].map(function(f){
        var gy = pad.top + plotH - f * plotH;
        return `<line x1="${pad.left}" x2="${width - pad.right}" y1="${gy}" y2="${gy}" class="sat-chart-grid"/>
            <text x="${pad.left - 6}" y="${gy + 4}" text-anchor="end" class="sat-chart-axis">${Math.round(niceMax * f)}</text>
            ${hasScore ? `<text x="${width - pad.right + 6}" y="${gy + 4}" class="sat-chart-axis">${Math.round(100 * f)}%</text>` : ""}`;
    }).join("");

    var bars = rows.map(function(e, i){
        var m = e.metrics;
        var cx = pad.left + slot * i + slot / 2;
        var label = (monthly ? m.period : "Week of " + m.period) + ": " + m.value + (m.total != null ? " of " + m.total : "") + " "
            + (m.unit || "") + (m.score != null ? " · " + m.score + "%" : "");
        var heldBar = m.total != null ? `<rect x="${cx - barW / 2}" y="${y(m.total)}" width="${barW}" height="${pad.top + plotH - y(m.total)}" rx="3" class="sat-chart-held"/>` : "";
        var bar = `<rect x="${cx - barW / 2}" y="${y(m.value)}" width="${barW}" height="${Math.max(1, pad.top + plotH - y(m.value))}" rx="3"
            fill="${e.problem ? "#dc2626" : color}"><title>${studentAcademicTimelineEscape(label)}</title></rect>`;
        var tick = i % labelEvery === 0 || i === rows.length - 1
            ? `<text x="${cx}" y="${height - 10}" text-anchor="middle" class="sat-chart-axis">${studentAcademicTimelineEscape(m.period)}</text>` : "";
        return heldBar + bar + tick;
    }).join("");

    var line = "";
    if(hasScore){
        var points = rows.map(function(e, i){
            return e.metrics.score == null ? null : [pad.left + slot * i + slot / 2, yScore(e.metrics.score)];
        }).filter(Boolean);
        line = `<polyline points="${points.map(function(p){ return p.join(","); }).join(" ")}" class="sat-chart-line"/>`
            + points.map(function(p){ return `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" class="sat-chart-dot"/>`; }).join("");
    }

    var legend = `<div class="sat-chart-legend">
            <span><i style="background:${color}"></i>${studentAcademicTimelineEscape(info.valueLabel)}</span>
            ${monthly ? `<span><i class="is-held"></i>Held</span>` : ""}
            ${hasScore ? `<span><i class="is-line"></i>${studentAcademicTimelineEscape(info.scoreLabel || "Score")}</span>` : ""}
        </div>`;
    var summary = info.title + ": " + rows.map(function(e){ return e.metrics.period + " " + e.metrics.value; }).join(", ");
    return `<div class="sat-rollup-chart">
            <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${studentAcademicTimelineEscapeAttr(summary)}">${grid}${bars}${line}</svg>
            ${legend}
        </div>`;
}

// ------------------------------------------------------------------ journey: lead updates trail

function satLeadStatusTone(status){
    var text = String(status || "").toLowerCase();
    if(/not interested|not converted|invalid|archive|duplicate|junk|reject/.test(text)){ return "#dc2626"; }
    if(/converted|enrolled|booked seat/.test(text)){ return "#16a34a"; }
    if(/positive/.test(text)){ return "#0d9488"; }
    if(/demo|meeting/.test(text)){ return "#db2777"; }
    return "#7c3aed";
}

function satLeadItem(event){
    var title = String(event.title || "");
    if(title.indexOf("Lead status: ") === 0){
        return { kind: "status", label: title.slice(13), event: event };
    }
    if(title.indexOf("Assigned to ") === 0){
        return { kind: "assign", label: title.slice(12), event: event };
    }
    if(title === "Counselor remark"){
        return { kind: "remark", label: "Remark", event: event };
    }
    return { kind: "other", label: title, event: event };
}

function satLeadTrailHtml(events){
    var items = events.slice().sort(function(a, b){ return a.at - b.at || String(a.id).localeCompare(String(b.id)); }).map(satLeadItem);
    var statuses = items.filter(function(i){ return i.kind === "status"; });
    var path = [];
    statuses.forEach(function(i){ if(path[path.length - 1] !== i.label){ path.push(i.label); } });
    var assigns = items.filter(function(i){ return i.kind === "assign"; });
    var current = statuses.length ? statuses[statuses.length - 1].label : null;
    var first = items[0].event, last = items[items.length - 1].event;
    var span = first.time === last.time ? "All at " + first.time
        : satShortDate(first.time) === satShortDate(last.time) ? satShortDate(first.time) : satShortDate(first.time) + " – " + satShortDate(last.time);

    var pathHtml = path.length ? `<div class="sat-lead-path">${path.map(function(label, index){
        return (index ? `<i class="fa fa-angle-right" aria-hidden="true"></i>` : "")
            + `<span class="sat-lead-pill" style="--tone:${satLeadStatusTone(label)}">${studentAcademicTimelineEscape(label)}</span>`;
    }).join("")}</div>` : "";

    var stats = [
        current ? { label: "Current status", value: current } : null,
        assigns.length ? { label: "Counselor", value: assigns[assigns.length - 1].label } : null,
        { label: "Updates", value: items.length },
        { label: "When", value: span }
    ].filter(Boolean);

    var lastTime = null, lastRemark = null, diffShown = {};
    var trail = items.map(function(item){
        var e = item.event;
        var remark = e.detail && e.detail !== lastRemark ? e.detail : null;
        if(e.detail){ lastRemark = e.detail; }
        if(item.kind === "remark" && !remark){
            return "";
        }
        var time = e.time === lastTime ? "same time" : e.time;
        lastTime = e.time;
        var tone = item.kind === "status" ? satLeadStatusTone(item.label) : item.kind === "assign" ? "#475569" : "#94a3b8";
        var head = item.kind === "status"
            ? `<span class="sat-lead-pill" style="--tone:${tone}">${studentAcademicTimelineEscape(item.label)}</span>`
            : item.kind === "assign"
                ? `<span class="sat-lead-assign"><i class="fa fa-user-o" aria-hidden="true"></i>Assigned to <strong>${studentAcademicTimelineEscape(item.label)}</strong></span>`
                : `<span class="sat-lead-other">${studentAcademicTimelineEscape(item.label)}</span>`;
        return `
            <li class="sat-lead-step" style="--tone:${tone}">
                <div class="sat-lead-step-head">${head}<span class="sat-lead-time">${studentAcademicTimelineEscape(time)}</span></div>
                ${remark ? `<blockquote class="sat-lead-remark">${studentAcademicTimelineEscape(remark)}</blockquote>` : ""}
                ${e.actor && item.kind !== "assign" ? `<div class="sat-lead-actor">${studentAcademicTimelineEscape(e.actor)}</div>` : ""}
                ${satHasDetail(e) && !diffShown[satDetailKey(e.id)] && (diffShown[satDetailKey(e.id)] = true)
                    ? `<details class="sat-acc sat-acc-inline" data-sat-acc="${studentAcademicTimelineEscapeAttr(e.id)}"><summary>What changed <i class="fa fa-chevron-down sat-acc-caret" aria-hidden="true"></i></summary><div class="sat-acc-body"></div></details>` : ""}
            </li>`;
    }).join("");

    return `
        <section class="sat-lead">
            ${pathHtml}
            <div class="sat-rollup-stats">${stats.map(function(stat){
                return `<div><span>${studentAcademicTimelineEscape(stat.label)}</span><strong>${studentAcademicTimelineEscape(stat.value)}</strong></div>`;
            }).join("")}</div>
            <ol class="sat-lead-trail">${trail}</ol>
        </section>`;
}

// ------------------------------------------------------------------ journey: marks analytics

function satIsMarks(event){
    return !!(event.metrics && event.metrics.series === "marks");
}

function satGradeFor(score, grade){
    if(grade){
        return String(grade).trim();
    }
    return score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
}

function satGradeColor(grade){
    var letter = String(grade || "").charAt(0).toUpperCase();
    return { A: "#16a34a", B: "#2563eb", C: "#d97706", D: "#dc2626", F: "#dc2626" }[letter] || "#64748b";
}

function satMarksAnalyticsHtml(events){
    // One row per course: if marks were re-entered, the latest entry wins.
    var byCourse = {};
    events.forEach(function(e){
        var course = e.metrics.period;
        if(!byCourse[course] || e.at > byCourse[course].at){
            byCourse[course] = e;
        }
    });
    var rows = Object.keys(byCourse).map(function(course){
        var e = byCourse[course];
        var score = e.metrics.value;
        return { course: course, score: score, grade: satGradeFor(score, e.metrics.grade), time: e.time, at: e.at };
    }).sort(function(a, b){ return b.score - a.score || a.course.localeCompare(b.course); });

    var avg = rows.reduce(function(sum, r){ return sum + r.score; }, 0) / rows.length;
    var avgText = (Math.round(avg * 10) / 10).toString();
    var top = rows[0];
    var low = rows[rows.length - 1];
    var dates = rows.map(function(r){ return satShortDate(r.time); }).filter(function(d, i, all){ return all.indexOf(d) === i; });

    var mix = {};
    rows.forEach(function(r){ var letter = r.grade.charAt(0).toUpperCase(); mix[letter] = (mix[letter] || 0) + 1; });
    var mixLetters = Object.keys(mix).sort();
    var mixBar = mixLetters.map(function(letter){
        return `<span style="flex:${mix[letter]};background:${satGradeColor(letter)}" title="${mix[letter]} × ${letter}"></span>`;
    }).join("");
    var mixLegend = mixLetters.map(function(letter){
        return `<span><i style="background:${satGradeColor(letter)}"></i>${letter} × ${mix[letter]}</span>`;
    }).join("");

    var stats = [
        { label: "Average", value: avgText + "%" },
        { label: "Highest", value: top.score + "% · " + top.course },
        rows.length > 1 ? { label: "Lowest", value: low.score + "% · " + low.course } : null,
        { label: "Courses", value: rows.length }
    ].filter(Boolean);

    var bars = rows.map(function(r){
        var delta = Math.round((r.score - avg) * 10) / 10;
        var deltaText = rows.length > 1 ? (delta > 0 ? "+" + delta : delta === 0 ? "±0" : String(delta)) : "";
        return `
            <div class="sat-mark-row">
                <div class="sat-mark-course" title="${studentAcademicTimelineEscapeAttr(r.course)}">${studentAcademicTimelineEscape(r.course)}</div>
                <div class="sat-mark-track" role="img" aria-label="${studentAcademicTimelineEscapeAttr(r.course + ": " + r.score + " out of 100, grade " + r.grade)}">
                    <div class="sat-mark-fill" style="width:${Math.max(0, Math.min(100, r.score))}%;background:${satGradeColor(r.grade)}"></div>
                    ${rows.length > 1 ? `<div class="sat-mark-avg" style="left:${avg}%"></div>` : ""}
                </div>
                <div class="sat-mark-score">${r.score}</div>
                <span class="sat-mark-grade" style="--grade-color:${satGradeColor(r.grade)}">${studentAcademicTimelineEscape(r.grade)}</span>
                <div class="sat-mark-delta ${delta < 0 ? "is-below" : ""}">${deltaText}</div>
            </div>`;
    }).join("");

    return `
        <section class="sat-marks">
            <div class="sat-rollup-stats">${stats.map(function(stat){
                return `<div><span>${studentAcademicTimelineEscape(stat.label)}</span><strong>${studentAcademicTimelineEscape(stat.value)}</strong></div>`;
            }).join("")}</div>
            <div class="sat-grade-mix">
                <div class="sat-grade-mix-bar">${mixBar}</div>
                <div class="sat-grade-mix-legend">${mixLegend}</div>
            </div>
            <div class="sat-marks-chart">
                <div class="sat-marks-head"><span>Course</span><span>Score out of 100</span><span>vs avg</span></div>
                ${bars}
                ${rows.length > 1 ? `<div class="sat-chart-legend"><span><i class="is-avg"></i>Average ${avgText}%</span></div>` : ""}
            </div>
            <div class="sat-summary-note mt-2">Entered ${studentAcademicTimelineEscape(dates.join(", "))}</div>
        </section>`;
}

// ------------------------------------------------------------------ journey: grouped event list

/**
 * Events that share an action, time, person and status ("Course added: X" × 6 by the same admin) become one card
 * listing the items, instead of six near-identical cards. Newest group first.
 */
function satGroupedEventsHtml(events){
    var groups = [];
    var byKey = {};
    events.slice().sort(function(a, b){ return b.at - a.at; }).forEach(function(e){
        var title = String(e.title || "");
        var split = title.indexOf(": ");
        var action = split > 0 ? title.slice(0, split) : title;
        var item = split > 0 ? title.slice(split + 2) : null;
        var key = [e.channel, action, e.time, e.actor || "", e.status || "", e.problem ? 1 : 0, e.parent ? 1 : 0].join("|");
        if(!byKey[key]){
            byKey[key] = { action: action, events: [], items: [] };
            groups.push(byKey[key]);
        }
        byKey[key].events.push(e);
        byKey[key].items.push({ label: item, detail: e.detail });
    });
    return groups.map(function(group){
        if(group.events.length === 1 || group.items.some(function(i){ return !i.label; })){
            return group.events.map(satEventCardHtml).join("");
        }
        return satGroupCardHtml(group);
    }).join("");
}

function satGroupCardHtml(group){
    var e = group.events[0];
    var channel = satChannelFor(e.channel);
    var noun = group.items.length + " " + (group.action.toLowerCase().indexOf("course") >= 0 ? "courses" : "items");
    var items = group.items.map(function(item){
        return `<li><span class="sat-group-item-dot" aria-hidden="true"></span>
            <span class="sat-group-item-label" title="${studentAcademicTimelineEscapeAttr(item.label)}">${studentAcademicTimelineEscape(item.label)}</span>
            ${item.detail ? `<span class="sat-group-item-detail">${studentAcademicTimelineEscape(item.detail)}</span>` : ""}</li>`;
    }).join("");
    return `
        <article class="sat-group-card ${e.problem ? "is-problem" : ""}" style="--node-color:${channel.color}">
            <header class="sat-group-head">
                <span class="sat-event-icon"><i class="fa ${satEventIcon(e.channel)}"></i></span>
                <div class="sat-group-head-text">
                    <div class="sat-group-title">${studentAcademicTimelineEscape(group.action)}<span class="sat-group-count">${studentAcademicTimelineEscape(noun)}</span></div>
                    <div class="sat-group-meta">
                        <span><i class="fa fa-clock-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(e.time)}</span>
                        ${e.actor ? `<span><i class="fa fa-user-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(e.actor)}</span>` : ""}
                        ${e.status ? `<span class="sat-event-status">${studentAcademicTimelineEscape(e.status)}</span>` : ""}
                        ${e.parent ? `<span class="sat-event-parent">Parent</span>` : ""}
                    </div>
                </div>
            </header>
            <ul class="sat-group-items">${items}</ul>
        </article>`;
}

// ------------------------------------------------------------------ journey: AI agent call card

function satAiStatusTone(status){
    var text = String(status || "").toLowerCase();
    if(/fail|no.?answer|not answered|busy|reject|skip|cancel/.test(text)){ return "#dc2626"; }
    if(/complet|answer|success|connect|done/.test(text)){ return "#16a34a"; }
    if(/trigger|queue|initiat|progress|pending|schedul|ringing/.test(text)){ return "#2563eb"; }
    return "#64748b";
}

function satFormatSeconds(seconds){
    if(seconds == null){
        return "–";
    }
    var minutes = Math.floor(seconds / 60);
    return minutes ? minutes + "m " + (seconds % 60) + "s" : seconds + "s";
}

function satAiCallCardHtml(event){
    var call = event.metrics || {};
    var recording = satSafeUrl(call.recordingUrl || event.recordingUrl);
    var status = call.status || "Unknown";
    var tone = satAiStatusTone(status);
    var facts = (call.facts || []).map(function(row){
        return `<div class="sat-fact ${row.long ? "is-long" : ""}"><dt>${studentAcademicTimelineEscape(row.label)}</dt><dd>${studentAcademicTimelineEscape(row.value)}</dd></div>`;
    }).join("");
    return `
        <article class="sat-ai-call ${event.problem ? "is-problem" : ""}">
            <header class="sat-ai-head">
                <span class="sat-ai-icon" aria-hidden="true"><i class="fa fa-microphone"></i></span>
                <div class="sat-ai-head-text">
                    <div class="sat-ai-title">${studentAcademicTimelineEscape(event.title)}</div>
                    <div class="sat-ai-sub">${studentAcademicTimelineEscape(event.time)}${call.vendor ? ` · via ${studentAcademicTimelineEscape(call.vendor)}` : ""}</div>
                </div>
            </header>
            <div class="sat-ai-kpis">
                <div><span>Status</span><strong><span class="sat-ai-status" style="--tone:${tone}">${studentAcademicTimelineEscape(status)}</span></strong></div>
                <div><span>Duration</span><strong>${studentAcademicTimelineEscape(satFormatSeconds(call.durationSeconds))}</strong></div>
                <div><span>Recording</span><strong>${recording ? "Available" : "None"}</strong></div>
            </div>
            ${recording ? `
                <div class="sat-ai-audio">
                    <audio controls preload="none" src="${studentAcademicTimelineEscapeAttr(recording)}">Your browser cannot play this recording.</audio>
                    <a href="${studentAcademicTimelineEscapeAttr(recording)}" target="_blank" rel="noopener noreferrer"><i class="fa fa-external-link"></i> Open</a>
                </div>` : `<div class="sat-ai-norec"><i class="fa fa-microphone-slash" aria-hidden="true"></i>No recording was saved for this call.</div>`}
            ${call.headline ? `<div class="sat-ai-headline"><i class="fa fa-calendar" aria-hidden="true"></i>${studentAcademicTimelineEscape(call.headline)}</div>` : ""}
            ${call.summary ? `<div class="sat-panel-section">Summary</div><p class="sat-ai-summary">${studentAcademicTimelineEscape(call.summary)}</p>` : ""}
            ${facts ? `<div class="sat-panel-section">Call details</div><dl class="sat-facts">${facts}</dl>` : ""}
            ${call.transcript ? `<details class="sat-ai-transcript"><summary>Transcript</summary><div>${studentAcademicTimelineEscape(call.transcript)}</div></details>` : ""}
        </article>`;
}

// ------------------------------------------------------------------ journey: rich event detail (loaded on click)

var SAT_DETAIL_ID = /^((ch|zw|zd|wc|wt|em|py|dm|nt|dc|ll|wd|wr)-\d+|wk-lg-\d+-\d+|wk-cl-\d+|mo-at-\d{4}-\d{2})/;
var SAT_DETAIL_TIMEOUT_MS = 20000;
var SAT_TONES = { good: "#16a34a", bad: "#dc2626", warn: "#d97706", info: "#2563eb" };
var satDetailCache = {};

function satHasDetail(event){
    return !!(event && event.id && SAT_DETAIL_ID.test(event.id) && !(event.metrics && event.metrics.series === "aiCall"));
}

/** Detail rows are keyed by their base record: "em-9-o" (opened) and "em-9" (sent) are the same email. */
function satDetailKey(eventId){
    var match = SAT_DETAIL_ID.exec(String(eventId || ""));
    return match ? match[1] : "";
}

function satToneColor(tone){
    return SAT_TONES[tone] || "#64748b";
}

function satLoadDetail(eventId){
    var key = satDetailKey(eventId);
    if(satDetailCache[key]){
        return satDetailCache[key];
    }
    var payload = $.extend({}, studentAcademicTimelineGetPayloadFromUrl(satJourneyState.pageSource || {}), { eventId: key });
    var timeout = new Promise(function(resolve){ setTimeout(function(){ resolve(null); }, SAT_DETAIL_TIMEOUT_MS); });
    var request = Promise.race([getDashboardDataBasedUrlAndPayload(false, false, "enrollment-timeline/event", payload), timeout])
        .then(function(response){
            var data = response && response.pageData;
            if(!data){
                return { error: "This activity took too long to load. Please try again." };
            }
            return data.detail ? { detail: data.detail } : { error: data.error || null, none: !data.error };
        })
        .catch(function(){ return { error: "Unable to load this activity right now." }; });
    satDetailCache[key] = request;
    // A failure is not cached, so opening the event again retries it.
    request.then(function(result){ if(result.error){ delete satDetailCache[key]; } });
    return request;
}

function satDetailSkeletonHtml(){
    var bar = function(cls){ return `<span class="sat-skel ${cls}"></span>`; };
    return `<div class="sat-dt-skeleton" aria-busy="true"><span class="sr-only">Loading details…</span>
        <div class="sat-dt-skeleton-head">${bar("sat-skel-icon")}<div class="sat-skel-lines sat-skel-grow">${bar("sat-skel-line sat-skel-lg sat-skel-w60")}${bar("sat-skel-line sat-skel-w40")}</div></div>
        <div class="sat-dt-skeleton-kpis">${bar("sat-skel-kpi")}${bar("sat-skel-kpi")}${bar("sat-skel-kpi")}</div>
        <div class="sat-skel-lines">${bar("sat-skel-line sat-skel-w90")}${bar("sat-skel-line sat-skel-w80")}${bar("sat-skel-line sat-skel-w50")}</div>
    </div>`;
}

/** Fills a container with the event's detail once it arrives; falls back to the track's own card when there is none. */
function satRenderDetailInto(container, event){
    container.html(satDetailSkeletonHtml());
    satLoadDetail(event.id).then(function(result){
        if(!container.closest("body").length){
            return;
        }
        if(result.detail){
            container.html(satDetailHtml(result.detail, event));
            if(!container.closest(".sat-acc-body").length && !container.is("[data-sat-keep-title]") && result.detail.title){
                $("#satPanelTitle").text(result.detail.title);
            }
            satLoadEmailFrames(container);
        }else if(result.error){
            container.html(`<div class="sat-dt-error"><i class="fa fa-exclamation-circle" aria-hidden="true"></i>${studentAcademicTimelineEscape(result.error)}
                <button type="button" class="sat-dt-retry" data-sat-retry="${studentAcademicTimelineEscapeAttr(event.id)}">Try again</button></div>
                ${satEventCardHtml(event)}`);
        }else{
            container.html(satEventCardHtml(event));
        }
    });
}

function satDetailHtml(d, event){
    if(d.kind === "whatsapp"){
        return satChatOnlyHtml(d, event);
    }
    var channel = satChannelFor(event.channel);
    var renderers = {
        call: satDetailCallHtml, whatsapp: satDetailThreadHtml, whatsappTemplate: satDetailTemplateHtml, email: satDetailEmailHtml,
        payment: satDetailPaymentHtml, demo: satDetailDemoHtml, notice: satDetailNoticeHtml, document: satDetailDocumentHtml,
        leadLog: satDetailLeadLogHtml, withdrawal: satDetailStepsHtml, logins: satDetailLoginsHtml,
        weeklyReport: satDetailWeeklyHtml, classWeek: satDetailClassWeekHtml,
        attendanceMonth: satDetailAttendanceMonthHtml
    };
    var main = renderers[d.kind] ? renderers[d.kind](d, event) : "";
    var kpis = (d.kpis || []).filter(function(k){ return !(d.status && k.label === "Status"); }).map(function(k){
        return `<div class="sat-dt-kpi"><span>${studentAcademicTimelineEscape(k.label)}</span>
            <strong ${k.tone ? `style="color:${satToneColor(k.tone)}"` : ""}>${studentAcademicTimelineEscape(k.value == null ? "–" : k.value)}</strong></div>`;
    }).join("");
    return `
        <article class="sat-dt" style="--node-color:${channel.color};--tone:${satToneColor(d.tone)}">
            <header class="sat-dt-head">
                <span class="sat-dt-icon" aria-hidden="true"><i class="fa ${satEventIcon(event.channel)}"></i></span>
                <div class="sat-dt-sub">${studentAcademicTimelineEscape(d.subtitle || event.time || "")}${d.vendor ? ` · via ${studentAcademicTimelineEscape(d.vendor)}` : ""}</div>
                ${d.status ? `<span class="sat-dt-pill">${studentAcademicTimelineEscape(d.status)}</span>` : ""}
            </header>
            ${kpis ? `<div class="sat-dt-kpis">${kpis}</div>` : ""}
            ${main}
            ${satDetailFactsHtml(d.facts)}
            ${satDetailLinksHtml(d.links)}
        </article>`;
}

function satMaskValue(value){
    var text = String(value || "");
    var at = text.indexOf("@");
    if(at > 0){
        return text.charAt(0) + "•••" + text.slice(at);
    }
    var digits = text.replace(/\D/g, "");
    return digits.length >= 4 ? "•••• " + digits.slice(-4) : "••••";
}

function satMaskedHtml(value){
    return `<button type="button" class="sat-mask" data-sat-reveal="${studentAcademicTimelineEscapeAttr(value)}" title="Click to show">
        <span>${studentAcademicTimelineEscape(satMaskValue(value))}</span><i class="fa fa-eye" aria-hidden="true"></i></button>`;
}

function satDetailFactsHtml(facts){
    if(!facts || !facts.length){
        return "";
    }
    var rows = facts.map(function(f){
        return `<div class="sat-fact ${f.long ? "is-long" : ""}"><dt>${studentAcademicTimelineEscape(f.label)}</dt>
            <dd>${f.mask ? satMaskedHtml(f.value) : studentAcademicTimelineEscape(f.value)}</dd></div>`;
    }).join("");
    return `<dl class="sat-facts sat-dt-facts">${rows}</dl>`;
}

function satDetailLinksHtml(links){
    var safe = (links || []).filter(function(l){ return satSafeUrl(l.url); });
    if(!safe.length){
        return "";
    }
    return `<div class="sat-dt-actions">${safe.map(function(l){
        return `<a class="sat-dt-action" href="${studentAcademicTimelineEscapeAttr(satSafeUrl(l.url))}" target="_blank" rel="noopener noreferrer">
            <i class="fa ${studentAcademicTimelineEscapeAttr(l.icon || "fa-external-link")}" aria-hidden="true"></i>${studentAcademicTimelineEscape(l.label)}</a>`;
    }).join("")}</div>`;
}

// ---- calls

function satDetailCallHtml(d, event){
    var recording = satSafeUrl(d.recordingUrl);
    var player = recording ? `
        <div class="sat-ai-audio">
            <audio controls preload="none" src="${studentAcademicTimelineEscapeAttr(recording)}">Your browser cannot play this recording.</audio>
            <a href="${studentAcademicTimelineEscapeAttr(recording)}" target="_blank" rel="noopener noreferrer"><i class="fa fa-external-link"></i> Open</a>
        </div>` : `<div class="sat-ai-norec"><i class="fa fa-microphone-slash" aria-hidden="true"></i>No recording was saved for this call.</div>`;
    var others = (satJourneyState.pageData.journey && satJourneyState.pageData.journey.events || []).filter(function(e){
        return e.channel === "CALL" && e.id !== event.id && !(e.metrics && e.metrics.series === "aiCall");
    }).sort(function(a, b){ return b.at - a.at; }).slice(0, 8);
    var strip = others.length ? `<div class="sat-panel-section">Other calls with this family</div>
        <div class="sat-dt-calls">${others.map(function(e){
            return `<button type="button" class="sat-dt-call ${e.problem ? "is-problem" : ""}" data-sat-open-event="${studentAcademicTimelineEscapeAttr(e.id)}">
                <i class="fa ${/incoming|received/i.test(e.title) ? "fa-arrow-down" : "fa-arrow-up"}" aria-hidden="true"></i>
                <span><strong>${studentAcademicTimelineEscape(satShortDate(e.time))}</strong>${studentAcademicTimelineEscape(e.status || e.detail || "")}</span>
                ${e.recordingUrl ? `<i class="fa fa-play-circle" title="Has recording" aria-label="Has recording"></i>` : ""}</button>`;
        }).join("")}</div>` : "";
    return player + strip;
}

// ---- WhatsApp

function satDetailThreadHtml(d){
    var lastDay = null;
    var thread = (d.thread || []).map(function(m){
        var parts = String(m.time || "").split(" · ");
        var day = parts[0] || "";
        var separator = day && day !== lastDay ? `<div class="sat-wa-day"><span>${studentAcademicTimelineEscape(day)}</span></div>` : "";
        lastDay = day || lastDay;
        return separator + `<div class="sat-wa-msg ${m.out ? "is-out" : "is-in"} ${m.focus ? "is-focus" : ""}">
            <div class="sat-wa-bubble">
                ${m.broadcast ? `<span class="sat-wa-tag">Template</span>` : ""}
                <div class="sat-wa-text">${studentAcademicTimelineEscape(m.text || "")}</div>
                <div class="sat-wa-meta">${m.out && m.by ? studentAcademicTimelineEscape(m.by) + " · " : ""}${studentAcademicTimelineEscape(parts[1] || m.time || "")}</div>
            </div></div>`;
    }).join("");
    return `<div class="sat-wa-thread" data-sat-scroll-focus>${thread || `<div class="sat-dt-empty">No messages found around this one.</div>`}</div>
        ${d.threadNote ? `<div class="sat-dt-note">${studentAcademicTimelineEscape(d.threadNote)}</div>` : ""}`;
}

/** A chat needs nothing around it: just the conversation, with whose number it is on one quiet line. */
function satChatOnlyHtml(d, event){
    var number = (d.facts || []).find(function(f){ return f.label === "Number"; });
    return `<article class="sat-dt sat-dt-chat" style="--node-color:${satChannelFor(event.channel).color}">
        ${number ? `<div class="sat-dt-chat-with"><i class="fa fa-whatsapp" aria-hidden="true"></i>Chat with ${satMaskedHtml(number.value)}</div>` : ""}
        ${satDetailThreadHtml(d)}
    </article>`;
}

function satDetailTemplateHtml(d){
    return `<div class="sat-panel-section">${studentAcademicTimelineEscape(d.messageNote || "Message")}</div>
        ${d.message ? `<div class="sat-wa-thread"><div class="sat-wa-msg is-out"><div class="sat-wa-bubble"><div class="sat-wa-text">${studentAcademicTimelineEscape(d.message)}</div></div></div></div>`
            : `<div class="sat-dt-empty"><i class="fa fa-whatsapp" aria-hidden="true"></i> The delivered text was not found; only the template name is stored.</div>`}`;
}

// ---- email

function satDetailEmailHtml(d){
    var body = d.bodyPayload
        ? `<div class="sat-dt-mail"><iframe title="Email content" sandbox="allow-same-origin allow-popups" referrerpolicy="no-referrer"
                data-sat-email-frame="${studentAcademicTimelineEscapeAttr(d.bodyPayload)}"></iframe></div>`
        : `<div class="sat-dt-empty"><i class="fa fa-lock" aria-hidden="true"></i>${studentAcademicTimelineEscape(d.bodyDenied || "Email content is not available.")}</div>`;
    var timeline = (d.timeline || []).map(function(t){
        return `<li style="--tone:${satToneColor(t.tone)}"><span class="sat-dt-tl-dot" aria-hidden="true"></span>
            <div><strong>${studentAcademicTimelineEscape(t.label)}</strong><span>${studentAcademicTimelineEscape(t.time || "")}</span>
            ${t.detail ? `<em>${studentAcademicTimelineEscape(t.detail)}</em>` : ""}</div></li>`;
    }).join("");
    var recipients = (d.recipients || []).map(function(r){
        return `<tr><td>${r.email ? satMaskedHtml(r.email) : "–"}${r.type ? `<span class="sat-dt-mini">${studentAcademicTimelineEscape(r.type)}</span>` : ""}</td>
            <td><span class="sat-dt-badge" style="--tone:${satToneColor(r.tone)}">${studentAcademicTimelineEscape(r.status || "Sent")}</span>
                ${r.reason ? `<div class="sat-dt-mini">${studentAcademicTimelineEscape(r.reason)}</div>` : ""}</td>
            <td>${r.opens || 0}${r.machineOpens ? `<div class="sat-dt-mini">${r.machineOpens} automatic</div>` : ""}</td>
            <td>${r.clicks || 0}</td></tr>`;
    }).join("");
    var attachments = (d.attachments || []).map(function(name){
        return `<span class="sat-dt-chip"><i class="fa fa-paperclip" aria-hidden="true"></i>${studentAcademicTimelineEscape(name)}</span>`;
    }).join("");
    return `<div class="sat-panel-section">Email</div>${body}
        ${attachments ? `<div class="sat-dt-chips">${attachments}</div>` : ""}
        ${timeline ? `<div class="sat-panel-section">Delivery timeline</div><ul class="sat-dt-tl">${timeline}</ul>` : ""}
        ${recipients ? `<div class="sat-panel-section">Family recipients</div>
            <div class="sat-dt-table-wrap"><table class="sat-dt-table"><thead><tr><th>Recipient</th><th>Delivery</th><th>Opens</th><th>Clicks</th></tr></thead>
            <tbody>${recipients}</tbody></table></div>` : ""}
        ${d.otherRecipients ? `<div class="sat-dt-note">Also sent to ${d.otherRecipients} other ${d.otherRecipients === 1 ? "person" : "people"} outside this family.</div>` : ""}`;
}

function satLoadEmailFrames(container){
    container.find("[data-sat-email-frame]").each(function(){
        var frame = $(this);
        if(typeof BASE_URL === "undefined" || typeof UNIQUEUUID === "undefined" || typeof SCHOOL_ID === "undefined"){
            frame.closest(".sat-dt-mail").replaceWith(`<div class="sat-dt-empty">Email preview is not available on this page.</div>`);
            return;
        }
        frame.attr("src", BASE_URL + CONTEXT_PATH + UNIQUEUUID + "/dashboard/email-content/" + SCHOOL_ID
            + "?payload=" + encodeURIComponent(frame.attr("data-sat-email-frame")));
    });
    var focus = container.find("[data-sat-scroll-focus] .is-focus").get(0);
    if(focus){
        var thread = focus.parentNode;
        thread.scrollTop = Math.max(0, focus.offsetTop - thread.offsetTop - 60);
    }
}

// ---- payments

function satDetailPaymentHtml(d){
    var receipt = d.receiptPayId && typeof BASE_URL !== "undefined" && typeof SCHOOL_UUID !== "undefined"
        ? BASE_URL + CONTEXT_PATH + SCHOOL_UUID + "/fee-receipt-pdf?payId=" + encodeURIComponent(d.receiptPayId) : "";
    return `${d.refund ? `<div class="sat-dt-banner is-warn"><i class="fa fa-undo" aria-hidden="true"></i>
            Refunded${d.refund.time ? " on " + studentAcademicTimelineEscape(d.refund.time) : ""}${d.refund.id ? " · Refund id " + studentAcademicTimelineEscape(d.refund.id) : ""}</div>` : ""}
        ${receipt ? `<div class="sat-dt-actions"><a class="sat-dt-action is-primary" href="${studentAcademicTimelineEscapeAttr(receipt)}" target="_blank" rel="noopener noreferrer">
            <i class="fa fa-file-pdf-o" aria-hidden="true"></i>Download receipt</a></div>` : ""}`;
}

// ---- demos

function satDetailDemoHtml(d){
    return (d.blocks || []).map(function(b, i){
        return `<details class="sat-dt-block" ${i === 0 ? "open" : ""}><summary>${studentAcademicTimelineEscape(b.title)}</summary>
            <p>${studentAcademicTimelineEscape(b.text)}</p></details>`;
    }).join("") || `<div class="sat-dt-empty">No summary was recorded for this session.</div>`;
}

// ---- notices

function satDetailNoticeHtml(d){
    var channels = (d.channels || []).map(function(c){
        return `<div class="sat-dt-channel" style="--tone:${satToneColor(c.tone)}"><strong>${studentAcademicTimelineEscape(c.channel || "")}</strong>
            <span class="sat-dt-badge">${studentAcademicTimelineEscape(c.status || "")}</span>
            <em>${studentAcademicTimelineEscape(c.time || "")}${c.reason ? " · " + studentAcademicTimelineEscape(c.reason) : ""}</em></div>`;
    }).join("");
    var ack = d.acknowledgement ? `<div class="sat-panel-section">Acknowledgement</div>
        <div class="sat-dt-ack" style="--tone:${satToneColor(d.acknowledgement.tone)}">
            <div class="sat-dt-ack-state"><i class="fa ${d.acknowledgement.time ? "fa-check-circle" : "fa-clock-o"}" aria-hidden="true"></i>
                ${studentAcademicTimelineEscape(d.acknowledgement.action)}${d.acknowledgement.time ? " · " + studentAcademicTimelineEscape(d.acknowledgement.time) : ""}</div>
            ${d.acknowledgement.declaration ? `<p>${studentAcademicTimelineEscape(d.acknowledgement.declaration)}</p>` : ""}
            <div class="sat-dt-mini">${[d.acknowledgement.deadline ? "Deadline " + d.acknowledgement.deadline : "", d.acknowledgement.device || "", d.acknowledgement.location || ""]
                .filter(Boolean).map(studentAcademicTimelineEscape).join(" · ")}</div>
        </div>` : "";
    var responses = (d.responses || []).map(function(r){
        return `<div class="sat-fact"><dt>${studentAcademicTimelineEscape(r.label)}</dt><dd>${studentAcademicTimelineEscape(r.value)}</dd></div>`;
    }).join("");
    return `${d.body ? `<div class="sat-panel-section">Message</div><div class="sat-dt-text">${studentAcademicTimelineEscape(d.body)}</div>` : ""}
        ${satDetailLinksHtml(d.attachments)}
        ${channels ? `<div class="sat-panel-section">Sent on</div><div class="sat-dt-channels">${channels}</div>` : ""}
        ${ack}
        ${responses ? `<div class="sat-panel-section">Their answers</div><dl class="sat-facts">${responses}</dl>` : ""}`;
}

// ---- documents

function satDetailDocumentHtml(d){
    var url = satSafeUrl(d.fileUrl);
    if(!url){
        return `<div class="sat-dt-empty"><i class="fa fa-file-o" aria-hidden="true"></i>No file is attached to this document.</div>`;
    }
    var name = studentAcademicTimelineEscape(d.fileName || "Document");
    var preview = /\.(png|jpe?g|gif|webp)(\?|$)/i.test(url)
        ? `<img src="${studentAcademicTimelineEscapeAttr(url)}" alt="${name}" loading="lazy">`
        : /\.pdf(\?|$)/i.test(url) ? `<iframe title="${name}" src="${studentAcademicTimelineEscapeAttr(url)}#toolbar=0" loading="lazy"></iframe>`
        : `<div class="sat-dt-empty"><i class="fa fa-file-text-o" aria-hidden="true"></i>No preview for this file type.</div>`;
    return `<div class="sat-panel-section">Preview</div><div class="sat-dt-doc">${preview}</div>
        <div class="sat-dt-actions"><a class="sat-dt-action is-primary" href="${studentAcademicTimelineEscapeAttr(url)}" target="_blank" rel="noopener noreferrer">
        <i class="fa fa-external-link" aria-hidden="true"></i>Open ${name}</a></div>`;
}

// ---- lead updates, requests, logins

function satDetailLeadLogHtml(d){
    if(!(d.changes || []).length){
        return `<div class="sat-dt-empty">Saved with no field changes.</div>`;
    }
    var rows = d.changes.map(function(c){
        var from = c.from == null ? `<span class="sat-dt-none">empty</span>` : c.mask ? satMaskedHtml(c.from) : studentAcademicTimelineEscape(c.from);
        var to = c.to == null ? `<span class="sat-dt-none">cleared</span>` : c.mask ? satMaskedHtml(c.to) : studentAcademicTimelineEscape(c.to);
        return `<tr><th>${studentAcademicTimelineEscape(c.field)}</th>${d.firstRecord ? "" : `<td class="is-from">${from}</td><td class="sat-dt-arrow" aria-hidden="true">→</td>`}<td class="is-to">${to}</td></tr>`;
    }).join("");
    return `<div class="sat-panel-section">${d.firstRecord ? "Initial values" : "What changed"}</div>
        <div class="sat-dt-table-wrap"><table class="sat-dt-table sat-dt-diff"><tbody>${rows}</tbody></table></div>`;
}

function satDetailStepsHtml(d){
    return `<div class="sat-panel-section">Progress</div><ol class="sat-dt-steps">${(d.steps || []).map(function(s){
        return `<li class="${s.done ? "is-done" : ""}"><span class="sat-dt-step-dot" aria-hidden="true"><i class="fa ${s.done ? "fa-check" : "fa-circle-o"}"></i></span>
            <div><strong>${studentAcademicTimelineEscape(s.label)}</strong><span>${studentAcademicTimelineEscape(s.time || "Not yet")}</span>
            ${s.note ? `<em>${studentAcademicTimelineEscape(s.note)}</em>` : ""}</div></li>`;
    }).join("")}</ol>`;
}

function satDetailLoginsHtml(d){
    var rows = (d.sessions || []).map(function(s){
        return `<tr><td>${studentAcademicTimelineEscape(s.login || "–")}</td><td>${studentAcademicTimelineEscape(s.duration || "–")}</td>
            <td>${studentAcademicTimelineEscape(s.country || "–")}</td><td>${studentAcademicTimelineEscape(s.device || "–")}</td></tr>`;
    }).join("");
    return rows ? `<div class="sat-panel-section">Sessions</div><div class="sat-dt-table-wrap"><table class="sat-dt-table">
        <thead><tr><th>Logged in</th><th>Length</th><th>Country</th><th>Device</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div class="sat-dt-empty">No login sessions found for this week.</div>`;
}

// ---- classes attended in one week

function satDetailClassWeekHtml(d){
    if(!(d.classes || []).length){
        return `<div class="sat-dt-empty"><i class="fa fa-video-camera" aria-hidden="true"></i>No class joins were recorded this week.</div>`;
    }
    var days = [];
    var byDay = {};
    d.classes.forEach(function(c){
        var day = String(c.day || "").split(" · ")[0] || "Unknown day";
        if(!byDay[day]){
            byDay[day] = [];
            days.push(day);
        }
        byDay[day].push(c);
    });
    return `<div class="sat-panel-section">Classes attended</div>` + days.map(function(day){
        return `<div class="sat-cw-day"><div class="sat-cw-date">${studentAcademicTimelineEscape(day)}</div><ul class="sat-cw-list">${byDay[day].map(function(c){
            var flags = [
                c.late ? `<span class="is-warn">${studentAcademicTimelineEscape(c.late)}</span>` : "",
                c.early ? `<span class="is-warn">${studentAcademicTimelineEscape(c.early)}</span>` : "",
                c.joins > 1 ? `<span>Rejoined ${c.joins - 1}×</span>` : "",
                c.platform ? `<span>${studentAcademicTimelineEscape(c.platform)}</span>` : ""
            ].join("");
            return `<li class="sat-cw-class">
                <div class="sat-wr-head"><strong>${studentAcademicTimelineEscape(c.title)}</strong>
                    <span class="sat-wr-score" style="--tone:${c.late || c.early ? SAT_TONES.warn : SAT_TONES.good}">${studentAcademicTimelineEscape(c.duration)}</span></div>
                <div class="sat-cw-times">
                    ${c.scheduled ? `<span><i class="fa fa-calendar-o" aria-hidden="true"></i>Scheduled ${studentAcademicTimelineEscape(c.scheduled)}</span>` : ""}
                    ${c.joined ? `<span><i class="fa fa-sign-in" aria-hidden="true"></i>Joined ${studentAcademicTimelineEscape(c.joined)}${c.left ? " · left " + studentAcademicTimelineEscape(c.left) : ""}</span>` : ""}
                </div>
                ${c.presence != null ? satBarHtml("In class", c.presence, c.presence >= 80 ? SAT_TONES.good : c.presence >= 50 ? SAT_TONES.warn : SAT_TONES.bad) : ""}
                ${flags ? `<div class="sat-wr-meta">${flags}</div>` : ""}
            </li>`;
        }).join("")}</ul></div>`;
    }).join("");
}

// ---- one month of attendance

var SAT_ATTENDANCE_STATUS = {
    PRESENT: { label: "Present", tone: "good", icon: "fa-check" },
    ABSENT: { label: "Absent", tone: "bad", icon: "fa-times" },
    NOT_HELD: { label: "Not conducted", tone: null, icon: "fa-minus" },
    UPCOMING: { label: "Upcoming", tone: "info", icon: "fa-clock-o" }
};

function satDetailAttendanceMonthHtml(d){
    var classes = d.classes || [];
    if(!classes.length){
        return `<div class="sat-dt-empty"><i class="fa fa-calendar-o" aria-hidden="true"></i>No classes were scheduled this month.</div>`;
    }
    var present = classes.filter(function(c){ return c.status === "PRESENT"; }).length;
    var absent = classes.filter(function(c){ return c.status === "ABSENT"; }).length;
    var held = present + absent;
    var split = held ? `<div class="sat-am-split" role="img" aria-label="${present} present, ${absent} absent">
            <i style="width:${present * 100 / held}%;background:${SAT_TONES.good}"></i><i style="width:${absent * 100 / held}%;background:${SAT_TONES.bad}"></i></div>
        <div class="sat-am-legend"><span><i style="background:${SAT_TONES.good}"></i>${present} present</span><span><i style="background:${SAT_TONES.bad}"></i>${absent} absent</span></div>` : "";
    var filter = absent ? `<label class="sat-am-filter"><input type="checkbox" data-sat-absent-only> Show only missed classes</label>` : "";
    var days = [];
    var byDay = {};
    classes.forEach(function(c){
        var day = String(c.day || "").split(" · ")[0] || "Unknown day";
        if(!byDay[day]){ byDay[day] = []; days.push(day); }
        byDay[day].push(c);
    });
    var list = days.map(function(day){
        return `<div class="sat-cw-day" data-sat-am-day><div class="sat-cw-date">${studentAcademicTimelineEscape(day)}</div><ul class="sat-cw-list">${byDay[day].map(function(c){
            var status = SAT_ATTENDANCE_STATUS[c.status] || SAT_ATTENDANCE_STATUS.NOT_HELD;
            var flags = [
                c.late ? `<span class="is-warn">${studentAcademicTimelineEscape(c.late)}</span>` : "",
                c.early ? `<span class="is-warn">${studentAcademicTimelineEscape(c.early)}</span>` : "",
                c.kind ? `<span>${studentAcademicTimelineEscape(c.kind)}</span>` : "",
                c.teacher ? `<span><i class="fa fa-user-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(c.teacher)}</span>` : ""
            ].join("");
            return `<li class="sat-cw-class sat-am-class is-${String(c.status).toLowerCase()}" data-sat-am-status="${studentAcademicTimelineEscapeAttr(c.status)}">
                <div class="sat-wr-head"><strong>${studentAcademicTimelineEscape(c.course)}</strong>
                    <span class="sat-wr-score" style="--tone:${satToneColor(status.tone)}"><i class="fa ${status.icon}" aria-hidden="true"></i> ${status.label}</span></div>
                <div class="sat-cw-times">
                    ${c.scheduled ? `<span><i class="fa fa-calendar-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(c.scheduled)}</span>` : ""}
                    ${c.joined ? `<span><i class="fa fa-sign-in" aria-hidden="true"></i>Joined ${studentAcademicTimelineEscape(c.joined)}${c.left ? " · left " + studentAcademicTimelineEscape(c.left) : ""}${c.duration ? " · " + studentAcademicTimelineEscape(c.duration) : ""}</span>` : ""}
                </div>
                ${flags ? `<div class="sat-wr-meta">${flags}</div>` : ""}
            </li>`;
        }).join("")}</ul></div>`;
    }).join("");
    return `${split}
        <div class="sat-panel-section sat-am-head">Classes this month ${filter}</div>
        <div class="sat-am-list">${list}</div>
        ${d.note ? `<div class="sat-dt-note">${studentAcademicTimelineEscape(d.note)}</div>` : ""}`;
}

// ---- weekly progress reports

var SAT_LIGHT_LABELS = { good: "On track", warn: "Slightly behind", bad: "Behind", info: "Noted" };

function satBarHtml(label, value, tone){
    if(value == null){
        return "";
    }
    var width = Math.max(0, Math.min(100, value));
    return `<div class="sat-wr-bar"><span>${studentAcademicTimelineEscape(label)}</span>
        <div class="sat-wr-track" role="img" aria-label="${studentAcademicTimelineEscapeAttr(label + " " + value + "%")}"><i style="width:${width}%;background:${tone}"></i></div>
        <strong>${value}%</strong></div>`;
}

function satScoreTone(score){
    return score == null ? "#94a3b8" : score >= 70 ? SAT_TONES.good : score >= 50 ? SAT_TONES.warn : SAT_TONES.bad;
}

function satLightHtml(label, tone, note){
    if(!tone){
        return "";
    }
    return `<span class="sat-wr-light" style="--tone:${satToneColor(tone)}" ${note ? `title="${studentAcademicTimelineEscapeAttr(note)}"` : ""}>
        <i aria-hidden="true"></i>${studentAcademicTimelineEscape(label)}: ${studentAcademicTimelineEscape(SAT_LIGHT_LABELS[tone] || "")}</span>`;
}

function satDetailWeeklyHtml(d){
    if(!(d.courses || []).length){
        return `<div class="sat-dt-empty"><i class="fa fa-file-text-o" aria-hidden="true"></i>${d.blank ? "This week's report was blank: no course activity was recorded." : "No course figures were stored for this report."}</div>`;
    }
    var rows = d.courses.map(function(c){
        var meta = [
            c.time ? `<span><i class="fa fa-clock-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(c.time)}</span>` : "",
            c.lessons ? `<span><i class="fa fa-book" aria-hidden="true"></i>${studentAcademicTimelineEscape(c.lessons)} lessons</span>` : "",
            c.teacher ? `<span><i class="fa fa-user-o" aria-hidden="true"></i>${studentAcademicTimelineEscape(c.teacher)}</span>` : "",
            c.late ? `<span class="is-warn">${c.late} late</span>` : "",
            c.failed ? `<span class="is-bad">${c.failed} failed</span>` : ""
        ].join("");
        var lights = satLightHtml("Pace", c.pace, c.paceNote) + satLightHtml("Performance", c.performance, c.performanceNote);
        return `<li class="sat-wr-course">
            <div class="sat-wr-head"><strong>${studentAcademicTimelineEscape(c.course || "Course")}</strong>
                ${c.score != null ? `<span class="sat-wr-score" style="--tone:${satScoreTone(c.score)}">${c.score}%${c.grade ? " · " + studentAcademicTimelineEscape(c.grade) : ""}</span>` : ""}</div>
            ${satBarHtml("Completed", c.complete, "var(--node-color)")}
            ${lights ? `<div class="sat-wr-lights">${lights}</div>` : ""}
            ${meta ? `<div class="sat-wr-meta">${meta}</div>` : ""}
            ${c.paceNote || c.performanceNote ? `<div class="sat-dt-mini">${studentAcademicTimelineEscape([c.paceNote, c.performanceNote].filter(Boolean).join(" · "))}</div>` : ""}
        </li>`;
    }).join("");
    return `<div class="sat-panel-section">Courses this week</div><ul class="sat-wr-list">${rows}</ul>`;
}

// ---- bubbles: one expandable row per event, the first one open

function satAccordionHtml(events){
    return `<div class="sat-acc-list">${events.slice().sort(function(a, b){ return b.at - a.at; }).map(function(e, i){
        var channel = satChannelFor(e.channel);
        return `<details class="sat-acc ${e.problem ? "is-problem" : ""}" style="--node-color:${channel.color}" data-sat-acc="${studentAcademicTimelineEscapeAttr(e.id)}" ${i === 0 ? "open" : ""}>
            <summary><span class="sat-event-icon"><i class="fa ${satEventIcon(e.channel)}"></i></span>
                <span class="sat-acc-text"><strong>${studentAcademicTimelineEscape(e.title)}</strong>
                <span>${studentAcademicTimelineEscape(e.time)}${e.status ? " · " + studentAcademicTimelineEscape(e.status) : ""}${e.parent ? " · Parent" : ""}</span></span>
                <i class="fa fa-chevron-down sat-acc-caret" aria-hidden="true"></i></summary>
            <div class="sat-acc-body"></div></details>`;
    }).join("")}</div>`;
}

function satOpenAccordion(details){
    var body = $(details).children(".sat-acc-body");
    if(!details.open || body.attr("data-loaded")){
        return;
    }
    body.attr("data-loaded", "1");
    var id = $(details).attr("data-sat-acc");
    var event = satFindEvent(id);
    if(event){
        satRenderDetailInto(body, event);
    }
}

/** The newest chat message in a bubble; its conversation covers the bubble's messages. */
function satChatAnchor(events){
    return (events || []).filter(function(e){ return /^wc-\d+/.test(e.id); })
        .sort(function(a, b){ return b.at - a.at; })[0] || null;
}

function satFindEvent(id){
    var events = satJourneyState.pageData.journey && satJourneyState.pageData.journey.events || [];
    for(var i = 0; i < events.length; i++){
        if(events[i].id === id){
            return events[i];
        }
    }
    return null;
}

/** Opens one event in the panel on its own, e.g. from the "other calls" strip. */
function satOpenEvent(event){
    $("#satPanelTitle").text(event.title);
    var body = $("<div></div>");
    $("#satPanelBody").empty().append(body).scrollTop(0);
    satRenderDetailInto(body, event);
}

function satSafeUrl(url){
    var value = $.trim(String(url || ""));
    return /^https?:\/\//i.test(value) ? value : "";
}

function satMilestonePanelHtml(milestone){
    var status = String(milestone.status || "PENDING");
    var statusLabel = { DONE: "Reached", CURRENT: "In progress", PENDING: "Ahead", WITHDRAWN: "Withdrawn" }[status] || status;
    var html = `
        <div class="sat-panel-meta">
            <span class="sat-status sat-status-${studentAcademicTimelineEscapeAttr(status.toLowerCase())}">${studentAcademicTimelineEscape(statusLabel)}</span>
            ${milestone.time ? `<span>${studentAcademicTimelineEscape(milestone.time)}</span>` : ""}
        </div>`;
    if((milestone.details || []).length){
        html += `<dl class="sat-facts">` + milestone.details.map(function(row){
            return `<div class="sat-fact ${row.long ? "is-long" : ""}"><dt>${studentAcademicTimelineEscape(row.label)}</dt><dd>${studentAcademicTimelineEscape(row.value)}</dd></div>`;
        }).join("") + `</dl>`;
    }else if(milestone.phase === "LEAD"){
        html += `<div class="sat-summary-note">No further details were recorded for this stop.</div>`;
    }
    if((milestone.subSteps || []).length){
        html += `<div class="sat-panel-section">Onboarding checks</div><div class="sat-substeps">` + milestone.subSteps.map(function(step){
            var done = step.status === "DONE";
            return `<div class="sat-substep ${done ? "is-done" : ""}"><i class="fa ${done ? "fa-check-circle" : "fa-circle-o"}"></i>${studentAcademicTimelineEscape(step.title)}${step.time ? `<span>${studentAcademicTimelineEscape(String(step.time).split(" · ")[0])}</span>` : ""}</div>`;
        }).join("") + `</div>`;
    }
    if(milestone.studentStandardId){
        html += satGradeDetailsHtml(milestone.studentStandardId);
    }
    return html;
}

function satGradeDetailsHtml(studentStandardId){
    var journey = satJourneyState.pageData.journey || {};
    var grade = (journey.grades || []).find(function(item){ return item.studentStandardId === studentStandardId; });
    if(!grade){
        return "";
    }
    var html = `<div class="sat-panel-section">${studentAcademicTimelineEscape(grade.label)} <span class="sat-status sat-status-${studentAcademicTimelineEscapeAttr(String(grade.status).toLowerCase())}">${studentAcademicTimelineEscape(grade.statusLabel)}</span></div>`;
    if(grade.gpa){
        html += `<div class="sat-panel-stat">GPA <strong>${studentAcademicTimelineEscape(grade.gpa)}</strong></div>`;
    }
    var courses = grade.courses || [];
    if(courses.length){
        html += `<div class="sat-table-wrap"><table class="table sat-table"><thead><tr><th>Course</th><th>Progress</th><th>Score</th><th>Grade</th></tr></thead><tbody>`
            + courses.map(function(course){
                var progress = Math.max(0, Math.min(100, course.progress || 0));
                return `<tr><td>${studentAcademicTimelineEscape(course.course)}</td>
                    <td><div class="sat-mini-progress"><div style="width:${progress}%"></div></div><span class="sat-mini-progress-label">${progress}%</span></td>
                    <td>${course.score != null ? studentAcademicTimelineEscape(course.score) : "-"}</td>
                    <td>${course.grade ? `<span class="sat-grade-pill">${studentAcademicTimelineEscape(course.grade)}</span>` : "-"}</td></tr>`;
            }).join("") + `</tbody></table></div>`;
    }
    var fees = grade.fees || {};
    if((fees.instalments || []).length || fees.paid > 0){
        html += `<div class="sat-panel-section">Fees</div>
            <div class="sat-fee-summary">
                <div><span>Paid</span><strong class="is-paid">${studentAcademicTimelineEscape(fees.paidLabel)}</strong></div>
                <div><span>Pending</span><strong class="is-pending">${studentAcademicTimelineEscape(fees.pendingLabel)}</strong></div>
                <div><span>Total</span><strong>${studentAcademicTimelineEscape(fees.dueLabel)}</strong></div>
            </div>`;
        if((fees.instalments || []).length){
            html += `<div class="sat-table-wrap"><table class="table sat-table"><thead><tr><th>Payment</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>`
                + fees.instalments.map(function(row){
                    return `<tr><td>${studentAcademicTimelineEscape(studentAcademicTimelineFormatFeePaymentLabel(row.label))}</td><td>${studentAcademicTimelineEscape(row.amount)}</td>
                        <td><span class="sat-status sat-status-${row.status === "Paid" ? "done" : "pending"}">${studentAcademicTimelineEscape(row.status)}</span></td>
                        <td>${studentAcademicTimelineEscape(row.date || "-")}</td></tr>`;
                }).join("") + `</tbody></table></div>`;
        }
    }
    var academicItem = (satJourneyState.pageData.timeline || []).find(function(item){ return item.id === "academic-" + studentStandardId; });
    if(academicItem && (academicItem.documents || []).length){
        html += studentAcademicTimelineDocumentsHtml(academicItem.documents);
    }
    return html;
}

// ------------------------------------------------------------------ shared helpers

function studentAcademicTimelineFormatFeePaymentLabel(value){
    return $.trim(String(value || "")
        .replace(/<sup>\s*(st|nd|rd|th)\s*<\/sup>/gi, "$1")
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " "));
}

function studentAcademicTimelineDocumentsHtml(documents){
    satJourneyState.documents = documents || [];
    var cards = satJourneyState.documents.map(function(documentItem, index){
        var view = studentAcademicTimelineEscapeAttr(documentItem.viewActionUrl || "");
        return `
            <div class="sat-doc-card">
                <button type="button" class="sat-doc-thumb is-loading" data-sat-doc-thumb="${index}"
                        onclick="studentAcademicTimelineOpenDocument('${view}', false)"
                        aria-label="${studentAcademicTimelineEscapeAttr("Open " + documentItem.name)}">
                    <span class="sat-doc-thumb-status"><i class="fa fa-spinner fa-spin"></i></span>
                    <iframe title="${studentAcademicTimelineEscapeAttr(documentItem.name + " preview")}" tabindex="-1" aria-hidden="true"></iframe>
                </button>
                <div class="sat-doc-card-name">${studentAcademicTimelineEscape(documentItem.name)}</div>
                <div class="sat-doc-meta">${studentAcademicTimelineEscape(documentItem.issuedOn)} • ${studentAcademicTimelineEscape(documentItem.code)}</div>
                <div class="sat-doc-actions">
                    <a href="javascript:void(0)" title="Open in new tab" onclick="studentAcademicTimelineOpenDocument('${view}', false)"><i class="fa fa-external-link"></i></a>
                    <a href="javascript:void(0)" title="Download" onclick="studentAcademicTimelineOpenDocument('${studentAcademicTimelineEscapeAttr(documentItem.downloadActionUrl || "")}', true)"><i class="fa fa-download"></i></a>
                </div>
            </div>`;
    }).join("");
    return `
        <div class="sat-subcard">
            <div class="sat-subcard-title">Documents issued</div>
            <div class="sat-doc-grid">${cards}</div>
        </div>`;
}

/** Same URL getAsPost opens for the view icon, so the certificate page renders inside the frame instead of a new tab. */
function satDocumentFrameUrl(actionUrl){
    if(!actionUrl || typeof parseUrlToJson !== "function" || typeof encode !== "function" || typeof UNIQUEUUID === "undefined"){
        return "";
    }
    return BASE_URL + CONTEXT_PATH + SCHOOL_UUID + actionUrl.split("?")[0] + "/" + UNIQUEUUID
        + "?payload=" + encode(JSON.stringify(parseUrlToJson(actionUrl)));
}

function satLoadDocumentThumbs(){
    var thumbs = $("#satPanel [data-sat-doc-thumb]");
    if(thumbs.length < 1){
        return;
    }
    // Panel slides in over 220ms; measure after it has its final width.
    setTimeout(function(){
        thumbs.each(function(){
            var thumb = $(this);
            var documentItem = satJourneyState.documents[parseInt(thumb.attr("data-sat-doc-thumb"), 10)];
            var url = documentItem ? satDocumentFrameUrl(documentItem.viewActionUrl) : "";
            if(!url){
                thumb.removeClass("is-loading").addClass("is-empty").find(".sat-doc-thumb-status").html('<i class="fa fa-file-text-o"></i>');
                return;
            }
            var frame = thumb.find("iframe");
            var scale = thumb.width() / SAT_DOC_PAGE_WIDTH;
            frame.css({ width: SAT_DOC_PAGE_WIDTH + "px", height: (thumb.height() / scale) + "px", transform: "scale(" + scale + ")" });
            frame.off("load").on("load", function(){ thumb.removeClass("is-loading"); });
            frame.attr("src", url);
        });
    }, 240);
}

function studentAcademicTimelineOpenDocument(actionUrl, isDownload){
    if(!actionUrl){
        return;
    }
    if(typeof getAsPost === "function"){
        getAsPost(actionUrl);
        return;
    }
    var targetUrl = actionUrl;
    if(actionUrl.charAt(0) === "/"){
        targetUrl = (typeof BASE_URL !== "undefined" ? BASE_URL : window.location.origin + "/")
            + (typeof CONTEXT_PATH !== "undefined" ? CONTEXT_PATH : "")
            + (typeof SCHOOL_UUID !== "undefined" ? SCHOOL_UUID : "")
            + actionUrl;
    }
    window.open(targetUrl, isDownload ? "_self" : "_blank");
}

function studentAcademicTimelineEscapeAttr(value){
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/'/g, "&#39;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function studentAcademicTimelineEscape(value){
    return $("<div>").text(value == null ? "" : value).html();
}

function studentAcademicTimelineBindEvents(){
    var root = $(".student-academic-timeline");
    root.off(".sat");
    root.on("click.sat", "[data-sat-node]", function(){
        satHideHovercard();
        satOpenPanel(parseInt($(this).attr("data-sat-node"), 10));
    });
    root.on("mouseenter.sat focusin.sat", "[data-sat-node]", function(){
        satShowHovercard(this);
        satPrefetchNode(parseInt($(this).attr("data-sat-node"), 10));
    });
    root.on("mouseleave.sat focusout.sat", "[data-sat-node]", function(){
        satHideHovercard();
        clearTimeout(satJourneyState.prefetchTimer);
    });
    root.on("click.sat", "[data-sat-filter]", function(){
        var key = $(this).attr("data-sat-filter");
        satJourneyState.filters[key] = !satJourneyState.filters[key];
        $(this).toggleClass("is-on", satJourneyState.filters[key]).attr("aria-pressed", String(satJourneyState.filters[key]));
        satRenderTrack();
    });
    root.on("click.sat", "[data-sat-close], #satPanelBackdrop", satClosePanel);
    // "toggle" does not bubble, so delegated listening goes through the summary click instead.
    root.on("click.sat", "details[data-sat-acc] > summary", function(){
        var details = this.parentNode;
        setTimeout(function(){ satOpenAccordion(details); }, 0);
    });
    root.on("change.sat", "[data-sat-absent-only]", function(){
        var list = $(this).closest(".sat-dt").find(".sat-am-list");
        list.toggleClass("is-absent-only", this.checked);
        list.find("[data-sat-am-day]").each(function(){
            $(this).toggle(!this.parentNode.classList.contains("is-absent-only") || $(this).find('[data-sat-am-status="ABSENT"]').length > 0);
        });
    });
    root.on("click.sat", "[data-sat-reveal]", function(){
        $(this).replaceWith(`<span class="sat-revealed">${studentAcademicTimelineEscape($(this).attr("data-sat-reveal"))}</span>`);
    });
    root.on("click.sat", "[data-sat-open-event]", function(){
        var event = satFindEvent($(this).attr("data-sat-open-event"));
        if(event){ satOpenEvent(event); }
    });
    root.on("click.sat", "[data-sat-retry]", function(){
        var event = satFindEvent($(this).attr("data-sat-retry"));
        var host = $(this).closest(".sat-acc-body, [data-sat-detail-host], #satPanelBody > div");
        if(event && host.length){ satRenderDetailInto(host, event); }
    });
    $(document).off("keydown.sat").on("keydown.sat", function(event){
        if(event.key === "Escape"){
            satClosePanel();
        }
    });
    $(window).off("resize.sat").on("resize.sat", function(){
        clearTimeout(satJourneyState.resizeTimer);
        satJourneyState.resizeTimer = setTimeout(satRenderTrack, 150);
    });
}
