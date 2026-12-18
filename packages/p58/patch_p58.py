import os,sys,json
A=os.environ.get('APP','/var/www/espocrm')
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)

# ---- 1. RateBook: a row can start / stop at a moment (voucher line creation time)
f=A+'/custom/Espo/Custom/Classes/HotelKurki/Accounting/RateBook.php'; s=rd(f)
if 'HKT58' not in s:
    a="""            $cust = (string) $c->get('customerId');

            if ($cust !== '' && $cust !== (string) $ctx['agentId']) {"""
    b="""            /* HKT58: a revised row is only valid for vouchers created from its start moment, and the old row only until it was locked */
            $asOf = (string) ($ctx['asOf'] ?? gmdate('Y-m-d H:i:s'));
            $actF = (string) $c->get('activeFrom');
            $lckA = (string) $c->get('lockedAt');

            if (($actF !== '' && $actF > $asOf) || ($lckA !== '' && $lckA < $asOf)) {
                continue;
            }

"""
    assert s.count(a)==1,'RateBook anchor'
    s=s.replace(a,b+a); wr(f,s); print('OK RateBook')
else: print('RateBook already')

# ---- 2. entityDefs: two new fields on CRateCard (merge, keep what is there)
f=A+'/custom/Espo/Custom/Resources/metadata/entityDefs/CRateCard.json'
d=json.loads(rd(f)) if os.path.exists(f) else {}
d.setdefault('fields',{})
fld={"type":"datetime","layoutListDisabled":True,"layoutDetailDisabled":True,"layoutMassUpdateDisabled":True,"layoutFiltersDisabled":True,"exportDisabled":True,"importDisabled":True,"isCustom":True}
for k in ('activeFrom','lockedAt'): d['fields'].setdefault(k,dict(fld))
os.makedirs(os.path.dirname(f),exist_ok=True); wr(f,json.dumps(d,indent=4,ensure_ascii=False)); print('OK entityDefs')

