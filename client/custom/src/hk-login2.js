/* Hotel Kurki - sign-in screen: full-screen Madinah / Makkah videos, blue-and-gold glass card, brand and headline. */
(function () {
    if (window.__hkLogin) { return; }
    window.__hkLogin = true;

    /* Floating contact buttons: fill these in and the buttons appear. wa = WhatsApp number with country code, phone = number to call, email = address. */
    var HK_CONTACT = {wa: '923125555265', phone: '+92 312 5555265', email: '', address: '', fb: '', yt: '', ig: ''};
    /* Real customer reviews only, with the customer's permission: {name: 'Full Name', text: 'What they said', stars: 5}. Empty = the reviews section stays hidden. */
    var HK_REVIEWS = [];

    var css = '' +
        'body:has(#login){background:#071d44!important;overflow-x:hidden;overflow-y:auto}' +
        'body:not(:has(#login)) #hk-lv{display:none!important}' +
        '#hk-lv{position:fixed;inset:0;z-index:0;background:#071d44;overflow:hidden}' +
        '#hk-lv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.6s ease}' +
        '#hk-lv video.on{opacity:1}' +
        '#hk-lv .shade{position:absolute;inset:0;background:linear-gradient(100deg,rgba(7,29,68,.62) 0%,rgba(11,42,91,.28) 50%,rgba(7,29,68,.12) 100%)}' +
        '#hk-lv .hero{position:absolute;left:6vw;top:54%;transform:translateY(-50%);max-width:min(620px,48vw);color:#fff;font-family:"Cormorant Garamond","Playfair Display",Georgia,serif}' +
        '#hk-lv .cap{display:flex;align-items:center;gap:12px;color:#e7c873;letter-spacing:.3em;font-size:12px;font-weight:600;text-transform:uppercase;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif}' +
        '#hk-lv .cap:before{content:"";width:44px;height:1px;background:#e7c873}' +
        '#hk-lv h1{font-size:clamp(40px,5.2vw,72px);line-height:1.04;font-weight:600;margin:20px 0 18px;color:#fff}' +
        '#hk-lv p{font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-size:18px;line-height:1.65;color:#dfe8f8;margin:0 0 26px;max-width:500px}' +
        '#hk-lv .bars{display:flex;gap:10px}' +
        '#hk-lv .bars button{width:44px;height:6px;border-radius:3px;border:0;padding:0;cursor:pointer;background:rgba(255,255,255,.4)}' +
        '#hk-lv .bars button.on{background:#e7c873}' +
        '#hk-lv .foot{position:absolute;left:6vw;right:6vw;bottom:22px;display:flex;justify-content:space-between;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-size:12px;color:#9fb3d6;letter-spacing:.04em}' +
        'body:has(#login) .container.content{position:relative;z-index:1;background:transparent!important}' +
        'body:has(#login) .container-centering{display:flex!important;align-items:center;justify-content:flex-end;min-height:100vh;padding:24px 7vw 24px 24px}' +
        'body:has(#login) #login{width:430px!important;max-width:100%;margin:0!important;border-radius:26px!important;background:rgba(9,32,72,.74)!important;border:1px solid rgba(231,200,115,.55)!important;box-shadow:0 30px 80px rgba(2,10,28,.55)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden;color:#f4ecd8}' +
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
        'body:has(#login) #login .form-control::placeholder{color:#9fb3d6}' +
        'body:has(#login) #login input:-webkit-autofill,body:has(#login) #login input:-webkit-autofill:focus{-webkit-box-shadow:0 0 0 1000px #16438c inset!important;-webkit-text-fill-color:#fff!important;caret-color:#fff}' +
        'body:has(#login) #login .btn-primary,body:has(#login) #login #btn-login{width:100%;height:50px;border:0!important;border-radius:999px!important;background:linear-gradient(135deg,#f6e0a0,#d2a948)!important;color:#0b2a5b!important;font-weight:700!important;font-size:16px!important;letter-spacing:.04em;box-shadow:0 10px 26px rgba(210,169,72,.35)!important}' +
        'body:has(#login) #login a{color:#e7c873!important}' +
        'body:has(#login) #login .btn-default{border-radius:999px!important}' +

        'body.hk-login-on:not(.hk-show-login) .container.content{display:none!important}' +
        'body.hk-login-on #hk-land{margin-top:100vh}' +
        'body.hk-show-login .container.content{position:fixed!important;inset:0;z-index:40;background:transparent!important;overflow:auto;pointer-events:none}body.hk-show-login .container.content #login{pointer-events:auto}' +
        'body.hk-show-login .container-centering{justify-content:flex-end!important;padding:24px 7vw 24px 24px!important}' +
        '#hk-lclose{display:none;position:fixed;right:24px;top:84px;z-index:41;background:none;border:0;color:#e7c873;font-size:38px;cursor:pointer;line-height:1}' +
        'body.hk-show-login #hk-lclose{display:block}' +
        'body.hk-show-login{overflow:hidden!important}' +
        '#hk-lv .hero .ctas{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 22px}' +
        '#hk-lv .hero .ctas button{height:50px;padding:0 30px;border-radius:999px;font-weight:700;font-size:15px;cursor:pointer;display:inline-flex;align-items:center;font-family:inherit}' +
        '#hk-lv .hero .ctas .a{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border:0;box-shadow:0 10px 26px rgba(210,169,72,.35)}' +
        '#hk-lv .hero .ctas .b{background:rgba(255,255,255,.12);color:#fff;border:1.5px solid #e7c873;backdrop-filter:blur(6px)}' +
        '#hk-lv .hero{pointer-events:auto}' +
        '@media(max-width:900px){#hk-lv .foot{display:none}body:has(#login) .container-centering{justify-content:center;padding:24px}#hk-lv .hero{left:5vw;right:5vw;max-width:none;top:50%}#hk-lv h1{font-size:clamp(32px,9vw,46px);margin:16px 0 14px}#hk-lv p{font-size:16px;line-height:1.55;max-width:none;margin-bottom:20px}}' +
        '@media(max-width:600px){body:has(#login) .container-centering,body.hk-show-login .container-centering{padding:14px!important;justify-content:center!important}body:has(#login) #login .panel-heading{padding:26px 20px 0!important}body:has(#login) #login .panel-body{padding:14px 20px 26px!important}body:has(#login) #login .hk-brand .n{font-size:24px}#hk-lclose{right:14px;top:72px;font-size:34px}#hk-lv .hero .ctas{gap:10px}#hk-lv .hero .ctas button{height:46px;padding:0 22px;font-size:14px}#hk-lv .cap{letter-spacing:.2em;font-size:11px}#hk-lv .cap:before{width:28px}}';

    var st = document.createElement('style');
    st.id = 'hk-login-css';
    st.textContent = css;
    document.head.appendChild(st);


    var css2 = '' +
        '#hk-nav{position:fixed;top:0;left:0;right:0;z-index:20;display:flex;align-items:center;justify-content:space-between;padding:14px 5vw;background:rgba(6,24,56,.96);box-shadow:0 6px 24px rgba(0,0,0,.35);backdrop-filter:blur(10px);font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;transition:background .3s}' +
        '#hk-nav.solid{background:rgba(6,24,56,.94);box-shadow:0 6px 24px rgba(0,0,0,.35);backdrop-filter:blur(10px)}' +
        '#hk-nav .lg{display:flex;align-items:center;gap:12px;color:#fff;text-decoration:none;font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:24px;font-weight:700;letter-spacing:.02em;cursor:pointer}' +
        '#hk-nav .lg img{width:46px;height:46px;border-radius:50%;object-fit:cover;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.35)}#hk-nav .lg i{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#f6e0a0,#d2a948);display:inline-flex;align-items:center;justify-content:center;color:#0b2a5b;font-style:normal;font-size:20px}' +
        '#hk-nav .lg b{color:#e7c873}' +
        '#hk-nav nav{display:flex;align-items:center;gap:26px}' +
        '#hk-nav nav a{color:#dfe8f8;text-decoration:none;font-size:14px;font-weight:500;letter-spacing:.03em;cursor:pointer}' +
        '#hk-nav nav a:hover{color:#e7c873}' +
        '#hk-nav .reg{display:inline-flex;align-items:center;line-height:1;padding:11px 22px;border-radius:999px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b!important;font-weight:700!important;box-shadow:0 8px 22px rgba(210,169,72,.35)}' +
        '#hk-land{position:relative;z-index:2;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;color:#dfe8f8}' +
        '#hk-land section{padding:84px 7vw;background:rgba(6,24,56,.88);backdrop-filter:blur(6px)}' +
        '#hk-land section.alt{background:rgba(10,36,80,.9)}' +
        '#hk-land .cap2{color:#e7c873;letter-spacing:.3em;font-size:12px;font-weight:600;text-transform:uppercase;text-align:center}' +
        '#hk-land h2{font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-weight:700!important;font-size:clamp(30px,3.6vw,46px);color:#fff;text-align:center;margin:12px 0 10px;font-weight:600}' +
        '#hk-land .sub{max-width:640px;margin:0 auto 44px;text-align:center;color:#dfe8f8;line-height:1.7;font-size:16px}' +
        '#hk-land .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:22px;max-width:1180px;margin:0 auto}' +
        '#hk-land .card{background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(231,200,115,.35);border-radius:20px;padding:28px 24px;transition:transform .25s,border-color .25s}' +
        '#hk-land .card:hover{transform:translateY(-6px);border-color:#e7c873}' +
        '#hk-land .ic{width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,#f6e0a0,#d2a948);display:flex;align-items:center;justify-content:center;margin-bottom:16px}' +
        '#hk-land .ic svg{width:28px;height:28px;stroke:#0b2a5b;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
        '#hk-land .card h3{margin:0 0 8px;font-size:19px;color:#fff;font-weight:600}' +
        '#hk-land .card p{margin:0;color:#dfe8f8;line-height:1.6;font-size:14.5px}' +
        '#hk-land .stp{position:relative}' +
        '#hk-land .stp .num{font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-size:54px;font-weight:700;color:#e7c873;line-height:1;margin-bottom:6px}' +
        '#hk-land .pk{padding:0;overflow:hidden}' +
        '#hk-land .pk .top{height:84px;background:linear-gradient(135deg,#0b2a5b,#16438c);position:relative;display:flex;align-items:flex-end;padding:14px 20px}' +
        '#hk-land .pk .top:after{content:"";position:absolute;right:-30px;top:-30px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(231,200,115,.55),transparent 70%)}' +
        '#hk-land .pk .top span{position:relative;z-index:1;background:#e7c873;color:#0b2a5b;font-weight:700;font-size:12px;letter-spacing:.1em;padding:5px 12px;border-radius:999px;text-transform:uppercase}' +
        '#hk-land .pk .bd{padding:20px 24px 26px}' +
        '#hk-land .grid:has(.pk2){grid-template-columns:repeat(auto-fit,minmax(270px,1fr));align-items:stretch}' +
        '#hk-land .pk2{display:flex;flex-direction:column;padding:26px 24px 22px;border-radius:20px;background:linear-gradient(170deg,rgba(255,255,255,.09),rgba(255,255,255,.02));border:1px solid rgba(231,200,115,.3)}' +
        '#hk-land .pk2:hover{border-color:#e7c873;box-shadow:0 18px 40px rgba(0,0,0,.35)}' +
        '#hk-land .pk2 .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}' +
        '#hk-land .pk2 .dt{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#e7c873;font-weight:700;border:1px solid rgba(231,200,115,.55);border-radius:999px;padding:5px 12px}' +
        '#hk-land .pk2 .nt{font-size:12px;color:#9fb3d6;letter-spacing:.06em}' +
        '#hk-land .pk2 h3{font-size:22px;margin:0 0 12px;color:#fff;font-weight:700;letter-spacing:.01em}' +
        '#hk-land .pk2 .rte{display:flex;align-items:center;gap:12px;font-size:20px;font-weight:700;color:#f6e0a0;letter-spacing:.08em}' +
        '#hk-land .pk2 .rte i{flex:0 0 46px;height:1px;background:linear-gradient(90deg,#e7c873,rgba(231,200,115,.2));position:relative}' +
        '#hk-land .pk2 .rte i:after{content:"";position:absolute;right:-1px;top:-3px;width:7px;height:7px;border-top:1px solid #e7c873;border-right:1px solid #e7c873;transform:rotate(45deg)}' +
        '#hk-land .pk2 .al{font-size:12px;color:#9fb3d6;letter-spacing:.1em;text-transform:uppercase;margin:6px 0 16px}' +
        '#hk-land .pk2 .ht{margin-bottom:12px}' +
        '#hk-land .pk2 .ht em{display:block;font-style:normal;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#e7c873;margin-bottom:3px}' +
        '#hk-land .pk2 .ht span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;color:#dfe8f8;line-height:1.45}' +
        '#hk-land .pk2 .pr{margin-top:auto;padding-top:16px;border-top:1px solid rgba(231,200,115,.25)}' +
        '#hk-land .pk2 .pr .lb{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#9fb3d6}' +
        '#hk-land .pk2 .pr .am{font-size:32px;font-weight:700;color:#fff;margin:2px 0 12px;line-height:1.1}' +
        '#hk-land .pk2 .pr .am small{font-size:14px;color:#e7c873;letter-spacing:.1em;margin-right:4px}' +
        '#hk-land .pk2 .rt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}' +
        '#hk-land .pk2 .rt div{text-align:center;background:rgba(255,255,255,.05);border-radius:10px;padding:7px 2px}' +
        '#hk-land .pk2 .rt span{display:block;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:#9fb3d6}' +
        '#hk-land .pk2 .rt b{font-size:12.5px;color:#f6e0a0;font-weight:600}' +
        '#hk-land .grps{max-width:1180px;margin:0 auto;display:flex;flex-direction:column;gap:22px}' +
        '#hk-land .grp{border:1px solid rgba(231,200,115,.35);border-radius:22px;background:linear-gradient(170deg,rgba(255,255,255,.08),rgba(255,255,255,.02));overflow:hidden}' +
        '#hk-land .gh{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;padding:26px 30px}' +
        '#hk-land .gh .dt{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#e7c873;font-weight:700;border:1px solid rgba(231,200,115,.55);border-radius:999px;padding:5px 12px;display:inline-block}' +
        '#hk-land .gh .rte{display:flex;align-items:center;gap:12px;font-size:28px;font-weight:700;color:#f6e0a0;letter-spacing:.08em;margin-top:14px}' +
        '#hk-land .gh .rte i{flex:0 0 60px;height:1px;background:linear-gradient(90deg,#e7c873,rgba(231,200,115,.2));position:relative}' +
        '#hk-land .gh .rte i:after{content:"";position:absolute;right:-1px;top:-3px;width:7px;height:7px;border-top:1px solid #e7c873;border-right:1px solid #e7c873;transform:rotate(45deg)}' +
        '#hk-land .gh .al{font-size:12px;color:#9fb3d6;letter-spacing:.1em;text-transform:uppercase;margin-top:6px}' +
        '#hk-land .gh .gc{font-size:13px;color:#dfe8f8;margin-top:10px}' +
        '#hk-land .gr{text-align:right}' +
        '#hk-land .gr .lb{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#9fb3d6}' +
        '#hk-land .gr .am{font-size:34px;font-weight:700;color:#fff;margin:2px 0 14px;line-height:1.1}' +
        '#hk-land .gr .am small{font-size:14px;color:#e7c873;letter-spacing:.1em;margin-right:4px}' +
        '#hk-land .am em,#hk-land .pk2 .pr .am em{font-style:normal;font-size:12px;color:#9fb3d6;font-weight:400;margin-left:6px;letter-spacing:.04em}' +
        '#hk-land .tg{height:44px;padding:0 26px;border-radius:999px;border:1.5px solid #e7c873;background:rgba(231,200,115,.1);color:#f6e0a0;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit}' +
        '#hk-land .tg:hover{background:#e7c873;color:#0b2a5b}' +
        '#hk-land .gb{display:none;padding:0 30px 30px}#hk-land .gb.open{display:block}' +
        '#hk-land .gb .grid{max-width:none}' +
        '#hk-land .cta{max-width:900px;margin:0 auto;text-align:center;border:1px solid rgba(231,200,115,.55);border-radius:28px;padding:54px 30px;background:linear-gradient(135deg,rgba(231,200,115,.16),rgba(255,255,255,.04))}' +
        '#hk-land .btn{display:inline-flex;align-items:center;justify-content:center;height:54px;line-height:1!important;margin-top:22px;padding:0 40px!important;border-radius:999px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:700;font-size:16px;border:0;cursor:pointer;box-shadow:0 10px 26px rgba(210,169,72,.35)}' +
        '#hk-land footer{padding:28px 7vw;background:#061835;color:#9fb3d6;font-size:13px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px}' +
        '#hk-ov2{position:fixed;inset:0;z-index:50;background:transparent;display:none;align-items:flex-start;justify-content:flex-end;padding:78px 7vw 36px 18px;overflow:auto;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif}' +
        '#hk-ov2.on{display:flex}' +
        'body:has(#hk-ov2.on){overflow:hidden!important}#hk-ov2{overscroll-behavior:contain}' +
        '#hk-ov2 .bx{width:520px;max-width:100%;background:#0b2a5b;border:1px solid rgba(231,200,115,.6);border-radius:24px;padding:30px 32px;color:#f4ecd8;position:relative;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
        '#hk-ov2 h3{margin:0 0 4px;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-weight:700;font-size:30px;color:#fff}' +
        '#hk-ov2 .x,.hk-x{position:absolute;right:18px;top:16px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(231,200,115,.6);background:rgba(255,255,255,.06);color:#e7c873;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;transition:all .25s}#hk-ov2 .x:hover,.hk-x:hover{background:#e7c873;color:#0b2a5b;transform:rotate(90deg)}.hk-x{display:none;z-index:5}body.hk-show-login .hk-x{display:inline-flex}body:has(#login) #login{position:relative}' +
        '#hk-ov2 label{display:block;margin:12px 0 4px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#e7c873;font-weight:600}' +
        '#hk-ov2 input{width:100%;height:44px;border-radius:10px;border:1px solid rgba(231,200,115,.45);background:rgba(255,255,255,.08);color:#fff;padding:0 14px;font-size:15px;box-sizing:border-box}' +
        '#hk-ov2 input:focus{outline:2px solid #e7c873}' +
        '#hk-ov2 .hp{position:absolute;left:-9999px;opacity:0}' +
        '#hk-ov2 .go{display:flex;align-items:center;justify-content:center;line-height:1;padding:0;width:100%;margin-top:20px;height:48px;border:0;border-radius:999px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:700;font-size:16px;cursor:pointer}' +
        '#hk-ov2 .msg{margin-top:12px;font-size:14px;min-height:18px}' +
        '#hk-ov2 .bx{margin:auto 0;padding:22px 28px 24px}#hk-ov2 h3{font-size:26px}#hk-ov2 label{margin:8px 0 3px}#hk-ov2 input{height:40px}#hk-ov2 .go{margin-top:14px;height:44px}#hk-ov2 .msg{margin-top:6px}' +
        '#hk-ov2 .rw{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:0}#hk-ov2 .rw>div{min-width:0}#hk-ov2 .bx *{box-sizing:border-box}' +
        '#hk-land .pkx{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:44px;align-items:center}' +
        '#hk-land .pkl .cap2,#hk-land .pkl h2,#hk-land .pkl .sub{text-align:left;margin-left:0}#hk-land .pkl .sub{margin-bottom:8px}' +
        '#hk-land .pkb{display:flex;gap:14px;flex-wrap:wrap}#hk-land .pkb .btn{margin-top:18px}' +
        '#hk-land .btn.ghost{background:transparent!important;color:#f6e0a0!important;border:1.5px solid #e7c873;box-shadow:none!important}#hk-land .btn.ghost:hover{background:#e7c873!important;color:#0b2a5b!important}' +
        '#hk-land .pkv{height:560px;display:grid;gap:18px;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 12%,#000 88%,transparent 100%);mask-image:linear-gradient(180deg,transparent 0,#000 12%,#000 88%,transparent 100%)}' +
        '#hk-land .pkv.n1{grid-template-columns:minmax(0,340px);justify-content:center}#hk-land .pkv.n2{grid-template-columns:1fr 1fr}#hk-land .pkv.n3{grid-template-columns:1fr 1fr 1fr}' +
        '#hk-land .pkcol{overflow:hidden;height:100%}' +
        '#hk-land .pkin{display:flex;flex-direction:column;gap:18px;will-change:transform;animation:hkUp 40s linear infinite}' +
        '#hk-land .pkcol.dn .pkin{animation-name:hkDn}#hk-land .pkcol:nth-child(3) .pkin{animation-delay:-9s}' +
        '#hk-land .pkv:hover .pkin{animation-play-state:paused}' +
        '@keyframes hkUp{from{transform:translateY(0)}to{transform:translateY(-50%)}}@keyframes hkDn{from{transform:translateY(-50%)}to{transform:translateY(0)}}' +
        '@media(prefers-reduced-motion:reduce){#hk-land .pkin{animation:none!important}#hk-land .pkv{overflow:auto}}' +
        '#hk-land .pkc{flex:0 0 auto;border:1px solid rgba(231,200,115,.35);border-radius:20px;padding:20px;background:linear-gradient(170deg,rgba(255,255,255,.1),rgba(255,255,255,.03));box-shadow:0 10px 30px rgba(0,0,0,.25);box-sizing:border-box}' +
        '#hk-land .pkc .hd{display:flex;justify-content:space-between;align-items:center;gap:8px}' +
        '#hk-land .pkc .dt{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#e7c873;font-weight:700;border:1px solid rgba(231,200,115,.55);border-radius:999px;padding:4px 10px}' +
        '#hk-land .pkc .nt{font-size:12px;color:#9fb3d6;white-space:nowrap}#hk-land .pkc .dt{white-space:nowrap}' +
        '#hk-land .pkc .rte2{display:flex;align-items:center;gap:10px;font-size:24px;font-weight:700;color:#f6e0a0;letter-spacing:.08em;margin-top:14px}' +
        '#hk-land .pkc .rte2 i{flex:0 0 60px;height:1px;background:linear-gradient(90deg,#e7c873,rgba(231,200,115,.2));position:relative}' +
        '#hk-land .pkc .rte2 i:after{content:"\\2708\\FE0E";position:absolute;left:0;top:-9px;font-size:16px;line-height:18px;font-style:normal;color:#f6e0a0;animation:hkfly 3.4s ease-in-out infinite}' +
        '@keyframes hkfly{0%{left:0;opacity:0}12%{opacity:1}88%{opacity:1}100%{left:calc(100% - 14px);opacity:0}}' +
        '#hk-land .pkc .al{font-size:11px;color:#9fb3d6;letter-spacing:.1em;text-transform:uppercase;margin:4px 0 12px}' +
        '#hk-land .pkc .ht{margin-top:8px}#hk-land .pkc .ht em{display:block;font-style:normal;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#e7c873;font-weight:700}#hk-land .pkc .ht span{font-size:13px;color:#dfe8f8;line-height:1.35}' +
        '#hk-land .pkc .ht span b.ol{display:block;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
        '#hk-land .pkc .pr2{margin-top:14px;padding-top:12px;border-top:1px solid rgba(231,200,115,.25)}' +
        '#hk-land .pkc .pr2 .lb{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#9fb3d6}' +
        '#hk-land .pkc .pr2 .am{font-size:26px;font-weight:700;color:#fff;line-height:1.15}#hk-land .pkc .pr2 .am small{font-size:12px;color:#e7c873;letter-spacing:.1em;margin-right:4px}#hk-land .pkc .pr2 .am em{display:block;font-style:normal;font-size:11px;color:#9fb3d6;font-weight:400;margin:2px 0 0}' +
        '@media(max-width:900px){#hk-land .pkx{grid-template-columns:1fr;gap:28px}#hk-land .pkv{height:480px}#hk-land .pkv.n3{grid-template-columns:1fr 1fr}#hk-land .pkv.n3 .pkcol:nth-child(3){display:none}}' +
        '#hk-land .lvb{display:inline-flex;align-items:center;gap:9px;padding:8px 16px;margin:0 0 18px;border:1px solid rgba(231,200,115,.35);border-radius:999px;background:rgba(255,255,255,.06);color:#dfe8f8;font-size:13px;font-weight:600}#hk-land .lvb i{width:9px;height:9px;border-radius:50%;background:#7be0a4;box-shadow:0 0 0 4px rgba(123,224,164,.25);animation:hkPl 1.6s infinite}@keyframes hkPl{50%{box-shadow:0 0 0 9px rgba(123,224,164,0)}}' +
        '#hk-land .chp{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 22px}#hk-land .chp button{border:1px solid rgba(231,200,115,.35);background:rgba(255,255,255,.06);color:#dfe8f8;border-radius:999px;padding:8px 16px;font:600 13px \"Segoe UI\",Inter,system-ui,-apple-system,Arial,sans-serif;cursor:pointer}#hk-land .chp button.on{background:#e7c873;color:#0b2a5b;border-color:#e7c873}' +
        '#hk-land .rtb{max-width:1240px;margin:36px auto 0;display:flex;align-items:center;gap:16px;padding:16px 24px;border:1px solid rgba(231,200,115,.35);border-radius:18px;background:rgba(255,255,255,.05);color:#dfe8f8;font-weight:700;letter-spacing:.08em}#hk-land .rtb .ln{flex:1;height:2px;position:relative;background:repeating-linear-gradient(90deg,#e7c873 0 8px,transparent 8px 16px)}#hk-land .rtb .ln:after{content:"\\2708";position:absolute;top:-13px;left:0;color:#e7c873;font-size:22px;animation:hkFl 6s linear infinite}@keyframes hkFl{to{left:calc(100% - 22px)}}#hk-land .rtb span{font-weight:500;letter-spacing:0;color:#dfe8f8;font-size:14px}#hk-land .rtb[hidden]{display:none}#hk-land .rtb .rts{flex:1 1 380px;display:flex;align-items:center;gap:14px}#hk-land .rtb.mu{flex-wrap:wrap;gap:14px 40px}#hk-land .rtb .rts b{font-size:18px;color:#f6e0a0}' +
        '#hk-dock{position:fixed;right:16px;top:50%;transform:translateY(-50%);z-index:30;display:flex;flex-direction:column;gap:10px}#hk-dock a{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:800 12px \"Segoe UI\",Inter,system-ui,-apple-system,Arial,sans-serif;text-decoration:none;box-shadow:0 8px 20px rgba(0,0,0,.4);cursor:pointer}' +
        '#hk-dock a[aria-label=WhatsApp]{background:#25D366;color:#fff;box-shadow:0 8px 20px rgba(37,211,102,.45)}' +
        '@media(prefers-reduced-motion:reduce){#hk-land .lvb i,#hk-land .rtb .ln:after{animation:none}}@media(max-width:900px){#hk-dock{top:auto;bottom:16px;transform:none;flex-direction:row;right:16px}}' +
        '@media(max-width:900px){#hk-land .gr{text-align:left}#hk-land .gh{padding:20px}#hk-land .gb{padding:0 16px 20px}#hk-ov2{justify-content:center;padding:78px 18px 24px}#hk-nav nav a:not(.reg){display:none}#hk-land section{padding:56px 22px}#hk-ov2 .rw{grid-template-columns:1fr}}';
    var st2 = document.createElement('style');
    st2.textContent = css2;
    document.head.appendChild(st2);

    var css3 = '' +
        '.hk-gf{}' +
        '#hk-lv .foot{display:none!important}' +
        '#hk-lv .hero{max-width:min(720px,56vw)}' +
        '#hk-lv .cap{color:#fff}#hk-lv .hero .ctas button{font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif}' +
        '#hk-lv h1{font-size:clamp(44px,5.3vw,82px);font-weight:500;line-height:.98;margin:18px 0 20px}' +
        '.gs{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-style:italic;font-weight:700;background:linear-gradient(100deg,#f6e0a0 0%,#e7c873 45%,#a8793a 100%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
        '#hk-nav .lg{gap:10px}#hk-nav .lt{display:block;line-height:1}#hk-nav .l1{display:block;font-size:26px;font-weight:700;color:#fff;letter-spacing:.06em}#hk-nav .l2{display:block;font-style:italic;font-weight:700;font-size:24px;margin-top:-2px;color:#e7c873}' +
        '#hk-nav nav{gap:22px}#hk-nav .ghb{padding:9px 18px;border:1.5px solid rgba(231,200,115,.7);border-radius:999px;color:#fff!important;font-weight:600!important}#hk-nav .ghb:hover{background:#e7c873;color:#0b2a5b!important}' +
        '#hk-land{background:#f4ecd8}' +
        '#hk-land:before{content:"";position:absolute;left:0;right:0;top:-109px;height:110px;pointer-events:none;background:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1440 110\' preserveAspectRatio=\'none\'><path d=\'M0 70C300 20 560 100 860 70S1260 10 1440 60V110H0z\' fill=\'%23fbf6ea\'/><path d=\'M0 70C300 20 560 100 860 70S1260 10 1440 60\' fill=\'none\' stroke=\'%23d9ac45\' stroke-width=\'3\'/></svg>") center/100% 100% no-repeat}' +
        '#hk-land section{backdrop-filter:none}' +
        '#hk-land section.cr{background:#f4ecd8}' +
        '#hk-land section.cr h2,#hk-land section.nv h2{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-weight:600!important;font-size:clamp(34px,4vw,50px);color:#0b2a5b;margin:0 0 8px}' +
        '#hk-land section.cr .sub{color:#3b4f78;margin-bottom:34px}' +
        '#hk-land section.cr .cap2{color:#a8793a}' +
        '#hk-land section.cr + section.cr{border-top:1px solid #e2c87f}' +
        '#hk-land section#hk-htl{background:#f4ecd8}#hk-land section#hk-svc{background:#f4ecd8;padding-top:30px}' +
        '#hk-land section.alt{background:#0b2a5b}' +
        '#hk-land section.alt#hk-ctc{background:linear-gradient(95deg,#071d44,#0b2a5b);border-top:3px solid #d2a948}' +
        '#hk-land .svs{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:28px 10px;justify-content:space-between}' +
        '#hk-land .sv{flex:1 1 170px;text-align:center}#hk-land .sv .sc{width:64px;height:64px;margin:0 auto 12px;border-radius:50%;background:#0b2a5b;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(11,42,91,.25)}#hk-land .sv b{display:block;font-size:15px;color:#0b2a5b}' +
        '#hk-land .hts{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:22px}' +
        '#hk-land .ht2{flex:1 1 440px;min-width:0;display:flex;gap:20px;align-items:center;padding:12px;border-radius:20px;background:#fff8e8;border:1.5px solid #e2c87f;box-shadow:0 16px 40px rgba(11,42,91,.1)}' +
        '#hk-land .ht2 .ph{flex:1 1 200px;height:170px;border-radius:14px;background-color:#0b2a5b;background-size:cover;background-position:center}' +
'#hk-land .btn[data-vip]{background:#25D366!important;color:#fff!important;box-shadow:0 10px 26px rgba(37,211,102,.35)!important}' +
        '#hk-land .pkc .bk{display:flex;align-items:center;justify-content:center;width:100%;height:44px;margin-top:14px;border-radius:999px;border:0;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:700 14px "Segoe UI",Inter,sans-serif;cursor:pointer}' +
        '#hk-land .wab,#hk-land a[href^="https://wa.me"].btn,#hk-lv .hero .ctas .b[data-wa]{background:#25D366!important;color:#fff!important;border:0!important;box-shadow:0 10px 26px rgba(37,211,102,.35)!important}#hk-land .wab svg{fill:#fff}' +
        '#hk-land a[aria-label=WhatsApp]{color:#25D366!important;border-color:#25D366!important}#hk-land .ci svg[fill="#e7c873"] path[d^="M12 2a10"]{fill:#25D366}' +
        '#hk-land .ht2{cursor:pointer;transition:transform .25s,box-shadow .25s}#hk-land .ht2:hover{transform:translateY(-4px);box-shadow:0 22px 48px rgba(11,42,91,.22)}#hk-land .ht2 .go{display:inline-block;margin-top:12px;font-size:13px;font-weight:700;color:#0b2a5b;border-bottom:2px solid #d2a948;padding-bottom:2px}' +
        '#hk-land .ht2 .tx{flex:1 1 170px;min-width:0;padding:6px 10px}#hk-land .ht2 h3{margin:0 0 6px;font-family:"Cormorant Garamond",Georgia,serif;font-size:28px;font-weight:600;color:#0b2a5b}#hk-land .ht2 p{margin:0;font-size:14px;color:#3b4f78}' +
        '#hk-land section.nv{background:linear-gradient(180deg,#0b2a5b,#071d44);border-top:3px solid #d2a948;border-bottom:3px solid #d2a948}#hk-land section.nv h2{color:#fff;text-align:center;margin-bottom:34px}' +
        '#hk-land .wys{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:30px 10px;align-items:center}' +
        '#hk-land .wy{flex:1 1 190px;text-align:center;color:#fff}#hk-land .wy svg{margin-bottom:8px}#hk-land .wy b{display:block;color:#e7c873;font-size:16px}#hk-land .wy span{font-size:13px;color:#dfe8f8}' +
        '#hk-land .wq{flex:1 1 240px;text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:700;font-size:32px;line-height:1.15;color:#e7c873}' +
        '#hk-land section.cr .card{background:#fff8e8;border:1px solid #e2c87f;box-shadow:0 12px 30px rgba(11,42,91,.08)}#hk-land section.cr .card h3{color:#0b2a5b}#hk-land section.cr .card p{color:#3b4f78}' +
        '#hk-land section.cr .stp .num{color:#a8793a}' +
        '#hk-land footer{background:#071d44}' +
        '@media(max-width:900px){#hk-lv .hero{max-width:none}#hk-lv h1{font-size:clamp(38px,11vw,56px)}#hk-land:before{height:60px;top:-59px}#hk-nav .l1{font-size:22px}#hk-nav .l2{font-size:20px}#hk-land .wq{font-size:26px}#hk-land .ht2 .ph{height:130px}}';
    var st3 = document.createElement('style');
    st3.textContent = css3;
    document.head.appendChild(st3);

    var css4 = '' +
        '#hk-land section#hk-svc{background:#f4ecd8;padding-top:56px}#hk-land section#hk-tiers{background:#f4ecd8;padding-top:34px}#hk-land section#hk-htl{background:#f4ecd8}#hk-land section#hk-how{background:#f4ecd8}#hk-land section#hk-rev{background:#f4ecd8}' +
        '#hk-land .tiers{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:22px}' +
        '#hk-land .tr{flex:1 1 290px;min-width:0;border-radius:22px;overflow:hidden;background:#fff8e8;border:1.5px solid #e2c87f;box-shadow:0 18px 44px rgba(11,42,91,.12)}#hk-land .tr.pop{border:2px solid #d2a948;box-shadow:0 24px 54px rgba(11,42,91,.2)}' +
        '#hk-land .tp{height:170px;position:relative;background-size:cover;background-color:#0b2a5b}#hk-land .tp em{position:absolute;left:50%;top:0;transform:translateX(-50%);padding:6px 24px;border-radius:0 0 12px 12px;background:#e7c873;color:#0b2a5b;font-size:13px;font-weight:700;font-style:normal;white-space:nowrap}' +
        '#hk-land .tp b{position:absolute;left:0;right:0;bottom:0;padding:10px 0;text-align:center;background:linear-gradient(90deg,transparent,#0b2a5b 12%,#0b2a5b 88%,transparent);color:#fff;font-family:"Cormorant Garamond",Georgia,serif;font-size:28px;font-weight:600}' +
        '#hk-land .tb{padding:22px 26px 26px}#hk-land .tb div{display:flex;gap:10px;align-items:center;margin-bottom:10px;font-size:15px;color:#0b2a5b}#hk-land .tb div i{color:#a8793a;font-style:normal;font-weight:700}#hk-land .tb .btn{display:flex;width:100%;margin-top:14px;height:48px}' +
        '#hk-land .rvs{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px}#hk-land .rv{flex:1 1 300px;min-width:0;display:flex;gap:16px;padding:18px;border-radius:16px;background:#fff8e8;border:1.5px solid #e2c87f;box-shadow:0 12px 30px rgba(11,42,91,.1)}' +
        '#hk-land .rv .av{flex:none;width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px}#hk-land .rv p{margin:0 0 8px;font-size:14px;line-height:1.55;color:#0b2a5b}#hk-land .rv b{font-size:13px;color:#0b2a5b}#hk-land .rv .stz{color:#a8793a;font-size:14px;letter-spacing:2px}' +
        '#hk-land footer.ft{display:block;padding:40px 7vw 22px;background:#071d44;color:#dfe8f8}#hk-land .fg{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;gap:30px 40px;align-items:flex-start}' +
        '#hk-land .fb{flex:1 1 220px;display:flex;align-items:center;gap:12px}#hk-land .fb img{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#fff}#hk-land .fb .lt{display:block;line-height:1}#hk-land .fb .l1{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-size:30px;font-weight:700;color:#fff;letter-spacing:.06em}#hk-land .fb .l2{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:700;font-size:28px;color:#e7c873;margin-top:-2px}' +
        '#hk-land .fc{flex:1 1 180px;font-size:14px;line-height:1.9}#hk-land .fc h4{margin:0 0 6px;color:#fff;font-size:15px;font-weight:700}#hk-land .fc a{display:block;color:#dfe8f8;cursor:pointer;text-decoration:none}#hk-land .fc a:hover{color:#e7c873}' +
        '#hk-land .so{display:flex;gap:10px}#hk-land .so a{width:38px;height:38px;border-radius:50%;border:1px solid rgba(231,200,115,.5);display:grid;place-items:center;color:#e7c873}' +
        '#hk-land .fq{flex:1 1 200px;text-align:right;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:700;font-size:28px;line-height:1.2;color:#e7c873}#hk-land .fl{max-width:1180px;margin:26px auto 0;border-top:1px solid rgba(231,200,115,.25);padding-top:14px;text-align:center;font-size:12px;color:#9fb3d6}' +
        '@media(max-width:1100px){#hk-nav .rga{display:none}}@media(max-width:900px){#hk-land .fq{text-align:left}#hk-land .tp{height:150px}#hk-land section#hk-svc{padding-top:44px}}';
    var st4 = document.createElement('style');
    st4.textContent = css4;
    document.head.appendChild(st4);

    var css5 = '' +
        '.tv{font-style:normal;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-size:.5em;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#e7c873;vertical-align:.12em;margin-left:4px}' +
        '#hk-land footer.ft{position:relative;overflow:hidden;padding:56px 7vw 22px;background:radial-gradient(90% 140% at 85% 0%,#16438c 0%,#0b2a5b 45%,#071d44 100%);border-top:3px solid #d2a948}' +
        '#hk-land footer.ft:after{content:"";position:absolute;left:0;right:0;bottom:0;height:120px;opacity:.07;pointer-events:none;background:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1200 150\' preserveAspectRatio=\'xMidYMax slice\'><path d=\'M0 150V110h50V60l14-26 14 26v50h40V90c0-38 28-58 62-58s62 20 62 58v20h40V70l16-34 16 34v40h40V80h30V40l10-16 10 16v40h40v-30c0-30 24-46 52-46s52 16 52 46v30h40V62l14-30 14 30v48h50V84c0-36 26-54 58-54s58 18 58 54v26h40V54l16-34 16 34v56h50v40z\' fill=\'%23e7c873\'/></svg>") center bottom/cover no-repeat}' +
        '#hk-land .fg,#hk-land .fl{position:relative;z-index:1}' +
        '#hk-land .fg{gap:34px 56px}' +
        '#hk-land .fc h4{position:relative;margin:0 0 14px;padding-bottom:10px;color:#fff;font-size:16px;font-weight:700;letter-spacing:.02em}#hk-land .fc h4:after{content:"";position:absolute;left:0;bottom:0;width:34px;height:2px;background:#e7c873}' +
        '#hk-land .fc{line-height:2;color:#dfe8f8}#hk-land .fc .ci{display:flex;align-items:center;gap:10px;line-height:1.5;margin-bottom:10px}' +
        '#hk-land .fc a{display:flex;align-items:center;gap:8px;line-height:2}#hk-land .fc a:before{content:"\\203A";color:#e7c873;font-weight:700}#hk-land .so a:before{content:none}' +
        '#hk-land .so{gap:12px}#hk-land .so a{width:42px;height:42px;transition:all .25s}#hk-land .so a:hover{background:#e7c873;color:#0b2a5b}' +
        '#hk-land .fq{display:flex;flex-direction:column;align-items:flex-end;font-size:34px;line-height:1.15}#hk-land .fq:before{content:"";width:60px;height:2px;margin-bottom:12px;background:linear-gradient(90deg,transparent,#e7c873)}' +
        '#hk-land .fb img{width:58px;height:58px;border:2px solid #e7c873}#hk-land .fb .l1{font-size:30px;white-space:nowrap}' +
        '#hk-nav .l1 .tv{font-size:.46em}' +
        '#hk-land section#hk-rev h2{margin-bottom:28px}' +
        '#hk-land .rv.emp{flex:1 1 100%;align-items:center}#hk-land .rv.emp p{font-size:15px;margin:0 0 10px}#hk-land .rvb{display:inline-flex;align-items:center;height:42px;padding:0 22px;border-radius:999px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:700;font-size:14px;text-decoration:none}' +
        '@media(max-width:900px){#hk-land .fq{align-items:flex-start;font-size:28px}#hk-nav .reg{white-space:nowrap;padding:10px 14px;font-size:13px}#hk-nav .l1{white-space:nowrap}#hk-nav .l1 .tv{letter-spacing:.12em;margin-left:3px}#hk-nav .lg{gap:8px}#hk-nav .lg img{width:40px;height:40px}}';
    var st5 = document.createElement('style');
    st5.textContent = css5;
    document.head.appendChild(st5);

    var css6 = '' +
        '#hk-land section.ctb{position:relative;overflow:hidden;padding:0;background:#071d44;border-top:3px solid #d2a948;border-bottom:3px solid #d2a948}' +
        '#hk-land section.ctb:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,29,68,.25) 0%,rgba(7,29,68,.92) 55%,#071d44 100%),url(' + root() + 'client/custom/res/login/hotel-madinah.jpg) left center/cover}' +
        '#hk-land .ci2{position:relative;z-index:1;max-width:1180px;margin:0 auto;padding:30px 7vw;display:flex;flex-wrap:wrap;gap:22px 34px;align-items:center;justify-content:space-between}' +
        '#hk-land .cl{flex:1 1 440px;min-width:0}#hk-land .cl h2{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600!important;font-size:clamp(28px,3.2vw,40px);color:#fff;text-align:left;margin:0 0 8px}#hk-land .cl p{margin:0 0 18px;color:#dfe8f8;font-size:15px}' +
        '#hk-land .cb{display:flex;gap:12px;flex-wrap:wrap}#hk-land .wab,#hk-land .cub{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 24px;border-radius:999px;font-weight:700;font-size:14px;text-decoration:none}#hk-land .wab{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b}#hk-land .cub{border:1.5px solid #e7c873;color:#fff;background:rgba(7,29,68,.5)}' +
        '#hk-land .enq{flex:0 1 420px;min-width:260px;background:#fff;border-radius:14px;padding:16px 18px 14px;box-shadow:0 24px 60px rgba(0,0,0,.4)}#hk-land .enq h3{margin:0 0 10px;text-align:center;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;font-size:18px;font-weight:700;color:#0b2a5b}' +
        '#hk-land .er{display:flex;gap:8px;margin-bottom:8px}#hk-land .er>*{flex:1 1 0;min-width:0;height:40px;box-sizing:border-box;border:1px solid #e2c87f;border-radius:8px;background:#f4ecd8;padding:0 12px;font:500 13px "Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;color:#0b2a5b}' +
        '#hk-land .er button{border:0;border-radius:999px;background:linear-gradient(135deg,#f6e0a0,#d2a948);font-weight:700;cursor:pointer}#hk-land .em{min-height:16px;font-size:12px;color:#a8793a;text-align:center}' +
        '#hk-land footer.ft{padding:42px 7vw 0;background:linear-gradient(180deg,#071d44,#061835);border-top:0}#hk-land footer.ft:after{content:none}' +
        '#hk-land .fg{align-items:center;gap:0}#hk-land .fb{flex:1.2 1 260px;gap:14px}' +
        '#hk-land .fc{flex:1 1 190px;padding:0 0 0 34px;margin-left:0;border-left:1px solid rgba(231,200,115,.25);line-height:1.9}#hk-land .fc h4:after{content:none}#hk-land .fc h4{padding:0;margin:0 0 10px}' +
        '#hk-land .fc a:before{content:"";width:0;height:0;border-left:6px solid #e7c873;border-top:4px solid transparent;border-bottom:4px solid transparent;margin-right:4px}#hk-land .so a:before{content:none}' +
        '#hk-land .so a{background:#fff;color:#0b2a5b;border:0;width:38px;height:38px}#hk-land .so a:hover{background:#e7c873}' +
        '#hk-land .fq{flex:1 1 200px;align-items:center;text-align:center;border-left:1px solid rgba(231,200,115,.25);font-size:30px;padding-left:20px}#hk-land .fq:before{content:none}#hk-land .fq:after{content:"";width:80px;height:2px;margin-top:10px;background:linear-gradient(90deg,transparent,#e7c873,transparent)}' +
        '#hk-land .pw{position:relative;height:100px;margin:22px -7vw 0}' +
        '#hk-land .pat{position:absolute;inset:0;opacity:.55;background:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'44\' height=\'44\' viewBox=\'0 0 44 44\'><path d=\'M22 3l4 11 11-4-4 11 11 4-11 4 4 11-11-4-4 11-4-11-11 4 4-11-11-4 11-4-4-11 11 4z\' fill=\'none\' stroke=\'%23c9992f\' stroke-width=\'1\'/><circle cx=\'22\' cy=\'22\' r=\'3\' fill=\'none\' stroke=\'%23c9992f\' stroke-width=\'1\'/></svg>") 0 0/44px 44px repeat;-webkit-mask:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1200 96\' preserveAspectRatio=\'none\'><path d=\'M0 40C300 10 700 60 1200 22V96H0z\'/></svg>") 0 0/100% 100% no-repeat;mask:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1200 96\' preserveAspectRatio=\'none\'><path d=\'M0 40C300 10 700 60 1200 22V96H0z\'/></svg>") 0 0/100% 100% no-repeat}' +
        '#hk-land .wl{position:absolute;inset:0;width:100%;height:100%}' +
        '#hk-land .fl{position:absolute;left:0;right:0;bottom:14px;max-width:none;margin:0;padding:0;border:0;text-align:center;font-size:12px;color:#dfe8f8;text-shadow:0 1px 6px #061835}' +
        '@media(min-width:901px){#hk-land .fg{flex-wrap:nowrap}#hk-land .fb{flex:1.25 1 0}#hk-land .fc{flex:1 1 0;padding-left:26px;margin-left:0}#hk-land .fq{flex:1 1 0;font-size:25px}#hk-land .fb .l1{font-size:26px}}' +
        '#hk-land .so a{display:inline-flex;align-items:center;justify-content:center;padding:0}#hk-land .so a svg{width:18px;height:18px}#hk-land .fb svg{flex:none}' +
        '@media(max-width:900px){#hk-land .fc,#hk-land .fq{border-left:0;padding-left:0;text-align:left;align-items:flex-start}#hk-land .fg{gap:24px}#hk-land .enq{flex:1 1 100%}#hk-land .er{flex-wrap:wrap}}';
    var st6 = document.createElement('style');
    st6.textContent = css6;
    document.head.appendChild(st6);
    if (!document.getElementById('hk-gfont')) { var gf = document.createElement('link'); gf.id = 'hk-gfont'; gf.rel = 'stylesheet'; gf.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,600;1,700&display=swap'; document.head.appendChild(gf); }

    var ICO = {
        plane: '<svg viewBox="0 0 24 24"><path d="M2 16l20-6-3-2-6 1-5-5H6l3 6-4 1-2-2H1z"/></svg>',
        bed: '<svg viewBox="0 0 24 24"><path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 00-3-3h-7v6"/><circle cx="7" cy="11" r="1.5"/></svg>',
        bus: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16M7 21v-4M17 21v-4"/></svg>',
        doc: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8"/></svg>',
        kaaba: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v10l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v10"/></svg>',
        users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 5a3.5 3.5 0 010 7M22 20c0-3-2-5-4-5.5"/></svg>'
    };

    function card(ic, h, p) { return '<div class="card"><div class="ic">' + ICO[ic] + '</div><h3>' + h + '</h3><p>' + p + '</p></div>'; }

    /* ---- Hotels pages (Makkah / Madinah): clickable cards, photo gallery, map ---- */
    /* Browser Back button: every page we open on top (hotels, gallery, booking steps) adds one history entry, Back closes just the top one */
    var HKH = {stack: [], skip: 0, bound: false};
    /* clean web addresses (/hotels/makkah, /book ...) + page title and description for each page */
    function hkSlug(x) { return String(x || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
    function hkRel() {
        var b = '/'; try { b = new URL(root()).pathname; } catch (e) { /* ignore */ }
        var p = location.pathname; if (p.indexOf(b) === 0) { p = p.slice(b.length); }
        return p.replace(/^\/+|\/+$/g, '');
    }
    function hkSeo() {
        if (!window.__hkT0) { window.__hkT0 = {t: document.title, d: ((document.querySelector('meta[name=description]') || {}).content || '')}; }
        var r = hkRel().split('/'), t = window.__hkT0.t, d = window.__hkT0.d;
        if (r[0] === 'hotels' && (r[1] === 'makkah' || r[1] === 'madinah')) {
            var cn = r[1] === 'makkah' ? 'Makkah' : 'Madinah', hn = '';
            if (r[2]) { HK_HOTELS.forEach(function (h) { if (hkSlug(h.n) === r[2]) { hn = h.n; } }); }
            t = (hn ? hn + ' - ' + cn + ' Hotel' : cn + ' Hotels near the Haram') + ' | Nebras Umrah';
            d = hn ? hn + ' in ' + cn + ': photos, distance to the Haram and map location. Book your Umrah package with Nebras.' : 'Umrah hotels in ' + cn + ' with photos, walking distance and map location. Book your Umrah package with Nebras.';
        } else if (r[0] === 'book' || r[0] === 'umrah-packages') {
            t = 'Book Umrah Packages Online | Nebras Umrah';
            d = 'Choose your Umrah package by sector and date, add traveller passport details and book online with Nebras.';
        } else if (r[0] === 'agent-login') {
            t = 'Agent Login | Nebras Umrah'; d = 'Sign in to the Nebras travel agent desk.';
        }
        document.title = t;
        var m = document.querySelector('meta[name=description]');
        if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
        m.content = d;
        [['og:title', t], ['og:description', d]].forEach(function (x) {
            var o = document.querySelector('meta[property="' + x[0] + '"]');
            if (!o) { o = document.createElement('meta'); o.setAttribute('property', x[0]); document.head.appendChild(o); }
            o.content = x[1];
        });
    }
    function hkPush(grp, undo, url) {
        if (HKH.skip > 0) { setTimeout(function () { hkPush(grp, undo, url); }, 30); return; }
        HKH.stack.push({g: grp, u: undo});
        try { history.pushState({hk: HKH.stack.length}, '', url || location.href); } catch (e) { /* ignore */ }
        hkSeo();
        if (!HKH.bound) {
            HKH.bound = true;
            window.addEventListener('popstate', function () {
                if (HKH.skip > 0) { HKH.skip--; setTimeout(hkSeo, 0); return; }
                var t = HKH.stack.pop();
                if (t) { t.u(); }
                setTimeout(hkSeo, 0);
            });
        }
    }
    function hkDrop(grp) {
        var n = 0;
        for (var i = HKH.stack.length - 1; i >= 0; i--) { if (HKH.stack[i].g === grp) { HKH.stack.splice(i, 1); n++; } }
        if (n > 0) { HKH.skip++; try { history.go(-n); } catch (e) { HKH.skip--; } }
    }

    /* keep the visitor's place on the page: remember it when a hotels / booking page opens, put it back on close */
    function hkSave() { var h = document.documentElement; if (!h.classList.contains('hk-hlock')) { window.__hkY = window.pageYOffset || h.scrollTop || 0; } }
    function hkUnlock() {
        var h = document.documentElement, y = window.__hkY || 0, back = function () { window.scrollTo({top: y, left: 0, behavior: 'instant'}); };
        h.classList.remove('hk-hlock'); back(); setTimeout(back, 30); setTimeout(back, 150);
    }

    var HK_HOTELS = [
        {c: 'MAK', n: 'Land Premium', vf: 'land-premium', vn: 1, a: 'Makkah', t: '', m: 1100, w: 14, d: 'https://www.google.com/maps/search/?api=1&query=Land+Premium+Hotel+Makkah', f: 'land-premium', from: 1, to: 11},
        {c: 'MAK', n: 'White Lion', vf: 'white-lion', vn: 3, a: 'Hijra Road', t: 'After Land Premium Hotel', m: 1200, w: 15, d: 'https://maps.app.goo.gl/QzjufufVXvM48xzj6', f: 'white-lion', from: 1, to: 9},
        {c: 'MAK', n: 'Masarat Golden', vf: 'masarat-golden', vn: 2, a: 'Ibrahim Khalil Road', t: 'Inside Kubri (Bridge)', m: 600, w: 8, d: 'https://maps.app.goo.gl/k7fwMuCfxFuv3LLk7', f: 'masarat-golden', from: 1, to: 8},
        {c: 'MAK', n: 'Masarat Khalil', vf: 'masarat-khalil', vn: 1, a: 'Ibrahim Khalil Road', t: 'Inside Kubri (Bridge)', m: 750, w: 10, d: 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9', f: 'masarat-khalil', from: 1, to: 8},
        {c: 'MAK', n: 'Nada Al Hijra', vf: 'nada-al-hijra', vn: 1, a: 'Ibrahim Khalil Road', t: 'Inside Kubri (Bridge)', m: 750, w: 10, d: 'https://maps.app.goo.gl/xp3FgELbJTNcLGGN6', f: 'masarat-khalil', from: 9, to: 13},
        {c: 'MAK', n: 'Wedam Six', vf: 'wedam-six', vn: 1, a: 'Ibrahim Khalil Road', t: '', sh: 1, d: 'https://maps.app.goo.gl/QYPhh7stvPWbAFXB7', f: 'wedam-six', from: 1, to: 9},
        {c: 'MED', n: 'Hamouda Al Masi', vf: 'hamouda-al-masi', vn: 1, a: 'Masjid Bilal Side', t: '', m: 650, w: 8, d: 'https://maps.app.goo.gl/gTV4vaLfPzwzZnWD9', f: 'hamouda-al-masi', from: 1, to: 9},
        {c: 'MED', n: 'Hamouda Nebras 1 & 2', vf: 'hamouda-nebras-12', vn: 1, a: 'Masjid Bilal Side', t: '', m: 450, w: 6, d: 'https://maps.app.goo.gl/Y6vf9WqiVPbu1kG57', f: 'hamouda-nebras-12', from: 1, to: 9},
        {c: 'MED', n: 'Qadat Al Diyafah', vf: 'qadat-al-diyafah', vn: 4, a: 'Qadat Al Diyafah', t: '', sh: 1, d: 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7', f: 'qadat-al-diyafah', from: 1, to: 7}
    ];
    var HK_CITY = {
        MAK: {name: 'Makkah', sub: 'Stay close to Masjid Al Haram', to: 'Masjid Al Haram'},
        MED: {name: 'Madinah', sub: 'Stay close to Al-Masjid an-Nabawi', to: 'Masjid an-Nabawi'}
    };

    /* match a package's hotel text ("A / B OR SIMILAR") to the hotels that have photos and a map */
    function hkHotelKey(x) { return String(x || '').toUpperCase().replace(/&/g, 'AND').replace(/[^A-Z0-9]/g, ''); }
    function hkFind(part) {
        var k = hkHotelKey(part);
        if (/^HAMOUDANEBRAS(12|1AND2)/.test(k)) { k = 'HAMOUDANEBRAS1AND2'; }
        if (k === 'QADATALDYAFAH') { k = 'QADATALDIYAFAH'; }
        if (k === 'NADAHIJRA') { k = 'NADAALHIJRA'; }
        for (var i = 0; i < HK_HOTELS.length; i++) { if (hkHotelKey(HK_HOTELS[i].n) === k) { return i; } }
        return -1;
    }
    function hkParts(text) {
        var t = String(text || '').trim(), sim = /\bSIMILAR\b/i.test(t);
        t = t.replace(/\s*\bOR\s+SIMILAR\b/ig, '').replace(/\s*\/?\s*\bSIMILAR\b/ig, '');
        return {sim: sim, parts: t.split('/').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return {t: x, i: hkFind(x)}; })};
    }

    /* a return route LHE-JED-LHE is shown as the place they land: LHE to JED */
    function hkRt(a) {
        var r = a.map(function (x) { return String(x).trim().toUpperCase(); }).filter(Boolean), j = r.indexOf('JED');
        return (j > 0 && r.length > 2 && r[0] === r[r.length - 1]) ? r.slice(0, j + 1) : r;
    }
    /* one card per departure: packages with the same route, date, airline and nights become hotel options of one card */
    function hkGroups(list) {
        var map = {}, out = [];
        list.forEach(function (p) {
            var r = hkRt(String(p.route || '').split(/\s*[-\u2013>]+\s*/)).map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
            p._r = r; p._f = r.join('-'); p._m = String(p.date || '').slice(0, 7);
            var k = Object.keys(p.pr || {}); p._p = k.length ? Math.min.apply(null, k.map(function (x) { return p.pr[x]; })) : 0;
            var key = [p._f, p.date, p.airline || '', p.mn || 0, p.dn || 0].join('|');
            if (!map[key]) { map[key] = {key: key, p0: p, items: []}; out.push(map[key]); }
            map[key].items.push(p);
        });
        out.forEach(function (g) { g.items.sort(function (a, b) { return (a._p - b._p) || String(a.makkah).localeCompare(String(b.makkah)); }); g.p0 = g.items[0]; g.min = g.items[0]._p; });
        out.sort(function (a, b) { return String(a.p0.date).localeCompare(String(b.p0.date)) || (a.min - b.min); });
        return out;
    }
    function hkComp(p, room, who) {
        var f0 = +p.tk || 0, v0 = +p.vz || 0;
        if (who === 'i') { return {v: 0, s: 0, f: p.inf > 0 ? p.inf : 0}; }
        var ct = who === 'c' ? (p.cp || {})[room] : 0, v, f, t;
        if (ct > 0) { t = ct; v = +p.cvz || 0; f = +p.ctk || 0; } else { t = (p.pr || {})[room] || 0; v = v0; f = f0; }
        if (v > t) { v = t; }
        if (f > t - v) { f = t - v; }
        return {v: v, s: Math.max(0, t - v - f), f: f};
    }
    function hkBuilder(p) { return (+p.vz > 0 || +p.tk > 0); }
    function hkFromOf(g) {
        var mv = 0, ms = 0, mf = 0, mt = 0;
        g.items.forEach(function (q) {
            Object.keys(q.pr || {}).forEach(function (r) {
                var c = hkComp(q, r, 'a');
                if (!mv || c.v < mv) { mv = c.v; } if (!ms || c.s < ms) { ms = c.s; } if (!mf || c.f < mf) { mf = c.f; } if (!mt || q.pr[r] < mt) { mt = q.pr[r]; }
            });
        });
        return {v: mv, s: ms, f: mf, t: mt};
    }
    (function () {
        var st = document.createElement('style');
        st.textContent = '.hkfb{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0 8px}.hkfb div{background:rgba(255,255,255,.1);border:1px solid rgba(231,200,115,.35);border-radius:10px;padding:7px 4px;text-align:center}.hkfb small{display:block;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:#e7c873;font-weight:700}.hkfb b{display:block;font-size:14px;color:#fff;margin-top:2px}.hkfb i{display:block;font-style:normal;font-size:9.5px;color:#9fb3d6}.hkfl{font-size:11.5px;color:#9fb3d6;margin:0 0 10px;text-align:center}.hkfl b{color:#e7c873}' +
            '#hk-bov .hkfb div{background:#fff;border-color:#efe3c3}#hk-bov .hkfb small{color:#a8793a}#hk-bov .hkfb b{color:#0b2a5b}#hk-bov .hkfb i{color:#6b7b99}#hk-bov .hkfl{color:#6b7b99}#hk-bov .hkfl b{color:#a8793a}' +
            '#hk-bov .opt{display:flex;align-items:center;gap:12px;background:#fff;border:2px solid #efe3c3;border-radius:12px;padding:11px 13px;margin-bottom:8px;cursor:pointer;color:#3b4f78}#hk-bov .opt.on{border-color:#d2a948;background:#fff8e8}#hk-bov .opt .cb{width:22px;height:22px;border:2px solid #d2a948;border-radius:6px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#0b2a5b;flex:none}#hk-bov .opt.on .cb{background:#e7c873}#hk-bov .opt .t{flex:1}#hk-bov .opt .t b{display:block;color:#0b2a5b;font-size:14px}#hk-bov .opt .t small{color:#6b7b99;font-size:11.5px}#hk-bov .opt .p{font-weight:800;color:#0b2a5b;font-size:15px;white-space:nowrap}';
        document.head.appendChild(st);
        var s2 = document.createElement('style');
        s2.textContent = '#hk-land .pkc .bk.cu{margin-top:8px;background:transparent;border:1px solid #e7c873;color:#e7c873;height:40px}#hk-land .pkc .bk.cu:hover{background:rgba(231,200,115,.15)}' +
            '#hk-bov .cuban{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#fff8e8;border:1px solid #e2c87f;border-radius:14px;padding:10px 16px;margin:0 0 10px;color:#0b2a5b;font-weight:700}#hk-bov .cuban .gb{width:auto;padding:0 20px;height:40px;white-space:nowrap}' +
            '#hk-bov .cust{display:flex;gap:14px;background:#fff8e8;border:1.5px solid #e2c87f;border-radius:14px;padding:16px 18px;margin-bottom:14px}#hk-bov .cust .no{flex:none;width:38px;height:38px;border-radius:50%;background:#0b2a5b;color:#f3d98b;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center}#hk-bov .cust.ok .no{background:#17703a;color:#fff}#hk-bov .cust .in{flex:1;min-width:0}#hk-bov .cust h3{margin:0 0 2px;font-size:17px;color:#0b2a5b}#hk-bov .cust .sb{font-size:12px;color:#6b7a99;margin-bottom:10px}' +
            '#hk-bov .cpick{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#fbf4e4;border:1.5px solid #d9b25f;border-radius:12px;padding:10px 14px}#hk-bov .cpick .cut,#hk-bov .cpick .cut0{width:92px;height:64px;border-radius:8px;flex:none;background-size:cover;background-position:center}#hk-bov .cpick .t{flex:1;min-width:160px;font-size:13px;color:#0b2a5b}#hk-bov .cpick .t b{display:block;font-size:15px}#hk-bov .cpick .p{text-align:right;font-weight:800;color:#b8892f;font-size:16px}#hk-bov .cpick .p small{display:block;color:#6b7a99;font-weight:400;font-size:11px}#hk-bov .cpick .chg{background:#fff;border:1.5px solid #0b2a5b;color:#0b2a5b;border-radius:8px;padding:8px 14px;font-weight:800;font-size:12px;cursor:pointer}' +
            '#hk-bov .cupg{display:flex;align-items:center;gap:12px;margin:0 0 14px;font-size:13px;color:#0b2a5b}#hk-bov .cupg i{flex:1;max-width:320px;height:8px;border-radius:9px;background:#e9dfc2;overflow:hidden;display:block}#hk-bov .cupg u{display:block;height:100%;background:#d9a02f;text-decoration:none}' +
            '#hk-bov .cug{display:grid;gap:8px}#hk-bov .cg{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#fff;border:2px solid #efe3c3;border-radius:12px;padding:11px 13px;cursor:pointer;color:#3b4f78}#hk-bov .cg.on{border-color:#d2a948;background:#fff8e8}#hk-bov .cg .d{flex:0 0 108px;font-weight:800;color:#0b2a5b}#hk-bov .cg .m{flex:1;min-width:220px;font-size:12.5px;line-height:1.55}#hk-bov .cg .m b{color:#0b2a5b}#hk-bov .cg .s{font-size:12px;color:#a8793a;font-weight:700;white-space:nowrap}' +
            '#hk-bov .chc{display:flex;gap:12px;align-items:center;background:#fff;border:2px solid #efe3c3;border-radius:12px;padding:8px 12px 8px 8px;margin-bottom:8px;cursor:pointer;color:#3b4f78}#hk-bov .chc.on{border-color:#d2a948;background:#fff8e8}#hk-bov .chc .m{flex:1}#hk-bov .chc .m b{display:block;color:#0b2a5b;font-size:14px}#hk-bov .chc .m small{color:#6b7b99;font-size:11.5px}#hk-bov .chc .p{font-weight:800;color:#0b2a5b;font-size:14px;text-align:right}#hk-bov .chc .p small{display:block;font-size:10px;color:#a8793a;letter-spacing:.1em;text-transform:uppercase}' +
            '#hk-bov .sm .ln{gap:14px;align-items:flex-start}#hk-bov .sm .ln span{min-width:0;overflow-wrap:anywhere}#hk-bov .sm .ln span:first-child{flex:0 0 auto;white-space:nowrap}#hk-bov .sm .ln>span:last-child{text-align:right;flex:1;white-space:normal!important;overflow-wrap:anywhere}#hk-bov .chc .m b{overflow-wrap:anywhere}' +
            '#hk-bov .cut,#hk-bov .cut0{flex:0 0 72px;height:54px;border-radius:8px;background:#e9dfc6 center/cover no-repeat}' +
            '#hk-bov .cnr .st{display:flex;align-items:center;gap:10px;margin:0}#hk-bov .cnr .st button{width:32px;height:32px;border-radius:50%;border:1.5px solid #d2a948;background:#fff;color:#0b2a5b;font-size:18px;line-height:1;cursor:pointer;padding:0}#hk-bov .cnr .st b{min-width:70px;text-align:center;font-size:15px}#hk-bov .cd .nt{font-size:12px}' +
            '#hk-bov .cnr{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #efe3c3;color:#0b2a5b}' +
            '#hk-bov .bkp{background:#f6efdd;color:#0b2a5b;border-radius:14px;padding:14px 16px 22px;max-width:1240px;margin:0 auto 30px}#hk-bov .bkp h2,#hk-bov .bkp h3,#hk-bov .bkp h4{color:#0b2a5b;font-family:inherit}' +
            '#hk-bov .bkc{background:#fff;border:1px solid #e6d9b3;border-radius:12px;padding:16px;margin-bottom:14px;color:#3b4f78}#hk-bov .bkc h3{margin:0 0 10px;font-size:18px}#hk-bov .bkc h4{margin:0 0 8px;font-size:15px}#hk-bov .bksub{margin:-4px 0 10px;font-size:13px;color:#6b7b99}' +
            
                '#hk-bov .nn{display:flex!important;align-items:center;gap:7px;float:none!important;width:100%;justify-content:flex-end;margin:0 0 6px;font-size:13px}/* HKP37 */#hk-bov .nn em{font:700 10px Arial,sans-serif;letter-spacing:.07em;font-style:normal;opacity:.85}#hk-bov .nn strong{font:800 18px Arial,sans-serif;min-width:20px;text-align:center}#hk-bov .nn u{text-decoration:none!important;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#e7c873!important;color:#0b2a5b!important;border:1px solid #c9a227;font:800 20px/1 Arial,sans-serif;cursor:pointer;user-select:none;box-shadow:0 1px 3px rgba(0,0,0,.25)}#hk-bov .nn u:hover{background:#f3d98b!important}#hk-bov .nn u:active{transform:scale(.92)}/* HKP36 */#hk-bov .bkt button{flex:1 1 0!important;min-width:max-content!important;justify-content:center!important}#hk-bov .bkt button small{display:inline-block!important;min-width:50px;text-align:center}#hk-bov .bkt .tot{flex:none!important;min-width:210px;text-align:center;margin-left:0!important}/* HKP39 */#hk-bov .bkhm a.mp{display:inline-block!important;align-self:flex-start!important;width:auto!important;max-width:max-content}/* HKP40: only the words View on map are the link, not the whole row */#hk-bov .trm{display:flex;align-items:center;gap:12px;border:2px solid #efe3c3;border-radius:12px;padding:11px 14px;margin-bottom:9px;background:#fff;cursor:pointer}#hk-bov .trm.on{border-color:#0b2a5b;background:#f7f9ff}#hk-bov .trm .rd{width:20px;height:20px;border-radius:50%;border:2px solid #c9a227;flex:none}#hk-bov .trm.on .rd{background:#0b2a5b;box-shadow:inset 0 0 0 4px #fff}#hk-bov .trm b{font-size:14px}#hk-bov .trm small{display:block;color:#6b7b99;font-size:12px;margin-top:2px;font-weight:400}#hk-bov .trm .pp{margin-left:auto;text-align:right;font-weight:800;white-space:nowrap}#hk-bov .hd2{font-size:11px;letter-spacing:.07em;color:#7a5a12;font-weight:800;margin:12px 0 8px}#hk-bov .opt.dis{opacity:.6;cursor:default}/* HKP41 */#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;background:#0b2a5b;border-radius:14px 14px 0 0;padding:10px 12px}#hk-bov .bkt button{display:flex;align-items:center;gap:7px;border:1.5px solid transparent;background:none;color:#fff;border-radius:30px;padding:8px 16px;font:700 14px "Segoe UI",sans-serif;cursor:pointer}#hk-bov .bkt button.on{border-color:#e7c873;background:rgba(255,255,255,.12);color:#e7c873}#hk-bov .bkt button small{font-size:9.5px;background:#e7c873;color:#0b2a5b;border-radius:9px;padding:1px 6px;font-weight:800}#hk-bov .bkt button.ok small{background:#2fa35b;color:#fff}#hk-bov .bkt .tot{margin-left:auto;font:700 12.5px "Segoe UI",sans-serif;color:#e7c873;border:1px solid rgba(231,200,115,.55);border-radius:20px;padding:6px 14px}' +
                '#hk-bov .bkim{display:flex;gap:16px;align-items:center;background:#0b2a5b;border-radius:0 0 14px 14px;padding:6px 18px 16px;margin:-10px 0 14px;color:#fff}#hk-bov .bkim .t{flex:1}#hk-bov .bkim .t b{display:block;font:700 24px/1.15 "Cormorant Garamond",Georgia,serif;color:#fff}#hk-bov .bkim .t span{display:block;font-size:13.5px;color:#d7e0f2;margin-top:4px}#hk-bov .bkim .t em{display:inline-block;font-style:normal;background:rgba(231,200,115,.18);border:1px solid #e7c873;border-radius:20px;padding:3px 10px;font:700 11px "Segoe UI",sans-serif;color:#e7c873;margin:8px 6px 0 0}#hk-bov .bkim i{flex:none;width:132px;height:88px;border-radius:16px 38px 16px 38px;background:#14408a center/cover;border:2px solid rgba(231,200,115,.55)}#hk-bov .bkim i+i{border-radius:38px 16px 38px 16px;margin-top:0}#hk-bov .bkim{align-items:center}#hk-bov .bkmain>.bkc{align-self:stretch;margin-bottom:0}/* HKP35 */' +
                '@media(max-width:700px){#hk-bov .bkim i{display:none}#hk-bov .bkt button{padding:7px 11px;font-size:13px}#hk-bov .bkt .tot{margin-left:0}}' +
                '#hk-bov .bs2{display:flex;gap:14px;align-items:flex-start}#hk-bov .bs2 .sd{width:300px;flex:none;position:sticky;top:78px}#hk-bov .bs2 .mn{flex:1;min-width:0}#hk-bov .bs2 .mn h3{margin:0 0 8px}' +
                '#hk-bov .bsln{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;background:#fff;border:1px solid #e6d9b3;border-radius:10px;padding:9px 14px;margin:0 0 10px;font-size:13px;color:#3b4f78}#hk-bov .bsln a{font-weight:700;color:#a8793a;cursor:pointer;text-decoration:none;font-size:12px;text-transform:uppercase}#hk-bov .bsln a.r{margin-left:auto}' +
                '#hk-bov .bss{background:#fff;border:2px solid #e6d9b3;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:12px;color:#51648a;cursor:pointer}#hk-bov .bss.on{border-color:#0b2a5b;background:#0b2a5b;color:#d7e0f2}#hk-bov .bss b{display:block;font-size:17px;color:#0b2a5b;margin:2px 0}#hk-bov .bss.on b{color:#e7c873}#hk-bov .bss .nn{float:right;font-weight:700}#hk-bov .bss .pk{display:flex;gap:8px;align-items:center;margin-top:6px;font-size:12px;clear:both}#hk-bov .bss .pk i{width:36px;height:36px;border-radius:7px;background:#14408a center/cover;flex:none}#hk-bov .bss.on .pk span{color:#fff}#hk-bov .bs2 .fxl{font-size:12px;color:#51648a;padding:2px 4px 8px}' +
                '#hk-bov .bs2 .swp{display:block;text-align:center;font:700 12px "Segoe UI",sans-serif;color:#a8793a;cursor:pointer;padding:8px;text-transform:uppercase}#hk-bov .bs2 .add{display:block;width:100%;border:2px dashed #d2a948;background:none;border-radius:12px;padding:10px;font:700 12px "Segoe UI",sans-serif;color:#a8793a;cursor:pointer;margin-bottom:6px;text-transform:uppercase}#hk-bov .bkhp .ofb{align-self:flex-end}@media(max-width:900px){#hk-bov .bs2{flex-direction:column}#hk-bov .bs2 .sd{width:100%;position:static}}' +
                '#hk-bov .bkst{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px;font-size:13px}#hk-bov .bkst span{background:#fff;border:1px solid #e6d9b3;border-radius:20px;padding:6px 14px;color:#0b2a5b}#hk-bov .bkst span.on{background:#0b2a5b;color:#e7c873;border-color:#0b2a5b}' +
            '#hk-bov .bkmain{display:flex;gap:22px;align-items:flex-start}#hk-bov .bkl{flex:1;min-width:0}#hk-bov .bkr{width:340px;flex:none;position:sticky;top:76px}#hk-bov .bkr .sm{margin:0}' +
            '#hk-bov .bkrm{display:flex;gap:10px}#hk-bov .bkrm button{flex:1;border:2px solid #efe3c3;background:#fff;border-radius:10px;padding:12px 8px;text-align:center;font:inherit;font-size:14px;color:#0b2a5b;cursor:pointer}#hk-bov .bkrm button b{display:block;font-size:16px;margin-top:2px}#hk-bov .bkrm button.on{border-color:#0b2a5b;background:#eef3fc}' +
            '#hk-bov .bkh{display:flex;gap:14px;border:2px solid #efe3c3;border-radius:12px;margin-bottom:10px;overflow:hidden;cursor:pointer;background:#fff}#hk-bov .bkh.on{border-color:#0b2a5b}#hk-bov .bkh .bkph{width:170px;min-height:110px;flex:none;border-radius:0}' +
            '#hk-bov .bkhm{flex:1;min-width:0;padding:10px 0;font-size:13px;color:#4a5f88;display:flex;flex-direction:column;gap:3px}#hk-bov .bkhm b{font-size:16px;color:#0b2a5b}#hk-bov .bkhm a.mp{width:auto;height:auto;border:0;background:none;color:#0b2a5b;text-decoration:underline;font-size:12.5px;display:inline;border-radius:0}' +
            '#hk-bov .bkhp{padding:12px;text-align:right;min-width:150px;font-size:12px;color:#6b7b99;display:flex;flex-direction:column;justify-content:center}#hk-bov .bkhp big{font-size:19px;font-weight:700;color:#0b2a5b}#hk-bov .bkhp em{font-style:normal;color:#1f7a3a;font-weight:700;font-size:12px}' +
            '#hk-bov .bkph{background:#14408a center/cover no-repeat;color:#e7c873;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;padding:8px}' +
            '#hk-bov .bks{display:flex;flex-wrap:wrap;gap:0;background:#fff;border:2px solid #d2a948;border-radius:12px;margin:0 0 16px;box-shadow:0 6px 18px rgba(0,0,0,.1)}#hk-bov .bks1{flex:1 1 170px;padding:10px 14px;border-right:1px solid #efe3c3}#hk-bov .bks1 label{display:block;font-size:12px;color:#6b7b99}#hk-bov .bks1 select{width:100%;border:0;background:none;font:inherit;font-size:15px;font-weight:700;color:#0b2a5b;padding:3px 0;outline:0}' +
            '#hk-bov .bkl2{width:250px;flex:none}#hk-bov .bkres{flex:1;min-width:0}#hk-bov .bkres h2{margin:0 0 10px;font-size:19px}#hk-bov .bkck{display:flex;gap:8px;align-items:center;padding:4px 0;font-size:14px;color:#0b2a5b;cursor:pointer}#hk-bov .bkck span{text-transform:none;letter-spacing:0;font-weight:400;font-size:14px}#hk-bov .bkck input{width:auto;margin:0}#hk-bov .bkbd{font-size:13px;margin-top:6px}' +
            '#hk-bov .bkrow{display:flex;background:#fff;border:1px solid #e6d9b3;border-radius:12px;margin-bottom:14px;overflow:hidden;color:#3b4f78}#hk-bov .bkrow>.bkph{width:210px;flex:none}#hk-bov .bkmid{flex:1;min-width:0;padding:14px 18px;font-size:14px}#hk-bov .bkmid h3{margin:0 0 6px;font-size:18px}' +
            '#hk-bov .bktg span{display:inline-block;background:#fff4d6;border:1px solid #e2c87f;border-radius:6px;padding:2px 8px;font-size:12px;margin:0 6px 4px 0;color:#0b2a5b}#hk-bov .bkfl{display:flex;flex-wrap:wrap;gap:8px 30px;margin:6px 0;font-size:13px}#hk-bov .bkfl b{display:block;font-size:15px;color:#0b2a5b}#hk-bov .bkht b{color:#0b2a5b}#hk-bov .bkred{color:#b3261e;font-size:12.5px;font-weight:600;margin-top:4px}' +
            '#hk-bov .bkpr{width:210px;flex:none;border-left:1px dashed #d9c98e;padding:14px;text-align:right;display:flex;flex-direction:column;justify-content:space-between;gap:10px;font-size:12px;color:#6b7b99}#hk-bov .bkpr big{display:block;font-size:23px;font-weight:700;color:#0b2a5b}' +
            '#hk-bov .bkbtn{display:block;border:0;border-radius:9px;background:linear-gradient(180deg,#e7c873,#c99a2e);color:#0b2a5b;font:inherit;font-weight:700;font-size:14px;padding:11px 12px;cursor:pointer;text-align:center}#hk-bov .bkmore{margin:0 auto 20px}#hk-bov .bkown{background:#fff8e8;border:2px dashed #d2a948}' +
            '#hk-bov .bkp .ln{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding:7px 0;border-bottom:1px solid #f0e6c8;font-size:14px;color:#3b4f78}#hk-bov .bkp .ln span:last-child{white-space:nowrap;font-weight:600;color:#0b2a5b}#hk-bov .bkp .ln small{color:#6b7b99;font-size:12px;font-weight:400}#hk-bov .bkp .tt{display:flex;justify-content:space-between;border-top:2px solid #0b2a5b;margin-top:8px;padding-top:10px;font-size:20px;color:#0b2a5b}#hk-bov .bkp .sp2{display:inline-flex;gap:8px;margin-left:8px}#hk-bov .bkp .sp2 button{width:auto;flex:none;border:2px solid #efe3c3;background:#fff;border-radius:10px;padding:7px 16px;font:inherit;font-size:14px;color:#0b2a5b;cursor:pointer}#hk-bov .bkp .sp2 button.on{border-color:#0b2a5b;background:#eef3fc}' +
            '#hk-bov .tl{display:flex;align-items:stretch;margin:0 0 12px;background:#fff;border:1px solid #e6d9b3;border-radius:14px;overflow:hidden}#hk-bov .tl .st{flex:1;padding:12px 16px;border-right:1px solid #efe3c3;cursor:pointer;color:#0b2a5b}#hk-bov .tl .st small{display:block;color:#6b7b99;font-size:12px}#hk-bov .tl .st b{font-size:16px}#hk-bov .tl .st.on{background:#0b2a5b;color:#fff}#hk-bov .tl .st.on small{color:#cfd9ee}#hk-bov .tl .st.fx{flex:0 0 130px;background:#fbf6ea;cursor:default}#hk-bov .tl .st.on b{color:#e7c873}' +
            '#hk-bov .tl .nn{display:flex;gap:8px;align-items:center;margin-top:4px;font-size:13px}#hk-bov .tl .nn u{text-decoration:none;border:1.5px solid #d2a948;border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#0b2a5b}#hk-bov .tl .add{flex:0 0 130px;border:0;background:#fff8e8;font:inherit;font-weight:700;color:#0b2a5b;cursor:pointer;padding:6px}' +
            '#hk-bov .bsplit{display:flex;gap:16px}#hk-bov .bslst{flex:1.1;min-width:0}#hk-bov .bsmap{flex:1;position:sticky;top:76px;align-self:flex-start}#hk-bov .bsmap .cmap{height:380px;margin:0}' +
            '#hk-bov .bsbill{display:flex;justify-content:space-between;align-items:center;gap:14px;background:#0b2a5b;color:#fff;border-radius:14px;padding:14px 22px;margin-top:6px}#hk-bov .bsbill big{font-size:24px;color:#e7c873;font-weight:700}' +
            '#hk-bov .bsdays{display:flex;gap:6px;margin:0 0 12px;overflow-x:auto}#hk-bov .bsd{flex:1;min-width:92px;text-align:center;border:1.5px solid #e6d9b3;border-radius:10px;padding:8px 2px;background:#fff;font-size:12px;color:#3b4f78;cursor:pointer}#hk-bov .bsd b{display:block;font-size:14px;color:#0b2a5b;margin-top:3px}#hk-bov .bsd.on{border-color:#0b2a5b;background:#eef3fc}#hk-bov .bsd.off{opacity:.55;cursor:default}' +
            '#hk-bov .bsfl{display:flex;gap:18px;align-items:center;background:#fff;border:1px solid #e6d9b3;border-radius:12px;padding:14px 18px;margin-bottom:10px;color:#3b4f78}#hk-bov .bsfl .d{width:110px;font-weight:700;color:#0b2a5b}#hk-bov .bsfl .m{flex:1;font-size:14px}#hk-bov .bsfl .m b{font-size:16px;color:#0b2a5b}#hk-bov .bsfl .p{text-align:right;min-width:190px;font-size:12px;color:#6b7b99}#hk-bov .bsfl .p big{display:block;font-size:22px;font-weight:700;color:#0b2a5b}#hk-bov .bsfl .bkbtn{margin-top:8px}' +
            '#hk-bov .bsq{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}#hk-bov .bsck{display:block;font-size:12px;color:#6b7b99;margin-top:2px;text-transform:none;letter-spacing:0;font-weight:400}#hk-bov .bsck input{width:auto;margin:0 4px 0 0}#hk-bov .bks1 input[type=date]{width:100%;border:0;background:none;font:inherit;font-size:15px;font-weight:700;color:#0b2a5b;padding:3px 0;outline:0}#hk-bov .bsgo{flex:0 0 190px;display:flex;align-items:center;border-right:0}#hk-bov .bsgo .bkbtn{width:100%}#hk-bov .bkrm3 button{font-size:13px}' +
            '#hk-bov .fxr{flex-direction:row!important}#hk-bov .fxr>.bkph{width:236px!important;height:auto!important;min-height:230px;position:relative;flex:none}#hk-bov .fxr .th{position:absolute;right:8px;bottom:8px;display:flex;gap:4px}#hk-bov .fxr .th span{width:48px;height:36px;border-radius:6px;border:2px solid #fff;background:#14408a center/cover}' +
            '#hk-bov .fxr .bkmid h3{font-size:18px}#hk-bov .fxr .bktg .al{display:inline-flex;align-items:center;gap:7px;background:#fff4d6;border:1px solid #e2c87f;border-radius:8px;padding:2px 10px 2px 3px;font:700 12px "Segoe UI",sans-serif;color:#0b2a5b}#hk-bov .fxr .bktg .al.nl{padding-left:10px}#hk-bov .fxr .bktg .al img{width:24px;height:24px;border-radius:50%;object-fit:contain;background:#fff;border:1px solid #e6d9b3;padding:1px}' +
            '#hk-bov .fxr .hn3{margin-top:8px;border-top:1px dashed #e6d9b3;padding-top:8px}#hk-bov .fxr .hn3>div{display:flex;gap:10px;align-items:baseline;margin-bottom:6px}#hk-bov .fxr .hn3 em{flex:none;width:64px;font:800 10px "Segoe UI",sans-serif;letter-spacing:.1em;color:#a8793a;font-style:normal}#hk-bov .fxr .hn3 b{font:800 17px/1.25 Georgia,"Cormorant Garamond",serif;color:#0b2a5b;word-break:break-word}#hk-bov .fxr .hn3 small{display:block;font-size:12px;color:#51648a;font-weight:400;font-family:"Segoe UI",sans-serif;margin-top:1px}' +
            '#hk-bov .fxr>.bkpr{width:330px!important;border-left:1px dashed #d9c98e!important;border-top:0!important;text-align:left!important}#hk-bov .fxr .rm{display:flex;gap:6px}#hk-bov .fxr .rm button{flex:1;min-width:0;text-align:center;border:1.5px solid #e6d9b3;background:#fff;border-radius:10px;padding:6px 2px;font:600 11px "Segoe UI",sans-serif;color:#6b7b99;cursor:pointer}#hk-bov .fxr .rm button b{display:block;font-size:13.5px;color:#0b2a5b;margin-top:2px}#hk-bov .fxr .rm button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);border-color:#d2a948;color:#0b2a5b}#hk-bov .fxr .rm button.no{opacity:.45;cursor:default}' +
            '@media(max-width:900px){#hk-bov .fxr{flex-direction:column!important}#hk-bov .fxr>.bkph{width:100%!important;min-height:170px;height:170px!important}#hk-bov .fxr>.bkpr{width:auto!important;border-left:0!important;border-top:1px dashed #d9c98e!important}}' +
            '#hk-bov .fxr>.bkph2{width:300px;flex:none;display:flex;min-height:200px}#hk-bov .fxr .lg2{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff4d6;border-right:3px solid #d2a948;gap:8px;padding:8px;text-align:center}#hk-bov .fxr .lg2 img{max-width:100%;max-height:70px;object-fit:contain;background:#fff;border:1px solid #e6d9b3;border-radius:8px;padding:6px 10px}#hk-bov .fxr .lg2 b{font:800 11.5px "Segoe UI",sans-serif;color:#0b2a5b;letter-spacing:.05em}#hk-bov .fxr .pc2{flex:1;background:#14408a center/cover no-repeat;color:#e7c873;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12px;padding:6px}' +
            '@media(max-width:900px){#hk-bov .fxr>.bkph2{width:100%!important;min-height:0;height:150px}}' +
            '/*HKFIX3*/#hk-bov .fxr{min-height:0}#hk-bov .fxr>.bkph2{width:158px!important;min-height:0!important;height:auto!important;flex-direction:column}#hk-bov .fxr .lg2{flex:none;height:48px;flex-direction:row;gap:6px;border-right:0!important;border-bottom:3px solid #d2a948;padding:3px 6px}#hk-bov .fxr .lg2 img{max-height:34px;max-width:64px;padding:2px 4px;border-radius:6px}#hk-bov .fxr .lg2 b{font-size:9.5px;line-height:1.15}#hk-bov .fxr .pc2{min-height:96px}' +
            '#hk-bov .fxr .bkmid{padding:9px 14px!important}#hk-bov .fxr .bkmid h3{font-size:15px;margin:0 0 3px}#hk-bov .fxr .bktg{margin:0}#hk-bov .fxr .bktg span{font-size:11.5px;padding:1px 8px;margin:0 4px 3px 0}#hk-bov .fxr .bkfl{display:block;margin:3px 0;font-size:12px}#hk-bov .fxr .bkfl div{display:inline-block;margin-right:16px}#hk-bov .fxr .bkfl b{display:inline;font-size:12.5px;margin-left:4px}' +
            '#hk-bov .fxr .hn3{margin-top:5px;padding-top:5px}#hk-bov .fxr .hn3>div{margin-bottom:3px;gap:6px}#hk-bov .fxr .hn3 em{width:52px;font-size:9px}#hk-bov .fxr .hn3 b{font-size:14.5px;line-height:1.2}#hk-bov .fxr .hn3 small{display:inline;margin-left:6px;font-size:11px}' +
            '#hk-bov .fxr>.bkpr{width:300px!important;padding:10px 12px!important;justify-content:center;gap:8px}#hk-bov .fxr .rm{gap:5px}#hk-bov .fxr .rm button{padding:4px 1px;font-size:10.5px;border-radius:9px}#hk-bov .fxr .rm button b{font-size:12.5px;margin-top:1px}#hk-bov .fxr>.bkpr small{font-size:11px;margin-bottom:0!important}#hk-bov .fxr>.bkpr .bkbtn{width:100%;padding:8px 14px}' +
            '@media(max-width:900px){#hk-bov .fxr>.bkph2{width:100%!important;flex-direction:row;height:auto!important}#hk-bov .fxr .lg2{height:auto;width:42%;border-bottom:0;border-right:3px solid #d2a948!important}#hk-bov .fxr .pc2{min-height:96px}#hk-bov .fxr>.bkpr{width:auto!important}}' +
            '@media(max-width:900px){#hk-bov .bsplit,#hk-bov .tl,#hk-bov .bsfl,#hk-bov .bsq{flex-direction:column;align-items:stretch}#hk-bov .bsmap{position:static}#hk-bov .tl .st.fx,#hk-bov .tl .add{flex:none}#hk-bov .bsfl .p{text-align:left}#hk-bov .bkmain{flex-direction:column}#hk-bov .bkr,#hk-bov .bkl2{width:100%;position:static}#hk-bov .bkrow{flex-direction:column}#hk-bov .bkrow>.bkph{width:100%;height:150px}#hk-bov .bkpr{width:auto;border-left:0;border-top:1px dashed #d9c98e;text-align:left}#hk-bov .bkh{flex-direction:column}#hk-bov .bkh .bkph{width:100%;height:140px}#hk-bov .bkhm{padding:0 12px}#hk-bov .bkhp{text-align:left}}' +
            '#hk-bov .cmap{display:block;width:100%;height:210px;border:0;border-radius:12px;margin:0 0 12px;background:#e8efe0}#hk-bov .chc .m a.mp{display:inline-block;margin-top:4px;font-size:12.5px;color:#0b2a5b;text-decoration:underline}' +
            '#hk-bov .pm{margin-top:12px;padding:12px 14px;border:1.5px dashed #d2a948;border-radius:12px;background:#fffaf0;color:#0b2a5b}#hk-bov .pm label{display:block;font-size:13px;font-weight:600;margin-bottom:6px}#hk-bov .pr2{display:flex;gap:8px}#hk-bov .pr2 input{flex:1;min-width:0;text-transform:uppercase}#hk-bov .pr2 button{border:0;border-radius:10px;background:#0b2a5b;color:#fff;font-weight:600;padding:0 18px;cursor:pointer}#hk-bov .pe{color:#b3261e;font-size:13px;margin-top:6px}#hk-bov .pm.ok{display:flex;justify-content:space-between;gap:10px;align-items:center;border-style:solid;background:#eef8ee;border-color:#7bbf7b;font-size:14px}#hk-bov .pm.ok a{color:#0b2a5b;text-decoration:underline;font-size:13px}';
        document.head.appendChild(s2);
    })();
    function hkRouteHtml(p, esc) {
        var r = p._r && p._r.length ? p._r : hkRt(String(p.route || '').split(/\s*[-\u2013>]+\s*/));
        return r.length > 1 ? r.map(esc).join(' <i class="pln"></i> ') : esc(p.route || p.name || '');
    }

    /* HKGV2 guest videos tagged with a hotel, loaded once */
    /* HKOFB running offers for the hotel cards */
    function hkOfLoad(cb, base) {
        if (window.HK_OFM) { if (cb) { cb(false); } return; }
        fetch(base + '?entryPoint=publicCustom&offers=1', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
            var m = {};
            ((j && j.hotels) || []).forEach(function (o) {
                var i = hkFind(String(o.name || '').split('(')[0]);
                if (i >= 0 && o.pct > 0) { m[hkHotelKey(HK_HOTELS[i].n)] = o; }
            });
            window.HK_OFM = m; if (cb) { cb(Object.keys(m).length > 0); }
        }).catch(function () { window.HK_OFM = {}; if (cb) { cb(false); } });
    }
    /* HKGV3 */
    function hkGvLoad(cb, base) {
        if (window.HK_GVM) { if (cb) { cb(false); } return; }
        base = base || root();
        var gu = function (u) { return /^(https?:)?\/\//.test(u) ? u : base + u; };
        fetch(base + '?entryPoint=publicGuestVideos', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
            var m = {};
            ((j && j.list) || []).forEach(function (v) {
                var t = String(v.hotel || '').split('/')[0].split('(')[0], i = t ? hkFind(t) : -1, k;
                if (i < 0) { return; }
                k = hkHotelKey(HK_HOTELS[i].n); (m[k] = m[k] || []).push({v: gu(v.v), p: v.p ? gu(v.p) : ''});
            });
            window.HK_GVM = m; if (cb) { cb(Object.keys(m).length > 0); }
        }).catch(function () { window.HK_GVM = {}; if (cb) { cb(false); } });
    }
    function hkHotels(city, focus, only) {
        var R = root() + 'client/custom/res/hotels/', cur = city === 'MED' ? 'MED' : 'MAK', ov = document.getElementById('hk-hov');
        if (!document.getElementById('hk-hov-css')) {
            var st = document.createElement('style');
            st.id = 'hk-hov-css';
            st.textContent =
                'html.hk-hlock,html.hk-hlock body{overflow:hidden!important}' +
                '#hk-hov{position:fixed;inset:0;z-index:5000;background:#071d44;overflow-y:auto;overscroll-behavior:contain;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;color:#dfe8f8;animation:hkh-in .25s ease}' +
                '@keyframes hkh-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
                '#hk-hov .bar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:18px;padding:14px 5vw;background:rgba(6,24,56,.97);border-bottom:2px solid #d2a948;box-shadow:0 6px 24px rgba(0,0,0,.35)}' +
                '#hk-hov .bar .lg{font-family:"Cormorant Garamond",Georgia,serif;font-size:24px;font-weight:700;color:#fff;letter-spacing:.02em;margin-right:auto}#hk-hov .bar .lg b{color:#e7c873}' +
                '#hk-hov .tabs{display:flex;gap:8px;background:rgba(255,255,255,.08);padding:5px;border-radius:999px}' +
                '#hk-hov .tabs button{border:0;background:transparent;color:#dfe8f8;font:700 14px "Segoe UI",Inter,sans-serif;padding:10px 26px;border-radius:999px;cursor:pointer}' +
                '#hk-hov .tabs button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b}' +
                '#hk-hov .x{width:42px;height:42px;border-radius:50%;border:1.5px solid #e7c873;background:transparent;color:#e7c873;font-size:20px;cursor:pointer;line-height:1}#hk-hov .x:hover{background:#e7c873;color:#0b2a5b}' +
                '#hk-hov .hd{text-align:center;padding:54px 6vw 30px}#hk-hov .hd .cap2{color:#e7c873;letter-spacing:.3em;font-size:12px;font-weight:600;text-transform:uppercase}' +
                '#hk-hov .hd h2{font-size:clamp(30px,3.6vw,46px);font-weight:700;color:#fff;margin:12px 0 10px}#hk-hov .hd p{margin:0;color:#dfe8f8;font-size:16px;line-height:1.7}' +
                '#hk-hov .gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,380px));grid-auto-rows:1fr;justify-content:center;align-items:stretch;gap:26px;max-width:1240px;margin:0 auto;padding:10px 5vw 70px}' +
                '#hk-hov .hc{background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(231,200,115,.35);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;transition:transform .25s,border-color .25s}' +
                '#hk-hov .hc:hover{transform:translateY(-6px);border-color:#e7c873}#hk-hov .hc .lc,#hk-hov .hc .wk{min-height:2.9em}' +
                '#hk-hov .hc .im{position:relative;height:215px;background:#0b2a5b center/cover;cursor:pointer}' +
                '#hk-hov .hc .im .ct{position:absolute;right:12px;bottom:12px;background:rgba(6,24,56,.82);color:#f6e0a0;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;display:flex;align-items:center;gap:6px}' +
                '#hk-hov .hc .im .ds{position:absolute;left:12px;top:12px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px}' +
                '#hk-hov .hc .bd{padding:20px 24px 24px;color:#dfe8f8;display:flex;flex-direction:column;gap:8px;flex:1}' +
                '#hk-hov .hc h3{margin:0;font-size:22px;font-weight:700;color:#fff;letter-spacing:.01em}' +
                '#hk-hov .hc .lc{font-size:14.5px;color:#dfe8f8;display:flex;align-items:flex-start;gap:7px;line-height:1.4}#hk-hov .hc .lc svg{flex:0 0 16px;margin-top:2px}' +
                '#hk-hov .hc .wk{font-size:14px;color:#f6e0a0;font-weight:600;line-height:1.5}' +
                '#hk-hov .hc .bt{display:flex;gap:10px;margin-top:auto;padding-top:12px}' +
                '#hk-hov .hc .bt button,#hk-hov .hc .bt a{flex:1;height:42px;border-radius:999px;font:700 13.5px "Segoe UI",Inter,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;text-decoration:none}' +
                '#hk-hov .hc .bt .ph{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border:0}' +
                '#hk-hov .hc .bt .mp{background:transparent;color:#f6e0a0;border:1.5px solid #e7c873}#hk-hov .hc .bt .mp:hover{background:#e7c873;color:#0b2a5b}#hk-hov .hc .bt .mp svg{stroke:currentColor}' +
                '#hk-hov .cta{text-align:center;padding:0 6vw 60px}#hk-hov .cta button{height:50px;padding:0 34px;border-radius:999px;border:0;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:700 15px "Segoe UI",Inter,sans-serif;cursor:pointer;box-shadow:0 10px 26px rgba(210,169,72,.35)}' +
                '#hk-lb{position:fixed;inset:0;z-index:5100;background:rgba(3,12,30,.99);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;overscroll-behavior:contain}' +
                '#hk-lb .tt{color:#f6e0a0;font:700 16px "Segoe UI",Inter,sans-serif;text-align:center}#hk-lb .tt span{color:#dfe8f8;font-weight:600;margin-left:10px;font-size:13px}' +
                '#hk-lb .st{position:relative;display:flex;align-items:center;justify-content:center;width:min(1100px,100%);flex:1;min-height:0}' +
                '#hk-lb .st img{max-width:100%;max-height:100%;object-fit:contain;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6)}' +
                '#hk-lb .nv{position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:1.5px solid #e7c873;background:rgba(6,24,56,.8);color:#e7c873;font-size:24px;cursor:pointer}#hk-lb .pv{left:6px}#hk-lb .nx{right:6px}' +
                '#hk-lb .cl{position:absolute;top:16px;right:18px;width:44px;height:44px;border-radius:50%;border:1.5px solid #e7c873;background:rgba(6,24,56,.8);color:#e7c873;font-size:20px;cursor:pointer}' +
                '#hk-lb .th{display:flex;gap:8px;overflow-x:auto;max-width:min(1100px,100%);padding:4px}' +
                '#hk-lb .th img{width:78px;height:54px;object-fit:cover;border-radius:8px;opacity:.5;cursor:pointer;border:2px solid transparent;flex:0 0 auto}#hk-lb .th img.on{opacity:1;border-color:#e7c873}' +

                '#hk-hov{background:#f4ecd8;color:#0b2a5b}' +
                '#hk-hov .hd .cap2{color:#a8793a}#hk-hov .hd h2{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-weight:600;font-size:clamp(34px,4vw,50px);color:#0b2a5b;margin:12px 0 8px}#hk-hov .hd p{color:#3b4f78}' +
                '#hk-hov .hc{background:#fff8e8;border:1.5px solid #e2c87f;box-shadow:0 18px 44px rgba(11,42,91,.12)}#hk-hov .hc:hover{border-color:#d2a948;box-shadow:0 24px 54px rgba(11,42,91,.2)}' +
                '#hk-hov .hc h3{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:28px;font-weight:600;color:#0b2a5b;line-height:1.1}' +
                '#hk-hov .hc .bd{color:#3b4f78}#hk-hov .hc .lc{color:#3b4f78}#hk-hov .hc .lc svg{stroke:#a8793a}#hk-hov .hc .wk{color:#0b2a5b}' +
                '#hk-hov .hc .bt .mp{background:transparent;color:#0b2a5b;border:1.5px solid #d2a948}#hk-hov .hc .bt .mp:hover{background:#e7c873;color:#0b2a5b}' +

                '#hk-hov .hd{padding:30px 6vw 8px}#hk-hov .hd h2{font-size:clamp(30px,3.4vw,42px);margin:8px 0 4px}#hk-hov .hd p{font-size:15px}' +
                '#hk-hov .gr{grid-template-columns:repeat(auto-fit,minmax(240px,290px));gap:18px;padding:14px 4vw 40px;max-width:1360px}' +
                '#hk-hov .hc .im{height:190px}' +
                '#hk-hov .hc .im .nb{position:absolute;left:0;right:0;bottom:0;padding:10px 8px;text-align:center;background:linear-gradient(90deg,transparent,#0b2a5b 10%,#0b2a5b 90%,transparent);color:#fff;font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:24px;font-weight:600;line-height:1.1}' +
                '#hk-hov .hc .im .ct{right:10px;top:12px;bottom:auto}' +
                '#hk-hov .hc .bd{padding:14px 18px 18px;gap:6px}#hk-hov .hc .lc,#hk-hov .hc .wk{min-height:0}#hk-hov .hc .lc{font-size:13.5px;min-height:2.8em}' +
                '#hk-hov .hc .bt{padding-top:6px}#hk-hov .hc .bt button,#hk-hov .hc .bt a{height:40px;font-size:13px}' +
                '#hk-hov .cta{padding:0 6vw 36px}' +
                '#hk-hov .hc{position:relative}#hk-hov .hc.hl{border:2px solid #d2a948;animation:hkhl 1.8s ease-in-out infinite}#hk-hov .hc.hl:after{content:"Your selected hotel";position:absolute;left:50%;top:0;transform:translateX(-50%);background:#0b2a5b;color:#f6e0a0;font:700 11px "Segoe UI",Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:6px 16px;border-radius:0 0 12px 12px;white-space:nowrap;z-index:2}#hk-hov .hc.hl .ds,#hk-hov .hc.hl .ct{top:38px!important}@keyframes hkhl{0%,100%{box-shadow:0 0 0 4px rgba(231,200,115,.55),0 18px 44px rgba(11,42,91,.18)}50%{box-shadow:0 0 0 10px rgba(231,200,115,.35),0 24px 54px rgba(11,42,91,.28)}}' +
                '#hk-hov .hc .im .vb{position:absolute;right:10px;top:46px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;display:flex;align-items:center;gap:6px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}' +
                '#hk-hov .hc .bt{gap:6px}#hk-hov .hc .bt button,#hk-hov .hc .bt a{font-size:12.5px;padding:0 8px}#hk-hov .hc .bt .vd{background:#0b2a5b;color:#f6e0a0;border:0}#hk-hov .hc .bt .vd:hover{background:#071d44}' +
                '#hk-lb .tg{display:flex;gap:6px;background:rgba(255,255,255,.1);padding:4px;border-radius:999px}#hk-lb .tg button{border:0;background:transparent;color:#dfe8f8;font:700 13px "Segoe UI",Inter,sans-serif;padding:8px 20px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}#hk-lb .tg .on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b}' +
                '#hk-lb video{max-width:100%;max-height:100%;border-radius:12px;background:#000;box-shadow:0 20px 60px rgba(0,0,0,.6)}#hk-lb .vth{gap:10px}#hk-lb .vt{position:relative;flex:0 0 auto;width:112px;height:64px;border-radius:8px;background:#0b2a5b center/cover;opacity:.6;cursor:pointer;border:2px solid transparent}#hk-lb .vt.on{opacity:1;border-color:#e7c873}#hk-lb .vt i{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;pointer-events:none}' +
                '@media(max-width:700px){#hk-hov .bar{flex-wrap:wrap;gap:10px}#hk-hov .tabs button{padding:9px 18px}#hk-hov .hc .im{height:190px}#hk-lb .nv{width:42px;height:42px}}';
            document.head.appendChild(st);
        }
        var pin = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#e7c873" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>';
        var cam = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
        var esc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };

        var play = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; /* HKVID */
        function items(h) { var o = [], b = R + 'videos/' + h.vf + '/', k; for (k = 1; k <= (h.vn || 0); k++) { o.push({v: b + 'v' + k + '.mp4', p: b + 'v' + k + '.jpg'}); } return o.concat((window.HK_GVM || {})[hkHotelKey(h.n)] || []); }
        function vtot(h) { return items(h).length; }
        function ofOf(h) { return (window.HK_OFM || {})[hkHotelKey(h.n)]; }
        function ofTag(h) { var o = ofOf(h); return o ? '<span class="of">' + o.pct + '% OFF</span>' : ''; }
        function ofLine(h) {
            var o = ofOf(h), n = function (x) { return Number(x).toLocaleString('en-US'); }, to = '';
            if (!o) { return ''; }
            try { to = o.to ? ' &middot; offer ends ' + new Date(o.to + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : ''; } catch (e) { /* ignore */ }
            return '<div class="ofp">Triple room, per night: <s>PKR ' + n(o.old) + '</s> <b>PKR ' + n(o.new) + '</b>' + to + '</div>';
        }
        if (!document.getElementById('hk-of-css')) {
            var ofs = document.createElement('style'); ofs.id = 'hk-of-css';
            ofs.textContent = '#hk-hov .hc .im .of{position:absolute;left:10px;top:46px;background:#0b2a5b;color:#f6e0a0;border:1.5px solid #e7c873;font:800 12px "Segoe UI",Inter,sans-serif;letter-spacing:.06em;padding:5px 12px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.3)}#hk-hov .hc .ofp{font-size:12.5px;color:#3b4f78;line-height:1.5}#hk-hov .hc .ofp s{color:#8b97b0}#hk-hov .hc .ofp b{color:#0b2a5b;font-size:14px}';
            document.head.appendChild(ofs);
        }
        function photos(h) { var u = []; for (var k = h.from; k <= h.to; k++) { u.push(R + h.f + '/' + k + '.jpg'); } return u; }

        function draw() {
            var C = HK_CITY[cur], list = HK_HOTELS.filter(function (h) { return h.c === cur; });
            ov.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-c') === cur); });
            ov.querySelector('.hd').innerHTML = '<div class="cap2">Our hotels</div><h2>' + C.name + ' Hotels</h2><p>' + C.sub + '</p>';
            ov.querySelector('.gr').innerHTML = list.map(function (h, i) {
                var ph = photos(h), dist = h.sh ? 'Free shuttle to ' + (cur === 'MAK' ? 'Haram' : 'Masjid an-Nabawi') : h.m + ' m &middot; ' + h.w + ' min walk';
                return '<article class="hc" data-hn="' + esc(h.n) + '"><div class="im" data-i="' + i + '" style="background-image:url(' + ph[0] + ')"><span class="ds">' + dist + '</span><span class="ct">' + cam + ph.length + '</span>' + (vtot(h) ? '<span class="vb" data-v="' + i + '">' + play + vtot(h) + ' video' + (vtot(h) > 1 ? 's' : '') + '</span>' : '') + ofTag(h) + '<b class="nb">' + esc(h.n) + '</b></div>' +
                    '<div class="bd"><div class="lc">' + pin + '<span>' + esc(h.a) + (h.t ? ' &middot; ' + esc(h.t) : '') + '</span></div>' +
                    ofLine(h) + '<div class="bt"><button type="button" class="ph" data-i="' + i + '">' + cam + 'Photos</button>' + (vtot(h) ? '<button type="button" class="vd" data-v="' + i + '">' + play + 'Videos</button>' : '') + '<a class="mp" href="' + esc(h.d) + '" target="_blank" rel="noopener">' + pin + 'Map</a></div></div></article>';
            }).join('');
            ov.scrollTop = 0;
            if (focus) {
                var fc = ov.querySelector('.hc[data-hn="' + String(focus).replace(/"/g, '') + '"]');
                if (fc) { setTimeout(function () { fc.scrollIntoView({block: 'center', behavior: 'smooth'}); fc.classList.add('hl'); }, 120); }
            }
        }

        function vidbox(h) {
            var it = items(h), N = it.length, n = 0, lb = document.createElement('div'), th = '';
            for (var k = 1; k <= N; k++) { th += '<div class="vt" data-k="' + (k - 1) + '"' + (it[k - 1].p ? ' style="background-image:url(' + it[k - 1].p + ')"' : '') + '><i>' + play + '</i></div>'; }
            lb.id = 'hk-lb';
            lb.innerHTML = '<button class="cl" type="button" aria-label="Close">&#10005;</button><div class="tt">' + esc(h.n) + '<span></span></div><div class="tg"><button type="button" data-m="p">Photos</button><button class="on" type="button">' + play + ' Videos</button></div><div class="st"><video controls playsinline preload="metadata"></video></div>' + (N > 1 ? '<div class="th vth">' + th + '</div>' : '');
            document.body.appendChild(lb);
            var vd = lb.querySelector('video'), cnt = lb.querySelector('.tt span');
            function go(k) {
                n = (k + N) % N; vd.poster = it[n].p || ''; vd.src = it[n].v;
                try { var pr = vd.play(); if (pr && pr.catch) { pr.catch(function () {}); } } catch (e) { /* ignore */ }
                cnt.textContent = N > 1 ? (n + 1) + ' / ' + N : '';
                lb.querySelectorAll('.vt').forEach(function (t, i) { t.classList.toggle('on', i === n); });
            }
            function done() { document.removeEventListener('keydown', key, true); try { vd.pause(); vd.removeAttribute('src'); vd.load(); } catch (e) { /* ignore */ } lb.remove(); }
            function close() { done(); hkDrop('l'); }
            function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
            vd.addEventListener('ended', function () { if (N > 1) { go(n + 1); } });
            lb.addEventListener('click', function (e) {
                var t = e.target, b;
                if (t.getAttribute && t.getAttribute('data-m') === 'p') { close(); lightbox(h); return; }
                if (t.classList.contains('cl') || t === lb) { close(); return; }
                if ((b = t.closest('.vt'))) { go(+b.getAttribute('data-k')); }
            });
            document.addEventListener('keydown', key, true);
            hkPush('l', done);
            go(0);
        }

        function lightbox(h) {
            var ph = photos(h), n = 0, lb = document.createElement('div');
            lb.id = 'hk-lb';
            lb.innerHTML = '<button class="cl" type="button" aria-label="Close">&#10005;</button><div class="tt">' + esc(h.n) + '<span></span></div>' + (vtot(h) ? '<div class="tg"><button class="on" type="button">Photos</button><button type="button" data-m="v">' + play + ' Videos</button></div>' : '') + '<div class="st"><button class="nv pv" type="button" aria-label="Previous">&#10094;</button><img alt="' + esc(h.n) + '"><button class="nv nx" type="button" aria-label="Next">&#10095;</button></div><div class="th">' +
                ph.map(function (u, i) { return '<img src="' + u + '" data-k="' + i + '" alt="" loading="lazy">'; }).join('') + '</div>';
            document.body.appendChild(lb);
            var im = lb.querySelector('.st img'), cnt = lb.querySelector('.tt span');
            function go(k) {
                n = (k + ph.length) % ph.length; im.src = ph[n]; cnt.textContent = (n + 1) + ' / ' + ph.length;
                lb.querySelectorAll('.th img').forEach(function (t, i) { t.classList.toggle('on', i === n); if (i === n && t.scrollIntoView) { t.scrollIntoView({block: 'nearest', inline: 'center'}); } });
            }
            function done() { document.removeEventListener('keydown', key, true); lb.remove(); }
            function close() { done(); hkDrop('l'); }
            function key(e) {
                if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowRight') { go(n + 1); } else if (e.key === 'ArrowLeft') { go(n - 1); }
            }
            lb.addEventListener('click', function (e) {
                var t = e.target;
                if (t.getAttribute && t.getAttribute('data-m') === 'v') { close(); vidbox(h); } else if (t.classList.contains('cl') || t === lb) { close(); } else if (t.classList.contains('pv')) { go(n - 1); } else if (t.classList.contains('nx')) { go(n + 1); } else if (t.getAttribute && t.getAttribute('data-k') != null) { go(+t.getAttribute('data-k')); }
            });
            var x0 = null;
            lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, {passive: true});
            lb.addEventListener('touchend', function (e) { if (x0 != null) { var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) { go(n + (dx < 0 ? 1 : -1)); } x0 = null; } }, {passive: true});
            document.addEventListener('keydown', key, true);
            hkPush('l', done);
            go(0);
        }

        if (only) { lightbox(only); return; }

        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'hk-hov';
            ov.innerHTML = '<div class="bar"><div class="lg">NEBRAS <b>Umrah</b></div><button class="x" type="button" aria-label="Close">&#10005;</button></div><div class="hd"></div><div class="gr"></div><div class="cta"><button type="button" data-hk="book">Book Now</button></div>';
            document.body.appendChild(ov);
            hkPush('h', function () { if (!document.getElementById('hk-bov')) { hkUnlock(); } var o = document.getElementById('hk-hov'); if (o) { o.remove(); } }, root() + 'hotels/' + (cur === 'MED' ? 'madinah' : 'makkah') + (focus ? '/' + hkSlug(focus) : ''));
            ov.addEventListener('click', function (e) {
                var t = e.target, b;
                if ((b = t.closest('.tabs button'))) { cur = b.getAttribute('data-c'); draw(); return; }
                if (t.closest('.x')) { if (!document.getElementById('hk-bov')) { hkUnlock(); } ov.remove(); hkDrop('h'); return; }
                if ((b = t.closest('[data-v]'))) { vidbox(HK_HOTELS.filter(function (h) { return h.c === cur; })[+b.getAttribute('data-v')]); return; }
                if ((b = t.closest('[data-i]'))) { lightbox(HK_HOTELS.filter(function (h) { return h.c === cur; })[+b.getAttribute('data-i')]); return; }
                if (t.closest('[data-hk=book]')) { ov.remove(); hkDrop('h'); hkBook(); }
            });
        }
        hkSave(); document.documentElement.classList.add('hk-hlock');
        draw();
        hkGvLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } }, R.replace(/client\/custom\/res\/hotels\/$/, ''));
        hkOfLoad(function (ch) { if (ch && document.getElementById('hk-hov')) { draw(); } }, R.replace(/client\/custom\/res\/hotels\/$/, ''));
    }

    /* ---- Customer booking (B2C): choose package, travellers, details, full payment instructions ---- */
    /* P127: the same builder inside the agent portal. window.__hkAgent is true while an agent has it open. */
    function AG() { return !!window.__hkAgent; }
    window.hkCustomPortal = function () { window.__hkAgent = true; hkBook('', {custom: 1}); };
    function hkBook(pre, flt) {
        var ov = document.getElementById('hk-bov'), S = {f: null, list: null, sel: null, go: {}, room: '', a: 1, c: 0, i: 0, done: null, t0: Date.now(), busy: false, pax: [], pay: null};
        if (ov) { ov.remove(); hkDrop('b'); }
        if (!document.getElementById('hk-bov-css')) {
            var st = document.createElement('style');
            st.id = 'hk-bov-css';
            st.textContent =
                'html.hk-hlock,html.hk-hlock body{overflow:hidden!important}' +
                '#hk-bov{position:fixed;inset:0;z-index:5000;background:#071d44;overflow-y:auto;overscroll-behavior:contain;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif;color:#dfe8f8;animation:hkh-in .25s ease}' +
                '@keyframes hkh-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
                '#hk-bov .bar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:18px;padding:14px 5vw;background:rgba(6,24,56,.97);border-bottom:2px solid #d2a948;box-shadow:0 6px 24px rgba(0,0,0,.35)}' +
                '#hk-bov .bar .lg{font-family:"Cormorant Garamond",Georgia,serif;font-size:24px;font-weight:700;color:#fff;margin-right:auto}#hk-bov .bar .lg b{color:#e7c873}' +
                '#hk-bov .x{width:42px;height:42px;border-radius:50%;border:1.5px solid #e7c873;background:transparent;color:#e7c873;font-size:20px;cursor:pointer;line-height:1}#hk-bov .x:hover{background:#e7c873;color:#0b2a5b}' +
                '#hk-bov .hd{text-align:center;padding:50px 6vw 26px}#hk-bov .cap2{color:#e7c873;letter-spacing:.3em;font-size:12px;font-weight:600;text-transform:uppercase}' +
                '#hk-bov .hd h2{font-size:clamp(30px,3.6vw,46px);font-weight:700;color:#fff;margin:12px 0 10px}#hk-bov .hd p{margin:0 auto;max-width:640px;color:#dfe8f8;line-height:1.7;font-size:16px}' +
                '#hk-bov .stp{display:flex;justify-content:center;gap:10px;margin-top:18px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:700}#hk-bov .stp span{padding:6px 14px;border-radius:999px;border:1px solid rgba(231,200,115,.35);color:#9fb3d6}#hk-bov .stp span.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border-color:transparent}' +
                '#hk-bov .gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,370px));grid-auto-rows:1fr;justify-content:center;align-items:stretch;gap:22px;max-width:1240px;margin:0 auto;padding:10px 5vw 70px}' +
                '#hk-bov .cd{background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.03));border:1px solid rgba(231,200,115,.35);border-radius:20px;padding:24px;transition:transform .25s,border-color .25s}#hk-bov .cd:hover{transform:translateY(-6px);border-color:#e7c873}' +
                '#hk-bov .cd.pk{display:flex;flex-direction:column;height:100%;box-sizing:border-box}#hk-bov .cd.pk h3{min-height:1.3em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#hk-bov .pk .ht span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em}#hk-bov .pk .al{min-height:1.3em}#hk-bov .pk .sl{min-height:1.4em}' +
                '#hk-bov .pk .t{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}' +
                '#hk-bov .pk .dt{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#e7c873;font-weight:700;border:1px solid rgba(231,200,115,.55);border-radius:999px;padding:5px 12px}#hk-bov .pk .nt{font-size:12px;color:#9fb3d6;letter-spacing:.06em}' +
                '#hk-bov .pk h3{font-size:22px;margin:0 0 6px;color:#fff;font-weight:700}#hk-bov .pk .al{font-size:13px;color:#9fb3d6;margin-bottom:12px}' +
                '#hk-bov .pk .ht{margin-bottom:10px}#hk-bov .pk .ht em{display:block;font-style:normal;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#e7c873;margin-bottom:3px}#hk-bov .pk .ht span{font-size:14px;color:#dfe8f8;line-height:1.45}' +
                '#hk-bov .pk .pr{margin-top:auto;padding-top:14px;border-top:1px solid rgba(231,200,115,.25)}#hk-bov .pk .lb{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#9fb3d6}#hk-bov .pk .am{font-size:30px;font-weight:700;color:#fff;margin:2px 0 4px;line-height:1.1}#hk-bov .pk .am small{font-size:14px;color:#e7c873;letter-spacing:.1em;margin-right:4px}#hk-bov .pk .am em{font-style:normal;font-size:13px;color:#dfe8f8;font-weight:500}' +
                '#hk-bov .pk .sl{font-size:12.5px;color:#f6e0a0;margin-bottom:12px}' +
                '#hk-bov .gb{display:flex;align-items:center;justify-content:center;height:48px;border-radius:999px;border:0;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:700 15px "Segoe UI",Inter,sans-serif;cursor:pointer;box-shadow:0 10px 26px rgba(210,169,72,.35);padding:0 30px;text-decoration:none;width:100%}#hk-bov .gb:disabled{opacity:.6;cursor:wait}' +
                '#hk-bov .gh{display:flex;align-items:center;justify-content:center;height:46px;border-radius:999px;border:1.5px solid #e7c873;background:transparent;color:#f6e0a0;font:700 14px "Segoe UI",Inter,sans-serif;cursor:pointer;padding:0 24px}#hk-bov .gh:hover{background:#e7c873;color:#0b2a5b}' +
                '#hk-bov .wa{display:flex;align-items:center;justify-content:center;gap:10px;height:50px;border-radius:999px;background:#25D366;color:#fff;font:700 15px "Segoe UI",Inter,sans-serif;text-decoration:none;width:100%}#hk-bov .wa svg{fill:#fff}' +
                '#hk-bov .fm{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);gap:24px;max-width:1180px;margin:0 auto;padding:6px 5vw 70px;align-items:start}' +
                '#hk-bov .cd h4{margin:0 0 14px;color:#e7c873;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:700}#hk-bov .fm .cd+.cd{margin-top:20px}' +
                '#hk-bov .chips{display:flex;flex-wrap:wrap;gap:10px}#hk-bov .chips button{flex:1 1 120px;border:1.5px solid rgba(231,200,115,.35);background:rgba(255,255,255,.05);color:#dfe8f8;border-radius:14px;padding:12px 10px;cursor:pointer;font:600 13px "Segoe UI",Inter,sans-serif;text-align:center}#hk-bov .chips button b{display:block;color:#f6e0a0;font-size:15px;margin-top:3px}#hk-bov .chips button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border-color:transparent}#hk-bov .chips button.on b{color:#0b2a5b}' +
                '#hk-bov .cn{display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid rgba(231,200,115,.18);font-size:15px;color:#dfe8f8}#hk-bov .cn small{display:block;color:#9fb3d6;font-size:12px}' +
                '#hk-bov .cn .st{display:flex;align-items:center;gap:14px}#hk-bov .cn .st button{width:36px;height:36px;border-radius:50%;border:1.5px solid #e7c873;background:transparent;color:#e7c873;font-size:18px;cursor:pointer;line-height:1}#hk-bov .cn .st b{min-width:20px;text-align:center;color:#fff;font-size:17px}' +
                '#hk-bov label{display:block;margin:12px 0 5px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:#9fb3d6}' +
                '#hk-bov input[type=text],#hk-bov input[type=tel],#hk-bov input[type=email],#hk-bov textarea{width:100%;box-sizing:border-box;height:46px;border:1.5px solid rgba(231,200,115,.35);background:rgba(255,255,255,.07);color:#fff;border-radius:12px;padding:0 14px;font:15px "Segoe UI",Inter,sans-serif}#hk-bov textarea{height:80px;padding:12px 14px;resize:vertical}' +
                '#hk-bov input:focus,#hk-bov textarea:focus{outline:2px solid #e7c873;border-color:#e7c873}#hk-bov input.bad{border-color:#ff7b7b;box-shadow:0 0 0 3px rgba(255,123,123,.2)}#hk-bov ::placeholder{color:#9fb3d6}' +
                '#hk-bov .g2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}' +
                '#hk-bov .sm{position:sticky;top:90px}#hk-bov .sm .ln{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid rgba(231,200,115,.18);font-size:14px;color:#dfe8f8}#hk-bov .sm .ln span:last-child{color:#fff;font-weight:600;white-space:nowrap}' +
                '#hk-bov .sm .tt{display:flex;justify-content:space-between;align-items:baseline;padding:14px 0 4px;color:#e7c873;font-weight:700;font-size:13px;letter-spacing:.12em;text-transform:uppercase}#hk-bov .sm .tt b{font-size:26px;color:#fff;letter-spacing:0}' +
                '#hk-bov .sm .nt{font-size:12.5px;color:#9fb3d6;line-height:1.6;margin:8px 0 16px}' +
                '#hk-bov label.ck{margin:14px 0;font-size:13px;letter-spacing:0;text-transform:none;font-weight:400;color:#dfe8f8}#hk-bov .ck{display:flex;gap:10px;align-items:flex-start;margin:14px 0;font-size:13px;color:#dfe8f8;line-height:1.5}#hk-bov .ck input{margin-top:3px;width:18px;height:18px;accent-color:#d2a948}' +
                '#hk-bov .er{min-height:18px;color:#ff9b9b;font-size:13px;font-weight:600;margin:8px 0}' +
                '#hk-bov .ok{max-width:720px;margin:0 auto;padding:10px 5vw 70px;text-align:center}#hk-bov .ok .rf{display:inline-block;margin:14px 0 6px;padding:10px 26px;border-radius:999px;border:1.5px solid #e7c873;color:#f6e0a0;font-size:22px;font-weight:700;letter-spacing:.12em}' +
                '#hk-bov .ok .cd{text-align:left;margin-top:20px}#hk-bov .ok ol{margin:0;padding-left:20px;color:#dfe8f8;line-height:1.8;font-size:14.5px}#hk-bov .ok .big{font-size:30px;font-weight:700;color:#fff}#hk-bov .ok .big small{font-size:14px;color:#e7c873;margin-right:6px;letter-spacing:.1em}' +

                '#hk-bov{background:#f4ecd8;color:#0b2a5b}' +
                '#hk-bov .cap2{color:#a8793a}#hk-bov .hd h2{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-weight:600;font-size:clamp(34px,4vw,50px);color:#0b2a5b;margin:12px 0 8px}#hk-bov .hd p{color:#3b4f78}' +
                '#hk-bov .stp span{border-color:#e2c87f;color:#3b4f78;background:#fff8e8}#hk-bov .stp span.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border-color:transparent}' +
                '#hk-bov .cd{background:#fff8e8;border:1.5px solid #e2c87f;box-shadow:0 18px 44px rgba(11,42,91,.12)}#hk-bov .cd:hover{border-color:#d2a948;box-shadow:0 24px 54px rgba(11,42,91,.2)}' +
                '#hk-bov .pk .dt{color:#a8793a;border-color:#d2a948}#hk-bov .pk .nt{color:#3b4f78}#hk-bov .pk h3{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:30px;font-weight:600;color:#0b2a5b}#hk-bov .pk .al{color:#3b4f78}' +
                '#hk-bov .pk .ht em{color:#a8793a}#hk-bov .pk .ht span{color:#0b2a5b}#hk-bov .pk .pr{border-top-color:#e2c87f}#hk-bov .pk .lb{color:#3b4f78}#hk-bov .pk .am{color:#0b2a5b}#hk-bov .pk .am small{color:#a8793a}#hk-bov .pk .am em{color:#3b4f78}#hk-bov .pk .sl{color:#a8793a;font-weight:600}' +
                '#hk-bov .cd h4{color:#a8793a}#hk-bov label{color:#3b4f78}#hk-bov label.ck{color:#3b4f78}' +
                '#hk-bov input[type=text],#hk-bov input[type=tel],#hk-bov input[type=email],#hk-bov textarea{background:#fff;border-color:#e2c87f;color:#0b2a5b}#hk-bov ::placeholder{color:#3b4f78}#hk-bov input:focus,#hk-bov textarea:focus{outline-color:#d2a948;border-color:#d2a948}#hk-bov input.bad{border-color:#c62828;box-shadow:0 0 0 3px rgba(198,40,40,.15)}' +
                '#hk-bov .chips button{background:#fff;border-color:#e2c87f;color:#0b2a5b}#hk-bov .chips button b{color:#a8793a}#hk-bov .chips button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border-color:transparent}#hk-bov .chips button.on b{color:#0b2a5b}' +
                '#hk-bov .cn{color:#0b2a5b;border-bottom-color:#e2c87f}#hk-bov .cn small{color:#3b4f78}#hk-bov .cn .st button{border-color:#d2a948;color:#0b2a5b}#hk-bov .cn .st b{color:#0b2a5b}' +
                '#hk-bov .sm .ln{color:#0b2a5b;border-bottom-color:#e2c87f}#hk-bov .sm .ln span:last-child{color:#0b2a5b}#hk-bov .sm .tt{color:#a8793a}#hk-bov .sm .tt b{color:#0b2a5b}#hk-bov .sm .nt{color:#3b4f78}' +
                '#hk-bov .er{color:#c62828}#hk-bov .gh{border-color:#d2a948;color:#0b2a5b}#hk-bov .gh:hover{background:#e7c873;color:#0b2a5b}' +
                '#hk-bov .ok .rf{border-color:#d2a948;color:#0b2a5b}#hk-bov .ok ol{color:#0b2a5b}#hk-bov .ok .big{color:#0b2a5b}#hk-bov .ok .big small{color:#a8793a}#hk-bov .ok .lb{color:#3b4f78!important}' +

                '#hk-bov .hd{padding:30px 6vw 10px}#hk-bov .hd h2{font-size:clamp(30px,3.4vw,42px);margin:8px 0 4px}#hk-bov .hd p{font-size:15px}#hk-bov .stp{margin-top:12px}' +
                '#hk-bov .gr{grid-template-columns:repeat(auto-fit,minmax(240px,290px));gap:18px;padding:14px 4vw 40px;max-width:1360px}' +
                '#hk-bov .cd.pk{padding:0;overflow:hidden}' +
                '#hk-bov .pk .bn{background:linear-gradient(90deg,#0b2a5b,#16438c);padding:14px 18px 16px;display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center}' +
                '#hk-bov .pk .bn b{grid-column:1/3;font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:32px;font-weight:600;color:#fff;line-height:1.05}' +
                '#hk-bov .pk .bn .dt{justify-self:start;background:#e7c873;color:#0b2a5b;border:0;font-size:11px;padding:5px 12px}#hk-bov .pk .bn .nt{color:#dfe8f8;font-size:12px;justify-self:end}' +
                '#hk-bov .pk .pb{padding:14px 18px 18px;display:flex;flex-direction:column;flex:1}#hk-bov .pk .al{font-size:12.5px;margin-bottom:8px;min-height:0}' +
                '#hk-bov .pk .ht{margin-bottom:8px}#hk-bov .pk .ht span{font-size:13.5px;min-height:2.9em}' +
                '#hk-bov .pk .pr{padding-top:10px}#hk-bov .pk .am{font-size:26px}#hk-bov .gb{height:44px;font-size:14px}' +
                '#hk-bov .fm{padding-bottom:40px;gap:20px}#hk-bov .cd{padding:18px 20px}#hk-bov .fm .cd+.cd{margin-top:14px}' +
                '' +
                '#hk-bov .cn{padding:7px 0}#hk-bov .cn .st button{width:32px;height:32px}' +

                '#hk-bov .px{border:1.5px solid #e2c87f;border-radius:16px;background:#fff8e8;padding:12px 14px 14px;margin-top:12px}#hk-bov .px .ph{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px}#hk-bov .px .ph b{color:#0b2a5b;font-size:15px}#hk-bov .px .ph span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:#0b2a5b;background:#e7c873;border-radius:999px;padding:4px 12px}' +
                '#hk-bov .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:0 12px}#hk-bov .px label{margin:8px 0 4px}#hk-bov .px input,#hk-bov .px select{height:42px;font-size:14px}' +
                '#hk-bov select{width:100%;box-sizing:border-box;border:1.5px solid #e2c87f;background:#fff;color:#0b2a5b;border-radius:12px;padding:0 10px;font:15px "Segoe UI",Inter,sans-serif}#hk-bov select:focus{outline:2px solid #d2a948;border-color:#d2a948}#hk-bov select.bad{border-color:#c62828;box-shadow:0 0 0 3px rgba(198,40,40,.15)}' +

                '#hk-bov .fb{max-width:1360px;margin:6px auto 0;padding:0 4vw}#hk-bov .fr{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:6px 0}#hk-bov .fr>span{flex:0 0 140px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:#a8793a}' +
                '#hk-bov .chs{display:flex;gap:8px;flex-wrap:wrap}#hk-bov .chs button{border:1.5px solid #e2c87f;background:#fff;color:#0b2a5b;border-radius:999px;padding:7px 16px;font:600 13px "Segoe UI",Inter,sans-serif;cursor:pointer}#hk-bov .chs button i{font-style:normal;font-size:11px;color:#a8793a;margin-left:4px}#hk-bov .chs button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;border-color:transparent}#hk-bov .chs button.on i{color:#0b2a5b}' +
                '#hk-bov .rc{margin-left:auto;font-style:normal;font-size:13px;color:#3b4f78;font-weight:600}#hk-bov .mr{text-align:center;padding:0 5vw 40px}#hk-bov .mr .gh{display:inline-flex}' +

                '#hk-bov .pk .ht{margin-bottom:8px}#hk-bov .hh{display:flex;align-items:center;gap:10px;margin:5px 0}#hk-bov .hh .th{flex:0 0 46px;height:46px;border-radius:11px;background:#0b2a5b center/cover;border:1.5px solid #d2a948;cursor:pointer;transition:transform .2s}#hk-bov .hh .th:hover{transform:scale(1.08)}' +
                '#hk-bov .hh .hn{flex:1;font-size:13.5px;color:#0b2a5b;font-weight:600;line-height:1.3;cursor:pointer;text-decoration:underline dotted #a8793a;text-underline-offset:3px}#hk-bov .hh.plain .hn{color:#0b2a5b;font-weight:500;text-decoration:none;cursor:default}' +
                '#hk-bov .pk .bn b{display:flex;align-items:center;gap:10px}#hk-bov .pk .bn b i.pln{flex:0 0 64px}' +
                '#hk-bov i.pln{display:block;height:1px;background:linear-gradient(90deg,#e7c873,rgba(231,200,115,.25));position:relative}#hk-bov i.pln:after{content:"\\2708\\FE0E";position:absolute;left:0;top:-9px;font-size:16px;line-height:18px;font-style:normal;color:#e7c873;animation:hkfly 3.4s ease-in-out infinite}@keyframes hkfly{0%{left:0;opacity:0}12%{opacity:1}88%{opacity:1}100%{left:calc(100% - 14px);opacity:0}}' +
                '#hk-bov .pk .op{border:1.5px solid #d2a948;background:#fff;border-radius:14px;padding:8px 10px 4px;margin:8px 0}#hk-bov .pk .op .ht{margin-bottom:6px}' +
                '#hk-bov .dl{display:block;max-width:1100px;margin:0 auto;padding:4px 0 6px}#hk-bov .rw{display:flex;align-items:center;gap:18px;background:#fff8e8;border:1.5px solid #e2c87f;border-radius:16px;padding:14px 20px;margin:10px 0;box-shadow:0 6px 16px rgba(11,42,91,.08)}#hk-bov .rw:hover{border-color:#d2a948;box-shadow:0 10px 24px rgba(11,42,91,.14)}' +
                '#hk-bov .rw .dt{flex:0 0 auto;background:#e7c873;color:#0b2a5b;font-weight:700;font-size:11px;letter-spacing:.1em;padding:5px 12px;border-radius:99px;white-space:nowrap}#hk-bov .rw .rt{flex:0 0 190px;display:flex;align-items:center;gap:8px;font:600 26px "Cormorant Garamond",Georgia,serif;color:#0b2a5b}#hk-bov .rw .rt i.pln{flex:0 0 46px}' +
                '#hk-bov .rw .mid{flex:1;min-width:0;color:#3b4f78;font-size:13px;line-height:1.5}#hk-bov .rw .mid b{color:#0b2a5b}#hk-bov .rw .mid em{font-style:normal;color:#a8793a;font-weight:700}#hk-bov .rw .pr{flex:0 0 130px;text-align:right;border:0;padding:0;margin:0;color:#3b4f78;font-size:12px}#hk-bov .rw .pr small{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase}#hk-bov .rw .pr b{font-size:22px;color:#0b2a5b}#hk-bov .rw .gb{flex:0 0 auto;width:auto;padding:0 22px;height:42px;white-space:nowrap}' +
                '#hk-bov .sm3{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:linear-gradient(90deg,#0b2a5b,#16438c);color:#fff;border-radius:16px;padding:12px 20px;max-width:1100px;margin:0 auto 14px}#hk-bov .sm3 b{display:flex;align-items:center;gap:8px;font:600 26px "Cormorant Garamond",Georgia,serif}#hk-bov .sm3 b i.pln{flex:0 0 46px}#hk-bov .sm3 .dt{background:#e7c873;color:#0b2a5b;font-weight:700;font-size:11px;letter-spacing:.1em;padding:5px 12px;border-radius:99px}#hk-bov .sm3 span:not(.dt){color:#dfe8f8;font-size:13px}#hk-bov .sm3 .chg{margin-left:auto;background:transparent;border:1.5px solid #e7c873;color:#f6e0a0;border-radius:99px;padding:7px 16px;font:600 13px "Segoe UI",Inter,sans-serif;cursor:pointer}#hk-bov .sm3 .chg:hover{background:#e7c873;color:#0b2a5b}' +
                '#hk-bov .hg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;max-width:1100px;margin:0 auto;grid-auto-rows:1fr}#hk-bov .hc2{background:#fff8e8;border:1.5px solid #e2c87f;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 8px 20px rgba(11,42,91,.1)}#hk-bov .hc2:hover{border-color:#d2a948}' +
                '#hk-bov .ph2{display:flex;height:104px;gap:2px;background:#e2c87f}#hk-bov .ph2 .im,#hk-bov .ph2 .im0{flex:1;background:#0b2a5b center/cover;cursor:pointer}#hk-bov .hb2{padding:10px 14px 14px;display:flex;flex-direction:column;flex:1}#hk-bov .hn2{margin-bottom:8px}#hk-bov .hn2 em{display:block;font-style:normal;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#a8793a;font-weight:700}#hk-bov .hn2 div{display:flex;align-items:center;gap:8px}#hk-bov .hn2 span{flex:1;font-weight:700;font-size:13.5px;line-height:1.3;color:#0b2a5b}#hk-bov .hn2 i{font-style:italic;font-weight:400;color:#3b4f78;font-size:11px}' +
                '#hk-bov .pf{margin-top:auto;border-top:1px solid #e2c87f;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;color:#3b4f78;font-size:12px}#hk-bov .pf small{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase}#hk-bov .pf b{font-size:21px;color:#0b2a5b}#hk-bov .pf .gb{width:auto;height:40px;padding:0 22px;flex:0 0 auto}' +
                '@media(max-width:760px){#hk-bov .rw{flex-wrap:wrap;gap:8px 12px}#hk-bov .rw .rt{flex:1 1 auto}#hk-bov .rw .mid{flex:1 1 100%;order:5}#hk-bov .rw .pr{flex:1;text-align:left}}' +
                '#hk-bov .pk .oh{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#a8793a;font-weight:700;margin:6px 0 2px}#hk-bov .pk .cls{max-height:128px;overflow-y:auto;overscroll-behavior:contain;padding-right:3px;scrollbar-width:thin;scrollbar-color:#d2a948 transparent}' +
                '#hk-bov .pk .cl{display:flex;align-items:center;gap:7px;width:100%;box-sizing:border-box;border:1.5px solid #e2c87f;background:#fff8e8;border-radius:12px;padding:6px 9px;margin:5px 0;cursor:pointer;font:600 11.5px/1.25 "Segoe UI",Inter,sans-serif;color:#0b2a5b;text-align:left}#hk-bov .pk .cl:hover{border-color:#d2a948;background:#fff8e8}' +
                '#hk-bov .pk .cl u{flex:0 0 11px;height:11px;border-radius:50%;border:2px solid #d2a948;background:#fff}#hk-bov .pk .cl .tn{flex:0 0 26px;height:26px;border-radius:6px;background:#0b2a5b center/cover}#hk-bov .pk .cl span{flex:1;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#hk-bov .pk .cl b{white-space:nowrap;color:#a8793a;font-size:12px}' +
                '#hk-bov .pk .ht .hh span{display:block;-webkit-line-clamp:unset;min-height:0;overflow:visible}#hk-bov .pk .ht .hh .th{overflow:hidden}' +
                '#hk-bov .hh .mp{flex:0 0 32px;height:32px;border-radius:50%;border:1.5px solid #d2a948;background:#fff;display:grid;place-items:center}#hk-bov .hh .mp:hover{background:#e7c873}#hk-bov .sm2{font-size:11.5px;color:#a8793a;font-style:italic;margin:2px 0 0 56px}' +
                '#hk-bov .chs button u{text-decoration:none;font-size:11px;letter-spacing:.06em;color:#a8793a;margin-left:6px}#hk-bov .chs button.on u{color:#0b2a5b}' +
                '@media(max-width:860px){#hk-bov .fm{grid-template-columns:1fr}#hk-bov .sm{position:static}#hk-bov .fr>span{flex:1 0 100%}#hk-bov .g2{grid-template-columns:1fr}#hk-bov .g3{grid-template-columns:1fr 1fr}}';
            document.head.appendChild(st);
        }
        var esc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
        var fm = function (v) { return Math.round(v).toLocaleString('en-US'); };
        var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var dtx = function (d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MN[p[1] - 1] + ' ' + p[0] : ''; };
        var waNum = String(HK_CONTACT.wa || '').replace(/\D/g, '');
        var waIco = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm4.9 13.7c-.2.6-1.2 1.1-1.7 1.2-.4.1-1 .1-3.1-.7-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1-1.4-1-2.6s.6-1.9.9-2.1c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.8.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
        var ROOMS = ['Sharing', 'Double', 'Triple', 'Quad', 'Quint']; /* HKFIX: Sharing, Double, Triple, Quad order */ /* HKTABS: fixed departures keep all sharing types */

        ov = document.createElement('div');
        ov.id = 'hk-bov';
        document.body.appendChild(ov);
        hkSave(); document.documentElement.classList.add('hk-hlock');
        var shut = function () { window.__hkAgent = false; hkUnlock(); var o = document.getElementById('hk-bov'); if (o) { o.remove(); } };
        var close = function () { shut(); hkDrop('b'); };
        hkPush('b', shut, root() + 'book');

        var frame = function (step, title, sub, body) {
            var s = ['Choose package', 'Your details', 'Payment'];
            ov.innerHTML = '<div class="bar"><div class="lg">NEBRAS <b>Umrah</b></div><button class="x" type="button" aria-label="Close">&#10005;</button></div>' +
                '<div class="hd"><div class="cap2">Book your Umrah</div><h2>' + title + '</h2><p>' + sub + '</p><div class="stp">' + s.map(function (x, i) { return '<span class="' + (i + 1 === step ? 'on' : '') + '">' + (i + 1) + '. ' + x + '</span>'; }).join('') + '</div></div>' + body;
            ov.scrollTop = 0;
        };
        var unit = function (p, type, who) {
            var c = hkComp(p, type, who), o = S.opt || {v: 1, s: 1, f: 1};
            return (o.v ? c.v : 0) + (o.s ? c.s : 0) + (o.f ? c.f : 0);
        };
        var raw = function () { var p = S.sel, t = S.a * unit(p, S.room, 'a') + S.c * unit(p, S.room, 'c') + S.i * unit(p, S.room, 'i') + (+p.trShared || 0); return p.fixedTotal > 0 ? p.fixedTotal : t; };
        var total = function () { return Math.max(0, raw() - (S.promo ? S.promo.disc : 0)); };
        function promoBox() {
            if (S.promo) { return '<div class="pm ok"><span>&#10003; Code <b>' + esc(S.promo.code) + '</b> applied. You save PKR ' + fm(S.promo.disc) + '.</span><a href="#" data-prx="1">Remove</a></div>'; }
            return '<div class="pm"><label>Have a promo code?</label><div class="pr2"><input type="text" id="bk-pc" maxlength="30" placeholder="Enter code" autocomplete="off" autocapitalize="characters"><button type="button" data-prgo="1">Apply</button></div><div class="pe" id="bk-pe"></div></div>';
        }
        function promoCheck(code, quiet) {
            var amt = raw(), n = S.a + S.c + S.i;
            cuGet('&promo=' + encodeURIComponent(code) + '&amt=' + Math.round(amt) + '&n=' + n, function (j) {
                if (j && j.ok) { S.promo = {code: j.code, disc: +j.discount || 0, amt: amt}; }
                else { S.promo = null; var pe = ov.querySelector('#bk-pe'); if (!quiet && pe) { pe.textContent = (j && j.message) || 'Could not check the code. Please try again.'; } }
                var pr = ov.querySelector('#bk-pr'), sm = ov.querySelector('#bk-sm');
                if (sm) { sm.innerHTML = sumHtml(); }
                if (pr && (S.promo || quiet)) { pr.innerHTML = promoBox(); }
            });
        }

        function bkName(x) { var hp = hkParts(x); return hp.parts.length ? hp.parts[0].t : String(x || ''); }
        function bkImg(nm) { var x = hkParts(nm).parts.filter(function (y) { return y.i >= 0; })[0]; if (!x) { return ''; } var h = HK_HOTELS[x.i]; return root() + 'client/custom/res/hotels/' + h.f + '/' + h.from + '.jpg'; }
        var BK_CITY = {ISB: 'Islamabad', LHE: 'Lahore', KHI: 'Karachi', PEW: 'Peshawar', MUX: 'Multan', SKT: 'Sialkot', UET: 'Quetta', LYP: 'Faisalabad', RYK: 'Rahim Yar Khan', GWD: 'Gwadar', JED: 'Jeddah', MED: 'Madinah', RUH: 'Riyadh', DMM: 'Dammam'};
        var BK_MF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        function bkNb(n) { return !n ? 0 : (n <= 10 ? 1 : (n <= 15 ? 2 : (n <= 21 ? 3 : 4))); }

        function showList() {
            if (AG()) { shut(); hkDrop('b'); return; } /* P128: agents only ever see the custom package builder, never the fixed departures list */
            hkPx('ViewContent', {content_name: 'Umrah packages'});
            if (!S.list) { frame(1, 'Choose your package', 'Prices include visa, flight and hotels.', '<div class="bkp"><div class="bkc"><p>Loading packages...</p></div></div>'); return; }
            if (!S.list.length) { frame(1, 'Choose your package', 'New departures are being opened.', '<div class="bkp"><div class="bkc"><p style="margin:0 0 14px">There are no open packages right now. Message us and we will tell you as soon as the next departure opens, or build your own package.</p><button type="button" class="bkbtn" data-cu="1">Build my own package</button>' + (waNum ? '<a class="wa" style="margin-top:12px" href="https://wa.me/' + waNum + '" target="_blank" rel="noopener">' + waIco + 'Chat on WhatsApp</a>' : '') + '</div></div>'); return; }
            S.list.forEach(function (p, i) {
                p._i = i; p._r = hkRt(String(p.route || '').split(/\s*[-–>]+\s*/)).map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
                p._m = String(p.date || '').slice(0, 7); p._n = (p.mn || 0) + (p.dn || 0); p._mk = bkName(p.makkah); p._mks = hkParts(p.makkah).parts.map(function (y) { return y.t.toUpperCase().replace(/\s+/g, ' ').trim(); });
            });
            var froms = [], months = [], mks = [];
            S.list.forEach(function (p) { var f = p._r[0]; if (f && froms.indexOf(f) < 0) { froms.push(f); } if (p._m && months.indexOf(p._m) < 0) { months.push(p._m); } p._mks.forEach(function (m) { if (m && mks.indexOf(m) < 0) { mks.push(m); } }); });
            froms.sort(); months.sort(); mks.sort();
            var F = S.f;
            if (!F) {
                var mc = mkGet().city || '';
                F = S.f = {from: (flt && flt.city && flt.city.split('-')[0]) || '', month: (flt && flt.month) || '', room: 'Sharing', /* HKFIX2 */ sort: 'date', hot: [], nb: 0, max: 0, n: 8};
            }
            var all = S.list.map(function (p) { return (p.pr || {})[F.room] || 0; }).filter(function (v) { return v > 0; });
            S.bkMin = all.length ? Math.min.apply(null, all) : 0; S.bkMax = all.length ? Math.max.apply(null, all) : 0;
            if (!F.max || F.max > S.bkMax) { F.max = S.bkMax; }
            var sel = function (id, lbl, opts) { return '<div class="bks1"><label for="' + id + '">' + lbl + '</label><select id="' + id + '">' + opts + '</select></div>'; };
            var op = function (v, t, on) { return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + t + '</option>'; };
            var bar = '<div class="bks">' + sel('bf-from', 'Flying from', op('', 'All cities', !F.from) + froms.map(function (f) { return op(f, esc(BK_CITY[f] || f), F.from === f); }).join('')) +
                sel('bf-month', 'Departure month', op('', 'Any month', !F.month) + months.map(function (m) { return op(m, BK_MF[+m.slice(5) - 1] + ' ' + m.slice(0, 4), F.month === m); }).join('')) +
                sel('bf-room', 'Room', ['Sharing', 'Double', 'Triple', 'Quad', 'Quint'].map(function (r) { return op(r, r === 'Sharing' ? 'Sharing' : r + ' room', F.room === r); }).join('')) +
                sel('bf-sort', 'Sort by', op('date', 'Departure date', F.sort === 'date') + op('price', 'Lowest price', F.sort === 'price')) + '</div>';
            var nbL = ['Any length', 'Up to 10 nights', '11 to 15 nights', '16 to 21 nights', '22 nights and more'];
            var side = '<div class="bkside"><div class="bkc"><h4>Makkah hotel</h4>' + mks.map(function (m) { return '<label class="bkck"><input type="checkbox" data-bfh="' + esc(m) + '"' + (F.hot.indexOf(m) >= 0 ? ' checked' : '') + '><span>' + esc(m) + ' <small style="color:#8a97b3">(' + S.list.filter(function (q) { return q._mks.indexOf(m) >= 0; }).length + ')</small></span></label>'; }).join('') + '</div>' +
                '<div class="bkc"><h4>Nights</h4>' + nbL.map(function (t, k) { return '<label class="bkck"><input type="radio" name="bfn" data-bfn="' + k + '"' + (F.nb === k ? ' checked' : '') + '><span>' + t + '</span></label>'; }).join('') + '</div>' +
                '<div class="bkc"><h4>Your budget, per person</h4><input type="range" id="bf-max" min="' + Math.floor(S.bkMin) + '" max="' + Math.ceil(S.bkMax) + '" step="1000" value="' + F.max + '" style="width:100%"><div class="bkbd">Up to PKR <b id="bf-maxv">' + fm(F.max) + '</b></div></div></div>';
            frame(1, 'Choose your package', 'Prices include visa, flight and hotels, per person.', '<div class="bkp">' + bar + '<div class="bkmain"><div class="bkl2">' + side + '</div><div class="bkres"><h2 id="bk-rc"></h2><div id="bk-gr"></div><div id="bk-mr"></div></div></div></div>');
            drawGrid();
        }

        function refreshBar() { drawGrid(); }

        function drawGrid() {
            var F = S.f, gr = ov.querySelector('#bk-gr');
            if (!gr) { return; }
            var rows = S.list.filter(function (p) {
                var pr = (p.pr || {})[F.room] || 0;
                return (!F.from || p._r[0] === F.from) && (!F.month || p._m === F.month) && (!F.hot.length || p._mks.some(function (m) { return F.hot.indexOf(m) >= 0; })) && (!F.nb || bkNb(p._n) === F.nb) && (!pr || pr <= F.max + 0.5);
            });
            rows.sort(function (a, b) { return F.sort === 'price' ? (((a.pr || {})[F.room] || 9e9) - ((b.pr || {})[F.room] || 9e9)) : (a.date < b.date ? -1 : (a.date > b.date ? 1 : (((a.pr || {})[F.room] || 9e9) - ((b.pr || {})[F.room] || 9e9)))); });
            var shown = rows.slice(0, F.n);
            var fl2 = function (x) { return esc(String(x || '').replace(/\s*>\s*/g, ' → ')); };
            gr.innerHTML = shown.map(function (p) {
                var pr = (p.pr || {})[F.room] || 0, rl = F.room;
                if (!pr) { var ks = Object.keys(p.pr || {}); if (ks.length) { ks.sort(function (a, b) { return p.pr[a] - p.pr[b]; }); rl = ks[0]; pr = p.pr[rl]; } }
                var a0 = p._r[0], a1 = p._r[p._r.length - 1], seats = p.seats || 0, RR2 = root() + 'client/custom/res/hotels/';
                var hx = function (nm, k) { var q = hkParts(nm).parts.filter(function (y) { return y.i >= 0; })[0]; if (!q) { return ''; } var h = HK_HOTELS[q.i], n = Math.min(h.to || h.from, h.from + k); return RR2 + h.f + '/' + n + '.jpg'; };
                var im = hx(p.makkah, 0); if (p._rs && (p.pr || {})[p._rs] > 0) { rl = p._rs; pr = p.pr[rl]; }
                var full = function (x) { return esc(String(x || '').replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim().toUpperCase()); };
                var lgo = (S.logos || {})[p.alogo || ''] || '', lname = esc(String(p.aname || p.airline || '').toUpperCase());
                var rm = ROOMS.filter(function (r) { return r !== 'Quint' || (p.pr || {}).Quint > 0; }).map(function (r) { var v = (p.pr || {})[r] || 0; return v ? '<button type="button" data-rsel="' + r + '" data-ri="' + p._i + '" class="' + (r === rl ? 'on' : '') + '">' + (r === rl ? '&#10003; ' : '') + r + '<b>' + fm(v) + '</b></button>' : '<button type="button" class="no" disabled>' + r + '<b>&mdash;</b></button>'; }).join('');
                return '<div class="bkrow fxr"><div class="bkph2"><div class="lg2">' + (lgo ? '<img alt="" src="' + lgo + '">' : '') + '<b>' + lname + '</b></div><div class="pc2" style="' + (im ? 'background-image:url(' + im + ')' : '') + '">' + (im ? '' : esc(p._mk)) + '</div></div><div class="bkmid"><h3>' + esc(BK_CITY[a0] || a0) + ' &rarr; ' + esc(BK_CITY[a1] || a1) + ' &middot; ' + esc(dtx(p.date)) + '</h3>' +
                    '<div class="bktg">' + (p._n ? '<span>' + p._n + ' nights</span>' : '') + '<span>Visa included</span></div>' +
                    ((p.fo || p.fi) ? '<div class="bkfl"><div>Out<b>' + fl2(p.fo) + '</b></div><div>Back<b>' + fl2(p.fi) + '</b></div></div>' : '') +
                    '<div class="hn3"><div><em>MAKKAH</em><span><b>' + full(p.makkah) + '</b>' + (p.mn ? '<small>' + p.mn + ' nights</small>' : '') + '</span></div><div><em>MADINAH</em><span><b>' + full(p.madinah) + '</b>' + (p.dn ? '<small>' + p.dn + ' nights</small>' : '') + '</span></div></div>' +
                    (seats > 0 && seats <= 10 ? '<div class="bkred">Only ' + seats + ' seat' + (seats === 1 ? '' : 's') + ' left</div>' : '') + '</div>' +
                    '<div class="bkpr"><div class="rm">' + rm + '</div><div><small style="display:block;text-align:right;margin-bottom:6px">You chose <b style="color:#0b2a5b">' + rl + '</b> &middot; <b style="color:#0b2a5b;font-size:15px">PKR ' + fm(pr) + '</b> per person' + (p._n ? ' &middot; about PKR ' + fm(pr / p._n) + ' per night' : '') + '</small><button type="button" class="bkbtn" data-sel="' + p._i + '" data-rx="' + rl + '">Book now &rarr;</button></div></div></div>';
            }).join('') + (shown.length ? '' : '<div class="bkc"><p style="margin:0">No packages match these choices. Change a filter or build your own package.</p></div>') +
                '<div class="bkrow bkown"><div class="bkmid"><h3>Want different hotels or nights?</h3><div>Pick your own flight, your Makkah and Madinah hotels and see the price live.</div></div><div class="bkpr" style="border:0"><button type="button" class="bkbtn" data-cu="1">Build my own package</button></div></div>';
            var rc = ov.querySelector('#bk-rc'); if (rc) { rc.textContent = rows.length + ' departure' + (rows.length === 1 ? '' : 's') + ' &middot; prices include visa, flight and hotels'; rc.innerHTML = rc.textContent; }
            var mr = ov.querySelector('#bk-mr');
            mr.innerHTML = rows.length > shown.length ? '<button type="button" class="bkbtn bkmore" data-more="1">Show more departures (' + (rows.length - shown.length) + ' more)</button>' : '';
        }

        /* step 1b: the hotel combinations of one departure */
        function showHotels(g, quiet) {
            var RR = root() + 'client/custom/res/hotels/', p0 = g.p0, n = (p0.mn || 0) + (p0.dn || 0);
            S.fromG = g;
            var pinS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#a8793a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>';
            var img = function (nm) { var x = hkParts(nm).parts.filter(function (y) { return y.i >= 0; })[0]; if (!x) { return '<span class="im0"></span>'; } var h = HK_HOTELS[x.i]; return '<span class="im" data-hp="' + x.i + '" title="See this hotel and its photos" style="background-image:url(' + RR + h.f + '/' + h.from + '.jpg)"></span>'; };
            var pins = function (nm) { return hkParts(nm).parts.filter(function (y) { return y.i >= 0; }).slice(0, 1).map(function (y) { return '<a class="mp" href="' + esc(HK_HOTELS[y.i].d) + '" target="_blank" rel="noopener" title="Open in Google Maps">' + pinS + '</a>'; }).join(''); };
            var nm = function (l, t, nt) { var hp = hkParts(t); return '<div class="hn2"><em>' + l + (nt ? ' &middot; ' + nt + ' nights' : '') + '</em><div><span>' + hp.parts.map(function (y) { return esc(y.t); }).join(' / ') + (hp.sim ? ' <i>or similar</i>' : '') + '</span>' + pins(t) + '</div></div>'; };
            var cards = g.items.map(function (q) {
                return '<div class="hc2"><div class="ph2">' + img(q.makkah) + img(q.madinah) + '</div><div class="hb2">' + nm('Makkah', q.makkah, q.mn) + nm('Madinah', q.madinah, q.dn) +
                    '<div class="pf"><span><small>' + (hkBuilder(q) ? 'Stay from' : 'Per person') + '</small>PKR <b>' + fm(hkBuilder(q) ? hkFromOf({items: [q]}).s : q._p) + '</b></span><button type="button" class="gb" data-hs="' + q._i + '">Select</button></div></div></div>';
            }).join('');
            frame(1, 'Choose your hotels', 'Pick the hotel combination for this departure. Tap a photo to see the hotel.',
                '<div class="fb">' + cuBan() + '</div><div class="sm3"><span class="dt">' + esc(dtx(p0.date)) + '</span><b>' + hkRouteHtml(p0, esc) + '</b><span>' + esc(p0.airline || '') + (n ? ' &middot; ' + n + ' nights' : '') + '</span><button type="button" class="chg" data-back="1">&larr; Change departure</button></div><div class="hg">' + cards + '</div>');
            if (!quiet) { hkPush('b', function () { S.fromG = null; showList(); }, root() + 'book'); }
        }

        /* ---------- custom package: Manage Groups flight + CRM Rate Card hotels, 2 or 3 stays of the customer's choice ---------- */
        var CUC = {ISB: 'Islamabad', LHE: 'Lahore', KHI: 'Karachi', PEW: 'Peshawar', MUX: 'Multan', SKT: 'Sialkot', UET: 'Quetta', LYP: 'Faisalabad', RYK: 'Rahim Yar Khan', GWD: 'Gwadar'};
        var CU_ROOMS = ['Double', 'Triple', 'Quad'], CU_BEDS = {Double: '2 people', Triple: '3 people', Quad: '4 people'};
        var CU_CITY = {MK: 'Makkah', MD: 'Madinah'};
        function cuGroup() { return ((S.cuCat || {}).groups || []).filter(function (x) { return x.id === (S.cu || {}).gid; })[0]; }
        function cuSegs() {
            var C = S.cu, o = C.first === 'MD' ? 'MK' : 'MD', l = [{c: C.first, n: C.n[0], h: C.h[0]}, {c: o, n: C.n[1], h: C.h[1]}];
            if (C.three) { l.push({c: C.first, n: C.n[2], h: C.h[2]}); }
            return l;
        }
        function cuSegText(withH) { return cuSegs().map(function (x) { return x.c + ':' + (withH ? x.h : '') + ':' + x.n; }).join(','); }
        function cuKey() { var C = S.cu; return [C.gid, C.room, cuSegText(false)].join('|'); }
        function cuAllH() { return cuSegs().every(function (x) { return x.h; }); }
        function cuQLive() {
            var C = S.cu, Q = cuAllH() ? (S.cuQ || {})[cuQKey()] : null;
            if ((!Q || Q.loading) && cuAllH() && S.cuLast && S.cuLast.ok && S.cuLast._k === cuKey() + '|' + cuSegText(true) + '|' + C.a + '.' + C.c + '.' + C.i) { return S.cuLast; }
            return Q;
        }
        function cuAdj(Q) {
            var C = S.cu;
            if (!Q || Q._tx === undefined || Q._tx === (C.tx || '')) { return 0; }
            var cur = ((Q.vehicles || []).filter(function (v) { return v.name === C.tr; })[0]) || (Q.vehicles || [])[0];
            if (!cur || !cur.ex) { return 0; }
            var sum = function (t) { var n = 0; ['x', 'y', 'r', 'm', 'd'].forEach(function (o) { if (String(t || '').indexOf(o) >= 0 && cur.ex[o]) { n += +cur.ex[o]; } }); return n; };
            return sum(C.tx) - sum(Q._tx);
        }
        function cuQKey() { var C = S.cu; return cuKey() + '|' + cuSegText(true) + '|' + (C.tr || '') + '|' + (C.tx || '') + '|' + C.a + '.' + C.c + '.' + C.i; }
        function cuPhoto(nm) {
            var x = hkParts(nm).parts.filter(function (y) { return y.i >= 0; })[0];
            if (!x) { return '<span class="cut0"></span>'; }
            var h = HK_HOTELS[x.i];
            return '<span class="cut" style="background-image:url(' + root() + 'client/custom/res/hotels/' + h.f + '/' + h.from + '.jpg)"></span>';
        }
        function cuBan() { return '<div class="cuban"><span>Want your own date, hotels and flight?</span><button type="button" class="gb" data-cu="1">Create custom package</button></div>'; }
        function cuPx(k, lbl, sub, v) { return '<div class="cn"><div>' + lbl + '<small>' + sub + '</small></div><div class="st"><button type="button" data-cpx="' + k + '-">&minus;</button><b>' + v + '</b><button type="button" data-cpx="' + k + '+">+</button></div></div>'; }
        function cuGet(url, done) { fetch(AG() ? '?entryPoint=agentCustom' + url : root() + '?entryPoint=publicCustom' + url, AG() ? {credentials: 'same-origin', cache: 'no-store'} : undefined).then(function (r) { return r.json(); }).then(done).catch(function () { done(null); }); }
        function cuFetch() {
            var C = S.cu;
            if (!C.gid) { return; }
            S.cuCards = S.cuCards || {}; S.cuQ = S.cuQ || {};
            var k = cuKey(), qk = cuQKey();
            if (!S.cuCards[k]) {
                S.cuCards[k] = {loading: 1};
                cuGet('&cards=1&gid=' + encodeURIComponent(C.gid) + '&s=' + encodeURIComponent(cuSegText(false)) + '&room=' + encodeURIComponent(C.room), function (j) {
                    S.cuCards[k] = (j && j.length) ? j : [];
                    if (S.cu && cuKey() === k && ov.querySelector('.bkp')) { drawCustom(true); }
                });
            }
            if (cuAllH() && !S.cuQ[qk]) {
                S.cuQ[qk] = {loading: 1}; var tx0 = C.tx || '', k0 = cuKey() + '|' + cuSegText(true) + '|' + C.a + '.' + C.c + '.' + C.i;
                cuGet('&quote=1&gid=' + encodeURIComponent(C.gid) + '&s=' + encodeURIComponent(cuSegText(true)) + '&room=' + encodeURIComponent(C.room) + '&tr=' + encodeURIComponent(C.tr || '') + '&tx=' + encodeURIComponent(C.tx || '') + '&a=' + C.a + '&c=' + C.c + '&i=' + C.i, function (j) {
                    S.cuQ[qk] = j || {ok: false, message: 'Prices are not available right now. Please try again.'}; if (j && j.ok) { j._tx = tx0; j._k = k0; S.cuLast = j; } /* HKSTATIC */
                    var same = S.cu && cuQKey() === qk;
                    if (same && !S.cu.tr && j && j.ok && j.trName) { S.cu.tr = j.trName; S.cuQ[cuQKey()] = j; }
                    if (same && ov.querySelector('.bkp')) { drawCustom(true); }
                });
            }
        }
        function showCustom() {
            S.cu = S.cu || {from: '', gid: '', first: 'MK', three: 0, n: [1, 1, 1], h: ['', '', ''], room: 'Triple', tr: '', tx: '', a: 1, c: 0, i: 0, dep: '', flex: 1, near: 0, step: 'search', focus: 0, day: ''};
            hkPush('b', function () { S.cuBack = 1; showList(); }, root() + 'book');
            if (S.cuCat) { drawCustom(true); return; }
            frame(1, 'Create your own package', 'Loading open flights...', '<div class="gr"><div class="cd"><p>Loading...</p></div></div>');
            cuGet('', function (j) { S.cuCat = j && j.groups ? j : {groups: [], mk: [], md: [], vehicles: []}; drawCustom(true); });
        }
        /* ---------- custom package screens: 1 search, 2 flights, 3 trip + hotels, 4 transport + bill ---------- */
        var BS_BEDS = {Double: 2, Triple: 3, Quad: 4};
        var BS_WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        function bsAdd(d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
        function bsWd(d) { return BS_WD[new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + dtx(d); }
        function bsPills(n) { /* HKTABS: Flights, Stays, Transfers, Ziyarat */
            var C = S.cu, tab = n <= 2 ? 1 : (n === 3 ? 2 : (n === 4 ? 3 : 4)), Q = cuQLive();
            var T = [['Flights', C.gid ? 'flights' : 'search', !!C.gid], ['Stays', 'plan', cuAllH()], ['Transfers', 'bill', !!(Q && Q.ok && C.tr && C.trSeen)], ['Ziyarat', 'zy', (C.tx || '').indexOf('m') >= 0 || (C.tx || '').indexOf('d') >= 0]];
            var tot = Q && Q.ok ? '<span class="tot">YOUR PACKAGE &middot; PKR ' + fm(Math.max(0, Q.total + cuAdj(Q) - (C.promo ? C.promo.disc : 0))) + '</span>' : (C.gid ? '<span class="tot" style="visibility:hidden">&nbsp;</span>' : '');
            var H = [['Pick your flight', 'Choose your airport and dates. If your exact date has no flight we show the nearby days.'], ['Choose your hotels', 'Makkah and Madinah. Prices are per room, per night.'], ['Transfers', 'Your Jeddah airport to hotel bus is already included in the visa price. Add other moves here.'], ['Visit the holy places', 'Add guided ziyarat tours in Makkah and Madinah.']][tab - 1];
            if (tab === 3) { C.trSeen = 1; }
            var R = root() + 'client/custom/res/login/', im = tab % 2 ? ['hotel-makkah.jpg', 'hotel-madinah.jpg'] : ['hotel-madinah.jpg', 'hotel-makkah.jpg'];
            return '<div class="bkt">' + T.map(function (x, k) { return '<button type="button" data-cstep="' + x[1] + '" class="' + (k + 1 === tab ? 'on' : '') + (x[2] ? ' ok' : '') + '">' + x[0] + '<small>' + (x[2] ? '&#10003;' : 'STEP ' + (k + 1)) + '</small></button>'; }).join('') + tot + '</div>' +
                '<div class="bkim"><div class="t"><b>' + H[0] + '</b><span>' + H[1] + '</span><em>FREE BUS JEDDAH &rarr; HOTEL</em><em>UMRAH VISA INCLUDED</em></div><i style="background-image:url(' + R + im[0] + ')"></i><i style="background-image:url(' + R + im[1] + ')"></i></div>';
        }
        function bsWa() { return waNum ? '<a class="wa" style="margin-top:12px" href="https://wa.me/' + waNum + '" target="_blank" rel="noopener">' + waIco + 'Not sure? Chat with us on WhatsApp</a>' : ''; }
        function bsGuestsTxt() { var C = S.cu, n = C.a + C.c + C.i; return n + ' guest' + (n === 1 ? '' : 's') + ' &middot; ' + Math.max(1, Math.ceil((C.a + C.c) / BS_BEDS[C.room])) + ' ' + C.room.toLowerCase() + ' room' + (Math.ceil((C.a + C.c) / BS_BEDS[C.room]) > 1 ? 's' : ''); }

        function drawCustom(keep) {
            var C = S.cu, keepY = ov.scrollTop, CAT = S.cuCat || {groups: [], mk: [], md: []};
            if (CU_ROOMS.indexOf(C.room) < 0) { C.room = 'Triple'; }
            if (!CAT.groups.length) {
                frame(1, 'Build your own package', 'Open flights are being added.', '<div class="bkp"><div class="bkc"><p style="margin:0 0 14px">There are no open flights for custom packages right now. Message us and we will arrange one for you.</p>' + bsWa() + '</div></div>');
                return;
            }
            var step = C.step || 'search';
            if (step !== 'search' && !cuGroup() && step !== 'flights') { step = C.step = 'flights'; }
            if (step === 'search') { bsSearch(); } else if (step === 'flights') { bsFlights(); } else if (step === 'bill' || step === 'zy') { bsBill(); } else { bsPlan(); }
            if (keep) { ov.scrollTop = keepY; }
        }

        function bsSearch() {
            var C = S.cu, D = S.cuCat.groups, froms = [];
            D.forEach(function (g) { if (froms.indexOf(g.from) < 0) { froms.push(g.from); } });
            froms.sort();
            if (froms.indexOf(C.from) < 0) { C.from = froms[0]; C.gid = ''; }
            if (!C.dep) { var ds = D.filter(function (g) { return g.from === C.from; }).map(function (g) { return g.out; }).sort(); C.dep = ds[0] || new Date().toISOString().slice(0, 10); }
            var op = function (v, t, on) { return '<option value="' + esc(v) + '"' + (on ? ' selected' : '') + '>' + t + '</option>'; };
            var bar = '<div class="bks"><div class="bks1"><label for="bs-from">Flying from</label><select id="bs-from">' + froms.map(function (f) { return op(f, esc(CUC[f] || f) + ' (' + f + ')', f === C.from); }).join('') + '</select>' +
                '<label class="bsck"><input type="checkbox" id="bs-near"' + (C.near ? ' checked' : '') + '> Include nearby airports</label></div>' +
                '<div class="bks1"><label for="bs-dep">Departure date</label><input type="date" id="bs-dep" value="' + esc(C.dep) + '" min="' + new Date().toISOString().slice(0, 10) + '">' +
                '<label class="bsck"><input type="checkbox" id="bs-flex"' + (C.flex ? ' checked' : '') + '> Flexible, show 3 days either side</label></div>' +
                '<div class="bks1"><label>Guests</label><div style="font-size:15px;font-weight:700;padding:3px 0">' + bsGuestsTxt() + '</div><label class="bsck"><a href="#" data-cgt="1">Change guests</a></label></div>' +
                '<div class="bks1"><label for="bs-room">Room type</label><select id="bs-room">' + CU_ROOMS.map(function (r) { return op(r, r + ' room (' + BS_BEDS[r] + ' people)', C.room === r); }).join('') + '</select></div>' +
                '<div class="bks1 bsgo"><button type="button" class="bkbtn" data-cstep="flights">Search flights</button></div></div>';
            var gp = S.cuGt ? '<div class="bkc">' + cuPx('a', 'Adults', '12 years and above', C.a) + cuPx('c', 'Children', '2 to 11 years', C.c) + cuPx('i', 'Infants', 'Under 2 years', C.i) + '</div>' : '';
            frame(1, 'Plan your Umrah in one minute', 'Choose your airport and dates. We show every flight, then your hotels per night, with the full bill.',
                '<div class="bkp">' + bsPills(1) + bar + gp + '<div class="bkmain" style="margin-top:6px"><div class="bkc" style="flex:1"><h3>Pick your own date</h3><div class="bksub" style="margin:0">Any open flight, any hotel. The price is shown live.</div></div><div class="bkc" style="flex:1"><h3>Everything is shown</h3><div class="bksub" style="margin:0">Flight, visa, each hotel per night, transport and the total. No hidden items.</div></div>' +
                '<div class="bkc" style="flex:1"><h3>Ready group packages</h3><div class="bksub" style="margin:0 0 8px">Fixed departures with the hotels already chosen.</div><button type="button" class="bkbtn" data-cfx="1">See fixed departures</button></div></div>' + bsWa() + '</div>');
        }

        function bsFlights() {
            var C = S.cu, D = S.cuCat.groups, n = Math.max(1, C.a + C.c), lo = C.flex ? bsAdd(C.dep, -3) : C.dep, hi = C.flex ? bsAdd(C.dep, 3) : C.dep;
            var inWin = D.filter(function (g) { return (C.near || g.from === C.from) && g.out >= lo && g.out <= hi && g.seats >= n; }).sort(function (a, b) { return a.out < b.out ? -1 : (a.out > b.out ? 1 : a.fare - b.fare); });
            var days = [], k;
            for (k = lo; k <= hi; k = bsAdd(k, 1)) { days.push(k); }
            var strip = days.map(function (d) {
                var f = inWin.filter(function (g) { return g.out === d; }).map(function (g) { return g.fare; });
                var mn = f.length ? Math.min.apply(null, f) : 0;
                return '<div class="bsd' + (C.day === d ? ' on' : '') + (mn ? '' : ' off') + '"' + (mn ? ' data-cday="' + d + '"' : '') + '>' + BS_WD[new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + (+d.slice(8)) + ' ' + MN[+d.slice(5, 7) - 1] + '<b>' + (mn ? 'PKR ' + fm(mn) : '&mdash;') + '</b></div>';
            }).join('');
            var list = inWin.filter(function (g) { return !C.day || g.out === C.day; });
            var rows = list.map(function (x) {
                var t = x.trip || {}, f = function (no, a, b) { return no || a || b ? esc(no) + ' ' + esc(a) + (b ? ' &rarr; ' + esc(b) : '') : ''; };
                var sc = String(x.sector || '').split('-');
                return '<div class="bsfl"><div class="d">' + esc(bsWd(x.out)) + '</div><div class="m"><b>' + esc(x.from) + ' ' + esc(t.outDep || '') + ' &rarr; ' + esc(sc[sc.length - 1] || 'JED') + ' ' + esc(t.outArr || '') + '</b> &middot; ' + esc(t.outNo || '') + ' &middot; ' + esc(x.airline || 'Flight') + (x.from !== C.from ? ' &middot; <em>nearby airport</em>' : '') +
                    '<br>Back ' + esc(bsWd(x['in'])) + ' &middot; ' + (f(t.inNo, t.inDep, t.inArr) || '') + (x.bag ? ' &middot; ' + esc(x.bag) + ' kg bag' : '') + (x.seats <= 10 ? '<br><span class="bkred">Only ' + x.seats + ' seat' + (x.seats === 1 ? '' : 's') + ' left</span>' : '') + '</div>' +
                    '<div class="p"><small>Flight, per person</small><big>PKR ' + fm(x.fare) + '</big><button type="button" class="bkbtn" data-cg="' + esc(x.id) + '">Select this flight</button></div></div>';
            }).join('');
            var head = '<div class="bkc bsq"><div><b>' + esc(CUC[C.from] || C.from) + ' (' + esc(C.from) + ')' + (C.near ? ' and nearby' : '') + '</b> &middot; ' + esc(dtx(C.dep)) + (C.flex ? ' &plusmn; 3 days' : '') + ' &middot; ' + bsGuestsTxt() + '</div><button type="button" class="bkbtn" style="width:auto;padding:8px 18px" data-cstep="search">Change</button></div>';
            frame(1, 'Choose your flight', 'Flights, seats and prices are live.', '<div class="bkp">' + bsPills(2) + head + (days.length > 1 ? '<div class="bsdays">' + strip + '</div>' : '') + (C.day ? '<div style="margin:-4px 0 10px"><a href="#" data-cday="">Show all days</a></div>' : '') +
                (rows || '<div class="bkc"><p style="margin:0 0 12px">No open flight for these dates and guests. Try another date, tick &ldquo;nearby airports&rdquo; or message us.</p>' + bsWa() + '</div>') +
                '<div class="bkc bkown"><b>Prefer a ready group package?</b> <a href="#" data-cfx="1">See fixed departures</a></div></div>');
        }

        function bsDates(Q, g, segs) {
            var d = Q && Q.ok && Q.arrive ? Q.arrive : g.out, out = [];
            segs.forEach(function (sg) { out.push([d, bsAdd(d, sg.n)]); d = bsAdd(d, sg.n); });
            return out;
        }

        function bsPlan() {
            var C = S.cu, g = cuGroup(), CAT = S.cuCat, segs = cuSegs(), cards = (S.cuCards || {})[cuKey()], ready = cards && !cards.loading, Q = cuAllH() ? (S.cuQ || {})[cuQKey()] : null;
            var beds = BS_BEDS[C.room], gn = C.a + C.c + C.i, rooms = Math.max(1, Math.ceil((C.a + C.c) / beds)), t0 = g.trip || {};
            var offers = function (h) { return h.rooms.indexOf(C.room) >= 0 && hkFind(h.name) >= 0; };
            segs.forEach(function (sg, k) {
                var list = (sg.c === 'MK' ? CAT.mk : CAT.md).filter(offers), pr = ready && cards[k] ? cards[k] : {};
                if (ready) { list = list.filter(function (h) { return pr[h.id] > 0; }); if (!list.filter(function (h) { return h.id === C.h[k]; }).length) { C.h[k] = list.length ? list[0].id : ''; } }
            });
            if (!(C.focus >= 0 && C.focus < segs.length)) { C.focus = 0; }
            var dts = bsDates(Q, g, segs);
            var flight = '<div class="bkc bsq"><div><b>' + esc(g.airline || 'Flight') + ' &middot; ' + esc(C.from) + ' &rarr; ' + esc(String(g.sector).split('-').pop()) + '</b><br>Go ' + esc(bsWd(g.out)) + (t0.outDep ? ' &middot; ' + esc(t0.outNo || '') + ' ' + esc(t0.outDep) + ' &rarr; ' + esc(t0.outArr || '') : '') + '<br>Back ' + esc(bsWd(g['in'])) + (t0.inDep ? ' &middot; ' + esc(t0.inNo || '') + ' ' + esc(t0.inDep) + ' &rarr; ' + esc(t0.inArr || '') : '') + '</div><button type="button" class="bkbtn" style="width:auto;padding:8px 18px" data-cstep="flights">Change flight</button></div>';
            var guests = '<div class="bkc"><h3>Guests and room</h3>' + cuPx('a', 'Adults', '12 years and above', C.a) + cuPx('c', 'Children', '2 to 11 years', C.c) + cuPx('i', 'Infants', 'Under 2 years', C.i) +
                '<div class="bkrm" style="margin-top:12px">' + CU_ROOMS.map(function (r) { return '<button type="button" data-crm="' + r + '" class="' + (r === C.room ? 'on' : '') + '">' + r + ' room<b>' + BS_BEDS[r] + ' people</b></button>'; }).join('') + '</div><div class="bksub" style="margin:8px 0 0">' + bsGuestsTxt() + '. Hotel prices are per room, per night.</div></div>';
            var tl = '<div class="tl"><div class="st fx"><small>Arrive</small><b>Jeddah</b><small>' + esc(dtx(dts[0][0])) + '</small></div>' + segs.map(function (sg, k) {
                return '<div class="st' + (k === C.focus ? ' on' : '') + '" data-cfocus="' + k + '"><small>Stay ' + (k + 1) + ' &middot; ' + esc(dtx(dts[k][0])) + ' to ' + esc(dtx(dts[k][1])) + '</small><b>' + CU_CITY[sg.c] + '</b><div class="nn"><u data-cnn="' + k + '-">&minus;</u> ' + sg.n + ' night' + (sg.n === 1 ? '' : 's') + ' <u data-cnn="' + k + '+">+</u></div></div>';
            }).join('') + (C.three ? '<button type="button" class="add" data-cpl="' + C.first + '0">Remove last stay</button>' : '<button type="button" class="add" data-cpl="' + C.first + '1">+ Add another stay</button>') + '<div class="st fx" style="border:0"><small>Fly home</small><b>Jeddah</b><small>' + esc(dtx(g['in'])) + '</small></div></div>';
            var first = '<a class="swp" data-cpl="' + (C.first === 'MK' ? 'MD' : 'MK') + (C.three ? 1 : 0) + '">&#8645; Swap order: ' + (C.first === 'MK' ? 'Madinah' : 'Makkah') + ' first</a>';
            var sg = segs[C.focus], k = C.focus, list = (sg.c === 'MK' ? CAT.mk : CAT.md).filter(offers), pr = ready && cards[k] ? cards[k] : {};
            if (ready) { list = list.filter(function (h) { return pr[h.id] > 0; }); }
            var chosen = list.filter(function (h) { return h.id === C.h[k]; })[0];
            var cards2 = list.length ? list.map(function (h) {
                var hx = HK_HOTELS[hkFind(h.name)], on = h.id === C.h[k], pn = ready ? Math.round(pr[h.id] / sg.n * beds) : 0, po = ready && pr[h.id + '~'] ? Math.round(pr[h.id + '~'] / sg.n * beds) : 0;
                return '<div class="bkh' + (on ? ' on' : '') + '" data-chs="' + k + ':' + esc(h.id) + '"><span class="bkph" style="background-image:url(' + root() + 'client/custom/res/hotels/' + hx.f + '/' + hx.from + '.jpg)"></span><div class="bkhm"><b>' + esc(h.name) + '</b><span>' + esc(hx.a + (hx.t ? ' · ' + hx.t : '')) + '</span><a class="mp" href="' + esc(hx.d) + '" target="_blank" rel="noopener">View on map</a></div><div class="bkhp">' + (on ? '<em>Selected</em>' : '') +
                    (ready ? (po ? '<span class="ofb">-' + (h.off || Math.round((1 - pn / po) * 100)) + '%</span><s class="ofo">PKR ' + fm(po) + '</s>' : '') + '<big>PKR ' + fm(pn) + '</big><small>per room, per night</small><small><b>PKR ' + fm(pn * sg.n * rooms) + '</b> for ' + sg.n + ' night' + (sg.n === 1 ? '' : 's') + (rooms > 1 ? ', ' + rooms + ' rooms' : '') + '</small>' : '<small>...</small>') + '</div></div>';
            }).join('') : '<div class="nt">' + (ready ? 'No ' + CU_CITY[sg.c] + ' hotel has a ' + C.room + ' rate for these dates. Try another room type or nights.' : 'Loading hotel prices...') + '</div>';
            var cx = chosen ? HK_HOTELS[hkFind(chosen.name)] : null, mq = (chosen ? chosen.name + ' ' + (cx ? cx.a : '') : (sg.c === 'MK' ? 'Masjid Al Haram' : 'Al Masjid an Nabawi')) + ' ' + CU_CITY[sg.c] + ' Saudi Arabia';
            var split = '<div class="bkc"><h3>Choose your hotel in ' + CU_CITY[sg.c] + ' <span class="bksub" style="display:inline;margin:0 0 0 6px;font-weight:400">' + C.room + ' room &middot; ' + gn + ' guest' + (gn === 1 ? '' : 's') + ' &middot; ' + sg.n + ' night' + (sg.n === 1 ? '' : 's') + '</span></h3><div class="bsplit"><div class="bslst">' + cards2 + '</div><div class="bsmap"><iframe class="cmap" loading="lazy" title="Map" src="https://maps.google.com/maps?q=' + encodeURIComponent(mq) + '&output=embed"></iframe><div class="bksub" style="margin:6px 0 0">' + esc(chosen ? chosen.name : CU_CITY[sg.c]) + '</div></div></div></div>';
            var bar;
            if (!cuAllH() || !Q || Q.loading) { bar = '<div><b>' + (cuAllH() ? 'Calculating your price...' : 'Choose a hotel for every stay') + '</b><br><span class="bksub" style="margin:0;color:#cfd9ee">' + bsGuestsTxt() + '</span></div><div></div>'; }
            else if (!Q.ok) { bar = '<div><b>' + esc(Q.message || 'Price not available. Please choose another hotel or room type.') + '</b></div><div></div>'; }
            else { bar = '<div>Trip total so far<br><span class="bksub" style="margin:0;color:#cfd9ee">Flights, visa, hotels and the airport transfer</span></div><div style="text-align:right"><big>PKR ' + fm(Q.total) + '</big><br><button type="button" class="bkbtn" style="display:inline-block;margin-top:6px;padding:9px 22px" data-cstep="bill">Continue</button></div>'; }
            var side = '<div class="fxl">Arrive Jeddah &middot; ' + esc(dtx(dts[0][0])) + '</div>' + segs.map(function (sx, kk) {
                var hh = (sx.c === 'MK' ? CAT.mk : CAT.md).filter(function (x) { return x.id === C.h[kk]; })[0], hz = hh ? HK_HOTELS[hkFind(hh.name)] : null, pz = ready && cards[kk] && hh ? Math.round(cards[kk][hh.id] / sx.n * beds) : 0;
                return '<div class="bss' + (kk === C.focus ? ' on' : '') + '" data-cfocus="' + kk + '"><span class="nn"><em>NIGHTS</em><u data-cnn="' + kk + '-">&minus;</u><strong>' + sx.n + '</strong><u data-cnn="' + kk + '+">+</u></span><small>STAY ' + (kk + 1) + ' &middot; ' + esc(dtx(dts[kk][0])) + ' to ' + esc(dtx(dts[kk][1])) + '</small><b>' + CU_CITY[sx.c] + '</b>' +
                    '<div class="pk">' + (hz ? '<i style="background-image:url(' + root() + 'client/custom/res/hotels/' + hz.f + '/' + hz.from + '.jpg)"></i><span>' + esc(hh.name) + (pz ? ' &middot; PKR ' + fm(pz) : '') + '</span>' : '<span>Choose a hotel &rarr;</span>') + '</div></div>';
            }).join('') + (C.three ? '<button type="button" class="add" data-cpl="' + C.first + '0">Remove last stay</button>' : '<button type="button" class="add" data-cpl="' + C.first + '1">+ Add another stay</button>') + '<div class="fxl" style="margin-top:8px">Fly home &middot; ' + esc(dtx(g['in'])) + '</div>' + first;
            var ln = '<div class="bsln"><span>&#9992; <b>' + esc(g.airline || 'Flight') + ' &middot; ' + esc(C.from) + ' &rarr; ' + esc(String(g.sector).split('-').pop()) + '</b></span><span>' + esc(dtx(g.out)) + ' &rarr; ' + esc(dtx(g['in'])) + '</span><span>' + bsGuestsTxt() + ' &middot; <b>' + C.room + '</b></span><a data-cgt2="1">Change guests and room</a><a class="r" data-cstep="flights">Change flight</a></div>' + (S.cuG2 ? guests : '');
            var mainC = '<h3>Hotels in ' + CU_CITY[sg.c] + ' <span class="bksub" style="display:inline;margin:0 0 0 6px;font-weight:400">' + C.room + ' room &middot; ' + sg.n + ' night' + (sg.n === 1 ? '' : 's') + ' &middot; per room, per night</span></h3><div class="bslst">' + cards2 + '</div>';
            frame(1, 'Build your trip', 'Tap a stay, then choose its hotel.', '<div class="bkp">' + bsPills(3) + ln + '<div class="bs2"><div class="sd">' + side + '</div><div class="mn">' + mainC + '</div></div><div class="bsbill">' + bar + '</div></div>'); /* HKSTAYS */
            cuFetch();
        }

        function bsBill() {
            var C = S.cu, g = cuGroup(), Q = cuQLive(), CAT = S.cuCat, segs = cuSegs(), stale = !!(Q && Q !== (S.cuQ || {})[cuQKey()]);
            var zy = C.step === 'zy', back = '';
            if (!Q || Q.loading || !Q.ok) {
                frame(1, 'Transport and bill', 'Almost there.', '<div class="bkp">' + bsPills(zy ? 5 : 4) + back + '<div class="bkc">' + (!cuAllH() ? '<p style="margin:0 0 12px">Choose a hotel for every stay first. Your transfers and ziyarat will open here.</p><button type="button" class="bkbtn" style="width:auto;padding:8px 18px" data-cstep="plan">Go to Stays</button>' : !Q || Q.loading ? 'Calculating your price...' : '<div class="er" style="display:block">' + esc(Q.message || 'Price not available.') + '</div>') + '</div></div>');
                cuFetch();
                return;
            }
            var vp = {}, vh = Q.vehicles || [];
            vh.forEach(function (v) { vp[v.name] = v; });
            var cur = vp[C.tr] || vp[Q.trName], np = C.a + C.c + C.i, pay = C.a + C.c, XL = {x: 'Makkah hotel to Madinah hotel', y: 'Madinah hotel to Makkah hotel', r: 'Madinah hotel to Jeddah airport', m: 'Makkah Ziyarat', d: 'Madinah Ziyarat'};
            if (segs[0].c === 'MD') { XL.x = 'Madinah hotel to Makkah hotel'; XL.y = 'Makkah hotel to Madinah hotel'; }
            XL.r = segs[segs.length - 1].c === 'MD' ? 'Madinah hotel to Jeddah airport' : 'Makkah hotel to Jeddah airport'; /* HKP41 */
            var busV = vh.filter(function (v) { return !v.shared; })[0], privV = vh.filter(function (v) { return v.shared; }), csOn = !!C.cs && !(cur && cur.shared);
            var csSum = busV && busV.ex ? ['x', 'y', 'r'].reduce(function (n, o) { return n + (+busV.ex[o] || 0); }, 0) : 0;
            var vchips = vh.map(function (v) { return '<button type="button" data-ctr="' + esc(v.name) + '" class="' + (C.tr === v.name ? 'on' : '') + '">' + esc(v.name) + '<b>PKR ' + fm(v.base) + (v.shared ? (v.count > 1 ? ' for ' + v.count + ' vehicles' : ' per vehicle') : ' per person') + '</b></button>'; }).join('');
            var xl = '';
            (zy ? ['m', 'd'] : ['x', 'y', 'r']).forEach(function (o) {
                if (cur && cur.ex && cur.ex[o]) { var on = (C.tx || '').indexOf(o) >= 0 || (csOn && !zy), dis = csOn && !zy; xl += '<div class="opt' + (on ? ' on' : '') + (dis ? ' dis' : '') + '"' + (dis ? '' : ' data-ctx="' + o + '"') + '><div class="cb">' + (on ? '&#10003;' : '') + '</div><div class="t"><b>' + XL[o] + '</b>' + (dis ? '<small style="display:block;color:#6b7b99">Included in the complete sector</small>' : '') + '</div><div class="p">' + (dis ? 'included' : '+ PKR ' + fm(cur.ex[o])) + '</div></div>'; }
            });
            var L = function (a, b, sub) { return '<div class="ln"><span>' + a + (sub ? '<br><small>' + sub + '</small>' : '') + '</span><span>' + b + '</span></div>'; };
            var bl = L('Flights &times; ' + np, 'PKR ' + fm(Q.flight), 'PKR ' + fm(g.fare) + ' each, ' + esc(g.airline || '')) + (cur && cur.shared ? L('Visa &times; ' + np, 'PKR ' + fm(Q.visa), 'Visa only for your nights') + L(esc(cur.name) + ' &times; ' + (cur.count || 1), 'PKR ' + fm(cur.base), 'Jeddah airport to hotel. One price for the whole vehicle') : L('Visa &times; ' + np, 'PKR ' + fm(Q.visa + (cur ? cur.base : 0)), 'Includes the Jeddah airport to hotel bus'));
            (Q.lines || []).forEach(function (l, k) {
                var sg = segs[k], beds = BS_BEDS[C.room], rooms = Math.max(1, Math.ceil(pay / beds)), nm = Math.round((l.pp || 0) / (sg ? sg.n : 1) * beds);
                bl += L(esc(String(l.label).split(' · ')[0]) + ' &middot; ' + (sg ? CU_CITY[sg.c] : ''), (l.old ? '<s style="color:#c0392b;font-weight:400;margin-right:6px">PKR ' + fm(l.old * pay) + '</s>' : '') + 'PKR ' + fm((l.pp || 0) * pay), rooms + ' ' + C.room.toLowerCase() + ' room' + (rooms > 1 ? 's' : '') + ' &times; ' + (sg ? sg.n : '') + ' night' + (sg && sg.n === 1 ? '' : 's') + ' &times; PKR ' + fm(nm));
            });
            if (cur) {
                ['x', 'y', 'r', 'm', 'd'].forEach(function (o) { if ((C.tx || '').indexOf(o) >= 0 && cur.ex && cur.ex[o]) { bl += L(XL[o], 'PKR ' + fm(cur.ex[o])); } });
            }
            if (Q.save > 0) { bl += '<div class="ln" style="color:#1f7a3a"><span><b>Hotel offer, you save</b></span><span><b>PKR ' + fm(Q.save) + '</b></span></div>'; }
            if (Q.other > 0) { bl += L('Service charges', 'PKR ' + fm(Q.other)); }
            if (C.promo) { bl += '<div class="ln" style="color:#1f7a3a"><span>Promo ' + esc(C.promo.code) + '</span><span>- PKR ' + fm(C.promo.disc) + '</span></div>'; }
            var total = Math.max(0, Q.total + cuAdj(Q) - (C.promo ? C.promo.disc : 0));
            frame(1, zy ? 'Ziyarat' : 'Transfers', 'Check every item, then continue with your guest details.', '<div class="bkp">' + bsPills(zy ? 5 : 4) + '<div class="bkmain"><div class="bkl">' +
                '<div class="bkc"><h3>' + (zy ? 'Add ziyarat tours (optional)' : 'Transfers') + '</h3><div class="bksub">' + (zy ? 'Guided visits to the holy places. Tick the ones you want.' : 'Choose how your group travels from Jeddah airport. A private vehicle is one price for the whole vehicle, not per person.') + '</div>' +
                (zy || !busV ? '' : '<div class="trm' + (!csOn && !(cur && cur.shared) ? ' on' : '') + '" data-cmode="std"><div class="rd"></div><div><b>Standard bus</b><small>Jeddah airport to your hotel, shared bus. Already included in your visa line</small></div><div class="pp">PKR ' + fm(busV.base) + '<small><br>' + np + ' guest' + (np === 1 ? '' : 's') + '</small></div></div>' +
                    (csSum > 0 ? '<div class="trm' + (csOn ? ' on' : '') + '" data-cmode="cs"><div class="rd"></div><div><b>Complete sector by bus</b><small>Every move of your trip by bus: airport, hotel to hotel, and back to the airport</small></div><div class="pp">PKR ' + fm(busV.base + csSum) + '<small><br>' + np + ' guest' + (np === 1 ? '' : 's') + '</small></div></div>' : '') +
                    privV.map(function (v) { return '<div class="trm' + (cur && cur.name === v.name && cur.shared ? ' on' : '') + '" data-cmode="v:' + esc(v.name) + '"><div class="rd"></div><div><b>Private ' + esc(String(v.name).replace(/\s*\(.*\)\s*$/, '').toLowerCase().replace(/(^|\s)\S/g, function (m) { return m.toUpperCase(); })) + '</b><small>Jeddah airport to your hotel. ' + (v.count > 1 ? v.count + ' vehicles for your group' : 'One vehicle, one price for the whole vehicle') + '</small></div><div class="pp">PKR ' + fm(v.base) + '<small><br>' + (v.count > 1 ? 'for ' + v.count + ' vehicles' : 'per vehicle') + '</small></div></div>'; }).join('')) +
                (zy || !xl ? '' : '<div class="hd2">OPTIONAL EXTRA MOVES (BY BUS)</div>') + (xl || '<div class="nt">Nothing to add here for your trip.</div>') +
                (zy ? '' : '<button type="button" class="bkbtn" style="width:auto;padding:9px 20px;margin-top:12px" data-cstep="zy">Next: Ziyarat &rarr;</button>') + '</div>' +
                '<div class="bkc" id="cu-pr">' + cuPromoBox() + '</div></div>' +
                '<div class="bkr"><div class="bkc" style="margin:0"><h3>Your bill</h3>' + bl + '<div class="tt"><span>Total</span><b>PKR ' + fm(total) + '</b></div><div class="bksub" style="margin:8px 0">Hotels are counted from ' + esc(dtx(Q.arrive)) + '. Pay online after you send your request. Seats are confirmed when the payment is verified.</div><button type="button" class="bkbtn" id="cu-go"' + (stale ? ' disabled style="opacity:.55"' : '') + '>' + (stale ? 'Updating price...' : 'Continue to guest details &rarr;') + '</button>' + bsWa() + '</div></div></div></div>');
            cuFetch(); /* HKFETCH */
        }

        function cuPromoBox() {
            var C = S.cu;
            if (AG()) { return ''; }
            if (C.promo) { return '<div class="pm ok"><span>&#10003; Code <b>' + esc(C.promo.code) + '</b> applied</span><a href="#" data-cprx="1">Remove</a></div>'; }
            return '<div class="pm"><label>Have a promo code?</label><div class="pr2"><input type="text" id="cu-pc" maxlength="30" placeholder="Enter code" autocomplete="off" autocapitalize="characters"><button type="button" data-cprgo="1">Apply</button></div><div class="pe" id="cu-pe"></div></div>';
        }
        function cuPromoGo(code) {
            var Q = (S.cuQ || {})[cuQKey()], C = S.cu, pe0 = ov.querySelector('#cu-pe');
            if (!Q || !Q.ok) { cuFetch(); if (pe0) { pe0.textContent = 'The price is being updated. Please press Apply again in a moment.'; } return; }
            if (pe0) { pe0.textContent = 'Checking the code...'; }
            cuGet('&promo=' + encodeURIComponent(code) + '&amt=' + Math.round(Q.total) + '&n=' + (C.a + C.c + C.i), function (j) {
                if (j && j.ok) { C.promo = {code: j.code, disc: +j.discount || 0, amt: Q.total}; drawCustom(true); }
                else { var pe = ov.querySelector('#cu-pe'); if (pe) { pe.textContent = (j && j.message) || 'Could not check the code. Please try again.'; } }
            });
        }
        function cuContinue() {
            var g = cuGroup(), C = S.cu, Q = (S.cuQ || {})[cuQKey()];
            if (!g || !Q || !Q.ok) { return; }
            var segs = cuSegs(), CAT = S.cuCat, st = segs.map(function (sg, k) { var h = (sg.c === 'MK' ? CAT.mk : CAT.md).filter(function (x) { return x.id === C.h[k]; })[0]; return {c: CU_CITY[sg.c], n: sg.n, name: h ? h.name : ''}; });
            var mkN = 0, mdN = 0;
            segs.forEach(function (sg) { if (sg.c === 'MK') { mkN += sg.n; } else { mdN += sg.n; } });
            var p = {id: '', cu: {gid: g.id, segs: cuSegText(true), tr: C.tr || '', tx: C.tx || ''}, cuStays: st, seats: g.seats, inf: Q.iflight, route: g.sector, date: g.out, airline: g.airline, mn: mkN, dn: mdN, makkah: '', madinah: '',
                pr: {}, cp: {}, name: 'CUSTOM PACKAGE', cq: Q};
            p.pr[C.room] = Q.adult; p.cp[C.room] = Q.child; p.fixedTotal = Q.total; p.trShared = Q.trShared || 0;
            S.promo = C.promo && C.promo.amt === Q.total ? {code: C.promo.code, disc: C.promo.disc, amt: Q.total} : null;
            S.sel = p; S.fromG = null; S.a = C.a; S.c = C.c; S.i = C.i; S.pax = []; S.room = C.room; S.opt = {v: 1, s: 1, f: 1};
            showForm();
        }
        function cuSumLines(p) {
            return (p.cuStays || []).map(function (x) { return '<div class="ln"><span>' + esc(x.c) + ' ' + x.n + ' nights</span><span>' + esc(x.name) + '</span></div>'; }).join('') + (p.cu.tr ? '<div class="ln"><span>Transport</span><span>' + esc(p.cu.tr) + '</span></div>' : '');
        }

        function paxKind(k) { return k < S.a ? 'Adult' : (k < S.a + S.c ? 'Child' : 'Infant'); }
        function savePax() { ov.querySelectorAll('[data-px]').forEach(function (i) { var p = i.getAttribute('data-px').split('.'); if (S.pax[+p[0]]) { S.pax[+p[0]][p[1]] = i.value; } }); }
        function names() {
            var N = S.a + S.c + S.i;
            while (S.pax.length < N) { S.pax.push({}); }
            S.pax.length = N;
            var fld = function (k, key, lbl, ph, extra) { return '<div><label>' + lbl + '</label><input type="text" data-px="' + k + '.' + key + '" value="' + esc(S.pax[k][key] || '') + '" placeholder="' + ph + '" autocomplete="off" ' + (extra || '') + '></div>'; };
            return S.pax.map(function (v, k) {
                var sx = v.sex || '';
                return '<div class="px"><div class="ph"><b>Traveller ' + (k + 1) + '</b><span>' + paxKind(k) + '</span></div><div class="g3">' +
                    fld(k, 'gn', 'Given name', 'AS IN PASSPORT', 'maxlength="60"') + fld(k, 'sn', 'Surname', 'AS IN PASSPORT', 'maxlength="60"') +
                    '<div><label>Gender</label><select data-px="' + k + '.sex"><option value="">Select</option><option value="M"' + (sx === 'M' ? ' selected' : '') + '>Male</option><option value="F"' + (sx === 'F' ? ' selected' : '') + '>Female</option></select></div>' +
                    fld(k, 'pp', 'Passport no.', 'A1234567', 'maxlength="12"') + fld(k, 'dob', 'Date of birth', 'DD-MM-YYYY', 'maxlength="10" inputmode="numeric" data-dt="1"') + fld(k, 'ex', 'Passport expiry', 'DD-MM-YYYY', 'maxlength="10" inputmode="numeric" data-dt="1"') + '</div></div>';
            }).join('');
        }

        function sumHtml() {
            var p = S.sel, o = S.opt || {v: 1, s: 1, f: 1}, L = '';
            var pax = [['a', S.a, 'Adult'], ['c', S.c, 'Child'], ['i', S.i, 'Infant']];
            var part = function (key, label) {
                if (!o[key]) { return ''; }
                var n = 0, amt = 0;
                pax.forEach(function (x) { if (x[1]) { var c = hkComp(p, S.room, x[0]); if (c[key] > 0) { n += x[1]; amt += x[1] * c[key]; } } });
                return amt > 0 ? '<div class="ln"><span>' + label + ' &times; ' + n + '</span><span>PKR ' + fm(amt) + '</span></div>' : '';
            };
            if (hkBuilder(p)) { L = part('v', 'Umrah visa') + part('s', 'Accommodation (' + S.room + ')') + part('f', 'Flight'); }
            else { pax.forEach(function (x) { if (x[1]) { L += '<div class="ln"><span>' + x[1] + ' ' + x[2] + (x[1] > 1 ? (x[0] === 'c' ? 'ren' : 's') : '') + ' &times; ' + fm(unit(p, S.room, x[0])) + '</span><span>PKR ' + fm(x[1] * unit(p, S.room, x[0])) + '</span></div>'; } }); }
            return '<div class="ln"><span>' + esc(p.route || p.name) + '</span><span>' + esc(dtx(p.date)) + '</span></div>' + (p.cu ? cuSumLines(p) : '') + (o.s ? '<div class="ln"><span>Room</span><span>' + S.room + '</span></div>' : '') + L + (p.trShared ? '<div class="ln"><span>Transport (whole group)</span><span>PKR ' + fm(p.trShared) + '</span></div>' : '') + (S.promo ? '<div class="ln"><span>Promo ' + esc(S.promo.code) + '</span><span>- PKR ' + fm(S.promo.disc) + '</span></div>' : '') + '<div class="tt"><span>Total to pay</span><b>PKR ' + fm(total()) + '</b></div>';
        }

        function showForm() {
            hkPx('InitiateCheckout', {content_name: S.sel && S.sel.cu ? 'Custom package' : String((S.sel && S.sel.route) || '')});
            var p = S.sel, rooms = ROOMS.filter(function (r) { return (p.pr || {})[r] > 0; });
            if (!S.room || rooms.indexOf(S.room) < 0) { S.room = rooms.indexOf('Quad') >= 0 ? 'Quad' : rooms[0]; }
            var cap = p.seats > 0 ? p.seats : 9;
            if (!S.opt || !hkBuilder(p)) { S.opt = {v: 1, s: 1, f: 1}; }
            var bld = hkBuilder(p), o = S.opt;
            var cA = hkComp(p, S.room, 'a');
            var optCard = bld ? '<div class="cd"><h4>What do you need?</h4>' +
                '<div class="opt' + (o.v ? ' on' : '') + '" data-op2="v"><div class="cb">' + (o.v ? '&#10003;' : '') + '</div><div class="t"><b>Umrah visa</b><small>Processed for every traveller</small></div><div class="p" id="op-v">PKR ' + fm(cA.v) + '</div></div>' +
                '<div class="opt' + (o.s ? ' on' : '') + '" data-op2="s"><div class="cb">' + (o.s ? '&#10003;' : '') + '</div><div class="t"><b>Accommodation</b><small>' + (p.mn ? p.mn + ' nights Makkah' : '') + (p.dn ? ' + ' + p.dn + ' nights Madinah' : '') + ' &middot; ' + esc(String(p.makkah || '')) + ' / ' + esc(String(p.madinah || '')) + '</small></div><div class="p" id="op-s">PKR ' + fm(cA.s) + '</div></div>' +
                '<div class="opt' + (o.f ? ' on' : '') + '" data-op2="f"><div class="cb">' + (o.f ? '&#10003;' : '') + '</div><div class="t"><b>Flight</b><small>' + esc(p.airline || 'Return flight') + ' &middot; ' + esc(p.route || '') + '. Untick if you have your own ticket.</small></div><div class="p" id="op-f">PKR ' + fm(cA.f) + '</div></div></div>' : '';
            var cn = function (k, lbl, sub, v) { return '<div class="cn"><div>' + lbl + '<small>' + sub + '</small></div><div class="st"><button type="button" data-cn="' + k + '-">&minus;</button><b>' + v + '</b><button type="button" data-cn="' + k + '+">+</button></div></div>'; };
            frame(2, esc(p.route || p.name), esc(dtx(p.date)) + ((p.mn + p.dn) ? ' &middot; ' + (p.mn + p.dn) + ' nights' : '') + ' &middot; choose what you need and enter the travellers.',
                (S.sel && S.sel.cu ? '' : '<div class="fb">' + cuBan() + '</div>') + '<div class="fm"><div>' + optCard + '<div class="cd" id="bk-rooms"' + ((bld && !o.s) || p.cu ? ' style="display:none"' : '') + '><h4>Room type</h4><div class="chips">' + rooms.map(function (r) { return '<button type="button" data-rm="' + r + '" class="' + (r === S.room ? 'on' : '') + '">' + r + '<b>PKR ' + fm(bld ? hkComp(p, r, 'a').s : p.pr[r]) + '</b></button>'; }).join('') + '</div></div>' +
                '<div class="cd"><h4>Travellers</h4><div id="bk-cn">' + (p.cu ? '<div class="nt" style="margin:0">' + S.a + ' adult' + (S.a > 1 ? 's' : '') + (S.c ? ', ' + S.c + ' child' + (S.c > 1 ? 'ren' : '') : '') + (S.i ? ', ' + S.i + ' infant' + (S.i > 1 ? 's' : '') : '') + '. To change the number of travellers, go back to your package.</div>' : '') + (p.cu ? '' : cn('a', 'Adults', '12 years and above', S.a) + cn('c', 'Children', '2 to 11 years', S.c) + cn('i', 'Infants', 'Under 2 years', S.i)) + '</div><div id="bk-nm">' + names() + '</div></div>' +
                '<div class="cd"><h4>Contact details</h4><div class="g2"><div><label>Your name</label><input type="text" id="bk-n" maxlength="100"></div><div><label>Mobile / WhatsApp</label><input type="tel" id="bk-p" maxlength="30" inputmode="tel"></div></div><div class="g2"><div><label>Email</label><input type="email" id="bk-e" maxlength="120"></div><div><label>City</label><input type="text" id="bk-c" maxlength="80"></div></div><label>Notes (optional)</label><textarea id="bk-t" maxlength="400"></textarea></div></div>' +
                '<div class="cd sm"><h4>Booking summary</h4><div id="bk-sm">' + sumHtml() + '</div><div id="bk-pr">' + promoBox() + '</div><div class="nt">The full amount is paid after you send this request. Your seats are confirmed once our team receives and verifies the payment.</div>' +
                '<label class="ck"><input type="checkbox" id="bk-ok"><span>I confirm the package, dates and passport details of every traveller are correct.</span></label><input type="text" id="bk-w" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0;height:0"><div class="er" id="bk-er"></div><button type="button" class="gb" id="bk-go">Confirm booking request</button><button type="button" class="gh" id="bk-bk" style="width:100%;margin-top:10px">Choose another package</button></div></div>');
            S.cap = cap;
            if (AG()) {
                var ct = ov.querySelector('#bk-n'); ct = ct && ct.closest('.cd'); if (ct) { ct.style.display = 'none'; }
                var pb = ov.querySelector('#bk-pr'); if (pb) { pb.style.display = 'none'; }
                var nt = ov.querySelector('.sm .nt'); if (nt) { nt.textContent = 'The voucher is created for you under your agent account at your own rates, and goes to the office as Pending for approval.'; }
                var gb = ov.querySelector('#bk-go'); if (gb) { gb.textContent = 'Create voucher'; }
            }
            S.t0 = Date.now();
            hkPush('b', function () { if (S.sel && S.sel.cu) { drawCustom(); } else if (S.fromG) { showHotels(S.fromG, true); } else { showList(); } });
        }

        function refresh(keepNames) {
            var cn = ov.querySelector('#bk-cn');
            if (!cn) { return; }
            cn.querySelectorAll('.st b').forEach(function (b, i) { b.textContent = [S.a, S.c, S.i][i]; });
            if (S.promo && S.promo.amt !== raw()) { promoCheck(S.promo.code, 2); }
            ov.querySelector('#bk-sm').innerHTML = sumHtml();
            if (!keepNames) { ov.querySelector('#bk-nm').innerHTML = names(); }
        }

        function submit() {
            if (S.busy) { return; }
            var q = function (id) { return ov.querySelector('#' + id); }, er = q('bk-er'), bad = function (el, t) { er.textContent = t; ov.querySelectorAll('input,select').forEach(function (i) { i.classList.remove('bad'); }); if (el) { el.classList.add('bad'); el.focus(); if (el.scrollIntoView) { el.scrollIntoView({block: 'center', behavior: 'smooth'}); } } };
            savePax();
            var pax = [], dmy = function (t) { var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(t || '').trim()); if (!m) { return null; } var d = new Date(+m[3], +m[2] - 1, +m[1]); return (d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1]) ? d : null; };
            var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
            var dep = new Date(S.sel.date + 'T00:00:00'), minExp = new Date(dep.getFullYear(), dep.getMonth() + 6, dep.getDate()), today = new Date();
            var fe = function (k, key) { return ov.querySelector('[data-px="' + k + '.' + key + '"]'); };
            for (var k = 0; k < S.pax.length; k++) {
                var v = S.pax[k], who = 'Traveller ' + (k + 1) + ' (' + paxKind(k) + '): ';
                var gn = String(v.gn || '').trim().toUpperCase(), sn = String(v.sn || '').trim().toUpperCase(), pp = String(v.pp || '').trim().toUpperCase().replace(/\s+/g, '');
                if (!/^[A-Z][A-Z '\-]*$/.test(gn)) { return bad(fe(k, 'gn'), who + 'enter the given name as written in the passport.'); }
                if (!/^[A-Z][A-Z '\-]*$/.test(sn)) { return bad(fe(k, 'sn'), who + 'enter the surname as written in the passport.'); }
                if (v.sex !== 'M' && v.sex !== 'F') { return bad(fe(k, 'sex'), who + 'select the gender.'); }
                if (!/^[A-Z0-9]{6,12}$/.test(pp)) { return bad(fe(k, 'pp'), who + 'enter the passport number (6 to 12 letters and numbers).'); }
                var db = dmy(v.dob);
                if (!db || db > today) { return bad(fe(k, 'dob'), who + 'enter the date of birth as DD-MM-YYYY.'); }
                var age = dep.getFullYear() - db.getFullYear() - ((dep.getMonth() < db.getMonth() || (dep.getMonth() === db.getMonth() && dep.getDate() < db.getDate())) ? 1 : 0), kind = paxKind(k);
                if ((kind === 'Adult' && age < 12) || (kind === 'Child' && (age < 2 || age > 11)) || (kind === 'Infant' && age > 1)) { return bad(fe(k, 'dob'), who + 'the date of birth does not match (age at travel is ' + age + '). Please correct the number of adults, children and infants above.'); }
                var ed = dmy(v.ex);
                if (!ed) { return bad(fe(k, 'ex'), who + 'enter the passport expiry date as DD-MM-YYYY.'); }
                if (ed < minExp) { return bad(fe(k, 'ex'), who + 'the passport must be valid for at least 6 months after travel (expiry on or after ' + dtx(iso(minExp)) + ').'); }
                pax.push({gn: gn, sn: sn, sex: v.sex, pp: pp, dob: iso(db), ex: iso(ed), type: kind});
            }
            var n = q('bk-n').value.trim(), ph = q('bk-p').value.trim(), em = q('bk-e').value.trim();
            if (!AG() && !n) { return bad(q('bk-n'), 'Please enter your name.'); }
            if (!AG() && ph.replace(/\D/g, '').length < 7) { return bad(q('bk-p'), 'Please enter a valid mobile number.'); }
            if (!AG() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { return bad(q('bk-e'), 'Please enter a valid email address.'); }
            if (!q('bk-ok').checked) { return bad(null, 'Please tick the box to confirm.'); }
            bad(null, '');
            S.busy = true; var b = q('bk-go'); b.disabled = true; b.textContent = 'Sending...';
            fetch(AG() ? '?entryPoint=agentCustom' : root() + 'api/v1/WebBooking/Submit', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({
                pkg: S.sel.id, custom: S.sel.cu || undefined, promo: S.promo ? S.promo.code : '', room: S.room, opt: S.opt || {v: 1, s: 1, f: 1}, a: S.a, c: S.c, i: S.i, pax: pax, name: n, phone: ph, email: em, city: q('bk-c').value.trim(), notes: q('bk-t').value.trim(), website: q('bk-w').value, mk: mkGet(), t: Math.round((Date.now() - S.t0) / 1000)
            })}).then(function (r) { return r.json().catch(function () { return {ok: false, message: 'Something went wrong. Please try again.'}; }); }).then(function (j) {
                S.busy = false;
                if (!j || !j.ok) { b.disabled = false; b.textContent = AG() ? 'Create voucher' : 'Confirm booking request'; er.textContent = (j && j.message) || 'Something went wrong. Please try again.'; return; }
                S.done = j; if (AG()) { showAgentDone(); } else { hkPx('Lead', {value: +j.total || 0, currency: 'PKR'}); showDone(n); }
            }).catch(function () { S.busy = false; b.disabled = false; b.textContent = AG() ? 'Create voucher' : 'Confirm booking request'; er.textContent = 'Network error. Please try again.'; });
        }

        function showAgentDone() {
            hkPush('b', function () { shut(); hkDrop('b'); window.__hkAgent = false; });
            var p = S.sel, j = S.done;
            frame(3, 'Voucher created', 'Your custom package is booked. The voucher is Pending until the office approves it.',
                '<div class="ok"><div class="cd" style="text-align:center"><div class="cap2">Voucher number</div><div class="rf">' + esc(j.voucherNo || j.ref) + '</div><div class="lb" style="color:#9fb3d6;font-size:11px;letter-spacing:.16em;text-transform:uppercase;margin-top:12px">Total</div><div class="big"><small>PKR</small>' + fm(j.total) + '</div></div>' +
                '<div class="cd"><h4>Your package</h4>' + sumHtml() + '</div>' +
                '<div style="margin-top:20px;display:grid;gap:12px"><button type="button" class="gb" id="ag-open">Open voucher</button><button type="button" class="gh" data-close="1">Close</button></div></div>');
            var ob = ov.querySelector('#ag-open');
            if (ob) { ob.onclick = function () { shut(); hkDrop('b'); window.__hkAgent = false; if (j.voucherId) { location.hash = '#CHotelVoucher/view/' + j.voucherId; } }; }
        }

        function showDone(who) {
            hkPush('b', function () { shut(); hkDrop('b'); });
            var p = S.sel, j = S.done, lines = (S.pay && S.pay.length) ? S.pay : ['Pay the full amount by bank transfer, JazzCash or Easypaisa. Our team will send you the account details on WhatsApp right away.'];
            var msg = 'Assalamu alaikum, I booked an Umrah package on the website.\nReference: ' + j.ref + '\nName: ' + who + '\nPackage: ' + (p.route || p.name) + ' (' + dtx(p.date) + ')\nRoom: ' + S.room + '\nTravellers: ' + S.a + ' adult' + (S.c ? ', ' + S.c + ' child' : '') + (S.i ? ', ' + S.i + ' infant' : '') + '\nTotal: PKR ' + fm(j.total) + '\nI will send the payment slip here.';
            frame(3, 'Booking request received', 'Thank you ' + esc(who) + '. Your request is saved. Complete the payment below to confirm your seats.',
                '<div class="ok"><div class="cd" style="text-align:center"><div class="cap2">Your reference</div><div class="rf">' + esc(j.ref) + '</div><div class="lb" style="color:#9fb3d6;font-size:11px;letter-spacing:.16em;text-transform:uppercase;margin-top:12px">Full amount to pay</div><div class="big"><small>PKR</small>' + fm(j.total) + '</div></div>' +
                '<div class="cd"><h4>How to pay</h4><ol>' + lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '<li>Send the payment slip on WhatsApp with your reference number.</li><li>We confirm your seats and send your booking details.</li></ol></div>' +
                '<div style="margin-top:20px;display:grid;gap:12px">' + (waNum ? '<a class="wa" href="https://wa.me/' + waNum + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' + waIco + 'Send payment slip on WhatsApp</a>' : '') + '<button type="button" class="gh" data-close="1">Close</button></div></div>');
        }

        ov.addEventListener('input', function (e) {
            var t = e.target;
            if (t.getAttribute && t.getAttribute('data-dt')) { var d = t.value.replace(/\D/g, '').slice(0, 8); t.value = d.length > 4 ? d.slice(0, 2) + '-' + d.slice(2, 4) + '-' + d.slice(4) : (d.length > 2 ? d.slice(0, 2) + '-' + d.slice(2) : d); }
            if (t.getAttribute && /\.(gn|sn|pp)$/.test(t.getAttribute('data-px') || '')) { t.value = t.value.toUpperCase(); }
            t.classList.remove('bad');
        });
        ov.addEventListener('change', function (e) {
            var t = e.target, C = S.cu;
            if (t && t.id && t.id.indexOf('bs-') === 0 && C) {
                if (t.id === 'bs-from') { C.from = t.value; C.dep = ''; } else if (t.id === 'bs-dep') { C.dep = t.value; } else if (t.id === 'bs-room') { C.room = t.value; } else if (t.id === 'bs-near') { C.near = t.checked ? 1 : 0; } else if (t.id === 'bs-flex') { C.flex = t.checked ? 1 : 0; }
                C.day = ''; drawCustom(true); return;
            }
            var F = S.f;
            if (!F || !t) { return; }
            if (t.id === 'bf-from') { F.from = t.value; } else if (t.id === 'bf-month') { F.month = t.value; } else if (t.id === 'bf-sort') { F.sort = t.value; }
            else if (t.id === 'bf-room') { F.room = t.value; F.max = 0; F.n = 8; S.list.forEach(function (q) { q._rs = ''; }); showList(); return; }
            else if (t.hasAttribute('data-bfh')) { var hv = t.getAttribute('data-bfh'), hi = F.hot.indexOf(hv); if (hi >= 0) { F.hot.splice(hi, 1); } else { F.hot.push(hv); } }
            else if (t.hasAttribute('data-bfn')) { F.nb = +t.getAttribute('data-bfn'); } else { return; }
            F.n = 8; drawGrid();
        });
        ov.addEventListener('input', function (e) {
            var t = e.target;
            if (t && t.id === 'bf-max' && S.f) { S.f.max = +t.value; var mv = ov.querySelector('#bf-maxv'); if (mv) { mv.textContent = fm(S.f.max); } S.f.n = 8; drawGrid(); }
        });
        ov.addEventListener('click', function (e) {
            var t = e.target, b;
            if (t.closest('.x') || t.closest('[data-close]')) { close(); return; }
            if ((b = t.closest('[data-dp]'))) { if (S.rows && S.rows[+b.getAttribute('data-dp')]) { showHotels(S.rows[+b.getAttribute('data-dp')]); } return; }
            if ((b = t.closest('[data-hs]'))) { S.sel = S.list[+b.getAttribute('data-hs')]; S.a = 1; S.c = 0; S.i = 0; S.pax = []; S.room = ''; S.opt = {v: 1, s: 1, f: 1}; showForm(); return; }
            if (t.closest('[data-back]')) { if (HKH.stack.length) { history.back(); } else { S.fromG = null; showList(); } return; }
            if ((b = t.closest('[data-rsel]'))) { S.list[+b.getAttribute('data-ri')]._rs = b.getAttribute('data-rsel'); drawGrid(); return; }
            if ((b = t.closest('[data-sel]'))) { S.fromG = null; S.sel = S.list[+b.getAttribute('data-sel')]; S.a = 1; S.c = 0; S.i = 0; S.pax = []; S.room = b.getAttribute('data-rx') || ''; S.opt = {v: 1, s: 1, f: 1}; showForm(); return; }
            if ((b = t.closest('[data-op2]'))) {
                var ok = b.getAttribute('data-op2'), oo2 = S.opt;
                if (oo2[ok] && (oo2.v + oo2.s + oo2.f) <= 1) { return; }
                oo2[ok] = oo2[ok] ? 0 : 1; b.classList.toggle('on', !!oo2[ok]); b.querySelector('.cb').innerHTML = oo2[ok] ? '&#10003;' : '';
                var rm0 = ov.querySelector('#bk-rooms'); if (rm0) { rm0.style.display = (oo2.s && !(S.sel && S.sel.cu)) ? '' : 'none'; }
                refresh(true); return;
            }
            if ((b = t.closest('[data-rm]'))) { S.room = b.getAttribute('data-rm'); ov.querySelectorAll('[data-rm]').forEach(function (x) { x.classList.toggle('on', x === b); }); var cx = hkComp(S.sel, S.room, 'a'), es = ov.querySelector('#op-s'); if (es) { es.textContent = 'PKR ' + fm(cx.s); } refresh(true); return; }
            if ((b = t.closest('[data-cn]'))) {
                savePax();
                var k = b.getAttribute('data-cn'), d = k.charAt(1) === '+' ? 1 : -1, f = k.charAt(0);
                var nv = S[f] + d, lo = f === 'a' ? 1 : 0, cap = S.cap || 9;
                if (nv < lo || nv > 9) { return; }
                if (f !== 'i' && d > 0 && S.a + S.c + 1 > cap) { return; }
                if (f === 'i' && d > 0 && S.i + 1 > S.a) { return; }
                S[f] = nv; if (S.i > S.a) { S.i = S.a; }
                refresh(false); return;
            }
            if ((b = t.closest('[data-gal]'))) { hkHotels(HK_HOTELS[+b.getAttribute('data-gal')].c, '', HK_HOTELS[+b.getAttribute('data-gal')]); return; }
            if ((b = t.closest('[data-hp]'))) { var hh = HK_HOTELS[+b.getAttribute('data-hp')]; hkHotels(hh.c, hh.n); return; }
            if ((b = t.closest('[data-op]'))) { var oo = b.getAttribute('data-op').split('.'); if (S.rows && S.rows[+oo[0]]) { S.go[S.rows[+oo[0]].key] = +oo[1]; drawGrid(); } return; }
            if (t.closest('a.mp')) { return; }
            if ((b = t.closest('[data-fc]'))) { S.f.city = b.getAttribute('data-fc'); S.f.n = 8; refreshBar(); return; }
            if ((b = t.closest('[data-fm]'))) { S.f.month = b.getAttribute('data-fm'); S.f.n = 8; refreshBar(); return; }
            if ((b = t.closest('[data-fs]'))) { S.f.sort = b.getAttribute('data-fs'); S.f.n = 8; refreshBar(); return; }
            if ((b = t.closest('[data-prgo]'))) { var pc = ov.querySelector('#bk-pc'); if (pc && pc.value.trim()) { promoCheck(pc.value.trim(), 0); } return; }
            if (t.closest('[data-prx]')) { e.preventDefault(); S.promo = null; var pr0 = ov.querySelector('#bk-pr'); if (pr0) { pr0.innerHTML = promoBox(); } ov.querySelector('#bk-sm').innerHTML = sumHtml(); return; }
            if ((b = t.closest('[data-cu]'))) { showCustom(); return; }
            if ((b = t.closest('[data-copen]'))) { S.cuOpen = b.getAttribute('data-copen'); drawCustom(true); return; }
            if ((b = t.closest('[data-cfr]'))) { S.cu.from = b.getAttribute('data-cfr'); S.cu.gid = ''; drawCustom(); return; }
            if ((b = t.closest('[data-cg]'))) { S.cu.gid = b.getAttribute('data-cg'); var gsel = cuGroup(); if (gsel) { S.cu.from = gsel.from; } S.cu.step = 'plan'; S.cu.focus = 0; S.cu.h = ['', '', '']; S.cu.promo = null; drawCustom(); return; }
            if ((b = t.closest('[data-cstep]'))) { /* HKP38: keep the step bar where it is, no jump to the top */ var kb0 = ov.querySelector('.bkt'), ky0 = kb0 ? kb0.getBoundingClientRect().top : null; S.cu.step = b.getAttribute('data-cstep'); drawCustom(); if (ky0 !== null) { var kb1 = ov.querySelector('.bkt'); if (kb1) { ov.scrollTop += kb1.getBoundingClientRect().top - ky0; } } return; }
            if ((b = t.closest('[data-cday]'))) { e.preventDefault(); S.cu.day = b.getAttribute('data-cday'); drawCustom(true); return; }
            if ((b = t.closest('[data-cfocus]'))) { if (!t.closest('[data-cnn]')) { S.cu.focus = +b.getAttribute('data-cfocus'); drawCustom(true); if (window.innerWidth <= 900) { var mn = ov.querySelector('.bs2 .mn'); if (mn) { mn.scrollIntoView({behavior: 'smooth', block: 'start'}); } } return; } }
            if (t.closest('[data-cgt2]')) { S.cuG2 = !S.cuG2; drawCustom(true); return; }
            if (t.closest('[data-cgt]')) { e.preventDefault(); S.cuGt = !S.cuGt; drawCustom(true); return; }
            if (t.closest('[data-cfx]')) { e.preventDefault(); showList(); return; }
            if ((b = t.closest('[data-cpx]'))) {
                var px = b.getAttribute('data-cpx'), k2 = px.charAt(0), d2 = px.slice(-1) === '+' ? 1 : -1, C2 = S.cu, gx = cuGroup(), mx = Math.min(30, gx ? gx.seats : 9), v2 = C2[k2] + d2, t2 = C2.a + C2.c + C2.i + d2;
                if (v2 >= (k2 === 'a' ? 1 : 0) && (d2 < 0 || t2 <= mx) && !(k2 === 'i' && v2 > C2.a) && !(k2 === 'a' && v2 < C2.i)) { C2[k2] = v2; drawCustom(true); }
                return;
            }
            if ((b = t.closest('[data-cpl]'))) { var pl = b.getAttribute('data-cpl'); var cc = S.cu, nf0 = pl.slice(0, 2), oh = cc.h.slice(), on = cc.n.slice(); if (nf0 !== cc.first) { cc.h = [oh[1] || '', oh[0] || '', cc.three ? (oh[1] || '') : '']; cc.n = [on[1], on[0], cc.three ? on[1] : on[2]]; cc.focus = 0; } else { if (+pl.charAt(2) !== cc.three) { cc.h = [oh[0] || '', oh[1] || '', '']; if (cc.focus > (+pl.charAt(2) ? 2 : 1)) { cc.focus = 0; } } } cc.first = nf0; cc.three = +pl.charAt(2); drawCustom(true); return; }
            if ((b = t.closest('[data-cnn]'))) { var cv = b.getAttribute('data-cnn'), ki = +cv.charAt(0), nv = S.cu.n[ki] + (cv.slice(-1) === '+' ? 1 : -1); if (nv >= 1 && nv <= 30) { S.cu.n[ki] = nv; drawCustom(true); } return; }
            if ((b = t.closest('[data-chs]'))) { var hs = b.getAttribute('data-chs').split(':'); S.cu.h[+hs[0]] = hs[1]; S.cuOpen = ''; var nf = -1; cuSegs().forEach(function (x, ii) { if (nf < 0 && !S.cu.h[ii]) { nf = ii; } }); if (nf >= 0) { S.cu.focus = nf; } drawCustom(true); if (nf >= 0 && window.innerWidth <= 900) { var mn2 = ov.querySelector('.bs2 .mn'); if (mn2) { mn2.scrollIntoView({behavior: 'smooth', block: 'start'}); } } return; }
            if ((b = t.closest('[data-crm]'))) { S.cu.room = b.getAttribute('data-crm'); drawCustom(true); return; }
            if ((b = t.closest('[data-cmode]'))) { /* HKP41 */
                var md = b.getAttribute('data-cmode'), Cu = S.cu, Qm = cuQLive(), vl = (Qm && Qm.vehicles) || [], bus0 = vl.filter(function (v) { return !v.shared; })[0], was = !!Cu.cs, tx0 = Cu.tx || '';
                if (was) { tx0 = tx0.replace(/[xyr]/g, ''); }
                if (md === 'std') { Cu.cs = 0; Cu.tr = bus0 ? bus0.name : ''; Cu.tx = tx0; }
                else if (md === 'cs') { Cu.cs = 1; Cu.tr = bus0 ? bus0.name : ''; Cu.tx = tx0.replace(/[xyr]/g, '') + 'xyr'; }
                else { Cu.cs = 0; Cu.tr = md.slice(2); Cu.tx = tx0; }
                drawCustom(true); return;
            }
            if ((b = t.closest('[data-ctr]'))) { S.cu.tr = b.getAttribute('data-ctr') || ''; drawCustom(true); return; }
            if ((b = t.closest('[data-cprgo]'))) { var cpc = ov.querySelector('#cu-pc'); if (cpc && cpc.value.trim()) { cuPromoGo(cpc.value.trim()); } else { var pe1 = ov.querySelector('#cu-pe'); if (pe1) { pe1.textContent = 'Please type your promo code first.'; } } return; }
            if (t.closest('[data-cprx]')) { e.preventDefault(); S.cu.promo = null; drawCustom(true); return; }
            if ((b = t.closest('[data-ctx]'))) { var xk = b.getAttribute('data-ctx'), xs = S.cu.tx || ''; S.cu.tx = xs.indexOf(xk) >= 0 ? xs.replace(xk, '') : xs + xk; drawCustom(true); return; }
            if (t.closest('#cu-go')) { cuContinue(); return; }
            if (t.closest('[data-more]')) { S.f.n += 8; drawGrid(); return; }
            if (t.closest('#bk-bk')) { if (HKH.stack.length) { history.back(); } else { showList(); } return; }
            if (t.closest('#bk-go')) { submit(); }
        });

        ov.addEventListener('focusout', function (e) {
            var qq = function (i) { return ov.querySelector('#' + i); }, id = e.target && e.target.id;
            if (id !== 'bk-p' && id !== 'bk-n' && id !== 'bk-e' && id !== 'bk-c') { return; }
            var n = qq('bk-n') ? qq('bk-n').value.trim() : '', ph = qq('bk-p') ? qq('bk-p').value.trim() : '';
            if (n.length < 2 || ph.replace(/\D/g, '').length < 7 || S.done || !S.sel) { return; }
            var sig = n + '|' + ph + '|' + (qq('bk-e') ? qq('bk-e').value.trim() : '') + '|' + (qq('bk-c') ? qq('bk-c').value.trim() : '');
            if (S.lastSig === sig) { return; }
            S.lastSig = sig;
            try {
                fetch(root() + 'api/v1/WebBooking/Submit', {method: 'POST', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify({partial: 1, name: n, phone: ph, email: qq('bk-e') ? qq('bk-e').value.trim() : '', city: qq('bk-c') ? qq('bk-c').value.trim() : '', pkgName: S.sel.cu ? 'Custom package' : (String(S.sel.route || '') + ' ' + String(S.sel.date || '')).trim(), mk: mkGet(), website: qq('bk-w') ? qq('bk-w').value : '', t: Math.round((Date.now() - S.t0) / 1000)})}).catch(function () { /* ignore */ });
            } catch (er) { /* ignore */ }
        });

        if (flt && flt.custom) { frame(1, 'Create your own package', 'Loading open flights...', '<div class="gr"><div class="cd"><p>Loading...</p></div></div>'); } else { showList(); }
        fetch(root() + 'client/custom/res/login/payment.json', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.lines) { S.pay = j.lines; } }).catch(function () {});
        fetch(root() + '?entryPoint=publicPackages').then(function (r) { return r.json(); }).then(function (j) {
            S.logos = j.logos || {}; S.list = (j.list || []).filter(function (p) { return p.id && p.pr && Object.keys(p.pr).length; });
            if (flt && flt.custom) { showCustom(); return; }
            if (pre) { var ix = S.list.map(function (p) { return p.id; }).indexOf(pre); if (ix >= 0) { S.sel = S.list[ix]; S.opt = {v: 1, s: 1, f: 1}; showForm(); return; } }
            if (flt && flt.key) { var gg = hkGroups(S.list.map(function (p, i) { p._i = i; return p; })).filter(function (g) { return g.key === flt.key; })[0]; if (gg) { S.f = {city: gg.p0._f, month: gg.p0._m, sort: 'date', n: 8}; showList(); if (gg.items.length > 1) { showHotels(gg); } else { S.fromG = null; S.sel = gg.p0; S.a = 1; S.c = 0; S.i = 0; S.pax = []; S.room = ''; S.opt = {v: 1, s: 1, f: 1}; showForm(); } return; } }
            showCustom();
        }).catch(function () { S.list = []; showCustom(); });
    }

    /* a link opened directly (shared on WhatsApp, Google ...) opens that exact page */
    function hkRoute() {
        if (window.__hkRouted) { return; } window.__hkRouted = 1;
        var q = /[?&]hkp=([^&]+)/.exec(location.search), rel = q ? decodeURIComponent(q[1]).replace(/^\/+|\/+$/g, '') : hkRel(), r = rel.split('/');
        /* HKPORTAL86: the agent portal address (/portal/) opens the sign-in form by itself */
        var hkPortal = !q && /\/portal\/?$/.test(location.pathname);
        /* the agent portal lives at crm.nebrasumrah.com: the main address sends agents there */
        if (hkPortal && /^(www\.)?nebrasumrah\.com$/i.test(location.hostname)) { location.replace('https://crm.nebrasumrah.com/portal/'); return; }
        if (hkPortal) { r = ['agent-login']; }
        if (!hkPortal && !/^(hotels|book|umrah-packages|agent-login)$/.test(r[0])) { hkSeo(); return; }
        if (!hkPortal) { try { history.replaceState({}, '', root()); } catch (e) { /* ignore */ } }
        setTimeout(function () {
            if (r[0] === 'hotels' && (r[1] === 'makkah' || r[1] === 'madinah')) {
                var city = r[1] === 'makkah' ? 'MAK' : 'MED', fo = '';
                if (r[2]) { HK_HOTELS.forEach(function (h) { if (hkSlug(h.n) === r[2]) { fo = h.n; } }); }
                hkHotels(city, fo || undefined);
            } else if (r[0] === 'agent-login') { var l = document.querySelector('#hk-nav .lg'); if (l) { l.click(); } }
            else { hkBook(); }
        }, 250);
    }

    function root() {
        var r = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/');
        if (r.charAt(r.length - 1) !== '/') { r = r.replace(/[^\/]*$/, ''); }
        return r;
    }

    /* HKREF83: the referral code is kept for 30 days, so a visitor who comes back later still counts for the same Sub Admin or Agent */
    function ref() {
        var m = /[?&#]ref=([A-Za-z0-9._-]+)/.exec(location.href);
        try {
            if (m) { localStorage.setItem('hkref2', JSON.stringify({v: m[1], t: Date.now()})); sessionStorage.setItem('hkref', m[1]); return m[1]; }
            var o = JSON.parse(localStorage.getItem('hkref2') || 'null');
            if (o && o.v && Date.now() - o.t < 30 * 86400000) { return o.v; }
            return sessionStorage.getItem('hkref') || '';
        } catch (e) { return m ? m[1] : ''; }
    }
    ref();
    if (/[?&#]apply=1/.test(location.href)) {
        var hkTry = 0, hkAp = setInterval(function () {
            var b = document.querySelector('#hk-land [data-go="reg"], #hk-nav [data-go="reg"], [data-go="reg"]');
            if (b || ++hkTry > 40) { clearInterval(hkAp); if (b) { b.click(); } }
        }, 250);
    }

    /* Marketing: remember where the visitor came from (ads, social, links, referral code, city link) */
    function mkGet() {
        var s = {}, now = Date.now(), q = {}, k, o = {};
        try { s = JSON.parse(localStorage.getItem('hkmk') || '{}') || {}; } catch (e) { s = {}; }
        try { location.search.replace(/^\?/, '').split('&').forEach(function (x) { var a = x.split('='); if (a[0]) { q[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); } }); } catch (e) { q = {}; }
        var rf = ''; try { rf = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { rf = ''; }
        var src = q.utm_source || (q.fbclid ? 'Facebook' : q.gclid ? 'Google Ads' : q.ttclid ? 'TikTok' : '');
        if (!src && rf && rf.indexOf(location.hostname.replace(/^www\./, '')) < 0) {
            src = /facebook|fb\.com|l\.facebook/.test(rf) ? 'Facebook' : /instagram/.test(rf) ? 'Instagram' : /tiktok/.test(rf) ? 'TikTok' : /youtube|youtu\.be/.test(rf) ? 'YouTube' : /google/.test(rf) ? 'Google Search' : /whatsapp|wa\.me/.test(rf) ? 'WhatsApp' : /bing|yahoo|duckduckgo/.test(rf) ? 'Search' : rf;
        }
        var fresh = !!(src || q.utm_campaign || q.ref || q.from);
        if (fresh || !s.ts || now - s.ts > 2592000000) {
            o = {src: src ? String(src).replace(/[^\w .&+-]/g, '').slice(0, 40) : (s.src || 'Direct'), camp: String(q.utm_campaign || (fresh ? '' : s.camp) || '').slice(0, 60), city: String(q.from || s.city || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 6), ref: String(q.ref || s.ref || '').replace(/[^\w.-]/g, '').slice(0, 30), ts: now};
            if (!fresh && s.ts && now - s.ts <= 2592000000) { o = s; }
            try { localStorage.setItem('hkmk', JSON.stringify(o)); } catch (e) { /* storage blocked */ }
            return o;
        }
        for (k in s) { o[k] = s[k]; }
        return o;
    }
    mkGet();

    /* Meta (Facebook) Pixel: public website only. Sends page views and booking steps, never names, phones or emails. */
    var HK_PIXEL = '1637535531446897';
    function hkPx(ev, data) {
        if (window.__hkAgent) { return; }
        try {
            if (!window.fbq) {
                (function (f, b, e, v, n, t, s) { if (f.fbq) { return; } n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) { f._fbq = n; } n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = true; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js'));
                window.fbq('init', HK_PIXEL);
            }
            window.fbq('track', ev, data || {});
        } catch (e) { /* tracking must never break the site */ }
    }

    function toTop() { window.scrollTo({top: 0, behavior: 'smooth'}); }
    function topThen(fn) {
        toTop();
        var t0 = Date.now(), iv = setInterval(function () {
            if (window.pageYOffset <= 2 || Date.now() - t0 > 2500) { clearInterval(iv); window.scrollTo(0, 0); setTimeout(fn, 60); }
        }, 50);
    }

    function openForm() {
        var o = document.getElementById('hk-ov2');
        if (!o) { return; }
        o.classList.add('on');
        o.dataset.t = Date.now();
        o.querySelector('.msg').textContent = '';
    }

    /* ---- Welcome pop-up: shown once per visit, never blocks the page ---- */

    /* HKOFFER: hotel offers set in the CRM (Hotel Offers): pop-up, floating chip, deal cards */
    (function () {
        var st = document.createElement('style');
        st.textContent = '.bkp .ofb{display:inline-block;background:#d2a948;color:#0b2a5b;font-weight:800;font-size:12px;border-radius:5px;padding:2px 7px;margin-right:6px}.bkp .ofo{display:block;color:#c0392b;font-size:13px}' +
            '#hk-ofchip{position:fixed;left:14px;bottom:14px;z-index:4700;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:11px 18px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:800 14px "Segoe UI",Inter,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.3)}' +
            '#hk-ofp{position:fixed;inset:0;z-index:4800;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,14,34,.6);opacity:0;transition:opacity .3s;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif}#hk-ofp.on{opacity:1}' +
            '#hk-ofp .c{position:relative;width:100%;max-width:520px;max-height:94vh;overflow:auto;background:#fff;border-radius:18px;padding:24px 24px 22px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.45);color:#0b2a5b}' +
            '#hk-ofp .x{position:absolute;top:10px;right:12px;width:34px;height:34px;border:0;background:none;font-size:20px;color:#333;cursor:pointer}' +
            '#hk-ofp .im{position:relative;overflow:hidden;margin:4px auto 14px;width:min(300px,100%);height:180px;border-radius:12px;background:linear-gradient(150deg,#0b2a5b,#16407f);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
            '#hk-ofp .im b{font:700 32px/1.1 "Cormorant Garamond",Georgia,serif;color:#e7c873;padding:0 14px}#hk-ofp .im span{font-size:12.5px;letter-spacing:.2em;margin-top:8px}#hk-ofp .im i{position:absolute;right:-30px;top:18px;background:#d2a948;color:#0b2a5b;font:800 13px "Segoe UI",sans-serif;font-style:normal;padding:5px 36px;transform:rotate(35deg)}' +
            '#hk-ofp h2{margin:0 0 6px;font:700 25px "Cormorant Garamond",Georgia,serif;color:#0b2a5b}#hk-ofp p{margin:0 0 12px;color:#3b4f78;font-size:15px;line-height:1.5}#hk-ofp .en{font-size:13px;color:#a8793a;font-weight:700;margin:-4px 0 12px}' +
            '#hk-ofp .cd{display:inline-block;border:2px dashed #d2a948;background:#fff8e8;border-radius:10px;padding:8px 14px;margin-bottom:14px;color:#0b2a5b;font-size:14px}#hk-ofp .cd b{font-size:16px;letter-spacing:.06em;margin:0 6px}#hk-ofp .cd button{border:0;background:#0b2a5b;color:#f6e0a0;border-radius:6px;padding:4px 10px;font:700 12px sans-serif;cursor:pointer;margin-left:6px}' +
            '#hk-ofp .go{display:block;width:100%;border:0;border-radius:8px;padding:13px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font:700 16px "Segoe UI",sans-serif;cursor:pointer}#hk-ofp .nt{background:none;border:0;color:#6b7b99;font-size:13px;text-decoration:underline;cursor:pointer;margin-top:10px}' +
            '#hk-dov{position:fixed;inset:0;z-index:5000;background:#f4ecd8;overflow-y:auto;overscroll-behavior:contain;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif;color:#0b2a5b}' +
            '#hk-dov .bar{position:sticky;top:0;z-index:3;display:flex;align-items:center;padding:14px 5vw;background:rgba(6,24,56,.97);border-bottom:2px solid #d2a948}#hk-dov .bar .lg{font:700 24px "Cormorant Garamond",Georgia,serif;color:#fff;margin-right:auto}#hk-dov .bar .lg b{color:#e7c873}' +
            '#hk-dov .x{width:42px;height:42px;border-radius:50%;border:1.5px solid #e7c873;background:transparent;color:#e7c873;font-size:20px;cursor:pointer}#hk-dov .hd{text-align:center;padding:28px 6vw 8px}#hk-dov .hd h2{margin:0 0 4px;font:600 clamp(30px,3.4vw,42px) "Cormorant Garamond",Georgia,serif}#hk-dov .hd p{margin:0;color:#3b4f78;font-size:15px}' +
            '#hk-dov .gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,290px));gap:18px;justify-content:center;max-width:1360px;margin:0 auto;padding:16px 4vw 50px}' +
            '#hk-dov .dc{position:relative;background:#fff;border-radius:12px;box-shadow:0 2px 12px rgba(11,42,91,.18);overflow:hidden;display:flex;flex-direction:column}#hk-dov .dc .ph{height:165px;background:#0b2a5b center/cover}#hk-dov .dc .bd{padding:11px 14px 14px;display:flex;flex-direction:column;flex:1;font-size:13px;color:#51648a}' +
            '#hk-dov .dc .bg{position:absolute;left:10px;top:10px;background:#d2a948;color:#0b2a5b;font-weight:800;font-size:13px;padding:4px 10px;border-radius:6px}#hk-dov .dc h3{margin:2px 0 6px;font:700 20px "Cormorant Garamond",Georgia,serif;color:#0b2a5b}' +
            '#hk-dov .dc .pr{margin-top:auto;text-align:right;padding-top:10px}#hk-dov .dc .pr small{display:block}#hk-dov .dc .pr s{color:#c0392b;margin-right:6px}#hk-dov .dc .pr b{font-size:21px;color:#0b2a5b}#hk-dov .dc .pr em{display:block;font-style:normal;font-size:12px;color:#6b7b99}' +
            '#hk-dov .dc button{margin-top:10px;border:0;border-radius:8px;padding:10px;background:#0b2a5b;color:#f6e0a0;font:700 13.5px "Segoe UI",sans-serif;cursor:pointer}';

        st.textContent += '#hk-ofchip{animation:hkpl 2.2s ease-out infinite}@keyframes hkpl{0%{box-shadow:0 8px 24px rgba(0,0,0,.3),0 0 0 0 rgba(210,169,72,.75)}70%{box-shadow:0 8px 24px rgba(0,0,0,.3),0 0 0 16px rgba(210,169,72,0)}100%{box-shadow:0 8px 24px rgba(0,0,0,.3),0 0 0 0 rgba(210,169,72,0)}}#hk-ofchip em{font-style:normal;background:#0b2a5b;color:#f6e0a0;border-radius:10px;padding:1px 8px;font-size:12px}' +
            '#hk-dov{position:fixed;inset:0;z-index:5000;background:rgba(4,14,34,.6);opacity:0;transition:opacity .25s;display:flex;align-items:flex-end;justify-content:center;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif;color:#0b2a5b}#hk-dov.on{opacity:1}' +
            '#hk-dov .sh{position:relative;width:100%;max-width:560px;max-height:88vh;display:flex;flex-direction:column;background:#fff;border-radius:20px 20px 0 0;padding:10px 18px 16px;box-shadow:0 -10px 40px rgba(0,0,0,.4);transform:translateY(30px);transition:transform .25s}#hk-dov.on .sh{transform:none}' +
            '#hk-dov .gp{width:42px;height:4px;border-radius:2px;background:#cfd6e6;margin:0 auto 10px}#hk-dov .x{position:absolute;top:12px;right:12px;width:34px;height:34px;border:0;background:none;font-size:19px;color:#51648a;cursor:pointer}' +
            '#hk-dov h4{margin:0;font:700 24px "Cormorant Garamond",Georgia,serif;color:#0b2a5b;padding-right:34px}#hk-dov p{margin:2px 0 8px;font-size:13px;color:#51648a}' +
            '#hk-dov .ch{display:flex;gap:6px;margin:2px 0 6px}#hk-dov .ch span{border:1px solid #d2a948;border-radius:20px;padding:5px 14px;font:700 12px "Segoe UI",sans-serif;cursor:pointer;color:#0b2a5b}#hk-dov .ch .on{background:#0b2a5b;color:#f6e0a0;border-color:#0b2a5b}' +
            '#hk-dov .ls{overflow-y:auto;overscroll-behavior:contain;flex:1}#hk-dov .rw{display:flex;align-items:center;gap:10px;border-top:1px solid #eee;padding:9px 0;cursor:pointer}' +
            '#hk-dov .th{flex:0 0 54px;height:54px;border-radius:9px;background:#0b2a5b center/cover}#hk-dov .nm{flex:1;min-width:0}#hk-dov .nm b{display:block;font-size:15px}#hk-dov .nm span{font-size:12px;color:#51648a}' +
            '#hk-dov .pc{text-align:right;font-size:12px}#hk-dov .pc s{display:block;color:#8a97b3}#hk-dov .pc strong{font-size:16px;color:#1f8a4c}#hk-dov .pp{background:#d2a948;color:#0b2a5b;border-radius:8px;padding:3px 8px;font-weight:800;font-size:13px}' +
            '#hk-dov .cta{margin-top:10px;border:0;border-radius:24px;padding:13px;background:#0b2a5b;color:#f6e0a0;font:800 14px "Segoe UI",sans-serif;cursor:pointer;text-transform:uppercase;letter-spacing:.03em}';
        document.head.appendChild(st);
    })();
    function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
    function hkTc(t) { return String(t || '').toLowerCase().replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
    function hkSc(t) { t = String(t || '').toLowerCase(); t = t.charAt(0).toUpperCase() + t.slice(1); return t.replace(/\b(makkah|madinah|umrah|haram)\b/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).replace(/\bpkr\b/g, 'PKR'); }
    function hkDay(iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return m ? (+m[3]) + ' ' + M[+m[2] - 1] + ' ' + m[1] : '';
    }
    function hkDeals(o) { /* HKOFFER3: bottom-sheet list of every deal */
        if (document.getElementById('hk-dov')) { return; }
        var fm = function (n) { return Math.round(n).toLocaleString('en-US'); }, R = root() + 'client/custom/res/hotels/';
        var cities = []; o.hotels.forEach(function (h) { if (cities.indexOf(h.city) < 0) { cities.push(h.city); } });
        var d = document.createElement('div');
        d.id = 'hk-dov';
        var rows = o.hotels.slice().sort(function (x, y) { return y.pct - x.pct; }).map(function (h) {
            var i = hkFind(h.name), hx = i >= 0 ? HK_HOTELS[i] : null, hr = h.city === 'Makkah' ? 'Haram' : 'Masjid an-Nabawi', near = hx ? (hx.sh ? 'Free shuttle to ' + hr : hx.m + ' m from ' + hr) : '';
            return '<div class="rw" data-c="' + esc(h.city) + '"><div class="th"' + (hx ? ' style="background-image:url(' + R + hx.f + '/' + hx.from + '.jpg)"' : '') + '></div><div class="nm"><b>' + esc(hkTc(h.name)) + '</b><span>' + esc(h.city) + (near ? ' &middot; ' + esc(near) : '') + '</span></div><div class="pc"><s>' + fm(h.old) + '</s><strong>' + fm(h.new) + '</strong></div><span class="pp">-' + h.pct + '%</span></div>';
        }).join('');
        d.innerHTML = '<div class="sh"><div class="gp"></div><button class="x" type="button" aria-label="Close">&#10005;</button><h4>' + esc(hkTc(o.name) || 'Hotel deals') + '</h4><p>' + (o.until ? 'Offer ends ' + hkDay(o.until) + '. ' : '') + 'PKR per room, per night (Triple room)</p>' +
            (cities.length > 1 ? '<div class="ch"><span class="on" data-f="">All</span>' + cities.map(function (c) { return '<span data-f="' + esc(c) + '">' + esc(c) + '</span>'; }).join('') + '</div>' : '') +
            '<div class="ls">' + rows + '</div><button class="cta" type="button" data-bk="1">Build my package with these</button></div>';
        hkSave(); document.documentElement.classList.add('hk-hlock');
        document.body.appendChild(d);
        requestAnimationFrame(function () { d.classList.add('on'); });
        hkPush('h', function () { if (!document.getElementById('hk-bov')) { hkUnlock(); } var x = document.getElementById('hk-dov'); if (x) { x.remove(); } });
        var shut = function (then) { if (!document.getElementById('hk-bov')) { hkUnlock(); } d.remove(); hkDrop('h'); if (then) { then(); } };
        d.addEventListener('click', function (e) {
            var t = e.target, f = t.closest('[data-f]');
            if (t === d || t.closest('.x')) { shut(); return; }
            if (f) { var v = f.getAttribute('data-f'); [].forEach.call(d.querySelectorAll('.ch span'), function (c) { c.classList.toggle('on', c === f); }); [].forEach.call(d.querySelectorAll('.rw'), function (r) { r.style.display = (!v || r.getAttribute('data-c') === v) ? '' : 'none'; }); return; }
            if (t.closest('[data-bk]') || t.closest('.rw')) { shut(function () { hkBook(undefined, {custom: 1}); }); }
        });
    }
    function hkOfChip(o) {
        if (document.getElementById('hk-ofchip')) { return; }
        var b = document.createElement('button');
        b.id = 'hk-ofchip'; b.type = 'button';
        b.innerHTML = '&#9733; <em>' + o.hotels.length + '</em> hotel deal' + (o.hotels.length > 1 ? 's' : '') + ' &middot; up to ' + o.max + '% off'; /* HKOFFER3 */
        b.addEventListener('click', function () { hkDeals(o); });
        document.body.appendChild(b);
    }
    function hkOfferPop(o) {
        window.__hkWel = 1;
        setTimeout(function () {
            if (document.getElementById('hk-ofp') || document.getElementById('hk-bov') || document.getElementById('hk-hov') || document.getElementById('hk-dov') || document.body.classList.contains('hk-show-login') || !document.getElementById('hk-land')) { return; }
            try { sessionStorage.setItem('hkwel', '1'); } catch (e) { /* storage blocked */ }
            var CODE = 'WELCOME5000', w = document.createElement('div');
            w.id = 'hk-ofp';
            w.innerHTML = '<div class="c" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="Close">&#10005;</button><div class="im">' + (o.max ? '<i>UP TO ' + o.max + '% OFF</i>' : '') + '<b>' + esc(hkTc(o.name) || 'Nebras Umrah') + '</b><span>' + (o.hotels.length ? 'MAKKAH &middot; MADINAH' : 'VISA &middot; FLIGHTS &middot; HOTELS') + '</span></div>' +
                '<h2>' + esc(hkTc(o.name) || 'Your journey to the Holy Kaaba begins here') + '</h2><p>' + esc(hkSc(o.banner) || 'Labbaik Allahumma Labbaik. We take care of your visa, flights, hotels and transport, with every price shown before you book.') + '</p>' + (o.until ? '<div class="en">Offer ends ' + hkDay(o.until) + '</div>' : '') +
                '<div class="cd">Extra gift code <b>' + CODE + '</b> saves PKR 5,000<button type="button" data-wc="1">Copy</button></div><button class="go" type="button" data-go="1">' + (o.hotels.length ? 'See hotel deals' : 'Build my own package') + '</button><button class="nt" type="button" data-no="1">Maybe later</button></div>';
            document.body.appendChild(w);
            requestAnimationFrame(function () { w.classList.add('on'); });
            var close = function () { w.classList.remove('on'); document.removeEventListener('keydown', k); setTimeout(function () { w.remove(); }, 300); };
            var k = function (e) { if (e.key === 'Escape') { close(); } };
            document.addEventListener('keydown', k);
            w.addEventListener('click', function (e) {
                var t = e.target;
                if (t === w || t.closest('.x') || t.closest('[data-no]')) { close(); return; }
                if (t.closest('[data-wc]')) { try { navigator.clipboard.writeText(CODE); } catch (x) { /* clipboard blocked */ } t.closest('[data-wc]').textContent = 'Copied'; return; }
                if (t.closest('[data-go]')) { close(); if (o.hotels.length) { hkDeals(o); } else { hkBook(undefined, {custom: 1}); } }
            });
        }, 3000);
    }
    var HK_NOOFF = {ok: true, name: '', banner: '', until: '', max: 0, hotels: []}; /* HKOFFER2 */
    function hkWelcome() {
        if (window.__hkWel) { return; }
        var seen = false;
        try { seen = !!sessionStorage.getItem('hkwel'); } catch (e) { /* storage blocked */ }
        fetch(root() + '?entryPoint=publicCustom&offers=1', {cache: 'no-store'}).then(function (r) { return r.json(); }).then(function (o) {
            if (o && o.ok && o.hotels && o.hotels.length) { hkOfChip(o); if (!seen) { hkOfferPop(o); } } else if (!seen) { hkOfferPop(HK_NOOFF); }
        }).catch(function () { if (!seen) { hkOfferPop(HK_NOOFF); } });
    }
    function hkWelcomeOld() {
        if (window.__hkWel) { return; }
        try { if (sessionStorage.getItem('hkwel')) { return; } } catch (e) { /* storage blocked */ }
        window.__hkWel = 1;
        setTimeout(function () {
            if (document.getElementById('hk-wel') || document.getElementById('hk-bov') || document.getElementById('hk-hov') || document.body.classList.contains('hk-show-login') || !document.getElementById('hk-land')) { return; }
            try { sessionStorage.setItem('hkwel', '1'); } catch (e) { /* storage blocked */ }
            var wa = String(HK_CONTACT.wa || '').replace(/\D/g, '');
            var CODE = 'WELCOME5000';
            if (!document.getElementById('hk-wel-css')) {
                var st = document.createElement('style'); st.id = 'hk-wel-css';
                st.textContent = '#hk-wel{position:fixed;inset:0;z-index:4800;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,14,34,.72);opacity:0;transition:opacity .35s;font-family:"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif}#hk-wel.on{opacity:1}' +
                    '#hk-wel .c{position:relative;width:100%;max-width:440px;max-height:94vh;overflow:auto;border-radius:22px;background:radial-gradient(120% 70% at 50% 0,#14408a 0,#0b2a5b 55%,#071d44 100%);border:1.5px solid #d2a948;box-shadow:0 24px 70px rgba(0,0,0,.5);color:#fff;text-align:center;padding:30px 24px 22px;transform:translateY(14px) scale(.97);transition:transform .35s}#hk-wel.on .c{transform:none}' +
                    '#hk-wel .x{position:absolute;top:10px;right:12px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:16px;cursor:pointer}' +
                    '#hk-wel .ar{font-family:"Amiri","Scheherazade New","Traditional Arabic",serif;font-size:30px;color:#e7c873;line-height:1.3}' +
                    '#hk-wel .mo{font-size:34px;line-height:1;margin:2px 0 4px;color:#e7c873}' +
                    '#hk-wel h2{font-family:"Cormorant Garamond",Georgia,serif;font-size:27px;line-height:1.2;margin:8px 0 8px;font-weight:700;color:#fff}' +
                    '#hk-wel p{margin:0 auto 14px;color:#cfd9ee;font-size:14.5px;line-height:1.55;max-width:360px}' +
                    '#hk-wel .nx{display:block;background:rgba(255,255,255,.08);border:1px solid rgba(231,200,115,.45);border-radius:14px;padding:11px 14px;margin:0 0 14px;font-size:14px;color:#fff}#hk-wel .nx small{display:block;color:#e7c873;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px}#hk-wel .nx b{color:#e7c873}' +
                    '#hk-wel .cd2{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;background:#fff8e8;color:#0b2a5b;border:1.5px dashed #d2a948;border-radius:14px;padding:10px 12px;margin:0 0 16px;font-size:13.5px}#hk-wel .cd2 b{font-size:16px;letter-spacing:.06em}#hk-wel .cd2 button{border:0;border-radius:9px;background:#0b2a5b;color:#fff;padding:7px 12px;font-weight:600;cursor:pointer}' +
                    '#hk-wel .b1,#hk-wel .b2,#hk-wel .b3{display:block;width:100%;box-sizing:border-box;border-radius:12px;padding:13px 14px;font-size:15.5px;font-weight:700;cursor:pointer;text-decoration:none;margin-bottom:9px;font-family:inherit}' +
                    '#hk-wel .b1{border:0;background:linear-gradient(180deg,#e7c873,#c99a2e);color:#0b2a5b}#hk-wel .b2{border:1.5px solid #e7c873;background:transparent;color:#e7c873}#hk-wel .b3{border:0;background:#1f9d55;color:#fff;font-size:14.5px}' +
                    '#hk-wel .nt{background:none;border:0;color:#9fb0d3;font-size:13px;text-decoration:underline;cursor:pointer;margin-top:2px}';
                document.head.appendChild(st);
            }
            var w = document.createElement('div'); w.id = 'hk-wel';
            w.innerHTML = '<div class="c" role="dialog" aria-modal="true" aria-label="Welcome"><button class="x" type="button" aria-label="Close">&#10005;</button>' +
                '<div class="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div><div class="mo">&#9770;</div>' +
                '<h2>Your journey to the Holy Kaaba begins here</h2>' +
                '<p>Labbaik Allahumma Labbaik. Let us take care of your visa, flights, hotels and transport, with every price shown before you book.</p>' +
                '<div class="nx" id="hk-wnx" style="display:none"></div>' +
                '<div class="cd2">Welcome gift: <b>' + CODE + '</b> saves PKR 5,000<button type="button" data-wc="1">Copy code</button></div>' +
                '<button class="b1" type="button" data-wb="dep">See open departures</button>' +
                '<button class="b2" type="button" data-wb="own">Build my own package</button>' +
                (wa ? '<a class="b3" href="https://wa.me/' + wa + '" target="_blank" rel="noopener">Ask us on WhatsApp</a>' : '') +
                '<button class="nt" type="button" data-wb="no">Maybe later, let me look around</button></div>';
            document.body.appendChild(w);
            requestAnimationFrame(function () { w.classList.add('on'); });
            var close = function () { w.classList.remove('on'); document.removeEventListener('keydown', esc2); setTimeout(function () { w.remove(); }, 350); };
            var esc2 = function (e) { if (e.key === 'Escape') { close(); } };
            document.addEventListener('keydown', esc2);
            w.addEventListener('click', function (e) {
                var t = e.target, b;
                if (t === w || t.closest('.x')) { close(); return; }
                if (t.closest('[data-wc]')) {
                    var bt = t.closest('[data-wc]');
                    try { navigator.clipboard.writeText(CODE); } catch (x) { /* clipboard blocked */ }
                    bt.textContent = 'Copied'; return;
                }
                if ((b = t.closest('[data-wb]'))) {
                    var k = b.getAttribute('data-wb'); close();
                    if (k === 'dep') { hkBook(); } else if (k === 'own') { hkBook(undefined, {custom: 1}); }
                }
            });
            fetch(root() + '?entryPoint=publicPackages').then(function (r) { return r.json(); }).then(function (j) {
                var l = (j.list || []).filter(function (p) { return p.date && p.date >= new Date().toISOString().slice(0, 10); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
                var n = document.getElementById('hk-wnx');
                if (!l.length || !n) { return; }
                var p = l[0], d = p.date.split('-'), M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                var mn = 0; Object.keys(p.pr || {}).forEach(function (k) { var v = +p.pr[k]; if (v > 0 && (!mn || v < mn)) { mn = v; } });
                var all = 0; l.forEach(function (q) { Object.keys(q.pr || {}).forEach(function (k) { var v = +q.pr[k]; if (v > 0 && (!all || v < all)) { all = v; } }); });
                n.innerHTML = '<small>Next departure</small><b>' + (+d[2]) + ' ' + M[d[1] - 1] + ' ' + d[0] + '</b>' + (p.seats > 0 ? ' &middot; ' + p.seats + ' seats left' : '') + (all ? '<br>Packages from PKR ' + Math.round(all).toLocaleString('en-US') + ' per person' : '');
                n.style.display = 'block';
            }).catch(function () { /* the pop-up works without it */ });
        }, 4500);
    }

    function buildLanding() {
        hkPx('PageView');
        var nav = document.createElement('div');
        nav.id = 'hk-nav';
        nav.innerHTML = '<a class="lg"><img alt="Nebras" src="' + root() + '?entryPoint=hkFavicon"><span class="lt"><span class="l1">NEBRAS</span><span class="l2">Umrah</span></span></a><nav>' +
            '<a data-go="home">Home</a><a data-go="tiers">Umrah Packages</a><a data-go="htl">Our Hotels</a><a data-go="svc">Our Services</a><a data-go="why">About Us</a><a data-go="ctc">Contact Us</a>' +
            '<a class="ghb rga" data-go="reg">Register as Agent</a><a class="ghb" data-go="login">Agent Login</a><a class="reg" data-go="book">Book Now</a></nav>';
        document.body.insertBefore(nav, document.body.firstChild);

        var land = document.createElement('div');
        land.id = 'hk-land';
        var esc2 = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); },
            ftC = [], ftS = [], sv = function (u, l, p) { return '<a href="' + esc2(u) + '" target="_blank" rel="noopener" aria-label="' + l + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' + p + '</svg></a>'; };
        if (HK_CONTACT.phone && !HK_CONTACT.wa) { ftC.push('<div class="ci"><svg viewBox="0 0 24 24" width="16" height="16" fill="#e7c873"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.6 3.6a1 1 0 01-.25 1z"/></svg>' + esc2(HK_CONTACT.phone) + '</div>'); }
        if (HK_CONTACT.wa) { ftC.push('<div class="ci"><svg viewBox="0 0 24 24" width="16" height="16" fill="#e7c873"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm4.9 13.7c-.2.6-1.2 1.1-1.7 1.2-.4.1-1 .1-3.100-.7-2.600-1.100-4.300-3.800-4.400-4-.1-.2-1-1.400-1-2.600s.6-1.900.9-2.100c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.200.1.400 0 .6l-.4.600c-.2.200-.3.300-.1.600.2.300.8 1.300 1.700 2 1.100 1 2 1.300 2.300 1.400.3.100.5.100.6-.1l.9-1.100c.2-.3.400-.2.700-.1l1.800.9c.3.1.5.200.5.300.1.200.1.700-.1 1.300z"/></svg>' + esc2(HK_CONTACT.phone) + '</div>'); }
        if (HK_CONTACT.email) { ftC.push('<div class="ci"><svg viewBox="0 0 24 24" width="16" height="16" fill="#e7c873"><path d="M3 5h18a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V6a1 1 0 011-1zm9 7.2L4.5 7 4 8l8 5.3L20 8l-.5-1z"/></svg>' + esc2(HK_CONTACT.email) + '</div>'); }
        if (HK_CONTACT.address) { ftC.push('<div class="ci"><svg viewBox="0 0 24 24" width="16" height="16" fill="#e7c873"><path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>' + esc2(HK_CONTACT.address) + '</div>'); }
        if (HK_CONTACT.fb) { ftS.push(sv(HK_CONTACT.fb, 'Facebook', '<path d="M14 8V6.5c0-.7.3-1 1-1h2V2h-3c-3 0-4.5 2-4.5 4.5V8H7v3.5h2.5V22H14V11.5h2.7L17 8z"/>')); }
        if (HK_CONTACT.yt) { ftS.push(sv(HK_CONTACT.yt, 'YouTube', '<path d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/>')); }
        if (HK_CONTACT.ig) { ftS.push(sv(HK_CONTACT.ig, 'Instagram', '<path d="M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm0 2a3 3 0 00-3 3v10a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3zm5 3.5A4.5 4.5 0 1112 16.5 4.5 4.5 0 0112 7.5zm0 2A2.5 2.5 0 1014.5 12 2.5 2.5 0 0012 9.5zM17.3 6a1 1 0 11-1 1 1 1 0 011-1z"/>')); }
        var arch = '<svg viewBox="0 0 64 56" width="62" height="54" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 54V30c0-9 5-14 11-17 3-6 7-9 15-12 8 3 12 6 15 12 6 3 11 8 11 17v24"/><path d="M16 54V32c0-6 4-10 9-12 2-4 4-6 7-8 3 2 5 4 7 8 5 2 9 6 9 12v22"/><path d="M26 54V40c0-3 2-5 6-6 4 1 6 3 6 6v14"/></svg>';
        if (HK_CONTACT.wa) { ftS.push(sv('https://wa.me/' + String(HK_CONTACT.wa).replace(/\D/g, ''), 'WhatsApp', '<path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm4.9 13.700c-.2.600-1.200 1.100-1.700 1.200-.4.100-1 .1-3.100-.7-2.600-1.100-4.300-3.800-4.400-4-.1-.2-1-1.400-1-2.600s.6-1.900.9-2.100c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.200.1.400 0 .6l-.4.600c-.2.200-.3.300-.1.600.2.300.8 1.300 1.700 2 1.100 1 2 1.300 2.300 1.400.3.100.5.100.6-.1l.9-1.100c.2-.3.400-.2.700-.1l1.800.9c.3.100.5.200.5.300.1.200.1.700-.1 1.300z"/>')); }
        var ftHtml = '<div class="fg"><div class="fb">' + arch + '<span class="lt"><span class="l1">NEBRAS</span><span class="l2">Umrah</span></span></div>' +
            (ftC.length ? '<div class="fc"><h4>Our Contact Details</h4>' + ftC.join('') + '</div>' : '') +
            '<div class="fc"><h4>Quick Links</h4><a data-go="tiers">Umrah Packages</a><a data-go="htl">Our Hotels</a><a data-go="why">About Us</a><a data-go="ctc">Contact Us</a><a data-go="login">Agent Login</a><a data-go="reg">Register as Agent</a></div>' +
            (ftS.length ? '<div class="fc"><h4>Follow Us</h4><div class="so">' + ftS.join('') + '</div></div>' : '') +
            '<div class="fq"><span>May Allah accept</span><span>our Umrah</span></div></div>' +
            '<div class="pw"><div class="pat"></div><svg class="wl" viewBox="0 0 1200 96" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C300 10 700 60 1200 22" fill="none" stroke="#d2a948" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><div class="fl">&copy; ' + new Date().getFullYear() + ' NEBRAS Umrah. All Rights Reserved.</div></div>';
        var waNum = String(HK_CONTACT.wa || '').replace(/\D/g, ''),
            waBtn = waNum ? '<a class="btn ghost" href="https://wa.me/' + waNum + '" target="_blank" rel="noopener">Chat on WhatsApp</a>' : '',
            ftc = [HK_CONTACT.phone, HK_CONTACT.email].filter(Boolean).join(' &middot; ') || 'Umrah &middot; Tickets &middot; Hotels &middot; Transport';
        land.innerHTML =
            '<section class="cr" id="hk-svc"><h2>Our Services</h2><p class="sub">Complete Umrah solutions under one roof</p><div class="svs">' +
            '<div class="sv"><div class="sc"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M7 3h8l4 4v14H7z M15 3v4h4 M10 12h6 M10 16h6"/></svg></div><b>Umrah Visas &amp; Vouchers</b></div>' +
            '<div class="sv"><div class="sc"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M4 20V9l8-5 8 5v11 M9 20v-6h6v6"/></svg></div><b>Hotel Accommodation</b></div>' +
            '<div class="sv"><div class="sc"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3 15l18-9-4 14-5-5-3 4-1-5z"/></svg></div><b>Group Flight Tickets</b></div>' +
            '<div class="sv"><div class="sc"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3 16V8h13v8 M16 11h3l2 3v2h-5 M7 18.5a1.5 1.5 0 100-.01 M17 18.5a1.5 1.5 0 100-.01"/></svg></div><b>Private Transport</b></div>' +
            '<div class="sv"><div class="sc"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c0-4 4-6 8-6s8 2 8 6"/></svg></div><b>Guided Assistance</b></div>' +
            '</div></section>' +
            '<section class="alt" id="hk-pkg"><div class="pkx"><div class="pkl"><div class="cap2">Live Umrah Packages</div><h2>Open for booking now</h2>' +
            '<p class="sub">Current departures with seats available. Rates are per person. Sign in to the agent portal to see full details and book.</p>' +
            '<div class="lvb"><i></i>Seats updating live</div><div class="chp" id="hk-chp"></div>' +
            '<div class="pkb"><button class="btn" type="button" data-go="book">Book Now</button><button class="btn ghost" type="button" data-go="login">Agent Login</button><button class="btn ghost" type="button" data-go="reg">Register as Agent</button></div></div>' +
            '<div class="pkv" id="hk-pk"><div class="pkc"><p>Loading packages...</p></div></div></div><div class="rtb" id="hk-rtb" hidden></div></section>' +
            '<section class="cr" id="hk-htl"><h2>Our Hotel Collection</h2><p class="sub">Stay in the best hotels near the Haram</p><div class="hts">' +
            '<div class="ht2 mk" data-city="MAK" role="button" tabindex="0"><div class="ph" style="background-image:url(' + root() + 'client/custom/res/login/hotel-makkah.jpg)"></div><div class="tx"><h3>Makkah Hotels</h3><p>Just minutes from Masjid Al Haram</p><span class="go">View hotels &rarr;</span></div></div>' +
            '<div class="ht2 md" data-city="MED" role="button" tabindex="0"><div class="ph" style="background-image:url(' + root() + 'client/custom/res/login/hotel-madinah.jpg)"></div><div class="tx"><h3>Madinah Hotels</h3><p>Close to Al-Masjid an-Nabawi</p><span class="go">View hotels &rarr;</span></div></div>' +
            '</div></section>' +
            '<section class="nv" id="hk-why"><h2>Why Choose <span class="gs">NEBRAS Umrah?</span></h2><div class="wys">' +
            '<div class="wy"><svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5L16 9"/></svg><b>Own Hotel Allotment</b><span>Premium locations</span></div>' +
            '<div class="wy"><svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3 12l5-5 4 3 4-3 5 5-9 8z"/></svg><b>Reliable Services</b><span>You can trust</span></div>' +
            '<div class="wy"><svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M9 11a3 3 0 100-6 3 3 0 000 6z M16 11a2.5 2.5 0 100-5 M3 20c0-3.5 3-5 6-5s6 1.5 6 5 M16 15c3 0 5 1.5 5 4"/></svg><b>Experienced Team</b><span>Dedicated support</span></div>' +
            '<div class="wy"><svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true" fill="none" stroke="#e7c873" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/></svg><b>Complete Umrah</b><span>Arrangements</span></div>' +
            '<div class="wq">&ldquo;Your Peace of Mind<br>is Our Priority&rdquo;</div></div></section>' +
            '<section class="cr" id="hk-how"><div class="cap2">How it works</div><h2>Start selling Umrah in three steps</h2><p class="sub"></p><div class="grid">' +
            '<div class="card stp"><div class="num">1</div><h3>Register</h3><p>Fill the short form with your agency details. It takes under a minute.</p></div>' +
            '<div class="card stp"><div class="num">2</div><h3>Get approved</h3><p>Our team reviews your request and contacts you on WhatsApp or phone.</p></div>' +
            '<div class="card stp"><div class="num">3</div><h3>Book &amp; track</h3><p>Sign in to your portal to book packages, issue vouchers and follow every pilgrim.</p></div>' +
            '</div></section>' +
            (waNum ? '<section class="ctb" id="hk-ctc"><div class="ci2"><div class="cl"><h2>Ready to Book Your Umrah Journey?</h2><p>Contact us today for the best packages and personalized assistance.</p><div class="cb"><a class="wab" href="https://wa.me/' + waNum + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="18" height="18" fill="#0b2a5b"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm4.9 13.700c-.2.600-1.200 1.100-1.700 1.200-.4.100-1 .1-3.100-.7-2.600-1.100-4.300-3.800-4.400-4-.1-.2-1-1.400-1-2.600s.6-1.900.9-2.100c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.200.1.400 0 .6l-.4.600c-.2.200-.3.300-.1.600.2.300.8 1.300 1.700 2 1.100 1 2 1.300 2.300 1.400.3.100.5.100.6-.1l.9-1.100c.2-.3.400-.2.700-.1l1.800.9c.3.100.5.200.5.300.1.200.1.700-.1 1.300z"/></svg>Chat on WhatsApp</a><a class="cub" href="tel:' + String(HK_CONTACT.phone || '').replace(/[^\d+]/g, '') + '">Contact Us</a></div></div>' +
            '<form class="enq" id="hk-enq" novalidate><h3>Send Us an Enquiry</h3><div class="er"><input name="en" placeholder="Your Name" maxlength="80" aria-label="Your Name"><input name="ep" placeholder="Your Phone" maxlength="30" inputmode="tel" aria-label="Your Phone"></div><div class="er"><select name="eg" aria-label="Package"><option value="">Select Package</option><option>Economy Package</option><option>Standard Package</option><option>Premium / VIP Package</option></select><button type="submit">Submit Enquiry &rarr;</button></div><div class="em"></div></form></div></section>' : '<section class="alt" id="hk-ctc"><div class="cta"><div class="cap2">Join us</div><h2>Ready to Book Your Umrah Journey?</h2><p class="sub" style="margin-bottom:0">Register your agency or sign in to book.</p><div class="pkb" style="justify-content:center"><button class="btn" type="button" data-go="reg">Register as Agent</button><button class="btn ghost" type="button" data-go="login">Agent Login</button></div></div></section>') +
            '<footer class="ft">' + ftHtml + '</footer>';
        document.body.appendChild(land);
        (function () {
            var enq = land.querySelector('#hk-enq');
            if (!enq) { return; }
            enq.addEventListener('submit', function (e) {
                e.preventDefault();
                var n = enq.elements.en.value.trim(), p = enq.elements.ep.value.trim(), g = enq.elements.eg.value, m = enq.querySelector('.em'), wn = String(HK_CONTACT.wa || '').replace(/\D/g, '');
                if (!n || !p) { m.textContent = 'Please enter your name and phone number.'; return; }
                var t = 'Assalamu alaikum, I would like an Umrah enquiry.\nName: ' + n + '\nPhone: ' + p + (g ? '\nPackage: ' + g : '');
                window.open('https://wa.me/' + wn + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
                m.textContent = 'Opening WhatsApp so you can send your enquiry.';
                enq.reset();
            });
        })();
        (function () {
            var T = [['Economy Package', ['Comfortable Stay', 'Essential Services', 'Great Value'], 'a', '', 'center 45%'], ['Standard Package', ['Premium Hotels', 'Complete Assistance', 'Best Experience'], 'b', 'Most Popular', 'center 38%'], ['Premium / VIP Package', ['Luxury Hotels', 'Personalized Service', 'Ultimate Comfort'], 'c', '', 'center 58%']];
            var h = '<section class="cr" id="hk-tiers"><h2>Our Umrah Packages</h2><p class="sub">Choose the perfect package for your spiritual journey</p><div class="tiers">';
            T.forEach(function (t, i) {
                h += '<article class="tr' + (t[3] ? ' pop' : '') + '"><div class="tp" style="background-image:linear-gradient(180deg,rgba(11,42,91,.15),rgba(11,42,91,.55)),url(' + root() + 'client/custom/res/login/pkg-' + ['economy', 'standard', 'premium'][i] + '.jpg);background-position:' + t[4] + '">' + (t[3] ? '<em>' + t[3] + '</em>' : '') + '<b>' + t[0] + '</b></div><div class="tb">' +
                    t[1].map(function (x) { return '<div><i>&#10003;</i>' + x + '</div>'; }).join('') + '' + (i === 2 ? '<button class="btn" type="button" data-vip="1">Get Your VIP Offer &rarr;</button>' : '<button class="btn" type="button" data-go="book">Book Now &rarr;</button>') + '</div></article>';
            });
            land.insertAdjacentHTML('afterbegin', h + '</div></section>');
            var R = (HK_REVIEWS || []).filter(function (r) { return r && r.name && r.text; });
            var wn2 = String(HK_CONTACT.wa || '').replace(/\D/g, '');
            if (!R.length) {
                land.insertAdjacentHTML('beforeend', '<section class="cr" id="hk-rev"><h2>What Our Customers Say</h2><div class="rvs"><div class="rv emp"><div class="av">&#9733;</div><div><p>Reviews from our pilgrims and partner agents will appear here. Travelled with us? We would love to hear how it went.</p>' + (wn2 ? '<a class="rvb" href="https://wa.me/' + wn2 + '?text=' + encodeURIComponent('Assalamu alaikum, I would like to share my experience with Nebras Umrah.') + '" target="_blank" rel="noopener">Share your experience on WhatsApp</a>' : '') + '</div></div></div></section>');
            }
            if (R.length) {
                var rh = '<section class="cr" id="hk-rev"><h2>What Our Customers Say</h2><div class="rvs">';
                R.forEach(function (r) {
                    var st = Math.max(1, Math.min(5, +r.stars || 5)), ini = String(r.name).trim().split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
                    rh += '<div class="rv"><div class="av">' + esc2(ini) + '</div><div><p>&ldquo;' + esc2(String(r.text).replace(/^[\s"\u201c\u201d]+|[\s"\u201c\u201d]+$/g, '')) + '&rdquo;</p><b>' + esc2(r.name) + '</b><div class="stz">' + '&#9733;'.repeat(st) + '</div></div></div>';
                });
                land.insertAdjacentHTML('beforeend', rh + '</div></section>');
            }
            ['hk-tiers', 'hk-pkg', 'hk-htl', 'hk-svc', 'hk-why', 'hk-rev', 'hk-how', 'hk-ctc'].forEach(function (id) { var n = land.querySelector('#' + id); if (n) { land.insertBefore(n, land.querySelector('footer')); } });
            /* HKGV: guest video reviews, managed in the CRM under Marketing > Guest Videos */
            (function () {
                if (!document.getElementById('hk-gv-css')) {
                    var gs = document.createElement('style');
                    gs.id = 'hk-gv-css';
                    gs.textContent =
                        '#hk-land section#hk-gv{background:#0b2a5b;padding:64px 6vw 56px}#hk-land #hk-gv h2{color:#fff;margin-bottom:6px}#hk-land #hk-gv h2 em{color:#e7c873;font-style:normal}#hk-land #hk-gv .sub{color:#d7e0f2;margin-bottom:22px}' +
                        '#hk-gv .gch{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:26px}#hk-gv .gch button{border:1.5px solid #e7c873;background:transparent;color:#e7c873;border-radius:30px;padding:8px 18px;font:700 13px "Segoe UI",sans-serif;cursor:pointer}#hk-gv .gch button.on{background:#e7c873;color:#0b2a5b}' +
                        '#hk-gv .gro{display:flex;gap:26px;max-width:1180px;margin:0 auto;align-items:flex-start}#hk-gv .gbig{width:300px;flex:none}' +
                        '#hk-gv .gpo{position:relative;display:block;width:100%;border:0;padding:0;background:#14408a center/cover no-repeat;border-radius:16px;overflow:hidden;cursor:pointer;aspect-ratio:9/14}#hk-gv .gbig .gpo{box-shadow:0 0 0 3px #e7c873}#hk-gv .gpo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}' +
                        '#hk-gv .gpl{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:60px;height:60px;border-radius:50%;background:rgba(231,200,115,.96);color:#0b2a5b;display:flex;align-items:center;justify-content:center;font-size:22px;padding-left:4px;box-shadow:0 0 0 8px rgba(231,200,115,.3);animation:hkgvp 2s infinite}@keyframes hkgvp{50%{box-shadow:0 0 0 16px rgba(231,200,115,0)}}' +
                        '#hk-gv .gct{padding:9px 2px;text-align:left}#hk-gv .gct b{display:block;color:#fff;font:700 15px "Segoe UI",sans-serif;letter-spacing:.02em}#hk-gv .gct small{display:block;color:#aebbd6;font-size:12px;margin-top:2px}' +
                        '#hk-gv .gsd{flex:1;min-width:0}#hk-gv .gq{font:italic 22px/1.4 Georgia,serif;color:#f6e0a0;margin:0 0 4px;text-align:left}#hk-gv .gnx{font:700 11px "Segoe UI",sans-serif;letter-spacing:.14em;color:#aebbd6;margin:0 0 12px;text-align:left}' +
                        '#hk-gv .gst{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}#hk-gv .gst .gcd{width:132px;flex:none;scroll-snap-align:start;background:none;border:0;padding:0;text-align:left;cursor:pointer;color:inherit}#hk-gv .gst .gpo{border-radius:12px}#hk-gv .gst .gpl{width:34px;height:34px;font-size:13px;box-shadow:none;animation:none}#hk-gv .gst .gct b{font-size:11.5px}#hk-gv .gst .gct small{font-size:10px}' +
                        '#hk-gv .gbk{display:inline-block;margin-top:14px;background:#e7c873;color:#0b2a5b;border:0;border-radius:30px;padding:11px 22px;font:800 13px "Segoe UI",sans-serif;cursor:pointer}' +
                        '@media(max-width:820px){#hk-gv .gro{flex-direction:column;gap:14px}#hk-gv .gbig{width:min(300px,78vw);margin:0 auto}#hk-gv .gsd{width:100%}#hk-gv .gq{text-align:center;font-size:18px}#hk-gv .gnx{text-align:center}#hk-gv .gst .gcd{width:42vw}}' +
                        'html.hk-gvlock,html.hk-gvlock body{overflow:hidden!important}' +
                        '#hk-gvp{position:fixed;inset:0;z-index:6000;background:rgba(4,16,38,.96);display:flex;align-items:center;justify-content:center;overscroll-behavior:contain;font-family:"Segoe UI",Inter,system-ui,sans-serif}#hk-gvp .bx{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:94vw}#hk-gvp video{max-height:76vh;max-width:92vw;border-radius:14px;background:#000;box-shadow:0 0 0 3px #e7c873}' +
                        '#hk-gvp .nm{color:#fff;text-align:center}#hk-gvp .nm b{display:block;font-size:17px}#hk-gvp .nm small{color:#aebbd6;font-size:13px}#hk-gvp .cl{position:absolute;right:18px;top:16px;width:44px;height:44px;border-radius:50%;border:1.5px solid #e7c873;background:transparent;color:#e7c873;font-size:20px;cursor:pointer}' +
                        '#hk-gvp .ar{position:absolute;top:50%;transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:1.5px solid #e7c873;background:rgba(11,42,91,.7);color:#e7c873;font-size:20px;cursor:pointer}#hk-gvp .ar.l{left:14px}#hk-gvp .ar.r{right:14px}#hk-gvp .go{background:linear-gradient(90deg,#f1d98a,#d4af57);color:#0b2a5b;border:0;border-radius:30px;padding:11px 26px;font:800 14px "Segoe UI",sans-serif;cursor:pointer}';
                    document.head.appendChild(gs);
                }
                var gesc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
                var gu = function (u) { return /^(https?:)?\/\//.test(u) ? u : root() + u; };
                function pic(v, big) {
                    var u = gu(v.v);
                    return '<span class="gpo"' + (v.p ? ' style="background-image:url(' + gesc(gu(v.p)) + ')"' : '') + '>' + (v.p ? '' : '<video muted playsinline preload="metadata" src="' + gesc(u) + '#t=0.8"></video>') + '<span class="gpl">&#9654;</span></span>';
                }
                function label(v) { return (v.hotel || 'NEBRAS GUEST') + (v.city ? ' &middot; ' + (v.city.charAt(0) + v.city.slice(1).toLowerCase()) : ''); }
                function who(v) { var w = [v.guest, v.from].filter(Boolean).join(', '); return w || 'Guest review'; }
                fetch(root() + '?entryPoint=publicGuestVideos&v=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
                    var all = (j && j.list) || [];
                    if (!all.length) { return; }
                    var old = land.querySelector('#hk-gv'); if (old) { old.remove(); }
                    var sec = document.createElement('section');
                    sec.className = 'cr'; sec.id = 'hk-gv';
                    var htl = land.querySelector('#hk-htl');
                    if (htl && htl.nextSibling) { land.insertBefore(sec, htl.nextSibling); } else { land.insertBefore(sec, land.querySelector('footer')); }
                    var hot = '', L = all;
                    var hotels = []; all.forEach(function (v) { if (v.hotel && hotels.indexOf(v.hotel) < 0) { hotels.push(v.hotel); } });
                    function draw() {
                        L = all.filter(function (v) { return !hot || v.hotel === hot; });
                        var chips = '<button type="button" data-h="" class="' + (hot ? '' : 'on') + '">ALL HOTELS (' + all.length + ')</button>' + hotels.map(function (h) { return '<button type="button" data-h="' + gesc(h) + '" class="' + (hot === h ? 'on' : '') + '">' + gesc(h) + ' (' + all.filter(function (v) { return v.hotel === h; }).length + ')</button>'; }).join('');
                        var f = L[0];
                        sec.innerHTML = '<h2>Our guests, <em>in their own words</em></h2><p class="sub">Real Umrah guests, filmed at their hotel. Tap a video to watch.</p>' + (hotels.length ? '<div class="gch">' + chips + '</div>' : '') +
                            '<div class="gro"><div class="gbig"><button type="button" class="gpo-w" data-i="0" style="background:none;border:0;padding:0;width:100%;cursor:pointer">' + pic(f, 1) + '</button><div class="gct"><b>' + label(f) + '</b><small>' + gesc(who(f)) + '</small></div></div>' +
                            '<div class="gsd"><p class="gq">&ldquo;Hear it from the people who stayed there.&rdquo;</p>' + (L.length > 1 ? '<p class="gnx">MORE VIDEOS</p>' : '') + '<div class="gst">' + L.slice(1).map(function (v, k) { return '<button type="button" class="gcd" data-i="' + (k + 1) + '">' + pic(v) + '<span class="gct"><b>' + label(v) + '</b><small>' + gesc(who(v)) + '</small></span></button>'; }).join('') + '</div><button type="button" class="gbk" data-bk="1">Book your Umrah &rarr;</button></div></div>';
                    }
                    draw();
                    function player(i) {
                        var ov = document.getElementById('hk-gvp');
                        if (!ov) { ov = document.createElement('div'); ov.id = 'hk-gvp'; document.body.appendChild(ov); }
                        document.documentElement.classList.add('hk-gvlock');
                        var cur = i;
                        function show() {
                            var v = L[cur];
                            ov.innerHTML = '<button type="button" class="cl" aria-label="Close">&times;</button>' + (L.length > 1 ? '<button type="button" class="ar l" aria-label="Previous">&#8249;</button><button type="button" class="ar r" aria-label="Next">&#8250;</button>' : '') +
                                '<div class="bx"><video controls autoplay playsinline src="' + gesc(gu(v.v)) + '"' + (v.p ? ' poster="' + gesc(gu(v.p)) + '"' : '') + '></video><div class="nm"><b>' + label(v) + '</b><small>' + gesc(who(v)) + '</small></div><button type="button" class="go" data-bk="1">Book your Umrah &rarr;</button></div>';
                        }
                        function close() { var vd = ov.querySelector('video'); if (vd) { vd.pause(); vd.removeAttribute('src'); vd.load(); } ov.remove(); document.documentElement.classList.remove('hk-gvlock'); document.removeEventListener('keydown', key); }
                        function key(e) { if (e.key === 'Escape') { close(); } else if (e.key === 'ArrowRight' && L.length > 1) { cur = (cur + 1) % L.length; show(); } else if (e.key === 'ArrowLeft' && L.length > 1) { cur = (cur - 1 + L.length) % L.length; show(); } }
                        document.addEventListener('keydown', key);
                        ov.onclick = function (e) {
                            var t = e.target;
                            if (t.closest('.cl') || t === ov) { close(); }
                            else if (t.closest('.ar.r')) { cur = (cur + 1) % L.length; show(); }
                            else if (t.closest('.ar.l')) { cur = (cur - 1 + L.length) % L.length; show(); }
                            else if (t.closest('[data-bk]')) { close(); hkBook(); }
                        };
                        show();
                    }
                    sec.addEventListener('click', function (e) {
                        var b = e.target.closest('[data-h]');
                        if (b) { hot = b.getAttribute('data-h'); draw(); return; }
                        if (e.target.closest('[data-bk]')) { hkBook(); return; }
                        var c = e.target.closest('[data-i]');
                        if (c) { player(+c.getAttribute('data-i')); }
                    });
                }).catch(function () {});
            })();
            fetch(root() + 'client/custom/res/login/reviews.json?v=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
                var L = (Array.isArray(list) ? list : []).filter(function (r) { return r && r.name && r.text; }).slice(0, 12);
                if (!L.length) { return; }
                var rh = '<section class="cr" id="hk-rev"><h2>What Our Customers Say</h2><div class="rvs">';
                L.forEach(function (r) {
                    var st = Math.max(1, Math.min(5, +r.stars || 5)), ini = String(r.name).trim().split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('').toUpperCase();
                    rh += '<div class="rv"><div class="av">' + esc2(ini) + '</div><div><p>&ldquo;' + esc2(String(r.text).replace(/^[\s"\u201c\u201d]+|[\s"\u201c\u201d]+$/g, '')) + '&rdquo;</p><b>' + esc2(r.name) + '</b><div class="stz">' + '&#9733;'.repeat(st) + '</div></div></div>';
                });
                var tmp = document.createElement('div');
                tmp.innerHTML = rh + '</div></section>';
                var old = land.querySelector('#hk-rev'), sec = tmp.firstChild;
                if (old) { old.replaceWith(sec); } else { land.insertBefore(sec, land.querySelector('#hk-how') || land.querySelector('footer')); }
            }).catch(function () {});
        })();

        (function () {
            var C = HK_CONTACT, wa = String(C.wa || '').replace(/\D/g, ''), a = [];
            if (wa) { a.push('<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="26" height="26" fill="#fff"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm4.9 13.7c-.2.6-1.2 1.1-1.7 1.2-.4.1-1 .1-3.1-.7-2.6-1.1-4.3-3.8-4.4-4-.1-.2-1-1.4-1-2.6s.6-1.9.9-2.1c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.8.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg></a>'); }
            if (C.phone) { a.push('<a href="tel:' + String(C.phone).replace(/[^\d+]/g, '') + '" aria-label="Call">Call</a>'); }
            if (C.email) { a.push('<a href="mailto:' + String(C.email).replace(/[<>"]/g, '') + '" aria-label="Email">Mail</a>'); }
            if (a.length) { var dk = document.createElement('div'); dk.id = 'hk-dock'; dk.innerHTML = a.join(''); document.body.appendChild(dk); }
        })();
        loadPackages();

        var ov = document.createElement('div');
        ov.id = 'hk-ov2';
        ov.innerHTML = '<div class="bx"><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
            '<h3>Register as Agent</h3><div style="color:#dfe8f8;font-size:14px">Tell us about your agency. We will contact you to activate your portal login.</div>' +
            '<form novalidate><label>Agency name *</label><input name="agency" maxlength="120">' +
            '<div class="rw"><div><label>Your name *</label><input name="name" maxlength="100"></div><div><label>City</label><input name="city" maxlength="80"></div></div>' +
            '<div class="rw"><div><label>Mobile / WhatsApp *</label><input name="phone" maxlength="40" inputmode="tel"></div><div><label>Email *</label><input name="email" maxlength="120" type="email"></div></div>' +
            '<label>Preferred portal username</label><input name="username" maxlength="40" autocomplete="off">' +
            '<label>Who told you about us? (optional)</label><input name="told" maxlength="60" autocomplete="off" placeholder="Name of the agent or person">' +
            '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
            '<button class="go" type="submit">Send Registration</button><div class="msg"></div></form></div>';
        document.body.appendChild(ov);

        document.addEventListener('mousedown', function (e) {
            if (document.body.classList.contains('hk-show-login') && e.target.closest && !e.target.closest('#login')) { document.body.classList.remove('hk-show-login'); }
        });

        var f = ov.querySelector('form'), msg = ov.querySelector('.msg');
        ov.querySelector('.x').addEventListener('click', function () { ov.classList.remove('on'); });
        ov.addEventListener('mousedown', function (e) { if (e.target === ov) { ov.classList.remove('on'); } });
        f.addEventListener('submit', function (e) {
            e.preventDefault();
            var d = {}, i;
            for (i = 0; i < f.elements.length; i++) { if (f.elements[i].name) { d[f.elements[i].name] = f.elements[i].value; } }
            d.t = Math.round((Date.now() - (+ov.dataset.t || Date.now())) / 1000);
            d.ref = ref();
            var btn = f.querySelector('.go');
            btn.disabled = true;
            msg.style.color = '#e7c873';
            msg.textContent = 'Sending...';
            fetch(root() + 'api/v1/AgentApply/Apply', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(d)})
                .then(function (r) { return r.json().catch(function () { return {ok: false, message: 'Something went wrong.'}; }); })
                .then(function (j) {
                    btn.disabled = false;
                    if (j.ok) { msg.style.color = '#7ee2a8'; msg.textContent = 'Thank you! Our team will contact you shortly.'; f.reset(); }
                    else { msg.style.color = '#ff9b9b'; msg.textContent = j.message || 'Could not send. Please try again.'; }
                })
                .catch(function () { btn.disabled = false; msg.style.color = '#ff9b9b'; msg.textContent = 'Network error. Please try again.'; });
        });

        if (window.__hkLandClick) { document.removeEventListener('click', window.__hkLandClick); }
        window.__hkLandClick = function (e) {
            var wb = e.target.closest ? e.target.closest('[data-wa]') : null;
            if (wb) { var wn = String(HK_CONTACT.wa || '').replace(/\D/g, ''); if (wn) { window.open('https://wa.me/' + wn, '_blank', 'noopener'); } return; }
            var vp = e.target.closest ? e.target.closest('[data-vip]') : null;
            if (vp) { var vn = String(HK_CONTACT.wa || '').replace(/\D/g, ''); if (vn) { window.open('https://wa.me/' + vn + '?text=' + encodeURIComponent('Assalamu alaikum, I am interested in the Premium / VIP Umrah package. Please contact me with your best offer.'), '_blank', 'noopener'); } else if (HK_CONTACT.phone) { location.href = 'tel:' + String(HK_CONTACT.phone).replace(/[^\d+]/g, ''); } return; }
            var cub = e.target.closest ? e.target.closest('[data-cu]') : null;
            if (cub) { hkBook(undefined, {custom: 1}); return; }
            var gkb = e.target.closest ? e.target.closest('[data-gk]') : null;
            if (gkb) { hkBook(); return; }
            var bkp = e.target.closest ? e.target.closest('[data-pk]') : null;
            if (bkp) { hkBook(); return; }
            var hc = e.target.closest ? e.target.closest('[data-city]') : null;
            if (hc && !e.target.closest('#main, .record, .modal-dialog, .navbar')) { /* HKP25: public site only, never inside the CRM */ hkHotels(hc.getAttribute('data-city')); return; }
            var a = e.target.closest ? e.target.closest('[data-go],#hk-nav .lg') : null;
            if (!a) { return; }
            var g = a.getAttribute('data-go');
            if (g === 'book') { hkBook(); return; }
            if (g === 'reg') { if (window.pageYOffset > 20) { topThen(openForm); } else { openForm(); } return; }
            if (g === 'home') { document.body.classList.remove('hk-show-login'); toTop(); return; }
            if (!g || g === 'login') {
                var showLogin = function () {
                    if (!document.body.classList.contains('hk-show-login')) { hkPush('a', function () { document.body.classList.remove('hk-show-login'); }, root() + 'agent-login'); }
                    document.body.classList.add('hk-show-login');
                    setTimeout(function () { var u = document.querySelector('#login input'); if (u) { u.focus(); } }, 200);
                };
                if (window.pageYOffset > 20) { topThen(showLogin); } else { showLogin(); }
                return;
            }
            var t = document.getElementById('hk-' + g);
            if (t) {
                var rc = t.getBoundingClientRect(), room = window.innerHeight - 70, y = rc.top + window.pageYOffset - 70;
                if (rc.height < room) { y -= (room - rc.height) / 2; }
                window.scrollTo({top: Math.max(0, y), behavior: 'smooth'});
            }
        };
        document.addEventListener('click', window.__hkLandClick);
        window.addEventListener('scroll', function () {
            nav.classList.toggle('solid', window.pageYOffset > 40);
            var l = document.getElementById('hk-lv');
            if (l) { var h = l.querySelector('.hero'); if (h) { h.style.opacity = window.pageYOffset > 120 ? 0 : 1; h.style.transition = 'opacity .3s'; } }
        }, {passive: true});
    }


    function loadPackages() {
        var box = document.getElementById('hk-pk');
        if (!box) { return; }
        var M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        function esc(x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
        function pr(o) {
            var k = Object.keys(o || {});
            if (!k.length) { return ''; }
            var min = Math.min.apply(null, k.map(function (x) { return o[x]; }));
            var f = function (v) { return Math.round(v).toLocaleString('en-US'); };
            return '<div class="pr"><div class="lb">Starting from</div><div class="am"><small>PKR</small> ' + f(min) + '<em> per person</em></div>' +
                '<div class="rt">' + k.map(function (x) { return '<div><span>' + x + '</span><b>' + f(o[x]) + '</b></div>'; }).join('') + '</div></div>';
        }
        fetch(root() + '?entryPoint=publicPackages').then(function (r) { return r.json(); }).then(function (j) {
            var l = j.list || [];
            if (!l.length) { box.innerHTML = '<div class="card"><h3>New packages coming soon</h3><p>Register as an agent and we will tell you when the next departures open.</p></div>'; return; }
            var minOf = function (o) { var k = Object.keys(o || {}); return k.length ? Math.min.apply(null, k.map(function (x) { return o[x]; })) : 0; };
            var fm = function (v) { return Math.round(v).toLocaleString('en-US'); };
            var tile = function (g) {
                var p = g.p0, many = g.items.length > 1;
                var d = p.date ? p.date.split('-') : null;
                var ds = d ? (+d[2]) + ' ' + M[d[1] - 1].slice(0, 3) + ' ' + d[0] : '';
                var rt = hkRt((p.route || '').split(/\s*[-\u2013>]+\s*/));
                var route = rt.length > 1 ? esc(rt[0]) + ' <i></i> ' + esc(rt[rt.length - 1]) : esc(p.route);
                var shorts = function (nm) { var x = String(nm || '').replace(/\s*\bOR\s+SIMILAR\b/ig, '').split('/')[0].trim(); return x; };
                var opts = many ? '<div class="ht"><em>' + g.items.length + ' hotel options</em><span>' + g.items.slice(0, 3).map(function (q) { return '<b class="ol">' + esc(shorts(q.makkah)) + ' &middot; ' + esc(shorts(q.madinah)) + '</b>'; }).join('') + (g.items.length > 3 ? '<b class="ol">+ ' + (g.items.length - 3) + ' more</b>' : '') + '</span></div>' : '';
                var n = (p.mn + p.dn) ? (p.mn + p.dn) + ' nights' : '';
                var hot = function (lbl, name, nt) { return name ? '<div class="ht"><em>' + lbl + (nt ? ' &middot; ' + nt + ' nights' : '') + '</em><span>' + esc(name) + '</span></div>' : ''; };
                var from = g.min || minOf(p.pr);
                return '<div class="pkc"><div class="hd"><span class="dt">' + esc(ds) + '</span><span class="nt">' + esc(n) + '</span></div>' +
                    '<div class="rte2">' + route + '</div>' + (p.airline ? '<div class="al">' + esc(p.airline) + '</div>' : '') +
                    (many ? opts : hot('Makkah', p.makkah, p.mn) + hot('Madinah', p.madinah, p.dn)) +
                    '<div class="pr2"><div class="hkfl" style="margin:0 0 12px">' + (hkBuilder(p) ? 'Build your package: choose only what you need. Hotel and flight prices show when you book.' : 'Prices show when you book.') + '</div></div>' + (many ? '<button type="button" class="bk" data-gk="' + esc(g.key) + '">Choose hotels &amp; build</button>' : '<button type="button" class="bk" data-pk="' + esc(p.id) + '">' + (hkBuilder(p) ? 'Build my package' : 'Book this package') + '</button>') + '</div>';
            };
            var draw = function (list) {
            var cols = [[], [], []];
            hkGroups(list).forEach(function (g, i) { cols[i % 3].push(tile(g)); });
            cols = cols.filter(function (c) { return c.length; });
            box.className = 'pkv n' + cols.length;
            box.innerHTML = cols.map(function (c, ci) {
                return '<div class="pkcol ' + (ci % 2 ? 'dn' : 'up') + '"><div class="pkin">' + c.join('') + '</div></div>';
            }).join('');
            /* every column repeats its cards until one run is taller than the window, then runs twice so the loop never shows a gap */
            var run = function () {
                if (!document.body.contains(box)) { return; }
                var vh = box.clientHeight || 560;
                box.querySelectorAll('.pkcol').forEach(function (col) {
                    var inn = col.querySelector('.pkin');
                    var one = Array.prototype.map.call(inn.children, function (x) { return x.outerHTML; }).join('');
                    var guard = 0;
                    while (inn.scrollHeight < vh * 1.15 && guard++ < 12) { inn.insertAdjacentHTML('beforeend', one); }
                    var h = inn.scrollHeight;
                    inn.insertAdjacentHTML('beforeend', inn.innerHTML);
                    inn.style.animationDuration = Math.max(18, Math.round(h / 28)) + 's';
                });
            };
            setTimeout(run, 60);
            };
            var MF = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            var ms = [];
            l.forEach(function (p) { var m = p.date ? p.date.slice(0, 7) : ''; if (m && ms.indexOf(m) < 0) { ms.push(m); } });
            ms.sort();
            var chp = document.getElementById('hk-chp');
            if (chp) {
                if (ms.length > 1) {
                    chp.innerHTML = '<button type="button" class="on" data-m="">All</button>' + ms.map(function (m) { return '<button type="button" data-m="' + m + '">' + MF[+m.slice(5) - 1] + '</button>'; }).join('');
                    chp.addEventListener('click', function (e) {
                        var b = e.target.closest && e.target.closest('button');
                        if (!b) { return; }
                        chp.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
                        var m = b.getAttribute('data-m');
                        draw(m ? l.filter(function (p) { return p.date && p.date.slice(0, 7) === m; }) : l);
                    });
                } else { chp.style.display = 'none'; }
            }
            var rt = document.getElementById('hk-rtb');
            if (rt && l[0]) {
                var gs = hkGroups(l), secs = [], sm = {};
                gs.forEach(function (g) { var f = g.p0._f; if (!sm[f]) { sm[f] = {r: g.p0._r, n: 0, air: g.p0.airline, nn: (g.p0.mn + g.p0.dn)}; secs.push(f); } sm[f].n++; });
                var one = secs.length === 1;
                rt.innerHTML = secs.filter(function (f) { return sm[f].r.length > 1; }).map(function (f) {
                    var x = sm[f];
                    return '<div class="rts"><b>' + esc(x.r[0]) + '</b><div class="ln"></div><b>' + esc(x.r[x.r.length - 1]) + '</b><span>' + esc(one ? [x.air, x.nn ? x.nn + ' nights' : ''].filter(Boolean).join(' \u00b7 ') : x.n + ' departure' + (x.n === 1 ? '' : 's')) + '</span></div>';
                }).join('');
                rt.className = 'rtb' + (one ? '' : ' mu');
                rt.hidden = !rt.innerHTML;
            }
            draw(l);
        }).catch(function () { box.innerHTML = '<div class="card"><p>Packages are unavailable right now. Please sign in to see them.</p></div>'; });
    }

    function dropLanding() {
        document.body.classList.remove('hk-show-login');
        ['hk-nav', 'hk-land', 'hk-ov2', 'hk-dock'].forEach(function (id) { var n = document.getElementById(id); if (n) { n.remove(); } });
    }

    var timer = null, slide = 0;

    function base(f) {
        /* the agent portal lives in /portal/, so the app root is one level up */
        var root = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/');
        if (root.charAt(root.length - 1) !== '/') { root = root.replace(/[^\/]*$/, ''); }
        return root + 'client/custom/res/login/' + f;
    }

    function show(n) {
        slide = n;
        var l = document.getElementById('hk-lv');
        if (!l) { return; }
        var v = l.querySelectorAll('video');
        v.forEach(function (x, i) { x.classList.toggle('on', i === n); });
        var tv = v[n], ov = v[n === 0 ? 1 : 0];
        if (tv && tv.paused) { var pp = tv.play(); if (pp && pp.catch) { pp.catch(function () {}); } }
        if (ov) { setTimeout(function () { if (slide === n && !ov.paused) { ov.pause(); try { ov.currentTime = 0; } catch (e) {} } }, 1900); }
        l.querySelectorAll('.bars button').forEach(function (b, i) { b.classList.toggle('on', i === n); });
        l.querySelector('.cap').textContent = n === 0 ? 'Madinah al-Munawwarah' : 'Makkah al-Mukarramah';
    }

    function build() {
        var l = document.createElement('div');
        l.id = 'hk-lv';
        l.innerHTML =
            '<video muted loop playsinline autoplay preload="auto" poster="' + base('card-madinah.jpg') + '" src="' + base('madinah.mp4') + '?v=2' + '"></video>' +
            '<video muted loop playsinline preload="none" poster="' + base('card-makkah.jpg') + '" src="' + base('makkah.mp4') + '?v=2' + '"></video>' +
            '<div class="shade"></div>' +
            '<div class="hero"><div class="cap"></div><h1>Your Spiritual<br>Journey <span class="gs">Begins Here</span></h1>' +
            '<p>Experience the blessings of Umrah with our trusted services and premium arrangements.</p>' +
            '<div class="ctas"><button type="button" class="a" data-go="book">Book Your Umrah &rarr;</button><button type="button" class="b" data-go="htl">Our Hotels</button><button type="button" class="b" data-go="login">Agent Login</button>' + (String(HK_CONTACT.wa||'').replace(/\D/g,'') ? '<button type="button" class="b" data-wa="1">Chat on WhatsApp</button>' : '') + '</div><div class="bars"><button type="button" aria-label="Show Madinah"></button><button type="button" aria-label="Show Makkah"></button></div></div>';
        document.body.insertBefore(l, document.body.firstChild);
        l.querySelectorAll('.bars button').forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
        var vids = l.querySelectorAll('video');
        var p0 = vids[0].play(); if (p0 && p0.catch) { p0.catch(function () {}); }
        vids[0].addEventListener('playing', function () { vids[1].preload = 'auto'; vids[1].load(); }, {once: true});
        show(0);
        timer = setInterval(function () {
            var nx = slide === 0 ? 1 : 0;
            if (vids[nx].readyState < 3) { vids[nx].preload = 'auto'; vids[nx].load(); return; }
            show(nx);
        }, 7000);
    }

    function check() {
        var login = document.getElementById('login');
        var layer = document.getElementById('hk-lv');

        if (login) {
            document.body.classList.add('hk-login-on');
            if (!login.querySelector('.hk-x')) {
                var xb = document.createElement('button');
                xb.type = 'button'; xb.className = 'hk-x'; xb.setAttribute('aria-label', 'Close');
                xb.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
                xb.addEventListener('click', function () { document.body.classList.remove('hk-show-login'); });
                login.appendChild(xb);
            }
            if (!layer) { build(); }
            if (!document.getElementById('hk-nav')) { buildLanding(); hkRoute(); hkWelcome(); }
            var head = login.querySelector('.panel-heading');
            if (head && !head.querySelector('.hk-brand')) {
                var b = document.createElement('div');
                b.className = 'hk-brand';
                b.innerHTML = '<div class="n">Nebras <b>Travel Voucher</b></div><div class="s">Sign in to your desk</div><div class="r"></div>';
                head.appendChild(b);
            }
        } else {
            if (layer) { clearInterval(timer); layer.remove(); }
            if (layer || document.getElementById('hk-nav') || document.getElementById('hk-land') || document.body.classList.contains('hk-login-on') || document.body.classList.contains('hk-show-login')) {
                dropLanding();
                document.body.classList.remove('hk-login-on');
            }
        }
    }

    var mo = new MutationObserver(check);
    setInterval(check, 400);
    window.addEventListener('hashchange', check);
    function start() { mo.observe(document.body, {childList: true, subtree: true}); check(); }
    if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }
})();

/* HKOFB */
