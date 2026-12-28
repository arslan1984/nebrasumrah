#!/usr/bin/env python3
# p315 (HKGS315): Group Reservation holds seats only; passengers are booked from the hold at the held rates.
# usage: p315-patch.py <live|reserve|confirm|prep> <file>   (patches the file in place; STOPs when an anchor is not found exactly once)
import sys, re

kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKGS315' in s:
    print('already patched'); sys.exit(2)

def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        print('ANCHOR %s found %d times' % (label, n)); sys.exit(1)
    s = s.replace(old, new)

def between(a, b, new, label):
    global s
    if s.count(a) != 1 or s.count(b) != 1:
        print('BETWEEN %s anchors %d/%d' % (label, s.count(a), s.count(b))); sys.exit(1)
    i = s.index(a); j = s.index(b)
    if j < i:
        print('BETWEEN %s order' % label); sys.exit(1)
    s = s[:i] + new + s[j:]

if kind == 'live':
    rep("<h3>Who is travelling?</h3><p style=\"margin:0 0 8px\">Step 1 of 2. How many adults, children and infants?</p>",
        "<h3>How many seats to hold?</h3><p style=\"margin:0 0 8px\">Seats only. Rooms and beds are chosen later, when the passports are in.</p>", 'h3')
    rep("box('Beds needed: ' + n + ' &nbsp;(infants take no bed)' + (n > 0 && st.adult < 1 ? '<br><span style=\"color:#b00020\">At least one adult is needed.</span>' : '')) +",
        "box('Seats to hold: ' + tot() + (tot() > 0 && st.adult < 1 ? '<br><span style=\"color:#b00020\">At least one adult is needed.</span>' : '')) + /* HKGS315 */", 'box')
    rep("<button class=\"hkp-b\" data-next' + (n > 0 && st.adult >= 1 && (!cap || tot() <= cap) ? '' : ' disabled') + '>Next</button>",
        "<button class=\"hkp-b\" data-go' + (tot() > 0 && st.adult >= 1 && (!cap || tot() <= cap) ? '' : ' disabled') + '>Hold seats</button>", 'btn')
    rep("} else if (k === 'child') {", "} else if (k === 'child') {\n                                if (d > 0) { st.childWith += 1; st.kids.push('With'); paint(); return; } /* HKGS315: seats only, no bed question */", 'child')
    rep(r"L.txt = parts.join(' + ') + ' \u00b7 ' + rp.join(' + ');", r"L.txt = parts.join(' + ') + (rp.length ? ' \u00b7 ' + rp.join(' + ') : '');", 'txt')
    rep("            $tr.find('td').css('background', '#fff0b8');\n            $tr.find('td.hn').first().css('box-shadow', 'inset 8px 0 0 #b8862d');\n", "", 'snap')
    rep("if (window.HKTBAON) { self.tbaAsk($m, $(this), closeM); return; } /* HKTBA279:",
        "if (window.HKTBAON) { self.tbaAsk($m, $(this), closeM); return; } self.grCheck($m, $(this), closeM); return; /* HKGS315 */ /* HKTBA279:", 'click')
    rep("        tbaAsk: function ($m, $b, closeM) {", r"""        /* HKGS315: the agent holds seats on this package: ask whether the passengers are booked from the hold (held rates) or as a new booking (today's rates) */
        grGo: function ($b, closeM, hold) {
            var rm = $b.attr('data-room'), id = $b.data('b');
            window.HKGR = hold ? {id: hold.id, name: hold.name, seats: hold.seats, pkg: String(id), t: Date.now()} : null;
            window.HKROOM = rm ? {id: String(id), room: rm, t: Date.now()} : null;
            window.location.hash = '#CPackageBooking/book/id=' + id; closeM();
        },
        grCheck: function ($m, $b, closeM) {
            var self = this, id = String($b.data('b')), pk = window.HKGRPICK;
            window.HKGR = null;
            if (pk && String(pk.pkg) === id && Date.now() - pk.t < 3600000) { window.HKGRPICK = null; $('#hk-grbar').remove(); self.grGo($b, closeM, pk); return; }
            if (!/\/portal(\/|$)/.test(window.location.pathname)) { self.grGo($b, closeM, null); return; }
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 20, orderBy: 'createdAt', order: 'asc', select: 'name,seats,tbaName,tbaDeadline,passengers', where: [{type: 'isTrue', attribute: 'tba'}, {type: 'equals', attribute: 'packageId', value: id}, {type: 'equals', attribute: 'stage', value: 'UR'}, {type: 'equals', attribute: 'status', value: 'On Hold'}, {type: 'isFalse', attribute: 'tbaClosed'}]}).then(function (r) {
                var hs = (r.list || []).filter(function (h) { return (parseInt(h.seats, 10) || 0) > 0 && /seatHold/.test(String(h.passengers || '')); });
                if (!hs.length) { self.grGo($b, closeM, null); return; }
                var fd = function (iso) { if (!iso) { return '-'; } var d = new Date(String(iso).replace(' ', 'T') + 'Z'), f = function (o) { return d.toLocaleString('en-GB', Object.assign({timeZone: 'Asia/Karachi'}, o)); }; return f({weekday: 'long'}) + ' | ' + f({day: 'numeric', month: 'long', year: 'numeric'}); };
                if (!$('#hk-ovz').length) { $('head').append('<style id="hk-ovz">.hkp-ov{z-index:20100!important}</style>'); }
                require(['custom:hk-pax3'], function (X) {
                    X.css();
                    X.modal('<h3>You hold seats on this package</h3><p style="margin:0 0 8px">Book the passengers from your hold, at the rates held on the day, or make a new booking at today\'s rates.</p><div class="hkp-act" style="flex-direction:column;align-items:stretch">' +
                        hs.map(function (h, i) { return '<button class="hkp-b" data-h="' + i + '">Book passengers from this hold<small style="display:block;font-weight:400">UR# ' + $('<div>').text(h.name).html() + ' &middot; ' + $('<div>').text(h.tbaName || '').html() + ' &middot; ' + (parseInt(h.seats, 10) || 0) + ' seats still held &middot; ends ' + fd(h.tbaDeadline) + '</small></button>'; }).join('') +
                        '<button class="hkp-g" data-new>New booking at today\'s rates</button><button class="hkp-g" data-c>Cancel</button></div>', function ($o, close) {
                        $o.find('[data-h]').on('click', function () { var h = hs[parseInt($(this).attr('data-h'), 10)]; close(); self.grGo($b, closeM, {id: h.id, name: h.name, seats: parseInt(h.seats, 10) || 0}); });
                        $o.find('[data-new]').on('click', function () { close(); self.grGo($b, closeM, null); });
                        $o.find('[data-c]').on('click', function () { close(); });
                    });
                });
            }, function () { self.grGo($b, closeM, null); });
        },

        tbaAsk: function ($m, $b, closeM) {""", 'tbaAsk')
    rep("            window.HKTBAON = false; $('#hk-tba-bar').remove();\n            if (window.HKTBAMODE",
        """            window.HKTBAON = false; $('#hk-tba-bar').remove(); $('#hk-grbar').remove();
            var gp = window.HKGRPICK; /* HKGS315: the agent came from the group page to book passengers from the hold */
            if (gp && Date.now() - gp.t < 3600000) {
                $('body').append('<div id="hk-grbar" style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:1040;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1.5px solid #d9b25f;border-radius:12px;padding:10px 18px;font-weight:700;box-shadow:0 6px 24px rgba(7,29,66,.45);display:flex;gap:14px;align-items:center">BOOK FROM HOLD UR# ' + $('<div>').text(gp.name).html() + ' (' + (parseInt(gp.seats, 10) || 0) + ' seats held): choose the same package and a price.<button type="button" data-x style="background:#d9b25f;color:#1a1a1a;border:0;border-radius:8px;padding:5px 14px;font-weight:800;cursor:pointer">Cancel</button></div>');
                $('#hk-grbar [data-x]').on('click', function () { window.HKGRPICK = null; $('#hk-grbar').remove(); });
            }
            if (window.HKTBAMODE""", 'bar')
    rep("'GROUP RESERVATION: choose a package, then the room. The seats will be held as a group reservation.'",
        "'GROUP RESERVATION: choose a package, then a price. Only seats are held; rooms and beds come later.'", 'bartext')
    rep("onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove();", "onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); $('#hk-grbar').remove();", 'onRemove')

