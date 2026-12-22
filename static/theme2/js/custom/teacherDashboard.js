/* Teacher Dashboard: state, server calls and events. Markup is in teacherDashboardContent.js. */

var TD = { data: null, status: "", lastRequests: null, lastTitle: "", drawerStack: [], drawerView: null };

/** A short reason for a failed call, so a failure can be reported: the HTTP status or the script error. */
function tdWhy(e) {
  var why = e && e.status ? "HTTP " + e.status + (e.statusText ? " " + e.statusText : "") : e && e.message ? e.message : "";
  if (e && !e.status) {
    console.error("Teacher Dashboard:", e);
  }
  return why ? '<br><small class="muted">(' + tdEsc(why) + ")</small>" : "";
}

function tdUrl(path) {
  return CONTEXT_PATH + SCHOOL_UUID + "/dashboard/teacher-dashboard/" + path;
}

function tdPost(path, body) {
  return $.ajax({ type: "POST", url: tdUrl(path), contentType: "application/json", dataType: "json", data: JSON.stringify(body || {}), global: false });
}

/** Called from adminController for the "teacher-dashboard" page. */
function renderTeacherDashboard(title, roleAndModule, SCHOOL_ID, USER_ID, USER_ROLE) {
  tdEnsureStyles();
  $("#dashboardContentInHTML").html(tdPageHtml(title));
  TD.zone = tdValidZone(typeof USER_TIMEZONE !== "undefined" ? USER_TIMEZONE : null); // the viewer's own zone; not remembered between visits
  tdLoadZones();
  var now = tdToday();
  var first = new Date(now.getFullYear(), now.getMonth(), 1);
  var last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  if ($.fn.datepicker) { // the admin pages' bootstrap-datepicker; without it the boxes still take typed dd-mm-yyyy
    $("#tdFrom, #tdTo").datepicker({ autoclose: true, format: "dd-mm-yyyy", todayHighlight: true });
  }
  tdSetDate("#tdFrom", tdIso(first));
  tdSetDate("#tdTo", tdIso(last));
  $("#tdBand").on("change", tdFillGrades);
  $(document).off("keydown.td").on("keydown.td", function (e) {
    if (e.key === "Escape") {
      tdClose();
    }
  });
  tdSearch();
}

function tdIso(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

/** The filter boxes show dd-mm-yyyy; the server keeps yyyy-mm-dd. */
function tdSetDate(sel, iso) {
  var p = String(iso || "").split("-");
  var shown = p.length === 3 ? p[2] + "-" + p[1] + "-" + p[0] : "";
  $(sel).val(shown);
  if ($.fn.datepicker && $(sel).data("datepicker")) {
    $(sel).datepicker("update", shown);
  }
}

function tdGetDate(sel) {
  var m = String($(sel).val() || "").trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  return m ? m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2) : null; // null: the server falls back to this month
}

/** Every call after a search uses the zone that search was shown in (TD.zone), not a choice not yet applied. */
function tdFilters() {
  return { from: tdGetDate("#tdFrom"), to: tdGetDate("#tdTo"), band: $("#tdBand").val() || null, standardId: $("#tdGrade").val() || null, teacherId: $("#tdTeacher").val() || null, timezone: tdTzName() };
}

/** A zone id the browser knows, else Singapore. */
function tdValidZone(id) {
  try {
    return id && Intl.DateTimeFormat("en-US", { timeZone: id }) ? id : "Asia/Singapore";
  } catch (e) {
    return "Asia/Singapore";
  }
}

