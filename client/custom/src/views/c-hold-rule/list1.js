define('custom:views/c-hold-rule/list1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-st"></div>',

        setup: function () {
            this.tab = 'hold';
            this.rules = [];
            this.agents = [];
            this.rows = [];
            this.gone = [];
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        css: function () {
            if ($('#hk-st-css').length) { return; }
            $('head').append('<style id="hk-st-css">' +
                '.hk-st{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-st .tabs{display:flex;gap:6px;border-bottom:2px solid #e6dcc0;margin:6px 0 18px}' +
                '.hk-st .tb{padding:10px 22px;font-size:16px;font-weight:600;color:#475569;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px}' +
                '.hk-st .tb.on{color:#0b2a5b;border-bottom-color:#d9b25f}' +
                '.hk-st .card{background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:18px 22px;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-st table{width:100%;border-collapse:collapse}' +
                '.hk-st th{padding:10px;font-size:13px;color:#0b2a5b;text-align:left;border-bottom:2px solid #0b2a5b}' +
                '.hk-st td{padding:9px 10px;border-bottom:1px solid #eee6cc;font-size:13px;vertical-align:middle}' +
                '.hk-st input,.hk-st select{width:100%;height:40px;border:1px dashed #c9a646;border-radius:8px;padding:0 12px;background:#fbfaf5;font-size:14px}' +
                '.hk-st input:focus,.hk-st select:focus{outline:0;border-style:solid;border-color:#16438c;background:#fff}' +
                '.hk-st .x{width:38px;height:36px;border:0;border-radius:6px;background:#dc3545;color:#fff;font-size:16px;cursor:pointer}' +
                '.hk-st .ft{display:flex;justify-content:space-between;margin-top:26px}' +
                '.hk-st .bt{border:1px solid #d9b25f;border-radius:8px;padding:9px 22px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-st .st{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:700}.hk-st .a{background:#d7f0d3;color:#256029}.hk-st .i{background:#eef1f6;color:#4b5563}' +
                '.hk-st .ac a{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;background:#fff;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.15);margin-right:4px;cursor:pointer}' +
                '.hk-st .ac .e{color:#16a0e0}.hk-st .ac .v{color:#0a7a4a}' +
                '.hk-st .hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.hk-st .hdr b{color:#0b2a5b;font-size:16px}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        load: function () {
            Promise.all([
                Espo.Ajax.getRequest('CHoldRule', {maxSize: 200, orderBy: 'name', order: 'asc'}),
                Espo.Ajax.getRequest('CTravelAgent', {maxSize: 200, orderBy: 'name', order: 'asc'}),
                Espo.Ajax.getRequest('CAgentDiscount', {maxSize: 200, orderBy: 'createdAt', order: 'asc'}),
            ]).then(function (r) {
                this.rules = r[0].list || [];
                this.agents = r[1].list || [];
                this.rows = (r[2].list || []).map(function (d) { return {id: d.id, agentId: d.agentId || '', a: d.adultDiscount, c: d.childDiscount, i: d.infantDiscount}; });
                this.gone = [];
                this.draw();
            }.bind(this));
        },

        bands: function (r) { try { return (JSON.parse(r.bands || '[]') || []).length; } catch (e) { return 0; } },

        draw: function () {
            var self = this, e = this.esc.bind(this);
            var h = '<div class="tabs"><div class="tb' + (this.tab === 'hold' ? ' on' : '') + '" data-t="hold">On Hold</div><div class="tb' + (this.tab === 'disc' ? ' on' : '') + '" data-t="disc">Discount</div></div>';
            if (this.tab === 'hold') {
                h += '<div class="card"><div class="hdr"><b>On Hold Rules</b><button class="bt" data-act="addrule">+ Add Rule</button></div><table><tr><th>Rule</th><th>Time Bands</th><th>Status</th><th>Action</th></tr>' +
                    (this.rules.length ? this.rules.map(function (r) {
                        return '<tr><td><b>' + e(r.name) + '</b></td><td>' + self.bands(r) + ' rows</td><td><span class="st ' + (r.status === 'Active' ? 'a' : 'i') + '">' + e(r.status) + '</span></td>' +
                            '<td class="ac"><a class="e" href="#CHoldRule/edit/' + r.id + '"><i class="fas fa-pen"></i></a><a class="v" href="#CHoldRule/view/' + r.id + '"><i class="fas fa-eye"></i></a></td></tr>';
                    }).join('') : '<tr><td colspan="4" style="color:#6b7280">No rules yet.</td></tr>') + '</table></div>';
            } else {
                var opts = function (cur) { return '<option value="">Select Agent</option>' + self.agents.map(function (a) { return '<option value="' + a.id + '"' + (a.id === cur ? ' selected' : '') + '>' + e(a.name) + '</option>'; }).join(''); };
                var inp = function (k, i, v) { return '<td><input type="number" min="0" data-k="' + k + '" data-i="' + i + '" value="' + (v === null || v === undefined ? '' : v) + '"></td>'; };
                h += '<div class="card"><table><tr><th style="width:24%">Sale Agent</th><th>Adult Discount</th><th>Child Discount</th><th>Infants Discount</th><th style="width:70px">Action</th></tr>' +
                    this.rows.map(function (r, i) {
                        return '<tr><td><select data-k="agentId" data-i="' + i + '">' + opts(r.agentId) + '</select></td>' + inp('a', i, r.a) + inp('c', i, r.c) + inp('i', i, r.i) + '<td><button class="x" data-del="' + i + '">&times;</button></td></tr>';
                    }).join('') + '</table>' +
                    '<div class="ft"><button class="bt" data-act="save">Save Changes</button><button class="bt" data-act="more">+ Add More</button></div></div>';
            }
            var $r = this.$el.find('.hk-st').html(h);
            $r.find('.tb').on('click', function () { self.collect(); self.tab = $(this).data('t'); self.draw(); });
            $r.find('[data-act="addrule"]').on('click', function () { window.location.hash = '#CHoldRule/create'; });
            $r.find('[data-act="more"]').on('click', function () { self.collect(); self.rows.push({id: null, agentId: '', a: '', c: '', i: ''}); self.draw(); });
            $r.find('[data-del]').on('click', function () { self.collect(); var x = self.rows.splice($(this).data('del'), 1)[0]; if (x.id) { self.gone.push(x.id); } self.draw(); });
            $r.find('[data-act="save"]').on('click', function () { self.save(); });
        },

        collect: function () {
            var self = this;
            this.$el.find('[data-k]').each(function () { var r = self.rows[$(this).data('i')]; if (r) { r[$(this).data('k')] = $(this).val(); } });
        },

        save: function () {
            this.collect();
            var self = this, jobs = [], n = function (v) { return v === '' || v === null || v === undefined ? null : parseFloat(v); };
            var agentName = function (id) { var a = self.agents.filter(function (x) { return x.id === id; })[0]; return a ? a.name : 'All Agents'; };
            this.rows.forEach(function (r) {
                var d = {name: agentName(r.agentId), agentId: r.agentId || null, agentName: r.agentId ? agentName(r.agentId) : null, adultDiscount: n(r.a), childDiscount: n(r.c), infantDiscount: n(r.i)};
                jobs.push(r.id ? Espo.Ajax.putRequest('CAgentDiscount/' + r.id, d) : Espo.Ajax.postRequest('CAgentDiscount', d));
            });
            this.gone.forEach(function (id) { jobs.push(Espo.Ajax.deleteRequest('CAgentDiscount/' + id)); });
            Promise.all(jobs).then(function () { Espo.Ui.success('Discounts saved.'); self.load(); }, function () { Espo.Ui.error('Could not save discounts'); });
        },
    });
});
