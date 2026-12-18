/* Role form helper: one button fills the KSA Team rights in the form. Nothing is saved until you press Save. */
(function () {
    var PRESET = {
        CRoom: {create: 'no', read: 'all', edit: 'all', delete: 'no'},
        CBooking: {create: 'no', read: 'all', edit: 'all', delete: 'no'},
        CHotelVoucher: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CHotel: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CGuest: {create: 'no', read: 'all', edit: 'no', delete: 'no'},
        CRoomMove: {create: 'yes', read: 'all', edit: 'no', delete: 'no'},
        CHousekeeping: {create: 'no', read: 'all', edit: 'all', delete: 'no'}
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
        btn.style.background = '#1a7a43';
    }

    function tick() {
        if (!/^#Role\/(edit|create)/.test(location.hash)) { return; }
        if (document.getElementById('hk-role-preset') || !document.querySelector('select[data-name="CRoom"]')) { return; }
        var b = document.createElement('button');
        b.id = 'hk-role-preset'; b.type = 'button';
        b.textContent = 'FILL KSA TEAM RIGHTS (then press Save)';
        b.style.cssText = 'display:block;margin:10px 0;background:#0b2a5b;color:#f3d98b;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer';
        b.onclick = function () { b.disabled = true; apply(b); };
        var host = document.querySelector('.record .detail-button-container, .detail .record') || document.querySelector('.record') || document.body;
        host.insertBefore(b, host.firstChild);
    }
    setInterval(tick, 700);
})();
