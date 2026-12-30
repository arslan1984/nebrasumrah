#!/usr/bin/env python3
# p374 (HKNU374): in Reservations the bookings taken from a hold are "UR 200001-1" under the main UR, behind a "N UR" drop-down; fixed action-button slots. usage: p374-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKNU374' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:100])); sys.exit(1)
    s = s.replace(a, b)

# state: which main URs are opened
rep("this.fv = ''; this.asc = false; },", "this.fv = ''; this.asc = false; this.open = {}; /* HKNU374 */ },")

# titles: the booking from a hold is UR 200001-1 on the Reservation screens
rep("num = b0.tbaLineOf ? String(b0.name).replace(/-\\d+$/, '') : b0.name;", "num = b0.name; /* HKNU374 */")
rep("'Confirming hold booking \\u00b7 UR ' + (b0.tbaLineOf ? String(b0.name).replace(/-\\d+$/, '') : b0.name)", "'Confirming hold booking \\u00b7 UR ' + b0.name")

# the bookings of a hold are not rows of their own in Reservations: they are listed under the main UR
rep("var me = this, k = this.kind, D = DEF[k], all = (this.rows || []).filter(function (b) { return k === 'bk' ? b.stage !== 'UR' : true; });",
    "var me = this, k = this.kind, D = DEF[k], byId = {}, kidsOf = {}; (this.rows || []).forEach(function (x) { byId[x.id] = x; }); (this.rows || []).forEach(function (x) { if (k === 'res' && x.tbaLineOf && byId[x.tbaLineOf]) { (kidsOf[x.tbaLineOf] = kidsOf[x.tbaLineOf] || []).push(x); } }); /* HKNU374 */ var all = (this.rows || []).filter(function (b) { return k === 'bk' ? b.stage !== 'UR' : !(b.tbaLineOf && byId[b.tbaLineOf]); });")
rep("[b.name, b.agentName, me.plabel(b), b.tbaName].join(' ').toUpperCase()", "[b.name, b.agentName, me.plabel(b), b.tbaName, (kidsOf[b.id] || []).map(function (x) { return x.name; }).join(' ')].join(' ').toUpperCase()")

# widths: the first column holds "UR 200001-1"
rep("var W = k === 'res' ? [9, 10, 26, 11, 10, 10, 10, 14]", "var W = k === 'res' ? [12, 9, 24, 11, 10, 10, 10, 14]")

# rows: each main UR draws its bookings under it
rep("""' + (list.length ? list.map(function (b) {
                var c = cls[k](b)""", """' + (list.length ? list.reduce(function (acc, b0) { /* HKNU374 */
                var ks = k === 'res' ? (kidsOf[b0.id] || []).slice().sort(function (x, y) { return String(x.createdAt || '') < String(y.createdAt || '') ? -1 : 1; }) : [], op = !!(me.open && me.open[b0.id]) || !!(q && ks.some(function (x) { return String(x.name).toUpperCase().indexOf(q) > -1; }));
                var rowOf = function (b, par, show) {
                var c = cls[k](b)""")
rep("""            }).join('') : '<tr><td colspan="' + head.length""", """            }; acc.push(rowOf(b0, '', true)); ks.forEach(function (x) { acc.push(rowOf(x, b0.id, op)); }); return acc;
            }, []).join('') : '<tr><td colspan="' + head.length""")

