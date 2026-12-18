define('custom:controllers/c-group-booking', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionBook: function (options) {
            this.main('custom:views/c-group-booking/book2', {id: (options || {}).id});
        },

        actionReceipt: function (options) {
            this.main('custom:views/c-group-booking/receipt2', {id: (options || {}).id});
        },
    });
});
