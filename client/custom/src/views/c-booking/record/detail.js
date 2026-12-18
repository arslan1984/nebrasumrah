define(
    'custom:views/c-booking/record/detail',
    ['views/record/detail'],
    function (DetailView) {

        return class extends DetailView {

            setup() {
                super.setup();

                this.listenTo(
                    this.model,
                    'change:pax',
                    this.updateBedsAssign
                );
            }

            updateBedsAssign() {
                const pax = parseInt(this.model.get('pax'), 10);

                if (!pax || pax < 1) {
                    this.model.set('bedsAssign', '');
                    return;
                }

                this.model.set(
                    'bedsAssign',
                    pax === 1 ? '1 Bed' : pax + ' Beds'
                );
            }
        };
    }
);