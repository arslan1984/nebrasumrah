import sys
p = sys.argv[1]
s = open(p).read()
reps = [("e(g.makkahHotel) + ' ' + e(g.makkahDistance) + '</div>", "e(g.makkahHotel) + (g.makkahDistance ? ' (' + e(g.makkahDistance) + ')' : '') + '</div>"), ("e(g.madinahHotel) + ' ' + e(g.madinahDistance) + '</div>", "e(g.madinahHotel) + (g.madinahDistance ? ' (' + e(g.madinahDistance) + ')' : '') + '</div>")]
done = 0
for a, b in reps:
    if b in s:
        done += 1; continue
    if s.count(a) != 1:
        print('STOP: receipt6.js is not as expected'); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w').write(s)
print('already patched' if done == len(reps) else 'patched')
