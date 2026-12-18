define('custom:views/c-package-booking/detail1', ['views/detail'], function (Dep) {

    return Dep.extend({

        setup: function () {
            Dep.prototype.setup.call(this);
            var id = this.model.id;
            this.addMenuItem('buttons', {
                name: 'receipt',
                label: 'Receipt',
                style: 'primary',
                onClick: function () { window.location.hash = '#CPackageBooking/receipt/id=' + id; },
            });
        },
    });
});
