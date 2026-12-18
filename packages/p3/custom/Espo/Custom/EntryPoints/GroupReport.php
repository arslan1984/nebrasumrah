<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/**
 * HKP3 Group Reports: seats by airline, route or status.
 * ?entryPoint=groupReport&view=airline|route|status&from=..&to=..[&csv=1]
 */
class GroupReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CAirGroup', 'read')) {
            throw new Forbidden();
        }

        $money = $this->acl->checkScope('CAgentLedger', 'read');
        $today = P::today();
        $view = in_array($request->getQueryParam('view'), ['airline', 'route', 'status'], true) ? (string) $request->getQueryParam('view') : 'airline';
        $from = P::date($request->getQueryParam('from'), date('Y-m-d', strtotime($today . ' -30 days')));
        $to = P::date($request->getQueryParam('to'), date('Y-m-d', strtotime($today . ' +90 days')));

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $g = [];
        $t = ['n' => 0, 'seats' => 0, 'booked' => 0, 'held' => 0, 'left' => 0, 'paid' => 0.0, 'due' => 0.0];

        foreach ($this->entityManager->getRDBRepository('CAirGroup')->where(['departureDate>=' => $from, 'departureDate<=' => $to])->find() as $x) {
            $k = mb_strtoupper(trim((string) ($view === 'airline' ? $x->get('airlineName') : ($view === 'route' ? $x->get('route') : $x->get('status')))) ?: 'NOT SET');
            $g[$k] ??= ['n' => 0, 'seats' => 0, 'booked' => 0, 'held' => 0, 'left' => 0, 'paid' => 0.0, 'due' => 0.0];
            $v = ['n' => 1, 'seats' => (int) $x->get('totalSeats'), 'booked' => (int) $x->get('seatsBooked'), 'held' => (int) $x->get('seatsHeld'), 'left' => (int) $x->get('seatsLeft'), 'paid' => (float) $x->get('amountPaid'), 'due' => (float) $x->get('amountDue')];

            foreach ($v as $kk => $n) {
                $g[$k][$kk] += $n;
                $t[$kk] += $n;
            }
        }

        ksort($g);
        $head = [['airline' => 'Airline', 'route' => 'Route', 'status' => 'Status'][$view], 'Groups', 'Seats', 'Booked', 'Held', 'Left'];
        $rows = [];

        foreach ($g as $k => $x) {
            $r = [$k, (string) $x['n'], (string) $x['seats'], (string) $x['booked'], (string) $x['held'], (string) $x['left']];

            if ($money) {
                array_push($r, number_format($x['paid']), number_format($x['due']));
            }

            $rows[] = $r;
        }

        if ($money) {
            array_push($head, 'Paid', 'Due');
        }

        P::send($response, [
            'title' => 'Group Reports — By ' . ucfirst($view), 'entry' => 'groupReport',
            'filters' => [
                ['view', 'View', 'select', ['airline' => 'By airline', 'route' => 'By route', 'status' => 'By status'], $view],
                ['from', 'From', 'date', null, $from],
                ['to', 'To', 'date', null, $to],
            ],
            'cards' => [[(string) $t['n'], 'Groups'], [(string) $t['seats'], 'Seats'], [(string) $t['booked'], 'Booked'], [(string) $t['left'], 'Left']],
            'head' => $head, 'rows' => $rows, 'right' => $money ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5],
            'note' => 'Groups are counted by their departure date. Paid and due are shown only to users who can see the accounts.',
            'csv' => (bool) $request->getQueryParam('csv'), 'csvName' => 'Group_Report_' . $view,
        ]);
    }
}
