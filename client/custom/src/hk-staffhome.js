/* Office staff (Pakistan Office, KSA excluded, Accounts, Transport, Housekeeping): opening Home goes straight to their own dashboard
   instead of the empty default Home. Admins, agents and sub admins are not affected (the dashboard request is refused for them). */
(function () {
    'use strict';
    var state = 0, busy = false; // 0 unknown, 1 staff, -1 not staff

    function onHome() {
        var h = window.location.hash || '';
        return h === '' || h === '#' || h === '#Home';
    }

    function check() {
        if (!onHome() || busy || state === -1 || !window.Espo || !Espo.Ajax) { return; }
        if (state === 1) { window.location.hash = '#StaffDash'; return; }
        busy = true;
        Espo.Ajax.getRequest('StaffDash/Data').then(function (r) {
            busy = false;
            if (r && !r.admin) { state = 1; if (onHome()) { window.location.hash = '#StaffDash'; } } else { state = -1; }
        }, function (x) {
            busy = false; state = -1;
            if (x) { x.errorIsHandled = true; }
        });
    }

    // one entry only: hide the separate "My Dashboard" item and keep "Home" highlighted while the staff dashboard is open
    function tidy() {
        if (state !== 1) { return; }
        var dash = document.querySelectorAll('.navbar a[href="#StaffDash"], #navbar a[href="#StaffDash"]');
        dash.forEach(function (a) {
            var li = a.closest('li') || a;
            li.style.display = 'none';
            li.classList.remove('active');
        });
        var onDash = (window.location.hash || '').indexOf('#StaffDash') === 0;
        document.querySelectorAll('.navbar a[data-name="Home"], .navbar a[href="#Home"], .navbar a[href="#"], #navbar a[data-name="Home"], #navbar a[href="#Home"], #navbar a[href="#"]').forEach(function (a) {
            if (/home|dashboard/i.test(a.textContent) && !/my dashboard/i.test(a.textContent)) {
                var li = a.closest('li') || a;
                var lab = a.querySelector('.nav-link-text, .item-text, span:not(.fas):not(.far)') || a;
                if (lab.children.length === 0 && /^\s*home\s*$/i.test(lab.textContent)) { lab.textContent = 'Dashboard'; }
                li.classList.toggle('active', onDash || onHome());
                a.classList.toggle('active', onDash || onHome());
            }
        });
    }
    setInterval(tidy, 400);

    window.addEventListener('hashchange', function () { setTimeout(check, 50); });
    setTimeout(check, 1800);
}());
