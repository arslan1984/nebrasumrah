#!/usr/bin/env python3
# p337 (HKHO337): hotel + room type chosen in a pop-up with the rates locked on the hold day (like Options & Prices). usage: p337-patch.py <lock|reserve|confirm> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKHO337' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'lock':
    rep("define('custom:hk-grlock', ['custom:views/c-package-booking/tba1'], function () {", "define('custom:hk-grlock', ['custom:views/c-package-booking/tba1', 'custom:hk-pax3'], function (T, X) {")
    rep("""    return {
        fd: fd,""", """    /* HKHO337: the hotel packages locked for a hold: hotel names, Sharing / Quad / Triple / Double, the rates held on the day. With pick() a rate is a button that chooses that hotel and room. */
    var hotels = function (c) {
        var rooms = ['Sharing', 'Quad', 'Triple', 'Double'], n = function (v) { v = parseFloat(v); return v > 0 ? v.toLocaleString('en-US') : ''; };
        var th = 'style="background:#0b2a5b;color:#f3d98b;text-align:left;padding:6px 10px;font-size:11px;letter-spacing:.8px;position:sticky;top:0"', td = 'style="padding:6px 10px;border-bottom:1px solid #eadfc2"';
        var rows = (c.opts || []).map(function (o) {
            var rt = o.rates || {}, ok = c.pick && (!c.allowed || c.allowed(o)), cells = rooms.map(function (r) {
                var v = n(rt['adult' + r]); if (!v) { return '<td ' + td + '>-</td>'; }
                var on = String(c.selId) === String(o.id) && c.selRoom === r;
                return '<td ' + td + '>' + (ok ? '<button type="button" data-o="' + esc(o.id) + '" data-r="' + r + '" style="cursor:pointer;border-radius:8px;padding:4px 10px;font-weight:700;border:1.5px solid #d9b25f;background:' + (on ? 'linear-gradient(135deg,#d9b25f,#f3d98b)' : '#fff') + ';color:#0b2a5b">' + v + '</button>' : v) + '</td>';
            }).join('');
            return '<tr' + (c.pick && !ok ? ' style="opacity:.5"' : '') + '><td ' + td + '>' + esc(o.mk) + (o.mkN ? ' &middot; ' + o.mkN + ' n' : '') + (o.mk2 ? ' + ' + esc(o.mk2) + (o.mk2N ? ' &middot; ' + o.mk2N + ' n' : '') : '') + '</td><td ' + td + '>' + esc(o.md) + (o.mdN ? ' &middot; ' + o.mdN + ' n' : '') + '</td>' + cells + '</tr>';
        }).join('');
        X.css();
        X.modal('<h3>Hotel packages locked for UR ' + esc(c.name) + '</h3><p style="margin:0 0 8px;color:#64748b;font-size:13px">Locked ' + esc(fd(c.lock)) + '. Rates are per adult.' + (c.pick ? ' Click a rate to choose that hotel and room type.' : '') + '</p><div style="max-height:55vh;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th ' + th + '>MAKKAH HOTEL</th><th ' + th + '>MADINAH HOTEL</th>' + rooms.map(function (r) { return '<th ' + th + '>' + r.toUpperCase() + '</th>'; }).join('') + '</tr>' + rows + '</table></div><div class="hkp-act">' + (c.pdf ? '<button class="hkp-g" data-pdf>View package PDF</button>' : '') + '<button class="hkp-b" data-c>Close</button></div>', function ($o, close) {
            $o.find('[data-c]').on('click', function () { close(); });
            $o.find('[data-pdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF(c.pdf, 'Package held \\u00b7 UR ' + c.name); } });
            $o.find('[data-o]').on('click', function () { var id = String($(this).data('o')), r = String($(this).data('r')); close(); c.pick(id, r); });
        });
    };
    return {
        hotels: hotels,
        fd: fd,""")
