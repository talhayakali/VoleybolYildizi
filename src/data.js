"use strict";
/* =========================================================
   VERİ: yetenekler, pozisyonlar, ligler, mağaza, olaylar,
   başarımlar, hedef şablonları
   ========================================================= */
const STATS=[["servis","Servis"],["smac","Smaç"],["blok","Blok"],["defans","Defans"],["pas","Pas"],["kondisyon","Kondisyon"]];
const STATN=Object.fromEntries(STATS);
const POS={
  "Smaçör":{w:{smac:2,servis:1.3},m:{servis:.2,smac:.55,pas:.05,blok:.1,defans:.1},desc:"Skorer – smaç ve servis"},
  "Pasör":{w:{pas:2,servis:1.2},m:{servis:.2,smac:.1,pas:.5,blok:.1,defans:.1},desc:"Oyun kurucu – pas ve zeka"},
  "Orta Oyuncu":{w:{blok:2,smac:1.2},m:{servis:.2,smac:.3,pas:.05,blok:.4,defans:.05},desc:"Ağ hakimi – blok ve hızlı hücum"},
  /* FAZ 13: pasör çaprazı (opposite) – 5-1'de pasörün karşısında (3 rotasyon ötede); önde 2 numaradan, arkada 1 numaradan hücum, sağ blok.
     Servis karşılamada az görev alır (pas ağırlığı yok); güç toplamı diğer pozisyonlarla aynı */
  "Pasör Çaprazı":{w:{smac:2,blok:1.3},m:{servis:.2,smac:.5,pas:0,blok:.22,defans:.08},desc:"Sağ kanat hücumcusu – smaç ve blok"},
  "Libero":{w:{defans:2,pas:1.3},m:{servis:0,smac:0,pas:.25,blok:0,defans:.75},desc:"Savunma ustası – defans ve kurtarış"}
};

/* Buradaki kulüp adları kurgusaldır. Türkiye liglerinin gerçek adlardan kısaltılmış takımları ve oyuncular kadro.js içindedir */
/* c: ülke, tier: 0 = en üst lig, up/down: yükselme/düşme hattı, ab: tablo kısaltması */
const LEAGUES={
  tr2:{c:"tr",tier:2,ab:"2.LİG",up:"tr1",n:"Türkiye",flag:"🇹🇷",lig:{"Kadın":"Kadınlar 2. Ligi","Erkek":"Erkekler 2. Ligi"},teams:[
    {n:"Aksaray Ovaspor",s:38,sal:260},{n:"Niğde Kalespor",s:35,sal:230},{n:"Sivas Yiğitler SK",s:33,sal:200},
    {n:"Isparta Gülspor",s:31,sal:180},{n:"Tokat Yeşilırmak",s:29,sal:165},{n:"Konya Anadolu Spor",s:22,sal:150},
    {n:"Afyon Termal SK",s:27,sal:145},{n:"Çanakkale Boğazspor",s:25,sal:135}]},
  tr1:{c:"tr",tier:1,ab:"1.LİG",up:"tr",down:"tr2",n:"Türkiye",flag:"🇹🇷",lig:{"Kadın":"Kadınlar 1. Ligi","Erkek":"Erkekler 1. Ligi"},teams:[
    {n:"Kocaeli Körfez SK",s:46,sal:650},{n:"Samsun Karadeniz Gücü",s:44,sal:560},{n:"Gaziantep Kale SK",s:42,sal:500},
    {n:"Kayseri Dağspor",s:40,sal:440},{n:"Denizli Horozlar",s:38,sal:390},{n:"Mersin Liman SK",s:36,sal:340},
    {n:"Adana Pamukspor",s:34,sal:300},{n:"Malatya Kayısıspor",s:32,sal:260}]},
  tr:{c:"tr",tier:0,ab:"SÜPER",down:"tr1",n:"Türkiye",flag:"🇹🇷",lig:{"Kadın":"Sultanlar Ligi","Erkek":"Efeler Ligi"},teams:[
    {n:"Sakarya Nehirspor",s:40,sal:700},
    {n:"İstanbul Boğaz SK",s:72,sal:9000},
    {n:"Ankara Kartalları",s:66,sal:6500},
    {n:"İzmir Rüzgârı",s:60,sal:4500},
    {n:"Bursa Yeşilspor",s:54,sal:3000},
    {n:"Trabzon Fırtına",s:49,sal:2000},
    {n:"Antalya Güneş SK",s:44,sal:1400},
    {n:"Eskişehir Demirspor",s:41,sal:900}]},
  pl:{c:"pl",tier:0,ab:"POL",n:"Polonya",flag:"🇵🇱",lig:{"Kadın":"Tauron Liga","Erkek":"PlusLiga"},teams:[
    {n:"Wisła Orły",s:78,sal:16000},{n:"Gdańsk Bałtyk",s:74,sal:13000},{n:"Łódź Włókniarze",s:70,sal:11000},
    {n:"Poznań Lechici",s:67,sal:9500},{n:"Lublin Koziołki",s:63,sal:8000},{n:"Rzeszów Sokoły",s:60,sal:7000},
    {n:"Olsztyn Jeziora",s:57,sal:6000},{n:"Opole Odrzanie",s:54,sal:5200}]},
  it:{c:"it",tier:0,ab:"İTA",n:"İtalya",flag:"🇮🇹",lig:{"Kadın":"Serie A1","Erkek":"SuperLega"},teams:[
    {n:"Milano Aquile",s:86,sal:30000},{n:"Modena Leoni",s:82,sal:25000},{n:"Perugia Grifoni",s:79,sal:21000},
    {n:"Trento Montagne",s:76,sal:18000},{n:"Verona Scaligeri",s:72,sal:15000},{n:"Piacenza Lupi",s:68,sal:12500},
    {n:"Cuneo Castagne",s:64,sal:10500},{n:"Padova Santi",s:60,sal:9000}]},
  br:{c:"br",tier:0,ab:"BRE",n:"Brezilya",flag:"🇧🇷",lig:{"Kadın":"Superliga Feminina","Erkek":"Superliga"},teams:[
    {n:"Rio Ondas",s:80,sal:17000},{n:"São Paulo Gigantes",s:77,sal:15000},{n:"Minas Montanhas",s:75,sal:14000},
    {n:"Curitiba Pinheiros",s:70,sal:11000},{n:"Bahia Sol",s:66,sal:9000},{n:"Brasília Planalto",s:62,sal:7500},
    {n:"Recife Mangue",s:58,sal:6500},{n:"Manaus Selva",s:54,sal:5500}]},
  jp:{c:"jp",tier:0,ab:"JPN",n:"Japonya",flag:"🇯🇵",lig:{"Kadın":"SV.League Women","Erkek":"SV.League"},teams:[
    {n:"Tokyo Kaminari",s:79,sal:19000},{n:"Osaka Tora",s:76,sal:16500},{n:"Nagoya Shiro",s:72,sal:14000},
    {n:"Sendai Hoshi",s:68,sal:11500},{n:"Hiroshima Koi",s:65,sal:10000},{n:"Kobe Umi",s:61,sal:8500},
    {n:"Sapporo Yuki",s:57,sal:7000},{n:"Fukuoka Hayabusa",s:53,sal:6000}]}
};
const NATIONS=[["Almanya",68],["İtalya",82],["Brezilya",83],["Sırbistan",78],["Japonya",74],["ABD",81],["Polonya",79],["Çin",80],["Hollanda",71],["Fransa",73],["Arjantin",69],["Kanada",70],["Dominik Cumhuriyeti",72],["Slovenya",67]];
const NAT_TOURN=["🥇 Olimpiyat Oyunları","🇪🇺 Avrupa Şampiyonası","🌍 Dünya Şampiyonası","🇪🇺 Avrupa Şampiyonası"];
const CUP_ROUNDS=["Son 16","Çeyrek Final","Yarı Final","FİNAL"];
const CUP_WEEKS=[2,5,8,11];
const PARTNER_NAMES=["Deniz","Ekin","Derin","Evren","Ilgaz","Umut","Kayra","Aral"];

