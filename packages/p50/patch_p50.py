import os,sys,json
A=os.environ.get('APP','/var/www/espocrm')
HERE=os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
def P(r): return A+'/'+r
def need(s,old,tag):
    if s.count(old)!=1:
        print('ANCHOR-MISSING',tag); sys.exit(2)

# 1 routes
f=P('custom/Espo/Custom/Resources/routes.json'); R=json.loads(rd(f))
add=[('get','/HkRate'),('post','/HkRate'),('delete','/HkRate/:from')]
ch=False
for m,r in add:
    if not any(x.get('route')==r and x.get('method')==m for x in R):
        R.append({'route':r,'method':m,'actionClassName':'Espo\\Custom\\Api\\HkRate'}); ch=True
if ch: wr(f,json.dumps(R,indent=4,ensure_ascii=False)); print('OK routes')

# 2 VoucherAccounts: date-aware conversion
f=P('custom/Espo/Custom/Classes/HotelKurki/VoucherAccounts.php'); s=rd(f)
if 'HKR50' not in s:
    a="    public function convert(float $amount, string $from, string $to): float\n    {\n        if ($from === $to || $amount == 0.0) {\n            return $amount;\n        }\n"
    need(s,a,'convert')
    s=s.replace(a,"    /** HKR50: the document date the conversion is for (null = today) */\n    public ?string $asOf = null;\n\n"+a+"\n        /* HKR50: SAR <-> PKR use the dated exchange rate (Price Rates > SAR Exchange Rate) */\n        $dated = \\Espo\\Custom\\Classes\\HotelKurki\\Accounting\\ExchangeRates::pair($this->config, $from, $to, $this->asOf);\n\n        if ($dated !== null) {\n            return $amount * $dated;\n        }\n")
    b="    /** Recalculates the voucher entity in memory (does not save). */\n    public function compute(Entity $voucher): void\n    {"
    need(s,b,'compute')
    s=s.replace(b,"    /** Recalculates the voucher entity in memory (does not save). An existing voucher uses the rate of the day it was created. */\n    public function compute(Entity $voucher): void\n    {\n        $prev = $this->asOf;\n        $this->asOf = (!$voucher->isNew() && $voucher->get('createdAt')) ? substr((string) $voucher->get('createdAt'), 0, 10) : null;\n\n        try {\n            $this->computeInner($voucher);\n        } finally {\n            $this->asOf = $prev;\n        }\n    }\n\n    private function computeInner(Entity $voucher): void\n    {")
    wr(f,s); print('OK VoucherAccounts')
else: print('SKIP VoucherAccounts')

# 3 Price Rates page: cards
f=P('client/custom/src/views/c-rate-card/list.js'); s=rd(f)
if 'HKR50' not in s:
    a="        bind() {\n            const root = this.$el.find('.hr-pg');\n"
    need(s,a,'bind')
    s=s.replace(a,rd(os.path.join(HERE,'sar.js.txt'))+a+"            this.sarMount();\n")
    wr(f,s); print('OK rates page')
else: print('SKIP rates page')

# 4 Agent ledger uses the dated rate
f=P('client/custom/src/views/c-agent-ledger/list.js'); s=rd(f)
if 'HKR50' not in s:
    a="        rate() { return +window.HK_SAR_PKR || 75; }"
    need(s,a,'ledger rate')
    s=s.replace(a,"        rate() { return +this.sarRate || +window.HK_SAR_PKR || 75; } /* HKR50 */")
    b="            this.ready = false;\n            this.agent = '';"
    need(s,b,'ledger setup')
    s=s.replace(b,b+"\n            Espo.Ajax.getRequest('HkRate').then(r => { if (r && r.current) { this.sarRate = r.current; if (this.ready && this.isRendered()) { this.draw(); } } }, x => { if (x) { x.errorIsHandled = true; } });")
    wr(f,s); print('OK ledger')
else: print('SKIP ledger')
