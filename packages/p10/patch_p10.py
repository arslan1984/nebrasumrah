import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
if 'HKAH3' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    assert s.count(a)==1, a
    s=s.replace(a,b)
rep(".hk-ah .big{display:flex;flex-wrap:wrap;gap:24px;margin:16px 0 4px}",
    "/* HKAH3 */.hk-ah .big{display:flex;flex-wrap:wrap;justify-content:center;gap:44px;margin:6px 0 22px;padding-bottom:26px;border-bottom:1px solid #e3d9bd}")
rep(".hk-ah .bg{flex:0 1 340px;min-width:260px;border-radius:18px;padding:18px 16px 16px;",
    ".hk-ah .bg{flex:0 1 390px;min-width:260px;border-radius:24px;padding:26px 18px 18px;")
rep(".hk-ah .bg .bi{font-size:28px}.hk-ah .bg h3{margin:6px 0 12px;font-size:21px;",
    ".hk-ah .bg .bi{font-size:40px;line-height:1.1}.hk-ah .bg h3{margin:8px 0 18px;font-size:27px;")
rep(".hk-ah .bg .ph{height:150px;border-radius:12px;", ".hk-ah .bg .ph{height:210px;border-radius:14px;")
rep(".hk-ah .bg .bt{margin-top:14px;background:#fff;border-radius:12px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:14px}",
    ".hk-ah .bg .bt{margin-top:20px;background:#fff;border-radius:14px;padding:15px 18px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:17px}")
# move cards above the banner
line="                if (big) { h += '<div class=\"big\">' + big + '</div>'; }\n"
rep(line,"")
hero="h += '<div class=\"hero\">"
assert s.count(hero)==1
s=s.replace(hero, "if (big) { h += '<div class=\"big\">' + big + '</div>'; }\n                "+hero,1)
open(p,'w',encoding='utf-8').write(s); print('patched')
