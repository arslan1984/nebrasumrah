<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\InjectableFactory;
use Espo\Core\Utils\Config;
use Espo\ORM\EntityManager;
use Espo\Custom\Classes\HotelKurki\UvLink;

/**
 * HKUV474: ?entryPoint=publicUv&b=<booking id>&k=<key>  : the approved booking (UV) in the Travel Voucher format, read only and without
 * a login (the QR of the printed voucher opens it). Passports show only their last 4 digits. The key is checked, the booking must be
 * approved (stage TV) and not cancelled, and the link must not be switched off. Every failure gives the same plain message.
 */
class PublicUv implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private EntityManager $em, private Config $config, private InjectableFactory $factory) {}

    private function msg(Response $response, string $text): void
    {
        $response->setStatus(404);
        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->setHeader('Cache-Control', 'private, no-store');
        $response->writeBody('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Voucher</title></head>'
            . '<body style="margin:0;font:16px Arial,sans-serif;background:#f5efdd;color:#0b2a5b"><div style="max-width:420px;margin:18vh auto;padding:24px;text-align:center;background:#fff;border:2px solid #d9b25f;border-radius:14px">'
            . '<div style="background:#0b2a5b;color:#f3d98b;padding:10px;border-radius:8px;margin-bottom:16px">Nebras Travel</div>' . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . '</div></body></html>');
    }

    public function run(Request $request, Response $response): void
    {
        $bk = preg_replace('/[^A-Za-z0-9]/', '', (string) $request->getQueryParam('b'));
        $k = preg_replace('/[^a-f0-9]/', '', (string) $request->getQueryParam('k'));
        $no = 'This voucher is not available.';

        $cd = preg_replace('/[^a-z0-9]/', '', strtolower((string) $request->getQueryParam('c'))); /* HKQS485 */

        if ($cd !== '') {
            $bk = UvLink::resolve($this->config, $cd);
            $good = $bk !== '';
        } else {
            $good = UvLink::ok($this->config, $bk, $k);
        }

        if (!$good || UvLink::off($bk)) {
            $this->msg($response, $no);

            return;
        }

        $b = $this->em->getEntityById('CPackageBooking', $bk);

        if (!$b || $b->get('stage') !== 'TV' || in_array((string) $b->get('status'), ['Cancelled', 'Expired'], true)) {
            $this->msg($response, $no);

            return;
        }

        $v = $this->em->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $bk . ']%'])->findOne();

        if (!$v) {
            $this->msg($response, $no);

            return;
        }

        $host = UvLink::host((string) $request->getHeader('Host'));
        $html = $this->factory->create(HotelVoucherPrint::class)->publicPage($v, (string) $b->get('name'), UvLink::url($this->config, $host, $bk));

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->setHeader('Cache-Control', 'private, no-store');
        $response->setHeader('X-Robots-Tag', 'noindex, nofollow');
        $response->setHeader('Referrer-Policy', 'no-referrer');
        $response->writeBody($html);
    }
}
