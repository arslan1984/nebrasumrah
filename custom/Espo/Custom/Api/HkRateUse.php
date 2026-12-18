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
        $isRev = str_starts_with((string) $c->get('changeNote'), 'REVISED BY');

        /* a revised row only belongs to lines created after the revision; lines made before it were priced with the OLD row
           (even for nights after the change date), so they are counted on the old row */
        $minMade = $isRev ? (string) ($c->get('activeFrom') ?: $c->get('createdAt')) : '';
        $windows = [[$f, $endEx, '', $minMade]];

        if ($t !== '9999-12-31') {
            $next = date('Y-m-d', strtotime($t . ' +1 day'));

            foreach ($this->em->getRDBRepository('CRateCard')->where(['hotelId' => $hid, 'kind' => 'Selling', 'effectiveFrom' => $next])->find() as $sx) {
                if (str_starts_with((string) $sx->get('changeNote'), 'REVISED BY') && !$sx->get('activeFrom')) {
                    $sTo = (string) ($sx->get('effectiveTo') ?: '9999-12-31');
                    $windows[] = [$next, $sTo === '9999-12-31' ? $sTo : date('Y-m-d', strtotime($sTo . ' +1 day')), (string) $sx->get('createdAt'), ''];
                }
            }
        }

        if (!isset($this->stays[$hid])) {
            $this->stays[$hid] = iterator_to_array($this->em->getRDBRepository('CVoucherStay')->where(['hotelId' => $hid])->order('checkIn')->find(), false);
        }

        $rows = [];
        $ids = [];
        $nights = 0;
        $total = 0.0;
        $af = (string) $c->get('activeFrom');
        $lk = (string) $c->get('lockedAt');

        foreach ($this->stays[$hid] as $s) {
            $ci = (string) $s->get('checkIn');
            $co = (string) $s->get('checkOut');

            if ($ci === '' || $co === '') {
                continue;
            }

            $v = $this->voucher((string) $s->get('voucherId'));

            if (!$v || (string) $v->get('status') === 'Cancelled') {
                continue;
            }

            $made = (string) ($s->get('createdAt') ?: $v->get('createdAt'));

            if (($af !== '' && $made < $af) || ($lk !== '' && $made > $lk)) {
                continue;
            }

            $n = 0;

            foreach ($windows as [$wf, $wEx, $madeBefore, $madeFrom]) {
                if (($madeBefore !== '' && $made >= $madeBefore) || ($madeFrom !== '' && $made < $madeFrom)) {
                    continue;
                }

                $start = max($ci, $wf);
                $stop = min($co, $wEx);
                $k = (int) round((strtotime($stop) - strtotime($start)) / 86400);

                if ($k > 0) {
                    $n += $k;
                }
            }

            if ($n <= 0) {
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
