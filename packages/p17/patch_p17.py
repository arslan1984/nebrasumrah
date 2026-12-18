import json, os, sys
A = os.environ.get('APP', '/var/www/espocrm')

def patch(path, pairs):
    t = open(path, encoding='utf-8').read()
    for old, new in pairs:
        if new in t:
            continue
        if old not in t:
            print('ANCHOR-MISSING in', path, ':', old[:70]); sys.exit(2)
        t = t.replace(old, new, 1)
    open(path, 'w', encoding='utf-8').write(t)
    print('patched', path)

PRINT_OLD = "$r.find('[data-act=\"print\"]').on('click', function () { window.print(); });"
def print_new(scope):
    return ("$r.find('[data-act=\"print\"]').on('click', function () { if (expired) { Espo.Ui.warning('THIS BOOKING IS ' + String(b.status).toUpperCase() + ', SO IT CANNOT BE PRINTED AS AN INVOICE.'); return; } if (window.hkPrintCard) { window.hkPrintCard($r.find('.hk-rc')[0]); } else { window.print(); } });\n"
            "            if (window.hkHoldBox) { window.hkHoldBox($r, '" + scope + "', b, function () { self.stage = null; self.afterRender(); }); }")

# --- package receipt
patch(A + '/client/custom/src/views/c-package-booking/receipt6.js', [
    ("this.stage = 'final';", "this.stage = this.b.status === 'Confirmed' ? 'final' : 'hold';"),
    ("var title = st === 'res' ? 'Umrah Package Reservation' : 'Umrah Package Invoice';",
     "var title = st === 'final' ? 'Umrah Package Invoice' : 'Umrah Package Reservation';"),
    ("(onAcc ? 'CONFIRMED' : 'PAID')", "'PAID' /*HKP17*/"),
    ("flights + pkgBlock + '<table>' + head + rows + total + '</table>' +",
     "flights + pkgBlock + '<table>' + head + rows + total + '</table>' + (st === 'final' ? '' : '<div class=\"hk-hnote\">THIS IS A RESERVATION ONLY. IT IS NOT A TICKET.' + (b.holdExpiry && !expired ? ' PAYMENT IS DUE BEFORE ' + e(this.fmtExpiry(b.holdExpiry)).toUpperCase() + ', OR THE BOOKING IS CANCELLED.' : '') + '</div>') +"),
    (PRINT_OLD, print_new('CPackageBooking')),
])

# --- group receipt
patch(A + '/client/custom/src/views/c-group-booking/receipt2.js', [
    ("'<div class=\"stamp ok\"><b>Confirmed</b><small>Ticket issued</small></div>'",
     "'<div class=\"stamp ok\"><b>' + (b.paymentMethod === 'On Account' ? 'PAID' : 'Confirmed') + '</b><small>' + (b.paymentMethod === 'On Account' ? 'Charged to agent account' : 'Ticket issued') + '</small></div>'"),
    (PRINT_OLD, print_new('CGroupBooking')),
])

# --- routes
rp = A + '/custom/Espo/Custom/Resources/routes.json'
routes = json.load(open(rp, encoding='utf-8'))
have = [(r.get('route'), r.get('method')) for r in routes]
for m in ('get', 'post'):
    if ('/HkPay/:entity/:id', m) not in have:
        routes.append({'route': '/HkPay/:entity/:id', 'method': m, 'actionClassName': 'Espo\\Custom\\Api\\HkPay'})
json.dump(routes, open(rp, 'w', encoding='utf-8'), indent=4, ensure_ascii=False)
print('routes ok')
