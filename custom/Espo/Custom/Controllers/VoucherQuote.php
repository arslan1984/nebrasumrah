<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Accounting\Quote;
use Espo\ORM\EntityManager;
use Espo\Entities\User;

/** Price breakdown of a travel voucher: POST HotelKurki/VoucherQuote {id?: saved voucher} or the live form values. */
class VoucherQuote
{
    public function __construct(private Acl $acl, private Quote $quote, private EntityManager $entityManager, private User $user) {}

    public function postActionQuote(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $d = (array) $request->getParsedBody();
        $d = json_decode(json_encode($d), true);

        $q = !empty($d['saved']) && !empty($d['id']) ? $this->quote->saved((string) $d['id']) : $this->quote->live($d);

        if (!$q) {
            return ['error' => 'Voucher not found'];
        }

        return $this->quote->showIn($q, (string) ($d['showIn'] ?? ''));
    }

    /** POST HotelKurki/RateAlert {text}: tells every active admin that a voucher was made for a hotel / date with no rate (once per message while unread). */
    public function postActionRateAlert(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $d = json_decode(json_encode((array) $request->getParsedBody()), true);
        $text = trim(mb_substr((string) ($d['text'] ?? ''), 0, 400));

        if ($text === '') {
            return ['sent' => 0];
        }

        $text = mb_strtoupper((!empty($d['ask']) ? 'RATE REQUEST: ' : 'RATE MISSING: ') . $text . ' (BY ' . ($this->user->get('name') ?: $this->user->get('userName')) . ')');
        $sent = 0;

        foreach ($this->entityManager->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $a) {
            $dup = $this->entityManager->getRDBRepository('Notification')->where(['userId' => $a->getId(), 'type' => 'Message', 'read' => false, 'message' => $text])->findOne();

            if ($dup) {
                continue;
            }

            $n = $this->entityManager->getNewEntity('Notification');
            $n->set(['type' => 'Message', 'userId' => $a->getId(), 'message' => $text]);
            $this->entityManager->saveEntity($n);
            $sent++;
        }

        return ['sent' => $sent];
    }
}
