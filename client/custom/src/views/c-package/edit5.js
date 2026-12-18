define('custom:views/c-package/edit5', ['custom:views/c-air-group/edit16'], function (Dep) {

    /** Add Package: same wide form as Add Group + live package-cost totals. */
    return Dep.extend({

        hkSeatsPopup: function (id, name) {
            Dep.prototype.hkSeatsPopup.call(this, id, name);
            $('#hk-seat-pop h3').text('Do you want to open Seats?');
            $('#hk-seat-pop .y').off('click').on('click', function () {
                $('#hk-seat-pop').remove();
                window.location.hash = '#CPackage/openSeats/id=' + id;
            });
        },

        afterRender: function () {
            Dep.prototype.afterRender.call(this);

            if (!document.getElementById('hk-pkg-css')) {
                $('head').append('<style id="hk-pkg-css">' +
                    '.hk-pkg .panel-body .row{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));gap:0 16px;margin:0!important}' +
                    '.hk-pkg .panel-body .row > .cell{width:auto!important;max-width:none!important;float:none!important;padding:0 0 8px!important;min-width:0}' +
                    '.hk-pkg .panel-body .row::before,.hk-pkg .panel-body .row::after{display:none!important;content:none!important}' +
                    '.hk-pkg .panel-body .row > .cell:empty{display:none}' +
                    '.hk-pkg .panel-body{padding:10px 16px 4px!important}' +
                    '.hk-pkg .cell .control-label{font-size:11.5px!important;margin-bottom:2px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
                    '.hk-pkg .record .cell,.hk-pkg .cell{padding-bottom:4px!important}' +
                    '.hk-pkg .panel-body .row > .cell:has(.hk-sec-host),.hk-pkg .panel-body .row > .cell[data-name="outbound"],.hk-pkg .panel-body .row > .cell[data-name="inbound"]{grid-column:1/-1}' +
                    '.hk-pkg .cell[data-name*="Total"] .control-label{white-space:normal!important;line-height:1.2;min-height:28px}' +
                    '.hk-pkg .cell[data-name*="Total"] .field{background:#e9edf2;border:1px dashed #cfd8e6;border-radius:12px;height:38px;padding:0 12px;font-weight:700;color:#0b2a5b}' +
                    '.hk-pkg .field input[readonly],.hk-pkg .field .form-control[disabled]{background:#e9edf2!important}' +
                    '@media(max-width:1100px){.hk-pkg .panel-body .row{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>');
            }

            this.$el.addClass('hk-pkg');
        },

        setup: function () {
            Dep.prototype.setup.call(this);

            var parts = ['Ticket', 'Visa', 'MkZiarat', 'MdZiarat'], types = ['Sharing', 'Quad', 'Triple', 'Double'], self = this, attrs = [];

            ['adult', 'child'].forEach(function (p) {
                types.forEach(function (t) {
                    var src = parts.concat(['Mk' + t, 'Md' + t, 'roe']).map(function (k) { return k === 'roe' ? k : p + k; });

                    src.forEach(function (a) { attrs.push([a, p, t, src]); });
                });
            });

            this.hkCalc = function () {
                ['adult', 'child'].forEach(function (p) {
                    types.forEach(function (t) {
                        var s = 0, roe = parseFloat(self.model.get('roe')) || 0;

                        ['Visa', 'MkZiarat', 'MdZiarat', 'Mk' + t, 'Md' + t].forEach(function (k) { s += parseFloat(self.model.get(p + k)) || 0; });
                        self.model.set(p + 'Total' + t, Math.round(((parseFloat(self.model.get(p + 'Ticket')) || 0) + s * roe) * 100) / 100);
                    });
                });
            };

            this.listenTo(this.model, 'change', function () { self.hkCalc(); });
            this.hkCalc();
        }
    });
});
