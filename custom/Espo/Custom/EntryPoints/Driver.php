<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\EntryPoint\Traits\NoAuth;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Custom\Controllers\TransportBoard;
use Espo\ORM\EntityManager;

/** Shared driver page, no login: ?entryPoint=driver&key=... The driver picks his own name and sees his trips. */
class Driver implements EntryPoint
{
    use NoAuth;

    public function __construct(private EntityManager $em, private Config $config) {}

    public function run(Request $request, Response $response): void
    {
        if (!hash_equals(TransportBoard::key($this->config), (string) $request->getQueryParam('key'))) {
            throw new Forbidden();
        }

        $do = (string) $request->getQueryParam('do');

        if ($do !== '') {
            $response->setHeader('Content-Type', 'application/json');
            $response->setHeader('Cache-Control', 'no-store');
            $response->writeBody(json_encode($this->api($request, $do)));

            return;
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->setHeader('Cache-Control', 'no-store');
        $response->writeBody($this->page());
    }

    private function api(Request $request, string $do): array
    {
        if ($do === 'drivers') {
            $o = [];

            foreach ($this->em->getRDBRepository('CDriver')->where(['isActive' => true])->order('name')->find() as $d) {
                $o[] = ['id' => $d->getId(), 'name' => (string) $d->get('name')];
            }

            return ['drivers' => $o];
        }

        $driver = $this->em->getEntityById('CDriver', (string) $request->getQueryParam('driver'));

        if (!$driver) {
            return ['ok' => false];
        }

        $today = new \DateTime('now', new \DateTimeZone('Asia/Riyadh'));

        if ($do === 'trips') {
            $from = $today->format('Y-m-d');
            $to = (clone $today)->modify('+2 days')->format('Y-m-d');
            $out = [];

            foreach ($this->em->getRDBRepository('CTransportTrip')->where(['driverId' => $driver->getId(), 'tripDate>=' => $from, 'tripDate<=' => $to, 'status!=' => 'CANCELLED'])->order('tripDate')->order('tripTime')->find() as $t) {
                $rq = [];

                foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $t->getId(), 'status!=' => 'CANCELLED'])->find() as $q) {
                    $rq[] = ['name' => (string) $q->get('name'), 'pax' => (int) $q->get('pax'), 'flight' => (string) $q->get('flightNo'), 'phone' => (string) $q->get('phone'), 'pickup' => (string) $q->get('pickup'), 'dropoff' => (string) $q->get('dropoff')];
                }

                $out[] = ['id' => $t->getId(), 'date' => (string) $t->get('tripDate'), 'time' => (string) $t->get('tripTime'), 'route' => (string) $t->get('route'), 'status' => (string) $t->get('status'), 'vehicle' => (string) $t->get('vehicleName'), 'pax' => (int) $t->get('passengers'), 'requests' => $rq];
            }

