<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Utils\Metadata;
use Espo\ORM\EntityManager;

/**
 * Public "Register as Agent" form of the sign-in landing page.
 * POST ?entryPoint=agentApply  (JSON). Saves the application as a Lead (source "Web Site") for the office to review,
 * or into data/agent-applications.log when Leads are switched off. Never creates a login by itself.
 */
class AgentApply implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private EntityManager $em, private Metadata $metadata) {}

    private static function clean(mixed $v, int $max): string
    {
        $v = trim(strip_tags((string) $v));
        $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';

        return mb_substr($v, 0, $max);
    }

    private function out(Response $r, int $code, array $a): void
    {
        $r->setStatus($code);
        $r->setHeader('Content-Type', 'application/json');
        $r->writeBody(json_encode($a));
    }

    public function run(Request $request, Response $response): void
    {
        if (strtoupper($request->getMethod()) !== 'POST') {
            $this->out($response, 405, ['ok' => false, 'message' => 'POST only']);

            return;
        }
        $b = $request->getParsedBody();
        $b = is_object($b) ? (array) $b : (is_array($b) ? $b : []);

        /* spam: hidden field must be empty, form must have been open at least 4 seconds */
        if (!empty($b['website']) || (int) ($b['t'] ?? 0) < 4) {
            $this->out($response, 200, ['ok' => true]);

            return;
        }

        $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0');
        $dir = 'data/tmp';
        if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
        $rl = $dir . '/agentapply-' . md5($ip) . '.json';
        $hits = is_file($rl) ? (json_decode((string) file_get_contents($rl), true) ?: []) : [];
        $hits = array_values(array_filter($hits, fn ($x) => $x > time() - 3600));
        if (count($hits) >= 3) {
            $this->out($response, 429, ['ok' => false, 'message' => 'Too many requests. Please try again later.']);

            return;
        }

        $agency = self::clean($b['agency'] ?? '', 120);
        $name = self::clean($b['name'] ?? '', 100);
        $phone = self::clean($b['phone'] ?? '', 40);
        $email = self::clean($b['email'] ?? '', 120);
        $city = self::clean($b['city'] ?? '', 80);
        $user = preg_replace('/[^a-z0-9._-]/i', '', (string) ($b['username'] ?? '')) ?? '';
        $user = substr($user, 0, 40);
        $ref = preg_replace('/[^a-z0-9._-]/i', '', (string) ($b['ref'] ?? '')) ?? '';
        $ref = substr($ref, 0, 40);

        if ($agency === '' || $name === '' || strlen(preg_replace('/\D/', '', $phone) ?? '') < 7 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->out($response, 400, ['ok' => false, 'message' => 'Please fill agency name, your name, a valid mobile and a valid email.']);

            return;
        }

        $hits[] = time();
        @file_put_contents($rl, json_encode($hits));

        $desc = "AGENT REGISTRATION (landing page)\nAgency: $agency\nPreferred portal username: $user\nCity: $city\nReferral: $ref\nIP: $ip\nReceived: " . date('Y-m-d H:i:s');

        $done = false;
        if ($this->metadata->get(['scopes', 'Lead', 'entity'])) {
            try {
                $parts = preg_split('/\s+/', $name, 2) ?: [$name];
                $this->em->createEntity('Lead', [
                    'firstName' => $parts[0],
                    'lastName' => $parts[1] ?? $parts[0],
                    'accountName' => $agency,
                    'phoneNumber' => $phone,
                    'emailAddress' => $email,
                    'addressCity' => $city,
                    'source' => 'Web Site',
                    'status' => 'New',
                    'description' => $desc,
                ], ['skipHooks' => false]);
                $done = true;
            } catch (\Throwable $e) {
                $done = false;
            }
        }
        if (!$done) {
            @file_put_contents('data/agent-applications.log', json_encode(['agency' => $agency, 'name' => $name, 'phone' => $phone, 'email' => $email, 'city' => $city, 'username' => $user, 'ref' => $ref, 'at' => date('c')]) . "\n", FILE_APPEND);
        }

        $this->out($response, 200, ['ok' => true]);
    }
}
