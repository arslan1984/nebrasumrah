<?php

namespace Espo\Custom\Hooks\CGroupBooking;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Checks seats, prices the passengers from the group's open seats and sets the hold expiry from the group's On Hold rule. */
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

        $group = $e->get('groupId') ? $this->em->getEntityById('CAirGroup', $e->get('groupId')) : null;

        if (!$group) {
            throw new BadRequest('Select a group.');
        }

        if ($group->get('status') !== 'Opened') {
            throw new BadRequest('Seats are not open for this group.');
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
        }

        $open = 0;
        $best = null;

        foreach ($this->em->getRDBRepository('CSeatLot')->where(['groupId' => $group->getId()])->find() as $lot) {
            $open += (int) $lot->get('seatsOpened');

            if ($best === null || (float) $lot->get('adultPrice') < (float) $best->get('adultPrice')) {
                $best = $lot;
            }
        }

        $booked = 0;

        foreach ($this->em->getRDBRepository('CGroupBooking')->where(['groupId' => $group->getId(), 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            $booked += (int) $b->get('seats');
        }

        $avail = $open - $booked;

        if (count($pax) > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        $adult = $best ? (float) $best->get('adultPrice') : 0.0;
        $child = $best && $best->get('childPrice') !== null ? (float) $best->get('childPrice') : $adult;
        $infant = $best && $best->get('infantPrice') !== null ? (float) $best->get('infantPrice') : $adult;
        $total = 0.0;

        foreach ($pax as $i => $p) {
            $t = (string) ($p['type'] ?? 'Adult');
            $price = $t === 'Child' ? $child : ($t === 'Infant' ? $infant : $adult);
            $pax[$i]['price'] = $price;
            $total += $price;
        }

        $e->set('passengers', json_encode($pax));
        $e->set('seats', count($pax));
        $e->set('totalAmount', $total);
        $e->set('status', 'On Hold');

        $max = 100000;

        foreach ($this->em->getRDBRepository('CGroupBooking')->select(['name'])->find() as $b) {
            if (ctype_digit((string) $b->get('name'))) {
                $max = max($max, (int) $b->get('name'));
            }
        }

        $e->set('name', (string) ($max + 1));

        $now = time();
        $legs = json_decode((string) $group->get('outbound'), true);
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

        if ($dep !== null && $group->get('onHoldRuleId')) {
            $rule = $this->em->getEntityById('CHoldRule', $group->get('onHoldRuleId'));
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

        $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $expiry));
    }
}
