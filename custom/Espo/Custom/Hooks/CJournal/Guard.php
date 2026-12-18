<?php

namespace Espo\Custom\Hooks\CJournal;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** The journal is written only by the automatic posting code. Corrections are new lines. */
class Guard implements BeforeSave, BeforeRemove
{
    public static int $order = 1;

    public function __construct(private \Espo\Entities\User $user) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!Gl::$allow && !$this->user->isAdmin()) {
            throw new Forbidden('The journal is posted automatically. To correct it, change the voucher, charge or payment it came from.');
        }
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        if (!Gl::$allow && !$this->user->isAdmin()) {
            throw new Forbidden('Journal lines cannot be deleted. A correction is posted automatically when the source changes.');
        }
    }
}
