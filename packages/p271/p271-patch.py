import sys, json
kind, p = sys.argv[1], sys.argv[2]
s = open(p).read()
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
if kind == 'ed':
    d = json.loads(s); f = d.setdefault('fields', {})
    if 'tba' in f:
        sys.exit("already")
    ro = {"readOnly": True, "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    f['tba'] = {"type": "bool", "default": False, "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    f['tbaName'] = {"type": "varchar", "maxLength": 60, "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    f['tbaDeadline'] = dict(ro, type="datetime")
    f['tbaRates'] = dict(ro, type="text")
    f['tbaPdf'] = dict(ro, type="varchar", maxLength=36)
    f['tbaClosed'] = dict(ro, type="bool", default=False)
    open(p, 'w').write(json.dumps(d, indent=4)); print("entityDefs: patched"); sys.exit(0)
if kind == 'php':
    if 'HKTBA271' in s: sys.exit("already")
    sub("""        $min = $this->minPrices($pkg);
        $now = time();
""", """        $min = $this->minPrices($pkg);
        $now = time();

        /* HKTBA271: a TBA group keeps the rates of the day the seats were held, and an agent can hold only so many seats */
        if ($e->get('tba')) {
            $this->tbaGuard($e, count($pax));
            $e->set('tbaRates', json_encode($min));
            $e->set('tbaName', strtoupper(trim((string) $e->get('tbaName'))));
        } else {
            $e->set('tba', false);
        }
""")
    sub("""        $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $expiry));
    }
""", """        $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $expiry));

        if ($e->get('tba')) { /* HKTBA271 */
            $dl = \\Espo\\Custom\\Classes\\HotelKurki\\Tba::deadline($dep, $now);
            $end = $dl + \\Espo\\Custom\\Classes\\HotelKurki\\Tba::WINDOW_H * 3600;
            $e->set('tbaDeadline', gmdate('Y-m-d H:i:s', $dl));
            $e->set('tbaClosed', false);
            $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $dep !== null ? min($end, $dep) : $end));
        }
    }

    /** HKTBA271: the group needs a name and an agent cannot hold more than the allowed seats at once */
    private function tbaGuard(Entity $e, int $n): void
    {
        if (trim((string) $e->get('tbaName')) === '') {
            throw new BadRequest('Enter the group name.');
        }

        $held = 0;

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['agentId' => $e->get('agentId'), 'tba' => true, 'stage' => 'UR', 'status' => 'On Hold'])->find() as $o) {
            $held += (int) $o->get('seats');
        }

        $max = \\Espo\\Custom\\Classes\\HotelKurki\\Tba::MAX_SEATS;

        if ($held + $n > $max) {
            throw new BadRequest('You can hold up to ' . $max . ' seats in TBA groups at one time. You hold ' . $held . ' now.');
        }
    }

    /** HKTBA271: the rates held with the group (kept at the hold), otherwise the package rates today */
    private function ratesFor(Entity $e, Entity $pkg): array
    {
        $r = $e->get('tba') ? json_decode((string) $e->get('tbaRates'), true) : null;

        return is_array($r) && $r ? $r : $this->minPrices($pkg);
    }

    /** HKTBA271: Confirm keeps the passengers that have a passport; a place without one is given up */
    private function tbaTrim(Entity $e): void
    {
        if (!$e->get('tba')) {
            return;
        }

        $old = json_decode((string) $e->getFetched('passengers'), true);
        $new = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $new = is_array($new) ? array_values($new) : [];

        if (count($old) !== count($new)) {
            return;
        }

        $ko = [];
        $kn = [];

        foreach ($new as $i => $p) {
            if (is_array($p) && trim((string) ($p['passport'] ?? '')) !== '') {
                $ko[] = $old[$i];
                $kn[] = $p;
            }
        }

        if (!$kn) {
            throw new BadRequest('Add at least one passenger with a passport before you confirm.');
        }

        if (count($kn) < count($new)) {
            $e->setFetched('passengers', json_encode($ko));
            $e->set('passengers', json_encode($kn));
        }
    }
""")
    sub("""        $min = $this->minPrices($pkg);
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, (string) $e->getId());""", """        $min = $this->ratesFor($e, $pkg);
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, (string) $e->getId());""")
    sub("""        $this->ownerCheck($e);
        $pax = $this->slots($e);
        $pkg = $e->get('packageId')""", """        $this->ownerCheck($e);
        $this->tbaTrim($e); /* HKTBA271 */
        $pax = $this->slots($e);
        $pkg = $e->get('packageId')""")
    sub("""    private function ownerCheck(Entity $e): void
    {
""", """    private function ownerCheck(Entity $e): void
    {
        /* HKTBA271: at the deadline the unused seats are given back; the agent reopens the group to see what is left */
        if ($e->get('tba') && !$e->get('tbaClosed') && $e->get('tbaDeadline') && strtotime($e->get('tbaDeadline') . ' UTC') < time()) {
            $f = $this->em->getEntityById('CPackageBooking', $e->getId());

            if ($f) {
                \\Espo\\Custom\\Classes\\HotelKurki\\Tba::release($this->em, $f);
            }

            throw new BadRequest('The holding deadline has passed. Unused seats were released. Open the group again to see the passengers that remain.');
        }

""")
elif kind == 'release':
    if 'HKTBA271' in s: sys.exit("already")
    sub("""        foreach ([['CPackageBooking', 'packageId', 'package'], ['CGroupBooking', 'groupId', 'group']] as [$scope, $key, $fn]) {""", """        /* HKTBA271: TBA groups at their deadline: seats without a passenger go back to the flight */
        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['tba' => true, 'tbaClosed' => false, 'status' => 'On Hold', 'stage' => 'UR', 'tbaDeadline<' => $now])->find() as $t) {
            if (\\Espo\\Custom\\Classes\\HotelKurki\\Tba::release($this->em, $t)) {
                $n++;
                $this->seats->package((string) $t->get('packageId'));
            }
        }

        foreach ([['CPackageBooking', 'packageId', 'package'], ['CGroupBooking', 'groupId', 'group']] as [$scope, $key, $fn]) {""")
elif kind == 'route':
    if 'tbaPick' in s: sys.exit("already")
    sub("action === 'track') {", "action === 'track' || action === 'tba' || action === 'tbaPick') {")
    sub("this.main('custom:views/c-package-booking/reserve7', {id: (options || {}).id});", "this.main('custom:views/c-package-booking/reserve7', {id: (options || {}).id, tba: (options || {}).tba});")
    sub("        actionConfirm: function (options) {", """        /* HKTBA271 */
        actionTba: function () {
            this.main('custom:views/c-package-booking/tba1', {});
        },

        actionTbaPick: function () {
            this.main('custom:views/c-package-booking/tbapick1', {});
        },

        actionConfirm: function (options) {""")
elif kind == 'reserve':
    if 'HKTBA271' in s: sys.exit("already")
    sub("            this.gid = this.options.id;", "            this.gid = this.options.id; this.tba = String(this.options.tba || '') === '1'; this.tbaName = ''; /* HKTBA271 */")
    sub("""        afterRender: function () {
            this.css();
            this.load();""", """        afterRender: function () {
            var me = this; this.$el.off('input.tba').on('input.tba', '[data-tbaname]', function () { me.tbaName = String($(this).val() || '').toUpperCase(); }); /* HKTBA271 */
            this.css();
            this.load();""")
    sub("<h4>Reserve Package</h4>' +", "<h4>' + (this.tba ? 'Hold Seats (TBA Group)' : 'Reserve Package') + '</h4>' +")
    sub("""                '<h4>Passengers</h4><div class="card">' + rows +""", """                (this.tba ? '<h4>Group</h4><div class="card"><label>Group Name / Reference</label><input data-tbaname="1" maxlength="60" style="text-transform:uppercase" value="' + e(this.tbaName) + '"><div style="margin-top:10px;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:600;color:#7a5200">Passport is required for every passenger you add. The seats keep the rates of today. A PDF of this package and its rates is attached to the group as proof. Seats without a passenger are released at the deadline.</div></div>' : '') +
                '<h4>Passengers</h4><div class="card">' + rows +""")
    sub("""<button class="bt" data-act="reserve">Reserve</button>""", """<button class="bt" data-act="reserve">' + (this.tba ? 'Hold Seats' : 'Reserve') + '</button>""")
    sub("            if (this.room === 'Sharing' && !this.share) { this.askShare(); return; }", """            if (this.tba) { this.tbaName = String(this.$el.find('[data-tbaname]').val() || this.tbaName || '').trim().toUpperCase(); if (!this.tbaName) { X.info('Check the group', 'Enter the group name.'); return; } } /* HKTBA271 */
            if (this.room === 'Sharing' && !this.share) { this.askShare(); return; }""")
    sub("seats: this.pax.length,", "seats: this.pax.length, tba: this.tba, tbaName: this.tbaName || '',")
    sub("window.location.hash = '#CPackageBooking/receipt/id=' + b.id;", "window.location.hash = (self.tba ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + b.id;")
elif kind == 'confirm':
    if 'HKTBA271' in s: sys.exit("already")
    sub("        corr: function () {", """        /* HKTBA271 */
        tdate: function (iso) { if (!iso) { return '-'; } var d = new Date(String(iso).replace(' ', 'T') + 'Z'), o = {timeZone: 'Asia/Karachi'}, f = function (k, v) { return d.toLocaleString('en-GB', Object.assign({}, o, v)); }; return f('', {weekday: 'long'}) + ' | ' + f('', {day: '2-digit', month: 'long', year: 'numeric'}) + ' &middot; ' + f('', {hour: '2-digit', minute: '2-digit', hour12: false}); },
        tcd: function () { var b = this.bk || {}; if (b.tbaClosed || !b.tbaDeadline) { return 'DEADLINE REACHED'; } var ms = new Date(String(b.tbaDeadline).replace(' ', 'T') + 'Z').getTime() - Date.now(); if (ms <= 0) { return 'DEADLINE REACHED'; } var s = Math.floor(ms / 1000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return Math.floor(s / 86400) + 'D ' + p(Math.floor(s % 86400 / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60); },
        tbaBox: function () {
            var self = this, b = this.bk, e = this.esc; if (!b || !b.tba) { return ''; }
            var held = this.pax.length, got = this.pax.filter(function (x) { return x.passport; }).length, closed = !!b.tbaClosed || this.tcd() === 'DEADLINE REACHED';
            if (!this._tbaT) { this._tbaT = setInterval(function () { var $c = $('.hk-tba-cd'); if (!$c.length) { clearInterval(self._tbaT); self._tbaT = null; return; } $c.text(self.tcd()); }, 1000); }
            var cell = function (l, v, c) { return '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);border-bottom:3px solid #d9b25f;border-radius:10px;padding:8px 14px;color:#fff"><small style="display:block;color:#f3d98b;font-size:11px;letter-spacing:.5px">' + l + '</small><b class="' + (c || '') + '" style="font-size:15px">' + v + '</b></div>'; };
            return '<div style="margin:8px 0 12px">' + '<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr 1.6fr;gap:8px">' + cell(closed ? 'STATUS' : 'HOLD ENDS', this.tcd(), 'hk-tba-cd') + cell('SEATS HELD', held) + cell('PASSENGERS ADDED', got) + cell('STILL FREE', closed ? 0 : held - got) + cell('DEADLINE', this.tdate(b.tbaDeadline)) + '</div>' +
                '<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;font-weight:700;color:#7a5200">' + (closed ? 'The deadline has passed. Unused seats were released. Confirm the passengers below.' : 'TBA GROUP ' + e(b.tbaName || '') + ': add passengers with their passports. A seat without a passenger is released at the deadline.') + '</span>' +
                (b.tbaPdf ? '<a class="bg" style="text-decoration:none;display:inline-block" href="?entryPoint=download&id=' + e(b.tbaPdf) + '" target="_blank"><i class="fas fa-download"></i> UR-' + e(b.name) + '-PACKAGE.pdf</a>' : '') + '</div></div>';
        },

        corr: function () {""")
    sub("e(this.bk.name) + '</h4>' + (this.corr() ?", "e(this.bk.name) + '</h4>' + this.tbaBox() + (this.corr() ?")
    sub("            if (errs.length) {\n                X.markErrors", """            var empT = []; /* HKTBA271: a TBA group confirms only the passengers added; a place with no passport is given up */
            if (this.bk && this.bk.tba) { this.pax.forEach(function (x, i) { if (!x.passport && !x.dob && !x.givenName && !x.surname) { empT.push(i); } }); errs = errs.filter(function (z) { return empT.indexOf(z.i) < 0 && z.field !== 'seats'; }); if (empT.length === this.pax.length) { X.info('Add a passenger', 'Add at least one passenger with a passport before you confirm.'); return; } }
            if (errs.length) {
                X.markErrors""")
    sub("            this.post(this.corr() ? 'resubmit' : 'confirmReservation', function (b) {", """            if (empT.length && !this.tbaOk) { /* HKTBA271 */
                X.modal('<h3>' + empT.length + ' seat(s) without a passenger</h3><div style="margin:6px 0 12px">These seats will be released. Confirm the other ' + (this.pax.length - empT.length) + ' passenger(s)?</div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button><button data-y>Confirm Passengers</button></div>', function ($o, close) {
                    $o.find('[data-c]').on('click', function () { close(); });
                    $o.find('[data-y]').on('click', function () { close(); self.tbaOk = true; self.reserve(); self.tbaOk = false; });
                });
                return;
            }
            this.post(this.corr() ? 'resubmit' : 'confirmReservation', function (b) {""")
open(p, 'w').write(s); print(kind + ': patched')
