define('custom:controllers/transport-board', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/transport/board', {}); },
        checkAccess: function () { return true; }
    });
});
