define('custom:views/hotel-kurki-data-center/record', ['views/record'], function (RecordView) {

    return class extends RecordView {

        setup() {
            super.setup();

            this.headerText = 'Hotel Kurki Data Center';
        }

        getHeaderText() {
            return this.headerText;
        }
    };
});