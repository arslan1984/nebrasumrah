import sys
p=sys.argv[1]; s=open(p).read()
if 'HKURR251' in s: print('already'); sys.exit(0)
a="<div><small>Reserved seats</small><b class=\"big\">' + (parseInt((this.bk || {}).seats, 10) || this.pax.length) + '</b></div><!--HKURS250-->"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
new=("<div><small>Reserved seats, package &amp; room type</small><b>' + (function (px, bk) { var n = parseInt((bk || {}).seats, 10) || px.length, rm = [], sh = ''; px.forEach(function (x) { if (x.room && rm.indexOf(x.room) < 0) { rm.push(x.room); } if (x.room === 'Sharing' && x.sharing && !sh) { sh = x.sharing === 'Gender' ? 'GENDER' : 'FAMILY'; } }); "
 "return n + (n === 1 ? ' SEAT' : ' SEATS') + (nts ? ' &middot; ' + nts + ' NIGHTS' : '') + (rm.length ? ' &middot; ' + rm.join(' / ').toUpperCase() : '') + (sh ? ' &middot; ' + sh : ''); }(this.pax, this.bk)) + '</b></div><!--HKURR251-->")
s=s.replace(a,new)
open(p,'w').write(s); print('patched')
