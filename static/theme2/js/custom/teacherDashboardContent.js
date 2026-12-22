/* Teacher Dashboard: markup and styles. Logic and server calls are in teacherDashboard.js. */

var TD_DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
var TD_STATUS = {
  NO_AVAILABILITY: ["○", "No availability", "td-c-none"],
  OVERLOAD: ["▲", "Overload", "td-c-over"],
  FULL: ["●", "Full", "td-c-full"],
  ROOM: ["＋", "Has room", "td-c-room"],
  HEALTHY: ["✓", "Healthy", "td-c-ok"]
};
var TD_RESULT = { AVAILABLE: "Got asked time", NEAREST: "Offered nearby", NONE: "No slot" };

function tdEsc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function tdH(v) {
  return v == null ? "—" : (Math.round(v * 10) / 10) + "h";
}

function tdMin(m) {
  m = Math.round(m || 0);
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}

function tdNum(v) {
  return v == null ? "—" : String(Math.round(v * 10) / 10);
}

function tdPct(v) {
  return v == null ? "—" : v + "%";
}

function tdTime(iso) {
  if (!iso) {
    return "—";
  }
  var d = new Date(iso.length === 16 ? iso + ":00" : iso);
  if (isNaN(d)) {
    return tdEsc(iso);
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " + tdClockOf(d);
}

function tdLink(label, attrs) {
  return '<button type="button" class="td-link" ' + attrs + ">" + label + "</button>";
}

function tdEnsureStyles() {
  if (document.getElementById("tdStyles")) {
    return;
  }
  var css = ""
    + ".td{--td-line:#e3e2dd;--td-ink2:#52514e;--td-ink3:#7b7a75;--td-blue:#2a78d6;--td-orange:#eb6834;--td-track:#e6e5e0;--td-crit:#d03b3b;--td-good:#0ca30c;--td-info:#16aaff;"
    + "--td-b1:#cde2fb;--td-b2:#86b6ef;--td-b3:#3987e5;--td-b4:#1c5cab;--td-b5:#0d366b;font-size:14px}"
    + ".td{color:#1f1e1b;max-width:1440px}.td-muted{color:var(--td-ink3)}"
    + ".td-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin:4px 0 16px}.td-head h1{font-size:22px;font-weight:600;margin:0;letter-spacing:-.01em}"
    + ".td-head p{margin:4px 0 0;color:var(--td-ink2);font-size:14px}.td-pill{flex:none;background:#fff;border:1px solid var(--td-line);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--td-ink2);white-space:nowrap}"
    + ".td-filterbar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px;background:#fff;border:1px solid var(--td-line);border-radius:12px;padding:14px 16px;margin-bottom:20px}"
    + ".td-field{display:flex;flex-direction:column;gap:6px;margin:0}.td-field>span{font-size:12px;font-weight:600;color:var(--td-ink2)}"
    + ".td-field select,.td-dates input{height:36px;border:1px solid var(--td-line);border-radius:8px;padding:0 10px;font-size:13px;background:#fff;color:inherit;min-width:150px}"
    + ".td-field select:focus,.td-dates input:focus,.td-search input:focus{outline:2px solid #bcd5f6;border-color:var(--td-blue)}"
    + "#tdTeacherBox .select2-container .select2-selection--single{height:36px;border:1px solid var(--td-line);border-radius:8px}#tdTeacherBox .select2-selection__rendered{line-height:34px!important;font-size:13px;padding-left:10px}#tdTeacherBox .select2-selection__arrow{height:34px!important}#tdTeacherBox .select2-selection__clear{font-size:18px;margin-right:22px;color:#94a3b8}"
    + ".td-dates{display:flex;align-items:center;gap:6px;color:var(--td-ink3)}.td-dates input{min-width:0;width:150px}"
    + ".td-seg{display:inline-flex;border:1px solid var(--td-line);border-radius:8px;overflow:hidden;height:36px}.td-seg button{border:0;background:#fff;padding:0 12px;font-size:13px;color:var(--td-ink2);cursor:pointer}"
    + ".td-seg button+button{border-left:1px solid var(--td-line)}.td-seg button:hover{background:#f4f7fb;color:#1f63c4}"
    + ".td-apply{display:flex;gap:8px;margin-left:auto}.td-apply .td-btn{height:36px;padding:0 20px;font-weight:600}"
    + ".td-group-label{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--td-ink3);margin:0 0 8px}"
    + ".td-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:20px}"
    + ".td-kpi{display:flex;flex-direction:column;gap:4px;text-align:left;background:#fff;border:1px solid var(--td-line);border-radius:12px;padding:16px 18px;font:inherit;color:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}"
    + ".td-kpi:hover{border-color:#b9cfee;box-shadow:0 2px 10px rgba(31,99,196,.08)}.td-kpi:focus-visible{outline:2px solid var(--td-blue);outline-offset:2px}.td-kpi.is-empty{cursor:default;box-shadow:none}"
    + ".td-kpi-label{font-size:13px;color:var(--td-ink2)}.td-kpi-value{font-size:30px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums}.td-kpi-hint{font-size:12px;color:var(--td-ink3)}"
    + ".td-kpi-bar{display:block;height:4px;border-radius:4px;background:#eeede9;margin-top:8px;overflow:hidden}.td-kpi-bar i{display:block;height:100%;background:#8fb6ea;border-radius:4px}"
    + ".td-kpi.is-good .td-kpi-bar i{background:var(--td-good)}.td-kpi.is-warn .td-kpi-bar i{background:#e3a32a}.td-kpi.is-bad{border-left:4px solid var(--td-crit)}.td-kpi.is-bad .td-kpi-value{color:var(--td-crit)}.td-kpi.is-bad .td-kpi-bar i{background:var(--td-crit)}"
    + ".td-section{background:#fff;border:1px solid var(--td-line);border-radius:12px;margin-bottom:20px;overflow:hidden}"
    + ".td-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:16px 20px 12px}"
    + ".td-section-head h2{font-size:16px;font-weight:600;margin:0}.td-section-head p{margin:4px 0 0;font-size:13px;color:var(--td-ink2)}"
    + ".td-section-body{padding:4px 20px 18px}.td-help-inline{padding:0 20px;margin:0 0 8px}.td-help-inline>div{margin-top:8px;padding:10px 14px;background:#f8f8f6;border-radius:8px;line-height:1.5}"
    + ".td-stat{text-align:right}.td-stat span{display:block;font-size:12px;color:var(--td-ink3)}.td-stat b{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}"
    + ".td-table th,.td-table td{padding:10px 12px;border-top:1px solid #eeede9}.td-table thead th{background:#fafaf8;border-top:0;border-bottom:1px solid var(--td-line);white-space:nowrap}"
    + ".td-table tbody th{font-weight:500}.td-table th small{display:block;font-weight:400;color:var(--td-ink3);font-size:12px;margin-top:2px}.td-table th.td-indent{padding-left:44px}.td-empty{text-align:center!important;color:var(--td-ink3);padding:24px!important}"
    + ".td-served{display:inline-flex;align-items:center;gap:8px;font-variant-numeric:tabular-nums}.td-served-bar{width:64px;height:6px;border-radius:6px;background:#eeede9;overflow:hidden}"
    + ".td-served-bar i{display:block;height:100%;background:var(--td-good);border-radius:6px}.td-served-bar i.is-low{background:#e3a32a}"
    + ".td-badge-bad{display:inline-block;background:#fdecec;border-radius:999px;padding:0 4px}.td-badge-bad .td-link{color:#b32b2b}"
    + ".td-table tr.td-band th,.td-table tr.td-band td{background:#fcfcfb;font-weight:600}.td-table tr.td-band:hover th,.td-table tr.td-band:hover td{background:#f8fafc}"
    + ".td-toggle{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--td-line)!important;border-radius:6px;margin-right:8px;font-size:10px;color:var(--td-ink2)!important;background:#fff!important}"
    + ".td-toggle:hover{border-color:#b9cfee!important;color:#1f63c4!important}.td-note{margin-bottom:16px}.td .td-note-info{background:#f2f7fe;border-color:#c9dcf6;margin:-4px 0 16px}"
    + ".td-why-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.td-why{border:1px solid var(--td-line);background:#fafaf8;border-radius:999px;padding:5px 12px;font:inherit;font-size:13px;color:var(--td-ink);cursor:pointer}"
    + ".td-why:hover{border-color:#b9cfee;background:#f2f7fe}.td-why b{font-weight:600}.td-why-go{color:#1f63c4;font-weight:500;margin-left:4px}"
    + ".td-reasons{display:grid;gap:8px;margin-bottom:8px}.td-reason{display:flex;flex-direction:column;gap:6px;text-align:left;border:1px solid var(--td-line);background:#fff;border-radius:10px;padding:10px 12px;font:inherit;color:inherit;cursor:pointer}"
    + ".td-reason:hover{border-color:#b9cfee}.td-reason.on{border-color:var(--td-blue);box-shadow:0 0 0 1px var(--td-blue)}.td-reason[disabled]{opacity:.55;cursor:default}"
    + ".td-reason-top{display:flex;justify-content:space-between;gap:12px;font-size:13.5px}.td-reason-top i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:-1px}"
    + ".td-skel{display:block;border-radius:8px;background:linear-gradient(90deg,#eeede9 25%,#f7f6f3 50%,#eeede9 75%);background-size:200% 100%;animation:tdSkel 1.2s ease-in-out infinite}"
    + "@keyframes tdSkel{0%{background-position:200% 0}100%{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){.td-skel{animation:none}}"
    + ".td-skel-card{background:#fff;border-radius:4px;box-shadow:0 2px 12px rgba(15,23,42,.08);padding:18px 22px;margin-bottom:16px;display:flex;flex-direction:column;gap:12px}"
    + ".td-skel-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}@media(max-width:1100px){.td-skel-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}"
    + ".td-wm-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:0 0 12px}.td-wm-q{margin-left:auto;height:36px;border:1px solid var(--td-line);border-radius:8px;padding:0 12px;font:inherit;font-size:13px;min-width:220px}"
    + ".td-wm-reasons{grid-template-columns:repeat(2,minmax(0,1fr))}.td-wm-stu{border:1px solid var(--td-line);border-radius:10px;margin-bottom:8px;overflow:hidden}"
    + ".td-wm-head{display:grid;grid-template-columns:20px minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.6fr);gap:12px;align-items:center;width:100%;text-align:left;border:0;background:#faf9f6;padding:12px 16px;font:inherit;color:inherit;cursor:pointer}"
    + ".td-wm-head:hover{background:#f4f7fb}.td-wm-head small{display:block;color:var(--td-ink3);font-size:12px}.td-wm-arrow{color:var(--td-ink3)}.td-wm-band{font-size:12px;border:1px solid var(--td-line);border-radius:6px;padding:1px 7px;color:var(--td-ink2)}"
    + ".td-wm-stu table{margin:0}@media(max-width:900px){.td-wm-head{grid-template-columns:20px minmax(0,1fr) minmax(0,1fr)}.td-wm-reasons{grid-template-columns:minmax(0,1fr)}}"
    + ".td-wm-tiles{grid-template-columns:repeat(3,minmax(0,1fr))!important}.td-short-time{font-weight:600}.td-short-boxnote{display:block;margin-top:6px;font-size:11.5px;color:var(--td-ink3)}.td-short-split{margin:6px 0 0;padding-left:16px;font-size:12.5px;color:var(--td-ink2)}.td-short-split li{margin:2px 0}.td-slotcard .td-short-boxnote b,.td-slotcard .td-short-split b{display:inline;font-size:inherit;font-weight:600;margin:0}.td-short-tip{position:fixed;z-index:1200;width:min(440px,92vw);max-height:60vh;overflow:auto;background:#fff;border:1px solid var(--td-line);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.18);padding:10px 12px;font-size:12.5px}.td-short-thead{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.td-short-tday{border-radius:8px;padding:6px 8px;margin-top:6px}.td-short-tday small{display:block}.td-short-tline{display:flex;justify-content:space-between;gap:8px}.td-short-tday.r{background:#fdecec;color:#7f1d1d}.td-short-tday.o{background:#fdf1dc;color:#7c4a03}.td-short-tday.g{background:#ecf6e3;color:#2f5410}.td-short-tag.move{background:#e8f1fb;color:#0c447c}.td-short-key{margin-top:8px;color:var(--td-ink3)}.td-short-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 10px;vertical-align:-1px}.td-short-key i:first-child{margin-left:0}.td-short-key i.r{background:#f4b4b4}.td-short-key i.o{background:#f6cf8d}.td-short-key i.g{background:#bfe0a0}.td-short-table{table-layout:fixed;width:100%}.td-short-table td{overflow-wrap:anywhere;vertical-align:top}.td-short-table td small{display:block}.td-short-tag{max-width:100%;white-space:normal}.td-short-more{display:inline}.td-short-more summary{display:inline;cursor:pointer;text-decoration:underline;margin-left:4px}.td-short-start td:first-child{white-space:nowrap}.td-short-hour td{background:#fafaf7;font-weight:600}.td-short-start td:first-child{padding-left:28px;color:var(--td-ink2)}.td-short-tag{display:inline-block;margin-top:4px;border-radius:6px;padding:2px 8px;font-size:12px;background:#f3f4f6;color:var(--td-ink2)}.td-short-tag.why{background:#fef2f2;color:#991b1b}.td-short-tag.ok{background:#f0fdf4;color:#166534}.td-short-tag.warn{background:#fef9c3;color:#854d0e}.td-short-ok{color:#15803d}.td-short-count{display:inline-block;min-width:20px;text-align:center;margin-left:4px;background:#fde7c7;color:#92400e;border-radius:999px;font-size:12px;padding:1px 7px}.td-short-count.zero{background:#eef0f4;color:#9ca3af}.td-short-st{display:inline-block;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600;white-space:nowrap}.td-short-st.ok{background:#dcfce7;color:#166534}.td-short-st.part{background:#fef3c7;color:#92400e}.td-short-st.no{background:#fee2e2;color:#991b1b}.td-short-st.else{background:#e0e7ff;color:#3730a3}.td-short-st.off{background:#f3f4f6;color:#6b7280}.td-pop-card.wide{width:min(980px,100%)}.td-wm-fit{display:flex;gap:2px;margin-top:4px}.td-wm-fit i{width:14px;height:8px;border-radius:2px;background:#eeede9}.td-wm-fit i.ok{background:#bfe3bd}.td-wm-fit i.no{background:#f4b6c1}.td-wm-bad{color:#b4233c;font-weight:600}.td-wm-ok{color:#13870f;font-weight:600}"
    + ".td-cu{min-width:250px}.td-cu-f{font-size:12.5px;color:var(--td-ink2);line-height:1.5;white-space:nowrap}.td-cu-f b{color:#1f1e1b;font-weight:600}.td-cu-f small{display:inline!important}.td-cu-p{font-size:11.5px;color:var(--td-ink3);line-height:1.4;white-space:nowrap;margin:0 0 3px 10px}"
    + ".td-cu-bar{position:relative;display:flex;gap:2px;height:8px;margin:7px 0 5px;background:#eeede9;border-radius:4px}.td-cu-bar i{display:block;height:100%}.td-cu-bar i:first-child{border-radius:4px 0 0 4px}"
    + ".td-cu-bar i.in,.td-cu-leg i.in{background:var(--td-blue)}.td-cu-bar i.out,.td-cu-leg i.out{background:var(--td-orange)}.td-cu-mark{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:#1f1e1b}"
    + ".td-cu-leg{display:flex;gap:12px;align-items:baseline;font-size:12px;color:var(--td-ink2);white-space:nowrap}.td-cu-leg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}"
    + ".td-cu-sub{display:block;font-size:12px;color:var(--td-ink3);margin-top:2px;white-space:nowrap}.td-cu-above{color:#c2531c;font-weight:600}.td-tt th.td-cu-h small{font-weight:400}"
    + ".td-reason-bar{height:6px;border-radius:6px;background:#eeede9;overflow:hidden}.td-reason-bar i{display:block;height:100%}.td-reason small{font-size:12px;color:var(--td-ink3)}"
    + ".td-totals-label{font-size:12px;color:var(--td-ink2);font-weight:600;margin:0 0 6px}.td-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.td-totals+.td-section{margin-top:10px}"
    + ".td-total{display:flex;flex-direction:column;gap:2px;text-align:left;background:#fff;border:1px solid var(--td-line);border-radius:10px;padding:10px 14px;font:inherit;color:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}"
    + ".td-total:hover{border-color:#b9cfee;box-shadow:0 2px 10px rgba(31,99,196,.08)}.td-total:focus-visible{outline:2px solid var(--td-blue);outline-offset:2px}"
    + ".td-total-label{font-size:12px;color:var(--td-ink2)}.td-total-value{font-size:19px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.td-total-hint{font-size:11.5px;color:var(--td-ink3)}"
    + ".td-total.is-out .td-total-value{color:#c2531c}.td-group-label .td-muted{text-transform:none;letter-spacing:0;font-weight:400}"
    + ".td-booked{background:#fff;border:1px solid var(--td-line);border-radius:12px;padding:14px 18px;margin:-8px 0 24px}"
    + ".td-booked-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:14px;margin-bottom:10px}.td-booked-head b{font-weight:600}"
    + ".td-booked-bar{display:flex;gap:2px;height:12px;border-radius:6px;overflow:hidden;background:#eeede9}"
    + ".td-booked-bar button{border:0;padding:0;height:100%;cursor:pointer}.td-booked-bar .is-booked,.td-booked-item i.is-booked{background:#3f9b4f}.td-booked-bar .is-other,.td-booked-item i.is-other{background:#9fd3a8}.td-booked-bar .is-not,.td-booked-item i.is-not{background:#d04a3f}"
    + ".td-booked-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}.td-booked-item{display:flex;gap:10px;align-items:flex-start}"
    + ".td-booked-item i{flex:none;width:10px;height:10px;border-radius:3px;margin-top:6px}.td-booked-item b{font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}"
    + ".td-booked-item span:not(.td-muted){display:block;font-size:13px;color:var(--td-ink)}.td-booked-item small{display:block;font-size:12px;color:var(--td-ink3)}"
    + "@media(max-width:700px){.td-booked-items{grid-template-columns:minmax(0,1fr)}}" + ""
    + ".td-booked-bar button:hover{filter:brightness(1.08)}.td-booked-bar button:focus-visible{outline:2px solid var(--td-blue);outline-offset:1px}"
    + ".td-booked-note{margin:10px 0 0;font-size:12px;color:var(--td-ink3);line-height:1.5}"
    + ".td-stu{background:#fff;border:1px solid var(--td-line);border-radius:12px;padding:12px 18px 14px;margin-bottom:24px}.td-stu-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin-bottom:8px;font-size:14px}.td-stu-head b{font-weight:600;font-size:15px}.td-stu-head .td-muted{font-size:12px}"
    + ".td-stu-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:12px;align-items:start;padding:6px 0}.td-stu-row+.td-stu-row{border-top:1px solid #f0efeb}.td-stu-name{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--td-ink3);padding-top:1px}"
    + ".td-stu-bar{display:flex;gap:2px;height:8px;border-radius:4px;overflow:hidden;background:#eeede9}.td-stu-bar button{border:0;padding:0;height:100%;cursor:pointer}.td-stu-bar button:hover{filter:brightness(1.08)}.td-stu-bar button:focus-visible{outline:2px solid var(--td-blue);outline-offset:1px}"
    + ".td-stu-legend{display:flex;flex-wrap:wrap;gap:4px 22px;margin-top:6px;font-size:13px;color:var(--td-ink2)}.td-stu-legend span{display:inline-flex;align-items:baseline;gap:5px}.td-stu-legend i{flex:none;align-self:center;width:8px;height:8px;border-radius:2px}.td-stu-legend em{font-style:normal;color:var(--td-ink3);font-size:12px}.td-stu-legend .td-link,.td-stu-legend a,.td-stu-legend button{font-weight:600}"
    + ".td-stu .c-exact,.td-stu .c-same{background:#3f9b4f}.td-stu .c-near{background:#e3a32a}.td-stu .c-other{background:#9fd3a8}.td-stu .c-none,.td-stu .c-not{background:#d04a3f}.td-stu .td-why-row{margin-top:8px;padding-top:10px;border-top:1px solid #f0efeb}.td-stu .td-why{padding:3px 10px;font-size:12.5px}"
    + ".td-toggle i{display:none}.td-toggle:before{content:'+';font-size:14px;line-height:1}.td-toggle[aria-expanded=true]:before{content:'−'}"
    + ".td-toggle{padding:0;cursor:pointer;font:inherit}"
    + ".td h2{font-size:16px;margin:0 0 2px;font-weight:600}.td-lead{color:var(--td-ink2);margin:0 0 12px;font-size:13px}"
    + ".td-filters{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.td-filters label{display:flex;flex-direction:column;font-size:12px;color:var(--td-ink3);gap:3px}"
    + ".td-filters input,.td-filters select{border:1px solid var(--td-line);border-radius:8px;padding:6px 10px;font-size:13px;min-width:140px;background:#fff}"
    + ".td-btn{border:1px solid var(--td-line);background:#fff;border-radius:8px;padding:6px 14px;font-size:13px;cursor:pointer}.td-btn.primary{background:var(--td-blue);border-color:var(--td-blue);color:#fff}"
    + ".td-hero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.td-hero>div{padding:2px 16px;border-left:1px solid var(--td-line)}.td-hero>div:first-child{border:0;padding-left:0}"
    + ".td-big{font-size:34px;font-weight:700;line-height:1.15}.td-lbl{color:var(--td-ink2);font-size:13px}.td-sub{color:var(--td-ink3);font-size:12px}.td-none .td-big{color:var(--td-crit)}"
    + ".td-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}"
    + ".td-tile{display:flex;flex-direction:column;gap:2px;text-align:left;background:#fff;border:1px solid var(--td-line);border-radius:12px;padding:14px 16px;font:inherit;color:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}"
    + ".td-tile:hover{border-color:#b9cfee;box-shadow:0 2px 10px rgba(31,99,196,.08)}.td-tile:focus-visible{outline:2px solid var(--td-blue);outline-offset:2px}.td-tile.on{border-color:var(--td-blue);box-shadow:0 0 0 1px var(--td-blue)}"
    + ".td-tile-label{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--td-ink2)}.td-tile-label i{width:8px;height:8px;border-radius:999px;background:#9a9993}"
    + ".td-tile.is-all .td-tile-label i{background:var(--td-blue)}.td-tile.is-none .td-tile-label i{background:#9a9993}.td-tile.is-full .td-tile-label i{background:var(--td-crit)}.td-tile.is-over .td-tile-label i{background:var(--td-orange)}.td-tile.is-room .td-tile-label i{background:var(--td-info)}"
    + ".td-tile-value{font-size:24px;font-weight:600;font-variant-numeric:tabular-nums}.td-tile-hint{font-size:12px;color:var(--td-ink3)}.td-tile:hover .td-tile-hint{color:#1f63c4}"
    + ".td-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}"
    + ".td table{border-collapse:collapse;width:100%}.td th,.td td{text-align:left;padding:6px 9px;border-top:1px solid var(--td-line);vertical-align:middle}"
    + ".td thead th{border-top:0;color:var(--td-ink2);font-size:12px;font-weight:600;vertical-align:bottom}.td th small,.td td small{display:block;font-weight:400;color:var(--td-ink3);font-size:11.5px}"
    + ".td .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.td .muted{color:var(--td-ink3)}.td .strong{font-weight:700}"
    + ".td tr.td-band th,.td tr.td-band td{background:#f4f4f1;font-weight:700}.td th.td-indent{padding-left:24px;font-weight:500}.td tr.td-hot .strong{color:var(--td-crit)}"
    + ".td .td-out{color:var(--td-orange);font-weight:700}.td-scroll{overflow-x:auto}.td-sticky-head{max-height:calc(100vh - 150px);overflow:auto}.td-sticky-head thead th{position:sticky;top:0;z-index:2;background:#fff;box-shadow:inset 0 -1px 0 var(--td-line)}"
    + ".td-link{text-align:left;background:none;border:0;padding:1px 4px;margin:-1px -4px;border-radius:5px;color:#1f63c4;text-decoration:none;font:inherit;font-weight:500;cursor:pointer}.td-link:hover{background:#eaf2fd;color:#174f9e}.td-link:focus-visible{outline:2px solid var(--td-blue);outline-offset:1px}.td-out .td-link{color:#c2531c}.td-out .td-link:hover{background:#fdeee6}"
    + ".td-heat{border-collapse:separate!important;border-spacing:2px;width:auto!important}.td-heat th,.td-heat td{border:0!important;padding:0!important;text-align:center!important;font-size:11px}"
    + ".td-heat tbody th{padding-right:6px!important;text-align:right!important;color:var(--td-ink2);font-weight:500}"
    + ".td-heat td{width:26px;height:24px;border-radius:4px;background:var(--td-track);cursor:default}.td-heat td.click{cursor:pointer}"
    + ".td-heat.blue td.s1{background:var(--td-b1)}.td-heat.blue td.s2{background:var(--td-b2)}.td-heat.blue td.s3{background:var(--td-b3);color:#fff}.td-heat.blue td.s4{background:var(--td-b4);color:#fff}.td-heat.blue td.s5{background:var(--td-b5);color:#fff}"
    + ".td-heat.org td.s1{background:#fbe1d6}.td-heat.org td.s2{background:#f7c3ad}.td-heat.org td.s3{background:#f3a07f}.td-heat.org td.s4{background:#ef8256}.td-heat.org td.s5{background:var(--td-orange);color:#fff}"
    + ".td-heat td.flag{outline:2px solid var(--td-crit);outline-offset:-2px}.td-demand td{width:auto;min-width:34px;height:34px;font-size:12px}.td-demand{width:100%!important}"
    + ".td-key{display:flex;gap:14px;flex-wrap:wrap;color:var(--td-ink2);font-size:12px;margin-top:8px}.td-key i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:5px}"
    + ".td-bar{display:flex;gap:2px;height:12px;min-width:80px}.td-bar i{display:block;height:100%}.td-b-in{background:var(--td-blue);border-radius:4px 0 0 4px}.td-b-free{background:var(--td-track)}.td-b-out{background:var(--td-orange);border-radius:0 4px 4px 0}"
    + ".td-chips{display:flex;flex-direction:column;align-items:flex-start;gap:4px}.td-chip{display:inline-flex;align-items:center;gap:4px;border:0;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:500;line-height:1.5;white-space:nowrap;background:#f1f1ef;color:#4b4a46}"
    + ".td-c-over{background:#fdeee6;color:#a8430f}.td-c-full{background:#fdecec;color:#b32b2b}.td-c-room{background:#e7f1fd;color:#0b5394}.td-c-ok{background:#e7f5e7;color:#1d6b1d}.td-c-none{background:#f1f1ef;color:#5f5e5a}.td table:not(.td-pl-heat):not(.td-heat) tbody tr:hover>td,.td table:not(.td-pl-heat):not(.td-heat) tbody tr:hover>th{background:#f8fafc}.td thead th{font-size:12px;color:#6b6a65;font-weight:600}.td-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:14px}.td-search{position:relative;margin:0}.td-search input{border:1px solid var(--td-line);border-radius:8px;padding:8px 12px 8px 32px;font-size:13px;width:240px;background:#fff}.td-search:before{content:'';position:absolute;left:11px;top:50%;width:14px;height:14px;transform:translateY(-50%);opacity:.55;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.5' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.5-3.5'/%3E%3C/svg%3E\") no-repeat center/contain}.td-full tbody th .td-link,.td-full tbody td:nth-child(3) .td-link{white-space:nowrap}.td-count{font-size:13px;color:var(--td-ink2)}.td .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}.td-filterchip{display:inline-flex;align-items:center;gap:6px;background:#eaf2fd;color:#174f9e;border-radius:999px;padding:3px 4px 3px 10px;font-size:12.5px;font-weight:500}.td-filterchip button{border:0;background:transparent;color:inherit;width:20px;height:20px;border-radius:999px;cursor:pointer;line-height:1}.td-filterchip button:hover{background:#d5e5fb}.td-toolbar .td-btn{margin-left:auto}.td-help{margin:0 0 12px;font-size:13px;color:var(--td-ink2)}.td-help summary{cursor:pointer;color:#1f63c4;font-weight:500;width:max-content}.td-help dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:10px 0 0;padding:12px 14px;background:#f8f8f6;border-radius:8px}.td-help dt{font-weight:600;color:var(--td-ink)}.td-help dd{margin:0}"
    + ".td-drawer{position:fixed;inset:0;z-index:1060;display:none}#tdList{z-index:1055}.td-full .td-panel{width:100%;left:0}.td-full .td-panel-body{padding:16px 24px 32px}.td-full th,.td-full td{padding:10px 6px}.td thead th.n{white-space:normal;min-width:46px}.td-drawer.open{display:block}.td-shade{position:absolute;inset:0;background:rgba(0,0,0,.45)}"
    + ".td-panel{box-sizing:border-box;position:absolute;top:0;right:0;bottom:0;width:min(max(85vw,760px),100%);background:#fff;overflow-y:auto;padding:0;box-shadow:-12px 0 32px rgba(15,23,42,.18);display:flex;flex-direction:column}"
    + ".td-panel-bar{position:sticky;top:0;z-index:3;display:flex;align-items:flex-start;gap:16px;padding:18px 24px 14px;background:#fff;border-bottom:1px solid var(--td-line)}"
    + ".td-panel-head{flex:1;min-width:0}.td-panel-head h2{margin:0;font-size:18px;line-height:1.3;font-weight:600}.td-panel-head .td-sub{margin:4px 0 0;font-size:13px;color:var(--td-ink2)}"
    + ".td-panel-body{padding:20px 24px 40px}"
    + ".td-panel h3{font-size:14px;margin:24px 0 8px;font-weight:600}.td-x{flex:none;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:transparent;font-size:22px;line-height:1;color:var(--td-ink2);cursor:pointer;margin:-4px -8px 0 0}.td-x:hover{background:#f1f1ef;color:var(--td-ink)}.td-x:focus-visible{outline:2px solid var(--td-blue);outline-offset:2px}"
    + ".td-mini{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}.td-mini div{border:1px solid var(--td-line);border-radius:8px;padding:8px 10px}.td-mini b{display:block;font-size:18px}"
    + ".td-panel td,.td-panel th{font-size:13px;padding:8px 8px}.td tr.td-tot th,.td tr.td-tot td{border-top:2px solid var(--td-ink2);font-weight:700}"
    + ".td-note{background:#fff8e6;border:1px solid #f3d48a;border-radius:8px;padding:8px 12px;font-size:13px;margin-bottom:12px}"
    + "@media(max-width:1100px){.td-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.td-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.td-tiles,.td-kpis,.td-mini{grid-template-columns:minmax(0,1fr)}.td-head{flex-direction:column}.td-apply{margin-left:0}.td-section-head{flex-direction:column}.td-stat{text-align:left}}";
  css += ".td-tabs{display:flex;gap:4px;border-bottom:1px solid var(--td-line);margin:-4px 0 16px}.td-tab{border:0;background:none;padding:8px 14px;font:inherit;font-size:14px;color:var(--td-ink2);border-bottom:2px solid transparent;margin-bottom:-1px;cursor:pointer}"
    + ".td-tab:hover{color:#1f63c4}.td-tab.on{color:#1f63c4;font-weight:600;border-bottom-color:var(--td-blue)}.td-pane{display:none}.td-pane.on{display:block}"
    + ".td-pl-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}.td-pl-card{border:1px solid var(--td-line);border-radius:12px;padding:14px 16px;margin-bottom:12px}"
    + ".td-pl-day{white-space:nowrap;text-align:right}.td-pl-day .td-pl-btn+.td-pl-btn{margin-left:6px}.td-pl-sm{padding:5px 12px;font-size:12.5px}.td-pl-askrow>td{background:#f8fafc;padding:0 12px 16px!important}.td-pl-ask{background:#fff;border:1px solid #bfdbfe;border-radius:12px;padding:16px 18px}.td-pl-ask h4{margin:0 0 12px;font-size:15px;font-weight:600}.td-pl-askgrid{display:grid;grid-template-columns:90px minmax(0,1fr);row-gap:10px;align-items:center;font-size:13px}.td-pl-chips{display:flex;gap:8px;flex-wrap:wrap}.td-pl-chip{border-radius:999px;padding:4px 11px;font-size:13px;border:1px solid #d6dbe3;background:#fff;white-space:nowrap}.td-pl-chip.gone{background:#fef2f2;border-color:#fecaca;color:#b91c1c;text-decoration:line-through}.td-pl-chip.new{background:#ecfdf5;border-color:#a7f3d0;color:#047857}.td-pl-chip.lock{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}.td-pl-strip{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;margin-bottom:3px}.td-pl-strip i,.td-pl-legend i{height:14px;border-radius:3px;background:#eef1f5}.td-pl-strip i.on,.td-pl-legend i.on{background:#94a3b8}.td-pl-strip i.gone,.td-pl-legend i.gone{background:#fca5a5}.td-pl-strip i.lock,.td-pl-legend i.lock{background:#3b82f6}.td-pl-strip i.new,.td-pl-legend i.new{background:#34d399}.td-pl-ticks{display:grid;grid-template-columns:repeat(24,1fr);font-size:10.5px;color:#94a3b8;white-space:nowrap}.td-pl-legend{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#64748b;margin-top:8px}.td-pl-legend span{display:flex;gap:5px;align-items:center}.td-pl-legend i{display:inline-block;width:12px;height:10px}.td-pl-asksum{margin-top:14px;padding-top:12px;border-top:1px solid #eef1f5;display:flex;align-items:center;gap:10px}.td-pl-asksum>div{flex:1;color:#334155;font-size:13px}.td-pl-done>td{padding:0 12px 12px!important;background:#f8fafc}.td-pl-done div{border-radius:10px;padding:10px 14px;font-size:13.5px;font-weight:500}.td-pl-done .ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}.td-pl-done .err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}.td-pl-askerr{color:#b91c1c;font-weight:500}.td-tday{display:flex;align-items:center;gap:12px}.td-tday small{display:block;color:var(--td-ink3);font-size:12px;margin-top:2px;white-space:normal;max-width:260px}.td-tl{position:relative;display:inline-block;width:200px;height:30px;flex:none}.td-tl i{position:absolute;display:block}.td-tl .ax{left:0;right:0;top:10px;height:8px;background:#f1f5f9;border-radius:4px}.td-tl .gv{top:10px;height:8px;background:#86c79b;border-radius:3px}.td-tl .bz{top:10px;height:8px;background:#93c5fd;border-radius:3px}.td-tl .ask{top:6px;height:16px;border:2px solid #2563eb;border-radius:4px;box-sizing:border-box;background:rgba(37,99,235,.08)}.td-tl .cut{top:6px;height:16px;background:repeating-linear-gradient(45deg,#e5484d 0 3px,transparent 3px 6px);opacity:.75}.td-tl .lb{position:absolute;top:20px;font-size:10px;color:#94a3b8;transform:translateX(-50%);white-space:nowrap}.td-tl-key{display:block;font-weight:400;color:var(--td-ink3);font-size:11px;white-space:nowrap}.td-tl-key i{display:inline-block;width:14px;height:8px;border-radius:2px;margin:0 3px 0 6px;vertical-align:middle}.td-tl-key i.gv{background:#86c79b}.td-tl-key i.bz{background:#93c5fd}.td-tl-key i.ask{border:2px solid #2563eb;box-sizing:border-box}.td-tl-key i.cut{background:repeating-linear-gradient(45deg,#e5484d 0 3px,transparent 3px 6px)}.td-ug{white-space:nowrap}.td-ug+small{display:block;color:var(--td-ink3);font-size:12px}.td-ct.tt-no{background:#f1f5f9;color:#475569}.td-ct.tt-part{background:#fffbeb;color:#b45309}.td-ct.tt-busy{background:#eff6ff;color:#1d4ed8}.td-ct.tt-free{background:#ecfdf5;color:#047857}.td-rt-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}.td-rt-bar .td-slegend{margin:0}.td-rt-bar .td-seg2{margin-left:auto}.td-rt-two{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px}.td-rt-card{border:1px solid var(--td-line);border-radius:12px;overflow:hidden}.td-rt-card h3{margin:0!important;padding:11px 14px;font-size:14.5px;background:#fafbfc;border-bottom:1px solid var(--td-line)}.td-rt-card table th,.td-rt-card table td{padding:9px 14px;vertical-align:top}.td-rt-card th small{display:block;font-weight:400;color:var(--td-ink3)}.td-slot{display:inline-block;background:#eef2f7;border-radius:6px;padding:3px 9px;margin:2px 4px 2px 0;font-size:13px;white-space:nowrap}.td-slot.hit{background:#fef3c7;outline:1px solid #f59e0b}.td-hs{display:grid;grid-template-columns:repeat(24,1fr);gap:1px;width:220px;margin-top:6px}.td-hs i{height:8px;background:#f1f5f9;border-radius:1px}.td-hs i.g{background:#86c79b}.td-hs i.d{background:#e5484d}.td-hs i.gd{background:linear-gradient(#86c79b 50%,#e5484d 50%)}.td-ct-tile.rt-blue b{color:#2563eb}.td-ct-tile.rt-red b{color:#b91c1c}.td-ct-tile.rt-green b{color:#047857}@media(max-width:1000px){.td-rt-two{grid-template-columns:minmax(0,1fr)}}.td-pl-zone{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin:0 0 12px}.td-pending{color:#b45309!important}.td-ct-tiles.five{grid-template-columns:repeat(5,minmax(0,1fr))}.td-ct-held{background:#ecfdf5}.td-ct-held b{color:#047857}.td-ct.at-held{background:#ecfdf5;color:#047857}.td-ct.at-st{background:#fef2f2;color:#b91c1c}.td-ct.at-te{background:#fffbeb;color:#b45309}.td-ct.at-no{background:#f1f5f9;color:#475569}.td-ct.at-cx{background:#f1f5f9;color:#94a3b8}.td-ct.at-up{background:#fff;border:1px dashed #cbd5e1;color:#64748b}.td-ct-tile.bad{background:#fef2f2}.td-ct-tile.bad b{color:#b91c1c}.td-sdots{display:inline-flex;flex-wrap:wrap;gap:3px;max-width:260px}.td-sd{display:inline-block;width:13px;height:13px;border-radius:3px;box-sizing:border-box}.td-sd.held{background:#22c55e}.td-sd.st{background:#ef4444}.td-sd.te{background:#f59e0b}.td-sd.no{background:#94a3b8}.td-sd.cx{background:#e2e8f0}.td-sd.up{background:#fff;border:1.5px dashed #cbd5e1}.td-slegend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:var(--td-ink2);margin:0 0 10px}.td-slegend span{display:inline-flex;align-items:center;gap:6px}.td-sflag{border-radius:999px;padding:2px 9px;font-size:12px;font-weight:600;white-space:nowrap}.td-sflag.bad{background:#fef2f2;color:#b91c1c}.td-sflag.ok{background:#ecfdf5;color:#047857}.td-srow-bad>td{background:#fff7f7}.td-tt .td-tt-r1 th.td-grp{height:20px;line-height:20px}.td-sticky-head .td-tt .td-tt-r2 th{top:34px}.td-tt th.td-grp{text-align:center;color:#1f1e1b;font-weight:600;border-bottom:2px solid #c7d2fe}.td-tt .gs{border-left:1px solid var(--td-line)}.td-tt .g{background:#fafbfd}.td-tt thead th.g{background:#f7f8fb}.td .td-tt .td-tt-r2 th{text-align:right;font-weight:400;font-size:12px;color:var(--td-ink2);white-space:nowrap;vertical-align:bottom}.td-tt thead th{vertical-align:bottom}.td-tt th.td-tt-name{min-width:200px}.td-tt-name small{white-space:nowrap}.td-tt td.n small{display:block}.td-tt-name small+small{margin-top:1px}.td-held{display:inline-block;font-size:11.5px;font-weight:600;border-radius:999px;padding:1px 8px}.td-held.ok{background:#ecfdf5}.td-held.mid{background:#fffbeb}.td-held.bad{background:#fef2f2}.td-held.ok .td-link{color:#047857!important}.td-held.mid .td-link{color:#b45309!important}.td-held.bad .td-link{color:#b91c1c!important}.td-tt-ns{margin-top:5px}.td-ns-none{font-size:11.5px;color:var(--td-ink3);font-weight:400}.td-ns{display:flex;align-items:center;gap:6px;width:210px;border:0;background:none;padding:0;cursor:pointer;font:inherit;color:inherit}.td-ns-track{flex:1;height:10px;border-radius:999px;background:#f1f5f9;overflow:hidden;display:flex}.td-ns-track i{display:block;height:100%}.td-ns-track i.no{background:#e5484d}.td-ns-track i.near{background:#f5a524}.td-ns-n{font-size:12.5px;white-space:nowrap;color:var(--td-ink2)}.td-ns-n b{color:var(--td-blue)}.td-ns:hover .td-ns-track{filter:brightness(.92)}.td-at-bar{display:flex;width:170px;height:8px;margin-top:6px}.td-ns-track i.ok{background:#86c79b}.td-ct-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}.td-ct-tile{background:#f5f7fb;border:1px solid transparent;border-radius:10px;padding:10px 14px;cursor:pointer;text-align:left;font:inherit;color:inherit}.td-ct-tile b{display:block;font-size:20px}.td-ct-tile span{font-size:12.5px;color:var(--td-ink2)}.td-ct-tile.on{border-color:var(--td-blue);background:#eef4ff}.td-ct-tile[disabled]{opacity:.5;cursor:default}.td-ct{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:500;white-space:nowrap}.td-ct.mini{font-size:11.5px;padding:2px 8px}.td-ct.rec{background:#f3e8ff;color:#7e22ce}.td-ct.one{background:#f1f5f9;color:#334155}.td-ct.stu{background:#ecfdf5;color:#047857}.td-ct.stf{background:#eff6ff;color:#1d4ed8}.td-ct.self{background:#fef3c7;color:#92400e}.td-ct-mix{display:inline-flex;gap:6px;margin-left:10px;vertical-align:middle}@media(max-width:700px){.td-ct-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}.td-pl-head3{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px}.td-pl-head3 .td-pl-step{margin-bottom:0}.td-pl-step{display:flex;align-items:center;gap:8px;margin-bottom:6px}.td-pl-step h3{margin:0!important;font-size:14.5px}.td-pl-num{flex:none;width:22px;height:22px;border-radius:999px;background:var(--td-blue);color:#fff;font-weight:600;font-size:12.5px;display:flex;align-items:center;justify-content:center}"
    + ".td-pl-big{font-size:32px;font-weight:600;line-height:1.15;font-variant-numeric:tabular-nums;margin-top:4px}.td-pl-big small{font-size:14px;font-weight:500;color:var(--td-ink2)}"
    + ".td-pl-cmp{display:grid;grid-template-columns:130px minmax(0,1fr) 56px;gap:10px;align-items:center;padding:3px 0;font-size:13px}.td-pl-track{height:12px;background:#eeede9;border-radius:6px;overflow:hidden}"
    + ".td-pl-track i{display:block;height:100%;border-radius:6px}.td-pl-track i.need{background:#b9c7da}.td-pl-track i.used{background:#3f9b4f}"
    + ".td-pl-verdict{margin-top:10px;padding:8px 12px;border-radius:8px;background:#fdf3dc;border:1px solid #f1dba6;font-size:13.5px}.td-pl-verdict.ok{background:#eef7ee;border-color:#cfe6cf}"
    + ".td-pl-heat{border-collapse:separate!important;border-spacing:2px;width:100%}.td-pl-heat th,.td-pl-heat td{border:0!important;padding:0!important;text-align:center!important}"
    + ".td-pl-heat thead th{font-size:10.5px;font-weight:500;color:var(--td-ink3);white-space:nowrap}.td-pl-heat tbody th{text-align:right!important;padding-right:6px!important;font-size:12.5px;color:var(--td-ink2);font-weight:500}"
    + ".td-pl-heat td{height:28px;min-width:22px;border-radius:4px;background:#eeede9;font-size:11.5px;font-variant-numeric:tabular-nums}"
    + ".td-pl-heat td.closed{background:repeating-linear-gradient(135deg,#f4f4f1,#f4f4f1 4px,#e9e8e3 4px,#e9e8e3 8px)}"
    + ".td-pl-heat td.s1{background:#cfe0f7}.td-pl-heat td.s2{background:#8fb8ee}.td-pl-heat td.s3{background:#3f7fd6;color:#fff}.td-pl-heat td.s4{background:#17498f;color:#fff}"
    + ".td-pl-heat td.top{outline:2px solid #0d366b;outline-offset:-2px;font-weight:700}"
    + ".td-pl-heat td.free{background:#e3f4e6}.td-pl-heat td.click{cursor:pointer}.td-pl-heat td.click:hover{filter:brightness(.92)}.td-pl-heat td.out{box-shadow:inset 0 0 0 2px #eb6834}.td-pl-key{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:12.5px;color:var(--td-ink2)}.td-pl-key span{display:inline-flex;align-items:center;gap:6px}.td-pl-key i{width:14px;height:14px;border-radius:3px;display:inline-block}.td-pl-key .k-booked{background:#3f7fd6}.td-pl-key .k-out{background:#8fb8ee;box-shadow:inset 0 0 0 2px #eb6834}.td-pl-key .k-free{background:#e3f4e6}.td-pl-key .k-closed{background:repeating-linear-gradient(135deg,#f4f4f1,#f4f4f1 3px,#dddcd6 3px,#dddcd6 6px)}.td-pl-heat .tot{background:none!important;text-align:right!important;padding-left:8px!important;font-weight:600;min-width:48px}"
    + ".td-pl-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.td-pl-facts div{background:#f7f9fc;border-radius:8px;padding:8px 10px;font-size:12.5px;color:var(--td-ink2)}.td-pl-facts b{display:block;font-size:13.5px;color:#1f1e1b}"
    + ".td-pl-why{color:var(--td-ink2);font-size:12.5px}.td-pl-total{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-top:10px;padding:8px 12px;background:#f7f9fc;border-radius:8px;font-size:13.5px}"
    + ".td-pl-setting{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:12px}.td-pl-opt{border:1px solid var(--td-line);border-radius:10px;padding:10px 12px}.td-pl-opt.on{border-color:var(--td-blue);box-shadow:0 0 0 1px var(--td-blue)}"
    + ".td-pl-opt h4{margin:0 0 4px;font-size:13.5px;display:flex;align-items:center;gap:8px;font-weight:600}.td-pl-opt p{margin:0;font-size:12.5px;color:var(--td-ink2)}"
    + ".td-pl-sw{display:inline-block;flex:none;width:30px;height:18px;border-radius:999px;background:#c9c8c2;position:relative}.td-pl-sw:after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:999px;background:#fff}"
    + ".td-pl-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.td-pl-two>div+div{border-left:1px solid var(--td-line);padding-left:20px}.td-pl-two>div:first-child{padding-right:20px}.td-pl-sum .td-pl-big{font-size:28px;margin-top:2px}.td-pl-bars{margin-top:14px;padding-top:12px;border-top:1px solid var(--td-line)}.td-pl-sum .td-pl-verdict{margin-top:10px}@media(max-width:700px){.td-pl-two{grid-template-columns:minmax(0,1fr)}.td-pl-two>div+div{border-left:0;padding-left:0;margin-top:12px}}.td-pl-sw.on{background:var(--td-blue)}.td-bandrows{display:flex;flex-direction:column;gap:12px}.td-bandrow{display:flex;align-items:center;gap:20px;width:100%;border:1px solid var(--td-line);border-radius:12px;background:#fff;padding:16px 18px;font:inherit;color:inherit;cursor:pointer;text-align:left}.td-bandrow:hover{border-color:var(--td-blue);background:#f8fbff}.td-bandrow.is-zero{opacity:.5;cursor:default}.td-bandrow-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px}.td-bandrow-name b{font-weight:600;font-size:15px}.td-bandrow-bar{display:block;height:8px;border-radius:999px;background:#eef1f5;overflow:hidden}.td-bandrow-bar{display:flex}.td-bandrow-bar i{display:block;height:100%}.td-bandrow-bar i.ok{background:#2f9e44}.td-bandrow-bar i.no{background:#e03131}.td-bandrow-n{display:flex;flex-direction:column;align-items:flex-end;min-width:130px;font-size:14px;color:var(--td-ink2)}.td-bandrow-n b{font-size:16px;margin-right:4px}.td-bandrow-n b.ok,.td-slotcard b.ok{color:#2f9e44}.td-bandrow-n b.no,.td-slotcard b.no{color:#e03131}.td-slotcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}.td-slotcard{background:#f5f7fb;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:4px}.td-slotcard span{font-size:13px;color:var(--td-ink2)}.td-slotcard b{font-size:24px}.td-ghost{position:absolute;top:0;right:0;bottom:0;background:#fff;box-shadow:-12px 0 32px rgba(15,23,42,.18);border-left:1px solid #e6eaf0}.td-ghost-head{writing-mode:vertical-rl;transform:rotate(180deg);font-size:12px;color:#94a3b8;padding:16px 6px;white-space:nowrap;overflow:hidden;max-height:60%}.td-bandrow-go{font-size:22px;color:#94a3b8}.td-bandsq{display:inline-block;width:12px;height:12px;border-radius:3px;background:#cbd5e1}.td-bandsq.b-Elementary{background:#93c5fd}.td-bandsq.b-Middle{background:#3b82f6}.td-bandsq.b-High{background:#1e3a8a}.td-rangebox{display:inline-flex;align-items:center;gap:8px}.td-rangebox select{border:0;background:transparent;font:inherit;color:inherit;max-width:260px;cursor:pointer;padding:0}.td-rangebox .select2-container .select2-selection{border:0!important;background:transparent!important}.td-isbooked{color:#2b8a3e!important;font-weight:500}.td tr.td-given-cell{background:#e8f5e8;color:#1d6b1d;font-weight:600;white-space:nowrap}.td-gap-row>td{color:var(--td-ink3);font-size:12.5px;background:#fafaf8}.td-row-out>td,.td tr.td-row-out:hover>td{background:#fdecec!important}.td-pk-legend{display:flex;flex-wrap:wrap;gap:6px 22px;font-size:13px;color:var(--td-ink2);margin:0 0 12px}.td-pk-legend span{display:inline-flex;align-items:center;gap:6px}.td-pk-legend em{font-style:normal;color:var(--td-ink3)}.td-pk-legend i{display:inline-block;width:20px;height:9px;border-radius:999px}.td-pk-row{display:grid;grid-template-columns:62px minmax(0,1fr);align-items:start;gap:10px;margin-bottom:4px}.td-pk-row>b{font-size:13px;font-weight:600;line-height:18px}.td-pk-bar{display:flex;height:18px;border-radius:999px;overflow:hidden;box-shadow:0 0 0 1px var(--td-line)}.td-pk-seg{height:100%;min-width:0;text-overflow:clip;border:0;border-right:2px solid #fff;padding:0;font:inherit;font-size:10.5px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;cursor:pointer}.td-pk-seg:last-child{border-right:0}.td-pk-seg:hover{filter:brightness(.92)}.td-pk-seg[disabled]{cursor:default;filter:none}.td-pk-off{background:#2f9e6b}.td-pk-semi{background:#f0a04b}.td-pk-peak{background:#e0574f}.td-pk-none{background:#e2e8f0}.td-pk-ticks{position:relative;height:14px}.td-pk-ticks span{position:absolute;transform:translateX(-50%);font-size:10px;color:var(--td-ink3);white-space:nowrap}.td-pk-week{margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--td-line)}.td-pk-week .td-pk-bar{height:24px}.td-pk-week>b{line-height:24px}.td-subtabs{display:flex;gap:4px;border-bottom:1px solid var(--td-line);margin:14px 0 12px}.td-subtab{border:0;background:none;font:inherit;font-size:14.5px;color:var(--td-ink2);padding:10px 14px 9px;border-bottom:3px solid transparent;margin-bottom:-1px;cursor:pointer}.td-subtab:hover{color:#0f172a}.td-subtab.on{color:#0f172a;font-weight:600;border-bottom-color:var(--td-blue)}.td-day-head .td-muted:has(.td-mix){display:flex;flex-wrap:wrap;align-items:center;gap:6px 0}.td-mix-total{font-weight:600;color:#0f172a;min-width:92px;white-space:nowrap}.td-mix{display:inline-flex;align-items:center;gap:6px;margin-left:14px;padding-left:14px;border-left:1px solid var(--td-line)}.td-mix em{font-style:normal;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--td-ink3);margin-right:2px}.td-mix>span{white-space:nowrap;background:#f1f5f9;border-radius:999px;padding:2px 9px;font-size:12.5px;color:var(--td-ink2)}.td-mix>span b{color:#0f172a;font-weight:600}.td-mix>.td-mix-ok b{color:#2b8a3e}.td-mix>.td-mix-no b{color:#c92a2a}.td-heat-ctl{display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-end;gap:10px 14px}.td-section-right:has(.td-heat-ctl){flex-shrink:0}.td-section-head>div:first-child{min-width:0}@media(max-width:1100px){.td-heat-ctl{flex-wrap:wrap}.td-section-right:has(.td-heat-ctl){flex-shrink:1}}.td-seg2{display:inline-flex;gap:2px;padding:4px;border:1px solid var(--td-line);border-radius:12px;background:#fff}.td-seg2 button{border:0;background:none;border-radius:8px;padding:6px 14px;font:inherit;font-size:13.5px;font-weight:500;color:var(--td-ink2);cursor:pointer}.td-seg2 button:hover{color:#0f172a}.td-seg2 button.on{background:#eef4ff;color:var(--td-blue);font-weight:600}.td-cellmath{margin:0 0 8px;padding:10px 14px;border-radius:10px;background:#eef4ff;font-size:14px;color:#334155}.td-cellmath b{color:#1e3a8a}.td-day-given{margin:4px 0 10px;font-size:13.5px;color:var(--td-ink2)}.td-day-given b{color:inherit;font-weight:600}.td-sortable{cursor:pointer;user-select:none;white-space:nowrap}.td-sortable:hover{color:var(--td-blue)}.td-drawer:not(#tdList) .td-panel-body thead th,.td-pop thead th,#tdMain thead th{cursor:pointer}.td-drawer:not(#tdList) .td-panel-body thead th:hover,.td-pop thead th:hover,#tdMain thead th:hover{color:var(--td-blue)}.td-pl-heat thead th,.td-heat thead th{cursor:default}.td-sortmark{display:inline-block;width:12px;margin-left:3px;font-size:10px;color:var(--td-blue)}[aria-sort=ascending] .td-sortmark:after{content:'▲'}[aria-sort=descending] .td-sortmark:after{content:'▼'}.td-notbooked{color:#c92a2a!important;font-weight:500}.td-pl-extra{display:block;color:#b32b2b;font-size:12px;font-weight:500;margin-top:2px}.td-pl-actions{margin-top:14px;display:flex;flex-direction:column;gap:6px}.td-pl-btn{border:0;border-radius:8px;background:var(--td-blue);color:#fff;font:inherit;font-weight:600;padding:8px 16px;cursor:pointer}.td-pl-btn:hover{filter:brightness(.95)}.td-pl-btn.ghost{background:#fff;color:inherit;border:1px solid var(--td-line)}.td-pl-btn[disabled]{opacity:.6;cursor:default}.td-pl-toggle{text-align:left;background:#fff;font:inherit;color:inherit;cursor:pointer}.td-pl-hist{margin-top:12px}.td-pl-hist table{margin-top:8px}.td-pl-ok{color:#1d6b1d}.td-pl-err{color:#b32b2b}.td-pl-sw.on:after{left:14px}@media(max-width:700px){.td-pl-pair,.td-pl-setting,.td-pl-facts{grid-template-columns:minmax(0,1fr)}}";
  // Totals: one card, a label column on the left, figures split by thin rules (font sizes stay as .td-total-*)
  css += ".td-tcard{background:#fff;border:1px solid var(--td-line);border-radius:12px;overflow:hidden;margin-bottom:20px}"
    + ".td-tcard-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;padding:12px 18px;border-bottom:1px solid var(--td-line)}.td-tcard-head .td-group-label{margin:0}.td-tcard-head .td-muted{font-size:12px}"
    + ".td-trow{display:grid;grid-template-columns:130px minmax(0,1fr)}.td-trow+.td-trow{border-top:1px solid var(--td-line)}"
    + ".td-tcard .td-totals-label{margin:0;padding:12px 18px;border-right:1px solid var(--td-line)}"
    + ".td-tcard .td-totals{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0;margin:0}"
    + ".td-tcard .td-total{border:0;border-left:1px solid var(--td-line);border-radius:0;box-shadow:none;background:none}.td-tcard .td-totals .td-total:first-child{border-left:0}"
    + ".td-tcard .td-total:hover{background:#f6f9fd;box-shadow:none}"
    + "@media(max-width:900px){.td-trow{grid-template-columns:minmax(0,1fr)}.td-tcard .td-totals-label{border-right:0;padding-bottom:0}}";
  // Teacher tiles: one white strip like the enrolment dashboard; name and hint on the left, big coloured count on the right
  css += ".td .td-tiles{gap:0;background:#fff;border-radius:4px;box-shadow:0 2px 12px rgba(15,23,42,.08);overflow:hidden}"
    + ".td .td-tile{flex-direction:row;align-items:center;justify-content:space-between;gap:12px;border:0;border-left:1px solid #e6e5e0;border-radius:0;padding:18px 22px;background:#fff}"
    + ".td .td-tile:first-child{border-left:0}.td .td-tile:hover{background:#f7faff;box-shadow:none}.td .td-tile.on{box-shadow:inset 0 -3px 0 var(--td-blue)}"
    + ".td .td-tile-text{display:flex;flex-direction:column;gap:2px;min-width:0}.td .td-tile-label{font-size:15px;font-weight:600;color:#2b2a27}"
    + ".td .td-tile-hint{font-size:14px;color:var(--td-ink3)}.td .td-tile:hover .td-tile-hint{color:var(--td-ink3)}"
    + ".td .td-tile-value{flex:none;font-size:26px;font-weight:700;line-height:1}"
    + ".td .td-tile.is-all .td-tile-value{color:#1a7fe8}.td .td-tile.is-none .td-tile-value{color:#7b7a75}.td .td-tile.is-full .td-tile-value{color:#d6334d}"
    + ".td .td-tile.is-over .td-tile-value{color:#f0b429}.td .td-tile.is-room .td-tile-value{color:#13870f}"
    + "@media(max-width:1100px){.td .td-tile{border-top:1px solid #e6e5e0}}";
  css += ".td-pg-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px}.td-pg-tools input{height:32px;border:1px solid var(--td-line);border-radius:8px;padding:0 10px;font-size:13px;min-width:200px;margin-right:auto}"
    + ".td-pg-tools .td-btn{height:32px;padding:0 12px;font-size:13px;border:1px solid var(--td-line);border-radius:8px;background:#fff;cursor:pointer}.td-pg-tools .td-btn[disabled]{opacity:.45;cursor:default}"
    + ".td-day{border:1px solid var(--td-line);border-radius:10px;margin-bottom:6px;overflow:hidden}.td-day.empty{opacity:.6}"
    + ".td-day-head{display:flex;align-items:center;gap:12px;width:100%;border:0;background:#fff;padding:10px 14px;font:inherit;font-size:13.5px;text-align:left;cursor:pointer}.td-day-head:hover{background:#f6f9fd}.td-day-head[disabled]{cursor:default;background:#fff}"
    + ".td-day-head b{min-width:110px;font-weight:600}.td-day-caret{width:7px;height:7px;border-right:1.6px solid #77766f;border-bottom:1.6px solid #77766f;transform:rotate(-45deg);transition:transform .15s;flex:none}"
    + ".td-day-head[aria-expanded=true] .td-day-caret{transform:rotate(45deg)}.td-day-head[disabled] .td-day-caret{visibility:hidden}.td-day-body{display:none;border-top:1px solid var(--td-line);padding:4px 14px 10px}.td-day.open .td-day-body{display:block}.td-lg{border:1px solid var(--td-line);border-radius:12px;overflow:hidden;margin-bottom:16px;background:#fff}.td-lg-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding:14px 16px 12px;border-bottom:1px solid var(--td-line)}.td-lg-head h3{margin:2px 0 0!important;font-size:16px;font-weight:600}.td-lg-head p{margin:3px 0 0;font-size:12.5px;color:var(--td-ink3)}.td-lg-tag{display:inline-block;font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;border-radius:999px;padding:2px 9px}.td-lg-all{border-color:#c9dcf6}.td-lg-all .td-lg-head{background:#f2f7fe}.td-lg-all .td-lg-tag{background:#dbe8fb;color:#1f63c4}.td-lg-day .td-lg-head{background:#faf9f6}.td-lg-day .td-lg-tag{background:#ecebe6;color:#52514e}.td-lg-pick{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--td-ink2);margin:0}.td-lg-pick input{height:34px;border:1px solid var(--td-line);border-radius:8px;padding:0 10px;font-size:13px;background:#fff}.td-lg>table{margin:0}.td-lg>table th,.td-lg>table td{padding-left:16px!important;padding-right:16px!important}.td-fold{border:1px solid var(--td-line);border-radius:10px;margin-top:10px;overflow:hidden}.td-fold-head{display:flex;align-items:center;gap:12px;width:100%;border:0;background:#fff;padding:12px 14px;font:inherit;font-size:14px;text-align:left;cursor:pointer}.td-fold-head:hover{background:#f6f9fd}.td-fold-head b{font-weight:600}.td-fold-head .td-muted{font-size:12.5px}.td-fold-head[aria-expanded=true] .td-day-caret{transform:rotate(45deg)}.td-fold-body{display:none;border-top:1px solid var(--td-line);padding:10px 14px 12px}.td-fold.open>.td-fold-body{display:block}";
  css += ".td-pop{position:fixed;inset:0;z-index:1075;display:none;align-items:center;justify-content:center;padding:24px}.td-pop.open{display:flex}.td-pop .td-shade{position:absolute;inset:0;background:rgba(15,23,42,.35)}"
    + ".td-pop-card{position:relative;width:min(680px,100%);max-height:80vh;display:flex;flex-direction:column;background:#fff;border-radius:14px;box-shadow:0 18px 50px rgba(15,23,42,.25);overflow:hidden}"
    + ".td-pop-head{display:flex;align-items:flex-start;gap:12px;padding:16px 18px 14px;border-bottom:1px solid var(--td-line)}.td-pop-head>div{flex:1;min-width:0}"
    + ".td-pop-head h3{margin:0;font-size:16px;font-weight:600}.td-pop-head p{margin:3px 0 0;font-size:12.5px;color:var(--td-ink3)}"
    + ".td-pop-pill{flex:none;align-self:center;font-size:12px;border-radius:999px;padding:4px 10px}.td-pop-pill.in{background:#e8f5ea;color:#1f7a2c}.td-pop-pill.out{background:#fdeee6;color:#c2531c}"
    + ".td-pop-body{overflow-y:auto;padding:6px 18px 14px}.td-pop-list{list-style:none;margin:0;padding:0}"
    + ".td-pop-list li{display:grid;grid-template-columns:46px minmax(0,1fr) auto 104px;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid #f0efeb}.td-pop-list li:last-child{border-bottom:0}"
    + ".td-pop-date{display:flex;flex-direction:column;align-items:center;justify-content:center;width:46px;height:46px;border-radius:10px;background:#f2f6fc;color:#1f63c4;font-size:11px;text-transform:uppercase;letter-spacing:.04em}"
    + ".td-pop-date b{font-size:18px;line-height:1;color:#174a94;letter-spacing:0}.td-pop-who b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".td-pop-who small,.td-pop-when small{display:block;font-size:12px;color:var(--td-ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.td-pop-when{font-size:13px;text-align:right;white-space:nowrap}"
    + ".td-pop-type{justify-self:end;font-size:12px;border-radius:999px;padding:3px 10px;white-space:nowrap}.td-pop-type.c-one{background:#e8f0fc;color:#1f63c4}.td-pop-type.c-rec{background:#efe9fb;color:#5b3cc4}"
    + ".td-pop-type.c-batch{background:#e8f5ea;color:#1f7a2c}.td-pop-type.c-other{background:#f1f0ec;color:#52514e}"
    + "@media(max-width:600px){.td-pop-list li{grid-template-columns:46px minmax(0,1fr);}.td-pop-when,.td-pop-type{grid-column:2;justify-self:start;text-align:left}}";
  $("<style id='tdStyles'>").text(css).appendTo("head");
}

/** The zone the page shows times in, as its IANA id (Asia/Kolkata). */
function tdTzName() {
  return (typeof TD !== "undefined" && TD.zone) || "Asia/Singapore";
}

function tdPageHtml(title) {
  return '<div class="td">'
    + '<header class="td-head"><div><h1>' + tdEsc(title || "Teacher Dashboard") + '</h1>'
    + '<p>Can every student get a class? Who asked for a slot, who did not get one, and which teachers can open more time.</p></div>'
    + '<div class="td-pill td-rangebox" id="tdTzBox" title="Times on this page are shown in this time zone. Every student and teacher is still counted.">'
    + '<span id="tdRange"></span><span aria-hidden="true">·</span><select id="tdTz" aria-label="Times shown in" onchange="tdSearch()"></select></div></header>'
    + '<section class="td-filterbar" id="tdFilterBar" aria-label="Filters">'
    + '<div class="td-field"><span>Dates</span><div class="td-dates"><input type="text" id="tdFrom" aria-label="From (dd-mm-yyyy)" placeholder="dd-mm-yyyy" autocomplete="off"><span aria-hidden="true">–</span><input type="text" id="tdTo" aria-label="To (dd-mm-yyyy)" placeholder="dd-mm-yyyy" autocomplete="off"></div></div>'
    + '<div class="td-field"><span>Quick range</span><div class="td-seg" role="group" aria-label="Quick range">'
    + '<button type="button" onclick="tdPreset(\'month\')">This month</button><button type="button" onclick="tdPreset(\'next14\')">Next 2 weeks</button>'
    + '<button type="button" onclick="tdPreset(\'last\')">Last month</button></div></div>'
    + '<label class="td-field"><span>Band</span><select id="tdBand"><option value="">All bands</option><option>Elementary</option><option>Middle</option><option>High</option></select></label>'
    + '<label class="td-field"><span>Grade</span><select id="tdGrade"><option value="">All grades</option></select></label>'
    + '<div class="td-field" id="tdTeacherBox"><span>Teacher</span><select id="tdTeacher" aria-label="Teacher"><option value="">All teachers</option></select></div>'
    + '<div class="td-apply"><button type="button" class="td-btn" onclick="tdResetFilters()">Reset</button><button type="button" class="td-btn primary" onclick="tdSearch()">Apply</button></div>'
    + "</section>"
    + '<div id="tdMain"><p class="muted">Loading…</p></div>'
    + '<div class="td-drawer td-full" id="tdList" role="dialog" aria-modal="true" aria-label="Teachers"><div class="td-shade" onclick="tdClose()"></div>'
    + '<div class="td-panel"><div class="td-panel-bar"><div class="td-panel-head"><h2>Teachers: time given, booked, overload and free</h2>'
    + '<div class="td-sub">Active teachers, one row each, for the selected dates. Click any number to see the rows behind it.</div></div>'
    + '<button type="button" class="td-x" aria-label="Close" onclick="tdClose()">×</button></div><div class="td-panel-body">' + tdTeachersHtml() + "</div></div></div>"
    + '<div class="td-drawer" id="tdDrawer" role="dialog" aria-modal="true" aria-labelledby="tdDrawerTitle"><div class="td-shade" onclick="tdClose()"></div>'
    + '<div class="td-panel"><div class="td-panel-bar"><div class="td-panel-head" id="tdDrawerHead"></div>'
    + '<button type="button" class="td-x" aria-label="Close" onclick="tdClose()">×</button></div><div class="td-panel-body" id="tdDrawerBody"></div></div></div>'
    + "</div>";
}

/** A section card: a header with title, one-line subtitle and optional right-side content, then the body. */
function tdSection(title, sub, body, right, help) {
  return '<section class="td-section"><div class="td-section-head"><div><h2>' + title + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>"
    + (right ? '<div class="td-section-right">' + right + "</div>" : "") + "</div>"
    + (help ? '<details class="td-help td-help-inline"><summary>How this is counted</summary><div>' + help + "</div></details>" : "")
    + '<div class="td-section-body">' + body + "</div></section>";
}

/** The page frame: each part is filled as its data arrives; until then it shows a grey placeholder. */
function tdMainFrameHtml() {
  return '<div id="tdPartStudents">' + tdSkelHtml("students") + '</div><div id="tdPartTiles">' + tdSkelHtml("tiles") + "</div>"
    + tdWrongTileHtml() + '<div id="tdPartRest">' + tdSkelHtml("card") + tdSkelHtml("card") + tdSkelHtml("card") + "</div>";
}

/** Everything below the Students card that needs the teachers' numbers. */
function tdRestHtml(d) {
  return tdNoContractHtml(d.noContract)
    + tdTotalsHtml(d.teachers)
    + tdDemandHtml(d)
    + tdPeakHtml(d)
    + tdGradesHtml(d.grades, d.gradeBands)
    + tdTimezonesHtml(d.countries);
}

function tdSkelHtml(kind) {
  var bar = function (w, h) { return '<span class="td-skel" style="width:' + w + ";height:" + h + 'px"></span>'; };
  if (kind === "tiles") {
    var one = '<div class="td-skel-card" style="margin:0">' + bar("60%", 14) + bar("40%", 26) + "</div>";
    return '<div class="td-group-label">Teachers</div><div class="td-skel-tiles" aria-hidden="true">' + one + one + one + one + one + "</div>";
  }
  if (kind === "students") {
    return '<div class="td-group-label">Students</div><div class="td-skel-card" aria-hidden="true">' + bar("35%", 16) + bar("100%", 14) + bar("70%", 12) + bar("100%", 14) + bar("60%", 12) + "</div>";
  }
  return '<div class="td-skel-card" aria-hidden="true">' + bar("30%", 18) + bar("55%", 12) + bar("100%", 120) + "</div>";
}

/**
 * Students: one compact card with two thin rows over the same requests. "Offered" = what the slot picker could show;
 * "Booked" = what the student did. Everything follows the date filter: requests whose asked time falls in the dates.
 */
function tdStudentsHtml(s, since, f) {
  var total = s.requests || 0;
  var same = s.bookedSameTime || 0;
  var other = s.bookedOtherTime != null ? s.bookedOtherTime : Math.max(0, (s.booked || 0) - same);
  var not = Math.max(0, total - same - other);
  var pct = function (n) { return total ? Math.round(100 * n / total) + "%" : "—"; };
  var w = function (n) { return total ? (100 * n / total).toFixed(2) + "%" : "0"; };
  // a part is [count, colour class, label, match, booked, sameTime]
  var click = function (p) {
    return 'onclick="tdRequestsByBand(' + (p[3] ? "'" + p[3] + "'" : "null") + ", '" + tdEsc(p[2]) + "', " + p[4] + ", " + p[5] + ')"';
  };
  var row = function (title, parts) {
    return '<div class="td-stu-row"><div class="td-stu-name">' + title + '</div><div><div class="td-stu-bar">' + parts.map(function (p) {
      return p[0] > 0 ? '<button type="button" class="' + p[1] + '" style="width:' + w(p[0]) + '" title="' + tdEsc(p[2] + ": " + p[0].toLocaleString() + " (" + pct(p[0]) + ")") + '" aria-label="' + tdEsc(p[2]) + '" ' + click(p) + "></button>" : "";
    }).join("") + '</div><div class="td-stu-legend">' + parts.map(function (p) {
      return '<span><i class="' + p[1] + '" aria-hidden="true"></i>' + (p[0] > 0 ? tdLink(p[0].toLocaleString(), click(p)) : "0") + ' <em>' + pct(p[0]) + "</em> " + p[2] + "</span>";
    }).join("") + "</div></div></div>";
  };
  return '<div class="td-group-label">Students</div><div class="td-stu"><div class="td-stu-head"><b>' + (total ? tdLink(total.toLocaleString(), click([total, "", "All slot requests", null, null, null])) : "0")
    + ' slot requests</b><span class="td-muted">asked-for time in ' + tdEsc(tdDay(f.from) + " – " + tdDay(f.to))
    + (f.from < since ? " · requests are recorded only from " + tdEsc(tdDay(since)) : "") + "</span></div>"
    + row("Offered", [[s.exact || 0, "c-exact", "Got the time they asked for", "AVAILABLE", null, null], [s.nearest || 0, "c-near", "Offered a nearby time", "NEAREST", null, null], [s.none || 0, "c-none", "Got no slot", "NONE", null, null]])
    + row("Booked", [[same, "c-same", "Booked the time they asked for", null, true, true], [other, "c-other", "Booked a different time", null, true, false], [not, "c-not", "Did not book", null, false, null]])
    + tdWhyRowHtml(s) + "</div>";
}

/** Sums of the teacher table's columns over all active teachers; % columns are school-wide ratios, not averages. */
/**
 * A teacher's time given (teacher + admin) split so the parts add up exactly, in hours:
 * given = booking (classes inside given time) + buffer (rest after classes) + free + leakage (pieces too short for a class).
 * Uses the ledger minutes when the server sends them; buffer is the remainder either way.
 */
function tdSplit(t) {
  var L = t.ledger;
  var h = function (m) { return (m || 0) / 60; };
  var given = L ? h(L.givenSelf + L.givenAdmin) : (t.givenSelfHours || 0) + (t.givenAdminHours || 0);
  var booking = L ? h(L.batch + L.bookedInUsable) : (t.bookedInsideHours || 0);
  var free = L ? h(L.freeBookable) : (t.freeHours || 0);
  var leakage = L ? h(L.leakage + L.shortGaps) : (t.leakageHours || 0);
  return { given: given, booking: booking, free: free, leakage: leakage, buffer: Math.max(0, given - booking - free - leakage) };
}

function tdTotals(list) {
  var sum = function (k) { return list.reduce(function (a, t) { return a + (Number(t[k]) || 0); }, 0); };
  var withContract = list.filter(function (t) { return t.contractHours != null && t.contractHours > 0; });
  var given = sum("givenSelfHours") + sum("givenAdminHours");
  var classesOf = function (t) { return (t.bookedInsideHours || 0) + (t.bookedOutsideHours || 0) + (t.batchHours || 0); };
  var contract = withContract.reduce(function (a, t) { return a + t.contractHours; }, 0);
  var contractClasses = withContract.reduce(function (a, t) { return a + classesOf(t); }, 0);
  var count = function (k) { return list.filter(function (t) { return (Number(t[k]) || 0) > 0; }).length; };
  return {
    teachers: list.length, given: sum("givenSelfHours"), added: sum("addedHours"), inside: sum("bookedInsideHours"), outside: sum("bookedOutsideHours"),
    oneToOne: sum("oneToOneHours"), recurring: sum("recurringHours"), batch: sum("batchHours"), other: sum("otherHours"), free: sum("freeHours"), leakage: sum("leakageHours"),
    recorded: sum("recordedHours"), accepted: sum("acceptedHours"), taughtOutside: sum("taughtOutsideHours"), aboveContract: sum("aboveContractHours"),
    taughtOutsideTeachers: count("taughtOutsideHours"),
    bookedPct: given ? Math.round(100 * (sum("bookedInsideHours") + sum("batchInsideHours")) / given) : null,
    contract: contract, contractTeachers: withContract.length, contractTotal: sum("contractTotalHours"), contractAdmin: sum("contractAdminHours"),
    booking: list.reduce(function (a, t) { return a + classesOf(t); }, 0), bookingTeachers: list.filter(function (t) { return classesOf(t) > 0; }).length,
    split: list.reduce(function (a, t) { var p = tdSplit(t); Object.keys(p).forEach(function (k) { a[k] += p[k]; }); return a; }, { given: 0, booking: 0, free: 0, leakage: 0, buffer: 0 }),
    givenTeachers: list.filter(function (t) { return tdSplit(t).given > 0; }).length,
    bookingInTeachers: list.filter(function (t) { return tdSplit(t).booking > 0; }).length, contractPct: contract ? Math.round(100 * contractClasses / contract) : null,
    n: { given: count("givenSelfHours"), added: count("addedHours"), inside: count("bookedInsideHours"), outside: count("bookedOutsideHours"), oneToOne: count("oneToOneHours"), recurring: count("recurringHours"),
      batch: count("batchHours"), other: count("otherHours"), free: count("freeHours"), leakage: count("leakageHours"), recorded: count("recordedHours") }
  };
}

function tdHrs(v) {
  return Math.round(v || 0).toLocaleString() + "h";
}

/** The recurring one-to-one classes behind the Recurring box, one row each. */
function tdRecurringHtml(d) {
  d.rows.forEach(function (r, i) { r._sr = i + 1; });
  var groups = tdDayGroups(d.rows, "start", "class", "<tr><th class='n'>Sr.</th><th>Time (" + tdTzName() + ")</th><th>Teacher</th><th>Student</th><th>Course</th><th class='n'>Length</th></tr>", function (r) {
    return "<tr><td class='n td-muted'>" + r._sr + "</td><td>" + tdTime(r.start).split(" · ")[1] + "</td><td>" + tdLink(tdEsc(r.teacher), 'onclick="tdTeacher(' + r.teacherUserId + ')"')
      + "</td><td>" + tdEsc(r.student) + "<small class='td-muted' style='display:block'>" + tdEsc(r.grade) + "</small></td><td>" + tdEsc(r.course) + "</td><td class='n'>" + r.minutes + " min</td></tr>";
  });
  return "<h2 id='tdDrawerTitle'>Recurring classes</h2><div class='td-sub'>" + d.total.toLocaleString() + " classes · " + tdHrs(d.hours) + " · " + d.teachers + " teachers"
    + (d.shown < d.total ? " · first " + d.shown.toLocaleString() + " shown" : "") + ' · <button type="button" class="td-link" onclick="tdExportRecurring()">Export CSV</button></div>'
    + "<p class='td-booked-note' style='margin-top:0'>One-to-one classes that belong to a recurring series, for the selected dates and each teacher's contract days. Times are in " + tdTzName() + ".</p>"
    + (groups || "<p class='td-empty'>No recurring classes for these dates.</p>");
}

function tdTotalsHtml(teachers) {
  var t = tdTotals(teachers || []);
  var of = function (n) { return n + " of " + t.teachers + " teachers"; };
  var r = function (v) { return Math.round(v || 0); };
  var sp = { given: r(t.split.given), booking: r(t.split.booking), free: r(t.split.free), leakage: r(t.split.leakage) };
  sp.buffer = Math.max(0, sp.given - sp.booking - sp.free - sp.leakage);
  function box(sort, label, value, hint, cls) {
    return '<button type="button" class="td-total ' + (cls || "") + '" onclick="tdFigure(\'' + sort + '\')" title="See this figure teacher by teacher">'
      + '<span class="td-total-label">' + label + '</span><span class="td-total-value">' + value + '</span><span class="td-total-hint">' + hint + "</span></button>";
  }
  return '<div class="td-tcard"><div class="td-tcard-head"><span class="td-group-label">Totals for these dates</span><span class="td-muted">all ' + t.teachers
    + ' active teachers · click a figure for the teachers behind it</span></div>'
    + '<div class="td-trow"><div class="td-totals-label">Teacher time</div><div class="td-totals">'
    + box("contractTotalHours", "Contract hours", tdHrs(t.contractTotal), tdHrs(t.contract) + " live class + " + tdHrs(t.contractAdmin) + " admin")
    + box("givenHours", "Given hours", tdHrs(sp.given), "= booking + free + buffer + leakage · " + of(t.givenTeachers))
    + box("bookingHours", "Booking hours", tdHrs(sp.booking), "classes inside given time · " + of(t.bookingInTeachers))
    + box("freeHours", "Free hours", tdHrs(sp.free), "a whole class still fits")
    + box("addedHours", "Added (admin + system)", tdHrs(t.added), "admin part is in given hours · " + of(t.n.added))
    + box("bufferHours", "Buffer", tdHrs(sp.buffer), "rest time after classes")
    + box("leakageHours", "Leakage", tdHrs(sp.leakage), "pieces too short for a class")
    + box("bookedPct", "Booked %", t.bookedPct == null ? "—" : t.bookedPct + "%", "class time ÷ time given, school-wide")
    + '</div></div><div class="td-trow"><div class="td-totals-label">Classes</div><div class="td-totals">'
    + box("bookedInsideHours", "Booked inside", tdHrs(t.inside), of(t.n.inside))
    + box("bookedOutsideHours", "Outside own time", tdHrs(t.outside), of(t.n.outside) + " have overload", "is-out")
    + box("oneToOneHours", "1:1", tdHrs(t.oneToOne), of(t.n.oneToOne))
    + box("batchHours", "Batch", tdHrs(t.batch), of(t.n.batch))
    + box("otherHours", "Other", tdHrs(t.other), of(t.n.other))
    + '<button type="button" class="td-total" onclick="tdRecurring()" title="Open the recurring classes">'
    + '<span class="td-total-label">Recurring</span><span class="td-total-value">' + tdHrs(t.recurring) + '</span><span class="td-total-hint">part of 1:1 · ' + of(t.n.recurring) + "</span></button>"
    + box("acceptedHours", "Recorded / Accepted", tdHrs(t.recorded) + " / " + tdHrs(t.accepted), t.recorded ? Math.round(100 * t.accepted / t.recorded) + "% accepted" : "no attendance yet")
    + box("contractUsedPct", "Contract used", t.contractPct == null ? "—" : t.contractPct + "%", "of " + tdHrs(t.contract) + " live-class hours · " + t.contractTeachers + " with a contract")
    + "</div></div></div>";
}

/**
 * One Totals figure, teacher by teacher. Each entry: title, what it is, the value columns ([header, value(t), format]),
 * the column it is sorted by, and the total line, worked out exactly as the Totals box works it out.
 */
var TD_FIGURES = {
  contractTotalHours: { title: "Contract hours", note: "Each teacher's contract hours for these dates: live class + admin.",
    cols: [["Contract", function (t) { return t.contractTotalHours; }, "h"], ["Live class", function (t) { return t.contractHours; }, "h"], ["Admin", function (t) { return t.contractAdminHours; }, "h"]],
    total: function (T) { return tdHrs(T.contractTotal) + " = " + tdHrs(T.contract) + " live class + " + tdHrs(T.contractAdmin) + " admin"; } },
  givenHours: { title: "Given hours", note: "Time given by the teacher plus time added by admin = booking + free + buffer + leakage.",
    cols: [["Given", function (t) { return tdSplit(t).given; }, "h"], ["Booking", function (t) { return tdSplit(t).booking; }, "h"], ["Free", function (t) { return tdSplit(t).free; }, "h"],
      ["Buffer", function (t) { return tdSplit(t).buffer; }, "h"], ["Leakage", function (t) { return tdSplit(t).leakage; }, "h"]],
    total: function (T, sp) { return tdHrs(sp.given); } },
  bookingHours: { title: "Booking hours", note: "Classes (one-to-one and batch) inside the time each teacher gave.",
    cols: [["Booking", function (t) { return tdSplit(t).booking; }, "h"], ["Given", function (t) { return tdSplit(t).given; }, "h"]], total: function (T, sp) { return tdHrs(sp.booking); } },
  freeHours: { title: "Free hours", note: "Given time with no class in which a whole class still fits.",
    cols: [["Free", function (t) { return tdSplit(t).free; }, "h"], ["Given", function (t) { return tdSplit(t).given; }, "h"]], total: function (T, sp) { return tdHrs(sp.free); } },
  addedHours: { title: "Added (admin + system)", note: "Time added for the teacher by an admin or by the system when a class was booked outside their time.",
    cols: [["Added", function (t) { return t.addedHours; }, "h"]], total: function (T) { return tdHrs(T.added); } },
  bufferHours: { title: "Buffer", note: "Rest time kept after classes, inside the time given.",
    cols: [["Buffer", function (t) { return tdSplit(t).buffer; }, "h"], ["Given", function (t) { return tdSplit(t).given; }, "h"]], total: function (T, sp) { return tdHrs(sp.buffer); } },
  leakageHours: { title: "Leakage", note: "Free pieces too short for a whole class.",
    cols: [["Leakage", function (t) { return tdSplit(t).leakage; }, "h"], ["Given", function (t) { return tdSplit(t).given; }, "h"]], total: function (T, sp) { return tdHrs(sp.leakage); } },
  bookedPct: { title: "Booked %", note: "Class time inside the time given ÷ time given. The total is school-wide, not an average of teachers.",
    cols: [["Booked %", function (t) { var g = (t.givenSelfHours || 0) + (t.givenAdminHours || 0); return g ? 100 * ((t.bookedInsideHours || 0) + (t.batchInsideHours || 0)) / g : null; }, "%"],
      ["Booked inside", function (t) { return (t.bookedInsideHours || 0) + (t.batchInsideHours || 0); }, "h"], ["Given", function (t) { return (t.givenSelfHours || 0) + (t.givenAdminHours || 0); }, "h"]],
    total: function (T) { return T.bookedPct == null ? "—" : T.bookedPct + "%"; } },
  bookedInsideHours: { title: "Booked inside", note: "One-to-one class time inside the time each teacher gave.", cols: [["Booked inside", function (t) { return t.bookedInsideHours; }, "h"]], total: function (T) { return tdHrs(T.inside); } },
  bookedOutsideHours: { title: "Outside own time", note: "Class time booked outside the time the teacher gave (overload).", cols: [["Outside", function (t) { return t.bookedOutsideHours; }, "h"]], total: function (T) { return tdHrs(T.outside); } },
  oneToOneHours: { title: "1:1", note: "All one-to-one class time.", cols: [["1:1", function (t) { return t.oneToOneHours; }, "h"], ["Recurring", function (t) { return t.recurringHours; }, "h"]], total: function (T) { return tdHrs(T.oneToOne); } },
  batchHours: { title: "Batch", note: "Batch (group) class time.", cols: [["Batch", function (t) { return t.batchHours; }, "h"]], total: function (T) { return tdHrs(T.batch); } },
  otherHours: { title: "Other", note: "Other meetings counted as class time.", cols: [["Other", function (t) { return t.otherHours; }, "h"]], total: function (T) { return tdHrs(T.other); } },
  acceptedHours: { title: "Recorded / Accepted", note: "Class time with attendance recorded, and the part accepted.",
    cols: [["Recorded", function (t) { return t.recordedHours; }, "h"], ["Accepted", function (t) { return t.acceptedHours; }, "h"]], total: function (T) { return tdHrs(T.recorded) + " / " + tdHrs(T.accepted); } },
  contractUsedPct: { title: "Contract used", note: "All class time (1:1 inside and outside, and batch) ÷ live-class contract hours. Teachers with a contract only; the total is school-wide.",
    only: function (t) { return t.contractHours != null && t.contractHours > 0; },
    cols: [["Used", function (t) { return t.contractHours ? 100 * ((t.bookedInsideHours || 0) + (t.bookedOutsideHours || 0) + (t.batchHours || 0)) / t.contractHours : null; }, "%"],
      ["Classes", function (t) { return (t.bookedInsideHours || 0) + (t.bookedOutsideHours || 0) + (t.batchHours || 0); }, "h"], ["Live-class contract", function (t) { return t.contractHours; }, "h"]],
    total: function (T) { return T.contractPct == null ? "—" : T.contractPct + "%"; } },
  taughtOutsideHours: { title: "Taught outside their time", note: "Class time really taught and published (the hours salary counts) that fell outside the time the teacher or admin gave. "
      + "A slot the system added when a class was booked is not given time. Above contract = published class time past the live-class contract hours for these dates.",
    cols: [["Outside given time", function (t) { return t.taughtOutsideHours; }, "h", "outside"], ["Classes outside", function (t) { return t.taughtOutsideClasses; }, "n", "outside"],
      ["Taught", function (t) { return t.taughtHours; }, "h", "taught"], ["Live-class contract", function (t) { return t.contractHours; }, "h", "taught"],
      ["Above contract", function (t) { return t.aboveContractHours; }, "h", "taught"], ["Waiting for review", function (t) { return t.waitingReviewHours; }, "h", "waiting"]],
    total: function (T) { return tdHrs(T.taughtOutside) + " outside · " + T.taughtOutsideTeachers + " teachers"; } }
};

function tdFigureNum(v, unit) {
  if (v == null || isNaN(v)) {
    return "—";
  }
  return unit === "%" ? Math.round(v) + "%" : unit === "n" ? Math.round(v).toLocaleString() : (Math.round(v * 10) / 10).toLocaleString() + "h";
}

/** The popup behind one Totals figure: its total (the same number as the box), then every teacher with a value, largest first. */
function tdFigureHtml(key, teachers) {
  var F = TD_FIGURES[key];
  var T = tdTotals(teachers);
  var r = function (v) { return Math.round(v || 0); };
  var sp = { given: r(T.split.given), booking: r(T.split.booking), free: r(T.split.free), leakage: r(T.split.leakage) };
  sp.buffer = Math.max(0, sp.given - sp.booking - sp.free - sp.leakage);
  var main = F.cols[0][1];
  var list = teachers.filter(function (t) { return (!F.only || F.only(t)) && (Number(main(t)) || 0) > 0; })
    .sort(function (a, b) { return (Number(main(b)) || 0) - (Number(main(a)) || 0); });
  var zero = teachers.length - list.length;
  var head = "<tr><th class='n'>Sr.</th><th>Teacher</th>" + F.cols.map(function (c) { return "<th class='n'>" + tdEsc(c[0]) + "</th>"; }).join("") + "</tr>";
  var rows = list.map(function (t, i) {
    return ["<tr><td class='n td-muted'>" + (i + 1) + "</td><td>" + tdLink(tdEsc(t.name), 'onclick="tdTeacher(' + t.teacherUserId + ')"') + "<small>" + tdEsc(t.timezone || "") + "</small></td>"
      + F.cols.map(function (c, j) {
        var num = tdFigureNum(c[1](t), c[2]);
        // a 4th item names the taught view this number opens for the teacher
        if (c[3] && Number(c[1](t)) > 0) {
          num = tdLink(num, 'onclick="tdPart(' + t.teacherUserId + ", 'taught', '" + TD_TAUGHT_TITLE + "', '" + c[3] + "')\"");
        }
        return "<td class='n'>" + (j === 0 ? "<b>" : "") + num + (j === 0 ? "</b>" : "") + "</td>";
      }).join("") + "</tr>", t.name || ""];
  });
  return "<h2 id='tdDrawerTitle'>" + tdEsc(F.title) + ": " + F.total(T, sp) + "</h2><div class='td-sub'>" + list.length + " of " + teachers.length + " teachers"
    + (zero ? " · " + zero + " with nothing here are not listed" : "") + " · " + tdEsc(tdDay(TD.data.filters.from) + " – " + tdDay(TD.data.filters.to))
    + ' · <button type="button" class="td-link" onclick="tdShowTeachers(\'\', \'' + key + '\')">Open full teacher table</button></div>'
    + "<p class='td-booked-note' style='margin-top:0'>" + tdEsc(F.note) + "</p>"
    + tdPagedHtml("figure", head, rows, "No teacher has anything here for these dates.", F.cols.length + 2);
}

/** The band step before a student list: one row per band, booked (green) and not booked (red); a row opens the band's hour slots. */
function tdBandPickHtml(title, total, byBand, byBandBooked) {
  var b = byBand || {};
  var k = byBandBooked || {};
  var bookedAll = Object.keys(k).reduce(function (a, x) { return a + (k[x] || 0); }, 0);
  var row = function (band, label, n, yes) {
    n = n || 0;
    yes = Math.min(yes || 0, n);
    var no = n - yes;
    return '<button type="button" class="td-bandrow' + (n ? "" : " is-zero") + '"' + (n ? ' onclick="tdBandGo(\'' + band + '\')"' : " disabled") + ">"
      + '<span class="td-bandrow-main"><span class="td-bandrow-name"><b>' + tdEsc(label) + "</b> <span class='td-muted'>· " + n.toLocaleString() + " request" + (n === 1 ? "" : "s") + "</span></span>"
      + '<span class="td-bandrow-bar"><i class="ok" style="width:' + (n ? (100 * yes / n).toFixed(2) : 0) + '%"></i><i class="no" style="width:' + (n ? (100 * no / n).toFixed(2) : 0) + '%"></i></span></span>'
      + '<span class="td-bandrow-n"><span><b class="ok">' + yes.toLocaleString() + "</b> booked</span><span><b class='no'>" + no.toLocaleString() + "</b> not booked</span></span>"
      + '<span class="td-bandrow-go" aria-hidden="true">›</span></button>';
  };
  return "<h2 id='tdDrawerTitle'>" + tdEsc(title) + " · by student band</h2><div class='td-sub'>" + (total || 0).toLocaleString() + " requests · click a band to see its hours</div>"
    + "<div class='td-bandrows'>" + row("Elementary", "Elementary", b.Elementary, k.Elementary) + row("Middle", "Middle", b.Middle, k.Middle) + row("High", "High", b.High, k.High)
    + (b.Other ? row("Other", "No grade", b.Other, k.Other) : "") + row("", "All bands", total, bookedAll) + "</div>";
}

/** One band's requests by the student's own hour, all days together; each count opens those requests. */
function tdSlotsHtml(c, d) {
  var slots = d.slots || [];
  var booked = slots.reduce(function (a, x) { return a + x.booked; }, 0);
  var showBooked = c.kind !== "notBooked";
  var link = function (n, hour, side) {
    return n > 0 ? tdLink(n.toLocaleString(), 'onclick="tdSlotGo(' + hour + ", " + (side ? "'" + side + "'" : "null") + ')"') : "<span class='td-muted'>0</span>";
  };
  var card = function (label, n, cls) { return '<div class="td-slotcard"><span>' + label + '</span><b class="' + (cls || "") + '">' + n.toLocaleString() + "</b></div>"; };
  var head = "<tr><th class='n'>Sr. No</th><th>Time (student local)</th><th class='n'>East (+)</th><th class='n'>West (−)</th><th class='n'>Total</th>" + (showBooked ? "<th class='n'>Booked</th>" : "") + "</tr>";
  var rows = slots.map(function (x, i) {
    return ["<tr><td class='n td-muted'>" + (i + 1) + "</td><td><b>" + tdClock(x.hour) + " – " + tdClock(x.hour + 1) + "</b></td><td class='n'>" + link(x.east, x.hour, "east")
      + "</td><td class='n'>" + link(x.west, x.hour, "west") + "</td><td class='n'>" + link(x.total, x.hour, null) + "</td>" + (showBooked ? "<td class='n'>" + x.booked.toLocaleString() + "</td>" : "") + "</tr>",
      tdClock(x.hour)];
  });
  return "<h2 id='tdDrawerTitle'>" + tdEsc(c.title) + " · " + tdEsc(c.band || "All bands") + "</h2><div class='td-sub'>requested hours, busiest first · " + tdEsc(tdDay(TD.data.filters.from) + " – " + tdDay(TD.data.filters.to)) + "</div>"
    + '<div class="td-slotcards">' + card("Requests", d.total || 0) + (showBooked ? card("Booked", booked, "ok") + card("Not booked", (d.total || 0) - booked, "no") : "") + "</div>"
    + "<p class='td-muted' style='margin:12px 0 6px'>" + slots.length + " time slot" + (slots.length === 1 ? "" : "s") + " · each row is one student-local hour across all days · East (+) = students at UTC+0 or ahead, West (−) = behind UTC</p>"
    + tdPagedHtml("slots", head, rows, "No requests.", showBooked ? 6 : 5);
}

/** Links into the "why not booked" breakdown for the requests that had time free but were not booked. */
function tdWhyRowHtml(s) {
  var why = function (n, match, label) {
    return n > 0 ? '<button type="button" class="td-why" onclick="tdNotBookedByBand(' + (match ? "'" + match + "'" : "null") + ", '" + label + "')\"><b>" + n.toLocaleString() + "</b> " + label
      + ' <span class="td-why-go">Why? →</span></button>' : "";
  };
  var parts = why(s.exactNotBooked || 0, "AVAILABLE", "had their asked time free but did not book it")
    + why(s.nearestNotBooked || 0, "NEAREST", "were offered a nearby time but did not book it")
    + why(Math.max(0, (s.requests || 0) - (s.booked || 0)), null, "not booked in all");
  return parts ? '<div class="td-why-row">' + parts + "</div>" : "";
}

var TD_REASON = {
  SAME_SESSION_BOOKED: ["Booked another time in the same visit", "They checked this time, then booked a different one before closing the picker. Not a lost student.", "#3f9b4f"],
  BOOKED_NOT_LINKED: ["Booked this time, not linked", "A class exists at exactly this slot for this student, but the request was not marked booked.", "#9fd3a8"],
  BOOKED_LATER: ["Booked later with the same teacher", "A class with the same teacher was booked afterwards, within a week of this slot.", "#86b6ef"],
  TAKEN_BY_OTHER: ["Slot taken by another student", "Another student booked this teacher at this time after the request.", "#e3a32a"],
  LEFT: ["Left without booking", "No booking found for this student and teacher around this time.", "#d04a3f"]
};

function tdNotBookedHtml(title, d, only) {
  var total = d.total || 0;
  var reasons = Object.keys(TD_REASON).map(function (k) {
    var n = d.counts[k] || 0;
    var x = TD_REASON[k];
    var pct = total ? Math.round(100 * n / total) : 0;
    return '<button type="button" class="td-reason' + (only === k ? " on" : "") + '" onclick="tdNotBookedFilter(\'' + k + '\')"' + (n ? "" : " disabled") + ">"
      + '<span class="td-reason-top"><span><i style="background:' + x[2] + '"></i>' + x[0] + "</span><b>" + n.toLocaleString() + ' <span class="td-muted">' + pct + "%</span></b></span>"
      + '<span class="td-reason-bar"><i style="width:' + pct + "%;background:" + x[2] + '"></i></span><small>' + x[1] + "</small></button>";
  }).join("");
  var list = d.rows.filter(function (r) { return !only || r.reason === only; });
  var day = function (r) { return d.localFirst && r.wantedLocal ? r.wantedLocal : r.wanted; };
  var groups = tdDayGroups(list, day, "request", "<tr><th>" + tdWantedHead(d.localFirst) + "</th><th>Student</th><th>Teacher</th><th>Reason</th></tr>", function (r) {
    return "<tr><td>" + tdWantedCell(r, d.localFirst, true) + "</td><td>" + tdEsc(r.student || "—") + "<small>" + tdEsc([r.grade, r.course].filter(Boolean).join(" · ")) + "</small></td><td>"
      + tdEsc(r.teacher || "—") + "</td><td>" + tdEsc(TD_REASON[r.reason] ? TD_REASON[r.reason][0] : r.reason) + "</td></tr>";
  });
  return "<h2 id='tdDrawerTitle'>Why not booked</h2><div class='td-sub'>" + total.toLocaleString() + " requests " + tdEsc(title) + " · " + tdEsc($("#tdFrom").val()) + " to " + tdEsc($("#tdTo").val()) + "</div>"
    + "<p class='td-booked-note' style='margin-top:0'>A request row is saved every time a student checks a time, and booking marks only the last check of that visit, so many of these students did book. Click a reason to list its requests.</p>"
    + '<div class="td-reasons">' + reasons + "</div>"
    + "<h3>" + (only ? tdEsc(TD_REASON[only][0]) : "All requests") + " (" + list.length.toLocaleString() + ")" + (only ? ' · <button type="button" class="td-link" onclick="tdNotBookedFilter(\'\')">Show all</button>' : "") + "</h3>"
    + (groups || '<p class="td-empty">No requests.</p>');
}

/** Wrong-mapping reasons: label, short label, what it means, colour. */
var TD_WRONG = {
  TIME: ["Teacher's time doesn't fit the student", "Time doesn't fit", "None of the student's usual class times fits: at the next date of each, the teacher has not given that time, gave only part of it, or another class holds it. Not shown when the mapped teacher held most of the past classes.", "#e3a32a"],
  OTHER: ["Classes taken by another teacher", "Other teacher", "Over the past days chosen above, a different teacher held more than half of this student's classes in this subject (at least 2 classes).", "#86b6ef"]
};
var TD_WRONG_TIME = { FREE: "given, free", BOOKED: "booked with this student", BUSY: "given, already booked", PART_GIVEN: "only part given", NOT_GIVEN: "not given" };

/** The wrong-mapping and teacher-shortage cards in one row; each number comes from a call of its own after the page loads (tdWrongLoad, tdShortLoad). */
function tdWrongTileHtml() {
  return '<div class="td-group-label">Student mapping and teacher shortage</div><div class="td-tiles td-wm-tiles">'
    + '<button type="button" class="td-tile is-full" id="tdWrongTile" onclick="tdWrongMap()">'
    + '<span class="td-tile-text"><span class="td-tile-label">Mapped to wrong teacher</span><span class="td-tile-hint" id="tdWrongHint">Checking active mappings…</span></span>'
    + '<span class="td-tile-value" id="tdWrongValue"><span class="td-skel" style="width:40px;height:26px"></span></span></button>' + tdShortTileHtml() + tdTaughtTileHtml() + "</div>";
}

/** The teacher-shortage card, beside the wrong-mapping one. */
function tdShortTileHtml() {
  return '<button type="button" class="td-tile is-full" id="tdShortTile" onclick="tdShortMap()">'
    + '<span class="td-tile-text"><span class="td-tile-label">Subjects short of teachers</span><span class="td-tile-hint" id="tdShortHint">Checking demand and given time…</span></span>'
    + '<span class="td-tile-value" id="tdShortValue"><span class="td-skel" style="width:40px;height:26px"></span></span></button>';
}

/** Teachers who taught outside the time they gave; filled by tdTaughtTileFill once the teacher numbers arrive. */
function tdTaughtTileHtml() {
  return '<button type="button" class="td-tile is-over" id="tdTaughtTile" onclick="tdFigure(\'taughtOutsideHours\')">'
    + '<span class="td-tile-text"><span class="td-tile-label">Taught outside their time</span><span class="td-tile-hint" id="tdTaughtHint">Waiting for teacher numbers…</span></span>'
    + '<span class="td-tile-value" id="tdTaughtValue"><span class="td-skel" style="width:40px;height:26px"></span></span></button>';
}

/** "31 Mar 2027"; the far-off date used for "no end" reads as such. */
function tdTill(iso) {
  return !iso ? "—" : iso >= "2999-01-01" ? "No end date" : tdDay(iso);
}

/** "Past 30 days: mapped teacher held 1 of 3 classes", so the row shows what its reasons were read from. */
function tdWrongHeldHtml(r, days) {
  return "<small>Past " + days + " days: " + (r.heldTotal ? "mapped teacher held " + r.heldByMapped + " of " + r.heldTotal + (r.heldTotal === 1 ? " class" : " classes") : "no classes held") + "</small>";
}

function tdWrongUsualHtml(r, days) {
  if (!r.usual.length) {
    return '<span class="td-muted">No usual time yet</span>' + tdWrongHeldHtml(r, days);
  }
  var fit = r.usual.filter(function (u) { return u.status === "FREE" || u.status === "BOOKED"; }).length;
  return r.usual.map(function (u) { return TD_WEEK[u.weekday - 1] + " " + tdClockOf(tdAt("2000-01-01T" + u.start)); }).join(", ")
    + "<small>" + (fit === r.usual.length ? '<span class="td-wm-ok">Fits all ' + fit + "</span>" : '<span class="td-wm-bad">Fits ' + fit + " of " + r.usual.length + "</span>")
    + '</small><div class="td-wm-fit">' + r.usual.map(function (u) {
      var ok = u.status === "FREE" || u.status === "BOOKED";
      return '<i class="' + (ok ? "ok" : "no") + '" title="' + TD_WEEK[u.weekday - 1] + ": " + tdEsc(TD_WRONG_TIME[u.status] || u.status) + '"></i>';
    }).join("") + "</div>" + tdWrongHeldHtml(r, days);
}

function tdWrongNextHtml(r) {
  var bad = r.usual.filter(function (u) { return u.status !== "FREE" && u.status !== "BOOKED"; });
  var u = bad.length ? bad.reduce(function (a, b) { return a.next < b.next ? a : b; }) : r.usual[0];
  if (!u) {
    return '<span class="td-muted">—</span>';
  }
  var d = tdAt(u.next);
  var when = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + ", " + tdClockOf(d);
  return bad.length ? '<span class="td-wm-bad">' + when + "</span><small>" + tdEsc(TD_WRONG_TIME[u.status] || u.status) + "</small>"
    : '<span class="td-wm-ok">' + when + "</span><small>" + tdEsc(TD_WRONG_TIME[u.status]) + "</small>";
}

/** The rows that pass the popup's band, UTC side and search; the reason filter is applied after, so the reason counts stay whole. */
function tdWrongRows(d, st) {
  var q = (st.q || "").trim().toLowerCase();
  return d.rows.filter(function (r) {
    return (!st.band || r.band === st.band) && (!st.side || r.side === st.side)
      && (!q || String(r.student || "").toLowerCase().indexOf(q) >= 0 || String(r.teacher || "").toLowerCase().indexOf(q) >= 0);
  });
}

/** Rows grouped by student, in the order they came (by name). */
function tdWrongGroups(rows) {
  var by = {}, out = [];
  rows.forEach(function (r) {
    if (!by[r.studentUserId]) {
      by[r.studentUserId] = { id: r.studentUserId, rows: [] };
      out.push(by[r.studentUserId]);
    }
    by[r.studentUserId].rows.push(r);
  });
  return out;
}

function tdWrongPillsHtml(rows) {
  return Object.keys(TD_WRONG).map(function (k) {
    var n = rows.filter(function (r) { return r.reasons.indexOf(k) >= 0; }).length;
    return n ? '<span class="td-chip" style="background:' + TD_WRONG[k][3] + '33">' + TD_WRONG[k][1] + " · " + n + "</span>" : "";
  }).join(" ");
}

function tdWrongStudentHtml(g, open, days) {
  var r0 = g.rows[0];
  var body = g.rows.map(function (r) {
    var t = r.teacherTime || {};
    var why = r.reasons.map(function (k) {
      return '<div><span class="td-chip" style="background:' + TD_WRONG[k][3] + '33">' + tdEsc(TD_WRONG[k][0]) + "</span>"
        + (k === "OTHER" ? "<small>" + tdEsc(r.otherTeacher || "Another teacher") + " held " + r.heldByOther + " of " + r.heldTotal + "</small>" + ([r.otherTeacherZone, r.otherTeacherOffset].filter(Boolean).length ? "<small>" + tdEsc([r.otherTeacherZone, r.otherTeacherOffset].filter(Boolean).join(" · ")) + "</small>" : "") : "") + "</div>";
    }).join("");
    return "<tr><td>" + tdEsc(r.subject || "—") + "</td><td>" + tdEsc(r.teacher || "—") + ([r.teacherZone, r.teacherOffset].filter(Boolean).length ? "<small>" + tdEsc([r.teacherZone, r.teacherOffset].filter(Boolean).join(" · ")) + "</small>" : "") + "<small>free " + tdH((t.free || 0) / 60) + " of " + tdH((t.given || 0) / 60) + " given, next 7 days</small></td><td>"
      + tdWrongUsualHtml(r, days) + "</td><td>" + tdWrongNextHtml(r) + "</td><td>" + why + "</td><td>" + tdEsc(tdTill(r.till)) + "</td></tr>";
  }).join("");
  return '<div class="td-wm-stu' + (open ? " open" : "") + '"><button type="button" class="td-wm-head" aria-expanded="' + open + '" onclick="tdWrongToggle(' + g.id + ')">'
    + '<span class="td-wm-arrow" aria-hidden="true">' + (open ? "▾" : "▸") + "</span>"
    + "<span><b>" + tdEsc(r0.student || "—") + "</b><small>" + tdEsc([r0.studentZone, r0.offset].filter(Boolean).join(" · ")) + "</small></span>"
    + "<span>" + tdEsc(r0.grade || "—") + (r0.band ? ' <span class="td-wm-band">' + tdEsc(r0.band) + "</span>" : "") + "</span>"
    + "<span><b>" + g.rows.length + "</b> of " + (r0.studentSubjects || g.rows.length) + " subjects wrong</span>"
    + "<span>" + tdWrongPillsHtml(g.rows) + "</span></button>"
    + (open ? "<table><thead><tr><th>Subject</th><th>Mapped teacher</th><th>Student usually has class</th><th>Next class</th><th>Why wrong</th><th>Mapping till</th></tr></thead><tbody>"
      + body + "</tbody></table>" : "") + "</div>";
}

/** st: { only: reason or "", band, side, q, open: { studentUserId: true } } */
function tdWrongMapHtml(d, st) {
  var days = d.lookBackDays || 30;
  var rows = tdWrongRows(d, st);
  var allStudents = tdWrongGroups(rows).length;
  var reasons = Object.keys(TD_WRONG).map(function (k) {
    var n = tdWrongGroups(rows.filter(function (r) { return r.reasons.indexOf(k) >= 0; })).length;
    var x = TD_WRONG[k];
    var pct = allStudents ? Math.round(100 * n / allStudents) : 0;
    return '<button type="button" class="td-reason' + (st.only === k ? " on" : "") + '" onclick="tdWrongSet(\'only\', \'' + (st.only === k ? "" : k) + '\')"' + (n ? "" : " disabled") + ">"
      + '<span class="td-reason-top"><span><i style="background:' + x[3] + '"></i>' + x[0] + "</span><b>" + n.toLocaleString() + ' <span class="td-muted">students</span></b></span>'
      + '<span class="td-reason-bar"><i style="width:' + pct + "%;background:" + x[3] + '"></i></span><small>' + x[2] + "</small></button>";
  }).join("");
  var shown = st.only ? rows.filter(function (r) { return r.reasons.indexOf(st.only) >= 0; }) : rows;
  var groups = tdWrongGroups(shown);
  var cards = groups.map(function (g, i) { return tdWrongStudentHtml(g, st.open[g.id] != null ? st.open[g.id] : i === 0, days); }).join("");
  return "<h2 id='tdDrawerTitle'>Students mapped to the wrong teacher</h2><div class='td-sub'>" + allStudents.toLocaleString() + (allStudents === 1 ? " student · " : " students · ")
    + rows.length.toLocaleString() + (rows.length === 1 ? " subject" : " subjects") + " · of " + (d.checked || 0).toLocaleString() + " active mappings · times in " + tdEsc(d.viewZone || tdTzName()) + "</div>"
    + "<p class='td-booked-note' style='margin-top:0'>Only a student whose session is running today (subject active, started, not ended), with an active (On Boarded) teacher, on a mapping that covers today. The student's usual time is a weekday and start seen at least twice in their requests and classes in this subject over the past days chosen below. Click a student to see each subject.</p>"
    + '<div class="td-wm-bar">' + tdSegHtml([["14", "Past 14 days"], ["30", "30 days"], ["60", "60 days"], ["90", "90 days"]], String(days), "tdWrongDays")
    + tdSegHtml([[null, "All"]].concat(TD_PEAK_BANDS.map(function (b) { return [b, b]; })), st.band, "tdWrongBand")
    + tdSegHtml([[null, "All"], ["plus", "Plus (UTC+)", "Students in Europe, Africa, Asia and Oceania"], ["minus", "Minus (UTC−)", "Students in the Americas and the Atlantic"]], st.side, "tdWrongSide")
    + '<input type="search" class="td-wm-q" id="tdWrongQ" placeholder="Search student or teacher" value="' + tdEsc(st.q || "") + '" oninput="tdWrongSet(\'q\', this.value)" aria-label="Search student or teacher"></div>'
    + '<div class="td-reasons td-wm-reasons">' + reasons + "</div>"
    + "<h3>" + (st.only ? tdEsc(TD_WRONG[st.only][0]) : "All students") + " (" + groups.length.toLocaleString() + ")"
    + (st.only ? ' · <button type="button" class="td-link" onclick="tdWrongSet(\'only\', \'\')">Show all</button>' : "")
    + ' · <button type="button" class="td-link" onclick="tdExportWrong()">Export CSV</button></h3>'
    + (cards || '<p class="td-empty">No students.</p>');
}

var TD_CONTRACT = { DRAFT: "Draft", PENDING: "Pending (not accepted or not started)", EXPIRED: "Expired", NO_PAYOUT: "Accepted, no payout", NONE: "No contract" };

/** Active teachers shown and counted but with no current contract for these dates, so their contract columns are blank. */
function tdNoContractHtml(list) {
  if (!list || !list.length) {
    return "";
  }
  return '<div class="td-note td-note-info" role="note"><b>' + list.length.toLocaleString() + " active teacher" + (list.length === 1 ? "" : "s")
    + "</b> " + (list.length === 1 ? "has" : "have") + " no current contract for these dates, so their contract columns (target, contract used, status) are blank. "
    + tdLink("See who →", 'onclick="tdNoContract()"') + "</div>";
}

function tdNoContractListHtml(list) {
  var counts = {};
  list.forEach(function (t) { counts[t.status] = (counts[t.status] || 0) + 1; });
  var summary = Object.keys(counts).map(function (k) { return (TD_CONTRACT[k] || k) + " " + counts[k]; }).join(" · ");
  var rows = list.slice().sort(function (a, b) { return String(a.status).localeCompare(b.status) || String(a.name).localeCompare(b.name); }).map(function (t, i) {
    return "<tr><td class='n td-muted'>" + (i + 1) + "</td><td>" + tdEsc(t.name) + "</td><td>" + tdEsc(TD_CONTRACT[t.status] || t.status) + "</td></tr>";
  }).join("");
  return "<h2 id='tdDrawerTitle'>Teachers without a current contract</h2><div class='td-sub'>" + list.length + " active teachers · " + tdEsc(summary) + "</div>"
    + "<p class='td-booked-note' style='margin-top:0'>Contract status follows Contract Management: the latest agreement must be published, accepted, have a payout, and its duration must cover these dates. They are already listed and counted; fix the contract to fill their target columns.</p>"
    + "<table><thead><tr><th class='n'>Sr.</th><th>Teacher</th><th>Contract</th></tr></thead><tbody>" + rows + "</tbody></table>";
}

function tdTilesHtml(t) {
  function tile(key, value, label, hint, cls) {
    return '<button type="button" class="td-tile ' + cls + '" data-status="' + key + '" onclick="tdShowTeachers(\'' + key + "')\">"
      + '<span class="td-tile-text"><span class="td-tile-label">' + label + '</span><span class="td-tile-hint">' + hint + '</span></span>'
      + '<span class="td-tile-value">' + Number(value || 0).toLocaleString() + "</span></button>";
  }
  return '<div class="td-group-label">Teachers</div><div class="td-tiles">'
    + tile("", t.active, "Active teachers", "Open the teacher table", "is-all")
    + tile("NO_AVAILABILITY", t.noAvailability, "Gave no availability", "Ask them for time", "is-none")
    + tile("FULL", t.full, "Full", "90% or more booked", "is-full")
    + tile("OVERLOAD", t.overloaded, "Overloaded", "Classes outside own time", "is-over")
    + tile("ROOM", t.room, "Have room", "Under 50% booked", "is-room") + "</div>";
}

function tdGradesHtml(rows, bandTotals) {
  var bands = ["Elementary", "Middle", "High", "Other"];
  var body = "";
  bands.forEach(function (b) {
    var list = rows.filter(function (r) { return r.band === b; });
    if (!list.length) {
      return;
    }
    var sum = function (k) { return list.reduce(function (a, r) { return a + (r[k] || 0); }, 0); };
    var req = sum("requests");
    var bt = bandTotals && bandTotals[b]; // teachers once per band, not the sum of its grades
    // num: a count that opens its requests; grade rows pass standardId, band rows pass the band
    var num = function (v, match, label, standardId, band) {
      return v > 0 ? tdLink(v, 'onclick="tdRequests(\'' + match + '\', null, null, null, \'' + tdEsc(label) + '\', ' + (standardId == null ? "null" : standardId)
        + (band ? ", \'" + band + "\'" : "") + ')"') : '<span class="muted">0</span>';
    };
    var cells = function (o, name, standardId, band) {
      return "<td class='n'>" + num(o.requests, "", name + " · all requests", standardId, band) + "</td><td class='n'>" + num(o.exact, "AVAILABLE", name + " · got asked time", standardId, band)
        + "</td><td>" + tdServed(o.exact, o.requests) + "</td><td class='n'>" + num(o.nearest, "NEAREST", name + " · got nearby", standardId, band) + "</td><td class='n strong'>" + num(o.none, "NONE", name + " · no slot", standardId, band) + "</td>";
    };
    body += "<tr class='td-band'><th><button type='button' class='td-toggle' aria-expanded='false' aria-label='Show " + b + " grades' onclick='tdToggleBand(this, \"" + b + "\")'><i class='fa fa-plus'></i></button>" + b + "</th>"
      + cells({ requests: req, exact: sum("exact"), nearest: sum("nearest"), none: sum("none") }, b, null, b) + "<td>" + tdServed(sum("exact") + sum("nearest"), req)
      + "</td><td class='n'>" + (bt ? bt.teachers : sum("teachers")) + "</td><td class='n'>" + tdH(bt ? bt.freeHoursInAskedTimes : sum("freeHoursInAskedTimes")) + "</td></tr>";
    list.forEach(function (r) {
      body += "<tr data-band='" + b + "' style='display:none' class='" + (r.none >= 4 ? "td-hot" : "") + "'><th class='td-indent'>" + tdEsc(r.grade) + "</th>" + cells(r, r.grade, r.standardId) + "<td>"
        + tdServed(r.exact + r.nearest, r.requests) + "</td><td class='n'>" + r.teachers + "</td><td class='n'>" + tdH(r.freeHoursInAskedTimes) + "</td></tr>";
    });
  });
  return tdSection("Where students are not served", "By band and grade. Open a band with + to see its grades; click any number for the requests behind it.",
    '<div class="td-scroll"><table class="td-table"><thead><tr><th>Band / grade</th><th class="n">Requests</th><th class="n">Got asked time</th><th title="Got asked time ÷ requests">Served: asked time</th><th class="n">Got nearby</th><th class="n">No slot</th>'
    + '<th title="(Got asked time + Got nearby) ÷ requests">Served: got a slot</th><th class="n">Teachers</th><th class="n">Free hours in asked times</th></tr></thead><tbody>'
    + (body || '<tr><td colspan="9" class="td-empty">No requests or mapped teachers for these filters.</td></tr>') + "</tbody></table></div>",
    "", "Served: got a slot = (asked time + nearby) ÷ requests, how many we could serve at all. Served: asked time = asked time ÷ requests, how well teacher time matches demand. Teachers = active teachers mapped to that grade. Free hours = their free time a whole class fits in, only in the hours students of that grade asked for. Band rows count each teacher once, even if they teach several of its grades.");
}

/** Served share as a number and a thin bar. */
function tdServed(part, whole) {
  if (!whole) {
    return '<span class="td-muted">—</span>';
  }
  var p = Math.round(100 * part / whole);
  return '<span class="td-served"><span class="td-served-bar" aria-hidden="true"><i class="' + (p < 80 ? "is-low" : "") + '" style="width:' + p + '%"></i></span>' + p + "%</span>";
}

function tdStep(v, max) {
  if (!v) {
    return 0;
  }
  return max <= 5 ? Math.min(5, Math.ceil(v)) : Math.min(5, 1 + Math.floor((v - 0.0001) * 5 / max));
}

/** One weekday × hour (in the selected time zone) grid of classes needed: booked one-to-one classes plus requests that got no slot, per week. */
/** The grid for a band (null = all) and student side (null = both), from the search's gridsBy; falls back to the plain grid. */
function tdGridFor(band, side, d) {
  d = d || TD.data || {};
  return (d.gridsBy && d.gridsBy[(band || "All") + "|" + (side || "all")]) || d.grids;
}

/** The subjects that pass the popup's band tab (when {@code band} is not false) and search. */
function tdShortRows(d, st, band) {
  var q = (st.q || "").trim().toLowerCase();
  var tab = band === undefined ? st.band : band;
  var has = function (list) { return (list || []).some(function (t) { return String(t.name || "").toLowerCase().indexOf(q) >= 0; }); };
  return d.rows.filter(function (r) {
    return (!tab || r.band === tab)
      && (!q || String(r.subject || "").toLowerCase().indexOf(q) >= 0 || r.slots.some(function (s) { return has(s.teachers) || has(s.elsewhere); }));
  });
}

/** Teachers needed at each weekday and hour, all subjects and starts added, most first; subjects = how many are short then. */
function tdShortCells(rows) {
  var by = {};
  rows.forEach(function (r) {
    var mine = {};
    r.slots.forEach(function (s) {
      var k = s.weekday + ":" + s.hour;
      var c = by[k] = by[k] || { weekday: s.weekday, hour: s.hour, need: 0, subjects: 0 };
      c.need += s.need;
      if (s.need && !mine[k]) {
        mine[k] = true;
        c.subjects++;
      }
    });
  });
  return Object.keys(by).map(function (k) { return by[k]; }).filter(function (c) { return c.need > 0; })
    .sort(function (a, b) { return b.need - a.need || a.weekday - b.weekday || a.hour - b.hour; });
}

/** "3:30 pm" from "15:30"; with {@code plus} minutes added. */
function tdShortClock(start, plus) {
  var p = String(start || "0:0").split(":");
  return tdClockMin((+p[0] * 60 + +p[1] + (plus || 0)) % 1440);
}

/** "Ana Ruiz (Europe/Madrid · UTC+1)", and the subject a teacher is counted for when it is another one. */
function tdShortPeopleHtml(list) {
  return list.map(function (t) {
    var where = [t.zone, t.offset].filter(Boolean).join(" · ");
    return tdEsc(t.name || "—") + (where ? " (" + tdEsc(where) + ")" : "") + (t.countedFor ? " — counted for " + tdEsc(t.countedFor) : "");
  }).join(", ");
}

/** Why a start is short, in plain words. */
function tdShortWhy(s, span) {
  var part = s.partly ? " (" + s.partly + " give only part of it)" : "";
  if (!s.giving) {
    return "No teacher of this subject has given " + span + " in their availability" + part;
  }
  if (s.elsewhere.length) {
    var to = {};
    s.elsewhere.forEach(function (t) { to[t.countedFor || "another subject"] = true; });
    var subjects = Object.keys(to);
    return s.elsewhere.length + " teacher" + (s.elsewhere.length === 1 ? " who gave" : "s who gave") + " this time " + (s.elsewhere.length === 1 ? "is" : "are")
      + " needed for " + (subjects.length === 1 ? subjects[0] + " at the same time" : subjects.length + " other subjects at the same time");
  }
  return "Only " + s.giving + " of " + s.mapped + " teachers " + (s.giving === 1 ? "has" : "have") + " given " + span + " in their availability" + part;
}

/** The other subjects the teachers are counted for: two names, then "+N more" that opens the rest. */
function tdShortOthersHtml(s) {
  var to = {};
  (s.giving ? s.elsewhere : []).forEach(function (t) { to[t.countedFor || "another subject"] = true; });
  var list = Object.keys(to);
  if (list.length < 2) {
    return "";
  }
  return ": " + tdEsc(list.slice(0, 2).join(", ")) + (list.length > 2 ? '<details class="td-short-more"><summary>+' + (list.length - 2) + " more</summary>"
    + tdEsc(list.slice(2).join(", ")) + "</details>" : "");
}

/** What booking answered the requests at this start, set against the report. */
function tdShortBookingHtml(s) {
  if (!s.requests) {
    return '<span class="td-short-tag">No requests saved for this time</span>';
  }
  var line = "Booking: " + s.requestsNoTeacher + " of " + s.requests + " request" + (s.requests === 1 ? "" : "s") + " found no teacher";
  var found = s.requests - s.requestsNoTeacher;
  return s.need && found ? '<span class="td-short-tag warn">⚠ Booking found a teacher for ' + found + " of " + s.requests + " request" + (s.requests === 1 ? "" : "s") + " — check this time</span>"
    : '<span class="td-short-tag ok">' + line + (s.need ? " ✓ agrees" : "") + "</span>";
}

var TD_SHORT_PROGRAM = { ONE_TO_ONE: "one-to-one", BATCH: "group", ONE_TO_ONE_FLEX: "Flexy", DUAL_DIPLOMA: "dual diploma", SCHOLARSHIP: "scholarship" };

/** "3 one-to-one, 1 group" from request type -> requests. */
function tdShortProgramsText(programs) {
  return Object.keys(programs || {}).sort(function (a, b) { return programs[b] - programs[a]; })
    .map(function (p) { return programs[p] + " " + (TD_SHORT_PROGRAM[p] || p); }).join(", ");
}

/** A subject's starts with every weekday added: start -> { start, slots, wanted, unmet, need, moved, low, high, programs }. */
function tdShortTimes(r) {
  var by = {};
  r.slots.forEach(function (s) {
    var t = by[s.start] = by[s.start] || { start: s.start, slots: [], wanted: 0, unmet: 0, need: 0, moved: 0, low: null, high: 0, programs: {} };
    t.slots.push(s);
    t.wanted += s.wanted;
    t.unmet += s.unmet || 0;
    t.need += s.need;
    t.moved += s.moved || 0;
    t.low = t.low == null ? s.teachers.length : Math.min(t.low, s.teachers.length);
    t.high = Math.max(t.high, s.teachers.length);
    Object.keys(s.programs || {}).forEach(function (p) { t.programs[p] = (t.programs[p] || 0) + s.programs[p]; });
  });
  return Object.keys(by).sort().map(function (k) { return by[k]; });
}

/** One start time, all its days added; the time opens the days. */
function tdShortTimeHtml(r, t, d) {
  var weeks = (d.days || 28) / 7;
  var types = tdShortProgramsText(t.programs);
  return "<tr><td><button type=\"button\" class=\"td-link td-short-time\" aria-haspopup=\"dialog\" onclick=\"tdShortTip(this, " + r.subjectId + ", '" + t.start + "')\">"
    + tdShortClock(t.start) + " ▾</button><small>" + t.slots.length + " day" + (t.slots.length === 1 ? "" : "s") + "</small></td>"
    + "<td><b>" + t.wanted + "</b>" + (types ? "<small>" + tdEsc(types) + " in " + d.days + " days</small>" : "") + "</td>"
    + "<td><b>" + tdNum(t.unmet / weeks) + "</b><small>" + t.unmet + " in " + d.days + " days</small></td>"
    + "<td>" + (t.low === t.high ? t.low : t.low + "–" + t.high) + "</td>"
    + "<td><b class=\"" + (t.need ? "td-wm-bad" : "td-short-ok") + "\">" + t.need + "</b>" + (t.moved ? "<small>" + t.moved + " could move nearby</small>" : "") + "</td></tr>";
}

/** The small popup of one start time: its days, most short first, red / orange / green, with the reasons and proof. */
function tdShortTipHtml(r, start, d) {
  var t = tdShortTimes(r).filter(function (x) { return x.start === start; })[0];
  if (!t) {
    return "";
  }
  var most = Math.max.apply(null, t.slots.map(function (s) { return s.need; }));
  var span = function (s) { return tdShortClock(s.start) + "–" + tdShortClock(s.start, d.slotMinutes || 60); };
  var days = t.slots.slice().sort(function (a, b) { return b.need - a.need || b.wanted - a.wanted || a.weekday - b.weekday; }).map(function (s) {
    var tone = !s.need ? "g" : s.need === most ? "r" : "o";
    var types = tdShortProgramsText(s.programs);
    return '<div class="td-short-tday ' + tone + '"><div class="td-short-tline"><b>' + TD_WEEKDAY[s.weekday] + "</b><span>" + s.wanted + " asked a week · " + s.teachers.length + " can teach · "
      + (s.need ? s.need + " short" : "no gap") + "</span></div>"
      + "<small>" + s.classes + " in " + d.days + " days · " + s.bookedClasses + " booked, " + (s.unmet || 0) + " got no teacher" + (types ? " · " + tdEsc(types) : "") + "</small>"
      + (s.need ? '<span class="td-short-tag why">' + tdEsc(tdShortWhy(s, span(s))) + tdShortOthersHtml(s) + "</span>" : "")
      + (s.moved ? '<span class="td-short-tag move">Could move to ' + tdShortClock(s.moveTo) + ": " + s.moved + " teacher" + (s.moved === 1 ? "" : "s") + " free then</span>" : "")
      + tdShortBookingHtml(s)
      + '<div><button type="button" class="td-link" onclick="tdShortProof(' + r.subjectId + ", '" + s.date + "', '" + s.start + "')\">see all " + s.mapped + " teacher" + (s.mapped === 1 ? "" : "s") + " ›</button>"
      + (s.teachers.length ? " <small>" + tdShortPeopleHtml(s.teachers) + "</small>" : "") + "</div></div>";
  }).join("");
  return '<div class="td-short-thead"><b>' + tdShortClock(start) + " start, by day</b>"
    + '<button type="button" class="td-x" aria-label="Close" onclick="tdShortTipClose()">×</button></div>' + days
    + "<div class='td-short-key'><i class='r'></i>most short<i class='o'></i>short<i class='g'></i>no gap</div>";
}

function tdShortSubjectHtml(r, open, d) {
  var top = r.slots.reduce(function (a, s) { return !a || s.need > a.need ? s : a; }, null);
  var asked = r.slots.reduce(function (a, s) { return a + s.wanted; }, 0);
  var starts = r.slots.filter(function (s) { return s.need; }).length;
  return '<div class="td-wm-stu' + (open ? " open" : "") + '"><button type="button" class="td-wm-head" aria-expanded="' + open + '" onclick="tdShortToggle(' + r.subjectId + ')">'
    + '<span class="td-wm-arrow" aria-hidden="true">' + (open ? "▾" : "▸") + "</span>"
    + "<span><b>" + tdEsc(r.subject || "—") + "</b><small>" + tdEsc(r.grade || "—") + " · " + r.mappedTeachers + " teacher" + (r.mappedTeachers === 1 ? "" : "s") + " mapped (On Boarded)</small></span>"
    + "<span><b>" + asked + "</b> a week asked<small>at " + starts + " short start time" + (starts === 1 ? "" : "s") + "</small></span>"
    + '<span><span class="td-chip" style="background:#e3a32a33">' + r.need + " more teacher" + (r.need === 1 ? "" : "s") + "</span></span>"
    + '<span class="td-muted">busiest ' + TD_DAYS[top.weekday] + " " + tdShortClock(top.start) + "</span></button>"
    + (open ? '<table class="td-short-table"><colgroup><col style="width:18%"><col style="width:24%"><col style="width:20%"><col style="width:16%"><col style="width:22%"></colgroup><thead><tr><th>Start time</th><th>Requests a week</th><th>Got no teacher a week</th><th>Teachers free</th><th>Short</th></tr></thead><tbody>' + tdShortTimes(r).map(function (t) { return tdShortTimeHtml(r, t, d); }).join("") + "</tbody></table>" : "") + "</div>";
}

/** The summary boxes of a band tab (null = All). */
function tdShortBand(d, band) {
  return (d.bands || []).filter(function (b) { return (b.band || null) === (band || null); })[0] || { requests: 0, notBooked: 0, teachersNeeded: 0 };
}

/** st: { band, q, open: { subjectId: true } } */
function tdShortMapHtml(d, st) {
  var all = tdShortRows(d, st, null);
  var rows = tdShortRows(d, st);
  var box = tdShortBand(d, st.band);
  var weeks = (d.days || 28) / 7;
  var tabs = [[null, "All"]].concat(TD_PEAK_BANDS.map(function (b) { return [b, b]; })).map(function (t) {
    var n = all.filter(function (r) { return !t[0] || r.band === t[0]; }).length;
    return '<button type="button" class="td-tab' + ((st.band || null) === t[0] ? " on" : "") + '" onclick="tdShortTab(' + (t[0] ? "'" + t[0] + "'" : "null") + ')">'
      + t[1] + ' <span class="td-short-count' + (n ? "" : " zero") + '">' + n + "</span></button>";
  }).join("");
  var cards = rows.map(function (r, i) { return tdShortSubjectHtml(r, st.open[r.subjectId] != null ? st.open[r.subjectId] : i === 0, d); }).join("");
  var which = st.band || "All";
  return "<h2 id='tdDrawerTitle'>Subjects short of teachers</h2><div class='td-sub'>" + d.rows.length.toLocaleString() + (d.rows.length === 1 ? " subject · " : " subjects · ")
    + tdShortBand(d, null).teachersNeeded.toLocaleString() + " new teachers needed · times in " + tdEsc(d.viewZone || tdTzName()) + "</div>"
    + "<p class='td-booked-note' style='margin-top:0'><b>Classes asked</b> = booked classes + requests that got no teacher between " + tdDay(d.demandFrom) + " and " + tdDay(d.demandTo)
    + ", a week on average, rounded down (a start time asked less than once a week is left out). Requests of every learning program are counted.<br><b>Can teach</b> = teachers of the subject (On Boarded) whose given availability on that day between "
    + tdDay(d.supplyFrom) + " and " + tdDay(d.supplyTo) + " covers a whole booking slot (start → +" + (d.slotMinutes || 60) + " min).<br><b>Short</b> = asked − can teach − <b>could move</b>: a request that got no teacher counts as met when a teacher of the subject is free a whole slot " + (d.moveMinutes || 30) + " min earlier or later. "
    + "Teacher time, class time and request time are all turned into " + tdEsc(d.viewZone || tdTzName()) + ", so they are matched as the same moment. "
    + "<span class='td-muted'>Weeks when US/Europe change clocks may move a student's usual hour by one.</span></p>"
    + '<div class="td-wm-bar"><span class="td-muted">Dates, Band, Grade and Subject come from the filters at the top of the page.</span>'
    + '<input type="search" class="td-wm-q" id="tdShortQ" placeholder="Search subject or teacher" value="' + tdEsc(st.q || "") + '" oninput="tdShortSet(\'q\', this.value)" aria-label="Search subject or teacher"></div>'
    + '<div class="td-tabs" role="tablist">' + tabs + "</div>"
    + '<div class="td-slotcards" style="margin-bottom:16px"><div class="td-slotcard"><span>Slot requests, ' + tdDay(d.demandFrom) + " – " + tdDay(d.demandTo) + "</span><b>"
    + (box.cardRequests || 0).toLocaleString() + "</b><span>about " + Math.round((box.cardRequests || 0) / weeks).toLocaleString() + " a week · " + which + " subjects · same as the Students card</span>"
    + "<small class='td-short-boxnote'><b>" + box.requests.toLocaleString() + "</b> of them are different: each student + subject + day and time counted once (a time checked again, or asked in more weeks, is one), demo students left out. "
    + "The rest of this report counts these.</small></div>"
    + '<div class="td-slotcard"><span>Never booked</span><b>' + box.notBooked.toLocaleString() + "</b><span>"
    + (box.requests ? Math.round(box.notBooked * 100 / box.requests) + "% of the " + box.requests.toLocaleString() + " different requests" : "no requests") + ", at " + ((box.freeTimes || 0) + (box.rareTimes || 0) + (box.shortTimes || 0)).toLocaleString()
    + " subject + day and time slots:</span><ul class='td-short-split'>"
    + "<li><b>" + (box.freeTimes || 0).toLocaleString() + "</b> a teacher of the subject was free — " + (box.freeTeachers || 0) + " of " + (d.activeTeachers || 0) + " teachers</li>"
    + "<li><b>" + (box.rareTimes || 0).toLocaleString() + "</b> asked less than once a week</li>"
    + "<li><b>" + (box.shortTimes || 0).toLocaleString() + "</b> short of teachers (the list below)</li></ul></div>"
    + '<div class="td-slotcard"><span>New teachers needed</span><b>' + box.teachersNeeded.toLocaleString() + "</b><span>one new teacher takes any subject of the band, one class at a time</span></div></div>"
    + "<h3>" + which + " (" + rows.length.toLocaleString() + ') · <button type="button" class="td-link" onclick="tdExportShort()">Export CSV</button></h3>'
    + (cards || '<p class="td-empty">No subject is short of teachers.</p>');
}

var TD_SHORT_PROOF = { COVERS: ["ok", "✓ Covers"], PART: ["part", "◐ Part"], NONE: ["no", "✗ Not given"], NOT_ON_BOARDED: ["off", "Not On Boarded"] };

/** "17:30–21:29, 23:00–01:00 +1" as "5:30 pm–9:29 pm, 11 pm–1 am +1". */
function tdShortSpans(list) {
  return list.join(", ").replace(/\b(\d{1,2}):(\d{2})\b/g, function (m, h, mm) { return tdShortClock(h + ":" + mm); });
}

/** The proof behind one start: every teacher mapped to the subject and what they gave that day. */
function tdShortProofHtml(p, subject) {
  var at = function (iso) { return tdShortClock(String(iso).slice(11, 16)); };
  var day = tdDay(String(p.classStart).slice(0, 10));
  var on = p.rows.filter(function (t) { return t.status !== "NOT_ON_BOARDED"; }).length;
  var head = '<div class="td-pop-head"><div><h3>' + tdEsc(subject) + " · " + day + ", " + at(p.classStart) + " start</h3><p>A booking slot here needs " + at(p.classStart) + "–" + at(p.classEnd)
    + " " + tdEsc(p.viewZone) + " · " + on + " mapped and On Boarded" + (p.rows.length > on ? " · " + (p.rows.length - on) + " more mapped but not On Boarded" : "") + "</p></div>"
    + '<button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>';
  var legend = Object.keys(TD_SHORT_PROOF).map(function (k) { return '<span class="td-short-st ' + TD_SHORT_PROOF[k][0] + '">' + TD_SHORT_PROOF[k][1] + "</span>"; }).join(" ")
    + ' <span class="td-short-st else">↪ Other subject</span> shows in the report when a teacher who covers it is counted for another subject.';
  var rows = p.rows.map(function (t) {
    var st = TD_SHORT_PROOF[t.status] || ["", t.status];
    return "<tr><td>" + tdEsc(t.name || "—") + "<small>" + tdEsc([t.zone, t.offset].filter(Boolean).join(" · ")) + "</small></td><td>" + (t.givenOwn.length ? tdEsc(tdShortSpans(t.givenOwn)) : "—")
      + "</td><td>" + (t.givenView.length ? tdEsc(tdShortSpans(t.givenView)) : "—") + '</td><td><span class="td-short-st ' + st[0] + '">' + st[1] + "</span></td></tr>";
  }).join("");
  return head + '<div class="td-pop-body"><p class="td-muted" style="margin:10px 0">' + legend + "</p>"
    + "<table class='td-table'><thead><tr><th>Teacher</th><th>Gave that day (teacher's own zone)</th><th>Same time in " + tdEsc(p.viewZone) + "</th><th>Result</th></tr></thead><tbody>"
    + (rows || '<tr><td colspan="4" class="td-empty">No teacher is mapped to this subject.</td></tr>') + "</tbody></table>"
    + '<p class="td-muted" style="margin-top:10px">Check any teacher on their Time Availability page: the second column is what they saved.</p></div>';
}

/** A row of joined buttons (like List | Board). opts: [[value, label, title]]; value null = the "All" button. */
function tdSegHtml(opts, current, onclick) {
  return '<div class="td-seg2" role="group">' + opts.map(function (o) {
    var v = o[0] == null ? "null" : "'" + o[0] + "'";
    return '<button type="button" data-v="' + (o[0] || "") + '" class="' + ((current || null) === o[0] ? "on" : "") + '"' + (o[2] ? ' title="' + tdEsc(o[2]) + '"' : "") + ' onclick="' + onclick + "(" + v + ')">' + o[1] + "</button>";
  }).join("") + "</div>";
}

function tdWeekSum(g) {
  return Math.round(((g && g.cells) || []).reduce(function (a, c) { return a + (c.neededPerWeek || 0); }, 0));
}

/** "Classes needed per hour": band and UTC-side buttons on the right; the grid below follows both, and so do its cell popups. */
function tdDemandHtml(d) {
  if (!d.gridsBy || !d.gridsBy["Elementary|all"]) {
    TD.heatBand = null;
  }
  var bands = d.gridsBy && d.gridsBy["Elementary|all"] ? tdSegHtml([[null, "All"]].concat(TD_PEAK_BANDS.map(function (b) { return [b, b, tdWeekSum(tdGridFor(b, TD.heatSide, d)).toLocaleString() + " classes a week"]; })), TD.heatBand, "tdHeatBand") : "";
  var sides = d.gridsBy ? tdSegHtml([[null, "All"], ["plus", "Plus (UTC+)", "Students in Europe, Africa, Asia and Oceania"], ["minus", "Minus (UTC−)", "Students in the Americas and the Atlantic"]], TD.heatSide, "tdHeatSide") : "";
  var g = tdGridFor(TD.heatBand, TD.heatSide, d);
  return tdSection("Classes needed per hour", "Booked one-to-one classes plus requests with no slot, in an average week. Hours are in " + tdTzName() + "; click a cell for its requests.",
    '<div id="tdHeatBody">' + tdHeatBodyHtml(g) + "</div>",
    '<div class="td-heat-ctl">' + bands + sides + '<div class="td-stat"><span>Classes / week</span><b id="tdHeatStat">' + Number(g.neededPerWeek || 0).toLocaleString() + "</b></div></div>",
    "Each cell = classes booked at that weekday and hour plus requests that got no slot, divided by how many of that weekday the dates hold. "
    + "Band and Plus / Minus narrow it to that band's students and to students east (UTC+) or west (UTC−) of London; a booked class counts by its student's time zone, a request by the offset it was made with. "
    + "Red outline = 2 or more students got no slot and at most 1 teacher-hour is free in an average week (free hours are every teacher's). Hover a cell for booked, no-slot and free teacher-hours.");
}

/** The heatmap table and its key for one grid. */
function tdHeatBodyHtml(g) {
  var map = {};
  var max = 0;
  g.cells.forEach(function (c) {
    map[c.weekday + ":" + c.hour] = c;
    max = Math.max(max, c.neededPerWeek || 0);
  });
  var html = '<table class="td-heat blue td-demand"><thead><tr><th></th>';
  for (var h = 0; h < 24; h++) {
    html += "<th>" + h + "</th>";
  }
  html += "</tr></thead><tbody>";
  for (var d = 1; d <= 7; d++) {
    html += "<tr><th>" + TD_DAYS[d] + "</th>";
    for (var hr = 0; hr < 24; hr++) {
      var c = map[d + ":" + hr];
      var v = c ? c.neededPerWeek : 0;
      var tip = TD_DAYS[d] + " " + tdClock(hr) + " – " + tdClock(hr + 1) + " " + tdTzName() + ": about " + v + " classes a week ("
        + (c ? c.booked : 0) + " booked and " + (c ? c.unserved : 0) + " with no slot over " + (c ? c.weeks : 0) + " " + TD_DAYS[d] + "s); "
        + (c ? c.freeHoursPerWeek : 0) + " free teacher-hours a week";
      var cls = "s" + tdStep(v, max) + (c && (c.booked || c.unserved) ? " click" : "") + (c && c.shortage ? " flag" : "");
      var click = c && (c.booked || c.unserved) ? ' onclick="tdDemandCell(' + d + ", " + hr + ')"' : "";
      html += '<td class="' + cls + '" title="' + tdEsc(tip) + '"' + click + ">" + (v ? (v >= 10 ? Math.round(v) : v) : "") + "</td>";
    }
    html += "</tr>";
  }
  html += "</tbody></table>";
  var legend = '<div class="td-key"><span><i style="background:var(--td-b1)"></i>Low</span><span><i style="background:var(--td-b5)"></i>Peak</span>'
    + '<span><i style="outline:2px solid var(--td-crit);outline-offset:-2px;background:transparent"></i>Shortage</span></div>';
  return '<div class="td-scroll">' + html + "</div>" + legend;
}

var TD_PEAK = { off: ["Off-peak", "Less demand"], semi: ["Semi-peak", "Medium demand"], peak: ["Peak", "Big demand"], none: ["No demand", "Nobody asked"] };
var TD_WEEKDAY = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Peak level of one hour: ⅔ of the busiest hour and up is Peak, ⅓ to ⅔ Semi-peak, below Off-peak. */
function tdPeakLevel(v, max) {
  return !v ? "none" : v >= max * 2 / 3 ? "peak" : v >= max / 3 ? "semi" : "off";
}

/** Hours of one row joined into parts of the same level: [{l, from, to, sum, top}], to not included. */
function tdPeakParts(values, max) {
  var out = [];
  values.forEach(function (v, h) {
    var l = tdPeakLevel(v, max), s = out[out.length - 1];
    if (s && s.l === l) {
      s.to = h + 1;
      s.sum += v;
      s.top = Math.max(s.top, v);
    } else {
      out.push({ l: l, from: h, to: h + 1, sum: v, top: v });
    }
  });
  return out;
}

function tdPeakRow(name, weekday, values, max, cls) {
  var parts = tdPeakParts(values, max), bar = "", ticks = "", last = 0;
  parts.forEach(function (s, i) {
    var tip = name + " " + tdClock(s.from) + " – " + tdClock(s.to) + ": " + TD_PEAK[s.l][0] + (s.l === "none" ? "" : ", about " + Math.round(s.sum) + " classes a week in these hours, busiest hour " + (s.top >= 10 ? Math.round(s.top) : Math.round(s.top * 10) / 10));
    var click = s.l === "none" ? "" : ' onclick="tdPeakGo(' + weekday + ", " + s.from + ", " + s.to + ", '" + s.l + "')\"";
    bar += '<button type="button" class="td-pk-seg td-pk-' + s.l + '" style="flex:' + (s.to - s.from) + '" title="' + tdEsc(tip) + '"' + click + (s.l === "none" ? " disabled" : "") + ">"
      + (s.to - s.from >= 4 && s.l !== "none" ? TD_PEAK[s.l][0] : "") + "</button>";
    // a time under the bar only where it has room: 2 hours from the last one and from the end
    if (i > 0 && s.from - last >= 2 && s.from <= 22) {
      ticks += '<span style="left:' + (s.from / 24 * 100) + '%">' + tdClock(s.from) + "</span>";
      last = s.from;
    }
  });
  return '<div class="td-pk-row ' + (cls || "") + '"><b>' + name + '</b><div><div class="td-pk-bar">' + bar + '</div><div class="td-pk-ticks"><span style="left:0;transform:none">12 am</span>' + ticks
    + '<span style="left:100%;transform:translateX(-100%)">12 am</span></div></div></div>';
}

/** "When students want classes": each weekday's 24 hours as one bar of Off-peak / Semi-peak / Peak, from the same cells as the heatmap. */
var TD_PEAK_BANDS = ["Elementary", "Middle", "High"];

/** The grid the peak bar shows: the chosen band's, or every band's. */
function tdPeakGrid(d) {
  return tdGridFor(TD.peakBand, TD.peakSide, d);
}

/** The legend and bars of the peak card for one grid; each grid is scaled to its own busiest hour. */
function tdPeakBodyHtml(g) {
  var cells = (g && g.cells) || [], byDay = {}, max = 0, week = [];
  cells.forEach(function (c) {
    (byDay[c.weekday] = byDay[c.weekday] || [])[c.hour] = c.neededPerWeek || 0;
    max = Math.max(max, c.neededPerWeek || 0);
  });
  if (!max) {
    return '<p class="muted">No classes or requests for these dates.</p>';
  }
  for (var h = 0; h < 24; h++) {
    var sum = 0;
    for (var d = 1; d <= 7; d++) {
      sum += (byDay[d] && byDay[d][h]) || 0;
    }
    week.push(Math.round(sum / 7 * 10) / 10);
  }
  var rows = tdPeakRow("All week", 0, week, Math.max.apply(null, week), "td-pk-week");
  for (d = 1; d <= 7; d++) {
    var vals = [];
    for (h = 0; h < 24; h++) {
      vals.push((byDay[d] && byDay[d][h]) || 0);
    }
    rows += tdPeakRow(TD_DAYS[d], d, vals, max);
  }
  // a small band's numbers keep one decimal, so its legend does not read "under 1 a week"
  var r = function (v) { return max < 15 ? Math.round(v * 10) / 10 : Math.round(v); };
  var legend = '<div class="td-pk-legend"><span><i class="td-pk-off"></i>Off-peak <em>under ' + r(max / 3) + ' a week</em></span><span><i class="td-pk-semi"></i>Semi-peak <em>'
    + r(max / 3) + "–" + r(max * 2 / 3) + ' a week</em></span><span><i class="td-pk-peak"></i>Peak <em>' + r(max * 2 / 3) + '+ a week</em></span><span><i class="td-pk-none"></i>No demand</span></div>';
  return legend + rows;
}

/** "When students want classes": each weekday's 24 hours as one bar of Off-peak / Semi-peak / Peak, from the same cells as the heatmap; band buttons on the right. */
function tdPeakHtml(d) {
  if (!d.grids || !(d.grids.cells || []).some(function (c) { return c.neededPerWeek; })) {
    return "";
  }
  var byBand = d.gridsBy && d.gridsBy["Elementary|all"];
  if (!byBand) {
    TD.peakBand = null;
  }
  var bands = byBand ? tdSegHtml([[null, "All", tdWeekSum(d.grids).toLocaleString() + " classes a week"]].concat(TD_PEAK_BANDS.map(function (b) { return [b, b, tdWeekSum(tdGridFor(b, null, d)).toLocaleString() + " classes a week"]; })), TD.peakBand, "tdPeakBand") : "";
  var sides = d.gridsBy ? tdSegHtml([[null, "All"], ["plus", "Plus (UTC+)", "Students in Europe, Africa, Asia and Oceania"], ["minus", "Minus (UTC−)", "Students in the Americas and the Atlantic"]], TD.peakSide, "tdPeakSide") : "";
  return tdSection("When students want classes", "The same classes as above, each weekday as one bar: Off-peak, Semi-peak and Peak hours in " + tdTzName() + ". Click a part for its classes.",
    '<div id="tdPeakBody">' + tdPeakBodyHtml(tdPeakGrid(d)) + "</div>", '<div class="td-heat-ctl">' + bands + sides + "</div>",
    "Peak = an hour with at least ⅔ of the busiest hour's classes a week; Semi-peak = ⅓ to ⅔; Off-peak = less. With a band chosen, only that band's classes and requests count, against that band's own busiest hour. The All week bar averages the seven days and is compared with its own busiest hour.");
}

/** Countries grouped into UTC+ (east) and UTC− (west), each group collapsible; searchable. Body filled by tdRenderTz. */
function tdTimezonesHtml(rows) {
  var toolbar = '<div class="td-toolbar" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">'
    + '<span class="td-count" id="tdTzNote"></span>'
    + '<label class="td-search" style="margin-left:auto"><span class="sr-only">Search country</span><input type="search" id="tdTzFind" oninput="tdTzSearch(this.value)" placeholder="Search country"></label>'
    + '</div>';
  var table = '<div class="td-scroll"><table class="td-table"><thead><tr id="tdTzHead"><th class="n">Sr. No</th>' + tdTzTh("country", "Country") + tdTzTh("offsetMinutes", "UTC") + tdTzTh("requests", "Requests") + tdTzTh("none", "No slot", true)
    + tdTzTh("peakLocalHour", "Busiest local hour") + tdTzTh("peakViewHour", "Same hour in " + tdTzName()) + tdTzTh("freeHoursAtPeak", "Free teacher-hours then", true) + '</tr></thead><tbody id="tdTzRows"></tbody></table></div>';
  return tdSection("By student timezone", "Countries split into UTC+ (east) and UTC− (west). Open a group with + to see its countries, each with its busiest student-local hour and that hour in the selected time zone.",
    toolbar + table, "",
    "Plus = students at UTC+0 or ahead (Europe, Africa, Asia, Oceania). Minus = behind UTC (mostly the Americas). A country sits in the group of its most common student offset. Busiest local hour = the hour most of that country's requests asked for in the student's own time; Same hour is that hour in the selected time zone. Free teacher-hours then = all active teachers' free time a whole class fits in, at that hour in the selected time zone, over the selected dates. Unknown = students with no country set.");
}

/** A countries-table header that sorts the countries inside each group. */
function tdTzTh(key, label, num) {
  return '<th class="' + (num ? "n " : "") + 'td-sortable" data-sort="' + key + '" role="button" tabindex="0" aria-sort="none" onclick="tdTzSort(\'' + key + '\')">' + tdEsc(label) + '<span class="td-sortmark" aria-hidden="true"></span></th>';
}

/** One country row. sr = serial number within its group; max = the largest request count, for the bar width. */
function tdCountryRowHtml(r, sr, max) {
  var unknown = r.country === "Unknown";
  var pct = max ? Math.min(100, Math.round(100 * r.requests / max)) : 0;
  var requests = "<span class='td-served'><span class='td-served-bar' aria-hidden='true'><i style='width:" + pct + "%'></i></span>" + Number(r.requests).toLocaleString() + "</span>";
  var none = r.none > 0 ? "<span class='td-badge-bad'>" + Number(r.none).toLocaleString() + "</span>" : "<span class='td-muted'>0</span>";
  return "<tr" + (unknown ? " class='td-muted'" : "") + "><td class='n td-muted'>" + sr + "</td><th>" + tdEsc(r.country) + "</th><td class='td-muted'>" + (unknown ? "—" : tdEsc(r.offset))
    + "</td><td>" + requests + "</td><td class='n'>" + none + "</td><td>" + (unknown ? "—" : tdHour(r.peakLocalHour))
    + "</td><td>" + (unknown ? "—" : tdHour(r.peakViewHour)) + "</td><td class='n'>" + (unknown ? "—" : tdH(r.freeHoursAtPeak)) + "</td></tr>";
}

function tdHour(h) {
  return tdClock(h) + " – " + tdClock(h + 1);
}

function tdTeachersHtml() {
  return '<div class="td-toolbar"><label class="td-search"><span class="sr-only">Search teacher</span><input type="search" id="tdFind" oninput="tdRenderTeachers()" placeholder="Search teacher"></label>'
    + '<span class="td-count" id="tdStatusNote"></span><button type="button" class="td-btn" onclick="tdExportTeachers()">Export CSV</button></div>'
    + '<details class="td-help"><summary>How to read this table</summary><dl>'
    + "<dt>Given by teacher</dt><dd>Availability the teacher entered for these dates.</dd>"
    + "<dt>Added</dt><dd>Availability added by an admin, or by the system for a class booked outside the teacher's time. The Teacher Availability page counts both inside Given.</dd>"
    + "<dt>Booked inside / Outside own time</dt><dd>Class time inside the teacher's own availability, and class time booked where they gave none (overload).</dd>"
    + "<dt>1:1 · Batch · Other · Recurring</dt><dd>Class time by type. Other = other meetings and activities. Recurring = the part of 1:1 time that is a recurring series, already counted inside 1:1.</dd>"
    + "<dt>Free · Leakage</dt><dd>Free time a whole class still fits in, and free pieces too short for a class.</dd>"

    + "<dt>Recorded / Accepted</dt><dd>Class time from the attendance records for the same dates, and the approved part of it.</dd>"
    + "<dt>Contract used</dt><dd>Top: <b>Booked %</b> = one-to-one and batch class time booked inside the time given ÷ the time given (teacher + admin), without buffers; "
    + "<b>Contract %</b> = all booked class time (one-to-one inside and outside, and batch) ÷ the live-class contract hours, and how much of the contract is left. Both use booked time, classes still to come included; the small line under each shows its parts, named as the Booked and Class type columns name them. "
    + "Inside / outside always means the time the teacher or admin gave, never the contract. "
    + "Bar: class time really taught and published (the hours salary counts), <b style='color:var(--td-blue)'>blue</b> = inside the time the teacher or admin gave, "
    + "<b style='color:#c2531c'>orange</b> = outside it (a slot the system added on booking is not given time; up to " + TD_TAUGHT_GRACE + " minutes early or late still counts as inside). "
    + "The black line is the contract for these dates; anything past it is above contract. Taught so far counts only published time, so it is smaller than booked until classes are held and reviewed; unpublished time is shown as waiting for review. The contract split (total = live class + admin) is under the teacher's name.</dd>"
    + "<dt>Total</dt><dd>How many classes were booked in these dates, and their hours (inside + outside).</dd>"
    + "<dt>Held</dt><dd>Recurring classes whose time has passed, and how many really happened: marked Completed, or the student joined the class link. Cancelled and rescheduled classes are left out.</dd>"
    + "<dt>No slot (under the teacher's name)</dt><dd>Class requests that asked for this teacher in these dates. Red = got no slot at the asked time; orange = offered a nearby time and not booked.</dd>"
    + "</dl></details>"
    + '<div class="td-scroll td-sticky-head"><table class="td-tt"><thead id="tdTeacherHead"><tr class="td-tt-r1"><th class="n" rowspan="2">Sr.</th>'
    + tdSortTh("name", "Teacher", "", true, "rowspan='2'")
    + "<th colspan='2' class='td-grp gs'>Given</th><th colspan='3' class='td-grp gs g'>Booked</th><th colspan='4' class='td-grp gs'>Class type</th><th colspan='2' class='td-grp gs g'>Free</th>"
    + tdSortTh("recordedHours", "Recorded /<br>accepted", "", false, "rowspan='2'", "gs")
    + tdSortTh("taughtOutsideHours", "Contract used", "booked % · contract % · taught inside / outside", true, "rowspan='2'", "td-cu-h")
    + "<th rowspan='2'>Status</th></tr><tr class='td-tt-r2'>"
    + tdSortTh("givenSelfHours", "teacher", "", false, "", "gs") + tdSortTh("addedHours", "admin added")
    + tdSortTh("bookedInsideHours", "inside", "", false, "", "gs g") + tdSortTh("bookedOutsideHours", "outside", "", false, "", "g") + tdSortTh("classCount", "total", "", false, "", "g")
    + tdSortTh("oneToOneHours", "1:1", "", false, "", "gs") + tdSortTh("batchHours", "batch") + tdSortTh("otherHours", "other") + tdSortTh("recurringHours", "recurring")
    + tdSortTh("freeHours", "free", "", false, "", "gs g") + tdSortTh("leakageHours", "leakage", "", false, "", "g")
    + '</tr></thead><tbody id="tdTeacherRows"></tbody></table></div>';
}

/** A teacher-table header that sorts by its column; a second click flips the order. */
function tdSortTh(key, label, sub, text, attrs, cls) {
  return '<th ' + (attrs || "") + ' class="' + (text ? "" : "n ") + (cls ? cls + " " : "") + 'td-sortable" data-sort="' + key + '" role="button" tabindex="0" aria-sort="none" onclick="tdSortBy(\'' + key + '\')" title="Sort">'
    + label + '<span class="td-sortmark" aria-hidden="true"></span>' + (sub ? "<small>" + sub + "</small>" : "") + "</th>";
}

function tdTeacherRowHtml(t, maxH, sr) {
  var chips = (t.statuses || []).map(function (s) {
    var x = TD_STATUS[s] || ["", s, ""];
    return '<span class="td-chip ' + x[2] + '"><span aria-hidden="true">' + x[0] + "</span>" + x[1] + "</span>";
  }).join(" ");
  var id = t.teacherUserId;
  var name = tdEsc(t.name);
  function link(v, part, label, cls) {
    return v ? "<span class='" + (cls || "") + "'>" + tdLink(tdH(v), 'onclick="tdPart(' + id + ", '" + part + "', '" + label + '\')"') + "</span>" : "<span class='muted'>0</span>";
  }
  function num(v, part, label, cls, td) {
    return "<td class='n" + (td ? " " + td : "") + "'>" + link(v, part, label, cls) + "</td>";
  }
  var total = t.classCount ? tdLink("<b>" + t.classCount + "</b>", 'onclick="tdPart(' + id + ", 'booked', 'Classes booked'" + ')"') + "<small>" + tdH(t.bookedTotalHours) + "</small>"
    : "<span class='muted'>0</span>";
  var held = "";
  if (t.recurringPast) {
    var pct = t.recurringHeld / t.recurringPast;
    held = "<small><span class='td-held " + (pct >= 0.8 ? "ok" : pct >= 0.6 ? "mid" : "bad") + "'>" + tdLink(t.recurringHeld + " of " + t.recurringPast + " held", 'onclick="tdRecurringSeries(' + id + ')"') + "</span>"
      + "</small><small>" + tdH(t.recurringHeldHours) + " of " + tdH(t.recurringPastHours) + "</small>";
  }
  var hours = t.recordedHours || t.acceptedHours
    ? tdLink(tdH(t.recordedHours) + " / " + tdH(t.acceptedHours), 'onclick="tdPart(' + id + ", 'hours', 'Recorded and accepted class time')\"")
    : '<span class="muted">0 / 0</span>';
  var split = t.contractHours == null || t.contractTotalHours == null ? ""
    : "<small>Contract " + tdNum(t.contractTotalHours) + " = " + tdNum(t.contractHours) + " + " + tdNum(t.contractAdminHours) + "</small>";
  return "<tr><td class='n muted'>" + sr + "</td><th class='td-tt-name'>" + tdLink(name, 'onclick="tdTeacher(' + id + ')"') + "<small>" + tdEsc(t.timezone) + "</small>" + split + "<div class='td-tt-ns'>" + tdNoSlotBar(t) + "</div></th>"
    + num(t.givenSelfHours, "given", "Availability given", "", "gs") + num(t.addedHours, "added", "Availability added by admin or system")
    + num(t.bookedInsideHours, "inside", "Classes inside own availability", "", "gs g") + num(t.bookedOutsideHours, "outside", "Classes outside own availability", "td-out", "g")
    + "<td class='n g'>" + total + "</td>"
    + num(t.oneToOneHours, "oneToOne", "One-to-one classes", "", "gs") + num(t.batchHours, "batch", "Batch classes") + num(t.otherHours, "other", "Other meetings and activities")
    + "<td class='n'>" + link(t.recurringHours, "recurring", "Recurring classes") + held + "</td>"
    + num(t.freeHours, "free", "Free time a class fits in", "", "gs g") + num(t.leakageHours, "leakage", "Pieces too short for a class", "", "g")
    + "<td class='n gs'>" + hours + "</td>" + tdContractCellHtml(t) + "<td><div class='td-chips'>" + chips + "</div></td></tr>";
}

var TD_TAUGHT_GRACE = 10; // minutes a class may run past the given time and still count as inside (TeacherTaught.GRACE_MINUTES)

/**
 * The Contract used cell: how Booked % and Contract % are made, then the class time really taught (published) in two
 * colours, blue inside the time given and orange outside it, against a line at the contract hours.
 */
function tdContractCellHtml(t) {
  var id = t.teacherUserId;
  var c = t.contractHours;
  var given = (t.givenSelfHours || 0) + (t.givenAdminHours || 0);
  var classes = (t.bookedInsideHours || 0) + (t.bookedOutsideHours || 0) + (t.batchHours || 0);
  var oneIn = t.bookedInsideHours || 0, oneOut = t.bookedOutsideHours || 0, batchIn = t.batchInsideHours || 0, batch = t.batchHours || 0;
  // each part is named as its column names it, so the sums can be checked against the Booked and Class type columns
  var f = "<div class='td-cu-f'><b>Booked " + (t.bookedPct == null ? "—" : tdLink(tdPct(t.bookedPct), 'onclick="tdTeacher(' + id + ')"')) + "</b> = "
    + tdH(oneIn + batchIn) + " ÷ " + tdH(given) + " given</div>"
    + "<div class='td-cu-p'>" + tdH(oneIn) + " 1:1 inside + " + tdH(batchIn) + " batch inside the time given</div>"
    + (c == null ? "<div class='td-cu-f muted'>no contract</div>"
      : "<div class='td-cu-f'><b>Contract " + tdLink(tdPct(t.contractUsedPct), 'onclick="tdTeacher(' + id + ')"') + "</b> = " + tdH(classes) + " booked of " + tdH(c) + " contract · "
        + (classes > c ? "<span class='td-cu-above'>" + tdH(classes - c) + " over contract</span>" : tdH(c - classes) + " left")
        + (t.contractNewerPending ? " <small class='td-pending' title='Counted by the last accepted agreement; a newer one is not accepted yet'>new agreement pending</small>" : "") + "</div>"
        + "<div class='td-cu-p'>" + tdH(oneIn) + " 1:1 inside + " + tdH(oneOut) + " 1:1 outside + " + tdH(batch) + " batch</div>");
  var taught = t.taughtHours || 0, inn = t.taughtInsideHours || 0, out = t.taughtOutsideHours || 0;
  var scale = Math.max(c || 0, taught);
  var bar = scale ? "<div class='td-cu-bar' title='Taught so far (published) " + tdH(taught) + (c != null ? " of " + tdH(c) + " contract" : "") + "'><i class='in' style='width:" + (100 * inn / scale)
    + "%'></i><i class='out' style='width:" + (100 * out / scale) + "%'></i>" + (c ? "<b class='td-cu-mark' style='left:" + (100 * c / scale) + "%'></b>" : "") + "</div>" : "";
  // each hour opens the teacher's classes on that view of the taught popup
  var go = function (text, hours, pick) { return hours ? tdLink(text, 'onclick="tdPart(' + id + ", 'taught', '" + TD_TAUGHT_TITLE + "', '" + pick + "')\"") : text; };
  var leg = "<div class='td-cu-leg'><span><i class='in'></i>" + go(tdH(inn) + " inside given time", inn, "inside") + "</span><span><i class='out'></i>"
    + (out ? go(tdH(out) + " outside given time", out, "outside") + "&nbsp;· " + t.taughtOutsideClasses + " class" + (t.taughtOutsideClasses === 1 ? "" : "es") : "0 outside")
    + "</span></div>";
  var sub = go("Taught so far (published) " + tdH(taught), taught, "taught") + (t.waitingReviewHours ? " · " + go(tdH(t.waitingReviewHours) + " waiting for review", 1, "waiting") : "")
    + (c == null ? "" : " · " + (t.aboveContractHours ? "<b class='td-cu-above'>" + go(tdH(t.aboveContractHours) + " above contract", 1, "taught") + "</b>" : "0h above contract"));
  return "<td class='td-cu'>" + f + bar + (scale ? leg : "") + "<small class='td-cu-sub'>" + sub + "</small></td>";
}

/** The asked-for bar of a teacher row: red = no slot, orange = nearby time offered and not booked, scaled to the busiest teacher shown. */
function tdNoSlotBar(t) {
  if (!t.askedRequests) {
    return "<span class='td-ns-none'>No slot requests</span>";
  }
  var max = TD.noSlotMax || 1;
  var tip = t.askedNoSlot + " got no slot · " + t.askedNearbyNotBooked + " offered a nearby time, not booked · " + t.askedRequests + " requests for this teacher";
  return '<button type="button" class="td-ns" title="' + tip + '" onclick="tdTeacherRequests(' + t.teacherUserId + ')"><span class="td-ns-track"><i class="no" style="width:'
    + (t.askedNoSlot / max * 100) + '%"></i><i class="near" style="width:' + (t.askedNearbyNotBooked / max * 100) + '%"></i></span><span class="td-ns-n">No slot <b>' + t.askedNoSlot
    + "</b> / " + t.askedRequests + "</span></button>";
}

// whether the teacher gave the asked class time: [chip class, label, why]
var TD_TEACHER_TIME = { NOT_GIVEN: ["tt-no", "Not given", "the teacher gave no time here"], PART_GIVEN: ["tt-part", "Partly given", "only part of the class time is given"],
  BUSY: ["tt-busy", "Given · booked", "a class already holds this time"], FREE: ["tt-free", "Given · free", "given and free now, can be booked"] };

var TD_NEAR_HOURS = 4; // hours either side of an asked time the server sends given and booked time for

function tdAt(iso) { return new Date(iso.length === 16 ? iso + ":00" : iso); }
function tdClockOf(d) { return tdClockMin(d.getHours() * 60 + d.getMinutes()); }
function tdSpanText(sp, shift) {
  var k = (shift || 0) * 60000;
  return tdClockOf(new Date(tdAt(sp[0]).getTime() + k)) + " – " + tdClockOf(new Date(tdAt(sp[1]).getTime() + k));
}

/** The first span that overlaps [from, to). */
function tdOverlap(spans, from, to) {
  return (spans || []).filter(function (sp) { return tdAt(sp[0]) < to && tdAt(sp[1]) > from; })[0] || null;
}

/** The given time that holds an asked class, as "9 pm – 11 pm", or null when none touches it. */
function tdGivenAround(r, shift) {
  var g = r.classEnd ? tdOverlap(r.teacherGiven, tdAt(r.wanted), tdAt(r.classEnd)) : null;
  return g ? tdSpanText(g, shift) : null;
}

/** Why the asked class time did or did not fit, in the teacher's own given and booked time that day. */
function tdTeacherReason(r) {
  var at = tdAt(r.wanted), end = tdAt(r.classEnd), g = tdOverlap(r.teacherGiven, at, end);
  switch (r.teacherTime) {
  case "PART_GIVEN":
    return "gave " + tdSpanText(g) + "; class needs " + (tdAt(g[1]) < end ? "till " + tdClockOf(end) : "from " + tdClockOf(at));
  case "BUSY":
    var b = tdOverlap(r.teacherBusy, at, end);
    return "gave " + tdSpanText(g) + (b ? "; " + tdSpanText(b) + " class already there" : "; a class already there");
  case "FREE":
    return "gave " + tdSpanText(g) + "; free now, can be booked";
  default:
    return (r.teacherGiven || []).length ? "gave only " + r.teacherGiven.map(tdSpanText).join(", ") + " near this time"
      : "gave nothing between " + tdClockOf(new Date(at.getTime() - TD_NEAR_HOURS * 3600000)) + " and " + tdClockOf(new Date(at.getTime() + TD_NEAR_HOURS * 3600000));
  }
}

/** The day around an asked class: given time (green), booked classes (light blue), the class asked (blue box), the part outside the given time (red). */
function tdTeacherDayHtml(r) {
  var x = TD_TEACHER_TIME[r.teacherTime];
  if (!x) {
    return "<span class='td-muted'>—</span>";
  }
  var at = tdAt(r.wanted), end = tdAt(r.classEnd);
  var from = at.getTime() - 4 * 3600000, to = at.getTime() + 3 * 3600000;
  var pos = function (d) { return Math.max(0, Math.min(100, (d.getTime() - from) / (to - from) * 100)); };
  var box = function (cls, a, b) { return "<i class='" + cls + "' style='left:" + pos(a) + "%;width:" + (pos(b) - pos(a)) + "%'></i>"; };
  var html = "<span class='td-tl'><i class='ax'></i>";
  (r.teacherGiven || []).forEach(function (sp) { html += box("gv", tdAt(sp[0]), tdAt(sp[1])); });
  (r.teacherBusy || []).forEach(function (sp) { html += box("bz", tdAt(sp[0]), tdAt(sp[1])); });
  html += box("ask", at, end);
  // the asked minutes no given span covers
  var cut = [[at, end]];
  (r.teacherGiven || []).forEach(function (sp) {
    var gs = tdAt(sp[0]), ge = tdAt(sp[1]), next = [];
    cut.forEach(function (c) {
      if (ge <= c[0] || gs >= c[1]) { next.push(c); return; }
      if (gs > c[0]) { next.push([c[0], gs]); }
      if (ge < c[1]) { next.push([ge, c[1]]); }
    });
    cut = next;
  });
  cut.forEach(function (c) { html += box("cut", c[0], c[1]); });
  for (var h = 0; h <= 7; h += 2) {
    var t = new Date(from + h * 3600000);
    html += "<span class='lb' style='left:" + (h / 7 * 100) + "%'>" + tdClockOf(t).replace(":00", "").replace(" ", "").toLowerCase() + "</span>";
  }
  html += "</span>";
  return "<div class='td-tday'>" + html + "<div><span class='td-ct " + x[0] + "'>" + x[1] + "</span><small>" + tdEsc(tdTeacherReason(r)) + "</small></div></div>";
}

/** An hour of the asked-time list: the given time that most often holds those requests, how often, and how the class fared. */
function tdUsuallyGivesHtml(x) {
  var n = Object.keys(x.tt).reduce(function (a, k) { return a + x.tt[k]; }, 0);
  if (!n) {
    return "<span class='td-muted'>—</span>";
  }
  var best = Object.keys(x.win).sort(function (a, b) { return x.win[b] - x.win[a]; })[0];
  var head = best ? "<b>" + best + "</b> on " + x.win[best] + " of " + n + " asked days" : "<b>Not given</b> on " + (x.tt.NOT_GIVEN || 0) + " of " + n + " asked days";
  var parts = [];
  if (x.tt.PART_GIVEN) { parts.push("class does not fully fit on " + x.tt.PART_GIVEN); }
  if (x.tt.BUSY) { parts.push("a class already holds it on " + x.tt.BUSY); }
  if (x.tt.FREE) { parts.push("free on " + x.tt.FREE); }
  if (best && x.tt.NOT_GIVEN) { parts.push("nothing given on " + x.tt.NOT_GIVEN); }
  return "<div class='td-ug'>" + head + "</div>" + (parts.length ? "<small>" + parts.join(" · ") + "</small>" : "");
}

/** A teacher's requests by the hour asked for (in the page's zone), busiest first, with the weekdays that asked most. */
function tdAskedTimesHtml(t, d) {
  TD.askCtx = { t: t, d: d };
  return "<h2 id='tdDrawerTitle'>Requests for " + tdEsc(t.name) + "</h2><div class='td-sub'>" + d.total + " requests · " + tdEsc($("#tdFrom").val()) + " to " + tdEsc($("#tdTo").val())
    + (d.rows.length < d.total ? " · counted from the first " + d.rows.length : "") + "</div>"
    + "<div class='td-subtabs'><button type='button' class='td-subtab on' data-rt='1' onclick='tdReqTab(1, " + t.teacherUserId + ")'>By asked time</button>"
    + "<button type='button' class='td-subtab' data-rt='2' onclick='tdReqTab(2, " + t.teacherUserId + ")'>Teacher's time</button></div><div class='td-rt-pane' data-rt='1'>"
    + tdAskedPaneHtml(t, d) + "</div><div class='td-rt-pane' data-rt='2' style='display:none'></div>";
}

/** Minutes to add to page-zone times to show them in the teacher's zone, or 0 while the page's zone is picked. */
function tdAskShift(d) {
  return TD.askZone === "teacher" && d.teacherOffset != null && d.viewOffset != null ? d.teacherOffset - d.viewOffset : 0;
}

/** A request's asked time in the picked zone. */
function tdAskAt(r, shift) {
  return new Date(tdAt(r.wanted).getTime() + shift * 60000);
}

/** The By asked time tab: the zone switch, then the teacher's requests by the hour asked for, in the picked zone. */
function tdAskedPaneHtml(t, d) {
  var shift = tdAskShift(d);
  var zoneCtl = d.teacherZone && d.teacherOffset !== d.viewOffset
    ? "<div class='td-rt-bar'><span class='td-muted'>Show times in</span>" + tdSegHtml([[null, tdTzName()], ["teacher", "Teacher's time · " + d.teacherZone]], TD.askZone || null, "tdAskZone") + "</div>" : "";
  var by = {};
  d.rows.forEach(function (r) {
    var at = tdAskAt(r, shift), h = at.getHours();
    var x = by[h] || (by[h] = { hour: h, all: 0, none: 0, near: 0, booked: 0, days: {}, tt: {}, win: {} });
    x.all++;
    if (r.teacherTime) {
      x.tt[r.teacherTime] = (x.tt[r.teacherTime] || 0) + 1;
      var w = tdGivenAround(r, shift);
      if (w) { x.win[w] = (x.win[w] || 0) + 1; }
    }
    if (r.result === "NONE") { x.none++; } else if (r.result === "NEAREST" && !r.booked) { x.near++; }
    if (r.booked) { x.booked++; }
    var wd = TD_WEEK[(at.getDay() + 6) % 7];
    x.days[wd] = (x.days[wd] || 0) + 1;
  });
  var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.all - a.all || a.hour - b.hour; });
  var max = list.length ? list[0].all : 1;
  var id = t.teacherUserId;
  var cell = function (n, hour, what, cls) {
    return "<td class='n'>" + (n ? tdLink(n, (cls ? 'class="' + cls + '" ' : "") + 'onclick="tdAskedOpen(' + id + ", " + hour + ", '" + what + "')\"") : "<span class='muted'>0</span>") + "</td>";
  };
  var rows = list.map(function (x) {
    var days = Object.keys(x.days).sort(function (a, b) { return x.days[b] - x.days[a]; }).slice(0, 3).map(function (k) { return k + " " + x.days[k]; }).join(" · ");
    return "<tr><th style='white-space:nowrap'>" + tdHour(x.hour) + "<span class='td-ns-track td-at-bar'><i class='no' style='width:" + (x.none / max * 100) + "%'></i><i class='near' style='width:" + (x.near / max * 100)
      + "%'></i><i class='ok' style='width:" + ((x.all - x.none - x.near) / max * 100) + "%'></i></span></th>"
      + cell(x.all, x.hour, "all") + cell(x.none, x.hour, "none", "td-notbooked") + cell(x.near, x.hour, "near") + cell(x.booked, x.hour, "booked", "td-isbooked")
      + "<td>" + tdUsuallyGivesHtml(x) + "</td>"
      + "<td class='td-muted' style='white-space:nowrap'>" + days + "</td></tr>";
  }).join("");
  return zoneCtl + "<div class='td-slegend'><span><i class='td-sd' style='background:#e5484d'></i>Got no slot</span><span><i class='td-sd' style='background:#f5a524'></i>Nearby time offered, not booked</span>"
    + "<span><i class='td-sd' style='background:#86c79b'></i>Got the time or booked</span></div>"
    + (rows ? "<div class='td-scroll'><table><thead><tr><th>Asked time <small class='td-muted' style='display:block;font-weight:400'>" + tdEsc(shift ? d.teacherZone : tdTzName()) + "</small></th><th class='n'>Requests</th><th class='n'>Got no slot</th><th class='n'>Nearby, not booked</th>"
      + "<th class='n'>Booked</th><th>Teacher usually gives</th><th>Busiest days</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
      + "<p class='td-sub'>Click a number to see those requests date by date, each drawn against the time the teacher gave that day.</p>"
      : "<p class='muted'>No requests for this teacher in these dates.</p>");
}

/** The teacher's own Time Availability, as their page shows it: top numbers, weekly slots, date-specific hours, and the hours students asked for. */
function tdTeacherTimeHtml(t, d, zoneKey, noSwitch) {
  var side = d[zoneKey];
  var h = function (m) { return m % 60 ? Math.floor(m / 60) + "h " + (m % 60) + "m" : m / 60 + "h"; };
  var clock = function (x) { var p = x.split(":"); return tdClockMin(+p[0] * 60 + +p[1]); };
  var slotText = function (sp) { return clock(sp[0]) + " – " + clock(sp[1]); };
  var askedOn = function (wd) { return (side.asked && side.asked[wd]) || {}; };
  var hits = function (sp, wd) { // a slot students asked for: any asked hour inside it
    var a = askedOn(wd), s0 = +sp[0].split(":")[0], e0 = +sp[1].split(":")[0] + (+sp[1].split(":")[1] ? 1 : 0);
    if (e0 <= s0) { e0 += 24; }
    for (var x = s0; x < e0; x++) { if (a[x % 24]) { return true; } }
    return false;
  };
  var strip = function (slots, wd) {
    var a = askedOn(wd), g = {};
    (slots || []).forEach(function (sp) {
      var s0 = +sp[0].split(":")[0] * 60 + +sp[0].split(":")[1], e0 = +sp[1].split(":")[0] * 60 + +sp[1].split(":")[1];
      if (e0 <= s0) { e0 += 1440; }
      for (var m = s0; m < e0; m += 60) { g[Math.floor(m / 60) % 24] = 1; }
    });
    var out = "";
    for (var x = 0; x < 24; x++) {
      out += "<i class='" + (g[x] && a[x] ? "gd" : g[x] ? "g" : a[x] ? "d" : "") + "' title='" + clock(x + ":00") + (a[x] ? " · " + a[x] + " asked" : "") + "'></i>";
    }
    return "<span class='td-hs'>" + out + "</span>";
  };
  var week = [7, 1, 2, 3, 4, 5, 6].map(function (wd) { // Sunday first, as on the teacher's page
    var slots = side.weekly[wd] || [];
    return "<tr><th>" + TD_WEEK[wd - 1] + "</th><td>" + (slots.length ? slots.map(function (sp) { return "<span class='td-slot" + (hits(sp, wd) ? " hit" : "") + "'>" + slotText(sp) + "</span>"; }).join("")
      : "<span class='td-muted'>Unavailable</span>") + strip(slots, wd) + "</td><td class='n'>" + h(side.weeklyMinutes[wd] || 0) + "</td></tr>";
  }).join("");
  var dates = side.dates.map(function (x) {
    var dd = new Date(x.date + "T00:00:00");
    return "<tr><th>" + dd.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + "<small>" + TD_WEEK[(dd.getDay() + 6) % 7] + "</small></th><td>"
      + (x.slots.length ? x.slots.map(function (sp) { return "<span class='td-slot'>" + slotText(sp) + "</span>"; }).join("") : "<span class='td-muted'>Unavailable</span>")
      + "</td><td class='n'>" + h(x.minutes) + "</td></tr>";
  }).join("");
  var kpi = function (v, label, cls) { return "<div class='td-ct-tile" + (cls ? " " + cls : "") + "'><b>" + v + "</b><span>" + label + "</span></div>"; };
  var zoneBtn = function (k, label) { return "<button type='button' class='" + (zoneKey === k ? "on" : "") + "' onclick='tdTeacherTimeZone(\"" + k + "\")'>" + label + "</button>"; };
  return "<div class='td-ct-tiles five'>"
    + kpi(t.contractTotalHours == null ? "—" : tdNum(t.contractTotalHours) + "h", "Contract" + (t.contractHours == null ? "" : " · " + tdNum(t.contractHours) + " live class + " + tdNum(t.contractAdminHours) + " admin"))
    + kpi(tdH((t.givenSelfHours || 0) + (t.addedHours || 0)), "Availability in these dates", "rt-blue")
    + kpi(tdH((t.bookedTotalHours || 0) + (t.batchHours || 0)), "Booked · 1:1 " + tdH(t.oneToOneHours) + " · batch " + tdH(t.batchHours), "rt-red")
    + kpi(tdH(t.freeHours), "Remaining (free)", "rt-green") + kpi(tdH(t.acceptedHours), "Accepted working hours") + "</div>"
    + "<div class='td-rt-bar'><div class='td-slegend'><span><i class='td-sd' style='background:#86c79b'></i>Given</span><span><i class='td-sd' style='background:#e5484d'></i>Hours students asked for</span>"
    + "<span><i class='td-sd' style='background:#fef3c7;outline:1px solid #f59e0b'></i>Given slot students asked for</span></div>"
    + (noSwitch ? "" : "<span class='td-seg2'>" + zoneBtn("view", tdEsc(d.viewZone)) + zoneBtn("teacher", "Teacher's time · " + tdEsc(d.zone)) + "</span>") + "</div>"
    + "<div class='td-rt-two'><div class='td-rt-card'><h3>Weekly availability</h3><table><thead><tr><th>Weekday</th><th>Live class slots</th><th class='n'>Total</th></tr></thead><tbody>" + week + "</tbody></table></div>"
    + "<div class='td-rt-card'><h3>Date-specific hours</h3>" + (dates ? "<table><thead><tr><th>Date</th><th>Live class slots</th><th class='n'>Total</th></tr></thead><tbody>" + dates + "</tbody></table>"
      : "<p class='td-muted' style='padding:0 14px'>None in these dates.</p>") + "<p class='td-sub' style='padding:0 14px'>A date-specific row replaces the weekly hours on that date, as on the Time Availability page.</p></div></div>";
}

var TD_SERIES_DOT = { HELD: ["held", "Held"], STUDENT: ["st", "Missed by student / no show"], TEACHER: ["te", "Missed by teacher"], NONE: ["no", "No record: not marked, student did not join"],
  CANCELLED: ["cx", "Cancelled / rescheduled"], UPCOMING: ["up", "Coming up"] };

/** Each recurring series of one teacher: its weekly time, one square per class, held count, and whether the student still comes. */
function tdSeriesHtml(t, d) {
  var hhmm = function (x) { var p = x.split(":"); return tdClockMin(+p[0] * 60 + +p[1]); };
  var weekly = function (list) {
    var byTime = {};
    list.forEach(function (k) { var p = k.split("|"); (byTime[p[1]] = byTime[p[1]] || []).push(TD_WEEK[+p[0] - 1]); });
    return Object.keys(byTime).map(function (tm) { return byTime[tm].join(", ") + " " + hhmm(tm); }).join("<br>");
  };
  var rows = d.series.map(function (s) {
    var dots = s.classes.map(function (c) {
      var x = TD_SERIES_DOT[c.status] || ["no", c.status];
      return "<i class='td-sd " + x[0] + "' title='" + tdEsc(tdTime(c.start)) + ": " + x[1] + "'></i>";
    }).join("");
    var flag = s.notAttending ? "<span class='td-sflag bad'>Not attending · " + s.missedInARow + " missed in a row</span>"
      : s.past ? "<span class='td-sflag ok'>Attending</span>" : "<span class='td-muted'>No class yet</span>";
    return "<tr" + (s.notAttending ? " class='td-srow-bad'" : "") + "><td>" + tdEsc(s.student || "—") + "<small>" + tdEsc(s.grade || "") + "</small></td><td>" + tdEsc(s.course || "—")
      + "</td><td style='white-space:nowrap'>" + weekly(s.weekly) + "</td><td><span class='td-sdots'>" + dots + "</span></td><td class='n'><b" + (s.notAttending ? " class='td-out'" : "") + ">"
      + s.held + " of " + s.past + "</b></td><td>" + (s.lastHeld ? tdDay(s.lastHeld) : "<span class='td-muted'>—</span>") + "</td><td>" + flag + "</td></tr>";
  }).join("");
  var legend = Object.keys(TD_SERIES_DOT).map(function (k) { return "<span><i class='td-sd " + TD_SERIES_DOT[k][0] + "'></i>" + TD_SERIES_DOT[k][1] + "</span>"; }).join("");
  return "<h2 id='tdDrawerTitle'>Recurring classes: are students attending?</h2><div class='td-sub'>" + tdEsc(t.name) + " · " + tdEsc($("#tdFrom").val()) + " to " + tdEsc($("#tdTo").val())
    + " · times in " + tdEsc(tdTzName()) + "</div>"
    + "<div class='td-ct-tiles'><div class='td-ct-tile'><b>" + d.seriesCount + "</b><span>Recurring series</span></div>"
    + "<div class='td-ct-tile'><b>" + d.held + " of " + d.past + "</b><span>Past classes held · " + tdH(d.heldHours) + " of " + tdH(d.pastHours) + "</span></div>"
    + "<div class='td-ct-tile" + (d.notAttending ? " bad" : "") + "'><b>" + d.notAttending + "</b><span>Series not attending: " + d.notAttendingRun + "+ missed in a row</span></div>"
    + "<div class='td-ct-tile'><b>" + tdH(d.notAttendingWeekHours) + " a week</b><span>Slot time those series keep booked</span></div></div>"
    + "<div class='td-slegend'>" + legend + "</div>"
    + (rows ? "<div class='td-scroll'><table><thead><tr><th>Student</th><th>Course</th><th>Weekly time</th><th>Classes in these dates</th><th class='n'>Held</th><th>Last attended</th><th></th></tr></thead><tbody>"
      + rows + "</tbody></table></div><p class='td-sub'>Held = the class was marked Completed, or the student joined the class link. Red rows keep a slot booked that the student is not using.</p>"
      : "<p class='muted'>No recurring classes for these dates.</p>");
}

var TD_KIND = { ONE_TO_ONE: "One-to-one", BATCH: "Batch", OTHER: "Other meeting", ACTIVITY: "Activity" };
// the filter boxes of a class popup
var TD_CLASS_PICK = {
  all: function () { return true; },
  recurring: function (r) { return !!r.recurring; },
  single: function (r) { return !r.recurring && (r.kind === "ONE_TO_ONE" || r.kind === "OTHER"); },
  student: function (r) { return r.createdByType === "STUDENT"; }
};

/** Recurring (part of a series) or a single class, with its kind under it. */
function tdSeriesTypeHtml(r) {
  var kind = tdEsc(TD_KIND[r.kind] || r.kind);
  if (r.recurring) {
    return "<span class='td-ct rec'>🔁 Recurring</span><small>" + kind + " · part of a series</small>";
  }
  return r.kind === "ONE_TO_ONE" || r.kind === "OTHER" ? "<span class='td-ct one'>Single class</span><small>" + kind + "</small>" : kind;
}

// a recurring class: [chip class, mark, label]
var TD_ATTEND = { HELD: ["at-held", "✓", "Held"], STUDENT: ["at-st", "✕", "Missed by student"], TEACHER: ["at-te", "!", "Missed by teacher"], NONE: ["at-no", "?", "No record"],
  CANCELLED: ["at-cx", "–", "Cancelled"], UPCOMING: ["at-up", "", "Coming up"] };

/** Whether a recurring class happened, with the reason under it; other classes show a dash. */
function tdAttendHtml(r) {
  var x = r.attend && TD_ATTEND[r.attend];
  if (!x) {
    return "<span class='td-muted'>—</span>";
  }
  return "<span class='td-ct " + x[0] + "'>" + (x[1] ? x[1] + " " : "") + x[2] + "</span>" + (r.attendWhy ? "<small>" + tdEsc(r.attendWhy) + "</small>" : "");
}

/** Who booked the class: the student themself, staff, or the teacher. */
function tdBookedByHtml(r) {
  var who = tdEsc(r.createdBy || "");
  switch (r.createdByType) {
  case "STUDENT": return "<span class='td-ct stu'>Student</span><small>booked it themself</small>";
  case "STAFF": return "<span class='td-ct stf'>Staff</span><small>" + who + "</small>";
  case "TEACHER": return "<span class='td-ct stf'>Teacher</span><small>" + who + "</small>";
  case "SELF": return "<span class='td-ct self'>Teacher</span><small>the teacher themself</small>";
  default: return r.kind === "BATCH" ? "<span class='td-muted'>Batch class</span>" : "<span class='td-muted'>—</span>";
  }
}

/** A class popup's filter box: redraws the same rows with only that kind of class. */
function tdPartPick(key) {
  var c = TD.partCtx;
  if (c) {
    TD.partFilter = { part: c.d.part, key: key };
    tdOpen(tdPartHtml(c.t, c.title, c.d));
  }
}
var TD_WHERE = { INSIDE: "Inside", OUTSIDE: "▲ Outside", PARTLY_OUTSIDE: "▲ Partly outside" };

function tdPartHtml(t, title, d) {
  var head = "<h2 id='tdDrawerTitle'>" + tdEsc(title) + "</h2><div class='td-sub'>" + tdEsc(t.name) + " · " + tdEsc($("#tdFrom").val()) + " to " + tdEsc($("#tdTo").val()) + "</div>";
  if (d.part === "taught") {
    return head + tdTaughtHtml(t, title, d);
  }
  if (d.part === "hours") {
    var list = tdDayGroups(d.classes, "joinTime", "class", "<tr><th>Joined (" + tdTzName() + ")</th><th>Student</th><th>Course</th><th class='n'>Recorded</th><th class='n'>Accepted</th><th>Status</th></tr>", function (c) {
      var st = c.status === "ACCEPTED" ? "✓ Accepted" : c.status === "DEDUCTED" ? "▲ " + (c.recordedMinutes - c.acceptedMinutes) + "m deducted" : "○ In review";
      return "<tr><td>" + tdTime(c.joinTime).split(" · ")[1] + "</td><td>" + tdEsc(c.student || "—") + "<small>" + tdEsc(c.grade) + "</small></td><td>" + tdEsc(c.course)
        + "<small>" + tdEsc(TD_KIND[c.type] || c.type) + "</small></td><td class='n'>" + c.recordedMinutes + "m</td><td class='n'>" + c.acceptedMinutes + "m</td><td>" + st + "</td></tr>";
    });
    return head + "<div class='td-mini'><div><b>" + tdH(d.recordedHours) + "</b><span class='td-lbl'>Recorded</span></div><div><b>" + tdH(d.acceptedHours)
      + "</b><span class='td-lbl'>Accepted</span></div><div><b>" + tdH(d.inReviewHours) + "</b><span class='td-lbl'>In review</span></div><div><b>" + tdH(d.deductedHours)
      + "</b><span class='td-lbl'>Deducted</span></div></div><h3>Classes (" + d.classes.length + ")</h3>"
      + (list || '<p class="muted">No classes recorded for these dates.</p>');
  }
  var classes = ["inside", "outside", "booked", "oneToOne", "recurring", "batch", "other"].indexOf(d.part) >= 0;
  var tiles = "";
  var rows = d.rows;
  if (classes) {
    TD.partCtx = { t: t, title: title, d: d };
    var pick = TD.partFilter && TD.partFilter.part === d.part ? TD.partFilter.key : "all";
    var tile = function (key, label) {
      var list = d.rows.filter(TD_CLASS_PICK[key]), mins = list.reduce(function (a, r) { return a + (r.minutes || 0); }, 0);
      return '<button type="button" class="td-ct-tile' + (pick === key ? " on" : "") + '"' + (list.length ? ' onclick="tdPartPick(\'' + key + '\')"' : " disabled")
        + "><b>" + list.length + "</b><span>" + label + " · " + tdMin(mins) + "</span></button>";
    };
    var past = d.rows.filter(function (r) { return r.attend && r.attend !== "UPCOMING" && r.attend !== "CANCELLED"; });
    var held = past.filter(function (r) { return r.attend === "HELD"; });
    var sumMin = function (list) { return list.reduce(function (a, r) { return a + (r.minutes || 0); }, 0); };
    var heldTile = past.length ? "<div class='td-ct-tile td-ct-held'><b>" + held.length + " of " + past.length + "</b><span>Past recurring classes held · " + tdMin(sumMin(held)) + " of " + tdMin(sumMin(past)) + "</span></div>" : "";
    tiles = "<div class='td-ct-tiles" + (heldTile ? " five" : "") + "'>" + tile("all", "All classes") + tile("recurring", "🔁 Recurring") + tile("single", "Single class") + tile("student", "Booked by student") + heldTile + "</div>";
    rows = d.rows.filter(TD_CLASS_PICK[pick]);
  }
  var byDay = {}, days = [];
  rows.forEach(function (r) {
    var k = r.start.slice(0, 10);
    if (!byDay[k]) {
      byDay[k] = [];
      days.push(k);
    }
    byDay[k].push(r);
  });
  var rowHtml = function (r) {
    var when = tdTime(r.start).split(" · ")[1] + " – " + tdTime(r.end).split(" · ")[1];
    if (!classes) {
      return "<tr><td>" + when + "</td><td class='n'>" + tdMin(r.minutes) + "</td><td>" + tdEsc(r.source) + "</td></tr>";
    }
    return "<tr><td>" + when + "</td><td>" + tdEsc(r.student || TD_KIND[r.kind] || "—") + "<small>" + tdEsc([r.grade, r.course].filter(Boolean).join(" · ")) + "</small></td>"
      + "<td>" + tdSeriesTypeHtml(r) + "</td><td>" + tdAttendHtml(r) + "</td><td>" + tdBookedByHtml(r) + "</td><td class='n'>" + r.minutes + "m</td><td>" + (r.where === "INSIDE" ? "Inside" : '<span class="td-out">' + tdEsc(TD_WHERE[r.where] || r.where) + "</span>")
      + (r.addedBy === "SYSTEM" ? "<small>System added the time</small>" : "") + "</td></tr>";
  };
  var headRow = classes ? "<tr><th>Time (" + tdTzName() + ")</th><th>Student</th><th>Class type</th><th>Did it happen?</th><th>Booked by</th><th class='n'>Length</th><th>Where it sits</th></tr>"
    : "<tr><th>Time (" + tdTzName() + ")</th><th class='n'>Length</th><th>Added by / kind</th></tr>";
  // Same collapsible day groups as the teacher's "Classes day by day".
  var groups = days.map(function (k) {
    var list = byDay[k], mins = list.reduce(function (a, r) { return a + (r.minutes || 0); }, 0);
    var rec = classes ? list.filter(TD_CLASS_PICK.recurring).length : 0, single = classes ? list.filter(TD_CLASS_PICK.single).length : 0;
    var mix = classes && (rec || single) ? " <span class='td-ct-mix'>" + (rec ? "<span class='td-ct rec mini'>🔁 " + rec + " recurring</span>" : "")
      + (single ? "<span class='td-ct one mini'>" + single + " single</span>" : "") + "</span>" : "";
    var att = {};
    list.forEach(function (r) { if (r.attend) { att[r.attend] = (att[r.attend] || 0) + 1; } });
    mix += Object.keys(att).length ? " <span class='td-ct-mix'>" + Object.keys(TD_ATTEND).filter(function (a) { return att[a]; }).map(function (a) {
      return "<span class='td-ct " + TD_ATTEND[a][0] + " mini'>" + TD_ATTEND[a][1] + " " + att[a] + " " + TD_ATTEND[a][2].toLowerCase() + "</span>";
    }).join("") + "</span>" : "";
    return tdDayGroup(k, list.length + (classes ? " class" + (list.length === 1 ? "" : "es") : " slot" + (list.length === 1 ? "" : "s")) + " · " + tdMin(mins) + mix, headRow, list.map(rowHtml).join(""));
  }).join("");
  return head + "<p class='td-sub'>" + d.count + " row" + (d.count === 1 ? "" : "s") + " · " + tdH(d.hours) + " in all · " + days.length + " day" + (days.length === 1 ? "" : "s")
    + (classes ? " · click a box to show only those classes" : "") + "</p>" + tiles
    + (groups || '<p class="muted">Nothing for these dates.</p>');
}

var TD_TAUGHT_WHERE = { OUTSIDE: "▲ Outside", PARTLY_OUTSIDE: "▲ Partly outside", INSIDE: "Inside", IN_REVIEW: "○ Waiting for review" };
var TD_TAUGHT_TITLE = "Classes taught and where they sit";
var TD_TAUGHT_PICK = {
  taught: [function (r) { return r.where !== "IN_REVIEW"; }, "Taught (published)"],
  inside: [function (r) { return r.where !== "IN_REVIEW" && !r.outsideMinutes; }, "Inside given time"],
  outside: [function (r) { return r.where !== "IN_REVIEW" && r.outsideMinutes > 0; }, "Outside given time"],
  waiting: [function (r) { return r.where === "IN_REVIEW"; }, "Waiting for review"]
};

/** One teacher's class time as salary counts it; each box shows its own classes, day by day. */
function tdTaughtHtml(t, title, d) {
  TD.partCtx = { t: t, title: title, d: d };
  var pick = TD.partFilter && TD.partFilter.part === "taught" && TD_TAUGHT_PICK[TD.partFilter.key] ? TD.partFilter.key : "outside";
  var tile = function (key, hours) {
    var n = d.rows.filter(TD_TAUGHT_PICK[key][0]).length;
    return '<button type="button" class="td-ct-tile' + (pick === key ? " on" : "") + '"' + (n ? ' onclick="tdPartPick(\'' + key + '\')"' : " disabled")
      + "><b" + (key === "outside" && n ? " class='td-out'" : "") + ">" + tdH(hours) + "</b><span>" + TD_TAUGHT_PICK[key][1] + " · " + n + " class" + (n === 1 ? "" : "es") + "</span></button>";
  };
  var c = t.contractHours;
  var contract = c == null ? "No live-class contract for these dates, so nothing is above contract."
    : "Live-class contract for these dates " + tdH(c) + " − taught (published) " + tdH(d.taughtHours) + " = "
      + (d.taughtHours > c ? "<b class='td-cu-above'>" + tdH(d.taughtHours - c) + " above contract</b>" : tdH(c - d.taughtHours) + " still inside contract (0h above)")
      + ". Waiting-for-review time counts once it is published.";
  var rows = d.rows.filter(TD_TAUGHT_PICK[pick][0]);
  var list = tdDayGroups(rows, "start", "class", "<tr><th>Time (" + tdTzName() + ")</th><th>Student / batch</th><th>Course</th><th class='n'>Length</th><th class='n'>Outside</th><th>Where it sits</th></tr>", function (r) {
    var out = r.outsideMinutes > 0;
    return "<tr><td>" + tdTime(r.start).split(" · ")[1] + " – " + tdTime(r.end).split(" · ")[1] + "</td><td>" + tdEsc(r.student || TD_KIND[r.type] || "—") + "<small>" + tdEsc(r.grade || "") + "</small></td><td>"
      + tdEsc(r.course || "—") + "<small>" + tdEsc(TD_KIND[r.type] || r.type) + "</small></td><td class='n'>" + r.minutes + "m</td><td class='n'>" + (out ? "<b class='td-out'>" + r.outsideMinutes + "m</b>" : "—") + "</td><td>"
      + (out ? '<span class="td-out">' + tdEsc(TD_TAUGHT_WHERE[r.where] || r.where) + "</span>" : tdEsc(TD_TAUGHT_WHERE[r.where] || r.where))
      + (out ? (r.addedBy === "SYSTEM" ? "<small>Slot added by the system on booking</small>" : "<small>No slot given</small>") : "") + "</td></tr>";
  });
  return "<div class='td-ct-tiles'>" + tile("taught", d.taughtHours) + tile("inside", d.insideHours) + tile("outside", d.outsideHours) + tile("waiting", d.waitingHours) + "</div>"
    + "<p class='td-sub' style='margin-top:6px'>" + contract + "</p>"
    + "<p class='td-sub'>Given time = the teacher's own and admin-entered slots; a slot the system added on booking is not given time. "
    + "Up to " + TD_TAUGHT_GRACE + " minutes early or late counts as inside. Times are in " + tdTzName() + ". Click a box to see its classes.</p><h3>" + TD_TAUGHT_PICK[pick][1] + " (" + rows.length + ")</h3>"
    + (list || '<p class="muted">No classes here for these dates.</p>');
}

function tdPeaks(list) {
  if (!list || !list.length) {
    return '<span class="muted">—</span>';
  }
  return list.map(function (p) { return TD_DAYS[p.weekday] + " " + tdHour(p.hour) + " (" + p.count + ")"; }).join("<br>");
}

function tdCoursesHtml(t, d) {
  var rows = d.courses.map(function (c) {
    var req = c.requests ? tdLink(c.requests, 'onclick="tdRequests(null, null, null, null, \'' + tdEsc(c.course).replace(/'/g, "&#39;") + ' · requests\', null, null, ' + c.subjectId + ')"') : '<span class="muted">0</span>';
    return "<tr><th>" + tdEsc(c.course) + "<small>" + tdEsc(c.grades || "") + "</small></th><td class='n'>" + req + "</td><td class='n'>" + (c.noSlot || 0)
      + "</td><td>" + tdPeaks(c.askedPeaks) + "</td><td class='n'>" + c.booked + "</td><td>" + tdPeaks(c.bookedPeaks) + "</td></tr>";
  }).join("");
  return "<h2 id='tdDrawerTitle'>" + tdEsc(t.name) + ": courses</h2><div class='td-sub'>" + tdEsc($("#tdFrom").val()) + " to " + tdEsc($("#tdTo").val())
    + ". Requests = every student request for the course in these dates, any teacher (recorded from 25 Nov 2026). Booked = this teacher's classes of the course. Times are in " + tdTzName() + ".</div>"
    + "<table><thead><tr><th>Course</th><th class='n'>Requests</th><th class='n'>No slot</th><th>When students asked</th><th class='n'>Booked with this teacher</th><th>When booked</th></tr></thead><tbody>"
    + (rows || '<tr><td colspan="6" class="muted">No active courses.</td></tr>') + "</tbody></table>";
}

/**
 * The asked-for time of a request. From a student-local hour slot the student's own time leads, so it matches the slot;
 * elsewhere the time in the page's zone leads.
 */
function tdWantedCell(r, localFirst, timeOnly) {
  var main = function (iso) { return timeOnly ? tdTime(iso).split(" · ")[1] : tdTime(iso); };
  if (localFirst && r.wantedLocal) {
    return "<b>" + main(r.wantedLocal) + "</b> <span class='td-muted'>(" + tdEsc(r.studentOffset) + ")</span><small>In " + tdEsc(tdTzName()) + ": " + tdTime(r.wanted) + "</small>";
  }
  return main(r.wanted) + (r.wantedLocal ? "<small>Student local: " + tdTime(r.wantedLocal) + " (" + tdEsc(r.studentOffset) + ")</small>" : "");
}

function tdWantedHead(localFirst) {
  return localFirst ? "Student local time" : "Wanted (" + tdTzName() + ")";
}

function tdRequestsHtml(title, d, localFirst) {
  var hasTT = d.rows.some(function (r) { return r.teacherTime; });
  var byDay = {}, days = [];
  d.rows.forEach(function (r, i) {
    var k = String(localFirst && r.wantedLocal ? r.wantedLocal : r.wanted).slice(0, 10);
    if (!byDay[k]) {
      byDay[k] = [];
      days.push(k);
    }
    byDay[k].push([r, i]);
  });
  var row = function (p) {
    var r = p[0], i = p[1];
    return "<tr><td class='n td-muted'>" + (i + 1) + "</td><td>" + tdWantedCell(r, localFirst, true) + "</td><td>" + tdEsc(r.student)
      + "<small>" + tdEsc(r.grade) + "</small></td><td>" + tdEsc(r.course) + "</td><td>" + tdEsc(TD_RESULT[r.result] || r.result)
      + (r.booked ? "<small class='td-isbooked'>" + (r.bookedAt && r.bookedAt !== r.wanted ? "Booked " + tdTime(r.bookedAt) : "Booked this time") + "</small>" : "<small class='td-notbooked'>Not booked</small>")
      + "</td>" + (hasTT ? "<td>" + tdTeacherDayHtml(r) + "</td>" : "") + "<td>" + tdEsc(r.teacher || "—") + tdLocalContent(r.teacherLocal) + "</td></tr>";
  };
  var headRow = "<tr><th class='n'>Sr. No</th><th>" + tdWantedHead(localFirst) + "</th><th>Student</th><th>Course</th><th>Result</th>" + (hasTT ? "<th>Teacher's time that day <small class='td-tl-key'><i class='gv'></i>given <i class='bz'></i>booked <i class='ask'></i>class asked <i class='cut'></i>outside given</small></th>" : "")
    + "<th>Teacher</th></tr>";
  var groups = days.map(function (k) {
    var list = byDay[k], booked = list.filter(function (p) { return p[0].booked; }).length;
    return tdDayGroup(k, list.length + " request" + (list.length === 1 ? "" : "s") + " · <span class='td-isbooked'>" + booked + " booked</span> · <span class='td-notbooked'>"
      + (list.length - booked) + " not booked</span>", headRow, list.map(row).join(""));
  }).join("");
  return "<h2 id='tdDrawerTitle'>" + tdEsc(title) + "</h2><p class='td-sub'>" + d.total + " request" + (d.total === 1 ? "" : "s") + (d.shown < d.total ? ", first " + d.shown + " shown" : "")
    + " · " + days.length + " day" + (days.length === 1 ? "" : "s") + ' · <button type="button" class="td-link" onclick="tdExportRequests()">Export CSV</button></p>'
    + (groups || '<p class="muted">No requests.</p>');
}

function tdLedgerHtml(l) {
  function row(label, minutes, cls) {
    return "<tr class='" + (cls || "") + "'><th>" + label + "</th><td class='n'>" + tdMin(minutes) + "</td></tr>";
  }
  return "<table><tbody>"
    + row("Given by teacher", l.givenSelf) + row("+ Added by admin", l.givenAdmin) + row("Given in all", l.givenSelf + l.givenAdmin, "td-tot")
    + row("− Batch classes", l.batch) + row("− Buffer after batch", l.batchBuffer) + row("− Pieces shorter than a class", l.shortGaps)
    + row("Usable for one-to-one classes", l.usable, "td-tot") + row("Booked inside (" + l.classCount + " classes in all)", l.bookedInUsable)
    + row("Buffer after classes", l.classBuffer) + row("Leakage: free pieces too short for a class", l.leakage) + row("Free, a class still fits", l.freeBookable, "td-tot")
    + "<tr><th>Booked outside own time (" + l.outsideCount + " classes)</th><td class='n td-out'>" + tdMin(l.bookedOutside) + "</td></tr></tbody></table>";
}

var TD_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
var TD_WEEK_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
var TD_PLAN_TAG = { ADD: ["+ Add", "td-c-ok"], REDUCE: ["− Reduce", "td-c-full"], MOVE: ["↔ Move", "td-c-ok"], KEEP: ["Keep", "td-c-none"], OFF: ["Off", "td-c-none"] };

function tdClock(h) {
  return tdClockMin(h * 60);
}

/** Minute ranges of a day ([startMinute, endMinute]) as text. */
function tdRanges(list) {
  return list && list.length ? list.map(function (r) { return "<span style='white-space:nowrap'>" + tdClockMin(r[0]) + " – " + tdClockMin(r[1]) + "</span>"; }).join("<br>") : "Off";
}

/** "+1.5 h" / "−2 h" from minutes. */
function tdPlanChange(min) {
  return (min > 0 ? "+" : min < 0 ? "−" : "") + tdNum(Math.abs(min) / 60) + " h";
}

/** The Weekly plan tab: needed a week, booked a week in the selected dates, classes by day and hour, suggested availability. */
function tdPlanHtml(t, p) {
  TD.planCtx = { t: t, p: p };
  // section 3 follows its band and student-side buttons; the rest of the plan always counts every class
  var C = (p.classesBy && p.classesBy[(TD.planBand || "All") + "|" + (TD.planSide || "all")]) || p.classes;
  var weekSum = function (g) { return g.reduce(function (a, r) { return a + r.reduce(function (x, y) { return x + y; }, 0); }, 0); };
  var planCtl = p.classesBy ? '<div class="td-heat-ctl">'
    + tdSegHtml([[null, "All"]].concat(TD_PEAK_BANDS.map(function (b) { return [b, b, weekSum(p.classesBy[b + "|" + (TD.planSide || "all")]) + " classes"]; })), TD.planBand || null, "tdPlanBand")
    + tdSegHtml([[null, "All"], ["plus", "Plus (UTC+)", "Students in Europe, Africa, Asia and Oceania"], ["minus", "Minus (UTC−)", "Students in the Americas and the Atlantic"]], TD.planSide || null, "tdPlanSide")
    + "</div>" : "";
  var need = p.neededWeek;
  var pct = p.filledPct;
  var step = function (n, title) { return '<div class="td-pl-step"><span class="td-pl-num">' + n + "</span><h3>" + title + "</h3></div>"; };
  // steps 1 and 2 side by side, then the comparison, all in one card
  var top = '<div class="td-pl-card td-pl-sum"><div class="td-pl-two"><div>' + step(1, "Hours needed each week")
    + (need == null ? '<div class="td-pl-big td-muted">—</div><div class="td-sub">No current contract.</div>'
      : '<div class="td-pl-big">' + tdNum(need) + " <small>hours a week</small></div><div class='td-sub'>From the contract: " + tdNum(p.contractHours) + " hours ÷ 4.33 weeks</div>")
    + "</div><div>" + step(2, "Hours booked each week")
    + '<div class="td-pl-big">' + tdNum(p.bookedWeek) + " <small>hours a week</small></div><div class='td-sub'>" + tdEsc(p.dates) + ": " + tdNum(p.bookedHours) + " hours in " + p.bookedClasses + " classes</div></div></div>";
  if (need != null && need > 0) {
    var short = Math.round((need - p.bookedWeek) * 10) / 10;
    top += '<div class="td-pl-bars"><div class="td-pl-cmp"><span>Needed</span><span class="td-pl-track"><i class="need" style="width:100%"></i></span><b>' + tdNum(need) + " h</b></div>"
      + '<div class="td-pl-cmp"><span>Booked</span><span class="td-pl-track"><i class="used" style="width:' + Math.min(100, pct) + '%"></i></span><b>' + tdNum(p.bookedWeek) + " h</b></div></div>"
      + '<div class="td-pl-verdict' + (short > 0 ? "" : " ok") + '"><b>' + pct + "% of the contract is being filled.</b> "
      + (short > 0 ? "Short by " + tdNum(short) + " hours a week." : "The contract is met.") + "</div>";
  }
  top += "</div>";
  var compare = "";
  // classes by weekday and hour, every hour of the day (0–23), in the teacher's zone or moved to the viewer's
  var shift = tdPlanShift(p), G = tdPlanGrid(C, p.offered, shift), O = G.offered;
  C = G.classes;
  var cols = [];
  var max = 0;
  for (var h = 0; h < 24; h++) {
    cols.push(h);
    for (var d = 0; d < 7; d++) {
      max = Math.max(max, C[d][h]);
    }
  }
  var colLabel = function (x) { return G.mm ? x + ":" + String(G.mm).padStart(2, "0") : String(x); };
  var grid = '<table class="td-pl-heat"><thead><tr><th></th>' + cols.map(function (x) { return "<th>" + colLabel(x) + "</th>"; }).join("") + '<th class="tot">Classes</th></tr></thead><tbody>';
  var busiest = [], quiet = [];
  for (var d2 = 0; d2 < 7; d2++) {
    var row = C[d2], best = Math.max.apply(null, row), total = row.reduce(function (a, b) { return a + b; }, 0);
    var open = O[d2].filter(Boolean).length;
    if (total) { busiest.push([total, TD_WEEK[d2]]); }
    if (open >= 4 && total <= 2) { quiet.push(TD_WEEK[d2]); }
    grid += "<tr><th>" + TD_WEEK[d2] + "</th>" + cols.map(function (x) {
      var v = row[x], cls = "s" + (v ? Math.min(4, 1 + Math.floor((v - 1) * 4 / Math.max(1, max))) : 0) + (O[d2][x] ? (v ? "" : " free") : v ? " out" : " closed") + (v && v === best ? " top" : "");
      var src = G.from[d2][x]; // the teacher's weekday and hour behind this cell, as the cell list asks for them
      var click = v ? ' onclick="tdPlanCell(' + p.teacherUserId + ", " + src[0] + ", " + src[1] + ')" role="button" tabindex="0"' : "";
      return '<td class="' + cls + (v ? " click" : "") + '"' + click + ' title="' + TD_WEEK[d2] + " " + tdClockMin(x * 60 + G.mm) + ": " + v + " class" + (v === 1 ? "" : "es") + (O[d2][x] ? (v ? "" : " · given, free") : " · not in the weekly availability") + '">' + (v || "") + "</td>";
    }).join("") + '<td class="tot">' + (total || "—") + "</td></tr>";
  }
  grid += "</tbody></table>";
  busiest.sort(function (a, b) { return b[0] - a[0]; });
  var facts = '<div class="td-pl-facts"><div><b>Busiest: ' + (busiest.length ? busiest.slice(0, 3).map(function (x) { return x[1]; }).join(", ") : "—") + "</b>"
    + (busiest.length ? busiest[0][0] + " classes on the busiest day" : "No classes in these dates") + "</div><div><b>Quiet: " + (quiet.length ? quiet.join(", ") : "none") + "</b>"
    + (quiet.length ? "2 classes or fewer in these dates, 4+ hours open" : "Every open day is used") + "</div><div><b>Closed: "
    + (TD_WEEK.filter(function (x, i) { return !O[i].some(Boolean); }).join(", ") || "none") + "</b>Days with no weekly availability</div></div>";
  // Sunday first, then Monday to Saturday
  var days = p.days.slice().sort(function (a, b) { return a.weekday % 7 - b.weekday % 7; }).map(function (x, i) {
    var tag = TD_PLAN_TAG[x.tag] || [x.tag, ""];
    // only a day whose hours change shows the new hours; the rest say there is nothing to do
    var changed = JSON.stringify(x.now || []) !== JSON.stringify(x.suggested || []);
    return "<tr id='tdPlanRow" + x.weekday + "'><td>" + (i + 1) + "</td><th>" + TD_WEEK[x.weekday - 1] + "</th><td>" + tdPlanRanges(x.now, shift) + "</td><td>"
      + (changed ? "<b>" + tdPlanRanges(x.suggested, shift) + "</b>" : "<span class='td-muted' style='white-space:nowrap'>" + (x.now && x.now.length ? "No change" : "Stays off") + "</span>")
      + (x.extra && x.extra.length ? "<small class='td-pl-extra'>Extra (booked, over contract): " + tdPlanRanges(x.extra, shift) + "</small>" : "")
      + "</td><td class='n'>" + (changed ? tdPlanChange(x.changeMinutes) : "<span class='td-muted'>—</span>") + "</td><td><span class='td-chip " + tag[1] + "'>" + tag[0] + "</span></td><td class='td-pl-why'>" + tdEsc(x.why) + "</td>"
      + "<td class='td-pl-day' id='tdPlanDay" + x.weekday + "'>" + tdPlanDayBtns(p, x, changed) + "</td></tr>";
  }).join("");
  var zoneName = shift == null ? "the teacher's own time (" + tdEsc(p.timezone) + ")" : tdEsc(p.viewZone) + ", moved from the teacher's own time (" + tdEsc(p.timezone) + ")";
  return top + compare
    + '<div class="td-pl-card"><div class="td-pl-head3">' + step(3, "When the classes are booked, day by day") + planCtl + '</div><p class="td-sub">Classes in ' + tdEsc(p.dates) + " at each hour, in " + zoneName
    + ", 0 to 23. Outlined = the busiest hour of that day." + (TD.planBand || TD.planSide ? " Batch classes and students with no known band or zone count only under All." : "") + "</p><div class='td-scroll'>" + grid + "</div>"
    + "<div class='td-pl-key'><span><i class='k-booked'></i>Booked (darker = more classes)</span><span><i class='k-out'></i>Booked outside availability</span>"
    + "<span><i class='k-free'></i>Given, free</span><span><i class='k-closed'></i>Not given</span></div>" + facts + "</div>"
    + '<div class="td-pl-card">' + step(4, "Suggested availability") + '<p class="td-sub">As many hours as the live-class contract needs each week, at the times with the most demand, in steps of ' + (p.stepMinutes || 60) + ' minutes (the start times students pick). Each day has at most 2 blocks of at least 2 hours, placed so that the most classes get a whole booking slot. Time with a class booked ahead is never removed; time is only taken away when the week is above the contract. '
    + (shift == null ? "<b>Times are in the teacher's own time (" + tdEsc(p.timezone) + ")</b>, as on their Time Availability page."
      : "<b>Times are in " + tdEsc(p.viewZone) + "</b>; Update and Revert still save the teacher's own time (" + tdEsc(p.timezone) + "). The Why text stays in the teacher's time.") + "</p>"
    + "<div class='td-scroll'><table class='td-table'><thead><tr><th>Sr.</th><th>Day</th><th>Now</th><th>Suggested</th><th class='n'>Change</th><th></th><th>Why</th><th></th></tr></thead><tbody>" + days + "</tbody></table></div>"
    + '<div class="td-pl-total"><span>Availability now: <b>' + tdNum(p.nowHours) + " hours a week</b></span><span>Suggested: <b>" + tdNum(p.suggestedHours) + " hours a week</b>"
    + (p.extraHours ? ' <span class="td-pl-extra" style="display:inline">(' + tdNum(p.targetHours) + " contract + " + tdNum(p.extraHours) + " extra)</span>" : "") + "</span></div>"
    + tdPlanActionsHtml(p) + "</div>";
}

/** The teacher panel's one zone switch, above its tabs: the teacher's own zone (default) or the page's. */
function tdPanelZoneContent(t) {
  if (!t.timezone || t.timezone === tdTzName()) {
    return "";
  }
  return "<div class='td-pl-zone'><span class='td-muted'>Show times in</span>" + tdSegHtml([[null, "Teacher's time · " + t.timezone], ["view", tdTzName()]], TD.panelZone || null, "tdPanelZone") + "</div>";
}

/** The zone the teacher panel shows: the teacher's own unless the switch picks the page's. */
function tdPanelTzName() {
  var t = tdFindTeacher(TD.panelTeacher);
  return TD.panelZone === "view" || !t || !t.timezone ? tdTzName() : t.timezone;
}

/** Minutes the viewer's zone is ahead of the teacher's, or null when the plan shows the teacher's own time. */
function tdPlanShift(p) {
  return TD.panelZone === "view" && p.viewOffset != null && p.teacherOffset != null && p.viewOffset !== p.teacherOffset ? p.viewOffset - p.teacherOffset : null;
}

/** Minutes from midnight as a clock time: "4 pm", "4:30 pm". The one clock formatter of the dashboard; the others call it. */
function tdClockMin(min) {
  var m = ((Math.round(min) % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60;
  return (h % 12 === 0 ? 12 : h % 12) + (mm ? ":" + String(mm).padStart(2, "0") : "") + (h < 12 ? " am" : " pm");
}

/** Minute ranges of a teacher weekday, as text, moved by {@code shift} minutes; a range that lands on another day says so. */
function tdPlanRanges(list, shift) {
  if (shift == null) {
    return tdRanges(list);
  }
  if (!list || !list.length) {
    return "Off";
  }
  return list.map(function (r) {
    var s = r[0] + shift, e = r[1] + shift, day = Math.floor(s / 1440);
    return "<span style='white-space:nowrap'>" + tdClockMin(s) + " – " + tdClockMin(e) + (day > 0 ? " <small class='td-muted' style='display:inline'>(next day)</small>" : day < 0 ? " <small class='td-muted' style='display:inline'>(day before)</small>" : "") + "</span>";
  }).join("<br>");
}

/**
 * The classes grid and the given hours, by weekday (0 = Mon) and hour, moved by {@code shift} minutes into the viewer's zone.
 * from[d][h] keeps the teacher's weekday (1-7) and hour behind each cell; mm is the minutes past the hour every cell starts at.
 */
function tdPlanGrid(classes, offered, shift) {
  var k = shift || 0, mm = ((k % 60) + 60) % 60, C = [], O = [], F = [];
  for (var d = 0; d < 7; d++) {
    C.push(new Array(24).fill(0));
    O.push(new Array(24).fill(false));
    F.push([]);
    for (var h0 = 0; h0 < 24; h0++) {
      F[d].push([d + 1, h0]);
    }
  }
  for (var td = 0; td < 7; td++) {
    for (var th = 0; th < 24; th++) {
      var m = th * 60 + k - mm, ds = Math.floor(m / 1440), vh = Math.floor((((m % 1440) + 1440) % 1440) / 60), vd = (((td + ds) % 7) + 7) % 7;
      C[vd][vh] += classes[td][th];
      O[vd][vh] = O[vd][vh] || offered[td][th];
      F[vd][vh] = [td + 1, th];
    }
  }
  return { classes: C, offered: O, from: F, mm: mm };
}

/** A day's own buttons: Update saves that day's suggestion, Revert puts back its hours from before its latest change. */
function tdPlanDayBtns(p, x, changed) {
  if (!p.saveEnabled) {
    return "";
  }
  var id = p.teacherUserId;
  var up = changed && p.neededWeek != null ? '<button type="button" class="td-pl-btn td-pl-sm" onclick="tdPlanDay(' + id + ", " + x.weekday + ", 'saveDay', false)\">Update</button>" : "";
  var back = p.revertable && p.revertable[x.weekday] ? '<button type="button" class="td-pl-btn ghost td-pl-sm" onclick="tdPlanDay(' + id + ", " + x.weekday + ", 'revertDay', false)\">Revert</button>" : "";
  return up + back;
}

/** Save, the two settings and the change history under the suggestion. */
function tdPlanActionsHtml(p) {
  var id = p.teacherUserId;
  var sw = function (key, on, title, text) {
    return '<button type="button" class="td-pl-opt td-pl-toggle' + (on ? " on" : "") + '" onclick="tdPlanToggle(\'' + key + "', " + !on + ", " + id + ')"><h4><span class="td-pl-sw' + (on ? " on" : "")
      + '"></span>' + title + ": " + (on ? "ON" : "OFF") + "</h4><p>" + text + "</p></button>";
  };
  var save;
  if (!p.saveEnabled) {
    save = '<p class="td-muted">Saving is switched off. Turn on "Save button" below to save these hours.</p>';
  } else if (p.neededWeek == null) {
    save = '<p class="td-muted">No current contract, so there is nothing to save.</p>';
  } else if (!p.changed) {
    save = '<p class="td-muted">The availability already matches the suggestion.</p>';
  } else {
    save = '<div id="tdPlanSave"><button type="button" class="td-pl-btn" onclick="tdPlanSave(' + id + ', false)">Save suggested hours</button>'
      + ' <span class="td-muted">Applies at once. The teacher gets a notification and an email.</span></div>';
  }
  return '<div class="td-pl-actions">' + save + '<div id="tdPlanMsg"></div></div>'
    + '<div class="td-pl-setting">'
    + sw("TEACHER_PLAN_SAVE_ENABLED", p.saveEnabled, "Save button", "Lets anyone on this page save the suggested hours for a teacher.")
    + sw("TEACHER_PLAN_AUTO_APPLY", p.autoApply, "Weekly auto-save", "Every Saturday 11 pm SGT, saves the suggestion for every teacher with a contract, from the last four weeks.")
    + "</div>"
    + '<div class="td-pl-hist"><button type="button" class="td-link" onclick="tdPlanHistory(' + id + ')">Show past changes</button><div id="tdPlanHist"></div></div>';
}

var TD_PLAN_SOURCE = { ADMIN: "Saved", CRON: "Weekly auto-save", UNDO: "Undo", ADMIN_DAY: "Day updated", UNDO_DAY: "Day reverted" };

/** The teacher's saved changes, newest first; only the latest can be undone. */
function tdPlanHistHtml(rows, teacherId) {
  if (!rows.length) {
    return '<p class="td-muted">No changes saved yet.</p>';
  }
  return "<table class='td-table'><thead><tr><th>When</th><th>What</th><th>By</th><th class='n'>Hours a week</th><th></th></tr></thead><tbody>"
    + rows.map(function (r) {
      var days = [1, 2, 3, 4, 5, 6, 7].filter(function (d) {
        return JSON.stringify((r.before || {})[d] || []) !== JSON.stringify((r.after || {})[d] || []);
      }).map(function (d) { return TD_WEEK[d - 1] + ": " + tdRanges((r.after || {})[d] || []); });
      return "<tr><td>" + tdTime(r.at) + "</td><td>" + tdEsc(TD_PLAN_SOURCE[r.source] || r.source) + (r.undone ? " <span class='td-chip td-c-none'>Undone</span>" : "")
        + "<small>" + (days.join("; ") || "No day changed") + "</small></td><td>" + tdEsc(r.by || "—") + "</td><td class='n'>" + tdNum(r.beforeHours) + " → " + tdNum(r.afterHours)
        + "</td><td>" + (r.canUndo && r.source !== "UNDO" && r.source !== "UNDO_DAY" ? '<button type="button" class="td-link" onclick="tdPlanUndo(' + r.id + ", " + teacherId + ', false)">Undo</button>' : "") + "</td></tr>";
    }).join("") + "</tbody></table>";
}

/** The teacher panel heading: name, then timezone, courses, bands and contract. Needs only the teacher row. */
function tdTeacherHeadHtml(t) {
  return "<h2 id='tdDrawerTitle'>" + tdEsc(t.name) + "</h2><div class='td-sub'>" + tdEsc(t.timezone) + " · " + t.courses + " courses · "
    + tdEsc((t.bands || []).join(", ")) + (t.contractHours == null ? "" : " · contract " + tdNum(t.contractTotalHours) + " = " + tdNum(t.contractHours) + " live class + " + tdNum(t.contractAdminHours) + " admin, for these dates") + "</div>";
}

/**
 * A table that pages in the browser: a search box, PAGE rows at a time and Prev / Next. rows are [html, search text].
 * The rows stay in TD.pg[id]; only one page is in the page at a time, so a long list does not slow the panel down.
 */
var TD_PAGE = 25;
function tdPagedHtml(id, head, rows, empty, cols) {
  TD.pg = TD.pg || {};
  TD.pg[id] = { head: head, rows: rows, empty: empty, cols: cols, page: 0, q: "" };
  return '<div class="td-pg" id="tdpg-' + id + '">' + tdPagedInner(id) + "</div>";
}

function tdPagedInner(id) {
  var g = TD.pg[id];
  var list = g.q ? g.rows.filter(function (r) { return r[1].toLowerCase().indexOf(g.q) >= 0; }) : g.rows;
  var pages = Math.max(1, Math.ceil(list.length / TD_PAGE));
  g.page = Math.min(g.page, pages - 1);
  var body = list.slice(g.page * TD_PAGE, (g.page + 1) * TD_PAGE).map(function (r) { return r[0]; }).join("");
  var tools = g.rows.length > TD_PAGE
    ? '<div class="td-pg-tools"><input type="search" placeholder="Search" aria-label="Search this table" value="' + tdEsc(g.q) + '" oninput="tdPagedFind(\'' + id + '\', this.value)">'
      + '<span class="td-muted">' + (list.length ? g.page * TD_PAGE + 1 : 0) + "–" + Math.min(list.length, (g.page + 1) * TD_PAGE) + " of " + list.length.toLocaleString() + "</span>"
      + '<button type="button" class="td-btn" ' + (g.page ? "" : "disabled") + ' onclick="tdPagedGo(\'' + id + '\', -1)">‹ Prev</button>'
      + '<button type="button" class="td-btn" ' + (g.page < pages - 1 ? "" : "disabled") + ' onclick="tdPagedGo(\'' + id + '\', 1)">Next ›</button></div>'
    : "";
  return tools + "<table><thead>" + g.head + "</thead><tbody>" + (body || '<tr><td colspan="' + g.cols + '" class="muted">' + g.empty + "</td></tr>") + "</tbody></table>";
}

function tdPagedGo(id, step) {
  TD.pg[id].page += step;
  $("#tdpg-" + id).html(tdPagedInner(id));
}

function tdPagedFind(id, q) {
  TD.pg[id].q = String(q || "").toLowerCase();
  TD.pg[id].page = 0;
  var el = $("#tdpg-" + id).html(tdPagedInner(id)).find("input[type=search]");
  el.trigger("focus")[0].setSelectionRange(q.length, q.length);
}

/** "Hours and classes" tab: attendance totals, by grade / course / type, every recorded class, then the classes day by day. */
/** The small popup over the teacher panel: the classes behind one cell of the weekly-plan grid. */
var TD_CELL_TYPE = { ONE_TO_ONE: ["1:1", "c-one"], RECURRING: ["1:1 recurring", "c-rec"], BATCH: ["Batch", "c-batch"], OTHER: ["Other", "c-other"] };
function tdCellHtml(c) {
  var w = TD_WEEK[c.weekday - 1];
  var head = '<div class="td-pop-head"><div><h3>' + w + " · " + tdClock(c.hour) + " – " + tdClock(c.hour + 1) + '</h3><p>' + c.rows.length + " class" + (c.rows.length === 1 ? "" : "es")
    + " in " + tdEsc(c.dates) + " · teacher's time (" + tdEsc(c.timezone) + ")</p></div>"
    + '<span class="td-pop-pill ' + (c.offered ? "in" : "out") + '">' + (c.offered ? "In weekly availability" : "▲ Not in weekly availability") + "</span>"
    + '<button type="button" class="td-x" aria-label="Close" onclick="tdPopClose()">×</button></div>';
  var list = c.rows.map(function (r) {
    var d = new Date(r.start + ":00");
    var type = TD_CELL_TYPE[r.type] || [r.type, ""];
    var t = function (iso) { return tdClockOf(new Date(iso + ":00")); };
    return '<li><span class="td-pop-date"><b>' + d.getDate() + "</b>" + d.toLocaleDateString("en-GB", { month: "short" }) + "</span>"
      + '<span class="td-pop-who"><b>' + tdEsc(r.student || (r.type === "BATCH" ? "Batch class" : "—")) + "</b><small>" + tdEsc([r.grade, r.course].filter(Boolean).join(" · ") || "—") + "</small></span>"
      + '<span class="td-pop-when">' + t(r.start) + " – " + t(r.end) + "<small>" + r.minutes + " min</small></span>"
      + '<span class="td-pop-type ' + type[1] + '">' + type[0] + "</span></li>";
  }).join("");
  return head + '<div class="td-pop-body">' + (list ? '<ul class="td-pop-list">' + list + "</ul>" : '<p class="muted">No classes at this hour.</p>') + "</div>";
}

function tdTeacherHoursHtml(t, d) {
  var h = d.hours;
  function table(id, rows, label) {
    return tdPagedHtml(id, "<tr><th>" + label + "</th><th class='n'>Classes</th><th class='n'>Recorded</th><th class='n'>Accepted</th></tr>", rows.map(function (r) {
      return ["<tr><th>" + tdEsc(r.name) + "</th><td class='n'>" + r.classes + "</td><td class='n'>" + tdH(r.recordedHours) + "</td><td class='n'>" + tdH(r.acceptedHours) + "</td></tr>", String(r.name)];
    }), "No classes recorded.", 4);
  }
  var byDay = {}, days = [];
  h.classes.forEach(function (c) {
    var k = String(c.joinTime).slice(0, 10);
    if (!byDay[k]) {
      byDay[k] = [];
      days.push(k);
    }
    byDay[k].push(c);
  });
  var recHead = "<tr><th>Joined (" + tdPanelTzName() + ")</th><th>Student</th><th>Course</th><th class='n'>Recorded</th><th>Status</th></tr>";
  var recorded = days.map(function (k) {
    var list = byDay[k], mins = list.reduce(function (a, c) { return a + (c.recordedMinutes || 0); }, 0);
    return tdDayGroup(k, list.length + " class" + (list.length === 1 ? "" : "es") + " · " + tdMin(mins), recHead, list.map(function (c) {
      var st = c.status === "ACCEPTED" ? "✓ Accepted" : c.status === "DEDUCTED" ? "▲ " + (c.recordedMinutes - c.acceptedMinutes) + "m deducted" : "○ In review";
      return "<tr><td>" + tdTime(c.joinTime).split(" · ")[1] + "</td><td>" + tdEsc(c.student || "—") + "<small>" + tdEsc(c.grade) + "</small></td><td>" + tdEsc(c.course)
        + "</td><td class='n'>" + c.recordedMinutes + "m</td><td>" + st + "</td></tr>";
    }).join(""));
  }).join("");
  return "<div class='td-mini'><div><b>" + tdH(h.recordedHours) + "</b><span class='td-lbl'>Recorded</span></div><div><b>" + tdH(h.acceptedHours) + "</b><span class='td-lbl'>Accepted</span></div>"
    + "<div><b>" + tdH(h.inReviewHours) + "</b><span class='td-lbl'>In review</span></div><div><b>" + tdH(h.deductedHours) + "</b><span class='td-lbl'>Deducted</span></div></div>"
    + "<table class='td-table' style='margin-top:10px'><tbody><tr>" + tdContractCellHtml(t) + "</tr></tbody></table>"
    + "<p class='td-sub' style='margin-top:6px'>Class time from the attendance records, " + tdEsc(h.from) + " up to " + tdEsc(h.toExclusive) + " (not included)</p>"
    + tdFold("Classes day by day", "every class in the selected dates, " + tdPanelTzName(),
      "<p class='td-sub' style='margin-top:0'>Click a day to open or close it.</p><div id='tdDays'><p class='muted'>Loading…</p></div>")
    + tdFold("By grade", h.byGrade.length + " grades", table("grade", h.byGrade, "Grade"))
    + tdFold("By course", h.byCourse.length + " courses", table("course", h.byCourse, "Course"))
    + tdFold("By class type", h.byType.length + " types", table("type", h.byType.map(function (r) { return $.extend({}, r, { name: r.name === "ONE_TO_ONE" ? "One-to-one" : r.name === "BATCH" ? "Batch" : "Other" }); }), "Type"))
    + tdFold("Recorded classes (" + h.classes.length + ")", "from the attendance records",
      recorded || '<p class="muted">No classes recorded.</p>');
}

/** rows split by the date in rows[i][field] (or field(row)), one tdDayGroup each, in first-seen order. noun: "class" / "request", or a function(list) giving the heading hint. */
function tdDayGroups(rows, field, noun, headRow, rowHtml) {
  var byDay = {}, days = [];
  rows.forEach(function (r) {
    var k = String(typeof field === "function" ? field(r) : r[field]).slice(0, 10);
    if (!byDay[k]) {
      byDay[k] = [];
      days.push(k);
    }
    byDay[k].push(r);
  });
  return days.map(function (k) {
    var n = byDay[k].length;
    return tdDayGroup(k, typeof noun === "function" ? noun(byDay[k]) : n + " " + noun + (n === 1 ? "" : noun === "class" ? "es" : "s"), headRow, byDay[k].map(rowHtml).join(""));
  }).join("");
}

/** One day that opens and closes on its heading, like "Classes day by day". key is yyyy-MM-dd. */
function tdDayGroup(key, hint, headRow, rows) {
  return '<div class="td-day"><button type="button" class="td-day-head" aria-expanded="false" onclick="tdDayToggle(this)"><span class="td-day-caret" aria-hidden="true"></span><b>'
    + new Date(key + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + '</b><span class="td-muted">' + hint + "</span></button>"
    + '<div class="td-day-body"><table><thead>' + headRow + "</thead><tbody>" + rows + "</tbody></table></div></div>";
}

/** A section that opens and closes on its heading; closed to start with. */
function tdFold(title, hint, body) {
  return '<div class="td-fold"><button type="button" class="td-fold-head" aria-expanded="false" onclick="tdFoldToggle(this)"><span class="td-day-caret" aria-hidden="true"></span>'
    + "<b>" + title + '</b><span class="td-muted">' + hint + '</span></button><div class="td-fold-body">' + body + "</div></div>";
}

/** "Time ledger" tab: how one day's and the whole range's given time splits into classes, buffers, free time and leakage. */
function tdTeacherLedgerHtml(t, d) {
  var h = d.hours || {};
  var last = h.toExclusive ? new Date(h.toExclusive + "T00:00:00") : null;
  if (last) {
    last.setDate(last.getDate() - 1);
  }
  var range = h.from && last ? tdDay(h.from) + " – " + tdDay(tdIso(last)) : "the selected dates";
  // two separate cards: the whole range first, then one chosen day
  return tdTabsHtml("ledger", [["All selected dates", '<section class="td-lg td-lg-all"><div class="td-lg-head"><div><span class="td-lg-tag">All selected dates</span><h3>' + tdEsc(range) + "</h3>"
    + "<p>Every day in the dates, inside this teacher's contract days, added together.</p></div></div>" + tdLedgerHtml(d.range) + "</section>"],
    ["One day · " + tdDay(d.day), '<section class="td-lg td-lg-day"><div class="td-lg-head"><div><span class="td-lg-tag">One day</span><h3>' + tdEsc(tdDay(d.day)) + "</h3>"
    + "<p>Pick a day to see how its numbers add up.</p></div><label class='td-lg-pick'>Day<input type='date' id='tdDay' value='" + tdEsc(d.day)
    + "' onchange='tdTeacher(" + t.teacherUserId + ", this.value)'></label></div>" + tdLedgerHtml(d.dayLedger) + "</section>"]]);
}

/** Lists that sat one under the other, as tabs: [[label, html], ...]. The open tab is remembered per id, so a re-render keeps it. */
function tdTabsHtml(id, tabs) {
  var on = Math.min((TD.subTab && TD.subTab[id]) || 0, tabs.length - 1);
  return '<div class="td-subtabs" role="tablist">' + tabs.map(function (t, i) {
    return '<button type="button" role="tab" class="td-subtab' + (i === on ? " on" : "") + '" aria-selected="' + (i === on) + '" onclick="tdSubTab(this, \'' + id + "', " + i + ')">' + tdEsc(t[0]) + "</button>";
  }).join("") + "</div>" + tabs.map(function (t, i) {
    return '<div class="td-subpane" role="tabpanel"' + (i === on ? "" : " hidden") + ">" + t[1] + "</div>";
  }).join("");
}

/** The rows behind one cell of "Classes needed per hour": the booked one-to-one classes, then the requests that got no slot. */
function tdDemandCellHtml(weekday, hour, d, range) {
  var b = d.booked || { total: 0, rows: [] };
  var n = d.noSlot || { total: 0, rows: [] };
  var f = tdFilters();
  var t = function (iso) { return tdTime(iso).split(" · ")[1]; };
  var booked = tdDayGroups(b.rows, "start", tdClassMixText, "<tr><th>Time (" + tdTzName() + ")</th><th>Teacher</th><th>Student</th><th>Course</th><th>Type</th></tr>", function (r) {
    return "<tr><td>" + t(r.start) + "</td><td>" + tdLink(tdEsc(r.teacher), 'onclick="tdTeacher(' + r.teacherUserId + ')"') + tdLocalContent(r.teacherLocal) + "</td><td>" + tdEsc(r.student || "—")
      + "<small>" + tdEsc(r.grade || "") + "</small>" + tdLocalContent(r.studentLocal) + "</td><td>" + tdEsc(r.course || "—") + "</td><td>" + (r.recurring ? '<span class="td-chip td-c-none">Recurring</span>' : '<span class="td-chip td-c-room">One-time</span>')
      + "<small>" + tdEsc((r.program ? r.program + " · " : "") + "Booked by " + tdCreatorText(r)) + "</small></td></tr>";
  }) || '<p class="muted">No booked classes at this hour.</p>';
  var none = tdDayGroups(n.rows, "wanted", tdRequestMixText, "<tr><th>Wanted (" + tdTzName() + ")</th><th>Student</th><th>Course</th><th>Got the time?</th><th>Teacher</th></tr>", function (r) {
    var got = tdGotTime(r);
    // the student's own zone when the request has it, else the UTC offset it was asked in
    var studentLocal = r.studentLocal || (r.wantedLocal ? { zone: r.studentOffset, at: r.wantedLocal } : null);
    return "<tr><td>" + t(r.wanted) + "</td><td>" + tdEsc(r.student || "—")
      + "<small>" + tdEsc(r.grade || "") + "</small>" + tdLocalContent(studentLocal) + "</td><td>" + tdEsc(r.course || "—") + (r.program ? "<small>" + tdEsc(r.program) + "</small>" : "") + "</td><td>"
      + (got === "same" ? "<span class='td-isbooked'>✓ Got this time</span>" : got === "other" ? "<span class='td-isbooked'>Booked another time</span><small>" + tdTime(r.bookedAt) + "</small>" : "<span class='td-notbooked'>✕ No slot, not booked</span><small>No teacher was free at this time</small>")
      + "</td><td>" + tdEsc(r.teacher || "—") + tdLocalContent(r.teacherLocal) + "</td></tr>";
  }) || '<p class="muted">No requests went without a slot at this hour.</p>';
  var to = range ? range.to : hour + 1;
  return "<h2 id='tdDrawerTitle'>" + (weekday ? TD_DAYS[weekday] : "All week") + " " + tdClock(hour) + " – " + tdClock(to) + (range ? " · " + TD_PEAK[range.level][0] + (range.band ? " · " + range.band : "") + (range.side ? " · " + (range.side === "plus" ? "UTC+" : "UTC−") + " students" : "") : (TD.heatBand ? " · " + TD.heatBand : "") + (TD.heatSide ? " · " + (TD.heatSide === "plus" ? "UTC+" : "UTC−") + " students" : "")) + " " + tdTzName() + "</h2><div class='td-sub'>" + b.total.toLocaleString() + " booked classes · "
    + n.total.toLocaleString() + " requests with no slot · " + tdEsc(tdDay(f.from) + " – " + tdDay(f.to)) + "</div>"
    + (range ? tdRangeMathHtml(weekday, hour, to, range.level) : tdCellMathHtml(weekday, hour))
    + "<p class='td-booked-note' style='margin-top:0'>The cell counts both, as an average per week. Booked classes are one-to-one classes of active teachers with a current contract.</p>"
    + tdTabsHtml("demand", [["Booked classes (" + b.total.toLocaleString() + ")", booked], ["Requests with no slot (" + n.total.toLocaleString() + ")", none]]);
}

/** Someone's own zone and time for a row ({zone, at} from the server): "Asia/Colombo · 13 Dec · 2:30 pm"; empty when unknown. */
function tdLocalContent(x) {
  return x && x.at ? "<small>" + tdEsc(x.zone) + " · " + tdTime(x.at) + "</small>" : "";
}

/** "Cell 27 = 106 classes ÷ 4 Mondays": how the heatmap number comes from the lists below, from the same grid cell. */
function tdCellMathHtml(weekday, hour) {
  var cells = (tdGridFor(TD.heatBand, TD.heatSide) || {}).cells || [];
  var c = cells.filter(function (x) { return x.weekday === weekday && x.hour === hour; })[0];
  if (!c || !c.weeks) {
    return "";
  }
  var v = c.neededPerWeek, all = c.booked + c.unserved;
  return "<p class='td-cellmath'><b>Cell " + (v >= 10 ? Math.round(v) : v) + "</b> = " + all.toLocaleString() + " classes (" + c.booked.toLocaleString() + " booked + " + c.unserved.toLocaleString()
    + " with no slot) ÷ " + c.weeks + " " + ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][weekday] + (c.weeks === 1 ? "" : "s") + " in these dates" + (v >= 10 && Math.round(v) !== v ? " = " + v + ", rounded" : "") + " · average per week</p>";
}

/** The short name of a learning program: 1:1, Group or Other. */
function tdProgramShort(p) {
  p = String(p || "").toLowerCase();
  return p.indexOf("one") >= 0 ? "1:1" : p.indexOf("group") >= 0 || p.indexOf("batch") >= 0 ? "Group" : "Other";
}

/** One labelled group of counts that add up to the day's total: "Learning  1:1 179 · Group 2". Zero counts are left out. */
function tdMixGroup(label, parts) {
  var shown = parts.filter(function (p) { return p[1]; });
  return '<span class="td-mix"><em>' + label + "</em>" + shown.map(function (p) { return '<span class="td-mix-' + p[2] + '">' + p[0] + " <b>" + p[1].toLocaleString() + "</b></span>"; }).join("") + "</span>";
}

/** A day heading for booked classes: the total, then by learning program, then recurring or one-time; each group adds up to the total. */
function tdClassMixText(list) {
  var n = { "1:1": 0, Group: 0, Other: 0 }, rec = 0;
  list.forEach(function (r) {
    n[tdProgramShort(r.program)]++;
    rec += r.recurring ? 1 : 0;
  });
  return '<b class="td-mix-total">' + list.length + " class" + (list.length === 1 ? "" : "es") + "</b>"
    + tdMixGroup("Learning", [["1:1", n["1:1"], "a"], ["Group", n.Group, "a"], ["Other", n.Other, "a"]])
    + tdMixGroup("Booking", [["Recurring", rec, "a"], ["One-time", list.length - rec, "a"]]);
}

/** What happened to a request that got no slot: got that very time later, booked another time, or never booked. */
function tdGotTime(r) {
  return !r.booked ? "no" : r.bookedAt && r.bookedAt !== r.wanted ? "other" : "same";
}

/** A day heading for requests with no slot: the total, then what happened to them, then by learning program. */
function tdRequestMixText(list) {
  var g = { same: 0, other: 0, no: 0 }, n = { "1:1": 0, Group: 0, Other: 0 };
  list.forEach(function (r) {
    g[tdGotTime(r)]++;
    n[tdProgramShort(r.program)]++;
  });
  return '<b class="td-mix-total">' + list.length + " request" + (list.length === 1 ? "" : "s") + "</b>"
    + tdMixGroup("Result", [["Got this time", g.same, "ok"], ["Booked another time", g.other, "ok"], ["No slot, not booked", g.no, "no"]])
    + tdMixGroup("Learning", [["1:1", n["1:1"], "a"], ["Group", n.Group, "a"], ["Other", n.Other, "a"]]);
}

/** A peak-bar part in numbers: "Peak = about 80 classes a week in these hours (322 over these dates) · busiest hour 1 pm (27)". */
function tdRangeMathHtml(weekday, from, to, level) {
  var cells = ((tdPeakGrid() || {}).cells || []).filter(function (c) { return (!weekday || c.weekday === weekday) && c.hour >= from && c.hour < to; });
  if (!cells.length) {
    return "";
  }
  var perWeek = 0, booked = 0, none = 0, top = cells[0];
  cells.forEach(function (c) {
    perWeek += c.neededPerWeek || 0;
    booked += c.booked;
    none += c.unserved;
    if ((c.neededPerWeek || 0) > (top.neededPerWeek || 0)) {
      top = c;
    }
  });
  var v = function (x) { return x >= 10 ? Math.round(x) : Math.round(x * 10) / 10; };
  return "<p class='td-cellmath'><b>" + TD_PEAK[level][0] + "</b> = about " + v(perWeek) + " classes a week in these hours" + (weekday ? " on " + TD_WEEKDAY[weekday] + "s" : " across the week")
    + " (" + (booked + none).toLocaleString() + " over these dates: " + booked.toLocaleString() + " booked + " + none.toLocaleString() + " with no slot) · busiest hour "
    + (weekday ? "" : TD_DAYS[top.weekday] + " ") + tdClock(top.hour) + " (" + v(top.neededPerWeek || 0) + ")</p>";
}

/** Who made the class, in words: "Student", "Teacher (self)", "Staff · Name"... */
function tdCreatorText(c) {
  return { SELF: "Teacher (self)", STUDENT: "Student", TEACHER: "Teacher · " + (c.createdBy || ""), STAFF: "Staff · " + (c.createdBy || "") }[c.createdByType] || "—";
}

/** The "Added by" cell: who booked the class, and a second line when the system had to add availability for it. */
function tdCreatorHtml(c) {
  if (c.kind === "BATCH") {
    return "Batch class";
  }
  return tdEsc(c.createdByType ? tdCreatorText(c) : "—") + (c.addedBy === "SYSTEM" ? "<small>System added the time</small>" : "");
}

/** Every date in the range, one row each; a row opens to its classes. rows are the classes of the range (kind teacherPart, part classes). */
var TD_MEETING_TYPE = { STUDENT_DOUBT_SESSION: "1:1 class", REQUESTDEMO: "Demo class", PTM: "Parent meeting", "SYS-TRAINING": "System training",
  "INITIAL-INTERVIEW": "Interview", INTERVIEW: "Interview", CUSTOM: "Custom meeting" };

/** What kind of class it is, and the student's learning program. */
function tdClassTypeHtml(c) {
  if (c.kind === "BATCH") {
    return "Batch class";
  }
  if (c.kind === "ACTIVITY") {
    return "Activity";
  }
  var type = TD_MEETING_TYPE[c.meetingType] || (c.meetingType ? c.meetingType.replace(/[-_]/g, " ").toLowerCase() : "Class");
  return tdEsc(type) + (c.recurring ? ' <span class="td-chip td-c-none">Recurring</span>' : "") + (c.program ? "<small>" + tdEsc(c.program) + "</small>" : "");
}

/** The given-time windows that touch one day, cut to that day: [startMinute, endMinute, source]. */
function tdGivenOn(given, key) {
  var day0 = new Date(key + "T00:00:00").getTime();
  var day1 = day0 + 86400000;
  return (given || []).map(function (g) {
    var s = Math.max(new Date(g.start).getTime(), day0);
    var e = Math.min(new Date(g.end).getTime(), day1);
    return e > s ? [(s - day0) / 60000, (e - day0) / 60000, g.source] : null;
  }).filter(Boolean);
}

function tdWindowText(w) {
  return tdClockMin(w[0]) + " – " + tdClockMin(w[1]) + (w[2] && w[2] !== "Teacher" ? " (" + w[2].toLowerCase() + ")" : "");
}

/** Day table rows: each given window is a row group holding its classes; the time between windows is a row with a blank "Time given", holding any class booked there. */
function tdDayRowsHtml(list, windows) {
  var wins = windows.slice().sort(function (a, b) { return a[0] - b[0]; });
  var startMin = function (c) { var d = new Date(c.start); return d.getHours() * 60 + d.getMinutes(); };
  var classes = list.slice().sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  var classRow = function (c, firstCell) {
    var partly = c.where === "PARTLY_OUTSIDE";
    var near = c.where !== "INSIDE" && c.kind !== "BATCH" && !wins.length ? "<small>No time given this day</small>" : "";
    return "<tr" + (c.where !== "INSIDE" ? " class='td-row-out'" : "") + ">" + firstCell
      + "<td" + (c.where !== "INSIDE" ? " class='td-out'" : "") + ">" + tdTime(c.start).split(" · ")[1] + " – " + tdTime(c.end).split(" · ")[1]
      + (c.where !== "INSIDE" && partly ? "<small>Partly outside</small>" : "") + near + "</td><td>" + tdEsc(c.student || (c.kind === "BATCH" ? "Batch" : "—"))
      + "<small>" + tdEsc([c.grade, c.course].filter(Boolean).join(" · ")) + "</small></td><td>" + tdClassTypeHtml(c) + "</td><td>" + tdCreatorHtml(c) + "</td></tr>";
  };
  var gapRows = function (from, to, inGap, always) {
    if (inGap.length) return inGap.map(function (c) { return classRow(c, "<td class='td-gap-cell'></td>"); }).join("");
    return always && to > from ? "<tr class='td-gap-row'><td></td><td>" + tdWindowText([from, to]) + "</td><td colspan='3'>Not given, no class</td></tr>" : "";
  };
  var used = {}, html = "", prevEnd = 0;
  wins.forEach(function (w, i) {
    var inGap = classes.filter(function (c, k) { var m = startMin(c); return !used[k] && m >= prevEnd && m < w[0] && (used[k] = true); });
    html += gapRows(prevEnd, w[0], inGap, i > 0);
    var inWin = classes.filter(function (c, k) { var m = startMin(c); return !used[k] && m >= w[0] && m < w[1] && (used[k] = true); });
    var cell = "<td class='td-given-cell' rowspan='" + Math.max(1, inWin.length) + "'>" + tdWindowText(w) + "</td>";
    html += inWin.length ? inWin.map(function (c, k) { return classRow(c, k ? "" : cell); }).join("")
      : "<tr>" + cell + "<td class='td-muted'>—</td><td class='td-muted' colspan='3'>Free · given, not booked</td></tr>";
    prevEnd = Math.max(prevEnd, w[1]);
  });
  html += gapRows(prevEnd, 1440, classes.filter(function (c, k) { return !used[k]; }), false);
  return html;
}

function tdDaysHtml(rows, from, to, given) {
  var byDay = {};
  rows.forEach(function (c) { (byDay[c.start.slice(0, 10)] = byDay[c.start.slice(0, 10)] || []).push(c); });
  var out = "";
  for (var d = new Date(from + "T00:00:00"); tdIso(d) <= to; d.setDate(d.getDate() + 1)) {
    var key = tdIso(d), list = byDay[key] || [];
    var mins = list.reduce(function (a, c) { return a + c.minutes; }, 0);
    var outside = list.filter(function (c) { return c.where !== "INSIDE" && c.kind !== "BATCH"; }).length;
    var windows = tdGivenOn(given, key);
    var body = tdDayRowsHtml(list, windows);
    out += '<div class="td-day' + (list.length ? "" : " empty") + '"><button type="button" class="td-day-head" aria-expanded="false" ' + (list.length ? 'onclick="tdDayToggle(this)"' : "disabled") + ">"
      + '<span class="td-day-caret" aria-hidden="true"></span><b>' + d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) + "</b>"
      + '<span class="td-muted">' + (list.length ? list.length + " class" + (list.length === 1 ? "" : "es") + " · " + tdH(Math.round(mins / 6) / 10) : "No classes") + "</span>"
      + (outside ? '<span class="td-out">▲ ' + outside + " outside own time</span>" : "") + "</button>"
      + (list.length ? '<div class="td-day-body"><table><thead><tr><th>Time given</th><th>Class time (' + tdPanelTzName() + ')</th><th>Student</th><th>Class type</th><th>Added by</th></tr></thead><tbody>' + body + "</tbody></table></div>" : "")
      + "</div>";
  }
  return out || '<p class="muted">No dates selected.</p>';
}

