/* HKAL63 - Marketing > Alerts: admin page to publish, edit, pause and delete the alert bar messages */
define('custom:views/alert-bar/index', ['view'], function (View) {
    return View.extend({
        templateContent: '<div class="hk-alpage"></div>',
        
        afterRender: function () { this.render2(); },
        render2: function () {
            var el = this.el.querySelector('.hk-alpage') || this.el;
            el.innerHTML = '<div style="font-family:\'Segoe UI\',Inter,Arial,sans-serif;color:#0a2c55;text-transform:uppercase;padding:4px 2px 24px"><h3 style="margin:0;font-weight:800;font-size:20px">Alerts</h3><div style="color:#5b6b85;font-size:12px;margin:3px 0 12px">Messages that slide across the top of every screen for agents and sub admins</div><div id="hk-alp"></div></div>';
            var host = el.querySelector('#hk-alp'), n = 0, t = setInterval(function () {
                if (window.HKAlertManage) { clearInterval(t); window.HKAlertManage(host); } else if (++n > 30) { clearInterval(t); host.textContent = 'ALERT SCRIPT NOT LOADED - REFRESH THE PAGE'; }
            }, 150);
        }
    });
});
