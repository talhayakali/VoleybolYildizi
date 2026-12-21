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
const MATCH_BALLS=["Şimşek Pro 5","Anka Match","Zirve V-200","Ay-Yıldız Elite","Rüzgar Star"];