elif kind == 'reserve':
    rep("this.agentId = ''; this.locked = false; this.method = 'Cash';",
        "this.gr = (!this.tba && window.HKGR && String(window.HKGR.pkg) === String(this.gid) && Date.now() - window.HKGR.t < 3600000) ? window.HKGR : null; /* HKGS315: booking passengers from a hold */ this.agentId = ''; this.locked = false; this.method = 'Cash';", 'setup')
    rep("""                this.draw();
            }.bind(this));
        },

        base: function (x)""", """                var fin = function () { this.draw(); }.bind(this); /* HKGS315 */
                if (!this.gr) { fin(); return; }
                Espo.Ajax.getRequest('CPackageBooking/' + this.gr.id).then(function (pb) { /* the rates held on the day, and only the seats still held */
                    var r = {}, P = {Adult: {}, Child: {}, Infant: {}}; try { r = JSON.parse(pb.tbaRates || '{}') || {}; } catch (x) {}
                    ['Sharing', 'Double', 'Triple', 'Quad'].forEach(function (m) { if (parseFloat(r['adult' + m]) > 0) { P.Adult[m] = parseFloat(r['adult' + m]); } if (parseFloat(r['child' + m]) > 0) { P.Child[m] = parseFloat(r['child' + m]); } if (parseFloat(r.infant) > 0) { P.Infant[m] = parseFloat(r.infant); } });
                    this.pr = P; this.avail = parseInt(pb.seats, 10) || 0; this.grPb = pb; fin();
                }.bind(this), function () { this.gr = null; fin(); }.bind(this));
            }.bind(this));
        },

        base: function (x)""", 'load')
    rep("if (this.tba) { $r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')'); }",
        "if (this.tba) { $r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')'); }\n            if (this.gr) { $r.find('h4').first().after('<div style=\"background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;margin:0 0 10px;font-weight:700;color:#7a5200\">BOOKING FROM HOLD UR# ' + e(this.gr.name) + ' &middot; ' + (parseInt(this.avail, 10) || 0) + ' seats still held &middot; the rates held on the day</div>'); } /* HKGS315 */", 'banner')
    rep("else if (this.pax.some(function (x) { return !self.cost(x); })) { msg = 'No price",
        "else if (!this.tba && this.pax.some(function (x) { return !self.cost(x); })) { msg = 'No price", 'cost')
    rep("else if (this.pax.length > this.avail) { msg = 'Only ' + this.avail + ' seat(s) are available.'; }",
        "else if (this.pax.length > this.avail) { msg = this.gr ? 'Only ' + this.avail + ' seat(s) are still held for you on this group reservation.' : 'Only ' + this.avail + ' seat(s) are available.'; }", 'avail')
    rep("tbaLineOf: (this.tbaSel && this.tbaSel.line) || '',", "tbaLineOf: this.tba ? ((this.tbaSel && this.tbaSel.line) || '') : (this.gr ? this.gr.id : ''),", 'payload')
    rep("window.HKPK = null; Espo.Ui.success('On hold. UR# ' + b.name);", "window.HKPK = null; window.HKGR = null; Espo.Ui.success('On hold. UR# ' + b.name);", 'ok')
    # the hold screen: seats only
    between("            var beds = [], pax = [], i, si = 0; /* HKTBA292 */", "        },\n        tbaAuto: function ()", r"""            var pax = [], i, kids = (S.childWith || 0) + (S.childWo || 0) + (S.child || 0); /* HKGS315: seats only, no room and no bed */
            for (i = 0; i < (S.adult || 0); i++) { pax.push({type: 'Adult', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }
            for (i = 0; i < kids; i++) { pax.push({type: 'Child', room: 'Sharing', sex: '', sharing: '', childBed: 'Without'}); }
            for (i = 0; i < (S.infant || 0); i++) { pax.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }
            this.pax = pax;
""", 'mk')
    between("        tbaSum: function () {", "        tbaRows: function () {", r"""        tbaSum: function () {
            var self = this, c = function (t, a, b) { var n = self.pax.filter(function (x) { return x.type === t; }).length; return n ? n + ' ' + (n === 1 ? a : b) : ''; };
            return [c('Adult', 'ADULT', 'ADULTS'), c('Child', 'CHILD', 'CHILDREN'), c('Infant', 'INFANT', 'INFANTS')].filter(Boolean).join(' + ');
        },
""", 'sum')
    between("        tbaRows: function () {", "        onRemove: function () { $('.hkp-ov').remove(); /* HKTBA281", r"""        tbaRows: function () {
            var line = '<div class="rv-r" style="grid-template-columns:1fr auto"><div><b>' + this.esc(this.tbaSum()) + '</b><small>Seats only. Rooms, beds and rates are chosen when the passports are in.</small></div><div class="rv-p"></div></div>';
            return '<div class="rv-g">' + line + '</div><div style="margin-top:10px"><button type="button" class="hkp-g" data-tl-chg="1">Change seats</button></div>' +
                '<div class="rv-note"><i class="fas fa-info-circle"></i> The package PDF with every room rate is saved with this hold, and these rates stay the same for the whole group. When the passports are in, choose the same package again and book the passengers from this hold.</div>';
        },

""", 'rows')
    between("                var hld = self.tbaSel && self.tbaSel.line ? 'Added to the UR' : 'Beds held'; /* HKTBA292 */", "            }, function (xhr) {\n                Espo.Ui.notify(false);\n                var m = xhr && xhr.getResponseHeader", r"""                X.modal('<h3>Seats held</h3><p>UR# <b>' + b.name + '</b> holds <b>' + self.pax.length + '</b> seats, with the package PDF attached. When the passports are in, choose the same package and book the passengers from this hold.</p><div class="hkp-act"><button class="hkp-b" data-ok>OK</button></div>', function ($o, close) { $o.find('[data-ok]').on('click', function () { close(); window.location.hash = '#CPackageBooking/res/st=hold'; }); }); /* HKGS315 */
""", 'done')

