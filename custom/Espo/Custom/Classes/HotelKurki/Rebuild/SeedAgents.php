<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Imports the travel agents / customers on Rebuild (skips names that already exist). */
class SeedAgents implements RebuildAction
{
    private const AGENTS = [
        ['name' => 'Hafiz Asim - White line - Cash Sales', 'code' => '104050001', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Walking Customer', 'branch' => 'KSA', 'spo' => '', 'user' => 'Asim White line'],
        ['name' => 'MADNI TRAVEL & TOURS', 'code' => '104020060', 'phone' => '03320564307', 'tel' => '03320564307', 'email' => 'skndrazhr786@gmail.com', 'city' => 'Rawalpindi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'MADNI'],
        ['name' => 'WTM Travels', 'code' => '104020059', 'phone' => '0308-2224441', 'tel' => '0308-2224441', 'email' => 'sales@wtmtravels.com', 'city' => 'Karachi', 'type' => 'Sale Agent', 'branch' => 'Kharian', 'spo' => 'Bilal Chatha', 'user' => 'wtmtravels'],
        ['name' => 'AL HASHMI TRAVEL & TOURS', 'code' => '104020058', 'phone' => '03265550672', 'tel' => '0512277110', 'email' => 'ceo@alhashmitravel.com', 'city' => 'Islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'ALHASHMI'],
        ['name' => 'MAWHIBAT TRAVEL & TOURS PVT LTD', 'code' => '104020057', 'phone' => '03171172319', 'tel' => '03171172319', 'email' => 'umrah@mawhibat.com', 'city' => 'ISLAMABAAD', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'MAWHIBAT'],
        ['name' => 'Zia Group Of Travel (Private) Limited', 'code' => '104020056', 'phone' => '0300 5370073', 'tel' => '0572352262', 'email' => 'info@theziatravels.com', 'city' => 'Pindi Gheb', 'type' => 'Sale Agent', 'branch' => 'Kharian', 'spo' => '', 'user' => 'Zia_Group'],
        ['name' => 'Pak Sadat Travel & Tours', 'code' => '104020055', 'phone' => '03488383958', 'tel' => '0544648216', 'email' => 'fahkar8481@gmail.com', 'city' => 'JHELUM', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'PakSadat'],
        ['name' => 'ALMUSA TRAVEL AND TOURS PVT LTD RWP', 'code' => '104020054', 'phone' => '03045026588', 'tel' => '0515564280', 'email' => 'faisalali786283@gmail.com', 'city' => 'RAWALPINDI', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'ALMUSA'],
        ['name' => 'Hafiz Asim - Cash Sales', 'code' => '104020053', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Walking Customer', 'branch' => 'KSA', 'spo' => '', 'user' => 'Hafiz'],
        ['name' => 'BLOCKING AND VOID ACCOUNT', 'code' => '104020052', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'BLOCKING'],
        ['name' => 'BADAR UL HARMAIN TRAVELS', 'code' => '104020050', 'phone' => '03298333987', 'tel' => '03332273466', 'email' => 'badarulharmain@gmail.com', 'city' => 'karachi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'BADARULHARMAIN'],
        ['name' => 'AL FATEH TRAVEL & TOURS', 'code' => '104020049', 'phone' => '03102286713', 'tel' => '03102286713', 'email' => 'nadeem.hussain@alfatahtravel.com', 'city' => 'LAHORE', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'ALFATEH'],
        ['name' => 'Bright Star Travel & Tours', 'code' => '104020048', 'phone' => '03214432959', 'tel' => '03214432959', 'email' => 'Info@brightstargo.com', 'city' => 'Lahore', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'Bright'],
        ['name' => 'Dar e Akbar', 'code' => '104020047', 'phone' => '0332-3438000', 'tel' => '0516160971', 'email' => 'dareakbar@gmail.com', 'city' => 'Rawalpindi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'dAkbar'],
        ['name' => 'SALAM TRAVEL AND TOURS', 'code' => '104020046', 'phone' => '03455495875', 'tel' => '0513757175', 'email' => 'salamtravelspk@gmail.com', 'city' => 'GUJAR KHAN', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'SALAM'],
        ['name' => 'ZOHAIB CHATTHA (KSA)', 'code' => '104020045', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'KSAZOHAIBCHATTHA'],
        ['name' => 'Nebrass Silver  -  Cash Sales', 'code' => '104020044', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Nebrass'],
        ['name' => 'Burj Hakeem  -  Cash Sales', 'code' => '104020043', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Hakeem'],
        ['name' => 'Hamoodah Masi  -  Cash Sales', 'code' => '104020042', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Hamoodah'],
        ['name' => 'Wedam Six  -  Cash Sales', 'code' => '104020041', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Wedam'],
        ['name' => 'White Lion  -  Cash Sales', 'code' => '104020040', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Lion'],
        ['name' => 'Masarat Golden  -  Cash Sales', 'code' => '104020039', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Golden'],
        ['name' => 'Masarat Al Khalil  -  Cash Sales', 'code' => '104020038', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'KSA', 'spo' => '', 'user' => 'Khalil'],
        ['name' => 'SETHI TRAVEL & TOURS', 'code' => '104020037', 'phone' => '03006309000', 'tel' => '03336309000', 'email' => 'israrsethi33@gmail.com', 'city' => 'Bahawalnagar', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'SETHI'],
        ['name' => 'AL SAIFI Travel & Tours', 'code' => '104020036', 'phone' => '0316 6217161', 'tel' => '', 'email' => '', 'city' => 'Vehari', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => '', 'user' => 'AL-SAIFI'],
        ['name' => 'ZOHRA TRAVEL AND TOURS', 'code' => '104020035', 'phone' => '+92 344 0554415', 'tel' => '051-8442660-1', 'email' => 'dropboxalzohra@gmail.com', 'city' => 'Islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'ZOHRACST'],
        ['name' => 'Danish Group Of Travels', 'code' => '104020034', 'phone' => '0313 5250500', 'tel' => '03366290100', 'email' => 'Expertsumrah@gmail.com', 'city' => 'Peshawar', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'DGT-danish'],
        ['name' => 'Safar E Arabian Travel & Tours', 'code' => '104020033', 'phone' => '0307 4310220', 'tel' => '0307 4310220', 'email' => 'safarearabian@gmail.com', 'city' => 'Lahore', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'SE-Arabian'],
        ['name' => 'CHOUDHARY TRAVEL & TOURS (UAE)', 'code' => '104020032', 'phone' => '0097155 5676240', 'tel' => '0097155 5676240', 'email' => 'choudharytraveluae1@gmail.com', 'city' => 'Dubai', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'CT-Uae'],
        ['name' => 'Bilal Umar Travels & Tours', 'code' => '104020031', 'phone' => '0301 7663554', 'tel' => '068 5900528', 'email' => 'travelsaad@gmail.com', 'city' => 'Rahim Yar Khan', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'BU-Travel'],
        ['name' => 'DATA Travels & Tours', 'code' => '104020030', 'phone' => '0344 3526774', 'tel' => '0344 3526774', 'email' => 'datatravelshyderabad@gmail.com', 'city' => 'Karachi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'DT-Tours'],
        ['name' => 'City Hajj & Umrah Services (Pvt)Ltd', 'code' => '104020029', 'phone' => '0308 815976', 'tel' => '0302 7418082', 'email' => 'cityhajjumraha@gmail.com', 'city' => 'Lohdaran', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'CT-Services'],
        ['name' => 'Travel Victory International (Pvt) Ltd', 'code' => '104020028', 'phone' => '0321 9457376', 'tel' => '03219457376', 'email' => 'jaffar.ashraf@hotmail.com', 'city' => 'Lahore', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'TV-Victory'],
        ['name' => 'Mohsin Travel And Tours', 'code' => '104020027', 'phone' => '0305 8440317', 'tel' => '0453252322', 'email' => 'mohsintravels29@gmail.com', 'city' => 'Bhakkar', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'MT-Tours'],
        ['name' => 'Tareen Zone Travel', 'code' => '104020026', 'phone' => '0311 7522222', 'tel' => '00966569047535', 'email' => 'tareenzonetravel@gmail.com', 'city' => 'multan', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'TZ-Tareen'],
        ['name' => 'Galaxy Travel Services (Pvt) Ltd', 'code' => '104020025', 'phone' => '0300 8883466', 'tel' => '04236297467', 'email' => 'galaxytravelpak@gmail.com', 'city' => 'Lahore', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'Gt-Services'],
        ['name' => 'Harris Abdullah Travel & Tours (Pvt) Ltd', 'code' => '104020024', 'phone' => '0300 5782009', 'tel' => '0543-410059', 'email' => 'hatt786@gmail.com', 'city' => 'Talagang', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'Ha-Travel'],
        ['name' => 'AL-QADIR TRAVEL & TOURS', 'code' => '104020023', 'phone' => '0333-8114410', 'tel' => '02134371319', 'email' => 'alqadirtrv@hotmail.com', 'city' => 'Karachi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'AQT-QADIR'],
        ['name' => 'Maqam E Zam Zam Travel & Tours', 'code' => '104020022', 'phone' => '0333 6961574', 'tel' => '063 2751383', 'email' => 'maqamezamzam@gmail.com', 'city' => 'Bawalnagar', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'Mq-zamzam'],
        ['name' => 'Al Musafir International', 'code' => '104020021', 'phone' => '0311 0507759', 'tel' => '03110507759', 'email' => 'Sales@almusafirinternational.com', 'city' => 'Islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'Al-Musafir'],
        ['name' => 'MR Travel & Tours', 'code' => '104020020', 'phone' => '0346 9292309', 'tel' => '051 2120941', 'email' => 'M.rtravelsisb@gmail.com', 'city' => 'Islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'MR-Travel'],
        ['name' => 'Arab Take Travels', 'code' => '104020019', 'phone' => '03005265252', 'tel' => '0554710135', 'email' => 'arabtaketravels@gmail.com', 'city' => 'Gujranwala', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'ATT-Arab'],
        ['name' => 'Ha Services', 'code' => '104020018', 'phone' => '0322 6337800', 'tel' => '03117393390', 'email' => 'H.A_Tickets@Hotmail.Com', 'city' => 'Faisalabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'HAS-SERVICES'],
        ['name' => 'Tamanna E Madina Travel And Tours Pvt Ltd', 'code' => '104020017', 'phone' => '03348716378', 'tel' => '0543546390', 'email' => 'Tamannaemadinachk@Gmail.Com', 'city' => 'Chakwal', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'TMT-Madina'],
        ['name' => 'Noor e Ahmed Travel & Tours', 'code' => '104020016', 'phone' => '0301 5566223', 'tel' => '0301 5566223', 'email' => 'noor-e-ahmad@hotmail.com', 'city' => 'Rawalpindi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'NEA-AHMED'],
        ['name' => 'Fly Etimad Travel And Tours', 'code' => '104020015', 'phone' => '0321 4312313', 'tel' => '041 4318313', 'email' => 'Flyetimad@Gmail.Com', 'city' => 'Jaranwala', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'FET-Etimad'],
        ['name' => 'Azam travel & Tours (Pvt)Ltd', 'code' => '104020014', 'phone' => '0321 5062424', 'tel' => '051 2805177-88', 'email' => 'azamtravelisb@gmail.com', 'city' => 'Islamaabd', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'ATT-Azam'],
        ['name' => 'Travel Line', 'code' => '104020013', 'phone' => '0321 9153778', 'tel' => '091 5253956-57', 'email' => 'TRAVELLINEIATA.RWP@GMAIL.COM', 'city' => 'RAWALPINDI', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'TLP-Line'],
        ['name' => 'REGENCY TRAVELS', 'code' => '104020012', 'phone' => '0301 8660051', 'tel' => '041 2619754-55', 'email' => 'Regency_travels@hotmail.com', 'city' => 'Faisalabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'RTS-REGENCY'],
        ['name' => 'Up Sky Group Of Travels', 'code' => '104020011', 'phone' => '0321 7075085', 'tel' => '03217075085', 'email' => 'umararshad.fsd@gmail.com', 'city' => 'Faisalabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'USG-UpSky'],
        ['name' => 'Al Ehsan travel', 'code' => '104020010', 'phone' => '03234249700', 'tel' => '042111255111', 'email' => 'al.ehsan786@gmail.com', 'city' => 'Lahore', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'Ehsan'],
        ['name' => 'Pending Refund Customer', 'code' => '104020009', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Sale Agent', 'branch' => 'Kharian', 'spo' => 'Administrator', 'user' => 'Closed'],
        ['name' => 'Gulf Aviation', 'code' => '104020008', 'phone' => '03335071750', 'tel' => '0514571421', 'email' => 'GULFAVT@GMAIL.COM', 'city' => 'Rawalpindi', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'Gulf Aviation'],
        ['name' => 'Travel to harmain', 'code' => '104020007', 'phone' => '03007836518', 'tel' => '03007836518', 'email' => 'mimdadkhan@hotmail.com', 'city' => 'Islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'TTH-Harmain'],
        ['name' => 'Sky pass Travel & Tours', 'code' => '104020006', 'phone' => '03215239890', 'tel' => '03215239890', 'email' => 'skypass.umrah@gmail.com', 'city' => 'islamabad', 'type' => 'Sale Agent', 'branch' => 'Islamabad', 'spo' => 'Administrator', 'user' => 'Sky pass'],
        ['name' => 'NCT- New Choudhry Travel', 'code' => '104020002', 'phone' => '03351119740', 'tel' => '0537610076', 'email' => 'tours@choudharytravel.com', 'city' => 'kharian', 'type' => 'Sale Agent', 'branch' => 'Kharian', 'spo' => 'Huzaifa', 'user' => 'NCT'],
        ['name' => 'DCS-Direct Counter Sale', 'code' => '104020001', 'phone' => '', 'tel' => '', 'email' => '', 'city' => '', 'type' => 'Walking Customer', 'branch' => 'Islamabad', 'spo' => 'Bilal Chatha', 'user' => 'DCS']
    ];

    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            $repo = $this->entityManager->getRDBRepository('CTravelAgent');

            foreach (self::AGENTS as $a) {
                if ($a['name'] === '' || $repo->where(['name' => $a['name']])->findOne()) {
                    continue;
                }

                $inactive = stripos($a['name'], 'BLOCKING AND VOID') !== false || stripos($a['name'], 'Pending Refund') !== false;
                $notes = array_filter([
                    $a['type'] ? 'Type: ' . $a['type'] : '',
                    $a['city'] ? 'City: ' . $a['city'] : '',
                    $a['branch'] ? 'Branch: ' . $a['branch'] : '',
                    $a['spo'] ? 'SPO: ' . $a['spo'] : '',
                    $a['user'] ? 'Portal user: ' . $a['user'] : '',
                    $a['tel'] && $a['tel'] !== $a['phone'] ? 'Tel: ' . $a['tel'] : '',
                ]);

                $this->entityManager->createEntity('CTravelAgent', [
                    'name' => $a['name'],
                    'agentCode' => $a['code'],
                    'companyName' => $a['name'],
                    'phone' => $a['phone'],
                    'email' => $a['email'],
                    'agentStatus' => $inactive ? 'Inactive' : 'Active',
                    'notes' => implode("\n", $notes),
                ]);
            }
        } catch (\Throwable $e) {
            error_log('SeedAgents: ' . $e->getMessage());
        }
    }
}
