<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Utils\Config;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Office expenses and manual journal vouchers (?entryPoint=accountsEntry).
 * Every entry is a balanced double entry in the general ledger. Nothing is ever deleted: a wrong entry is reversed,
 * which posts the opposite lines and keeps the history.
 */
class AccountsEntry implements EntryPoint
{
    public function __construct(private EntityManager $em, private User $user, private Acl $acl, private Gl $gl, private Config $config) {}

    /** Proves that a posting comes from the page this login just opened. */
    private function token(): string
    {
        return hash_hmac('sha256', $this->user->getId() . '|' . date('Y-m-d'), (string) $this->config->get('passwordSalt') . (string) $this->config->get('cryptKey'));
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin() && !$this->acl->check('CAccount', 'edit')) {
            throw new Forbidden();
        }

        $this->gl->ensureChart();

        $p = (string) $request->getQueryParam('p');

        if ($p !== '') {
            $out = hash_equals($this->token(), (string) $request->getQueryParam('t'))
                ? $this->handle((array) json_decode($p, true))
                : ['ok' => false, 'error' => 'Session expired. Reload this page.'];
            $response->setHeader('Content-Type', 'application/json');
            $response->writeBody((string) json_encode($out));

            return;
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($this->page());
    }

    /* ------------------------------------------------------------------ actions */

