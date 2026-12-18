<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\EntityManager;

class Sequence
{
    private const START_CONFIRMATION = 100000;

    public function __construct(private EntityManager $entityManager) {}

    /* ---------------- confirmation number ---------------- */

    public function peekConfirmation(): string
    {
        return (string) $this->locked(
            fn(array &$d) => $this->lastConfirmation($d) + 1
        );
    }

    public function prepareConfirmation(?string $wanted, ?string $exceptId = null): string
    {
        $wanted = trim((string) $wanted);

        if ($wanted !== '' && !$this->confirmationExists($wanted, $exceptId)) {
            return $wanted;
        }

        return $this->peekConfirmation();
    }

    public function commitConfirmation(string $value): void
    {
        if (!preg_match('/^\d{6}$/', $value)) {
            return;
        }

        $n = (int) $value;

        $this->locked(function (array &$d) use ($n): void {
            $last = $this->lastConfirmation($d);

            if ($n <= $last + 50) {
                $d['confirmation'] = max((int) ($d['confirmation'] ?? 0), $n);
            }
        });
    }

    private function lastConfirmation(array $data): int
    {
        return max(
            (int) ($data['confirmation'] ?? 0),
            $this->maxMatching('CBooking', 'confirmationNumber', '/^(\d{6})$/', null, !array_key_exists('confirmation', $data)),
            self::START_CONFIRMATION
        );
    }

    private function confirmationExists(string $value, ?string $exceptId): bool
    {
        $where = ['confirmationNumber' => $value];

        if ($exceptId) {
            $where['id!='] = $exceptId;
        }

        return (bool) $this->entityManager
            ->getRDBRepository('CBooking')
            ->where($where)
            ->findOne();
    }

    /* ---------------- BH booking number ---------------- */

    /** Next BH number: never reused (cancelled and deleted bookings keep their numbers). */
    public function fixBookingNumber(string $bookingId, string $current): ?string
    {
        return 'BH' . str_pad((string) Series::next($this->entityManager, 'bh', $bookingId), 3, '0', STR_PAD_LEFT);
    }

    /* ---------------- guest serial number ---------------- */

    public function nextGuestSerial(): int
    {
        return (int) $this->locked(function (array &$d): int {
            $dbMax = $this->maxMatching('CGuest', 'serialNo', '/^(\d+)$/', null, !array_key_exists('guestSerial', $d));
            $next = max((int) ($d['guestSerial'] ?? 0), $dbMax) + 1;
            $d['guestSerial'] = $next;

            return $next;
        });
    }

    /* ---------------- helpers ---------------- */

    private function maxMatching(
        string $entityType,
        string $attribute,
        string $regex,
        ?string $exceptId = null,
        bool $deleted = true
    ): int {
        $max = 0;

        $builder = $this->entityManager
            ->getRDBRepository($entityType)
            ->select(['id', $attribute]);

        try {
            if ($deleted) {
                $builder = $builder->withDeleted();
            }
        } catch (\Throwable $e) {
        }

        $where = [$attribute . '!=' => null];

        if ($exceptId) {
            $where['id!='] = $exceptId;
        }

        foreach ($builder->where($where)->find() as $row) {
            if (preg_match($regex, (string) $row->get($attribute), $m)) {
                $max = max($max, (int) $m[1]);
            }
        }

        return $max;
    }

    private function file(): string
    {
        return dirname(__DIR__, 5) . '/data/hotel-kurki-counters.json';
    }

    private function locked(callable $fn): mixed
    {
        $handle = fopen($this->file(), 'c+');

        if ($handle === false) {
            throw new \RuntimeException(
                'Cannot open the counter file: ' . $this->file()
            );
        }

        try {
            flock($handle, LOCK_EX);

            $raw = stream_get_contents($handle);
            $data = json_decode(
                $raw === false || $raw === '' ? '{}' : $raw,
                true
            );

            if (!is_array($data)) {
                $data = [];
            }

            $result = $fn($data);

            ftruncate($handle, 0);
            rewind($handle);
            fwrite($handle, (string) json_encode($data));
            fflush($handle);

            return $result;
        } finally {
            flock($handle, LOCK_UN);
            fclose($handle);
        }
    }
}