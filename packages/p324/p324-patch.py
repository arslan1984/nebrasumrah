#!/usr/bin/env python3
# p324 (HKHO324): a group hold keeps the rates of every hotel of the flight; booking from the hold lets the agent pick the hotel.
# usage: p324-patch.py <prep|reserve> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKHO324' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'prep':
    # 1. helpers
    rep("""    /** HKTBA271: the rates held with the group (kept at the hold), otherwise the package rates today */
    private function ratesFor(""", """    /** HKHO324: the flight of a package (airline + flights + dates): the hotel options of one flight share it */
    private function flightKey(Entity $p): string
    {
        $f = function ($j) {
            $l = json_decode((string) $j, true);
            $o = [];

            foreach (is_array($l) ? $l : [] as $x) {
                $o[] = ($x['flightCode'] ?? '') . ($x['flightNo'] ?? '') . ($x['depDate'] ?? '');
            }

            return implode(',', $o);
        };

        return $p->get('airlineId') . '|' . $f($p->get('outbound')) . '|' . ($p->get('groupType') === 'Return/Two way' ? $f($p->get('inbound')) : '');
    }

    /** HKHO324: every hotel of the flight with its rates of today, kept with the hold (this package first) */
    private function flightOptions(Entity $pkg, array $own): array
    {
        $key = $this->flightKey($pkg);
        $o = fn(Entity $q, array $r) => ['id' => $q->getId(), 'mk' => (string) $q->get('makkahHotel'), 'mkN' => (int) $q->get('makkahNights'), 'mk2' => (string) $q->get('makkahHotel2'), 'mk2N' => (int) $q->get('makkahNights2'), 'md' => (string) $q->get('madinahHotel'), 'mdN' => (int) $q->get('madinahNights'), 'rates' => $r];
        $out = [$o($pkg, $own)];
        $d = $pkg->get('departureDate');

        if (!$d) {
            return $out;
        }

        foreach ($this->em->getRDBRepository('CPackage')->where(['departureDate' => $d])->find() as $q) {
            if ($q->getId() === $pkg->getId() || $q->get('status') !== 'Opened' || $this->flightKey($q) !== $key) {
                continue;
            }

            $r = $this->minPrices($q);

            if ($r) {
                $out[] = $o($q, $r);
            }
        }

        return $out;
    }

    /** HKHO324: the rates held for a package of the hold (its own, or one of the hotel options); null = not a package of this hold */
    private function heldRates(Entity $p, string $pkgId): ?array
    {
        $r = json_decode((string) $p->get('tbaRates'), true);
        $r = is_array($r) ? $r : [];
        $opts = is_array($r['opts'] ?? null) ? $r['opts'] : [];
        unset($r['opts']);

        if ($p->get('packageId') === $pkgId) {
            return $r;
        }

        foreach ($opts as $x) {
            if (($x['id'] ?? '') === $pkgId && is_array($x['rates'] ?? null)) {
                return $x['rates'];
            }
        }

        return null;
    }

    /** HKTBA271: the rates held with the group (kept at the hold), otherwise the package rates today */
    private function ratesFor(""")
    # 2. the hold keeps every hotel of the flight
    rep("""            $this->tbaGuard($e, count($pax));
            $e->set('tbaRates', json_encode($min));""", """            $this->tbaGuard($e, count($pax));
            $store = $min;

            if (!$par) {
                $store['opts'] = $this->flightOptions($pkg, $min); /* HKHO324 */
            }

            $e->set('tbaRates', json_encode($store));""")
    # 3. a batch may be booked on any hotel of the hold
    rep("""            $e->set('tbaRates', $gpar->get('tbaRates'));
            $pr = json_decode((string) $gpar->get('tbaRates'), true);

            if (is_array($pr) && $pr) {
                $min = $pr;
            }""", """            $pr = $this->heldRates($gpar, (string) $e->get('packageId')) ?: []; /* HKHO324: the rates held for the hotel (package) chosen */
            $e->set('tbaRates', json_encode($pr));
            $pkgDiff = $gpar->get('packageId') !== $e->get('packageId');

            if ($pkgDiff && ($pkg->get('status') !== 'Opened' || ($pkg->get('agentClosed') && $this->user->isPortal()))) {
                throw new BadRequest('This hotel is not open for booking.');
            }

            if ($pr) {
                $min = $pr;
            }""")
    rep("""        if (empty($gpar)) {
            $avail =""", """        if (empty($gpar) || !empty($pkgDiff)) { /* HKHO324: another hotel of the hold needs seats of its own */
            $avail =""")
    rep("""|| $p->get('packageId') !== $e->get('packageId')) {
            throw new BadRequest('The seats you hold on this package are not open any more.');""", """|| $this->heldRates($p, (string) $e->get('packageId')) === null) {
            throw new BadRequest('The seats you hold on this package are not open any more.');""")
