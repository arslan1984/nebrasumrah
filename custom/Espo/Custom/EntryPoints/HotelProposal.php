<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\Custom\Classes\HotelKurki\HotelFallback;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Staff answer to a "hotel full" proposal on a voucher.
 *   ?entryPoint=hotelProposal&voucher=<id>&do=accept&hotel=<hotelId>&price=new|orig
 *   ?entryPoint=hotelProposal&voucher=<id>&do=reject
 * accept: the hotel line moves to the chosen hotel (same city), rates of the new hotel apply (price=new) or the original
 *         selling rate is kept (price=orig), the voucher gets the status it was meant to have (Approved) and the booking
 *         is made. reject: the proposal is closed, the voucher stays Pending.
 */
class HotelProposal implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private User $user, private HotelFallback $fallback) {}

    public function run(Request $request, Response $response): void
    {
        $voucher = $this->entityManager->getEntityById('CHotelVoucher', (string) $request->getQueryParam('voucher'));

        if (!$voucher) {
            throw new NotFound();
        }

        if (!$this->acl->checkEntityEdit($voucher)) {
            throw new Forbidden();
        }

        $proposal = json_decode((string) $voucher->get('hotelProposal'), true);

        if (!is_array($proposal) || ($proposal['status'] ?? '') !== 'open') {
            throw new BadRequest('There is no open hotel proposal on this voucher.');
        }

        $do = (string) $request->getQueryParam('do');
        $by = (string) $this->user->get('name');
        $msg = '';

        if ($do === 'reject') {
            $proposal['status'] = 'rejected';
            $proposal['by'] = $by;
            $proposal['at'] = date('Y-m-d H:i:s');
            $voucher->set('hotelProposal', json_encode($proposal, JSON_UNESCAPED_UNICODE));
            $voucher->set('description', trim('HOTEL FULL: proposal rejected by ' . $by . ' on ' . date('d M Y H:i') . ' - voucher stays Pending.' . "\n" . (string) $voucher->get('description')));
            $this->entityManager->saveEntity($voucher);
            $msg = 'Proposal rejected. The voucher stays Pending.';
        } elseif ($do === 'accept') {
            $hotelId = (string) $request->getQueryParam('hotel');
            $keepOriginal = (string) $request->getQueryParam('price') === 'orig';
            $rows = json_decode((string) $voucher->get('accommodation'), true);
            $rows = is_array($rows) ? $rows : [];
            $lines = [];

            foreach ($proposal['items'] as $k => $item) {
                if (!empty($item['done'])) {
                    continue;
                }

                $option = null;

                foreach ($item['options'] as $o) {
                    if ($o['hotelId'] === $hotelId) {
                        $option = $o;
                    }
                }

                if (!$option) {
                    continue;
                }

                $hotel = $this->entityManager->getEntityById('CHotel', $hotelId);

                foreach ($rows as $i => $row) {
                    $same = ($item['rowId'] !== '' && (string) ($row['id'] ?? '') === $item['rowId'])
                        || ($item['rowId'] === '' && (string) ($row['hotelId'] ?? '') === $item['hotelId'] && substr((string) $row['checkIn'], 0, 10) === $item['checkIn']);

                    if (!$same) {
                        continue;
                    }

                    $rows[$i]['hotelId'] = $hotelId;
                    $rows[$i]['hotelName'] = (string) $hotel->get('name');
                    $rows[$i]['rateSelling'] = $keepOriginal && $item['originalRate'] > 0 ? $item['originalRate'] : '';
                    $rows[$i]['rateBuying'] = '';
                    $rows[$i]['confirmationNo'] = '';
                    $rows[$i]['roomNumbers'] = '';
                }

                $proposal['items'][$k]['done'] = true;
                $proposal['items'][$k]['chosen'] = $hotelId;
                $lines[] = sprintf(
                    'HOTEL CHANGED: %s - guests moved from %s to %s (%s to %s) because %s is fully booked. Accepted by %s on %s; price: %s.',
                    (string) $voucher->get('name'),
                    $item['hotelName'],
                    (string) $hotel->get('name'),
                    $item['checkIn'],
                    $item['checkOut'],
                    $item['hotelName'],
                    $by,
                    date('d M Y H:i'),
                    $keepOriginal ? 'original rate kept (' . $item['originalRate'] . ' ' . $item['currency'] . ' per night, difference absorbed)' : 'new hotel rate (' . ($option['diffTotal'] === null ? 'difference not known' : ($option['diffTotal'] >= 0 ? '+' : '') . $option['diffTotal'] . ' ' . $item['currency'] . ' in total') . ')'
                );
            }

            if (!$lines) {
                throw new BadRequest('That hotel is not one of the proposed hotels.');
            }

            $allDone = !array_filter($proposal['items'], fn($i) => empty($i['done']));
            $proposal['status'] = $allDone ? 'accepted' : 'open';
            $proposal['by'] = $by;
            $proposal['at'] = date('Y-m-d H:i:s');

            $voucher->set('accommodation', json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
            $voucher->set('hotelProposal', json_encode($proposal, JSON_UNESCAPED_UNICODE));
            $voucher->set('description', trim(implode("\n", $lines) . "\n" . (string) $voucher->get('description')));

            if ($allDone) {
                $voucher->set('status', (string) ($proposal['wanted'] ?? 'Approved'));
            }

            $this->entityManager->saveEntity($voucher);
            $this->fallback->alertStaff($voucher, implode(' ', $lines));
            $msg = $allDone ? 'Hotel changed. The voucher is ' . $voucher->get('status') . ' again and the booking is made.' : 'Hotel changed for this stay. Another stay still needs an answer.';
        } else {
            throw new BadRequest();
        }

        $response->setHeader('Content-Type', 'application/json');
        $response->writeBody(json_encode(['ok' => true, 'message' => $msg]));
    }
}
