"use strict";
/* =====================================================================
   FAZ 12 – KULÜP ADLARI VE OYUNCU KADROLARI
   • Türkiye üst liginde (Sultanlar / Efeler) gerçek kulüpler, adları birebir
     yazılmadan, sonu kısaltılmış ve büyük harfle yer alır (Fenerbahçe → FENERBAH).
     Sıra LEAGUES.tr.teams ile aynıdır (güç ve maaş değerleri değişmedi).
   • Oyuncu adları her yerde "Ad S." biçimindedir (adS): ad tam, soyadın baş harfi.
   • KADRO: gerçek kadrolar buraya girilir (aşağıdaki biçimde). Boş bırakılan
     takımlar için ülkeye uygun kurgusal adlar ve görünümler üretilir.
   ===================================================================== */
/* FAZ 14 (son): TÜM LİGLERDE GERÇEK KULÜPLER (kullanıcı kararı, 21.12.2026)
   Tüm liglerde gerçek kulüpler kısaltılmış adla, oyuncular gerçek kadrolardan "Ad S." biçiminde. Veri ve kaynaklar: src/gercek.js.
   Kurgu ad üretilmez: kadrosu yayımlanmamış kulüplerde (Türkiye 1. ve 2. Lig) ve emekli olan oyuncuların yerine gelenlerde oyuncu
   yalnız forma numarasıyla görünür ("No.7"). Yalnız kullanıcının kendi oyuncusu özeldir.
   Hukuki not: kısaltma, gerçek ad kullanım hakkı sağlamaz; yayın öncesi YAYIN_HAKLARI_KONTROL.md gözden geçirilmeli. */
const GERCEK_AD=true;
const TR_CLUBS={K:GERCEK_KULUP.tr.K,E:GERCEK_KULUP.tr.E};
/* eski kurgusal üst lig adları (kayıt göçü için, LEAGUES.tr sırasıyla) */
const TR_OLD=["Sakarya Nehirspor","İstanbul Boğaz SK","Ankara Kartalları","İzmir Rüzgârı","Bursa Yeşilspor","Trabzon Fırtına","Antalya Güneş SK","Eskişehir Demirspor"];
/* Faz 12'de kullanılan, 2026–27'de Efeler Ligi'nde olmayan adlar → aynı sıradaki yeni kulüp */
const GERCEK_ESKI={E:{"ARKAS SP":"ONİKİŞUBAT","CİZRE BLD":"SUNGURLU"},K:{}};
/* kurgu ad → gerçek ad (cinsiyete göre), tüm ligler */
function realNameMap(g){const G=g==="Erkek"||g==="E"?"E":"K",M={};for(const k in LEAGUES){const R=(GERCEK_KULUP[k]||{})[G];if(R)LEAGUES[k].teams.forEach((t,i)=>{if(R[i])M[t.n]=R[i]})}
  return Object.assign(M,GERCEK_ESKI[G])}
/* kulüp renkleri (forma, salon vurgusu) – yalnızca bilinen ana renkler */
const CLUB_COL={FENERBAH:["#f5c400","#0b1f5c"],GALATASA:["#a90432","#fdb912"],VAKIFBAN:["#f7c600","#151515"],"TÜRK HAVA":["#c8102e","#ffffff"],HALKBAN:["#0f3e8a","#ffffff"],"ZİRAAT BK":["#d0021b","#ffffff"]};
/* gerçek kadrolar src/gercek.js'ten: KADRO[kısa ad][K/E] = [[ad, pozisyon, forma, doğum yılı], ...] */
const KADRO=GERCEK_KADRO;

/* "Aydın Özden" → "Aydın Ö." ; "Ayşe Nur Kaya" → "Ayşe Nur K." ; zaten kısaysa dokunmaz */
function adS(full){
  const w=String(full||"").trim().split(/\s+/).filter(Boolean);if(w.length<2)return w[0]||"";
  const last=w[w.length-1];if(/^\p{L}\.$/u.test(last))return w.join(" ");
  return w.slice(0,-1).join(" ")+" "+last[0].toLocaleUpperCase("tr-TR")+".";
}
/* skor tabelası, maç ekranı ve listeler için tek kısa ad kuralı:
   gerçek kulüp adı zaten kısa ve büyük harf → aynen; değilse ilk kelime (3 harf ya da kısaysa ve sığıyorsa ilk iki kelime), büyük harf, en çok 9 harf */
