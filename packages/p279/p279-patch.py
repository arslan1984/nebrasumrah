import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA279" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:60])
    s = s.replace(a, b)

if kind == 'live':
    sub("if (window.HKTBAON) { try { self.tbaSnap($m, $(this)); } catch (x) {} }",
        "if (window.HKTBAON) { self.tbaAsk($m, $(this), closeM); return; } /* HKTBA279: the agent is asked how many seats of each room and passenger type first */")
    sub("tbaSnap: function ($m, $b) {", "tbaSnap: function ($m, $b, L) {")
    sub("$p.css({outline: '4px solid #b8862d'",
        "$tr.find('.bk').filter(function () { return (L.rooms[$(this).attr('data-room')] || 0) > 0; }).css({outline: '4px solid #b8862d'")
    sub("return $(this).text().trim().toUpperCase() === rm.toUpperCase();",
        "var tx = $(this).text().trim(); return (L.rooms[tx.charAt(0).toUpperCase() + tx.slice(1).toLowerCase()] || 0) > 0;")
    sub("(rm ? ' \\u00b7 ' + rm.toUpperCase() : '')", "' \\u00b7 ' + L.txt")
    ask = r"""        /* HKTBA279: pop-up asked when a price is picked: how many seats of each room type and each passenger type */
        tbaAsk: function ($m, $b, closeM) {
            var self = this, id = String($b.data('b')), size = {Sharing: 1, Quad: 4, Triple: 3, Double: 2}, found = [];
            $b.closest('tr').find('.bk').each(function () { var r = $(this).attr('data-room'); if (size[r] && found.indexOf(r) < 0) { found.push(r); } });
            var rooms = ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (r) { return found.indexOf(r) > -1; }), st = {rooms: {}, child: 0, infant: 0}, first = $b.attr('data-room');
            rooms.forEach(function (r) { st.rooms[r] = 0; }); if (size[first]) { st.rooms[first] = 1; }
            require(['custom:hk-pax3'], function (X) {
                var beds = function () { return rooms.reduce(function (a, r) { return a + st.rooms[r] * size[r]; }, 0); };
                var stp = function (k, key, v) { return '<button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="-1" style="min-width:34px">&minus;</button><b style="display:inline-block;min-width:34px;text-align:center;font-size:16px">' + v + '</b><button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="1" style="min-width:34px">+</button>'; };
                var row = function (t, sub, ctl) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid #e8dfc8"><div><b>' + t + '</b><small style="display:block;color:#6b6b6b">' + sub + '</small></div><div style="white-space:nowrap">' + ctl + '</div></div>'; };
                X.modal('<div data-tq></div>', function ($o, close) {
                    var paint = function () {
                        var b = beds(), ad = b - st.child, ok = b > 0 && ad >= 1;
                        $o.find('[data-tq]').html('<h3>Hold seats for this group</h3><p style="margin:0 0 8px">How many of each room type, and how many children and infants?</p>' +
                            '<div style="font-weight:700;color:#0b2a5b;margin:8px 0 2px">ROOMS</div>' + rooms.map(function (r) { return row(r === 'Sharing' ? 'SHARING' : r.toUpperCase(), r === 'Sharing' ? 'seats, one person each' : size[r] + ' people in a room', stp('r', r, st.rooms[r])); }).join('') +
                            '<div style="font-weight:700;color:#0b2a5b;margin:12px 0 2px">PASSENGERS</div>' +
                            row('ADULTS', '12 years and above (the rest of the beds)', '<b style="display:inline-block;min-width:34px;text-align:center;font-size:16px">' + Math.max(ad, 0) + '</b>') +
                            row('CHILDREN', '2 to 11 years, on a bed', stp('c', 'child', st.child)) + row('INFANTS', 'under 2 years, no bed', stp('c', 'infant', st.infant)) +
                            '<div style="margin:10px 0;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:700;color:#7a5200">Seats held: ' + (b + st.infant) + ' &nbsp;(beds ' + b + ' + infants ' + st.infant + ')' + (b > 0 && ad < 1 ? '<br><span style="color:#b00020">At least one adult is needed.</span>' : '') + '</div>' +
                            '<div class="hkp-act"><button class="hkp-g" data-c>Cancel</button><button class="hkp-b" data-go' + (ok ? '' : ' disabled') + '>Continue</button></div>');
                        $o.find('[data-s]').on('click', function () {
                            var k = $(this).data('k'), d = parseInt($(this).data('d'), 10), t = $(this).data('s');
                            if (t === 'r') { st.rooms[k] = Math.max(0, st.rooms[k] + d); if (st.child > beds()) { st.child = beds(); } } else { st[k] = Math.max(0, st[k] + d); if (k === 'child' && st.child > beds()) { st.child = beds(); } }
                            paint();
                        });
                        $o.find('[data-c]').on('click', function () { close(); });
                        $o.find('[data-go]').on('click', function () {
                            var parts = rooms.filter(function (r) { return st.rooms[r] > 0; }).map(function (r) { return st.rooms[r] + ' ' + r.toUpperCase(); }), L = {rooms: {}};
                            rooms.forEach(function (r) { if (st.rooms[r] > 0) { L.rooms[r] = st.rooms[r]; } });
                            if (st.child) { parts.push(st.child + (st.child > 1 ? ' CHILDREN' : ' CHILD')); } if (st.infant) { parts.push(st.infant + (st.infant > 1 ? ' INFANTS' : ' INFANT')); }
                            L.txt = parts.join(' + ');
                            window.HKTBALINES = {pkg: id, rooms: L.rooms, child: st.child, infant: st.infant, t: Date.now()};
                            var fr = Object.keys(L.rooms)[0]; window.HKROOM = {id: id, room: fr, t: Date.now()};
                            try { self.tbaSnap($m, $b, L); } catch (x) {}
                            window.location.hash = '#CPackageBooking/book/id=' + id + '&tba=1'; close(); closeM();
                        });
                    };
                    paint();
                });
            });
        },

"""
    sub("        details: function (key) {", ask + "        details: function (key) {")
    s += "\n/* HKTBA279 */\n"