elif kind == 'confirm':
    rep("        draw: function () {\n            var self = this, e = this.esc.bind(this), g = this.group,",
        r"""        /* HKGS315: a group reservation holds seats only: this page shows the hold and the passengers booked from it */
        drawHold: function () {
            var self = this, b = this.bk, e = this.esc.bind(this), $r = this.$el.find('.hk-bk'), seats = parseInt(b.seats, 10) || 0, all = !!b.tbaClosed && seats === 0, closed = !!b.tbaClosed || this.tcd() === 'DEADLINE REACHED';
            var card = function (l, v, c) { return '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);border-bottom:3px solid #d9b25f;border-radius:10px;padding:8px 14px;color:#fff"><small style="display:block;color:#f3d98b;font-size:11px;letter-spacing:.5px">' + l + '</small><b class="' + (c || '') + '" style="font-size:15px">' + v + '</b></div>'; };
            if (!this._tbaT) { this._tbaT = setInterval(function () { var $c = $('.hk-tba-cd'); if (!$c.length) { clearInterval(self._tbaT); self._tbaT = null; return; } $c.text(self.tcd()); }, 1000); }
            var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> Back to reservations</span><h4>Group Reservation &middot; UR# ' + e(b.name) + '</h4>' +
                '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0 12px">' + card(all ? 'STATUS' : (closed ? 'STATUS' : 'HOLD ENDS'), all ? 'ALL BOOKED' : this.tcd(), 'hk-tba-cd') + card('SEATS STILL HELD', seats) + card('BOOKED', '<span data-gb>-</span>') + card('DEADLINE', this.tdate(b.tbaDeadline)) + '</div>' +
                '<div style="background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:700;color:#7a5200">' + e(b.tbaName || '') + ' (' + e(b.agentName || '') + '): only seats are held. When the passports are in, book the passengers from this hold at the rates held on the day. Seats not booked by the deadline are released.</div>' +
                '<div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap">' + ((b.tbaProofId || b.tbaPdf) ? '<button type="button" class="bg" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" style="display:inline-block;cursor:pointer"><i class="fas fa-eye"></i> View package &middot; UR-' + e(b.name) + '</button>' : '') +
                (!closed && seats > 0 ? '<button type="button" data-grbook style="border:0;border-radius:8px;padding:8px 18px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b">Book passengers from this hold</button>' : '') + '</div><div data-gbl style="margin-top:14px"></div>';
            $r.html(h);
            $r.find('[data-act="back"]').on('click', function () { window.location.hash = '#CPackageBooking/res/st=hold'; });
            $r.find('[data-grbook]').on('click', function () { window.HKGRPICK = {id: b.id, name: b.name, seats: seats, pkg: b.packageId, t: Date.now()}; window.HKTBAMODE = 0; window.location.hash = '#CPackage/live'; });
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 100, orderBy: 'createdAt', order: 'asc', select: 'name,seats,stage,status,flowStatus', where: [{type: 'equals', attribute: 'tbaLineOf', value: b.id}]}).then(function (r) {
                var l = r.list || [], dead = function (x) { return x.status === 'Cancelled' || x.status === 'Expired' || x.status === 'Voided'; }, n = 0;
                l.forEach(function (x) { if (!dead(x)) { n += parseInt(x.seats, 10) || 0; } });
                $r.find('[data-gb]').text(n);
                $r.find('[data-gbl]').html(l.length ? '<table style="width:100%;border-collapse:collapse"><tr style="background:#0b2a5b;color:#f3d98b"><th style="padding:6px 10px;text-align:left">BOOKING #</th><th style="padding:6px 10px;text-align:left">SEATS</th><th style="padding:6px 10px;text-align:left">STAGE</th><th style="padding:6px 10px;text-align:left">STATUS</th></tr>' + l.map(function (x) { return '<tr data-bid="' + e(x.id) + '" data-st="' + e(x.stage) + '" style="cursor:pointer;border-bottom:1px solid #e8dfc8"><td style="padding:6px 10px"><b>' + e(x.name) + '</b></td><td style="padding:6px 10px">' + e(x.seats) + '</td><td style="padding:6px 10px">' + e(x.stage) + '</td><td style="padding:6px 10px">' + e(dead(x) ? x.status : (x.flowStatus || x.status)) + '</td></tr>'; }).join('') + '</table>' : '<div style="color:#64748b">No passengers booked from this hold yet.</div>');
                $r.find('[data-bid]').on('click', function () { window.location.hash = ($(this).attr('data-st') === 'UR' ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + $(this).attr('data-bid'); });
            }, function () {});
        },
        draw: function () {
            if (this.bk && this.bk.tba && /seatHold/.test(String(this.bk.passengers || ''))) { this.drawHold(); return; } /* HKGS315 */
            var self = this, e = this.esc.bind(this), g = this.group,""", 'draw')

