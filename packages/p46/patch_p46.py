import os,sys,json
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/custom/Espo/Custom/Resources/metadata/clientDefs/CAgentLedger.json'
d=json.load(open(f,encoding='utf-8'))
if d.get('views',{}).get('list')=='custom:views/c-agent-ledger/list':
    print('already'); sys.exit(0)
d.setdefault('views',{})['list']='custom:views/c-agent-ledger/list'
json.dump(d,open(f,'w',encoding='utf-8'),indent=4)
print('OK p46')
