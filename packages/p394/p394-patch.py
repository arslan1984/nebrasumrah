#!/usr/bin/env python3
# p394 (HKHP394): Hold Seats screen (group package): the Rates card reads "HOTEL - PENDING"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKHP394' in s: print('already patched'); sys.exit(2)
a = "$r.find('.sum .big').text('ALL ROOM TYPES').closest('div').find('small').first().text('Rates');"
b = "$r.find('.sum .big').text('PENDING').closest('div').find('small').first().text('Hotel'); /* HKHP394 */"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b) + "\n/* HKHP394 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
