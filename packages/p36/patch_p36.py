import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP36' in s: print('SKIP'); sys.exit(0)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR-MISSING: ' + a[:60]); sys.exit(1)
    s = s.replace(a, b)
# 1 night stepper: clear round gold buttons with a NIGHTS label
rep("""<span class="nn"><u data-cnn="' + kk + '-">&minus;</u> ' + sx.n + ' <u data-cnn="' + kk + '+">+</u></span>""",
    """<span class="nn"><em>NIGHTS</em><u data-cnn="' + kk + '-">&minus;</u><strong>' + sx.n + '</strong><u data-cnn="' + kk + '+">+</u></span>""")
css = ("#hk-bov .nn{display:inline-flex!important;align-items:center;gap:7px;float:right;font-size:13px}"
       "#hk-bov .nn em{font:700 10px Arial,sans-serif;letter-spacing:.07em;font-style:normal;opacity:.85}"
       "#hk-bov .nn strong{font:800 18px Arial,sans-serif;min-width:20px;text-align:center}"
       "#hk-bov .nn u{text-decoration:none!important;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#e7c873!important;color:#0b2a5b!important;border:1px solid #c9a227;font:800 20px/1 Arial,sans-serif;cursor:pointer;user-select:none;box-shadow:0 1px 3px rgba(0,0,0,.25)}"
       "#hk-bov .nn u:hover{background:#f3d98b!important}#hk-bov .nn u:active{transform:scale(.92)}/* HKP36 */")
rep("'#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;", "'" + css + "#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;")
# 2 Transfers tick only after the customer has actually opened that step
rep("['Transfers', 'bill', !!(Q && Q.ok && C.tr)]", "['Transfers', 'bill', !!(Q && Q.ok && C.tr && C.trSeen)]")
rep("            var R = root() + 'client/custom/res/login/', im =", "            if (tab === 3) { C.trSeen = 1; }\n            var R = root() + 'client/custom/res/login/', im =")
open(f, 'w', encoding='utf-8').write(s); print('OK')