elif kind == 'prep':
    rep("        /* HKROOMCAP204: a Double / Triple / Quad room must be filled",
        """        /* HKGS315: a group reservation holds seats only: no room, no bed, no price. Passengers are booked later from the hold, at the held rates */
        $seatHold = (bool) $e->get('tba') && trim((string) $e->get('tbaLineOf')) === '';

        if ($seatHold) {
            foreach ($pax as $i => $p) {
                $pax[$i] = ['type' => $p['type'], 'room' => 'Sharing', 'reserved' => true, 'seatHold' => true];

                if ($p['type'] === 'Child') {
                    $pax[$i]['childBed'] = 'Without';
                }
            }
        }

        /* HKROOMCAP204: a Double / Triple / Quad room must be filled""", 'seathold')
    rep("""        } else {
            $e->set('tba', false);
        }
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');

        if (count($pax) > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $min, $rooms, false);
""", """        } elseif (trim((string) $e->get('tbaLineOf')) !== '') {
            /* HKGS315: passengers booked from a group hold: the held rates, the seats come out of the hold */
            $gpar = $this->batchParent($e, $pkg, count($pax));
            $e->set('tba', false);
            $e->set('tbaName', $gpar->get('tbaName'));
            $e->set('tbaNo', $gpar->get('tbaNo'));
            $e->set('tbaRates', $gpar->get('tbaRates'));
            $pr = json_decode((string) $gpar->get('tbaRates'), true);

            if (is_array($pr) && $pr) {
                $min = $pr;
            }
        } else {
            $e->set('tba', false);
        }

        if (empty($gpar)) {
            $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');

            if (count($pax) > $avail) {
                throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
            }
        }

        if ($seatHold) {
            [$total, $totalPkr, $totalSar, $anyOwn, $roe] = [0, 0, 0, false, 0];
        } else {
            [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $min, $rooms, false);
        }
""", 'avail')
    rep("""            $e->set('name', $base . '-' . ($top + 1));
        }

        $legs = json_decode(""", """            $e->set('name', $base . '-' . ($top + 1));
        }

        if (!empty($gpar)) { /* HKGS315: UR 200006 gives UB 200006-1, 200006-2 ... one for every batch of passengers */
            $base = explode('-', (string) $gpar->get('name'))[0];
            $top = 0;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->where(['name*' => $base . '-%'])->find() as $ln) {
                $x = explode('-', (string) $ln->get('name'));
                $top = max($top, (int) ($x[1] ?? 0));
            }

            $e->set('name', $base . '-' . ($top + 1));
        }

        $legs = json_decode(""", 'name')
    rep("        $r = $e->get('tba') ? json_decode((string) $e->get('tbaRates'), true) : null;",
        "        $r = ($e->get('tba') || trim((string) $e->get('tbaLineOf')) !== '') ? json_decode((string) $e->get('tbaRates'), true) : null; /* HKGS315 */", 'rates')
    rep("    /** HKTBA292: more beds on the same UR at the held rates;", """    /** HKGS315: the open group hold that a batch of passengers is booked from: the agent's own, same package, before the deadline, enough seats still held */
    private function batchParent(Entity $e, Entity $pkg, int $n): Entity
    {
        $p = $this->em->getEntityById('CPackageBooking', trim((string) $e->get('tbaLineOf')));

        if (!$p || !$p->get('tba') || $p->get('stage') !== 'UR' || $p->get('status') !== 'On Hold' || $p->get('tbaClosed') || $p->get('agentId') !== $e->get('agentId') || $p->get('packageId') !== $e->get('packageId')) {
            throw new BadRequest('The seats you hold on this package are not open any more.');
        }

        if (!$p->get('tbaDeadline') || strtotime($p->get('tbaDeadline') . ' UTC') < time()) {
            throw new BadRequest('The holding deadline has passed. The seats that were not booked are released.');
        }

        if ($n > (int) $p->get('seats')) {
            throw new BadRequest('Only ' . (int) $p->get('seats') . ' seat(s) are still held on this group reservation.');
        }

        return $p;
    }

    /** HKTBA292: more beds on the same UR at the held rates;""", 'method')
    rep("        $this->ownerCheck($e);\n        $this->tbaTrim($e); /* HKTBA271 */",
        "        $this->ownerCheck($e);\n        $p0 = json_decode((string) $e->get('passengers'), true); /* HKGS315 */\n\n        if (is_array($p0) && !empty($p0[0]['seatHold'])) {\n            throw new BadRequest('This group reservation holds seats only. Book the passengers from this hold.');\n        }\n\n        $this->tbaTrim($e); /* HKTBA271 */", 'guard')

s += "\n" if kind != 'prep' else ""
if kind != 'prep':
    s += "/* HKGS315 */\n"
else:
    s += "\n/* HKGS315 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
