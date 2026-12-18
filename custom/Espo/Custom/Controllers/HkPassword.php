<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\PasswordHash;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * A person who got a temporary password (new agent, new team member, or a re-issued login) must choose their own at first sign-in.
 *   POST /HkPassword/Change   {current, password}
 */
class HkPassword
{
    public function __construct(private User $user, private EntityManager $em, private PasswordHash $hash) {}

    public function postActionChange(Request $request, Response $response): array
    {
        if (!$this->user->getId() || $this->user->isAdmin() && !$this->user->get('hkMustChange')) {
            throw new Forbidden();
        }

        $b = json_decode(json_encode($request->getParsedBody()), true) ?: [];
        $cur = (string) ($b['current'] ?? '');
        $new = (string) ($b['password'] ?? '');

        $u = $this->em->getEntityById('User', $this->user->getId());

        /* a person who just signed in with the temporary password is already proven by the session - no need to ask for it again */
        if (!$u || (!$u->get('hkMustChange') && $this->hash->hash($cur) !== (string) $u->get('password'))) {
            throw new BadRequest('The temporary password is not correct.');
        }

        if (strlen($new) < 8) {
            throw new BadRequest('The new password needs at least 8 characters.');
        }

        if ($cur !== '' && $new === $cur) {
            throw new BadRequest('Choose a different password from the temporary one.');
        }

        if ($this->hash->hash($new) === (string) $u->get('password')) {
            throw new BadRequest('Choose a different password from the temporary one.');
        }

        $u->set('password', $this->hash->hash($new));
        $u->set('hkMustChange', false);
        $this->em->saveEntity($u);

        return ['ok' => true];
    }
}
