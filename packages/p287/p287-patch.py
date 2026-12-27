import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA287" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:70])
    s = s.replace(a, b)
sub("rooms.forEach(function (r) { st.rooms[r] = 0; });\n            if (!$('#hk-ovz')",
    "var pk = function (v) { v = $.trim(v || ''); return v && v !== '-' ? 'PKR ' + v : ''; }, adP = pk($b.find('b').first().text()), chP = '', rmN = String($b.attr('data-room') || '').toUpperCase(); /* HKTBA287: the child pop-up shows the prices like the Umrah package */\n            $m.find('.ps .ch').each(function () { var t = $(this).text(); if (/Child Without Bed/i.test(t)) { chP = pk(t.replace(/^[^:]*:/, '')); } });\n            rooms.forEach(function (r) { st.rooms[r] = 0; });\n            if (!$('#hk-ovz')")
sub("childWo: 0, infant: 0, rooms: {}, share: ''}; /* HKTBA285 */", "childWo: 0, kids: [], infant: 0, rooms: {}, share: ''}; /* HKTBA287: like the Umrah package, a pop-up asks for every child (bed or not) and for the sharing type */")
sub("row('CHILDREN WITH BED', '2 to 11 years, own bed, adult room price', stp('p', 'childWith', st.childWith)) + row('CHILDREN WITHOUT BED', '2 to 11 years, shares a bed, child price', stp('p', 'childWo', st.childWo))",
    "row('CHILDREN', '2 to 11 years' + (st.childWith + st.childWo ? ' \\u00b7 ' + st.childWith + ' with bed, ' + st.childWo + ' without bed' : ''), stp('p', 'child', st.childWith + st.childWo))")
a = s.find("(st.rooms.Sharing > 0 ? row('SHARING TYPE'")
b = s.find("box('Beds placed", a)
if a < 0 or b < a:
    sys.exit("sharing row not found")
s = s[:a] + s[b:]
sub("r === 'Sharing' ? 'seats, one person each' : size[r] + ' people in a room'", "r === 'Sharing' ? 'seats, one person each' + (st.share ? ' \\u00b7 ' + st.share.toUpperCase() + ' SHARING' : '') : size[r] + ' people in a room'")
old = """if (t === 'r') { st.rooms[k] = Math.max(0, st.rooms[k] + d); } else { st[k] = Math.max(0, st[k] + d); if (k === 'childWith' || k === 'adult') { /* rooms are placed again in step 2 */ rooms.forEach(function (r) { st.rooms[r] = 0; }); } }
                            paint();"""
new = """var reset = function () { rooms.forEach(function (r) { st.rooms[r] = 0; }); st.share = ''; };
                            if (t === 'r') {
                                if (k === 'Sharing' && d > 0 && !st.share) {
                                    X.modal('<h3>Please choose the sharing type</h3><div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="Gender">GENDER SHARING<small>Men with Men, Women with Women</small></button><button data-v="Family">FAMILY SHARING<small>Family with Family</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($s, closeS) {
                                        $s.find('[data-v]').on('click', function () { st.share = String($(this).data('v')); st.rooms.Sharing += 1; closeS(); paint(); });
                                        $s.find('[data-c]').on('click', function () { closeS(); });
                                    });
                                    return;
                                }
                                st.rooms[k] = Math.max(0, st.rooms[k] + d); if (k === 'Sharing' && st.rooms.Sharing === 0) { st.share = ''; }
                            } else if (k === 'child') {
                                if (d > 0) {
                                    X.modal('<h3>Child ' + (st.childWith + st.childWo + 1) + ': Please Choose</h3>' + (rmN ? '<p style="margin:0 0 6px;color:#6b6b6b;font-size:12px">Prices for the ' + rmN + ' room</p>' : '') + '<div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="With">CHILD WITH BED<small>' + (adP || 'adult room price') + '</small></button><button data-v="Without">CHILD WITHOUT BED<small>' + (chP || 'child price') + '</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($c2, closeK) {
                                        $c2.find('[data-v]').on('click', function () { var v = String($(this).data('v')); if (v === 'With') { st.childWith += 1; } else { st.childWo += 1; } st.kids.push(v); reset(); closeK(); paint(); });
                                        $c2.find('[data-c]').on('click', function () { closeK(); });
                                    });
                                    return;
                                }
                                var last = st.kids.pop(); if (last === 'With') { st.childWith = Math.max(0, st.childWith - 1); } else if (last === 'Without') { st.childWo = Math.max(0, st.childWo - 1); } reset();
                            } else { st[k] = Math.max(0, st[k] + d); if (k === 'adult') { reset(); } }
                            paint();"""
sub(old, new)
s += "\n/* HKTBA287 */\n"
open(f, 'w').write(s)
