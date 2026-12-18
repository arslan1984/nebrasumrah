import os,sys
A=os.environ.get('APP','/var/www/espocrm'); SRC=os.environ.get('SRC','')
def patch(path,edits,mark):
    s=open(path).read()
    if mark in s: print(path,'already'); return
    for a,b in edits:
        if a not in s: print('ANCHOR-MISSING',path,a[:60]); sys.exit(1)
        s=s.replace(a,b,1)
    open(path,'w').write(s); print(path,'patched')
# rate list: after a time revision and after a new period
L=(SRC or A+'/client/custom/src/views/c-rate-card')+'/list.js'
patch(L,[
("""            chain.then(() => { ov.remove(); return this.reload(); }).then(() => this.toast('Revision saved'), () => { ov.remove(); this.toast('Could not save the whole revision. Check the history of the hotel.', true); this.reload(); });
        }

        saveRevise(ov, p) {""",
"""            const hkMsg = ids.map(id => { const c = this.liveCard(p, id), job = jobs[id]; return String(c.hotelName).toUpperCase() + ' (NIGHTS ' + c.effectiveFrom + ' TO ' + (c.effectiveTo || 'OPEN') + '): ' + COLS.slice(0, 5).map(x => x[1] + ' ' + (job[x[0]] !== undefined ? job[x[0]] : (Number(c[x[0]]) || 0))).join(' / ') + ' SAR PER PERSON PER NIGHT'; }).join(' ;  ') + '. EFFECTIVE ' + this.fmtT(act) + '. VOUCHERS CREATED BEFORE THIS TIME KEEP THE OLD RATES'; /* HKN64 */
            chain.then(() => { ov.remove(); return this.reload(); }).then(() => { this.toast('Revision saved'); window.HKAlertPrompt && window.HKAlertPrompt('RATES REVISED', 'HOTEL RATES REVISED - ' + hkMsg); }, () => { ov.remove(); this.toast('Could not save the whole revision. Check the history of the hotel.', true); this.reload(); });
        }

        saveRevise(ov, p) {"""),
("""chain.then(() => { ov.remove(); this.cur = f + '|' + t; return this.reload(); }).then(() => this.toast('Period created'),""",
"""chain.then(() => { ov.remove(); this.cur = f + '|' + t; return this.reload(); }).then(() => { this.toast('Period created'); window.HKAlertPrompt && window.HKAlertPrompt('RATES REVISED', 'NEW HOTEL RATE PERIOD ADDED - NIGHTS ' + f + ' TO ' + t + '. OPEN HOTEL RATES TO SEE THE RATES OF EVERY HOTEL'); },"""),
],'HKN64')
E=(SRC or A+'/client/custom/src/views/exchange-rate')+'/index.js'
patch(E,[
("""}).then(res => { this.data = res; close(); this.draw(); this.toast('Rate saved'); },""",
"""}).then(res => { this.data = res; close(); this.draw(); this.toast('Rate saved'); window.HKAlertPrompt && window.HKAlertPrompt('NOTICE', 'EXCHANGE RATE CHANGED - SAR 1 = PKR ' + v + ' - EFFECTIVE ' + long(f) + (String(o.querySelector('#ex-note').value || '').trim() ? ' (' + String(o.querySelector('#ex-note').value).trim().toUpperCase() + ')' : '')); /* HKN64 */ },"""),
],'HKN64')
