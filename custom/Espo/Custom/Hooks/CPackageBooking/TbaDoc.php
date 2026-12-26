<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Tba;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** HKTBA271: when the seats of a TBA group are held, the proof PDF (package, flight, held rates) is made and attached */
class TbaDoc implements AfterSave
{
    public static int $order = 40;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $e, SaveOptions $options): void
    {
        if ($e->isNew() && $e->get('tba') && !$e->get('tbaPdf') && !$e->get('tbaProofId')) { /* HKTBA275: the picked screen is the proof; the plain page is only a fallback */
            Tba::makePdf($this->em, $e);
        }
    }
}