else:
    a = s.find("        /* HKTBA277: a TBA group can hold")
    b = s.find("\n        tbaProof: function () {")
    if a < 0 or b < a:
        sys.exit("block not found")
    blk = r"""        /* HKTBA279: the seats come from the pop-up the agent answered on the package screen (rooms, children, infants) */
        tbaSize: {Sharing: 1, Double: 2, Triple: 3, Quad: 4},
        tbaMk: function () {
            var self = this, S = this.tbaSel;
            if (!S) { var w = window.HKTBALINES; if (w && String(w.pkg) === String(this.gid) && Date.now() - w.t < 3600000) { S = this.tbaSel = w; } }
            if (!S) { S = this.tbaSel = {rooms: {Quad: 1}, child: 0, infant: 0}; setTimeout(function () { window.HKTBAMODE = Date.now(); window.location.hash = '#CPackage/live'; }, 0); }
            var beds = [], pax = [], i;
            ['Sharing', 'Quad', 'Triple', 'Double'].forEach(function (r) { for (i = 0; i < (S.rooms[r] || 0) * self.tbaSize[r]; i++) { beds.push(r); } });
            var ch = Math.min(S.child || 0, beds.length);
            beds.forEach(function (r, ix) { pax.push({type: ix >= beds.length - ch ? 'Child' : 'Adult', room: r, sex: '', sharing: '', childBed: ''}); });
            for (i = 0; i < (S.infant || 0); i++) { pax.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }
            this.pax = pax; this.room = beds[0] || this.room;
        },
        tbaSum: function () {
            var S = this.tbaSel || {rooms: {}}, p = ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (r) { return (S.rooms[r] || 0) > 0; }).map(function (r) { return S.rooms[r] + ' ' + r.toUpperCase(); });
            if (S.child) { p.push(S.child + ' CHILD'); } if (S.infant) { p.push(S.infant + ' INFANT'); }
            return p.join(' + ');
        },
        tbaRows: function () {
            var self = this, pk = function (v) { return 'PKR ' + Math.round(v).toLocaleString('en-US'); }, S = this.tbaSel || {rooms: {}};
            var cnt = function (t) { return self.pax.filter(function (x) { return x.type === t; }).length; };
            var line = function (t, sub, pr) { return '<div class="rv-r" style="grid-template-columns:1fr auto"><div><b>' + t + '</b><small>' + sub + '</small></div><div class="rv-p">' + pr + '</div></div>'; };
            var h = '<div class="rv-g">' + ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (r) { return (S.rooms[r] || 0) > 0; }).map(function (r) {
                var n = S.rooms[r], pr = (self.pr.Adult || {})[r] || 0;
                return line(n + ' ' + r.toUpperCase() + (r === 'Sharing' ? ' SEAT' : ' ROOM') + (n > 1 ? 'S' : ''), (n * self.tbaSize[r]) + ' seats', pr ? pk(pr) + ' each' : '<em>no price</em>');
            }).join('') + line(cnt('Adult') + ' ADULTS &middot; ' + cnt('Child') + ' CHILDREN &middot; ' + cnt('Infant') + ' INFANTS', 'passengers are added later, with passports', '') + '</div>' +
                '<div style="margin-top:10px"><button type="button" class="hkp-g" data-tl-chg="1">Change seats</button></div>' +
                '<div class="rv-note"><i class="fas fa-info-circle"></i> One group, one package: every room is on the same flight and hotel. For a different flight or hotel make a separate TBA group. Add each passenger later, room by room.</div>';
            return h;
        },
"""
    s = s[:a] + blk + s[b:]
    sub("else if ({Double: 2, Triple: 3, Quad: 4}[this.room] && (function", "else if ({Double: 2, Triple: 3, Quad: 4}[this.room] && (function") if False else None
    sub("if (this.room === 'Sharing' && !this.share) { this.askShare(); return; }", "if (!this.tba && this.room === 'Sharing' && !this.share) { this.askShare(); return; }")
    sub("$r.find('[data-tl-room]').on('change'", "$r.find('[data-tl-chg]').on('click', function () { window.HKTBAMODE = Date.now(); window.location.hash = '#CPackage/live'; });\n            $r.find('[data-tl-room]').on('change'")
    s += "\n/* HKTBA279 */\n"
open(f, 'w').write(s)
