/* HKWL1 - first page after login for Agents, Sub Agents and Sub Admins: the two big cards only. "Dashboard" in the menu opens the dashboard. */
/* P127: background requests never raise the red "Timeout" pop-up */
(function () { if (window.__hkAjaxQuiet || !window.Espo || !Espo.Ajax) { return; } window.__hkAjaxQuiet = 1; var o = Espo.Ajax.request; Espo.Ajax.request = function (u, m, d, op) { op = op || {}; if (!('timeout' in op) && /^(Notification\/action\/notReadCount|HkAlert|UmrahPlan\/Data|CPackage|CPackageLot|CFlight)/.test(String(u))) { op = Object.assign({}, op, {timeout: 0}); } return o.call(this, u, m, d, op); }; })();
define('custom:views/welcome/index', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-wl"></div>',

        css: function () {
            if (document.getElementById('hk-wl-css')) { return; }
            var st = document.createElement('style');
            st.id = 'hk-wl-css';
            st.textContent = '.hk-wl{min-height:calc(100vh - 170px);display:flex;flex-wrap:nowrap;align-items:stretch;justify-content:center;gap:clamp(20px,3vw,44px);padding:20px 16px}'
                + '.hk-wl .wc{border:1.5px solid transparent;display:flex;flex-direction:column;flex:1 1 0;max-width:420px;min-width:0;border-radius:26px;padding:clamp(18px,3vh,30px) 20px 20px;text-align:center;cursor:pointer;color:#fff;text-transform:uppercase;box-shadow:0 14px 34px rgba(11,37,87,.28);transition:transform .15s,box-shadow .15s}'
                + '.hk-wl .wc:hover{transform:translateY(-4px);box-shadow:0 20px 40px rgba(11,37,87,.34)}'
                + '.hk-wl .a{background:linear-gradient(160deg,#0b2557,#27407f);color:#f3d98a}.hk-wl .c{background:linear-gradient(160deg,#fffaf0,#efe2bd);color:#0b2557;border:1.5px solid #d9b25f}'
                + '.hk-wl .b{background:linear-gradient(160deg,#c99a2e,#e7c873);color:#0b2557}'
                + '.hk-wl .bi{height:64px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 5px rgba(0,0,0,.25))}.hk-wl .bi img{height:56px;width:auto;max-width:64px;object-fit:contain}.hk-wl .bi svg{width:60px;height:60px}'
                + '.hk-wl h2{white-space:nowrap;overflow:hidden;min-height:1.3em;display:flex;align-items:center;justify-content:center;margin:8px 0 clamp(12px,2.4vh,22px);line-height:1.2;font-size:clamp(19px,3vh,27px);font-weight:800;letter-spacing:.02em;color:inherit}'
                + '.hk-wl .ph{margin-bottom:clamp(14px,2.6vh,24px);height:clamp(190px,34vh,340px);border-radius:16px;background-size:cover;background-position:center;overflow:hidden;position:relative}.hk-wl .ph video{opacity:0;transition:opacity .45s ease;position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block}'
                + '.hk-wl .bt{margin-top:auto;background:#fff;border-radius:16px;padding:clamp(12px,2vh,18px) 20px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:clamp(13px,2.2vh,19px);white-space:nowrap;gap:8px}.hk-wl .bt i{flex:none}'
                + '.hk-wl .bt i{width:32px;height:32px;border-radius:50%;background:#0b2557;color:#f3d98a;font-style:normal;text-align:center;line-height:32px;font-size:20px}';
            st.textContent += '@media(max-width:900px){.hk-wl{flex-wrap:wrap}.hk-wl .wc{flex:1 1 100%;max-width:420px}}';
            st.textContent += '.hk-wl .ph video.on{opacity:1}.hk-wl .ph video{pointer-events:none}.hk-wl .wc{container-type:inline-size}.hk-wl h2{font-size:clamp(11px,5.3cqw,26px)}.hk-wl .wc{animation:hkIn .3s ease both}@keyframes hkIn{from{opacity:0}to{opacity:1}}';
            document.head.appendChild(st);
        },

        afterRender: function () {
            this.css();
            try {
                var au = String(localStorage.getItem('espo-user-auth') || ''), n = 0, i;
                for (i = 0; i < au.length; i++) { n = (n * 31 + au.charCodeAt(i)) >>> 0; }
                sessionStorage.setItem('hkWelcome', 's' + n);
            } catch (e) {}
            var acl = this.getAcl(), $w = this.$el.find('.hk-wl'), h = '';
            var fl = acl.checkScope('CAirGroup', 'read'), pk = acl.checkScope('CPackage', 'read'), cu = acl.checkScope('CHotelVoucher', 'create');
            var H = '/client/custom/res/home/', vid = function (src, poster) { return '<div class="ph" style="background-image:url(' + poster + ')"><video muted loop playsinline disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback" preload="none" data-src="' + src + '"></video></div>'; };
            if (pk) { h += '<div class="wc b" data-go="#CPackage/live"><div class="bi"><img src="' + H + 'logo-kaaba.svg" alt=""></div><h2>Umrah Group Packages</h2>' + vid(H + 'umrah-packages.mp4', H + 'umrah-packages.jpg') + '<div class="bt">Click to book now <i>&rsaquo;</i></div></div>'; }
            if (cu) { h += '<div class="wc a" data-go="#CustomPackage"><div class="bi"><img src="' + H + 'logo-dome.svg" alt=""></div><h2>Umrah Customized Packages</h2>' + vid(H + 'umrah-custom.mp4', H + 'umrah-custom.jpg') + '<div class="bt">Click to build yours <i>&rsaquo;</i></div></div>'; }
            if (fl) { h += '<div class="wc c" data-go="#CAirGroup/live"><div class="bi"><svg viewBox="0 0 64 64"><defs><linearGradient id="hkN" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b2557"/><stop offset="1" stop-color="#2d52a3"/></linearGradient><linearGradient id="hkG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a83a"/><stop offset="1" stop-color="#f3d98a"/></linearGradient><linearGradient id="hkV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fb36b"/><stop offset="1" stop-color="#128049"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="url(#hkN)" stroke="#e7c873" stroke-width="2"/><path d="M14 22a20 20 0 0 1 12-9 15 15 0 0 0-12 9z" fill="url(#hkG)"/><g transform="translate(14 14) scale(1.5) rotate(45 12 12)"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#fff"/></g><circle cx="50" cy="48" r="3.5" fill="url(#hkV)"/></svg></div><h2>Umrah Group Air Tickets</h2>' + vid(H + 'umrah-air.mp4', H + 'umrah-air.jpg') + '<div class="bt">Click to book now <i>&rsaquo;</i></div></div>'; }
            if (!h) { window.location.hash = '#Home'; return; }
            $w.html(h);
            $w.on('click', '[data-go]', function () { var g = $(this).data('go'); if (g === '#CustomPackage') { if (window.hkCustomPortal) { window.hkCustomPortal(); } else { window.location.hash = '#CHotelVoucher/create'; } return; } window.location.hash = g; });
            /* HKFAST105: the page and the pictures show first; the videos start one after the other afterwards, and are kept playing */
            var vids = $w.find('video').toArray(), alive = true, self = this;

            var pre = null; if (pk && acl.checkScope('CPackageLot', 'read') && acl.checkScope('CFlight', 'read')) { /* HKWLC259: preload only when the person may read all of it, so staff never get an Access denied pop-up */ setTimeout(function () { try { require(['custom:views/c-package/live9'], function () { if (window.hkPkPrefetch) { pre = window.hkPkPrefetch(); } }); } catch (e) {} }, 300); /* HKNF362 */ }
            var go = function (v) { if (!v.src) { v.src = v.getAttribute('data-src'); v.preload = 'auto'; } var p = v.play(); if (p && p.catch) { p.catch(function () {}); } };
            vids.forEach(function (v, i) {
                v.addEventListener('playing', function () { v.classList.add('on'); });
                v.addEventListener('pause', function () { if (alive && !document.hidden && v.isConnected) { setTimeout(function () { if (v.paused && alive && !document.hidden) { go(v); } }, 200); } });
                v.addEventListener('ended', function () { v.currentTime = 0; go(v); });
                setTimeout(function () { if (alive && v.isConnected) { go(v); } }, 300 + i * 500);
            });
            var onVis = function () { if (!document.hidden) { vids.forEach(function (v) { if (v.isConnected && v.paused) { go(v); } }); } };
            document.addEventListener('visibilitychange', onVis);
            var chk = setInterval(function () { if (!$w[0] || !$w[0].isConnected) { alive = false; clearInterval(chk); document.removeEventListener('visibilitychange', onVis); return; } if (!document.hidden) { vids.forEach(function (v) { if (v.src && v.paused) { go(v); } }); } }, 4000);
        }
    });
});

/* HKSVG291 */

// HKNF362