# action buttons in four fixed slots (view | hotel | book or confirm | cancel)
i = s.index("                if (k === 'res') { /* HKAC347")
j = s.index("                vb = '<div class=\"acs\">' + vb + '</div>';")
blk = """                if (k === 'res') { /* HKAC347: the buttons that were on the invoice are on the row */ /* HKNU374: four fixed slots, so the buttons line up on every row */
                    var us = me.getUser && me.getUser(), por = !!(us && us.isPortal && us.isPortal()), adm = !!(us && us.isAdmin && us.isAdmin()), live = !dead(b), ab = function (a, t, c, ic) { return '<button type="button" class="ib ' + c + '" data-a="' + a + '" title="' + t + '"><i class="fas ' + ic + '"></i></button>'; }, sp = '<span class="ib sp"></span>';
                    if (b.tbaLineOf && c === 'hold') { st = chip('AWAITING CONFIRM', '#dbe6f7', '#0b2a5b'); }
                    if (b.tba && (/seatHold/.test(String(b.passengers || '')) || b.tbaClosed)) { /* HKBF360 */
                        vb += ab('hot', 'Held hotels', 'w', 'fa-hotel') + (live && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('book', 'Book passengers', 'g', 'fa-user-plus') : sp) + (live && b.status === 'On Hold' && por && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('cancel', 'Cancel hold', 'r', 'fa-times-circle') : sp);
                    } else if (b.stage === 'UR') {
                        vb += sp + (live && (por || adm) ? ab('conf', 'Confirm Reservation', '', 'fa-check-circle') : sp) + (live && b.status === 'On Hold' && por ? ab('cancel', 'Cancel Reservation', 'r', 'fa-times-circle') : sp);
                    }
                }
"""
s = s[:i] + blk + s[j:]

# first cell: booking from a hold is "UR 200001-1"; a main UR with bookings gets the "N UR" drop-down
rep("""[e(b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : b.name) + eye + (b.tbaLineOf ? '<div style="font-size:12px;color:#64748b;margin-top:4px">Booking ' + (b.stage !== 'UR' ? 'UB ' : '') + e(b.name) + '</div>' : ''),""",
    """[(b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name)) + eye + (!par && ks.length ? '<div><span class="kt" data-kt="' + e(b.id) + '" title="Show or hide the bookings of this UR"><i class="fas fa-chevron-' + (op ? 'down' : 'right') + '"></i>' + ks.length + ' UR</span></div>' : ''),""")
rep("""return '<tr class="r' + (isG ? ' gr' : '') + '" data-id="' + e(b.id) + '" data-st="' + e(b.stage) + '">'""",
    """return '<tr class="r' + (isG ? ' gr' : '') + (par ? ' kid' : '') + '" data-id="' + e(b.id) + '" data-st="' + e(b.stage) + '"' + (par ? ' data-par="' + e(par) + '"' + (show ? '' : ' style="display:none"') : '') + '>'""")

# the drop-down opens and closes the lines without redrawing the list
rep("""            this.$el.find('[data-fa]').on('click', function () { fapply(false); });""",
    """            this.$el.find('[data-kt]').on('click', function (ev) { /* HKNU374 */ ev.stopPropagation(); var id = String($(this).attr('data-kt')), o = !(me.open && me.open[id]); me.open = me.open || {}; me.open[id] = o; me.$el.find('tr.kid').filter(function () { return $(this).attr('data-par') === id; }).css('display', o ? '' : 'none'); $(this).find('i').attr('class', 'fas fa-chevron-' + (o ? 'down' : 'right')); });
            this.$el.find('[data-fa]').on('click', function () { fapply(false); });""")

# styles
rep(".hk-rb .ib.r{background:#c0392b;color:#fff;border-color:#8f2a20}</style>');",
    ".hk-rb .ib.r{background:#c0392b;color:#fff;border-color:#8f2a20}.hk-rb tr.kid td{background:#fffaf0}.hk-rb tr.kid td:first-child{border-left:4px solid #0b2a5b;padding-left:26px;font-size:12px}.hk-rb .kt{display:inline-block;margin-top:5px;background:#e8eef9;border:1px solid #d9b25f;border-radius:99px;padding:1px 10px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;color:#0b2a5b}.hk-rb .kt i{font-size:10px;margin-right:4px}.hk-rb .ib.sp{visibility:hidden;pointer-events:none}</style>'); /* HKNU374 */")
open(path, 'w', encoding='utf-8').write(s)
print('patched')
