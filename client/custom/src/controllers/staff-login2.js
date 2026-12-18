define('custom:controllers/staff-login2', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-login/index2', {}); },
        checkAccess: function () { return true; }
    });
});
