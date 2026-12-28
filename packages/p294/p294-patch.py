import sys, json
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
def done(): open(p, 'w').write(s); print(kind + ": patched"); sys.exit(0)
if kind == 'ed':
    d = json.loads(s); f = d.setdefault('fields', {})
    if 'tbaNo' in f: sys.exit("already")
    f['tbaNo'] = {"type": "int", "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    open(p, 'w').write(json.dumps(d, indent=4)); print("ed: patched"); sys.exit(0)
if 'HKTBA294' in s: sys.exit("already")
if kind == 'php':
    sub("            $e->set('tbaRates', json_encode($min));\n", """            $e->set('tbaRates', json_encode($min));

            /* HKTBA294: the group number is 1, 2, 3 ... of the groups this agent holds; a line of a UR keeps the number of its UR */
            if ($par) {
                $e->set('tbaNo', $par->get('tbaNo'));
            } else {
                $mx = 0;

                foreach ($this->em->getRDBRepository('CPackageBooking')->select(['tbaNo'])->where(['agentId' => $e->get('agentId'), 'tba' => true])->find() as $og) {
                    $mx = max($mx, (int) $og->get('tbaNo'));
                }

                $e->set('tbaNo', $mx + 1);
            }
""")
    done()
if kind == 'reserve':
    sub("""(this.tba ? '<h4>Group</h4><div class="card"><label>Group Name / Reference</label>""", """(this.tba ? '<h4>Group</h4><div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">' + (function () { var ag = (self.agents || []).filter(function (a) { return a.id === self.agentId; })[0], bx = function (l, v, c) { return '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);border-bottom:3px solid #d9b25f;border-radius:10px;padding:8px 16px;color:#fff;min-width:150px"><small style="display:block;color:#f3d98b;font-size:11px;letter-spacing:.5px">' + l + '</small><b class="' + (c || '') + '" style="font-size:15px">' + v + '</b></div>'; }; return bx('AGENT', e(ag ? ag.name : '-')) + bx('GROUP NO.', (self._gn && self._gn[self.agentId]) || '...', 'hk-gno'); })() + '</div><label>Group Name / Reference</label>""")
    sub("var self = this, S = this.tbaSel;\n", "var self = this, S = this.tbaSel;\n") if False else None
    sub("        tbaSum: function () {", """        tbaNo: function () { /* HKTBA294: the next group number of this agent */
            var self = this, a = this.agentId; this._gn = this._gn || {}; if (!a || this._gn[a] !== undefined) { return; } this._gn[a] = 0;
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, orderBy: 'tbaNo', order: 'desc', select: 'tbaNo', where: [{type: 'isTrue', attribute: 'tba'}, {type: 'equals', attribute: 'agentId', value: a}]}).then(function (r) { var l = r.list || []; self._gn[a] = (l.length ? parseInt(l[0].tbaNo, 10) || 0 : 0) + 1; self.$el.find('.hk-gno').text(self._gn[a]); }, function () { self._gn[a] = 1; self.$el.find('.hk-gno').text(1); });
        },
        tbaSum: function () {""")
    sub("if (this.tba) { $r.find('.rv-s').html(", "if (this.tba) { setTimeout(function () { self.tbaNo(); }, 0); $r.find('.rv-s').html(")
    done()
if kind == 'tba1':
    sub("<tr><th>UR #</th><th>GROUP</th>", "<tr><th>UR #</th><th>GROUP NO.</th><th>AGENT</th><th>GROUP</th>")
    sub("'</td><td>' + e(b.tbaName || '') + '</td><td>' + e(b.packageName", "'</td><td>' + (b.tbaNo || '-') + '</td><td>' + e(b.agentName || '') + '</td><td>' + e(b.tbaName || '') + '</td><td>' + e(b.packageName")
    sub('<td colspan="7"', '<td colspan="9"')
    s += "\n/* HKTBA294 */\n"
    done()
if kind == 'confirm':
    sub("'TBA GROUP ' + e(b.tbaName || '') + ': add", "'TBA GROUP ' + (b.tbaNo ? 'NO. ' + e(b.tbaNo) + ' &middot; ' : '') + e(b.tbaName || '') + ' (' + e(b.agentName || '') + '): add")
    s += "\n/* HKTBA294 */\n"
    done()
