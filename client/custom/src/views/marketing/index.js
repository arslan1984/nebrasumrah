define('custom:views/marketing/index', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-mkt-host"></div>',

        setup: function () {
            this.days = 30;
            this.data = null;
            this.wait(this.load());
        },

        load: function () {
            return Espo.Ajax.getRequest('Marketing/Summary', {days: this.days}).then(function (d) { this.data = d; }.bind(this));
        },

        esc: function (v) {
            return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; });
        },

        money: function (n) { return 'PKR ' + Math.round(n || 0).toLocaleString('en-US'); },

        afterRender: function () {
            this.draw();
            var self = this;
            this.$el.off('click.mkt').on('click.mkt', '[data-days]', function () {
                self.days = +this.getAttribute('data-days');
                self.load().then(function () { self.draw(); });
            });
        },

        table: function (title, hint, rows) {
            var e = this.esc.bind(this), m = this.money;
            if (!rows || !rows.length) { return '<div class="blk"><h3>' + title + '</h3><p class="hint">' + hint + '</p><p class="none">Nothing yet for this period.</p></div>'; }
            return '<div class="blk"><h3>' + title + '</h3><p class="hint">' + hint + '</p><div class="tw"><table><thead><tr><th>Name</th><th>Leads</th><th>Booked</th><th>Unfinished</th><th>Booking value</th><th>Booked %</th></tr></thead><tbody>' +
                rows.map(function (r) { return '<tr><td><b>' + e(r.name) + '</b></td><td>' + r.leads + '</td><td>' + r.booked + '</td><td>' + r.unfinished + '</td><td>' + m(r.value) + '</td><td>' + (r.leads ? Math.round(r.booked * 100 / r.leads) : 0) + '%</td></tr>'; }).join('') +
                '</tbody></table></div></div>';
        },

        draw: function () {
            var d = this.data, e = this.esc.bind(this), host = this.$el.find('.hk-mkt-host');
            if (!d) { return; }
            var t = d.total, self = this;
            var max = Math.max.apply(null, d.daily.map(function (x) { return x.leads; }).concat([1]));
            var css = '<style>.hkm{padding:6px 4px 40px;color:#0b2a5b}.hkm .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:22px 26px;color:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}' +
                '.hkm .hero h2{margin:0 0 4px;color:#f3d98b;font-weight:800}.hkm .hero p{margin:0;opacity:.9}.hkm .rg button{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:8px 14px;font-weight:700;cursor:pointer;margin-left:6px}' +
                '.hkm .rg button.on{background:#d9b25f;color:#0b2a5b;border-color:#d9b25f}.hkm .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:16px}' +
                '.hkm .kp div{background:#fff;border:1px solid #dbe3f0;border-radius:14px;padding:14px 16px;box-shadow:0 4px 14px rgba(11,42,91,.07)}.hkm .kp b{display:block;font-size:26px;color:#0b2a5b}.hkm .kp span{font-size:12px;color:#5b6b8c;font-weight:700;text-transform:uppercase;letter-spacing:.4px}' +
                '.hkm .blk{background:#fff;border:1px solid #dbe3f0;border-radius:14px;margin-top:16px;padding:16px 18px;box-shadow:0 4px 14px rgba(11,42,91,.07)}.hkm h3{margin:0;font-size:17px;font-weight:800}.hkm .hint{margin:2px 0 10px;color:#5b6b8c;font-size:12.5px}.hkm .none{color:#8a97b3;margin:6px 0 0}' +
                '.hkm .tw{overflow-x:auto}.hkm table{width:100%;border-collapse:collapse}.hkm th{text-align:left;font-size:12px;color:#5b6b8c;text-transform:uppercase;padding:6px 8px;border-bottom:2px solid #eef2f9}.hkm td{padding:8px;border-bottom:1px solid #eef2f9}' +
                '.hkm .bars{display:flex;align-items:flex-end;gap:3px;height:90px;margin-top:8px}.hkm .bars i{flex:1;background:#d9b25f;border-radius:3px 3px 0 0;min-height:2px}.hkm .tag{display:inline-block;border-radius:20px;padding:2px 9px;font-size:11.5px;font-weight:800}.hkm .tag.b{background:#e3f6ea;color:#17703a}.hkm .tag.u{background:#fff1d6;color:#9a6200}</style>';
            var html = css + '<div class="hkm"><div class="hero"><div><h2>Marketing</h2><p>Where your website leads and bookings come from.</p></div><div class="rg">' +
                [7, 30, 90, 365].map(function (n) { return '<button data-days="' + n + '" class="' + (n === d.days ? 'on' : '') + '">' + (n === 365 ? '1 year' : 'Last ' + n + ' days') + '</button>'; }).join('') + '</div></div>' +
                '<div class="kp"><div><span>Website leads</span><b>' + t.leads + '</b></div><div><span>Booked</span><b>' + t.booked + '</b></div><div><span>Unfinished (call back)</span><b>' + t.unfinished + '</b></div><div><span>Booking value</span><b style="font-size:20px">' + this.money(t.value) + '</b></div><div><span>Booked %</span><b>' + (t.leads ? Math.round(t.booked * 100 / t.leads) : 0) + '%</b></div></div>' +
                '<div class="blk"><h3>Leads per day</h3><div class="bars">' + d.daily.map(function (x) { return '<i title="' + e(x.day) + ': ' + x.leads + ' leads, ' + x.booked + ' booked" style="height:' + Math.max(3, Math.round(x.leads * 100 / max)) + '%"></i>'; }).join('') + '</div></div>' +
                this.table('By traffic source', 'Facebook, Instagram, Google, TikTok, WhatsApp, Direct and so on. Use ?utm_source=... on every link you post.', d.source) +
                this.table('By campaign', 'The name you give each ad or post with ?utm_campaign=...', d.campaign) +
                this.table('By departure city', 'Links like nebrasumrah.com/?from=LHE for Lahore or ?from=SKT for Sialkot.', d.city) +
                this.table('By referral code', 'Links like nebrasumrah.com/?ref=AHMED for agents, staff and partners.', d.ref) +
                '<div class="blk"><h3>Latest website leads</h3><div class="tw"><table><thead><tr><th>When</th><th>Name</th><th>Source</th><th>Campaign</th><th>Package</th><th>Stage</th><th>Value</th></tr></thead><tbody>' +
                (d.recent.length ? d.recent.map(function (r) { return '<tr><td>' + e(String(r.at).slice(0, 16)) + '</td><td><a href="#Lead/view/' + e(r.id) + '"><b>' + e(r.name) + '</b></a></td><td>' + e(r.source) + '</td><td>' + e(r.campaign) + '</td><td>' + e(r.package) + '</td><td><span class="tag ' + (r.stage === 'booked' ? 'b' : 'u') + '">' + (r.stage === 'booked' ? 'Booked' : 'Unfinished') + '</span></td><td>' + (r.value ? self.money(r.value) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7" class="none">No website leads in this period.</td></tr>') +
                '</tbody></table></div></div></div>';
            host.html(html);
        }
    });
});
