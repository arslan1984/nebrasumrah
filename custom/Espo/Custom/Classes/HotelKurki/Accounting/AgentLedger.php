<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * The agent sub-ledger (CAgentLedger). One ledger per agent, kept in PKR and SAR side by side.
 *
 * Sign convention (receivable accounting):
 *   debit  = the agent owes us more  (invoice, refund paid back, opening balance owed by the agent)
 *   credit = the agent owes us less  (receipt, credit note, opening balance we owe the agent)
 *
 * Ledger lines are never edited or deleted. Every business document (voucher, receipt, opening balance)
 * owns a "posting key". reconcile() compares what the key has posted so far with what it should be now and
 * posts only the difference (a new invoice line, a credit note, a receipt reversal ...), so the full history stays
 * visible and the books always agree with the documents.
 */
class AgentLedger
{
    /** only code that goes through this class may write to the ledger */
    public static bool $allow = false;

    public const DIRECT = 'Direct Customers';

    public function __construct(private EntityManager $entityManager) {}

    /** Finds the agent by name (or company / code). Creates it when it does not exist yet, so every party has its own ledger. */
    public function agentByName(?string $name, bool $create = true): ?Entity
    {
        $name = trim((string) $name);

        if ($name === '') {
            $name = self::DIRECT;
        }

        $repo = $this->entityManager->getRDBRepository('CTravelAgent');

        foreach (['name', 'companyName', 'agentCode'] as $field) {
            $found = $repo->where([$field => $name])->findOne();

            if ($found) {
                return $found;
            }
        }

        if (!$create) {
            return null;
        }

        $agent = $this->entityManager->getNewEntity('CTravelAgent');
        $agent->set(['name' => $name, 'agentStatus' => 'Active']);
        $this->entityManager->saveEntity($agent);

        return $agent;
    }

    /**
     * Makes the ledger say what the document says.
     *
     * @param string      $key       posting key, e.g. INV:<voucherId>
     * @param float       $desired   signed amount: + debit (agent owes), - credit
     * @param array<string,mixed> $meta kind (invoice|receipt|refund|opening), date, narration, voucherId, paymentId
     */
    public function reconcile(string $key, ?string $agentId, string $currency, float $desired, array $meta): void
    {
        if (!$agentId) {
            return;
        }

        $desired = round($desired, 2);

        /* what the key has posted so far, per agent and currency */
        $net = [];

        foreach ($this->entityManager->getRDBRepository('CAgentLedger')->where(['postingKey' => $key])->find() as $row) {
            $k = $row->get('agentId') . '|' . $row->get('currency');
            $net[$k] = ($net[$k] ?? 0.0) + (float) $row->get('debit') - (float) $row->get('credit');
        }

        $target = $agentId . '|' . $currency;
        $touched = [$agentId];

        /* the document moved to another agent or currency: take the old posting out first */
        foreach ($net as $k => $amount) {
            if ($k !== $target && abs($amount) >= 0.005) {
                [$oldAgent, $oldCurrency] = explode('|', $k);
                $this->post($key, $oldAgent, $oldCurrency, -$amount, 'reverse', $meta, 'Moved to another agent / currency');
                $touched[] = $oldAgent;
            }
        }

        $diff = round($desired - (round($net[$target] ?? 0.0, 2)), 2);

        if (abs($diff) >= 0.005) {
            $this->post($key, $agentId, $currency, $diff, (abs($net[$target] ?? 0.0) < 0.005) ? 'first' : 'change', $meta);
        }

        foreach (array_unique($touched) as $id) {
            $this->recalculate($id);
        }
    }

    /** Posts one ledger line. $signed > 0 is a debit, < 0 a credit. */
    private function post(string $key, string $agentId, string $currency, float $signed, string $mode, array $meta, string $note = ''): void
    {
        $kind = (string) ($meta['kind'] ?? 'invoice');
        $debit = $signed > 0;

        $type = match (true) {
            $kind === 'invoice' && $debit => 'Invoice',
            $kind === 'invoice' => 'Credit Note',
            $kind === 'opening' => 'Opening Balance',
            $kind === 'commission' => 'Commission',
            $kind === 'receipt' && !$debit => 'Receipt',
            $kind === 'receipt' => 'Receipt Reversal',
            $kind === 'refund' && $debit => 'Refund',
            $kind === 'refund' => 'Receipt Reversal',
            default => 'Adjustment',
        };

        $narration = (string) ($meta['narration'] ?? '');

        if ($mode === 'change' || $mode === 'reverse') {
            $narration .= ($narration !== '' ? ' — ' : '') . ($note !== '' ? $note : ($debit ? 'revised (increase)' : 'revised (decrease)'));
        }

        $entry = $this->entityManager->getNewEntity('CAgentLedger');
        $entry->set([
            'serial' => $this->nextSerial(),
            'entryDate' => ($mode === 'first' ? ($meta['date'] ?? null) : null) ?: date('Y-m-d'),
            'entryType' => $type,
            'agentId' => $agentId,
            'voucherId' => $meta['voucherId'] ?? null,
            'paymentId' => $meta['paymentId'] ?? null,
            'currency' => $currency,
            'debit' => $debit ? abs($signed) : 0,
            'credit' => $debit ? 0 : abs($signed),
            'postingKey' => $key,
            'narration' => mb_substr($narration, 0, 400),
        ]);
        $entry->set('name', 'JE-' . str_pad((string) $entry->get('serial'), 6, '0', STR_PAD_LEFT));

        self::$allow = true;

        try {
            $this->entityManager->saveEntity($entry);
        } finally {
            self::$allow = false;
        }
    }

    private function nextSerial(): int
    {
        return \Espo\Custom\Classes\HotelKurki\Series::next($this->entityManager, 'je');
    }

    /** @return array{PKR: float, SAR: float} what the agent owes us now (negative: we owe the agent) */
    public function balances(string $agentId): array
    {
        $out = ['PKR' => 0.0, 'SAR' => 0.0];

        foreach ($this->entityManager->getRDBRepository('CAgentLedger')->select(['id', 'currency', 'debit', 'credit'])->where(['agentId' => $agentId])->find() as $r) {
            $c = (string) $r->get('currency');
            $out[$c] = ($out[$c] ?? 0.0) + (float) $r->get('debit') - (float) $r->get('credit');
        }

        return array_map(fn($v) => round($v, 2), $out);
    }

    /** Stores the two balances on the agent so lists and the dashboard can show them. */
    public function recalculate(string $agentId): void
    {
        $agent = $this->entityManager->getEntityById('CTravelAgent', $agentId);

        if (!$agent) {
            return;
        }

        $b = $this->balances($agentId);

        if (round((float) $agent->get('balancePkr'), 2) !== $b['PKR'] || round((float) $agent->get('balanceSar'), 2) !== $b['SAR']) {
            $agent->set(['balancePkr' => $b['PKR'], 'balanceSar' => $b['SAR']]);
            $this->entityManager->saveEntity($agent, ['skipHooks' => true]);
        }
    }
}
