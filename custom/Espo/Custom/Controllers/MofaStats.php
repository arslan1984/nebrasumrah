<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Acl;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Mofa\Live;
use Espo\ORM\EntityManager;

/** GET /MofaStats/Summary - the numbers for the dashboard card. */
class MofaStats
{
    public function __construct(private EntityManager $em, private Acl $acl) {}

    public function getActionSummary(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CMofaEntry', 'read')) {
            throw new Forbidden();
        }

        $in = Live::inside();
        $sql = "SELECT COUNT(*) total, COUNT(DISTINCT group_number) grp,
                    SUM($in) inside, SUM(" . Live::notEntered() . ") notEntered, SUM(" . Live::exited() . ") exited,
                    SUM(" . Live::late() . ") late, SUM(" . Live::leaving() . ") leaving,
                    SUM(hotel_voucher_id IS NOT NULL) onVoucher, SUM(missing_from_latest = 1) flagged,
                    SUM(" . Live::inside() . " AND entry_date = " . Live::TODAY . ") enteredToday,
                    SUM(entry_date = " . Live::TODAY . " AND " . Live::notEntered() . ") arriveToday,
                    SUM(" . Live::leavingToday() . ") leaveToday,
                    SUM(passport_expiry_date IS NOT NULL AND passport_expiry_date < " . Live::TODAY . " AND " . $in . ") passportExpired
                FROM c_mofa_entry WHERE deleted = 0";
        $r = $this->em->getPDO()->query($sql)->fetch(\PDO::FETCH_ASSOC) ?: [];
        $o = [];

        foreach ($r as $k => $v) {
            $o[$k] = (int) $v;
        }

        $o['today'] = (string) $this->em->getPDO()->query('SELECT ' . Live::TODAY)->fetchColumn();

        return $o;
    }
}
