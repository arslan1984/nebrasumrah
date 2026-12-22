import sys, json
p = sys.argv[1]
s = open(p).read()
if 'hk-partners.js' in s:
    print('already there'); sys.exit(0)
key = '"client/custom/src/hk-live.js"'
if s.count(key) != 1:
    print('STOP: client.json not as expected'); sys.exit(1)
n = s.replace(key, key + ',\n    "client/custom/src/hk-partners.js"')
json.loads(n)
open(p, 'w').write(n)
print('added')
