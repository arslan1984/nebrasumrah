/* KSA Team logins: own menu and they land on the Kurki Board instead of an empty dashboard */
(function () {
    var n = 0;
    (function go() {
        var h = window.location.hash || '';
        if (window.Espo && Espo.Ajax && n < 6) {
            n++;
            Espo.Ajax.getRequest('HotelKurki/Me').then(function (r) {
                if (!r || !r.ksa) { return; }
                Espo.Ajax.postRequest('HotelKurki/KsaSetup', {}).then(function (s) {
                    if (s && s.changed) { window.location.hash = '#CRoom/kurki'; window.location.reload(); return; }
                    if (h === '' || h === '#' || h === '#Home') { window.location.hash = '#CRoom/kurki'; }
                }, function (x) { if (x) { x.errorIsHandled = true; } });
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } if (n < 6) { setTimeout(go, 2500); } });
        } else if (n < 6) { n++; setTimeout(go, 1000); }
    })();
})();
