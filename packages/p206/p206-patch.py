import sys
p = sys.argv[1]
s = open(p).read()
if 'NOT CONFIRMED AND NOT VALID FOR TRAVELLING' in s:
    print('already patched'); sys.exit(0)
reps = [("'<div><span>Package</span>' + nts + ' NIGHTS</div>'", "'<div><span>Nights</span>' + nts + ' NIGHTS</div>'"), ("(isUR ? 'THIS IS A RESERVATION ONLY. IT IS NOT A TICKET.' :", "(isUR ? 'THIS IS A RESERVATION ONLY. IT IS NOT CONFIRMED AND NOT VALID FOR TRAVELLING.' :")]
for a, b in reps:
    if s.count(a) != 1:
        print('STOP: receipt6.js is not as expected'); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w').write(s)
print('patched')
