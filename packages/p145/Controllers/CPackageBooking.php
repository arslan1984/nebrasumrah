<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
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
}
