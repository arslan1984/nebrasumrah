import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKRB312' in s: sys.exit("already")
old = ".hk-rb-sub>a,.hk-rb-sub a{padding-left:46px!important;font-size:13px!important}.hk-rb-sub [class*=\"fa-\"]{font-size:9px!important}"
if s.count(old) != 1: sys.exit("anchor %d" % s.count(old))
P = 'html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab'
new = ("/*HKRB312*/" + P + "{margin:0!important;height:30px!important}" +
  P + " > a{height:30px!important;margin:0 6px 0 26px!important;padding:0 12px!important;background:none!important;box-shadow:none!important;border-radius:0 8px 8px 0!important;font-size:12.5px!important;font-weight:500!important;color:#b8c7e6!important;border:0!important;border-left:2px solid rgba(243,217,139,.3)!important;line-height:30px!important}" +
  P + " .short-label{display:none!important}" +
  P + ":hover > a{color:#fff!important;background:rgba(255,255,255,.06)!important}" +
  P + ".active > a{color:#f3d98b!important;font-weight:700!important;background:rgba(243,217,139,.12)!important;border-left:3px solid #f3d98b!important}" +
  "body.minimized:not(.side-menu-opened) #navbar li.hk-rb-sub{display:none!important}")
s = s.replace(old, new)
open(p, 'w', encoding='utf8').write(s); print("patched")