function teamShort(n){
  n=String(n||"");if(n&&!/\p{Ll}/u.test(n))return n;
  const w=n.replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/).filter(Boolean);if(!w.length)return"TAKIM";
  const two=w[0].length<=3&&w[1]?w[0]+" "+w[1]:"",s=two&&two.length<=9?two:w[0];
  const foreign=typeof LEAGUES!=="undefined"&&Object.values(LEAGUES).some(L=>L.c!=="tr"&&L.teams.some(t=>t.n===n)); // Rio → RIO (RİO değil)
  return(foreign?s.toUpperCase():s.toLocaleUpperCase("tr-TR")).slice(0,9);
}

/* ---------- kurgusal ad havuzları (soyadın yalnızca baş harfi gösterildiği için baş harf havuzu yeterli) ---------- */
const NAME_POOL={
  tr:{K:["Ayşe","Zeynep","Elif","Merve","Büşra","Damla","Ece","İrem","Selin","Dilara","Gamze","Tuğba","Esra","Sena","Yağmur","Pınar","Sude","Beren","Ceren","Nehir","Defne","Buse","Özge","Melis"],
      E:["Ahmet","Mehmet","Emre","Burak","Can","Onur","Serkan","Tolga","Oğuz","Barış","Kerem","Alper","Volkan","Selim","Umut","Taner","Hakan","Sinan","Furkan","Batuhan","Mert","Ozan","Berk","Eren"],I:"ABÇDEGHKMOÖSŞTUYZ"},
  pl:{K:["Anna","Kasia","Zofia","Magda","Ola","Julia","Natalia","Agata","Ewa","Marta","Iga","Weronika"],E:["Piotr","Kamil","Michał","Jakub","Tomasz","Paweł","Bartek","Łukasz","Marcin","Mateusz","Wojtek","Adam"],I:"BDGJKLMNPRSWZ"},
  it:{K:["Giulia","Chiara","Sara","Francesca","Elena","Alessia","Martina","Federica","Valentina","Ilaria","Silvia","Anna"],E:["Luca","Marco","Matteo","Andrea","Giovanni","Alessandro","Simone","Davide","Lorenzo","Riccardo","Fabio","Paolo"],I:"BCDFGLMPRST"},
  br:{K:["Ana","Fernanda","Juliana","Camila","Beatriz","Larissa","Mariana","Letícia","Gabriela","Bruna","Thaís","Rafaela"],E:["João","Lucas","Rafael","Thiago","Bruno","Gustavo","Felipe","Diego","Rodrigo","Leandro","Matheus","Vinícius"],I:"ABCDFGLMORST"},
  jp:{K:["Yuki","Sakura","Haruka","Aiko","Mai","Nanami","Rina","Saki","Yui","Mio","Kana","Emi"],E:["Haruto","Kenji","Takumi","Yuto","Sota","Daiki","Ren","Kaito","Shota","Ryota","Hiroshi","Takeshi"],I:"FHIKMNOSTWY"},
  int:{K:["Emma","Laura","Sofia","Nina","Maria","Lea","Hanna","Eva","Mia","Clara","Lucia","Sara"],E:["Daniel","David","Max","Leo","Nikola","Lukas","Jan","Pierre","Marko","Tomas","Victor","Erik"],I:"ABCDFGHKLMNPRSTV"}
};
/* bölgeye göre görünüm ağırlıkları (indeksler arena3d SKIN_T / HAIR_C dizilerine) */
const LOOK_POOL={tr:{s:[0,1,1,2,2,3],h:[0,0,1,1,2,2,3,4]},pl:{s:[0,0,1,1],h:[1,2,3,3,4,4]},it:{s:[0,1,1,2],h:[0,1,1,2,3]},
  br:{s:[1,2,3,3,4,5],h:[0,0,1,1,2]},jp:{s:[0,0,1],h:[0,0,0,1]},int:{s:[0,1,2,3,4,5],h:[0,1,2,3,4]}};
const NAT_C={"İtalya":"it","Brezilya":"br","Polonya":"pl","Japonya":"jp","Türkiye":"tr"};
const ROSTER_POS=["Pasör","Smaçör","Orta Oyuncu","Pasör Çaprazı","Libero","Smaçör","Pasör","Smaçör","Orta Oyuncu","Pasör Çaprazı","Orta Oyuncu","Smaçör"];

