import sys,os
p=sys.argv[1]; s=open(p).read(); name=os.path.basename(p)
if 'HKSHARE238' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',name,s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
if name=='Prepare.php':
    rep("$pax[$i] = ['type' => $t, 'room' => in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing', 'reserved' => true];",
        "$pax[$i] = ['type' => $t, 'room' => in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing', 'reserved' => true];\n\n            /* HKSHARE238: Gender Sharing / Family Sharing is chosen at the reservation for a Sharing room */\n            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {\n                $pax[$i]['sharing'] = $p['sharing'];\n            }")
    rep("$pax[$i] = ['reserved' => true] + array_intersect_key($p, array_flip($keep));",
        "$pax[$i] = ['reserved' => true] + array_intersect_key($p, array_flip($keep));\n\n            if (!empty($old[$i]['sharing'])) {\n                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 fixed by the reservation */\n            }")
    rep("$slot = $old[$i]['type'] ?? null;",
        "$slot = $old[$i]['type'] ?? null;\n\n            if (!empty($old[$i]['sharing'])) {\n                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 */\n            }")
elif name=='AutoVoucher.php':
    rep("$sh = in_array($sh, ['Family', 'Male Sharing', 'Female Sharing'], true) ? $sh : 'Private (Whole Room)';",
        "if ($sh === 'Gender') { /* HKSHARE238: Gender Sharing becomes Male or Female Sharing from the passport */\n                $sx = (string) ($p['sex'] ?? '');\n                $sh = $room === 'Sharing' ? ($sx === 'F' || $sx === 'Female' ? 'Female Sharing' : ($sx === 'M' || $sx === 'Male' ? 'Male Sharing' : '')) : '';\n            }\n\n            $sh = in_array($sh, ['Family', 'Male Sharing', 'Female Sharing'], true) ? $sh : 'Private (Whole Room)';")
else: print('STOP name'); sys.exit(1)
open(p,'w').write(s); print('patched',name)
