define('custom:controllers/c-package-booking', ['controllers/record'], function (Dep) {

    return Dep.extend({

        checkAccess: function (action) {
            if (action === 'book' || action === 'receipt') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        },

        actionBook: function (options) {
            this.main('custom:views/c-package-booking/book6', {id: (options || {}).id});
        },

        actionReceipt: function (options) {
            this.main('custom:views/c-package-booking/receipt5', {id: (options || {}).id});
        },
    });
});
