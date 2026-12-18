define('custom:controllers/staff-login6', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-login/index6', {}); },
        checkAccess: function () { return true; }
    });
});
