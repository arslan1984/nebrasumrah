import sys
p=sys.argv[1]; s=open(p).read()
if 'HKSTK249' in s: print('already'); sys.exit(0)
a="            $r.find('[data-act=\"back\"]').on('click'"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
new="""            (function () { /* HKSTK249: the header cards stay just under the fixed top bar */
                var bg = 'rgb(243,234,211)'; $r.parents().each(function () { var c = $(this).css('background-color'); if (c && c !== 'transparent' && !/rgba\\(.*,\\s*0\\)$/.test(c)) { bg = c; return false; } });
                var $s = $r.find('.sum').css({position: 'sticky', zIndex: 30, background: bg, padding: '6px 0 6px', margin: '0 0 6px'});
                var fit = function () { var t = 0; $('#header, #navbar, .navbar, .navbar-fixed-top, ul.navbar-nav').each(function () { var c = window.getComputedStyle(this), b = this.getBoundingClientRect(); if (c.position === 'fixed' && b.top <= 2 && b.bottom > 0 && b.width > 300) { t = Math.max(t, Math.round(b.bottom)); } }); $s.css('top', t + 'px'); };
                fit(); setTimeout(fit, 400); setTimeout(fit, 1500); $(window).off('resize.hkstk').on('resize.hkstk', fit);
            }());
"""
s=s.replace(a,new+a)
open(p,'w').write(s); print('patched')
