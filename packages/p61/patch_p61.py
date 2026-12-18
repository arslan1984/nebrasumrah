import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/views/c-rate-card/list.js'; s=open(f,encoding='utf-8').read()
if 'HKM61' in s: print('already patched'); sys.exit(0)
a="""'<div class="rv-mode"><label><input type="radio" name="rv-m" value="t" checked> THE NEW RATE IS USED FOR <b>VOUCHERS CREATED FROM THAT MOMENT ON</b> (ALL THEIR NIGHTS)</label><label><input type="radio" name="rv-m" value="n"> THE NEW RATE IS USED FOR <b>NIGHTS FROM THAT DATE</b> (TIME IS IGNORED)</label></div>"""
b="""'<div class="rv-mode"><input type="radio" name="rv-m" value="t" checked style="display:none"><label style="margin:0">THE NEW RATE IS USED FOR <b>VOUCHERS CREATED FROM THAT MOMENT ON</b> (ALL THEIR NIGHTS). A VOUCHER CREATED BEFORE IT KEEPS THE OLD RATE FOR EVERY NIGHT OF ITS STAY, EVEN THE NIGHTS AFTER THE CHANGE.</label></div>"""
if s.count(a)!=1: print('ANCHOR-MISSING'); sys.exit(1)
s=s.replace(a,b).replace("/* HKT58 - moments","/* HKM61 */ /* HKT58 - moments",1)
open(f,'w',encoding='utf-8').write(s); print('OK list.js')
