define('custom:controllers/staff-dash', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-dash/index', {}); },
        checkAccess: function () { return true; }
    });
});