/* ---------- Dükkan & Lüks ----------
   k: ayk (giyilir, maçta aşınır), icecek (enerji içeceği kutusu), ekip (kalıcı yetenek),
      destek (haftalık maaşlı personel), tuk (hizmet), yasam (lüks: yaşam tarzı puanı, eskir; t: esya/arac/ev) */
const SHOP=[
 {id:"sh1",k:"ayk",n:"👟 Salon Ayakkabısı",p:400,b:{smac:2,blok:2,defans:1},dur:18,st:1,d:"+2 Smaç, +2 Blok, +1 Defans • 18 maç dayanır"},
 {id:"sh2",k:"ayk",n:"👟 Sıçrama Pro",p:5000,b:{smac:4,blok:3,servis:1,defans:2},dur:22,st:2,d:"+4 Smaç, +3 Blok, +2 Defans, +1 Servis • 22 maç"},
 {id:"sh3",k:"ayk",n:"👟 Hafif Elit Seri",p:25000,b:{smac:5,blok:5,servis:3,defans:3},dur:26,st:3,d:"+5 Smaç, +5 Blok, +3 Servis, +3 Defans • 26 maç"},
 {id:"sh4",k:"ayk",n:"👟 İmza Model",p:90000,b:{smac:7,blok:6,servis:5,defans:4},dur:30,st:4,d:"+7 Smaç, +6 Blok, +5 Servis, +4 Defans • 30 maç"},

 {id:"can3",k:"icecek",n:"⚡ Şimşek Enerji İçeceği – 3'lü",cans:3,d:"Her kutu +20 enerji. Maç içinde de içilebilir. Haftada en fazla 3 kutu.",st:1},
 {id:"can10",k:"icecek",n:"⚡ Şimşek Enerji İçeceği – 10'lu koli",cans:10,d:"10 kutu, %20 daha ucuz.",st:1},

 {id:"diz1",k:"ekip",n:"🦵 Diz Koruyucu Seti",p:1800,d:"+3 Defans, sakatlık riski -%10",st:1,f:s=>{s.st.defans+=3;s.injMod-=.1}},
 {id:"top1",k:"ekip",n:"🏐 Özel Servis Topu",p:2500,d:"+3 Servis",st:1,f:s=>{s.st.servis+=3}},
 {id:"eld1",k:"ekip",n:"🧤 Parmak Bandı & Bilek Seti",p:2200,d:"+3 Pas",st:1,f:s=>{s.st.pas+=3}},
 {id:"ip",k:"ekip",n:"🪢 Pliometrik Antrenman Seti",p:6000,d:"+3 Blok, +2 Kondisyon",st:2,f:s=>{s.st.blok+=3;s.st.kondisyon+=2}},
 {id:"vid",k:"ekip",n:"📹 Video Analiz Yazılımı",p:15000,d:"+3 Pas, +3 Defans, +2 Servis",st:2,f:s=>{s.st.pas+=3;s.st.defans+=3;s.st.servis+=2}},
 {id:"krio",k:"ekip",n:"🧊 Kriyoterapi Kabini",p:40000,d:"Her hafta +10 enerji, sakatlık -%20",st:3,f:s=>{s.injMod-=.2}},

 {id:"antr",k:"destek",n:"🧑‍🏫 Kişisel Antrenör",p:500,wk:true,d:"Alıştırmalar -6 enerji, kazanılan yetenek puanı +%25",st:1},
 {id:"fizyo",k:"destek",n:"💆 Fizyoterapist",p:400,wk:true,d:"Sakatlık riski -%40, iyileşme 2 kat hızlı",st:1},
 {id:"diyet",k:"destek",n:"🥗 Diyetisyen",p:350,wk:true,d:"Maks. enerji +15, haftalık enerji +5",st:1},
 {id:"men",k:"destek",n:"💼 Menajer",p:900,wk:true,d:"Maaş ve sponsor gelirleri +%20, daha çok teklif",st:2},
 {id:"pr",k:"destek",n:"📣 Halkla İlişkiler Uzmanı",p:1500,wk:true,d:"Her hafta +1 hype, skandal ve tepki riski azalır",st:3},

 {id:"kahv",k:"tuk",n:"🍳 Köy Kahvaltısı",p:0,d:"Enerjiyi tamamen doldurur (haftada 1)",st:1},
 {id:"mas",k:"tuk",n:"💆 Spor Masajı",p:0,d:"+25 enerji, +3 mutluluk (haftada 1)",st:1},
 {id:"hamam",k:"tuk",n:"🛁 Türk Hamamı",p:0,d:"Kese köpük: +35 enerji, +4 mutluluk (haftada 1)",st:1},
 {id:"buz",k:"tuk",n:"🧊 Buz Banyosu",p:0,d:"Maç sonrası toparlanma: +30 enerji (haftada 1)",st:1},
 {id:"yoga",k:"tuk",n:"🧘 Yoga ve Esneme",p:0,d:"+15 enerji, +6 mutluluk (haftada 1)",st:1},
 {id:"tamir",k:"tuk",n:"🔧 Eşyaların Bakımı",p:0,d:"Tüm lüks eşyaları %100 duruma getirir",st:1},

 {id:"saat",k:"yasam",t:"esya",n:"⌚ Akıllı Saat",p:3000,lp:3,st:1},
 {id:"telf",k:"yasam",t:"esya",n:"📱 Son Model Telefon",p:6000,lp:4,st:1,d:"paylaşımlar +%20 hype"},
 {id:"kons",k:"yasam",t:"esya",n:"🎮 Oyun Konsolu",p:9000,lp:4,st:1,d:"Hayat → Kendin: oyun gecesi açılır"},
 {id:"takim",k:"yasam",t:"esya",n:"🤵 Markalı Takım Elbise",p:15000,lp:6,st:2},
 {id:"mob",k:"yasam",t:"esya",n:"🛋️ Tasarım Mobilya",p:40000,lp:8,st:2},
 {id:"saat2",k:"yasam",t:"esya",n:"💎 İsviçre Saati",p:120000,lp:14,st:3},
 {id:"sanat",k:"yasam",t:"esya",n:"🖼️ Ünlü Bir Tablo",p:400000,lp:24,st:4},

 {id:"bisik",k:"yasam",t:"arac",n:"🚲 Elektrikli Bisiklet",p:4000,lp:2,st:1},
 {id:"moto",k:"yasam",t:"arac",n:"🏍️ Motosiklet",p:25000,lp:7,st:2,d:"hoca pek sevmez"},
 {id:"sehir",k:"yasam",t:"arac",n:"🚗 Şehir Arabası",p:60000,lp:9,st:2},
 {id:"suv",k:"yasam",t:"arac",n:"🚙 Lüks SUV",p:180000,lp:15,st:3},
 {id:"araba",k:"yasam",t:"arac",n:"🏎️ Spor Araba",p:600000,lp:26,st:4},
 {id:"yelken",k:"yasam",t:"arac",n:"⛵ Yelkenli",p:1500000,lp:36,st:4},
 {id:"yat",k:"yasam",t:"arac",n:"🛥️ Yat",p:3000000,lp:48,st:5},

 {id:"stud",k:"yasam",t:"ev",n:"🏠 Stüdyo Daire",p:30000,lp:5,st:1,home:3},
 {id:"daire",k:"yasam",t:"ev",n:"🏢 Şehir Merkezinde Daire",p:90000,lp:10,st:2,home:5},
 {id:"bahce",k:"yasam",t:"ev",n:"🏡 Bahçeli Müstakil Ev",p:250000,lp:16,st:3,home:7},
 {id:"bogaz",k:"yasam",t:"ev",n:"🌉 Boğaz Manzaralı Daire",p:600000,lp:24,st:3,home:10},
 {id:"yazlik",k:"yasam",t:"ev",n:"🏖️ Bodrum'da Yazlık",p:1200000,lp:30,st:4,home:10},
 {id:"ciftlik",k:"yasam",t:"ev",n:"🌾 Çiftlik Evi",p:2500000,lp:40,st:4,home:12},
 {id:"kosk",k:"yasam",t:"ev",n:"🏰 Tarihi Yalı",p:8000000,lp:70,st:5,home:15}
];
const LUX_TABS=[["esya","📱 Eşyalar"],["arac","🚲 Araçlar"],["ev","🏢 Gayrimenkul"]];

