import sys,re
p=sys.argv[1]; s=open(p).read()
if 'HKQPICK234' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
# 1 rows carry the Madinah facts
rep("var hmk = hm(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk); return '<tr data-ok=\"'",
    "var hmk = hm(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk), hmd = hm(o.md), dmv = (hmd && hmd.m) || (function () { var n = String(o.mdD || '').match(/^(\\d[\\d,.]*)/); return n ? (parseInt(n[1].replace(/,/g, ''), 10) || 0) : 0; })(); /* HKQPICK234 */ return '<tr data-dm=\"' + dmv + '\" data-dsh=\"' + (hmd && hmd.shuttle ? 1 : 0) + '\" data-dk=\"' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '\" data-ok=\"'")
# 2 quick picks live inside each blue header
ms=re.findall(r"'<div class=\"hkf\">.*?<th>MADINAH HOTEL</th>",s)
if len(ms)!=1: print('STOP header',len(ms)); sys.exit(1)
new=("'<table><colgroup><col style=\"width:36%\"><col style=\"width:36%\"><col style=\"width:7%\"><col style=\"width:7%\"><col style=\"width:7%\"><col style=\"width:7%\"></colgroup><thead><tr>"
 "<th>MAKKAH HOTEL<div class=\"hkf2\" data-side=\"mk\"><button class=\"on\" data-f=\"all\">All hotels</button><button data-f=\"750\">Up to 750 M</button><button data-f=\"1200\">Up to 1,200 M</button><button data-f=\"sh\">Shuttle</button></div></th>"
 "<th>MADINAH HOTEL<div class=\"hkf2\" data-side=\"md\"><button class=\"on\" data-f=\"all\">All hotels</button><button data-f=\"mz\">Markazia</button><button data-f=\"650\">Up to 650 M</button><button data-f=\"sh\">Shuttle</button></div></th>")
s=s.replace(ms[0],new)
# 3 filtering: two sides together
rep("cap = 8, fl = 'all', showAll = !fOn;","cap = 8, flM = 'all', flD = 'all', showAll = !fOn;")
rep("$m.find('.hkf').hide();","$m.find('.hkf2').hide();")
rep("var ok = (showAll || +$r.data('ok')) && (fl === 'all' || (fl === 'sh' && sh) || (fl === '700' && !sh && mm && mm <= 700) || (fl === '1500' && !sh && mm && mm <= 1500));",
    "var dm = +$r.data('dm') || 0, dsh = +$r.data('dsh') || 0, dk = +$r.data('dk') || 0;\n                        var okM = flM === 'all' || (flM === 'sh' && sh) || (flM === '750' && !sh && mm && mm <= 750) || (flM === '1200' && !sh && mm && mm <= 1200);\n                        var okD = flD === 'all' || (flD === 'sh' && dsh) || (flD === 'mz' && dk) || (flD === '650' && !dsh && dm && dm <= 650);\n                        var ok = (showAll || +$r.data('ok')) && okM && okD;")
rep("$m.on('click', '.hkf button', function () { fl = String($(this).data('f')); cap = 8; $m.find('.hkf button').removeClass('on'); $(this).addClass('on'); app(); });",
    "$m.on('click', '.hkf2 button', function () { var sd = String($(this).closest('.hkf2').data('side')), v = String($(this).data('f')); if (sd === 'mk') { flM = v; } else { flD = v; } cap = 8; $(this).siblings().removeClass('on'); $(this).addClass('on'); app(); });")
# 4 style: one line, gold on blue
rep("#hk-pd .hkm{text-align:center;padding:8px}","#hk-pd .hkf2{display:flex;flex-wrap:nowrap;gap:5px;margin-top:6px;overflow-x:auto;scrollbar-width:none}#hk-pd .hkf2 button{flex:0 0 auto;white-space:nowrap;border:1px solid #d9b25f;border-radius:99px;padding:2px 9px;font:700 10.5px Segoe UI,sans-serif;background:transparent;color:#f3d98b;cursor:pointer;letter-spacing:0}#hk-pd .hkf2 button.on{background:#f3d98b;color:#0b2a5b;border-color:#f3d98b}@media print{#hk-pd .hkf2{display:none!important}}#hk-pd .hkm{text-align:center;padding:8px}")
open(p,'w').write(s); print('patched')