# ---- 3. list.js
f=A+'/client/custom/src/views/c-rate-card/list.js'; s=rd(f)
if 'HKT58' in s: print('list already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('ANCHOR-MISSING',a[:70]); sys.exit(1)
    s=s.replace(a,b)

# helpers + shown/latest/locked
i=s.index("        latest(p) {"); j=s.index("        locked(c) {"); k=s.index("\n",j)
s=s[:i]+"""        /* HKT58 - moments are kept in UTC by the server and shown in this computer's time */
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
        }"""+s[k:]

# row badge
rep("""                    const badge = lt && lt.effectiveFrom > p[0] ? ' <span class="hr-rv">' + (lt.effectiveFrom > today ? 'NEW RATE FROM ' : 'REVISED ') + esc(short(lt.effectiveFrom)) + '</span>' : '';""",
"""                    const pn = g.filter(z => this.pend(z))[0];
                    const badge = pn ? ' <span class="hr-rv">NEW RATE FROM ' + esc(this.fmtT(pn.activeFrom)) + '</span>' : (x.c.activeFrom ? ' <span class="hr-rv">REVISED ' + esc(this.fmtT(x.c.activeFrom)) + '</span>' : (lt && lt.effectiveFrom > p[0] ? ' <span class="hr-rv">' + (lt.effectiveFrom > today ? 'NEW RATE FROM ' : 'REVISED ') + esc(short(lt.effectiveFrom)) + '</span>' : ''));""")

# dialog body: time + mode
rep("""'<div><label>APPLIES TO</label><select class="hr-fi" id="rv-h">' + opts + '</select></div></div><div id="rv-tb"></div><div id="rv-wh" class="rv-wh"></div>';""",
"""'<div><label>TIME (24-HOUR)</label><input class="hr-fi" id="rv-t" value="' + (() => { const q = new Date(Date.now() + 600000); return String(q.getHours()).padStart(2, '0') + ':' + String(q.getMinutes()).padStart(2, '0'); })() + '" placeholder="HH:MM" maxlength="5"></div>' +
                '<div><label>APPLIES TO</label><select class="hr-fi" id="rv-h">' + opts + '</select></div></div>' +
                '<div class="rv-mode"><label><input type="radio" name="rv-m" value="t" checked> THE NEW RATE IS USED FOR <b>VOUCHERS CREATED FROM THAT MOMENT ON</b> (ALL THEIR NIGHTS)</label><label><input type="radio" name="rv-m" value="n"> THE NEW RATE IS USED FOR <b>NIGHTS FROM THAT DATE</b> (TIME IS IGNORED)</label></div><div id="rv-tb"></div><div id="rv-wh" class="rv-wh"></div>';""")
rep("""            let from = p[0] > today ? p[0] : today;

            if (p[1] && from > p[1]) { return this.toast('This period has ended', true); }
""","""            let from = today;

            if (p[1] && p[1] < today) { return this.toast('This period has ended', true); }
""")
rep("""                    const c = d ? this.cardOn(h.id, d) : null;

                    t += '<tr><td class="l" rowspan="2">'""","""                    const c = ov.find('input[name="rv-m"]:checked').val() === 't' ? this.liveCard(p, h.id) : (d ? this.cardOn(h.id, d) : null);

                    t += '<tr><td class="l" rowspan="2">'""")
rep("""(c ? '' : '<div class="hr-err">NO RATE IN FORCE ON THAT DATE</div>')""","""(c ? '' : '<div class="hr-err">NO RATE IN FORCE</div>')""")

# what will happen text
i=s.index("            const wh = () => {"); j=s.index("            ov.addClass('rv-wide');",i)
s=s[:i]+"""            const wh = () => {
                const d = parseDmy(ov.find('#rv-d').val()), n = ov.find('#rv-tb input.ch').length, tm = String(ov.find('#rv-t').val()).trim();

                if (!d) { ov.find('#rv-wh').html(''); return; }

                if (ov.find('input[name="rv-m"]:checked').val() === 't') {
                    ov.find('#rv-wh').html('<b>WHAT WILL HAPPEN</b><ul><li>THE OLD RATES OF EACH CHANGED HOTEL ARE LOCKED ONE SECOND BEFORE <b>' + esc(long(d)) + ' ' + esc(tm) + '</b>. A VOUCHER CREATED UNTIL THEN KEEPS THEM.</li><li>FROM <b>' + esc(tm) + '</b> EVERY NEW VOUCHER LINE FOR THAT HOTEL USES THE NEW RATES FOR ALL ITS NIGHTS.</li><li>CHANGED NUMBERS ARE MARKED GOLD (' + n + ' CHANGED). HOTELS YOU DID NOT CHANGE ARE NOT TOUCHED. SAVED VOUCHERS KEEP THEIR RATES.</li><li>THE TIME IS THIS COMPUTER\\'S TIME (PAKISTAN).</li></ul>');

                    return;
                }

                const prev = new Date(d); prev.setDate(prev.getDate() - 1);

                ov.find('#rv-wh').html('<b>WHAT WILL HAPPEN</b><ul><li>EACH CHANGED HOTEL: THE OLD RATES END ON <b>' + esc(long(ymd(prev))) + '</b> AND ARE LOCKED.</li><li>THE NEW RATES RUN FROM <b>' + esc(long(d)) + '</b> TO THE END OF THE PERIOD.</li><li>CHANGED NUMBERS ARE MARKED GOLD (' + n + ' CHANGED). HOTELS YOU DID NOT CHANGE ARE NOT TOUCHED.</li><li>NIGHTS BEFORE THAT DATE AND SAVED VOUCHERS KEEP THE OLD RATE.</li></ul>');
            };

"""+s[j:]
rep("""            ov.find('#rv-h').on('change', paint);
            ov._paint = paint;""","""            ov.find('#rv-h').on('change', paint);
            ov.find('input[name="rv-m"]').on('change', paint);
            ov.find('#rv-t').on('input', e => { const v = String(e.target.value).replace(/\\D/g, '').slice(0, 4); e.target.value = v.length > 2 ? v.slice(0, 2) + ':' + v.slice(2) : v; wh(); });
            ov._paint = paint;""")

# save: time mode
rep("""        saveRevise(ov, p) {
            const d = parseDmy(ov.find('#rv-d').val()), today = ymd(new Date());
""","""        saveTime(ov, p) {
            const d = parseDmy(ov.find('#rv-d').val()), tm = /^(\\d{2}):(\\d{2})$/.exec(String(ov.find('#rv-t').val()).trim());

            if (!d) { return this.bad(ov, '#rv-d', 'Enter the start date as DD-MM-YYYY'); }
            if (!tm || +tm[1] > 23 || +tm[2] > 59) { return this.bad(ov, '#rv-t', 'Enter the time as HH:MM (24-hour)'); }

            const dt = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +tm[1], +tm[2], 0);

            if (dt.getTime() < Date.now() + 30000) { return this.bad(ov, '#rv-d', 'The moment must be in the future'); }

            const act = this.toU(dt.getTime()), lock = this.toU(dt.getTime() - 1000), jobs = {};

            ov.find('#rv-tb input.ch').each(function () {
                const k = $(this).attr('data-k').split('|'), raw = String($(this).val()).trim().replace(/^N\\/?A$/i, ''), v = raw === '' ? 0 : Number(raw);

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

            chain.then(() => { ov.remove(); return this.reload(); }).then(() => this.toast('Revision saved'), () => { ov.remove(); this.toast('Could not save the whole revision. Check the history of the hotel.', true); this.reload(); });
        }

        saveRevise(ov, p) {
            if (ov.find('input[name="rv-m"]:checked').val() === 't') { return this.saveTime(ov, p); }

            const d = parseDmy(ov.find('#rv-d').val()), today = ymd(new Date());
""")

# history: column + cancel pending
rep("""<th class="l">FROM</th><th class="l">TO</th>' + this.R5().map(c => '<th>' + c[1] + '</th>').join('') + '<th></th></tr></thead><tbody>';""",
    """<th class="l">NIGHTS FROM</th><th class="l">NIGHTS TO</th>' + this.R5().map(c => '<th>' + c[1] + '</th>').join('') + '<th>FOR VOUCHERS CREATED</th><th></th></tr></thead><tbody>';""")
rep("""'<td class="o">' + (Number(c[x[0]]) ? this.num(Number(c[x[0]])) : 'N/A') + '</td>').join('') + '<td><span class="fas ' + (lk ? 'fa-lock' : 'fa-pen') + '"></span></td></tr>';""",
    """'<td class="o">' + (Number(c[x[0]]) ? this.num(Number(c[x[0]])) : 'N/A') + '</td>').join('') + '<td class="o">' + (c.activeFrom ? 'FROM ' + esc(this.fmtT(c.activeFrom)) : 'ALWAYS') + (c.lockedAt ? '<br>UNTIL ' + esc(this.fmtT(c.lockedAt)) : '') + '</td><td>' + (this.pend(c) ? '<span class="fas fa-ban hr-cx" data-c="' + c.id + '" title="Cancel this waiting revision" style="cursor:pointer;color:#b3263a"></span>' : '<span class="fas ' + (lk ? 'fa-lock' : 'fa-pen') + '"></span>') + '</td></tr>';""")
rep("""            ov.addClass('rv-wide');
            ov.find('[data-x="c"]').hide();
        }

        css() {""","""            ov.addClass('rv-wide');
            ov.find('[data-x="c"]').hide();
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

        css() {""")
rep("""'.rv-top{display:grid;grid-template-columns:1fr 1fr;gap:12px}""","""'.rv-top{display:grid;grid-template-columns:1.2fr .6fr 1.4fr;gap:12px}.rv-mode{background:#fff8e6;border:1px solid #d9b25f;border-radius:10px;padding:8px 12px;margin-top:10px}.rv-mode label{display:block;font-size:11px;margin:3px 0;font-weight:700}.rv-mode input{margin-right:6px}""")
s=s.replace("/* HKT58 - moments","/* HKT58 - moments",1)
wr(f,s); print('OK list.js')
