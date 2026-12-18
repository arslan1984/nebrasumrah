<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Mofa\XlsxReader;

/**
 * Reads an air-group inventory sheet (.xlsx) and returns its cells. Nothing is saved here:
 * the Import Groups page checks every row against the Add Group form and then creates the groups.
 *   POST /GroupImport/Parse {fileName, data(base64)}
 */
class GroupImport
{
    public function __construct(private Acl $acl) {}

    public function postActionParse(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CAirGroup', 'create')) {
            throw new Forbidden();
        }

        $d = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $raw = base64_decode((string) ($d['data'] ?? ''), true);

        if (!$raw || strlen($raw) < 100) {
            throw new BadRequest('No file received.');
        }

        $tmp = tempnam(sys_get_temp_dir(), 'grp');
        file_put_contents($tmp, $raw);

        try {
            $rows = XlsxReader::read($tmp);
        } catch (\Throwable $e) {
            throw new BadRequest($e->getMessage());
        } finally {
            @unlink($tmp);
        }

        return ['rows' => $rows];
    }
}
