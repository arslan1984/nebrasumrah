import sys
kind,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d: %s"%(s.count(a),a[:70]))
    s=s.replace(a,b)
if kind=='reserve':
    sub("this.n = {Adult: {M: 0, F: 0}, Child: {M: 0, F: 0}, Infant: {M: 0, F: 0}}; this.room = 'Quad';","this.kids = []; /* HKKID267 */ this.n = {Adult: {M: 0, F: 0}, Child: {M: 0, F: 0}, Infant: {M: 0, F: 0}}; this.room = 'Quad';")
    sub("a.push({type: t, room: self.room, sex: '', sharing: self.room === 'Sharing' ? self.share : ''});","a.push({type: t, room: self.room, sex: '', sharing: self.room === 'Sharing' ? self.share : '', childBed: t === 'Child' ? (self.kids[a.filter(function (z) { return z.type === 'Child'; }).length] || '') : ''});")
    sub("base: function (x) { return (this.pr[x.type] || {})[x.room] || 0; },","base: function (x) { var t = x.type === 'Child' && x.childBed === 'With' && ((this.pr.Adult || {})[x.room] > 0) ? 'Adult' : x.type; return (this.pr[t] || {})[x.room] || 0; }, /* HKKID267: a child with a bed pays the adult price */")
    sub("self.n[t][g] = Math.max(0, self.n[t][g] + d); self.mk(); self.draw(); });","if (t === 'Child' && d > 0) { self.askKid(g); return; } if (t === 'Child' && d < 0) { self.kids.pop(); } self.n[t][g] = Math.max(0, self.n[t][g] + d); self.mk(); self.draw(); });")
    sub("'</b><small>' + k[2] + '</small></div>'","'</b><small>' + k[2] + (k[0] === 'Child' ? self.kidTxt() : '') + '</small></div>'")
    sub("        askShare: function () {","""        kidTxt: function () { var w = this.kids.filter(function (z) { return z === 'With'; }).length, o = this.kids.length - w; return (w ? ' \\u00b7 ' + w + ' With Bed' : '') + (o ? ' \\u00b7 ' + o + ' Without Bed' : ''); },

        askKid: function (g) { /* HKKID267: every child added is asked: with a bed (adult price) or without a bed (the package child price) */
            var self = this, nf = function (v) { return 'PKR ' + Math.round(v).toLocaleString('en-US'); }, ad = (this.pr.Adult || {})[this.room] || 0, ch = (this.pr.Child || {})[this.room] || 0, k = this.n.Child[g] + 1;
            X.modal('<h3>Child ' + k + ': Please Choose</h3><div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="With">CHILD WITH BED<small>Pays the adult price' + (ad ? ' \\u00b7 ' + nf(ad) : '') + '</small></button><button data-v="Without">CHILD WITHOUT BED<small>Pays the child price' + (ch ? ' \\u00b7 ' + nf(ch) : '') + '</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($o, close) {
                $o.find('[data-v]').on('click', function () { self.kids.push(String($(this).data('v'))); self.n.Child[g] += 1; close(); self.mk(); self.draw(); });
                $o.find('[data-c]').on('click', function () { close(); });
            });
        },

        askShare: function () {""")
    sub("return {type: p.type, room: p.room, sex: p.sex, sharing: p.sharing || ''};","return {type: p.type, room: p.room, sex: p.sex, sharing: p.sharing || '', childBed: p.childBed || ''};")
elif kind=='confirm':
    sub("base: function (x) { return (this.pr[x.type] || {})[x.room] || 0; },","base: function (x) { var t = x.type === 'Child' && x.childBed === 'With' && ((this.pr.Adult || {})[x.room] > 0) ? 'Adult' : x.type; return (this.pr[t] || {})[x.room] || 0; }, /* HKKID267 */")
    sub("['givenName', 'surname', 'passport', 'sex', 'ownTicket', 'ownVisa', 'sharing'].forEach","['givenName', 'surname', 'passport', 'sex', 'ownTicket', 'ownVisa', 'sharing', 'childBed'].forEach")
    sub("sharing: p.sharing || '' /* HKSHARE238 */, dob: p.dob,","sharing: p.sharing || '' /* HKSHARE238 */, childBed: p.childBed || '' /* HKKID267 */, dob: p.dob,")
else:
    sub("""            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $pax[$i]['sharing'] = $p['sharing'];
            }
""","""            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $pax[$i]['sharing'] = $p['sharing'];
            }

            /* HKKID267: a child is reserved with a bed (adult price) or without a bed (child price) */
            if ($t === 'Child' && in_array($p['childBed'] ?? '', ['With', 'Without'], true)) {
                $pax[$i]['childBed'] = $p['childBed'];
            }
""")
    sub("$keep = ['type', 'room', 'givenName', 'surname', 'name', 'passport', 'passportExpiry', 'dob', 'sex', 'scan', 'ownTicket', 'ownVisa'];","$keep = ['type', 'room', 'givenName', 'surname', 'name', 'passport', 'passportExpiry', 'dob', 'sex', 'scan', 'ownTicket', 'ownVisa', 'childBed'];")
    sub("""                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 fixed by the reservation */
            }
""","""                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 fixed by the reservation */
            }

            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 */
            }
""")
    sub("""                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 */
            }
""","""                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 */
            }

            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 fixed by the reservation: the client cannot change it */
            }
""")
    sub("            $pax[$i]['bed'] = $t === 'Infant' ? 'No' : 'Yes';\n","""            $kidWith = $t === 'Child' && ($p['childBed'] ?? '') === 'With'; /* HKKID267 */
            $pax[$i]['bed'] = ($t === 'Infant' || ($t === 'Child' && ($p['childBed'] ?? '') === 'Without')) ? 'No' : 'Yes';

            if ($t !== 'Child') {
                unset($pax[$i]['childBed']);
            }
""")
    sub("$price = $min[($t === 'Child' ? 'child' : 'adult') . $room] ?? ($min['adult' . $room] ?? 0.0);","$price = $min[($t === 'Child' && !$kidWith ? 'child' : 'adult') . $room] ?? ($min['adult' . $room] ?? 0.0);")
    sub("$pre = $t === 'Child' ? 'child' : 'adult';","$pre = ($t === 'Child' && !$kidWith) ? 'child' : 'adult';")
open(p,'w').write(s)
