define('custom:controllers/c-group-booking2', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionBook: function (options) {
            this.main('custom:views/c-group-booking/book1', {id: (options || {}).id});
        },

        actionReceipt: function (options) {
            this.main('custom:views/c-group-booking/receipt2', {id: (options || {}).id});
        },
    });
});