/* ---------- Sponsor kategorileri (kurgusal markalar) ----------
   st: gereken yıldız seviyesi, lp: gereken yaşam tarzı puanı, m: ödeme çarpanı, b: seviyeye göre markalar */
const SP_CATS=[
 {k:"ayk",n:"👟 Ayakkabı",st:1,lp:0,m:1.2,b:["Sıçra","Zirve Spor","Atlas Pro","Kanat Global"]},
 {k:"icecek",n:"🥤 Sporcu İçeceği",st:1,lp:0,m:.8,b:["Şimşek","Toros Enerji","Volta","Kutup Max"]},
 {k:"yiyecek",n:"🥐 Yiyecek",st:1,lp:0,m:.7,b:["Mahalle Fırını","Lokum Lezzetleri","Anadolu Ayran","Lezzet Holding"]},
 {k:"giyim",n:"👕 Spor Giyim",st:2,lp:3,m:1.1,b:["Çınar Spor","Hızır Wear","Aslan Athletic","Olimpos"]},
 {k:"gunluk",n:"🧥 Günlük Giyim",st:2,lp:8,m:.9,b:["Pamuk & Co","Ege Moda","Galata Butik","Lâl Couture"]},
 {k:"kozmetik",n:"💄 Kozmetik",st:3,lp:15,m:1,b:["Gül Kozmetik","Lavanta","Saf Güzellik","Elite Beauty"]},
 {k:"elek",n:"📱 Elektronik",st:3,lp:20,m:1.1,b:["Yıldız Telekom","Pixel Tekno","Nova Elektronik","Kuantum"]},
 {k:"saat",n:"⌚ Kol Saati",st:4,lp:30,m:1.2,b:["Akrep","Zaman Saat","Galata Saat","Chrono Lux"]},
 {k:"mucevher",n:"💍 Mücevher",st:4,lp:45,m:1.3,b:["Kapalıçarşı Kuyum","Pırlanta Evi","Elmas Saray","Taç Mücevher"]},
 {k:"oto",n:"🚘 Otomobil",st:5,lp:60,m:1.5,b:["Kartal Otomotiv","Rüzgar Motor","Anka Otomobil","Atlas Motors"]}
];
/* FAZ 13 – MAÇ TOPLARI: tamamı oyuna özgü tasarım ve ad; logo, yazı ya da marka deseni yok.
   18 panelli gerçekçi salon topu renk düzenleri (c = orta şerit, a/b = yan şeritler). Fizik her topta aynıdır.
   Açılma koşulları mevcut ilerlemeye bağlıdır (yeni para birimi yok); açılan top kayıtta S.balls içinde kalıcıdır. */
const BALLS=[
  {id:"klasik",n:"Yıldız Klasik",c:"#f7f4ec",a:"#ff5b1f",b:"#1397a8",u:()=>true,ul:""},
  {id:"beyaz",n:"Antrenman Beyaz",c:"#f2f1ec",a:"#2b5ca8",b:"#e9e7df",u:s=>s.c.matches>=5,ul:"5 resmi maç oyna"},
  {id:"lacivert",n:"Gece Lacivert",c:"#f4f2ea",a:"#1c2f6b",b:"#c3202f",u:s=>starLv(s)>=3,ul:"“Tanınan Oyuncu” seviyesine ulaş"},
  {id:"sarimavi",n:"Uluslararası Sarı-Mavi",c:"#f2c417",a:"#1f4fa6",b:"#2a62c4",u:s=>LEAGUES[s.lg].tier===0||s.c.titles>=1,ul:"En üst ligde forma giy"},
  {id:"yesilsari",n:"Kıta Ligi Yeşil-Sarı",c:"#f0cf1e",a:"#14804a",b:"#1c9a58",u:s=>s.c.cups+s.c.tcups>=1||starLv(s)>=4,ul:"Bir kupa kazan ya da “Yıldız” ol"},
  {id:"ayyildiz",n:"Ay-Yıldız Kırmızı-Beyaz",c:"#f6f4ef",a:"#d0141f",b:"#e23a2e",u:s=>s.c.natCaps>=1,ul:"Milli takımda forma giy"}
];
/* FAZ 13 – SALONLAR: takım → ev salonu → salon teması. Merkezi ve deterministik (takım adından); saha ölçüsü,
   çizgiler, file ve antenler hiç değişmez – yalnız zemin rengi/deseni, tribün koltukları, reklam sırası ve ışık. */
