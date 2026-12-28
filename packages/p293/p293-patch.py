import sys
p = sys.argv[1]; s = open(p).read()
if 'HKTBA293' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
sub("var need = function () { return st.adult + st.childWith; };", """var cap = 0; /* HKTBA293: no more people than the seats of this package */
                (self.cards || []).forEach(function (g) { (g.opts || []).forEach(function (o) { if (String(o.id) === id) { cap = parseInt(o.seats, 10) || 0; } }); });
                var tot = function () { return st.adult + st.childWith + st.childWo + st.infant; };
                var need = function () { return st.adult + st.childWith; };""")
sub("var k = $(this).data('k'), d = parseInt($(this).data('d'), 10), t = $(this).data('s');", """var k = $(this).data('k'), d = parseInt($(this).data('d'), 10), t = $(this).data('s');
                            if (t === 'p' && d > 0 && cap && tot() >= cap) { X.info('Seats', 'Only ' + cap + ' seats are available in this package. You cannot book more than ' + cap + '.'); return; }""")
sub("<button class=\"hkp-b\" data-next' + (n > 0 && st.adult >= 1 ? '' : ' disabled') + '>Next", "<button class=\"hkp-b\" data-next' + (n > 0 && st.adult >= 1 && (!cap || tot() <= cap) ? '' : ' disabled') + '>Next")
open(p, 'w').write(s); print("live: patched")
