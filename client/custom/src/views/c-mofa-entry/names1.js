define('custom:views/c-mofa-entry/names1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-nm"></div>',

        setup: function () {
            this.f = {q: '', all: true};
            this.page = 1; this.size = 30; this.total = 0; this.left = 0; this.list = [];
        },

        afterRender: function () {
            var self = this;
            this.css(); this.frame(); this.load();
            clearInterval(this.syncT);
            /* stays in step with changes made elsewhere (for example on a Travel Voucher): the counter and the list refresh by themselves */
            this.syncT = setInterval(function () {
                if (document.hidden || !self.$el.find('.hk-nm').length) { return; }
                Espo.Ajax.getRequest('Mofa/Names', {q: self.f.q, all: self.f.all ? 1 : '', offset: (self.page - 1) * self.size, limit: self.size}).then(function (r) {
                    var before = JSON.stringify((self.list || []).map(function (m) { return [m.id, m.nc, m.mn]; }));
                    var after = JSON.stringify((r.list || []).map(function (m) { return [m.id, m.nc, m.mn]; }));
                    self.left = r.left;
                    self.$el.find('.left').text(self.left);
                    if (before !== after) { self.total = r.total; self.list = r.list || []; self.draw(); }
                });
            }, 10000);
            $(document).off('visibilitychange.hknm').on('visibilitychange.hknm', function () { if (!document.hidden && self.$el.find('.hk-nm').length) { self.load(); } });
        },

        onRemove: function () { clearInterval(this.syncT); $(document).off('visibilitychange.hknm'); },

        css: function () {
            if ($('#hk-nm-css').length) { return; }
            $('head').append('<style id="hk-nm-css">' +
                '.hk-nm{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-nm .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}' +
                '.hk-nm .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-nm .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px;max-width:760px}' +
                '.hk-nm .hero .cnt{background:rgba(255,255,255,.12);border-radius:14px;padding:8px 20px;text-align:center}.hk-nm .hero .cnt b{display:block;font-size:30px;color:#f3d98b;line-height:1}.hk-nm .hero .cnt small{font-size:11px;text-transform:uppercase;letter-spacing:.6px}' +
                '.hk-nm .fb{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}.hk-nm .fb input,.hk-nm .fb select{height:44px;flex:1 1 220px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff}' +
                '.hk-nm .help{background:#fff8e1;border:1px solid #f0d58a;border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:13px;color:#5a4300}' +
                '.hk-nm .card{background:#fff;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);border-left:6px solid #d9b25f}' +
                '.hk-nm .row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid #eef2f8}.hk-nm .row.ok{background:#f1fbf5}' +
                '.hk-nm .meta{flex:0 0 190px;font-size:12px;color:#64748b}.hk-nm .meta b{color:#0b2a5b;display:block;font-size:13px}' +
                '.hk-nm .words{flex:1 1 420px;display:flex;flex-wrap:wrap;gap:6px}' +
                '.hk-nm .w{border:1.5px solid #cfd9ea;background:#f4f7fc;color:#8a94a6;border-radius:20px;padding:5px 13px;font-weight:700;cursor:pointer;font-size:13px;transition:all .12s}' +
                '.hk-nm .w:hover{border-color:#d9b25f;background:#fff7dd;color:#0b2a5b}' +
                '.hk-nm .w.n{background:linear-gradient(135deg,#0b2a5b,#16438c);border-color:#0b2a5b;color:#f3d98b}' +
                '.hk-nm .acts{flex:0 0 auto;display:flex;gap:8px;align-items:center}.hk-nm .acts button{border:1px solid #cfd9ea;background:#fff;border-radius:18px;padding:5px 14px;font-weight:700;color:#0b2a5b;cursor:pointer;font-size:12px}' +
                '.hk-nm .saved{color:#1a7f45;font-weight:800;font-size:12px}' +
                '.hk-nm .pg{display:flex;justify-content:center;align-items:center;gap:16px;margin:14px 0;color:#64748b;font-size:13px}.hk-nm .pg button{border:1px solid #d9dfeb;background:#fff;border-radius:10px;padding:8px 16px;cursor:pointer}.hk-nm .pg button:disabled{opacity:.4}' +
                '.hk-nm .em{text-align:center;color:#64748b;padding:40px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        host: function () { return this.$el.find('.hk-nm'); },

        frame: function () {
            var self = this, h = this.host();
            h.html('<div class="hero"><div><h2><i class="fas fa-user-edit"></i> Fix Mutamer Names</h2><p>The MOFA sheet marks the father\'s name for most mutamers, and those are split automatically. For the rest the sheet gives one long name, so tap the <b>last word of the mutamer\'s own name</b>. The rest is treated as the father\'s name. Nothing is guessed.</p></div>' +
                '<div class="cnt"><b class="left">0</b><small>names to check</small></div></div>' +
                '<div class="fb"><input class="q" placeholder="Search name, group or passport"><select class="sh"><option value="1">All mutamers</option><option value="">Only names that need checking</option></select></div>' +
                '<div class="card"><div class="lst"></div></div><div class="pgh"></div>');
            var t;
            h.find('.q').on('input', function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { self.f.q = v; self.page = 1; self.load(); }, 300); });
            h.find('.sh').on('change', function () { self.f.all = this.value === '1'; self.page = 1; self.load(); });
        },

        load: function () {
            var self = this;
            Espo.Ajax.getRequest('Mofa/Names', {q: this.f.q, all: this.f.all ? 1 : '', offset: (this.page - 1) * this.size, limit: this.size}).then(function (r) {
                self.total = r.total; self.left = r.left; self.list = r.list || []; self.draw();
            });
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), h = this.host();
            h.find('.left').text(this.left);

            if (!this.list.length) {
                h.find('.lst').html('<div class="em"><i class="fas fa-check-circle" style="color:#1a7f45;font-size:34px"></i><br>' + (this.f.all || this.f.q ? 'Nobody found.' : 'All mutamer names are checked.') + '</div>');
                h.find('.pgh').empty();
                return;
            }

            h.find('.lst').html(this.list.map(function (m, i) {
                var words = (m.full || '').trim().split(/\s+/);
                var own = (m.mn || '').trim().split(/\s+/).filter(Boolean).length;

                return '<div class="row' + (m.nc == 1 ? '' : ' ok') + '" data-i="' + i + '"><div class="meta"><b>' + e(m.gn) + '</b>' + e(m.pp) + (m.vname ? ' · ' + e(m.vname) : '') + '</div><div class="words">' +
                    words.map(function (w, k) { return '<button type="button" class="w' + (m.nc != 1 && k < own ? ' n' : '') + '" data-k="' + k + '">' + e(w) + '</button>'; }).join('') +
                    '</div><div class="acts">' + (m.nc == 1 ? '<button type="button" class="all" title="The whole name is the mutamer\'s own name">No father\'s name</button>' : '<span class="saved"><i class="fas fa-check"></i> ' + e(m.mn) + '</span><button type="button" class="undo">Undo</button>') + '</div></div>';
            }).join(''));

            h.find('.pgh').html('<div class="pg"><button class="pv"' + (this.page <= 1 ? ' disabled' : '') + '>Previous</button><span>' + ((this.page - 1) * this.size + 1) + '–' + Math.min(this.page * this.size, this.total) + ' of ' + this.total + '</span><button class="nx"' + (this.page * this.size >= this.total ? ' disabled' : '') + '>Next</button></div>');
            h.find('.pv').on('click', function () { self.page--; self.load(); });
            h.find('.nx').on('click', function () { self.page++; self.load(); });

            h.find('.row').each(function () {
                var $r = $(this), m = self.list[+$r.attr('data-i')], words = (m.full || '').trim().split(/\s+/);
                $r.find('.w').on('click', function () { self.save(m, words.slice(0, +$(this).attr('data-k') + 1).join(' ')); });
                $r.find('.all').on('click', function () { self.save(m, words.join(' ')); });
                $r.find('.undo').on('click', function () { self.save(m, ''); });
            });
        },

        save: function (m, name) {
            var self = this;
            Espo.Ajax.postRequest('Mofa/SetName', {id: m.id, name: name}).then(function () {
                Espo.Ui.success(name ? 'Mutamer name saved: ' + name : 'Name reset');
                self.load();
            }, function () { Espo.Ui.error('Could not save the name'); });
        }
    });
});
