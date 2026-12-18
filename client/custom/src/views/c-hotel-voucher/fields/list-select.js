define('custom:views/c-hotel-voucher/fields/list-select', ['views/fields/enum'], function (Dep) {

    /** Drop-down list (airlines / sectors). A value saved earlier that is not in the list stays selectable, so nothing is lost. */
    return class extends Dep {

        setup() {
            const v = this.model.get(this.name);
            const list = (this.params.options || []).slice();

            if (v && list.indexOf(v) === -1) {
                list.push(v);
                this.params.options = list;
            }

            super.setup();

            if (v && this.translatedOptions && !this.translatedOptions[v]) {
                this.translatedOptions[v] = v;
            }
        }
    };
});
