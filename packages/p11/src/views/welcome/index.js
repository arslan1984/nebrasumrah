/* HKWL1 - first page after login for Agents, Sub Agents and Sub Admins: the two big cards only. "Dashboard" in the menu opens the dashboard. */
define('custom:views/welcome/index', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-wl"></div>',

        css: function () {
            if (document.getElementById('hk-wl-css')) { return; }
            var st = document.createElement('style');
            st.id = 'hk-wl-css';
            st.textContent = '.hk-wl{min-height:calc(100vh - 170px);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(24px,5vw,70px);padding:20px 16px}'
                + '.hk-wl .wc{flex:0 1 clamp(300px,40%,540px);border-radius:26px;padding:clamp(18px,3vh,30px) 20px 20px;text-align:center;cursor:pointer;color:#fff;text-transform:uppercase;box-shadow:0 14px 34px rgba(11,37,87,.28);transition:transform .15s,box-shadow .15s}'
                + '.hk-wl .wc:hover{transform:translateY(-4px);box-shadow:0 20px 40px rgba(11,37,87,.34)}'
                + '.hk-wl .a{background:linear-gradient(160deg,#0b2557,#27407f)}'
                + '.hk-wl .b{background:linear-gradient(160deg,#c99a2e,#e7c873);color:#0b2557}'
                + '.hk-wl .bi{font-size:clamp(30px,5vh,46px);line-height:1.1}'
                + '.hk-wl h2{margin:8px 0 clamp(12px,2.4vh,22px);font-size:clamp(22px,3.6vh,31px);font-weight:800;letter-spacing:.02em;color:inherit}'
                + '.hk-wl .ph{height:clamp(190px,34vh,340px);border-radius:16px;background-size:cover;background-position:center}'
                + '.hk-wl .bt{margin-top:clamp(14px,2.6vh,24px);background:#fff;border-radius:16px;padding:clamp(12px,2vh,18px) 20px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:clamp(15px,2.2vh,19px)}'
                + '.hk-wl .bt i{width:32px;height:32px;border-radius:50%;background:#0b2557;color:#f3d98a;font-style:normal;text-align:center;line-height:32px;font-size:20px}';
            document.head.appendChild(st);
        },

        afterRender: function () {
            this.css();
            var acl = this.getAcl(), $w = this.$el.find('.hk-wl'), h = '';
            var fl = acl.checkScope('CAirGroup', 'read'), pk = acl.checkScope('CPackage', 'read');
            if (fl) { h += '<div class="wc a" data-go="#CAirGroup/live"><div class="bi">&#9992;</div><h2>Flight Group Tickets</h2><div class="ph" style="background-image:url(/client/custom/res/home/plane.jpg)"></div><div class="bt">Click to book now <i>&rsaquo;</i></div></div>'; }
            if (pk) { h += '<div class="wc b" data-go="#CPackage/live"><div class="bi">&#128331;</div><h2>Umrah Group Packages</h2><div class="ph" style="background-image:url(/client/custom/res/home/kaaba.jpg)"></div><div class="bt">Click to book now <i>&rsaquo;</i></div></div>'; }
            if (!h) { window.location.hash = '#Home'; return; }
            $w.html(h);
            $w.on('click', '[data-go]', function () { window.location.hash = $(this).data('go'); });
        }
    });
});
