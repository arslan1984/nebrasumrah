define('custom:views/c-package-booking/detail2', ['views/detail'], function (Dep) {

    return Dep.extend({

        setup: function () {
            Dep.prototype.setup.call(this);
            var self = this, id = this.model.id;
            this.addMenuItem('buttons', {name: 'receipt', label: 'Receipt', style: 'primary', onClick: function () { window.location.hash = '#CPackageBooking/receipt/id=' + id; }});
            this.addMenuItem('buttons', {name: 'confirmPay', label: 'Confirm & Mark Paid', style: 'success', onClick: function () {
                var m = self.model;
                if (m.get('status') === 'Cancelled' || m.get('status') === 'Expired') { Espo.Ui.warning('This booking is ' + m.get('status') + '. Create a new booking.'); return; }
                m.save({status: 'Confirmed', paidAmount: m.get('totalAmount')}, {patch: true}).then(function () { Espo.Ui.success('Booking confirmed.'); self.reRender(); });
            }});
            this.addMenuItem('buttons', {name: 'cancelBk', label: 'Cancel Booking (release seats)', style: 'danger', onClick: function () {
                self.confirm('Cancel this booking and release its seats?', function () {
                    self.model.save({status: 'Cancelled'}, {patch: true}).then(function () { Espo.Ui.success('Booking cancelled. Seats released.'); self.reRender(); });
                });
            }});
        },
    });
});
