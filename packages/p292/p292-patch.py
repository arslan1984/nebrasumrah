import sys, json, re
kind, p = sys.argv[1], sys.argv[2]
s = open(p).read()
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor %d: %s" % (s.count(a), a[:90]))
    s = s.replace(a, b)
def done():
    open(p, 'w').write(s); print(kind + ": patched"); sys.exit(0)

if kind == 'ed':
    d = json.loads(s); f = d.setdefault('fields', {})
    if 'tbaLineOf' in f: sys.exit("already")
    f['tbaLineOf'] = {"type": "varchar", "maxLength": 36, "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    open(p, 'w').write(json.dumps(d, indent=4)); print("entityDefs: patched"); sys.exit(0)

if kind == 'php':
    if 'HKTBA292' in s: sys.exit("already")
    sub("""        if (!$e->isNew()) {
""", """        if (!$e->isNew()) {
            /* HKTBA292: more beds on the same TBA reservation (UR), from the controller only */
            if ($o->get('tbaAdd')) {
                $this->tbaAdd($e);

                return;
            }

""")
    sub("""            $this->tbaGuard($e, count($pax));
            $e->set('tbaRates', json_encode($min));
""", """            /* HKTBA292: another hotel or package added to a UR is a line of it: same group, same agent */
            $lineOf = trim((string) $e->get('tbaLineOf'));
            $par = null;

            if ($lineOf !== '') {
                $par = $this->em->getEntityById('CPackageBooking', $lineOf);

                if (!$par || !$par->get('tba') || $par->get('stage') !== 'UR' || $par->get('status') !== 'On Hold' || $par->get('agentId') !== $e->get('agentId')) {
                    throw new BadRequest('The reservation you add to is not open any more.');
                }

                $e->set('tbaLineOf', $par->get('tbaLineOf') ?: $par->getId());
                $e->set('tbaName', $par->get('tbaName'));

                if ($par->get('packageId') === $e->get('packageId')) {
                    $pr = json_decode((string) $par->get('tbaRates'), true);

                    if (is_array($pr) && $pr) {
                        $min = $pr;
                    }
                }
            }

            $this->tbaGuard($e, count($pax));
            $e->set('tbaRates', json_encode($min));
""")
    sub("""        $e->set('name', (string) ($max + 1));
""", """        $e->set('name', (string) ($max + 1));

        if (isset($par) && $par) {
            $base = explode('-', (string) $par->get('name'))[0];
            $top = 1;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->where(['name*' => $base . '-%'])->find() as $ln) {
                $x = explode('-', (string) $ln->get('name'));
                $top = max($top, (int) ($x[1] ?? 1));
            }

            $e->set('name', $base . '-' . ($top + 1));
        }
""")
    sub("""    /** HKTBA271: the group needs a name and an agent cannot hold more than the allowed seats at once */
""", """    /** HKTBA292: more beds on the same UR at the held rates; the totals are priced again for every passenger, so the account gets the right amount at the UB */
    private function tbaAdd(Entity $e): void
    {
        if (!$e->get('tba')) {
            throw new BadRequest('Only a TBA reservation can take more beds here.');
        }

        $this->ownerCheck($e);
        $old = json_decode((string) $e->getFetched('passengers'), true);
        $new = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values(array_filter($old, fn($p) => is_array($p))) : [];
        $new = is_array($new) ? array_values(array_filter($new, fn($p) => is_array($p))) : [];

        if (count($new) <= count($old)) {
            throw new BadRequest('Add at least one bed.');
        }

        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg || $pkg->get('status') !== 'Opened') {
            throw new BadRequest('Seats are not open for this package.');
        }

        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];
        $pax = $old;

        foreach (array_slice($new, count($old)) as $p) {
            $t = in_array($p['type'] ?? '', ['Adult', 'Child', 'Infant'], true) ? $p['type'] : 'Adult';
            $q = ['type' => $t, 'room' => in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing', 'reserved' => true];

            if ($q['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $q['sharing'] = $p['sharing'];
            }

            if ($t === 'Child' && in_array($p['childBed'] ?? '', ['With', 'Without'], true)) {
                $q['childBed'] = $p['childBed'];
            }

            $pax[] = $q;
        }

        if (count($pax) > 60) {
            throw new BadRequest('A reservation can hold up to 60 passengers.');
        }

        $cap = ['Double' => 2, 'Triple' => 3, 'Quad' => 4];
        $beds = [];

        foreach ($pax as $q) {
            if (($q['type'] ?? '') !== 'Infant') {
                $beds[$q['room']] = ($beds[$q['room']] ?? 0) + 1;
            }
        }

        foreach ($cap as $room => $size) {
            $n = $beds[$room] ?? 0;

            if ($n > 0 && $n % $size !== 0) {
                throw new BadRequest($room . ' rooms hold ' . $size . ' people: you have ' . $n . '. Add ' . ($size - ($n % $size)) . ' more or choose another room type.');
            }
        }

        $this->tbaGuard($e, count($pax) - count($old));
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, (string) $e->getId());

        if (count($pax) > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $this->ratesFor($e, $pkg), $rooms, false);

        $e->set('roe', $roe > 0 ? $roe : null);
        $e->set(['totalPkr' => round($totalPkr, 2), 'totalSar' => round($totalSar, 2)]);
        $e->set('passengers', json_encode($pax));
        $e->set('seats', count($pax));
        $e->set('totalAmount', $total);
    }

    /** HKTBA271: the group needs a name and an agent cannot hold more than the allowed seats at once */
""")
    done()

if kind == 'ctrl':
    if 'HKTBA292' in s: sys.exit("already")
    sub("""    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers} : keeps the details typed so far, the reservation stays a UR */
""", """    /** HKTBA292: POST CPackageBooking/action/tbaAddBeds {id, passengers} : more beds on the same UR, at the held rates */
    public function postActionTbaAddBeds(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $add = json_decode((string) ($d->passengers ?? '[]'), true);
        $old = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $e->set('passengers', json_encode(array_merge($old, is_array($add) ? array_values($add) : [])));
        $this->entityManager->saveEntity($e, ['tbaAdd' => true]);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'seats' => $e->get('seats'), 'totalPkr' => $e->get('totalPkr'), 'totalSar' => $e->get('totalSar')];
    }

    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers} : keeps the details typed so far, the reservation stays a UR */
""")
    done()

if kind == 'live':
    if 'HKTBA292' in s: sys.exit("already")
    sub("rooms: {}, share: ''}; /* HKTBA286", "rooms: {}, share: '', shares: []}; /* HKTBA292: every sharing bed asks gender or family */ /* HKTBA286")
    sub("var need = function () { return st.adult + st.childWith; };", """var need = function () { return st.adult + st.childWith; };
                var shT = function () { var g = st.shares.filter(function (x) { return x === 'Gender'; }).length, f = st.shares.length - g; return [g ? g + ' GENDER' : '', f ? f + ' FAMILY' : ''].filter(Boolean).join(' + ') + ' SHARING'; }; /* HKTBA292 */""")
    sub("rooms.forEach(function (r) { st.rooms[r] = 0; }); st.share = ''; };", "rooms.forEach(function (r) { st.rooms[r] = 0; }); st.share = ''; st.shares = []; };")
    sub("if (k === 'Sharing' && d > 0 && !st.share) {", "if (k === 'Sharing' && d > 0) {")
    sub("<h3>Please choose the sharing type</h3>", "<h3>Sharing bed ' + (st.shares.length + 1) + ': Please choose the sharing type</h3>")
    sub("st.share = String($(this).data('v')); st.rooms.Sharing += 1;", "st.shares.push(String($(this).data('v'))); st.share = st.shares[0]; st.rooms.Sharing += 1;")
    sub("st.rooms[k] = Math.max(0, st.rooms[k] + d); if (k === 'Sharing' && st.rooms.Sharing === 0) { st.share = ''; }", "if (k === 'Sharing' && d < 0 && st.rooms.Sharing > 0) { st.shares.pop(); } st.rooms[k] = Math.max(0, st.rooms[k] + d); st.share = st.shares[0] || '';")
    sub("(st.share ? ' \\u00b7 ' + st.share.toUpperCase() + ' SHARING' : '')", "(st.shares.length ? ' \\u00b7 ' + shT() : '')")
    sub("(!(st.rooms.Sharing > 0) || st.share)", "(!(st.rooms.Sharing > 0) || st.shares.length === st.rooms.Sharing)")
    sub("(r === 'Sharing' && st.share ? ' (' + st.share.toUpperCase() + ')' : '')", "(r === 'Sharing' && st.shares.length ? ' (' + shT() + ')' : '')")
    sub("window.HKTBALINES = {pkg: id, rooms: L.rooms, adult: st.adult, childWith: st.childWith, childWo: st.childWo, infant: st.infant, share: st.share, t: Date.now()};", """var AD = window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000 ? window.HKTBAADD : null; /* HKTBA292 */
                            if (AD && AD.mode === 'beds') {
                                if (String(AD.pkg) !== String(id)) { X.info('Same package needed', 'To add beds to UR# ' + AD.name + ', choose a room of the same package. For another hotel or package, use Add a different hotel or package to this UR.'); return; }
                                var bd = [], px = [], ii, si = 0, ch = Math.min(st.childWith, 0);
                                ['Sharing', 'Quad', 'Triple', 'Double'].forEach(function (r) { for (ii = 0; ii < (st.rooms[r] || 0) * size[r]; ii++) { bd.push(r); } });
                                ch = Math.min(st.childWith, bd.length);
                                bd.forEach(function (r, ix) { var kid = ix >= bd.length - ch; px.push({type: kid ? 'Child' : 'Adult', room: r, sex: '', sharing: r === 'Sharing' ? (st.shares[si++] || '') : '', childBed: kid ? 'With' : ''}); });
                                for (ii = 0; ii < st.childWo; ii++) { px.push({type: 'Child', room: 'Sharing', sex: '', sharing: '', childBed: 'Without'}); }
                                for (ii = 0; ii < st.infant; ii++) { px.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }
                                Espo.Ui.notify('Adding to UR# ' + AD.name + '...');
                                Espo.Ajax.postRequest('CPackageBooking/action/tbaAddBeds', {id: AD.id, passengers: JSON.stringify(px)}).then(function (r) {
                                    Espo.Ui.notify(false); window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); window.HKPK = null;
                                    Espo.Ui.success(px.length + ' added to UR# ' + r.name); close(); closeM(); window.location.hash = '#CPackageBooking/confirm/id=' + r.id;
                                }, function (xhr) { Espo.Ui.notify(false); var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; X.info('Could not add', m || 'The beds could not be added.'); });
                                return;
                            }
                            window.HKTBALINES = {pkg: id, rooms: L.rooms, adult: st.adult, childWith: st.childWith, childWo: st.childWo, infant: st.infant, share: st.share, shares: st.shares.slice(), line: AD && AD.mode === 'line' ? AD.id : '', t: Date.now()};""")
    sub("""TBA GROUP: choose a package, then the room. The seats will be held as a TBA group.<button""", """' + (window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000 ? (window.HKTBAADD.mode === 'beds' ? 'UR# ' + window.HKTBAADD.name + ': choose a room of the same package to add beds.' : 'UR# ' + window.HKTBAADD.name + ': choose another hotel or package to add to this UR.') : 'TBA GROUP: choose a package, then the room. The seats will be held as a TBA group.') + '<button""")
    sub("$('#hk-tba-bar [data-x]').on('click', function () { window.HKTBAON = false;", "$('#hk-tba-bar [data-x]').on('click', function () { window.HKTBAADD = null; window.HKTBAON = false;")
    done()

if kind == 'reserve':
    if 'HKTBA292' in s: sys.exit("already")
    sub("var beds = [], pax = [], i;", "var beds = [], pax = [], i, si = 0; /* HKTBA292 */")
    sub("sharing: r === 'Sharing' ? (S.share || '') : ''", "sharing: r === 'Sharing' ? ((S.shares || [])[si++] || S.share || '') : ''")
    sub("this.tbaName = ''; /* HKTBA271 */", "this.tbaName = (window.HKTBAADD && window.HKTBAADD.mode === 'line' && Date.now() - window.HKTBAADD.t < 3600000 ? window.HKTBAADD.group : '') || ''; /* HKTBA271 */")
    sub("tba: this.tba, tbaName: this.tbaName || '',", "tba: this.tba, tbaName: this.tbaName || '', tbaLineOf: (this.tbaSel && this.tbaSel.line) || '',")
    m = re.search(r"X\.modal\('<h3>Seats held</h3>.*?\}\); /\* HKTBA284 \*/", s, re.S)
    if not m or len(re.findall(r"X\.modal\('<h3>Seats held</h3>", s)) != 1:
        sys.exit("modal anchor")
    new = """var hld = self.tbaSel && self.tbaSel.line ? 'Added to the UR' : 'Beds held'; /* HKTBA292 */
                X.modal('<h3>' + hld + '</h3><p>UR# <b>' + b.name + '</b> is on hold with the package PDF attached. What next?</p><div class="hkp-act" style="flex-direction:column;align-items:stretch"><button class="hkp-g" data-beds>Add more beds to this package<small style="display:block;font-weight:400">same hotel and package, same UR# ' + b.name + '</small></button><button class="hkp-g" data-line>Add a different hotel or package to this UR<small style="display:block;font-weight:400">added to the same UR as another line</small></button><button class="hkp-b" data-add>Add passengers</button></div>', function ($o, close) {
                    var root = b.tbaLineOf || b.id;
                    $o.find('[data-beds]').on('click', function () { close(); window.HKTBAADD = {id: b.id, name: b.name, pkg: self.gid, group: self.tbaName, mode: 'beds', t: Date.now()}; window.HKTBAMODE = Date.now(); window.location.hash = '#CPackage/live'; });
                    $o.find('[data-line]').on('click', function () { close(); window.HKTBAADD = {id: root, name: String(b.name).split('-')[0], pkg: self.gid, group: self.tbaName, mode: 'line', t: Date.now()}; window.HKTBAMODE = Date.now(); window.location.hash = '#CPackage/live'; });
                    $o.find('[data-add]').on('click', function () { close(); window.location.hash = go; });
                }); /* HKTBA284 */"""
    s = s[:m.start()] + new + s[m.end():]
    done()

if kind == 'tba1':
    if 'HKTBA292' in s: sys.exit("already")
    sub("window.HKTBAMODE = Date.now(); /* HKTBA274 */", "window.HKTBAADD = null; /* HKTBA292 */ window.HKTBAMODE = Date.now(); /* HKTBA274 */")
    done()

if kind == 'confirm':
    if 'HKTBA292' in s: sys.exit("already")
    sub("""            var cell = function (l, v, c) { return '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);""", """            if (this._lines === undefined) { /* HKTBA292: the other lines of this UR (another hotel or package) */
                this._lines = null; var root = b.tbaLineOf || b.id;
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 20, orderBy: 'createdAt', order: 'asc', where: [{type: 'or', value: [{type: 'equals', attribute: 'id', value: root}, {type: 'equals', attribute: 'tbaLineOf', value: root}]}]}).then(function (r) { self._lines = (r.list || []).length > 1 ? r.list : null; $('.hk-tba-lines').html(self.linesHtml()); }, function () {});
            }
            var cell = function (l, v, c) { return '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);""")
    sub("""(b.tbaProofId || b.tbaPdf) ? '<a class="bg" style="text-decoration:none;display:inline-block" href="?entryPoint=download&id=' + e(b.tbaProofId || b.tbaPdf) + '" target="_blank"><i class="fas fa-download"></i> UR-' + e(b.name) + '-PACKAGE.pdf</a>' : '') + '</div></div>';
        },""", """(b.tbaProofId || b.tbaPdf) ? '<a class="bg" style="text-decoration:none;display:inline-block" href="?entryPoint=download&id=' + e(b.tbaProofId || b.tbaPdf) + '" target="_blank"><i class="fas fa-download"></i> UR-' + e(b.name) + '-PACKAGE.pdf</a>' : '') + '</div><div class="hk-tba-lines">' + this.linesHtml() + '</div></div>';
        },
        linesHtml: function () { /* HKTBA292 */
            var L = this._lines, e = this.esc, cur = this.bk && this.bk.id; if (!L) { return ''; }
            return '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b style="color:#0b2a5b">LINES OF THIS UR:</b>' + L.map(function (x) { var on = x.id === cur; return '<a href="#CPackageBooking/' + (x.stage === 'UR' ? 'confirm' : 'receipt') + '/id=' + e(x.id) + '" style="text-decoration:none;border:1.5px solid #d9b25f;border-radius:8px;padding:5px 10px;font-weight:700;color:' + (on ? '#fff' : '#0b2a5b') + ';background:' + (on ? '#0b2a5b' : '#fff4d6') + '">' + (x.stage === 'UR' ? 'UR# ' : 'UB# ') + e(x.name) + ' &middot; ' + e(x.packageName || '') + ' &middot; ' + e(x.seats) + ' beds</a>'; }).join('') + '</div><div style="margin-top:4px;color:#6b6b6b;font-size:12px">Each line is confirmed on its own with its own passengers and becomes its own UB.</div>';
        },""")
    done()
