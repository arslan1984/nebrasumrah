define('custom:controllers/my-team2', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/my-team/index3', {});
        },

        checkAccess: function () { return true; }
    });
});
