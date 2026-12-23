define('custom:views/c-air-group/live3', ['view'], function (Dep) {

    function hkDates() { /* today's date, normal and Hijri (Umm al-Qura), same as Umrah Packages */
        var n = new Date(), g = '', w = '', h = '';
        try { g = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(n); w = new Intl.DateTimeFormat('en-GB', {weekday: 'long'}).format(n); } catch (e) {}
        try { var p = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'long', year: 'numeric'}).formatToParts(n).forEach(function (x) { p[x.type] = x.value; }); h = p.day + ' ' + p.month + ' ' + p.year; } catch (e) {}
        return (g ? '<div class="cnt dd"><b>' + g + '</b><small>' + w.toUpperCase() + '</small></div>' : '') + (h ? '<div class="cnt dd"><b>' + h + '</b><small>HIJRI</small></div>' : '');
    }

    return Dep.extend({

        templateContent: '<div class="hk-lv3"></div>',

        setup: function () { this.q = this.q0(); this.cards = []; },

        q0: function () { return {text: '', m: '', d: '', s: '', p: '', a: '', so: 'd', qk: {}, past: false, more: false, dd: false}; },

        afterRender: function () {
            this.css(); this.load();
            var self = this; clearInterval(this._iv); this._day = this.todayIso();
            this._iv = setInterval(function () {
                if (!self.$el || !self.$el[0] || !$.contains(document.body, self.$el[0])) { clearInterval(self._iv); return; }
                if (self.todayIso() !== self._day) { self._day = self.todayIso(); self.draw(); }
            }, 60000);
        },

        onRemove: function () { clearInterval(this._iv); },

        todayIso: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); if (p.length < 3) { return ''; } return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; },
        mlab: function (k) { var p = k.split('-'); return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+p[1] - 1] + ' ' + p[0]; },
        fpd: function (d) { /* HKPIPE239 Monday | 28 December 2026 */ if (!d) { return ''; } var p = String(d).split('-'); if (p.length < 3) { return String(d); } return this.wday(d) + ' | ' + p[2].slice(0, 2) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+p[1] - 1] + ' ' + p[0]; },
        dlab: function (d) { return this.fpd(d); },
        dtag: function (d) { var w = this.wday(d); return '<span class="dw">' + (w ? '<span class="wd">' + w + '</span>' : '') + this.esc(this.fd(d)) + '</span>'; },

        css: function () {
            if ($('#hk-lv3-css').length) { return; }
            $('head').append('<style id="hk-lv3-css">' +
                '.hk-lv3{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-lv3 .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}' +
                '.hk-lv3 .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-lv3 .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-lv3 .cnt{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:6px 18px;text-align:center}.hk-lv3 .cnt b{display:block;font-size:22px;color:#f3d98b}.hk-lv3 .cnt small{font-size:11px;letter-spacing:1px}' +
                '.hk-lv3 .fb{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}' +
                '.hk-lv3 .fb input,.hk-lv3 .fb select{height:44px;flex:1 1 150px;min-width:140px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff;font-size:14px;color:#0b2a5b}' +
                '.hk-lv3 .fb .clr{height:44px;border:0;border-radius:10px;padding:0 26px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;cursor:pointer}' +
                '.pk-card{display:flex;background:#fff;border-left:6px solid #d9b25f;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);margin-bottom:16px;overflow:hidden}' +
                '.pk-card .lf{width:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;border-right:1px solid #eee6cc;text-align:center}' +
                '.pk-card .lf img{max-width:130px;max-height:54px;object-fit:contain}.pk-card .lf b{font-size:12.5px;color:#0b2a5b}' +
                '.pk-card .md{flex:1;padding:14px 22px;display:flex;flex-direction:column;justify-content:center;gap:10px;min-width:0}' +
                '.pk-leg{display:grid;grid-template-columns:130px 1fr 130px;align-items:center;gap:12px}' +
                '.pk-leg .pt{font-size:16px;font-weight:800;color:#0b2a5b}.pk-leg .pt .c{display:inline-block;background:#e8eefb;border-radius:14px;padding:1px 10px;font-size:12px;margin-right:6px}.pk-leg .pt.r{text-align:right}.pk-leg small{display:block;color:#64748b;font-size:12px;font-weight:500;margin-top:3px}' +
                '.pk-leg .ln{text-align:center;font-size:12px;color:#475569}.pk-leg .ln i{display:block;height:2px;background:#cbd5e1;margin:5px 8px;position:relative}.pk-leg .ln i:before,.pk-leg .ln i:after{content:"";position:absolute;top:-4px;width:9px;height:9px;border-radius:50%;border:2px solid #d9a02f;background:#fff}.pk-leg .ln i:before{left:-8px}.pk-leg .ln i:after{right:-8px}' +
                '.pk-bag{text-align:center;font-size:12px;font-weight:700;color:#0b2a5b}.pk-bag i{color:#d9a02f;margin-right:5px}' +
                '.pk-card .rt{width:230px;padding:14px 18px;border-left:1px solid #eee6cc;position:relative;display:flex;flex-direction:column;justify-content:center}' +
                '.pk-card .rt small{color:#64748b;font-size:12px}.pk-card .pr{font-size:25px;font-weight:800;color:#b8862d;margin:2px 0}' +
                '.pk-card .sr{font-size:15px;font-weight:800;color:#0b2a5b;margin:-2px 0 2px}.pk-card .dy{position:absolute;top:12px;right:14px;background:#e8eefb;color:#0b2a5b;border-radius:14px;padding:2px 12px;font-size:11px;font-weight:700}' +
                '.pk-card .st{margin:4px 0 10px;font-size:13px;font-weight:700;color:#0b2a5b}.pk-card .st i{color:#d9a02f;margin-right:5px}' +
                '.pk-card .sd{border:1px solid #d9b25f;border-radius:10px;padding:11px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-lv3 .em{text-align:center;color:#64748b;padding:50px}' +
                '.pk-card .rt .fl{position:absolute;top:12px;left:14px;background:linear-gradient(135deg,#d64545,#f06a3a);color:#fff;border-radius:14px;padding:2px 10px;font-size:10.5px;font-weight:800;letter-spacing:.5px}' +
                '.pk-card .sd[disabled]{opacity:.45;cursor:not-allowed}' +
                '.hk-lv3 .dts{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}.hk-lv3 .cnt.dd b{font-size:15px}.hk-lv3 .cnt.dd{min-width:118px;display:flex;flex-direction:column;justify-content:center}' +
                '.hk-lv3 .mfb{display:flex;gap:10px;margin:14px 0 8px;flex-wrap:wrap;align-items:stretch}' +
                '.hk-lv3 .fl2{position:relative;flex:1 1 150px;min-width:140px}' +
                '.hk-lv3 .fl2 label{position:absolute;top:6px;left:12px;font-size:10px;letter-spacing:1px;color:#64748b;text-transform:uppercase;pointer-events:none;z-index:1}' +
                '.hk-lv3 .fl2 select,.hk-lv3 .fl2 button.dd{width:100%;height:48px;border:1px solid #d9dfeb;border-radius:12px;background:#fff;padding:18px 28px 0 12px;font-size:14px;font-weight:700;color:#0b2a5b;text-align:left;cursor:pointer;-webkit-appearance:none;appearance:none}' +
                '.hk-lv3 .fl2:after{content:"\\25BE";position:absolute;right:12px;top:14px;color:#0b2a5b;pointer-events:none}' +
                '.hk-lv3 .pp{position:absolute;z-index:6;top:52px;left:0;min-width:270px;background:#fff;border:1px solid #d9b25f;border-radius:12px;box-shadow:0 12px 30px rgba(7,29,68,.25);padding:6px;display:none}' +
                '.hk-lv3 .pp.on{display:block}' +
                '.hk-lv3 .ri{display:flex;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-weight:600;align-items:center;color:#0b2a5b}' +
                '.hk-lv3 .ri:hover,.hk-lv3 .ri.on{background:#fff4d6}.hk-lv3 .ri small{display:block;color:#64748b;font-weight:500;font-size:11.5px}' +
                '.hk-lv3 .ri .chip{background:#fff4d6;border:1px solid #e6d7b6;border-radius:999px;padding:1px 9px;font-size:11.5px;color:#7a5200;font-weight:700;white-space:nowrap}' +
                '.hk-lv3 .qk{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px;align-items:center}' +
                '.hk-lv3 .qk button{border:1.5px solid #e6d7b6;background:#fff;border-radius:999px;padding:5px 13px;font-weight:700;color:#0b2a5b;cursor:pointer}' +
                '.hk-lv3 .qk button.on{background:#0b2a5b;color:#fff;border-color:#0b2a5b}' +
                '.hk-lv3 .mfm{display:flex;gap:12px;flex-wrap:wrap;align-items:center;background:#fff;border:1px solid #e6d7b6;border-radius:12px;padding:10px;margin:6px 0}' +
                '.hk-lv3 .mfm input[type=text]{height:40px;flex:1 1 200px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;color:#0b2a5b}' +
                '.hk-lv3 .mfm label{font-weight:700;color:#0b2a5b;font-size:13px}' +
                '.hk-lv3 .msb{display:flex;justify-content:space-between;align-items:center;margin:8px 2px 12px;color:#0b2a5b;font-weight:700;flex-wrap:wrap;gap:8px}' +
                '.hk-lv3 .msb select{height:34px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;font-weight:700;color:#0b2a5b;background:#fff}' +
                '.hk-lv3 .nx{position:absolute;top:0;left:0;z-index:2;background:linear-gradient(135deg,#d64545,#f06a3a);color:#fff;font-size:10px;font-weight:800;letter-spacing:1px;padding:2px 12px;border-bottom-right-radius:10px}' +
                '.pk-card{position:relative}' +
                '.pk-leg .pt .dw{display:inline-block;vertical-align:middle;text-align:left}.pk-leg .pt.r .dw{text-align:right}' +
                '.pk-leg .pt .wd{display:block;font-size:10px;font-weight:800;color:#d9a02f;letter-spacing:1px;line-height:1;margin-bottom:2px;text-transform:uppercase}' +
                '.pk-card .st svg{fill:#d9a02f;vertical-align:middle;margin-right:6px}.pk-card .st.few{color:#b4362b}.pk-card .st.few svg{fill:#d64545}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },
        fd: function (d) { if (!d) { return ''; } var p = d.split('-'), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return p[2] + ' ' + m[+p[1] - 1]; },

        load: function () {
            Promise.all([
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200}),
                Espo.Ajax.getRequest('CFlight', {maxSize: 200, select: 'id,logoId'})
            ]).then(function (r) {
                var self = this, lots = {}, logos = {};
                (r[1].list || []).forEach(function (l) { (lots[l.groupId] = lots[l.groupId] || []).push(l); });
                (r[2].list || []).forEach(function (f) { if (f.logoId) { logos[f.id] = f.logoId; } });
                var sec = function (a) { var c = []; a.forEach(function (l) { if (!c.length || c[c.length - 1] !== l.depCode) { c.push(l.depCode); } c.push(l.destCode); }); return c.join('-'); };
                this.cards = (r[0].list || []).map(function (g) {
                    var L = lots[g.id] || [], open = 0, best = null, flash = false;
                    L.forEach(function (l) { open += parseInt(l.seatsOpened, 10) || 0; if (!best || +l.adultPrice < +best.adultPrice) { best = l; } if (l.isFlashSale) { flash = true; } });
                    var out = self.legs(g.outbound), inn = g.groupType === 'Return/Two way' ? self.legs(g.inbound) : [];
                    return {id: g.id, airline: g.airlineName || '', logo: logos[g.airlineId] || '', flash: flash, out: out, inn: inn,
                        sector: sec(out) + (inn.length ? ' / ' + sec(inn) : ''), dep: (out[0] || {}).depDate || '',
                        flights: out.concat(inn).map(function (l) { return (l.flightCode || '') + (l.flightNo || ''); }).join(' '),
                        price: best ? +best.adultPrice : null, left: open - (parseInt(g.seatsBooked, 10) || 0), open: open};
                }).filter(function (c) { return c.open > 0; });
                this.draw();
            }.bind(this));
        },

        legBlock: function (legs) {
            var e = this.esc.bind(this); if (!legs.length) { return ''; }
            var a = legs[0], z = legs[legs.length - 1], fl = legs.map(function (l) { return (l.flightCode || '') + (l.flightNo || ''); }).join(' + ');
            return '<div class="pk-leg"><div class="pt"><span class="c">' + e(a.depCode) + '</span>' + this.dtag(a.depDate) + '<small>' + e(a.depTime) + '</small></div>' +
                '<div class="ln">' + e(fl) + '<i></i>' + (legs.length > 1 ? (legs.length - 1) + ' Stop' + (legs.length > 2 ? 's' : '') : 'Non Stop') + '</div>' +
                '<div class="pt r"><span class="c">' + e(z.destCode) + '</span>' + this.dtag(z.arrDate || z.depDate) + '<small>' + e(z.arrTime) + '</small></div></div>';
        },

        cardHtml: function (c) {
            var e = this.esc.bind(this), bagO = (c.out[0] || {}).baggage, bagI = (c.inn[0] || {}).baggage;
            var kg = function (v) { return String(v || '').replace(/\s*KG\s*$/i, '').trim(); }; bagO = kg(bagO); bagI = kg(bagI);
            var bag = (bagO ? 'Departure ' + e(bagO) + ' KG' : '') + (bagO && bagI ? ' | ' : '') + (bagI ? 'Arrival ' + e(bagI) + ' KG' : '');
            return '<div class="pk-card">' + (c.nx ? '<span class="nx">NEXT DEPARTURE</span>' : '') + '<div class="lf">' + (c.logo ? '<img src="?entryPoint=image&id=' + c.logo + '">' : '') + '<b>' + e(c.airline) + '</b></div>' +
                '<div class="md">' + this.legBlock(c.out) + this.legBlock(c.inn) + (bag ? '<div class="pk-bag"><i class="fas fa-suitcase-rolling"></i>' + bag + '</div>' : '') + '</div>' +
                '<div class="rt">' + (c.flash ? '<span class="fl">FLASH SALE</span>' : '') + '<span class="dy">' + (c.inn.length ? 'Return' : 'One Way') + '</span><small>Seat Price</small>' +
                '<div class="pr">PKR ' + Number(c.price || 0).toLocaleString('en-US', {maximumFractionDigits: 0}) + '</div><small>Per Person</small>' +
                '<div class="st' + (c.left > 0 && c.left <= 10 ? ' few' : '') + '"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M6.6 3.6C6.4 2.3 7.4 1.4 8.7 1.6c1.2.2 2 1 2.2 2.2l2.6 11H9.3z"/><rect x="8" y="14.8" width="12" height="4" rx="1.8"/><rect x="8.6" y="18.8" width="2.2" height="3.4" rx=".7"/><rect x="16.4" y="18.8" width="2.2" height="3.4" rx=".7"/><rect x="4.4" y="12.4" width="6" height="2.4" rx="1.2"/></svg>' + (c.left <= 0 ? 'Sold out' : c.left + ' seat' + (c.left === 1 ? '' : 's')) + '</div>' +
                '<button class="sd" data-book="' + c.id + '"' + (c.left <= 0 ? ' disabled' : '') + '>Book Now</button></div></div>';
        },

        passes: function (c, skip) {
            var q = this.q, today = this.todayIso();
            if (!q.past && c.dep && c.dep < today) { return false; }
            if (skip !== 'm' && q.m && c.dep.slice(0, 7) !== q.m) { return false; }
            if (skip !== 'm' && q.d && c.dep !== q.d) { return false; }
            if (skip !== 's' && q.s && c.sector !== q.s) { return false; }
            if (q.p && (c.price || 0) > +q.p) { return false; }
            if (q.a && c.airline !== q.a) { return false; }
            if (q.qk.soon && (new Date(c.dep) - new Date(today)) / 864e5 > 14) { return false; }
            if (q.qk.few && c.left > 10) { return false; }
            if (q.text && (c.sector + ' ' + c.airline + ' ' + c.flights).toLowerCase().indexOf(q.text.toLowerCase()) < 0) { return false; }
            return true;
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), q = this.q, today = this.todayIso();
            var base = this.cards.filter(function (c) { return q.past || !c.dep || c.dep >= today; });
            var months = [], days = [];
            base.forEach(function (c) { if (c.dep && months.indexOf(c.dep.slice(0, 7)) < 0) { months.push(c.dep.slice(0, 7)); } });
            months.sort();
            var inM = function (k) { return base.filter(function (c) { return c.dep.slice(0, 7) === k; }).length; };
            if (q.m && months.indexOf(q.m) < 0) { q.m = ''; }
            base.forEach(function (c) { if (c.dep && (!q.m || c.dep.slice(0, 7) === q.m) && days.indexOf(c.dep) < 0) { days.push(c.dep); } });
            days.sort();
            if (q.d && days.indexOf(q.d) < 0) { q.d = ''; }
            var cntD = function (d) { return base.filter(function (c) { return c.dep === d; }).length; };
            var op = function (v, t, cur) { return '<option value="' + e(v) + '"' + (v === cur ? ' selected' : '') + '>' + e(t) + '</option>'; };
            var mSel = '<select data-q="m">' + op('', months.length ? this.mlab(months[0]) + ' (' + inM(months[0]) + ')' : 'No month', q.m) + months.slice(1).map(function (k) { return op(k, self.mlab(k) + ' (' + inM(k) + ')', q.m); }).join('') + '</select>';
            var dSel = '<select data-q="d">' + op('', days.length ? this.dlab(days[0]) + ' (' + cntD(days[0]) + ')' : 'No day', q.d) + days.slice(1).map(function (d) { return op(d, self.dlab(d) + ' (' + cntD(d) + ')', q.d); }).join('') + '</select>';
            var secs = {};
            base.forEach(function (c) { if (!self.passes(c, 's')) { return; } var o = secs[c.sector] || (secs[c.sector] = {p: 1e12, n: 0}); o.p = Math.min(o.p, c.price || 1e12); o.n++; });
            var sRows = '<div class="ri' + (q.s ? '' : ' on') + '" data-s="">All sectors</div>' + Object.keys(secs).sort().map(function (k) { return '<div class="ri' + (q.s === k ? ' on' : '') + '" data-s="' + e(k) + '"><span>' + e(k) + '<small>' + secs[k].n + ' group' + (secs[k].n > 1 ? 's' : '') + '</small></span>' + (secs[k].p < 1e12 ? '<span class="chip">From PKR. ' + Math.round(secs[k].p / 1000) + 'K</span>' : '') + '</div>'; }).join('');
            var prices = base.map(function (c) { return c.price || 0; }).filter(Boolean), mx = prices.length ? Math.max.apply(null, prices) : 0, mn = prices.length ? Math.min.apply(null, prices) : 0, steps = [];
            for (var t = Math.ceil(mn / 50000) * 50000; t < mx + 50000 && steps.length < 8; t += 50000) { steps.push(t); }
            var pSel = '<select data-q="p">' + op('', 'Any price', q.p) + steps.map(function (t) { return op(String(t), 'Up to PKR. ' + t.toLocaleString('en-US') + ' (' + base.filter(function (c) { return c.price && c.price <= t; }).length + ')', q.p); }).join('') + '</select>';
            var air = []; this.cards.forEach(function (c) { if (c.airline && air.indexOf(c.airline) < 0) { air.push(c.airline); } });
            var aSel = '<select data-q="a">' + op('', 'All airlines', q.a) + air.sort().map(function (a) { return op(a, a, q.a); }).join('') + '</select>';
            var list = base.filter(function (c) { return self.passes(c); });
            list.sort(function (a, b) { if (q.so === 'p') { return (a.price || 0) - (b.price || 0); } if (q.so === 's') { return b.left - a.left; } return a.dep < b.dep ? -1 : (a.dep > b.dep ? 1 : 0); });
            list.forEach(function (c, i) { c.nx = (i === 0 && q.so === 'd' && !q.d && !q.m); });
            var QK = [['soon', 'Leaving soon'], ['few', 'Few seats left']];
            var bits = []; if (q.m) { bits.push(this.mlab(q.m)); } if (q.s) { bits.push(q.s); } if (q.a) { bits.push(q.a); }
            var h = '<div class="hero"><div><h2>Live Groups</h2><p>Flight groups with seats open right now. Pick a group and book.</p></div><div class="dts">' + hkDates() + '<div class="cnt"><b>' + base.length + '</b><small>OPEN GROUPS</small></div></div></div>' +
                '<div class="mfb"><div class="fl2"><label>Month</label>' + mSel + '</div><div class="fl2"><label>Day</label>' + dSel + '</div>' +
                '<div class="fl2"><label>Sector</label><button type="button" class="dd" data-dd="1">' + e(q.s || 'All sectors') + '</button><div class="pp' + (q.dd ? ' on' : '') + '">' + sRows + '</div></div>' +
                '<div class="fl2"><label>Price</label>' + pSel + '</div><div class="fl2"><label>Airline</label>' + aSel + '</div><button class="clr" type="button">Clear</button></div>' +
                '<div class="qk">' + QK.map(function (x) { return '<button type="button" data-qk="' + x[0] + '" class="' + (q.qk[x[0]] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '<button type="button" data-more="1" class="' + (q.more ? 'on' : '') + '">More filters ' + (q.more ? '&#9652;' : '&#9662;') + '</button></div>' +
                (q.more ? '<div class="mfm"><input type="text" data-q="text" placeholder="Search by keyword (flight, sector, airline)" value="' + e(q.text) + '"><label><input type="checkbox" data-past="1"' + (q.past ? ' checked' : '') + '> Show past departures</label></div>' : '') +
                '<div class="msb"><span>' + list.length + ' group' + (list.length === 1 ? '' : 's') + (bits.length ? ' &middot; ' + e(bits.join(' &middot; ')) : '') + '</span><span>Sort by <select data-q="so">' + op('d', 'Soonest first', q.so) + op('p', 'Cheapest first', q.so) + op('s', 'Most seats', q.so) + '</select></span></div>' +
                (list.length ? list.map(function (c) { return self.cardHtml(c); }).join('') : '<div class="em">No open groups match. Try another day or clear the filters.</div>');
            var $r = this.$el.find('.hk-lv3').html(h);
            $r.find('[data-q]').on('change', function () {
                var f = $(this).data('q'); self.q[f] = $(this).val();
                if (f === 'd' && self.q.d) { self.q.m = self.q.d.slice(0, 7); }
                if (f === 'm' && self.q.d && self.q.d.slice(0, 7) !== self.q.m) { self.q.d = ''; }
                self.draw();
            });
            $r.find('input[data-q="text"]').off('change').on('input', function () {
                self.q.text = $(this).val(); var pos = this.selectionStart; self.draw();
                var $n = self.$el.find('input[data-q="text"]'); $n.focus(); try { $n[0].setSelectionRange(pos, pos); } catch (x) { /* ignore */ }
            });
            $r.find('[data-dd]').on('click', function (ev) { ev.stopPropagation(); self.q.dd = !self.q.dd; self.draw(); });
            $r.find('.pp').on('click', '.ri', function () { self.q.s = $(this).attr('data-s') || ''; self.q.dd = false; self.draw(); });
            $r.on('click', function (ev) { if (self.q.dd && !$(ev.target).closest('.fl2').length) { self.q.dd = false; self.draw(); } });
            $r.find('[data-qk]').on('click', function () { var k = $(this).attr('data-qk'); self.q.qk[k] = !self.q.qk[k]; self.draw(); });
            $r.find('[data-more]').on('click', function () { self.q.more = !self.q.more; self.draw(); });
            $r.find('[data-past]').on('change', function () { self.q.past = this.checked; self.draw(); });
            $r.find('.clr').on('click', function () { var m = self.q.more; self.q = self.q0(); self.q.more = m; self.draw(); });
            $r.find('[data-book]').on('click', function () { window.location.hash = '#CGroupBooking/book/id=' + $(this).data('book'); });
        }
    });
});
