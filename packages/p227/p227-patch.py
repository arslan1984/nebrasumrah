import sys
p=sys.argv[1]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',a[:70],s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKRIGHTSBTN227' in s: print('already'); sys.exit(0)
rep("""(d.level === 'Super Admin' ? '<button data-act="perm" data-id="' + u.id""","""(u.level === 'Office Staff' && (d.level === 'Super Admin' || d.level === 'Sub Admin') ? '<button data-act="deptrights" data-id="' + u.id + '">Department rights</button>' : '') + (d.level === 'Super Admin' ? '<button data-act="perm" data-id="' + u.id""")
rep("""if (act === 'toggle') {""","""if (act === 'deptrights') { /* HKRIGHTSBTN227 */ Backbone.history.navigate('#CPackageBooking/rights', {trigger: true}); } else if (act === 'toggle') {""")
open(p,'w').write(s); print('patched')
