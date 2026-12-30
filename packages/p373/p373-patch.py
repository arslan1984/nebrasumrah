#!/usr/bin/env python3
# p373 (HKTV373): the new travel voucher (A4): guests, flights, hotels, transport, instructions + help line, working QR, agent logo, status watermark. usage: p373-patch.py <HotelVoucherPrint.php>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKTV373' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)

# 1. flights: full dates, direction labels, new table
rep("$fmt = fn($d) => $d ? date('d M Y  H:i', strtotime((string) $d . ' UTC') + 0) : '';",
    "$fmt = fn($d) => $d ? date('l | d F Y · H:i', strtotime((string) $d . ' UTC') + 0) : ''; /* HKTV373 */")
rep("""$flights = '<div class="sec"><div class="st">FLIGHTS</div><table class="t"><tr><th></th><th>Flight</th><th>Sector</th><th>Departure</th><th>Arrival</th></tr>'""",
    """$flights = '<div class="sec"><div class="st">2 · Flights</div><table class="t"><colgroup><col style="width:17%"><col style="width:9%"><col style="width:13%"><col style="width:30.5%"><col style="width:30.5%"></colgroup><tr><th>Direction</th><th>Flight</th><th>Sector</th><th>Departure</th><th>Arrival</th></tr>'""")
rep("$flightRow('Departure (Pakistan → KSA)',", "$flightRow('Pakistan to KSA',")
rep("$flightRow('Arrival (KSA → Pakistan)',", "$flightRow('KSA to Pakistan',")

# 2. guests table
rep("""$guests = '<div class="sec"><div class="st">ALL GUESTS</div><table class="t"><tr><th>#</th><th>Passport No</th><th>Guest name</th><th>Gender</th><th>Type</th><th>Bed</th><th>Group No</th></tr>';""",
    """$guests = '<div class="sec"><div class="st">1 · Guests</div><table class="t"><colgroup><col style="width:5%"><col style="width:18%"><col style="width:33%"><col style="width:12%"><col style="width:10%"><col style="width:8%"><col style="width:14%"></colgroup><tr><th>#</th><th>Passport</th><th>Guest name</th><th>Gender</th><th>Type</th><th>Bed</th><th>Group no</th></tr>';""")

# 3. transport: full date, no Confirmed column
rep("""$transport .= '<tr><td>' . $this->d($t->get('travelDate')) . '</td><td><b>'""", """$transport .= '<tr><td>' . ($t->get('travelDate') ? date('l | d F Y', strtotime((string) $t->get('travelDate'))) : '') . '</td><td><b>'""")
rep("""                . $e($t->get('supplierName')) . '</td><td>'
                . $e(((string) $t->get('confirmed') === 'Yes' || in_array((string) $t->get('status'), ['Confirmed', 'Completed'], true)) ? 'Yes' : 'No') . '</td></tr>';""",
    """                . $e($t->get('supplierName')) . '</td></tr>';""")
rep("""$transport = '<div class="sec"><div class="st">TRANSPORT</div><table class="t"><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th><th>Confirmed</th></tr>' . $transport . '</table></div>';""",
    """$transport = '<div class="sec"><div class="st">4 · Transport</div><table class="t"><colgroup><col style="width:30%"><col style="width:8%"><col style="width:22%"><col style="width:24%"><col style="width:16%"></colgroup><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th></tr>' . $transport . '</table></div>';""")

# 4. hotels: one row per stay
rep("        $cards = '';\n", "        $cards = '';\n        $hrows = '';\n")
rep("            $cards .= '<div class=\"hc ' . $kind", """            $nN = (int) $s->get('nights');
            $hrows .= '<tr><td><b>' . $e($city === 'Self' ? 'Own hotel' : ($city ?: 'Hotel')) . '</b></td><td>' . $e($s->get('name')) . '</td><td>'
                . ($in ? date('l', $in) . '<br>' . date('d F Y', $in) : '') . '</td><td>' . ($out ? date('l', $out) . '<br>' . date('d F Y', $out) : '') . '</td><td>'
                . $e($room) . ($meal !== '' ? '<br><span class="lb">' . $e($meal) . '</span>' : '') . '</td><td class="mo">' . $e($s->get('confirmationNo')) . '</td><td class="c"><span class="nt">' . $nN . '</span></td></tr>'; /* HKTV373 */
            $cards .= '<div class="hc ' . $kind""")

