#!/usr/bin/env python3
# p334 (HKHO334): hold screen: "Change seats" opens the seats pop-up here, "Change flight" goes back to the flights list
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO334' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("""return '<div><button type="button" class="hkp-g" data-tl-chg="1">Change seats</button></div>'; /* HKHO333 */""",
    """return '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="hkp-g" data-tl-seats="1">Change seats</button><button type="button" class="hkp-g" data-tl-chg="1">Change flight</button></div>'; /* HKHO334 */""")
rep("""            $r.find('[data-tl-chg]').on('click',""", """            $r.find('[data-tl-seats]').on('click', function () { self.askSeats(); }); /* HKHO334 */
            $r.find('[data-tl-chg]').on('click',""")
rep("""        tbaSum: function () {""", """        /* HKHO334: the same pop-up as "How many seats to hold?" on the flights screen, opened here */
        askSeats: function () {
            var self = this, S = this.tbaSel || (this.tbaSel = {}), st = {adult: S.adult || 0, child: (S.childWith || 0) + (S.childWo || 0) + (S.child || 0), infant: S.infant || 0}, cap = parseInt(this.avail, 10) || 0;
            if (X.css) { X.css(); }
            var stp = function (key, v) { return '<button type="button" class="hkp-g" data-k="' + key + '" data-d="-1" style="min-width:34px">&minus;</button><b style="display:inline-block;min-width:34px;text-align:center;font-size:16px">' + v + '</b><button type="button" class="hkp-g" data-k="' + key + '" data-d="1" style="min-width:34px">+</button>'; };
            var row = function (t, sub, ctl) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid #e8dfc8"><div><b>' + t + '</b><small style="display:block;color:#6b6b6b">' + sub + '</small></div><div style="white-space:nowrap">' + ctl + '</div></div>'; };
            X.modal('<div data-tq></div>', function ($o, close) {
                var tot = function () { return st.adult + st.child + st.infant; };
                var paint = function () {
                    $o.find('[data-tq]').html('<h3>How many seats to hold?</h3><p style="margin:0 0 8px">Seats only. Rooms and beds are chosen later, when the passports are in.</p>' +
                        row('ADULTS', '12 years and above', stp('adult', st.adult)) + row('CHILDREN', '2 to 11 years', stp('child', st.child)) + row('INFANTS', 'under 2 years, no bed', stp('infant', st.infant)) +
                        '<div style="margin:10px 0;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:700;color:#7a5200">Seats to hold: ' + tot() + (tot() > 0 && st.adult < 1 ? '<br><span style="color:#b00020">At least one adult is needed.</span>' : '') + '</div>' +
                        '<div class="hkp-act"><button class="hkp-g" data-c>Cancel</button><button class="hkp-b" data-go' + (tot() > 0 && st.adult >= 1 && (!cap || tot() <= cap) ? '' : ' disabled') + '>Update seats</button></div>');
                    $o.find('[data-k]').on('click', function () {
                        var k = $(this).data('k'), d = parseInt($(this).data('d'), 10);
                        if (d > 0 && cap && tot() >= cap) { X.info('Seats', 'Only ' + cap + ' seats are available in this package.'); return; }
                        st[k] = Math.max(0, st[k] + d); paint();
                    });
                    $o.find('[data-c]').on('click', function () { close(); });
                    $o.find('[data-go]').on('click', function () { S.adult = st.adult; S.child = st.child; S.childWith = 0; S.childWo = 0; S.infant = st.infant; close(); self.tbaMk(); self.draw(); });
                };
                paint();
            });
        },
        tbaSum: function () {""")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO334 */\n')
print('patched')
