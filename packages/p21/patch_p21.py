import os, sys
A = os.environ.get('APP', '/var/www/espocrm')
D = A + '/custom/Espo/Custom/Classes/HotelKurki/Accounting/'

def patch(path, old, new, marker):
    t = open(path, encoding='utf-8').read()
    if marker in t:
        print('already', path); return
    if t.count(old) != 1:
        print('ANCHOR-MISSING in', path); sys.exit(2)
    open(path, 'w', encoding='utf-8').write(t.replace(old, new, 1))
    print('patched', path)

# transport: same route even when written differently (JED APT - MAK HOTEL = JEDDAH AIRPORT - MAKKAH)
patch(D + 'Quote.php',
"""        $name = strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $name));
        $words = array_filter(explode(' ', $name), fn($w) => $w !== '' && !in_array($w, ['by', 'the', 'and'], true));

        return implode(' ', $words);""",
"""        /* HKP21: short and long spellings are the same place (JED APT - MAK HOTEL = JEDDAH AIRPORT - MAKKAH) */
        $name = strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $name));
        $same = ['apt' => 'airport', 'jed' => 'jeddah', 'mak' => 'makkah', 'makka' => 'makkah', 'mecca' => 'makkah', 'mad' => 'madinah', 'med' => 'madinah', 'medina' => 'madinah', 'madina' => 'madinah', 'ziarat' => 'ziyarat', 'ziyara' => 'ziyarat'];
        $words = array_filter(explode(' ', $name), fn($w) => $w !== '' && !in_array($w, ['by', 'the', 'and', 'hotel', 'to'], true));
        $words = array_map(fn($w) => $same[$w] ?? $w, array_values($words));

        if (in_array('ziyarat', $words, true)) {
            sort($words);
        }

        return implode(' ', $words);""", 'HKP21')

# hotels: "MASARAT GOLDEN / SIMILAR" is the hotel "MASARAT GOLDEN"
patch(D + 'RateBook.php',
"""        $h = $this->entityManager->getRDBRepository('CHotel')->where(['name' => trim((string) $name)])->findOne();

        return $h ? $h->getId() : null;""",
"""        $h = $this->entityManager->getRDBRepository('CHotel')->where(['name' => trim((string) $name)])->findOne();

        if ($h) {
            return $h->getId();
        }

        /* HKP21: the voucher may say "MASARAT GOLDEN / SIMILAR 600 M" while the hotel is "MASARAT GOLDEN" */
        $key = function (string $n): string {
            $n = strtoupper($n);
            $n = preg_replace('/\\b\\d+\\s*M\\b/', ' ', $n);
            $n = preg_replace('/[^A-Z0-9\\/]+/', ' ', $n);

            return trim(preg_replace('/\\s*\\/\\s*SIMILAR\\b.*$/', '', trim($n)));
        };
        $first = fn(string $n): string => trim(explode('/', $key($n))[0]);
        $want = $key((string) $name);
        $wantFirst = $first((string) $name);
        $loose = null;

        foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $c) {
            $cn = (string) $c->get('name');

            if ($key($cn) === $want) {
                return $c->getId();
            }

            if ($loose === null && $wantFirst !== '' && $first($cn) === $wantFirst) {
                $loose = $c->getId();
            }
        }

        return $loose;""", 'HKP21')
