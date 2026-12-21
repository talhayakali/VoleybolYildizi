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
