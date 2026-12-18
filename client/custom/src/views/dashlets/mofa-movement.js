define('custom:views/dashlets/mofa-movement', ['views/dashlets/abstract/base'], function (BaseView) {

    /* The MOFA Movement card now lives inside the main Nebras dashboard. If an old layout still holds this separate card, it removes itself. */
    return class extends BaseView {

        templateContent = '<span></span>';

        afterRender() {
            var item = this.$el.closest('.grid-stack-item');
            var grid = this.$el.closest('.grid-stack')[0];

            item.css('display', 'none');
            setTimeout(function () {
                try {
                    if (grid && grid.gridstack && item[0]) { grid.gridstack.removeWidget(item[0], true); } else { item.remove(); }
                } catch (e) { item.remove(); }
            }, 50);
        }
    };
});
