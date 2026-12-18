define('custom:hotel-kurki-layout', [], function () {

    /* New-version notice: when the CRM files change, a centred pop-up asks the person to refresh so the update shows. */
    (function () {
        var known = null, shown = false;

        function check() {
            fetch('client/custom/version.txt?x=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.text() : null; }).then(function (v) {
                if (v === null) { return; }
                v = v.trim();
                if (known === null) { known = v; return; }
                if (v !== known && !shown) { shown = true; popup(); }
            }).catch(function () {});
        }

        function popup() {
            var d = document.createElement('div');
            d.id = 'hk-upd';
            d.style.cssText = 'position:fixed;inset:0;z-index:30000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.55)';
            d.innerHTML = '<div style="width:min(420px,92vw);background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;text-align:center;box-shadow:0 20px 60px rgba(8,34,68,.4)">' +
                '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:14px 18px;font-weight:700;font-size:17px;border-bottom:4px solid #d9b25f"><i class="fas fa-sync-alt"></i> New update available</div>' +
                '<div style="padding:20px 24px;color:#0b2a5b;font-size:15px;font-weight:600">The CRM has been updated. Please refresh to see the latest changes.</div>' +
                '<div style="display:flex;gap:12px;justify-content:center;padding:0 24px 22px"><button id="hk-upd-l" style="min-width:110px;height:42px;border-radius:21px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:800">Later</button>' +
                '<button id="hk-upd-r" style="min-width:110px;height:42px;border-radius:21px;border:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-weight:800">Refresh now</button></div></div>';
            document.body.appendChild(d);
            document.getElementById('hk-upd-r').onclick = function () { try { Object.keys(localStorage).forEach(function (k) { if (/^cache/i.test(k)) { localStorage.removeItem(k); } }); } catch (e) {} window.location.reload(true); };
            document.getElementById('hk-upd-l').onclick = function () { d.remove(); window.setTimeout(function () { shown = false; }, 600000); };
        }

        check();
        window.setInterval(check, 60000);
    })();

    /*
     * Hotel Kurki - dashboard layout
     *
     *  1. Every card grows until ALL of its content is visible, and the cards below move down
     *     (nothing is covered by the next card, nothing scrolls inside a card).
     *  2. Boxes inside a card rearrange when the card is narrow (phone, half-width card).
     *  3. Layout lock: the round button at the bottom right unlocks the cards so you can move and
     *     resize them; click it again to lock them where you put them.
     *     The dashboard is locked by default.
     *  4. Booking status badges in "Recent Bookings" get their colours.
     */

    if (window.__hkLayoutStarted) {
        return {};
    }

    window.__hkLayoutStarted = true;

    var KEY = 'hkLayoutUnlocked2';
    var button = null;
    var scheduled = false;
    var dragging = false;
    var steps = typeof WeakMap === 'function' ? new WeakMap() : null;
    var insideTimer = null;

    var STATUS = {
        'confirmed': 'confirmed',
        'pending': 'pending',
        'checked in': 'in',
        'checked out': 'out',
        'cancelled': 'cancelled',
        'canceled': 'cancelled',
        'no show': 'noshow'
    };

    /* the dashboard starts LOCKED; only a click on the lock button ('1') unlocks it */
    function isUnlocked() {
        try {
            return window.sessionStorage.getItem(KEY) === '1'; /* this tab only: every new visit starts locked */
        } catch (e) {
            return false;
        }
    }

    function setUnlocked(value) {
        try {
            window.sessionStorage.setItem(KEY, value ? '1' : '0');
        } catch (e) {
            // ignore
        }
    }

    /* only administrators ever see the lock button; everybody else just sees a finished dashboard */
    var isAdmin = false;
    var adminChecked = false;
    var adminTries = 0;

    function checkAdmin() {
        if (window.__hkIsAdmin === true) {
            isAdmin = true;
            adminChecked = true;
        }

        /* quick check: only administrators have the Administration link in the user menu */
        if (!isAdmin && document.querySelector('a[href="#Admin"], a[data-name="Admin"], .admin-menu-item, [data-action="admin"]')) {
            isAdmin = true;
            adminChecked = true;
        }

        if (adminChecked || !window.Espo || !Espo.Ajax) {
            return;
        }

        adminChecked = true;
        adminTries++;

        if (/\/portal\//.test(window.location.pathname)) { isAdmin = false; schedule(); return; }

        Espo.Ajax.getRequest('HotelKurki/Me').then(function (r) {
            isAdmin = isAdmin || !!(r && r.admin);
            schedule();
        }).catch(function () {
            adminChecked = adminTries >= 3;
        });
    }

    /* edit rights: not a known non-admin (window.__hkIsAdmin === false blocks) */
    function canEdit() {
        return window.__hkIsAdmin === true || isAdmin === true;
    }

    function ensureButton() {
        if (button) {
            return button;
        }

        button = document.createElement('button');
        button.type = 'button';
        button.id = 'hk-layout-toggle';

        button.addEventListener('click', function () {
            if (!canEdit()) {
                return;
            }

            setUnlocked(!isUnlocked());
            refresh();
        });

        document.body.appendChild(button);

        return button;
    }

    function paintStatuses() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-name="RecentBookings"] td span'), function (el) {
            if (el.children.length) {
                return;
            }

            var key = STATUS[(el.textContent || '').trim().toLowerCase()];

            if (key) {
                el.classList.add('hk-st', 'hk-st-' + key);
            }
        });
    }

    /* ---------------------------------------------------------------
     * 1. every card shows all of its content
     * --------------------------------------------------------------- */

    /* does this element draw something itself (text, image, field) rather than only hold other elements? */
    function drawsContent(el) {
        if (el.children.length === 0) {
            return true;
        }

        for (var i = 0; i < el.childNodes.length; i++) {
            var child = el.childNodes[i];

            if (child.nodeType === 3 && child.nodeValue.trim() !== '') {
                return true;
            }
        }

        return false;
    }

    /* how far down the card's real content reaches (containers that fill the box do not count) */
    function lowestPoint(item) {
        var top = item.getBoundingClientRect().top;
        var bottom = top;
        var content = item.querySelector('.grid-stack-item-content') || item;

        Array.prototype.forEach.call(content.querySelectorAll('*'), function (el) {
            var rect = el.getBoundingClientRect();

            if (rect.bottom <= bottom || (rect.height === 0 && rect.width === 0) || !drawsContent(el)) {
                return;
            }

            var position = window.getComputedStyle(el).position;

            // decorations (circles, shadows) do not count
            if (position === 'absolute' || position === 'fixed') {
                return;
            }

            bottom = rect.bottom;
        });

        return bottom - top;
    }

    function fitDashlets() {
        if (!steps || dragging) {
            return;
        }

        Array.prototype.forEach.call(document.querySelectorAll('.grid-stack-item'), function (item) {
            var container = item.closest('.grid-stack');
            var grid = container ? container.gridstack : null;
            var node = item.gridstackNode;

            if (!grid || !node) {
                return;
            }

            var height = item.getBoundingClientRect().height;
            var extra = lowestPoint(item) + 14 - height;

            /* the Hotel Kurki dashboard fills the page, so it also shrinks when its box is taller than its content */
            if (extra < -4 && item.querySelector('.hkd-banner')) {
                var rh = Math.max(10, height / Math.max(1, node.h));
                var fit = Math.max(4, Math.ceil((lowestPoint(item) + 14) / rh));

                if (fit < node.h) {
                    try {
                        grid.update(item, {h: fit});
                    } catch (error) {
                        try {
                            grid.update(item, undefined, undefined, undefined, fit);
                        } catch (error2) {
                            // leave as it is
                        }
                    }
                }

                return;
            }

            if (extra <= 2) {
                steps.delete(item);

                return;
            }

            var done = steps.get(item) || 0;

            if (done > 12 || node.h >= 80) {
                return;
            }

            steps.set(item, done + 1);

            var rowHeight = Math.max(10, height / Math.max(1, node.h));
            var rows = node.h + Math.max(1, Math.ceil(extra / rowHeight));

            try {
                grid.update(item, {h: rows});
            } catch (error) {
                try {
                    grid.update(item, undefined, undefined, undefined, rows); // older gridstack
                } catch (error2) {
                    // leave as it is
                }
            }
        });
    }

    /* ---------------------------------------------------------------
     * 2. boxes inside a card fit the width of the card
     * --------------------------------------------------------------- */

    function fitInside() {
        Array.prototype.forEach.call(document.querySelectorAll('.dashlet *, .grid-stack-item-content *'), function (el) {
            // chart / tile grids that size themselves (Hotel Kurki Dashboard) must not be collapsed
            if (el.closest && el.closest('[data-hk-keep], .hkd-bars, .hkd-rs')) {
                if (el.hasAttribute('data-hk-tracks')) {
                    el.style.gridTemplateColumns = '';
                    el.removeAttribute('data-hk-tracks');
                }
                return;
            }

            var style = window.getComputedStyle(el);

            if (style.display === 'grid') {
                var tracks = style.gridTemplateColumns.split(' ').filter(Boolean).length;
                var original = parseInt(el.getAttribute('data-hk-tracks') || '0', 10);
                var base = original || tracks;
                var allowed = Math.max(1, Math.floor(el.clientWidth / 100));

                if (base > 1 && base > allowed) {
                    var columns = allowed;

                    while (columns > 1 && base % columns !== 0) {
                        columns--;
                    }

                    if (!original) {
                        el.setAttribute('data-hk-tracks', String(tracks));
                    }

                    el.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
                } else if (original) {
                    el.style.gridTemplateColumns = '';
                    el.removeAttribute('data-hk-tracks');
                }
            } else if (style.display === 'flex' && style.flexDirection.indexOf('row') === 0
                && style.flexWrap === 'nowrap' && el.scrollWidth > el.clientWidth + 2) {
                el.style.flexWrap = 'wrap';
            }
        });
    }

    function scheduleInside() {
        window.clearTimeout(insideTimer);

        insideTimer = window.setTimeout(function () {
            fitInside();
            schedule();
        }, 150);
    }

    /* ---------------------------------------------------------------
     * 3. lock / unlock
     * --------------------------------------------------------------- */

    function refresh() {
        scheduled = false;

        if (!document.body) {
            return;
        }

        checkAdmin();

        /* a non-admin can never be in the unlocked state */
        var unlocked = canEdit() && isUnlocked();
        var onDashboard = !!document.querySelector('.dashlet, .grid-stack-item');

        document.body.classList.toggle('hk-locked', !unlocked);
        document.body.classList.toggle('hk-unlocked', unlocked);
        document.body.classList.toggle('hk-home', onDashboard);

        /* Espo starts the grid with moving and resizing off; switch them on only while the layout is unlocked */
        [].forEach.call(document.querySelectorAll('.grid-stack'), function (c) {
            var g = c.gridstack;

            if (g && g.enableMove && c.getAttribute('data-hk-edit') !== (unlocked ? '1' : '0')) {
                c.setAttribute('data-hk-edit', unlocked ? '1' : '0');
                g.enableMove(unlocked);
                g.enableResize(unlocked);
            }
        });

        var b = ensureButton();

        /* the button shows on the dashboard unless the CRM knows the user is not an administrator */
        b.style.display = onDashboard && canEdit() && unlocked ? '' : 'none'; /* visible only while editing; Ctrl+Alt+L starts editing */
        b.classList.toggle('hk-editing', unlocked);

        // only touch the button when its state changes (changing it on every check would trigger the next check forever)
        var state = unlocked ? 'unlocked' : 'locked';

        if (b.getAttribute('data-state') !== state) {
            b.setAttribute('data-state', state);

            b.title = unlocked ? 'Editing layout - click to lock' : 'Layout locked - click to edit';
            b.innerHTML = unlocked
                ? '<span class="fas fa-lock-open"></span><span class="hk-lt-text"> Editing layout &mdash; click to lock</span>'
                : '<span class="fas fa-lock"></span><span class="hk-lt-text"> Edit layout</span>';
        }

        paintStatuses();
        addRemoveButtons();
        fitDashlets();
    }

    /*
     * A "Remove" button on the bar of every card (shown while the layout is not locked).
     * It uses the card's own "Remove" action, even when the card hides its three-dot menu.
     */
    function addRemoveButtons() {
        Array.prototype.forEach.call(document.querySelectorAll('.dashlet'), function (dashlet) {
            var bar = dashlet.querySelector('.panel-heading, .dashlet-header');

            if (!bar || bar.querySelector('.hk-remove')) {
                return;
            }

            var remove = document.createElement('button');

            remove.type = 'button';
            remove.className = 'hk-remove';
            remove.title = 'Remove this card from the dashboard';
            remove.innerHTML = '&#10005; Remove';

            ['mousedown', 'touchstart', 'pointerdown'].forEach(function (type) {
                remove.addEventListener(type, function (event) {
                    event.stopPropagation(); // do not start moving the card
                });
            });

            remove.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();

                var link = null;

                Array.prototype.forEach.call(dashlet.querySelectorAll('[data-action]'), function (el) {
                    if (!link && /remove/i.test(el.getAttribute('data-action') || '')) {
                        link = el;
                    }
                });

                if (link) {
                    link.click(); // EspoCRM asks "Are you sure?" and removes the card
                } else {
                    window.alert('This card has no Remove action. Please tell the developer the name of the card.');
                }
            });

            bar.appendChild(remove);
        });
    }

    function schedule() {
        if (scheduled) {
            return;
        }

        scheduled = true;
        window.requestAnimationFrame(refresh);
    }

    /*
     * While locked, stop presses inside the dashboard grid from reaching the drag / resize code
     * (links, buttons and fields keep working). While unlocked, remember that a card is being moved,
     * so the boxes are not resized under the person's hand.
     */
    ['mousedown', 'touchstart', 'pointerdown'].forEach(function (type) {
        document.addEventListener(type, function (event) {
            var target = event.target;

            if (!target || !target.closest || !target.closest('.grid-stack-item')) {
                return;
            }

            if (canEdit() && isUnlocked()) {
                dragging = true;

                return;
            }

            if (target.closest('input, select, textarea, button, [contenteditable="true"]')) {
                return;
            }

            event.stopPropagation();
        }, true);
    });

    ['mouseup', 'touchend', 'pointerup', 'touchcancel'].forEach(function (type) {
        document.addEventListener(type, function () {
            if (dragging) {
                dragging = false;
                window.setTimeout(schedule, 250);
            }
        }, true);
    });

    /* Ctrl + Alt + L locks / unlocks the dashboard layout (nobody sees a button unless they are an admin or have unlocked) */
    document.addEventListener('keydown', function (event) {
        if (event.ctrlKey && event.altKey && (event.key === 'l' || event.key === 'L')) {
            if (!canEdit()) {
                return;
            }

            event.preventDefault();
            setUnlocked(!isUnlocked());
            refresh();
        }
    });

    /* used by the lock link in the dashboard footer */
    window.__hkLayoutToggle = function () {
        if (!canEdit()) {
            return false;
        }

        setUnlocked(!isUnlocked());
        refresh();

        return isUnlocked();
    };
    window.__hkLayoutIsUnlocked = function () {
        return canEdit() && isUnlocked();
    };

    function start() {
        refresh();

        new MutationObserver(function () {
            schedule();
            scheduleInside();
        }).observe(document.body, {childList: true, subtree: true});

        window.addEventListener('resize', scheduleInside);
        window.addEventListener('hashchange', schedule);

        // the cards load their data a moment after the page: check again a few times
        [400, 1500, 4000, 9000].forEach(function (delay) {
            window.setTimeout(scheduleInside, delay);
        });
    }

    /* menu-open: the side menu is always the full menu (never the icon-only one) and has no minimize button */
    (function () {
        function open() {
            if (document.body && document.body.classList.contains('minimized')) { document.body.classList.remove('minimized'); }
        }
        function go() {
            open();
            new MutationObserver(open).observe(document.body, {attributes: true, attributeFilter: ['class']});
        }
        if (document.body) { go(); } else { document.addEventListener('DOMContentLoaded', go); }
    })();

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start);
    }

    return {};
});
