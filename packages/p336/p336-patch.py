#!/usr/bin/env python3
# p336 (HKHO336): the hotels of an Umrah flight each have their own key; they share seats when both have one (not when the keys are equal)
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO336' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("if (ok && (this.grSeats[this.gid] || {}).umrahKey === ok) {", "if (ok && (this.grSeats[this.gid] || {}).umrahKey) { /* HKHO336 */")
rep("pooled = !own && !!ok0 && !!sk && sk.umrahKey === ok0;", "pooled = !own && !!ok0 && !!sk && !!sk.umrahKey; /* HKHO336 */")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO336 */\n')
print('patched')