function seedRng(str){let h=2166136261>>>0;for(const ch of String(str))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
  return()=>{h=(h+0x6D2B79F5)>>>0;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function teamCountry(name){
  if(NAT_C[name])return NAT_C[name];if(typeof NATIONS!=="undefined"&&NATIONS.some(n=>n[0]===name))return"int";
  const L=typeof S!=="undefined"&&S&&S.L?S.L:null;
  for(const k in LEAGUES){const T=L&&L[k]?L[k].teams:LEAGUES[k].teams;if(T.some(t=>t.n===name)||(GERCEK_KULUP[k]&&(GERCEK_KULUP[k].K.includes(name)||GERCEK_KULUP[k].E.includes(name))))return LEAGUES[k].c}
  return"tr";
}
/* FAZ 14 – KULÜP KİMLİĞİ (yurt dışı ve kurgu kulüpler)
   Lisans yoksa gerçek kulüp adı/arması/forması kullanılmaz. Her ülkede kulüplerin renk çiftleri birbirinden ayrıdır (CLUB_PAL),
   arma geometrik ve özgündür (crestSVG: kalkan/daire/altıgen/elmas + şerit + iki harf). Veri yapısı: CLUB_ID[ad]={c:[ana,ikinci],
   sh:şekil,st:şerit,ab:kısaltma}. İleride lisans alınırsa yalnız bu tabloya gerçek renk/arma görseli (img) eklenir. */
const CLUB_PAL={pl:[["#c8102e","#ffffff"],["#1d3f8f","#ffd23f"],["#0e7a3e","#ffffff"],["#202020","#e8c547"],["#6b2c91","#ffffff"],["#e86f1c","#1b1b1b"],["#0b6e8a","#f1f1f1"],["#7a1426","#e7d3a6"]],
  it:[["#14306b","#ffffff"],["#f0c419","#14213d"],["#7a1f2b","#f2f2f2"],["#1f6f3a","#ffffff"],["#111111","#e63946"],["#2f7dd1","#ffffff"],["#a0522d","#f6e7c1"],["#5b2a86","#f5c542"]],
  br:[["#009c3b","#ffdf00"],["#002776","#ffffff"],["#c1121f","#111111"],["#1b5e20","#ffffff"],["#ff8f00","#0d47a1"],["#4a148c","#ffffff"],["#006d77","#ffd166"],["#6d4c41","#f1f1f1"]],
  jp:[["#bc002d","#ffffff"],["#0b2545","#e5e5e5"],["#f4a261","#264653"],["#2a9d8f","#ffffff"],["#111111","#f2c14e"],["#3a86ff","#ffffff"],["#8d0801","#f2e8cf"],["#6a4c93","#ffffff"]]};
const CLUB_ID={};
(function(){for(const k in CLUB_PAL){const T=LEAGUES[k]?LEAGUES[k].teams:[];T.forEach((t,i)=>{const r=seedRng("arma|"+t.n),w=t.n.split(" ");
  CLUB_ID[t.n]={c:CLUB_PAL[k][i%CLUB_PAL[k].length],sh:i%4,st:Math.floor(r()*3),ab:(w[0][0]+(w[1]||w[0])[0]).toLocaleUpperCase("tr-TR")}})}})();
function clubId(name){if(CLUB_ID[name])return CLUB_ID[name];if(GERCEK_TAM[name]||typeof CLUB_COL!=="undefined"&&CLUB_COL[name])return null; // gerçek kulüp: logo/arma kullanılmaz
  const r=seedRng("arma|"+name),w=String(name).split(" ");return CLUB_ID[name]={c:null,sh:Math.floor(r()*4),st:Math.floor(r()*3),ab:(w[0][0]+(w[1]||w[0])[0]).toLocaleUpperCase("tr-TR")}}
function crestSVG(name,sz=22){const id=clubId(name);if(!id)return"";const[c1,c2]=id.c||teamColors(name);
  const shp=["M12 1L22 4V12C22 18 17 22 12 23C7 22 2 18 2 12V4Z","M12 1A11 11 0 1 0 12.01 1Z","M12 1L22 6.5V17.5L12 23L2 17.5V6.5Z","M12 1L23 12L12 23L1 12Z"][id.sh];
  const str=[`<rect x="10" y="0" width="4" height="24" fill="${c2}" opacity=".9"/>`,`<rect x="0" y="9" width="24" height="5" fill="${c2}" opacity=".9"/>`,`<path d="M0 24L24 0V6L6 24Z" fill="${c2}" opacity=".9"/>`][id.st];
  const cid="cr"+Math.abs([...name].reduce((h,ch)=>(h*31+ch.charCodeAt(0))|0,0));
  return`<svg class="crest" width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="${cid}"><path d="${shp}"/></clipPath></defs><g clip-path="url(#${cid})"><rect width="24" height="24" fill="${c1}"/>${str}</g><path d="${shp}" fill="none" stroke="${c2}" stroke-width="1.4"/><text x="12" y="15.5" text-anchor="middle" font-size="8" font-weight="800" fill="${c2}" stroke="${c1}" stroke-width=".6" paint-order="stroke" font-family="system-ui,sans-serif">${id.ab}</text></svg>`}
/* EZELİ REKABET: yalnız gerçekten bilinen kulüp/şehir rekabetleri (GERCEK_RAKIP). Aynı kısa ad iki cinsiyette olabildiği için
   anahtar "K|ad" / "E|ad". Atmosfer ve taraftar tepkisini etkiler, maç sonucunu doğrudan etkilemez. */
const RIVAL_G={};
GERCEK_RAKIP.forEach(([g,a,b])=>{RIVAL_G[g+"|"+a]=b;RIVAL_G[g+"|"+b]=a});
function rivalOf(name){const g=typeof S!=="undefined"&&S&&S.gender==="Erkek"?"E":"K";return RIVAL_G[g+"|"+name]||null}
const RIVAL=new Proxy({},{get:(_,k)=>typeof k==="string"?rivalOf(k):undefined});
function isRivalry(a,b){return!!a&&rivalOf(a)===b}
const ROSTERS={};
/* FAZ 14 – KADRO SÜREKLİLİĞİ, YAŞ VE TRANSFER
   Kadro 12 sabit görev yerinden (ROSTER_POS) oluşur; pozisyon ihtiyacı her zaman karşılanır. Her yerin oyuncusu "kuşak"
   olarak değişir: yerin kalma süresi (3–7 sezon) ve başlangıç kayması tohumdan gelir. Böylece her sezon takım başına
   ortalama 2–3 oyuncu değişir; kulüp kimliği korunur, takım hiçbir sezon tamamen yenilenmez.
   Yeni gelen oyuncu %40 olasılıkla altyapıdan genç (18–20 yaş), yoksa transfer (21–28 yaş, aynı ülkedeki başka kulüpten).
   Yaş sezona göre artar; gelişim/zirve/düşüş playerStats'teki yaş eğrisiyle. Kayda hiçbir şey yazılmaz: aynı takım + sezon
   her zaman aynı kadroyu verir, eski kayıtlar da aynı kuralla çalışır. Gerçek oyuncu verisi (KADRO) sabit kalır. */
function rosterSeason(){return typeof S!=="undefined"&&S&&S.season?S.season:1}
function slotGen(key,i,season){const r=seedRng(key+"|yer"+i),len=3+Math.floor(r()*5),ph=Math.floor(r()*len),gen=Math.floor((season-1+ph)/len);return{gen,start:gen*len-ph+1,len}}
function clubsIn(c,not){const out=[];for(const k in LEAGUES){if(LEAGUES[k].c!==c)continue;const L=typeof S!=="undefined"&&S&&S.L&&S.L[k]?S.L[k].teams:LEAGUES[k].teams;L.forEach(t=>{if(t.n!==not)out.push(t.n)})}return out.length?out:["Yurt dışı bir kulüp"]}
/* 12 kişilik kadro: [{n:"Ad S.", pos, num, skin, hair, hs, real, age, youth, from, pot}] – aynı takım + sezon için her zaman aynı sonuç */
function teamRoster(name,fem,season){
  season=season||rosterSeason();
  const g=fem?"K":"E",key=name+"|"+g,ck=key+"|"+season;if(ROSTERS[ck])return ROSTERS[ck];
  const c=teamCountry(name),NP=NAME_POOL[c]||NAME_POOL.int,LP=LOOK_POOL[c]||LOOK_POOL.int,rng0=seedRng(key);
  /* gerçek oyuncular: 2026–27 = 1. sezon; doğum yılı bilinmiyorsa 1. sezonda 26 yaş varsayılır (yalnız gelişim eğrisi için).
     37 yaşına gelen gerçek oyuncu emekli olur; yerine gelen ve kadrosu yayımlanmamış kulüplerin oyuncuları yalnız numarayla görünür. */
  const R0=((KADRO[name]||{})[g]||[]).slice(0,14),LP2=LOOK_POOL[c]||LOOK_POOL.int;
  const real=R0.map((r,j)=>{const rr=seedRng(key+"|g"+j),pk=a=>a[Math.floor(rr()*a.length)],age=(r[3]?2026-r[3]:26)+(season-1);
    return{n:adS(r[0]),pos:r[1],num:r[2]||0,skin:pk(LP2.s),hair:pk(LP2.h),hs:pk(fem?[2,3,3,0,4]:[0,0,1,4,5]),real:true,age,ageK:!!r[3],pot:0,slot:100+j,since:1,gid:"g"+j,full:r[0]}}).filter(p=>p.age<37);
  const out=real,used=new Set(out.map(p=>p.num).filter(Boolean));
  out.filter(p=>!p.num).forEach(p=>{let n=1;while(used.has(n))n++;used.add(n);p.num=n});
  const need=ROSTER_POS.slice();out.forEach(p=>{const i=need.indexOf(p.pos);if(i>=0)need[i]=null});
  need.forEach((pos,i)=>{if(!pos||out.length>=12)return;
    const G=slotGen(key,i,season),r=seedRng(key+"|"+i+"|"+G.gen),pk=a=>a[Math.floor(r()*a.length)];
    const youth=G.gen>0&&r()<.4,a0=G.gen===0?19+Math.floor(r()*12):youth?18+Math.floor(r()*3):21+Math.floor(r()*8);
    out.push({n:"",pos,num:0,skin:pk(LP.s),hair:pk(LP.h),hs:pk(fem?[2,3,3,0,4]:[0,0,1,4,5]),real:false,anon:true,age:a0+(season-Math.max(1,G.start)),youth,
      from:youth||G.gen===0?null:pk(clubsIn(c,name)),pot:Math.round((r()-.5)*12),slot:i,since:G.start,gid:i+"|"+G.gen});
  });
  /* adı bilinmeyen oyuncu: kendi görev yerinin numarası (yer+1 ya da yer+13), yalnız "No.N" olarak */
  out.filter(p=>p.anon).forEach(p=>{const g2=+p.gid.split("|")[1];let n=g2%2?p.slot+13:p.slot+1;if(used.has(n))n=g2%2?p.slot+1:p.slot+13;while(used.has(n))n=n%40+1;used.add(n);p.num=n;p.n="No."+n});
  void NP;
  void rng0;return ROSTERS[ck]=out;
}
/* sezonlar arası değişim (kullanıcının takımı için duyuru): çıkanlar ve girenler */
function rosterChanges(name,fem,season){
  const A=teamRoster(name,fem,season-1),B=teamRoster(name,fem,season),k=p=>p.gid||p.n;
  const outs=A.filter(p=>!B.some(q=>k(q)===k(p))),ins=B.filter(p=>!A.some(q=>k(q)===k(p)));
  outs.forEach(p=>{const r=seedRng(name+"|ayrılış|"+p.n+"|"+season);p.retired=p.age>=32&&r()<.7;p.to=p.retired?null:clubsIn(teamCountry(name),name)[Math.floor(r()*clubsIn(teamCountry(name),name).length)]});
  return{outs,ins};
}
/* FAZ 14: OYUNCU ÖZELLİKLERİ
   Her kadro oyuncusunun 5 yeteneği (servis, smaç, blok, pas, defans) ve genel puanı vardır. Değerler takım gücü (s) etrafında,
   pozisyona göre ağırlıklı ve tohumludur: aynı takım ve güç için her zaman aynı sonuç (kayda yazılmaz, kayıt büyümez).
   İlk 6'daki oyuncular yedeklerden biraz daha iyidir. Maç motoru (match.js) pasörün, liberonun ve rakibin en iyi
   bloklayıcısı ile hücumcusunun puanlarını kullanır. */
const PSTAT_K=["servis","manset","pas","smac","blok","defans","cevik","day"];
const PSTAT_N={servis:"Servis",manset:"Manşet",pas:"Pas",smac:"Hücum",blok:"Blok",defans:"Savunma",cevik:"Çeviklik",day:"Dayanıklılık"};
/* pozisyona göre takım gücüne göre sapma: pasör pas/çeviklik, orta blok/hızlı hücum, smaçör hücum+manşet dengesi,
   pasör çaprazı hücum+blok, libero manşet/savunma/çeviklik. Ağırlıklar bilinçli olarak eşit değil. */
const PSTAT_W={"Pasör":{pas:13,cevik:6,servis:1,day:2,defans:-1,manset:-3,blok:-5,smac:-9},
  "Smaçör":{smac:8,manset:5,servis:3,defans:1,day:2,cevik:1,blok:-3,pas:-7},
  "Orta Oyuncu":{blok:13,smac:4,day:1,servis:-2,cevik:-3,defans:-9,manset:-11,pas:-9},
  "Pasör Çaprazı":{smac:12,blok:6,servis:3,day:3,cevik:-2,defans:-6,manset:-12,pas:-10},
  "Libero":{manset:12,defans:13,cevik:9,pas:4,day:3,servis:-25,smac:-30,blok:-35}};
const PSTAT_TOP={"Pasör":["pas","cevik"],"Smaçör":["smac","manset"],"Orta Oyuncu":["blok","smac"],"Pasör Çaprazı":["smac","blok"],"Libero":["manset","defans"]};
function teamPow(name){
  if(typeof NATIONS!=="undefined"){const n=NATIONS.find(x=>x[0]===name);if(n)return n[1]}
  const L=typeof S!=="undefined"&&S&&S.L?S.L:null;
  for(const k in LEAGUES){const T=L&&L[k]?L[k].teams:LEAGUES[k].teams,t=T.find(t=>t.n===name);if(t)return t.s}
  for(const k in GERCEK_KULUP)for(const g of["K","E"]){const i=GERCEK_KULUP[k][g].indexOf(name);if(i>=0&&LEAGUES[k])return LEAGUES[k].teams[i].s}
  return 60;
}
/* yaş eğrisi: 25'e kadar gelişir, 26–29 zirve, 30'dan sonra düşer (dayanıklılık ve çeviklik daha hızlı) */
function ageCurve(a,k){return a<=25?-(25-a)*1.1:a<=29?0:-(a-29)*(k==="day"||k==="cevik"?2.2:1.5)}
function playerStats(p,team,fem,pow){
  const rng=seedRng(team+"|"+(fem?"K":"E")+"|"+p.n+"|"+p.num+"|"+p.pos),tal=(rng()-.5)*8+(p.pot||0),W=PSTAT_W[p.pos]||PSTAT_W["Smaçör"],st={},a=p.age||26;
  PSTAT_K.forEach(k=>st[k]=Math.round(clamp(pow+tal+W[k]+ageCurve(a,k)+(rng()-.5)*8,15,97)));
  const o=Math.round(clamp(pow+tal+ageCurve(a,"")+(Object.values(W).sort((x,y)=>y-x)[0])*.2,15,97));
  return{st,o};
}
/* kadro + özellikler: pow verilmezse takımın lig gücü */
function squad(name,fem,pow){
  pow=pow==null?teamPow(name):pow;const six=startingSix(name,fem);
  return teamRoster(name,fem).map(p=>{const s=six.includes(p);return{...p,...playerStats(p,name,fem,pow),starter:s}});
}
function sixStats(name,fem,pow){const sq=squad(name,fem,pow);return startingSix(name,fem).map(p=>sq.find(q=>q.n===p.n&&q.num===p.num))}
/* sahadaki 6 kişi (slot sırası: 0 pasör, 1 smaçör sol, 2 orta, 3 karşı, 4 libero, 5 arka) */
function startingSix(name,fem){
  /* FAZ 14: her pozisyonda en yüksek genel puanlı oyuncu ilk 6'da (yaş ve gelişim değiştikçe ilk 6 da değişir) */
  const pow=teamPow(name),R=teamRoster(name,fem).map(p=>({p,o:playerStats(p,name,fem,pow).o})).sort((a,b)=>b.o-a.o),used=new Set();
  const take=pos=>{let x=R.find(e=>e.p.pos===pos&&!used.has(e.p));if(!x)x=R.find(e=>!used.has(e.p)&&e.p.pos!=="Libero");used.add(x.p);return x.p};
  return[take("Pasör"),take("Smaçör"),take("Orta Oyuncu"),take("Pasör Çaprazı"),take("Libero"),take("Smaçör")];
}

