<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Exceptions\BadRequest;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/* HKGR307 */
/**
 * HKTBA271: TBA Umrah Groups. A UR (reservation) whose seats are held for a long time while the agent adds passengers one by one.
 * TENTATIVE values (Nebras will confirm them): MAX_SEATS per agent, DEADLINE_DAYS before departure, WINDOW_H to confirm after the deadline.
 */
class Tba
{
    public const MAX_SEATS = 40;
    public const DEADLINE_DAYS = 7;
    public const WINDOW_H = 72;

    /** the holding deadline (unix time) for a flight that leaves at $dep */
    public static function deadline(?int $dep, int $now): int
    {
        if ($dep === null) {
            return $now + self::DEADLINE_DAYS * 86400;
        }

        $dl = max($dep - self::DEADLINE_DAYS * 86400, $now + 6 * 3600);

        if ($dl > $dep - 3600) {
            throw new BadRequest('This flight leaves too soon to hold seats for a group reservation.');
        }

        return $dl;
    }

    /** at the deadline: the seats without a passenger go back to the flight; no passenger at all releases the whole group */
    public static function release(EntityManager $em, Entity $b): bool
    {
        if (!$b->get('tba') || $b->get('tbaClosed') || $b->get('status') !== 'On Hold' || $b->get('stage') !== 'UR') {
            return false;
        }

        $dl = (string) $b->get('tbaDeadline');

        if ($dl === '' || strtotime($dl . ' UTC') > time()) {
            return false;
        }

        $pax = json_decode((string) $b->get('passengers'), true);
        $pax = is_array($pax) ? $pax : [];
        $kept = array_values(array_filter($pax, fn($p) => is_array($p) && trim((string) ($p['passport'] ?? '')) !== ''));
        $b->set('tbaClosed', true);

        if (!$kept) {
            $b->set('status', 'Expired');
            $b->set('flowStatus', 'Expired');
        } else {
            $b->set('passengers', json_encode($kept));
            $b->set('seats', count($kept));
            $b->set('flowStatus', 'Awaiting Passenger Details');
        }

        $em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);

        return true;
    }

    private static function nm(string $v): string
    {
        return htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
    }

    private static function pk($v): string
    {
        return $v > 0 ? 'PKR ' . number_format((float) $v) : '-';
    }

    /** the proof page: the package, the flight and the rates exactly as they were when the seats were held */
    public static function pdfHtml(Entity $b, Entity $pkg): string
    {
        $r = json_decode((string) $b->get('tbaRates'), true);
        $r = is_array($r) ? $r : [];
        $rows = '';

        foreach (['Sharing', 'Quad', 'Triple', 'Double'] as $room) {
            if (!empty($r['adult' . $room]) || !empty($r['child' . $room])) {
                $rows .= '<tr><td>' . strtoupper($room) . '</td><td>' . self::pk($r['adult' . $room] ?? 0) . '</td><td>' . self::pk($r['child' . $room] ?? 0) . '</td></tr>';
            }
        }

        $legs = '';

        foreach (['outbound' => 'DEPARTURE', 'inbound' => 'RETURN'] as $f => $lab) {
            $l = json_decode((string) $pkg->get($f), true);

            foreach (is_array($l) ? $l : [] as $x) {
                $legs .= '<tr><td>' . $lab . '</td><td>' . self::nm(trim(($x['flightCode'] ?? '') . ' ' . ($x['flightNo'] ?? ''))) . '</td><td>' . self::nm(($x['depCode'] ?? '') . ' - ' . ($x['destCode'] ?? '')) . '</td><td>' . self::nm((string) ($x['depDate'] ?? '')) . '</td><td>' . self::nm(($x['depTime'] ?? '') . (!empty($x['arrTime']) ? ' - ' . $x['arrTime'] : '')) . '</td></tr>';
            }
        }

        $at = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('l | d F Y, H:i');
        $dl = $b->get('tbaDeadline') ? (new \DateTime((string) $b->get('tbaDeadline') . ' UTC'))->setTimezone(new \DateTimeZone('Asia/Karachi'))->format('l | d F Y, H:i') : '-';

        return '<html><head><meta charset="utf-8"><style>body{font-family:DejaVu Sans,sans-serif;color:#0b2a5b;font-size:11px}h1{background:#0b2a5b;color:#f3d98b;padding:10px 14px;font-size:16px;margin:0 0 10px}h2{font-size:12px;border-bottom:2px solid #d9b25f;padding-bottom:3px;margin:14px 0 6px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #e6dcc0;padding:5px 7px;text-align:left}th{background:#f3ead3}.n{background:#fff4d6;border:1px solid #d9b25f;padding:8px;margin-top:14px;font-weight:bold}</style></head><body>'
            . '<h1>NEBRAS UMRAH PACKAGE - PROOF OF HOLD RATES</h1>'
            . '<table><tr><td><b>UR #</b> ' . self::nm((string) $b->get('name')) . '</td><td><b>GROUP</b> ' . self::nm((string) $b->get('tbaName')) . '</td><td><b>AGENT</b> ' . self::nm((string) $b->get('agentName')) . '</td></tr>'
            . '<tr><td><b>SEATS ON HOLD</b> ' . (int) $b->get('seats') . '</td><td><b>HOLD DATE</b> ' . $at . '</td><td><b>HOLDING DEADLINE</b> ' . $dl . '</td></tr></table>'
            . '<h2>PACKAGE</h2><table><tr><td>' . self::nm((string) $pkg->get('name')) . '</td><td>MAKKAH: ' . self::nm((string) $pkg->get('makkahHotel')) . ' (' . (int) $pkg->get('makkahNights') . ' N)</td><td>MADINAH: ' . self::nm((string) $pkg->get('madinahHotel')) . ' (' . (int) $pkg->get('madinahNights') . ' N)</td></tr></table>'
            . '<h2>FLIGHT</h2><table><tr><th>LEG</th><th>FLIGHT</th><th>SECTOR</th><th>DATE</th><th>TIME</th></tr>' . $legs . '</table>'
            . '<h2>HOLD RATES PER PERSON FOR THIS GROUP</h2><table><tr><th>ROOM</th><th>ADULT</th><th>CHILD</th></tr>' . $rows . '<tr><td>INFANT</td><td colspan="2">' . self::pk($r['infant'] ?? 0) . '</td></tr></table>'
            . '<div class="n">These rates stay the same for every passenger of this group, even if the package rates are changed later.</div></body></html>';
    }

    /** makes the proof PDF and attaches it to the group; never blocks the hold */
    public static function makePdf(EntityManager $em, Entity $b): void
    {
        try {
            $pkg = $b->get('packageId') ? $em->getEntityById('CPackage', $b->get('packageId')) : null;

            if (!$pkg || !class_exists('\\Dompdf\\Dompdf')) {
                return;
            }

            $d = new \Dompdf\Dompdf();
            $d->loadHtml(self::pdfHtml($b, $pkg));
            $d->setPaper('A4');
            $d->render();
            $out = $d->output();
            $a = $em->getNewEntity('Attachment');
            $a->set(['name' => 'UR-' . $b->get('name') . '-PACKAGE.pdf', 'type' => 'application/pdf', 'size' => strlen($out), 'role' => 'Attachment', 'relatedType' => 'CPackageBooking', 'relatedId' => $b->getId(), 'field' => 'tbaPdf', 'contents' => $out]);
            $em->saveEntity($a);
            $b->set('tbaPdf', $a->getId());
            $em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);
        } catch (\Throwable $x) {
        }
    }
}

// HKHD409
