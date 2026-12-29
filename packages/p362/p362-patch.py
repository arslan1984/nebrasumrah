#!/usr/bin/env python3
# p362 (HKNF362): no jerk when the page is refreshed. usage: p362-patch.py <badge|live|welcome|list> <file>
import sys
mode, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKNF362' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)

SK = ("function hkSk(n, tabs) { if (!document.getElementById('hk-sk-css')) { var st = document.createElement('style'); st.id = 'hk-sk-css'; "
      "st.textContent = '@keyframes hksk{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}.hk-sk{animation:hksk 1.1s ease-in-out infinite}.hk-sk div{background:#e9e1d0;border-radius:10px;margin:0 0 10px}'; document.head.appendChild(st); } "
      "var h = '<div class=\"hk-sk\">'; if (tabs) { h += '<div style=\"height:44px\"></div><div style=\"height:38px;background:#0b2a5b\"></div>'; } else { h += '<div style=\"height:92px;background:#0b2a5b\"></div><div style=\"height:44px\"></div>'; } "
      "for (var i = 0; i < n; i++) { h += '<div style=\"height:' + (tabs ? 46 : 150) + 'px;background:#fff;border:1px solid #e3d9c2\"></div>'; } return h + '</div>'; }\n")

if mode == 'badge':
    anchor = "    setInterval(nvNames, 1000);\n    window.addEventListener('hashchange', function () { setTimeout(nvNames, 100); });\n}());"
    new = """    setInterval(nvNames, 1000);
    window.addEventListener('hashchange', function () { setTimeout(nvNames, 100); });
    /* HKNF362: on a refresh the agent menu is kept hidden until it has its final shape (Reservations - (UR), Bookings - (UB), no Home), so the old menu never flashes */
    if (/\\/portal(\\/|$)/.test(location.pathname)) {
        var nfDone = false, nfQ = 0, nfT = Date.now(), nfObs = null;
        var nfHide = document.createElement('style'); nfHide.id = 'hk-nf-css'; nfHide.textContent = 'html:not(.hk-nvok) #navbar ul.tabs{visibility:hidden}'; document.head.appendChild(nfHide);
        var nfReady = function () {
            var t = document.querySelector('#navbar ul.tabs'); if (!t || !t.querySelectorAll('li').length) { return false; }
            var r = t.querySelector('li.hk-rb-main-res .full-label'), b = t.querySelector('li.hk-rb-main-bk .full-label');
            if (r && b) { return /UR/.test(r.textContent) && /UB/.test(b.textContent); }
            return !t.querySelector('a[href="#CPackageBooking"]') && t.querySelectorAll('li').length > 2 && Date.now() - nfT > 1500;
        };
        var nfGo = function () {
            if (nfDone) { return; }
            try { addRB(); hidePB(); hideGB(); hidePY(); hideDB(); hideLV(); nvNames(); } catch (e) {}
            if (nfReady() || Date.now() - nfT > 3500) { nfDone = true; document.documentElement.classList.add('hk-nvok'); if (nfObs) { nfObs.disconnect(); } }
        };
        nfObs = new MutationObserver(function () { if (nfDone || nfQ || !document.querySelector('#navbar ul.tabs')) { return; } nfQ = 1; requestAnimationFrame(function () { nfQ = 0; nfGo(); }); });
        nfObs.observe(document.documentElement, {childList: true, subtree: true});
        setTimeout(function () { nfGo(); document.documentElement.classList.add('hk-nvok'); }, 3600);
    }
}());"""
    rep(anchor, new)
elif mode == 'live':
    rep("var self = this; this.css(); this.load();", "var self = this; this.css(); /* HKNF362 */ if (!(window.HKPK && window.HKPK.r)) { this.$el.find('.hk-up').html(hkSk(3, false)); } this.load();")
    rep("    function hkRetry(fn, n) {", "    " + SK + "    function hkRetry(fn, n) {")
elif mode == 'welcome':
    rep("if (window.hkPkPrefetch) { pre = window.hkPkPrefetch(); } }); } catch (e) {} }, 2500);", "if (window.hkPkPrefetch) { pre = window.hkPkPrefetch(); } }); } catch (e) {} }, 300); /* HKNF362 */")
elif mode == 'list':
    rep("var me = this; this.css(); this.load();\n            clearInterval(this._t);", "var me = this; this.css(); /* HKNF362 */ if (!(me.rows && me.rows.length)) { me.$el.find('.hk-rb').html(hkSk(6, true)); } this.load();\n            clearInterval(this._t);")
    # helper placed before the view definition: first line starting with 'define('
    i = s.find('define(')
    j = s.find('\n', i)
    s = s[:j + 1] + "    " + SK + s[j + 1:]
else:
    sys.exit(1)
open(path, 'w', encoding='utf-8').write(s + '\n// HKNF362\n')
print('patched')
