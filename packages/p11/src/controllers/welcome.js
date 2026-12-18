define('custom:controllers/welcome', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/welcome/index', {});
        },

        checkAccess: function () { return true; }
    });
});
