/* Hotel Kurki - sign-in screen: full-screen Madinah / Makkah videos, blue-and-gold glass card, brand and headline. */
(function () {
    if (window.__hkLogin) { return; }
    window.__hkLogin = true;

    var css = '' +
        'body:has(#login){background:#071d44!important;overflow:hidden}' +
        'body:not(:has(#login)) #hk-lv{display:none!important}' +
        '#hk-lv{position:fixed;inset:0;z-index:0;background:#071d44;overflow:hidden}' +
        '#hk-lv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.6s ease}' +
        '#hk-lv video.on{opacity:1}' +
        '#hk-lv .shade{position:absolute;inset:0;background:linear-gradient(100deg,rgba(7,29,68,.92) 0%,rgba(11,42,91,.7) 45%,rgba(7,29,68,.45) 100%)}' +
        '#hk-lv .hero{position:absolute;left:6vw;top:50%;transform:translateY(-50%);max-width:min(620px,48vw);color:#fff;font-family:"Cormorant Garamond","Playfair Display",Georgia,serif}' +
        '#hk-lv .cap{display:flex;align-items:center;gap:12px;color:#e7c873;letter-spacing:.3em;font-size:12px;font-weight:600;text-transform:uppercase;font-family:Inter,"Segoe UI",sans-serif}' +
        '#hk-lv .cap:before{content:"";width:44px;height:1px;background:#e7c873}' +
        '#hk-lv h1{font-size:clamp(40px,5.2vw,72px);line-height:1.04;font-weight:600;margin:20px 0 18px;color:#fff}' +
        '#hk-lv p{font-family:Inter,"Segoe UI",sans-serif;font-size:18px;line-height:1.65;color:#d5e0f4;margin:0 0 26px;max-width:500px}' +
        '#hk-lv .bars{display:flex;gap:10px}' +
        '#hk-lv .bars button{width:44px;height:6px;border-radius:3px;border:0;padding:0;cursor:pointer;background:rgba(255,255,255,.4)}' +
        '#hk-lv .bars button.on{background:#e7c873}' +
        '#hk-lv .foot{position:absolute;left:6vw;right:6vw;bottom:22px;display:flex;justify-content:space-between;font-family:Inter,"Segoe UI",sans-serif;font-size:12px;color:#9fb3d6;letter-spacing:.04em}' +
        'body:has(#login) .container.content{position:relative;z-index:1;background:transparent!important}' +
        'body:has(#login) .container-centering{display:flex!important;align-items:center;justify-content:flex-end;min-height:100vh;padding:24px 7vw 24px 24px}' +
        'body:has(#login) #login{width:430px!important;max-width:100%;margin:0!important;border-radius:26px!important;background:rgba(9,32,72,.74)!important;border:1px solid rgba(231,200,115,.55)!important;box-shadow:0 30px 80px rgba(2,10,28,.55)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden;color:#f6efdc}' +
        'body:has(#login) #login .panel-heading{background:transparent!important;border:0!important;padding:38px 40px 0!important;text-align:center}' +
        'body:has(#login) #login .panel-heading .logo-container{display:none!important}' +
        'body:has(#login) #login .hk-brand .n{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:28px;font-weight:700;color:#fff;letter-spacing:.02em;white-space:nowrap}' +
        'body:has(#login) #login .hk-brand .n b{color:#e7c873;font-weight:700}' +
        'body:has(#login) #login .hk-brand .s{font-size:11px;letter-spacing:.28em;color:#e7c873;text-transform:uppercase;margin-top:4px}' +
        'body:has(#login) #login .hk-brand .r{width:56px;height:2px;background:linear-gradient(90deg,transparent,#e7c873,transparent);margin:16px auto 6px}' +
        'body:has(#login) #login .panel-body{background:transparent!important;padding:18px 40px 38px!important}' +
        'body:has(#login) #login label{font-size:12px!important;font-weight:600!important;letter-spacing:.1em;text-transform:uppercase;color:#e7c873!important}' +
        'body:has(#login) #login .form-control{height:50px!important;border:1px solid rgba(231,200,115,.45)!important;border-radius:12px!important;padding:0 16px!important;font-size:15px!important;background:rgba(255,255,255,.08)!important;color:#fff!important;box-shadow:none!important;text-transform:none!important}' +
        'body:has(#login) #login .form-control:focus{outline:2px solid #e7c873;outline-offset:1px}' +
        'body:has(#login) #login .form-control::placeholder{color:#8ea3c7}' +
        'body:has(#login) #login input:-webkit-autofill,body:has(#login) #login input:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px #17356b inset!important;-webkit-text-fill-color:#fff!important;caret-color:#fff}' +
        'body:has(#login) #login .btn-primary,body:has(#login) #login #btn-login{width:100%;height:50px;border:0!important;border-radius:999px!important;background:linear-gradient(135deg,#f6e0a0,#d2a948)!important;color:#0b2a5b!important;font-weight:700!important;font-size:16px!important;letter-spacing:.04em;box-shadow:0 10px 26px rgba(210,169,72,.35)!important}' +
        'body:has(#login) #login a{color:#e7c873!important}' +
        'body:has(#login) #login .btn-default{border-radius:999px!important}' +
        '@media(max-width:900px){#hk-lv .hero,#hk-lv .foot{display:none}body:has(#login) .container-centering{justify-content:center;padding:24px}}';

    var st = document.createElement('style');
    st.id = 'hk-login-css';
    st.textContent = css;
    document.head.appendChild(st);

    var timer = null, slide = 0;

    function base(f) {
        /* the agent portal lives in /portal/, so the app root is one level up */
        var root = document.baseURI.replace(/[?#].*$/, '').replace(/portal\/?(index\.php)?\/?$/, '');
        if (root.charAt(root.length - 1) !== '/') { root = root.replace(/[^\/]*$/, ''); }
        return root + 'client/custom/res/login/' + f;
    }

    function show(n) {
        slide = n;
        var l = document.getElementById('hk-lv');
        if (!l) { return; }
        var v = l.querySelectorAll('video');
        v.forEach(function (x, i) { x.classList.toggle('on', i === n); });
        l.querySelectorAll('.bars button').forEach(function (b, i) { b.classList.toggle('on', i === n); });
        l.querySelector('.cap').textContent = n === 0 ? 'Madinah al-Munawwarah' : 'Makkah al-Mukarramah';
    }

    function build() {
        var l = document.createElement('div');
        l.id = 'hk-lv';
        l.innerHTML =
            '<video muted loop playsinline autoplay preload="auto" src="' + base('madinah.mp4') + '"></video>' +
            '<video muted loop playsinline autoplay preload="auto" src="' + base('makkah.mp4') + '"></video>' +
            '<div class="shade"></div>' +
            '<div class="hero"><div class="cap"></div><h1>Your gateway to Makkah &amp; Madinah</h1>' +
            '<p>Every pilgrim, flight and room, kept in order from the first seat to the last key.</p>' +
            '<div class="bars"><button type="button" aria-label="Show Madinah"></button><button type="button" aria-label="Show Makkah"></button></div></div>' +
            '<div class="foot"><span>&copy; Nebras Travel Voucher</span><span>Umrah &middot; Tickets &middot; Hotels &middot; Transport</span></div>';
        document.body.insertBefore(l, document.body.firstChild);
        l.querySelectorAll('.bars button').forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
        l.querySelectorAll('video').forEach(function (v) { var p = v.play(); if (p && p.catch) { p.catch(function () {}); } });
        show(0);
        timer = setInterval(function () { show(slide === 0 ? 1 : 0); }, 7000);
    }

    function check() {
        var login = document.getElementById('login');
        var layer = document.getElementById('hk-lv');

        if (login) {
            document.body.classList.add('hk-login-on');
            if (!layer) { build(); }
            var head = login.querySelector('.panel-heading');
            if (head && !head.querySelector('.hk-brand')) {
                var b = document.createElement('div');
                b.className = 'hk-brand';
                b.innerHTML = '<div class="n">Nebras <b>Travel Voucher</b></div><div class="s">Sign in to your desk</div><div class="r"></div>';
                head.appendChild(b);
            }
        } else if (layer) {
            clearInterval(timer);
            layer.remove();
            document.body.classList.remove('hk-login-on');
        }
    }

    var mo = new MutationObserver(check);
    setInterval(check, 400);
    window.addEventListener('hashchange', check);
    function start() { mo.observe(document.body, {childList: true, subtree: true}); check(); }
    if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }
})();
