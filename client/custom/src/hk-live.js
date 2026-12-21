/* HKLIVE197: live refresh. Every open screen asks the server one tiny question every 10 seconds ("did anything change?")
   and reloads only the part that changed, in place: filters, sort, scroll and open pop-ups stay as they are.
   It waits while a pop-up is open or something is being typed, and catches up straight after. */
(function () {
    if (window.__hkLive) { return; }
    var EVERY = 10000, URL = '?entryPoint=LiveSignal';
    var H = window.__hkLive = {subs: [], sig: null, busyPolling: false, ok: false};
    var LIST = {CPackageBooking: 1, CGroupBooking: 1, CHotelVoucher: 1, CPackage: 1, CPackageLot: 1, CAirGroup: 1, CSeatLot: 1, CPayment: 1, CBooking: 1, CRoom: 1, CAgentLedger: 1, CTravelAgent: 1, CTransportTrip: 1};

    function css() {
        if (document.getElementById('hk-live-css')) { return; }
        var s = document.createElement('style'); s.id = 'hk-live-css';
        s.textContent = '#hk-live{position:fixed;left:12px;bottom:10px;z-index:900;display:flex;align-items:center;gap:6px;background:#0b2a5b;color:#f3d98b;border-radius:999px;padding:3px 10px;font-size:11px;line-height:16px;opacity:.88;pointer-events:none}' +
            '#hk-live i{width:7px;height:7px;border-radius:50%;background:#3fbf7f;display:inline-block;animation:hkpl 1.6s infinite}#hk-live.off i{background:#b9b9b9;animation:none}' +
            '@keyframes hkpl{0%,100%{opacity:1}50%{opacity:.35}}' +
            '@keyframes hkfl{0%{background-color:#f6dc8a}100%{background-color:transparent}}' +
            'tr.hk-flash>td,.hk-flash.hk-card{animation:hkfl 2.4s ease-out}' +
            '@media print{#hk-live{display:none!important}}';
        document.head.appendChild(s);
    }

    function pill(ok) {
        css();
        var p = document.getElementById('hk-live');
        if (!p) { p = document.createElement('div'); p.id = 'hk-live'; document.body.appendChild(p); }
        p.className = ok ? '' : 'off';
        var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
        p.innerHTML = '<i></i>' + (ok ? 'Live · updated ' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()) : 'Reconnecting…');
    }

    /* something is open in front, or being typed: wait */
    function busy() {
        if (document.querySelector('.modal-dialog, #hk-pd, .hk-pop, .hk-modal')) { return true; }
        var a = document.activeElement;
        if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio' && a.type !== 'button' && a.type !== 'search' && !(a.closest && a.closest('.search-container, .filter-container, #hk-hf'))) { return true; }
        if (a && a.isContentEditable) { return true; }
        return false;
    }

    /* view: any Espo view; scopes: kinds of record it shows; fn: reloads it; once per view */
    H.watch = function (view, scopes, fn) {
        if (!view || view.__hkLw) { return; }
        view.__hkLw = 1;
        H.subs.push({v: view, s: scopes, f: fn, pending: false});
    };

    function alive(s) {
        var v = s.v;
        if (v.isRemoved && v.isRemoved()) { return false; }
        return !v.el || document.body.contains(v.el);
    }

    function run(s) {
        s.pending = false;
        try { s.f(); } catch (e) {}
    }

    function poll() {
        if (H.busyPolling || document.hidden) { return; }
        H.busyPolling = true;
        fetch(URL, {credentials: 'same-origin', cache: 'no-store', headers: {'X-Requested-With': 'XMLHttpRequest'}}).then(function (r) {
            if (!r.ok) { throw new Error('x'); }
            return r.json();
        }).then(function (j) {
            H.busyPolling = false; H.ok = true; H.seen = true; pill(true);
            var sig = (j && j.sig) || {}, old = H.sig, changed = {};
            H.sig = sig;
            if (old) { Object.keys(sig).forEach(function (k) { if (old[k] !== sig[k] && sig[k] !== 'x') { changed[k] = 1; } }); }
            H.subs = H.subs.filter(alive);
            var wait = busy();
            H.subs.forEach(function (s) {
                var hit = s.s.some(function (k) { return changed[k]; });
                if (hit) { s.pending = true; }
                if (s.pending && !wait) { run(s); }
            });
        }).catch(function () {
            H.busyPolling = false; H.ok = false;
            /* never signed in (public landing page, login page): stay silent and stop asking */
            if (!H.seen) { var p0 = document.getElementById('hk-live'); if (p0) { p0.remove(); } if (++H.fails >= 2) { clearInterval(H.iv); } return; }
            pill(false);
        });
    }

    H.fails = 0; H.seen = false;
    H.iv = setInterval(poll, EVERY);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { setTimeout(poll, 300); } });
    setTimeout(poll, 2500);

    /* ---- every standard list and record screen of the CRM ---- */
    function snap(c) { var m = {}; (c.models || []).forEach(function (x) { m[x.id] = x.get('modifiedAt') || ''; }); return m; }

    function refreshList(v) {
        var c = v.collection;
        if (!c || !c.fetch || (c.isBeingFetched && c.isBeingFetched())) { return; }
        if (v.checkedList && v.checkedList.length) { v.__hkLs = 1; H.subs.forEach(function (s) { if (s.v === v) { s.pending = true; } }); return; }
        if (v.$el && v.$el.find('.inline-edit-mode').length) { return; }
        var before = snap(c), first = !Object.keys(before).length;
        var p = c.fetch();
        Promise.resolve(p).then(function () {
            setTimeout(function () {
                if (first || !v.$el) { return; }
                (c.models || []).forEach(function (x) {
                    if (before[x.id] === undefined || before[x.id] !== (x.get('modifiedAt') || '')) {
                        var tr = v.$el.find('tr[data-id="' + x.id + '"]')[0];
                        if (tr) { tr.classList.remove('hk-flash'); void tr.offsetWidth; tr.classList.add('hk-flash'); }
                    }
                });
            }, 350);
        });
    }

    function watchList(v) {
        var sc = v.scope || (v.collection && v.collection.entityType);
        if (!sc || !LIST[sc]) { return; }
        H.watch(v, [sc], function () { refreshList(v); });
    }

    function watchDetail(v) {
        var sc = v.scope || (v.model && v.model.entityType);
        if (!sc || !LIST[sc] || !v.model || v.model.isNew()) { return; }
        H.watch(v, [sc], function () {
            if (v.mode && v.mode !== 'detail') { return; }
            if (v.$el && v.$el.find('.inline-edit-mode').length) { return; }
            v.model.fetch();
        });
    }

    function patch(Cls, fn) {
        if (!Cls || !Cls.prototype || Cls.prototype.__hkLv) { return; }
        Cls.prototype.__hkLv = true;
        var ar = Cls.prototype.afterRender;
        Cls.prototype.afterRender = function () { var r = ar ? ar.apply(this, arguments) : undefined; try { fn(this); } catch (e) {} return r; };
    }

    var tries = 0;
    (function boot() {
        if (typeof require === 'function' && window.Espo && Espo.loader) {
            try {
                require(['views/record/list'], function (L) { patch(L, watchList); });
                require(['views/record/detail'], function (D) { patch(D, watchDetail); });
                return;
            } catch (e) {}
        }
        if (tries++ < 50) { setTimeout(boot, 300); }
    })();
})();
