import sys, os
A = os.environ['APP']
Q = A+'/custom/Espo/Custom/Classes/HotelKurki/Accounting/Quote.php'
P = A+'/client/custom/src/views/c-hotel-voucher/panels/price-breakdown.js'
def patch(path, pairs, marker):
    s = open(path, encoding='utf-8').read()
    if marker in s:
        print('SKIP', path); return
    for a, b in pairs:
        if s.count(a) != 1:
            print('ANCHOR-MISSING', path, a[:60]); sys.exit(1)
        s = s.replace(a, b)
    open(path, 'w', encoding='utf-8').write(s); print('OK', path)
patch(Q, [("$out['paid'] = round((float) $v->get('amountPaid'), 2);",
           "$out['paid'] = round((float) ($pk ? $pk->get('paidAmount') : $v->get('amountPaid')), 2); /* HKP24 */")], 'HKP24')
patch(P, [
 ("        group(title, icon, color, list, emptyText) {",
  "        grp(q, ...a) { /* HKP24 */\n            return (q.fromPackage && !(a[3] || []).length) ? '' : this.group(...a);\n        }\n\n        group(title, icon, color, list, emptyText) {"),
 ("this.group('Visa', 'fa-passport'", "this.grp(q, 'Visa', 'fa-passport'"),
 ("this.group('Hotel', 'fa-hotel'", "this.grp(q, 'Hotel', 'fa-hotel'"),
 ("this.group('Transport', 'fa-bus'", "this.grp(q, 'Transport', 'fa-bus'"),
], 'HKP24')
