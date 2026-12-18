define('custom:controllers/staff-login', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-login/index', {}); },
        checkAccess: function () { return true; }
    });
});
