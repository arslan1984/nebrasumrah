import sys
kind, p = sys.argv[1], sys.argv[2]
s = open(p).read()
if 'HKROOMCAP204' in s:
    print('already patched'); sys.exit(0)
if kind == 'php':
    a = "        $min = $this->minPrices($pkg);\n        $now = time();\n        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');\n\n        if (count($pax) > $avail) {\n            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');\n        }\n\n        [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $min, $rooms, false);\n\n        $e->set('roe', $roe > 0 ? $roe : null);"
    if s.count(a) != 1:
        print('STOP: php anchor not found'); sys.exit(1)
    add = """        /* HKROOMCAP204: a Double / Triple / Quad room must be filled: adults + children (infants take no bed) in multiples of the room size */
        $cap = ['Double' => 2, 'Triple' => 3, 'Quad' => 4];
        $beds = [];

        foreach ($pax as $q) {
            if (($q['type'] ?? '') !== 'Infant') {
                $beds[$q['room']] = ($beds[$q['room']] ?? 0) + 1;
            }
        }

        foreach ($cap as $room => $size) {
            $n = $beds[$room] ?? 0;

            if ($n > 0 && $n % $size !== 0) {
                $need = $size - ($n % $size);
                throw new BadRequest($room . ' rooms hold ' . $size . ' people: you chose ' . $n . '. Add ' . $need . ' more or choose another room type.');
            }
        }

"""
    s = s.replace(a, add + a)
else:
    a = "            else if (this.pax.length > this.avail) { msg = 'Only ' + this.avail + ' seat(s) are available.'; }\n"
    if s.count(a) != 1:
        print('STOP: js anchor not found'); sys.exit(1)
    add = """            /* HKROOMCAP204: a Double / Triple / Quad room must be filled (adults + children in multiples of the room size) */
            else if ({Double: 2, Triple: 3, Quad: 4}[this.room] && (function () { var n = self.pax.filter(function (x) { return x.type !== 'Infant'; }).length, c = {Double: 2, Triple: 3, Quad: 4}[self.room]; if (n % c) { msg = self.room + ' rooms hold ' + c + ' people: you chose ' + n + '. Add ' + (c - n % c) + ' more passenger(s) or choose another room type.'; return true; } return false; })()) { }
"""
    s = s.replace(a, a + add)
open(p, 'w').write(s)
print('patched')
