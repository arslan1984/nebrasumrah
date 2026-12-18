define('custom:views/dashlets/agent-home4', ['views/dashlets/abstract/base'], function (Dep) {

    return Dep.extend({

        name: 'AgentHome',

        templateContent: '<div class="hk-ah"><div class="ld">Loading your dashboard…</div></div>',

        css: function () {
            if ($('#hk-ah-css').length) { return; }
            $('head').append('<style id="hk-ah-css">' +
                '.grid-stack-item[data-name="AgentHome"]{height:auto}' +
                '.grid-stack-item[data-name="AgentHome"] .dashlet,.grid-stack-item[data-name="AgentHome"] .dashlet-body{height:auto!important;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;overflow:visible}' +
                '.grid-stack-item[data-name="AgentHome"] .panel-heading{display:none!important}' +
                '.hk-ah{font-family:inherit;color:#10243f}.hk-ah .ld{padding:30px;color:#6b7c93}' +
                '.hk-ah .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;border-bottom:4px solid #d9b25f;color:#fff;padding:22px 28px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}' +
                '.hk-ah .hero small{color:#d9b25f;letter-spacing:.14em;font-weight:700;font-size:11px;text-transform:uppercase}' +
                '.hk-ah .hero h2{margin:4px 0 2px;font-size:26px;font-weight:800;color:#fff}.hk-ah .hero p{margin:0;color:#c6d3ea;font-size:13px}' +
                '.hk-ah .hero .code{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:20px;padding:6px 16px;color:#f3d98b;font-weight:800;font-size:13px;white-space:nowrap}' +
                '.hk-ah .gr{display:grid;gap:14px;margin-top:14px}.hk-ah .r3{grid-template-columns:repeat(3,1fr)}.hk-ah .r4{grid-template-columns:repeat(4,1fr)}' +
                '@media(max-width:900px){.hk-ah .r3,.hk-ah .r4{grid-template-columns:repeat(2,1fr)}}@media(max-width:560px){.hk-ah .r3,.hk-ah .r4{grid-template-columns:1fr}}' +
                '.hk-ah .cd{background:#fff;border:1px solid #e1e8f3;border-radius:14px;padding:16px 18px;box-shadow:0 4px 14px rgba(11,42,91,.06)}' +
                '.hk-ah .cd .lb{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#6b7c93;font-weight:700}' +
                '.hk-ah .cd .v{font-size:26px;font-weight:800;color:#0b2a5b;margin-top:6px;line-height:1.1}.hk-ah .cd .v small{font-size:13px;color:#8a9ab0;font-weight:700;margin-left:4px}' +
                '.hk-ah .cd .ft{font-size:12px;color:#6b7c93;margin-top:8px}' +
                '.hk-ah .bar{height:8px;border-radius:8px;background:#e8eef7;margin-top:10px;overflow:hidden}.hk-ah .bar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#d9b25f,#b88a2c)}.hk-ah .bar i.hi{background:linear-gradient(90deg,#e0803b,#c0392b)}' +
                '.hk-ah .act{display:flex;align-items:center;gap:14px;cursor:pointer;transition:transform .12s,box-shadow .12s}.hk-ah .act:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(11,42,91,.14)}' +
                '.hk-ah .act .ic{width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;display:flex;align-items:center;justify-content:center;font-size:19px;flex:0 0 auto}' +
                '.hk-ah .act b{display:block;font-size:14px;color:#0b2a5b}.hk-ah .act span{font-size:12px;color:#6b7c93}' +
                '.hk-ah h4{margin:20px 2px 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#6b7c93;font-weight:800}' +
                '.hk-ah .st{text-align:center;cursor:pointer}.hk-ah .st .v{font-size:30px}.hk-ah .st.dr .v{color:#6b7c93}.hk-ah .st.pe .v{color:#b88a2c}.hk-ah .st.ap .v{color:#1e8e5a}.hk-ah .st.ca .v{color:#b0413e}' +
                '.hk-ah .note{margin-top:14px;font-size:12px;color:#6b7c93;text-align:center}</style>');
        },

        afterRender: function () {
            if (!window.hkFitGrid) {
                    /* the dashboard page is exactly as tall as its dashlets: never a long empty scroll below them */
                    window.hkFitGrid = function () {
                        var g = document.querySelector('.home-content .grid-stack, .dashlets.grid-stack');
            
                        if (!g) { return false; }
            
                        var top = g.getBoundingClientRect().top, max = 0;
            
                        g.querySelectorAll(':scope > .grid-stack-item').forEach(function (i) {
                            max = Math.max(max, i.getBoundingClientRect().bottom - top);
                        });
            
                        if (max > 0) {
                            var h = Math.ceil(max + 12) + 'px';
            
                            if (g.style.height !== h) { g.style.setProperty('height', h, 'important'); }
                        }
            
                        return true;
                    };
            
                    window.hkWatchGrid = function () {
                        if (window.__hkGridTimer) { return; }
            
                        window.__hkGridTimer = setInterval(function () {
                            if (!window.hkFitGrid() && !/#Home|^$|#$/.test(location.hash)) {
                                clearInterval(window.__hkGridTimer);
                                window.__hkGridTimer = null;
                            }
                        }, 600);
                    };
                }
            window.hkWatchGrid();
            var self = this, $r = this.$el.find('.hk-ah');
            this.css();
            $r.on('click', '[data-go]', function () { window.location.hash = $(this).data('go'); });
            var nf = function (n) { return Number(n || 0).toLocaleString('en-US', {maximumFractionDigits: 0}); };
            var esc = function (t) { return $('<div>').text(t == null ? '' : t).html(); };

            Espo.Ajax.getRequest('AgentPortal/Home').then(function (d) {
                var a = d.agent, c = d.can, v = d.vouchers, h = '';
                var owed = a.balancePkr, lim = a.creditLimit, pct = lim > 0 ? Math.max(0, Math.min(100, Math.round(owed / lim * 100))) : 0;
                var avail = lim > 0 ? Math.max(lim - owed, 0) : null;
                h += '<div class="hero"><div><small>Agent Portal</small><h2>' + esc(a.name) + '</h2><p>' + (a.contact ? 'Welcome, ' + esc(a.contact) + ' • ' : '') + 'Nebras Umrah | Tickets | Hotels | Transport</p></div>' + (a.code ? '<span class="code">Agent ' + esc(a.code) + '</span>' : '') + '</div>';

                h += '<div class="gr r3">' +
                    '<div class="cd"><div class="lb">Outstanding (PKR)</div><div class="v">' + nf(owed) + '<small>PKR</small></div><div class="ft">Amount you owe us in rupees</div></div>' +
                    '<div class="cd"><div class="lb">Outstanding (SAR)</div><div class="v">' + nf(a.balanceSar) + '<small>SAR</small></div><div class="ft">Visa, hotels &amp; ziarat in riyals</div></div>' +
                    '<div class="cd"><div class="lb">Credit available</div><div class="v">' + (avail === null ? 'No limit' : nf(avail) + '<small>PKR</small>') + '</div>' +
                    (lim > 0 ? '<div class="bar"><i class="' + (pct >= 85 ? 'hi' : '') + '" style="width:' + pct + '%"></i></div><div class="ft">' + pct + '% of your ' + nf(lim) + ' limit used</div>' : '<div class="ft">Ask the office to set a limit</div>') + '</div></div>';

                var acts = [];
                if (c.packages) { acts.push(['#CPackage/live', 'fa-kaaba', 'Umrah Packages', 'See what is open and book']); }
                if (c.groups) { acts.push(['#CAirGroup/live', 'fa-plane', 'Live Groups', 'Open group seats']); }
                if (c.vouchers) { acts.push(['#CHotelVoucher/create', 'fa-file-signature', 'New Travel Voucher', 'Make your own voucher']); }
                acts.push(['#CAgentLedger', 'fa-file-invoice-dollar', 'My Statement', 'Ledger and payments']);
                h += '<h4>Quick actions</h4><div class="gr r4">' + acts.map(function (x) { return '<div class="cd act" data-go="' + x[0] + '"><div class="ic"><i class="fas ' + x[1] + '"></i></div><div><b>' + x[2] + '</b><span>' + x[3] + '</span></div></div>'; }).join('') + '</div>';

                if (c.vouchers) {
                    h += '<h4>My travel vouchers</h4><div class="gr r4">' +
                        [['dr', 'Draft', v.draft], ['pe', 'Pending approval', v.pending], ['ap', 'Approved', v.approved], ['ca', 'Cancelled', v.cancelled]].map(function (x) { return '<div class="cd st ' + x[0] + '" data-go="#CHotelVoucher"><div class="v">' + x[2] + '</div><div class="lb">' + x[1] + '</div></div>'; }).join('') + '</div>' +
                        '<div class="note">You can cancel a voucher until the office approves it. After approval please contact us.</div>';
                }
                if (c.groups || c.packages) {
                    h += '<h4>My bookings</h4><div class="gr r3">' +
                        (c.packages ? '<div class="cd st" data-go="#CPackageBooking"><div class="v">' + d.packageBookings + '</div><div class="lb">Umrah package bookings</div></div>' : '') +
                        (c.groups ? '<div class="cd st" data-go="#CGroupBooking"><div class="v">' + d.groupBookings + '</div><div class="lb">Group bookings</div></div>' : '') + '</div>';
                }
                $r.html(h);
                /* the dashlet is exactly as tall as its content */
                var fit = function () {
                    var it = $r.closest('.grid-stack-item');
                    if (it.length) { it[0].style.setProperty('height', Math.ceil($r[0].scrollHeight + 16) + 'px', 'important'); }
                    if (window.hkFitGrid) { window.hkFitGrid(); }
                };
                setTimeout(fit, 150); setTimeout(fit, 700); setTimeout(fit, 1800);
            }).catch(function () { $r.html('<div class="ld">Your dashboard could not be loaded. Please contact the office.</div>'); });
        }
    });
});
