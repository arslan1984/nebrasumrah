define('custom:views/c-hotel-voucher/fields/agent-dropdown3', ['views/fields/enum'], function (Dep) {

    return Dep.extend({

        agentList: null,

        hkPortalStyle: function () {
            if (!this.getUser().isPortal() || document.getElementById('hk-portal-style')) { return; }

            var st = document.createElement('style');

            st.id = 'hk-portal-style';
            /* availability checks are an office tool: agents ask the back office */
            st.textContent = '[data-check],.hk-blk .chk{display:none!important}';
            document.head.appendChild(st);
        },

        setup: function () {
            this.hkPortalStyle();
            this.agentList = [];
            this.params = this.params || {};
            this.params.options = [''];

            var self = this;

            /* list rows only show the saved name: no agent lookup per row (this made the voucher list slow) */
            if (this.mode === 'list' || this.mode === 'listLink') {
                var cur = this.model.get(this.name);

                this.params.options = cur ? ['', cur] : [''];

                return Dep.prototype.setup.call(this);
            }

            this.wait(
                (window.__hkAgents && Date.now() - window.__hkAgents.at < 60000 ? window.__hkAgents.p : (function () {
                    var p = (window.hkFetchAll || Espo.Ajax.getRequest.bind(Espo.Ajax))('CTravelAgent', {select: 'name,iata', orderBy: 'name', order: 'asc', maxSize: 200});

                    window.__hkAgents = {at: Date.now(), p: p};

                    return p;
                })()).then(function (res) {
                    self.agentList = res.list || [];
                    var names = self.agentList.map(function (a) { return a.name; });
                    var current = self.model.get(self.name);

                    if (current && names.indexOf(current) === -1) {
                        names.unshift(current);
                    }

                    /* a portal agent is always their own customer: one choice, pre-selected, not changeable */
                    if (self.getUser().isPortal() && self.agentList.length) {
                        var own = self.agentList[0];

                        names = [own.name];
                        self.params.readOnly = true;

                        if (self.model.isNew() && !self.model.get('voucherDate')) {
                            self.model.set('voucherDate', self.getDateTime().getToday(), {silent: true});
                        }

                        if (self.model.isNew() && self.model.get(self.name) !== own.name) {
                            self.model.set(self.name, own.name, {silent: true});
                            if (own.iata) { self.model.set('iata', own.iata, {silent: true}); }
                        }
                    }

                    self.params.options = [''].concat(names);
                    self.translatedOptions = {'': '— choose customer / agent —'};
                }).catch(function (xhr) { if (xhr) { xhr.errorIsHandled = true; } }).then(function () {
                    Dep.prototype.setup.call(self);
                    self.hookIata();
                })
            );
        },

        hookIata: function () {
            this.listenTo(this.model, 'change:' + this.name, function () {
                var n = String(this.model.get(this.name) || '').trim().toLowerCase();
                var a = (this.agentList || []).find(function (x) { return String(x.name).toLowerCase() === n; });

                if (a && a.iata) {
                    this.model.set('iata', a.iata);
                }
            }, this);
        }
    });
});
