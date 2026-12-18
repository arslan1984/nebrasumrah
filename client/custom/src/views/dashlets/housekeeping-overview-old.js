```javascript
define('custom:views/dashlets/housekeeping-overview', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'HousekeepingOverview';

        setup() {
            super.setup();
        }

        templateContent = `
            <div style="
                width:100%;
                padding:30px;
                box-sizing:border-box;
                background:#ffffff;
                border-radius:12px;
                text-align:center;
                border:2px solid #1f4e78;
            ">

                <div style="
                    font-size:24px;
                    font-weight:800;
                    color:#1f4e78;
                    margin-bottom:10px;
                ">
                    🧹 HOUSEKEEPING OVERVIEW
                </div>

                <div style="
                    font-size:16px;
                    color:#555;
                ">
                    Housekeeping Dashlet Loaded Successfully
                </div>

            </div>
        `;
    }
});
```
