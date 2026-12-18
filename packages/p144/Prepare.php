<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Checks seats, prices passengers from the package's open-seat prices (by room type) and sets the hold expiry from the package's On Hold rule. */
class Prepare implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        if (!$e->isNew()) {
            if ($e->isAttributeChanged('status') && $e->get('status') === 'Confirmed' && !$e->get('confirmedAt')) {
                $e->set('confirmedAt', gmdate('Y-m-d H:i:s'));
            }

            return;
        }

        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg) {
            throw new BadRequest('Select a package.');
        }

        if ($pkg->get('status') !== 'Opened') {
            throw new BadRequest('Seats are not open for this package.');
        }

        if (!$e->get('agentId')) {
            throw new BadRequest('Select an agent.');
        }

        $pax = json_decode((string) $e->get('passengers'), true);
        $pax = is_array($pax) ? array_values(array_filter($pax, fn($p) => is_array($p))) : [];

        if (!$pax) {
            throw new BadRequest('Add at least one passenger.');
        }

        foreach ($pax as $i => $p) {
            if (trim((string) ($p['name'] ?? '')) === '' || trim((string) ($p['passport'] ?? '')) === '') {
                throw new BadRequest('Passenger ' . ($i + 1) . ': name and passport are required.');
            }

            /* bookings from the new passenger form carry separate name / surname / passport expiry: double-check them here too */
            if (array_key_exists('givenName', $p)) {
                $w = 'Passenger ' . ($i + 1) . ': ';

                if (!preg_match("/^[A-Z][A-Z' \-]*$/", strtoupper(trim((string) $p['givenName']))) || !preg_match("/^[A-Z][A-Z' \-]*$/", strtoupper(trim((string) ($p['surname'] ?? ''))))) {
                    throw new BadRequest($w . 'name and surname must be letters only, exactly as on the passport.');
                }

                if (!preg_match('/^[A-Z0-9]{6,9}$/', strtoupper(trim((string) $p['passport'])))) {
                    throw new BadRequest($w . 'passport number must be 6 to 9 letters/digits.');
                }

                $x = (string) ($p['passportExpiry'] ?? '');

                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $x) || $x < date('Y-m-d')) {
                    throw new BadRequest($w . 'passport expiry date is missing or the passport has expired.');
                }

                /* the sharing type (Family / Male / Female) is no longer asked here: it is chosen when the hotel voucher is created */
            }
        }

        $open = 0;
        $min = [];
        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];

        foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $pkg->getId()])->find() as $lot) {
            $open += (int) $lot->get('seatsOpened');

            foreach ($rooms as $r) {
                foreach (['adult', 'child'] as $t) {
                    $v = (float) $lot->get($t . $r);

                    if ($v > 0 && (!isset($min[$t . $r]) || $v < $min[$t . $r])) {
                        $min[$t . $r] = $v;
                    }
                }
            }

            $iv = (float) $lot->get('infantPrice');

            if ($iv > 0 && (!isset($min['infant']) || $iv < $min['infant'])) {
                $min['infant'] = $iv;
            }
        }

        $now = time();
        $booked = 0;

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $pkg->getId(), 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            if ($b->get('status') === 'On Hold' && $b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < $now) {
                $b->set('status', 'Expired');
                $this->em->saveEntity($b, ['skipHooks' => true]);
                continue;
            }

            $booked += (int) $b->get('seats');
        }

        $avail = $open - $booked;

        if (count($pax) > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        $roe = (float) $pkg->get('roe');
        $e->set('roe', $roe > 0 ? $roe : null);
        $total = 0.0;
        $totalPkr = 0.0;
        $totalSar = 0.0;

        foreach ($pax as $i => $p) {
            $t = (string) ($p['type'] ?? 'Adult');
            $room = in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing';
            $pax[$i]['room'] = $room;

            /* HKPASS143: no passenger without a passport: the number and the date of birth must be there */
            if (!preg_match('/^[A-Z0-9]{6,9}$/', strtoupper((string) ($p['passport'] ?? ''))) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($p['dob'] ?? ''))) {
                throw new BadRequest('Passenger ' . ($i + 1) . ': add the passport. A booking needs the passport details of every passenger.');
            }

            /* HKBED140: the type follows the passport date of birth on the departure date, so it cannot be changed by hand: under 2 infant, 2 to 11 child (10 and above has the bed in the child price), 12 and above adult */
            $dob = (string) ($p['dob'] ?? '');
            $ref = substr((string) $pkg->get('departureDate'), 0, 10);
            if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $dm) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $ref, $rm)) {
                $age = (int) $rm[1] - (int) $dm[1] - (((int) $rm[2] < (int) $dm[2] || ((int) $rm[2] === (int) $dm[2] && (int) $rm[3] < (int) $dm[3])) ? 1 : 0);
                if ($age >= 0 && $age < 120) {
                    $t = $age < 2 ? 'Infant' : ($age < 12 ? 'Child' : 'Adult');
                    $pax[$i]['type'] = $t;
                }
            }
            $pax[$i]['bed'] = $t === 'Infant' ? 'No' : 'Yes';

            if ($t === 'Infant') {
                $price = $min['infant'] ?? 0.0;
            } else {
                $price = $min[($t === 'Child' ? 'child' : 'adult') . $room] ?? ($min['adult' . $room] ?? 0.0);
            }

            if ($price <= 0) {
                throw new BadRequest('No price is set for ' . $t . ' / ' . $room . '.');
            }

            /* ticket (and the margin) is PKR; visa, hotels and ziarat are SAR */
            $sar = 0.0;

            if ($roe > 0) {
                $pre = $t === 'Child' ? 'child' : 'adult';
                $sar = $t === 'Infant'
                    ? (float) $pkg->get('infantVisa')
                    : (float) $pkg->get($pre . 'Visa') + (float) $pkg->get($pre . 'Mk' . $room) + (float) $pkg->get($pre . 'Md' . $room) + (float) $pkg->get($pre . 'MkZiarat') + (float) $pkg->get($pre . 'MdZiarat');
            }

            $pkr = round($price - $sar * $roe, 2);

            if ($pkr < 0) {
                $pkr = 0.0;
                $sar = round($price / $roe, 2);
            }

            $pax[$i]['price'] = $price;
            $pax[$i]['pkr'] = $pkr;
            $pax[$i]['sar'] = round($sar, 2);
            $total += $price;
            $totalPkr += $pkr;
            $totalSar += round($sar, 2);
        }

        $e->set(['totalPkr' => round($totalPkr, 2), 'totalSar' => round($totalSar, 2)]);

        $e->set('passengers', json_encode($pax));
        $e->set('seats', count($pax));
        $e->set('totalAmount', $total);
        $direct = $e->get('status') === 'Confirmed';
        $e->set('status', $direct ? 'Confirmed' : 'On Hold');

        if ($direct) {
            $e->set('paidAmount', $e->get('paymentMethod') === 'On Account' ? 0 : $total);
            $e->set('confirmedAt', gmdate('Y-m-d H:i:s'));
        }

        $max = 200000;

        foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->find() as $b) {
            if (ctype_digit((string) $b->get('name'))) {
                $max = max($max, (int) $b->get('name'));
            }
        }

        $e->set('name', (string) ($max + 1));

        $legs = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($legs) && $legs ? $legs[0] : [];
        $dep = null;

        if (!empty($leg['depDate'])) {
            $dt = \DateTime::createFromFormat('Y-m-d H:i', $leg['depDate'] . ' ' . ($leg['depTime'] ?: '00:00'), new \DateTimeZone('Asia/Karachi'));
            $dep = $dt ? $dt->getTimestamp() : null;
        }

        if ($dep !== null && $dep <= $now) {
            throw new BadRequest('This flight has already departed.');
        }

        $holdMin = 120;

        if ($dep !== null && $pkg->get('onHoldRuleId')) {
            $rule = $this->em->getEntityById('CHoldRule', $pkg->get('onHoldRuleId'));
            $bands = $rule ? json_decode((string) $rule->get('bands'), true) : [];
            $hoursLeft = ($dep - $now) / 3600;

            foreach (is_array($bands) ? $bands : [] as $b) {
                $from = (float) ($b['from'] ?? 0);
                $to = ($b['to'] ?? '') === '' || ($b['to'] ?? null) === null ? INF : (float) $b['to'];

                if ($hoursLeft >= $from && $hoursLeft < $to) {
                    $holdMin = (int) ($b['holdH'] ?? 0) * 60 + (int) ($b['holdM'] ?? 0);
                    break;
                }
            }
        }

        $expiry = $now + $holdMin * 60;

        if ($dep !== null) {
            $expiry = min($expiry, $dep);
        }

        $e->set('holdExpiry', $direct ? null : gmdate('Y-m-d H:i:s', $expiry));
    }
}
