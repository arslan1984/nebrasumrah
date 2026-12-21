import sys, re
p = sys.argv[1]
s = open(p).read()
n = re.sub(r'\bRs\b', 'PKR', s)
open(p, 'w').write(n)
print('changed %d' % len(re.findall(r'\bRs\b', s)))