const VENUE_FLOORS=[
  {k:"turuncu",court:"#e0612b",free:"#1f6c80"},
  {k:"mavi",court:"#2f6db5",free:"#e07a34"},
  {k:"yesil",court:"#3d8758",free:"#28507f"},
  {k:"ahsap",court:"#c88c52",free:"#5f3d27",wood:true},
  {k:"kirmizi",court:"#b9483c",free:"#2e3946"},
  {k:"petrol",court:"#2b7ca3",free:"#183652"}
];
const MATCH_BALLS=["Şimşek Pro 5","Anka Match","Zirve V-200","Ay-Yıldız Elite","Rüzgar Star"];

/* ---------- Haftalık aktiviteler (Hayat ekranı) – g: hangi ilişki satırında görünür ---------- */
const ACTS=[
 {id:"hoca",g:"hoca",n:"🧑‍🏫 Hocayla Ekstra Çalışma",c:0,e:15,r:{hoca:7},x:s=>{s.sp+=1;return"Hoca seni izledi. +1 yetenek puanı kazandın."}},
 {id:"video",g:"hoca",n:"🎥 Rakip Videosu İzle",c:0,e:10,r:{hoca:2},x:s=>{s.sp+=.6;s.scout=1;return"Rakibi çözdün! Sonraki maçta ilk sayılar daha kolay. (+0.6 YP)"}},
 {id:"yemek",g:"takim",n:"🍕 Takım Yemeği Ismarla",c:"team",e:5,r:{takim:9},x:s=>"Takım arkadaşların sana bayıldı!"},
 {id:"cay",g:"takim",n:"🍵 Takımla Çay Ocağı",c:0,e:8,r:{takim:4},x:s=>{s.mood+=3;return"Muhabbet koyulaştı."}},
 {id:"imza",g:"taraftar",n:"✍️ Taraftarla İmza Günü",c:0,e:12,r:{taraftar:8},x:s=>{s.hype+=1;return"Uzun kuyruklar oluştu!"}},
 {id:"hayir",g:"taraftar",n:"💝 Okul Ziyareti (Hayır İşi)",c:0,e:10,r:{taraftar:5},x:s=>{s.mood+=6;s.hype+=.5;return"Çocukların gözlerindeki ışık paha biçilemez."}},
 {id:"aile",g:"aile",n:"📞 Aileni Ara",c:0,e:0,r:{aile:4},x:s=>{s.mood+=2;return"Annenin sesi iyi geldi."}},
 {id:"ziyaret",g:"aile",n:"🏡 Memlekete Ziyaret",c:"trip",e:15,r:{aile:14},x:s=>{s.mood+=8;return"Ev yemeği, sıcak sohbet, huzur."}},
 {id:"milli",g:"milli",n:"🇹🇷 Milli Takım Kampına Katıl",c:0,e:20,r:{milli:10},need:s=>s.rel.milli>=30||ovr(s)>=55,x:s=>"Milli takım hocası seni yakından takip ediyor."},
 {id:"millimail",g:"milli",n:"✉️ Milli Hocaya Performans Videonu Gönder",c:0,e:3,r:{milli:3},x:s=>"Video izlendi, not alındı."},
 {id:"date",g:"partner",n:"🍷 Partnerinle Akşam Yemeği",c:"date",e:10,r:{partner:12},need:s=>s.partner,x:s=>{s.mood+=6;return`${s.partner.n} ile harika bir akşam geçirdin.`}},
 {id:"tatil",g:"partner",n:"✈️ Partnerinle Hafta Sonu Kaçamağı",c:"trip2",e:25,r:{partner:22},need:s=>s.partner,x:s=>{s.mood+=12;return"Unutulmaz bir hafta sonu!"}},
 {id:"tanis",g:"partner",n:"💘 Biriyle Tanışmaya Çalış",c:"date",e:10,r:{},need:s=>!s.partner&&!s.exPartnerWeeks&&s.age>=18,x:s=>{
   if(Math.random()<.25+s.hype/200+lifestyle(s)/250){const n=pick(PARTNER_NAMES);s.partner={n,since:s.season};s.rel.partner=55;s.mood+=10;ach("ask");return`${n} ile tanıştın ve aranızda bir kıvılcım çaktı! ❤️ Yeni bir ilişki başladı.`}
   s.mood-=2;return"Güzel bir akşamdı ama kimseyle bağ kuramadın. Belki ün ve yaşam tarzın arttıkça..."}},
 {id:"yoga",g:"kendin",n:"🧘 Yoga & Esneme",c:"yoga",e:5,r:{},x:s=>{s.st.kondisyon+=.6;s.mood+=4;return"Vücudun rahatladı. Kondisyon biraz arttı."}},
 {id:"oyun",g:"kendin",n:"🎮 Evde Oyun Gecesi",c:0,e:0,r:{},need:s=>!!s.items.kons,x:s=>{s.mood+=6;setE(5);return"Konsolda kafa dağıttın, stres attın."}},
 {id:"spa",g:"kendin",n:"🛁 Spa Günü",c:"date",e:0,r:{},x:s=>{s.mood+=7;setE(10);return"Kaslar gevşedi, zihin berrak."}}
];

/* ---------- Rastgele olaylar ----------
   c: koşul, w: ağırlık, o: [metin, etki fonksiyonu] */
