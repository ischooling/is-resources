/*
 * careersAdmin.js
 * Dashboard page "Careers Admin": one button that opens the Hiring Management System (careers site)
 * already signed in. The server makes a one-minute, single-use ticket for whoever is signed in here
 * (taken from the access token); the careers site lets them in only if an administrator has added
 * them as hiring staff there.
 * Shared: callCommonAjax / showMessageTheme2, globals APP_BASE_URL / API_VERSION.
 */

function careersAdminApi() {
    var u = APP_BASE_URL + API_VERSION + 'hiring-sso/ticket';
    var i = u.indexOf('://');
    return i < 0 ? u.replace(/\/{2,}/g, '/') : u.substring(0, i + 3) + u.substring(i + 3).replace(/\/{2,}/g, '/');
}

function getCareersAdminPageContent(title) {
    return `
    <div class="custom-field-scope cad-scope">
        <style>
            .cad-scope .cad-card{max-width:640px;margin:24px auto;padding:32px;border:1px solid #e6e8f0;border-radius:16px;background:#fff;text-align:center;box-shadow:0 10px 28px -14px rgba(16,24,64,.18);}
            .cad-scope .cad-icon{width:56px;height:56px;border-radius:14px;background:#e8f2ff;color:#007eff;display:inline-flex;align-items:center;justify-content:center;font-size:24px;}
            .cad-scope h3{margin:16px 0 6px;font-size:20px;font-weight:600;color:#2b2f42;}
            .cad-scope p{margin:0 auto;max-width:460px;font-size:14px;line-height:1.6;color:#6a7086;}
            .cad-scope .cad-btn{margin-top:20px;padding:11px 22px;border:0;border-radius:999px;background:#007eff;color:#fff;font-size:15px;font-weight:600;cursor:pointer;}
            .cad-scope .cad-btn:disabled{opacity:.6;cursor:default;}
            .cad-scope .cad-note{margin-top:14px;font-size:12px;color:#9096ab;}
            .cad-scope .cad-msg{margin-top:14px;font-size:13px;color:#b42318;}
        </style>
        <div class="cad-card">
            <span class="cad-icon"><i class="fa fa-briefcase"></i></span>
            <h3>${title || 'Careers Admin'}</h3>
            <p>Post jobs, review applications, book interviews and send offer letters in the hiring system. It opens in a new tab and signs you in for you.</p>
            <button type="button" class="cad-btn" id="cadOpenBtn" onclick="careersAdminOpen()"><i class="fa fa-external-link"></i>&nbsp; Open Careers Admin</button>
            <div class="cad-msg" id="cadMsg" style="display:none;"></div>
            <div class="cad-note">Only people added as hiring staff can sign in. Ask a hiring administrator if you need access.</div>
        </div>
    </div>`;
}

function initCareersAdmin() {
    $('#dashboardContentInHTML').html(getCareersAdminPageContent('Careers Admin'));
}

function careersAdminOpen() {
    var btn = document.getElementById('cadOpenBtn');
    var msg = document.getElementById('cadMsg');
    msg.style.display = 'none';
    // Open the tab right away (inside the click) so the browser does not block it as a pop-up;
    // it is pointed at the careers site once the ticket arrives.
    var tab = window.open('about:blank', '_blank');
    btn.disabled = true;
    var fail = function (text) {
        if (tab) { tab.close(); }
        msg.textContent = text;
        msg.style.display = 'block';
    };
    callCommonAjax({ method: 'POST', url: careersAdminApi(), body: {}, global: true, showMessage: false })
        .then(function (res) {
            if (res && res.status === 'SUCCESS' && res.details && res.details.url) {
                if (tab) { tab.opener = null; tab.location.replace(res.details.url); } else { window.location.href = res.details.url; }
            } else {
                fail((res && res.message) || 'Could not open Careers Admin. Please try again.');
            }
        })
        .catch(function () { fail('Could not open Careers Admin. Please try again.'); })
        .finally(function () { btn.disabled = false; });
}
