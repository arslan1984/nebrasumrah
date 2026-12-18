<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\ORM\Entity;
use Espo\Custom\Classes\HotelKurki\Umrah\OwnQuote;

class CPackageBooking extends \Espo\Core\Templates\Controllers\Base
{
    /**
     * HKOWN145: GET CPackageBooking/action/ownQuote?id=<package id>
     * The SAR parts of the package price (hotels by night, visa + transport, ziarat, visa only) for every passenger type and room,
     * from the price lists, so the Book Seats screen shows the same own ticket / own visa figures the booking will charge.
     */
    public function getActionOwnQuote(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');
        $em = $this->entityManager;
        $pkg = $id !== '' ? $em->getEntityById('CPackage', $id) : null;

        if (!$pkg) {
            throw new BadRequest('Package not found.');
        }

        $out = ['rate' => OwnQuote::RATE, 'parts' => [], 'errors' => []];

        foreach (['Adult', 'Child'] as $t) {
            foreach (['Sharing', 'Double', 'Triple', 'Quad'] as $r) {
                try {
                    $out['parts'][$t][$r] = OwnQuote::parts($em, $pkg, $t, $r, 1);
                } catch (BadRequest $x) {
                    $out['errors'][$t . '|' . $r] = $x->getMessage();
                }
            }
        }

        try {
            $out['parts']['Infant']['Sharing'] = OwnQuote::parts($em, $pkg, 'Infant', 'Sharing', 1);
        } catch (BadRequest $x) {
            $out['errors']['Infant'] = $x->getMessage();
        }

        return $out;
    }

    /** the login that made the reservation, anyone of the same agent company, or an admin may confirm it */
    private function mine(string $id): Entity
    {
        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Reservation not found.');
        }

        $u = $this->user;

        // admin, or the very login that made the reservation
        if ($u->isAdmin() || ($u->getId() && $e->get('createdById') === $u->getId())) {
            return $e;
        }

        // any login of the same agent company: the company can be linked to the login in several ways
        $mine = [];

        if ($u->get('accountId')) {
            $mine[] = $u->get('accountId');
        }

        try {
            foreach ((array) $u->getLinkMultipleIdList('accounts') as $x) {
                $mine[] = $x;
            }
        } catch (\Throwable $x) {
        }

        if ($u->get('contactId')) {
            $c = $this->entityManager->getEntityById('Contact', $u->get('contactId'));

            if ($c && $c->get('accountId')) {
                $mine[] = $c->get('accountId');
            }
        }

        if ($mine) {
            $agent = $e->get('agentId') ? $this->entityManager->getEntityById('CTravelAgent', $e->get('agentId')) : null;
            $theirs = array_filter([$agent ? $agent->get('accountId') : null, $e->get('accountId')]);

            if (array_intersect($mine, $theirs)) {
                return $e;
            }
        }

        throw new Forbidden('Only the agent who made this reservation can confirm it.');
    }

    /** HKFLOW154: POST CPackageBooking/action/confirmReservation {id, passengers} : UR becomes UB (Pending Review) */
    public function postActionConfirmReservation(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $e->set('passengers', (string) ($d->passengers ?? '[]'));
        $this->entityManager->saveEntity($e, ['confirmReservation' => true]);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus'), 'totalAmount' => $e->get('totalAmount')];
    }

    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers} : keeps the details typed so far, the reservation stays a UR */
    public function postActionSaveDetails(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $e->set('passengers', (string) ($d->passengers ?? '[]'));
        $this->entityManager->saveEntity($e, ['saveDraft' => true]);

        return ['id' => $e->getId(), 'flowStatus' => $e->get('flowStatus')];
    }
}