const EVENTS=[
 {id:"ropo",t:"🎤 Röportaj",x:"Yerel televizyon seni canlı yayına çağırdı.",o:[
   ["Gösterişli ol, iddialı konuş",s=>{s.hype+=5;rel("hoca",-3);return"Kamera seni sevdi ama hoca biraz rahatsız oldu."}],
   ["Mütevazı kal, takımı öv",s=>{rel("takim",6);rel("hoca",3);return"Takım arkadaşların bu tavrını çok beğendi."}]]},
 {id:"gece",t:"🌃 Gece Kulübü Daveti",c:s=>s.hype>=8,x:"Takımdan birkaç arkadaşın maçtan sonra seni gece kulübüne çağırıyor.",o:[
   ["Git, eğlen",s=>{rel("takim",7);s.hype+=3;setE(-20);if(Math.random()<.4){rel("hoca",-12);return"Eğlendin... ama fotoğraflar hocanın eline geçti! 😬"}return"Harika bir gece! Kimse bir şey fark etmedi."}],
   ["Nazikçe reddet, dinlen",s=>{rel("hoca",3);setE(10);return"Erken yattın. Profesyonellik."}]]},
 {id:"borc",t:"💸 Takım Arkadaşı Borç İstiyor",c:s=>s.money>=3000,x:"Bir takım arkadaşın ailevi sorunları yüzünden senden borç istiyor.",o:[
   ["Ver (2.000 ₺)",s=>{s.money-=2000;rel("takim",9);if(Math.random()<.7){s.pend.push({w:ri(3,6),k:"borc",a:2000});return"Minnettar kaldı, birkaç haftaya ödeyeceğini söyledi."}return"Minnettar kaldı... ama bu parayı bir daha göreceğin şüpheli."}],
   ["Kibarca reddet",s=>{rel("takim",-5);return"Anlayışla karşıladı ama arada bir soğukluk oldu."}]]},
 {id:"gizli",t:"🕵️ Gizli Transfer Teklifi",c:s=>ovr(s)>=50,x:"Rakip bir kulübün yöneticisi seninle gizlice görüşmek istiyor.",o:[
   ["Görüş, kapıyı açık tut",s=>{s.offerBoost=(s.offerBoost||0)+1;if(Math.random()<.35){rel("hoca",-10);rel("taraftar",-6);return"Görüşme basına sızdı! Taraftar ve hoca kızgın."}return"Sezon sonu için güzel bir kapı aralandı."}],
   ["Reddet, kulübüne sadık kal",s=>{rel("hoca",6);rel("taraftar",5);return"Sadakatin konuşuluyor. Taraftar seni bağrına bastı."}]]},
 {id:"twit",t:"📱 Sosyal Medya Provokasyonu",c:s=>s.hype>=5,x:"Rakip takımdan bir oyuncu seninle internette dalga geçti.",o:[
   ["Sert cevap ver",s=>{s.hype+=6;if(Math.random()<(s.staff.pr?.2:.45)){rel("taraftar",-6);rel("hoca",-5);return"Tartışma büyüdü, kulüp seni uyardı."}return"Cevabın viral oldu! 🔥"}],
   ["Görmezden gel, sahada cevap ver",s=>{rel("hoca",3);s.rage=1;return"Hırslandın. Sonraki maç için motivasyonun tavan."}]]},
 {id:"hayir",t:"💝 Yardım Kampanyası",c:s=>s.money>=2000,x:"Deprem bölgesindeki çocuklar için yardım kampanyası düzenleniyor.",o:[
   ["Bağış yap (paranın %10'u)",s=>{const a=Math.min(Math.round(s.money*.1),50000);s.money-=a;rel("taraftar",9);s.hype+=3;s.mood+=8;return`${fmt(a)} bağışladın. Ülke seni konuşuyor. ❤️`}],
   ["Sosyal medyada paylaş",s=>{rel("taraftar",2);return"Paylaşımın destek topladı."}]]},
 {id:"kafe",t:"☕ Yatırım Teklifi",c:s=>s.money>=6000,x:"Çocukluk arkadaşın bir kafe açıyor ve 5.000 ₺ ortaklık teklif ediyor.",o:[
   ["Ortak ol (5.000 ₺)",s=>{s.money-=5000;s.pend.push({w:ri(4,8),k:"kafe",a:5000});return"Ortak oldun. Sonucu birkaç hafta sonra göreceksin..."}],
   ["Teşekkür et, geç",s=>"Arkadaşına başarılar diledin."]]},
 {id:"dugun",t:"💒 Ailede Düğün",x:"Kuzeninin düğünü maç haftasına denk geldi.",o:[
   ["Düğüne git, halay çek",s=>{rel("aile",14);setE(-25);s.mood+=6;return"Bütün aile çok mutlu oldu. Ama biraz yoruldun."}],
   ["Antrenmana odaklan",s=>{rel("aile",-12);rel("hoca",2);return"Ailen kırıldı..."}]]},
 {id:"anne",t:"🎂 Annenin Doğum Günü",x:"Bugün annenin doğum günü!",o:[
   ["Güzel bir hediye gönder (1.500 ₺)",s=>{s.money-=1500;rel("aile",12);return"Annen gözyaşlarını tutamadı. 🥹"}],
   ["Mesaj at",s=>{rel("aile",2);return"\"Sağ ol yavrum\" yazdı."}]]},
 {id:"hayran",t:"🏥 Hasta Hayran",c:s=>s.hype>=10,x:"Hastanede tedavi gören küçük bir hayranın seni görmek istiyor.",o:[
   ["Ziyaret et",s=>{rel("taraftar",10);s.mood+=10;setE(-10);s.hype+=2;return"Çocuğun yüzündeki gülümseme her şeye değdi. Haber oldu."}],
   ["İmzalı forma gönder",s=>{rel("taraftar",3);return"Çocuk formayı hiç çıkarmıyormuş."}]]},
 {id:"gazete",t:"📰 Provokatif Soru",x:"Bir gazeteci hocanın taktiklerini eleştirmeni istiyor.",o:[
   ["Hocayı savun",s=>{rel("hoca",9);return"Hoca röportajı izledi ve sana teşekkür etti."}],
   ["Dürüst ol, eleştir",s=>{rel("hoca",-14);s.hype+=4;rel("taraftar",2);return"Manşet oldun... Hoca soyunma odasında sana selam vermedi."}]]},
 {id:"kaptan",t:"©️ Kaptanlık Teklifi",c:s=>!s.captain&&s.rel.takim>=70&&s.rel.hoca>=60&&s.c.matches>=12,x:"Hoca ve takım seni kaptan olarak görmek istiyor!",o:[
   ["Kabul et ©️",s=>{s.captain=true;rel("takim",8);s.hype+=6;return"Artık kaptansın! Maçlarda daha çok top sana gelecek."}],
   ["Henüz hazır değilim",s=>{rel("hoca",-2);return"Hoca anlayışla karşıladı."}]]},
 {id:"milliara",t:"☎️ Milli Takımdan Telefon",c:s=>s.rel.milli<80&&ovr(s)>=50,x:"Milli takım hocası seni hafta içi kısa bir kampa çağırıyor.",o:[
   ["Hemen git",s=>{rel("milli",12);setE(-15);rel("hoca",-2);return"Milli hoca performansından memnun kaldı."}],
   ["Kulübüme odaklanmalıyım",s=>{rel("milli",-6);rel("hoca",4);return"Milli hoca biraz bozuldu."}]]},
 {id:"doping",t:"💊 Şüpheli Takviye",c:s=>s.c.matches>=6,x:"Spor salonunda biri \"kimse anlamaz\" diyerek sana 'performans takviyesi' teklif ediyor.",o:[
   ["Reddet ve kulübe bildir",s=>{rel("hoca",6);s.mood+=4;return"Doğru olanı yaptın. Kulüp seni takdir etti."}],
   ["Dene...",s=>{STATS.forEach(([k])=>s.st[k]+=2);if(Math.random()<.5){s.ban=6;s.hype-=20;rel("hoca",-25);rel("taraftar",-20);rel("milli",-30);ach("skandal");return"🚨 DOPİNG TESTİ POZİTİF! 6 hafta men cezası. Kariyerinin en karanlık günü."}return"Kendini güçlü hissediyorsun... ama vicdanın rahat değil."}]]},
 {id:"tanis",t:"💘 Tanışma",c:s=>!s.partner&&s.hype>=12&&!s.exPartnerWeeks,x:"Bir sponsor etkinliğinde biriyle tanıştın. Aranızda bir kıvılcım var...",o:[
   ["Numarasını iste",s=>{const n=pick(PARTNER_NAMES);s.partner={n,since:s.season};s.rel.partner=55;s.mood+=10;ach("ask");return`${n} ile yeni bir ilişki başladı! ❤️ (Hayat sekmesinden ilgilenmeyi unutma)`}],
   ["Şimdi kariyerime odaklanmalıyım",s=>{rel("hoca",2);return"Belki bir başka sefere..."}]]},
 {id:"kiskan",t:"💔 Partnerin Kırgın",c:s=>s.partner&&s.rel.partner<60,x:"Partnerin ona yeterince zaman ayırmadığından yakınıyor.",o:[
   ["Bu hafta ona zaman ayır",s=>{rel("partner",14);setE(-15);return"Barıştınız, ilişki tazelendi."}],
   ["Sezon çok yoğun, anlamalı",s=>{rel("partner",-14);rel("hoca",2);return"Kapıyı çarpıp çıktı..."}]]},
 {id:"viral",t:"🎬 Viral Video",c:s=>s.c.matches>=3,x:"Geçen maçtaki bir hareketin sosyal medyada milyonlarca kez izlendi!",o:[
   ["Tadını çıkar, paylaş",s=>{s.hype+=8;rel("taraftar",5);return"Takipçilerin uçtu! 🚀"}],
   ["Takımı etiketle",s=>{s.hype+=4;rel("takim",6);return"Takım arkadaşların da ünlü oldu."}]]},
 {id:"sakat",t:"🩼 Sakat Takım Arkadaşı",x:"Bir takım arkadaşın uzun süreli sakatlık geçirdi ve morali bozuk.",o:[
   ["Evinde ziyaret et",s=>{rel("takim",8);setE(-5);s.mood+=3;return"Çok duygulandı. Takımda bağlar güçlendi."}],
   ["Mesaj at",s=>{rel("takim",2);return"Teşekkür etti."}]]},
 {id:"rakip",t:"⚔️ Pozisyonuna Yeni Transfer",c:s=>s.c.matches>=8,x:"Kulüp senin pozisyonuna yabancı bir yıldız transfer etti. Formanı kapmak istiyor!",o:[
   ["Ekstra çalış, yerini kaptırma",s=>{s.st[topStat(s)]+=1.5;setE(-20);rel("hoca",5);return"Antrenmanlarda farkını gösterdin."}],
   ["Hocayla konuş, garanti iste",s=>{if(s.rel.hoca>=60){rel("hoca",-2);return"Hoca: \"Sen benim ilk tercihimsin.\""}rel("hoca",-8);return"Hoca: \"Garanti yok, sahada göster.\""}]]},
 {id:"memleket",t:"🌾 Memleket Ziyareti",x:"Konya'daki eski okulun seni bir törene davet ediyor.",o:[
   ["Git, konuşma yap",s=>{rel("aile",8);rel("taraftar",6);setE(-10);s.mood+=6;return"Memleketin seninle gurur duyuyor."}],
   ["Video mesaj gönder",s=>{rel("taraftar",2);return"Videon törende alkışlandı."}]]},
 {id:"reklam",t:"📺 TV Reklamı",c:s=>starLv(s)>=2,x:"Bir marka seninle TV reklamı çekmek istiyor. Ama çekim maç haftasında, yorucu olacak.",o:[
   ["Kabul et",s=>{const a=4000*starLv(s)*starLv(s)*(s.staff.men?1.2:1);s.money+=a;setE(-18);rel("hoca",-3);s.hype+=3;return`${fmt(a)} kazandın! Yüzün her yerde.`}],
   ["Maça odaklan",s=>{rel("hoca",4);return"Hoca bu kararını takdir etti."}]]},
 {id:"gala",t:"🥂 Lüks Gala Daveti",c:s=>lifestyle(s)>=20,x:"Ünlülerin katılacağı bir galaya davet edildin.",o:[
   ["Git, kırmızı halıda yürü (3.000 ₺)",s=>{s.money-=3000;s.hype+=6;s.mood+=5;setE(-10);return"Flaşlar patladı! Magazin seni konuşuyor."}],
   ["Evde kal",s=>{setE(10);return"Dinlendin."}]]},
 {id:"bahis",t:"🎰 Bahis Sitesi Teklifi",c:s=>s.hype>=25,x:"Yasa dışı bir bahis sitesi, reklam yüzü olman için çok büyük para teklif ediyor.",o:[
   ["Reddet",s=>{rel("taraftar",6);rel("hoca",4);s.mood+=3;return"Doğru karar. İtibarın paradan değerli."}],
   ["Kabul et (çok para!)",s=>{s.money+=20000*starLv(s);rel("taraftar",-25);rel("hoca",-15);rel("milli",-20);s.hype-=10;return"Para hesabına geçti... ama skandal patladı. Herkes sana sırt çevirdi."}]]},
 {id:"cay2",t:"🍵 Çay Ocağı",x:"Antrenman sonrası takım arkadaşların çay içmeye çağırıyor.",o:[
   ["Git, sohbet et",s=>{setE(8);rel("takim",5);return"Sohbet iyi geldi."}],
   ["Eve dön, video analiz yap",s=>{s.st.pas+=.8;setE(-8);return"Rakibin zaaflarını çözdün."}]]},
 {id:"servis",t:"🏐 Hocanın Servis Mesaisi",x:"Başantrenör antrenmandan sonra ekstra servis çalışması öneriyor.",o:[
   ["Kabul et",s=>{s.st.servis+=1.5;setE(-15);rel("hoca",4);return"Servis mekaniğin gelişti."}],
   ["Dinlenmem lazım",s=>{setE(15);rel("hoca",-2);return"Enerjin yükseldi."}]]},
 {id:"taraftar",t:"🏟️ Taraftar Sürprizi",x:"Taraftarlar maç sonrası otobüsün önünde seni bekliyor!",o:[
   ["Herkese imza dağıt",s=>{rel("taraftar",7);s.mood+=5;setE(-5);return"Taraftar çok mutlu!"}],
   ["Hızla otobüse bin",s=>{rel("taraftar",-3);setE(5);return"Bazıları hayal kırıklığına uğradı."}]]},
 {id:"kitap",t:"📚 Kitap Teklifi",c:s=>starLv(s)>=4,x:"Bir yayınevi hayat hikâyeni kitap yapmak istiyor.",o:[
   ["Kabul et",s=>{s.money+=60000;s.hype+=5;rel("aile",5);return"\"Konya'dan Dünyaya\" çok satanlar listesine girdi!"}],
   ["Kariyerim bitince",s=>"Kitap bekleyebilir."]]}
];

