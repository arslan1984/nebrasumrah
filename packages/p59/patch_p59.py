import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/views/c-rate-card/list.js'; s=open(f,encoding='utf-8').read()
if 'HKH59' in s: print('already patched'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('ANCHOR-MISSING',a[:70]); sys.exit(1)
    s=s.replace(a,b)
rep("""'<th>FOR VOUCHERS CREATED</th><th></th></tr></thead><tbody>';""","""'<th>VOUCHERS</th><th>NIGHTS</th><th>FOR VOUCHERS CREATED</th><th></th></tr></thead><tbody>'; /* HKH59 */""")
rep("""'<td class="o">' + (c.activeFrom ? 'FROM '""","""'<td class="vu" data-c="' + c.id + '"><span class="hr-u z">…</span></td><td class="vn" data-c="' + c.id + '">…</td><td class="o">' + (c.activeFrom ? 'FROM '""")
rep("""            ov.find('.hr-cx').on('click', e => {""","""            this.loadUse(ov);
            ov.find('.hr-cx').on('click', e => {""")
rep("width:min(780px,95vw)","width:min(940px,96vw)")
open(f,'w',encoding='utf-8').write(s); print('OK list.js')
