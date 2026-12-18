define('custom:views/staff-dash/index', ['view'], function (Dep) {
    return Dep.extend({
        templateContent: '<div class="sd"></div>',
        GO: {cio: '#CBooking', kb: '#CRoom/kurki', hk: '?entryPoint=cleaning', trn: '#TransportBoard', vou: '#CHotelVoucher'},
        setup: function () { this.dept = ''; this.data = null; this.err = ''; this.wait(this.load()); },
        load: function () {
            var self = this;
            return Espo.Ajax.getRequest('StaffDash/Data', this.dept ? {dept: this.dept} : {}).then(function (r) { self.data = r; self.err = ''; }, function (x) {
                if (x) { x.errorIsHandled = true; }
                self.err = (x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'This login has no dashboard yet. Ask the admin to choose a department on the Staff page.';
            });
        },
        esc: function (t) { return $('<div>').text(t == null ? '' : String(t)).html(); },
        afterRender: function () {
            var self = this, d = this.data, e = this.esc.bind(this);
            var css = '<style>.sd{padding:6px 4px 30px;color:#0b2a5b}.sd .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:18px 24px;color:#fff;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}' +
                '.sd .hero h2{margin:0;color:#f3d98b;font-weight:800}.sd .hero p{margin:2px 0 0;opacity:.9}.sd .sw{display:flex;flex-wrap:wrap;gap:6px}.sd .sw a{cursor:pointer;border:1px solid #d9b25f;border-radius:20px;padding:4px 12px;color:#f3d98b;font-size:12px;font-weight:700}.sd .sw a.on{background:#d9b25f;color:#0b2a5b}' +
                '.sd h3{margin:22px 2px 10px;font-size:13px;letter-spacing:1px;text-transform:uppercase;font-weight:800;display:flex;justify-content:space-between}.sd h3 a{font-size:12px;letter-spacing:0;text-transform:none}' +
                '.sd .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.sd .t{background:#fff;border:1px solid #dbe3f0;border-top:4px solid var(--c);border-radius:14px;padding:14px 16px;box-shadow:0 4px 14px rgba(11,42,91,.07)}' +
                '.sd .t b{display:block;font-size:30px;line-height:1.1;color:var(--c)}.sd .t span{display:block;font-weight:800;font-size:11px;letter-spacing:.5px;text-transform:uppercase;margin-top:4px}' +
                '.sd .lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:12px}.sd .l{background:#fff;border:1px solid #dbe3f0;border-radius:14px;padding:12px 14px}.sd .l h4{margin:0 0 8px;font-size:12px;letter-spacing:.6px;text-transform:uppercase}' +
                '.sd .r{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid #eef2f8;font-size:13px}.sd .r:first-of-type{border-top:0}.sd .r small{display:block;opacity:.7}.sd .r i{font-style:normal;font-size:11px;font-weight:800;background:#eef2f8;border-radius:10px;padding:2px 8px;white-space:nowrap;align-self:center}' +
                '.sd .acts{display:flex;gap:6px;flex-shrink:0}.sd .ab{border:0;border-radius:8px;padding:5px 10px;font-weight:800;font-size:11px;background:linear-gradient(135deg,#d9b25f,#f1d9a0);color:#041528;cursor:pointer}.sd .ab.ns{background:#fff;border:1px solid #d64545;color:#d64545}.sd .ab[disabled]{opacity:.5}' +
                '.sd .none{opacity:.6;font-size:13px}.sd .err{background:#fff3f3;border:1px solid #f1b5b5;border-radius:12px;padding:16px;margin-top:14px}</style>';
            if (!d) { this.$el.find('.sd').html(css + '<div class="hero"><h2>Dashboard</h2></div><div class="err">' + e(this.err) + '</div>'); return; }
            var h = css + '<div class="hero"><div><h2>' + e(d.title) + '</h2><p>Today ' + e(d.day) + '. Updates every minute.</p></div>';
            if (d.admin) { h += '<div class="sw">' + Object.keys(d.depts).map(function (k) { return '<a data-d="' + k + '" class="' + (k === d.dept ? 'on' : '') + '">' + e(d.depts[k]) + '</a>'; }).join('') + '</div>'; }
            h += '</div>';
            Object.keys(d.blocks).forEach(function (k) {
                var b = d.blocks[k], go = b.link || self.GO[b.go] || '#';
                h += '<h3><span>' + e(b.title || k) + '</span>' + (b.go ? '<a href="' + go + '">Open &rsaquo;</a>' : '') + '</h3>';
                if (b.error) { h += '<div class="err">' + e(b.error) + '</div>'; return; }
                h += '<div class="grid">' + (b.tiles || []).map(function (t) { return '<div class="t" style="--c:' + t[2] + '"><b>' + e(t[1]) + '</b><span>' + e(t[0]) + '</span></div>'; }).join('') + '</div>';
                if ((b.lists || []).length) {
                    h += '<div class="lists">' + b.lists.map(function (l) {
                        return '<div class="l"><h4>' + e(l[0]) + '</h4>' + (l[1].length ? l[1].map(function (r) {
                            var a = r.id && b.link ? '#CHotelVoucher/view/' + r.id : '';
                            return '<div class="r"><div>' + (a ? '<a href="' + a + '">' + e(r.name) + '</a>' : e(r.name)) + '<small>' + e([r.voucher, r.hotel, r.pax ? r.pax + ' pax' : '', r.time, r.money].filter(Boolean).join(' · ')) + '</small></div>' + (r.status ? '<i>' + e(r.status) + '</i>' : '') + (r.act ? '<span class="acts">' + (r.act === 'in' ? '<button class="ab" data-act="Arrived" data-id="' + e(r.id) + '" data-n="' + e(r.name) + '">Arrived</button><button class="ab ns" data-act="NoShow" data-id="' + e(r.id) + '" data-n="' + e(r.name) + '">No-Show</button>' : '<button class="ab" data-act="Departed" data-id="' + e(r.id) + '" data-n="' + e(r.name) + '">Checked out</button>') + '</span>' : '') + '</div>';
                        }).join('') : '<div class="none">Nothing here right now.</div>') + '</div>';
                    }).join('') + '</div>';
                }
            });
            this.$el.find('.sd').html(h);
            this.$el.find('[data-d]').on('click', function () { self.dept = $(this).attr('data-d'); self.load().then(function () { self.reRender(); }); });
            this.$el.find('.ab').on('click', function () {
                var btn = $(this), act = btn.attr('data-act'), id = btn.attr('data-id'), nm = btn.attr('data-n');
                var run = function () {
                    btn.prop('disabled', true);
                    Espo.Ajax.postRequest('StaffDash/' + act, {id: id}).then(function (r) {
                        if (r && r.ok) { Espo.Ui.success(nm + ': ' + r.status); self.load().then(function () { self.reRender(); }); }
                        else { btn.prop('disabled', false); Espo.Ui.error((r && r.message) || 'Could not save.'); }
                    }, function (x) { if (x) { x.errorIsHandled = true; } btn.prop('disabled', false); Espo.Ui.error('Could not save.'); });
                };
                if (act === 'NoShow') { Espo.Ui.confirm('Mark ' + nm + ' as No-Show? The room will be released.', {confirmText: 'No-Show', cancelText: 'Cancel'}, run); }
                else { run(); }
            });
            clearInterval(this.tm);
            this.tm = setInterval(function () { if (!self.isRendered()) { clearInterval(self.tm); return; } self.load().then(function () { self.reRender(); }); }, 60000);
        },
        onRemove: function () { clearInterval(this.tm); }
    });
});
