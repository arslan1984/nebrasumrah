/* HKX51 - Price Lists > Exchange Rate: SAR -> PKR with effective dates (cards + full table with locks) */
define('custom:views/exchange-rate/index', ['view'], function (View) {

    const MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const long = s => { const p = (s || '').split('-'); return p.length === 3 ? p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0] : ''; };
    const dm = s => s ? s.split('-').reverse().join('-') : '';
    const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const parseDmy = t => { const m = /^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\s*$/.exec(t || ''); if (!m) { return null; } const d = new Date(+m[3], +m[2] - 1, +m[1]); return (d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1]) ? ymd(d) : null; };
    const dayBefore = s => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() - 1); return ymd(d); };

    const CSS = '<style>.ex{font-family:"Segoe UI",Inter,Arial,sans-serif;color:#0a2c55;text-transform:uppercase;padding:4px 2px 24px;position:relative}.ex h3{margin:0;font-weight:800;font-size:20px}.ex .sub{color:#5b6b85;font-size:12px;margin:3px 0 12px}' +
        '.ex .cards{display:flex;gap:14px;align-items:stretch;margin:6px 0 14px;flex-wrap:wrap}.ex .c1{flex:1.2;min-width:230px;background:#0a2c55;color:#fff;border-radius:14px;padding:14px 20px;border-bottom:4px solid #d9b25f}.ex .c1 small,.ex .c2 small{display:block;font-size:11px;letter-spacing:.05em}.ex .c1 small{color:#f3d98b}.ex .c1 b{display:block;font:800 36px/1.2 "Segoe UI",Arial,sans-serif}.ex .c1 em{font-style:normal;font-size:11px}' +
        '.ex .c2{flex:1;min-width:200px;background:#fff;border:2px dashed #d9b25f;border-radius:14px;padding:14px 20px}.ex .c2 small{color:#7a5a12}.ex .c2 b{display:block;font:800 30px/1.2 "Segoe UI",Arial,sans-serif}.ex .c2 em{font-style:normal;font-size:11px;color:#7a5a12}.ex u{cursor:pointer}' +
        '.ex .c3{flex:.6;min-width:120px;background:#fff0c9;border:1px solid #d9b25f;border-radius:14px;padding:14px;display:flex;flex-direction:column;justify-content:center;align-items:center;cursor:pointer;font-weight:800;font-size:12px;text-align:center}.ex .c3 i{font:800 28px/1 "Segoe UI",Arial,sans-serif;font-style:normal}.ex .c3 s{text-decoration:none;font-size:10px;color:#7a5a12;font-weight:600}' +
        '.ex table{width:100%;border-collapse:collapse;background:#fff;font-size:12px}.ex th{background:#0a2c55;color:#f3d98b;font-size:11px;padding:8px;text-align:left;font-weight:800}.ex td{padding:8px;border-bottom:1px solid #f0e6d0}.ex .r{text-align:right}' +
        '.ex .st{display:inline-block;padding:2px 9px;border-radius:9px;font-size:10px;font-weight:800}.ex .st.n{background:#e0ecff;color:#1a4a8a}.ex .st.u{background:#dff3e4;color:#1a7a3a}.ex .st.p{background:#eee;color:#666}.ex tr.cur td{background:#fff7dc}.ex tr.nx td{background:#fbf6ea}' +
        '.ex .note{margin-top:10px;font-size:11px;color:#7a5a12}.ex .ov{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(10,44,85,.55);z-index:3000;display:flex;align-items:center;justify-content:center}' +
        '.ex .dg{background:#fff;border:2px solid #d9b25f;border-radius:12px;width:400px;max-width:92vw;padding:16px 18px;box-shadow:0 8px 24px rgba(10,44,85,.35)}.ex .dh{font:800 14px "Segoe UI",Arial,sans-serif;text-align:center;margin-bottom:10px}.ex .dg label{display:block;font-size:10px;color:#7a5a12;margin:8px 0 3px;font-weight:700}' +
        '.ex .dg input{width:100%;border:1px solid #d9b25f;border-radius:6px;padding:6px 10px;font:700 13px "Segoe UI",Arial,sans-serif;text-transform:uppercase;color:#0a2c55;box-sizing:border-box}.ex .dg input.bad{border-color:#c0392b;background:#fdecea}.ex .err{color:#c0392b;font-size:11px;margin-top:3px}' +
        '.ex .df{display:flex;gap:10px;justify-content:center;margin-top:14px}.ex .b{background:#0a2c55;color:#f3d98b;border:0;border-radius:8px;padding:7px 22px;font:800 12px "Segoe UI",Arial,sans-serif;cursor:pointer;text-transform:uppercase}.ex .b2{background:#fff;color:#0a2c55;border:1px solid #d9b25f;border-radius:8px;padding:6px 18px;font:800 12px "Segoe UI",Arial,sans-serif;cursor:pointer;text-transform:uppercase}' +
        '.ex .tt{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0a2c55;color:#f3d98b;padding:8px 18px;border-radius:8px;font:800 12px "Segoe UI",Arial,sans-serif;z-index:3100}.ex .tt.bad{background:#c0392b;color:#fff}</style>';

    return class extends View {

        templateContent = '<div class="ex"></div>';

        setup() {
            this.isAdm = !!(this.getUser() && this.getUser().isAdmin());
            this.data = null;
            this.load();
        }

        load() {
            return Espo.Ajax.getRequest('HkRate').then(r => { this.data = r; if (this.isRendered()) { this.draw(); } }, x => { if (x) { x.errorIsHandled = true; } this.data = {rates: [], today: ymd(new Date())}; if (this.isRendered()) { this.draw(); } });
        }

        afterRender() { this.draw(); }

        el0() { return this.element && this.element.querySelector ? this.element.querySelector('.ex') : this.$el.find('.ex')[0]; }

        toast(msg, bad) {
            const el = this.el0(), t = document.createElement('div');

            t.className = 'tt' + (bad ? ' bad' : '');
            t.textContent = msg;
            el.appendChild(t);
            setTimeout(() => t.remove(), 2200);
        }

        draw() {
            const el = this.el0();

            if (!el) { return; }
            if (!this.data) { el.innerHTML = CSS + '<div style="padding:30px;text-align:center;font-weight:700">LOADING…</div>'; return; }

            const rs = this.data.rates || [], today = this.data.today || ymd(new Date());
            let cur = null, nxt = null;

            rs.forEach(r => { if (r.from <= today) { cur = r; } else if (!nxt) { nxt = r; } });

            let h = CSS + '<h3>Exchange Rate</h3><div class="sub">SAR → PKR · A document uses the rate in force on its own date. A rate that has started is locked.</div><div class="cards">';

            h += '<div class="c1"><small>SAR → PKR · IN USE TODAY</small><b>' + (cur ? Number(cur.rate).toFixed(2) : '—') + '</b><em>1 SAR = ' + (cur ? Number(cur.rate).toFixed(2) : '?') + ' PKR' + (cur ? ' · SINCE ' + long(cur.from) + ' 🔒' : '') + '</em></div>';

            if (nxt) {
                const days = Math.round((new Date(nxt.from) - new Date(today)) / 86400000);

                h += '<div class="c2"><small>COMING · ' + long(nxt.from) + '</small><b>' + Number(nxt.rate).toFixed(2) + '</b><em>IN ' + days + ' DAY' + (days === 1 ? '' : 'S') + (this.isAdm ? ' · <u data-x="edit">EDIT</u> · <u data-x="del">CANCEL</u>' : '') + '</em></div>';
            } else {
                h += '<div class="c2"><small>NO CHANGE SCHEDULED</small><b>—</b><em>' + (this.isAdm ? 'USE + NEW RATE TO SCHEDULE ONE' : '') + '</em></div>';
            }

            if (this.isAdm) { h += '<div class="c3" data-x="new"><i>+</i>NEW RATE<s>PICK DATE + RATE</s></div>'; }

            h += '</div><table><tr><th>STARTS</th><th>ENDS</th><th class="r">1 SAR = PKR</th><th style="padding-left:20px">NOTE</th><th>SET BY</th><th>STATUS</th></tr>';

            rs.slice().reverse().forEach(r => {
                const i = rs.indexOf(r), end = rs[i + 1] ? long(dayBefore(rs[i + 1].from)) : 'OPEN';
                const isCur = r === cur, isNext = r.from > today;

                h += '<tr class="' + (isCur ? 'cur' : isNext ? 'nx' : '') + '"><td>' + long(r.from) + '</td><td>' + end + '</td><td class="r"><b>' + Number(r.rate).toFixed(2) + '</b></td><td style="padding-left:20px">' + esc(r.note || '—') + '</td><td>' + esc(String(r.by || 'ADMIN').toUpperCase()) + (r.at ? ' · ' + long(r.at.slice(0, 10)).slice(0, 6) : '') + '</td><td>' +
                    (isNext ? '<span class="st n">COMING · EDITABLE</span>' : isCur ? '<span class="st u">🔒 IN USE · LOCKED</span>' : '<span class="st p">🔒 PAST · LOCKED</span>') + '</td></tr>';
            });

            h += '</table><div class="note">EVERY SAR → PKR CONVERSION (WEBSITE PRICES, VOUCHERS, INVOICES, AGENT LEDGER TOTALS) USES THE RATE OF THE DOCUMENT DATE. A SAVED VOUCHER KEEPS THE RATE OF THE DAY IT WAS CREATED.</div>';
            el.innerHTML = h;

            const q = s => el.querySelector(s);

            if (q('[data-x="new"]')) { q('[data-x="new"]').addEventListener('click', () => this.dlg(null)); }
            if (q('[data-x="edit"]')) { q('[data-x="edit"]').addEventListener('click', () => this.dlg(nxt)); }
            if (q('[data-x="del"]')) { q('[data-x="del"]').addEventListener('click', () => this.cancelRate(nxt)); }
        }

        modal(title, body, okText, onOk) {
            const el = this.el0(), ov = document.createElement('div');

            ov.className = 'ov';
            ov.innerHTML = '<div class="dg"><div class="dh">' + esc(title) + '</div>' + body + '<div class="df"><button class="b2" data-c="1">CANCEL</button><button class="b" data-o="1">' + esc(okText) + '</button></div></div>';
            el.appendChild(ov);
            document.body.style.overflow = 'hidden';

            const close = () => { ov.remove(); document.body.style.overflow = ''; };

            ov.addEventListener('click', e => { if (e.target === ov) { close(); } });
            ov.querySelector('[data-c]').addEventListener('click', close);
            ov.querySelector('[data-o]').addEventListener('click', () => onOk(ov, close));

            return ov;
        }

        bad(ov, sel, msg) {
            ov.querySelectorAll('.err').forEach(e => e.remove());
            ov.querySelectorAll('input').forEach(i => i.classList.remove('bad'));

            const i = ov.querySelector(sel);

            i.classList.add('bad');
            i.insertAdjacentHTML('afterend', '<div class="err">' + esc(msg) + '</div>');
            i.focus();
        }

        cancelRate(r) {
            this.modal('Cancel Rate', '<div style="font-size:12px;text-align:center">CANCEL THE RATE <b>' + Number(r.rate).toFixed(2) + '</b> THAT WAS TO START ON <b>' + esc(long(r.from)) + '</b>? DOCUMENTS KEEP USING THE CURRENT RATE.</div>', 'CANCEL RATE', (ov, close) => {
                Espo.Ajax.request('HkRate/' + r.from, 'DELETE').then(res => { this.data = res; close(); this.draw(); this.toast('Rate cancelled'); }, x => { if (x) { x.errorIsHandled = true; } this.toast('Could not cancel', true); });
            });
        }

        dlg(r) {
            const ov = this.modal(r ? 'Edit Coming Rate' : 'New SAR Exchange Rate',
                '<label>EFFECTIVE FROM (DD-MM-YYYY)</label><div style="display:flex;gap:6px;position:relative"><input id="ex-from" value="' + dm(r ? r.from : '') + '" placeholder="DD-MM-YYYY"><button type="button" class="b2" id="ex-cal" title="CALENDAR" style="padding:4px 10px">&#128197;</button><input type="date" id="ex-nat" tabindex="-1" style="position:absolute;right:0;bottom:0;opacity:0;width:1px;height:1px;pointer-events:none"></div>' +
                '<label>1 SAR = PKR</label><input id="ex-rate" inputmode="decimal" value="' + (r ? r.rate : '') + '" placeholder="E.G. 76.50">' +
                '<label>NOTE (OPTIONAL)</label><input id="ex-note" value="' + esc(r ? r.note : '') + '" placeholder="E.G. BANK RATE REVISED">' +
                '<div style="font-size:11px;color:#7a5a12;margin-top:10px">DOCUMENTS DATED ON OR AFTER THIS DATE USE THE NEW RATE. EARLIER DOCUMENTS KEEP THEIR OWN. A RATE THAT HAS STARTED IS LOCKED.</div>', 'SAVE RATE', (o, close) => {
                    const f = parseDmy(o.querySelector('#ex-from').value), v = parseFloat(String(o.querySelector('#ex-rate').value).replace(/,/g, ''));

                    if (!f) { return this.bad(o, '#ex-from', 'Enter the start date as DD-MM-YYYY'); }
                    if (f < ymd(new Date())) { return this.bad(o, '#ex-from', 'A rate cannot start in the past'); }
                    if (!(v > 0)) { return this.bad(o, '#ex-rate', 'Enter the rate'); }

                    Espo.Ajax.postRequest('HkRate', {from: f, rate: v, note: String(o.querySelector('#ex-note').value || '').toUpperCase()}).then(res => {
                        if (r && r.from !== f) { return Espo.Ajax.request('HkRate/' + r.from, 'DELETE').then(res2 => res2, () => res); }

                        return res;
                    }).then(res => { this.data = res; close(); this.draw(); this.toast('Rate saved'); window.HKAlertPrompt && window.HKAlertPrompt('NOTICE', 'EXCHANGE RATE CHANGED - SAR 1 = PKR ' + v + ' - EFFECTIVE ' + long(f) + (String(o.querySelector('#ex-note').value || '').trim() ? ' (' + String(o.querySelector('#ex-note').value).trim().toUpperCase() + ')' : '')); /* HKN64 */ }, x => { if (x) { x.errorIsHandled = true; } this.bad(o, '#ex-from', 'Could not save - check the date and rate'); });
                });

            const from = ov.querySelector('#ex-from'), nat = ov.querySelector('#ex-nat');

            from.addEventListener('input', () => { const d = from.value.replace(/\D/g, '').slice(0, 8); from.value = d.length > 4 ? d.slice(0, 2) + '-' + d.slice(2, 4) + '-' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '-' + d.slice(2) : d; });
            ov.querySelector('#ex-cal').addEventListener('click', () => { nat.value = parseDmy(from.value) || ''; try { nat.showPicker(); } catch (e) { nat.focus(); nat.click(); } });
            nat.addEventListener('change', () => { from.value = dm(nat.value); });
        }
    };
});