            return ['name' => (string) $driver->get('name'), 'today' => $from, 'trips' => $out];
        }

        if ($do === 'ping' && $request->getHeader('X-Tr-Action') === 'set') {
            $t = $this->em->getEntityById('CTransportTrip', (string) $request->getQueryParam('trip'));
            $lat = (float) $request->getQueryParam('lat');
            $lng = (float) $request->getQueryParam('lng');

            if (!$t || $t->get('driverId') !== $driver->getId() || $t->get('status') !== 'ON THE WAY' || abs($lat) > 90 || abs($lng) > 180 || ($lat == 0 && $lng == 0)) {
                return ['ok' => false];
            }

            $sp = $request->getQueryParam('speed');
            $t->set(['lastLat' => $lat, 'lastLng' => $lng, 'lastSpeed' => is_numeric($sp) ? (float) $sp : null, 'lastPingAt' => gmdate('Y-m-d H:i:s')]);
            $this->em->saveEntity($t, ['skipHooks' => true, 'silent' => true]);

            return ['ok' => true];
        }

        if ($do === 'set' && $request->getHeader('X-Tr-Action') === 'set') {
            $t = $this->em->getEntityById('CTransportTrip', (string) $request->getQueryParam('trip'));
            $st = (string) $request->getQueryParam('status');

            if (!$t || $t->get('driverId') !== $driver->getId() || !in_array($st, ['ON THE WAY', 'DONE'], true) || in_array($t->get('status'), ['DONE', 'CANCELLED'], true)) {
                return ['ok' => false];
            }

            $now = gmdate('Y-m-d H:i:s');
            $t->set('status', $st);
            $t->set($st === 'DONE' ? 'doneAt' : 'startedAt', $now);
            $this->em->saveEntity($t);

            if ($st === 'DONE') {
                foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $t->getId(), 'status' => 'ASSIGNED'])->find() as $q) {
                    $q->set('status', 'DONE');
                    $this->em->saveEntity($q);
                }
            }

            return ['ok' => true];
        }

        return ['ok' => false];
    }

    private function page(): string
    {
        return <<<'HTML'
<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Driver Page</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Segoe UI,Arial,sans-serif;background:#eef2fa;color:#0b2a5b}
header{background:linear-gradient(135deg,#071d42,#16438c);border-bottom:4px solid #d9b25f;color:#f3d98b;padding:16px}header h1{margin:0;font-size:20px}header small{color:#fff;opacity:.85}
main{max-width:560px;margin:0 auto;padding:14px}.btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:17px;font-weight:700;margin:8px 0;background:#0b2a5b;color:#f3d98b;border:2px solid #d9b25f}
.t{background:#fff;border-radius:14px;padding:14px;margin:12px 0;box-shadow:0 3px 12px rgba(11,42,91,.1);border-left:6px solid #d9b25f}.t b{font-size:18px}.t .m{opacity:.75;font-size:13px;margin:3px 0 8px}
.p{border-top:1px solid #e3e9f4;padding:7px 0;font-size:14px}.p a{color:#16438c;font-weight:700}.go{background:#d9a02f;color:#fff;border:0}.ok{background:#1a8f4c;color:#fff;border:0}
.tag{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;background:#e3e9f4}.gps{background:#e3f6ea;color:#14663a;border-radius:10px;padding:10px 12px;font-weight:700;font-size:14px;margin:8px 0}.gps.bad{background:#fdeaea;color:#a33a3a}
.link{background:none;border:0;color:#16438c;text-decoration:underline;font-size:14px;margin-top:10px}
</style></head><body><header><h1>Driver Page</h1><small id="sub">Choose your name</small></header><main id="m"></main>
<script>
var Q=location.search.replace(/&?(do|driver|trip|status)=[^&]*/g,''),M=document.getElementById('m'),SUB=document.getElementById('sub');
function api(a,extra,post){return fetch(location.pathname+Q+'&do='+a+(extra||''),{headers:post?{'X-Tr-Action':'set'}:{}}).then(function(r){return r.json()});}
function esc(s){var d=document.createElement('div');d.textContent=s==null?'':s;return d.innerHTML}
function fd(s){var m=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p=s.split('-');return p[2]+' '+m[+p[1]-1]+' '+p[0]}
function pick(){SUB.textContent='Choose your name';api('drivers').then(function(r){var h='';(r.drivers||[]).forEach(function(d){h+='<button class="btn" data-i="'+d.id+'">'+esc(d.name)+'</button>'});M.innerHTML=h||'<p>No drivers yet.</p>';
 [].forEach.call(M.querySelectorAll('button'),function(b){b.onclick=function(){try{localStorage.setItem('trDriver',b.dataset.i)}catch(e){}show(b.dataset.i)}})})}
function show(id){api('trips','&driver='+id).then(function(r){if(r.ok===false){try{localStorage.removeItem('trDriver')}catch(e){}return pick()}
 SUB.textContent=r.name;var h='<div id="gps" class="gps" style="display:none"></div>';if(!r.trips.length)h+='<p>No trips for you in the next 3 days.</p>';
 r.trips.forEach(function(t){h+='<div class="t"><b>'+esc(t.time||'--')+' &nbsp; '+esc(t.route)+'</b><div class="m">'+fd(t.date)+(t.date==r.today?' (TODAY)':'')+' &middot; '+esc(t.vehicle)+' &middot; '+t.pax+' passengers &middot; <span class="tag">'+esc(t.status)+'</span></div>';
  t.requests.forEach(function(q){h+='<div class="p"><b>'+esc(q.name)+'</b> ('+q.pax+')'+(q.flight?' &middot; '+esc(q.flight):'')+(q.phone?' &middot; <a href="tel:'+esc(q.phone)+'">'+esc(q.phone)+'</a>':'')+'</div>'});
  if(t.status=='PLANNED')h+='<button class="btn go" data-t="'+t.id+'" data-s="ON THE WAY">Start trip</button>';
  if(t.status=='ON THE WAY')h+='<button class="btn ok" data-t="'+t.id+'" data-s="DONE">Trip finished</button>';h+='</div>'});
 h+='<button class="link" id="chg">Not you? Change name</button>';M.innerHTML=h;
 track(id,r.trips.filter(function(t){return t.status=='ON THE WAY'}).map(function(t){return t.id}));
 [].forEach.call(M.querySelectorAll('button[data-t]'),function(b){b.onclick=function(){if(b.dataset.s=='ON THE WAY'&&navigator.geolocation&&window.isSecureContext){navigator.geolocation.getCurrentPosition(function(p){TK.pos=p.coords},function(){},{enableHighAccuracy:true,timeout:8000})}b.disabled=true;api('set','&driver='+id+'&trip='+b.dataset.t+'&status='+encodeURIComponent(b.dataset.s),true).then(function(){show(id)})}});
 document.getElementById('chg').onclick=function(){try{localStorage.removeItem('trDriver')}catch(e){}pick()}})}
var TK={w:null,ids:[],pos:null,iv:null,wl:null,msg:''};
function sendPing(id){if(!TK.pos||!TK.ids.length)return;TK.ids.forEach(function(t){api('ping','&driver='+id+'&trip='+t+'&lat='+TK.pos.latitude+'&lng='+TK.pos.longitude+'&speed='+(TK.pos.speed==null?'':TK.pos.speed),true)})}
function track(id,ids){TK.ids=ids;var b=document.getElementById('gps');
 if(!ids.length){if(TK.w!=null&&navigator.geolocation){navigator.geolocation.clearWatch(TK.w)}TK.w=null;clearInterval(TK.iv);TK.iv=null;try{if(TK.wl){TK.wl.release()}}catch(e){}TK.wl=null;if(b)b.style.display='none';return}
 if(b){b.style.display='block'}
 if(!window.isSecureContext||!navigator.geolocation){TK.msg='Live location needs a secure (https) link. It will work once the CRM is on the website.';if(b){b.textContent=TK.msg;b.className='gps bad'}return}
 if(TK.w==null){TK.w=navigator.geolocation.watchPosition(function(p){TK.pos=p.coords;TK.msg='';var x=document.getElementById('gps');if(x){x.textContent='\uD83D\uDCCD Sharing your live location - keep this page open';x.className='gps'}},function(er){var x=document.getElementById('gps');if(x){x.textContent=er.code==1?'Location is blocked. Allow location for this page in your phone settings, then reload.':'Cannot find your location yet. Go outside or turn on GPS.';x.className='gps bad'}},{enableHighAccuracy:true,maximumAge:5000,timeout:20000})}
 if(!TK.iv){TK.iv=setInterval(function(){sendPing(id)},8000)}
 try{if(navigator.wakeLock&&!TK.wl){navigator.wakeLock.request('screen').then(function(l){TK.wl=l;l.addEventListener('release',function(){TK.wl=null})}).catch(function(){})}}catch(e){}
 if(b&&!TK.pos){b.textContent='\uD83D\uDCCD Finding your location...';b.className='gps'}}
var s=null;try{s=localStorage.getItem('trDriver')}catch(e){}s?show(s):pick();setInterval(function(){var x=null;try{x=localStorage.getItem('trDriver')}catch(e){}if(x&&!document.querySelector('button:disabled'))show(x)},30000);
</script></body></html>
HTML;
    }
}
