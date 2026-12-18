```javascript
/* =========================================================
   HOTEL KURKI - CUSTOM LOGO
   ========================================================= */

(function () {

    function replaceHotelKurkiLogo() {

        var logo = document.querySelector(
            '#navbar .navbar-logo-container img.logo'
        );

        if (!logo) {
            return;
        }

        /* =====================================================
           CUSTOM LOGO FILE
           ===================================================== */

        logo.src =
            '/hotel-kurki/EspoCRM-9.2.7/nebras-logo.png';

        logo.removeAttribute('srcset');

        /* =====================================================
           LOGO SIZE
           ===================================================== */

        logo.style.width = '190px';
        logo.style.height = '58px';

        logo.style.maxWidth = '190px';
        logo.style.maxHeight = '58px';

        logo.style.objectFit = 'contain';

        logo.style.display = 'block';

        logo.style.margin = '0 auto';

        logo.style.opacity = '1';
        logo.style.visibility = 'visible';

        /* Don't alter the logo colors */
        logo.style.filter = 'none';


        /* =====================================================
           LOGO CONTAINER
           ===================================================== */

        var container = document.querySelector(
            '#navbar .navbar-logo-container'
        );

        if (container) {

            /* Keep navbar DARK BLUE */
            container.style.background =
                '#082B55';

            container.style.display = 'flex';

            container.style.alignItems = 'center';

            container.style.justifyContent = 'center';

            container.style.padding = '8px';

            container.style.minHeight = '78px';
        }


        /* =====================================================
           LOGO LINK
           ===================================================== */

        var brand = logo.closest(
            'a.navbar-brand.nav-link'
        );

        if (brand) {

            /*
             * WHITE BACKGROUND ONLY BEHIND LOGO
             * so black logo text is readable.
             */

            brand.style.background =
                '#FFFFFF';

            brand.style.display = 'flex';

            brand.style.alignItems = 'center';

            brand.style.justifyContent = 'center';

            brand.style.width = '220px';

            brand.style.height = '68px';

            brand.style.padding = '5px 12px';

            brand.style.margin = '0 auto';

            brand.style.borderRadius = '8px';

            brand.style.boxShadow =
                '0 2px 8px rgba(0,0,0,0.25)';

            brand.style.overflow = 'hidden';
        }
    }


    /* =========================================================
       RUN AFTER PAGE LOAD
       ========================================================= */

    document.addEventListener(
        'DOMContentLoaded',
        replaceHotelKurkiLogo
    );


    /* =========================================================
       ESPoCRM LOADS NAVBAR DYNAMICALLY
       ========================================================= */

    setTimeout(
        replaceHotelKurkiLogo,
        500
    );

    setTimeout(
        replaceHotelKurkiLogo,
        1500
    );

    setTimeout(
        replaceHotelKurkiLogo,
        3000
    );


    /* =========================================================
       WATCH NAVBAR
       ========================================================= */

    var observer = new MutationObserver(
        function () {
            replaceHotelKurkiLogo();
        }
    );

    observer.observe(
        document.body,
        {
            childList: true,
            subtree: true
        }
    );

})();
```
