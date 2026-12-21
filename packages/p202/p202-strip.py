import sys, json, re
p = sys.argv[1]
s = open(p).read()
n = re.sub(r',\s*"client/custom/src/hk-laptop\.js"', '', s)
n = re.sub(r'"client/custom/src/hk-laptop\.js"\s*,\s*', '', n)
json.loads(n)
open(p, 'w').write(n)
print('removed' if n != s else 'entry was not there')
