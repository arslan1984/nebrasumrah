<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\ORM\EntityManager;

/**
 * Public list of live (opened, future-dated, seats left) Umrah packages for the landing page.
 * Shows name, route, dates, nights, hotels and the adult price per person for each room type.
 */
class PublicPackages implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private EntityManager $em) {}

    /** "LHE 03:10 > JED 07:25" from the first and last flight leg */
    private static function fl($j): string
    {
        $a = is_string($j) ? json_decode($j, true) : $j;
        $a = is_array($a) ? array_values(array_filter($a, fn ($l) => is_array($l) && isset($l['depCode']))) : [];

        if (!$a) {
            return '';
        }
        $f = $a[0];
        $l = $a[count($a) - 1];

        return trim(($f['depCode'] ?? '') . ' ' . ($f['depTime'] ?? '') . ' > ' . ($l['destCode'] ?? '') . ' ' . ($l['arrTime'] ?? ''));
    }

    /** HKLOGO: airline logo (from the CRM Airlines list) served publicly by airline code */
    private function logo(string $code, Response $response): void
    {
        $f = $this->em->getRDBRepository('CFlight')->where(['code' => strtoupper($code)])->findOne();
        $id = $f ? $f->get('logoId') : null;
        $a = $id ? $this->em->getEntityById('Attachment', $id) : null;
        $path = $a ? dirname(__DIR__, 4) . '/data/upload/' . ($a->get('sourceId') ?: $a->getId()) : '';
        if (!$a || !is_file($path)) {
            $response->setStatus(404);
            return;
        }
        $response->setHeader('Content-Type', $a->get('type') ?: 'image/png');
        $response->setHeader('Cache-Control', 'public, max-age=86400');
        $response->writeBody((string) file_get_contents($path));
    }

    /** HKLOGO2: logo of an airline as a data: address, read through Espo's own file storage */
    private function logoData(string $code, string &$err): string
    {
        $id = null; /* HKLOGO4 */
        foreach ($this->em->getRDBRepository('CFlight')->where(['code' => strtoupper($code)])->find() as $f) {
            if ($f->get('logoId')) {
                $id = $f->get('logoId');
                break;
            }
        }
        /* HKLOGO3: the file is stored as data/upload/<attachment id>, so it is read straight from there */
        $a = null;
        try {
            $a = $id ? $this->em->getRDBRepository('Attachment')->where(['id' => $id])->findOne() : null;
        } catch (\Throwable $e) {
        }
        if (!$id) {
            $err .= $code . ':nologo ';
            return '';
        }
        $bin = '';
        {
            $fn = ($a && $a->get('sourceId')) ? $a->get('sourceId') : $id;
            foreach ([dirname(__DIR__, 4) . '/data/upload/' . $fn, getcwd() . '/data/upload/' . $fn, 'data/upload/' . $fn, '/var/www/espocrm/data/upload/' . $fn] as $path) {
                if (is_file($path)) {
                    $bin = (string) file_get_contents($path);
                    break;
                }
            }
        }
        if ($bin === '') {
            $err .= $code . ':nofile ';
            return '';
        }

        return 'data:' . (($a && $a->get('type')) ? $a->get('type') : 'image/png') . ';base64,' . base64_encode($bin);
    }

    public function run(Request $request, Response $response): void
    {
        $lg = (string) $request->getQueryParam('logo');
        if ($lg !== '') {
            try {
                $this->logo(preg_replace('/[^A-Za-z0-9]/', '', $lg), $response);
            } catch (\Throwable $e) {
                $response->setStatus(404);
            }
            return;
        }
        $air = [];
        try {
            foreach ($this->em->getRDBRepository('CFlight')->find() as $f) {
                $k = strtoupper((string) $f->get('code'));
                if (!isset($air[$k]) || ($f->get('logoId') && !$air[$k]['l'])) {
                    $air[$k] = ['n' => (string) $f->get('name'), 'l' => $f->get('logoId') ? 1 : 0];
                }
            }
        } catch (\Throwable $e) {
        }
        $out = [];
        try {
            $rows = $this->em->getRDBRepository('CPackage')
                ->where(['status' => 'Opened', 'departureDate>=' => date('Y-m-d')])
                ->order('departureDate', 'ASC')
                ->limit(0, 400) /* HKP27: was 24, which cut off every city after the first dates */
                ->find();
            foreach ($rows as $p) {
                if ((int) $p->get('seatsLeft') <= 0 && $p->get('seatsLeft') !== null) {
                    continue;
                }
                $out[] = [
                    'fo' => self::fl($p->get('outbound')),
                    'fi' => self::fl($p->get('inbound')),
                    'id' => (string) $p->getId(),
                    'seats' => $p->get('seatsLeft') === null ? 0 : (int) $p->get('seatsLeft'),
                    'inf' => (float) $p->get('infantTicket'),
                    'vz' => (float) $p->get('adultVisa'),
                    'tk' => (float) $p->get('adultTicket'),
                    'cvz' => (float) $p->get('childVisa'),
                    'ctk' => (float) $p->get('childTicket'),
                    'cp' => array_filter(['Sharing' => (float) $p->get('childTotalSharing'), 'Quint' => (float) $p->get('childTotalQuint'), 'Quad' => (float) $p->get('childTotalQuad'), 'Triple' => (float) $p->get('childTotalTriple'), 'Double' => (float) $p->get('childTotalDouble')], fn ($v) => $v > 0),
                    'name' => (string) $p->get('name'),
                    'airline' => (string) $p->get('airlineName'),
                    'aname' => ($air[strtoupper(trim((string) $p->get('airlineName')))]['n'] ?? ''),
                    'alogo' => (($air[strtoupper(trim((string) $p->get('airlineName')))]['l'] ?? 0) ? strtoupper(trim((string) $p->get('airlineName'))) : ''),
                    'route' => (string) $p->get('route'),
                    'date' => (string) $p->get('departureDate'),
                    'makkah' => (string) $p->get('makkahHotel'),
                    'madinah' => (string) $p->get('madinahHotel'),
                    'mn' => (int) $p->get('makkahNights'),
                    'dn' => (int) $p->get('madinahNights'),
                    'pr' => array_filter(['Sharing' => (float) $p->get('adultTotalSharing'), 'Quint' => (float) $p->get('adultTotalQuint'), 'Quad' => (float) $p->get('adultTotalQuad'), 'Triple' => (float) $p->get('adultTotalTriple'), 'Double' => (float) $p->get('adultTotalDouble')], fn ($v) => $v > 0),
                ];
            }
        } catch (\Throwable $e) {
            $out = [];
        }
        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', 'public, max-age=120');
        $logos = [];
        $lerr = '';
        try {
            foreach ($out as $o) {
                $c = (string) ($o['alogo'] ?? '');
                if ($c !== '' && !isset($logos[$c])) {
                    $d = $this->logoData($c, $lerr);
                    if ($d !== '') {
                        $logos[$c] = $d;
                    }
                }
            }
        } catch (\Throwable $e) {
            $lerr .= 'x';
        }
        $response->writeBody(json_encode(['list' => $out, 'logos' => $logos, 'lerr' => $lerr]));
    }
}
