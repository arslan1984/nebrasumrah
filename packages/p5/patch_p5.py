#!/usr/bin/env python3
"""HKOFB: automatic offer banner, hint on the Hotel Offers screen, offer tag + price on the website hotel cards. Idempotent.
usage: patch_p5.py php <CustomRates.php> | view <hotel-offers/index.js> | site <hk-login2.js>"""
import sys
mode, f = sys.argv[1], sys.argv[2]
s = open(f, encoding='utf-8').read()
if 'HKOFB' in s:
    print('already patched'); sys.exit(0)

def rep(a, b):
    global s
    if s.count(a) != 1:
        sys.exit('STOP: anchor not found: ' + a[:80])
    s = s.replace(a, b)

if mode == 'php':
    rep("""        return ['ok' => true, 'name' => $o['name'], 'banner' => $o['banner'], 'until'""",
        """        $b = trim((string) $o['banner']);
        $b = ($b === '' || $b === 'SAVE UP TO 20% ON MAKKAH AND MADINAH HOTELS') ? self::autoBanner($rows) : $b; /* HKOFB */

        return ['ok' => true, 'name' => $o['name'], 'banner' => $b, 'until'""")
    rep("""    /** the running offers for the website pop-up and the deal cards""",
        """    /** HKOFB the banner written from the offers that are running (used when the banner box is left empty) */
    private static function autoBanner(array $rows): string
    {
        if (!$rows) {
            return '';
        }

        $nice = fn (string $d) => $d !== '' && strtotime($d) ? strtoupper(date('j F Y', strtotime($d))) : '';
        $to = '';
        $cities = [];

        foreach ($rows as $r) {
            $to = $r['to'] !== '' && ($to === '' || $r['to'] > $to) ? $r['to'] : $to;
            $cities[$r['city']] = 1;
        }

        if (count($rows) === 1) {
            $n = trim(explode('(', (string) $rows[0]['name'])[0]);

            return mb_strtoupper($n . ' · ' . $rows[0]['pct'] . '% OFF' . ($to !== '' ? ' · UNTIL ' . $nice($to) : ''));
        }

        $where = count($cities) > 1 ? 'MAKKAH AND MADINAH HOTELS' : strtoupper((string) array_key_first($cities)) . ' HOTELS';

        return 'SAVE UP TO ' . $rows[0]['pct'] . '% ON ' . $where . ($to !== '' ? ' · OFFERS END ' . $nice($to) : '');
    }

    /** the running offers for the website pop-up and the deal cards""")

elif mode == 'view':
    rep("""value="' + e(d.banner) + '" placeholder="SAVE UP TO 20% ON MAKKAH AND MADINAH HOTELS">""",
        """value="' + e(d.banner === 'SAVE UP TO 20% ON MAKKAH AND MADINAH HOTELS' ? '' : d.banner) + '" placeholder="LEAVE EMPTY: THE BANNER IS WRITTEN FROM YOUR OFFERS">""")  # HKOFB
    s += "\n/* HKOFB */\n"

elif mode == 'site':
    # loader + helpers before hkHotels (after the HKGV2 loader)
    rep("    /* HKGV3 */\n    function hkGvLoad(cb, base) {",
"""    /* HKOFB running offers for the hotel cards */
    function hkOfLoad(cb, base) {
        if (window.HK_OFM) { if (cb) { cb(false); } return; }
        fetch(base + '?entryPoint=publicCustom&offers=1', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
            var m = {};
            ((j && j.hotels) || []).forEach(function (o) {
                var i = hkFind(String(o.name || '').split('(')[0]);
                if (i >= 0 && o.pct > 0) { m[hkHotelKey(HK_HOTELS[i].n)] = o; }
            });
            window.HK_OFM = m; if (cb) { cb(Object.keys(m).length > 0); }
        }).catch(function () { window.HK_OFM = {}; if (cb) { cb(false); } });
    }
    /* HKGV3 */
    function hkGvLoad(cb, base) {""")
    rep("        function vtot(h) { return items(h).length; }\n",
"""        function vtot(h) { return items(h).length; }
        function ofOf(h) { return (window.HK_OFM || {})[hkHotelKey(h.n)]; }
        function ofTag(h) { var o = ofOf(h); return o ? '<span class="of">' + o.pct + '% OFF</span>' : ''; }
        function ofLine(h) {
            var o = ofOf(h), n = function (x) { return Number(x).toLocaleString('en-US'); }, to = '';
            if (!o) { return ''; }
            try { to = o.to ? ' &middot; offer ends ' + new Date(o.to + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : ''; } catch (e) { /* ignore */ }
            return '<div class="ofp">Triple room, per night: <s>PKR ' + n(o.old) + '</s> <b>PKR ' + n(o.new) + '</b>' + to + '</div>';
        }
        if (!document.getElementById('hk-of-css')) {
            var ofs = document.createElement('style'); ofs.id = 'hk-of-css';
            ofs.textContent = '#hk-hov .hc .im .of{position:absolute;left:10px;top:46px;background:#0b2a5b;color:#f6e0a0;border:1.5px solid #e7c873;font:800 12px "Segoe UI",Inter,sans-serif;letter-spacing:.06em;padding:5px 12px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.3)}#hk-hov .hc .ofp{font-size:12.5px;color:#3b4f78;line-height:1.5}#hk-hov .hc .ofp s{color:#8b97b0}#hk-hov .hc .ofp b{color:#0b2a5b;font-size:14px}';
            document.head.appendChild(ofs);
        }
""")
    rep("""'<b class="nb">' + esc(h.n) + '</b></div>' +""", """ofTag(h) + '<b class="nb">' + esc(h.n) + '</b></div>' +""")
    rep("""'<div class="bt"><button type="button" class="ph" data-i="'""", """ofLine(h) + '<div class="bt"><button type="button" class="ph" data-i="'""")
    rep("""        hkGvLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } }, R.replace(/client\\/custom\\/res\\/hotels\\/$/, ''));""",
"""        hkGvLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } }, R.replace(/client\\/custom\\/res\\/hotels\\/$/, ''));
        hkOfLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } }, R.replace(/client\\/custom\\/res\\/hotels\\/$/, ''));""")
    s += "\n/* HKOFB */\n"
else:
    sys.exit('bad mode')

open(f, 'w', encoding='utf-8').write(s)
print('patched HKOFB', mode)
