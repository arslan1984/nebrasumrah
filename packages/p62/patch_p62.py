import json,os,sys,shutil
A=os.environ.get('APP','/var/www/espocrm')
R=A+'/custom/Espo/Custom/Resources/routes.json'
C=A+'/custom/Espo/Custom/Resources/metadata/app/client.json'
r=json.load(open(R))
if not any(x.get('route')=='/HkAlert' for x in r):
    for m in ('get','post'): r.append({'route':'/HkAlert','method':m,'actionClassName':'Espo\\Custom\\Api\\HkAlert'})
    r.append({'route':'/HkAlert/:id','method':'delete','actionClassName':'Espo\\Custom\\Api\\HkAlert'})
    json.dump(r,open(R,'w'),indent=4)
c=json.load(open(C))
s='client/custom/src/hk-alert.js'
if s not in c['scriptList']:
    c['scriptList'].append(s); json.dump(c,open(C,'w'),indent=1)
print('p62 patched')
