import sys
p=sys.argv[1]; s=open(p).read()
if 'HKHOTELMAN217' in s: print('php: already'); sys.exit(0)
a="""            $h = $this->holdLines($e);
            $bad = array_filter($h, fn($l) => ($l['state'] ?? '') !== 'Held');

            if (!$h || $bad) {
                $m[] = 'Every hotel must be held in the Kurki';
            }"""
b="""            $h = $this->holdLines($e);
            $man = $dd['hotel']['manual'] ?? []; /* HKHOTELMAN217 */
            $bad = array_filter($h, fn($l, $k) => !(($l['state'] ?? '') === 'Held' || (($l['state'] ?? '') === 'Book by hand' && !empty($man[$k]))), ARRAY_FILTER_USE_BOTH);

            if (!$h || $bad) {
                $m[] = 'Every hotel must be held in the Kurki, or marked as booked by hand';
            }"""
c="        } elseif ($i === 4 && $act === 'pnr') {"
d="""        } elseif ($i === 3 && $act === 'manual' && $k >= 0) {
            $dd['hotel']['manual'][$k] = !empty($d->on);
            $log = 'Hotel ' . ($k + 1) . ': ' . (!empty($d->on) ? 'booked by hand' : 'not booked by hand');
"""
for x in (a,c):
    if s.count(x)!=1: print('STOP anchor',s.count(x)); sys.exit(1)
s=s.replace(a,b).replace(c,d+c)
open(p,'w').write(s); print('php: patched')
