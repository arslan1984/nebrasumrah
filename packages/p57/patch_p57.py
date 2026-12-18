import json,os,sys
A=os.environ.get('APP','/var/www/espocrm')
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
# routes
f=A+'/custom/Espo/Custom/Resources/routes.json'; R=json.loads(rd(f)); ch=False
if not any(r.get('route')=='/HkRateUse' for r in R):
    R.append({'route':'/HkRateUse','method':'get','actionClassName':'Espo\\Custom\\Api\\HkRateUse'}); ch=True
if ch: wr(f,json.dumps(R,indent=4,ensure_ascii=False)); print('OK routes')
# list.js
f=A+'/client/custom/src/views/c-rate-card/list.js'; s=rd(f)
if 'HKU57' in s: print('already patched'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('ANCHOR-MISSING',a[:60]); sys.exit(1)
    s=s.replace(a,b)
rep("""(this.isAdm ? 27 : 34) + '%">' + COLS.map(() => '<col style="width:11%">').join('') + (this.isAdm ? '<col style="width:7%">' : '')""",
    """(this.isAdm ? 21 : 34) + '%">' + COLS.map(() => '<col style="width:' + (this.isAdm ? 8 : 11) + '%">').join('') + (this.isAdm ? '<col style="width:11%"><col style="width:8%"><col style="width:12%">' : '')""")
rep("""COLS.map(c => '<th>' + c[1] + '</th>').join('') + (this.isAdm ? '<th></th>' : '') + '</tr></thead><tbody>';""",
    """COLS.map(c => '<th>' + c[1] + '</th>').join('') + (this.isAdm ? '<th>VOUCHERS</th><th>NIGHTS</th><th></th>' : '') + '</tr></thead><tbody>';""")
rep("""<td colspan="8" class="hr-none">""","""<td colspan="10" class="hr-none">""")
rep("""}).join('') + (this.isAdm ? '<td class="x"><span class="fas fa-pen hr-rvb\"""","""}).join('') + (this.isAdm ? '<td class="vu" data-c="' + x.c.id + '"><span class="hr-u z">…</span></td><td class="vn" data-c="' + x.c.id + '">…</td>' : '') + (this.isAdm ? '<td class="x"><span class="fas fa-pen hr-rvb\"""")
rep("""            root.find('.hr-hist').on('click',""","""            this.loadUse(root); /* HKU57 */
            root.find('.hr-hist').on('click',""")
new = r'''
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
'''
rep("""        /* ---------- HKR56: revise from a date + history ---------- */""", new+"""
        /* ---------- HKR56: revise from a date + history ---------- */""")
rep("""                '.hr-b.navy{""","""                '.hr-u{display:inline-block;background:#fff0c9;border:1px solid #d9b25f;border-radius:99px;padding:2px 10px;font-weight:800;font-size:11px;cursor:pointer}.hr-u.z{background:#eef2f8;border-color:#dde5f0;color:#8a97ad;cursor:default}' +
                '.rv-bar{display:flex;gap:10px;margin:0 0 6px}.rv-chip{background:#eaf0fa;border-radius:8px;padding:6px 12px;font-weight:800;font-size:12px}.rv-chip b{color:#7a5a12}' +
                '.hr-b.navy{""")
wr(f,s); print('OK list.js')
