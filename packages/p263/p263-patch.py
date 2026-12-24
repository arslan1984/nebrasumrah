import sys
kind,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d: %s"%(s.count(a),a[:50]))
    s=s.replace(a,b)
if kind=='php':
    sub("'hold' => $this->holdLines($e)];\n    }\n\n    /** HKHOLD190","'hold' => $this->holdLines($e), 'manual' => ($this->deptData($e)['hotel']['manual'] ?? [])]; /* HKMAN263 */\n    }\n\n    /** HKHOLD190")
else:
    sub("            L.forEach(function (l) {\n                var ok = l.state === 'Held';\n                h += '<div class=\"hl\"><span class=\"hs ' + (ok ? 'y' : 'n') + '\">' + (ok ? 'Held' : e(l.state)) + '</span> <b>' + e(l.hotel) + '</b> · ' + me.day(l.in) + ' to ' + me.day(l.out) + (ok ? ' · rooms ' + e(l.roomNos) + ' · confirmation after UV' : (l.state === 'No space' ? ' · the hotel has no free rooms for these dates' : '')) + '</div>';",
        "            var man = rs.manual || {}; /* HKMAN263 */\n            L.forEach(function (l, k) {\n                var by = l.state === 'Book by hand', okm = by && man[k], ok = l.state === 'Held' || okm;\n                h += '<div class=\"hl\"><span class=\"hs ' + (ok ? 'y' : 'n') + '\">' + (l.state === 'Held' ? 'Held' : okm ? 'Booked by hand' : e(l.state)) + '</span> <b>' + e(l.hotel) + '</b> · ' + me.day(l.in) + ' to ' + me.day(l.out) + (l.state === 'Held' ? ' · rooms ' + e(l.roomNos) + ' · confirmation after UV' : (l.state === 'No space' ? ' · the hotel has no free rooms for these dates' : '')) + (by && rs.mine.indexOf(3) >= 0 ? ' <a class=\"rechk\" data-mh=\"' + k + '\" data-on=\"' + (okm ? 0 : 1) + '\" style=\"margin-left:8px;cursor:pointer;font-weight:700;text-decoration:underline\">' + (okm ? 'Undo' : 'Mark booked by hand') + '</a>' : '') + '</div>';")
    sub("            $r.find('[data-hold]').on('click', function () { me.post('hold', {id: me.bid}, 'Space checked again.'); });",
        "            $r.find('[data-hold]').on('click', function () { me.post('hold', {id: me.bid}, 'Space checked again.'); });\n            $r.find('[data-mh]').on('click', function () { var on = +$(this).attr('data-on') === 1; me.post('deptSave', {id: me.bid, line: 3, act: 'manual', i: +$(this).attr('data-mh'), on: on}, on ? 'Marked as booked by hand.' : 'Mark removed.'); });")
open(p,'w').write(s)
