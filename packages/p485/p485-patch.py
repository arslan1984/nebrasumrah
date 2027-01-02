#!/usr/bin/env python3
# p485 (HKQS485): short QR link (?entryPoint=v&c=<8 chars>), smaller clearer QR (auto ECC, bigger dots, white border),
# flights / hotels get a column header row like Passengers, bigger text, no per-row labels
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKQS485' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'uvlink':
    rep("    public static function ok(Config $c, string $bk, string $k): bool",
"""    /* HKQS485: a short code (8 letters and digits) for the QR; the file data/hk-uv-codes/<code> holds the booking id and the code is checked against the server's secret again when it is opened */
    public static function code(Config $c, string $bk): string
    {
        $h = hash_hmac('sha256', 'uvc|' . $bk, (string) $c->get('passwordSalt') . (string) $c->get('cryptKey'));

        return str_pad(substr(base_convert(substr($h, 0, 10), 16, 36), 0, 8), 8, '0', STR_PAD_LEFT);
    }

    public static function resolve(Config $c, string $code): string
    {
        if (!preg_match('/^[a-z0-9]{8}$/', $code)) {
            return '';
        }

        $f = dirname(__DIR__, 5) . '/data/hk-uv-codes/' . $code;
        $bk = is_file($f) ? preg_replace('/[^A-Za-z0-9]/', '', (string) file_get_contents($f)) : '';

        return ($bk !== '' && hash_equals(self::code($c, $bk), $code)) ? $bk : '';
    }

    public static function ok(Config $c, string $bk, string $k): bool""")
    rep("        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b='",
"""        $code = self::code($c, $bk);
        $dir = dirname(__DIR__, 5) . '/data/hk-uv-codes';
        $f = $dir . '/' . $code;

        if (!is_file($f)) {
            @mkdir($dir, 0775, true);
            @file_put_contents($f, $bk);
        }

        if (is_file($f)) {
            return 'https://' . self::host($host) . '/?entryPoint=v&c=' . $code;
        }

        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b='""")
elif mode == 'public':
    rep("        if (!UvLink::ok($this->config, $bk, $k) || UvLink::off($bk)) {",
"""        $cd = preg_replace('/[^a-z0-9]/', '', strtolower((string) $request->getQueryParam('c'))); /* HKQS485 */

        if ($cd !== '') {
            $bk = UvLink::resolve($this->config, $cd);
            $good = $bk !== '';
        } else {
            $good = UvLink::ok($this->config, $bk, $k);
        }

        if (!$good || UvLink::off($bk)) {""")
elif mode == 'qr':
    rep("var q = qrcode(0, 'M'); q.addData(String(text), 'Byte'); q.make();",
        "var mk = function (l) { var z = qrcode(0, l); z.addData(String(text), 'Byte'); z.make(); return z; }, q = mk('M'), ql = mk('L'); if (ql.getModuleCount() < q.getModuleCount()) { q = ql; } /* HKQS485: the lower correction level only when it gives a smaller code with bigger dots */")
elif mode == 'receipt':
    rep("Q.svg($(this).attr('data-qr'), 128)", "Q.svg($(this).attr('data-qr'), 112)")
    rep("Q.svg(u.url, 128)", "Q.svg(u.url, 112)")
    rep("}).join('');\n                var hrs = '';",
        "}).join('');\n                if (legs.length) { fl = '<div class=\"fr2 fhd\"><span class=\"hs\">Flight</span><span class=\"hc2\">Departure</span><span class=\"hc2\">Arrival</span></div>' + fl; } /* HKQS485 */\n                var hrs = '';")
    rep("hrs = '<div data-hw' + ((ubDoc",
        "hrs = '<div class=\"fr2 fhd\"><span class=\"hs\">Hotel</span><span class=\"hc2\">Check-In</span><span class=\"hc2\">Check-Out</span></div><div data-hw' + ((ubDoc")
    rep("                '.hk-rc .fr2 b.fc1{text-align:left}' + /* HKFC481 */",
        "                '.hk-rc .fr2 b.fc1{text-align:left}' + /* HKFC481 */\n"
        "                '.hk-rc .info.hq{grid-template-columns:repeat(3,minmax(0,1fr)) 116px}.hk-rc .info>div.qr{width:112px;height:112px}' + /* HKQS485 */\n"
        "                '.hk-rc .fr2 .fdl{display:none}.hk-rc .fr2 .fdp{border-left:0;padding-left:0}.hk-rc .fr2{padding:11px 14px}' +\n"
        "                '.hk-rc .fr2 b.fc1,.hk-rc .fr2 b.fc2{flex:0 0 64px;min-width:0;font-size:19px}.hk-rc .fr2 .pl2{flex:0 0 46px;text-align:center}.hk-rc .fr2 .fn{flex:0 0 90px;font-size:15px;font-weight:600}' +\n"
        "                '.hk-rc .fr2 .fdv{font-size:16px;font-weight:600;color:#0b2a5b}.hk-rc .fr2.hr3 .hn3{font-size:16px}.hk-rc .fr2.hr3 .hc{font-size:11px}' +\n"
        "                '.hk-rc .fhd{display:flex;gap:12px;align-items:center;padding:7px 14px;border:1px solid transparent;border-top:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:12px;font-weight:600;letter-spacing:.4px;text-transform:uppercase}.hk-rc .fhd .hs{flex:0 0 300px}.hk-rc .fhd .hc2{flex:1 1 0;min-width:0}' +\n"
        "                '@media print{.hk-rc.tvd .fhd{background:none!important;color:#0b2a5b!important;border-bottom:2px solid #0b2a5b!important;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}}' +")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
