<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/** Transport report: ?entryPoint=transportReport&from=..&to=..&status=..&confirmed=Yes|No */
class TransportReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('TransportReport') || !$this->acl->checkScope('CTransport', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), date('Y-m-d', strtotime($today . ' +7 days')));

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $status = (string) $request->getQueryParam('status');
        $confirmed = (string) $request->getQueryParam('confirmed');
        $where = ['travelDate>=' => $from, 'travelDate<=' => $to];

        if (in_array($status, ['Planned', 'Confirmed', 'Completed', 'Cancelled'], true)) {
            $where['status'] = $status;
        }

        if (in_array($confirmed, ['Yes', 'No'], true)) {
            $where['confirmed'] = $confirmed;
        }

        $rows = [];
        $pax = 0;
        $open = 0;

        foreach ($this->entityManager->getRDBRepository('CTransport')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CTransport'))->order('travelDate')->order('pickupTime')->find() as $t) {
            $rows[] = [(string) $t->get('travelDate'), (string) $t->get('pickupTime'), (string) $t->get('name'), (string) $t->get('serviceType'), (string) ($t->get('route') ?: trim($t->get('pickupLocation') . ' → ' . $t->get('dropoffLocation'))), (string) $t->get('vehicleType'), (string) $t->get('vehicleNumber'), trim($t->get('driverName') . ' ' . $t->get('driverPhone')), (int) $t->get('passengers'), (string) $t->get('status'), (string) $t->get('confirmed')];

            if ($t->get('status') !== 'Cancelled') {
                $pax += (int) $t->get('passengers');
            }

            if ($t->get('confirmed') !== 'Yes' && !in_array($t->get('status'), ['Cancelled', 'Completed'], true)) {
                $open++;
            }
        }

        P::send($response, [
            'title' => 'Transport report — ' . date('d M Y', strtotime($from)) . ' to ' . date('d M Y', strtotime($to)),
            'entry' => 'transportReport',
            'csv' => (bool) $request->getQueryParam('csv'),
            'csvName' => 'transport-report-' . $from . '-to-' . $to,
            'filters' => [
                ['from', 'From', 'date', [], $from], ['to', 'To', 'date', [], $to],
                ['status', 'Status', 'select', ['' => 'All statuses', 'Planned' => 'Planned', 'Confirmed' => 'Confirmed', 'Completed' => 'Completed', 'Cancelled' => 'Cancelled'], $status],
                ['confirmed', 'Confirmed', 'select', ['' => 'Confirmed or not', 'Yes' => 'Confirmed', 'No' => 'Not confirmed'], $confirmed],
            ],
            'cards' => [[count($rows), 'Trips'], [$pax, 'Passengers'], [$open, 'Not confirmed yet']],
            'head' => ['Date', 'Time', 'Transport', 'Service', 'Route', 'Vehicle', 'Vehicle no.', 'Driver', 'Pax', 'Status', 'Confirmed'],
            'rows' => $rows,
            'right' => [8],
            'note' => 'Prices and costs are not shown here; they are handled by the accounts department.',
        ]);
    }
}
