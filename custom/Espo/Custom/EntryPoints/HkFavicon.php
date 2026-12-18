<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\EntryPoint\Traits\NoAuth;
use Espo\Core\FileStorage\Manager as FileStorageManager;
use Espo\Core\Utils\Config;
use Espo\ORM\EntityManager;

/** The round Nebras emblem, cut from the company logo, as a 64 px PNG for the browser tab icon: ?entryPoint=hkFavicon */
class HkFavicon implements EntryPoint
{
    use NoAuth;

    public function __construct(private Config $config, private EntityManager $entityManager, private FileStorageManager $files) {}

    public function run(Request $request, Response $response): void
    {
        $png = null;

        try {
            $id = (string) $this->config->get('companyLogoId');
            $att = $id !== '' ? $this->entityManager->getEntityById('Attachment', $id) : null;

            if ($att && function_exists('imagecreatefromstring')) {
                $src = @imagecreatefromstring($this->files->getContents($att));

                if ($src) {
                    $w = imagesx($src);
                    $h = imagesy($src);
                    $side = (int) round($w * 194 / 524);
                    $dst = imagecreatetruecolor(64, 64);
                    imagealphablending($dst, false);
                    imagesavealpha($dst, true);
                    imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
                    imagecopyresampled($dst, $src, 0, 0, (int) round($w * 28 / 524), (int) round($h * 29 / 299), 64, 64, $side, $side);

                    for ($y = 0; $y < 64; $y++) {
                        for ($x = 0; $x < 64; $x++) {
                            if ((($x - 31.5) ** 2 + ($y - 31.5) ** 2) > 31.5 ** 2) {
                                imagesetpixel($dst, $x, $y, imagecolorallocatealpha($dst, 0, 0, 0, 127));
                            }
                        }
                    }

                    ob_start();
                    imagepng($dst);
                    $png = ob_get_clean();
                }
            }
        } catch (\Throwable $e) {
            $png = null;
        }

        if (!$png) {
            $response->setStatus(404);

            return;
        }

        $response->setHeader('Content-Type', 'image/png');
        $response->setHeader('Cache-Control', 'public, max-age=86400');
        $response->writeBody($png);
    }
}
