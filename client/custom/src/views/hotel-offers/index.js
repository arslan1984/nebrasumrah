define('custom:views/hotel-offers/index', ['view'], function (Dep) {

    var MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

    return Dep.extend({

        templateContent: '<div class="hk-of-host"></div>',

        setup: function () {
            this.data = null;
            this.wait(Espo.Ajax.getRequest('HotelOffers/Data').then(function (d) { this.data = d; }.bind(this)));
        },

        esc: function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); },
        nf: function (n) { return Math.round(n || 0).toLocaleString('en-US'); },

        /* 2026-12-31 <-> 31-12-2026 */
        toDmy: function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; },
        toIso: function (dmy) {
            var m = /^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\s*$/.exec(dmy || ''); if (!m) { return ''; }
            var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); if (d.getUTCDate() !== +m[1] || d.getUTCMonth() !== +m[2] - 1) { return ''; }
            return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        },
        pretty: function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : ''; },

        afterRender: function () {
            this.draw();
            var self = this, $h = this.$el;
            $h.off('.hof');
            $h.on('input.hof change.hof', '[data-f]', function () { self.edit(this); });
            $h.on('click.hof', '[data-tg]', function () { var r = self.row(this.getAttribute('data-tg')); r.on = !r.on; self.draw(); });
            $h.on('click.hof', '[data-save]', function () { self.save(); });
        },

        row: function (id) { return this.data.hotels.filter(function (h) { return h.id === id; })[0]; },

        edit: function (el) {
            var f = el.getAttribute('data-f'), id = el.getAttribute('data-id'), v = el.value;
            if (f === 'name') { this.data.name = v.toUpperCase(); return; }
            if (f === 'banner') { this.data.banner = v.toUpperCase(); return; }
            var r = this.row(id);
            if (f === 'from' || f === 'to') { var dg = String(v).replace(/\D/g, '').slice(0, 8); v = dg.length > 4 ? dg.slice(0, 2) + '-' + dg.slice(2, 4) + '-' + dg.slice(4) : (dg.length > 2 ? dg.slice(0, 2) + '-' + dg.slice(2) : dg); if (el.value !== v) { el.value = v; } }
            if (f === 'pct') { r.pct = Math.max(0, Math.min(90, parseInt(v, 10) || 0)); }
            else { r[f] = this.toIso(v); r['_' + f] = v; }
            this.preview(id);
        },

        preview: function (id) {
            var r = this.row(id), $p = this.$el.find('[data-pv="' + id + '"]');
            $p.html(this.price(r));
            ['from', 'to'].forEach(function (k) { this.$el.find('[data-pt="' + id + k + '"]').text(r[k] ? this.pretty(r[k]) : (r['_' + k] ? 'USE DD-MM-YYYY' : '')); }.bind(this));
        },

        price: function (r) {
            if (!r.rate) { return '<span class="o">NO RATE</span>'; }
            if (r.on && r.pct > 0) { return '<s class="o">' + this.nf(r.rate) + '</s> <b class="n">' + this.nf(r.rate * (100 - r.pct) / 100) + '</b>'; }
            return '<b>' + this.nf(r.rate) + '</b> <span class="o">(NO OFFER)</span>';
        },

        save: function () {
            var self = this, d = this.data, hot = {}, bad = '';
            d.hotels.forEach(function (r) {
                if (r._from && !r.from) { bad = r.name + ': START DATE MUST BE DD-MM-YYYY'; }
                if (r._to && !r.to) { bad = r.name + ': END DATE MUST BE DD-MM-YYYY'; }
                if (r.from && r.to && r.to < r.from) { bad = r.name + ': END DATE IS BEFORE THE START DATE'; }
                if (r.pct > 0 || r.on) { hot[r.id] = {pct: r.pct, from: r.from, to: r.to, on: !!r.on}; }
            });
            var $m = this.$el.find('.msg');
            if (bad) { $m.css('color', '#b42318').text(bad); return; }
            $m.css('color', '#51648a').text('SAVING...');
            Espo.Ajax.postRequest('HotelOffers/Save', {name: d.name, banner: d.banner, hotels: hot}).then(function () {
                $m.css('color', '#1f7a3a').text('SAVED. THE WEBSITE NOW SHOWS THESE OFFERS.');
            }, function () { $m.css('color', '#b42318').text('COULD NOT SAVE. PLEASE TRY AGAIN.'); });
        },

        draw: function () {
            var d = this.data, e = this.esc.bind(this), self = this;
            if (!d) { return; }
            var css = '<style>.hkof{padding:6px 4px 40px;color:#0b2a5b;font-family:"Segoe UI",Inter,Arial,sans-serif;text-transform:uppercase}.hkof h2{margin:0 0 2px;font-size:22px;font-weight:800}.hkof .sub{font-size:13px;color:#51648a;margin-bottom:12px}' +
                '.hkof .bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid #d9e1f0;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:12px;font-weight:700}' +
                '.hkof input[type=text]{border:1.5px solid #d2a948;background:#fff8e8;border-radius:6px;padding:6px 10px;font:700 13px "Segoe UI",sans-serif;color:#0b2a5b;text-transform:uppercase;height:auto;box-shadow:none}' +
                '.hkof .bar input{min-width:260px}.hkof .gb{margin-left:auto;display:flex;gap:12px;align-items:center}.hkof button.sv{background:#0b2a5b;color:#f3d98b;border:0;border-radius:8px;padding:9px 22px;font:800 13px "Segoe UI",sans-serif;cursor:pointer}' +
                '.hkof table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;font-size:13px}.hkof th{background:#0b2a5b;color:#f3d98b;text-align:left;padding:10px;font-size:12px}.hkof td{padding:9px 10px;border-bottom:1px solid #e6ecf7;vertical-align:middle}' +
                '.hkof td input.p{width:70px;text-align:center}.hkof td input.dt{width:128px;text-align:center}.hkof .pt{display:block;font-size:10.5px;color:#51648a;margin-top:2px;min-height:13px}' +
                '.hkof .o{color:#8a95ad}.hkof .n{color:#1f7a3a}.hkof .tg{display:inline-block;width:42px;height:23px;border-radius:12px;background:#b9c3d6;position:relative;cursor:pointer}.hkof .tg:after{content:"";position:absolute;left:3px;top:3px;width:17px;height:17px;border-radius:50%;background:#fff}' +
                '.hkof .tg.on{background:#1f9d55}.hkof .tg.on:after{left:auto;right:3px}.hkof .note{margin-top:12px;background:#fff8e8;border:1px solid #e2c87f;border-radius:8px;padding:10px 14px;font-size:12px;text-transform:none}.hkof .msg{font-size:12px;font-weight:700}</style>';
            var rows = d.hotels.map(function (r) {
                return '<tr><td><b>' + e(r.name) + '</b></td><td>' + e(r.city) + '</td><td>' + (r.rate ? 'PKR ' + self.nf(r.rate) : '-') + '</td>' +
                    '<td><input type="text" class="p" data-f="pct" data-id="' + r.id + '" value="' + (r.pct || 0) + '"> %</td>' +
                    '<td><input type="text" class="dt" maxlength="10" inputmode="numeric" data-f="from" data-id="' + r.id + '" placeholder="DD-MM-YYYY" value="' + self.toDmy(r.from) + '"><span class="pt" data-pt="' + r.id + 'from">' + (r.from ? self.pretty(r.from) : '') + '</span></td>' +
                    '<td><input type="text" class="dt" maxlength="10" inputmode="numeric" data-f="to" data-id="' + r.id + '" placeholder="DD-MM-YYYY" value="' + self.toDmy(r.to) + '"><span class="pt" data-pt="' + r.id + 'to">' + (r.to ? self.pretty(r.to) : '') + '</span></td>' +
                    '<td data-pv="' + r.id + '">' + self.price(r) + '</td><td><span class="tg' + (r.on ? ' on' : '') + '" data-tg="' + r.id + '"></span></td></tr>';
            }).join('');
            this.$el.find('.hk-of-host').html(css + '<div class="hkof"><h2>HOTEL OFFERS</h2><div class="sub">SET A DISCOUNT FOR A HOTEL. THE WEBSITE SHOWS THE OLD PRICE CROSSED OUT AND THE NEW PRICE.</div>' +
                '<div class="bar"><span>OFFER NAME</span><input type="text" data-f="name" value="' + e(d.name) + '" placeholder="UMRAH HOTEL DEALS"><span>BANNER TEXT</span><input type="text" data-f="banner" style="min-width:380px" value="' + e(d.banner === 'SAVE UP TO 20% ON MAKKAH AND MADINAH HOTELS' ? '' : d.banner) + '" placeholder="LEAVE EMPTY: THE BANNER IS WRITTEN FROM YOUR OFFERS"><span class="gb"><span class="msg"></span><button type="button" class="sv" data-save="1">SAVE</button></span></div>' +
                '<table><thead><tr><th>HOTEL</th><th>CITY</th><th>CRM RATE (PER ROOM PER NIGHT, TRIPLE)</th><th>DISCOUNT %</th><th>START DATE</th><th>END DATE</th><th>WEBSITE PRICE</th><th>ACTIVE</th></tr></thead><tbody>' + rows + '</tbody></table>' +
                '<div class="note">Rates come from the Rate Cards and are never changed here. An offer only lowers what the customer sees and pays for the hotel in the website package builder. It switches off by itself after the end date.</div></div>');
        }
    });
});

/* HKOFB */
