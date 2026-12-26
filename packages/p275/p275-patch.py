import sys, json
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
snap = open(sys.argv[3]).read() if len(sys.argv) > 3 else ''
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
if kind == 'ed':
    d = json.loads(s); f = d.setdefault('fields', {})
    if 'tbaProof' in f: sys.exit("already")
    f['tbaProof'] = {"type": "file", "layoutAvailabilityList": [], "massUpdateDisabled": True, "importDisabled": True}
    open(p, 'w').write(json.dumps(d, indent=4)); print("entityDefs: patched"); sys.exit(0)
if 'HKTBA275' in s: sys.exit("already")
if kind == 'live':
    sub("$m.on('click', '.bk', function () { var rm = $(this).attr('data-room'), id = $(this).data('b');", "$m.on('click', '.bk', function () { if (window.HKTBAON) { try { self.tbaSnap($m, $(this)); } catch (x) {} } /* HKTBA275 */ var rm = $(this).attr('data-room'), id = $(this).data('b');")
    sub("        details: function (key) {", snap + "        details: function (key) {")
elif kind == 'reserve':
    sub("            Espo.Ui.notify('Reserving...');", """            if (this.tba && !this._pf && window.HKTBASNAPP) { /* HKTBA275: the proof PDF of the screen the agent picked from goes with the hold */
                Espo.Ui.notify('Preparing the package PDF...');
                this.tbaProof().then(function (id) { self._pf = id || ' '; self.reserve(); });
                return;
            }
            Espo.Ui.notify('Reserving...');""")
    sub("tba: this.tba, tbaName: this.tbaName || '',", "tba: this.tba, tbaName: this.tbaName || '', tbaProofId: (this._pf && this._pf.trim()) ? this._pf : null,")
    sub("        reserve: function () {", """        tbaProof: function () {
            var self = this;
            return Promise.resolve(window.HKTBASNAPP).then(function () {
                var s = window.HKTBASNAP;
                if (!s || String(s.pkg) !== String(self.gid) || Date.now() - s.t > 3600000) { return ''; }
                return Espo.Ajax.postRequest('Attachment', {name: 'PACKAGE-PROOF.pdf', type: 'application/pdf', role: 'Attachment', field: 'tbaProof', relatedType: 'CPackageBooking', file: s.data}).then(function (r) { return (r && r.id) || ''; });
            }).catch(function () { return ''; });
        },

        reserve: function () {""")
    sub("window.location.hash = (self.tba ?", "self._pf = null; window.HKTBASNAP = null; window.HKTBASNAPP = null; window.location.hash = (self.tba ?")
elif kind == 'confirm':
    sub("(b.tbaPdf ? '<a class=\"bg\" style=\"text-decoration:none;display:inline-block\" href=\"?entryPoint=download&id=' + e(b.tbaPdf) + '\"", "(/* HKTBA275 */ (b.tbaProofId || b.tbaPdf) ? '<a class=\"bg\" style=\"text-decoration:none;display:inline-block\" href=\"?entryPoint=download&id=' + e(b.tbaProofId || b.tbaPdf) + '\"")
elif kind == 'php':
    sub("if ($e->isNew() && $e->get('tba') && !$e->get('tbaPdf')) {", "if ($e->isNew() && $e->get('tba') && !$e->get('tbaPdf') && !$e->get('tbaProofId')) { /* HKTBA275: the picked screen is the proof; the plain page is only a fallback */")
open(p, 'w').write(s + ("\n/* HKTBA275 */\n" if False else "")); print(kind + ': patched')
