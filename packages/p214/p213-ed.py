import json,sys
p=sys.argv[1]; d=json.load(open(p)); f=d.setdefault('fields',{})
if 'deptData' in f: print('entityDefs: already'); sys.exit(0)
f['deptData']={"type":"text","readOnly":True,"layoutAvailabilityList":[],"massUpdateDisabled":True,"importDisabled":True}
json.dump(d,open(p,'w'),indent=4); print('entityDefs: patched')
