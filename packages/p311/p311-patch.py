import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKGN311' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:70]))
    s = s.replace(a, b)
# 1. no blue boxes; the group name / reference is automatic: AGENT, sector and date of the chosen package
i = s.index("<h4>Group</h4><div class=\"card\"><div style=\"display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px\">' + (function () {")
j = s.index("</div><label>Group Name / Reference</label>", i)
s = s[:i] + "<h4>Group</h4><div class=\"card\">' + '" + s[j + len("</div>"):]
sub("<label>Group Name / Reference</label><input data-tbaname=\"1\" maxlength=\"60\" style=\"text-transform:uppercase\" value=\"' + e(this.tbaName) + '\">",
    "<label>Group Name / Reference</label><input data-tbaname=\"1\" readonly maxlength=\"60\" style=\"text-transform:uppercase;background:#faf6e8;color:#0b2a5b;font-weight:700;cursor:default\" value=\"' + e(this.tbaName = this._tbaPre ? this.tbaName : this.tbaAuto()) + '\">")
sub("setTimeout(function () { self.tbaNo(); }, 0); ", "")
sub("this.tbaName = String(this.$el.find('[data-tbaname]').val() || this.tbaName || '').trim().toUpperCase();", "this.tbaName = String(this._tbaPre ? this.tbaName : this.tbaAuto()).trim().toUpperCase(); /* HKGN311: automatic */")
sub("this.tbaName = (window.HKTBAADD && window.HKTBAADD.mode === 'line' && Date.now() - window.HKTBAADD.t < 3600000 ? window.HKTBAADD.group : '') || '';",
    "this.tbaName = (window.HKTBAADD && window.HKTBAADD.mode === 'line' && Date.now() - window.HKTBAADD.t < 3600000 ? window.HKTBAADD.group : '') || ''; this._tbaPre = !!this.tbaName; /* HKGN311: a line of an existing group keeps that group's name */")
sub("        tbaNo: function () {", """        tbaAuto: function () { /* HKGN311: AGENT NAME · SECTOR · DEPARTURE DATE of the package the agent chose, filled in automatically */
            var g = this.group || {}, ag = (this.agents || []).filter(function (a) { return a.id === this.agentId; }.bind(this))[0], codes = [], legs = this.legs(g.outbound);
            if (g.groupType === 'Return/Two way') { legs = legs.concat(this.legs(g.inbound)); }
            legs.forEach(function (l, i) { if (i === 0 && l.depCode) { codes.push(l.depCode); } if (l.destCode && codes[codes.length - 1] !== l.destCode) { codes.push(l.destCode); } });
            var MON = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'], m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(g.departureDate || ''),
                d = m ? parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + ' ' + m[1] : '', rest = [codes.length > 1 ? codes.join('-') : (g.route || ''), d].filter(function (x) { return x; }).join(' \\u00b7 ').toUpperCase(),
                an = String((ag && ag.name) || '').toUpperCase(), room = 60 - rest.length - 3;
            if (an.length > room) { an = an.slice(0, Math.max(room, 6)).trim(); }
            return [an, rest].filter(function (x) { return x; }).join(' \\u00b7 ').slice(0, 60);
        },
        tbaNo: function () {""")
s = s.replace("define(", "/* HKGN311 */\ndefine(", 1)
open(p, 'w', encoding='utf8').write(s); print("patched")
