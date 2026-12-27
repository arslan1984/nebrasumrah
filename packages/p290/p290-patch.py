import sys
f = sys.argv[1]
s = open(f).read()
if "HKAH290" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:70])
    s = s.replace(a, b)
sub("    'use strict';\n    var UT = ''",
    "    'use strict';\n    try { sessionStorage.removeItem('hkWelcome'); } catch (e) {} /* HKAH290: every time the portal is opened the cards page is shown first, not only once per login */\n    var UT = ''")
home = r'''    /* HKAH290: a Home button at the top of the menu opens the cards page; the old Home item stays as Dashboard */
    function homeBtn() {
        if (ST !== 1) { return; }
        var on = (window.location.hash || '') === '#Welcome', dash = document.querySelector('.navbar li[data-name="Home"], #navbar li[data-name="Home"]');
        if (!dash || !dash.parentNode) { return; }
        var mine = document.querySelector('.navbar li[data-hkhome], #navbar li[data-hkhome]');
        if (!mine) {
            mine = dash.cloneNode(true); mine.setAttribute('data-hkhome', '1'); mine.setAttribute('data-name', 'hk-home'); mine.classList.remove('active');
            var a = mine.querySelector('a'), ic = mine.querySelector('.short-label .fas, .short-label span'), sl = mine.querySelector('.short-label'), fl = mine.querySelector('.full-label');
            if (a) { a.setAttribute('href', '#Welcome'); a.classList.remove('active'); }
            if (ic) { ic.className = 'fas fa-home'; }
            if (sl) { sl.setAttribute('title', 'Home'); }
            if (fl) { fl.textContent = 'Home'; }
            dash.parentNode.insertBefore(mine, dash);
        }
        mine.classList.toggle('active', on);
        var aa = mine.querySelector('a'); if (aa) { aa.classList.toggle('active', on); }
    }

'''
sub("    /* no flash of the dashboard: while this login", home + "    /* no flash of the dashboard: while this login")
sub("{ tidy(); check(); }", "{ tidy(); homeBtn(); check(); }")
s += "\n/* HKAH290 */\n"
open(f, 'w').write(s)
