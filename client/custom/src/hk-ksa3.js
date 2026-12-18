/* KSA Team logins: own menu, and Home always opens the Kurki Board instead of an empty dashboard */
(function () {
    var isKsa = false, n = 0;

    function toBoard() {
        var h = window.location.hash || '';
        if (isKsa && (h === '' || h === '#' || h === '#Home')) { window.location.hash = '#KsaHome'; }
    }
    window.addEventListener('hashchange', toBoard);

    (function go() {
        if (window.Espo && Espo.Ajax && n < 6) {
            n++;
            Espo.Ajax.getRequest('HotelKurki/Me').then(function (r) {
                if (!r || !r.ksa) { return; }
                isKsa = true;
                Espo.Ajax.postRequest('HotelKurki/KsaSetup', {}).then(function (s) {
                    if (s && s.changed) { window.location.hash = '#KsaHome'; window.location.reload(); return; }
                    toBoard();
                }, function (x) { if (x) { x.errorIsHandled = true; } toBoard(); });
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } if (n < 6) { setTimeout(go, 2500); } });
        } else if (n < 6) { n++; setTimeout(go, 1000); }
    })();
})();

/* on the Kurki Board only the "KSA Kurki Board" menu item stays highlighted, not "Rooms" as well */
(function () {
    setInterval(function () {
        if ((window.location.hash || '').indexOf('#CRoom/kurki') !== 0) { return; }
        var l = document.querySelectorAll('li[data-name="CRoom"], a.nav-link[data-name="CRoom"], a[href="#CRoom"]');
        for (var i = 0; i < l.length; i++) {
            l[i].classList.remove('active');
            var p = l[i].closest ? l[i].closest('li') : null;
            if (p) { p.classList.remove('active'); }
        }
    }, 300);
})();