/** Today in the shown zone, as a local Date at midnight (for the date boxes and quick ranges). */
function tdToday() {
  var p = new Date().toLocaleDateString("en-CA", { timeZone: tdTzName() }).split("-");
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

/** Fills the Time zone dropdown from the project's timezone list (masters TIMEZONE-LIST), searchable when select2 is loaded. */
async function tdLoadZones() {
  var box = $("#tdTz");
  var mine = tdTzName();
  TD.zonesReady = false; // while the list loads the box briefly shows its first option, so searches use TD.zone
  box.html('<option value="' + tdEsc(mine) + '">' + tdEsc(mine) + "</option>");
  try {
    if (typeof getAllCountryTimezone === "function") {
      await getAllCountryTimezone("tdTzBox", "", "tdTz");
      if (!box.find("option").filter(function () { return this.value === mine; }).length) {
        box.prepend('<option value="' + tdEsc(mine) + '">' + tdEsc(mine) + "</option>");
      }
    }
  } catch (e) {
    // the list could not load: the box keeps the current zone only
  }
  box.val(mine);
  TD.zonesReady = true;
  if ($.fn.select2) {
    box.select2({ width: "260px", dropdownAutoWidth: true, placeholder: "Search a time zone" });
  }
  tdShowRange();
}

/** The header pill: the dates and the zone they are in, with the zone's GMT label when the list has it. */
function tdShowRange() {
  if (!TD.data) {
    return;
  }
  $("#tdRange").text(tdDay(TD.data.filters.from) + " – " + tdDay(TD.data.filters.to));
  if (TD.zonesReady && $("#tdTz").val() !== tdTzName()) {
    $("#tdTz").val(tdTzName()).trigger("change.select2"); // show the zone the data is in
  }
}

/**
 * Loads the page in parts so each card shows as soon as it is ready: the students card (one quick query), the
 * wrong-mapping card, and the rest (teacher numbers), which takes longest. A newer search drops older answers.
 */
async function tdSearch() {
  var seq = TD.seq = (TD.seq || 0) + 1;
  var body = $.extend(tdFilters(), { timezone: (TD.zonesReady && $("#tdTz").val()) || tdTzName() });
  TD.data = null;
  $("#tdMain").html(tdMainFrameHtml());
  tdWrongLoad();
  tdShortLoad();
  tdPost("search", $.extend({}, body, { part: "students" })).then(function (d) {
    if (seq === TD.seq && !TD.data && d.status == "1") {
      $("#tdPartStudents").html(tdStudentsHtml(d.students, d.requestsSince, d.filters));
    }
  }, function () { /* the full answer fills this card too */ });
  try {
    var d = await tdPost("search", body);
    if (seq !== TD.seq) {
      return;
    }
    if (d.status != "1") {
      $("#tdMain").html('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    TD.data = d;
    TD.zone = d.timezone || TD.zone;
    tdSetDate("#tdFrom", d.filters.from);
    tdSetDate("#tdTo", d.filters.to);
    tdShowRange();
    if (!TD.grades) {
      TD.grades = d.grades.map(function (g) { return { id: g.standardId, name: g.grade, band: g.band }; });
      tdFillGrades();
    }
    tdFillTeachers(d.teacherOptions || []);
    $("#tdPartStudents").html(tdStudentsHtml(d.students, d.requestsSince, d.filters));
    $("#tdPartTiles").html(tdTilesHtml(d.tiles));
    $("#tdPartRest").html(tdRestHtml(d));
    tdTaughtTileFill(d.teachers || []);
    $("#tdFind").val("");
    TD.countries = d.countries || [];
    TD.tz = { q: "", open: { plus: false, minus: false } };
    tdRenderTz();
    tdFilterStatus(TD.status);
  } catch (e) {
    if (seq === TD.seq) {
      $("#tdPartTiles").html("");
      $("#tdPartRest").html('<p class="muted">The Teacher Dashboard could not load. Please try again.' + tdWhy(e) + "</p>");
    }
  }
}

/** The "Taught outside their time" card: teachers with published class time outside the time they gave. */
function tdTaughtTileFill(teachers) {
  var T = tdTotals(teachers);
  $("#tdTaughtValue").text(T.taughtOutsideTeachers.toLocaleString());
  $("#tdTaughtHint").text(tdHrs(T.taughtOutside) + " outside given time · " + tdHrs(T.aboveContract) + " above contract");
}

function tdDay(iso) {
  var d = new Date(iso + "T00:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Quick date ranges: this month, the next 14 days from today, or last month. */
function tdPreset(kind) {
  TD.zone = tdValidZone((TD.zonesReady && $("#tdTz").val()) || tdTzName()); // "today" is in the zone being picked
  var now = tdToday();
  var from;
  var to;
  if (kind === "next14") {
    from = now;
    to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 13);
  } else if (kind === "last") {
    from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    to = new Date(now.getFullYear(), now.getMonth(), 0);
  } else {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
    to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  }
  tdSetDate("#tdFrom", tdIso(from));
  tdSetDate("#tdTo", tdIso(to));
  tdSearch();
}

/** Reset: all bands, grades and teachers for this month. */
function tdResetFilters() {
  $("#tdBand").val("");
  tdFillGrades();
  $("#tdGrade").val("");
  $("#tdTeacher").val("").trigger("change.select2");
  tdPreset("month");
}

/** Teacher filter: active, onboarded teachers with a current contract for these dates; searchable when select2 is loaded. */
function tdFillTeachers(list) {
  var box = $("#tdTeacher");
  var keep = box.val();
  box.html('<option value="">All teachers</option>' + list.map(function (t) { return '<option value="' + t.id + '">' + tdEsc(t.name) + "</option>"; }).join(""));
  box.val(list.some(function (t) { return String(t.id) === keep; }) ? keep : "");
  if ($.fn.select2 && !box.data("select2")) {
    box.select2({ width: "220px", dropdownAutoWidth: true, placeholder: "All teachers", allowClear: true, dropdownParent: $("#tdTeacherBox") }); // × clears back to all teachers
  }
  box.trigger("change.select2");
}

function tdFillGrades() {
  var band = $("#tdBand").val();
  var keep = $("#tdGrade").val();
  var opts = '<option value="">All grades</option>' + (TD.grades || []).filter(function (g) { return !band || g.band === band; })
    .map(function (g) { return '<option value="' + g.id + '">' + tdEsc(g.name) + "</option>"; }).join("");
  $("#tdGrade").html(opts).val(keep);
  if ($("#tdGrade").val() == null) {
    $("#tdGrade").val("");
  }
}

/** A teacher tile: opens the full-width teacher table, filtered to that status ("" = all active teachers). */
/** Opens the full-width teacher table filtered to a status ("" = all), optionally sorted by one column, largest first. */
function tdShowTeachers(status, sortKey) {
  TD.sort = sortKey || "";
  TD.sortDir = "desc";
  tdFilterStatus(status);
  $("#tdList").addClass("open");
  $("#tdList .td-panel").scrollTop(0);
  $("#tdList .td-x").trigger("focus");
}

function tdFilterStatus(status) {
  TD.status = status || "";
  $(".td-tile").removeClass("on");
  $('.td-tile[data-status="' + TD.status + '"]').addClass("on");
  tdRenderTeachers();
}

function tdVisibleTeachers() {
  if (!TD.data) {
    return [];
  }
  var find = String($("#tdFind").val() || "").toLowerCase();
  return TD.data.teachers.filter(function (t) {
    return (!TD.status || (t.statuses || []).indexOf(TD.status) >= 0) && (!find || String(t.name || "").toLowerCase().indexOf(find) >= 0);
  }).sort(function (a, b) {
    var k = TD.sort;
    var dir = TD.sortDir === "asc" ? -1 : 1;
    if (k === "name") {
      return dir * -String(a.name || "").localeCompare(String(b.name || ""));
    }
    var v = function (t, key) {
      var split = { givenHours: "given", bookingHours: "booking", freeHours: "free", bufferHours: "buffer", leakageHours: "leakage" };
      if (split[key]) { // same split as the Teacher time boxes
        return tdSplit(t)[split[key]];
      }
      return t[key] == null ? -1 : Number(t[key]);
    };
    return (k ? dir * (v(b, k) - v(a, k)) : 0) || (b.bookedOutsideHours - a.bookedOutsideHours) || (v(b, "bookedPct") - v(a, "bookedPct"));
  });
}

/**
 * "By student timezone": countries split into UTC+ (east) and UTC− (west), each group collapsible, with a search box.
 * One row per country (its most common offset decides the group), so there is no per-offset aggregate to contradict a
 * country's own busiest hour.
 */
function tdRenderTz() {
  var all = TD.countries || [];
  if (!TD.tz) { TD.tz = { q: "", open: { plus: false, minus: false } }; }
  var st = TD.tz;
  var q = String(st.q || "").toLowerCase();
  var max = all.reduce(function (m, r) { return Math.max(m, r.requests); }, 0);
  var groups = [
    { key: "plus", label: "Plus (UTC+)", sub: "Europe, Africa, Asia and Oceania", test: function (r) { return r.offsetMinutes >= 0; } },
    { key: "minus", label: "Minus (UTC−)", sub: "Americas and the Atlantic", test: function (r) { return r.offsetMinutes < 0; } }
  ];
  var html = "";
  var shownTotal = 0;
  groups.forEach(function (g) {
    var inGroup = all.filter(g.test);
    if (!inGroup.length) { return; }
    var req = inGroup.reduce(function (a, r) { return a + r.requests; }, 0);
    var none = inGroup.reduce(function (a, r) { return a + r.none; }, 0);
    var byOffset = {};
    inGroup.forEach(function (r) { byOffset[r.offset] = (byOffset[r.offset] || 0) + r.requests; });
    var busiest = Object.keys(byOffset).sort(function (a, b) { return byOffset[b] - byOffset[a]; })[0] || "—";
    var shown = q ? inGroup.filter(function (r) { return String(r.country || "").toLowerCase().indexOf(q) >= 0; }) : inGroup;
    shownTotal += shown.length;
    var open = q ? shown.length > 0 : st.open[g.key];
    var bar = "<span class='td-served'><span class='td-served-bar' aria-hidden='true'><i style='width:" + (max ? Math.min(100, Math.round(100 * req / max)) : 0) + "%'></i></span>" + Number(req).toLocaleString() + "</span>";
    html += "<tr class='td-band'><th colspan='3'><button type='button' class='td-toggle' aria-expanded='" + (open ? "true" : "false") + "' aria-label='Show " + g.label + " countries' onclick='tdTzToggle(\"" + g.key + "\")'><i class='fa fa-" + (open ? "minus" : "plus") + "'></i></button>"
      + g.label + "<small>" + inGroup.length + " countr" + (inGroup.length === 1 ? "y" : "ies") + " · " + g.sub + "</small></th><td>" + bar + "</td><td class='n'>"
      + (none ? "<span class='td-badge-bad'>" + none + "</span>" : "<span class='td-muted'>0</span>") + "</td><td colspan='2' class='td-muted'>Busiest: " + tdEsc(busiest) + "</td><td class='n td-muted'>—</td></tr>";
    if (open) {
      if (st.sort) { // header sort, inside the group
        var k = st.sort;
        var d = st.dir === "asc" ? 1 : -1;
        shown = shown.slice().sort(function (a, b) {
          if (k === "country") {
            return d * String(a.country || "").localeCompare(String(b.country || ""));
          }
          return d * ((Number(a[k]) || 0) - (Number(b[k]) || 0));
        });
      }
      html += shown.length ? shown.map(function (r, i) { return tdCountryRowHtml(r, i + 1, max); }).join("")
        : "<tr><td colspan='8' class='td-empty'>No countries match.</td></tr>";
    }
  });
  $("#tdTzRows").html(html || "<tr><td colspan='8' class='td-empty'>No requests for these filters.</td></tr>");
  var totalCountries = all.length;
  $("#tdTzNote").text((q ? shownTotal + " of " + totalCountries : totalCountries) + " countr" + ((q ? shownTotal : totalCountries) === 1 ? "y" : "ies"));
}

function tdTzSearch(v) { if (!TD.tz) { TD.tz = { q: "", open: { plus: false, minus: false } }; } TD.tz.q = v; tdRenderTz(); }
function tdTzToggle(key) { if (!TD.tz) { TD.tz = { q: "", open: { plus: false, minus: false } }; } TD.tz.open[key] = !TD.tz.open[key]; tdRenderTz(); }

/** Header click: sort by that column, largest first (A to Z for the name); the same column again flips the order. */
function tdSortBy(key) {
  TD.sortDir = TD.sort === key ? (TD.sortDir === "asc" ? "desc" : "asc") : (key === "name" ? "asc" : "desc");
  TD.sort = key;
  tdRenderTeachers();
}

function tdRenderTeachers() {
  var list = tdVisibleTeachers();
  $("#tdTeacherHead .td-sortable").each(function () {
    this.setAttribute("aria-sort", this.getAttribute("data-sort") === TD.sort ? (TD.sortDir === "asc" ? "ascending" : "descending") : "none");
  });
  var maxH = 0;
  TD.noSlotMax = 0;
  list.forEach(function (t) {
    maxH = Math.max(maxH, t.givenSelfHours + t.givenAdminHours + t.bookedOutsideHours);
    TD.noSlotMax = Math.max(TD.noSlotMax, (t.askedNoSlot || 0) + (t.askedNearbyNotBooked || 0));
  });
  // the second header row sticks just under the first
  var r1 = $("#tdTeacherHead .td-tt-r1 th.td-grp").outerHeight();
  if (r1) {
    $("#tdTeacherHead .td-tt-r2 th").css("top", r1 + "px");
  }
  $("#tdTeacherRows").html(list.map(function (t, i) { return tdTeacherRowHtml(t, maxH, i + 1); }).join("")
    || '<tr><td colspan="17" class="muted">No teachers for these filters.</td></tr>');
  var label = TD.status ? (TD_STATUS[TD.status] || ["", TD.status])[1] : "";
  var all = TD.data ? TD.data.teachers.length : 0;
  $("#tdStatusNote").html((TD.status ? '<span class="td-filterchip">' + tdEsc(label) + ' <button type="button" aria-label="Show all teachers" onclick="tdFilterStatus(\'\')">×</button></span> ' : "")
    + list.length + (list.length === all ? "" : " of " + all) + " teacher" + (all === 1 ? "" : "s"));
}

/**
 * Marks that a new detail view is opening in the side drawer, keyed by {@code view}. When the drawer is already open on a
 * different view, the current one is snapshotted onto a stack first, so closing the new view returns to it. A repeat of
 * the same view (e.g. re-rendering the open teacher for a new day) keeps the level instead of stacking a duplicate.
 */
function tdEnter(view) {
  if ($("#tdDrawer").hasClass("open") && TD.drawerView !== view) {
    TD.drawerStack.push({ body: $("#tdDrawerBody").html(), head: $("#tdDrawerHead").html(), scroll: $("#tdDrawer .td-panel").scrollTop(), view: TD.drawerView });
    // the popup underneath stays visible as its own panel behind the new one
    $("#tdDrawer > .td-panel").before('<div class="td-ghost" aria-hidden="true"><div class="td-ghost-head">' + $("#tdDrawerHead h2").first().text().replace(/[<>&]/g, "") + "</div></div>");
    tdLayers();
  }
  TD.drawerView = view;
}

/** Each popup on the stack is a panel of its own, a little wider than the one above it. */
function tdLayers() {
  var depth = TD.drawerStack.length;
  $("#tdDrawer .td-ghost").each(function (i) { this.style.width = "calc(min(max(75vw,760px),100%) - " + (i * 28) + "px)"; });
  $("#tdDrawer > .td-panel").css("width", "calc(min(max(75vw,760px),100%) - " + (depth * 28) + "px)");
}

/** Opens the side panel; the content's first heading and its subtitle move into the panel's fixed top bar. */
function tdOpen(html) {
  var body = $("#tdDrawerBody").html(html);
  var title = body.children("h2").first();
  var head = $("#tdDrawerHead").empty();
  if (title.length) {
    head.append(title).append(body.children(".td-sub").first());
  } else {
    head.append('<h2 id="tdDrawerTitle">Teacher Dashboard</h2>');
  }
  $("#tdDrawer").addClass("open");
  $("#tdDrawer .td-panel").scrollTop(0);
  $("#tdDrawer .td-x").trigger("focus");
}

/** Closes the top popup: the teacher detail first, then the teacher table. */
/** Opens the classes behind one cell of the weekly-plan grid in a small popup over the teacher panel. */
async function tdPlanCell(teacherUserId, weekday, hour) {
  var card = tdPopCard("Classes at this hour").html('<div class="td-pop-head"><div><h3>' + TD_WEEK[weekday - 1] + " · " + tdClock(hour) + " – " + tdClock(hour + 1)
    + '</h3><p>Loading…</p></div><button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>');
  $("#tdPop").addClass("open");
  card.find(".td-x").trigger("focus");
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "planCell", teacherUserId: teacherUserId, weekday: weekday, hour: hour, classBand: TD.planBand || null, classSide: TD.planSide || null }));
    card.html(d.status == "1" ? tdCellHtml(d) : '<div class="td-pop-head"><div><p>' + tdEsc(d.message) + '</p></div><button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>');
  } catch (e) {
    card.find("p").first().html("These classes could not load. Please try again." + tdWhy(e));
  }
}

