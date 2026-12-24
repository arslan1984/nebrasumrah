import sys,os
p=sys.argv[1]; s=open(p).read(); name=os.path.basename(p)
if 'HKDAYF246' in s: print('already'); sys.exit(0)
new="<div><small>' + e(({SUN: 'SUNDAY', MON: 'MONDAY', TUE: 'TUESDAY', WED: 'WEDNESDAY', THU: 'THURSDAY', FRI: 'FRIDAY', SAT: 'SATURDAY'}[dd.w] || dd.w)) + '</small><b>' + e(dd.t) + '</b></div><!--HKDAYF246-->"
for old in ["<div><small>DATE</small><b>' + e(fday(l.depDate)) + '</b></div>","<div><small>DATE</small><b>' + e(self.fdate(l.depDate)) + '</b></div>"]:
    if s.count(old)==1:
        s=s.replace(old,new); open(p,'w').write(s); print('patched',name); sys.exit(0)
print('STOP anchor',name); sys.exit(1)
