<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;

/** Room board: beds and sharing type per room for any date, with assignment of waiting bookings (?entryPoint=roomBoard). */
class RoomBoard implements EntryPoint
{
    public function run(Request $request, Response $response): void
    {
        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody(<<<'HTMLPAGE'
<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Room Board</title><style>
*{box-sizing:border-box}
:root{--bg:#eef2f8;--panel:#fff;--ink:#10243f;--mute:#5d708c;--line:#dbe3ef;--navy:#0a2c55;--gold:#d9b25f;--male:#1f6fb2;--female:#b0407a;--fam:#1f9a63;--whole:#6b5b95;--empty:#f4f7fb;--ok:#1f9a63;--bad:#c0392b}
body{margin:0;background:var(--bg);color:var(--ink);font:13px/1.4 "Segoe UI",system-ui,sans-serif;text-transform:uppercase}
header{background:#10243f;color:#fff;padding:12px 18px;border-bottom:4px solid var(--gold);display:flex;gap:14px;flex-wrap:wrap;align-items:center;justify-content:space-between}
h1{margin:0;font-size:17px;letter-spacing:1.5px}.sub{color:#b8c7de;font-size:11px;letter-spacing:1px;margin-top:2px}
.ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
select,input[type=date]{font:inherit;font-weight:700;font-size:12px;border:1px solid var(--gold);border-radius:8px;padding:6px 8px;background:#fff;color:var(--ink);text-transform:uppercase;max-width:300px}
.btn,.tabs button{font:inherit;font-weight:700;font-size:11px;letter-spacing:1px;text-transform:uppercase;border:1px solid var(--gold);background:transparent;color:inherit;border-radius:99px;padding:6px 13px;cursor:pointer}
header .btn{color:#fff}.btn.pri,.tabs button.on{background:var(--gold);color:#10243f}
.wrap{padding:12px 18px 40px}
.sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px}
.sum div{background:var(--panel);border-radius:12px;padding:8px 14px;border:1px solid var(--line)}.sum b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.sum span{font-size:10px;color:var(--mute);letter-spacing:1px}
.main{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:12px;align-items:start}@media(max-width:950px){.main{grid-template-columns:1fr}}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px}.card h2{margin:0 0 8px;font-size:12px;letter-spacing:1.5px;color:var(--mute)}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.legend{display:flex;gap:12px;flex-wrap:wrap;font-size:10px;color:var(--mute);margin:0 0 8px}.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:7px}
.room{border:2px solid var(--line);background:var(--empty);border-radius:10px;padding:6px 7px 7px;cursor:pointer;text-align:start;font:inherit;color:inherit;min-width:0;text-transform:uppercase}
.room .n{font-weight:800;font-size:14px;display:flex;justify-content:space-between;font-variant-numeric:tabular-nums}.room .n em{font-style:normal;font-size:9px;letter-spacing:1px;color:var(--c,var(--mute))}
.dots{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.dots s{width:10px;height:10px;border-radius:50%;border:2px solid var(--c,var(--mute));display:block}.dots s.f{background:var(--c,var(--mute))}
.room .c{font-size:9px;color:var(--mute);margin-top:4px;letter-spacing:.5px}
.room.M{--c:var(--male);border-color:var(--male)}.room.F{--c:var(--female);border-color:var(--female)}.room.K{--c:var(--fam);border-color:var(--fam)}.room.W{--c:var(--whole);border-color:var(--whole)}.room.X{border-color:var(--bad);--c:var(--bad)}
.room.full{opacity:.75}.room.ok{outline:3px solid var(--ok);outline-offset:1px;opacity:1}.room.no{opacity:.25;cursor:not-allowed}.room.sel{box-shadow:0 0 0 3px var(--gold)}.room.off{background:repeating-linear-gradient(45deg,#e9edf3,#e9edf3 6px,#f4f7fb 6px,#f4f7fb 12px)}
.q{display:flex;flex-direction:column;gap:7px;max-height:340px;overflow:auto}
.bk{border:2px solid var(--line);border-radius:12px;padding:8px 10px;cursor:pointer;background:var(--empty);text-align:start;font:inherit;color:inherit;text-transform:uppercase}.bk.on{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold)}.bk b{display:block;font-size:12px}.bk small{color:var(--mute);font-size:10px;letter-spacing:.5px}
.tag{display:inline-block;font-size:9px;font-weight:800;letter-spacing:1px;padding:2px 8px;border-radius:99px;color:#fff;margin-top:4px}.tag.M{background:var(--male)}.tag.F{background:var(--female)}.tag.K{background:var(--fam)}.tag.W{background:var(--whole)}
.det p{margin:3px 0;font-size:12px}.det .g{border-top:1px solid var(--line);padding:6px 0;font-size:11px}.row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.row .btn{padding:4px 10px;font-size:10px}
.toast{position:sticky;bottom:10px;margin-top:12px;background:var(--navy);color:#fff;border-radius:12px;padding:10px 14px;font-size:12px;border-left:5px solid var(--gold);min-height:40px}.toast.bad{border-left-color:var(--bad)}
.hint{font-size:11px;color:var(--mute);margin:0}a{color:var(--navy);font-weight:700}
</style></head><body>
<header><div><h1>Room Board</h1><div class="sub" id="sub">LOADING…</div></div>
<div class="ctl"><select id="hotel"></select><button class="btn" id="prev">◀</button><input type="date" id="date"><button class="btn" id="next">▶</button><button class="btn" id="today">TODAY</button><button class="btn" id="reload">REFRESH</button></div></header>
<div class="wrap"><div class="sum" id="sum"></div>
<div class="main"><div class="card"><div class="tabs" id="tabs"></div>
<div class="legend"><span><i style="background:var(--male)"></i>MALE SHARING</span><span><i style="background:var(--female)"></i>FEMALE SHARING</span><span><i style="background:var(--fam)"></i>FAMILY SHARING</span><span><i style="background:var(--whole)"></i>WHOLE ROOM</span><span>● BED TAKEN ○ BED FREE</span></div>
<div class="grid" id="grid"></div></div>
<div style="display:flex;flex-direction:column;gap:12px;min-width:0">
<div class="card"><h2>BOOKINGS WAITING FOR A ROOM <span id="qn"></span></h2><div class="q" id="q"></div><p class="hint" id="qh" style="margin-top:6px"></p></div>
<div class="card det" id="det"><h2>ROOM DETAIL</h2><p class="hint">CLICK A ROOM TO SEE WHO IS IN IT.</p></div></div></div>
<div class="toast" id="toast">SELECT A BOOKING ON THE RIGHT, THEN A GREEN ROOM.</div></div>
<script>
var B='api/v1/',ACT=['Pending','Confirmed','Checked In'],BED=['Male Sharing','Female Sharing'];
var MS=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
var KIND={'Male Sharing':['M','MALE SHARING'],'Female Sharing':['F','FEMALE SHARING'],'Family Sharing':['K','FAMILY SHARING'],'No Sharing':['W','WHOLE ROOM'],'Gender Sharing':['W','GENDER SHARING']};
var S={hotels:[],hotel:'',date:'',rooms:[],rmap:{},bks:[],floor:null,sel:null,selRoom:null,busy:false};
function $(i){return document.getElementById(i)}
function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function addDays(s,n){var d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)}
function fmt(s){if(!s)return '—';var p=s.split('-');return +p[2]+' '+MS[+p[1]-1]+' '+p[0]}
function say(t,bad){var e=$('toast');e.textContent=t;e.className='toast'+(bad?' bad':'')}
function q(o,p){var a=[];Object.keys(o).forEach(function(k){var v=o[k],key=p?p+'['+k+']':k;if(v!==null&&typeof v==='object')a.push(q(v,key));else a.push(key+'='+encodeURIComponent(v))});return a.join('&')}
function api(m,u,b){return fetch(B+u,{method:m,credentials:'include',headers:{'X-Requested-With':'XMLHttpRequest','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){if(!r.ok)return r.text().then(function(t){var why=r.headers.get('X-Status-Reason')||'';throw new Error(why||('ERROR '+r.status))});return r.json()})}
function all(ent,params){var out=[];function go(o){return api('GET',ent+'?maxSize=200&offset='+o+'&'+params).then(function(j){out=out.concat(j.list);return out.length<j.total&&j.list.length?go(o+200):out})}return go(0)}
function rids(b){var a=(b.roomsIds||[]).slice();if(b.roomId&&a.indexOf(b.roomId)<0)a.unshift(b.roomId);return a}
function validRooms(b){return rids(b).filter(function(i){return S.rmap[i]})}
function need(b,cap){return BED.indexOf(b.sharingType)>=0?Math.max(1,b.pax||0):cap}
function occ(r,a,z,except){var used=0,kinds={},list=[];S.bks.forEach(function(b){if(b.id===except)return;if(validRooms(b).indexOf(r.id)<0)return;if(!(b.checkIn<z&&b.checkOut>a))return;list.push(b);kinds[b.sharingType]=1;used+=need(b,r.cap)});var k=Object.keys(kinds);return {used:used,list:list,kind:k.length===1?k[0]:'',mixed:k.length>1}}
function canTake(r,b){if(r.off)return false;if(r.cap<1)return false;var o=occ(r,b.checkIn,b.checkOut,b.id);if(!o.list.length)return BED.indexOf(b.sharingType)>=0?true:r.cap>=Math.max(1,b.pax||0);
 if(BED.indexOf(b.sharingType)<0||o.mixed||o.kind!==b.sharingType)return false;return r.cap-o.used>=Math.max(1,b.pax||1)}
function why(r,b){if(r.off)return 'ROOM '+r.n+' IS OUT OF SERVICE ('+r.status+').';var o=occ(r,b.checkIn,b.checkOut,b.id);
 if(!o.list.length)return 'ROOM '+r.n+' HAS '+r.cap+' BEDS, THE BOOKING NEEDS '+b.pax+'.';
 if(BED.indexOf(b.sharingType)<0)return 'ROOM '+r.n+' IS ALREADY TAKEN FROM '+fmt(o.list[0].checkIn)+' TO '+fmt(o.list[0].checkOut)+' ('+o.list[0].bookingNumber+'). THIS BOOKING NEEDS A WHOLE ROOM.';
 if(o.mixed||o.kind!==b.sharingType)return 'ROOM '+r.n+' IS '+(KIND[o.kind]?KIND[o.kind][1]:'MIXED')+'. THIS BOOKING IS '+KIND[b.sharingType][1]+'.';
 return 'ROOM '+r.n+' HAS ONLY '+(r.cap-o.used)+' FREE BEDS. THE BOOKING NEEDS '+b.pax+'.'}
function load(){S.busy=true;say('LOADING…');var today=iso(new Date());var from=S.date<today?S.date:today;
 return Promise.all([all('CRoom','orderBy=roomNumber&select='+encodeURIComponent('roomNumber,floor,bedCapacity,roomStatus,roomType')+'&'+q({where:[{type:'equals',attribute:'hotelId',value:S.hotel}]})),
  all('CBooking','select='+encodeURIComponent('bookingNumber,name,checkIn,checkOut,bookingStatus,pax,sharingType,roomId,roomsIds,roomNumbers,guestCount')+'&'+q({where:[{type:'equals',attribute:'hotelId',value:S.hotel},{type:'in',attribute:'bookingStatus',value:ACT},{type:'greaterThanOrEquals',attribute:'checkOut',value:from}]}))]).then(function(r){
  S.rooms=r[0].map(function(x){var st=x.roomStatus||'';return {id:x.id,n:x.roomNumber||x.name,f:parseInt(x.floor||String(x.roomNumber).charAt(0),10)||0,cap:+x.bedCapacity||0,status:st,off:['Maintenance','Out of Order'].indexOf(st)>=0}});
  S.rooms.sort(function(a,b){return a.n.localeCompare(b.n,undefined,{numeric:true})});S.rmap={};S.rooms.forEach(function(x){S.rmap[x.id]=x});S.bks=r[1];
  var fl=[];S.rooms.forEach(function(x){if(fl.indexOf(x.f)<0)fl.push(x.f)});fl.sort();if(S.floor===null||fl.indexOf(S.floor)<0)S.floor=fl[0];S.busy=false;render();say(S.sel?'GREEN ROOMS CAN TAKE '+S.sel.bookingNumber+'.':'SELECT A BOOKING ON THE RIGHT, THEN A GREEN ROOM.')})
 .catch(function(e){S.busy=false;say('COULD NOT LOAD: '+e.message,true)})}
function waiting(){var today=iso(new Date());return S.bks.filter(function(b){return b.checkOut>=today&&validRooms(b).length===0}).sort(function(a,b){return a.checkIn<b.checkIn?-1:1})}
function render(){var d=S.date,z=addDays(d,1),tb=0,tu=0,part=0;
 S.rooms.forEach(function(r){if(r.off)return;var o=occ(r,d,z);var u=Math.min(o.used,r.cap);tb+=r.cap;tu+=u;if(u>0&&u<r.cap)part++});
 var wl=waiting();
 $('sub').textContent=(S.hotels.filter(function(h){return h.id===S.hotel})[0]||{name:''}).name+' · '+S.rooms.length+' ROOMS · '+S.rooms.reduce(function(s,r){return s+r.cap},0)+' BEDS · '+fmt(d);
 $('sum').innerHTML='<div><b>'+(tb-tu)+'</b><span>BEDS FREE ON THIS DATE</span></div><div><b>'+tu+' / '+tb+'</b><span>BEDS TAKEN</span></div><div><b>'+part+'</b><span>ROOMS PARTLY FILLED</span></div><div><b>'+wl.length+'</b><span>BOOKINGS WAITING</span></div>';
 var fl=[];S.rooms.forEach(function(x){if(fl.indexOf(x.f)<0)fl.push(x.f)});fl.sort();
 $('tabs').innerHTML=fl.map(function(f){return '<button data-f="'+f+'" class="'+(f===S.floor?'on':'')+'">FLOOR '+f+'</button>'}).join('');
 Array.prototype.forEach.call($('tabs').querySelectorAll('button'),function(b){b.onclick=function(){S.floor=+b.dataset.f;render()}});
 var sb=S.sel,h='';
 S.rooms.filter(function(r){return r.f===S.floor}).forEach(function(r){var o=sb?occ(r,sb.checkIn,sb.checkOut,sb.id):occ(r,d,z);var u=Math.min(o.used,r.cap),k=o.kind,cl='room';
  if(o.mixed)cl+=' X';else if(k&&KIND[k])cl+=' '+KIND[k][0];if(r.off)cl+=' off';if(u>=r.cap&&r.cap>0)cl+=' full';if(S.selRoom===r.id)cl+=' sel';if(sb)cl+=canTake(r,sb)?' ok':' no';
  var dots='';for(var i=0;i<r.cap;i++)dots+='<s class="'+(i<u?'f':'')+'"></s>';
  var lab=r.off?r.status:(u===0?'EMPTY · '+r.cap+' BEDS':(u>=r.cap?'FULL':(r.cap-u)+' FREE'));
  h+='<button class="'+cl+'" data-i="'+r.id+'"><div class="n">'+r.n+'<em>'+(o.mixed?'MIXED':(k&&KIND[k]?KIND[k][0]==='K'?'FAM':KIND[k][0]==='W'?'WHOLE':KIND[k][0]:''))+'</em></div><div class="dots">'+dots+'</div><div class="c">'+lab+'</div></button>'});
 $('grid').innerHTML=h;Array.prototype.forEach.call($('grid').querySelectorAll('.room'),function(b){b.onclick=function(){clickRoom(b.dataset.i)}});
 $('qn').textContent='('+wl.length+')';
 $('q').innerHTML=wl.map(function(b){var kd=KIND[b.sharingType]||['W',b.sharingType||''];var nm=b.roomNumbers?' · WAS ROOM '+b.roomNumbers:'';return '<button class="bk'+(sb&&sb.id===b.id?' on':'')+'" data-id="'+b.id+'"><b>'+b.bookingNumber+' · '+(b.name||'')+'</b><small>'+fmt(b.checkIn)+' → '+fmt(b.checkOut)+' · '+(b.pax||'?')+' BEDS'+nm+'</small><br><span class="tag '+kd[0]+'">'+kd[1]+'</span></button>'}).join('')||'<p class="hint">ALL BOOKINGS HAVE A ROOM.</p>';
 Array.prototype.forEach.call($('q').querySelectorAll('.bk'),function(x){x.onclick=function(){pick(S.bks.filter(function(b){return b.id===x.dataset.id})[0],false)}});
 $('qh').textContent=sb?(sb.moving?'MOVING '+sb.bookingNumber+': ':'')+'NOW CLICK A GREEN ROOM. SHARING ROOMS ONLY TAKE THE SAME GROUP TYPE; OTHER BOOKINGS NEED A WHOLE ROOM.':'';
 detail()}
function pick(b,moving){S.sel=b;S.sel.moving=!!moving;S.selRoom=null;var ok=S.rooms.filter(function(r){return canTake(r,b)});if(ok.length){var f=ok.filter(function(r){return r.f===S.floor}).length?S.floor:ok[0].f;S.floor=f}say(b.bookingNumber+': '+(b.pax||'?')+' BEDS, '+(KIND[b.sharingType]?KIND[b.sharingType][1]:'')+', '+fmt(b.checkIn)+' → '+fmt(b.checkOut)+'. '+ok.length+' ROOM(S) CAN TAKE IT.');render()}
function clickRoom(id){var r=S.rmap[id];if(S.sel){if(!canTake(r,S.sel)){say('NOT ALLOWED: '+why(r,S.sel),true);return}
  if(S.busy)return;S.busy=true;var b=S.sel;say('SAVING…');
  api('PUT','CBooking/'+b.id,{roomId:r.id,roomsIds:[r.id],roomNumbers:r.n,bedsAssign:''}).then(function(){S.sel=null;S.selRoom=r.id;S.busy=false;return load().then(function(){say(b.bookingNumber+' ASSIGNED TO ROOM '+r.n+'.')})}).catch(function(e){S.busy=false;say('NOT SAVED: '+e.message,true)});return}
 S.selRoom=id;render()}
function detail(){var e=$('det');if(!S.selRoom){e.innerHTML='<h2>ROOM DETAIL</h2><p class="hint">CLICK A ROOM TO SEE WHO IS IN IT.</p>';return}
 var r=S.rmap[S.selRoom],o=occ(r,S.date,addDays(S.date,1));var h='<h2>ROOM '+r.n+' · FLOOR '+r.f+'</h2><p><b>'+r.cap+' BEDS</b> · '+Math.min(o.used,r.cap)+' TAKEN · '+Math.max(0,r.cap-o.used)+' FREE · '+fmt(S.date)+'</p><p>TYPE: <b>'+(o.list.length?(o.mixed?'MIXED':KIND[o.kind]?KIND[o.kind][1]:''):'EMPTY ON THIS DATE')+'</b></p>';
 o.list.forEach(function(b){var multi=rids(b).length>1;h+='<div class="g"><b>'+b.bookingNumber+' · '+(b.name||'')+'</b><br>'+(b.pax||'?')+' BEDS · '+(KIND[b.sharingType]?KIND[b.sharingType][1]:'')+' · '+b.bookingStatus+'<br>'+fmt(b.checkIn)+' → '+fmt(b.checkOut)+'<div class="row">'+(multi?'<span class="hint">MULTI-ROOM BOOKING: CHANGE IT IN THE BOOKING</span>':'<button class="btn pri" data-m="'+b.id+'">MOVE</button><button class="btn" data-u="'+b.id+'">SEND BACK TO WAITING</button>')+'<a class="btn" style="text-decoration:none" target="_blank" href="#CBooking/view/'+b.id+'">OPEN</a></div></div>'});
 if(!o.list.length)h+='<p class="hint">EMPTY. THE FIRST GROUP PLACED DECIDES THE SHARING TYPE.</p>';e.innerHTML=h;
 Array.prototype.forEach.call(e.querySelectorAll('[data-m]'),function(b){b.onclick=function(){pick(S.bks.filter(function(x){return x.id===b.dataset.m})[0],true)}});
 Array.prototype.forEach.call(e.querySelectorAll('[data-u]'),function(b){b.onclick=function(){var bk=S.bks.filter(function(x){return x.id===b.dataset.u})[0];say('SAVING…');api('PUT','CBooking/'+bk.id,{roomId:null,roomsIds:[],roomNumbers:'',bedsAssign:''}).then(function(){return load().then(function(){say(bk.bookingNumber+' IS BACK IN THE WAITING LIST.')})}).catch(function(x){say('NOT SAVED: '+x.message,true)})}})}
function boot(){S.date=iso(new Date());$('date').value=S.date;
 all('CHotel','orderBy=name&select=name').then(function(h){S.hotels=h;$('hotel').innerHTML=h.map(function(x){return '<option value="'+x.id+'">'+x.name+'</option>'}).join('');var d=h.filter(function(x){return /NEBRAS 1&2|NIBRAS 1&2/.test(x.name)})[0]||h[0];S.hotel=d.id;$('hotel').value=d.id;return load()}).catch(function(e){say('COULD NOT LOAD: '+e.message,true)});
 $('hotel').onchange=function(){S.hotel=this.value;S.sel=null;S.selRoom=null;S.floor=null;load()};
 $('date').onchange=function(){if(this.value){S.date=this.value;render()}};
 $('prev').onclick=function(){S.date=addDays(S.date,-1);$('date').value=S.date;render()};$('next').onclick=function(){S.date=addDays(S.date,1);$('date').value=S.date;render()};
 $('today').onclick=function(){S.date=iso(new Date());$('date').value=S.date;render()};$('reload').onclick=function(){S.sel=null;load()}}
boot();
</script></body></html>

HTMLPAGE);
    }
}
