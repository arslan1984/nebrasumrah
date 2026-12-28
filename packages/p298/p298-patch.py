import sys
p = sys.argv[1]; s = open(p).read()
if 'HKTBA298' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
sub('display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr 1.6fr;gap:8px">', 'display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr 1.6fr;gap:8px" data-tbacards="1">')
sub("""<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;font-weight:700;color:#7a5200">""", """<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 320px;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;font-weight:700;color:#7a5200">""")
sub("var $s = $r.find('.sum').css({position: 'sticky', zIndex: 30, background: bg, padding: '6px 0 6px', margin: '0 0 6px'});", """var $s = $r.find('.sum').css({position: 'sticky', zIndex: 30, background: bg, padding: '6px 0 6px', margin: '0 0 6px'});
                var $tg = $r.find('[data-tbacards]'); /* HKTBA298: the TBA cards (hold ends, seats, deadline) stay locked above the package cards */
                if ($tg.length && $s.length) { $tg.detach().insertBefore($s).css({position: 'sticky', zIndex: 31, background: bg, padding: '6px 0', margin: 0}); }""")
sub("$s.css('top', t + 'px'); };", "var th = 0; if ($tg.length) { $tg.css('top', t + 'px'); th = $tg.outerHeight(true); } $s.css('top', (t + th) + 'px'); };")
s += "\n/* HKTBA298 */\n"
open(p, 'w').write(s); print("confirm: patched")
