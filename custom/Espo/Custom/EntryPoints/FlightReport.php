<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/** Flight report from the vouchers: ?entryPoint=flightReport&from=..&to=..&dir=dep|ret|all&airline=XX */
class FlightReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('FlightReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), date('Y-m-d', strtotime($today . ' +30 days')));

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $dir = in_array($request->getQueryParam('dir'), ['dep', 'ret'], true) ? $request->getQueryParam('dir') : 'all';
        $airline = (string) $request->getQueryParam('airline');
        $rows = [];
        $airlines = [];
        $pax = 0;

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where(['status!=' => 'Cancelled'])->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->find() as $v) {
            foreach (['dep' => ['departureFlight', 'departureFlightNo', 'departureSector', 'depDepartureAt', 'depArrivalAt', 'Departure'], 'ret' => ['returnFlight', 'returnFlightNo', 'returnSector', 'retDepartureAt', 'retArrivalAt', 'Return']] as $k => [$fa, $fn, $fs, $fd, $fr, $label]) {
                $code = (string) $v->get($fa);
                $at = (string) $v->get($fd);
                $day = substr($at, 0, 10);

                if ($code === '' && $day === '') {
                    continue;
                }

                $airlines[$code] = $code;

                if (($dir !== 'all' && $dir !== $k) || ($airline !== '' && $airline !== $code) || $day < $from || $day > $to) {
                    continue;
                }

                $rows[] = [$day, substr($at, 11, 5), $label, trim($code . ' ' . $v->get($fn)), (string) $v->get($fs), substr((string) $v->get($fr), 0, 16), (string) $v->get('name'), (string) $v->get('familyHead'), (int) $v->get('pax'), (string) $v->get('agentName')];
                $pax += (int) $v->get('pax');
            }
        }

        usort($rows, fn ($a, $b) => [$a[0], $a[1]] <=> [$b[0], $b[1]]);
        ksort($airlines);

        P::send($response, [
            'title' => 'Flight report — ' . date('d M Y', strtotime($from)) . ' to ' . date('d M Y', strtotime($to)),
            'entry' => 'flightReport',
            'csv' => (bool) $request->getQueryParam('csv'),
            'csvName' => 'flight-report-' . $from . '-to-' . $to,
            'filters' => [
                ['from', 'From', 'date', [], $from], ['to', 'To', 'date', [], $to],
                ['dir', 'Direction', 'select', ['all' => 'Departures & returns', 'dep' => 'Departures only', 'ret' => 'Returns only'], $dir],
                ['airline', 'Airline', 'select', ['' => 'All airlines'] + array_filter($airlines), $airline],
            ],
            'cards' => [[count($rows), 'Flights'], [$pax, 'Passengers']],
            'head' => ['Date', 'Time', 'Type', 'Flight', 'Sector', 'Arrival', 'Voucher', 'Family head', 'Pax', 'Agent'],
            'rows' => $rows,
            'right' => [8],
            'note' => 'Taken from the flight details of every voucher that is not cancelled.',
        ]);
    }
}