/* ---------- Başarımlar ---------- */
const ACH=[
 {id:"imza",ic:"✍️",n:"İlk İmza",d:"İlk profesyonel sözleşmeni imzala",c:s=>true,r:0},
 {id:"ilkmac",ic:"🏐",n:"İlk Düdük",d:"İlk resmi maçına çık",c:s=>s.c.matches>=1,r:500},
 {id:"ilkgal",ic:"✌️",n:"İlk Zafer",d:"İlk galibiyetini al",c:s=>s.c.wins>=1,r:500},
 {id:"mvp1",ic:"🌟",n:"Maçın Yıldızı",d:"İlk MVP ödülünü kazan",c:s=>s.c.mvp>=1,r:1500},
 {id:"mvp10",ic:"💫",n:"MVP Makinesi",d:"10 kez MVP ol",c:s=>s.c.mvp>=10,r:15000},
 {id:"ace10",ic:"🎯",n:"As Avcısı",d:"Kariyerinde 10 servis ası",c:s=>s.c.aces>=10,r:3000},
 {id:"ace50",ic:"🚀",n:"Servis Topu Fırlatıcısı",d:"50 servis ası",c:s=>s.c.aces>=50,r:20000},
 {id:"blok25",ic:"🧱",n:"Duvar",d:"25 blok sayısı",c:s=>s.c.blocks>=25,r:8000},
 {id:"m10",ic:"📒",n:"Tecrübe",d:"10 maç oyna",c:s=>s.c.matches>=10,r:2000},
 {id:"m100",ic:"💯",n:"Yüzüncü Maç",d:"100 maça çık",c:s=>s.c.matches>=100,r:40000},
 {id:"ten",ic:"🔟",n:"Kusursuz",d:"Bir maçta 10.0 puan al",c:s=>s.c.best>=10,r:10000},
 {id:"sampiyon",ic:"🏆",n:"Şampiyon",d:"Lig şampiyonluğu kazan",c:s=>s.c.titles>=1,r:20000},
 {id:"hanedan",ic:"👑",n:"Hanedan",d:"3 lig şampiyonluğu",c:s=>s.c.titles>=3,r:80000},
 {id:"avrupa",ic:"🇪🇺",n:"Avrupa'nın Zirvesi",d:"Avrupa Kupası'nı kazan",c:s=>s.c.cups>=1,r:60000},
 {id:"milli1",ic:"🇹🇷",n:"Ay-Yıldızlı Forma",d:"Milli takımda ilk maçına çık",c:s=>s.c.natCaps>=1,r:5000},
 {id:"madalya",ic:"🥉",n:"Kürsüde",d:"Uluslararası turnuvada madalya kazan",c:s=>s.c.medals>=1,r:30000},
 {id:"altin",ic:"🥇",n:"Altın Kuşak",d:"Uluslararası turnuvada altın madalya",c:s=>s.c.golds>=1,r:100000},
 {id:"olimpiyat",ic:"🔥",n:"Olimpiyat Efsanesi",d:"Olimpiyat altını kazan",c:s=>s.c.olyGold>=1,r:250000},
 {id:"yurtdisi",ic:"✈️",n:"Gurbetçi Yıldız",d:"Yurt dışı kulübüne transfer ol",c:s=>!isTR(s.lg),r:20000},
 {id:"yildiz3",ic:"⭐",n:"Yükselen Yıldız",d:"3 yıldız ünvanına ulaş",c:s=>starLv(s)>=3,r:10000},
 {id:"yildiz5",ic:"🌠",n:"Süperstar",d:"5 yıldız ünvanına ulaş",c:s=>starLv(s)>=5,r:100000},
 {id:"milyon",ic:"💰",n:"Milyoner",d:"1.000.000 ₺ biriktir",c:s=>s.money>=1e6,r:0},
 {id:"ovr80",ic:"💪",n:"Elit Oyuncu",d:"Genel gücü 80'e çıkar",c:s=>ovr(s)>=80,r:30000},
 {id:"ovr90",ic:"🦾",n:"Dünyanın En İyisi",d:"Genel gücü 90'a çıkar",c:s=>ovr(s)>=90,r:150000},
 {id:"kaptan",ic:"©️",n:"Kaptan",d:"Takım kaptanı ol",c:s=>s.captain,r:5000},
 {id:"ask",ic:"❤️",n:"Aşk Kapıyı Çaldı",d:"Bir ilişkiye başla",c:()=>false,r:1000},
 {id:"yat",ic:"🛥️",n:"Denizlerin Hakimi",d:"Yat satın al",c:s=>!!s.items.yat,r:0},
 {id:"seri5",ic:"🔥",n:"Durdurulamaz",d:"Üst üste 5 galibiyet",c:s=>s.c.streakBest>=5,r:8000},
 {id:"gunluk7",ic:"📅",n:"Sadık Oyuncu",d:"7 gün üst üste günlük ödül al",c:s=>s.daily.streak>=7,r:7000},
 {id:"terfi",ic:"⬆️",n:"Yukarı!",d:"Takımınla bir üst lige yüksel",c:()=>false,r:3000},
 {id:"zirve",ic:"🏔️",n:"En Üst Seviye",d:"En üst ligde forma giy",c:s=>LEAGUES[s.lg].tier===0,r:5000},
 {id:"tkupa",ic:"🏆",n:"Kupa Gecesi",d:"Türkiye Kupası'nı kazan",c:s=>s.c.tcups>=1,r:15000},
 {id:"setstar",ic:"🖐️",n:"Set Canavarı",d:"Bir sette 5+ kritik sayı üret",c:s=>s.c.setStar>=1,r:4000},
 {id:"asist50",ic:"🎯",n:"Orkestra Şefi",d:"Kariyerinde 50 asist (başarılı pas) yap",c:s=>s.c.assists>=50,r:10000},
 {id:"ayakkabi",ic:"👟",n:"Hazırım",d:"İlk ayakkabını al",c:s=>!!s.shoe,r:300},
 {id:"sponsor5",ic:"🤝",n:"Reklam Yüzü",d:"Aynı anda 5 sponsorun olsun",c:s=>Object.keys(s.spons||{}).length>=5,r:15000},
 {id:"kumar",ic:"🎰",n:"Şans Kuşu",d:"Şans oyunlarında büyük bahis kazan (gizli)",c:()=>false,r:0,hid:true},
 {id:"skandal",ic:"🚨",n:"Karanlık Gün",d:"Bir skandala karış (gizli)",c:()=>false,r:0,hid:true},
 {id:"dönus",ic:"🦅",n:"Küllerinden Doğuş",d:"Sakatlıktan döndüğün maçta MVP ol",c:()=>false,r:12000},
 // ---- Faz 9: yeni başarımlar ----
 {id:"blokaut",ic:"🧱",n:"Bloğu Kullan",d:"İlk blok-aut sayını al (topu bloğa çarptırıp dışarı at)",c:s=>(s.c.blockouts||0)>=1,r:1500},
 {id:"plase",ic:"🪶",n:"Usta Dokunuş",d:"İlk plase (yumuşak vuruş) sayını al",c:s=>(s.c.tips||0)>=1,r:1500},
 {id:"as5",ic:"🎯",n:"As Makinesi",d:"Bir maçta 5 servis ası yap",c:s=>(s.c.maxAces||0)>=5,r:8000},
 {id:"buz",ic:"⚡",n:"Buz Gibi Sinirler",d:"Kariyerinde 15 kritik an (set/maç sayısı) kazan",c:s=>(s.c.clutchW||0)>=15,r:6000},
 {id:"tavla",ic:"🎲",n:"Tavla Şampiyonu",d:"Kahvehanede 10 tavla galibiyeti al",c:s=>((s.act||{}).tavlaW||0)>=10,r:5000},
 {id:"mars",ic:"🎲",n:"Mars!",d:"Tavlada rakibini mars et",c:s=>((s.act||{}).mars||0)>=1,r:1000},
 {id:"plaj",ic:"🏖️",n:"Kumların Hâkimi",d:"5 plaj voleybolu turnuvası kazan",c:s=>((s.act||{}).plajW||0)>=5,r:6000},
 {id:"pist",ic:"🏎️",n:"Pist Canavarı",d:"Pist gününde 1:42'nin altında tur at",c:s=>((s.act||{}).pistBest||999)<102,r:4000},
 {id:"servis12",ic:"🎯",n:"Keskin Nişancı",d:"Servis meydan okumasında 12+ puan topla",c:s=>((s.act||{}).servRec||0)>=12,r:4000},
 {id:"basin5",ic:"🎤",n:"Mikrofonun Sahibi",d:"5 basın toplantısına çık",c:s=>((s.act||{}).press||0)>=5,r:3000},
 {id:"kamp5",ic:"🧒",n:"Mahallenin Kahramanı",d:"5 çocuk voleybol kampı düzenle",c:s=>((s.act||{}).kamp||0)>=5,r:4000},
 {id:"stil",ic:"👕",n:"Tarzını Konuştur",d:"Oyuncu görünümünü özelleştir",c:s=>!!s.look,r:300}
];

