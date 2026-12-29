#!/usr/bin/env python3
# p349 (HKNB349): the seats-only hold invoice no longer repeats the row buttons (Held hotels, Book passengers, Cancel). usage: p349-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKNB349' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("(hold ? '<button class=\"pb\" data-act=\"hhot\"", "(false && hold ? '<button class=\"pb\" data-act=\"hhot\"")
rep("(hold && !expired && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? '<button class=\"pb\" data-act=\"hbook\"", "(false && hold && !expired && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? '<button class=\"pb\" data-act=\"hbook\"")
rep("canCancel = isUR && !expired &&", "canCancel = isUR && !hold && !expired &&")
open(path, 'w', encoding='utf-8').write(s + '\n// HKNB349\n')
print('patched')
