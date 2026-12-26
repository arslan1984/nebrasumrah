import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA277" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:50])
    s = s.replace(a, b)

# 1. pax built from room lines in TBA mode
sub("mk: function () { var a = []; var self = this;",
    "mk: function () { if (this.tba) { return this.tbaMk(); } var a = []; var self = this;")

# 2. TBA room-line helpers (before tbaProof)
helpers = r"""
        /* HKTBA277: a TBA group can hold several room types (e.g. 8 Quad + 6 Triple + 2 Double) on the same package */
        tbaSize: {Double: 2, Triple: 3, Quad: 4},
        tbaOpts: function () { var self = this; return ['Double', 'Triple', 'Quad'].filter(function (m) { return (self.pr.Adult || {})[m]; }); },
        tbaMk: function () {
            var self = this, a = [];
            if (!this.lines) { this.lines = [{room: this.tbaSize[this.room] ? this.room : 'Quad', rooms: 1}]; }
            this.lines.forEach(function (l) { for (var i = 0; i < l.rooms * self.tbaSize[l.room]; i++) { a.push({type: 'Adult', room: l.room, sex: '', sharing: '', childBed: ''}); } });
            this.pax = a; this.room = this.lines.length ? this.lines[0].room : this.room;
        },
        tbaSum: function () { return (this.lines || []).map(function (l) { return l.rooms + ' ' + String(l.room).toUpperCase(); }).join(' + '); },
        tbaRows: function () {
            var self = this, pk = function (v) { return 'PKR ' + Math.round(v).toLocaleString('en-US'); }, used = this.lines.map(function (l) { return l.room; }), opts = this.tbaOpts();
            var h = '<div class="rv-g">' + this.lines.map(function (l, i) {
                var sz = self.tbaSize[l.room], pr = (self.pr.Adult || {})[l.room] || 0;
                return '<div class="rv-r" style="grid-template-columns:150px 1fr auto auto"><div><select data-tl-room="' + i + '">' + opts.map(function (m) { return '<option' + (m === l.room ? ' selected' : '') + (m !== l.room && used.indexOf(m) > -1 ? ' disabled' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
                    '<div class="rv-c"><button type="button" data-tl-n="' + i + '" data-d="-1"' + (l.rooms < 1 ? ' disabled' : '') + '>&minus;</button><span>' + l.rooms + '</span><button type="button" data-tl-n="' + i + '" data-d="1">+</button><small style="margin-left:8px">room(s) = <b>' + (l.rooms * sz) + '</b> seats</small></div>' +
                    '<div class="rv-p">' + (pr ? pk(pr) + ' each' : '<em>no price</em>') + '</div>' +
                    (self.lines.length > 1 ? '<div><button type="button" class="hkp-g" data-tl-del="' + i + '" title="Remove this room line">&times;</button></div>' : '<div></div>') + '</div>';
            }).join('') + '</div>' +
                (used.length < opts.length ? '<div style="margin-top:10px"><button type="button" class="hkp-g" data-tl-add="1">+ Add another room type</button></div>' : '') +
                '<div class="rv-note"><i class="fas fa-info-circle"></i> One group, one package: every room line below is on the same flight and hotel. For a different flight or hotel make a separate TBA group. No passports are needed now: add each passenger later, room by room.</div>';
            return h;
        },

        tbaProof: function () {"""
sub("\n        tbaProof: function () {", helpers)

# 3. draw: rows + summary + footer
sub("var agentBox = this.locked", "if (this.tba) { if (!this.lines) { this.tbaMk(); } rows = this.tbaRows(); } /* HKTBA277 */\n            var agentBox = this.locked")
sub("e(String(this.room).toUpperCase())", "e(this.tba ? this.tbaSum() : String(this.room).toUpperCase())")
sub("var $r = this.$el.find('.hk-bk').html(h);",
    "var $r = this.$el.find('.hk-bk').html(h);\n            if (this.tba) { $r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')'); }")

# 4. handlers
sub("$r.find('[data-act=\"reserve\"]').on('click'",
    """$r.find('[data-tl-room]').on('change', function () { self.lines[+$(this).data('tl-room')].room = $(this).val(); self.mk(); self.draw(); });
            $r.find('[data-tl-n]').on('click', function () { var l = self.lines[+$(this).data('tl-n')]; l.rooms = Math.max(0, l.rooms + parseInt($(this).data('d'), 10)); self.mk(); self.draw(); });
            $r.find('[data-tl-del]').on('click', function () { self.lines.splice(+$(this).data('tl-del'), 1); self.mk(); self.draw(); });
            $r.find('[data-tl-add]').on('click', function () { var u = self.lines.map(function (l) { return l.room; }), n = self.tbaOpts().filter(function (m) { return u.indexOf(m) < 0; })[0]; if (n) { self.lines.push({room: n, rooms: 1}); self.mk(); self.draw(); } });
            $r.find('[data-act="reserve"]').on('click'""")

# 5. room-size check is per line in TBA mode (lines are already whole rooms)
sub("else if ({Double: 2, Triple: 3, Quad: 4}[this.room] && (function", "else if (!this.tba && {Double: 2, Triple: 3, Quad: 4}[this.room] && (function")
s += "\n/* HKTBA277 */\n"
open(f, 'w').write(s)
