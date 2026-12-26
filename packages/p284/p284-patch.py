import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA284" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:60])
    s = s.replace(a, b)
if kind == 'live':
    a = s.find("        /* HKTBA279: pop-up asked")
    b = s.find("        details: function (key) {")
    if a < 0 or b < a:
        sys.exit("block not found")
    blk = r"""        /* HKTBA284: pop-up asked when a price is picked: step 1 who is travelling (adults, children, infants), step 2 the rooms for those beds */
        tbaAsk: function ($m, $b, closeM) {
            var self = this, id = String($b.data('b')), size = {Sharing: 1, Quad: 4, Triple: 3, Double: 2}, found = [];
            $b.closest('tr').find('.bk').each(function () { var r = $(this).attr('data-room'); if (size[r] && found.indexOf(r) < 0) { found.push(r); } });
            var rooms = ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (r) { return found.indexOf(r) > -1; }), st = {step: 1, adult: 0, child: 0, infant: 0, rooms: {}};
            rooms.forEach(function (r) { st.rooms[r] = 0; });
            if (!$('#hk-ovz').length) { $('head').append('<style id="hk-ovz">.hkp-ov{z-index:20100!important}</style>'); }
            require(['custom:hk-pax3'], function (X) {
                X.css();
                var need = function () { return st.adult + st.child; };
                var placed = function () { return rooms.reduce(function (a, r) { return a + st.rooms[r] * size[r]; }, 0); };
                var stp = function (k, key, v) { return '<button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="-1" style="min-width:34px">&minus;</button><b style="display:inline-block;min-width:34px;text-align:center;font-size:16px">' + v + '</b><button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="1" style="min-width:34px">+</button>'; };
                var row = function (t, sub, ctl) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid #e8dfc8"><div><b>' + t + '</b><small style="display:block;color:#6b6b6b">' + sub + '</small></div><div style="white-space:nowrap">' + ctl + '</div></div>'; };
                var box = function (t) { return '<div style="margin:10px 0;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:700;color:#7a5200">' + t + '</div>'; };
                X.modal('<div data-tq></div>', function ($o, close) {
                    var paint = function () {
                        var n = need(), p = placed(), h;
                        if (st.step === 1) {
                            h = '<h3>Who is travelling?</h3><p style="margin:0 0 8px">Step 1 of 2. How many adults, children and infants?</p>' +
                                row('ADULTS', '12 years and above', stp('p', 'adult', st.adult)) + row('CHILDREN', '2 to 11 years, on a bed', stp('p', 'child', st.child)) + row('INFANTS', 'under 2 years, no bed', stp('p', 'infant', st.infant)) +
                                box('Beds needed: ' + n + ' &nbsp;(infants take no bed)' + (n > 0 && st.adult < 1 ? '<br><span style="color:#b00020">At least one adult is needed.</span>' : '')) +
                                '<div class="hkp-act"><button class="hkp-g" data-c>Cancel</button><button class="hkp-b" data-next' + (n > 0 && st.adult >= 1 ? '' : ' disabled') + '>Next</button></div>';
                        } else {
                            h = '<h3>Place the ' + n + ' beds in rooms</h3><p style="margin:0 0 8px">Step 2 of 2. ' + st.adult + ' adult(s), ' + st.child + ' child(ren), ' + st.infant + ' infant(s).</p>' +
                                rooms.map(function (r) { return row(r === 'Sharing' ? 'SHARING' : r.toUpperCase(), r === 'Sharing' ? 'seats, one person each' : size[r] + ' people in a room', stp('r', r, st.rooms[r])); }).join('') +
                                box('Beds placed ' + p + ' of ' + n + (p > n ? '<br><span style="color:#b00020">Too many beds: remove a room.</span>' : '') + ' &nbsp;&middot;&nbsp; Seats held: ' + (n + st.infant)) +
                                '<div class="hkp-act"><button class="hkp-g" data-back>Back</button><button class="hkp-b" data-go' + (p === n && n > 0 ? '' : ' disabled') + '>Continue</button></div>';
                        }
                        $o.find('[data-tq]').html(h);
                        $o.find('[data-s]').on('click', function () {
                            var k = $(this).data('k'), d = parseInt($(this).data('d'), 10), t = $(this).data('s');
                            if (t === 'r') { st.rooms[k] = Math.max(0, st.rooms[k] + d); } else { st[k] = Math.max(0, st[k] + d); if (k === 'child' || k === 'adult') { /* rooms are placed again in step 2 */ rooms.forEach(function (r) { st.rooms[r] = 0; }); } }
                            paint();
                        });
                        $o.find('[data-c]').on('click', function () { close(); });
                        $o.find('[data-next]').on('click', function () { st.step = 2; paint(); });
                        $o.find('[data-back]').on('click', function () { st.step = 1; paint(); });
                        $o.find('[data-go]').on('click', function () {
                            var L = {rooms: {}}, parts = [];
                            if (st.adult) { parts.push(st.adult + (st.adult > 1 ? ' ADULTS' : ' ADULT')); } if (st.child) { parts.push(st.child + (st.child > 1 ? ' CHILDREN' : ' CHILD')); } if (st.infant) { parts.push(st.infant + (st.infant > 1 ? ' INFANTS' : ' INFANT')); }
                            var rp = []; rooms.forEach(function (r) { if (st.rooms[r] > 0) { L.rooms[r] = st.rooms[r]; rp.push(st.rooms[r] + ' ' + r.toUpperCase()); } });
                            L.txt = parts.join(' + ') + ' \u00b7 ' + rp.join(' + ');
                            window.HKTBALINES = {pkg: id, rooms: L.rooms, adult: st.adult, child: st.child, infant: st.infant, t: Date.now()};
                            window.HKROOM = {id: id, room: Object.keys(L.rooms)[0], t: Date.now()};
                            try { self.tbaSnap($m, $b, L); } catch (x) {}
                            window.location.hash = '#CPackageBooking/book/id=' + id + '&tba=1'; close(); closeM();
                        });
                    };
                    paint();
                });
            });
        },

"""
    s = s[:a] + blk + s[b:]
    s += "\n/* HKTBA284 */\n"
else:
    sub("line(self.pax.length + ' SEATS HELD', 'adults, children and infants are chosen on the UR, when you add the passengers with their passports', '')",
        "line(cnt('Adult') + ' ADULTS &middot; ' + cnt('Child') + ' CHILDREN &middot; ' + cnt('Infant') + ' INFANTS', 'passengers are added later, with passports', '')")
    sub("window.location.hash = (self.tba ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + b.id;",
        """var go = (self.tba ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + b.id;
                if (!self.tba) { window.location.hash = go; return; }
                X.modal('<h3>Seats held</h3><p>UR# <b>' + b.name + '</b> is on hold with the package PDF attached. What next?</p><div class="hkp-act"><button class="hkp-g" data-more>Hold more seats<small style="display:block;font-weight:400">another hotel or package</small></button><button class="hkp-b" data-add>Add passengers</button></div>', function ($o, close) {
                    $o.find('[data-more]').on('click', function () { close(); window.HKTBAMODE = Date.now(); window.location.hash = '#CPackage/live'; });
                    $o.find('[data-add]').on('click', function () { close(); window.location.hash = go; });
                }); /* HKTBA284 */""")
    s += "\n/* HKTBA284 */\n"
open(f, 'w').write(s)
