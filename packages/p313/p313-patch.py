import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKDB313' in s: sys.exit("already")
t = s.rstrip()
if not t.endswith('}());'): sys.exit("end of file not as expected")
add = """    /* HKDB313: agents (portal) do not use the Dashboard page: their home is the Home / Live Umrah Packages screens, so the Dashboard menu item is hidden for them. Office and admin keep it. */
    function hideDB() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-db-off-css')) { var st = document.createElement('style'); st.id = 'hk-db-off-css'; st.textContent = '.hk-db-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar ul.tabs > li[data-name="Home"]').forEach(function (li) { li.classList.add('hk-db-off'); });
    }
    setInterval(hideDB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideDB, 100); });
"""
t = t[:-len('}());')].rstrip('\n') + "\n" + add + "}());\n"
open(p, 'w', encoding='utf8').write(t); print("patched")