elif kind == 'reserve':
    i = s.index("                if (this.grOpts && this.grOpts.length > 1 && this.grPb) { /* HKHO324")
    j = s.index("                if (this.prToday) { var hp = this.pr, held")
    s = s[:i] + "                if (this.grOpts && this.grOpts.length > 1 && this.grPb) { this.grHotelCard($r); } /* HKHO337 */\n" + s[j:]
    if (s.count("if (ok && (this.grSeats[this.gid] || {}).umrahKey === ok) {") == 1:  # the seat rule of p336 is part of p337 (the hotels of one Umrah flight share its seats)
        s = s.replace("if (ok && (this.grSeats[this.gid] || {}).umrahKey === ok) {", "if (ok && (this.grSeats[this.gid] || {}).umrahKey) { /* HKHO336 */")
    rep("var fin = function () { this.draw(); }.bind(this); /* HKGS315 */", "var fin = function () { if (this._mkAfter) { this._mkAfter = false; this.mk(); } this.draw(); }.bind(this); /* HKGS315 */ /* HKHO337 */")
    rep("else if (!this.pax.length) { msg = 'Add at least one passenger.'; }", "else if (!this.pax.length) { msg = 'Add at least one passenger.'; }\n            else if (this.gr && this.grOpts && this.grOpts.length > 1 && !this.grPicked) { msg = 'Choose the hotel and room type first.'; } /* HKHO337 */")
    rep("        /* HKHO334: the same pop-up as", """        /* HKHO337: the hotel card: the agent chooses hotel + room type in a pop-up of the packages locked for this hold */
        grHotelCard: function ($r) {
            var self = this, e = this.esc.bind(this), g = this.group || {}, picked = !!this.grPicked, sk = this.grSeats || {}, own0 = String((this.grPb || {}).packageId), need = Math.max(1, this.pax.length);
            var line = picked ? '<b>MAKKAH</b> ' + e(g.makkahHotel || '-') + (g.makkahHotel2 ? ' + ' + e(g.makkahHotel2) : '') + ' &nbsp;&middot;&nbsp; <b>MADINAH</b> ' + e(g.madinahHotel || '-') + ' &nbsp;&middot;&nbsp; <b>' + e(String(this.room).toUpperCase()) + '</b>' : '<span style="color:#b00020;font-weight:700">Not chosen yet. Choose the hotel and room type for these passengers.</span>';
            var card = '<h4>Hotel</h4><div class="card"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><button type="button" data-hopen style="padding:8px 16px;border-radius:8px;border:0;cursor:pointer;font-weight:800;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b">&#127976; ' + (picked ? 'Change hotel &amp; room' : 'Choose hotel &amp; room') + '</button><span>' + line + '</span></div></div>';
            $r.find('h4').filter(function () { return /^Passengers/.test($(this).text()); }).first().before(card);
            if (!picked) { $r.find('.ht').replaceWith('<div class="rv-note" style="margin:0 0 10px"><i class="fas fa-info-circle"></i> <b>Hotels:</b> not chosen yet. Choose the hotel and room type for these passengers below.</div>'); }
            $r.find('[data-hopen]').on('click', function () {
                self.GL.hotels({opts: self.grOpts, name: self.gr.name, lock: (self.grPb || {}).createdAt, pdf: (self.grPb || {}).tbaProofId || (self.grPb || {}).tbaPdf, selId: picked ? self.gid : '', selRoom: picked ? self.room : '',
                    allowed: function (o) { var s0 = sk[o.id], k0 = (sk[own0] || {}).umrahKey; return String(o.id) === own0 || (!!k0 && !!s0 && !!s0.umrahKey) || (!!s0 && s0.status === 'Opened' && (parseInt(s0.seatsLeft, 10) || 0) >= need); },
                    pick: function (id, room) { self.grPicked = true; self.room = room; self.share = room === 'Sharing' ? self.share : ''; if (String(id) !== String(self.gid)) { self.gid = id; self._mkAfter = true; self.load(); } else { self.mk(); self.draw(); } }});
            });
        },
        /* HKHO334: the same pop-up as""")
elif kind == 'confirm':
    rep("""(!closed ? '<button type="button" data-grcancel class="bg" style="cursor:pointer">Cancel hold</button>' : '')""", """'<button type="button" data-grhotels class="bg" style="cursor:pointer">&#127976; Held hotels</button>' + (!closed ? '<button type="button" data-grcancel class="bg" style="cursor:pointer">Cancel hold</button>' : '')""")
    rep("""            $r.find('[data-grcancel]').on('click', function () { /* HKGS316 */""", """            $r.find('[data-grhotels]').on('click', function () { /* HKHO337 */
                var r0 = {}; try { r0 = JSON.parse(b.tbaRates || '{}') || {}; } catch (x) {}
                var opts = Array.isArray(r0.opts) && r0.opts.length ? r0.opts : [{id: b.packageId, mk: b.packageName || 'Package', md: '', rates: r0}];
                require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b.name, lock: b.createdAt, pdf: b.tbaProofId || b.tbaPdf, pick: null}); });
            });
            $r.find('[data-grcancel]').on('click', function () { /* HKGS316 */""")
open(path, 'w', encoding='utf-8').write(s + ('\n// HKHO337\n' if kind == 'lock' else '\n/* HKHO337 */\n'))
print('patched', kind)
