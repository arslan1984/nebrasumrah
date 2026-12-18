define('custom:views/c-mofa-entry/list', ['views/list'], function (Dep) {

    /* MOFA Register list: adds Export (what is shown now, or everything) next to the other buttons. */
    return class extends Dep {

        setup() {
            super.setup();
            this.hv = {};
            var self = this, c = this.collection, orig = c.fetch.bind(c);
            c.fetch = function (o) {
                var base = [];
                try { base = self.searchManager.getWhere() || []; } catch (x) {}
                c.where = base.concat(self.headerWhere());
                return orig(o);
            };
            this.listenTo(c, 'sync', function () { setTimeout(function () { self.headerRow(); }, 50); });
            this.addMenuItem('buttons', {name: 'mofaExport', label: 'Export', html: '<i class="fas fa-file-export"></i> Export', style: 'default', onClick: function () { this.askExport(); }.bind(this)});
            this.addMenuItem('buttons', {name: 'mofaGroups', label: 'MOFA Groups', html: '<i class="fas fa-layer-group"></i> MOFA Groups', style: 'default', onClick: function () { this.getRouter().navigate('#CMofaEntry/groups', {trigger: true}); }.bind(this)});
        }

        headerWhere() {
            var w = [];
            Object.keys(this.hv).forEach(function (k) {
                var v = String(this.hv[k] || '').trim();
                if (v !== '') { w.push(k === 'gender' ? {type: 'equals', attribute: k, value: v} : {type: 'contains', attribute: k, value: v}); }
            }.bind(this));
            return w;
        }

        afterRender() {
            super.afterRender();
            var self = this, el = this.$el[0];
            if (this.mo) { this.mo.disconnect(); }
            this.mo = new MutationObserver(function () {
                if (self.moBusy || !self.$el.find('table.table thead th[data-name]').length || self.$el.find('a.hff').length) { return; }
                self.moBusy = true; try { self.headerRow(); } finally { self.moBusy = false; }
            });
            this.mo.observe(el, {childList: true, subtree: true});
            this.headerRow();
        }

        onRemove() { if (this.mo) { this.mo.disconnect(); } $('#hk-hf').remove(); super.onRemove && super.onRemove(); }

        headerRow() {
            var self = this, $t = this.$el.find('table.table').first();
            if (!$t.length) { return; }
            $t.find('thead th.checkbox-cell a.hff').remove();
            $t.find('thead tr').first().children('th[data-name]').each(function () {
                var $th = $(this), n = $th.attr('data-name');
                if (n === 'r-checkbox' || $th.hasClass('checkbox-cell') || n === 'hotelVoucher' || $th.find('.hff').length) { return; }
                $th.append(' <a class="hff' + (self.hv[n] ? ' on' : '') + '" data-f="' + n + '" title="Filter"><i class="fas fa-filter"></i></a>');
            });
            if (this.hfBound) { return; }
            this.hfBound = true;
            this.$el.on('click', 'a.hff', function (ev) {
                ev.preventDefault(); ev.stopPropagation();
                var f = $(this).attr('data-f'), r = this.getBoundingClientRect();
                $('#hk-hf').remove();
                var inp = f === 'gender' ? '<select class="hv"><option value="">All</option><option>Male</option><option>Female</option></select>' : '<input class="hv" placeholder="Type to filter">';
                var $p = $('<div id="hk-hf"><div class="hb">' + inp + '</div><div class="ha"><button class="hc">Clear</button><button class="hp">Apply</button></div></div>');
                $p.css({top: r.bottom + 6, left: Math.max(8, Math.min(r.left - 20, window.innerWidth - 250))});
                $('body').append($p);
                $p.find('.hv').val(self.hv[f] || '').focus();
                var go = function (v) { self.hv[f] = v; $p.remove(); self.collection.offset = 0; self.collection.reset(); self.collection.fetch(); };
                $p.on('click', '.hp', function () { go($p.find('.hv').val()); });
                $p.on('click', '.hc', function () { go(''); });
                $p.on('keydown', '.hv', function (e) { if (e.which === 13) { go($p.find('.hv').val()); } if (e.which === 27) { $p.remove(); } });
                $p.on('click', function (e) { e.stopPropagation(); });
                setTimeout(function () { $(document).one('click', function () { $('#hk-hf').remove(); }); }, 0);
            });
        }

        askExport() {
            var self = this, c = this.collection, n = c.total >= 0 ? c.total : c.length, filtered = (c.data && (c.data.textFilter || c.data.primary || (c.data.bool && Object.keys(c.data.bool).length) || (c.data.advanced && Object.keys(c.data.advanced).length)));
            var checked = (this.getView('list') && this.getView('list').checkedList) || [];
            $('#hk-ex').remove();
            var opt = function (v, t, on) { return '<label style="display:flex;gap:10px;align-items:center;padding:10px 12px;border:1.5px solid #d9b25f;border-radius:10px;margin-bottom:8px;cursor:pointer"><input type="radio" name="hk-x" value="' + v + '"' + (on ? ' checked' : '') + '> <b>' + t + '</b></label>'; };
            var $p = $('<div id="hk-ex" style="position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.6)"><div style="width:min(480px,94vw);background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(8,34,68,.4)">' +
                '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:14px 20px;font-weight:700;font-size:17px;border-bottom:4px solid #d9b25f;text-align:center">Export MOFA Register</div>' +
                '<div style="padding:18px 24px;color:#0b2a5b">' + (checked.length ? opt('ticked', 'Only the ' + checked.length + ' ticked mutamers', true) : '') + opt('shown', filtered ? 'Everything in the current search / filter' : 'Everything in the register', !checked.length) + (filtered ? opt('all', 'The whole register (ignore the filter)', false) : '') +
                '<small style="color:#64748b">Opens in Excel. Stay days are worked out for today.</small></div>' +
                '<div style="display:flex;gap:12px;justify-content:center;padding:6px 24px 22px"><button class="hk-c" style="min-width:120px;height:42px;border-radius:21px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:800">Cancel</button><button class="hk-ok" style="min-width:120px;height:42px;border-radius:21px;border:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-weight:800">Export</button></div></div></div>');
            $p.on('click', '.hk-c', function () { $p.remove(); });
            $p.on('click', '.hk-ok', function () {
                var mode = $p.find('input[name="hk-x"]:checked').val(), url = '?entryPoint=mofaExport';
                if (mode === 'ticked') { url += '&ids=' + encodeURIComponent(JSON.stringify(checked)); }
                else if (mode === 'shown') {
                    var w = []; try { w = c.where || []; } catch (x) {}
                    url += '&where=' + encodeURIComponent(JSON.stringify(w));
                }
                $p.remove();
                window.location = url;
            });
            $('body').append($p);
        }
    };
});
