/* Urdu / English switch. Choice is kept on this phone. Only the words change; every action and every record sent to the CRM is identical. */
(function () {
    var L = 'en'; try { L = localStorage.getItem('nebras-lang') || 'en'; } catch (x) {}
    var D = {
'MADE TODAY':'آج بنے','WAITING APPROVAL':'منظوری کے منتظر','TRAVELLING IN 7 DAYS':'7 دن میں سفر','HOTEL TO BOOK BY HAND':'ہوٹل ہاتھ سے بُک کرنا ہے','NOT FULLY PAID':'مکمل ادائیگی نہیں','DRAFTS':'ڈرافٹ','TRAVELLING SOON':'جلد سفر','BOOK THE HOTEL BY HAND':'ہوٹل ہاتھ سے بُک کریں','LATEST VOUCHERS':'تازہ ترین واؤچر','DRAFT':'ڈرافٹ','APPROVED':'منظور شدہ','CHECKED-OUT':'چیک آؤٹ ہو چکے','PASSENGERS WAITING':'منتظر مسافر',
'NEBRAS KSA':'نبراس کے ایس اے','NEBRAS TRAVEL VOUCHER':'نبراس ٹریول واؤچر','SIGN IN TO YOUR DESK':'اپنے ڈیسک میں داخل ہوں',
'USER NAME':'صارف کا نام','PASSWORD':'پاس ورڈ','YOUR USER NAME':'آپ کا صارف نام','YOUR PASSWORD':'آپ کا پاس ورڈ','SIGN IN':'داخل ہوں','SIGN OUT':'باہر نکلیں',
'MADINAH AL-MUNAWWARAH':'مدینہ منورہ','MAKKAH AL-MUKARRAMAH':'مکہ مکرمہ','MADINAH':'مدینہ','MAKKAH':'مکہ','OTHER':'دیگر',
'REFRESH':'تازہ کریں','‹ HOME':'‹ ہوم','‹ BACK':'‹ واپس','✕ BACK':'✕ واپس','BACK':'واپس','HOME':'ہوم','CLOSE':'بند کریں','CANCEL':'منسوخ','CONTINUE':'جاری رکھیں','OK':'ٹھیک ہے','YES':'جی ہاں',
'IN / OUT':'آمد / روانگی','CHECK IN / OUT':'چیک اِن / چیک آؤٹ','KURKI BOARD':'کرکی بورڈ','CLEANING PAGE':'صفائی کا صفحہ','CLEANING':'صفائی','TRANSPORT':'ٹرانسپورٹ','VOUCHERS':'واؤچر','VOUCHER':'واؤچر','TRAVEL VOUCHER':'ٹریول واؤچر','FLIGHTS':'پروازیں',
'TODAY':'آج','TOMORROW':'کل','MORE':'مزید','QUICK LINKS':'فوری لنک','ALL CITIES':'تمام شہر','ALL':'سب','SEARCH':'تلاش','FIND':'تلاش','SEARCHING…':'تلاش جاری ہے…','LOADING…':'لوڈ ہو رہا ہے…','LOADING SLIP…':'پرچی لوڈ ہو رہی ہے…',
'NO INTERNET - CHANGES CANNOT BE SAVED':'انٹرنیٹ نہیں ہے - تبدیلیاں محفوظ نہیں ہوں گی','NO INTERNET CONNECTION.':'انٹرنیٹ کنکشن نہیں ہے۔',
'NEEDS STAFF ACTION':'عملے کی کارروائی درکار','GUESTS WHO DID NOT CHECK IN BY THE CUT-OFF, OR ARE STILL CHECKED IN AFTER THEIR CHECK-OUT DATE.':'وہ مہمان جو مقررہ وقت تک چیک اِن نہیں ہوئے، یا چیک آؤٹ کی تاریخ کے بعد بھی چیک اِن ہیں۔','CHECK-INS':'چیک اِن','CHECK-OUTS':'چیک آؤٹ','CHECK IN':'چیک اِن','CHECK OUT':'چیک آؤٹ','CHECK-IN -':'چیک اِن -','CHECK-OUT -':'چیک آؤٹ -','CHECKED IN':'چیک اِن ہو چکے','CHECKED OUT':'چیک آؤٹ ہو چکے',
'ARRIVALS WAITING TO CHECK IN':'چیک اِن کے منتظر مہمان','GUESTS DUE TO CHECK OUT TODAY':'آج چیک آؤٹ ہونے والے مہمان','NO CHECK-INS.':'کوئی چیک اِن نہیں۔','NO CHECK-OUTS.':'کوئی چیک آؤٹ نہیں۔',
'TOTAL ROOMS':'کل کمرے','EMPTY ROOMS':'خالی کمرے','FREE BEDS':'خالی بیڈ','BEDS FREE ON':'خالی بیڈ بتاریخ','ROOMS TO CLEAN':'صفائی والے کمرے','TO CLEAN':'صفائی باقی','NEEDS ATTENTION':'توجہ درکار','NEED A ROOM':'کمرہ درکار',
'AVAILABLE':'دستیاب','OCCUPIED':'مصروف','RESERVED':'ریزرو','NEEDS CLEANING':'صفائی درکار','OUT OF ORDER':'خراب / بند','MAINTENANCE':'مرمت','DIRTY':'گندا','CLEAN':'صاف','BLOCK':'بلاک','FULL':'بھرا ہوا','FREE':'خالی','PARTLY':'جزوی',
'CLEAN - READY':'صاف - تیار','START CLEANING':'صفائی شروع کریں','CLEANED ✓':'صفائی مکمل ✓','BLOCK - OUT OF ORDER':'بلاک - خراب','BLOCK - MAINTENANCE':'بلاک - مرمت','BACK IN SERVICE':'دوبارہ استعمال میں',
'BLOCK / CLEANING / STATUS':'بلاک / صفائی / حالت','MAINTENANCE / OUT OF ORDER':'مرمت / خراب کمرے','ROOMS OUT OF SERVICE':'بند کمرے','OUT OF SERVICE':'بند ہے','NO ROOM IS OUT OF SERVICE.':'کوئی کمرہ بند نہیں۔',
'NOTHING WAITING TO BE CLEANED.':'صفائی کے لیے کچھ باقی نہیں۔','WAITING FOR CLEANING.':'صفائی کا انتظار ہے۔','THIS ROOM IS BLOCKED.':'یہ کمرہ بلاک ہے۔','NO ROOMS MATCH.':'کوئی کمرہ نہیں ملا۔','NO ROOM WITH THAT NUMBER.':'اس نمبر کا کوئی کمرہ نہیں۔','FIND A ROOM NUMBER':'کمرہ نمبر تلاش کریں',
'GIVE ROOM':'کمرہ دیں','GIVE / MOVE ROOMS':'کمرے دیں / بدلیں','MOVE / CHANGE ROOMS':'کمرے بدلیں / تبدیل کریں','SAVE ROOMS':'کمرے محفوظ کریں','CHOOSE ROOMS':'کمرے منتخب کریں','NOT ALLOCATED':'کمرہ نہیں ملا','NO ROOM':'کمرہ نہیں',
'BOOKINGS WAITING FOR A ROOM':'کمرے کے منتظر بکنگ','ALL CLEAR - NOTHING WAITING':'سب ٹھیک ہے - کوئی انتظار میں نہیں','RECENT ROOM MOVES':'حالیہ کمرے کی تبدیلیاں','NO ROOM MOVES YET.':'ابھی کوئی تبدیلی نہیں۔',
'TAP THE ROOMS BELOW. SELECTED:':'نیچے کمرے منتخب کریں۔ منتخب:','TAP AT LEAST ONE ROOM.':'کم از کم ایک کمرہ منتخب کریں۔','EMPTY. TAP "GIVE ROOM" ON A WAITING BOOKING, THEN TAP THIS ROOM.':'خالی ہے۔ منتظر بکنگ پر "کمرہ دیں" دبائیں، پھر یہ کمرہ دبائیں۔',
'THIS BOOKING HAS NO ROOM ON THIS DATE YET - USE GIVE ROOM.':'اس تاریخ پر اس بکنگ کا کمرہ نہیں - "کمرہ دیں" استعمال کریں۔',
'SWITCH HOTEL':'ہوٹل بدلیں','CHANGE HOTEL':'ہوٹل تبدیل کریں','NEW HOTEL':'نیا ہوٹل','HOTEL CHANGED':'ہوٹل بدل دیا گیا','NO HOTEL':'ہوٹل نہیں','HOTELS':'ہوٹل','NO OTHER HOTEL IN THIS CITY.':'اس شہر میں کوئی اور ہوٹل نہیں۔','NO HOTEL LINES.':'ہوٹل کی کوئی لائن نہیں۔',
'GUESTS IN THIS HOTEL - MOVE OR CHANGE HOTEL':'اس ہوٹل کے مہمان - منتقل کریں یا ہوٹل بدلیں','NO SPACE (HOTEL FULL)':'جگہ نہیں (ہوٹل بھرا ہے)','SWITCH TO':'تبدیل کریں','IS NOW AT':'اب یہاں ہیں','NOW HAS ROOM(S)':'کے پاس اب کمرے ہیں',
'CONFIRMATION NO':'کنفرمیشن نمبر','CONFIRMATION NUMBER':'کنفرمیشن نمبر','CONFIRMATION:':'کنفرمیشن:','NEW CONFIRMATION:':'نئی کنفرمیشن:','HOTEL CONFIRMATION NO':'ہوٹل کنفرمیشن نمبر','CONFIRMATION SAVED':'کنفرمیشن محفوظ ہو گئی','· CONF':'· کنف',
'GUEST REQUEST':'مہمان کی درخواست','FAMILY HEAD':'فیملی سربراہ','AGENT':'ایجنٹ','PAX':'مسافر','GUESTS IN ROOM':'کمرے میں مہمان','· GUESTS IN ROOM':'· کمرے میں مہمان','ROOM:':'کمرہ:','ROOM':'کمرہ','ROOMS':'کمرے','ROOMS -':'کمرے -','FLOOR':'منزل','BEDS':'بیڈ','MALE SHARING':'مرد شیئرنگ','FEMALE SHARING':'خواتین شیئرنگ','CONFIRMED':'تصدیق شدہ','PENDING':'زیر التواء',
'TYPE A VOUCHER NUMBER SUCH AS TV-00068, AN AGENT OR A GUEST NAME.':'واؤچر نمبر جیسے TV-00068، ایجنٹ یا مہمان کا نام لکھیں۔','VOUCHER NO, AGENT OR GUEST NAME':'واؤچر نمبر، ایجنٹ یا مہمان کا نام','NO VOUCHER FOUND.':'کوئی واؤچر نہیں ملا۔',
'TRIPS':'سفر','TRIPS -':'سفر -','TRIP':'سفر','· TRIP':'· سفر','NEW TRIP':'نیا سفر','NEW TRIP ·':'نیا سفر ·','MAKE TRIP':'سفر بنائیں','TRIP MADE':'سفر بن گیا','TRIP DONE':'سفر مکمل','TRIP CANCELLED':'سفر منسوخ','CANCEL TRIP':'سفر منسوخ کریں','START TRIP':'سفر شروع کریں','START':'شروع','DONE':'مکمل','(DONE:':'(مکمل:',
'PLANNED':'منصوبہ بند','ON THE WAY':'راستے میں','CANCELLED':'منسوخ','SET STATUS':'حالت بدلیں','- SET STATUS':'- حالت بدلیں','STATUS':'حالت','SELECT':'منتخب کریں','✓ SELECTED':'✓ منتخب','CLEAR':'صاف کریں','ADD HERE':'یہاں شامل کریں','PUT HERE':'یہاں رکھیں',
'PASSENGERS WAITING (FROM VOUCHERS) -':'مسافر انتظار میں (واؤچر سے) -','TRANSPORT GROUPS WAITING FOR A VEHICLE':'گاڑی کے منتظر گروپ','NOBODY WAITING. PASSENGERS COME IN AUTOMATICALLY FROM EVERY TRAVEL VOUCHER.':'کوئی انتظار میں نہیں۔ مسافر ہر ٹریول واؤچر سے خود آ جاتے ہیں۔',
'NO OPEN TRIP YET. USE SELECT, THEN NEW TRIP.':'ابھی کوئی کھلا سفر نہیں۔ "منتخب کریں" پھر "نیا سفر" دبائیں۔','NO TRIPS YET. SELECT PASSENGERS BELOW, THEN MAKE A TRIP.':'ابھی کوئی سفر نہیں۔ نیچے مسافر منتخب کریں، پھر سفر بنائیں۔','NO TRANSPORT LINES.':'ٹرانسپورٹ کی کوئی لائن نہیں۔',
'ADD TO TRIP':'سفر میں شامل کریں','ADD TO TRIP ·':'سفر میں شامل کریں ·','ADDED TO TRIP':'سفر میں شامل ہو گئے','ADD PASSENGERS':'مسافر شامل کریں','+ ADD PASSENGERS MANUALLY':'+ مسافر خود شامل کریں','BACK TO WAITING':'انتظار میں واپس','UNASSIGN':'ہٹائیں','ASSIGN':'تفویض','REMOVE':'ہٹائیں','REMOVED':'ہٹا دیا گیا','TYPE THE GUEST OR GROUP NAME.':'مہمان یا گروپ کا نام لکھیں۔',
'REMOVE THIS PASSENGER GROUP FROM THE BOARD?':'کیا اس مسافر گروپ کو بورڈ سے ہٹانا ہے؟','CANCEL THIS TRIP? ITS PASSENGERS GO BACK TO WAITING.':'کیا یہ سفر منسوخ کریں؟ اس کے مسافر انتظار میں واپس چلے جائیں گے۔','MARK THIS TRIP AS DONE?':'کیا یہ سفر مکمل کر دیں؟','START THIS TRIP NOW?':'کیا یہ سفر ابھی شروع کریں؟','PLEASE CONFIRM':'براہ کرم تصدیق کریں',
'BUS / DRIVER':'بس / ڈرائیور','BUS / DRIVER ·':'بس / ڈرائیور ·','BUS / VEHICLE':'بس / گاڑی','DRIVER':'ڈرائیور','VENDOR':'وینڈر','ROUTE':'روٹ','TIME':'وقت','SEATS)':'سیٹیں)','· NO SEATS':'· سیٹیں نہیں','NO VEHICLE':'گاڑی نہیں','NO DRIVER':'ڈرائیور نہیں','NO DRIVER YET':'ابھی ڈرائیور نہیں','NOT ENOUGH SEATS':'سیٹیں کافی نہیں','CHOOSE A VEHICLE':'گاڑی منتخب کریں','CHOOSE A VEHICLE.':'گاڑی منتخب کریں۔','THIS TRIP CARRIES':'اس سفر میں ہیں','PASSENGERS.':'مسافر۔',
'TRIP COST (BUS / DRIVER / FUEL)':'سفر کا خرچ (بس / ڈرائیور / ایندھن)','TRIP COST (SAR)':'سفر کا خرچ (ریال)','TOTAL COST':'کل خرچ','COST':'خرچ','COST SAVED':'خرچ محفوظ ہو گیا','COST NOT ENTERED YET':'خرچ ابھی درج نہیں','ENTER THE TRIP COST IN SAR.':'سفر کا خرچ ریال میں لکھیں۔','E.G. 450':'مثلاً 450','SAR':'ریال','+ EXTRA':'+ اضافی',
'EXPENSES':'اخراجات','EXPENSES ·':'اخراجات ·','EXPENSE':'خرچ','EXPENSE ADDED':'خرچ شامل ہو گیا','EXPENSES ADDED':'اخراجات شامل ہو گئے','EXPENSES ADDED (':'اخراجات شامل ہوئے (','EXTRA EXPENSES ON THE ROAD':'راستے کے اضافی اخراجات','NO EXTRA EXPENSE ON THIS TRIP.':'اس سفر پر کوئی اضافی خرچ نہیں۔',
'+ ADD EXPENSES (TYRE PUNCTURE, FUEL, TOLL...)':'+ اخراجات شامل کریں (ٹائر پنکچر، ایندھن، ٹول...)','+ ADD ANOTHER EXPENSE':'+ ایک اور خرچ شامل کریں','SAVE ALL EXPENSES':'تمام اخراجات محفوظ کریں','REMOVE ROW':'سطر ہٹائیں','ADD AT LEAST ONE EXPENSE.':'کم از کم ایک خرچ شامل کریں۔','ENTER THE AMOUNT IN SAR FOR EXPENSE':'ریال میں رقم لکھیں، خرچ نمبر','REMOVE THIS EXPENSE?':'کیا یہ خرچ ہٹانا ہے؟',
'NOTE (OPTIONAL)':'نوٹ (اختیاری)','AMOUNT':'رقم','TYPE':'قسم','FUEL':'ایندھن','TYRE PUNCTURE / REPAIR':'ٹائر پنکچر / مرمت','VEHICLE REPAIR':'گاڑی کی مرمت','TOLL':'ٹول','PARKING':'پارکنگ','DRIVER ALLOWANCE / FOOD':'ڈرائیور الاؤنس / کھانا','WASHING':'دھلائی','FINE':'جرمانہ',
'📷 TAKE / CHOOSE PHOTO OF THE SLIP':'📷 پرچی کی تصویر لیں / منتخب کریں','SLIP PHOTO READY':'پرچی کی تصویر تیار','NO SLIP PHOTO.':'پرچی کی تصویر نہیں۔','NO SLIP PHOTO':'پرچی کی تصویر نہیں','VIEW SLIP':'پرچی دیکھیں','CANNOT READ THIS PHOTO.':'یہ تصویر نہیں پڑھی جا سکی۔',
'🔒 ADD ALL THE EXPENSES FIRST, THEN SAVE ONCE. AFTER SAVING, THE TRIP IS LOCKED AND NOTHING CAN BE ADDED OR CHANGED.':'🔒 پہلے تمام اخراجات شامل کریں، پھر ایک بار محفوظ کریں۔ محفوظ کرنے کے بعد سفر لاک ہو جاتا ہے اور کچھ شامل یا تبدیل نہیں ہو سکتا۔',
'🔒 THIS TRIP IS LOCKED BECAUSE AN EXPENSE WAS ADDED. ONLY AN ADMINISTRATOR CAN CHANGE IT.':'🔒 خرچ شامل ہونے کی وجہ سے یہ سفر لاک ہے۔ صرف ایڈمنسٹریٹر تبدیل کر سکتا ہے۔','LOCKED':'لاک',
'ENTER YOUR USER NAME AND PASSWORD.':'صارف نام اور پاس ورڈ لکھیں۔','WRONG USER NAME OR PASSWORD.':'صارف نام یا پاس ورڈ غلط ہے۔','CANNOT SIGN IN RIGHT NOW.':'ابھی داخل نہیں ہو سکتے۔','PLEASE SIGN IN AGAIN.':'براہ کرم دوبارہ داخل ہوں۔','YOUR ROLE IS NOT ALLOWED TO DO THIS.':'آپ کو یہ کام کرنے کی اجازت نہیں۔','ROOM MOVES ARE NOT AVAILABLE FOR YOUR ROLE.':'آپ کے کردار کے لیے کمرے کی تبدیلی دستیاب نہیں۔','COULD NOT COMPLETE (':'مکمل نہیں ہو سکا (','COULD NOT SAVE.':'محفوظ نہیں ہو سکا۔','NOT SAVED':'محفوظ نہیں ہوا','SAVED':'محفوظ','SAVED -':'محفوظ -','ADDED':'شامل','TRY AGAIN':'دوبارہ کوشش کریں','NOT POSSIBLE':'ممکن نہیں','NONE':'کوئی نہیں','WHY':'وجہ','UPGRADE':'اپ گریڈ','PAX ·':'مسافر ·','PAX · ROOM':'مسافر · کمرہ','GROUP(S) ·':'گروپ ·','ROOM(S)':'کمرے','· OUT':'· روانگی','· IN':'· آمد','· FULL':'· بھرا',
'KURKI':'کرکی','NEBRAS':'نبراس','WAITING':'انتظار میں','EXTRA':'اضافی','GROUP':'گروپ','GROUPS':'گروپ','BUS':'بس','HOTEL':'ہوٹل','SHARING':'شیئرنگ','SINGLE':'سنگل','DOUBLE':'ڈبل','TRIPLE':'ٹرپل','QUAD':'کواڈ','QUINT':'کوئنٹ','JEDDAH':'جدہ','AIRPORT':'ایئرپورٹ','TAIF':'طائف','RIYADH':'ریاض','BY KSA':'کے ایس اے کی طرف سے','LOCK':'لاک','LOCKED':'لاک',
'JAN':'جنوری','FEB':'فروری','MAR':'مارچ','APR':'اپریل','MAY':'مئی','JUN':'جون','JUL':'جولائی','AUG':'اگست','SEP':'ستمبر','OCT':'اکتوبر','NOV':'نومبر','DEC':'دسمبر'
    };
    var keys = Object.keys(D).filter(function (k) { return k.length >= 3 && /^[A-Z]/.test(k); }).sort(function (a, b) { return b.length - a.length; });
    var rx = keys.map(function (k) { return { r: new RegExp('(^|[^A-Za-z])' + k.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&') + '(?![A-Za-z])', 'gi'), v: D[k] }; });
    function tr(s) {
        if (!s) { return s; }
        var t = s.trim(); if (!t || !/[A-Za-z]/.test(t)) { return s; }
        var ex = D[t.toUpperCase().replace(/\s+/g, ' ')];
        if (ex) { return s.replace(t, ex); }
        var o = s;
        rx.forEach(function (p) { o = o.replace(p.r, function (m, a) { return a + p.v; }); });
        return o;
    }
    function node(n) {
        if (n.nodeType === 3) { var p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) { return; } var v = tr(n.nodeValue); if (v !== n.nodeValue) { n.nodeValue = v; } return; }
        if (n.nodeType !== 1) { return; }
        if (n.placeholder) { var q = tr(n.placeholder); if (q !== n.placeholder) { n.placeholder = q; } }
        if (n.nodeName === 'OPTGROUP' && n.label) { var l = tr(n.label); if (l !== n.label) { n.label = l; } }
        for (var c = n.firstChild; c; c = c.nextSibling) { node(c); }
    }
    function toggle() {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'lng'; b.textContent = L === 'ur' ? 'ENGLISH' : 'اردو';
        b.addEventListener('click', function (ev) { ev.preventDefault(); try { localStorage.setItem('nebras-lang', L === 'ur' ? 'en' : 'ur'); } catch (x) {} location.reload(); });
        return b;
    }
    function bar() {
        var t = document.querySelector('.top'); if (t && !t.querySelector('.lng')) { t.insertBefore(toggle(), t.querySelector('#rf') || null); }
        var g = document.querySelector('.login'); if (g && !g.querySelector('.lng')) { var b2 = toggle(); b2.classList.add('lg'); g.insertBefore(b2, g.firstChild); }
    }
    function start() {
        var h = document.documentElement;
        if (L === 'ur') { h.lang = 'ur'; h.dir = 'rtl'; document.body.classList.add('ur'); document.title = 'نبراس کے ایس اے'; }
        var busy = false;
        var mo = new MutationObserver(function (ms) {
            if (busy) { return; } busy = true;
            try {
                bar();
                if (L === 'ur') { ms.forEach(function (m) { if (m.type === 'characterData') { node(m.target); } m.addedNodes.forEach(node); }); }
            } finally { busy = false; }
        });
        mo.observe(document.body, {childList: true, subtree: true, characterData: true});
        bar(); if (L === 'ur') { node(document.body); }
    }
    window.__lang = L;
    if (document.body) { start(); } else { document.addEventListener('DOMContentLoaded', start); }
})();
