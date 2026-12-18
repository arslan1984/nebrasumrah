define('custom:c-booking-pax-beds-handler', [], () => {

    class Handler {

        constructor(view) {
            this.view = view;
            this.model = view.model;
        }

        process() {

            const updateBeds = () => {

                const pax = parseInt(
                    this.model.get('pax'),
                    10
                );

                let beds = '';

                if (pax && pax > 0) {
                    beds = pax === 1
                        ? '1 Bed'
                        : pax + ' Beds';
                }

                if (this.model.get('bedsAssign') !== beds) {
                    this.model.set(
                        'bedsAssign',
                        beds
                    );
                }
            };

            // When Pax changes
            this.listenTo(
                this.model,
                'change:pax',
                updateBeds
            );

            // When the record/form is rendered
            this.listenTo(
                this.view,
                'after:render',
                updateBeds
            );

            // Check the current Pax immediately
            updateBeds();
        }
    }

    Object.assign(
        Handler.prototype,
        Backbone.Events
    );

    return Handler;
});