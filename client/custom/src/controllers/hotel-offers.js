define('custom:controllers/hotel-offers', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/hotel-offers/index', {});
        },

        checkAccess: function () { return true; }
    });
});
