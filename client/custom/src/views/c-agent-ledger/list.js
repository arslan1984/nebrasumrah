/* HKL46 - Agent Ledger: a proper statement per currency (running balance, opening / closing, summary cards). Agents see their own; admin and sub admin pick an agent. */
define('custom:views/c-agent-ledger/list', ['view'], function (View) {

    const MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const long = s => { const p = (s || '').split('-'); return p.length === 3 ? p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0] : ''; };
    const num = v => (+v || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const dmy = t => { const m = /^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\s*$/.exec(t || ''); if (!m) { return ''; } return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0'); };

    const CSS = '.hkl{font-family:"Segoe UI",Inter,Arial,sans-serif;color:#0a2c55;text-transform:uppercase;padding:6px 2px}' +
        '.hkl .top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px}.hkl h2{margin:0;font:800 18px/1.2 "Segoe UI",Arial,sans-serif}' +
        '.hkl .tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:11px;color:#7a5a12;font-weight:700}' +
        '.hkl select,.hkl input{border:1px solid #d9b25f;border-radius:6px;padding:4px 8px;background:#fff;color:#0a2c55;font:700 12px "Segoe UI",Arial,sans-serif;text-transform:uppercase}.hkl input{width:104px}' +
        '.hkl .dp{position:relative;display:inline-flex;align-items:center;gap:2px}.hkl .cal{border:1px solid #d9b25f;background:#fff0c9;border-radius:6px;padding:3px 7px;cursor:pointer;font-size:13px;line-height:1}.hkl .nat{position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0}.hkl .btn{background:#0a2c55;color:#f3d98b;border:0;border-radius:6px;padding:5px 12px;font:800 11px "Segoe UI",Arial,sans-serif;cursor:pointer;text-transform:uppercase}' +
        '.hkl .cards{display:flex;gap:12px;margin:10px 0 14px;flex-wrap:wrap}.hkl .cd{flex:1;min-width:200px;background:#0a2c55;color:#fff;border-radius:10px;padding:12px 16px;border-bottom:3px solid #d9b25f}' +
        '.hkl .cd small{display:block;font-size:10px;color:#f3d98b;letter-spacing:.05em}.hkl .cd b{display:block;font:800 20px/1.3 "Segoe UI",Arial,sans-serif}.hkl .cd em{font-style:normal;font-size:10px}.hkl .cd strong{display:block;margin-top:4px;color:#f3d98b;font:800 14px "Segoe UI",Arial,sans-serif}' +
        '.hkl .cd.w{background:#fff;color:#0a2c55;border:1px solid #d9b25f;border-bottom:3px solid #d9b25f}.hkl .cd.w small{color:#7a5a12}' +
        '.hkl h3{margin:14px 0 6px;font:800 13px "Segoe UI",Arial,sans-serif}' +
        '.hkl table{width:100%;border-collapse:collapse;background:#fff;font-size:12px}.hkl th{background:#0a2c55;color:#f3d98b;font-size:11px;padding:7px 8px;text-align:left;font-weight:800}.hkl td{padding:6px 8px;border-bottom:1px solid #f0e6d0}' +
        '.hkl .r{text-align:right}.hkl .op td{background:#fbf6ea;font-weight:700}.hkl .cl td{background:#0a2c55;color:#f3d98b;font-weight:800;border:0}' +
        '.hkl .ok{background:#dff3e4;color:#1a7a3a;padding:1px 7px;border-radius:9px;font-size:10px;font-weight:800;margin-left:6px}.hkl .pd{color:#1a7a3a}' +
        '.hkl .ag{cursor:pointer}.hkl .ag:hover td{background:#fff0c9}.hkl .note{margin-top:10px;font-size:11px;color:#7a5a12}.hkl .empty{padding:24px;text-align:center;background:#fff;border:1px solid #d9b25f;border-radius:10px}';

    return class extends View {

        templateContent = '<div class="hkl"></div>';

        setup() {
            const u = this.getUser();

            this.staff = !(u && u.isPortal && u.isPortal());
            this.rows = [];
            this.ready = false;
            this.agent = '';
            Espo.Ajax.getRequest('HkRate').then(r => { if (r && r.current) { this.sarRate = r.current; if (this.ready && this.isRendered()) { this.draw(); } } }, x => { if (x) { x.errorIsHandled = true; } });
            this.from = '';
            this.to = '';
            this.load();
        }

        load() {
            const all = [], get = off => Espo.Ajax.getRequest('CAgentLedger', {maxSize: 200, offset: off, orderBy: 'entryDate', order: 'asc'}).then(r => {
                (r.list || []).forEach(x => all.push(x));

                return (r.list || []).length === 200 && all.length < 5000 ? get(off + 200) : null;
            });

            return get(0).then(() => {
                this.rows = all.sort((a, b) => (a.entryDate || '') < (b.entryDate || '') ? -1 : (a.entryDate || '') > (b.entryDate || '') ? 1 : (((+a.credit || 0) > 0 ? 1 : 0) - ((+b.credit || 0) > 0 ? 1 : 0)) || ((+a.serial || 0) - (+b.serial || 0)));
                this.ready = true;

                if (!this.staff) { this.agent = ''; }
                if (this.isRendered()) { this.draw(); }
            }).catch(() => { this.ready = true; if (this.isRendered()) { this.draw(); } });
        }

        afterRender() {
            if (!document.getElementById('hkl46-css')) {
                const s = document.createElement('style');

                s.id = 'hkl46-css';
                s.textContent = CSS;
                document.head.appendChild(s);
            }

            this.draw();
        }

        rate() { return +this.sarRate || +window.HK_SAR_PKR || 75; } /* HKR50 */

        ref(r) {
            const n = String(r.narration || '');
            let m = /PKG-BK:(\d+)/i.exec(n) || /booking\s+(\d+)/i.exec(n);

            if (m) { return 'BOOKING ' + m[1]; }

            m = /(TV-\d+|RC-\d+|CH-\d+)/i.exec(n);

            return m ? m[1].toUpperCase() : (r.voucherName || r.name || '');
        }

        detail(r) {
            let n = String(r.narration || '').replace(/\s*\(?\bCH-\d+\)?/gi, '').replace(/\s*—\s*TV-\d+/i, '');

            return n.length > 90 ? n.slice(0, 88) + '…' : n;
        }

        agents() {
            const seen = {};

            this.rows.forEach(r => { if (r.agentId) { seen[r.agentId] = r.agentName || r.agentId; } });

            return Object.keys(seen).map(id => ({id: id, name: seen[id]})).sort((a, b) => a.name < b.name ? -1 : 1);
        }

        draw() {
            const el = this.element && this.element.querySelector ? this.element.querySelector('.hkl') : this.$el.find('.hkl')[0];

            if (!el) { return; }
            if (!this.ready) { el.innerHTML = '<div class="empty">LOADING…</div>'; return; }

            const ags = this.agents();

            if (this.staff && !this.agent && ags.length === 1) { this.agent = ags[0].id; }

            let h = '<div class="top"><h2>AGENT LEDGER' + (this.agent ? ' · ' + esc((ags.filter(a => a.id === this.agent)[0] || {}).name || '') : (this.staff ? ' · ALL AGENTS' : '')) + '</h2><div class="tools">';

            if (this.staff) {
                h += 'AGENT <select class="ag-sel"><option value="">ALL AGENTS</option>' + ags.map(a => '<option value="' + a.id + '"' + (a.id === this.agent ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select>';
            }

            const dp = (c, v) => '<span class="dp"><input class="' + c + '" placeholder="DD-MM-YYYY" value="' + esc(v) + '"><button type="button" class="cal" title="CALENDAR">&#128197;</button><input type="date" class="nat" tabindex="-1"></span>';

            h += 'FROM ' + dp('df', this.from) + ' TO ' + dp('dt', this.to) + ' <button class="btn pr">PRINT / PDF</button></div></div>';

            if (this.staff && !this.agent) {
                h += this.overview(ags);
            } else {
                h += this.statement();
            }

            el.innerHTML = h;
            this.bind(el);
        }

        tot(rows) {
            const t = {};

            rows.forEach(r => {
                const c = r.currency || 'PKR';

                t[c] = t[c] || {d: 0, c: 0};
                t[c].d += +r.debit || 0;
                t[c].c += +r.credit || 0;
            });

            return t;
        }

        overview(ags) {
            const f = this.rows.filter(r => (!this.from || (r.entryDate || '') >= dmy(this.from)) && (!this.to || (r.entryDate || '') <= dmy(this.to)));
            let h = '<h3>BALANCE OF EVERY AGENT · CLICK A ROW TO OPEN ITS STATEMENT</h3><table><tr><th>AGENT</th><th class="r">PKR · AGENT OWES</th><th class="r">SAR · AGENT OWES</th><th class="r">TOTAL IN PKR (SAR AT ' + this.rate() + ')</th></tr>';
            let gp = 0, gs = 0;

            ags.forEach(a => {
                const t = this.tot(f.filter(r => r.agentId === a.id)), p = ((t.PKR || {}).d || 0) - ((t.PKR || {}).c || 0), s = ((t.SAR || {}).d || 0) - ((t.SAR || {}).c || 0);

                gp += p;
                gs += s;
                h += '<tr class="ag" data-id="' + a.id + '"><td>' + esc(a.name) + '</td><td class="r">' + num(p) + '</td><td class="r">' + num(s) + '</td><td class="r">' + num(p + s * this.rate()) + '</td></tr>';
            });

            h += '<tr class="cl"><td>ALL AGENTS</td><td class="r">' + num(gp) + '</td><td class="r">' + num(gs) + '</td><td class="r">' + num(gp + gs * this.rate()) + '</td></tr></table>';

            return h;
        }

        statement() {
            const base = this.rows.filter(r => !this.agent || r.agentId === this.agent), from = dmy(this.from), to = dmy(this.to);
            const before = from ? base.filter(r => (r.entryDate || '') < from) : [], inside = base.filter(r => (!from || (r.entryDate || '') >= from) && (!to || (r.entryDate || '') <= to));
            const cur = {};

            base.forEach(r => { cur[r.currency || 'PKR'] = 1; });

            const cs = Object.keys(cur).sort((a, b) => a === 'PKR' ? -1 : b === 'PKR' ? 1 : a < b ? -1 : 1);

            if (!cs.length) { return '<div class="empty">NO ENTRIES YET</div>'; }

            const own = !this.staff, owes = own ? 'YOU OWE' : 'AGENT OWES', paid = own ? 'YOU PAID' : 'AGENT PAID';
            let cards = '', tables = '', allDue = 0;

            cs.forEach(c => {
                const rb = before.filter(r => (r.currency || 'PKR') === c), rows = inside.filter(r => (r.currency || 'PKR') === c);
                const ob = this.tot(rb)[c] || {d: 0, c: 0}, t = this.tot(rows)[c] || {d: 0, c: 0};
                let bal = ob.d - ob.c, body = '';

                const opening = bal;

                if (from) { body += '<tr class="op"><td colspan="5">OPENING BALANCE · ' + long(from) + '</td><td class="r">' + this.bl(bal) + '</td></tr>'; }

                rows.forEach(r => {
                    bal += (+r.debit || 0) - (+r.credit || 0);

                    const settled = Math.abs(bal) < 0.005 && (+r.credit || 0) > 0;

                    body += '<tr><td>' + long(r.entryDate) + '</td><td>' + esc(this.ref(r)) + '</td><td>' + esc(this.detail(r)) + '</td><td class="r">' + ((+r.debit) ? num(r.debit) : '—') + '</td><td class="r' + ((+r.credit) ? ' pd' : '') + '">' + ((+r.credit) ? num(r.credit) : '—') + '</td><td class="r">' + this.bl(bal) + (settled ? '<span class="ok">SETTLED</span>' : '') + '</td></tr>';
                });

                const close = opening + t.d - t.c;

                allDue += c === 'SAR' ? close * this.rate() : close;
                cards += '<div class="cd"><small>' + c + ' · TOTAL CHARGED</small><b>' + num(ob.d - ob.c + t.d) + '</b><em>' + paid + ' ' + num(t.c) + '</em><strong>' + (close >= 0 ? owes + ': ' : (own ? 'CREDIT WITH NEBRAS: ' : 'WE OWE AGENT: ')) + c + ' ' + num(Math.abs(close)) + '</strong></div>';
                tables += '<h3>' + c + ' ACCOUNT</h3><table><tr><th>DATE</th><th>REFERENCE</th><th>DETAIL</th><th class="r">CHARGE (' + owes + ')</th><th class="r">PAID (' + paid + ')</th><th class="r">BALANCE</th></tr>' +
                    (body || '<tr><td colspan="6" style="text-align:center">NO ENTRIES IN THIS PERIOD</td></tr>') + '<tr class="cl"><td colspan="3">CLOSING BALANCE — ' + c + '</td><td class="r">' + num(t.d) + '</td><td class="r">' + num(t.c) + '</td><td class="r">' + num(Math.abs(close)) + (close >= 0 ? ' DR · ' + owes : ' CR · ' + (own ? 'CREDIT' : 'WE OWE')) + '</td></tr></table>';
            });

            if (cs.length > 1) {
                cards += '<div class="cd w"><small>TOTAL DUE IN PKR (SAR AT ' + this.rate() + ')</small><b>PKR ' + num(allDue) + '</b></div>';
            }

            return '<div class="cards">' + cards + '</div>' + tables + '<div class="note">' + (own ? 'DR = YOU OWE NEBRAS · CR = NEBRAS OWES YOU. EACH RECEIPT IS SHOWN RIGHT AFTER THE BOOKING IT PAYS.' : 'DR = AGENT OWES US · CR = WE OWE THE AGENT.') + '</div>';
        }

        bl(v) { return Math.abs(v) < 0.005 ? '0.00' : num(Math.abs(v)) + (v > 0 ? ' DR' : ' CR'); }

        bind(el) {
            const mask = i => i.addEventListener('input', () => {
                const d = i.value.replace(/\D/g, '').slice(0, 8);

                i.value = d.length > 4 ? d.slice(0, 2) + '-' + d.slice(2, 4) + '-' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '-' + d.slice(2) : d;
            });
            const sel = el.querySelector('.ag-sel'), df = el.querySelector('.df'), dt = el.querySelector('.dt');

            if (sel) { sel.addEventListener('change', () => { this.agent = sel.value; this.draw(); }); }

            [df, dt].forEach(i => {
                mask(i);
                i.addEventListener('change', () => { this.from = df.value; this.to = dt.value; this.draw(); });

                const box = i.parentNode, nat = box.querySelector('.nat'), cal = box.querySelector('.cal');

                cal.addEventListener('click', () => {
                    const iso = dmy(i.value);

                    nat.value = iso || '';

                    try { nat.showPicker(); } catch (e) { nat.focus(); nat.click(); }
                });
                nat.addEventListener('change', () => {
                    const p = (nat.value || '').split('-');

                    i.value = p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : '';
                    i.dispatchEvent(new Event('change'));
                });
            });

            el.querySelectorAll('tr.ag').forEach(tr => tr.addEventListener('click', () => { this.agent = tr.getAttribute('data-id'); this.draw(); }));

            el.querySelector('.pr').addEventListener('click', () => {
                const w = window.open('', '_blank');

                if (!w) { return; }

                w.document.write('<html><head><title>AGENT LEDGER</title><style>' + CSS + '.tools,.btn{display:none}body{margin:16px}</style></head><body><div class="hkl">' + el.innerHTML + '</div></body></html>');
                w.document.close();
                setTimeout(() => w.print(), 300);
            });
        }
    };
});