/** The weekly plan's day-by-day grid for one band / student side; only the plan tab is redrawn, from the data already loaded. */
function tdPlanBand(band) {
  TD.planBand = band;
  tdPlanRedraw();
}

function tdPlanSide(side) {
  TD.planSide = side;
  tdPlanRedraw();
}

function tdPlanRedraw() {
  var c = TD.planCtx;
  if (c) {
    $("#tdDrawerBody .td-pane[data-pane='plan']").html(tdPlanHtml(c.t, c.p));
  }
}

/** The small popup over the side panel, made once; returns its card, at its normal width. */
function tdPopCard(label) {
  if (!$("#tdPop").length) {
    $(".td").first().append('<div class="td-pop" id="tdPop" role="dialog" aria-modal="true"><div class="td-shade" onclick="tdPopClose()"></div><div class="td-pop-card"></div></div>');
  }
  $("#tdPop").attr("aria-label", label);
  return $("#tdPop .td-pop-card").removeClass("wide");
}

function tdPopClose() {
  $("#tdPop").removeClass("open");
  $("#tdShortTip").show();
}

function tdClose() {
  if ($("#tdPop").hasClass("open")) {
    tdPopClose();
  } else if ($("#tdDrawer").hasClass("open")) {
    if (TD.drawerStack.length) {
      var prev = TD.drawerStack.pop(); // reveal the view this one opened over, instead of closing the drawer
      $("#tdDrawerBody").html(prev.body);
      $("#tdDrawerHead").html(prev.head);
      $("#tdDrawer .td-panel").scrollTop(prev.scroll || 0);
      TD.drawerView = prev.view;
      $("#tdDrawer .td-ghost").last().remove();
      tdLayers();
      $("#tdDrawer .td-x").trigger("focus");
    } else {
      $("#tdDrawer").removeClass("open");
      $("#tdDrawer .td-ghost").remove();
      tdLayers();
      TD.drawerView = null;
    }
  } else {
    $("#tdList").removeClass("open");
  }
}

function tdToggleBand(btn, band) {
  var open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", open);
  $(btn).find("i").toggleClass("fa-plus", !open).toggleClass("fa-minus", open);
  $("tr[data-band='" + band + "']").toggle(open);
}

async function tdRequests(match, weekday, hour, offset, title, standardId, band, subjectId, booked, sameTime, extra) {
  tdEnter("requests:" + (title || "") + ":" + match + ":" + weekday + ":" + hour + ":" + offset);
  tdOpen('<p class="muted">Loading…</p>');
  var body = $.extend(tdFilters(), { kind: "requests", match: match || null, weekday: weekday, hour: hour, offset: offset });
  if (standardId != null) {
    body.standardId = standardId;
  }
  if (band) {
    body.band = band;
  }
  if (subjectId != null) {
    body.subjectId = subjectId;
  }
  if (booked === true || booked === false) {
    body.booked = booked;
  }
  if (sameTime === true || sameTime === false) {
    body.sameTime = sameTime;
  }
  $.extend(body, extra || {});
  try {
    var d = await tdPost("drill", body);
    if (d.status != "1") {
      tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    TD.lastRequests = d.rows;
    TD.lastTitle = title || "Requests";
    tdOpen(tdRequestsHtml(TD.lastTitle, d, !!(extra && extra.localHour != null)));
  } catch (e) {
    tdOpen('<p class="muted">These requests could not load. Please try again.' + tdWhy(e) + '</p>');
  }
}

async function tdTeacher(teacherUserId, day, zone) {
  var t = (TD.data ? TD.data.teachers : []).filter(function (x) { return x.teacherUserId === teacherUserId; })[0];
  if (!t) {
    return;
  }
  tdEnter("teacher:" + teacherUserId); // day-picks keep the same key, so they re-render instead of stacking
  if (day) {
    TD.panelTab = "ledger"; // the day picker lives on the Time ledger tab
  } else if (TD.panelTeacher !== teacherUserId) {
    TD.panelTab = "plan";
  }
  if (TD.panelTeacher !== teacherUserId) {
    TD.planBand = null; // a new teacher starts on All | All
    TD.planSide = null;
  }
  if (!day) {
    TD.panelZone = zone || null; // every opening starts in the teacher's own time; only the zone switch passes another
  }
  TD.panelTeacher = teacherUserId;
  var call = (TD.panelCall || 0) + 1; // a later click wins; an older answer is dropped
  TD.panelCall = call;
  var tab = TD.panelTab || "plan";
  var loading = '<p class="muted">Loading…</p>';
  var keep = function (pane) { // a new day only changes the ledger; the other tabs keep what they show
    var el = $("#tdDrawerBody .td-pane[data-pane='" + pane + "']");
    return day && TD.panelTeacher === teacherUserId && el.length && el.find(".muted").first().text() !== "Loading…" ? el.html() : null;
  };
  var keptPlan = TD.panelPlan && TD.panelPlan.id === teacherUserId ? keep("plan") : null;
  var keptHours = keep("hours");
  var tabBtn = function (key, label) {
    return '<button type="button" role="tab" class="td-tab' + (tab === key ? " on" : "") + '" data-tab="' + key + '" onclick="tdPanelTab(\'' + key + '\')">' + label + "</button>";
  };
  var pane = function (key, html) { return '<div class="td-pane' + (tab === key ? " on" : "") + '" data-pane="' + key + '">' + html + "</div>"; };
  // Open the panel at once; each tab fills in when its own data arrives, so the faster one is not held back.
  tdOpen(tdTeacherHeadHtml(t) + tdPanelZoneContent(t) + '<div class="td-tabs" role="tablist">' + tabBtn("plan", "Weekly plan") + tabBtn("hours", "Hours and classes") + tabBtn("ledger", "Time ledger") + tabBtn("time", "Teacher's time") + "</div>"
    + pane("plan", keptPlan || loading) + pane("hours", keptHours || loading) + pane("ledger", loading) + pane("time", ""));
  if (tab === "time") {
    tdLoadTeacherTime(teacherUserId, "#tdDrawerBody .td-pane[data-pane='time']");
  }
  var fill = function (key, html) {
    if (TD.panelCall === call) {
      $("#tdDrawerBody .td-pane[data-pane='" + key + "']").html(html);
    }
  };
  var main = tdPost("drill", $.extend(tdPanelFilters(), { kind: "teacher", teacherUserId: teacherUserId, day: day || null })).then(function (d) {
    if (d.status != "1") {
      fill("ledger", '<p class="muted">' + tdEsc(d.message) + "</p>");
      if (!keptHours) {
        fill("hours", '<p class="muted">' + tdEsc(d.message) + "</p>");
      }
      return;
    }
    fill("ledger", tdTeacherLedgerHtml(t, d));
    if (!keptHours) {
      fill("hours", tdTeacherHoursHtml(t, d));
      return tdLoadDays(t, call);
    }
  }, function (e) {
    fill("ledger", '<p class="muted">This could not load. Please try again.' + tdWhy(e) + "</p>");
    if (!keptHours) {
      fill("hours", '<p class="muted">Hours and classes could not load. Please try again.' + tdWhy(e) + "</p>");
    }
  });
  var plan = keptPlan ? Promise.resolve() // changing the day does not change the plan
    : tdPost("drill", $.extend(tdFilters(), { kind: "plan", teacherUserId: teacherUserId })).then(function (p) {
      TD.panelPlan = { id: teacherUserId };
      fill("plan", p.status == "1" ? tdPlanHtml(t, p) : '<p class="muted">' + tdEsc(p.message || "The weekly plan could not load.") + "</p>");
    }, function (e) {
      fill("plan", '<p class="muted">The weekly plan could not load. Please try again.' + tdWhy(e) + "</p>");
    });
  await Promise.all([main, plan]);
}

/** Loads every class of the dates for the "Classes day by day" list, after the rest of the tab is shown. */
async function tdLoadDays(t, call) {
  var f = tdPanelFilters();
  try {
    var d = await tdPost("drill", $.extend({}, f, { kind: "teacherPart", teacherUserId: t.teacherUserId, part: "classes" }));
    if (TD.panelCall !== call) {
      return;
    }
    $("#tdDays").html(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>"
      : tdDaysHtml(d.rows || [], f.from, f.to, d.given || []) + (d.count > (d.rows || []).length ? '<p class="td-sub">Only the first ' + d.rows.length + " classes are listed.</p>" : ""));
  } catch (e) {
    if (TD.panelCall === call) {
      $("#tdDays").html('<p class="muted">The classes could not load. Please try again.' + tdWhy(e) + "</p>");
    }
  }
}

function tdFoldToggle(btn) {
  var open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", open);
  $(btn).closest(".td-fold").toggleClass("open", open);
}

/** Switches one tdTabsHtml tab: shows its pane, hides the others, and remembers it for the next render. */
function tdSubTab(btn, id, i) {
  TD.subTab = TD.subTab || {};
  TD.subTab[id] = i;
  var $tabs = $(btn).parent();
  $tabs.children().removeClass("on").attr("aria-selected", "false");
  $(btn).addClass("on").attr("aria-selected", "true");
  $tabs.nextAll(".td-subpane").slice(0, $tabs.children().length).each(function (j) { this.hidden = j !== i; });
}

function tdDayToggle(btn) {
  var open = btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", open);
  $(btn).closest(".td-day").toggleClass("open", open);
}

function tdPanelTab(tab) {
  TD.panelTab = tab;
  if (tab === "time" && TD.panelTeacher) {
    tdLoadTeacherTime(TD.panelTeacher, "#tdDrawerBody .td-pane[data-pane='time']");
  }
  $("#tdDrawerBody .td-tab, #tdDrawerHead .td-tab").each(function () { $(this).toggleClass("on", $(this).data("tab") === tab); });
  $("#tdDrawerBody .td-pane").each(function () { $(this).toggleClass("on", $(this).data("pane") === tab); });
}

/** The teacher panel's filters: the picked dates, with times in the zone its switch shows (the teacher's own by default). */
function tdPanelFilters() {
  return $.extend(tdFilters(), { timezone: tdPanelTzName() });
}

/** The teacher panel's zone switch: every tab follows it, so the whole panel reloads in the picked zone. */
function tdPanelZone(key) {
  if (TD.panelTeacher) {
    tdTeacher(TD.panelTeacher, null, key);
  }
}

function tdFindTeacher(id) {
  return (TD.data ? TD.data.teachers : []).filter(function (x) { return x.teacherUserId === id; })[0];
}

/** The rows behind one number of a teacher's row. */
async function tdPart(teacherUserId, part, title, pick) {
  var t = tdFindTeacher(teacherUserId);
  if (!t) {
    return;
  }
  tdEnter("part:" + teacherUserId + ":" + part);
  TD.partFilter = pick ? { part: part, key: pick } : null;
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "teacherPart", teacherUserId: teacherUserId, part: part }));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdPartHtml(t, title, $.extend({ part: part }, d)));
  } catch (e) {
    tdOpen('<p class="muted">These rows could not load. Please try again.' + tdWhy(e) + '</p>');
  }
}

