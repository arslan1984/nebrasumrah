#!/usr/bin/env python3
# p384 (HKRD384): FIX for p381: the hold screen waits for the hidden group-name field, which p381 removed, so it opened only after 30 s with a false "check the internet" message. The field is back (hidden). Rates box: smaller, on the left. usage: p384-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKRD384' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)
rep("(this.tba ? (this.tbaName = this._tbaPre ? this.tbaName : this.tbaAuto(), '') : '') + /* HKHS381 */",
    "(this.tba ? '<input type=\"hidden\" data-tbaname=\"1\" value=\"' + e(this.tbaName = this._tbaPre ? this.tbaName : this.tbaAuto()) + '\">' : '') + /* HKHS381 HKRD384: the screen that opens it waits for this field */")
rep(".hk-bk .sum div.rtc .big{flex:1;display:flex;align-items:center;justify-content:center;text-align:center}", ".hk-bk .sum div.rtc .big{font-size:16px;text-align:left}")
s += "\n/* HKRD384 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
