<?php

namespace Espo\Custom\Classes\HotelKurki\Auth;

use Espo\Core\Api\Request;
use Espo\Core\Authentication\AuthenticationData;
use Espo\Core\Authentication\Hook\OnLogin;
use Espo\Core\Authentication\Result;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;

/**
 * Which kind of user may sign in through which link (checked on the server after the password is accepted):
 *   nebrasumrah.com                 -> the administrator (and the staff phone app). Not office sub-admins, not agents.
 *   crm.nebrasumrah.com             -> office sub-admins and staff. Not the administrator.
 *   crm.nebrasumrah.com/portal      -> agents and sub-agents (portal users).
 * Any other address (the server's IP, a local copy) is not restricted.
 * Emergency switch: create the empty file data/.entrygate-off on the server to turn this check off.
 */
class EntryGate implements OnLogin
{
    private const OFFICE_HOSTS = ['crm.nebrasumrah.com'];
    private const ADMIN_HOSTS = ['nebrasumrah.com', 'www.nebrasumrah.com'];
    private const SUB_ADMIN_ROLE = 'Sub Admin';

    public function __construct(private EntityManager $entityManager) {}

    public function process(Result $result, AuthenticationData $data, Request $request): void
    {
        $kind = '';

        try {
            if (is_file(dirname(__DIR__, 6) . '/data/.entrygate-off')) {
                return;
            }

            $user = $result->getUser();

            if (!$user) {
                return;
            }

            $host = preg_replace('/:\d+$/', '', strtolower(trim((string) $request->getHeader('Host'))));
            $type = (string) $user->get('type');

            if (in_array($host, self::OFFICE_HOSTS, true)) {
                if ($type === 'admin') {
                    $kind = 'admin-on-office';
                }
            } elseif (in_array($host, self::ADMIN_HOSTS, true)) {
                if ($type === 'portal') {
                    $kind = 'agent-on-admin';
                } elseif ($type === 'regular') {
                    foreach ($this->entityManager->getRDBRepository('User')->getRelation($user, 'roles')->find() as $role) {
                        if (strcasecmp((string) $role->get('name'), self::SUB_ADMIN_ROLE) === 0) {
                            $kind = 'subadmin-on-admin';
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            return; // a fault in this check must never lock everybody out
        }

        $msg = [
            'admin-on-office' => 'Administrators sign in at nebrasumrah.com.',
            'agent-on-admin' => 'Agents sign in at crm.nebrasumrah.com/portal.',
            'subadmin-on-admin' => 'Office sub-admins sign in at crm.nebrasumrah.com.',
        ][$kind] ?? '';

        if ($msg !== '') {
            throw new Forbidden($msg);
        }
    }
}
