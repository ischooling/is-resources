/*
 * adminStudentServicesContent.js
 * Markup of the admin's Student Services page. Rendered into #dashboardContentInHTML by initAdminStudentServices().
 * Logic lives in adminStudentServices.js. The Requests tab is in adminStudentServicesRequestsContent.js.
 */

function assEscape(value) {
    return $('<div>').text(value === null || value === undefined ? '' : value).html();
}

/* for a value inside "…": assEscape leaves quotes as they are */
function assAttribute(value) {
    return assEscape(value).replace(/"/g, '&quot;');
}

// the choice "Other" of a dropdown (OtherChoice.java)
var ASS_OTHER = 'OTHER';

/*
 * What a dropdown with data-ass-with-other shows only while "Other" is chosen (assShowOther). select: the name of the dropdown;
 * field: a text field named after it, e.g. courierOther; shown: whether "Other" is chosen from the start
 */
function assOtherContent(select, field, shown) {
    return `<div data-ass-other="${select}" ${shown ? '' : 'hidden'}>${field}</div>`;
}

/* The look of the whole page, its drawer and its settings, after the design file "IS Admin Portal Student Requests.html" */
function assStyleContent() {
    return `<style>
        .ass-scope{--ass-blue:#3b5bdb;--pc:#3b5bdb;--ass-blue-dark:#2f49b8;--ass-blue-soft:#eef2ff;--ass-blue-line:#dce3fa;--ass-ink:#0f172a;--ass-mut:#5b6b82;--ass-line:#e5e8ef;--ass-soft:#f4f6fa;--ass-green:#0b7f72;--ass-red:#cf3f57;--ass-shadow:0 1px 2px rgba(15,23,42,.04),0 8px 24px rgba(15,23,42,.06);color:var(--ass-ink);font-size:13.5px;}
        .ass-scope button:focus-visible,.ass-scope input:focus-visible,.ass-scope select:focus-visible,.ass-scope summary:focus-visible,.ass-scope label.btn:focus-within{outline:2px solid var(--ass-blue);outline-offset:2px;}

        /* page head, tabs, pills */
        .ass-scope .ass-head{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:16px;}
        .ass-scope .ass-head-icon{flex:none;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:14px;background:#fff;box-shadow:var(--ass-shadow);font-size:24px;}
        .ass-scope .ass-head-text{flex:1 1 260px;min-width:0;}
        .ass-scope .ass-title{font-size:24px;font-weight:800;line-height:1.25;color:var(--ass-ink);margin:0;}
        .ass-scope .ass-heading{font-size:22px;font-weight:800;color:var(--ass-ink);margin:0 0 4px;}
        .ass-scope .ass-sub{font-size:13.5px;color:var(--ass-mut);margin:2px 0 0;}
        .ass-scope .ass-sub-wide{max-width:1150px;margin-bottom:14px;}
        .ass-scope .ass-tabs,.ass-scope .ass-pills{display:flex;flex-wrap:wrap;gap:9px;margin-bottom:18px;}
        .ass-scope .ass-pills{margin-bottom:14px;}
        .ass-scope .ass-tab,.ass-scope .ass-pill{border:1px solid var(--ass-line);border-radius:999px;background:#fff;color:#334155;font-size:13px;font-weight:700;padding:8px 16px;box-shadow:var(--ass-shadow);}
        .ass-scope .ass-pill{padding:6px 15px;}
        .ass-scope .ass-tab[aria-selected="true"],.ass-scope .ass-pill[aria-pressed="true"]{background:var(--ass-blue);border-color:var(--ass-blue);color:#fff;}

        /* buttons and fields */
        .ass-scope .btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:36px;border-radius:10px;padding:6px 14px;font-size:13px;font-weight:600;line-height:1.3;box-shadow:none;white-space:normal;}
        .ass-scope .btn.btn-light{background:#fff;border:1px solid #c5d0f3;color:var(--ass-blue-dark);}
        .ass-scope .btn.btn-light:hover{background:var(--ass-blue-soft);}
        .ass-scope .btn.btn-primary{background:var(--ass-blue);border:1px solid var(--ass-blue);color:#fff;}
        .ass-scope .btn.btn-primary:hover{background:var(--ass-blue-dark);}
        .ass-scope .btn.btn-success{background:var(--ass-green);border:1px solid var(--ass-green);color:#fff;}
        .ass-scope .btn.btn-danger{background:var(--ass-red);border:1px solid var(--ass-red);color:#fff;}
        .ass-scope .btn.btn-dark{background:#1a2233;border:1px solid #1a2233;color:#fff;}
        .ass-scope .btn:disabled{opacity:.55;}
        .ass-scope input[type=text],.ass-scope input[type=number],.ass-scope input[type=date],.ass-scope select{height:38px;max-width:100%;border:1px solid var(--ass-line);border-radius:10px;padding:0 12px;font-size:13.5px;color:var(--ass-ink);background:#fff;}
        .ass-scope .ass-actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center;}
        .ass-scope .ass-filters{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:14px;align-items:flex-end;}
        .ass-scope .ass-filters label{font-size:12px;font-weight:600;color:var(--ass-mut);margin:0;}
        .ass-scope .ass-filters input,.ass-scope .ass-filters select{display:block;width:200px;margin-top:4px;}

        /* cards with a number */
        .ass-scope .ass-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin-bottom:18px;}
        .ass-scope .ass-card{background:#fff;border:1px solid var(--ass-line);border-radius:16px;box-shadow:var(--ass-shadow);padding:16px 20px;}
        .ass-scope .ass-card-name{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--ass-mut);}
        .ass-scope .ass-card b{display:block;font-size:30px;font-weight:800;line-height:1.35;}
        .ass-scope .ass-card-amber b{color:#a16207;}
        .ass-scope .ass-card-blue b{color:var(--ass-blue);}
        .ass-scope .ass-card-red b{color:var(--ass-red);}
        .ass-scope .ass-card-green b{color:var(--ass-green);}

        /* tables */
        .ass-scope .ass-table-wrap{position:relative;overflow-x:auto;background:#fff;border:1px solid var(--ass-line);border-radius:16px;box-shadow:var(--ass-shadow);}
        .ass-scope table{width:100%;border-collapse:collapse;}
        .ass-scope th,.ass-scope td{text-align:left;padding:14px 16px;border-bottom:1px solid #eef1f6;font-size:13.5px;vertical-align:top;}
        .ass-scope tbody tr:last-child td{border-bottom:0;}
        .ass-scope th{font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--ass-mut);white-space:nowrap;}
        .ass-scope tbody tr:hover td{background:#f8faff;}
        .ass-scope .ass-row-important td:first-child{box-shadow:inset 3px 0 0 var(--ass-blue);}
        .ass-scope .ass-nowrap{white-space:nowrap;}
        .ass-scope .ass-small{font-size:12px;color:var(--ass-mut);}
        .ass-scope .ass-file{word-break:break-all;}
        .ass-scope .ass-document{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid #eef1f6;}
        .ass-scope .ass-document-name{flex:1 1 220px;min-width:0;}
        .ass-scope .ass-empty{padding:40px;text-align:center;color:var(--ass-mut);}
        .ass-scope .ass-pages{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:12px;color:var(--ass-mut);}
        .ass-scope .ass-person{display:inline-flex;align-items:center;gap:7px;font-weight:600;}
        .ass-scope .ass-avatar{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:var(--ass-blue);color:#fff;font-size:10.5px;font-weight:700;}

        /* chips */
        .ass-scope .ass-status{display:inline-block;border-radius:999px;padding:4px 12px;font-size:11.5px;font-weight:700;letter-spacing:.02em;white-space:nowrap;}
        .ass-scope .ass-status-wait{background:#fef3c7;color:#92400e;}
        .ass-scope .ass-status-ask{background:#e2d9f3;color:#432874;}
        .ass-scope .ass-status-work{background:var(--ass-blue-soft);color:var(--ass-blue-dark);}
        .ass-scope .ass-status-done{background:#e0f8ef;color:#0b6f63;}
        .ass-scope .ass-status-alert{background:#fee4e2;color:#b42318;}
        .ass-scope .ass-status-off{background:#eef1f6;color:#475569;}
        .ass-scope .ass-important{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:5px;background:var(--ass-red);color:#fff;font-size:10px;font-weight:700;letter-spacing:.04em;}

        /* the drawer of a request, and the one of the settings */
        .ass-drawer-back{position:fixed;inset:0;background:rgba(20,32,66,.55);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);z-index:1040;}
        .ass-drawer{position:fixed;top:14px;right:14px;width:min(860px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow-y:auto;padding:26px 30px 30px;border-radius:26px;background:linear-gradient(180deg,#fff 0%,#f6f9ff 55%,#f0f5ff 100%);box-shadow:-30px 0 70px -24px rgba(6,12,30,.55);z-index:1041;}
        .ass-drawer h2{font-size:18px;font-weight:800;color:var(--ass-ink);margin:0 0 2px;overflow-wrap:anywhere;}
        .ass-drawer h3{font-size:13.5px;font-weight:700;color:var(--ass-ink);margin:16px 0 8px;}
        .ass-drawer-head{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;}
        .ass-drawer-side{flex:none;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;max-width:50%;}
        .ass-drawer-close{flex:none;width:36px;height:36px;border:0;border-radius:10px;background:#1a2233;color:#fff;}
        .ass-drawer .ass-facts{display:grid;gap:5px;margin:12px 0;padding:13px 17px;border:1px solid var(--ass-line);border-radius:12px;background:var(--ass-soft);}
        .ass-drawer .ass-line{overflow-wrap:anywhere;white-space:pre-line;}
        .ass-drawer .ass-update{margin-bottom:8px;padding:11px 15px;border:1px solid var(--ass-blue-line);border-radius:12px;background:var(--ass-blue-soft);font-size:13px;overflow-wrap:anywhere;white-space:pre-line;}
        .ass-drawer .ass-letter-sent{margin-top:8px;padding:13px 17px;border:1px solid var(--ass-line);border-radius:12px;background:#fff;font-size:13px;overflow-wrap:anywhere;white-space:pre-line;}
        .ass-drawer .ass-box{margin-top:12px;padding-top:12px;border-top:1px dashed #d5dbe8;}
        .ass-drawer .ass-row-name{font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--ass-mut);}
        .ass-drawer .ass-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px;}
        .ass-drawer .ass-file-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:6px;overflow-wrap:anywhere;}
        .ass-drawer .ass-ask{display:flex;gap:8px;margin:0;}
        .ass-drawer .ass-ask input{flex:1;min-width:0;}
        .ass-drawer .ass-ask select{width:210px;min-width:0;}
        .ass-drawer details summary{cursor:pointer;font-weight:700;margin-top:14px;}

        /* the dispatch of a hard copy */
        .ass-drawer .ass-dispatch{margin:12px 0;padding:13px 16px;border:1px solid #f2e2b0;border-radius:12px;background:#fef8ec;}
        .ass-drawer .ass-dispatch-what{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:12px;overflow-wrap:anywhere;}
        .ass-drawer .ass-dispatch .ass-table-wrap{border:0;border-radius:0;box-shadow:none;background:transparent;}
        .ass-drawer .ass-tracker{min-width:600px;}
        .ass-drawer .ass-tracker th,.ass-drawer .ass-tracker td,.ass-drawer .ass-tracker tbody tr:last-child td{padding:7px 9px;border:1px solid #f2e2b0;font-size:12.5px;overflow-wrap:anywhere;}
        .ass-drawer .ass-tracker th{background:#fff0c9;font-size:11px;}
        .ass-drawer .ass-tracker tbody tr:hover td{background:transparent;}
        .ass-drawer .ass-leg-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:8px 0 12px;}
        .ass-drawer .ass-leg-form label{font-size:12px;font-weight:600;color:var(--ass-mut);margin:0;}
        .ass-drawer .ass-leg-form input,.ass-drawer .ass-leg-form select{display:block;width:100%;margin-top:4px;}

        /* Assign Admins */
        .ass-drawer.ass-settings{width:min(1240px,calc(100vw - 28px));}
        .ass-settings th{background:var(--ass-blue);color:#fff;font-size:12.5px;letter-spacing:0;text-transform:none;text-align:center;border:1px solid #4d6be0;}
        .ass-settings td{text-align:center;vertical-align:middle;border:1px solid #eef1f6;padding:12px 10px;}
        .ass-settings tbody tr:nth-child(even) td{background:#f8faff;}
        .ass-settings td.ass-settings-name{text-align:left;}
        .ass-settings input[type=number]{width:72px;text-align:center;}
        .ass-settings input:disabled{background:#f3f5f8;color:#6b7280;}
        .ass-settings .ass-toggle{position:relative;display:inline-block;width:84px;height:34px;padding:0 14px;border:1px solid var(--ass-line);border-radius:999px;background:#e9ecef;color:#4b5563;font-size:11px;font-weight:800;text-align:right;}
        .ass-settings .ass-toggle::after{content:"";position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);}
        .ass-settings .ass-toggle[aria-pressed="true"]{background:var(--ass-blue);color:#fff;text-align:left;}
        .ass-settings .ass-toggle.ass-leave[aria-pressed="true"]{background:var(--ass-red);}
        .ass-settings .ass-toggle[aria-pressed="true"]::after{left:54px;}
        .ass-settings .ass-toggle:disabled{opacity:.75;}
        .ass-settings .ass-full{color:var(--ass-red);}
        .ass-settings .ass-room{color:var(--ass-green);}
        .ass-settings td.ass-types{min-width:340px;padding:10px 14px;}
        .ass-settings .ass-type{display:grid;grid-template-columns:1fr 74px 44px;align-items:center;gap:10px;min-height:28px;font-size:13px;font-weight:600;text-align:left;}
        .ass-settings .ass-pick{margin-bottom:4px;text-align:left;}
        .ass-settings .ass-pick summary{display:flex;align-items:center;justify-content:space-between;height:34px;margin:0;padding:0 12px;border:1px solid var(--ass-line);border-radius:10px;background:#fff;font-size:13px;font-weight:600;list-style:none;}
        .ass-settings .ass-pick summary::-webkit-details-marker{display:none;}
        .ass-settings .ass-pick summary::after{content:"";width:7px;height:7px;margin-top:-4px;border:solid var(--ass-mut);border-width:0 2px 2px 0;transform:rotate(45deg);}
        .ass-settings .ass-pick-list{margin-top:4px;padding:6px;border:1px solid var(--ass-line);border-radius:10px;background:#fff;}
        .ass-settings .ass-pick-list label{display:flex;align-items:center;gap:9px;margin:0;padding:6px 8px;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer;}
        .ass-settings .ass-pick-list label:hover{background:var(--ass-blue-soft);}
        .ass-settings .ass-pick-list input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--ass-blue);}
        .ass-settings .ass-type input[type=number]{width:74px;height:23px;padding:0 4px;border-radius:7px;font-size:12px;}
        .ass-settings .ass-type b{font-size:12.5px;text-align:right;}

        /* Extension limits */
        .ass-drawer.ass-limits{width:min(640px,calc(100vw - 28px));}
        .ass-drawer.ass-limits .ass-table-wrap table{min-width:0;}
        .ass-limits form input[type=number]{width:100px;}
        #assExtensionSearch input{min-width:min(300px,100%);}

        /* Sign & stamp: the school's two pictures, and the document they are put on */
        .ass-drawer.ass-sign-pictures{width:min(640px,calc(100vw - 28px));}
        .ass-sign-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;}
        .ass-sign-card{padding:0 16px 16px;border:1px solid var(--ass-line);border-radius:14px;background:#fff;}
        .ass-sign-picture{display:flex;align-items:center;justify-content:center;height:150px;margin-bottom:12px;padding:10px;border:1px dashed #d5dbe8;border-radius:10px;}
        .ass-sign-picture img{max-width:100%;max-height:100%;}
        .ass-sign-back{z-index:1041;}
        .ass-drawer.ass-sign{display:flex;flex-direction:column;width:min(1100px,calc(100vw - 28px));height:calc(100vh - 28px);overflow:hidden;}
        .ass-sign-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:18px;margin-top:12px;}
        .ass-sign-area{display:flex;align-items:center;justify-content:center;min-height:0;padding:12px;overflow:hidden;border-radius:12px;background:#dfe4ee;}
        .ass-sign-page{position:relative;flex:none;isolation:isolate;background:#fff;box-shadow:0 2px 14px rgba(15,23,42,.18);user-select:none;-webkit-user-select:none;}
        .ass-sign-page canvas{display:block;width:100%;height:100%;}
        .ass-sign-mark{position:absolute;cursor:move;touch-action:none;outline:1px dashed #94a3b8;outline-offset:2px;}
        .ass-sign-mark img{display:block;width:100%;pointer-events:none;}
        /* like the server draws it: white paper around a signature does not cover the text (only the picture's parent can blend with the page) */
        .ass-sign-mark{mix-blend-mode:multiply;}
        .ass-sign-mark.ass-sign-selected,.ass-sign-mark:focus-visible{outline:2px solid var(--ass-blue);}
        .ass-sign-side{min-height:0;overflow-y:auto;}
        .ass-sign-side .ass-facts{margin-top:0;font-size:13px;}
        .ass-sign-pages{display:flex;flex-wrap:wrap;gap:6px;max-height:150px;padding:2px;overflow-y:auto;}
        .ass-sign-pages button{min-width:34px;height:34px;padding:0 6px;border:1px solid var(--ass-line);border-radius:9px;background:#fff;color:var(--ass-ink);font-size:13px;font-weight:600;}
        .ass-sign-pages .ass-sign-marked{border-color:var(--ass-green);background:#e0f8ef;}
        .ass-sign-pages [aria-pressed="true"]{box-shadow:0 0 0 2px var(--ass-blue);}
        .ass-scope .btn.ass-sign-save{position:sticky;bottom:0;width:100%;margin-top:14px;}

        /* Withdraw from School: the decision, the full detail and the agreement */
        .ass-scope .btn.ass-btn-purple{background:#7c3aed;border:1px solid #7c3aed;color:#fff;}
        .ass-drawer .ass-check{display:flex;gap:9px;align-items:flex-start;margin:12px 0;padding:12px 15px;border:1px solid #f7c9c9;border-radius:12px;background:#fdf0f0;font-weight:400;}
        .ass-drawer .ass-check input{flex:none;margin-top:3px;}
        .ass-drawer .ass-field{position:relative;display:block;margin:20px 0 12px;font-weight:400;}
        .ass-drawer .ass-field > span{position:absolute;z-index:1;top:-9px;left:12px;padding:0 6px;border-radius:4px;background:#fff;color:var(--ass-blue);font-size:12px;font-weight:700;}
        .ass-drawer .ass-field > span b{color:var(--ass-red);}
        .ass-drawer .ass-field input,.ass-drawer .ass-field select,.ass-drawer .ass-field textarea{display:block;width:100%;border:1.5px solid var(--ass-blue);border-radius:10px;padding:0 14px;background:#fff;font-family:inherit;font-size:14px;color:var(--ass-ink);}
        .ass-drawer .ass-field input,.ass-drawer .ass-field select{height:44px;}
        .ass-drawer .ass-field textarea{padding:12px 14px;}
        .ass-withdrawal-add{padding-top:0;}
        .ass-withdrawal-add .ass-drawer-head{align-items:center;margin:0 -30px;padding:14px 30px;background:var(--ass-blue);}
        .ass-withdrawal-add .ass-drawer-head h2{color:#fff;}
        .ass-withdrawal-add .ass-drawer-head .ass-drawer-close{background:rgba(255,255,255,.18);}
        .ass-withdrawal-add .ass-add-intro{margin:16px 0 0;font-weight:600;}
        .ass-withdrawal-add .ass-ask{align-items:center;}
        .ass-withdrawal-add .ass-ask .ass-field{flex:1 1 260px;margin-bottom:8px;}
        .ass-withdrawal-add .ass-ask .btn{margin-top:8px;}
        .ass-withdrawal .ass-actions-end{justify-content:flex-end;margin-top:20px;}
        .ass-drawer .ass-warning{margin-bottom:12px;padding:10px 14px;border:1px solid #f2e2b0;border-radius:12px;background:#fef8ec;color:#92400e;}
        .ass-drawer .ass-agreement{margin-top:12px;padding:20px 24px;border:1px solid var(--ass-line);border-radius:12px;background:#fff;font-size:13px;overflow-wrap:anywhere;}
        .ass-drawer .ass-agreement h3{text-align:center;font-size:16px;margin:0 0 12px;}
        .ass-drawer .ass-agreement h4{font-size:13px;font-weight:700;color:var(--ass-ink);margin:14px 0 4px;}
        .ass-drawer .ass-agreement p{margin:0;}
        .ass-drawer .ass-agreement th,.ass-drawer .ass-agreement td{padding:7px 11px;border:1px solid var(--ass-line);font-size:13px;}
        .ass-drawer .ass-agreement th{width:36%;letter-spacing:0;text-transform:none;white-space:normal;}
        .ass-drawer .ass-signatures{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;margin-top:18px;}
        .ass-drawer .ass-signature{margin:6px 0;padding:14px 0 5px;border-bottom:1px solid var(--ass-line);font:italic 20px Georgia,serif;color:var(--ass-ink);}

        /* Email Log */
        .ass-scope .ass-note{max-width:1200px;margin:12px 0 22px;padding:14px 18px;border:1px solid var(--ass-blue-line);border-radius:14px;background:var(--ass-blue-soft);color:#1e2f6b;}
        .ass-scope .ass-letter{margin-top:8px;padding:6px 22px 14px;border:1px solid var(--ass-line);border-top:4px solid #1f9d55;border-radius:12px;overflow-wrap:anywhere;}
        .ass-scope .ass-letter > div{margin:10px 0 0 !important;}
        .ass-scope .ass-mail-log td{overflow-wrap:anywhere;}

        @media (max-width:640px){
            .ass-scope .btn,.ass-scope .ass-tab,.ass-scope .ass-pill,.ass-scope input[type=text],.ass-scope input[type=number],.ass-scope input[type=date],.ass-scope select{min-height:44px;}
            .ass-scope .ass-filters label,.ass-scope .ass-filters input,.ass-scope .ass-filters select{width:100%;}
            .ass-scope .ass-filters .btn{flex:1;}
            .ass-scope .ass-cards{grid-template-columns:1fr 1fr;gap:10px;}
            .ass-scope .ass-card{padding:12px 14px;}
            .ass-scope .ass-table-wrap table{min-width:760px;}
            .ass-scope .ass-letter{padding:4px 12px 12px;}
            .ass-drawer{padding:18px 16px 22px;border-radius:20px;}
            .ass-sign-body{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto;gap:12px;}
            .ass-sign-side{max-height:38vh;}
            .ass-withdrawal-add{padding-top:0;}
            .ass-withdrawal-add .ass-drawer-head{margin:0 -16px;padding:12px 16px;}
            .ass-drawer-close{width:44px;height:44px;}
            .ass-drawer .ass-ask{flex-wrap:wrap;}
            .ass-drawer .ass-ask input,.ass-drawer .ass-ask select{flex:1 1 100%;width:100%;}
        }
    </style>`;
}

function getAdminStudentServicesPageContent(title) {
    return `
    <div class="ass-scope">
        ${assStyleContent()}
        <div class="ass-head">
            <span class="ass-head-icon" aria-hidden="true">🙋</span>
            <div class="ass-head-text">
                <h1 class="ass-title">${title} Requests</h1>
                <p class="ass-sub">Review, action and track every student request. Each action updates the student's journey and emails the student &amp; parent.</p>
            </div>
            <button type="button" id="assSettingsOpen" class="btn btn-light" hidden>Assignment settings</button>
            <button type="button" id="assLimitsOpen" class="btn btn-light" hidden>Extension limits</button>
            <button type="button" id="assSignPicturesOpen" class="btn btn-light" hidden>Sign &amp; stamp</button>
        </div>
        <div class="ass-tabs" role="tablist">
            <button type="button" class="ass-tab" role="tab" data-ass-tab="requests" aria-controls="assTab-requests" aria-selected="true">Requests</button>
            <button type="button" class="ass-tab" role="tab" data-ass-tab="documents" aria-controls="assTab-documents" aria-selected="false">Document Verification · <span id="assDocumentCount">0</span></button>
            <button type="button" class="ass-tab" role="tab" data-ass-tab="mails" aria-controls="assTab-mails" aria-selected="false">Email Log <span id="assMailCount"></span></button>
            <button type="button" class="ass-tab" role="tab" data-ass-tab="extensions" aria-controls="assTab-extensions" aria-selected="false">Extension Log <span id="assExtensionCount"></span></button>
        </div>
        <div id="assTab-requests" role="tabpanel">${assRequestsPageContent()}</div>
        <div id="assTab-documents" role="tabpanel" style="display:none">
            <h2 class="ass-heading">Document Verification</h2>
            <p class="ass-sub ass-sub-wide">Documents a student submits together are one request, and one admin gets all documents of a student. <b>Approve</b> verifies a document and notifies the student; <b>Reject</b> sends it back with the reason and the upload re-opens on the student's side. The student photo is optional — required only for Diploma orders.</p>
            <div id="assDocuments"><div class="ass-empty">Loading…</div></div>
        </div>
        <div id="assTab-mails" role="tabpanel" style="display:none">${assMailsPageContent()}</div>
        <div id="assTab-extensions" role="tabpanel" style="display:none">${assExtensionLogPageContent()}</div>
        <div id="assSettings"></div>
        <div id="assLimits"></div>
        <div id="assSignPictures"></div>
        <div id="assSign"></div>
        <div id="assWithdrawal"></div>
    </div>`;
}

/* state: assDocumentState of adminStudentServices.js */
function assDocumentsContent(state) {
    if (state.error) {
        return `<div class="ass-empty" role="alert">${assEscape(state.error)}
            <div class="mt-2"><button type="button" class="btn btn-light" data-ass-action="reload">Try again</button></div></div>`;
    }
    if (!state.requests.length) {
        return '<div class="ass-empty">Queue clear — nothing to verify 🎉</div>';
    }
    return `<div class="ass-table-wrap"><table>
        <thead><tr><th>Ref</th><th>Student</th><th>Assigned to</th><th>Documents</th></tr></thead>
        <tbody>${state.requests.map(function (request) { return assDocumentRequestContent(request, state); }).join('')}</tbody>
    </table></div>`;
}

/* what a student sent together: one row */
function assDocumentRequestContent(request, state) {
    return `<tr>
        <td class="ass-nowrap"><b>${assEscape(request.requestNo)}</b></td>
        <td><b>${assEscape(request.studentName)}</b><div class="ass-small">${assEscape(request.gradeName)}</div></td>
        <td>${assAssignedToContent(request, state.superAdmin)}</td>
        <td>${assRequestDocumentsContent(request.requestId, request.documents, state, state.canDecide)}</td>
    </tr>`;
}

// state of a document -> [the admins' words, colours]
var ASS_DOCUMENT_STATUS = {
    IN_VERIFICATION: ['AWAITING VERIFICATION', 'wait'],
    VERIFIED: ['VERIFIED', 'done'],
    REJECTED: ['SENT BACK', 'alert']
};

/* the documents of one request, in the tab and in the drawer. documents: AdminDocumentDTO list; state: assDocumentState */
function assRequestDocumentsContent(requestId, documents, state, canDecide) {
    var waiting = documents.filter(function (doc) { return doc.state === 'IN_VERIFICATION'; });
    var waitingIds = waiting.map(function (doc) { return doc.id; });
    return `<div data-ass-documents="${requestId}">
        ${documents.map(function (doc) { return assDocumentContent(doc, state, canDecide && doc.state === 'IN_VERIFICATION'); }).join('')}
        ${canDecide && waiting.length > 1 ? `<div class="ass-actions mt-2">
            <button type="button" class="btn btn-success" data-ass-action="approve-all" data-ids="${waitingIds.join(',')}">Approve all ${waiting.length}</button></div>` : ''}
    </div>`;
}

function assDocumentContent(doc, state, canDecide) {
    var status = ASS_DOCUMENT_STATUS[doc.state];
    return `<div class="ass-document" data-ass-document="${doc.id}">
        <div class="ass-document-name"><b>${assEscape(doc.name)}</b><div class="ass-small ass-file">📎 ${assEscape(doc.fileName)}</div>
            ${doc.rejectReason ? `<div class="ass-small">${assEscape(doc.rejectReason)}</div>` : ''}</div>
        <span class="ass-status ass-status-${status[1]}">${status[0]}</span>
        <div class="ass-actions">${canDecide && state.rejectingId === doc.id ? assRejectContent(state.rejectReasons) : assActionsContent(canDecide)}</div>
    </div>`;
}

function assActionsContent(canDecide) {
    return '<button type="button" class="btn btn-light" data-ass-action="view">View</button>'
        + (canDecide
            ? '<button type="button" class="btn btn-success" data-ass-action="approve">Approve</button>'
              + '<button type="button" class="btn btn-danger" data-ass-action="reject">Reject</button>'
            : '');
}

function assRejectContent(reasons) {
    return `<select name="reason" data-ass-with-other aria-label="Why is it sent back?"><option value="">Choose a reason</option>${Object.keys(reasons).map(function (code) {
        return `<option value="${code}">${assEscape(reasons[code])}</option>`;
    }).join('')}</select>
        ${assOtherContent('reason', '<input type="text" name="reasonOther" maxlength="300" placeholder="Write the reason" aria-label="The reason in your own words">')}
        <button type="button" class="btn btn-danger" data-ass-action="send-back">Send back</button>
        <button type="button" class="btn btn-light" data-ass-action="cancel">Cancel</button>`;
}
