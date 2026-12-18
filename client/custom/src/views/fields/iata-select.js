define('custom:views/fields/iata-select', ['views/fields/enum'], function (Dep) {

    /** IATA picker: the choices come from the IATA tab (CIata), so new IATA companies appear here automatically. */
    return Dep.extend({

        setup: function () {
            this.params = this.params || {};
            this.params.options = [''];

            var self = this;

            if (this.mode === 'list' || this.mode === 'listLink') {
                var cur = this.model.get(this.name);

                this.params.options = cur ? ['', cur] : [''];

                return Dep.prototype.setup.call(this);
            }

            this.wait(
                (window.hkFetchAll || Espo.Ajax.getRequest.bind(Espo.Ajax))('CIata', {
                    select: 'name',
                    orderBy: 'name',
                    order: 'asc',
                    maxSize: 200,
                    where: [{type: 'notEquals', attribute: 'status', value: 'Inactive'}]
                }).then(function (res) {
                    var names = (res.list || []).map(function (i) { return i.name; });
                    var current = self.model.get(self.name);

                    if (current && names.indexOf(current) === -1) {
                        names.unshift(current);
                    }

                    self.params.options = [''].concat(names);
                    self.translatedOptions = {'': '— choose IATA —'};
                }).catch(function (xhr) {
                    if (xhr) {
                        xhr.errorIsHandled = true;
                    }

                    var current = self.model.get(self.name);

                    self.params.options = current ? ['', current] : [''];
                }).then(function () {
                    Dep.prototype.setup.call(self);
                })
            );
        }
    });
});
