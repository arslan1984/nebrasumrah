import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA285" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:70])
    s = s.replace(a, b)
if kind == 'live':
    sub("st = {step: 1, adult: 0, child: 0, infant: 0, rooms: {}};", "st = {step: 1, adult: 0, childWith: 0, childWo: 0, infant: 0, rooms: {}, share: ''}; /* HKTBA285 */")
    sub("var need = function () { return st.adult + st.child; };", "var need = function () { return st.adult + st.childWith; };")
    sub("row('CHILDREN', '2 to 11 years, on a bed', stp('p', 'child', st.child))",
        "row('CHILDREN WITH BED', '2 to 11 years, own bed, adult room price', stp('p', 'childWith', st.childWith)) + row('CHILDREN WITHOUT BED', '2 to 11 years, shares a bed, child price', stp('p', 'childWo', st.childWo))")
    sub("beds needed: ", "beds needed: ") if False else None
    sub("st.child + ' child(ren), '", "(st.childWith + st.childWo) + ' child(ren), '")
    sub("box('Beds placed ' + p + ' of ' + n",
        "(st.rooms.Sharing > 0 ? row('SHARING TYPE', 'for the sharing seats', ['Gender', 'Family'].map(function (v) { return '<button type=\"button\" class=\"' + (st.share === v ? 'hkp-b' : 'hkp-g') + '\" data-sh=\"' + v + '\" style=\"margin-left:6px\">' + v.toUpperCase() + '</button>'; }).join('')) : '') +\n                                box('Beds placed ' + p + ' of ' + n")
    sub("(p === n && n > 0 ? '' : ' disabled')", "(p === n && n > 0 && (!(st.rooms.Sharing > 0) || st.share) ? '' : ' disabled')")
    sub("if (k === 'child' || k === 'adult')", "if (k === 'childWith' || k === 'adult')")
    sub("$o.find('[data-next]').on('click'", "$o.find('[data-sh]').on('click', function () { st.share = String($(this).data('sh')); paint(); });\n                        $o.find('[data-next]').on('click'")
    sub("if (st.child) { parts.push(st.child + (st.child > 1 ? ' CHILDREN' : ' CHILD')); }",
        "if (st.childWith) { parts.push(st.childWith + ' CHILD WITH BED'); } if (st.childWo) { parts.push(st.childWo + ' CHILD WITHOUT BED'); }")
    sub("rp.push(st.rooms[r] + ' ' + r.toUpperCase());", "rp.push(st.rooms[r] + ' ' + r.toUpperCase() + (r === 'Sharing' && st.share ? ' (' + st.share.toUpperCase() + ')' : ''));")
    sub("adult: st.adult, child: st.child, infant: st.infant, t: Date.now()};", "adult: st.adult, childWith: st.childWith, childWo: st.childWo, infant: st.infant, share: st.share, t: Date.now()};")
else:
    sub("var ch = Math.min(S.child || 0, beds.length);\n            beds.forEach(function (r, ix) { pax.push({type: ix >= beds.length - ch ? 'Child' : 'Adult', room: r, sex: '', sharing: '', childBed: ''}); });\n            for (i = 0; i < (S.infant || 0); i++) { pax.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }",
        "var ch = Math.min(S.childWith || S.child || 0, beds.length); /* HKTBA285: children with a bed sit in a room (adult price); children without a bed and infants take a seat but no bed */\n            beds.forEach(function (r, ix) { var kid = ix >= beds.length - ch; pax.push({type: kid ? 'Child' : 'Adult', room: r, sex: '', sharing: r === 'Sharing' ? (S.share || '') : '', childBed: kid ? 'With' : ''}); });\n            for (i = 0; i < (S.childWo || 0); i++) { pax.push({type: 'Child', room: 'Sharing', sex: '', sharing: '', childBed: 'Without'}); }\n            for (i = 0; i < (S.infant || 0); i++) { pax.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }")
    sub("if (S.child) { p.push(S.child + ' CHILD'); }", "if (S.childWith || S.child) { p.push((S.childWith || S.child) + ' CHILD WITH BED'); } if (S.childWo) { p.push(S.childWo + ' CHILD WITHOUT BED'); }")
s += "\n/* HKTBA285 */\n"
open(f, 'w').write(s)
