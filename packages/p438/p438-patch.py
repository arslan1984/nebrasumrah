#!/usr/bin/env python3
# p438 (HKLG438): airline logo moves next to "Flights" in the gold bar; flight dates written in full (07 January 2027)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLG438' in s: print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n: print('ANCHOR %d (want %d): %s' % (s.count(a), n, a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("""+ '<span class="al2">' + airLogo(l) + '</span></div>';""", """+ '</div>';""")
rep("e(sh(d1)) + ' &bull; '", "e(fd(d1)) + ' &bull; '")
rep("e(sh(d2)) + ' &bull; '", "e(fd(d2)) + ' &bull; '")
rep("var fl = legs.map(function (l, i) {", """var FMN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], fd = function (t) { return t ? ('0' + t.getUTCDate()).slice(-2) + ' ' + FMN[t.getUTCMonth()] + ' ' + t.getUTCFullYear() : ''; }; /* HKLG438 */
                var fal = []; legs.forEach(function (l) { var h = airLogo(l); if (h && fal.indexOf(h) < 0) { fal.push(h); } });
                var fl = legs.map(function (l, i) {""")
rep("""'<div class="fh">Flights</div>' + fl +""", """'<div class="fh">Flights' + (fal.length ? '<span class="fal">' + fal.join('') + '</span>' : '') + '</div>' + fl +""")
rep("""border-radius:10px 10px 0 0}' +""", """border-radius:10px 10px 0 0}.hk-rc .fh .fal{display:inline-flex;align-items:center;gap:10px;margin-left:16px;vertical-align:middle;font-size:13px}.hk-rc .fh .fal img{height:24px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;padding:2px 8px}' +""")
s += "\n/* HKLG438 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
