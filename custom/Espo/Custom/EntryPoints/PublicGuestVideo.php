<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\ORM\EntityManager;

/**
 * Streams the video (or cover picture) of one guest video that is shown on the website. Supports Range requests so
 * the video can start fast and be skipped through, also on phones.
 */
class PublicGuestVideo implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private EntityManager $em) {}

    public function run(Request $request, Response $response): void
    {
        $id = preg_replace('/[^A-Za-z0-9]/', '', (string) $request->getQueryParam('id'));
        $poster = (string) $request->getQueryParam('poster') !== '';
        $bin = '';
        $type = '';
        try {
            $v = $id !== '' ? $this->em->getEntityById('CGuestVideo', $id) : null;
            $aid = $v && $v->get('showOnSite') ? ($poster ? $v->get('posterId') : $v->get('videoId')) : null;
            if ($aid) {
                $a = $this->em->getEntityById('Attachment', $aid);
                $fn = ($a && $a->get('sourceId')) ? $a->get('sourceId') : $aid;
                $type = ($a && $a->get('type')) ? (string) $a->get('type') : ($poster ? 'image/jpeg' : 'video/mp4');
                foreach ([dirname(__DIR__, 4) . '/data/upload/' . $fn, getcwd() . '/data/upload/' . $fn, '/var/www/espocrm/data/upload/' . $fn] as $path) {
                    if (is_file($path)) {
                        $bin = (string) file_get_contents($path);
                        break;
                    }
                }
            }
        } catch (\Throwable $e) {
            $bin = '';
        }
        if ($bin === '') {
            $response->setStatus(404);
            return;
        }
        $size = strlen($bin);
        $start = 0;
        $end = $size - 1;
        $range = (string) $request->getHeader('Range');
        if ($range !== '' && preg_match('/bytes=(\d*)-(\d*)/', $range, $m)) {
            if ($m[1] !== '') {
                $start = (int) $m[1];
                $end = $m[2] !== '' ? min((int) $m[2], $end) : $end;
            } elseif ($m[2] !== '') {
                $start = max(0, $size - (int) $m[2]);
            }
            if ($start > $end) {
                $response->setStatus(416);
                $response->setHeader('Content-Range', 'bytes */' . $size);
                return;
            }
            $response->setStatus(206);
            $response->setHeader('Content-Range', 'bytes ' . $start . '-' . $end . '/' . $size);
        }
        $response->setHeader('Content-Type', $type);
        $response->setHeader('Accept-Ranges', 'bytes');
        $response->setHeader('Cache-Control', 'public, max-age=86400');
        $response->setHeader('Content-Length', (string) ($end - $start + 1));
        $response->writeBody($start === 0 && $end === $size - 1 ? $bin : substr($bin, $start, $end - $start + 1));
    }
}