/* ---------- Sezon hedef şablonları ---------- */
const GOALS=[
 {k:"wins",n:n=>`${n} maç kazan`,t:[3,5,8]},
 {k:"aces",n:n=>`${n} servis ası yap`,t:[3,6,10],pos:["Smaçör","Pasör","Orta Oyuncu","Pasör Çaprazı"]},
 {k:"blocks",n:n=>`${n} blok sayısı yap`,t:[3,6,10],pos:["Orta Oyuncu","Smaçör","Pasör Çaprazı"]},
 {k:"digs",n:n=>`${n} kritik kurtarış yap`,t:[4,8,12],pos:["Libero","Pasör"]},
 {k:"mvp",n:n=>`${n} kez maçın MVP'si ol`,t:[1,2,4]},
 {k:"r8",n:n=>`${n} maçta 8.0+ puan al`,t:[2,4,6]},
 {k:"pts",n:n=>`${n} kritik sayı üret`,t:[15,30,50]},
 {k:"train",n:n=>`${n} alıştırma tamamla`,t:[5,10,15]},
 {k:"assists",n:n=>`${n} asist yap`,t:[6,12,20],pos:["Pasör"]},
 {k:"setStar",n:n=>`${n} sette 5+ sayı üret`,t:[1,2,3],pos:["Smaçör","Orta Oyuncu","Pasör Çaprazı"]},
 {k:"streak",n:n=>`Üst üste ${n} galibiyet`,t:[3,4,6]},
 {k:"acts",n:n=>`${n} sosyal aktivite yap`,t:[5,8,12]}
];

