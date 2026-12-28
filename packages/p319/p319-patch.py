#!/usr/bin/env python3
# p319 (HKGS319): booking from a group hold must work even when the package is Sold (all seats are held)
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGS319' in s:
    print('already patched'); sys.exit(2)
a = """        if ($pkg->get('status') !== 'Opened') {
            throw new BadRequest('Seats are not open for this package.');
        }

        /* HKSW198: the office can close a package to new agent reservations */
        if ($pkg->get('agentClosed') && $this->user->isPortal()) {"""
b = """        /* HKGS319: a booking from a group hold uses seats already held, so a Sold or agent-closed package does not stop it */
        $fromHold = trim((string) $e->get('tbaLineOf')) !== '';

        if (!$fromHold && $pkg->get('status') !== 'Opened') {
            throw new BadRequest($pkg->get('status') === 'Sold' ? 'This package is sold out. If you hold seats on it, open your hold and book from there.' : 'Seats are not open for this package.');
        }

        /* HKSW198: the office can close a package to new agent reservations */
        if (!$fromHold && $pkg->get('agentClosed') && $this->user->isPortal()) {"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
open(path, 'w', encoding='utf-8').write(s.replace(a, b))
print('patched')
