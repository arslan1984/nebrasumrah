define('custom:views/c-package-booking/fields/pax1', ['views/fields/base'], function (Dep) {

    return Dep.extend({

        detailTemplateContent: '<div class="hk-pax"></div>',
        listTemplateContent: '<span class="hk-pax-n"></span>',
        editTemplateContent: '<div class="hk-pax"></div>',

        rows: function () { try { return JSON.parse(this.model.get(this.name) || '[]') || []; } catch (e) { return []; } },

        afterRender: function () {
            var rows = this.rows(), e = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
            if (this.isListMode()) { this.$el.find('.hk-pax-n').text(rows.length); return; }
            this.$el.find('.hk-pax').html('<table class="table" style="margin:0"><tr><th>#</th><th>Passenger</th><th>Passport</th><th>Type</th><th>Room</th><th>Price</th></tr>' +
                rows.map(function (r, i) {
                    return '<tr><td>' + (i + 1) + '</td><td>' + e(r.name) + '</td><td>' + e(r.passport) + '</td><td>' + e(r.type) + '</td><td>' + e(r.room) + (r.sharing ? ' <span style="display:inline-block;background:#fdf3d4;border:1px solid #d9b25f;color:#7a4b00;border-radius:10px;padding:1px 9px;font-size:11px;font-weight:700">' + e(r.sharing) + '</span>' : '') + '</td><td>PKR ' + Number(r.price || 0).toLocaleString('en-US') + '</td></tr>';
                }).join('') + '</table>');
        },

        fetch: function () { var d = {}; d[this.name] = this.model.get(this.name); return d; },
        validate: function () { return false; },
    });
});
