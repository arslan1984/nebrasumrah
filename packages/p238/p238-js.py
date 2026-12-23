import sys,os
p=sys.argv[1]; s=open(p).read(); name=os.path.basename(p)
if 'HKSHARE238' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',name,s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
if name=='reserve7.js':
    rep("this.agentId = ''; this.locked = false; this.method = 'Cash'; this.mk();","this.agentId = ''; this.locked = false; this.method = 'Cash'; this.share = ''; this.askedShare = false; this.mk(); /* HKSHARE238 */")
    rep("a.push({type: t, room: self.room, sex: ''});","a.push({type: t, room: self.room, sex: '', sharing: self.room === 'Sharing' ? self.share : ''});")
    # card
    rep("<div><small>Package nights</small><b class=\"big\">' + (nts ? nts + ' NIGHTS' : '-') + '</b></div>",
        "<div><small>Package &amp; room type</small><b>' + (nts ? nts + ' NIGHTS' : '') + (nts ? ' &middot; ' : '') + e(String(this.room).toUpperCase()) + (this.room === 'Sharing' && this.share ? ' &middot; ' + (this.share === 'Gender' ? 'GENDER' : 'FAMILY') : '') + '</b></div>")
    # dropdown
    rep("'</select></div>' +\n                '<div class=\"rv-note\">",
        "'</select>' + (this.room === 'Sharing' ? '<span class=\"hkp-lbl\" style=\"margin-left:18px\">Sharing type</span><select data-share><option value=\"\">- Select -</option><option value=\"Gender\"' + (this.share === 'Gender' ? ' selected' : '') + '>Gender Sharing</option><option value=\"Family\"' + (this.share === 'Family' ? ' selected' : '') + '>Family Sharing</option></select>' : '') + '</div>' +\n                '<div class=\"rv-note\">")
    rep(".hk-bk .rv-room{max-width:260px;",".hk-bk .rv-room{max-width:560px;")
    # handlers
    rep("$r.find('[data-room]').on('change', function () { self.room = $(this).val(); self.mk(); self.draw(); });",
        "$r.find('[data-room]').on('change', function () { self.room = $(this).val(); if (self.room === 'Sharing' && !self.share) { self.askedShare = false; } self.mk(); self.draw(); });\n            $r.find('[data-share]').on('change', function () { self.share = String($(this).val() || ''); self.mk(); self.draw(); });\n            if (this.room === 'Sharing' && !this.share && !this.askedShare) { this.askedShare = true; setTimeout(function () { self.askShare(); }, 0); }")
    rep("        reserve: function () {\n            var self = this, msg = '';",
        "        askShare: function () {\n            var self = this;\n            X.modal('<h3>Please choose the sharing type</h3><p>This is shown on the booking, the Kurki board and the hotel voucher.</p><div class=\"hkp-ch\" style=\"grid-template-columns:repeat(2,1fr)\"><button data-v=\"Gender\">GENDER SHARING<small>Men with men, women with women</small></button><button data-v=\"Family\">FAMILY SHARING<small>Family members together</small></button></div><div class=\"hkp-act\"><button class=\"hkp-g\" data-c>Cancel</button></div>', function ($o, close) {\n                $o.find('[data-v]').on('click', function () { self.share = String($(this).data('v')); close(); self.mk(); self.draw(); });\n                $o.find('[data-c]').on('click', function () { close(); });\n            });\n        },\n\n        reserve: function () {\n            var self = this, msg = '';\n            if (this.room === 'Sharing' && !this.share) { this.askShare(); return; }")
    rep("return {type: p.type, room: p.room, sex: p.sex}; })), seats","return {type: p.type, room: p.room, sex: p.sex, sharing: p.sharing || ''}; })), seats")
elif name=='confirm7.js':
    rep("['givenName', 'surname', 'passport', 'sex', 'ownTicket', 'ownVisa'].forEach(","['givenName', 'surname', 'passport', 'sex', 'ownTicket', 'ownVisa', 'sharing'].forEach(")
    rep("room: p.room, sex: p.sex, dob: p.dob,","room: p.room, sex: p.sex, sharing: p.sharing || '' /* HKSHARE238 */, dob: p.dob,")
else: print('STOP name'); sys.exit(1)
open(p,'w').write(s); print('patched',name)
