define('custom:controllers/availability-board', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/availability/board', {}); },
        checkAccess: function () { return true; }
    });
});
