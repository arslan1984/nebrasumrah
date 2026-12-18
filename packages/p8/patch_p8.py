import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
if 'HKAH2' in s: print('already'); sys.exit(0)
css = ("'/* HKAH2 */.hk-ah .big{display:flex;flex-wrap:wrap;gap:24px;margin:16px 0 4px}'+\n"
 "                '.hk-ah .bg{flex:0 1 340px;min-width:260px;border-radius:18px;padding:18px 16px 16px;text-align:center;cursor:pointer;box-shadow:0 10px 28px rgba(11,37,87,.25);transition:transform .15s,box-shadow .15s;color:#fff;text-transform:uppercase}.hk-ah .bg:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(11,37,87,.32)}'+\n"
 "                '.hk-ah .bg.a{background:linear-gradient(160deg,#0b2557,#27407f)}.hk-ah .bg.b{background:linear-gradient(160deg,#c99a2e,#e7c873);color:#0b2557}'+\n"
 "                '.hk-ah .bg .bi{font-size:28px}.hk-ah .bg h3{margin:6px 0 12px;font-size:21px;font-weight:800;letter-spacing:.02em;color:inherit}.hk-ah .bg .ph{height:150px;border-radius:12px;background-size:cover;background-position:center}'+\n"
 "                '.hk-ah .bg .bt{margin-top:14px;background:#fff;border-radius:12px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:14px}.hk-ah .bg .bt i{width:28px;height:28px;border-radius:50%;background:#0b2557;color:#f3d98a;font-style:normal;text-align:center;line-height:28px}'+\n"
 "                ")
a="'.hk-ah .note{margin-top:14px;"
assert s.count(a)==1
s=s.replace(a, css+a)
h="h += '<div class=\"hero\">"
assert s.count(h)==1
big=("var big = ''; /* HKAH2 */\n"
 "                if (c.groups) { big += '<div class=\"bg a\" data-go=\"#CAirGroup/live\"><div class=\"bi\">&#9992;</div><h3>Flight Group Tickets</h3><div class=\"ph\" style=\"background-image:url(/client/custom/res/home/plane.jpg)\"></div><div class=\"bt\">Click to book now <i>&rsaquo;</i></div></div>'; }\n"
 "                if (c.packages) { big += '<div class=\"bg b\" data-go=\"#CPackage/live\"><div class=\"bi\">&#128331;</div><h3>Umrah Group Packages</h3><div class=\"ph\" style=\"background-image:url(/client/custom/res/home/kaaba.jpg)\"></div><div class=\"bt\">Click to book now <i>&rsaquo;</i></div></div>'; }\n"
 "                ")
s=s.replace(h, big+h,1)
# place the cards under the hero: append after the hero line
k=s.index(h); e=s.index("\n",k)
s=s[:e+1]+"                if (big) { h += '<div class=\"big\">' + big + '</div>'; }\n"+s[e+1:]
assert s.count('640px')==2
s=s.replace('640px','980px')
open(p,'w',encoding='utf-8').write(s); print('patched')
