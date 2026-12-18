#!/usr/bin/env python3
"""HKGV2: guest videos tagged with a hotel (CRM > Marketing > Guest Videos) also show in the hotel's video badge and Photos/Videos box. Idempotent."""
import sys
f = sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKGV2' in s:
    print('already patched'); sys.exit(0)

def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        sys.exit('STOP: anchor not found %d times: %s' % (n, a[:70]))
    s = s.replace(a, b)

# 1 loader before hkHotels
rep("    function hkHotels(city, focus, only) {\n",
"""    /* HKGV2 guest videos tagged with a hotel, loaded once */
    function hkGvLoad(cb) {
        if (window.HK_GVM) { if (cb) { cb(false); } return; }
        var gu = function (u) { return /^(https?:)?\\/\\//.test(u) ? u : root() + u; };
        fetch(root() + '?entryPoint=publicGuestVideos', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
            var m = {};
            ((j && j.list) || []).forEach(function (v) {
                var t = String(v.hotel || '').split('/')[0].split('(')[0], i = t ? hkFind(t) : -1, k;
                if (i < 0) { return; }
                k = hkHotelKey(HK_HOTELS[i].n); (m[k] = m[k] || []).push({v: gu(v.v), p: v.p ? gu(v.p) : ''});
            });
            window.HK_GVM = m; if (cb) { cb(Object.keys(m).length > 0); }
        }).catch(function () { window.HK_GVM = {}; if (cb) { cb(false); } });
    }
    function hkHotels(city, focus, only) {
""")
# 2 items helpers
rep("""/* HKVID */
""", """/* HKVID */
        function items(h) { var o = [], b = R + 'videos/' + h.vf + '/', k; for (k = 1; k <= (h.vn || 0); k++) { o.push({v: b + 'v' + k + '.mp4', p: b + 'v' + k + '.jpg'}); } return o.concat((window.HK_GVM || {})[hkHotelKey(h.n)] || []); }
        function vtot(h) { return items(h).length; }
""")
# 3 card badge + button
rep("""(h.vn ? '<span class="vb" data-v="' + i + '">' + play + h.vn + ' video' + (h.vn > 1 ? 's' : '') + '</span>' : '')""",
    """(vtot(h) ? '<span class="vb" data-v="' + i + '">' + play + vtot(h) + ' video' + (vtot(h) > 1 ? 's' : '') + '</span>' : '')""")
rep("""(h.vn ? '<button type="button" class="vd" data-v="' + i + '">'""", """(vtot(h) ? '<button type="button" class="vd" data-v="' + i + '">'""")
# 4 video box
rep("""var base = R + 'videos/' + h.vf + '/', n = 0, lb = document.createElement('div'), th = '';""",
    """var it = items(h), N = it.length, n = 0, lb = document.createElement('div'), th = '';""")
rep("""for (var k = 1; k <= h.vn; k++) { th += '<div class="vt" data-k="' + (k - 1) + '" style="background-image:url(' + base + 'v' + k + '.jpg)"><i>' + play + '</i></div>'; }""",
    """for (var k = 1; k <= N; k++) { th += '<div class="vt" data-k="' + (k - 1) + '"' + (it[k - 1].p ? ' style="background-image:url(' + it[k - 1].p + ')"' : '') + '><i>' + play + '</i></div>'; }""")
rep("""+ (h.vn > 1 ? '<div class="th vth">' + th + '</div>' : '');""", """+ (N > 1 ? '<div class="th vth">' + th + '</div>' : '');""")
rep("""n = (k + h.vn) % h.vn; vd.poster = base + 'v' + (n + 1) + '.jpg'; vd.src = base + 'v' + (n + 1) + '.mp4';""",
    """n = (k + N) % N; vd.poster = it[n].p || ''; vd.src = it[n].v;""")
rep("""cnt.textContent = h.vn > 1 ? (n + 1) + ' / ' + h.vn : '';""", """cnt.textContent = N > 1 ? (n + 1) + ' / ' + N : '';""")
rep("""vd.addEventListener('ended', function () { if (h.vn > 1) { go(n + 1); } });""", """vd.addEventListener('ended', function () { if (N > 1) { go(n + 1); } });""")
# 5 photos box toggle
rep("""+ (h.vn ? '<div class="tg"><button class="on" type="button">Photos</button>""", """+ (vtot(h) ? '<div class="tg"><button class="on" type="button">Photos</button>""")
# 6 reload after videos arrive
rep("""        draw();
    }

    /* ---- Customer booking (B2C)""", """        draw();
        hkGvLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } });
    }

    /* ---- Customer booking (B2C)""")
open(f, 'w', encoding='utf-8').write(s)
print('patched HKGV2')
