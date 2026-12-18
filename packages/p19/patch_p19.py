import os, sys
A = os.environ.get('APP', '/var/www/espocrm')
ANCHOR = "var self = this, e = this.esc.bind(this), b = this.b, g = this.g, st = this.stage;"
def block(scope):
    return ("if (!this.hkTried) {\n"
            "                this.hkTried = true;\n"
            "                var me = this;\n"
            "                Espo.Ajax.getRequest('HkPay/" + scope + "/' + this.bid).then(function (i) {\n"
            "                    if (!i || !i.info) { return; }\n"
            "                    var g0 = me.g || {}, a0 = me.agent || (me.agent = {});\n"
            "                    if (!g0.pnr && i.info.pnr) { g0.pnr = i.info.pnr; }\n"
            "                    if (!g0.name && (i.info.name || i.info.route)) { g0.name = i.info.name || i.info.route; }\n"
            "                    if (!a0.phoneNumber && i.info.phone) { a0.phoneNumber = i.info.phone; }\n"
            "                    me.draw();\n"
            "                }).catch(function (x) { if (x) { x.errorIsHandled = true; } });\n"
            "            } /*HKP19*/\n            ")
for path, scope in ((A + '/client/custom/src/views/c-package-booking/receipt6.js', 'CPackageBooking'), (A + '/client/custom/src/views/c-group-booking/receipt2.js', 'CGroupBooking')):
    t = open(path, encoding='utf-8').read()
    if 'HKP19' in t:
        print('already', path); continue
    if t.count(ANCHOR) != 1:
        print('ANCHOR-MISSING in', path); sys.exit(2)
    t = t.replace(ANCHOR, block(scope) + ANCHOR, 1)
    open(path, 'w', encoding='utf-8').write(t)
    print('patched', path)
