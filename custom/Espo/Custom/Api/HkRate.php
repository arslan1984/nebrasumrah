<?php

namespace Espo\Custom\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Core\Utils\Config\ConfigWriter;
use Espo\Custom\Classes\HotelKurki\Accounting\ExchangeRates;
use Espo\Entities\User;

/**
 * GET    /HkRate          : the SAR -> PKR rate list, today's rate, the next change (everyone signed in, read only)
 * POST   /HkRate          : {from: YYYY-MM-DD, rate, note}  add or replace a rate that starts today or later (admin)
 * DELETE /HkRate/:from    : cancel a rate that has not started yet (admin)
 * A rate that has started is locked: it can no longer be changed or removed.
 */
class HkRate implements Action
{
    public function __construct(private Config $config, private ConfigWriter $writer, private User $user) {}

    public function process(Request $request): Response
    {
        $method = strtoupper($request->getMethod());
        $today = date('Y-m-d');
        $list = ExchangeRates::all($this->config);

        if ($method !== 'GET') {
            if (!$this->user->isAdmin()) {
                throw new Forbidden();
            }

            if ($method === 'POST') {
                $b = $request->getParsedBody();
                $from = (string) ($b->from ?? '');
                $rate = round((float) ($b->rate ?? 0), 4);

                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !checkdate((int) substr($from, 5, 2), (int) substr($from, 8, 2), (int) substr($from, 0, 4))) {
                    throw new BadRequest('Enter the start date');
                }

                if ($rate <= 0 || $rate > 100000) {
                    throw new BadRequest('Enter the rate');
                }

                if ($from < $today) {
                    throw new BadRequest('A rate cannot start in the past');
                }

                foreach ($list as $r) {
                    if ($r['from'] === $from && $r['from'] <= $today) {
                        throw new BadRequest('The rate of that date has already started and is locked');
                    }
                }

                $list = array_values(array_filter($list, fn($r) => $r['from'] !== $from));
                $list[] = ['from' => $from, 'rate' => $rate, 'note' => mb_substr(trim((string) ($b->note ?? '')), 0, 80), 'by' => (string) $this->user->get('userName'), 'at' => date('Y-m-d H:i:s')];
            } elseif ($method === 'DELETE') {
                $from = (string) $request->getRouteParam('from');

                foreach ($list as $r) {
                    if ($r['from'] === $from && $r['from'] <= $today) {
                        throw new BadRequest('A rate that has started is locked');
                    }
                }

                $list = array_values(array_filter($list, fn($r) => $r['from'] !== $from));
            } else {
                throw new BadRequest();
            }

            usort($list, fn($a, $b) => strcmp($a['from'], $b['from']));
            $this->writer->set(ExchangeRates::KEY, $list);
            $this->writer->save();
        }

        $current = null;
        $next = null;

        foreach ($list as $r) {
            if ($r['from'] <= $today) {
                $current = $r;
            } elseif (!$next) {
                $next = $r;
            }
        }

        return ResponseComposer::json(['today' => $today, 'rates' => $list, 'current' => $current ? $current['rate'] : null, 'next' => $next]);
    }
}
