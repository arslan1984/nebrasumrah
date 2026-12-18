define('custom:views/c-package-booking/detail3', ['views/detail'], function (Dep) {

    return Dep.extend({

        setup: function () {
            Dep.prototype.setup.call(this);
            var self = this, id = this.model.id;
            this.addMenuItem('buttons', {name: 'receipt', label: 'Invoice', style: 'primary', onClick: function () { window.location.hash = '#CPackageBooking/receipt/id=' + id; }});
            this.addMenuItem('buttons', {name: 'cancelBk', label: 'Cancel Booking (release seats)', style: 'danger', onClick: function () {
                self.confirm('Cancel this booking and release its seats?', function () {
                    self.model.save({status: 'Cancelled'}, {patch: true}).then(function () { Espo.Ui.success('Booking cancelled. Seats released.'); self.reRender(); });
                });
            }});
        },
    });
});
