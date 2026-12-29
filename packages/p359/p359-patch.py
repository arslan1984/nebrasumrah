#!/usr/bin/env python3
# p359 (HKCS359): Reservations / Bookings lists: sort arrow + filter funnel on the column headers; the "Newest first" button is removed. usage: p359-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKCS359' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("this.q = ''; this.asc = false; },", "this.q = ''; this.sk = 'createdAt'; this.cf = {}; this.fo = ''; this.fv = ''; this.asc = false; },")
rep(".srt{border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;font-weight:700;font-size:13px;cursor:pointer;background:#fff}",
    ".hk-rb th{position:relative;white-space:nowrap}.hk-rb th .ht{cursor:pointer;user-select:none}.hk-rb th .ht i{margin-left:5px;font-size:10px;color:#8a9bb5}.hk-rb th .ht i.on{color:#f3d98b}.hk-rb th .hf{margin-left:6px;font-size:10px;color:#8a9bb5;cursor:pointer}.hk-rb th .hf.on{color:#f3d98b}.hk-rb .fp{position:absolute;top:100%;left:0;z-index:30;background:#fff;border:1px solid #d9b25f;border-radius:10px;padding:8px;min-width:170px;box-shadow:0 6px 18px rgba(11,42,91,.25);text-transform:none;font-weight:400}.hk-rb .fp input{width:100%;border:1px solid #d9b25f;border-radius:6px;padding:5px 8px;font-size:13px;color:#0b2a5b;margin:0 0 6px;box-sizing:border-box;height:auto}.hk-rb .fp button{border:1px solid #d9b25f;border-radius:6px;background:#fff;color:#0b2a5b;font-weight:700;font-size:12px;padding:4px 10px;cursor:pointer;margin-right:4px}.hk-rb .fp button.go{background:#0b2a5b;color:#f3d98b}")
# sort + filter
rep("""            list.sort(function (a, b) { var x = String(a.createdAt || ''), y = String(b.createdAt || ''); return me.asc ? (x < y ? -1 : 1) : (x < y ? 1 : -1); });""",
    """            var KV = {name: function (b) { return b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : String(b.name || ''); }, agent: function (b) { return String(b.agentName || ''); }, pkg: function (b) { return String(me.plabel(b) || ''); }, seats: function (b) { return parseInt(b.seats, 10) || 0; }, left: function (b) { var d = b.tba ? b.tbaDeadline : b.holdExpiry; return d ? new Date(String(d).replace(' ', 'T') + 'Z').getTime() : 9e15; }, total: function (b) { return parseFloat(b.totalAmount) || 0; }, stage: function (b) { return String(b.stage || ''); }, status: function (b) { return String(b.status || ''); }, createdAt: function (b) { return String(b.createdAt || ''); }};
            Object.keys(me.cf || {}).forEach(function (ck) { var t = me.cf[ck]; if (t && KV[ck]) { list = list.filter(function (b) { return String(KV[ck](b)).toUpperCase().indexOf(t) > -1; }); } });
            var sf = KV[me.sk] || KV.createdAt, dir = me.asc ? 1 : -1;
            list.sort(function (a, b) { var x = sf(a), y = sf(b); return x < y ? -dir : (x > y ? dir : 0); });""")
rep("""<input placeholder="SEARCH NUMBER, AGENT, PACKAGE" value="' + e(this.q) + '" data-q><span class="srt" data-s>' + (this.asc ? 'Oldest first' : 'Newest first') + '</span></div>';""",
    """<input placeholder="SEARCH NUMBER, AGENT, PACKAGE" value="' + e(this.q) + '" data-q></div>';""")
rep("""head.map(function (x) { return '<th>' + x + '</th>'; }).join('')""",
    """head.map(function (x, i) { var ck = (k === 'res' ? ['name', 'agent', 'pkg', 'seats', 'left', 'status', 'createdAt', ''] : ['name', 'agent', 'pkg', 'seats', 'total', 'stage', 'status', 'createdAt', ''])[i]; if (!ck) { return '<th>' + x + '</th>'; } var fl = ['left', 'total'].indexOf(ck) < 0, ar = me.sk === ck ? (me.asc ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'; return '<th><span class="ht" data-sk="' + ck + '">' + x + '<i class="fas ' + ar + (me.sk === ck ? ' on' : '') + '"></i></span>' + (fl ? '<i class="fas fa-filter hf' + (me.cf[ck] ? ' on' : '') + '" data-fk="' + ck + '"></i>' : '') + (me.fo === ck ? '<div class="fp"><input data-fi placeholder="Type to filter" value="' + e(me.fv) + '"><div><button class="go" data-fa>Apply</button><button data-fc>Clear</button></div></div>' : '') + '</th>'; }).join('')""")
rep("""            this.$el.find('[data-s]').on('click', function () { me.asc = !me.asc; me.draw(); });""",
    """            this.$el.find('[data-sk]').on('click', function () { var ck = String($(this).data('sk')); if (me.sk === ck) { me.asc = !me.asc; } else { me.sk = ck; me.asc = ck !== 'createdAt'; } me.draw(); });
            this.$el.find('[data-fk]').on('click', function (ev) { ev.stopPropagation(); var ck = String($(this).data('fk')); me.fo = me.fo === ck ? '' : ck; me.fv = me.cf[ck] || ''; me.draw(); });
            var fapply = function (clear) { var ck = me.fo; if (ck) { var v = clear ? '' : String(me.$el.find('[data-fi]').val() || '').trim().toUpperCase(); if (v) { me.cf[ck] = v; } else { delete me.cf[ck]; } } me.fo = ''; me.fv = ''; me.draw(); };
            this.$el.find('[data-fa]').on('click', function () { fapply(false); });
            this.$el.find('[data-fc]').on('click', function () { fapply(true); });
            this.$el.find('[data-fi]').on('input', function () { me.fv = $(this).val(); }).on('keydown', function (ev) { if (ev.key === 'Enter') { fapply(false); } else if (ev.key === 'Escape') { me.fo = ''; me.fv = ''; me.draw(); } });
            if (me.fo) { var $fi = this.$el.find('[data-fi]'); if ($fi.length && !$fi.is(':focus')) { $fi.focus(); try { var fl2 = $fi.val().length; $fi[0].setSelectionRange(fl2, fl2); } catch (x) {} } }""")
open(path, 'w', encoding='utf-8').write(s + '\n// HKCS359\n')
print('patched')
