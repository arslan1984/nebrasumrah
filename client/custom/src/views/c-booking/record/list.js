define(
    'custom:views/c-booking/record/list',
    ['views/record/list'],
    function (RecordListView) {
        return class extends RecordListView {

            setup() {
                super.setup();

                if (this.collection) {
                    this.listenTo(
                        this.collection,
                        'change',
                        this.applyCheckedOutHighlights
                    );
                }

                this.listenTo(
                    this,
                    'after:show-more',
                    this.applyCheckedOutHighlights
                );

                this.listenTo(
                    this,
                    'after:build-rows',
                    this.applyCheckedOutHighlights
                );
            }

            afterRender() {
                super.afterRender();
                this.applyCheckedOutHighlights();
            }

            applyCheckedOutHighlights() {
                if (!this.collection || !this.$el) {
                    return;
                }

                this.collection.models.forEach(model => {
                    const row = this.$el.find(
                        this.getRowSelector(model.id)
                    );

                    if (!row.length) {
                        return;
                    }

                    const checkedOut =
                        String(model.get('bookingStatus') || '') ===
                        'Checked Out';

                    row.toggleClass(
                        'hk-checked-out-row',
                        checkedOut
                    );
                });
            }
        };
    }
);