/* ---------- Gazete manşetleri ---------- */
const HEAD={
  great:["{n} SAHAYI YAKTI!","{n} RÜZGÂRI! Rakip çaresiz","BU OYUNCU BAŞKA GEZEGENDEN!","{n} ŞOV YAPTI, SALON AYAKTA","EFSANE PERFORMANS: {n}"],
  good:["{n} göz doldurdu","{n} formunu sürdürüyor","{t} {n} ile güldü","Genç yıldız {n} parladı"],
  mid:["{n} sönük bir gece geçirdi","{t}'da {n} etkisiz kaldı","Ortalama bir maç"],
  bad:["{n} KÖTÜ GECE!","Taraftar {n}'dan memnun değil","{n} FORMDAN DÜŞTÜ MÜ?","Hoca {n}'dan hesap soracak"]
};
const FEED_GOOD=["\"Bu oyuncu Milli Takım'ı sırtlar!\" 🇹🇷","\"Maçı salonda izledim, tüylerim diken diken!\"","\"Kaç para verirlerse versinler satmayın!\"","\"Kızım senin gibi olmak istiyor ❤️\"","\"Haftanın en iyisi kesin\""];
const FEED_BAD=["\"Bugün yoktun sahada...\"","\"Hype'ın altını doldur\"","\"Bu formla Milli Takım hayal\"","\"Paranı hak et!\""];
const FEED_MID=["\"Hadi bu hafta göster kendini!\"","\"Bir sonraki maçı bekliyoruz\"","\"Antrenmanda fotoğrafın çok iyi 🔥\""];
