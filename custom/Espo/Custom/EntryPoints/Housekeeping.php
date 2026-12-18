<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/** Mobile page for housekeeping: rooms to clean, one "Cleaned" button each. ?entryPoint=cleaning (the old housekeeping link still works) */
class Housekeeping implements EntryPoint
{
    public function __construct(private EntityManager $em, private Acl $acl, private RoomService $rooms, private \Espo\Entities\User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('Housekeeping') && !\Espo\Custom\Classes\HotelKurki\KsaAccess::may($this->em, $this->user)) {
            throw new Forbidden();
        }

        $repo = $this->em->getRDBRepository('CRoom');
        $done = (string) $request->getQueryParam('done');

        if ($done !== '' && $request->getHeader('X-Hk-Action') === 'cleaned') {
            $room = $repo->getById($done);
            $ok = false;

            if ($room && in_array((string) $room->get('roomStatus'), ['Needs Cleaning', 'Cleaning'], true)) {
                $since = $room->get('modifiedAt');
                $wait = '';

                if ($since) {
                    $m = max(0, (int) round((time() - strtotime($since . ' UTC')) / 60));
                    $wait = $m >= 60 ? intdiv($m, 60) . 'h ' . ($m % 60) . 'm' : $m . ' min';
                }

                $room->set('roomStatus', 'Available');
                $this->em->saveEntity($room);
                $this->rooms->refresh([$done]);
                $ok = true;

                try {
                    $hotel = $room->get('hotelId') ? $this->em->getEntityById('CHotel', (string) $room->get('hotelId')) : null;
                    $now = new \DateTime('now', new \DateTimeZone('Asia/Karachi'));
                    $open = $this->em->getRDBRepository('CHousekeeping')->where(['roomId' => $room->getId(), 'housekeepingStatus' => ['Dirty', 'Cleaning']])->order('createdAt', 'ASC')->find();
                    $tasks = [];

                    foreach ($open as $t) {
                        $tasks[] = $t;
                    }

                    if (!$tasks) {
                        $t = $this->em->getNewEntity('CHousekeeping');
                        $t->set(['name' => mb_strtoupper('Room ' . $room->get('roomNumber') . ($hotel ? ' - ' . $hotel->get('name') : '')), 'roomId' => $room->getId(), 'createdById' => $this->user->getId()]);
                        $tasks[] = $t;
                    } elseif ($tasks[0]->get('createdAt')) {
                        $m = max(0, (int) round((time() - strtotime($tasks[0]->get('createdAt') . ' UTC')) / 60));
                        $wait = $m >= 60 ? intdiv($m, 60) . 'h ' . ($m % 60) . 'm' : $m . ' min';
                    }

                    foreach ($tasks as $t) {
                        $t->set([
                            'housekeepingStatus' => 'Clean',
                            'cleaningDate' => $now->format('Y-m-d'),
                            'notes' => trim((string) $t->get('notes')) . ($t->get('notes') ? "\n" : '') . mb_strtoupper('Cleaned by ' . $this->user->get('name') . ' at ' . $now->format('h:i A') . ($wait ? ' - waited ' . $wait . ' for cleaning' : '')),
                            'modifiedById' => $this->user->getId(),
                        ]);
                        $this->em->saveEntity($t);
                    }
                } catch (\Throwable $e) {
                    // the room is already cleaned; a failed log line must not undo that
                }
            }

            $response->setHeader('Content-Type', 'application/json');
            $response->writeBody(json_encode(['ok' => $ok]));

            return;
        }

        $hotels = [];
        foreach ($this->em->getRDBRepository('CHotel')->select(['id', 'name'])->find() as $h) {
            $hotels[$h->getId()] = (string) $h->get('name');
        }

        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $todo = [];
        $blocked = [];

        foreach ($repo->where(['roomStatus' => ['Needs Cleaning', 'Cleaning', 'Maintenance', 'Out of Order']])->order('roomNumber')->find() as $r) {
            $row = [
                'id' => $r->getId(), 'no' => (string) $r->get('roomNumber'), 'hotel' => $hotels[(string) $r->get('hotelId')] ?? '',
                'floor' => (string) $r->get('floor'), 'type' => (string) $r->get('roomType'), 'beds' => (string) $r->get('bedCapacity'),
                'status' => (string) $r->get('roomStatus'), 'next' => '',
            ];

            if (in_array($row['status'], ['Maintenance', 'Out of Order'], true)) {
                $blocked[] = $row;
                continue;
            }

            $b = $this->em->getRDBRepository('CBooking')->where(['roomId' => $r->getId(), 'bookingStatus' => ['Pending', 'Confirmed'], 'checkIn>=' => $today])->order('checkIn')->findOne();

            if ($b) {
                $d = (string) $b->get('checkIn');
                $row['next'] = $d === $today ? 'Guest arrives TODAY' : 'Next guest ' . date('d M', strtotime($d));
                $row['urgent'] = $d === $today;
            }

            $todo[] = $row;
        }