# 5. new page: CSS + HTML (replaces everything from $css to the end of render)
i = s.index("        $css = <<<'CSS'")
tail = r'''        $css = <<<'CSS'
*{box-sizing:border-box}
body{font:11px/1.3 Arial,Helvetica,sans-serif;color:#0b2a5b;margin:0;background:#e9eef6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;margin:12px auto;background:#fff;position:relative;overflow:hidden;border:2px solid #d9b25f}
.pg{display:flex;flex-direction:column;min-height:297mm}
.top{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#fff;padding:3mm 6mm;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;border-bottom:3px solid #d9b25f}
.ag{display:flex;align-items:center;gap:8px}.ag img{height:11mm;max-width:36mm;object-fit:contain;background:#fff;border-radius:5px;padding:2px 5px}.ag b{font-size:13px;font-weight:600}.ag small{display:block;font-size:9px;color:#f3d98b}
.nb{background:#fff;border-radius:6px;padding:3px 10px;text-align:center;color:#0b2a5b}.nb img{display:block;margin:0 auto;max-height:11mm;max-width:40mm}.nb .logo{font-size:17px;font-weight:700;letter-spacing:2px}
.vn{display:flex;gap:8px;align-items:center;justify-content:flex-end;text-align:right}.vn small{display:block;font-size:9px;letter-spacing:1px;color:#f3d98b}.vn b{display:block;font-size:17px;font-family:Consolas,monospace}.vn span{font-size:10px}
.qr{background:#fff;padding:3px;border-radius:5px;width:17mm;height:17mm}.qr #hkqr{width:100%;height:100%}
.body{padding:0 4mm 2mm}
.tl{display:flex;justify-content:space-between;align-items:center;margin:2.5mm 0 0}.tl b{font-size:13px;font-weight:600}
.pill{display:inline-block;padding:1px 10px;border-radius:99px;font-size:11px;font-weight:700;color:#fff}.pill.Approved{background:#1b7a3a}.pill.Pending{background:#16438c}.pill.Draft{background:#c47a1a}.pill.Cancelled{background:#c62828}
.dnote{background:#fbf3e2;border:1px solid #d9b25f;border-radius:6px;padding:4px 10px;margin-top:5px;font-size:10.5px;color:#8a4f0c}
.sec{margin-top:6px}.st{background:linear-gradient(135deg,#b88a2f,#f3d98b 55%,#d9b25f);color:#0b2a5b;font-weight:600;font-size:11px;padding:4px 10px;letter-spacing:.6px;text-transform:uppercase}
.lead{display:flex;justify-content:space-between;gap:8px;border:1px solid #efe6d2;border-top:0;padding:4px 8px}.lead span span{font-size:9.5px;letter-spacing:.6px;color:#7b86a0;text-transform:uppercase;margin-right:4px}
.t{width:100%;border-collapse:collapse;table-layout:fixed}.t th{background:#0b2a5b;color:#f3d98b;text-align:left;font-weight:500;font-size:10px;padding:4px 6px;text-transform:uppercase;vertical-align:middle}.t td{padding:4px 6px;border-bottom:1px solid #efe6d2;vertical-align:middle;overflow-wrap:anywhere}.t .c,.t th.c{text-align:center}.t .mo{font-family:Consolas,monospace}
.lb{font-size:9.5px;color:#7b86a0;text-transform:uppercase;letter-spacing:.4px}
.nt{display:inline-block;min-width:44px;text-align:center;background:#d9b25f;color:#0b2a5b;font-weight:700;border-radius:10px;padding:2px 8px;border:1px solid #b88a2f}
.hnote{padding:3px 6px 0;color:#7b86a0;font-size:10px}
.sp{padding:6px 10px;background:#fffaf0;border:1px solid #efdcae;border-radius:6px}
.two{display:grid;grid-template-columns:1.4fr 1fr;border:1px solid #efe6d2;border-top:0}.two .n{padding:6px 10px;font-size:10.5px}.two .n ul{margin:0;padding-left:14px}.two .n li{margin-bottom:2px}.two .n h5{margin:4px 0 2px;font-size:10px;letter-spacing:.6px;color:#7b86a0;text-transform:uppercase;font-weight:600}.two .n .inc{list-style:none;padding:0}.two .n .inc li:before{content:"✓ ";color:#1b7a3a;font-weight:700}
.two .h{padding:6px 10px;background:#fbf3e2;border-left:1px solid #efe6d2;font-size:10.5px}.two .h b{font-weight:600}.two .h div{margin-top:2px}
.foot{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;display:flex;justify-content:space-between;align-items:center;padding:2.2mm 6mm;font-size:10px;margin-top:auto}
.wm{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:5}.wm span{transform:rotate(-30deg);font:800 64px Arial,sans-serif;letter-spacing:5px;border:7px solid;padding:4px 24px;border-radius:14px;opacity:.16;white-space:nowrap}
.bar{position:fixed;top:0;left:0;right:0;padding:8px;background:#0b2a5b;text-align:center;z-index:9}.bar button{background:#d9b25f;border:0;border-radius:20px;padding:7px 22px;font-weight:700;cursor:pointer}
@page{size:A4;margin:0}
@media print{.bar,.bar-gap{display:none}html,body{background:#fff;height:296mm;overflow:hidden}.page{margin:0;width:210mm;height:296mm;min-height:0;overflow:hidden;page-break-after:avoid;page-break-inside:avoid}}
.pg{transform-origin:0 0}
CSS;

        $wmCol = ['Draft' => '#c47a1a', 'Pending' => '#16438c', 'Approved' => '#1b7a3a', 'Cancelled' => '#c62828'][$status] ?? '';
        $wm = $wmCol !== '' ? '<div class="wm"><span style="color:' . $wmCol . ';border-color:' . $wmCol . '">' . $e(strtoupper($status)) . '</span></div>' : '';

        $agentName = $e(preg_replace('/\bSKY\s+PASS\b/i', 'SKYPASS', (string) ($v->get('agentName') ?: 'Travel Voucher')));
        $gname = $v->get('customName') ?: $v->get('familyHead') ?: ($lead['name'] ?? '');
        $gpass = $v->get('passportNo') ?: ($lead['passport'] ?? '');

        $hotels = '<div class="sec"><div class="st">3 · Hotels</div>' . ($hrows !== '' ? '<table class="t"><colgroup><col style="width:9%"><col style="width:25%"><col style="width:17%"><col style="width:17%"><col style="width:11%"><col style="width:12%"><col style="width:9%"></colgroup><tr><th>City</th><th>Hotel</th><th>Check-in</th><th>Check-out</th><th>Room</th><th>Confirmation</th><th class="c">Nights</th></tr>' . $hrows . '</table><div class="hnote">Check-in ' . $e($cfg['checkInTime']) . ' · check-out ' . $e($cfg['checkOutTime']) . ($paxText !== '' ? ' · occupancy ' . $e($paxText) : '') . ($plan ? ' · ' . $e(implode(', ', array_map(fn($k) => ($k === 'Self' ? 'Own hotel' : $k) . ' ' . $cityNights[$k] . ' nights', array_keys($cityCount)))) : '') . '</div>' : '<div class="dnote"><b>NO HOTEL ADDED</b> — open this voucher and choose the Makkah / Madinah hotels in Accommodation Details.</div>') . '</div>';

        $helpLines = '';
        foreach ([['Makkah', $cfg['supportMakkah']], ['Madinah', $cfg['supportMadinah']], ['Transport', $cfg['supportTransport']], ['Support', $cfg['supportPhone']]] as [$hl, $hn]) {
            if (trim((string) $hn) !== '') { $helpLines .= '<div>' . $hl . ' <b>' . $e($hn) . '</b></div>'; }
        }
        $helpLines .= (trim((string) $cfg['email']) !== '' ? '<div>' . $e($cfg['email']) . '</div>' : '') . (trim((string) $cfg['website']) !== '' ? '<div><b>' . $e($cfg['website']) . '</b></div>' : '');
        $notesOnly = '';
        foreach ($notes as $n) { if (stripos((string) $n, 'contact our support team') === false) { $notesOnly .= '<li>' . $e(rtrim((string) $n, '.')) . '.</li>'; } }
        $instr = '<div class="sec"><div class="st">5 · Instructions and help</div><div class="two"><div class="n"><ul>' . $notesOnly . '</ul><h5>Included services</h5><ul class="inc">' . preg_replace('/<span class="sl">.*?<\/span> <span class="sn">.*?<\/span>/', '', $incHtml) . '</ul></div><div class="h"><b>Help line · 24/7</b>' . $helpLines . '</div></div></div>';

        $logoHtml = $hkB ? '<img src="' . $hkB['logo'] . '" alt="" onerror="this.style.display=\'none\'">' : '';
        $pkgTitle = strtoupper(preg_replace('/\s*package$/i', '', $package)) ?: 'VOUCHER';

        return '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Voucher ' . $e($v->get('name')) . '</title><style>' . $css . '</style></head><body>'
            . '<div class="bar"><button onclick="window.print()">Print / Save as PDF</button></div><div style="height:44px" class="bar-gap"></div>'
            . '<div class="page">' . $wm . '<div class="pg">'
            . '<div class="top"><div class="ag">' . $logoHtml . '<div><b>' . $agentName . '</b><small>Agent</small></div></div>'
            . '<div class="nb"><img src="?entryPoint=LogoImage&size=large" alt="" onerror="this.style.display=\'none\'"><span class="logo">NEBRAS</span></div>'
            . '<div class="vn"><div><small>TRAVEL VOUCHER</small><b>' . $e($v->get('name')) . '</b><span>' . ($v->get('voucherDate') ? date('l | d F Y', strtotime((string) $v->get('voucherDate'))) : '') . '</span></div>'
            . ($qrScript !== '' ? '<div class="qr"><div id="hkqr"></div></div>' : '') . '</div></div>'
            . '<div class="body"><div class="tl"><b>' . $e($pkgTitle) . ' PACKAGE' . ($subtitle !== '' ? ' · ' . $e($subtitle) : '') . ($nights ? ' · ' . $nights . ' nights' : '') . ($v->get('manualNo') ? ' · Ref ' . $e($v->get('manualNo')) : '') . '</b>' . ($status !== '' ? '<span class="pill ' . $e($status) . '">' . $e(ucfirst(strtolower($status))) . '</span>' : '') . '</div>'
            . (in_array($status, ['Draft', 'Pending'], true) ? '<div class="dnote"><b>' . ($status === 'Draft' ? 'DRAFT VOUCHER' : 'PENDING APPROVAL') . '</b> — this voucher is not confirmed yet and is not posted to the accounts.</div>' : '')
            . '<div class="sec" style="margin-top:4px"><div class="lead"><span><span>Lead guest</span><b>' . $e($gname) . '</b></span><span><span>Passport</span><b>' . $e($gpass) . '</b></span><span><span>Guests</span><b>' . $e($pax ? $pax . ($paxText ? ' (' . $paxText . ')' : '') : '') . '</b></span></div></div>'
            . ($guests !== '' ? $guests : '')
            . $flights . $hotels . $transport . $acc . $special . $instr
            . '</div><div class="foot"><span>Safe travels and a blessed Umrah · LABBAIK ALLAHUMMA LABBAIK</span><span>' . $e($cfg['website']) . ' · Nebras Al Fawz (Pvt.) Ltd.</span></div>'
            . '</div></div>' . $qrScript . '<script>(function(){var H=1117;function fit(){var pg=document.querySelector(\'.pg\');if(!pg)return;var z=1,i,h;for(i=0;i<5;i++){pg.style.transform=\'none\';pg.style.width=(100/z)+\'%\';pg.style.height=\'auto\';pg.style.minHeight=\'0\';h=pg.offsetHeight;var n=Math.min(1,H/h);if(Math.abs(n-z)<0.004){z=n;break}z=n}
pg.style.width=(100/z)+\'%\';pg.style.height=(H/z)+\'px\';pg.style.transform=z<1?\'scale(\'+z+\')\':\'none\'}
window.addEventListener(\'load\',function(){fit();setTimeout(fit,400)});window.addEventListener(\'beforeprint\',fit);if(window.matchMedia){var m=window.matchMedia(\'print\');if(m.addListener)m.addListener(function(e){if(e.matches)fit()})}})();</script></body></html>';
    }
}
'''
s = s[:i] + tail
open(path, 'w', encoding='utf-8').write(s + '// HKTV373\n')
print('patched')