elif kind == 'reserve':
    rep("""try { r = JSON.parse(pb.tbaRates || '{}') || {}; } catch (x) {}""", """try { r = JSON.parse(pb.tbaRates || '{}') || {}; } catch (x) {} /* HKHO324 */ this.grOpts = Array.isArray(r.opts) ? r.opts : []; if (String(pb.packageId) !== String(this.gid)) { var oo = this.grOpts.filter(function (o) { return String(o.id) === String(this.gid); }.bind(this))[0]; r = (oo && oo.rates) || {}; }""")
    rep("""this.prToday = this.pr; this.pr = P; this.avail = parseInt(pb.seats, 10) || 0; this.grPb = pb; require(['custom:hk-grlock'], function (L) { this.GL = L; fin(); }.bind(this)); /* HKGR318 */""",
        """this.prToday = this.pr; this.pr = P; var pa = this.avail; this.avail = String(pb.packageId) !== String(this.gid) ? Math.max(0, Math.min(parseInt(pb.seats, 10) || 0, pa)) : (parseInt(pb.seats, 10) || 0); this.grPb = pb; /* HKGR318 */
                    if (!P.Adult[this.room]) { this.room = ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (m) { return P.Adult[m]; })[0] || this.room; }
                    var ids = this.grOpts.map(function (o) { return o.id; }), go = function () { require(['custom:hk-grlock'], function (L) { this.GL = L; fin(); }.bind(this)); }.bind(this);
                    if (ids.length > 1) { Espo.Ajax.getRequest('CPackage', {maxSize: 200, select: 'seatsLeft,status', where: [{type: 'in', attribute: 'id', value: ids}]}).then(function (rr) { this.grSeats = {}; (rr.list || []).forEach(function (x) { this.grSeats[x.id] = x; }.bind(this)); go(); }.bind(this), go); } else { go(); }""")
    # the hotel table above the passengers
    rep("""                if (this.prToday) { var hp = this.pr, held""", """                if (this.grOpts && this.grOpts.length > 1 && this.grPb) { /* HKHO324: the hotels of this flight, each with the rates held on the day */
                    var pn = function (v) { v = parseFloat(v); return v > 0 ? v.toLocaleString('en-US') : '-'; }, need = Math.max(1, this.pax.length);
                    var hrows = this.grOpts.map(function (o) {
                        var own = String(o.id) === String(self.grPb.packageId), sel = String(o.id) === String(self.gid), sk = (self.grSeats || {})[o.id], left = sk ? (parseInt(sk.seatsLeft, 10) || 0) : 0;
                        var bad = !own && (!sk || sk.status !== 'Opened' || left < need), rt = o.rates || {};
                        return '<tr data-hopt="' + e(o.id) + '"' + (bad ? ' style="opacity:.5"' : ' style="cursor:pointer' + (sel ? ';background:#fff4d6;font-weight:700' : '') + '"') + '><td><span style="display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #b8892b;vertical-align:middle;' + (sel ? 'background:#b8892b' : '') + '"></span></td><td>' + e(o.mk) + (o.mkN ? ' &middot; ' + o.mkN + ' n' : '') + (o.mk2 ? ' + ' + e(o.mk2) + (o.mk2N ? ' &middot; ' + o.mk2N + ' n' : '') : '') + '</td><td>' + e(o.md) + (o.mdN ? ' &middot; ' + o.mdN + ' n' : '') + '</td><td>' + pn(rt.adultSharing) + '</td><td>' + pn(rt.adultTriple) + '</td><td>' + pn(rt.adultQuad) + '</td><td>' + (own ? 'held' : (bad ? 'not enough seats' : left + ' seats')) + '</td></tr>';
                    }).join('');
                    var th = 'style="background:#0b2a5b;color:#f3d98b;text-align:left;padding:6px 10px;font-size:11px;letter-spacing:.8px"';
                    $r.find('h4').filter(function () { return /^Passengers/.test($(this).text()); }).first().before('<h4>Hotel</h4><div class="card"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th ' + th + '></th><th ' + th + '>MAKKAH HOTEL</th><th ' + th + '>MADINAH HOTEL</th><th ' + th + '>SHARING</th><th ' + th + '>TRIPLE</th><th ' + th + '>QUAD</th><th ' + th + '>SEATS</th></tr>' + hrows + '</table><div style="font-size:12px;color:#64748b;margin-top:6px">Every hotel of this flight with the rates held on the day (adult, per person). Choose the hotel for these passengers.</div></div>');
                    $r.find('[data-hopt]').on('click', function () { var id = String($(this).data('hopt')); if (id === String(self.gid) || $(this).css('opacity') === '0.5') { return; } self.gid = id; self.load(); });
                }
                if (this.prToday) { var hp = this.pr, held""")
open(path, 'w', encoding='utf-8').write(s + ('\n/* HKHO324 */\n' if kind == 'reserve' else '\n// HKHO324\n'))
print('patched', kind)
