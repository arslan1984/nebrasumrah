#!/usr/bin/env python3
# p448 (HKRB448): a Double / Triple / Quad room counts only the passengers who take a bed; a child without a bed does not
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRB448' in s: print('already patched'); sys.exit(2)
a = """var n = self.pax.filter(function (x) { return x.type !== 'Infant'; }).length, c = {Double: 2, Triple: 3, Quad: 4}[self.room]; if (n % c) { msg = self.room + ' rooms hold ' + c + ' people: you chose ' + n + '. Add ' + (c - n % c) + ' more passenger(s) or choose another room type.'; return true; }"""
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
b = """var nb = self.pax.filter(function (x) { return x.type === 'Child' && x.childBed === 'Without'; }).length, n = self.pax.filter(function (x) { return x.type !== 'Infant'; }).length - nb, c = {Double: 2, Triple: 3, Quad: 4}[self.room]; /* HKRB448 */ if (n % c) { msg = self.room + ' rooms hold ' + c + ' people with beds: you chose ' + n + (nb ? ' (a child without a bed does not take a bed)' : '') + '. Add ' + (c - n % c) + ' more passenger(s) with a bed or choose another room type.'; return true; }"""
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
