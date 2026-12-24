import sys,re
p=sys.argv[1]; s=open(p).read()
if 'HKSTK247' in s: print('already'); sys.exit(0)
m=re.findall(r"\(function \(\) \{ var nb = \$\('#navbar'\), top = .*?\}\(\)\);\n", s, re.S)
if len(m)!=1: print('STOP anchor',len(m)); sys.exit(1)
new="""(function () { /* HKSTK247: the cards stay just under the fixed top bar, wherever it ends */
                var bg = 'rgb(243,234,211)'; $r.parents().each(function () { var c = $(this).css('background-color'); if (c && c !== 'transparent' && !/rgba\\(.*,\\s*0\\)$/.test(c)) { bg = c; return false; } });
                var $s = $r.find('.sum').css({position: 'sticky', zIndex: 30, background: bg, padding: '6px 0 6px', margin: '0 0 6px'});
                var fit = function () { var t = 0; $('#header, #navbar, .navbar, .navbar-fixed-top, ul.navbar-nav').each(function () { var c = window.getComputedStyle(this), b = this.getBoundingClientRect(); if (c.position === 'fixed' && b.top <= 2 && b.bottom > 0 && b.width > 300) { t = Math.max(t, Math.round(b.bottom)); } }); $s.css('top', t + 'px'); };
                fit(); setTimeout(fit, 400); setTimeout(fit, 1500); $(window).off('resize.hkstk').on('resize.hkstk', fit);
            }());
"""
s=s.replace(m[0],new)
open(p,'w').write(s); print('patched')
