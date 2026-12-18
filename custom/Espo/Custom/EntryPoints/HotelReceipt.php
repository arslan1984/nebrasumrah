<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\Custom\Classes\HotelKurki\Accounting\Quote;
use Espo\ORM\EntityManager;
use Espo\Custom\Classes\HotelKurki\Office\Brand;

/** Final price receipt of an Approved voucher (A4): ?entryPoint=hotelReceipt&id=<voucher id> */
class HotelReceipt implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private Quote $quote, private \Espo\Entities\User $user) {}

    private function portalOwns($v): bool
    {
        $ids = [];
        $a = $this->user->get('accountId');
        if ($a) { $ids[] = $a; }
        foreach ($this->entityManager->getRDBRepository('User')->getRelation($this->user, 'accounts')->find() as $acc) { $ids[] = $acc->getId(); }
        $cid = $this->user->get('contactId');
        if ($cid && ($c = $this->entityManager->getEntityById('Contact', $cid)) && $c->get('accountId')) { $ids[] = $c->get('accountId'); }

        return $v->get('accountId') && in_array($v->get('accountId'), $ids, true);
    }

    public function run(Request $request, Response $response): void
    {
        $id = (string) $request->getQueryParam('id');
        $v = $id ? $this->entityManager->getEntityById('CHotelVoucher', $id) : null;

        if (!$v) {
            throw new NotFound();
        }

        if ($this->user->isPortal() ? !$this->portalOwns($v) : !$this->acl->checkEntityRead($v)) {
            throw new Forbidden();
        }

        $hkB = Brand::of($this->entityManager, $v);
        $e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
        $response->setHeader('Content-Type', 'text/html; charset=utf-8');

        if ($v->get('status') !== 'Approved') {
            $response->writeBody('<!doctype html><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><body style="font-family:Arial;padding:40px"><h2>Receipt not available</h2><p>The receipt can be printed after the voucher is <b>Approved</b>.</p></body>');

            return;
        }

        $q = $this->quote->saved($id);
        $cur = $q['currency'];
        $n = fn(float $x) => number_format($x, 2);
        $rows = '';

        foreach (['hotel' => 'Hotel accommodation', 'transport' => 'Transport', 'visa' => 'Visa', 'other' => 'Other services'] as $g => $title) {
            if (!$q[$g]) {
                continue;
            }

            $rows .= '<tr class="grp"><td colspan="3">' . $title . '</td></tr>';

            foreach ($q[$g] as $l) {
                $rows .= '<tr><td>' . $e($l['label']) . '</td><td class="d">' . $e($l['detail']) . '</td><td class="r">' . $n($l['amount']) . '</td></tr>';
            }
        }

        $stays = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $id])->order('checkIn')->find() as $s) {
            $stays[] = $s;
        }

        $first = $stays ? substr((string) $stays[0]->get('checkIn'), 0, 10) : '';
        $last = $stays ? substr((string) end($stays)->get('checkOut'), 0, 10) : '';
        $d = fn($x) => $x ? date('d M Y', strtotime($x)) : '–';
        $info = fn($l, $val) => '<div><small>' . $l . '</small><b>' . $e($val ?: '–') . '</b></div>';
        $status = $q['balance'] <= 0.005 ? 'PAID IN FULL' : ($q['paid'] > 0 ? 'PARTLY PAID' : 'UNPAID');

        $response->writeBody('<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Receipt ' . $e($v->get('name')) . '</title><style>
@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Segoe UI,Arial,sans-serif;color:#13233b;margin:0;font-size:13px}
.pg{max-width:760px;margin:0 auto;padding:10px}.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #d9b25f;padding-bottom:10px}
.hd img{height:54px}.hd h1{margin:0;font-size:24px;letter-spacing:.06em;color:#0a2c55}.hd small{color:#6b7f9b;display:block;text-align:right}
.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0;padding:12px;background:#f3f7fc;border-radius:8px}
.meta small{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#6b7f9b}.meta b{font-size:13px}
table{width:100%;border-collapse:collapse}td{padding:7px 8px;border-bottom:1px solid #e3eaf4}td.r{text-align:right;font-weight:700;white-space:nowrap}td.d{color:#6b7f9b;font-size:12px}
tr.grp td{background:#0a2c55;color:#fff;font-weight:700;letter-spacing:.04em;padding:5px 8px}
.tot{margin-top:12px;margin-left:auto;width:55%}.tot div{display:flex;justify-content:space-between;padding:6px 10px}.tot .big{background:#0a2c55;color:#fff;font-size:16px;font-weight:800;border-radius:6px}
.stamp{display:inline-block;margin-top:10px;padding:6px 18px;border:3px solid ' . ($q['balance'] <= 0.005 ? '#1b8a5a' : '#c62828') . ';color:' . ($q['balance'] <= 0.005 ? '#1b8a5a' : '#c62828') . ';font-weight:800;border-radius:6px;transform:rotate(-4deg)}
.ft{margin-top:26px;text-align:center;font-size:11px;letter-spacing:.14em;color:#0a2c55;font-weight:700;border-top:1px solid #d9b25f;padding-top:8px}
.bar{padding:10px;text-align:center}.bar button{padding:8px 18px;background:#0a2c55;color:#fff;border:0;border-radius:6px;cursor:pointer}@media print{.bar{display:none}}
</style></head><body><div class="bar"><button onclick="window.print()">Print receipt</button></div><div class="pg">
<div class="hd"><div><img src="?entryPoint=LogoImage&size=large" alt="" onerror="this.style.display=\'none\'"></div><div><h1>NEBRAS</h1><small>Booking receipt · final price</small></div></div>
' . ($hkB ? '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><img src="' . $hkB['logo'] . '" alt="" style="height:12mm" onerror="this.style.display=\'none\'"><b style="color:#0a2c55;letter-spacing:.06em">' . $e($hkB['name']) . '</b></div>' : '') . '
<div class="meta">' . $info('Voucher no', $v->get('name')) . $info('Date', $d(date('Y-m-d'))) . $info('Agent', $v->get('agentName') ?: 'Direct Customers')
            . $info('Family head', $v->get('familyHead')) . $info('Guests', (string) ($v->get('pax') ?: '')) . $info('Stay', $d($first) . ' → ' . $d($last)) . '</div>
<table>' . $rows . '</table>
<div class="tot"><div><span>Total price</span><b>' . $cur . ' ' . $n($q['subtotal']) . '</b></div><div><span>Received</span><b>' . $cur . ' ' . $n($q['paid']) . '</b></div><div class="big"><span>Balance due</span><span>' . $cur . ' ' . $n(max(0, $q['balance'])) . '</span></div></div>
<div style="text-align:right"><span class="stamp">' . $status . '</span></div>
<div class="ft">NEBRAS · QUALITY STAYS · BETTER JOURNEYS</div></div></body></html>');
    }
}
