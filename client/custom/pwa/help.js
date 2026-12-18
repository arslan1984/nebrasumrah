/* Nebras KSA help robot: a searchable how-to guide for staff. Works offline, never sends anything anywhere. */
(function () {
    'use strict';
    var LANG = 'en'; try { LANG = localStorage.getItem('nebras-lang') || 'en'; } catch (x) {}
    var UR = LANG === 'ur';
    /* free and offline: answers come from the built-in guide on the phone. Set to true to let the AI answer free-form questions (needs internet, uses the CRM assistant key). */
    var USE_AI = false;

    /* [id, icon, title, title-ur, keywords, steps[], steps-ur[]] */
    var TOPICS = [
        ['signin', '🔑', 'Sign in / cannot sign in', 'سائن اِن / داخل نہیں ہو رہا', 'login password user name wrong forgot sign in account locked username parhna password bhool',
            ['Type your user name and password exactly as the office gave them (the password is case sensitive).', 'Tap SIGN IN.', '"Wrong user name or password" means one of them has a typo. Try again slowly.', 'Forgot your password? Ask the office admin to reset it, then sign in again.', 'Still stuck? Check the internet is on, then close the app and open it again.'],
            ['صارف کا نام اور پاس ورڈ بالکل ویسے لکھیں جیسے دفتر نے دیا (پاس ورڈ میں چھوٹے بڑے حروف کا فرق ہوتا ہے)۔', 'SIGN IN دبائیں۔', '"Wrong user name or password" کا مطلب ہے کوئی غلطی ہے۔ آہستہ سے دوبارہ لکھیں۔', 'پاس ورڈ بھول گئے؟ دفتر کے ایڈمن سے ری سیٹ کروائیں۔', 'پھر بھی مسئلہ ہو تو انٹرنیٹ چیک کریں، ایپ بند کر کے دوبارہ کھولیں۔']],
        ['session', '⏱️', '"Please sign in again" message', '"Please sign in again" کا پیغام', 'sign in again session expired logged out token 401 kicked out signed out suddenly',
            ['This means your sign-in time ended or the office changed your account.', 'Sign in again with your user name and password.', 'Your earlier work is already saved. Only the screen asks you to sign in again.'],
            ['اس کا مطلب ہے آپ کے سائن اِن کا وقت ختم ہو گیا یا دفتر نے آپ کا اکاؤنٹ بدل دیا۔', 'اپنے صارف نام اور پاس ورڈ سے دوبارہ سائن اِن کریں۔', 'پچھلا کام پہلے ہی محفوظ ہے۔ صرف اسکرین دوبارہ سائن اِن مانگ رہی ہے۔']],
        ['signout', '🚪', 'Sign out', 'سائن آؤٹ', 'sign out logout log out leave account another person share phone',
            ['Tap SIGN OUT at the top right of the app.', 'Do this when you give the phone to someone else, so they cannot use your account.', 'Next time sign in again with your user name and password.'],
            ['ایپ میں اوپر دائیں طرف SIGN OUT دبائیں۔', 'فون کسی اور کو دیں تو یہ ضرور کریں تاکہ وہ آپ کا اکاؤنٹ استعمال نہ کر سکے۔', 'اگلی بار صارف نام اور پاس ورڈ سے دوبارہ سائن اِن کریں۔']],
        ['lang', '🌐', 'Change language (Urdu / English)', 'زبان بدلیں (اردو / انگریزی)', 'language urdu english اردو translate zaban badlo roman',
            ['Look at the top bar of the app (or the top of the sign-in box).', 'Tap the language button. It says اردو when the app is in English, and ENGLISH when it is in Urdu.', 'Only the words change. Your work and records stay exactly the same.'],
            ['ایپ کی اوپر والی پٹی (یا سائن اِن باکس کے اوپر) دیکھیں۔', 'زبان کا بٹن دبائیں۔ انگریزی میں یہ اردو لکھا ہوتا ہے اور اردو میں ENGLISH۔', 'صرف الفاظ بدلتے ہیں۔ آپ کا کام اور ریکارڈ ویسا ہی رہتا ہے۔']],
        ['install', '📲', 'Put the app on my phone', 'ایپ فون میں لگائیں', 'install add to home screen icon app phone download pwa shortcut chrome safari',
            ['Open the app link in Chrome (Android) or Safari (iPhone).', 'Android: tap the 3 dots, then "Add to Home screen" or "Install app". iPhone: tap Share, then "Add to Home Screen".', 'Open it from the new icon like any other app.'],
            ['ایپ کا لنک Chrome (اینڈرائیڈ) یا Safari (آئی فون) میں کھولیں۔', 'اینڈرائیڈ: تین نقطے دبائیں پھر "Add to Home screen" یا "Install app"۔ آئی فون: Share دبائیں پھر "Add to Home Screen"۔', 'نئے آئیکن سے عام ایپ کی طرح کھولیں۔']],
        ['update', '🔄', 'Get the newest version of the app', 'ایپ کا نیا ورژن', 'update new version latest old screen not changed reload cache refresh app new feature',
            ['Close the app fully (remove it from recent apps).', 'Open it again once with internet on. It updates by itself.', 'If the screen still looks old, close and open it one more time.'],
            ['ایپ پوری بند کریں (حالیہ ایپس سے ہٹا دیں)۔', 'انٹرنیٹ آن رکھ کر ایک بار دوبارہ کھولیں۔ یہ خود اپ ڈیٹ ہو جاتی ہے۔', 'اسکرین پھر بھی پرانی ہو تو ایک بار اور بند کر کے کھولیں۔']],
        ['topbar', '🧭', 'Top bar buttons: HOME, REFRESH, SIGN OUT', 'اوپر کی پٹی: HOME، REFRESH، SIGN OUT', 'top bar buttons home back refresh sign out menu navigation bottom menu pages tabs',
            ['‹ HOME takes you back to the Home page (it shows on every other page).', 'REFRESH loads the latest data from the office.', 'SIGN OUT leaves your account.', 'The bottom menu switches pages: HOME, IN / OUT, KURKI, CLEANING, TRANSPORT, VOUCHERS. You only see the pages your role is allowed to use.'],
            ['‹ HOME ہوم صفحے پر واپس لے جاتا ہے (یہ باقی ہر صفحے پر نظر آتا ہے)۔', 'REFRESH دفتر سے تازہ ڈیٹا لاتا ہے۔', 'SIGN OUT اکاؤنٹ سے باہر نکالتا ہے۔', 'نیچے کا مینو صفحے بدلتا ہے: HOME، IN / OUT، KURKI، CLEANING، TRANSPORT، VOUCHERS۔ آپ کو صرف وہی صفحات دکھتے ہیں جن کی آپ کے رول کو اجازت ہے۔']],
        ['home', '🏠', 'What the Home page shows', 'ہوم صفحہ کیا دکھاتا ہے', 'home dashboard today numbers tiles summary count how many',
            ['Home shows today\'s numbers for your work: arrivals, departures, rooms, cleaning, transport and vouchers.', 'Tap any number tile to jump straight to that page.', 'Tap REFRESH (top bar) to load the latest numbers.'],
            ['ہوم پر آپ کے کام کے آج کے اعداد دکھتے ہیں: آمد، روانگی، کمرے، صفائی، ٹرانسپورٹ اور واؤچر۔', 'کسی بھی نمبر والے خانے کو دبائیں تو سیدھا اسی صفحے پر پہنچ جائیں گے۔', 'تازہ اعداد کے لیے اوپر REFRESH دبائیں۔']],
        ['date', '📅', 'Pick another day (TODAY, TOMORROW, date bar)', 'دوسرا دن چنیں', 'date day today tomorrow yesterday calendar change date other day arrow next previous',
            ['On IN / OUT, KURKI and TRANSPORT use TODAY or TOMORROW for the quick days.', 'For any other day tap the date field and pick it, or use the ‹ and › arrows to move one day back or forward.', 'The list and numbers change to that day.'],
            ['IN / OUT، KURKI اور TRANSPORT پر جلدی کے لیے TODAY یا TOMORROW دبائیں۔', 'کسی اور دن کے لیے تاریخ کے خانے میں دن چنیں، یا ‹ اور › تیر سے ایک دن پیچھے یا آگے جائیں۔', 'فہرست اور اعداد اسی دن کے مطابق بدل جاتے ہیں۔']],
        ['city', '🕌', 'Filter by city (Makkah / Madinah)', 'شہر کے مطابق دیکھیں (مکہ / مدینہ)', 'city makkah madinah mecca medina filter all cities hotel list wrong city',
            ['On IN / OUT tap the city button (MAKKAH, MADINAH or ALL CITIES) to show only that city.', 'On KURKI use the hotel list to choose the hotel; it only lists hotels of the chosen city.', 'If you cannot find a guest, set the city to ALL CITIES.'],
            ['IN / OUT پر شہر کا بٹن (MAKKAH، MADINAH یا ALL CITIES) دبائیں تو صرف اسی شہر کے مہمان دکھتے ہیں۔', 'KURKI پر ہوٹل کی فہرست سے ہوٹل چنیں؛ اس میں صرف چنے ہوئے شہر کے ہوٹل ہوتے ہیں۔', 'مہمان نہ ملے تو شہر ALL CITIES کر دیں۔']],
        ['checkin', '🛬', 'Check a guest IN', 'مہمان کو چیک اِن کریں', 'check in arrival guest arrive room checkin mehman aya pahunch arrivals',
            ['Open IN / OUT at the bottom.', 'Pick the day (TODAY, TOMORROW or the date bar) and the city.', 'Find the guest in the CHECK-INS list. To find one quickly search by voucher number.', 'Tap CHECK IN on the booking. It turns to CHECKED IN.', 'Made a mistake? Tap UNDO CHECK IN on the same booking.'],
            ['نیچے سے IN / OUT کھولیں۔', 'دن (TODAY، TOMORROW یا تاریخ والی پٹی) اور شہر چنیں۔', 'CHECK-INS کی فہرست میں مہمان ڈھونڈیں۔ جلدی کے لیے واؤچر نمبر سے تلاش کریں۔', 'بکنگ پر CHECK IN دبائیں۔ حالت CHECKED IN ہو جاتی ہے۔', 'غلطی ہو گئی؟ اسی بکنگ پر UNDO CHECK IN دبائیں۔']],
        ['checkout', '🛫', 'Check a guest OUT', 'مہمان کو چیک آؤٹ کریں', 'check out departure leaving guest checkout mehman gaya nikal departures',
            ['Open IN / OUT and choose the day.', 'Look in the CHECK-OUTS list for the guest.', 'Tap CHECK OUT on the booking.', 'The room goes to the cleaning list automatically.', 'Wrong guest? Tap UNDO CHECK OUT.'],
            ['IN / OUT کھولیں اور دن چنیں۔', 'CHECK-OUTS کی فہرست میں مہمان ڈھونڈیں۔', 'بکنگ پر CHECK OUT دبائیں۔', 'کمرہ خود بخود صفائی کی فہرست میں چلا جاتا ہے۔', 'غلط مہمان؟ UNDO CHECK OUT دبائیں۔']],
        ['undo', '↩️', 'Undo a wrong check-in or check-out', 'غلط چیک اِن / چیک آؤٹ واپس کریں', 'undo mistake wrong check in check out revert back reverse cancel by mistake galat',
            ['Find the same booking in IN / OUT (pick the right day).', 'Tap UNDO CHECK IN or UNDO CHECK OUT.', 'A box asks you to confirm the old status. Tap UNDO to confirm.', 'The booking goes back to how it was.'],
            ['IN / OUT میں وہی بکنگ ڈھونڈیں (صحیح دن چنیں)۔', 'UNDO CHECK IN یا UNDO CHECK OUT دبائیں۔', 'ایک باکس پرانی حالت کی تصدیق مانگتا ہے۔ تصدیق کے لیے UNDO دبائیں۔', 'بکنگ پہلے جیسی ہو جاتی ہے۔']],
        ['confno', '🔢', 'Enter or change the hotel CONFIRMATION number', 'ہوٹل کنفرمیشن نمبر لکھیں یا بدلیں', 'confirmation number confirmation no hotel confirm code reference add enter change booking number',
            ['Open IN / OUT and find the booking.', 'Tap CONFIRMATION NO.', 'Type the new confirmation number (you can add a NOTE, optional) and save.', 'The card now shows it next to CONFIRMATION.'],
            ['IN / OUT کھولیں اور بکنگ ڈھونڈیں۔', 'CONFIRMATION NO دبائیں۔', 'نیا کنفرمیشن نمبر لکھیں (چاہیں تو NOTE بھی لکھیں، لازمی نہیں) اور محفوظ کریں۔', 'کارڈ پر CONFIRMATION کے سامنے نیا نمبر دکھتا ہے۔']],
        ['walkin', '🚪', 'Make a walk-in booking', 'واک اِن بکنگ بنائیں', 'walk in walkin direct customer hotel check in new guest passport scan hv voucher price payment cash card hotel full',
            ['Open WALK-IN at the bottom. Your hotel is already chosen (or pick it).', 'Set CHECK-IN, CHECK-OUT, room type and meal. The page says ROOMS FREE or HOTEL FULL. If full, tap MOVE TO the other hotel.', 'Tap SCAN PASSPORT (or UPLOAD PHOTO) to fill the guest. Check the name, passport number and dates, or type them. Add phone and visa number.', 'Check the price (rate card). A special price or discount waits for the admin and the voucher says PRICE PENDING.', 'Type the cash and card received in SAR and tap SAVE AND CHECK IN. Tap PRINT VOUCHER AND RECEIPT.'],
            ['نیچے WALK-IN کھولیں۔ آپ کا ہوٹل پہلے سے چنا ہوتا ہے (یا خود چنیں)۔', 'CHECK-IN، CHECK-OUT، کمرے کی قسم اور کھانا چنیں۔ صفحہ ROOMS FREE یا HOTEL FULL بتاتا ہے۔ فل ہو تو دوسرے ہوٹل کے MOVE TO بٹن سے منتقل کریں۔', 'SCAN PASSPORT (یا UPLOAD PHOTO) دبائیں۔ نام، پاسپورٹ نمبر اور تاریخیں چیک کریں یا خود لکھیں۔ فون اور ویزا نمبر لکھیں۔', 'قیمت دیکھیں (ریٹ کارڈ)۔ خاص قیمت یا رعایت ایڈمن کی منظوری کے لیے رکتی ہے اور واؤچر پر PRICE PENDING لکھا ہوتا ہے۔', 'وصول شدہ کیش اور کارڈ SAR میں لکھیں اور SAVE AND CHECK IN دبائیں۔ PRINT VOUCHER AND RECEIPT دبائیں۔']],
        ['findguest', '🔍', 'Find a guest or voucher quickly', 'مہمان یا واؤچر جلدی ڈھونڈیں', 'find search guest voucher name number agent look for locate where is',
            ['For any booking, voucher or agent open VOUCHERS at the bottom.', 'Type the voucher number (like TV-00068), the agent or the guest name, then tap FIND.', 'Tap the result to see the full details.', 'In IN / OUT you can also search by voucher number to jump to a booking.'],
            ['کسی بھی بکنگ، واؤچر یا ایجنٹ کے لیے نیچے سے VOUCHERS کھولیں۔', 'واؤچر نمبر (جیسے TV-00068)، ایجنٹ یا مہمان کا نام لکھیں، پھر FIND دبائیں۔', 'پوری تفصیل دیکھنے کے لیے نتیجہ دبائیں۔', 'IN / OUT میں بھی واؤچر نمبر سے تلاش کر کے سیدھا بکنگ پر جا سکتے ہیں۔']],
        ['givroom', '🛏️', 'Give a room to a booking that needs one', 'ایسی بکنگ کو کمرہ دیں جسے کمرہ چاہیے', 'give room assign allocate waiting need a room kurki board choose rooms save rooms booking waiting for a room no room allocated',
            ['Open KURKI and pick the hotel and the day. NEED A ROOM shows how many bookings wait.', 'Under BOOKINGS WAITING FOR A ROOM tap GIVE ROOM on the booking.', 'On the board tap the room(s) you want (each room card shows how many beds are FREE). Tap at least one room.', 'Tap SAVE ROOMS. The booking now shows its rooms.'],
            ['KURKI کھولیں اور ہوٹل اور دن چنیں۔ NEED A ROOM بتاتا ہے کتنی بکنگ انتظار میں ہیں۔', 'BOOKINGS WAITING FOR A ROOM میں بکنگ پر GIVE ROOM دبائیں۔', 'بورڈ پر مطلوبہ کمرے دبائیں (ہر کمرے کے کارڈ پر دکھتا ہے کتنے بیڈ FREE ہیں)۔ کم از کم ایک کمرہ چنیں۔', 'SAVE ROOMS دبائیں۔ بکنگ پر اب اس کے کمرے دکھتے ہیں۔']],
        ['moveroom', '🔀', 'Move a guest to another room', 'مہمان کو دوسرے کمرے میں منتقل کریں', 'move change room shift guest another room move change rooms transfer swap different room',
            ['Open KURKI and tap the room the guest is in, or open the booking in IN / OUT.', 'Tap MOVE / CHANGE ROOMS.', 'Tap the new room(s) on the board, then SAVE ROOMS.', 'RECENT ROOM MOVES at the bottom of KURKI lists what was changed.'],
            ['KURKI کھولیں اور وہ کمرہ دبائیں جس میں مہمان ہے، یا IN / OUT میں بکنگ کھولیں۔', 'MOVE / CHANGE ROOMS دبائیں۔', 'بورڈ پر نیا کمرہ (کمرے) دبائیں، پھر SAVE ROOMS۔', 'KURKI کے نیچے RECENT ROOM MOVES میں بدلی ہوئی چیزیں دکھتی ہیں۔']],
        ['switchhotel', '🏨', 'Change a booking to another hotel', 'بکنگ دوسرے ہوٹل میں بدلیں', 'switch hotel change hotel new hotel another hotel full upgrade guest request no space other reason move to other hotel',
            ['Open KURKI (or the booking in IN / OUT) and tap SWITCH HOTEL or CHANGE HOTEL.', 'Under NEW HOTEL pick the hotel. Only hotels of the same city are listed ("No other hotel in this city" means there is none).', 'Under WHY choose NO SPACE (HOTEL FULL), UPGRADE, GUEST REQUEST or OTHER.', 'Confirm. The voucher keeps its price and the guests stay in the same city. A message HOTEL CHANGED appears.'],
            ['KURKI کھولیں (یا IN / OUT میں بکنگ) اور SWITCH HOTEL یا CHANGE HOTEL دبائیں۔', 'NEW HOTEL میں ہوٹل چنیں۔ صرف اسی شہر کے ہوٹل دکھتے ہیں ("No other hotel in this city" کا مطلب ہے کوئی اور نہیں)۔', 'WHY میں NO SPACE (HOTEL FULL)، UPGRADE، GUEST REQUEST یا OTHER چنیں۔', 'تصدیق کریں۔ واؤچر کی قیمت وہی رہتی ہے اور مہمان اسی شہر میں رہتے ہیں۔ HOTEL CHANGED کا پیغام آتا ہے۔']],
        ['colours', '🎨', 'What the room colours mean', 'کمروں کے رنگوں کا مطلب', 'colour color green orange red grey purple free part full blocked dirty board meaning pill free beds',
            ['Green = the room is free (the card says how many beds are FREE).', 'Orange = part used (some beds taken).', 'Red = full.', 'Purple = TO CLEAN (waiting for cleaning).', 'Grey = blocked (maintenance, out of order or out of service).'],
            ['سبز = کمرہ خالی ہے (کارڈ پر لکھا ہوتا ہے کتنے بیڈ FREE ہیں)۔', 'نارنجی = جزوی بھرا (کچھ بیڈ لگے ہوئے ہیں)۔', 'سرخ = پورا بھرا۔', 'جامنی = TO CLEAN (صفائی کا انتظار)۔', 'سرمئی = بند (مرمت، خراب یا سروس سے باہر)۔']],
        ['roominfo', 'ℹ️', 'See who is in a room', 'کمرے میں کون ہے دیکھیں', 'who is in room guests inside room details occupied stay see room info guests in this hotel',
            ['Open KURKI and choose the hotel and the day.', 'Tap the room card. A window shows the guests and their stay dates.', 'Under GUESTS IN THIS HOTEL - MOVE OR CHANGE HOTEL you see everyone staying in the hotel with their buttons.', 'An empty room says EMPTY. A blocked room says THIS ROOM IS BLOCKED.'],
            ['KURKI کھولیں اور ہوٹل اور دن چنیں۔', 'کمرے کا کارڈ دبائیں۔ ایک ونڈو میں مہمان اور ان کی قیام کی تاریخیں دکھتی ہیں۔', 'GUESTS IN THIS HOTEL - MOVE OR CHANGE HOTEL میں ہوٹل کے سب مہمان ان کے بٹنوں کے ساتھ دکھتے ہیں۔', 'خالی کمرے پر EMPTY لکھا ہوتا ہے۔ بند کمرے پر THIS ROOM IS BLOCKED۔']],
        ['block', '🚧', 'Block a room / out of order / maintenance', 'کمرہ بند کریں / خراب / مرمت', 'block maintenance out of order out of service repair back in service blocked broken ac water leak',
            ['Open KURKI and tap the room.', 'Tap BLOCK / CLEANING / STATUS.', 'Choose "Block - maintenance" or "Block - out of order" and save.', 'When it is fixed, open the room again and choose "Clean - ready" (or tap BACK IN SERVICE on the CLEANING page).'],
            ['KURKI کھولیں اور کمرے کو دبائیں۔', 'BLOCK / CLEANING / STATUS دبائیں۔', '"Block - maintenance" یا "Block - out of order" چن کر محفوظ کریں۔', 'ٹھیک ہونے پر دوبارہ کمرہ کھولیں اور "Clean - ready" چنیں (یا CLEANING صفحے پر BACK IN SERVICE دبائیں)۔']],
        ['roomstatus', '🧼', 'Change a room status (clean / needs cleaning)', 'کمرے کی حالت بدلیں (صاف / صفائی چاہیے)', 'room status clean ready needs cleaning start cleaning dirty mark room change status',
            ['Open KURKI and tap the room, then tap BLOCK / CLEANING / STATUS.', 'Choose one: "Clean - ready", "Needs cleaning", "Start cleaning", "Block - maintenance" or "Block - out of order".', 'Save. The room colour on the board changes right away.'],
            ['KURKI کھولیں، کمرہ دبائیں، پھر BLOCK / CLEANING / STATUS دبائیں۔', 'ایک چنیں: "Clean - ready"، "Needs cleaning"، "Start cleaning"، "Block - maintenance" یا "Block - out of order"۔', 'محفوظ کریں۔ بورڈ پر کمرے کا رنگ فوراً بدل جاتا ہے۔']],
        ['clean', '🧹', 'Cleaning: mark a room cleaned', 'صفائی: کمرہ صاف نشان کریں', 'cleaning housekeeping to clean cleaned done washing dirty safai clean room finish cleaning page',
            ['Open CLEANING. TO CLEAN shows how many rooms wait and ROOMS TO CLEAN lists them.', 'After you finish a room tap CLEANED ✓ on that room card.', 'The room turns free on the Kurki board right away.', 'Looking for one room? Type its number in FIND A ROOM NUMBER and tap SEARCH.', 'Nothing waiting shows "Nothing waiting to be cleaned."'],
            ['CLEANING کھولیں۔ TO CLEAN بتاتا ہے کتنے کمرے انتظار میں ہیں اور ROOMS TO CLEAN میں ان کی فہرست ہے۔', 'کمرہ مکمل ہونے پر اسی کمرے کے کارڈ پر CLEANED ✓ دبائیں۔', 'کمرہ فوراً کرکی بورڈ پر خالی ہو جاتا ہے۔', 'ایک کمرہ ڈھونڈنا ہو تو FIND A ROOM NUMBER میں نمبر لکھیں اور SEARCH دبائیں۔', 'کوئی انتظار میں نہ ہو تو "Nothing waiting to be cleaned." لکھا آتا ہے۔']],
        ['outservice', '🛠️', 'Rooms out of service: put back in service', 'سروس سے باہر کمرے واپس چلائیں', 'out of service rooms back in service maintenance list fixed repair done reopen room blocked list',
            ['Open CLEANING and look at ROOMS OUT OF SERVICE (OUT OF SERVICE number at the top).', 'When a room is repaired tap BACK IN SERVICE on its card.', 'The room becomes available on the Kurki board.', 'No room out of service shows "No room is out of service."'],
            ['CLEANING کھولیں اور ROOMS OUT OF SERVICE دیکھیں (اوپر OUT OF SERVICE کا نمبر)۔', 'کمرہ ٹھیک ہو جائے تو اس کے کارڈ پر BACK IN SERVICE دبائیں۔', 'کمرہ کرکی بورڈ پر دستیاب ہو جاتا ہے۔', 'کوئی کمرہ بند نہ ہو تو "No room is out of service." لکھا آتا ہے۔']],
        ['trip', '🚌', 'Make a transport trip', 'ٹرانسپورٹ ٹرپ بنائیں', 'transport trip make bus vehicle driver route groups waiting new trip gari bus chalao',
            ['Open TRANSPORT. Groups under TRANSPORT GROUPS WAITING FOR A VEHICLE need a trip.', 'Tap the group, then CHOOSE A VEHICLE and pick the bus and driver.', 'Choose the ROUTE and the TIME, then tap MAKE TRIP.', 'The trip now shows in the trips list for that day.'],
            ['TRANSPORT کھولیں۔ TRANSPORT GROUPS WAITING FOR A VEHICLE والے گروپ کو ٹرپ چاہیے۔', 'گروپ دبائیں، پھر CHOOSE A VEHICLE سے بس اور ڈرائیور چنیں۔', 'ROUTE اور TIME چنیں، پھر MAKE TRIP دبائیں۔', 'ٹرپ اب اس دن کی ٹرپس کی فہرست میں دکھتا ہے۔']],
        ['addtrip', '➕', 'Put another group on an existing trip', 'دوسرا گروپ موجودہ ٹرپ میں ڈالیں', 'add to trip add here same bus another group no seats full seats share bus pax add group',
            ['Open TRANSPORT and tap the waiting group.', 'Choose ADD TO TRIP, then tap ADD HERE on the trip (bus) you want.', 'If the trip shows NO SEATS or FULL, it has no space. The button is disabled; pick another bus or make a new trip.'],
            ['TRANSPORT کھولیں اور انتظار والے گروپ کو دبائیں۔', 'ADD TO TRIP چنیں، پھر مطلوبہ ٹرپ (بس) پر ADD HERE دبائیں۔', 'اگر ٹرپ پر NO SEATS یا FULL لکھا ہو تو جگہ نہیں ہے۔ بٹن بند ہوتا ہے؛ دوسری بس چنیں یا نیا ٹرپ بنائیں۔']],
        ['editbus', '🔧', 'Change the bus or driver of a trip', 'ٹرپ کی بس یا ڈرائیور بدلیں', 'change bus driver edit vehicle replace driver wrong bus wrong driver no driver no vehicle bus driver',
            ['Open TRANSPORT and find the trip.', 'Tap BUS / DRIVER on the trip.', 'Pick the new bus and/or driver and save.', 'A trip that shows NO VEHICLE or NO DRIVER still needs this step.', 'A trip with a 🔒 is locked and cannot be changed; ask the office.'],
            ['TRANSPORT کھولیں اور ٹرپ ڈھونڈیں۔', 'ٹرپ پر BUS / DRIVER دبائیں۔', 'نئی بس اور/یا ڈرائیور چن کر محفوظ کریں۔', 'جس ٹرپ پر NO VEHICLE یا NO DRIVER لکھا ہو اسے یہی کام چاہیے۔', '🔒 والا ٹرپ لاک ہے اور بدلا نہیں جا سکتا؛ دفتر سے کہیں۔']],
        ['canceltrip', '🚫', 'Cancel a trip or remove a group from it', 'ٹرپ منسوخ کریں یا گروپ ہٹائیں', 'cancel trip remove group delete trip not going stop trip remove from trip',
            ['Open TRANSPORT and find the trip.', 'To cancel the whole trip tap CANCEL TRIP and confirm.', 'To take one group out of a trip tap REMOVE next to that group.', 'The group goes back to TRANSPORT GROUPS WAITING FOR A VEHICLE so you can plan it again.'],
            ['TRANSPORT کھولیں اور ٹرپ ڈھونڈیں۔', 'پورا ٹرپ منسوخ کرنے کے لیے CANCEL TRIP دبائیں اور تصدیق کریں۔', 'ایک گروپ کو ٹرپ سے نکالنے کے لیے اس گروپ کے ساتھ REMOVE دبائیں۔', 'گروپ واپس TRANSPORT GROUPS WAITING FOR A VEHICLE میں آ جاتا ہے تاکہ دوبارہ پلان کر سکیں۔']],
        ['tripdone', '✅', 'Start a trip and finish it', 'ٹرپ شروع اور مکمل کریں', 'start trip done finish on the way trip made complete started begin end delivered',
            ['Open TRANSPORT and find the trip.', 'When the bus leaves tap START TRIP. The status becomes ON THE WAY and the start time is shown.', 'When all guests are delivered tap TRIP DONE.', 'A finished trip shows TRIP DONE. A cancelled one shows TRIP CANCELLED.'],
            ['TRANSPORT کھولیں اور ٹرپ ڈھونڈیں۔', 'بس روانہ ہو تو START TRIP دبائیں۔ حالت ON THE WAY ہو جاتی ہے اور شروع کا وقت دکھتا ہے۔', 'سب مہمان پہنچ جائیں تو TRIP DONE دبائیں۔', 'مکمل ٹرپ پر TRIP DONE لکھا ہوتا ہے۔ منسوخ پر TRIP CANCELLED۔']],
        ['map', '📍', 'See where the bus is (map / location)', 'بس کہاں ہے (نقشہ / لوکیشن)', 'map location where is bus gps track driver phone google maps route live position waiting for the driver',
            ['Open TRANSPORT and find the trip that is ON THE WAY.', 'A map shows the bus once the driver\'s phone sends its location.', 'It says "Waiting for the driver\'s phone to send its location" until then. The driver must have the driver page open with location allowed.', 'Tap OPEN IN GOOGLE MAPS to see the route on your phone.'],
            ['TRANSPORT کھولیں اور وہ ٹرپ ڈھونڈیں جو ON THE WAY ہے۔', 'ڈرائیور کے فون سے لوکیشن آتے ہی نقشے پر بس دکھتی ہے۔', 'جب تک نہ آئے "Waiting for the driver\'s phone to send its location" لکھا رہتا ہے۔ ڈرائیور کا صفحہ کھلا ہونا اور لوکیشن کی اجازت ہونا ضروری ہے۔', 'راستہ فون پر دیکھنے کے لیے OPEN IN GOOGLE MAPS دبائیں۔']],
        ['expense', '💰', 'Add trip cost and extra expenses', 'ٹرپ کا خرچ اور اضافی اخراجات', 'cost expense fuel tyre puncture parking repair washing total cost save all expenses road kharcha petrol',
            ['Open the trip in TRANSPORT.', 'Enter the COST of the trip (it shows COST NOT ENTERED YET until you do).', 'Under EXTRA EXPENSES ON THE ROAD add each item: parking, washing, tyre puncture / repair, vehicle repair and so on. Use REMOVE ROW for a wrong line.', 'Tap SAVE ALL EXPENSES. TOTAL COST updates.'],
            ['TRANSPORT میں ٹرپ کھولیں۔', 'ٹرپ کی COST لکھیں (جب تک نہ لکھیں COST NOT ENTERED YET دکھتا ہے)۔', 'EXTRA EXPENSES ON THE ROAD میں ہر چیز ڈالیں: پارکنگ، دھلائی، ٹائر پنکچر / مرمت، گاڑی کی مرمت وغیرہ۔ غلط لائن کے لیے REMOVE ROW دبائیں۔', 'SAVE ALL EXPENSES دبائیں۔ TOTAL COST اپ ڈیٹ ہو جاتا ہے۔']],
        ['voucher', '🔎', 'Find a voucher', 'واؤچر تلاش کریں', 'voucher search find tv number agent guest name slip photo view slip details parchi',
            ['Open VOUCHERS.', 'Type the voucher number (like TV-00068), the agent or the guest name, then tap FIND.', 'Tap the result to see the full details.', 'VIEW SLIP shows the slip photo if one was uploaded; otherwise it says NO SLIP PHOTO.'],
            ['VOUCHERS کھولیں۔', 'واؤچر نمبر (جیسے TV-00068)، ایجنٹ یا مہمان کا نام لکھیں، پھر FIND دبائیں۔', 'پوری تفصیل دیکھنے کے لیے نتیجہ دبائیں۔', 'اگر سلپ کی تصویر لگی ہو تو VIEW SLIP میں نظر آتی ہے، ورنہ NO SLIP PHOTO لکھا آتا ہے۔']],
        ['saved', '💾', 'How to know my work was saved', 'میرا کام محفوظ ہوا یا نہیں', 'saved confirm toast message success did it save done not saved check changes',
            ['After most actions a small message appears at the top, for example SAVED - CHECKED IN or HOTEL CHANGED.', 'If you see a red message instead, the change was NOT saved. Read it and try again.', 'Tap REFRESH to see the latest data and check the booking card.'],
            ['زیادہ تر کاموں کے بعد اوپر ایک چھوٹا پیغام آتا ہے، مثلاً SAVED - CHECKED IN یا HOTEL CHANGED۔', 'اگر سرخ پیغام آئے تو تبدیلی محفوظ نہیں ہوئی۔ اسے پڑھیں اور دوبارہ کوشش کریں۔', 'تازہ ڈیٹا دیکھنے کے لیے REFRESH دبائیں اور بکنگ کارڈ دیکھ لیں۔']],
        ['back', '◀️', 'Close a pop-up / go back', 'پاپ اَپ بند کریں / واپس جائیں', 'back close pop up sheet window cancel x close button phone back button exit',
            ['Tap ✕ BACK at the top of the pop-up, or tap the dark area outside it.', 'The phone\'s back button also closes the pop-up without leaving the app.', 'To return to Home tap ‹ HOME in the top bar.'],
            ['پاپ اَپ کے اوپر ✕ BACK دبائیں، یا اس کے باہر گہرے حصے کو دبائیں۔', 'فون کا بیک بٹن بھی ایپ سے نکلے بغیر پاپ اَپ بند کر دیتا ہے۔', 'ہوم پر جانے کے لیے اوپر ‹ HOME دبائیں۔']],
        ['offline', '📡', 'No internet / red bar at the top', 'انٹرنیٹ نہیں / اوپر سرخ پٹی', 'offline internet red bar no connection cannot save failed network wifi data signal',
            ['A red bar "NO INTERNET - CHANGES CANNOT BE SAVED" means the phone is offline.', 'Turn on mobile data or Wi-Fi and wait a few seconds. The bar disappears by itself.', 'Then tap REFRESH and repeat the last action, because it was not saved while offline.'],
            ['سرخ پٹی "NO INTERNET" کا مطلب ہے فون آف لائن ہے۔', 'موبائل ڈیٹا یا وائی فائی آن کریں اور چند سیکنڈ رکیں۔ پٹی خود ہٹ جاتی ہے۔', 'پھر REFRESH دبائیں اور آخری کام دوبارہ کریں، کیونکہ آف لائن ہونے پر وہ محفوظ نہیں ہوا تھا۔']],
        ['notallowed', '⛔', 'A page or button is missing / "not allowed"', 'صفحہ یا بٹن نہیں / "اجازت نہیں"', 'missing role not allowed permission cannot see tab access denied 403 hidden no button disabled grey',
            ['Each person only sees the pages their role needs (for example cleaning staff see CLEANING).', '"Your role is not allowed to do this" or "Room moves are not available for your role" means your account has no permission for that action.', 'Ask the office admin to give your account the page or action you need.'],
            ['ہر شخص کو صرف وہی صفحات دکھتے ہیں جو اس کے رول کے لیے ہیں (مثلاً صفائی والوں کو CLEANING)۔', '"Your role is not allowed to do this" یا "Room moves are not available for your role" کا مطلب ہے آپ کے اکاؤنٹ کو اس کام کی اجازت نہیں۔', 'جو صفحہ یا کام چاہیے اس کے لیے دفتر کے ایڈمن سے اجازت مانگیں۔']],
        ['stuck', '🧰', 'Screen frozen or not loading', 'اسکرین رک گئی / لوڈ نہیں ہو رہی', 'frozen stuck loading blank white try again slow hang not working refresh error crash',
            ['Tap REFRESH in the top bar.', 'Tap TRY AGAIN if you see an error message.', 'Close the app fully and open it again.', 'Check your internet. If it still fails, tell the office with a photo of the screen.'],
            ['اوپر پٹی میں REFRESH دبائیں۔', 'غلطی کا پیغام ہو تو TRY AGAIN دبائیں۔', 'ایپ پوری بند کر کے دوبارہ کھولیں۔', 'انٹرنیٹ دیکھیں۔ پھر بھی نہ چلے تو اسکرین کی تصویر کے ساتھ دفتر کو بتائیں۔']],
        ['byhand', '✋', 'Voucher: "Hotel to book by hand"', 'واؤچر: "ہوٹل ہاتھ سے بُک کریں"', 'book hotel by hand manual red card hotel to book by hand no rooms confirmation number voucher hotel not in kurki',
            ['This red card on Home counts vouchers whose hotel is not one of the hotels set up with rooms in Hotel Kurki. The system could not give a room or a confirmation number by itself.', 'Tap the card, or open VOUCHERS and look under BOOK THE HOTEL BY HAND, then tap the voucher to see its details.', 'The hotel has to be booked with the hotel directly (phone, email or their own system).', 'The confirmation number the hotel gives is typed by the office on the hotel line of the voucher in the CRM. Send the voucher number and the number to the office.', 'The voucher itself is already saved and works. Only the hotel booking is manual.'],
            ['ہوم کا یہ سرخ کارڈ ان واؤچرز کو گنتا ہے جن کا ہوٹل Hotel Kurki میں کمروں کے ساتھ موجود نہیں۔ سسٹم خود کمرہ یا کنفرمیشن نمبر نہیں دے سکا۔', 'کارڈ دبائیں، یا VOUCHERS کھول کر BOOK THE HOTEL BY HAND کے نیچے دیکھیں، پھر واؤچر دبا کر تفصیل دیکھیں۔', 'ہوٹل کو براہِ راست ہوٹل سے بُک کرنا ہوتا ہے (فون، ای میل یا ان کے اپنے سسٹم سے)۔', 'ہوٹل جو کنفرمیشن نمبر دے وہ دفتر CRM میں واؤچر کی ہوٹل لائن پر لکھتا ہے۔ واؤچر نمبر اور کنفرمیشن نمبر دفتر کو بھیج دیں۔', 'واؤچر پہلے ہی محفوظ ہے اور کام کرتا ہے۔ صرف ہوٹل کی بکنگ ہاتھ سے ہوتی ہے۔']],
        ['vcards', '🧾', 'Voucher cards on Home (what each number means)', 'ہوم کے واؤچر کارڈ (ہر نمبر کا مطلب)', 'voucher cards home made today waiting approval travelling in 7 days not fully paid drafts numbers tiles meaning pending unpaid',
            ['MADE TODAY: vouchers created today.', 'WAITING APPROVAL: vouchers sent for approval that the admin has not approved yet.', 'TRAVELLING IN 7 DAYS: vouchers whose guests travel within the next 7 days.', 'HOTEL TO BOOK BY HAND: the hotel must be booked manually (see "Hotel to book by hand").', 'NOT FULLY PAID: vouchers that are unpaid or only part paid.', 'DRAFTS: vouchers started but not sent yet.', 'Tap a card or a row under it to open VOUCHERS and see the vouchers.'],
            ['MADE TODAY: آج بنے ہوئے واؤچر۔', 'WAITING APPROVAL: منظوری کے لیے بھیجے گئے واؤچر جنہیں ایڈمن نے ابھی منظور نہیں کیا۔', 'TRAVELLING IN 7 DAYS: وہ واؤچر جن کے مہمان اگلے 7 دن میں سفر کریں گے۔', 'HOTEL TO BOOK BY HAND: ہوٹل ہاتھ سے بُک کرنا ہے ("ہوٹل ہاتھ سے بُک کریں" دیکھیں)۔', 'NOT FULLY PAID: وہ واؤچر جن کی ادائیگی نہیں ہوئی یا آدھی ہوئی ہے۔', 'DRAFTS: شروع کیے گئے مگر ابھی نہ بھیجے گئے واؤچر۔', 'کارڈ یا اس کے نیچے کی قطار دبائیں تو VOUCHERS کھل کر واؤچر نظر آتے ہیں۔']],
        ['sharing', '👥', 'Sharing rooms (male / female / family / whole room)', 'شیئرنگ کمرے (مرد / خواتین / فیملی / پورا کمرہ)', 'sharing room share beds male sharing female sharing family gender whole room no sharing mixed label kind bed same gender',
            ['Each used room on KURKI shows a small label: MALE SHARING, FEMALE SHARING, FAMILY, GENDER SHARING or WHOLE ROOM. MIXED in red means different kinds are in one room, so check it.', 'Male Sharing and Female Sharing groups share the beds of a room. Each person takes one bed, and only people of the same kind can share it.', 'Family, Gender Sharing and No Sharing take the whole room even if beds are left.', 'When you tap a room that cannot be used for this booking, a box tells you why: the room is full, it has too few free beds, it holds another kind, or it is blocked.'],
            ['KURKI پر ہر استعمال شدہ کمرے پر چھوٹا لیبل ہوتا ہے: MALE SHARING، FEMALE SHARING، FAMILY، GENDER SHARING یا WHOLE ROOM۔ سرخ MIXED کا مطلب ہے ایک کمرے میں الگ قسم کے لوگ ہیں، اسے چیک کریں۔', 'مرد شیئرنگ اور خواتین شیئرنگ گروپ کمرے کے بیڈ بانٹتے ہیں۔ ہر شخص ایک بیڈ لیتا ہے اور صرف ایک ہی قسم کے لوگ ساتھ رہ سکتے ہیں۔', 'فیملی، جینڈر شیئرنگ اور نو شیئرنگ بیڈ بچے ہوں تب بھی پورا کمرہ لیتے ہیں۔', 'جو کمرہ اس بکنگ کے لیے استعمال نہیں ہو سکتا اسے دبائیں تو ایک باکس وجہ بتاتا ہے: کمرہ بھرا ہے، خالی بیڈ کم ہیں، کوئی اور قسم موجود ہے، یا کمرہ بلاک ہے۔']],
        ['lostroom', '⚠️', '"Old room no longer exists" on a waiting booking', '"پرانا کمرہ اب موجود نہیں"', 'old room no longer exists lost room removed room waiting booking choose a new room deleted room checked in room gone',
            ['A booking under BOOKINGS WAITING FOR A ROOM can say OLD ROOM NO LONGER EXISTS. Its earlier room was removed when the hotel rooms were changed.', 'Tap GIVE ROOM on that booking, tap the new room(s) on the board and tap SAVE ROOMS.', 'Do this first for guests who are already CHECKED IN, so everybody has a real room again.'],
            ['BOOKINGS WAITING FOR A ROOM میں کسی بکنگ پر OLD ROOM NO LONGER EXISTS لکھا ہو سکتا ہے۔ ہوٹل کے کمرے بدلنے پر اس کا پرانا کمرہ ختم ہو گیا۔', 'اس بکنگ پر GIVE ROOM دبائیں، بورڈ پر نیا کمرہ دبائیں اور SAVE ROOMS دبائیں۔', 'پہلے ان مہمانوں کے ساتھ یہ کریں جو پہلے ہی CHECKED IN ہیں تاکہ سب کے پاس اصل کمرہ ہو۔']],
        ['contact', '☎️', 'Who to ask when nothing works', 'جب کچھ نہ چلے تو کس سے پوچھیں', 'contact office help admin support call problem report bug wrong data mistake in booking price change cancel booking',
            ['The app cannot change prices, cancel bookings or create new vouchers. Those are done by the office in the CRM.', 'For wrong data, a lost password, a missing page or a bug, tell the office admin.', 'Send a photo of the screen and the voucher number so they can fix it fast.'],
            ['ایپ سے قیمتیں بدلنا، بکنگ منسوخ کرنا یا نئے واؤچر بنانا نہیں ہوتا۔ یہ دفتر CRM میں کرتا ہے۔', 'غلط ڈیٹا، گم شدہ پاس ورڈ، غائب صفحہ یا خرابی کے لیے دفتر کے ایڈمن کو بتائیں۔', 'اسکرین کی تصویر اور واؤچر نمبر بھیجیں تاکہ جلدی ٹھیک ہو سکے۔']]
    ];

    /* each topic needs one of these bottom-menu pages; staff only see topics for pages their role has */
    var NEED = {walkin: ['wlk'], checkin: ['cio'], checkout: ['cio'], undo: ['cio'], confno: ['cio'], findguest: ['cio', 'vou'], givroom: ['kb'], moveroom: ['kb', 'cio'], switchhotel: ['kb', 'cio'], colours: ['kb'], roominfo: ['kb'], block: ['kb'], roomstatus: ['kb'],
        clean: ['hk'], outservice: ['hk'], trip: ['trn'], addtrip: ['trn'], editbus: ['trn'], canceltrip: ['trn'], tripdone: ['trn'], map: ['trn'], expense: ['trn'], voucher: ['vou'], date: ['cio', 'kb', 'trn'], city: ['cio', 'kb'], byhand: ['vou'], vcards: ['vou'], sharing: ['kb'], lostroom: ['kb']};
    function mine() {
        var tabs = Array.prototype.map.call(document.querySelectorAll('.tabs a[data-t]'), function (a) { return a.getAttribute('data-t'); });
        if (!tabs.length) { return TOPICS; }
        return TOPICS.filter(function (t) { var n = NEED[t[0]]; return !n || n.some(function (x) { return tabs.indexOf(x) > -1; }); });
    }
    var T = UR
        ? {title: 'نبراس مددگار', hi: 'آپ کو کس میں مدد چاہیے؟ نیچے لکھیں یا کوئی موضوع دبائیں۔', send: 'بھیجیں', also: 'اگر یہ نہیں تو نیچے سے دوسرا چنیں۔', ph: 'مثلاً: چیک اِن، کمرہ، ٹرپ، واؤچر', none: 'میں صرف نبراس ایپ کے استعمال میں مدد کر سکتا ہوں۔ اپنا سوال ایپ کے کسی کام کے بارے میں دوسرے لفظوں میں لکھیں، یا نیچے سے چنیں۔ پھر بھی نہ ملے تو دفتر کو بتائیں۔', back: '‹ تمام موضوعات', all: 'تمام موضوعات', close: 'بند کریں', best: 'یہ جواب شاید آپ کے لیے ہے:'}
        : {title: 'NEBRAS HELPER', hi: 'What do you need help with? Type below or tap a topic.', send: 'SEND', also: 'Not it? Pick another one below.', ph: 'e.g. check in, room, trip, voucher', none: 'No answer found. Try another word or pick a topic below. If it still does not help, tell the office.', back: '‹ ALL TOPICS', all: 'ALL TOPICS', close: 'CLOSE', best: 'This looks like what you need:'};

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
    function ti(t) { return UR ? t[3] : t[2]; }
    function st(t) { return UR ? t[6] : t[5]; }

    function css() {
        if (document.getElementById('hlp-css')) { return; }
        var s = document.createElement('style'); s.id = 'hlp-css';
        s.textContent = '#hlp-fab{position:fixed;right:10px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:60;width:46px;height:57px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;cursor:pointer;display:block;overflow:visible;-webkit-tap-highlight-color:transparent}' +
            '#hlp-fab svg{width:46px;height:57px;display:block;overflow:visible;filter:drop-shadow(0 4px 6px rgba(11,42,91,.45));animation:hlp-bob 3s ease-in-out infinite}#hlp-fab:active{transform:scale(.94)}' +
            '#hlp-fab .wv{transform-box:fill-box;transform-origin:50% 90%;animation:hlp-wave 1.6s ease-in-out infinite}#hlp-fab .ey{transform-box:fill-box;transform-origin:center;animation:hlp-blink 4s infinite}@keyframes hlp-wave{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(14deg)}}@keyframes hlp-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}@keyframes hlp-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}' +
            'html.hlp-lock,html.hlp-lock body{overflow:hidden!important;height:100%}' +
            '#hlp{overscroll-behavior:contain;position:fixed;inset:0;z-index:110;background:rgba(8,28,56,.55);display:flex;align-items:flex-end;justify-content:center}' +
            '#hlp .hb{overscroll-behavior:contain;background:#f4f8ff;width:100%;max-width:560px;height:82vh;max-height:82vh;border-radius:20px 20px 0 0;border-top:5px solid #d4a017;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -10px 40px rgba(7,26,59,.45)}' +
            '#hlp .hh{background:linear-gradient(135deg,#0a2c55,#16438c);color:#f3d98b;padding:9px 10px 9px 14px;display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.06em;font-size:13px}#hlp .hh b{flex:1}' +
            '#hlp .hh button{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:99px;padding:6px 11px;font-weight:800;font-size:11px}' +
            '#hlp .hs{padding:10px 12px 4px;background:#fff;border-bottom:1px solid #dbe4f3}#hlp .hs input{width:100%;padding:11px 14px;border:2px solid #cfd9e8;border-radius:24px;font-size:15px;outline:0;text-transform:none}#hlp .hs input:focus{border-color:#d4a017}#hlp .hs p{margin:8px 2px 6px;font-size:12.5px;color:#5f7391}' +
            '#hlp .hl{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 12px calc(14px + env(safe-area-inset-bottom))}' +
            '#hlp .tp{display:flex;align-items:center;gap:10px;width:100%;text-align:start;background:#fff;border:1px solid #e1e8f3;border-left:5px solid #0a2c55;border-radius:12px;padding:11px 12px;margin:0 0 8px;font-weight:700;color:#0a2c55;font-size:14px}#hlp .tp i{font-style:normal;font-size:20px}' +
            '#hlp .ans{background:#fff;border:1px solid #e1e8f3;border-top:5px solid #d4a017;border-radius:12px;padding:12px 14px;margin:0 0 10px}#hlp .ans h4{margin:0 0 8px;color:#0a2c55;font-size:15px}#hlp .ans ol{margin:0;padding-inline-start:20px}#hlp .ans li{margin:0 0 7px;line-height:1.45}' +
            '#hlp .bk{background:#fff;color:#0a2c55;border:2px solid #0a2c55;border-radius:10px;padding:9px 12px;font-weight:800;margin:0 0 10px}#hlp .no{color:#5f7391;padding:18px 6px;text-align:center}#hlp .bs{font-size:12px;font-weight:800;color:#5f7391;letter-spacing:.05em;margin:6px 2px}' +
            '#hlp .cl{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:12px 12px 4px;display:flex;flex-direction:column;gap:8px}' +
            '#hlp .m{max-width:88%;padding:9px 12px;border-radius:16px;font-size:13.5px;line-height:1.45;overflow-wrap:anywhere}#hlp .m.bot{align-self:flex-start;background:#fff;border:1px solid #dbe4f3;border-bottom-left-radius:4px;color:#1c2b40}#hlp .m.me{align-self:flex-end;background:linear-gradient(135deg,#0a2c55,#16438c);color:#fff;border-bottom-right-radius:4px}#hlp .m.sm{font-size:12px;color:#5f7391;background:transparent;border:0;padding:0 4px}' +
            '#hlp .dts{display:inline-flex;gap:4px;padding:3px 2px}#hlp .dts i{width:7px;height:7px;border-radius:50%;background:#d4a017;animation:hdt 1s infinite}#hlp .dts i:nth-child(2){animation-delay:.15s}#hlp .dts i:nth-child(3){animation-delay:.3s}@keyframes hdt{0%,60%,100%{opacity:.25;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}' +
            '#hlp .m b{color:#0a2c55}#hlp .m ol{margin:6px 0 0;padding-inline-start:18px}#hlp .m li{margin:0 0 5px}' +
            '#hlp .cq{display:flex;gap:6px;overflow-x:auto;padding:6px 12px;border-top:1px solid #e1e8f3;background:#f4f8ff}#hlp .cq button{flex:none;border:1.5px solid #0a2c55;color:#0a2c55;background:#fff;border-radius:99px;padding:6px 12px;font-weight:700;font-size:12px;white-space:nowrap}' +
            '#hlp .ci{display:flex;gap:8px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #dbe4f3}#hlp .ci input{flex:1;min-width:0;padding:10px 14px;border:2px solid #cfd9e8;border-radius:24px;font-size:15px;outline:0;text-transform:none}#hlp .ci input:focus{border-color:#d4a017}#hlp .ci button{border:0;border-radius:24px;padding:0 16px;font-weight:800;background:#d4a017;color:#0a2c55}' +
            (UR ? '#hlp,#hlp *{font-family:"Noto Nastaliq Urdu","Noto Naskh Arabic","Jameel Noori Nastaleeq",Tahoma,"Segoe UI",system-ui,sans-serif;letter-spacing:0!important}#hlp .ans li{line-height:2}' : '');
        document.head.appendChild(s);
    }

    function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9؀-ۿ ]+/g, ' ').trim(); }
    function score(t, q) {
        var STOP = ' what the how do does did can could should would will i me my we you your is are was am to a an of for in it on at and or get gets when why who which this that with from not no yes please want need help tell show make ' ;
        var words = norm(q).split(/\s+/).filter(function (w) { return w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0; });
        if (!words.length) { return 0; }
        var hay = norm([t[2], t[3], t[4]].join(' ')), title = norm(t[2] + ' ' + t[3]), sc = 0;
        words.forEach(function (w) {
            if (title.indexOf(w) > -1) { sc += 3; } else if (hay.indexOf(w) > -1) { sc += 2; } else if (w.length > 3 && hay.indexOf(w.slice(0, -1)) > -1) { sc += 1; }
        });
        return sc;
    }

    function open() {
        if (document.getElementById('hlp')) { return; }
        css();
        var o = document.createElement('div'); o.id = 'hlp';
        o.innerHTML = '<div class="hb"><div class="hh"><b>🤖 ' + T.title + '</b><button id="hx">' + T.close + '</button></div><div class="hs"><input id="hq" type="search" autocomplete="off" placeholder="' + esc(T.ph) + '"><p>' + T.hi + '</p></div><div class="hl" id="hl"></div></div>';
        document.body.appendChild(o);
        document.documentElement.classList.add('hlp-lock');
        var list = o.querySelector('#hl'), q = o.querySelector('#hq');
        function close() { o.remove(); document.documentElement.classList.remove('hlp-lock'); }
        o.querySelector('#hx').onclick = close;
        o.addEventListener('click', function (ev) { if (ev.target === o) { close(); } });
        o.addEventListener('touchmove', function (ev) { if (ev.target === o) { ev.preventDefault(); } }, {passive: false});
        function answer(t) {
            list.innerHTML = '<button class="bk" id="hbk">' + T.back + '</button><div class="ans"><h4>' + t[1] + ' ' + esc(ti(t)) + '</h4><ol>' + st(t).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
            list.querySelector('#hbk').onclick = function () { q.value = ''; topics(); };
            list.scrollTop = 0;
        }
        function btns(arr) {
            return arr.map(function (t) { return '<button class="tp" data-i="' + TOPICS.indexOf(t) + '"><i>' + t[1] + '</i><span>' + esc(ti(t)) + '</span></button>'; }).join('');
        }
        function wire() {
            Array.prototype.forEach.call(list.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { answer(TOPICS[+b.getAttribute('data-i')]); }; });
        }
        function topics() { list.innerHTML = '<div class="bs">' + T.all + '</div>' + btns(mine()); wire(); list.scrollTop = 0; }
        function search() {
            var v = q.value.trim();
            if (!v) { topics(); return; }
            var r = mine().map(function (t) { return [score(t, v), t]; }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; });
            if (!r.length) { list.innerHTML = '<div class="no">' + T.none + '</div><div class="bs">' + T.all + '</div>' + btns(mine()); wire(); return; }
            list.innerHTML = '<div class="bs">' + T.best + '</div>' + btns(r.slice(0, 6)); wire();
        }
        q.oninput = search;
        topics();
    }

    function fab() {
        var logged = !!document.querySelector('.tabs'), f = document.getElementById('hlp-fab');
        if (!logged) { if (f) { f.remove(); } return; }
        if (f) { return; }
        css();
        f = document.createElement('button'); f.id = 'hlp-fab'; f.type = 'button'; f.setAttribute('aria-label', 'Help');
        f.innerHTML = '<svg viewBox="0 0 80 100" fill="none"><g transform="rotate(-150 68 64)"><g class="wv"><rect x="62" y="52" width="12" height="30" rx="6" fill="#fff" stroke="#c7d5ec" stroke-width="1.3"/><circle cx="68" cy="52" r="6.5" fill="#d9a02f"/></g></g><rect x="5" y="62" width="12" height="32" rx="6" fill="#fff" stroke="#c7d5ec" stroke-width="1.3" transform="rotate(10 11 64)"/><rect x="15" y="54" width="50" height="52" rx="22" fill="#fff" stroke="#c7d5ec" stroke-width="1.5"/><path d="M17 80c6 5 40 5 46 0v8c-6 5-40 5-46 0z" fill="#dbe5f5"/><circle cx="40" cy="74" r="8.5" fill="#0b2a5b" stroke="#d9a02f" stroke-width="2.2"/><circle cx="40" cy="74" r="3.2" fill="#f3d98b"/><rect x="33" y="48" width="14" height="8" rx="3" fill="#c7d5ec"/><circle cx="8.5" cy="27" r="5.5" fill="#d9a02f"/><circle cx="71.5" cy="27" r="5.5" fill="#d9a02f"/><rect x="11" y="3" width="58" height="48" rx="22" fill="#fff" stroke="#c7d5ec" stroke-width="1.6"/><path d="M14 38c3 9 10 12 26 12s23-3 26-12c-3 6-10 8-26 8s-23-2-26-8z" fill="#dbe5f5"/><ellipse cx="27" cy="7.5" rx="11" ry="2.8" fill="#fff"/><rect x="18" y="10" width="44" height="33" rx="15" fill="#0b1f44" stroke="#1d57b3" stroke-width="1.4"/><ellipse class="ey" cx="31" cy="25" rx="4.1" ry="5.5" fill="#9fe0ff"/><ellipse class="ey" cx="49" cy="25" rx="4.1" ry="5.5" fill="#9fe0ff"/><circle cx="32.4" cy="23" r="1.5" fill="#fff"/><circle cx="50.4" cy="23" r="1.5" fill="#fff"/><path d="M34 34.5c3.6 2.8 8.4 2.8 12 0" stroke="#f3d98b" stroke-width="2.3" stroke-linecap="round"/></svg>';
        f.onclick = open;
        document.body.appendChild(f);
    }

    function start() {
        fab();
        new MutationObserver(function () { fab(); }).observe(document.getElementById('app') || document.body, {childList: true});
    }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
