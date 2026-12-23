import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKBUY226' in s: print(which,': already'); sys.exit(0)
if which=='gl':
    rep("    public const COMMISSION = '5500';","    public const COMMISSION = '5500';\n\n    /** HKBUY226: no buying rates are kept, so the cost of a package booking is its selling price less this share (0.10 = 10%) */\n    public const BUY_CUT = 0.10;")
    rep("        $narr = 'Umrah package booking ' . $b->get('name')","        /* HKBUY226 */\n        $costPkr = $on ? round($salePkr * (1 - self::BUY_CUT), 2) : 0.0;\n        $costSar = $on ? round($saleSar * (1 - self::BUY_CUT), 2) : 0.0;\n        $narr = 'Umrah package booking ' . $b->get('name')")
if which=='php':
    rep("'canDecide' => $this->amendDecider($e),","'canDecide' => $this->amendDecider($e), 'profit' => $this->profitOf($e),")
    rep("    /** the amendments this login may decide","""    /** HKBUY226: selling total, buying cost (selling less BUY_CUT) and profit, PKR and SAR kept apart */
    private function profitOf(Entity $e): array
    {
        $cut = \\Espo\\Custom\\Classes\\HotelKurki\\Accounting\\Gl::BUY_CUT;
        $pkr = (float) $e->get('totalPkr');
        $sar = (float) $e->get('totalSar');

        return ['cut' => $cut, 'sellPkr' => $pkr, 'sellSar' => $sar, 'buyPkr' => round($pkr * (1 - $cut), 2), 'buySar' => round($sar * (1 - $cut), 2), 'profPkr' => round($pkr * $cut, 2), 'profSar' => round($sar * $cut, 2)];
    }

    /** the amendments this login may decide""")
if which=='dept':
    rep("                /* HKAMEND225 */","""                /* HKBUY226 */
                var pf = s.profit || {}, fs = function (n) { return 'SAR ' + Math.round(+n || 0).toLocaleString('en-US'); };
                h += '<div style="margin-top:12px;border-top:1px solid #e3cf9a;padding-top:8px"><b>Selling, cost and profit</b> <span class="nt">(buying rate = selling rate less ' + Math.round((pf.cut || 0) * 100) + '%)</span>' +
                    '<table style="margin-top:6px"><thead><tr><th></th><th>PKR</th><th>SAR</th></tr></thead><tbody><tr><td>Selling</td><td>' + me.pk(pf.sellPkr) + '</td><td>' + fs(pf.sellSar) + '</td></tr><tr><td>Buying cost</td><td>' + me.pk(pf.buyPkr) + '</td><td>' + fs(pf.buySar) + '</td></tr><tr><td><b>Profit</b></td><td><b>' + me.pk(pf.profPkr) + '</b></td><td><b>' + fs(pf.profSar) + '</b></td></tr></tbody></table></div>';
                /* HKAMEND225 */""")
open(p,'w').write(s); print(which,': patched')
