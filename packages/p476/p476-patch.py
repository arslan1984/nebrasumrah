#!/usr/bin/env python3
# p476 (HKUD476): approved UV: creation date under UV #, bigger and clearer QR (black, proper quiet zone, shorter link),
# Instructions and help at the bottom, lines instead of cell borders when printed, only the four section headings highlighted
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUD476' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'qr':
    rep("var n = q.getModuleCount(), m = 2, t = n + m * 2,", "var n = q.getModuleCount(), m = 4 /* HKUD476: full quiet zone */, t = n + m * 2,")
    rep('fill="#0b2a5b"/></svg>', 'fill="#000"/></svg>')
elif mode == 'link':
    rep("    public static function url(Config $c, string $host, string $bk): string\n    {\n        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b=' . $bk . '&k=' . self::token($c, $bk);\n    }",
        "    public static function url(Config $c, string $host, string $bk): string\n    {\n        /* HKUD476: a 12 character key keeps the QR small and its dots big; longer keys printed earlier still work */\n        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b=' . $bk . '&k=' . substr(self::token($c, $bk), 0, 12);\n    }")
    rep("        return $bk !== '' && $k !== '' && hash_equals(self::token($c, $bk), $k);", "        return $bk !== '' && strlen($k) >= 12 && hash_equals(substr(self::token($c, $bk), 0, strlen($k)), $k);")
elif mode == 'ctl':
    rep("    /** HKUV474: GET CPackageBooking/action/uvLink?id=",
        r'''    /** HKUD476: GET CPackageBooking/action/uvHelp : the instructions and help line printed at the bottom of an approved UV (data/hotel-kurki-voucher.json, same as the Travel Voucher) */
    public function getActionUvHelp(Request $request, Response $response): array
    {
        $d = ['supportPhone' => '', 'supportMakkah' => '', 'supportMadinah' => '', 'supportTransport' => '', 'email' => '', 'website' => '', 'checkInTime' => '3:00 PM', 'checkOutTime' => '12:00 PM'];
        $f = dirname(__DIR__, 4) . '/data/hotel-kurki-voucher.json';
        $j = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        $c = is_array($j) ? array_merge($d, $j) : $d;

        $notes = [
            'Please carry this voucher with you during your travel.',
            'Check-in time is ' . $c['checkInTime'] . ' and check-out time is ' . $c['checkOutTime'] . ', Saudi Arabia time (unless otherwise advised).',
            'Guest must present valid passport at check-in.',
            'Any changes are subject to hotel policy and availability.',
        ];

        if (!empty($c['notes']) && is_array($c['notes'])) {
            $notes = [];

            foreach ($c['notes'] as $n) {
                if (stripos((string) $n, 'contact our support team') === false) {
                    $notes[] = rtrim((string) $n, '.') . '.';
                }
            }
        }

        $help = [];

        foreach ([['Makkah', 'supportMakkah'], ['Madinah', 'supportMadinah'], ['Transport', 'supportTransport'], ['Support', 'supportPhone']] as [$l, $k]) {
            if (trim((string) $c[$k]) !== '') {
                $help[] = [$l, trim((string) $c[$k])];
            }
        }

        return ['notes' => $notes, 'help' => $help, 'email' => trim((string) $c['email']), 'website' => trim((string) $c['website'])];
    }

    /** HKUV474: GET CPackageBooking/action/uvLink?id=''')
