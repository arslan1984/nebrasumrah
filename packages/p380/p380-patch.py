#!/usr/bin/env python3
# p380 (HKPH380): "Package held" -> "Package hold" in the package pop-up titles; the list tag "$ PACKAGES" -> "PACKAGE". usage: p380-patch.py <file>
import sys, os
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKPH380' in s:
    print('already patched'); sys.exit(2)
need = {'hklist1.js': 1, 'confirm7.js': 3, 'tba1.js': 2, 'hk-grlock.js': 2, 'reserve7.js': 1}.get(os.path.basename(path))
if need is None:
    print('unknown file'); sys.exit(1)
if s.count('Package held') != need:
    print('ANCHOR "Package held" found %d times (need %d) in %s' % (s.count('Package held'), need, path)); sys.exit(1)
s = s.replace('Package held', 'Package hold')
if path.endswith('hklist1.js'):
    a = '<i class="fas fa-dollar-sign"></i>PACKAGES</span>'
    if s.count(a) != 1:
        print('ANCHOR tag found %d times' % s.count(a)); sys.exit(1)
    s = s.replace(a, 'PACKAGE</span>')
s += '\n/* HKPH380 */\n'
open(path, 'w', encoding='utf-8').write(s)
print('patched')
