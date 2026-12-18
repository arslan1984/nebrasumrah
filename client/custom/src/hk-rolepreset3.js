/* Role form helper: one button fills the KSA Team rights in the form. Nothing is saved until you press Save. */
(function () {
    var PRESET = {
        CRoom: {create: 'no', read: 'all', edit: 'all', delete: 'no'},
        CBooking: {create: 'no', read: 'all', edit: 'all', delete: 'no'},
        CHotelVoucher: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CHotel: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CGuest: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CRoomMove: {create: 'yes', read: 'all', edit: 'no', delete: 'no'},
        CHousekeeping: {create: 'no', read: 'all', edit: 'all', delete: 'no'},
        Housekeeping: {}
    };

    function fire(el) { el.dispatchEvent(new Event('change', {bubbles: true})); }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    async function apply(btn) {
        var done = [], missing = [];
        for (var scope in PRESET) {
            var acc = document.querySelector('select[data-name="' + scope + '"]');
            if (!acc) { missing.push(scope); continue; }
            acc.value = 'enabled'; fire(acc);
            await wait(250);
            var p = PRESET[scope];
            for (var pass = 0; pass < 2; pass++) {
                for (var k of ['create', 'read', 'edit', 'delete']) {
                    var s = document.querySelector('select[data-name="' + scope + '-' + k + '"]');
                    if (s && [].some.call(s.options, function (o) { return o.value === p[k]; })) { s.value = p[k]; fire(s); }
                    await wait(150);
                }
            }
            done.push(scope);
        }
        btn.textContent = 'Filled ' + done.length + ' rows. Now press Save at the top.' + (missing.length ? ' Not found: ' + missing.join(', ') : '');
        btn.style.background = '#1a7a43'; try { window.scrollTo(0, 0); } catch (e) {}
    }

    function tick() {
        if (!/^#Role\/(edit|create)/.test(location.hash)) { var o = document.getElementById('hk-role-preset'); if (o) { o.remove(); } return; }
        if (document.getElementById('hk-role-preset') || !document.querySelector('select[data-name="CRoom"]')) { return; }
        var b = document.createElement('button');
        b.id = 'hk-role-preset'; b.type = 'button';
        b.textContent = 'FILL KSA TEAM RIGHTS (then press Save)';
        b.style.cssText = 'position:fixed;right:24px;bottom:24px;z-index:3000;background:#0b2a5b;color:#f3d98b;border:2px solid #d9b25f;border-radius:14px;padding:14px 20px;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 10px 30px rgba(7,29,66,.45)';
        b.onclick = function () { b.disabled = true; apply(b); };
        document.body.appendChild(b);
    }
    setInterval(tick, 700);
})();
