#!/usr/bin/env python3
# p505 (HKNP505): Download Voucher shows no "Preparing The Voucher..." note; the file just downloads (only "Voucher Downloaded" / the error message appear at the end)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNP505' in s: print('already patched'); sys.exit(2)
a = "$me.data('busy', 1); Espo.Ui.notify('Preparing The Voucher...');"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "$me.data('busy', 1); /* HKNP505 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
