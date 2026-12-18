define('custom:views/c-air-group/live1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-lv"></div>',

        setup: function () { this.q = {text: '', airline: '', date: ''}; this.cards = []; },

        afterRender: function () { this.css(); this.load(); },

        css: function () {
            if ($('#hk-lv-css').length) { return; }
            $('head').append('<style id="hk-lv-css">' +
                '.hk-lv{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-lv .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:22px 28px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}' +
                '.hk-lv .hero h2{margin:0;font-size:26px;font-weight:800;color:#f3d98b}.hk-lv .hero p{margin:4px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-lv .cnt{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:8px 18px;text-align:center}.hk-lv .cnt b{display:block;font-size:24px;color:#f3d98b}.hk-lv .cnt small{font-size:11px;letter-spacing:1px}' +
                '.hk-lv .fb{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:12px 16px;margin:16px 0;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-lv .fb label{display:block;font-weight:600;color:#0b2a5b;font-size:12.5px;margin-bottom:4px}' +
                '.hk-lv .fb input,.hk-lv .fb select{height:38px;min-width:190px;border:1px solid #c9a646;border-radius:8px;padding:0 10px;background:#fbfaf5}' +
                '.hk-lv .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:20px}' +
                '.hk-pc{background:#fff;border:1px solid #e6dcc0;border-radius:16px;overflow:hidden;box-shadow:0 6px 20px rgba(11,42,91,.12);display:flex;flex-direction:column;transition:.2s;position:relative}' +
                '.hk-pc:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(11,42,91,.22)}' +
                '.hk-pc .im{height:130px;background:linear-gradient(135deg,#0b2a5b,#16438c);background-size:cover;background-position:center;position:relative;display:flex;align-items:flex-end;padding:10px 14px;border-bottom:4px solid #d9b25f}' +
                '.hk-pc .im .lg{background:#fff;border-radius:8px;padding:4px 10px;max-width:120px}.hk-pc .im .lg img{max-height:28px;max-width:100px;object-fit:contain;display:block}' +
                '.hk-pc .rb{position:absolute;top:12px;right:-34px;transform:rotate(38deg);background:linear-gradient(135deg,#d64545,#f06a3a);color:#fff;font-size:11px;font-weight:800;padding:3px 40px;letter-spacing:1px}' +
                '.hk-pc .tp{position:absolute;top:10px;left:12px;background:rgba(11,42,91,.85);color:#f3d98b;border:1px solid #d9b25f;border-radius:20px;padding:2px 12px;font-size:11px;font-weight:700}' +
                '.hk-pc .bd{padding:14px 16px 6px;flex:1}' +
                '.hk-pc .rt{font-size:21px;font-weight:800;color:#0b2a5b;letter-spacing:.5px}' +
                '.hk-pc .al{font-size:12.5px;color:#64748b;margin:2px 0 10px}' +
                '.hk-pc .ln{display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;border-bottom:1px dashed #eee6cc}.hk-pc .ln span{color:#64748b}.hk-pc .ln b{color:#1f2937;text-align:right}' +
                '.hk-pc .ft{display:flex;align-items:center;justify-content:space-between;padding:12px 16px 16px}' +
                '.hk-pc .pr small{display:block;color:#64748b;font-size:11px}.hk-pc .pr b{font-size:20px;color:#b8862d}' +
                '.hk-pc .sl{font-size:11.5px;font-weight:700;border-radius:20px;padding:2px 10px;margin-top:4px;display:inline-block}' +
                '.hk-pc .sl.ok{background:#d7f0d3;color:#256029}.hk-pc .sl.low{background:#ffe6c7;color:#9a5300}.hk-pc .sl.no{background:#eef1f6;color:#64748b}' +
                '.hk-pc .bk{border:1px solid #d9b25f;border-radius:10px;padding:10px 20px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-pc .bk[disabled]{opacity:.45;cursor:not-allowed}' +
                '.hk-lv .em{text-align:center;color:#64748b;padding:50px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },
        fd: function (d, y) { if (!d) { return ''; } var p = d.split('-'), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return p[2] + ' ' + m[+p[1] - 1] + (y === false ? '' : ' ' + p[0]); },

        load: function () {
            Promise.all([
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200}),
                Espo.Ajax.getRequest('CGroupBooking', {maxSize: 200, select: 'groupId,seats,status', where: [{type: 'in', attribute: 'status', value: ['On Hold', 'Confirmed']}]}).catch(function () { return {list: []}; }),
                Espo.Ajax.getRequest('CFlight', {maxSize: 200, select: 'id,logoId'}),
            ]).then(function (r) {
                var self = this, lots = {}, booked = {}, logos = {};
                (r[1].list || []).forEach(function (l) { (lots[l.groupId] = lots[l.groupId] || []).push(l); });
                (r[2].list || []).forEach(function (b) { booked[b.groupId] = (booked[b.groupId] || 0) + (parseInt(b.seats, 10) || 0); });
                (r[3].list || []).forEach(function (f) { if (f.logoId) { logos[f.id] = f.logoId; } });
                this.cards = (r[0].list || []).map(function (g) {
                    var L = lots[g.id] || [], open = 0, best = null, flash = false, img = '';
                    L.forEach(function (l) { open += parseInt(l.seatsOpened, 10) || 0; if (!best || +l.adultPrice < +best.adultPrice) { best = l; } if (l.isFlashSale) { flash = true; } if (!img && l.frontImageId) { img = l.frontImageId; } });
                    var out = self.legs(g.outbound), all = out.concat(g.groupType === 'Return/Two way' ? self.legs(g.inbound) : []), codes = [];
                    all.forEach(function (l) { if (!codes.length || codes[codes.length - 1] !== l.depCode) { codes.push(l.depCode || ''); } codes.push(l.destCode || ''); });
                    var last = all[all.length - 1] || {}, f = out[0] || {};
                    return {id: g.id, airline: g.airlineName || '', logo: logos[g.airlineId] || '', img: img, flash: flash, sector: codes.join(' → '), sectorKey: codes.join('-'),
                        trip: g.groupType === 'Return/Two way' ? 'Return' : 'One Way', dep: f.depDate || '', arr: last.arrDate || '', flight: ((f.flightCode || '') + ' ' + (f.flightNo || '')).trim(),
                        time: (f.depTime || '') + (f.arrTime ? ' - ' + f.arrTime : ''), bag: f.baggage ? f.baggage + ' KG' : '', price: best ? +best.adultPrice : null,
                        left: open - (booked[g.id] || 0), open: open};
                }).filter(function (c) { return c.open > 0; });
                this.draw();
            }.bind(this));
        },

        card: function (c) {
            var e = this.esc.bind(this), left = c.left, cls = left <= 0 ? 'no' : (left <= 5 ? 'low' : 'ok');
            var bg = c.img ? ' style="background-image:linear-gradient(rgba(11,42,91,.25),rgba(11,42,91,.55)),url(\'?entryPoint=image&id=' + c.img + '\')"' : '';
            return '<div class="hk-pc"><div class="im"' + bg + '><span class="tp">' + c.trip + '</span>' + (c.flash ? '<span class="rb">FLASH SALE</span>' : '') +
                '<div class="lg">' + (c.logo ? '<img src="?entryPoint=image&id=' + c.logo + '">' : '<b style="color:#0b2a5b;font-size:12px">' + e(c.airline) + '</b>') + '</div></div>' +
                '<div class="bd"><div class="rt">' + e(c.sector) + '</div><div class="al">' + e(c.airline) + '</div>' +
                '<div class="ln"><span>Departure</span><b>' + e(this.fd(c.dep)) + '</b></div>' +
                '<div class="ln"><span>Arrival</span><b>' + e(this.fd(c.arr)) + '</b></div>' +
                '<div class="ln"><span>Flight</span><b>' + e(c.flight) + (c.time ? ' &nbsp;' + e(c.time) : '') + '</b></div>' +
                (c.bag ? '<div class="ln"><span>Baggage</span><b>' + e(c.bag) + '</b></div>' : '') + '</div>' +
                '<div class="ft"><div class="pr"><small>From</small><b>PKR ' + Number(c.price || 0).toLocaleString('en-US') + '</b><span class="sl ' + cls + '">' + (left <= 0 ? 'Sold out' : left + ' seat' + (left === 1 ? '' : 's') + ' left') + '</span></div>' +
                '<button class="bk" data-book="' + c.id + '"' + (left <= 0 ? ' disabled' : '') + '>Book Now</button></div></div>';
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), q = this.q;
            var list = this.cards.filter(function (c) {
                return (!q.text || (c.sectorKey + ' ' + c.airline + ' ' + c.flight).toLowerCase().indexOf(q.text.toLowerCase()) >= 0) && (!q.airline || c.airline === q.airline) && (!q.date || c.dep >= q.date);
            });
            var airlines = []; this.cards.forEach(function (c) { if (airlines.indexOf(c.airline) < 0) { airlines.push(c.airline); } });
            var h = '<div class="hero"><div><h2>Live Groups</h2><p>Flight groups with seats open right now. Pick a package and book.</p></div><div class="cnt"><b>' + this.cards.length + '</b><small>OPEN GROUPS</small></div></div>' +
                '<div class="fb"><div><label>Search</label><input data-q="text" placeholder="Sector, airline or flight" value="' + e(q.text) + '"></div>' +
                '<div><label>Airline</label><select data-q="airline"><option value="">All Airlines</option>' + airlines.map(function (a) { return '<option' + (a === q.airline ? ' selected' : '') + '>' + e(a) + '</option>'; }).join('') + '</select></div>' +
                '<div><label>Departing from</label><input type="date" data-q="date" value="' + e(q.date) + '"></div></div>' +
                (list.length ? '<div class="gr">' + list.map(function (c) { return self.card(c); }).join('') + '</div>' : '<div class="em">No open packages match.</div>');
            var $r = this.$el.find('.hk-lv').html(h);
            $r.find('[data-q]').on('input change', function () {
                self.q[$(this).data('q')] = $(this).val();
                var f = $(this).data('q'), pos = this.selectionStart; self.draw();
                var $n = self.$el.find('[data-q="' + f + '"]'); $n.focus(); if ($n[0] && $n[0].setSelectionRange && $n.attr('type') !== 'date' && $n[0].tagName === 'INPUT') { try { $n[0].setSelectionRange(pos, pos); } catch (x) {} }
            });
            $r.find('[data-book]').on('click', function () { window.location.hash = '#CGroupBooking/book/id=' + $(this).data('book'); });
        },
    });
});
