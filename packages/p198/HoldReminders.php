<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Config;
use Espo\ORM\EntityManager;

/**
 * HKSW198: a WhatsApp (or SMS) heads-up to the agent when a reservation hold ends within 2 hours.
 * Does nothing until the Twilio settings exist in data/config.php (see HkSms). Each booking is reminded once.
 * Switch off with 'hkRemindHold' => false in data/config.php.
 */
class HoldReminders
{
    public function __construct(private EntityManager $em, private Config $config, private HkSms $sms) {}

    public function run(): int
    {
        if (!$this->sms->enabled() || $this->config->get('hkRemindHold') === false) {
            return 0;
        }

        $now = time();
        $sent = 0;
        $rows = $this->em->getRDBRepository('CPackageBooking')->where([
            'status' => 'On Hold',
            'holdExpiry>' => gmdate('Y-m-d H:i:s', $now),
            'holdExpiry<' => gmdate('Y-m-d H:i:s', $now + 7200),
            'remindedAt' => null,
        ])->limit(0, 20)->find();

        foreach ($rows as $b) {
            $agent = $b->get('agentId') ? $this->em->getEntityById('CTravelAgent', $b->get('agentId')) : null;
            $phone = $agent ? trim((string) $agent->get('phone')) : '';
            $b->set('remindedAt', gmdate('Y-m-d H:i:s'));
            $this->em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);

            if ($phone === '') {
                continue;
            }

            $end = new \DateTime((string) $b->get('holdExpiry') . ' UTC');
            $end->setTimezone(new \DateTimeZone('Asia/Karachi'));
            $text = 'Nebras: your reservation UR# ' . $b->get('name') . ' (' . (int) $b->get('seats') . ' seat'
                . ((int) $b->get('seats') === 1 ? '' : 's') . ') ends on ' . $end->format('j F Y') . ' at ' . $end->format('H:i')
                . '. Confirm it before then or the seats go back to the package.';

            if ($this->sms->send($phone, $text)) {
                $sent++;
            }
        }

        return $sent;
    }
}
