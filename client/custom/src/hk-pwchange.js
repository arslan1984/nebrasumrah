/* First sign-in: a person who was given a temporary password must choose their own before using the app.
   Also: everyone except the admin has "Last Viewed" and "About" removed from the three-dots menu. */
(function () {
    var shown = false, busy = false;

    var css = document.createElement('style');
    css.textContent =
        '#hk-pw{position:fixed;inset:0;z-index:100000;background:rgba(6,24,56,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;font-family:"Segoe UI",Inter,system-ui,sans-serif}' +
        '#hk-pw .bx{width:440px;max-width:100%;background:#fff;border:1.5px solid #d9b25f;border-radius:20px;box-shadow:0 30px 80px rgba(6,24,56,.5);overflow:hidden}' +
        '#hk-pw .hd{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:16px 22px;font-weight:700;font-size:16px;letter-spacing:.02em;border-bottom:3px solid #d9b25f}' +
        '#hk-pw .bd{padding:20px 22px 22px;color:#0b2a5b;font-size:14px}' +
        '#hk-pw p{margin:0 0 12px;line-height:1.5}' +
        '#hk-pw label{display:block;margin:12px 0 4px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:#4a5f86}' +
        '#hk-pw input{width:100%;height:42px;border:1.5px solid #cfd8e6;border-radius:10px;padding:0 12px;font-size:15px;box-sizing:border-box;text-transform:none!important;color:#0b2a5b}' +
        '#hk-pw input:focus{outline:2px solid #d9b25f;border-color:#d9b25f}' +
        '#hk-pw input.bad{border-color:#c62828;box-shadow:0 0 0 3px rgba(198,40,40,.15)}' +
        '#hk-pw .msg{min-height:18px;margin-top:10px;font-size:13px;color:#c62828;font-weight:600}' +
        '#hk-pw .row{display:flex;gap:10px;margin-top:16px}' +
        '#hk-pw button{flex:1;height:46px;border-radius:999px;font-weight:700;font-size:14px;cursor:pointer;border:0}' +
        '#hk-pw .go{background:linear-gradient(135deg,#f3d98b,#d9b25f);color:#0b2a5b;box-shadow:0 8px 20px rgba(217,178,95,.4)}' +
        '#hk-pw .out{background:#fff;color:#0b2a5b;border:1.5px solid #d9b25f;flex:0 0 120px}';
    css.textContent += 'body.hk-nonadmin li:has(>a[data-name="lastViewed"]),body.hk-nonadmin li:has(>a[data-name="about"]),body.hk-nonadmin a[data-name="lastViewed"],body.hk-nonadmin a[data-name="about"]{display:none!important}';
    document.head.appendChild(css);

    function build() {
        var d = document.createElement('div');
        d.id = 'hk-pw';
        d.innerHTML = '<div class="bx"><div class="hd">Choose your own password</div><div class="bd">' +
            '<p>You signed in with a temporary password. For your security, please set a password only you know before you continue.</p>' +
            '<label>New password (at least 8 characters)</label><input type="password" class="hk-nocaps" data-f="new" autocomplete="new-password">' +
            '<label>Repeat new password</label><input type="password" class="hk-nocaps" data-f="rep" autocomplete="new-password">' +
            '<div class="msg"></div><div class="row"><button type="button" class="out">Log out</button><button type="button" class="go">Save password</button></div></div></div>';
        document.body.appendChild(d);

        var q = function (f) { return d.querySelector('[data-f=' + f + ']'); }, msg = d.querySelector('.msg');
        var bad = function (f, t) { msg.textContent = t; d.querySelectorAll('input').forEach(function (i) { i.classList.remove('bad'); }); if (f) { q(f).classList.add('bad'); q(f).focus(); } };

        d.querySelector('.out').addEventListener('click', function () { try { Espo.Ajax.postRequest('App/action/logout'); } catch (e) { /* ignore */ } location.reload(); });
        d.querySelector('.go').addEventListener('click', function () {
            if (busy) { return; }
            var cur = '', nw = q('new').value, rep = q('rep').value;
            if (nw.length < 8) { return bad('new', 'The new password needs at least 8 characters.'); }
            if (nw === cur) { return bad('new', 'Choose a different password from the temporary one.'); }
            if (nw !== rep) { return bad('rep', 'The two new passwords do not match.'); }
            busy = true; bad(null, '');
            Espo.Ajax.postRequest('HkPassword/Change', {current: cur, password: nw}).then(function () {
                msg.style.color = '#1b7a3a'; msg.textContent = 'Password saved.';
                setTimeout(function () { location.reload(); }, 700);
            }, function (xhr) {
                busy = false;
                var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : '';
                if (xhr) { xhr.errorIsHandled = true; }
                bad(/temporary/i.test(m || '') ? 'cur' : 'new', m || 'Could not save the password. Try again.');
            });
        });
        d.addEventListener('keydown', function (e) { if (e.key === 'Enter') { d.querySelector('.go').click(); } });
        setTimeout(function () { q('new').focus(); }, 100);
    }

    function check() {
        var on = document.body && document.body.classList.contains('has-navbar') && window.Espo && Espo.Ajax;
        if (!on) { shown = false; return; }
        if (shown || document.getElementById('hk-pw')) { return; }
        shown = true;
        Espo.Ajax.getRequest('App/user').then(function (r) {
            if (r && r.user && !(r.user.isAdmin || r.user.type === 'admin' || r.user.type === 'super-admin')) { document.body.classList.add('hk-nonadmin'); }
            if (r && r.user && r.user.hkMustChange) { build(); }
        }, function () { shown = false; });
    }

    setInterval(check, 1500);
})();
