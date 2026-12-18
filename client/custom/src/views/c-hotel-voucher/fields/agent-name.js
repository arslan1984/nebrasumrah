define('custom:views/c-hotel-voucher/fields/agent-name', ['views/fields/varchar'], function (Dep) {

    return Dep.extend({

        agentNames: null,

        setup: function () {
            Dep.prototype.setup.call(this);

            (window.hkFetchAll || Espo.Ajax.getRequest.bind(Espo.Ajax))('CTravelAgent', {
                select: 'name',
                orderBy: 'name',
                maxSize: 200
            }).then(function (res) {
                this.agentNames = (res.list || []).map(function (a) { return a.name; });
                this.applyAutocomplete();
            }.bind(this)).catch(function () {});
        },

        afterRender: function () {
            Dep.prototype.afterRender.call(this);
            this.applyAutocomplete();
        },

        applyAutocomplete: function () {
            if (this.mode !== 'edit' || !this.agentNames || !this.$element || !this.$element.length) {
                return;
            }

            var names = this.agentNames;

            try {
                this.$element.attr('placeholder', 'Type or choose a travel agent');
                this.$element.autocomplete({
                    minLength: 0,
                    source: function (req, resp) {
                        var t = (req.term || '').toLowerCase();
                        resp(names.filter(function (n) { return n.toLowerCase().indexOf(t) !== -1; }).slice(0, 40));
                    },
                    select: function (e, ui) {
                        this.$element.val(ui.item.value).trigger('change');
                    }.bind(this)
                });
                this.$element.off('focus.hkAgent').on('focus.hkAgent', function () {
                    try { this.$element.autocomplete('search', this.$element.val()); } catch (e) {}
                }.bind(this));
            } catch (e) {}
        }
    });
});