        usort($todo, fn ($a, $b) => [empty($a['urgent']), $a['hotel'], $a['floor'], $a['no']] <=> [empty($b['urgent']), $b['hotel'], $b['floor'], $b['no']]);

        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES);
        $card = function (array $r, bool $btn) use ($e) {
            return '<div class="c' . (!empty($r['urgent']) ? ' u' : '') . '" data-id="' . $e($r['id']) . '"><div class="i"><b>Room ' . $e($r['no']) . '</b><span>' . $e($r['hotel']) . '</span><small>Floor ' . $e($r['floor'] ?: '-') . ' &middot; ' . $e($r['type']) . ' &middot; ' . $e($r['beds']) . ' beds</small>'
                . ($r['next'] ? '<em>' . $e($r['next']) . '</em>' : '') . (!$btn ? '<em class="x">' . $e($r['status']) . '</em>' : '') . '</div>'
                . ($btn ? '<button>Cleaned &#10003;</button>' : '') . '</div>';
        };

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cleaning Page</title><style>'
            . 'body{margin:0;font-family:Segoe UI,Arial,sans-serif;background:#eef3fa;color:#0a2c55}header{background:linear-gradient(135deg,#0a2c55,#16438c);color:#f3d98b;padding:16px 16px 14px;position:sticky;top:0}'
            . 'header h1{margin:0;font-size:19px}header p{margin:3px 0 0;color:#cfe0f7;font-size:13px}main{padding:12px;max-width:640px;margin:auto}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5f7391;margin:16px 4px 8px}'
            . '.c{display:flex;gap:10px;align-items:center;background:#fff;border-radius:14px;padding:12px 12px 12px 14px;margin-bottom:10px;border-left:6px solid #8e5bd6;box-shadow:0 3px 10px rgba(8,34,68,.08)}.c.u{border-left-color:#d64545}'
            . '.i{flex:1;min-width:0}.i b{display:block;font-size:20px}.i span{display:block;font-weight:700;font-size:13px;margin-top:1px}.i small{display:block;color:#5f7391;margin-top:2px}.i em{display:inline-block;margin-top:5px;font-style:normal;font-weight:800;font-size:12px;color:#a35f00;background:#fff0d6;border-radius:99px;padding:2px 10px}.i em.x{color:#b42323;background:#fde2e2}'
            . 'button{border:0;background:linear-gradient(135deg,#1f9d57,#14753f);color:#fff;font-weight:800;font-size:15px;padding:16px 16px;border-radius:12px;min-width:112px}button:disabled{opacity:.5}.empty{text-align:center;padding:40px 10px;color:#5f7391;font-weight:700}</style></head><body>'
            . '<header><h1>Cleaning Page</h1><p><span id="n">' . count($todo) . '</span> room(s) to clean &middot; ' . date('d M Y', strtotime($today)) . '</p></header><main>'
            . '<h2>Rooms to clean</h2><div id="list">' . ($todo ? implode('', array_map(fn ($r) => $card($r, true), $todo)) : '<div class="empty">All rooms are clean &#10003;</div>') . '</div>'
            . ($blocked ? '<h2>Blocked (information only)</h2>' . implode('', array_map(fn ($r) => $card($r, false), $blocked)) : '')
            . '</main><script>document.addEventListener("click",function(ev){var b=ev.target.closest("button");if(!b)return;var c=b.closest(".c");b.disabled=true;b.textContent="...";'
            . 'fetch("?entryPoint=cleaning&done="+c.getAttribute("data-id"),{credentials:"same-origin",cache:"no-store",headers:{"X-Hk-Action":"cleaned"}}).then(function(r){return r.json()}).then(function(j){if(j.ok){try{localStorage.setItem("hkRoomChanged",String(Date.now()));var bc=new BroadcastChannel("hk-room");bc.postMessage("changed");bc.close()}catch(e){}c.remove();var n=document.getElementById("n");n.textContent=Math.max(0,+n.textContent-1);if(!document.querySelector("#list .c"))document.getElementById("list").innerHTML="<div class=\"empty\">All rooms are clean &#10003;</div>"}else{location.reload()}}).catch(function(){b.disabled=false;b.textContent="Retry"})});'
            . 'setInterval(function(){if(!document.hidden)location.reload()},90000);</script></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->setHeader('Cache-Control', 'no-store');
        $response->writeBody($html);
    }
}
