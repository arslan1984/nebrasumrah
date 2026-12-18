<?php

namespace Espo\Custom\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;
use Espo\Entities\User;

/**
 * GET /HkRateUse?ids=<rateCardId,...>  : for each rate row, how many vouchers and nights fall in it (admin, read only)
 * GET /HkRateUse?id=<rateCardId>       : the vouchers behind one rate row
 * A voucher counts for a rate row when one of its hotel lines is for that hotel and has nights inside the dates of the row.
 * Cancelled vouchers are left out.
 */
class HkRateUse implements Action
{
    private array $vc = [];
    private array $stays = [];

    public function __construct(private EntityManager $em, private User $user) {}

    public function process(Request $request): Response
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $one = (string) $request->getQueryParam('id');

        if ($one !== '') {
            return ResponseComposer::json($this->detail($one));
        }

        $out = [];

        foreach (array_slice(array_filter(explode(',', (string) $request->getQueryParam('ids'))), 0, 200) as $id) {
            $d = $this->detail($id);
            $out[$id] = ['vouchers' => $d['vouchers'], 'nights' => $d['nights']];
        }

        return ResponseComposer::json($out);
    }

    private function voucher(string $id)
    {
        if (!array_key_exists($id, $this->vc)) {
            $this->vc[$id] = $this->em->getEntityById('CHotelVoucher', $id);
        }

        return $this->vc[$id];
    }

    private function detail(string $cardId): array
    {
        $empty = ['rows' => [], 'vouchers' => 0, 'nights' => 0, 'total' => 0];
        $c = $this->em->getEntityById('CRateCard', $cardId);

        if (!$c || !$c->get('hotelId') || !$c->get('effectiveFrom')) {
            return $empty;
        }

        $hid = (string) $c->get('hotelId');
        $f = (string) $c->get('effectiveFrom');
        $t = (string) ($c->get('effectiveTo') ?: '9999-12-31');
        $endEx = $t === '9999-12-31' ? '9999-12-31' : date('Y-m-d', strtotime($t . ' +1 day'));

        if (!isset($this->stays[$hid])) {
            $this->stays[$hid] = iterator_to_array($this->em->getRDBRepository('CVoucherStay')->where(['hotelId' => $hid])->order('checkIn')->find(), false);
        }

        $rows = [];
        $ids = [];
        $nights = 0;
        $total = 0.0;

        foreach ($this->stays[$hid] as $s) {
            $ci = (string) $s->get('checkIn');
            $co = (string) $s->get('checkOut');

            if ($ci === '' || $co === '') {
                continue;
            }

            $start = max($ci, $f);
            $stop = min($co, $endEx);
            $n = (int) round((strtotime($stop) - strtotime($start)) / 86400);

            if ($n <= 0) {
                continue;
            }

            $v = $this->voucher((string) $s->get('voucherId'));

            if (!$v || (string) $v->get('status') === 'Cancelled') {
                continue;
            }

            /* a row revised "for vouchers created from a moment" only counts the lines created inside its moments */
            $made = (string) ($s->get('createdAt') ?: $v->get('createdAt'));
            $af = (string) $c->get('activeFrom');
            $lk = (string) $c->get('lockedAt');

            if (($af !== '' && $made < $af) || ($lk !== '' && $made > $lk)) {
                continue;
            }

            $rate = (float) $s->get('rateSelling');
            $rooms = max(1, (int) $s->get('rooms'));
            $ids[(string) $s->get('voucherId')] = 1;
            $nights += $n;
            $total += $rate * $n * $rooms;
            $rows[] = [
                'voucherId' => $v->getId(), 'voucher' => (string) $v->get('name'), 'familyHead' => (string) $v->get('familyHead'), 'agent' => (string) $v->get('agentName'),
                'checkIn' => $ci, 'checkOut' => $co, 'nights' => $n, 'stayNights' => (int) round((strtotime($co) - strtotime($ci)) / 86400),
                'roomType' => (string) $s->get('roomType'), 'rooms' => $rooms, 'rate' => $rate, 'status' => (string) $v->get('status'),
            ];
        }

        return ['rows' => $rows, 'vouchers' => count($ids), 'nights' => $nights, 'total' => round($total, 2), 'from' => $f, 'to' => $c->get('effectiveTo') ?: '', 'hotel' => (string) $c->get('hotelName')];
    }
}
