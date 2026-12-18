<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\ORM\EntityManager;

/**
 * Public list of guest review videos for the landing page (the ones ticked "Show on Website" in the CRM).
 */
class PublicGuestVideos implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    private const MAKKAH = ['LAND PREMIUM', 'WHITE LION', 'MASARAT GOLDEN', 'MASARAT KHALIL', 'NADA AL HIJRA', 'WEDAM SIX'];

    public function __construct(private EntityManager $em) {}

    public function run(Request $request, Response $response): void
    {
        $out = [];
        try {
            $rows = $this->em->getRDBRepository('CGuestVideo')
                ->where(['showOnSite' => true])
                ->order('sortOrder', 'ASC')
                ->order('createdAt', 'ASC')
                ->limit(0, 60)
                ->find();
            foreach ($rows as $v) {
                $id = (string) $v->getId();
                $path = basename((string) $v->get('videoPath'));
                if ($v->get('videoId')) {
                    $url = '?entryPoint=publicGuestVideo&id=' . $id;
                    $poster = $v->get('posterId') ? '?entryPoint=publicGuestVideo&id=' . $id . '&poster=1' : '';
                } elseif ($path !== '') {
                    $url = 'client/custom/res/guest/' . $path;
                    $poster = 'client/custom/res/guest/' . preg_replace('/\.[A-Za-z0-9]+$/', '.jpg', $path);
                } else {
                    continue;
                }
                $hotel = strtoupper(trim((string) $v->get('hotel')));
                $city = strtoupper(trim((string) $v->get('city')));
                if ($city === '' && $hotel !== '') {
                    $city = in_array($hotel, self::MAKKAH, true) ? 'MAKKAH' : 'MADINAH';
                }
                $out[] = [
                    'id' => $id,
                    'title' => (string) $v->get('name'),
                    'hotel' => $hotel,
                    'city' => $city,
                    'guest' => (string) $v->get('guestName'),
                    'from' => (string) $v->get('guestCity'),
                    'v' => $url,
                    'p' => $poster,
                ];
            }
        } catch (\Throwable $e) {
            $out = [];
        }
        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', 'public, max-age=120');
        $response->writeBody(json_encode(['list' => $out]));
    }
}