elif mode == 'receipt':
    rep("<div class=\"hk-rc\"><div class=\"hd\">", "<div class=\"hk-rc' + (fw.stage === 'TV' ? ' tvd' : '') + '\"><div class=\"hd\">")
    rep("                '<div class=\"urn ' + fw.stage.toLowerCase()", "                (fw.stage === 'TV' ? '<div class=\"urw\">' : '') + '<div class=\"urn ' + fw.stage.toLowerCase()")
    rep("e(fw.stage === 'UR' && b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : b.name) + '</b></div></div>' +",
        "e(fw.stage === 'UR' && b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : b.name) + '</b></div>' + (fw.stage === 'TV' ? '<div class=\"urd\">' + e(self.fmtDay(String(b.createdAt || '').replace(' ', 'T').length > 9 ? new Date(String(b.createdAt).replace(' ', 'T') + 'Z').toLocaleDateString('en-CA', {timeZone: 'Asia/Karachi'}) : '')) + '</div></div>' : '') + '</div>' + /* HKUD476: creation date under UV # */")
    rep("(isUR || vur ? '<div class=\"tc\"><h5>Notes</h5>", "(fw.stage === 'TV' ? '<div class=\"ih\" data-ih>' + self.ihHtml(null) + '</div>' : isUR || vur ? '<div class=\"tc\"><h5>Notes</h5>")
    rep("        fmtDay: function (d) {",
        r'''        ihHtml: function (h) { /* HKUD476: Instructions and help at the bottom of an approved UV */
            var e = this.esc.bind(this), n = (h && h.notes && h.notes.length) ? h.notes : ['Please carry this voucher with you during your travel.', 'Guest must present valid passport at check-in.', 'Any changes are subject to hotel policy and availability.'], r = '', i;
            for (i = 0; i < n.length; i++) { r += '<li>' + e(n[i]) + '</li>'; }
            var hp = '';
            if (h) { (h.help || []).forEach(function (x) { hp += '<div>' + e(x[0]) + ' <b>' + e(x[1]) + '</b></div>'; }); if (h.email) { hp += '<div>' + e(h.email) + '</div>'; } if (h.website) { hp += '<div><b>' + e(h.website) + '</b></div>'; } }
            return '<div class="ihh">Instructions and help</div><div class="ihb"><ul>' + r + '</ul><div class="ihr"><b>Help line &middot; 24/7</b>' + hp + '</div></div>';
        },
        fmtDay: function (d) {''')
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '.hk-rc .urw{display:flex;flex-direction:column;align-items:flex-end;gap:5px}.hk-rc .urd{color:#f3d98b;font-size:12px;font-weight:700;letter-spacing:.3px}' + /* HKUD476 */\n"
        "                '.hk-rc .info.hq{grid-template-columns:repeat(3,minmax(0,1fr)) 132px}.hk-rc .info>div.qr{width:128px;height:128px;grid-row:1 / span 2}' +\n"
        "                '.hk-rc .ih{margin-top:14px}.hk-rc .ihh{font-weight:800;color:#0b2a5b;font-size:13px;letter-spacing:.4px;text-transform:uppercase;border-bottom:2px solid #0b2a5b;padding-bottom:3px}.hk-rc .ihb{display:grid;grid-template-columns:1.5fr 1fr;border-bottom:1px solid #d9d2bd}.hk-rc .ihb ul{margin:0;padding:8px 10px 8px 26px;font-size:12px;line-height:1.45;color:#1f2937}.hk-rc .ihr{padding:8px 12px;background:#faf5e6;border-left:1px solid #d9d2bd;font-size:12px;line-height:1.55;color:#1f2937;min-height:88px}.hk-rc .ihr b{color:#0b2a5b}' +\n"
        "                '@media print{.hk-rc.tvd .fr2,.hk-rc.tvd .hr2{border:0;border-bottom:1px solid #cfc7b0}.hk-rc.tvd .fr2 .fdp{border-left:0;padding-left:0}.hk-rc.tvd th{background:none!important;color:#0b2a5b!important;border-bottom:2px solid #0b2a5b;font-weight:700}.hk-rc.tvd td{border-bottom:1px solid #cfc7b0}.hk-rc.tvd .info{border:0}}' +\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
    rep("/* HKUV474: the QR opens the no-login page */",
        "/* HKUV474: the QR opens the no-login page */\n            if ($r.find('[data-ih]').length) { Espo.Ajax.getRequest('CPackageBooking/action/uvHelp').then(function (h) { $r.find('[data-ih]').html(self.ihHtml(h)); }, function () {}); } /* HKUD476 */")
    rep("$(this).html(Q.svg($(this).attr('data-qr'), 76));", "$(this).html(Q.svg($(this).attr('data-qr'), 128));")
    rep("$(this).attr('data-qr', u.url).html(Q.svg(u.url, 76));", "$(this).attr('data-qr', u.url).html(Q.svg(u.url, 128));")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