/** The teacher's courses with when students asked for them and when this teacher's classes were booked. */
async function tdCourses(teacherUserId) {
  var t = tdFindTeacher(teacherUserId);
  if (!t) {
    return;
  }
  tdEnter("courses:" + teacherUserId);
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "courses", teacherUserId: teacherUserId }));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdCoursesHtml(t, d));
  } catch (e) {
    tdOpen('<p class="muted">The courses could not load. Please try again.' + tdWhy(e) + '</p>');
  }
}

/** The "why not booked" breakdown for requests with a given match result (null = all unbooked). */
async function tdNotBooked(match, label, band, extra) {
  tdEnter("notbooked:" + (label || "") + ":" + match + ":" + (band || ""));
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "notBooked", match: match }, band ? { band: band } : {}, extra || {}));
    if (d.status != "1") {
      tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    d.localFirst = !!(extra && extra.localHour != null);
    TD.notBooked = { data: d, label: label };
    tdOpen(tdNotBookedHtml(label, d, ""));
  } catch (e) {
    tdOpen('<p class="muted">The breakdown could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

function tdNotBookedFilter(reason) {
  if (TD.notBooked) {
    tdOpen(tdNotBookedHtml(TD.notBooked.label, TD.notBooked.data, reason));
  }
}

function tdNoContract() {
  tdEnter("nocontract");
  tdOpen(tdNoContractListHtml((TD.data && TD.data.noContract) || []));
}

async function tdRecurring() {
  tdEnter("recurring");
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "recurring" }));
    if (d.status != "1") {
      tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    TD.recurring = d;
    tdOpen(tdRecurringHtml(d));
  } catch (e) {
    tdOpen('<p class="muted">The recurring classes could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

var TD_WRONG_REPORT = { call: "wrong", data: "wrongData", state: "wrongState", search: "tdWrongQ", fail: "The wrong mappings could not load. Please try again.",
  load: function () { return tdWrongLoad(); }, html: function (d, st) { return tdWrongMapHtml(d, st); } };

/** Loads the wrong-mapping check for the Students card; it is about today, so the dates do not change it. */
function tdWrongLoad() {
  TD.wrong = tdCardLoad("wrong-mapping", { lookBackDays: TD.wrongDays || 30 }, "tdWrongValue", "tdWrongHint", function (d) {
    return [(d.students || 0).toLocaleString(), d.rows.length.toLocaleString() + " subjects · of " + (d.checked || 0).toLocaleString() + " active mappings"];
  });
  return TD.wrong;
}

function tdWrongMap() { return tdReportOpen("wrongMapping", TD_WRONG_REPORT, { only: "", band: null, side: null, q: "", open: {} }); }

/** Opens the html in the popup again, keeping the scroll and the focus of the search box with that id. */
function tdKeepRedraw(html, searchId) {
  var typing = document.activeElement && document.activeElement.id === searchId;
  var at = typing ? document.activeElement.selectionStart : 0;
  var scroll = $("#tdDrawer .td-panel").scrollTop();
  tdOpen(html);
  $("#tdDrawer .td-panel").scrollTop(scroll);
  if (typing) {
    var q = document.getElementById(searchId);
    q.focus();
    q.setSelectionRange(at, at);
  }
}

/**
 * Loads one report card: posts {@code body} to {@code path}, then fills the card's value and hint. {@code fill(d)} returns
 * [value, hint] for an answer with status "1". A newer search drops older answers.
 */
function tdCardLoad(path, body, valueId, hintId, fill) {
  var seq = TD.seq;
  return tdPost(path, $.extend(tdFilters(), { timezone: (TD.zonesReady && $("#tdTz").val()) || tdTzName() }, body)).then(function (d) {
    if (seq === TD.seq) {
      var shown = d.status == "1" ? fill(d) : ["—", d.message || "Could not check"];
      $("#" + valueId).text(shown[0]);
      $("#" + hintId).text(shown[1]);
    }
    return d;
  }, function (e) {
    $("#" + valueId).text("—");
    $("#" + hintId).text("Could not check. Please try again.");
    throw e;
  });
}

/**
 * A report's popup. {@code r}: call (TD key of the card's pending answer), data and state (TD keys of the popup's data
 * and filters), load (posts again), html(d, state), search (id of its search box), fail (text when it cannot load).
 */
async function tdReportOpen(view, r, state) {
  tdEnter(view);
  tdOpen('<p class="muted">Loading…</p>');
  try {
    tdReportShow(r, await (TD[r.call] || r.load()), state);
  } catch (e) {
    TD[r.call] = null;
    tdOpen('<p class="muted">' + r.fail + tdWhy(e) + "</p>");
  }
}

function tdReportShow(r, d, state) {
  if (d.status != "1") {
    TD[r.call] = null;
    tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
    return false;
  }
  TD[r.data] = d;
  TD[r.state] = state;
  tdReportRedraw(r);
  return true;
}

/** Redraws a report's popup from the data already loaded, keeping the scroll and the search box's focus. */
function tdReportRedraw(r) {
  if (TD[r.data]) {
    tdKeepRedraw(r.html(TD[r.data], TD[r.state]), r.search);
  }
}

/** Reads a report again over another range; the popup keeps its filters and says so when the server read another range than asked. */
async function tdReportReload(r, asked, read, unit) {
  var st = TD[r.state];
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await r.load();
    if (tdReportShow(r, d, st) && read(d) !== asked) { // e.g. an app still on older code
      $("#tdDrawer .td-wm-bar").before('<p class="td-muted" style="color:#b45309">Past ' + asked + " " + unit + " could not be read; showing past " + read(d) + " " + unit + ". Please try again.</p>");
    }
  } catch (e) {
    TD[r.call] = null;
    tdOpen('<p class="muted">' + r.fail + tdWhy(e) + "</p>");
  }
}

/** Opens or closes one group in a report's popup (its head button calls {@code fn}(id)). */
function tdReportToggle(r, fn, id) {
  var open = $(".td-wm-head[onclick='" + fn + "(" + id + ")']").attr("aria-expanded") === "true";
  TD[r.state].open[id] = !open;
  tdReportRedraw(r);
}


function tdWrongRedraw() { tdReportRedraw(TD_WRONG_REPORT); }

/** Reads the report again over another number of past days; the popup keeps its band, side, search and open students. */
function tdWrongDays(days) {
  TD.wrongDays = Number(days);
  return tdReportReload(TD_WRONG_REPORT, TD.wrongDays, function (d) { return d.lookBackDays || 30; }, "days");
}

function tdWrongSet(key, value) { TD.wrongState[key] = value; tdWrongRedraw(); }
function tdWrongBand(band) { tdWrongSet("band", band); }
function tdWrongSide(side) { tdWrongSet("side", side); }
function tdWrongToggle(id) { tdReportToggle(TD_WRONG_REPORT, "tdWrongToggle", id); }

var TD_SHORT_REPORT = { call: "short", data: "shortData", state: "shortState", search: "tdShortQ", fail: "The teacher shortage could not load. Please try again.",
  load: function () { return tdShortLoad(); }, html: function (d, st) { return tdShortMapHtml(d, st); } };

/** Loads the teacher-shortage check for its card; demand is over the page's dates and filters, supply over the coming week. */
function tdShortLoad() {
  TD.short = tdCardLoad("teacher-shortage", {}, "tdShortValue", "tdShortHint", function (d) {
    var need = tdShortBand(d, null).teachersNeeded;
    var top = tdShortCells(d.rows)[0];
    return [d.rows.length.toLocaleString(), d.rows.length ? need.toLocaleString() + " new teacher" + (need === 1 ? "" : "s") + " needed"
      + (top ? " · busiest gap " + TD_DAYS[top.weekday] + " " + tdClock(top.hour) + "–" + tdClock(top.hour + 1) : "") : "No subject is short"];
  });
  return TD.short;
}

function tdShortMap() { return tdReportOpen("teacherShortage", TD_SHORT_REPORT, { band: null, q: "", open: {} }); }

function tdShortRedraw() { tdShortTipClose(); tdReportRedraw(TD_SHORT_REPORT); }
function tdShortSet(key, value) { TD.shortState[key] = value; tdShortRedraw(); }
function tdShortTab(band) { tdShortSet("band", band); }
function tdShortToggle(id) { tdReportToggle(TD_SHORT_REPORT, "tdShortToggle", id); }

/** Opens the small popup of one start time under (or over) its button; the same button closes it. */
function tdShortTip(btn, subjectId, start) {
  var key = subjectId + "|" + start, was = $("#tdShortTip").data("key");
  tdShortTipClose();
  if (was === key) {
    return;
  }
  var r = (TD.shortData.rows || []).filter(function (x) { return x.subjectId === subjectId; })[0];
  if (!r) {
    return;
  }
  var tip = $('<div class="td-short-tip" id="tdShortTip" role="dialog" aria-label="Days of this start time"></div>').data("key", key)
    .html(tdShortTipHtml(r, start, TD.shortData)).appendTo(".td:first");
  var b = btn.getBoundingClientRect(), h = tip.outerHeight(), w = tip.outerWidth();
  var top = b.bottom + 6 + h > window.innerHeight && b.top - 6 - h > 0 ? b.top - 6 - h : b.bottom + 6;
  tip.css({ top: Math.max(8, top), left: Math.max(8, Math.min(b.left, window.innerWidth - w - 8)) });
  $(btn).attr("aria-expanded", "true");
  tip.find(".td-x").trigger("focus");
  // a click elsewhere, Esc or a scroll closes it
  setTimeout(function () {
    $(document).on("mousedown.tdShortTip", function (e) { if (!$(e.target).closest("#tdShortTip, .td-pop").length) { tdShortTipClose(); } })
      .on("keydown.tdShortTip", function (e) { if (e.key === "Escape" && !$("#tdPop").hasClass("open")) { tdShortTipClose(); $(btn).trigger("focus"); } });
    $("#tdDrawerBody, #tdDrawer").on("scroll.tdShortTip", tdShortTipClose);
  }, 0);
}

function tdShortTipClose() {
  $("#tdShortTip").remove();
  $(".td-short-time[aria-expanded]").removeAttr("aria-expanded");
  $(document).off(".tdShortTip");
  $("#tdDrawerBody, #tdDrawer").off(".tdShortTip");
}

/** Opens, over the report, every teacher mapped to the subject and what they gave around one start. */
async function tdShortProof(subjectId, date, start) {
  $("#tdShortTip").hide(); // the day popup sits above everything: hidden while the proof is open, back when it closes
  var r = (TD.shortData.rows || []).filter(function (x) { return x.subjectId === subjectId; })[0] || {};
  var card = tdPopCard("Teachers of this subject").addClass("wide").html('<div class="td-pop-head"><div><h3>' + tdEsc(r.subject || "Teachers") + '</h3><p>Loading…</p></div><button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>');
  $("#tdPop").addClass("open");
  card.find(".td-x").trigger("focus");
  try {
    var p = await tdPost("teacher-shortage/proof", { subjectId: subjectId, date: date, start: start, timezone: (TD.zonesReady && $("#tdTz").val()) || tdTzName() });
    card.html(p.status == "1" ? tdShortProofHtml(p, r.subject || "") : '<div class="td-pop-head"><div><p>' + tdEsc(p.message) + '</p></div><button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>');
  } catch (e) {
    card.find("p").first().html("The teachers of this subject could not load. Please try again." + tdWhy(e));
  }
}

/** Exports what the popup shows now (its band tab and search applied), one line per subject and start time. */
function tdExportShort() {
  var d = TD.shortData;
  if (!d) {
    return;
  }
  var names = function (list) { return (list || []).map(function (t) { return t.name + (t.countedFor ? " (counted for " + t.countedFor + ")" : ""); }).join("; "); };
  var out = [];
  tdShortRows(d, TD.shortState || {}).forEach(function (r) {
    r.slots.forEach(function (s) {
      out.push([r.subject, r.grade, r.band, TD_WEEKDAY[s.weekday], s.start, s.classes, s.bookedClasses, s.unmet || 0, s.wanted,
        s.mapped, s.giving, s.partly, s.teachers.length, names(s.teachers), names(s.elsewhere), s.need, s.moveTo || "", s.moved || 0,
        s.requests, s.requestsNoTeacher, tdShortProgramsText(s.programs)]);
    });
  });
  tdCsv("subjects-short-of-teachers-" + ((TD.shortState || {}).band || "all").toLowerCase(), ["Subject", "Grade", "Band", "Day", "Start (" + (d.viewZone || tdTzName()) + ")",
    "Classes " + tdDay(d.demandFrom) + " – " + tdDay(d.demandTo), "Booked", "Got no teacher", "Classes asked a week", "Teachers mapped", "Give the whole class", "Give part of it", "Can teach",
    "Their names", "Needed for other subjects", "Short", "Could move to", "Could move", "Requests", "Booking found no teacher", "Request types"], out);
}

/** Exports what the popup shows now (its filters applied), one line per subject. */
function tdExportWrong() {
  var d = TD.wrongData;
  if (!d) {
    return;
  }
  var st = TD.wrongState || {};
  var rows = tdWrongRows(d, st).filter(function (r) { return !st.only || r.reasons.indexOf(st.only) >= 0; });
  tdCsv("students-mapped-to-wrong-teacher", ["Student", "Student zone", "UTC", "Grade", "Band", "Subject", "Mapped teacher", "Why wrong", "Usual times (" + (d.viewZone || tdTzName()) + ")", "Other teacher", "Mapping till"],
    rows.map(function (r) {
      return [r.student, r.studentZone, r.offset, r.grade, r.band, r.subject, r.teacher, r.reasons.map(function (k) { return TD_WRONG[k][0]; }).join("; "),
        r.usual.map(function (u) { return TD_WEEK[u.weekday - 1] + " " + u.start + " (" + (TD_WRONG_TIME[u.status] || u.status) + ")"; }).join("; "),
        r.otherTeacher ? r.otherTeacher + " " + r.heldByOther + "/" + r.heldTotal : "", tdTill(r.till)];
    }));
}

function tdExportRecurring() {
  var f = tdFilters();
  tdCsv("recurring-classes-" + f.from + "-to-" + f.to, ["Start (" + tdTzName() + ")", "End (" + tdTzName() + ")", "Minutes", "Teacher", "Student", "Grade", "Course", "Recurring id"],
    ((TD.recurring && TD.recurring.rows) || []).map(function (r) { return [r.start, r.end, r.minutes, r.teacher, r.student, r.grade, r.course, r.recurringId]; }));
}

/** Opens what makes up one cell of "Classes needed per hour": booked classes and requests with no slot. */
async function tdDemandCell(weekday, hour) {
  tdEnter("demand:" + weekday + ":" + hour);
  (TD.subTab = TD.subTab || {}).demand = 0;
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "demandCell", weekday: weekday, hour: hour, side: TD.heatSide || null }, TD.heatBand ? { band: TD.heatBand } : {}));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdDemandCellHtml(weekday, hour, d));
  } catch (e) {
    tdOpen('<p class="muted">These classes could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

/** Shows the peak bar for one band (null = all bands); only this card changes. */
function tdPeakBand(band) {
  TD.peakBand = band;
  tdPeakRedraw();
}

/** Shows the peak bar for students on one UTC side ("plus" / "minus"; null = both). */
function tdPeakSide(side) {
  TD.peakSide = side;
  tdPeakRedraw();
}

function tdPeakRedraw() {
  var $groups = $("#tdPeakBody").closest("section").find(".td-heat-ctl .td-seg2");
  // with a band in the page filter there are no band buttons, only the side ones
  tdSegOn($groups.length > 1 ? $groups.eq(0) : $(), TD.peakBand);
  tdSegOn($groups.last(), TD.peakSide);
  $("#tdPeakBody").html(tdPeakBodyHtml(tdPeakGrid()));
}

/** Marks the chosen button of a tdSegHtml group. */
function tdSegOn($group, value) {
  $group.find("button").each(function () { $(this).toggleClass("on", ($(this).attr("data-v") || null) === (value || null)); });
}

/** Redraws "Classes needed per hour" for the chosen band and side; its stat and its band buttons' counts follow. */
function tdHeatRedraw() {
  var g = tdGridFor(TD.heatBand, TD.heatSide);
  var $ctl = $("#tdHeatBody").closest("section").find(".td-heat-ctl");
  tdSegOn($ctl.find(".td-seg2").eq(0), TD.heatBand);
  tdSegOn($ctl.find(".td-seg2").eq(1), TD.heatSide);
  $("#tdHeatBody").html(tdHeatBodyHtml(g));
  $("#tdHeatStat").text(Number(g.neededPerWeek || 0).toLocaleString());
}

function tdHeatBand(band) {
  TD.heatBand = band;
  tdHeatRedraw();
}

function tdHeatSide(side) {
  TD.heatSide = side;
  tdHeatRedraw();
}

/** Opens one part of the peak bar: the booked classes and no-slot requests of those hours (weekday 0 = every day). */
async function tdPeakGo(weekday, from, to, level) {
  tdEnter("peak:" + weekday + ":" + from + ":" + to);
  (TD.subTab = TD.subTab || {}).demand = 0;
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var band = TD.peakBand || null, side = TD.peakSide || null;
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "demandCell", weekday: weekday || null, hour: from, hourTo: to, side: side }, band ? { band: band } : {}));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdDemandCellHtml(weekday, from, d, { to: to, level: level, band: band, side: side }));
  } catch (e) {
    tdOpen('<p class="muted">These classes could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

function tdCsv(name, header, rows) {
  var cell = function (v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  var text = [header].concat(rows).map(function (r) { return r.map(cell).join(","); }).join("\n");
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  a.download = name + ".csv";
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}

/** The bar of a teacher row: this teacher's requests in these dates, counted by the hour asked for; a count opens those requests date-wise. */
async function tdTeacherRequests(teacherUserId) {
  var t = tdFindTeacher(teacherUserId);
  if (!t) {
    return;
  }
  tdEnter("askedTimes:" + teacherUserId);
  TD.askZone = null; // the page's zone first
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "requests", teacherId: teacherUserId }));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdAskedTimesHtml(t, d));
  } catch (e) {
    tdOpen('<p class="muted">These requests could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

/** The requests popup tabs: 1 = by asked time, 2 = the teacher's own time (loaded the first time it opens). */
async function tdReqTab(n, teacherUserId) {
  var box = $("#tdDrawerBody");
  box.find(".td-subtab").each(function () { $(this).toggleClass("on", +$(this).attr("data-rt") === n); });
  box.find(".td-rt-pane").each(function () { $(this).toggle(+$(this).attr("data-rt") === n); });
  if (n === 2) {
    tdLoadTeacherTime(teacherUserId, "#tdDrawerBody .td-rt-pane[data-rt='2']");
  }
}

/** Fills a Teacher's time pane once (the requests popup tab or the teacher popup tab). */
async function tdLoadTeacherTime(teacherUserId, sel) {
  var pane = $(sel);
  if (!pane.length || pane.data("loaded")) {
    return;
  }
  pane.data("loaded", true).html('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "teacherTime", teacherUserId: teacherUserId }));
    if (d.status != "1") {
      pane.html('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    TD.teacherTime = { t: tdFindTeacher(teacherUserId), d: d, sel: sel };
    // in the teacher panel the shared zone switch picks the side; the requests popup keeps its own switch, page zone first
    var inPanel = sel.indexOf("td-pane") >= 0;
    pane.html(tdTeacherTimeHtml(TD.teacherTime.t, d, inPanel && TD.panelZone !== "view" ? "teacher" : "view", inPanel));
  } catch (e) {
    pane.data("loaded", false).html('<p class="muted">The teacher\'s time could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

/** The zone switch of the Teacher's time tab: the teacher's own zone or the page's. */
function tdTeacherTimeZone(key) {
  var c = TD.teacherTime;
  if (c) {
    $(c.sel).html(tdTeacherTimeHtml(c.t, c.d, key));
  }
}

/** The zone switch of the By asked time tab: the page's zone (default) or the teacher's. */
function tdAskZone(key) {
  TD.askZone = key;
  var c = TD.askCtx;
  if (c) {
    $("#tdDrawerBody .td-rt-pane[data-rt='1']").html(tdAskedPaneHtml(c.t, c.d));
  }
}

/** One count of the asked-times table: the date-wise requests of that hour, for this teacher only. */
function tdAskedOpen(teacherUserId, hour, what) {
  var t = tdFindTeacher(teacherUserId);
  var c = TD.askCtx;
  if (c && TD.askZone === "teacher") {
    // an hour of the teacher's day is not one hour of the page's zone, so the list is cut from the rows already here
    var shift = tdAskShift(c.d);
    var keep = { all: function () { return true; }, none: function (r) { return r.result === "NONE"; }, near: function (r) { return r.result === "NEAREST" && !r.booked; }, booked: function (r) { return r.booked; } }[what];
    var rows = c.d.rows.filter(function (r) { return tdAskAt(r, shift).getHours() === hour && keep(r); });
    var label = { all: "", none: " · got no slot", near: " · nearby time, not booked", booked: " · booked" }[what];
    var title = (t ? t.name : "Teacher") + " · " + tdHour(hour) + " " + c.d.teacherZone + label;
    tdEnter("askedLocal:" + teacherUserId + ":" + hour + ":" + what);
    TD.lastRequests = rows;
    TD.lastTitle = title;
    tdOpen(tdRequestsHtml(title, { total: rows.length, shown: rows.length, rows: rows }, false));
    return;
  }
  var pick = { all: [null, null, ""], none: ["NONE", null, " · got no slot"], near: ["NEAREST", false, " · nearby time, not booked"], booked: [null, true, " · booked"] }[what];
  tdRequests(pick[0], null, hour, null, (t ? t.name : "Teacher") + " · " + tdHour(hour) + pick[2], null, null, null, pick[1], null, { teacherId: teacherUserId });
}

/** The held count of a teacher row: each recurring series and whether its student comes. */
async function tdRecurringSeries(teacherUserId) {
  var t = tdFindTeacher(teacherUserId);
  if (!t) {
    return;
  }
  tdEnter("series:" + teacherUserId);
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", $.extend(tdFilters(), { kind: "recurringSeries", teacherUserId: teacherUserId }));
    tdOpen(d.status != "1" ? '<p class="muted">' + tdEsc(d.message) + "</p>" : tdSeriesHtml(t, d));
  } catch (e) {
    tdOpen('<p class="muted">The recurring classes could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

function tdExportTeachers() {
  var f = tdFilters();
  tdCsv("teacher-dashboard-" + f.from + "-to-" + f.to,
    ["Sr.", "Teacher", "Timezone", "Given by teacher (h)", "Added by admin or system (h)", "Booked inside (h)", "Outside own time (h)", "Classes booked", "Booked total (h)", "1:1 (h)", "Batch (h)", "Other (h)", "Recurring (h)",
      "Recurring classes past", "Recurring classes held", "Recurring held (h)", "Free (h)",
      "Leakage (h)", "Booked %", "Recorded (h)", "Accepted (h)", "Contract total (h)", "Live-class contract (h)", "Admin contract (h)", "Contract used %",
      "Taught, published (h)", "Taught inside given time (h)", "Taught outside given time (h)", "Classes outside given time", "Above contract (h)", "Waiting for review (h)", "Requests for this teacher", "Got no slot", "Nearby time, not booked", "Status"],
    tdVisibleTeachers().map(function (t, i) {
      return [i + 1, t.name, t.timezone, t.givenSelfHours, t.addedHours, t.bookedInsideHours, t.bookedOutsideHours, t.classCount, t.bookedTotalHours, t.oneToOneHours, t.batchHours, t.otherHours, t.recurringHours,
        t.recurringPast, t.recurringHeld, t.recurringHeldHours, t.freeHours,
        t.leakageHours, t.bookedPct, t.recordedHours, t.acceptedHours, t.contractTotalHours, t.contractHours, t.contractAdminHours, t.contractUsedPct,
        t.taughtHours, t.taughtInsideHours, t.taughtOutsideHours, t.taughtOutsideClasses, t.aboveContractHours, t.waitingReviewHours, t.askedRequests, t.askedNoSlot, t.askedNearbyNotBooked, (t.statuses || []).join(" ")];
    }));
}

function tdExportRequests() {
  tdCsv("requests-" + (TD.lastTitle || "list").replace(/[^A-Za-z0-9]+/g, "-"), ["Wanted (" + tdTzName() + ")", "Wanted (student local)", "Student offset", "Student", "Grade", "Band", "Course", "Result", "Booked", "Teacher"],
    (TD.lastRequests || []).map(function (r) {
      return [r.wanted, r.wantedLocal, r.studentOffset, r.student, r.grade, r.band, r.course, r.result, r.booked ? "Yes" : "No", r.teacher];
    }));
}

/** Re-draws the Weekly plan tab after a save, an undo or a setting change. */
async function tdPlanReload(teacherId) {
  var t = (TD.data ? TD.data.teachers : []).filter(function (x) { return x.teacherUserId === teacherId; })[0];
  var p = await tdPost("drill", $.extend(tdFilters(), { kind: "plan", teacherUserId: teacherId }));
  if (t && p.status == "1" && TD.panelTeacher === teacherId) {
    $("#tdDrawerBody .td-pane[data-pane='plan']").html(tdPlanHtml(t, p));
  }
}

function tdPlanMsg(ok, text) {
  $("#tdPlanMsg").html('<p class="' + (ok ? "td-pl-ok" : "td-pl-err") + '">' + tdEsc(text) + "</p>");
}

/** First click asks to confirm in place; the second saves. The server works the suggestion out again itself. */
async function tdPlanSave(teacherId, confirmed) {
  if (!confirmed) {
    $("#tdPlanSave").html('<b>Save the suggested hours for this teacher now?</b> '
      + '<button type="button" class="td-pl-btn" onclick="tdPlanSave(' + teacherId + ', true)">Yes, save</button> '
      + '<button type="button" class="td-pl-btn ghost" onclick="tdPlanReload(' + teacherId + ')">Cancel</button>');
    return;
  }
  $("#tdPlanSave .td-pl-btn").prop("disabled", true);
  try {
    var r = await tdPost("plan-action", $.extend(tdFilters(), { action: "save", teacherUserId: teacherId }));
    if (r.status == "1") {
      await tdPlanReload(teacherId);
    }
    tdPlanMsg(r.status == "1", r.message);
  } catch (e) {
    tdPlanMsg(false, "The hours could not be saved. Please try again.");
    $("#tdPlanSave .td-pl-btn").prop("disabled", false);
  }
}

/** Hours 0-23 covered by a list of [start, end] ranges. */
/** The cells of {@code step} minutes that minute ranges cover: {cell: true}. */
function tdCellSet(list, step) {
  var s = {};
  (list || []).forEach(function (r) { for (var m = r[0]; m < r[1]; m += step) { s[Math.floor(m / step) % (1440 / step)] = true; } });
  return s;
}

/** The minute ranges of a set of cells, e.g. step 30, {20,21,30} -> [[600,660],[900,930]]. */
function tdSetRanges(s, step) {
  var out = [];
  for (var c = 0; c < 1440 / step; c++) {
    if (!s[c]) { continue; }
    var last = out[out.length - 1];
    if (last && last[1] === c * step) { last[1] = (c + 1) * step; } else { out.push([c * step, (c + 1) * step]); }
  }
  return out;
}

/** The confirm box under a day's row: its hours now and after, as chips and a 24-hour strip, then Yes / Cancel. */
function tdPlanAskHtml(teacherId, weekday, action, now, to, locked) {
  var step = (TD.planCtx && TD.planCtx.p && TD.planCtx.p.stepMinutes) || 60, cells = 1440 / step;
  var N = tdCellSet(now, step), A = tdCellSet(to, step), L = tdCellSet(locked, step), name = TD_WEEK_LONG[weekday - 1];
  var count = function (s) { return Object.keys(s).length; };
  var hrs = function (s) { return tdNum(count(s) * step / 60); };
  var gone = {}, added = {};
  for (var h = 0; h < cells; h++) { if (N[h] && !A[h]) { gone[h] = true; } if (A[h] && !N[h]) { added[h] = true; } }
  var chips = function (s, mark) {
    var rs = tdSetRanges(s, step);
    if (!rs.length) { return "<span class='td-pl-chip'>Off</span>"; }
    return rs.map(function (r) {
      var cls = "", pre = "";
      var a = r[0] / step, b = r[1] / step;
      for (var h = a; h < b; h++) { if (L[h]) { cls = "lock"; pre = "🔒 "; } }
      if (mark === "now" && !Object.keys(A).some(function (h) { return h >= a && h < b; })) { cls = "gone"; pre = ""; }
      if (mark === "after" && !Object.keys(N).some(function (h) { return h >= a && h < b; })) { cls = "new"; pre = "+ "; }
      return "<span class='td-pl-chip " + cls + "'>" + pre + tdClockMin(r[0]) + " – " + tdClockMin(r[1]) + "</span>";
    }).join("");
  };
  var strip = function (s, other, after) {
    var out = "";
    for (var h = 0; h < cells; h++) {
      var c = !s[h] ? "" : L[h] ? "lock" : !other[h] ? (after ? "new" : "gone") : "on";
      out += "<i class='" + c + "' title='" + tdClockMin(h * step) + "'></i>";
    }
    return "<div class='td-pl-strip' style='grid-template-columns:repeat(" + cells + ",1fr)'>" + out + "</div>";
  };
  var ticks = "";
  for (var t = 0; t < 24; t++) { ticks += "<span>" + (t % 3 ? "" : tdClock(t).replace(" ", "")) + "</span>"; }
  var said = [];
  if (count(gone)) { said.push("<b>" + tdSetRanges(gone, step).map(function (r) { return tdClockMin(r[0]) + " – " + tdClockMin(r[1]); }).join(", ") + "</b> will be removed (−" + hrs(gone) + " h)."); }
  if (count(added)) { said.push("<b>" + tdSetRanges(added, step).map(function (r) { return tdClockMin(r[0]) + " – " + tdClockMin(r[1]); }).join(", ") + "</b> " + (action === "saveDay" ? "will be added" : "comes back") + " (+" + hrs(added) + " h)."); }
  said.push("Booked class hours stay. The teacher gets an email about " + name + " only.");
  var verb = action === "saveDay" ? "update" : "revert";
  return "<div class='td-pl-ask'><h4>" + (action === "saveDay" ? "Update " + name + "'s availability?" : "Revert " + name + " to before its last change?") + "</h4>"
    + "<div class='td-pl-askgrid'><span class='td-muted'>Now · " + hrs(N) + " h</span><div class='td-pl-chips'>" + chips(N, "now") + "</div>"
    + "<span class='td-muted'>After · " + hrs(A) + " h</span><div class='td-pl-chips'>" + chips(A, "after") + "</div>"
    + "<span></span><div>" + strip(N, A, false) + strip(A, N, true) + "<div class='td-pl-ticks'>" + ticks + "</div>"
    + "<div class='td-pl-legend'><span><i class='on'></i>stays</span><span><i class='lock'></i>booked class, stays</span><span><i class='gone'></i>removed</span><span><i class='new'></i>added</span></div></div></div>"
    + "<div class='td-pl-asksum'><div>" + said.join(" ") + "</div>"
    + '<button type="button" class="td-pl-btn ghost" onclick="tdPlanRedraw()">Cancel</button>'
    + '<button type="button" class="td-pl-btn" onclick="tdPlanDay(' + teacherId + ", " + weekday + ", '" + action + "', true)\">Yes, " + verb + " " + name + "</button></div></div>";
}

/** One day's Update or Revert: asks first in a box under that row, then saves and redraws the plan. */
async function tdPlanDay(teacherId, weekday, action, confirmed) {
  var p = TD.planCtx && TD.planCtx.p;
  var day = p && p.days.filter(function (x) { return x.weekday === weekday; })[0];
  var cell = $("#tdPlanDay" + weekday);
  if (!confirmed && p && day) {
    // revert puts back the hours before the last change, plus hours with a class booked ahead
    var to = action === "saveDay" ? day.suggested : ((p.revertable[weekday] || {}).before || []).concat(day.locked || []);
    $(".td-pl-askrow").remove();
    cell.closest("tr").after("<tr class='td-pl-askrow'><td colspan='8'>" + tdPlanAskHtml(teacherId, weekday, action, day.now || [], to, day.locked || []) + "</td></tr>");
    return;
  }
  var yes = $(".td-pl-askrow .td-pl-btn:not(.ghost)");
  $(".td-pl-askrow .td-pl-btn").prop("disabled", true);
  yes.text(action === "saveDay" ? "Saving…" : "Reverting…");
  try {
    var r = await tdPost("plan-action", $.extend(tdFilters(), { action: action, teacherUserId: teacherId, weekday: weekday }));
    if (r.status == "1") {
      yes.text("Done ✓ · refreshing…");
      await tdPlanReload(teacherId);
      tdPlanDone(weekday, true, r.message);
    } else {
      tdPlanAskFail(yes, r.message || "That day could not be saved.");
    }
    tdPlanMsg(r.status == "1", r.message);
  } catch (e) {
    tdPlanAskFail(yes, "That day could not be saved. Please try again.");
  }
}

/** A failed day save: the confirm box stays open with the reason, and its buttons work again. */
function tdPlanAskFail(yes, text) {
  $(".td-pl-askrow .td-pl-btn").prop("disabled", false);
  yes.text("Try again");
  $(".td-pl-askrow .td-pl-asksum>div").html("<span class='td-pl-askerr'>✕ " + tdEsc(text) + "</span>");
}

/** After a day save the plan is drawn again; this puts the result under that day's row for a few seconds. */
function tdPlanDone(weekday, ok, text) {
  var row = $("#tdPlanRow" + weekday);
  if (!row.length) {
    return;
  }
  var done = $("<tr class='td-pl-done'><td colspan='8'><div class='" + (ok ? "ok" : "err") + "'>" + (ok ? "✓ " : "✕ ") + tdEsc(text) + "</div></td></tr>");
  row.after(done);
  row[0].scrollIntoView({ block: "center", behavior: "smooth" });
  setTimeout(function () { done.fadeOut(400, function () { done.remove(); }); }, 6000);
}

async function tdPlanToggle(key, on, teacherId) {
  try {
    var r = await tdPost("plan-action", { action: "setting", key: key, on: String(on) });
    if (r.status == "1") {
      await tdPlanReload(teacherId);
    }
    tdPlanMsg(r.status == "1", r.message);
  } catch (e) {
    tdPlanMsg(false, "The setting could not be changed. Please try again.");
  }
}

async function tdPlanHistory(teacherId) {
  $("#tdPlanHist").html('<p class="td-muted">Loading…</p>');
  try {
    var r = await tdPost("plan-action", $.extend(tdFilters(), { action: "history", teacherUserId: teacherId }));
    $("#tdPlanHist").html(r.status == "1" ? tdPlanHistHtml(r.rows || [], teacherId) : '<p class="td-pl-err">' + tdEsc(r.message) + "</p>");
  } catch (e) {
    $("#tdPlanHist").html('<p class="td-pl-err">Past changes could not load. Please try again.</p>');
  }
}

/** Puts back the hours of the latest change, after a confirm in place. */
async function tdPlanUndo(logId, teacherId, confirmed) {
  if (!confirmed) {
    tdPlanMsg(true, "");
    $("#tdPlanMsg").html('<b>Put back the hours from before this change?</b> Hours booked since stay open. '
      + '<button type="button" class="td-pl-btn" onclick="tdPlanUndo(' + logId + ", " + teacherId + ', true)">Yes, undo</button> '
      + '<button type="button" class="td-pl-btn ghost" onclick="$(\'#tdPlanMsg\').empty()">Cancel</button>');
    return;
  }
  try {
    var r = await tdPost("plan-action", $.extend(tdFilters(), { action: "undo", logId: logId }));
    if (r.status == "1") {
      await tdPlanReload(teacherId);
      await tdPlanHistory(teacherId);
    }
    tdPlanMsg(r.status == "1", r.message);
  } catch (e) {
    tdPlanMsg(false, "The change could not be undone. Please try again.");
  }
}


/** A Totals figure teacher by teacher, with the same total as the box. */
function tdFigure(key) {
  if (!TD.data || !TD_FIGURES[key]) {
    return;
  }
  tdEnter("figure:" + key);
  tdOpen(tdFigureHtml(key, TD.data.teachers || []));
}

/**
 * A Students-card number: the band step (each band's requests, booked in green and not booked in red), then that band's
 * student-local hour slots, then the requests of one slot. Each step is its own popup; closing one shows the one under it.
 */
function tdRequestsByBand(match, title, booked, sameTime) {
  return tdBandStep({ kind: "requests", title: title, match: match || null, booked: booked, sameTime: sameTime });
}

function tdNotBookedByBand(match, label) {
  return tdBandStep({ kind: "notBooked", title: label, match: match || null });
}

function tdBandBody(c, band, slot) {
  var b = $.extend(tdFilters(), { kind: c.kind, match: c.match });
  if (c.booked === true || c.booked === false) {
    b.booked = c.booked;
  }
  if (c.sameTime === true || c.sameTime === false) {
    b.sameTime = c.sameTime;
  }
  if (band) {
    b.band = band;
  }
  return $.extend(b, slot || {});
}

async function tdBandStep(c) {
  TD.bandCtx = c;
  if (tdFilters().band) { // a band is already chosen in the page filter
    return tdBandGo(tdFilters().band);
  }
  tdEnter("band:" + c.kind + ":" + c.title);
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", tdBandBody(c, null));
    if (d.status != "1") {
      tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    tdOpen(tdBandPickHtml(c.title, d.total, d.byBand, d.byBandBooked));
  } catch (e) {
    tdOpen('<p class="muted">This could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

/** One band ("" = all bands): its requests by the student's own hour. */
async function tdBandGo(band) {
  var c = TD.bandCtx;
  if (!c) {
    return;
  }
  c.band = band || "";
  tdEnter("slots:" + c.kind + ":" + c.title + ":" + c.band);
  tdOpen('<p class="muted">Loading…</p>');
  try {
    var d = await tdPost("drill", tdBandBody(c, band));
    if (d.status != "1") {
      tdOpen('<p class="muted">' + tdEsc(d.message) + "</p>");
      return;
    }
    tdOpen(tdSlotsHtml(c, d));
  } catch (e) {
    tdOpen('<p class="muted">This could not load. Please try again.' + tdWhy(e) + "</p>");
  }
}

/** The requests (or the why-not-booked breakdown) of one student-local hour, east, west or both. */
function tdSlotGo(hour, side) {
  var c = TD.bandCtx;
  var label = c.title + (c.band ? " · " + c.band : "") + " · " + tdClock(hour) + " – " + tdClock(hour + 1) + " student local" + (side ? " · " + (side === "east" ? "East (+)" : "West (−)") : "");
  var slot = { localHour: hour, side: side || null };
  return c.kind === "notBooked" ? tdNotBooked(c.match, label, c.band || null, slot)
    : tdRequests(c.match, null, null, null, label, null, c.band || null, null, c.booked, c.sameTime, slot);
}

/**
 * Click-to-sort for every table in the popups (the teacher table has its own). Largest / latest / A-Z first; the same
 * header again flips it. Paged tables sort all their rows, not just the page shown. A "Sr." column is renumbered.
 */
var TD_MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

function tdSortKey(text) {
  var t = String(text || "").replace(/\s+/g, " ").trim();
  var m = t.match(/^(\d{1,2}) ([A-Z][a-z]{2})(?: (\d{4}))? · (\d{1,2})(?::(\d{2}))? ?([ap]m)/i); // 5 Dec · 12:30 pm, 5 Dec · 1 pm
  if (m && TD_MONTHS[m[2]] != null) {
    var h = (+m[4] % 12) + (m[6].toLowerCase() === "pm" ? 12 : 0);
    return { n: ((+(m[3] || 2000) * 12 + TD_MONTHS[m[2]]) * 31 + +m[1]) * 1440 + h * 60 + +(m[5] || 0) };
  }
  m = t.match(/^(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/i); // 10 am – 11 am
  if (m) {
    return { n: ((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +(m[2] || 0) };
  }
  m = t.replace(/,/g, "").match(/^[−-]?\d+(\.\d+)?/); // 1,234 · 12.5h · 45% · 30 min
  if (m) {
    return { n: parseFloat(m[0].replace("−", "-")) };
  }
  return { s: t === "—" ? "" : t.toLowerCase() };
}

function tdCompareKeys(a, b) {
  if (a.n != null && b.n != null) {
    return a.n - b.n;
  }
  if (a.n != null || b.n != null) {
    return a.n != null ? 1 : -1; // numbers above blanks and words when largest-first
  }
  return a.s < b.s ? -1 : a.s > b.s ? 1 : 0;
}

$(document).off("click.tdsort").on("click.tdsort", ".td-drawer:not(#tdList) .td-panel-body thead th, .td-pop thead th, #tdMain thead th", function () {
  var th = $(this);
  var table = th.closest("table");
  if (th.attr("colspan") || th.hasClass("td-sortable") || table.is(".td-pl-heat, .td-heat") || table.find("#tdTzHead").length || th.find("button, a, input").length) {
    return;
  }
  var col = th.index();
  var first = tdSortKey(table.find("tbody tr").first().children().eq(col).text());
  var now = th.attr("aria-sort");
  // first click: numbers and times largest first, words A to Z; the next click flips it
  var dir = now === "descending" ? "ascending" : now === "ascending" ? "descending" : first.n != null ? "descending" : "ascending";
  var isSr = /^sr/i.test(table.find("thead th").first().text().trim());
  var cmp = function (x, y) { var c = tdCompareKeys(x.k, y.k); return dir === "ascending" ? c : -c; };
  var renumber = function (rows) {
    if (isSr && col !== 0) {
      rows.forEach(function (r, i) { $(r.el).children().first().text(i + 1); });
    }
  };
  var paged = table.closest(".td-pg");
  if (paged.length && TD.pg && TD.pg[paged.attr("id").replace("tdpg-", "")]) {
    var g = TD.pg[paged.attr("id").replace("tdpg-", "")];
    var rows = g.rows.map(function (r) {
      var el = $(r[0])[0];
      return { el: el, k: tdSortKey($(el).children().eq(col).text()), search: r[1] };
    });
    rows.sort(cmp);
    renumber(rows);
    g.rows = rows.map(function (r) { return [r.el.outerHTML, r.search]; });
    g.page = 0;
    g.sort = { col: col, dir: dir };
    paged.html(tdPagedInner(paged.attr("id").replace("tdpg-", "")));
    tdSortMark(paged.find("table"), col, dir);
    return;
  }
  var body = table.children("tbody");
  if (body.children("tr.td-band").length) { // band rows with their grade rows under them: sort the bands, and the grades inside each
    var groups = [];
    body.children("tr").each(function () {
      if ($(this).hasClass("td-band") || !groups.length) {
        groups.push({ el: this, k: tdSortKey($(this).children().eq(col).text()), kids: [] });
      } else {
        groups[groups.length - 1].kids.push({ el: this, k: tdSortKey($(this).children().eq(col).text()) });
      }
    });
    groups.sort(cmp);
    groups.forEach(function (g) {
      g.kids.sort(cmp);
      body.append(g.el).append(g.kids.map(function (r) { return r.el; }));
    });
    tdSortMark(table, col, dir);
    return;
  }
  var list = body.children("tr").filter(function () { return !$(this).children("[colspan]").length; }).get().map(function (el) {
    return { el: el, k: tdSortKey($(el).children().eq(col).text()) };
  });
  if (list.length < 2) {
    return;
  }
  list.sort(cmp);
  renumber(list);
  body.append(list.map(function (r) { return r.el; }));
  tdSortMark(table, col, dir);
});

/** Marks the sorted header with ▲ / ▼ and clears the others. */
function tdSortMark(table, col, dir) {
  table.find("thead th").each(function (i) {
    var th = $(this);
    if (!th.find(".td-sortmark").length) {
      th.append('<span class="td-sortmark" aria-hidden="true"></span>');
    }
    th.attr("aria-sort", i === col ? dir : "none");
  });
}


/** Countries table header: sort the countries in each group; the same header again flips it. */
function tdTzSort(key) {
  var st = TD.tz;
  st.dir = st.sort === key ? (st.dir === "asc" ? "desc" : "asc") : key === "country" ? "asc" : "desc";
  st.sort = key;
  tdRenderTz();
  $("#tdTzHead .td-sortable").each(function () {
    this.setAttribute("aria-sort", this.getAttribute("data-sort") === st.sort ? (st.dir === "asc" ? "ascending" : "descending") : "none");
  });
}
