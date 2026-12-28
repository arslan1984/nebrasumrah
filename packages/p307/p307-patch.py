import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf8').read()
if 'HKGR307' in s: sys.exit("already")
def sub(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit("anchor %d (want %d): %s" % (s.count(a), n, a[:70]))
    s = s.replace(a, b)
M = "/* HKGR307 */ "
if kind == 'badge':
    sub("t.nodeValue.replace(/Package Bookings/i, 'TBA Groups')", "t.nodeValue.replace(/Package Bookings/i, 'Group Reservation')")
    sub("x.setAttribute('title', 'TBA Groups')", "x.setAttribute('title', 'Group Reservation')")
    s = s.rstrip('\n') + "\n" + M + "\n" if False else s
    sub("    /* HKTBA272:", "    /* HKGR307: the TBA Groups menu item is now called Group Reservation */\n    /* HKTBA272:")
if kind == 'tba1':
    sub("<h4>TBA Groups</h4>", "<h4>Group Reservation</h4>")
    sub("+ New TBA Group", "+ New Group Reservation", 2)
    sub("No TBA groups yet.", "No group reservations yet.")
    sub("    /* HKTBA271:", "    /* HKGR307: renamed to Group Reservation */\n    /* HKTBA271:")
if kind == 'pick':
    sub("Back to TBA Groups", "Back to Group Reservation", 2)
    sub("Hold Seats (TBA)", "Hold Seats", 3)
    s = M.replace('/* ', '/* ') and s.replace("define(", "/* HKGR307 */\ndefine(", 1)
if kind == 'reserve':
    sub("'Hold Seats (TBA Group)'", "'Hold Seats (Group Reservation)'")
    sub("make a separate TBA group.", "make a separate group reservation.")
    s = s.replace("define(", "/* HKGR307 */\ndefine(", 1)
if kind == 'confirm':
    sub("'TBA GROUP ' + (b.tbaNo", "'GROUP RESERVATION ' + (b.tbaNo")
    s = s.replace("define(", "/* HKGR307 */\ndefine(", 1)
if kind == 'live':
    sub("'TBA GROUP: choose a package, then the room. The seats will be held as a TBA group.'", "'GROUP RESERVATION: choose a package, then the room. The seats will be held as a group reservation.'")
    sub("    /* P127:", """    /* HKGR307: the date line under the title: weekday | day month year, and the Hijri date */
    function hkDateLine() {
        var n = new Date(), g = '', w = '', h = '';
        try { g = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(n); w = new Intl.DateTimeFormat('en-GB', {weekday: 'long'}).format(n); } catch (e) {}
        try { var q = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'long', year: 'numeric'}).formatToParts(n).forEach(function (x) { q[x.type] = x.value; }); h = q.day + ' ' + q.month + ' ' + q.year; } catch (e) {}
        return '<div class="dl">' + w + ' | ' + g + (h ? ' &nbsp;&middot;&nbsp; ' + h + ' Hijri' : '') + '</div>';
    }
    /* P127:""")
    sub("'<div class=\"hero\"><div><h2>Umrah Packages</h2></div><div class=\"dts\">' + hkDates() + '<div class=\"cnt\">",
        "'<div class=\"hero\"><div><h2>Umrah Packages</h2>' + hkDateLine() + '</div><div class=\"dts\"><button type=\"button\" class=\"hk-grb\" data-act=\"grb\"><i class=\"fas fa-users\"></i> Group Reservation</button><div class=\"cnt\">")
    sub("'.hk-up .dts{display:flex;", "'.hk-up .hero .dl{margin-top:4px;color:#dbe6fb;font-size:14px;font-weight:600}.hk-up .hk-grb{background:linear-gradient(135deg,#f3d98b,#d9b25f);color:#0b2a5b;border:0;border-radius:12px;padding:6px 20px;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap}.hk-up .hk-grb:hover{filter:brightness(1.06)}.hk-up .hk-grb i{margin-right:8px}' +\n                '.hk-up .dts{display:flex;")
    sub("            $r.find('[data-act=\"clear\"]').on('click',", "            $r.find('[data-act=\"grb\"]').on('click', function () { window.location.hash = '#CPackageBooking/tba'; });\n            $r.find('[data-act=\"clear\"]').on('click',")
if kind == 'prep':
    sub("Only a TBA reservation can take more beds here.", "Only a group reservation can take more beds here.")
    sub("seats in TBA groups at one time.", "seats in group reservations at one time.")
    sub("/* HKTBA292: more beds on the same TBA reservation", "/* HKGR307 */ /* HKTBA292: more beds on the same TBA reservation")
if kind == 'tba':
    sub("hold seats for a TBA group.", "hold seats for a group reservation.")
    sub("/**\n * HKTBA271", "/* HKGR307 */\n/**\n * HKTBA271") if s.count("/**\n * HKTBA271") == 1 else sub("* HKTBA271", "* HKGR307 HKTBA271")
open(p, 'w', encoding='utf8').write(s); print("patched", kind)
