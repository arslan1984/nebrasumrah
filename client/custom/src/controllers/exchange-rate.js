define('custom:controllers/exchange-rate', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/exchange-rate/index', {});
        },

        checkAccess: function () { return true; }
    });
});
