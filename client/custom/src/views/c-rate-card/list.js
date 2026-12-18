define('custom:views/c-rate-card/list', ['view'], function (View) {

    const MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    const COLS = [['sharingRate', 'SHARING'], ['quintRate', 'QUINT'], ['quadRate', 'QUAD'], ['tripleRate', 'TRIPLE'], ['doubleRate', 'DOUBLE'], ['separateRate', 'ROOM']];
    const ORDER = ['WEDAM', 'JADDA', 'WHITE LION', 'LAND PREMIUM', 'MASARAT KHALIL', 'SAIF', 'MASARAT GOLDEN', 'BADAR', 'TARA', 'QADAT', 'HAMOUDA AL MASI', 'HAMOUDA NEBRAS', 'MUKHTARA', 'ANSAR', 'MARKAZIA'];

    const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const long = s => { const p = (s || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0] : ''; };
    const short = s => { const p = (s || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MON[+p[1] - 1].slice(0, 3) : ''; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

    function parseDmy(t) {
        const m = /^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\s*$/.exec(t || '');

        if (!m) { return null; }

        const d = new Date(+m[3], +m[2] - 1, +m[1]);

        return (d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1]) ? ymd(d) : null;
    }

    return class extends View {

        templateContent = '<div class="hr-pg"></div>';

        setup() {
            this.isAdm = !!(this.getUser() && this.getUser().isAdmin());
            this.hotels = [];
            this.cards = [];
            this.cur = null;
            this.ready = false;
            this.reload();
        }

        reload() {
            return Promise.all([
                Espo.Ajax.getRequest('CHotel', {maxSize: 200, orderBy: 'name'}),
                Espo.Ajax.getRequest('CRateCard', {maxSize: 200, orderBy: 'effectiveFrom'}),
                Espo.Ajax.getRequest('CRateCard', {maxSize: 200, offset: 200, orderBy: 'effectiveFrom'}),
                this.isAdm ? Espo.Ajax.getRequest('Notification', {maxSize: 60, orderBy: 'createdAt', order: 'desc'}).catch(() => ({list: []})) : Promise.resolve({list: []})
            ]).then(r => {
                this.reqs = ((r[3] || {}).list || []).filter(n => !n.read && /^RATE (MISSING|REQUEST):/.test(n.message || ''));
                this.hotels = r[0].list || [];
                this.cards = (r[1].list || []).concat(r[2].list || []).filter(c => c.kind === 'Selling' && c.basis !== 'Room Basis' && c.effectiveFrom);
                this.ready = true;

                if (this.isRendered()) { this.draw(); }
            });
        }

        afterRender() {
            this.draw();
        }

        /* HKR56 - a period is a window of dates; a hotel revised from a date has two rows inside it (old rates locked, new rates from the date) */
        periods() {
            const rows = this.cards.slice().sort((a, b) => a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0);
            const out = [];

            rows.forEach(c => {
                const t = c.effectiveTo || '9999-12-31', last = out[out.length - 1];

                if (last && c.effectiveFrom <= last[1]) { if (t > last[1]) { last[1] = t; } } else { out.push([c.effectiveFrom, t]); }
            });

            return out.map(p => [p[0], p[1] === '9999-12-31' ? '' : p[1]]);
        }

        inP(p) { const e = p[1] || '9999-12-31'; return this.cards.filter(c => c.effectiveFrom >= p[0] && (c.effectiveTo || '9999-12-31') <= e); }

        groups(p) {
            const g = {};

            this.inP(p).forEach(c => { (g[c.hotelId] = g[c.hotelId] || []).push(c); });
            Object.keys(g).forEach(k => g[k].sort((a, b) => a.effectiveFrom < b.effectiveFrom ? -1 : 1));

            return g;
        }

        /* HKM61 */ /* HKT58 - moments are kept in UTC by the server and shown in this computer's time */
        nowU() { return new Date().toISOString().slice(0, 19).replace('T', ' '); }
        pend(c) { return !!(c && c.activeFrom && c.activeFrom > this.nowU()); }
        fmtT(u) { if (!u) { return ''; } const d = new Date(String(u).replace(' ', 'T') + 'Z'); return d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
        toU(ms) { return new Date(ms).toISOString().slice(0, 19).replace('T', ' '); }

        latest(p) {
            const g = this.groups(p), now = this.nowU();

            return Object.keys(g).map(k => { const l = g[k].filter(c => !c.lockedAt || c.lockedAt >= now); const b = l.length ? l : g[k]; return b[b.length - 1]; });
        }

        shown(p) {
            const g = this.groups(p), today = ymd(new Date()), now = this.nowU();

            return Object.keys(g).map(k => {
                const all = g[k], l0 = all.filter(c => !c.lockedAt || c.lockedAt >= now), base = l0.length ? l0 : all;
                const live = base.filter(c => c.effectiveFrom <= today && (!c.effectiveTo || c.effectiveTo >= today) && !this.pend(c))[0];

                if (live) { return live; }

                const b2 = base.filter(c => !this.pend(c)), l = b2.length ? b2 : base;

                return l[0].effectiveFrom > today ? l[0] : l[l.length - 1];
            });
        }

        liveCard(p, hid) { return this.shown(p).filter(c => c.hotelId === hid)[0] || null; }

        locked(c) {
            if (!c || this.pend(c)) { return false; }
            if (c.lockedAt && c.lockedAt < this.nowU()) { return true; }

            return c.effectiveFrom <= ymd(new Date());
        }

        pkey(p) { return p[0] + '|' + p[1]; }

        label(p) {
            const y1 = p[0].slice(0, 4), y2 = (p[1] || '').slice(0, 4);

            return short(p[0]) + (y1 !== y2 && y2 ? ' ' + y1 : '') + ' – ' + (p[1] ? short(p[1]) + ' ' + y2 : 'OPEN');
        }

        order(name) {
            const n = String(name).toUpperCase();

            for (let i = 0; i < ORDER.length; i++) {
                if (n.indexOf(ORDER[i]) === 0) { return i; }
            }

            return 99;
        }

        city(h) { return String(h.city || '').toUpperCase().indexOf('MADIN') === 0 ? 'MADINAH' : 'MAKKAH'; }

        toast(msg, bad) {
            this.$el.find('.hr-toast').remove();

            const t = $('<div class="hr-toast' + (bad ? ' bad' : '') + '">' + esc(msg) + '</div>').appendTo(this.$el.find('.hr-pg'));

            setTimeout(() => t.fadeOut(300, () => t.remove()), 2200);
        }

        draw() {
            const root = this.$el.find('.hr-pg');

            if (!root.length) { return; }

            if (!this.ready) { root.html(this.css() + '<div class="hr-load">Loading rates…</div>'); return; }

            const per = this.periods();
            const today = ymd(new Date());

            if (!this.cur || !per.some(p => this.pkey(p) === this.cur)) {
                const now = per.filter(p => p[0] <= today && (!p[1] || p[1] >= today))[0] || per.filter(p => p[0] > today)[0] || per[per.length - 1];

                this.cur = now ? this.pkey(now) : null;
            }

            let h = this.css();

            h += '<div class="hr-head"><div><h3>Hotel Rates</h3><div class="hr-sub">Selling rates per person per night, in SAR. Each night is priced from the period its date falls in. A saved voucher keeps its own rates.</div></div>';

            if (this.isAdm) {
                h += '<div class="hr-btns"><button class="hr-b navy" data-a="revise"><span class="fas fa-pen"></span> Revise Rates From A Date</button><button class="hr-b" data-a="addPeriod"><span class="fas fa-calendar-plus"></span> Add Period</button><button class="hr-b" data-a="addHotel"><span class="fas fa-hotel"></span> Add Hotel</button></div>';
            }

            h += '</div>';
            h += this.alerts(per, today);

            if (this.reqs && this.reqs.length) {
                h += '<div class="hr-req"><div class="hr-rt"><span class="fas fa-bell"></span> RATE REQUESTS FROM VOUCHERS (' + this.reqs.length + ')</div>' + this.reqs.map(n =>
                    '<div class="hr-rr"><span>' + esc(String(n.message).replace(/^RATE (MISSING|REQUEST): /, '')) + '</span><a data-n="' + n.id + '">DONE</a></div>').join('') + '</div>';
            }

            if (!per.length) {
                h += '<div class="hr-empty">No rates yet. Use Add Period to start.</div>';
                root.html(h);
                this.bind();

                return;
            }

            h += '<div class="hr-tabs">' + per.map(p => {
                const k = this.pkey(p);
                const live = p[0] <= today && (!p[1] || p[1] >= today);

                return '<a class="hr-tab' + (k === this.cur ? ' on' : '') + '" data-k="' + esc(k) + '">' + (p[1] && p[1] < today ? '<span class="fas fa-lock" style="font-size:10px;margin-right:5px"></span>' : '') + esc(this.label(p)) + (live ? '<i>NOW</i>' : '') + '</a>';
            }).join('') + '</div>';

            const p = per.filter(x => this.pkey(x) === this.cur)[0];

            h += '<div class="hr-per"><span class="fas fa-calendar-days"></span> Rates for nights from <b>' + esc(long(p[0])) + '</b> to <b>' + esc(p[1] ? long(p[1]) : 'no end date') + '</b>' + (this.isAdm ? (p[0] > today ? ' <a class="hr-lk" data-a="editPeriod">Change dates</a> <a class="hr-lk red" data-a="delPeriod">Delete period</a>' : (p[1] && p[1] < today ? ' <span class="hr-pill">ENDED · LOCKED</span> <a class="hr-lk red" data-a="delPeriod">Delete period</a>' : ' <span class="hr-pill">STARTED · LOCKED · USE REVISE FROM A DATE</span>')) : '') + '</div>';

            const rows = this.shown(p), grp = this.groups(p);

            ['MAKKAH', 'MADINAH'].forEach(city => {
                const list = rows.map(c => ({c: c, h: this.hotels.filter(x => x.id === c.hotelId)[0]})).filter(x => x.h && this.city(x.h) === city)
                    .sort((a, b) => this.order(a.h.name) - this.order(b.h.name) || (a.h.name < b.h.name ? -1 : 1));

                h += '<div class="hr-city"><span class="fas ' + (city === 'MAKKAH' ? 'fa-kaaba' : 'fa-mosque') + '"></span> ' + city + ' HOTELS</div>';
                h += '<table class="hr-t"><colgroup><col style="width:' + (this.isAdm ? 21 : 34) + '%">' + COLS.map(() => '<col style="width:' + (this.isAdm ? 8 : 11) + '%">').join('') + (this.isAdm ? '<col style="width:11%"><col style="width:8%"><col style="width:12%">' : '') + '</colgroup><thead><tr><th class="l">HOTEL</th>' + COLS.map(c => '<th>' + c[1] + '</th>').join('') + (this.isAdm ? '<th>VOUCHERS</th><th>NIGHTS</th><th></th>' : '') + '</tr></thead><tbody>';

                if (!list.length) {
                    h += '<tr><td colspan="10" class="hr-none">No hotels in this period - use Add Hotel</td></tr>';
                }

                list.forEach(x => {
                    const lk = this.locked(x.c), g = grp[x.c.hotelId] || [], lt = g[g.length - 1];
                    const pn = g.filter(z => this.pend(z))[0];
                    const badge = pn ? ' <span class="hr-rv">NEW RATE FROM ' + esc(this.fmtT(pn.activeFrom)) + '</span>' : (x.c.activeFrom ? ' <span class="hr-rv">REVISED ' + esc(this.fmtT(x.c.activeFrom)) + '</span>' : (lt && lt.effectiveFrom > p[0] ? ' <span class="hr-rv">' + (lt.effectiveFrom > today ? 'NEW RATE FROM ' : 'REVISED ') + esc(short(lt.effectiveFrom)) + '</span>' : ''));

                    h += '<tr data-id="' + x.c.id + '" data-h="' + x.c.hotelId + '"' + (badge ? ' class="rv"' : '') + '><td class="l">' + (lk && this.isAdm ? '<span class="fas fa-lock hr-lock"></span> ' : '') + esc(x.h.name) + badge + '</td>' + COLS.map(c => {
                        const v = Number(x.c[c[0]]) || 0;

                        return '<td class="v' + (this.isAdm && !lk ? ' ed' : '') + (v ? '' : ' na') + '" data-f="' + c[0] + '">' + (v ? this.num(v) : 'N/A') + '</td>';
                    }).join('') + (this.isAdm ? '<td class="vu" data-c="' + x.c.id + '"><span class="hr-u z">…</span></td><td class="vn" data-c="' + x.c.id + '">…</td>' : '') + (this.isAdm ? '<td class="x"><span class="fas fa-pen hr-rvb" title="Revise this hotel from a date"></span> <span class="fas fa-clock-rotate-left hr-hist" title="Rate history of this hotel"></span>' + (lk ? '' : ' <span class="fas fa-trash-can hr-del" title="Remove this hotel from the period"></span>') + '</td>' : '') + '</tr>';
                });

                h += '</tbody></table>';
            });

            h += '<div class="hr-note">N/A means the hotel does not offer that room type in this period. ' + (this.isAdm ? 'Rates that have not started can be typed straight into the cells. Rates that have started are locked (padlock): use the pen to revise a hotel from a date, the clock shows its history. Saved vouchers keep their own rates.' : 'Only an administrator can change rates.') + '</div>';

            root.html(h);
            this.bind();
        }

        num(v) { return Number.isInteger(v) ? String(v) : v.toFixed(2); }

        alerts(per, today) {
            if (!per.length) { return ''; }

            const out = [];
            const last = per.map(p => p[1] || '9999-12-31').sort().pop();
            const d = Math.round((new Date(last) - new Date(today)) / 86400000);

            if (last < today) {
                out.push('All rates ended on ' + long(last) + '. Vouchers for later dates have no rate. Add the next period.');
            } else if (d <= 7 && last !== '9999-12-31') {
                out.push('Rates end ' + (d === 0 ? 'today' : 'in ' + d + ' day' + (d === 1 ? '' : 's')) + ' (' + long(last) + '). Add the next period before then.');
            }

            for (let i = 0; i < per.length - 1; i++) {
                const e = per[i][1];

                if (e) {
                    const nx = new Date(e);
                    nx.setDate(nx.getDate() + 1);

                    if (ymd(nx) < per[i + 1][0]) {
                        out.push('Gap with no rates between ' + long(ymd(nx)) + ' and ' + long(per[i + 1][0]) + '.');
                    }
                }
            }

            return out.map(m => '<div class="hr-warn"><span class="fas fa-triangle-exclamation"></span> ' + esc(m) + '</div>').join('');
        }

        /* HKX51 - small SAR rate link; the full screen is Price Lists > Exchange Rate */
        sarMount() {
            const root = this.$el.find('.hr-pg'), head = root.find('.hr-head').first();

            if (!head.length) { return; }

            root.find('.hx-sar').remove();

            const box = $('<div class="hx-sar" style="margin:4px 0 12px"></div>').insertAfter(head);
            const paint = () => {
                const d = this.sar || {}, nx = d.next;
                const txt = 'SAR → PKR <b style="font-size:14px">' + (d.current ? Number(d.current).toFixed(2) : '—') + '</b>' + (nx ? ' <span style="color:#7a5a12">· NEXT ' + Number(nx.rate).toFixed(2) + ' ON ' + long(nx.from) + '</span>' : '') + ' · <u>VIEW EXCHANGE RATE ›</u>';

                box.html('<a class="hx-lk" style="display:inline-block;background:#fff0c9;border:1px solid #d9b25f;border-radius:8px;padding:6px 14px;font:800 11px \'Segoe UI\',Arial,sans-serif;text-transform:uppercase;color:#0a2c55;cursor:pointer">' + txt + '</a>');
                box.find('.hx-lk').on('click', () => { window.location.hash = '#ExchangeRate'; });
            };

            if (this.sar) { paint(); } else { Espo.Ajax.getRequest('HkRate').then(r => { this.sar = r; paint(); }, x => { if (x) { x.errorIsHandled = true; } }); }
        }

        bind() {
            const root = this.$el.find('.hr-pg');
            this.sarMount();

            root.find('.hr-tab').on('click', e => { this.cur = e.currentTarget.getAttribute('data-k'); this.draw(); });
            root.find('[data-a="addPeriod"]').on('click', () => this.dlgPeriod());
            root.find('[data-a="addHotel"]').on('click', () => this.dlgHotel());
            root.find('td.ed').on('click', e => this.edit($(e.currentTarget)));
            root.find('.hr-del').on('click', e => this.delHotel($(e.currentTarget).closest('tr').attr('data-id')));
            root.find('.hr-rvb').on('click', e => this.dlgRevise($(e.currentTarget).closest('tr').attr('data-h')));
            this.loadUse(root); /* HKU57 */
            root.find('.hr-hist').on('click', e => this.dlgHistory($(e.currentTarget).closest('tr').attr('data-h')));
            root.find('[data-a="revise"]').on('click', () => this.dlgRevise(null));
            root.find('[data-a="editPeriod"]').on('click', () => this.dlgEditPeriod());
            root.find('[data-a="delPeriod"]').on('click', () => this.dlgDelPeriod());
            root.find('.hr-rr a').on('click', e => {
                const id = e.currentTarget.getAttribute('data-n');

                Espo.Ajax.putRequest('Notification/' + id, {read: true}).then(() => { this.reqs = this.reqs.filter(n => n.id !== id); this.draw(); });
            });
        }

        edit(td) {
            if (td.find('input').length) { return; }

            const tr = td.closest('tr');
            const card = this.cards.filter(c => c.id === tr.attr('data-id'))[0];
            const f = td.attr('data-f');
            const old = Number(card[f]) || 0;
            const inp = $('<input type="text" inputmode="decimal" class="hr-in">').val(old || '');

            td.empty().append(inp);
            inp.focus().select();

            let done = false;
            const finish = save => {
                if (done) { return; }

                done = true;

                const raw = String(inp.val()).trim().replace(/^N\/?A$/i, '');
                const val = raw === '' ? 0 : Number(raw);

                if (!save || val === old) { this.draw(); return; }

                if (!isFinite(val) || val < 0) { this.toast('Enter a number, or leave it empty for N/A', true); this.draw(); return; }

                const label = COLS.filter(c => c[0] === f)[0][1];
                if (this.locked(card)) { this.toast('Started rates are locked. Use the pen to revise from a date', true); this.draw(); return; }

                const note = 'EDITED BY ' + String(this.getUser().get('userName') || this.getUser().get('name') || '').toUpperCase() + ' ON ' + ymd(new Date()) + ': ' + label + ' ' + (old || 'N/A') + ' → ' + (val || 'N/A');
                const body = {changeNote: note}; body[f] = val;

                Espo.Ajax.putRequest('CRateCard/' + card.id, body).then(() => {
                    card[f] = val;
                    this.toast('Saved');
                    this.draw();
                }, () => { this.toast('Could not save', true); this.draw(); });
            };

            inp.on('keydown', e => {
                if (e.key === 'Enter') { finish(true); } else if (e.key === 'Escape') { finish(false); }
            }).on('blur', () => finish(true));
        }

        dlg(title, body, okText, onOk) {
            const ov = $('<div class="hr-ov"><div class="hr-dg"><div class="hr-dh">' + esc(title) + '</div><div class="hr-db">' + body + '</div><div class="hr-df"><button class="hr-b2" data-x="c">Cancel</button><button class="hr-b" data-x="ok">' + esc(okText) + '</button></div></div></div>').appendTo(this.$el.find('.hr-pg'));

            ov.on('click', e => { if (e.target === ov[0]) { ov.remove(); } });
            ov.find('[data-x="c"]').on('click', () => ov.remove());
            ov.find('[data-x="ok"]').on('click', () => onOk(ov));

            return ov;
        }

        bad(ov, sel, msg) {
            ov.find('.hr-err').remove();
            ov.find('.hr-fi').removeClass('bad');
            ov.find(sel).addClass('bad').after('<div class="hr-err">' + esc(msg) + '</div>').focus();
        }

        dlgPeriod() {
            const per = this.periods();
            const cur = per.filter(p => this.pkey(p) === this.cur)[0];
            const last = per[per.length - 1];
            let from = '';

            if (last && last[1]) {
                const n = new Date(last[1]); n.setDate(n.getDate() + 1); from = ymd(n);
            }

            const dm = s => s ? s.split('-').reverse().join('-') : '';
            const ov = this.dlg('Add Period', '<div class="hr-p">The rates of <b>' + esc(cur ? this.label(cur) : 'the selected period') + '</b> are copied into the new period. Then change the numbers that moved.</div>' +
                '<label>FROM (DD-MM-YYYY)</label><input class="hr-fi" id="hr-from" value="' + dm(from) + '" placeholder="DD-MM-YYYY">' +
                '<label>TO (DD-MM-YYYY)</label><input class="hr-fi" id="hr-to" placeholder="DD-MM-YYYY">' +
                '<label style="display:flex;gap:6px;align-items:center;margin-top:12px"><input type="checkbox" id="hr-blank"> START EMPTY (ALL RATES N/A, I WILL TYPE THEM)</label>', 'Create Period', ov => {
                const f = parseDmy(ov.find('#hr-from').val()), t = parseDmy(ov.find('#hr-to').val());

                if (!f) { return this.bad(ov, '#hr-from', 'Enter the start date as DD-MM-YYYY'); }
                if (!t) { return this.bad(ov, '#hr-to', 'Enter the end date as DD-MM-YYYY'); }
                if (t < f) { return this.bad(ov, '#hr-to', 'The end date is before the start date'); }

                const clash = per.filter(p => f <= (p[1] || '9999-12-31') && t >= p[0])[0];

                if (clash) { return this.bad(ov, '#hr-from', 'These dates overlap ' + this.label(clash)); }

                const src = cur ? this.latest(cur) : [];
                let chain = Promise.resolve();

                ov.find('[data-x="ok"]').prop('disabled', true).text('Creating…');

                src.forEach(c => {
                    const b = {name: c.hotelName + ' · RATE PP · ' + f + ' TO ' + t, hotelId: c.hotelId, hotelName: c.hotelName, kind: 'Selling', basis: 'Per Person', currency: 'SAR', customerType: 'All', effectiveFrom: f, effectiveTo: t};

                    const blank = ov.find('#hr-blank').is(':checked');

                    COLS.forEach(x => { b[x[0]] = blank ? 0 : (c[x[0]] || 0); });
                    chain = chain.then(() => Espo.Ajax.postRequest('CRateCard', b));
                });

                chain.then(() => { ov.remove(); this.cur = f + '|' + t; return this.reload(); }).then(() => { this.toast('Period created'); window.HKAlertPrompt && window.HKAlertPrompt('RATES REVISED', 'NEW HOTEL RATE PERIOD ADDED - NIGHTS ' + f + ' TO ' + t + '. OPEN HOTEL RATES TO SEE THE RATES OF EVERY HOTEL'); }, () => { ov.remove(); this.toast('Could not create all rates', true); this.reload(); });
            });
        }

        dlgHotel() {
            const per = this.periods();
            const p = per.filter(x => this.pkey(x) === this.cur)[0];

            if (!p) { return this.toast('Add a period first', true); }

            const have = {};

            this.inP(p).forEach(c => { have[c.hotelId] = 1; });

            const opts = this.hotels.filter(h => !have[h.id]).map(h => '<option value="' + h.id + '">' + esc(h.name) + '</option>').join('');
            const mk = (h, ov) => Espo.Ajax.postRequest('CRateCard', {name: h.name + ' · RATE PP · ' + p[0] + ' TO ' + p[1], hotelId: h.id, hotelName: h.name, kind: 'Selling', basis: 'Per Person', currency: 'SAR', customerType: 'All', effectiveFrom: p[0], effectiveTo: p[1] || null})
                .then(() => { ov.remove(); return this.reload(); }).then(() => this.toast('Hotel added'), () => { this.toast('Could not add the hotel', true); });

            const ov2 = this.dlg('Add Hotel To ' + this.label(p), '<label>HOTEL</label><select class="hr-fi" id="hr-h">' + opts + '<option value="__new">+ A NEW HOTEL (NOT IN THE LIST)</option></select>' +
                '<div id="hr-nw" style="display:none"><label>NEW HOTEL NAME</label><input class="hr-fi" id="hr-nn" placeholder="HOTEL NAME" style="text-transform:uppercase"><label>CITY</label><select class="hr-fi" id="hr-nc"><option>Makkah</option><option>Madinah</option></select></div>' +
                '<div class="hr-p" style="margin-top:8px">The hotel is added with N/A rates. Click the cells to type the rates.</div>', 'Add Hotel', ov => {
                const id = ov.find('#hr-h').val();

                if (id !== '__new') { return mk(this.hotels.filter(x => x.id === id)[0], ov); }

                const nm = String(ov.find('#hr-nn').val() || '').trim().toUpperCase();

                if (!nm) { return this.bad(ov, '#hr-nn', 'Type the hotel name'); }
                if (this.hotels.some(x => String(x.name).toUpperCase() === nm)) { return this.bad(ov, '#hr-nn', 'This hotel already exists - choose it from the list'); }

                ov.find('[data-x="ok"]').prop('disabled', true);
                Espo.Ajax.postRequest('CHotel', {name: nm, hotelName: nm, city: ov.find('#hr-nc').val()}).then(h => { this.hotels.push(h); return mk(h, ov); }, () => { ov.find('[data-x="ok"]').prop('disabled', false); this.toast('Could not create the hotel', true); });
            });

            ov2.find('#hr-h').on('change', e => ov2.find('#hr-nw').toggle(e.target.value === '__new'));

            if (!opts) { ov2.find('#hr-h').val('__new'); ov2.find('#hr-nw').show(); }
        }

        periodCards() {
            const p = this.periods().filter(x => this.pkey(x) === this.cur)[0];

            return p ? this.inP(p) : [];
        }

        dlgEditPeriod() {
            const per = this.periods();
            const p = per.filter(x => this.pkey(x) === this.cur)[0];
            const dm = s => s ? s.split('-').reverse().join('-') : '';

            if (p[0] <= ymd(new Date())) { return this.toast('This period has started and is locked', true); }
            if (this.inP(p).length !== Object.keys(this.groups(p)).length) { return this.toast('Some hotels in this period are revised from a date, so its dates cannot be moved', true); }

            this.dlg('Change Dates', '<div class="hr-p">All hotels of <b>' + esc(this.label(p)) + '</b> move to the new dates. Saved vouchers keep their own rates.</div>' +
                '<label>FROM (DD-MM-YYYY)</label><input class="hr-fi" id="hr-from" value="' + dm(p[0]) + '"><label>TO (DD-MM-YYYY)</label><input class="hr-fi" id="hr-to" value="' + dm(p[1]) + '">', 'Save Dates', ov => {
                const f = parseDmy(ov.find('#hr-from').val()), t = parseDmy(ov.find('#hr-to').val());

                if (!f) { return this.bad(ov, '#hr-from', 'Enter the start date as DD-MM-YYYY'); }
                if (!t) { return this.bad(ov, '#hr-to', 'Enter the end date as DD-MM-YYYY'); }
                if (t < f) { return this.bad(ov, '#hr-to', 'The end date is before the start date'); }

                const clash = per.filter(x => this.pkey(x) !== this.cur && f <= (x[1] || '9999-12-31') && t >= x[0])[0];

                if (clash) { return this.bad(ov, '#hr-from', 'These dates overlap ' + this.label(clash)); }

                ov.find('[data-x="ok"]').prop('disabled', true).text('Saving…');

                let chain = Promise.resolve();

                this.periodCards().forEach(c => { chain = chain.then(() => Espo.Ajax.putRequest('CRateCard/' + c.id, {effectiveFrom: f, effectiveTo: t, name: c.hotelName + ' · RATE PP · ' + f + ' TO ' + t})); });
                chain.then(() => { ov.remove(); this.cur = f + '|' + t; return this.reload(); }).then(() => this.toast('Dates saved'), () => { ov.remove(); this.toast('Could not change all dates', true); this.reload(); });
            });
        }

        dlgDelPeriod() {
            const p = this.periods().filter(x => this.pkey(x) === this.cur)[0];
            const list = this.periodCards();

            this.dlg('Delete Period', '<div class="hr-p">Delete <b>' + esc(this.label(p)) + '</b> with its ' + list.length + ' hotel rate row' + (list.length === 1 ? '' : 's') + '? Saved vouchers keep their own rates. This cannot be undone.</div>', 'Delete', ov => {
                ov.find('[data-x="ok"]').prop('disabled', true).text('Deleting…');

                let chain = Promise.resolve();

                list.forEach(c => { chain = chain.then(() => Espo.Ajax.deleteRequest('CRateCard/' + c.id)); });
                chain.then(() => { ov.remove(); this.cur = null; return this.reload(); }).then(() => this.toast('Period deleted'), () => { ov.remove(); this.toast('Could not delete everything', true); this.reload(); });
            });
        }

        delHotel(id) {
            const c = this.cards.filter(x => x.id === id)[0];

            if (!c) { return; }
            if (this.locked(c)) { return this.toast('Started rates are locked', true); }

            this.dlg('Remove Hotel', '<div class="hr-p">Remove <b>' + esc(c.hotelName) + '</b> from this period? The hotel itself stays in the system.</div>', 'Remove', ov => {
                Espo.Ajax.deleteRequest('CRateCard/' + id).then(() => { ov.remove(); return this.reload(); }).then(() => this.toast('Hotel removed'), () => { ov.remove(); this.toast('Could not remove', true); });
            });
        }



        /* ---------- HKU57: vouchers that fall in a rate row ---------- */
        loadUse(root) {
            if (!this.isAdm) { return; }

            const ids = [];

            root.find('td.vu').each(function () { ids.push($(this).attr('data-c')); });

            if (!ids.length) { return; }

            Espo.Ajax.getRequest('HkRateUse', {ids: ids.join(',')}).then(r => {
                ids.forEach(id => {
                    const u = (r || {})[id] || {vouchers: 0, nights: 0}, td = root.find('td.vu[data-c="' + id + '"]');

                    td.html(u.vouchers ? '<span class="hr-u" data-c="' + id + '">' + u.vouchers + (u.vouchers === 1 ? ' VOUCHER' : ' VOUCHERS') + ' ›</span>' : '<span class="hr-u z">NONE</span>');
                    root.find('td.vn[data-c="' + id + '"]').text(u.nights || 0);
                });
                root.find('.hr-u[data-c]').on('click', e => this.dlgUse($(e.currentTarget).attr('data-c')));
            }, x => { if (x) { x.errorIsHandled = true; } root.find('td.vu,td.vn').text('–'); });
        }

        dlgUse(cardId) {
            Espo.Ajax.getRequest('HkRateUse', {id: cardId}).then(d => {
                let t = '<div class="rv-bar"><span class="rv-chip">VOUCHERS <b>' + d.vouchers + '</b></span><span class="rv-chip">NIGHTS <b>' + d.nights + '</b></span><span class="rv-chip">SELLING TOTAL <b>SAR ' + this.num(Number(d.total) || 0) + '</b></span></div>' +
                    '<table class="rv-t"><thead><tr><th class="l">VOUCHER</th><th class="l">FAMILY HEAD</th><th>AGENT</th><th>CHECK-IN</th><th>CHECK-OUT</th><th>NIGHTS IN THIS RATE</th><th>ROOM</th><th>RATE USED</th><th>STATUS</th></tr></thead><tbody>';

                (d.rows || []).forEach(r => {
                    t += '<tr><td class="l">' + esc(r.voucher) + '</td><td class="l">' + esc(r.familyHead) + '</td><td>' + esc(r.agent || 'DIRECT') + '</td><td>' + esc(long(r.checkIn)) + '</td><td>' + esc(long(r.checkOut)) + '</td><td>' + r.nights + (r.stayNights > r.nights ? ' <small>(OF ' + r.stayNights + ')</small>' : '') + '</td><td>' + esc(r.roomType) + (r.rooms > 1 ? ' × ' + r.rooms : '') + '</td><td>' + this.num(Number(r.rate) || 0) + '</td><td>' + esc(String(r.status).toUpperCase()) + '</td></tr>';
                });

                if (!(d.rows || []).length) { t += '<tr><td colspan="9" class="hr-none">NO VOUCHERS FOR THIS HOTEL IN THESE DATES</td></tr>'; }

                const ov = this.dlg((d.hotel || 'Hotel') + ' · ' + long(d.from) + ' – ' + (d.to ? long(d.to) : 'OPEN') + ' · Vouchers', t + '</tbody></table><div class="hr-p" style="margin-top:8px">A STAY THAT CROSSES TWO RATES IS COUNTED NIGHT BY NIGHT. RATE USED IS WHAT THE VOUCHER LINE CHARGED PER ROOM PER NIGHT (SAR). CANCELLED VOUCHERS ARE LEFT OUT.</div>', 'Close', o => o.remove());

                ov.addClass('rv-wide');
                ov.find('[data-x="c"]').hide();
            }, x => { if (x) { x.errorIsHandled = true; } this.toast('Could not load the vouchers', true); });
        }

        /* ---------- HKR56: revise from a date + history ---------- */
        R5() { return COLS.slice(0, 5); }

        cardOn(hid, d) {
            return this.cards.filter(c => c.hotelId === hid && c.effectiveFrom <= d && (!c.effectiveTo || c.effectiveTo >= d))[0] || null;
        }

        dlgRevise(hid) {
            const per = this.periods(), p = per.filter(x => this.pkey(x) === this.cur)[0];

            if (!p) { return this.toast('Add a period first', true); }

            const today = ymd(new Date());
            const hs = Object.keys(this.groups(p)).map(id => this.hotels.filter(h => h.id === id)[0]).filter(Boolean)
                .sort((a, b) => this.city(a) < this.city(b) ? 1 : this.city(a) > this.city(b) ? -1 : this.order(a.name) - this.order(b.name));
            const dm = s => s ? s.split('-').reverse().join('-') : '';
            let from = today;

            if (p[1] && p[1] < today) { return this.toast('This period has ended', true); }

            const opts = '<option value="__all">ALL HOTELS OF THIS PERIOD</option>' + hs.map(h => '<option value="' + h.id + '"' + (h.id === hid ? ' selected' : '') + '>' + esc(h.name) + '</option>').join('');
            const body = '<div class="rv-top"><div><label>NEW RATES START FROM</label><div class="rv-dt"><input class="hr-fi" id="rv-d" value="' + dm(from) + '" placeholder="DD-MM-YYYY" maxlength="10"><span class="fas fa-calendar-days rv-cal"></span><input type="date" id="rv-n" min="' + today + '" tabindex="-1"></div></div>' +
                '<div><label>TIME (24-HOUR)</label><input class="hr-fi" id="rv-t" value="' + (() => { const q = new Date(Date.now() + 600000); return String(q.getHours()).padStart(2, '0') + ':' + String(q.getMinutes()).padStart(2, '0'); })() + '" placeholder="HH:MM" maxlength="5"></div>' +
                '<div><label>APPLIES TO</label><select class="hr-fi" id="rv-h">' + opts + '</select></div></div>' +
                '<div class="rv-mode"><input type="radio" name="rv-m" value="t" checked style="display:none"><label style="margin:0">THE NEW RATE IS USED FOR <b>VOUCHERS CREATED FROM THAT MOMENT ON</b> (ALL THEIR NIGHTS). A VOUCHER CREATED BEFORE IT KEEPS THE OLD RATE FOR EVERY NIGHT OF ITS STAY, EVEN THE NIGHTS AFTER THE CHANGE.</label></div><div id="rv-tb"></div><div id="rv-wh" class="rv-wh"></div>';
            const ov = this.dlg('Revise Rates From A Date', body, 'Save Revision', ov => this.saveRevise(ov, p));
            const pick = () => { const v = ov.find('#rv-h').val(); return v === '__all' ? hs : hs.filter(h => h.id === v); };
            const paint = () => {
                const d = parseDmy(ov.find('#rv-d').val()), list = pick();
                const keep = {};

                ov.find('#rv-tb input[data-k]').each(function () { keep[$(this).attr('data-k')] = $(this).val(); });

                let t = '<table class="rv-t"><thead><tr><th class="l">HOTEL</th><th></th>' + this.R5().map(c => '<th>' + c[1] + '</th>').join('') + '</tr></thead><tbody>';

                list.forEach(h => {
                    const c = ov.find('input[name="rv-m"]:checked').val() === 't' ? this.liveCard(p, h.id) : (d ? this.cardOn(h.id, d) : null);

                    t += '<tr><td class="l" rowspan="2">' + esc(h.name) + (c ? '' : '<div class="hr-err">NO RATE IN FORCE</div>') + '</td><td class="o">OLD</td>' + this.R5().map(x => '<td class="o">' + (c ? (Number(c[x[0]]) ? this.num(Number(c[x[0]])) : 'N/A') : '–') + '</td>').join('') + '</tr><tr><td class="n">NEW</td>' +
                        this.R5().map(x => {
                            const k = h.id + '|' + x[0], old = c ? (Number(c[x[0]]) || '') : '', val = keep[k] !== undefined ? keep[k] : old;

                            return '<td><input class="rv-i' + (String(val) !== String(old) ? ' ch' : '') + '" data-k="' + k + '" data-o="' + old + '" value="' + esc(val) + '"' + (c ? '' : ' disabled') + ' placeholder="N/A"></td>';
                        }).join('') + '</tr>';
                });

                ov.find('#rv-tb').html(t + '</tbody></table>');
                ov.find('#rv-tb input').on('input', e => { const i = $(e.currentTarget); i.toggleClass('ch', String(i.val()).trim() !== String(i.attr('data-o'))); wh(); });
                wh();
            };
            const wh = () => {
                const d = parseDmy(ov.find('#rv-d').val()), n = ov.find('#rv-tb input.ch').length, tm = String(ov.find('#rv-t').val()).trim();

                if (!d) { ov.find('#rv-wh').html(''); return; }

                if (ov.find('input[name="rv-m"]:checked').val() === 't') {
                    ov.find('#rv-wh').html('<b>WHAT WILL HAPPEN</b><ul><li>THE OLD RATES OF EACH CHANGED HOTEL ARE LOCKED ONE SECOND BEFORE <b>' + esc(long(d)) + ' ' + esc(tm) + '</b>. A VOUCHER CREATED UNTIL THEN KEEPS THEM.</li><li>FROM <b>' + esc(tm) + '</b> EVERY NEW VOUCHER LINE FOR THAT HOTEL USES THE NEW RATES FOR ALL ITS NIGHTS.</li><li>CHANGED NUMBERS ARE MARKED GOLD (' + n + ' CHANGED). HOTELS YOU DID NOT CHANGE ARE NOT TOUCHED. SAVED VOUCHERS KEEP THEIR RATES.</li><li>THE TIME IS THIS COMPUTER\'S TIME (PAKISTAN).</li></ul>');

                    return;
                }

                const prev = new Date(d); prev.setDate(prev.getDate() - 1);

                ov.find('#rv-wh').html('<b>WHAT WILL HAPPEN</b><ul><li>EACH CHANGED HOTEL: THE OLD RATES END ON <b>' + esc(long(ymd(prev))) + '</b> AND ARE LOCKED.</li><li>THE NEW RATES RUN FROM <b>' + esc(long(d)) + '</b> TO THE END OF THE PERIOD.</li><li>CHANGED NUMBERS ARE MARKED GOLD (' + n + ' CHANGED). HOTELS YOU DID NOT CHANGE ARE NOT TOUCHED.</li><li>NIGHTS BEFORE THAT DATE AND SAVED VOUCHERS KEEP THE OLD RATE.</li></ul>');
            };

            ov.addClass('rv-wide');
            ov.find('#rv-d').on('input', e => {
                const v = String(e.target.value).replace(/\D/g, '').slice(0, 8);

                e.target.value = v.length > 4 ? v.slice(0, 2) + '-' + v.slice(2, 4) + '-' + v.slice(4) : v.length > 2 ? v.slice(0, 2) + '-' + v.slice(2) : v;
                if (v.length === 8) { paint(); }
            });
            ov.find('.rv-cal').on('click', () => { const n = ov.find('#rv-n')[0]; try { n.showPicker(); } catch (x) { n.focus(); } });
            ov.find('#rv-n').on('change', e => { if (e.target.value) { ov.find('#rv-d').val(dm(e.target.value)); paint(); } });
            ov.find('#rv-h').on('change', paint);
            ov.find('input[name="rv-m"]').on('change', paint);
            ov.find('#rv-t').on('input', e => { const v = String(e.target.value).replace(/\D/g, '').slice(0, 4); e.target.value = v.length > 2 ? v.slice(0, 2) + ':' + v.slice(2) : v; wh(); });
            ov._paint = paint;
            paint();
        }

        saveTime(ov, p) {
            const d = parseDmy(ov.find('#rv-d').val()), tm = /^(\d{2}):(\d{2})$/.exec(String(ov.find('#rv-t').val()).trim());

            if (!d) { return this.bad(ov, '#rv-d', 'Enter the start date as DD-MM-YYYY'); }
            if (!tm || +tm[1] > 23 || +tm[2] > 59) { return this.bad(ov, '#rv-t', 'Enter the time as HH:MM (24-hour)'); }

            const dt = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +tm[1], +tm[2], 0);

            if (dt.getTime() < Date.now() + 30000) { return this.bad(ov, '#rv-d', 'The moment must be in the future'); }

            const act = this.toU(dt.getTime()), lock = this.toU(dt.getTime() - 1000), jobs = {};

            ov.find('#rv-tb input.ch').each(function () {
                const k = $(this).attr('data-k').split('|'), raw = String($(this).val()).trim().replace(/^N\/?A$/i, ''), v = raw === '' ? 0 : Number(raw);

                jobs[k[0]] = jobs[k[0]] || {};
                jobs[k[0]][k[1]] = v;
                jobs[k[0]].__bad = jobs[k[0]].__bad || !isFinite(v) || v < 0;
            });

            const ids = Object.keys(jobs);

            if (!ids.length) { return this.bad(ov, '#rv-d', 'Change at least one rate'); }

            for (let i = 0; i < ids.length; i++) {
                const c = this.liveCard(p, ids[i]), h = this.hotels.filter(x => x.id === ids[i])[0], nm = h ? h.name : 'A hotel';

                if (jobs[ids[i]].__bad) { return this.bad(ov, '#rv-tb', 'Enter numbers only, or leave empty for N/A'); }
                if (!c) { return this.bad(ov, '#rv-d', nm + ' has no rate in this period'); }
                if ((this.groups(p)[ids[i]] || []).some(z => this.pend(z))) { return this.bad(ov, '#rv-d', nm + ' already has a revision waiting. Cancel it in the history (clock) first.'); }
                if (c.activeFrom && c.activeFrom >= act) { return this.bad(ov, '#rv-d', nm + ': choose a moment after ' + this.fmtT(c.activeFrom)); }
            }

            ov.find('[data-x="ok"]').prop('disabled', true).text('Saving…');

            const who = String(this.getUser().get('userName') || this.getUser().get('name') || '').toUpperCase();
            let chain = Promise.resolve();

            ids.forEach(id => {
                const c = this.liveCard(p, id), job = jobs[id];
                const b = {name: c.hotelName + ' · RATE PP · ' + c.effectiveFrom + ' TO ' + (c.effectiveTo || 'OPEN') + ' · FROM ' + act.slice(0, 16), hotelId: c.hotelId, hotelName: c.hotelName, kind: 'Selling', basis: 'Per Person', currency: 'SAR', customerType: 'All', effectiveFrom: c.effectiveFrom, effectiveTo: c.effectiveTo || null, separateRate: c.separateRate || 0,
                    activeFrom: act, changeNote: 'REVISED BY ' + who + ' ON ' + this.nowU() + ' UTC FOR VOUCHERS FROM ' + act + ' UTC'};

                COLS.slice(0, 5).forEach(x => { b[x[0]] = job[x[0]] !== undefined ? job[x[0]] : (Number(c[x[0]]) || 0); });
                chain = chain.then(() => Espo.Ajax.putRequest('CRateCard/' + c.id, {lockedAt: lock})).then(() => Espo.Ajax.postRequest('CRateCard', b));
            });

            const hkMsg = ids.map(id => { const c = this.liveCard(p, id), job = jobs[id]; return String(c.hotelName).toUpperCase() + ' (NIGHTS ' + c.effectiveFrom + ' TO ' + (c.effectiveTo || 'OPEN') + '): ' + COLS.slice(0, 5).map(x => x[1] + ' ' + (job[x[0]] !== undefined ? job[x[0]] : (Number(c[x[0]]) || 0))).join(' / ') + ' SAR PER PERSON PER NIGHT'; }).join(' ;  ') + '. EFFECTIVE ' + this.fmtT(act) + '. VOUCHERS CREATED BEFORE THIS TIME KEEP THE OLD RATES'; /* HKN64 */
            chain.then(() => { ov.remove(); return this.reload(); }).then(() => { this.toast('Revision saved'); window.HKAlertPrompt && window.HKAlertPrompt('RATES REVISED', 'HOTEL RATES REVISED - ' + hkMsg); }, () => { ov.remove(); this.toast('Could not save the whole revision. Check the history of the hotel.', true); this.reload(); });
        }

        saveRevise(ov, p) {
            if (ov.find('input[name="rv-m"]:checked').val() === 't') { return this.saveTime(ov, p); }

            const d = parseDmy(ov.find('#rv-d').val()), today = ymd(new Date());

            if (!d) { return this.bad(ov, '#rv-d', 'Enter the start date as DD-MM-YYYY'); }
            if (d < today) { return this.bad(ov, '#rv-d', 'New rates cannot start in the past'); }

            const jobs = {};

            ov.find('#rv-tb input.ch').each(function () {
                const k = $(this).attr('data-k').split('|'), raw = String($(this).val()).trim().replace(/^N\/?A$/i, ''), v = raw === '' ? 0 : Number(raw);

                jobs[k[0]] = jobs[k[0]] || {};
                jobs[k[0]][k[1]] = v;
                jobs[k[0]].__bad = jobs[k[0]].__bad || !isFinite(v) || v < 0;
            });

            const ids = Object.keys(jobs);

            if (!ids.length) { return this.bad(ov, '#rv-d', 'Change at least one rate'); }

            for (let i = 0; i < ids.length; i++) {
                const c = this.cardOn(ids[i], d), h = this.hotels.filter(x => x.id === ids[i])[0];

                if (jobs[ids[i]].__bad) { return this.bad(ov, '#rv-tb', 'Enter numbers only, or leave empty for N/A'); }
                if (!c) { return this.bad(ov, '#rv-d', (h ? h.name : 'A hotel') + ' has no rate in force on that date'); }
                if (c.effectiveFrom >= d) { return this.bad(ov, '#rv-d', (h ? h.name : 'A hotel') + ': the date must be after ' + long(c.effectiveFrom) + ' (that rate starts then and is locked)'); }
            }

            ov.find('[data-x="ok"]').prop('disabled', true).text('Saving…');

            const who = String(this.getUser().get('userName') || this.getUser().get('name') || '').toUpperCase();
            const prev = new Date(d); prev.setDate(prev.getDate() - 1);
            const pv = ymd(prev);
            let chain = Promise.resolve();

            ids.forEach(id => {
                const c = this.cardOn(id, d), job = jobs[id];
                const b = {name: c.hotelName + ' · RATE PP · ' + d + ' TO ' + (c.effectiveTo || 'OPEN'), hotelId: c.hotelId, hotelName: c.hotelName, kind: 'Selling', basis: 'Per Person', currency: 'SAR', customerType: 'All', effectiveFrom: d, effectiveTo: c.effectiveTo || null, separateRate: c.separateRate || 0,
                    changeNote: 'REVISED BY ' + who + ' ON ' + today + ' FROM ' + d};

                COLS.slice(0, 5).forEach(x => { b[x[0]] = job[x[0]] !== undefined ? job[x[0]] : (Number(c[x[0]]) || 0); });
                chain = chain
                    .then(() => Espo.Ajax.putRequest('CRateCard/' + c.id, {effectiveTo: pv, name: c.hotelName + ' · RATE PP · ' + c.effectiveFrom + ' TO ' + pv}))
                    .then(() => Espo.Ajax.postRequest('CRateCard', b));
            });

            chain.then(() => { ov.remove(); return this.reload(); }).then(() => this.toast('Revision saved'), () => { ov.remove(); this.toast('Could not save the whole revision. Check the history of the hotel.', true); this.reload(); });
        }

        dlgHistory(hid) {
            const h = this.hotels.filter(x => x.id === hid)[0], today = ymd(new Date());
            const rows = this.cards.filter(c => c.hotelId === hid).sort((a, b) => a.effectiveFrom < b.effectiveFrom ? 1 : -1);
            let t = '<table class="rv-t"><thead><tr><th class="l">NIGHTS FROM</th><th class="l">NIGHTS TO</th>' + this.R5().map(c => '<th>' + c[1] + '</th>').join('') + '<th>VOUCHERS</th><th>NIGHTS</th><th>FOR VOUCHERS CREATED</th><th></th></tr></thead><tbody>'; /* HKH59 */

            rows.forEach(c => {
                const lk = this.locked(c);

                t += '<tr' + (lk ? '' : ' class="cur"') + '><td class="l">' + esc(long(c.effectiveFrom)) + '</td><td class="l">' + esc(c.effectiveTo ? long(c.effectiveTo) : 'OPEN') + '</td>' + this.R5().map(x => '<td class="o">' + (Number(c[x[0]]) ? this.num(Number(c[x[0]])) : 'N/A') + '</td>').join('') + '<td class="vu" data-c="' + c.id + '"><span class="hr-u z">…</span></td><td class="vn" data-c="' + c.id + '">…</td><td class="o">' + (c.activeFrom ? 'FROM ' + esc(this.fmtT(c.activeFrom)) : 'ALWAYS') + (c.lockedAt ? '<br>UNTIL ' + esc(this.fmtT(c.lockedAt)) : '') + '</td><td>' + (this.pend(c) ? '<span class="fas fa-ban hr-cx" data-c="' + c.id + '" title="Cancel this waiting revision" style="cursor:pointer;color:#b3263a"></span>' : '<span class="fas ' + (lk ? 'fa-lock' : 'fa-pen') + '"></span>') + '</td></tr>';
            });

            const ov = this.dlg((h ? h.name : 'Hotel') + ' · Rate History', t + '</tbody></table><div class="hr-p" style="margin-top:8px">EVERY CHANGE IS KEPT WITH ITS DATES. PADLOCK = STARTED, NEVER CHANGES. PEN = NOT STARTED, CAN STILL BE EDITED.</div>', 'Close', o => o.remove());

            ov.addClass('rv-wide');
            ov.find('[data-x="c"]').hide();
            this.loadUse(ov);
            ov.find('.hr-cx').on('click', e => {
                const id = $(e.currentTarget).attr('data-c'), c = this.cards.filter(z => z.id === id)[0];

                if (!c) { return; }

                const prev = this.cards.filter(z => z.hotelId === c.hotelId && z.effectiveFrom === c.effectiveFrom && (z.effectiveTo || '') === (c.effectiveTo || '') && z.lockedAt && z.id !== id).sort((a, b) => a.lockedAt < b.lockedAt ? 1 : -1)[0];

                this.dlg('Cancel Waiting Revision', '<div class="hr-p">Cancel the revision that starts on <b>' + esc(this.fmtT(c.activeFrom)) + '</b>? The current rates stay as they are.</div>', 'Cancel Revision', o => {
                    o.find('[data-x="ok"]').prop('disabled', true);
                    (prev ? Espo.Ajax.putRequest('CRateCard/' + prev.id, {lockedAt: null}) : Promise.resolve()).then(() => Espo.Ajax.deleteRequest('CRateCard/' + id)).then(() => { o.remove(); ov.remove(); return this.reload(); }).then(() => this.toast('Revision cancelled'), () => { o.remove(); this.toast('Could not cancel', true); });
                });
            });
        }

        css() {
            return '<style>' +
                '.hr-u{display:inline-block;background:#fff0c9;border:1px solid #d9b25f;border-radius:99px;padding:2px 10px;font-weight:800;font-size:11px;cursor:pointer}.hr-u.z{background:#eef2f8;border-color:#dde5f0;color:#8a97ad;cursor:default}' +
                '.rv-bar{display:flex;gap:10px;margin:0 0 6px}.rv-chip{background:#eaf0fa;border-radius:8px;padding:6px 12px;font-weight:800;font-size:12px}.rv-chip b{color:#7a5a12}' +
                '.hr-b.navy{background:#0a2c55;color:#f3d98b}.hr-pill{display:inline-block;background:#e4f4e8;color:#1c6b34;border-radius:99px;padding:2px 10px;font-size:10px;font-weight:800;margin-left:8px}' +
                '.hr-lock{color:#9a7a2a;font-size:10px}.hr-rv{display:inline-block;margin-left:8px;background:#0a2c55;color:#f3d98b;border-radius:99px;padding:1px 8px;font-size:9px;font-weight:800}tr.rv td{background:#fff8e6}' +
                '.hr-t td.x{opacity:1;color:#0a2c55;cursor:default;white-space:nowrap}.hr-t td.x span{cursor:pointer;margin:0 3px;opacity:.75}.hr-t td.x span:hover{opacity:1}.hr-t td.x .hr-del{color:#b3263a}' +
                '.hr-ov.rv-wide .hr-dg{width:min(940px,96vw)}.hr-ov .hr-db{max-height:70vh;overflow:auto}' +
                '.rv-top{display:grid;grid-template-columns:1.2fr .6fr 1.4fr;gap:12px}.rv-mode{background:#fff8e6;border:1px solid #d9b25f;border-radius:10px;padding:8px 12px;margin-top:10px}.rv-mode label{display:block;font-size:11px;margin:3px 0;font-weight:700}.rv-mode input{margin-right:6px}.rv-dt{position:relative}.rv-dt .rv-cal{position:absolute;right:10px;top:10px;color:#0a2c55;cursor:pointer}.rv-dt #rv-n{position:absolute;right:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none}' +
                '.rv-t{width:100%;border-collapse:collapse;margin-top:10px;font-size:12px;color:#0a2c55}.rv-t th{font-size:10px;letter-spacing:.4px;padding:4px;text-align:center}.rv-t td{padding:3px 4px;text-align:center;border-top:1px solid #eef2f8}.rv-t .l{text-align:left;font-weight:700}' +
                '.rv-t td.o{color:#5b6b85}.rv-t td.n{font-weight:800;font-size:10px}.rv-t tr.cur td{background:#fff8e6}' +
                '.rv-i{width:54px;text-align:center;border:1px solid #cfd9ea;border-radius:6px;padding:3px;color:#0a2c55;font-weight:700}.rv-i.ch{border:2px solid #d9b25f;background:#fff4d6}' +
                '.rv-wh{background:#fbf6ea;border-radius:10px;padding:8px 12px;margin-top:10px;font-size:11px;color:#0a2c55}.rv-wh ul{margin:4px 0 0 16px;padding:0}' +
                '.hr-pg{position:relative;padding:4px 2px 24px}.hr-load,.hr-empty{padding:30px;text-align:center;color:#0a2c55;font-weight:700}' +
                '.hr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin:0 0 10px}.hr-head h3{margin:0;color:#0a2c55;font-weight:800;font-size:20px}' +
                '.hr-sub{color:#5b6b85;font-size:12px;margin-top:3px}.hr-btns{display:flex;gap:8px}' +
                '.hr-b{border:0;border-radius:99px;padding:8px 16px;background:linear-gradient(135deg,#f3d98b,#d9b25f);color:#0a2c55;font-weight:800;font-size:12px;cursor:pointer}.hr-b:disabled{opacity:.6}' +
                '.hr-b2{border:1px solid #d9b25f;border-radius:99px;padding:8px 16px;background:#fff;color:#0a2c55;font-weight:700;font-size:12px;cursor:pointer}' +
                '.hr-warn{background:#fff3e0;border:1px solid #f0c27a;color:#8a4b00;border-radius:10px;padding:8px 12px;margin:0 0 8px;font-weight:700;font-size:12px}' +
                '.hr-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.hr-tab{padding:7px 14px;border-radius:99px;background:#eaf0fa;color:#0a2c55!important;font-weight:800;font-size:12px;cursor:pointer;text-decoration:none!important;white-space:nowrap}' +
                '.hr-tab.on{background:#0a2c55;color:#f3d98b!important}.hr-tab i{font-style:normal;margin-left:6px;background:#d9b25f;color:#0a2c55;border-radius:99px;padding:1px 6px;font-size:9px}' +
                '.hr-per{color:#0a2c55;font-size:12px;margin:0 0 6px}.hr-per b{font-weight:800}' +
                '.hr-city{margin:12px 0 4px;color:#0a2c55;font-weight:800;font-size:12px;letter-spacing:.6px}' +
                '.hr-t{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e3eaf4;border-radius:12px;overflow:hidden}' +
                '.hr-t th{background:#0a2c55;color:#f3d98b;font-size:11px;font-weight:800;letter-spacing:.5px;padding:9px 6px;text-align:center;white-space:nowrap}' +
                '.hr-t td{padding:8px 6px;text-align:center;border-top:1px solid #eef2f8;font-size:13px;color:#0a2c55;font-variant-numeric:tabular-nums}' +
                '.hr-t th.l,.hr-t td.l{text-align:left;padding-left:12px;font-weight:700}' +
                '.hr-t td.na{color:#9aa7bd;font-weight:600}.hr-t td.ed{cursor:pointer}.hr-t td.ed:hover{background:#fff8e6}' +
                '.hr-none{color:#9aa7bd;text-align:center}.hr-in{width:60px;text-align:center;border:2px solid #d9b25f;border-radius:6px;padding:2px;font-size:13px;color:#0a2c55}' +
                '.hr-req{background:#fff3e0;border:1px solid #f0c27a;border-radius:12px;padding:8px 12px;margin:0 0 10px}.hr-rt{color:#8a4b00;font-weight:800;font-size:12px;margin-bottom:4px}.hr-rr{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-top:1px dashed #f0c27a;color:#0a2c55;font-weight:700;font-size:12px}.hr-rr a{cursor:pointer;color:#0a2c55!important;background:#fff;border:1px solid #d9b25f;border-radius:99px;padding:1px 10px;font-size:11px;text-decoration:none!important}' +
                '.hr-lk{cursor:pointer;margin-left:10px;color:#0a2c55!important;font-weight:800;text-decoration:underline!important}.hr-lk.red{color:#a12622!important}.hr-t td.x{cursor:pointer;color:#b3263a;opacity:.55}.hr-t td.x:hover{opacity:1;background:#fff5f4}' +
                '.hr-note{margin-top:10px;color:#5b6b85;font-size:11px}' +
                '.hr-toast{position:fixed;left:50%;top:18%;transform:translateX(-50%);background:#0a2c55;color:#f3d98b;padding:10px 22px;border-radius:99px;font-weight:800;font-size:13px;z-index:2000;box-shadow:0 8px 24px rgba(10,44,85,.3)}.hr-toast.bad{background:#a12622;color:#fff}' +
                '.hr-ov{position:fixed;inset:0;background:rgba(6,20,45,.55);z-index:1900;display:flex;align-items:center;justify-content:center}' +
                '.hr-dg{background:#fff;border-radius:16px;border:1px solid #d9b25f;width:min(420px,92vw);overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35)}' +
                '.hr-dh{background:linear-gradient(135deg,#0a2c55,#123a7a);color:#f3d98b;font-weight:800;text-align:center;padding:12px;border-bottom:3px solid #d9b25f}' +
                '.hr-db{padding:16px 18px}.hr-db label{display:block;font-size:11px;font-weight:800;color:#0a2c55;margin:10px 0 3px}.hr-p{font-size:12px;color:#44546f}' +
                '.hr-fi{width:100%;border:1px solid #cfd9ea;border-radius:8px;padding:8px 10px;color:#0a2c55;font-weight:600}.hr-fi.bad{border:2px solid #c0392b;background:#fff5f4}.hr-err{color:#c0392b;font-size:11px;font-weight:700;margin-top:3px}' +
                '.hr-df{display:flex;justify-content:center;gap:10px;padding:0 18px 16px}' +
                '</style>';
        }
    };
});