    private function handle(array $b): array
    {
        try {
            return match ($b['action'] ?? '') {
                'expense' => $this->expense($b),
                'journal' => $this->journal($b),
                'reverse' => $this->reverse((string) ($b['key'] ?? '')),
                default => ['ok' => false, 'error' => 'Unknown action.'],
            };
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    private function date(string $v): string
    {
        if (!preg_match('/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/', trim($v), $m) || !checkdate((int) $m[2], (int) $m[1], (int) $m[3])) {
            throw new \RuntimeException('Enter the date as DD-MM-YYYY.');
        }

        return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    }

    private function cur(string $c): string
    {
        $c = strtoupper(trim($c));

        if (!in_array($c, ['PKR', 'SAR'], true)) {
            throw new \RuntimeException('Currency must be PKR or SAR.');
        }

        return $c;
    }

    private function amount($v): float
    {
        $a = round((float) str_replace(',', '', (string) $v), 2);

        if ($a < 0) {
            throw new \RuntimeException('Amounts cannot be negative.');
        }

        return $a;
    }

    private function expense(array $b): array
    {
        $date = $this->date((string) ($b['date'] ?? ''));
        $code = (string) ($b['account'] ?? '');
        $cur = $this->cur((string) ($b['currency'] ?? ''));
        $amt = $this->amount($b['amount'] ?? 0);
        $from = ($b['from'] ?? 'Cash') === 'Bank' ? Gl::BANK : Gl::CASH;
        $note = mb_strtoupper(mb_substr(trim((string) ($b['note'] ?? '')), 0, 200));

        if (!in_array($code, Gl::EXPENSE_ACCOUNTS, true)) {
            throw new \RuntimeException('Choose an expense account.');
        }

        if ($amt <= 0) {
            throw new \RuntimeException('Enter the amount.');
        }

        $key = 'M:' . bin2hex(random_bytes(6));
        $this->gl->reconcile($key, [
            Gl::line($code, $cur, $amt),
            Gl::line($from, $cur, -$amt),
        ], ['date' => $date, 'narration' => 'OFFICE EXPENSE — ' . strtoupper($this->gl->accountName($code)) . ($note !== '' ? ' — ' . $note : '')]);

        return ['ok' => true, 'message' => 'Expense posted: debit ' . $this->gl->accountName($code) . ', credit ' . ($from === Gl::CASH ? 'Cash in Hand' : 'Bank Accounts') . ' (' . $cur . ' ' . number_format($amt, 2) . ').'];
    }

    private function journal(array $b): array
    {
        $date = $this->date((string) ($b['date'] ?? ''));
        $narr = mb_strtoupper(mb_substr(trim((string) ($b['narration'] ?? '')), 0, 300));
        $lines = is_array($b['lines'] ?? null) ? $b['lines'] : [];
        $deny = [Gl::AR, Gl::AP, Gl::HOTEL_PAYABLE, Gl::OPENING_EQUITY];
        $chart = Gl::CHART;
        $tot = [];
        $desired = [];

        if ($narr === '') {
            throw new \RuntimeException('Write what this entry is for.');
        }

        foreach ($lines as $i => $l) {
            $code = (string) ($l['account'] ?? '');
            $dr = $this->amount($l['debit'] ?? 0);
            $cr = $this->amount($l['credit'] ?? 0);

            if ($code === '' && $dr == 0 && $cr == 0) {
                continue;
            }

            if (!isset($chart[$code]) || in_array($code, $deny, true)) {
                throw new \RuntimeException('Line ' . ($i + 1) . ': choose an account. Agent, supplier and own-hotel balances are posted only by vouchers, receipts and supplier payments.');
            }

            if (($dr > 0) === ($cr > 0)) {
                throw new \RuntimeException('Line ' . ($i + 1) . ': enter either a debit or a credit, not both and not neither.');
            }

            $cur = $this->cur((string) ($l['currency'] ?? ''));
            $signed = $dr > 0 ? $dr : -$cr;
            $tot[$cur] = ($tot[$cur] ?? 0.0) + $signed;
            $desired[] = Gl::line($code, $cur, $signed, '', '', mb_strtoupper(mb_substr(trim((string) ($l['party'] ?? '')), 0, 100)));
        }

        if (count($desired) < 2) {
            throw new \RuntimeException('A journal needs at least two lines.');
        }

        foreach ($tot as $cur => $diff) {
            if (abs($diff) > 0.004) {
                throw new \RuntimeException('Debits and credits must be equal in ' . $cur . ' (out by ' . number_format(abs($diff), 2) . ').');
            }
        }

        $this->gl->reconcile('M:' . bin2hex(random_bytes(6)), $desired, ['date' => $date, 'narration' => 'JOURNAL — ' . $narr]);

        return ['ok' => true, 'message' => 'Journal posted and balanced.'];
    }

    private function reverse(string $key): array
    {
        if (!preg_match('/^M:[0-9a-f]{12}$/', $key)) {
            throw new \RuntimeException('Only entries made on this page can be reversed here.');
        }

        $zero = [];

        foreach ($this->em->getRDBRepository('CJournal')->where(['postingKey' => $key])->find() as $r) {
            $zero[] = Gl::line((string) $r->get('accountCode'), (string) $r->get('currency'), 0.0, (string) $r->get('partyType'), (string) $r->get('partyId'), (string) $r->get('partyName'));
        }

        if (!$zero) {
            throw new \RuntimeException('Entry not found.');
        }

        $this->gl->reconcile($key, $zero, ['date' => date('Y-m-d'), 'narration' => 'REVERSED']);

        return ['ok' => true, 'message' => 'Entry reversed. The opposite lines were posted and the history is kept.'];
    }

    /* ------------------------------------------------------------------ page */

    private function recent(): array
    {
        $by = [];

        foreach ($this->em->getRDBRepository('CJournal')->where(['postingKey*' => 'M:%'])->order('serial', 'DESC')->limit(0, 400)->find() as $r) {
            $k = (string) $r->get('postingKey');
            $by[$k]['rows'][] = $r;
        }

        $out = [];

        foreach ($by as $k => $x) {
            $net = [];
            $dr = [];
            $first = null;

            foreach ($x['rows'] as $r) {
                $n = implode('|', [$r->get('accountCode'), $r->get('partyName'), $r->get('currency')]);
                $net[$n] = ($net[$n] ?? 0.0) + (float) $r->get('debit') - (float) $r->get('credit');
                $cur = (string) $r->get('currency');
                $dr[$cur] = ($dr[$cur] ?? 0.0) + (float) $r->get('debit');
                $first = $r;
            }

            $rev = array_sum(array_map('abs', $net)) < 0.005;
            $desc = (string) $first->get('narration');
            $dates = (string) $first->get('entryDate');
            $out[] = ['key' => $k, 'date' => $dates, 'desc' => $desc, 'amt' => $dr, 'rev' => $rev, 'n' => count($x['rows'])];
        }

        usort($out, fn($a, $b) => strcmp((string) $b['date'], (string) $a['date']));

        return array_slice($out, 0, 60);
    }

    private function page(): string
    {
        $acc = [];

        foreach (Gl::CHART as $code => [$name, $type]) {
            $acc[] = ['code' => (string) $code, 'name' => strtoupper($this->gl->accountName((string) $code)), 'type' => $type];
        }

        $data = json_encode(['t' => $this->token(), 'accounts' => $acc, 'expense' => Gl::EXPENSE_ACCOUNTS, 'recent' => $this->recent()], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
        $tpl = <<<'HTML'
<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Office Expenses & Journal</title><style>
*{box-sizing:border-box}body{margin:0;background:#eef2fa;font-family:Inter,"Segoe UI",sans-serif;color:#0b2a5b;font-size:14px}
.w{max-width:1100px;margin:0 auto;padding:16px}h1{font-size:19px;letter-spacing:.06em;text-transform:uppercase;margin:4px 0 4px}p.s{margin:0 0 14px;color:#34507e;font-size:13px}
.tabs{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.tabs button{height:38px;border:1px solid #d9b25f;background:#fff;border-radius:999px;padding:0 18px;font-weight:700;color:#0b2a5b;cursor:pointer;text-transform:uppercase;font-size:12px;letter-spacing:.05em}
.tabs button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948)}
.c{background:#fff;border:1px solid #d9b25f;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 6px 20px rgba(11,42,91,.08)}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}label{display:block;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#5a73a0;margin-bottom:4px;font-weight:700}
input,select{width:100%;height:38px;border:1px solid #c9d4ea;border-radius:10px;padding:0 10px;font-size:14px;background:#fff;color:#0b2a5b}input[type=text],textarea{text-transform:uppercase}
.pv{margin-top:14px;background:#0b2a5b;color:#fff;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.7}.pv b{color:#e7c873}.pv .dr{color:#8fe3b0}.pv .cr{color:#ffb4a8}
button.p{height:40px;border:0;border-radius:999px;padding:0 22px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:800;cursor:pointer;margin-top:14px}
button.x{height:30px;border:1px solid #c9d4ea;background:#fff;border-radius:999px;padding:0 12px;cursor:pointer;color:#a33;font-weight:700;font-size:11px}
table{width:100%;border-collapse:collapse}th{background:#0b2a5b;color:#e7c873;text-align:left;padding:8px 9px;font-size:11px;letter-spacing:.08em;text-transform:uppercase}td{padding:7px 9px;border-bottom:1px solid #e3e9f5;vertical-align:middle}.r{text-align:right}
.msg{position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:9;min-width:300px;max-width:90vw;padding:12px 18px;border-radius:12px;font-weight:700;box-shadow:0 12px 30px rgba(0,0,0,.25);display:none;text-align:center}
.msg.ok{background:#e6f6ec;border:1px solid #1a8f4a;color:#126b37}.msg.er{background:#fde8e6;border:1px solid #c0392b;color:#992d22}
.tot{margin-top:10px;font-weight:700}.tot.ok{color:#126b37}.tot.er{color:#b3261e}.ex{margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ex select{max-width:360px}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800}.pill.v{background:#fde8e6;color:#992d22}.pill.k{background:#e6f6ec;color:#126b37}
</style></head><body><div class="w"><div class="msg" id="m"></div>
<h1>Office Expenses & Journal</h1><p class="s">Every entry here is a balanced double entry (debit = credit) in the general ledger. Nothing is deleted: a wrong entry is reversed and the history stays.</p>
<div class="tabs"><button data-t="e" class="on">Office expense</button><button data-t="j">Journal voucher</button><button data-t="r">Entries made here</button></div>
<div class="c" id="te"><div class="g"><div><label>Date (DD-MM-YYYY)</label><input type="text" id="e_d" placeholder="DD-MM-YYYY"></div><div><label>Expense</label><select id="e_a"></select></div><div><label>Currency</label><select id="e_c"><option>PKR</option><option>SAR</option></select></div><div><label>Amount</label><input type="number" step="0.01" min="0" id="e_m"></div><div><label>Paid from</label><select id="e_f"><option value="Cash">Cash in hand</option><option value="Bank">Bank</option></select></div></div>
<div style="margin-top:12px"><label>Who was paid / what for</label><input type="text" id="e_n" maxlength="200"></div><div class="pv" id="e_pv"></div><button class="p" id="e_go">Post expense</button></div>
<div class="c" id="tj" style="display:none"><div class="ex"><label style="margin:0">Start from an example</label><select id="j_ex"><option value="">— CHOOSE —</option><option value="cap">OWNER PUTS MONEY INTO THE BUSINESS</option><option value="draw">OWNER TAKES MONEY OUT</option><option value="dep">CASH DEPOSITED IN THE BANK</option><option value="wd">CASH WITHDRAWN FROM THE BANK</option></select></div>
<div class="g"><div><label>Date (DD-MM-YYYY)</label><input type="text" id="j_d" placeholder="DD-MM-YYYY"></div><div style="grid-column:span 2"><label>What is this entry for</label><input type="text" id="j_n" maxlength="300"></div></div>
<table style="margin-top:12px"><thead><tr><th>Account</th><th>Currency</th><th class="r">Debit</th><th class="r">Credit</th><th>Name (optional)</th><th></th></tr></thead><tbody id="j_l"></tbody></table>
<button class="x" id="j_add" style="margin-top:8px;color:#0b2a5b">+ Add line</button><div class="tot" id="j_t"></div><button class="p" id="j_go">Post journal</button></div>
<div class="c" id="tr" style="display:none"><table><thead><tr><th>Date</th><th>Entry</th><th class="r">Debits</th><th>Status</th><th></th></tr></thead><tbody id="r_b"></tbody></table></div>
</div><script>
var D=__DATA__,M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function $(i){return document.getElementById(i)}function nf(n){return Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function fd(s){var p=String(s).split('-');return p.length==3?(+p[2])+' '+M[+p[1]-1]+' '+p[0]:s}
function today(){var d=new Date();return ('0'+d.getDate()).slice(-2)+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+d.getFullYear()}
function msg(t,ok){var m=$('m');m.className='msg '+(ok?'ok':'er');m.textContent=t;m.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(function(){m.style.display='none'},ok?3500:7000);window.scrollTo(0,0)}
function acc(c){for(var i=0;i<D.accounts.length;i++)if(D.accounts[i].code==c)return D.accounts[i];return {code:c,name:c,type:''}}
function opts(list,sel){return '<option value="">— CHOOSE —</option>'+list.map(function(a){return '<option value="'+a.code+'"'+(a.code==sel?' selected':'')+'>'+a.code+' · '+a.name+'</option>'}).join('')}
$('e_a').innerHTML=D.expense.map(function(c){var a=acc(c);return '<option value="'+c+'">'+a.code+' · '+a.name+'</option>'}).join('');
$('e_d').value=today();$('j_d').value=today();
function ePv(){var a=acc($('e_a').value),c=$('e_c').value,m=+$('e_m').value||0,f=$('e_f').value=='Bank'?'1110 · BANK ACCOUNTS':'1100 · CASH IN HAND';
$('e_pv').innerHTML='<b>WHAT HAPPENS IN THE BOOKS</b><br><span class="dr">DEBIT</span> '+a.code+' · '+a.name+' &nbsp; '+c+' '+nf(m)+' <small>(expense goes UP, profit goes DOWN)</small><br><span class="cr">CREDIT</span> '+f+' &nbsp; '+c+' '+nf(m)+' <small>(money goes OUT of the '+($('e_f').value=='Bank'?'bank':'cash box')+')</small>'}
['e_a','e_c','e_m','e_f'].forEach(function(i){$(i).addEventListener('input',ePv)});ePv();
function post(b,done){fetch(location.pathname+'?entryPoint=accountsEntry&t='+encodeURIComponent(D.t)+'&p='+encodeURIComponent(JSON.stringify(b)),{credentials:'include'}).then(function(r){return r.json()}).then(function(j){if(j.ok){msg(j.message,true);done&&done()}else msg(j.error||'Could not post.',false)}).catch(function(){msg('Could not reach the server.',false)})}
$('e_go').onclick=function(){post({action:'expense',date:$('e_d').value,account:$('e_a').value,currency:$('e_c').value,amount:$('e_m').value,from:$('e_f').value,note:$('e_n').value},function(){setTimeout(function(){location.reload()},1400)})};
var JA=D.accounts.filter(function(a){return ['1200','2100','2200','3000'].indexOf(a.code)<0});
function line(a,c,dr,cr,p){var tr=document.createElement('tr');tr.innerHTML='<td><select class="a">'+opts(JA,a)+'</select></td><td><select class="c"><option>PKR</option><option>SAR</option></select></td><td><input class="d" type="number" step="0.01" min="0"></td><td><input class="k" type="number" step="0.01" min="0"></td><td><input class="p" type="text" maxlength="100"></td><td><button class="x" type="button">REMOVE</button></td>';
tr.querySelector('.c').value=c||'PKR';tr.querySelector('.d').value=dr||'';tr.querySelector('.k').value=cr||'';tr.querySelector('.p').value=p||'';tr.querySelector('.x').onclick=function(){tr.remove();jt()};
tr.addEventListener('input',jt);$('j_l').appendChild(tr);return tr}
function jt(){var t={};document.querySelectorAll('#j_l tr').forEach(function(r){var c=r.querySelector('.c').value;t[c]=(t[c]||0)+(+r.querySelector('.d').value||0)-(+r.querySelector('.k').value||0)});var o=[],ok=true,any=false;
Object.keys(t).forEach(function(c){any=true;if(Math.abs(t[c])>0.004){ok=false;o.push(c+' OUT BY '+nf(Math.abs(t[c])))}});var e=$('j_t');
e.className='tot '+(ok&&any?'ok':'er');e.textContent=!any?'':ok?'BALANCED — DEBITS EQUAL CREDITS':o.join(' · ')}
function ex(k){$('j_l').innerHTML='';var m={cap:['OWNER PUTS MONEY INTO THE BUSINESS',['1100','3100']],draw:['OWNER TAKES MONEY OUT OF THE BUSINESS',['3200','1100']],dep:['CASH DEPOSITED IN THE BANK',['1110','1100']],wd:['CASH WITHDRAWN FROM THE BANK',['1100','1110']]}[k];if(!m){line();line();jt();return}
$('j_n').value=m[0];line(m[1][0],'PKR','','',''); line(m[1][1],'PKR','','','');jt()}
$('j_ex').onchange=function(){ex(this.value)};$('j_add').onclick=function(){line();jt()};ex('');
$('j_go').onclick=function(){var ls=[];document.querySelectorAll('#j_l tr').forEach(function(r){ls.push({account:r.querySelector('.a').value,currency:r.querySelector('.c').value,debit:r.querySelector('.d').value,credit:r.querySelector('.k').value,party:r.querySelector('.p').value})});
post({action:'journal',date:$('j_d').value,narration:$('j_n').value,lines:ls},function(){setTimeout(function(){location.reload()},1400)})};
function rl(){$('r_b').innerHTML=D.recent.length?D.recent.map(function(r){var a=Object.keys(r.amt).map(function(c){return c+' '+nf(r.amt[c])}).join(' · ');return '<tr><td>'+fd(r.date)+'</td><td>'+r.desc.replace(/</g,'&lt;')+'</td><td class="r">'+a+'</td><td><span class="pill '+(r.rev?'v':'k')+'">'+(r.rev?'REVERSED':'POSTED')+'</span></td><td>'+(r.rev?'':'<button class="x" data-k="'+r.key+'">REVERSE</button>')+'</td></tr>'}).join(''):'<tr><td colspan="5">Nothing posted from this page yet.</td></tr>';
document.querySelectorAll('#r_b .x').forEach(function(b){b.onclick=function(){if(confirm('Reverse this entry? The opposite lines will be posted and the history is kept.'))post({action:'reverse',key:b.getAttribute('data-k')},function(){setTimeout(function(){location.reload()},1200)})}})}rl();
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x===b)});['e','j','r'].forEach(function(t){$('t'+t).style.display=t==b.getAttribute('data-t')?'block':'none'})}});
</script></body></html>
HTML;

        return str_replace('__DATA__', $data, $tpl);
    }
}
