import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKPY310' in s: sys.exit("already")
t = s.rstrip()
if not t.endswith('}());'): sys.exit("end of file not as expected")
add = """    /* HKPY310: agents (portal) do not use the Payments page (money received is recorded by the office; agents follow their money in Agent Ledger), so the menu item is hidden for them. Office and admin keep it. */
    function hidePY() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-py-off-css')) { var st = document.createElement('style'); st.id = 'hk-py-off-css'; st.textContent = '.hk-py-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CPayment"], .navbar a[href="#CPayment"], .popover a[href="#CPayment"], .dropdown-menu a[href="#CPayment"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li) { li.classList.add('hk-py-off'); }
        });
    }
    setInterval(hidePY, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hidePY, 100); });
"""
t = t[:-len('}());')].rstrip('\n') + "\n" + add + "}());\n"
open(p, 'w', encoding='utf8').write(t); print("patched")
