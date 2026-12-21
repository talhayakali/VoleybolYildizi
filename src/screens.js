"use strict";
/* =========================================================
   EKRANLAR – kariyer oyunu akışı:
   Ev (Durum / İstatistik / Sözleşme / Sponsorlar sayfaları) • Lig (Tablo, Fikstür)
   • Yetenek (yetenek puanı, Alıştırma, Sıralama, İç) • Hayat (ilişkiler, Lüks, Kumar, Ödüller)
   • Dükkan • Oyna (haftanın maçları → maç öncesi → maç)
   ========================================================= */
let VIEW="ev",PAGE=0,SUBV={lig:"tablo",ligK:null,luks:"esya",dukkan:"ayk"};
const PAGES=[["durum","📋 Durum"],["ist","📈 İstatistik"],["soz","✍️ Sözleşme"],["spon","🤝 Sponsorlar"]];

/* ---------- Arayüz görünümü: modern (sade kartlar) / klasik (satır satır) ---------- */
const UI_N={modern:["Modern","Büyük yazı, sade kartlar"],klasik:["Klasik","Her şey satır satır"]};
function uiTheme(){return LS.get("vs_ui")==="klasik"?"klasik":"modern"}
function applyUi(){try{const k=uiTheme();document.body.classList.toggle("klasik",k==="klasik");document.body.classList.toggle("modern",k==="modern");const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=k==="klasik"?"#0a2540":"#12161f"}catch(e){}}
function uiPick(){const t=uiTheme();return`<div class="uip" role="radiogroup" aria-label="Arayüz">${Object.keys(UI_N).map(k=>`<button class="uio ${k} ${t===k?"on":""}" role="radio" aria-checked="${t===k}" data-ui="${k}"><i class="uim"><u></u><u></u><u></u><u></u></i><b>${UI_N[k][0]}</b><small>${UI_N[k][1]}</small></button>`).join("")}</div>`}
function wireUi(root=document){root.querySelectorAll("[data-ui]").forEach(b=>b.onclick=()=>{LS.set("vs_ui",b.dataset.ui);applyUi();snd("tick");root.querySelectorAll("[data-ui]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-checked",on)})})}
applyUi();
/* ---------- Ana menü ---------- */
function menu(){
  const sv=load();
  const legends=JSON.parse(LS.get("vs_legends")||"[]");
  app.innerHTML=`<div class="menu-hero">${icon("ball","ball")}<h1><span class="red">VOLEYBOL</span><span class="gold">YILDIZI</span></h1>
  <p class="dim">2. Lig'deki küçük bir salondan Avrupa'ya, Olimpiyat kürsüsüne uzanan bir kariyer.</p></div>
  ${sv?`<button class="go w pulse" id="cont"><span class="ct-play">${icon("play")}</span><span class="ct-tx"><b>KARİYERE DEVAM ET</b><span>${sv.name} • ${sv.L[sv.lg].teams[sv.team].n}</span><span>Yaş ${sv.age} • Yıl ${sv.season}</span></span></button>
  <button class="gy sm w" id="newtg" style="margin:4px 0 8px">＋ Yeni kariyer başlat</button>`:""}
  <div class="card" id="newc" ${sv?'style="display:none"':""}><h2>Yeni Kariyer</h2>
   <label class="dim">Oyuncu adı</label><input id="nm" maxlength="18" placeholder="Örn: Ayşe Yılmaz">
   <label class="dim">Lig</label><select id="gn"><option value="Kadın">Kadın voleybolu</option><option value="Erkek">Erkek voleybolu</option></select>
   <label class="dim">Pozisyon (Oyuncu Türü)</label><select id="ps">${Object.keys(POS).map(p=>`<option value="${p}">${p} — ${POS[p].desc}</option>`).join("")}</select>
   <label class="dim">Arayüz</label>${uiPick()}
   <label class="dim">Zorluk</label><select id="df">${DIFF_N.map((n,i)=>`<option value="${i}" ${i===1?"selected":""}>${n} — ${DIFF_D[i]}</option>`).join("")}</select>
   <p class="dim small">Tüm liglerde gerçek kulüpler (kısaltılmış ad) ve 2026–27 gerçek kadroları. Kadrosu yayımlanmamış kulüplerde oyuncular forma numarasıyla görünür.</p>
   <button class="w" id="go">Kariyere Başla 🇹🇷</button></div>
  <div class="grid"><button class="gy" id="imp">📥 Kayıt Yükle</button><button class="gy" id="lgd">🏛️ Efsaneler (${legends.length})</button></div>
  <p class="dim" style="text-align:center;margin-top:14px">İlerlemen bu cihazda otomatik kaydedilir.</p>
  <p class="dim small" style="text-align:center;opacity:.7" id="ver">${typeof BUILD_INFO!=="undefined"?`Sürüm ${BUILD_INFO.ver} • derleme ${BUILD_INFO.built.slice(0,10)}`:""}</p>`;
  if(sv)$("#newtg").onclick=()=>{$("#newtg").style.display="none";$("#newc").style.display="";snd("tick")};
  $("#imp").onclick=()=>importSave(hub);
  $("#lgd").onclick=showLegends;wireUi();
  if(sv)$("#cont").onclick=async()=>{S=sv;if(S._needTable){newSeasonTable();delete S._needTable}VIEW="ev";PAGE=0;hub();if(needControls())await controlsTutorial()};
  $("#go").onclick=async()=>{
    if(sv){const i=await choice("Emin misin?",`Mevcut kariyerin (<b>${sv.name}</b>, Yıl ${sv.season}) silinecek ve yerine yenisi başlayacak.`,["Vazgeç, kariyerime devam","Evet, sil ve yeni kariyer başlat"]);if(i!==1)return}
    S=newState($("#nm").value.trim()||"Genç Yetenek",$("#gn").value,$("#ps").value,true);S.diff=+($("#df")?$("#df").value:1);
    setContract(salaryFor(myTeam()),2);newSeasonTable();checkAch();save();VIEW="ev";PAGE=0;
    /* FAZ 14: kısa açılış – tek karşılama kartı (sözleşme + 5 kontrolün özeti) ve üç seçenek. Ayrıntılı bilgiler her ekrana
       ilk girişte bağlamsal ipucu olarak gelir (screen → tipCard); kritik anların ilk kez açılan ipuçları (vs_tut_*) aynen sürer. */
    const c=await choice("Hoş geldin! 🇹🇷",`<b>${S.name}</b>, 16 yaşındasın ve <b>${myTeam().n}</b> (${leagueName()}) ile ilk sözleşmeni imzaladın: maç başı <b class="gold">${fmt(S.contract.sal)}</b>.
      <div class="qs"><b>Maçta yalnız kritik anları sen oynarsın:</b><span>💥 Smaç / 🏐 Servis – sürükle, bırak</span><span>🛑 Blok – basılı tut, halka yeşilken bırak</span><span>🤸 Manşet – topun düşeceği yere dokun</span><span>🎯 Pas – basılı tut, smaççıya çiz, yeşilde bırak</span></div>
      <p class="dim small">İlk iş: Dükkan'dan ayakkabı al. Diğer ipuçları ekranlara ilk girişinde çıkar; hepsine Ayarlar → Rehber'den ulaşırsın.</p>`,["▶ Hemen başla","🎮 Önce kontrolleri dene (1–2 dk)","🎨 Önce görünümümü seçeyim"]);
    LS.set("vs_ogr",TUT_VER);
    if(c===1)await controlsTutorial();
    if(c===2&&typeof lookEditor==="function")await lookEditor(true);else LS.set("vs_look_nudge","0");
    hub();
  };
}
async function tutorial(){
  await msg("Kariyerin (1/4)","<b>Ev</b> ekranı kariyerinin özeti: <b>Durum, İstatistik, Sözleşme</b> ve <b>Sponsorlar</b>.<br><br>İlk iş: <b>Dükkan</b>'dan bir çift <b>ayakkabı</b> al. Ayakkabısız oynarsan smaç, blok ve defansta ceza alırsın!","İleri");
  await msg("Gelişim (2/4)","<b>Yetenek</b> ekranında <b>Alıştırma</b> yaparak ve maçlarda iyi oynayarak <b>yetenek puanı (YP)</b> kazanırsın. Puanları ▶ düğmeleriyle istediğin yeteneğe harcarsın. Yetenek yükseldikçe bir puanın maliyeti artar.","İleri");
  await msg("Hayat (3/4)","<b>Hayat</b> ekranında Antrenör, Takım, Taraftarlar, Aile ve Partner ilişkilerin var. Her hafta biraz azalırlar: ▶ ile ilgilen. Antrenör seni ilk 6'ya alır, takım sana top atar, taraftar sponsor getirir.<br><br><b>Lüks</b> eşyalar yaşam tarzını yükseltir, büyük sponsorların kapısını açar.","İleri");
  await msg("Maç günü (4/4)","<b>Oyna</b> ile haftanın maçına çık. Maçta sadece kritik anları sen oynarsın. <b>Çalışkanlık</b> daha çok top, <b>Odak</b> daha kolay vuruş demek ama ikisi de enerji yer. Enerjin biterse <b>enerji içeceği</b> iç.<br><br>Ligin ilk 2'si üst lige yükselir. Hadi efsane ol!","Anladım!");
}
function showLegends(){
  const L=JSON.parse(LS.get("vs_legends")||"[]").sort((a,b)=>b.score-a.score);
  app.innerHTML=`<h1>🏛️ Efsaneler Salonu</h1><p class="dim" style="text-align:center">Tamamlanan kariyerler. Rekoru kırabilir misin?</p>
  ${L.length?L.map((l,i)=>`<div class="card ${i===0?"hl":""}"><div class="row"><b>${i===0?"👑 ":i+1+". "}${l.name}</b><b class="gold">${l.score.toLocaleString("tr-TR")} puan</b></div>
    <div class="dim">${l.pos} • ${l.seasons} sezon • ${l.matches} maç • 🏆${l.titles} • 🇪🇺${l.cups} • 🥇${l.golds} • 🌟${l.mvp} MVP</div><div class="dim small">${l.title}</div></div>`).join(""):`<div class="card dim">Henüz tamamlanmış kariyer yok.</div>`}
  <button class="gy w" id="bk">← Geri</button>`;$("#bk").onclick=menu;
}

/* ---------- Çerçeve ---------- */
async function hub(){
  if(!S)return;
  fixStats();save();render();
  if(S.queue.length){await flushQueue();render()}
}
let TAB_LAST=0,VIEW_LAST="ev";
function go(v){VIEW=v;snd("tick");render();scrollTo(0,0)}
const VIEW_PARENT={siralama:"yetenek",luks:"hayat",kumar:"hayat",mini:"hayat",oduller:"hayat",aktivite:"hayat"};
const TABS=[["ev","Ev","home"],["lig","Lig","trophy"],["oyna","Oyna","play"],["yetenek","Yetenek","skill"],["hayat","Hayat","heart"]];
function tabOf(v){v=VIEW_PARENT[v]||v;const i=TABS.findIndex(t=>t[0]===v);return i<0?-1:i}
function playInfo(){
  const fx=myFixture();
  return !fx?{ic:"finish",n:"Sezonu Bitir"}:(cupDue()||tcupDue())?{ic:"trophy",n:"Kupa Maçı"}:(S.inj||S.ban)?{ic:"skip",n:"Haftayı Geç"}:{ic:"play",n:"Oyna"};
}
function head(){
  const t=myTeam(),o=ovr(),sl=starLv();
  const hp=sl>=5?100:(S.hype-STAR_T[sl-1])/(STAR_T[sl]-STAR_T[sl-1])*100;
  return`<header class="top">
    <div class="tid"><div class="ovr-mini"><b>${o}</b><small>Güç</small></div>
      <div><b class="pname">${S.name}${S.captain?` ${icon("crown","cap")}`:""}</b><div class="psub">${shortN(t.n)} <span class="stars">${starStr()}</span></div></div></div>
    <div class="tmon"><button class="ib" id="h_shop" aria-label="Dükkan">${icon("cart")}</button><div><b class="money cu" data-to="${Math.round(S.money)}">${fmt(S.money)}</b></div></div></header>
   <div class="hbar"><div class="hbox"><span>${STAR_N[sl-1]}</span><div class="bar"><div style="width:${hp}%"></div></div></div>
    <div class="hbox"><span>Enerji <b>${Math.round(S.energy)}</b></span><div class="bar e"><div style="width:${S.energy/S.maxE*100}%"></div></div></div></div>`;
}
function nextLabel(){
  const fx=myFixture();
  if(!fx)return"Sezon bitti – sezonu kapat";
  if(cupDue())return`Avrupa Kupası – ${CUP_ROUNDS[S.cup.r]}`;
  if(tcupDue())return`Türkiye Kupası – ${TCUP_ROUNDS[S.tcup.r]}`;
  const me=abbr(myTeam().n),op=abbr(LG().teams[fx.opp].n);
  return`${fx.home?me+" – "+op:op+" – "+me} <i>${fx.home?"İç saha":"Deplasman"}</i>`;
}
function ticker(){return`<div class="ticker" id="tk"><span class="tk-l">YIL ${S.season} • HF ${Math.min(S.week+1,LEAGUE_WEEKS)}</span><b>${nextLabel()}</b><span class="tk-go">${icon("play")}</span></div>`}
/* btns: [{ic,n,fn,cls,dot,dis,bk}] – geri (bk) düğmeleri üst şeride, diğerleri bağlam şeridine */
function screen(html,btns){
  const ti=tabOf(VIEW),dir=ti>TAB_LAST?"r":ti<TAB_LAST?"l":(VIEW!==VIEW_LAST?"u":"");
  const bks=btns.filter(b=>b.bk&&b.to&&b.to!=="ev"),acts=btns.filter(b=>!b.bk);
  const pi=playInfo(),cheapest=Math.min(...STATS.map(([k])=>ypCost(S.st[k])));
  const dots={yetenek:S.sp>=cheapest,hayat:!S.wk.post};
  app.innerHTML=head()+`${acts.length||bks.length?`<nav class="acts">${bks.map(b=>`<button class="ab back" data-bk="${b.to}">${icon("back")}${b.n}</button>`).join("")}${acts.map((b,i)=>`<button data-nv="${i}" class="ab ${b.cls||""}" ${b.dis?"disabled":""}>${b.ic} ${b.n}${b.dot?`<span class="dot"></span>`:""}</button>`).join("")}</nav>`:""}
   <div id="scr" class="${dir?"in-"+dir:""}">${tipCard()}${html}</div><div class="foot">`+(uiTheme()==="klasik"?ticker():"")+`<nav class="tabbar" style="--n:${TABS.length}"><i class="ind" style="--i:${TAB_LAST<0?2:TAB_LAST}"></i>${TABS.map(([k,n,ic],i)=>k==="oyna"?
     `<button class="tb play" data-tab="oyna" aria-label="${pi.n}"><span>${icon(pi.ic)}</span><b>${pi.n}</b></button>`:
     `<button class="tb ${i===ti?"on":""}" data-tab="${k}">${icon(ic)}<b>${n}</b>${dots[k]?`<span class="dot"></span>`:""}</button>`).join("")}</nav></div>`;
  $$("[data-nv]").forEach(el=>el.onclick=()=>acts[+el.dataset.nv].fn());
  $$("[data-bk]").forEach(el=>el.onclick=()=>go(el.dataset.bk));
  $$("[data-tab]").forEach(el=>el.onclick=()=>{const k=el.dataset.tab;if(k==="oyna"){playNext();return}if(k==="lig")SUBV.ligK=null;go(k)});
  if($("#tk"))$("#tk").onclick=()=>playNext();$("#h_shop").onclick=()=>go("dukkan");
  const ind=$(".tabbar .ind");if(ind&&typeof requestAnimationFrame!=="undefined"){requestAnimationFrame(()=>{try{ind.style.setProperty("--i",ti<0?2:ti);ind.classList.toggle("off",ti<0)}catch(e){}})}
  // sayı sayacı (bakiye)
  const mEl=$(".money.cu");if(mEl&&typeof matchMedia!=="undefined"){const to=+mEl.dataset.to,from=window._lastMoney==null?to:window._lastMoney;window._lastMoney=to;
    if(from!==to&&!reduceMotion()){const t0=performance.now();const f=now=>{const u=Math.min(1,(now-t0)/600);mEl.textContent=fmt(Math.round(from+(to-from)*(1-Math.pow(1-u,3))));if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}}
  TAB_LAST=ti<0?TAB_LAST:ti;VIEW_LAST=VIEW;
}
const BK=(v="ev",n="Ev",ic="🏠")=>({ic,n,fn:()=>go(v),bk:true,to:v});
function render(){
  if(!S)return;
  ({ev:vEv,lig:vLig,yetenek:vYetenek,siralama:vSiralama,hayat:vHayat,luks:vLuks,kumar:vMini,mini:vMini,oduller:vOduller,dukkan:vDukkan,aktivite:typeof vAktivite==="function"?vAktivite:vHayat}[VIEW]||vEv)();
}
/* test/tur kancaları */
const TOUR_SCREENS=["ev","ev_ist","ev_soz","ev_spon","lig","lig_fikstur","yetenek","siralama","hayat","aktivite","luks","mini","oduller","dukkan"];
function TOUR_GO(k){if(!S)return;if(k.startsWith("ev")){PAGE={ev:0,ev_ist:1,ev_soz:2,ev_spon:3}[k];VIEW="ev"}else if(k.startsWith("lig")){SUBV.lig=k==="lig"?"tablo":"fikstur";VIEW="lig"}else VIEW=k;render();scrollTo(0,0)}
function VIEWS_ALL(){const v=VIEW,p=PAGE;for(const k of TOUR_SCREENS)TOUR_GO(k);VIEW=v;PAGE=p;render()}
/* devre dışı seçenekleri destekleyen menü penceresi */
function menuModal(title,body,items){
  return new Promise(res=>{
    const o=modal(`<h2>${title}</h2>${body?`<div class="dim">${body}</div>`:""}<div class="mm">${items.map((it,i)=>`<button class="alt w" style="margin:5px 0" data-i="${i}" ${it.dis?"disabled":""}>${it.t}${it.sub?`<br><span class="dim">${it.sub}</span>`:""}</button>`).join("")}</div><button class="gy w" style="margin-top:6px" data-i="-1">Vazgeç</button>`);
    o.querySelectorAll("button").forEach(b=>b.onclick=()=>{o.remove();res(+b.dataset.i)});
  });
}
const HELP={
  ev:"<b>Durum</b>: yeteneğin, mutluluğun, yaşam tarzın, takımdaki yerin, ayakkabın ve enerji içeceklerin.<br><b>İstatistik</b>: sezon, kariyer ve milli takım sayıların.<br><b>Sözleşme</b>: maaş, primler, transfer değeri.<br><b>Sponsorlar</b>: her kategoride bir sponsor; ün ve yaşam tarzınla yenileri açılır.",
  lig:"Her ligde 8 takım, 14 hafta var. Maçlar 5 set üzerinden oynanır (3 seti alan kazanır). 3-0 ve 3-1 galibiyet 3 puan, 3-2 galibiyet 2 puan, 2-3 yenilgi 1 puan verir.<br><br>🟩 İlk 2 üst lige yükselir • 🟥 Son 2 düşer • 🟨 En üst ligde ilk 2 Avrupa Kupası'na gider.<br><br>Türkiye Kupası'nda tüm Türk ligleri karışık eşleşir.",
  yetenek:"Alıştırma yap ve maçlarda iyi oyna → <b>yetenek puanı (YP)</b> kazan. ▶ ile istediğin yeteneğe harca. Yetenek yükseldikçe bir puanın maliyeti artar. ⭐ = pozisyonun için en önemli yetenekler.",
  hayat:"İlişkiler her hafta biraz azalır. ▶ düğmesiyle o ilişkiye özel aktiviteleri yap (her biri haftada bir).<br><br><b>Lüks</b>: yaşam tarzı puanı → büyük sponsorlar. <b>Mini Oyunlar</b>: tavla ve beceri oyunları. <b>Ödüller</b>: başarımlar."
};
const help=k=>msg("❓ Yardım",HELP[k]);
/* FAZ 14: bağlamsal ipucu – her ekranın yardım metni o ekrana İLK girişte küçük bir kart olarak çıkar, bir kez görülür.
   "Anladım" kapatır; "İpuçlarını kapat" hepsini kapatır. Ayarlar → Rehber hepsini yeniden gösterir. */
function tipKey(){return VIEW==="ev"?"ev":VIEW}
function tipCard(){const k=tipKey();if(!HELP[k]||LS.get("vs_tips_off")==="1"||LS.get("vs_tip_"+k)==="1")return"";
  setTimeout(()=>{const b=$("#tip_ok"),x=$("#tip_off");if(b)b.onclick=()=>{LS.set("vs_tip_"+k,"1");snd("tick");$("#tipc")&&$("#tipc").remove()};if(x)x.onclick=()=>{LS.set("vs_tips_off","1");$("#tipc")&&$("#tipc").remove()}},0);
  return`<div class="card tipc" id="tipc" role="note"><b>💡 İpucu</b><div class="small">${HELP[k]}</div><div class="row"><button class="sm" id="tip_ok">Anladım</button><button class="gy sm" id="tip_off">İpuçlarını kapat</button></div></div>`}
const GUIDE_T={ev:"Ev ve kariyer",lig:"Lig ve kupalar",yetenek:"Yetenek ve alıştırma",hayat:"Hayat ve ilişkiler",dukkan:"Dükkan",siralama:"Sıralama",luks:"Lüks",aktivite:"Aktiviteler",oduller:"Başarılar"};
async function guideMenu(){for(;;){const ks=Object.keys(HELP).filter(k=>GUIDE_T[k]);
  const i=await menuModal("📖 Rehber","Tüm bilgilendirmeler burada.",ks.map(k=>({t:GUIDE_T[k]})).concat([{t:"🎮 Kontrol alıştırması",sub:"Smaç, servis, blok, manşet ve pas"},{t:"💡 İpuçlarını yeniden göster",sub:"Ekranlara ilk giriş ipuçları baştan gösterilir"}]));
  if(i<0)return;if(i<ks.length){await help(ks[i]);continue}if(i===ks.length){await controlsTutorial(true);continue}
  Object.keys(HELP).forEach(k=>LS.del("vs_tip_"+k));LS.del("vs_tips_off");toast("💡 İpuçları yeniden açıldı");return}}

/* =================== EV =================== */
function vEv(){
  const [pk]=PAGES[PAGE];
  const page={durum:pDurum,ist:pIst,soz:pSoz,spon:pSpon}[pk]();
  screen(`<div class="seg">${PAGES.map(([k,n],i)=>`<button data-pg="${i}" class="${i===PAGE?"on":""}">${n.replace(/^\S+\s/,"")}</button>`).join("")}</div>${page.html}`,[]);
  $$("[data-pg]").forEach(b=>b.onclick=()=>{PAGE=+b.dataset.pg;snd("tick");render()});
  page.wire&&page.wire();
}
function teamStatus(){
  const bc=benchChance();
  if(S.inj)return["r",`🩼 Sakat (${S.inj.w} hf)`];if(S.ban)return["r",`⚖️ Cezalı (${S.ban} hf)`];
  if(bc>.45)return["r",`⚠️ Yedek riski %${Math.round(bc*100)}`];if(bc>.15)return["y",`İlk 6 • risk %${Math.round(bc*100)}`];return["g","✅ İlk 6"];
}
function pDurum(){
  const o=ovr(),ls=lifestyle(),[tc,tt]=teamStatus(),sh=shoeItem(),staffN=Object.keys(S.staff).filter(k=>S.staff[k]).length;
  const formChips=S.form.slice(-5).map(x=>`<span class="chip" style="background:${chipColor(x)}">${x.toFixed(1)}</span>`).join("")||`<span class="dim">Henüz maç yok</span>`;
  const natBtn=myFixture()&&natMidDue()?`<button class="w pulse" id="nat" style="margin:6px 0">🇹🇷 MİLLİ TAKIM ÇAĞRISI ⭐</button>`:"";
  const fx=myFixture(),pi=playInfo(),opp=fx?LG().teams[fx.opp]:null,por=typeof a3portrait==="function"?a3portrait(260,320):null;
  const rk=o2=>sorted().findIndex(x=>x.i===o2)+1;
  const kl=uiTheme()==="klasik",cup=fx&&(cupDue()||tcupDue()),kdr=fx&&!cup?`${myTeam().n}|${opp.n}`:"",row=(id,ic,n,v,c="")=>`<button class="li" id="${id}">${icon(ic)}<span>${n}</span><b class="${c}">${v}</b></button>`;
  const moodT=S.mood>=70?"Çok iyi":S.mood>=45?"İyi":S.mood>=25?"Düşük":"Kötü",tcl={g:"green",y:"gold",r:"red"}[tc];
  const daily=dailyAvailable()?`<button class="li gift" id="daily">🎁<span>Günlük ödülün hazır</span><b>${S.daily.streak?`${S.daily.streak} gün seri`:"Al"}</b></button>`:"";
  const rest=`<div class="nrow"><button class="gy" id="rs" ${S.wk.rest?"disabled":""}>😴 Dinlen<br><span class="dim">${S.wk.rest?"bu hafta yapıldı":"+30 enerji"}</span></button>
     ${srvBtnHTML()}</div>`;
  const goals=`<div class="card"><h2>Hedefler</h2>${S.goals.map((g,i)=>{const p=goalProg(g);return`<div class="goal"><div class="row"><span>${g.n}</span><span class="dim">${g.done?"Tamam":p+"/"+g.t}</span></div>
      ${g.done?`<button class="go w sm" data-g="${i}">🎁 Ödülü al: ${fmt(g.rw)} + ${g.hy} hype</button>`:`<div class="bar thin"><div style="width:${p/g.t*100}%"></div></div>`}</div>`}).join("")}</div>`;
  const haber=S.news.length?`<div class="card"><h2>Haberler</h2>${S.news.slice(0,3).map(n=>`<div class="news">${n.t}</div>`).join("")}</div>`:"";
  const alt=`<div class="mini"><button id="snd">${icon("gear")}Ayarlar</button><button id="ex">💾Yedekle</button><button id="hlp">❓Yardım</button><button id="mn">🏠Menü</button></div>`;
  const drk=`<button class="gr" id="drk" ${canDrink()?"":"disabled"}>İç</button>`,shoeT=sh?`${S.shoe.c} maç kaldı`:"Yok";
  // Klasik: solda düğme, sağda değer; her şey satır satır. Modern: tek kart, büyük yazı, az satır.
  const html=kl?`${daily}${natBtn}
    <div class="nrow"><button class="nb" id="nm_go">${cup?"Kupa maçı":"Sıradaki maç"}</button><div class="nv"><span>${nextLabel()}</span></div></div>
    ${kdr?`<div class="nrow"><button class="nb" data-tn="${kdr}">Kadrolar</button><div class="nv"><span>İki takımın oyuncuları</span></div></div>`:""}
    <div class="nrow"><button class="nb" id="h_look">Görünüm</button><div class="nv"><span>${S.pos}, ${S.age} yaş</span></div></div>
    <div class="nrow"><button class="nb" id="tm">Takım durumu</button><div class="nv ${tc}"><span>${tt}</span></div></div>
    <div class="nrow"><div class="nv lbl">Form</div><div class="nv">${formChips}</div></div>
    <div class="nrow"><div class="nv lbl">Mutluluk</div><div class="nv"><div class="fill" style="width:${S.mood}%"></div><span>${moodT}</span></div></div>
    <div class="nrow"><div class="nv lbl">Yaşam tarzı</div><div class="nv"><div class="fill" style="width:${Math.min(100,ls)}%"></div><span>${ls}</span></div></div>
    <div class="nrow"><button class="nb" id="shoe">Ayakkabı</button><div class="nv ${sh?"":"r"}"><span>${shoeT}</span></div></div>
    <div class="nrow x3"><button class="nb" id="cans">Enerji içeceği</button><div class="nv">${S.cans} kutu</div>${drk}</div>
    ${rest}${goals}${haber}${alt}`
  :`<section class="hero"><div class="hero-por" id="h_look">${por?`<img src="${por}" alt="">`:typeof lookSVG==="function"?lookSVG(myLook()):`<div class="sil">${icon("ball")}</div>`}<span class="lk-edit">${icon("pen")}</span></div>
      <div class="hero-info"><div class="ovr-big"><b>${o}</b><small>Genel<br>güç</small></div><div class="hero-pos">${S.pos}, ${S.age} yaş</div>
       <div class="hero-form"><small>Son maçların</small><div>${formChips}</div></div></div></section>
    <button class="nextm" id="nm_go"><small>${fx?(cupDue()?"Avrupa Kupası":tcupDue()?"Türkiye Kupası":`Sıradaki maç, ${S.week+1}. hafta`):"Sezon sonu"}</small>
      ${fx&&!cup?`<span class="nm-t"><span class="nm-team me"><b>${shortN(myTeam().n)}</b><i>${myRank()}. sıra</i></span><span class="nm-vs">${fx.home?"İç saha":"Deplasman"}</span><span class="nm-team"><b>${shortN(opp.n)}</b><i>${rk(fx.opp)}. sıra</i></span></span>`:`<span class="nm-t one"><b>${cup?(cupDue()?CUP_ROUNDS[S.cup.r]:TCUP_ROUNDS[S.tcup.r]):nextLabel()}</b></span>`}</button>
    ${natBtn}${daily}
    <div class="list">${kdr?`<button class="li" data-tn="${kdr}">${icon("users")}<span>Kadrolar</span><b>İki takım</b></button>`:""}${row("tm","shield","Takım durumu",tt.replace(/^\S+\s(?=İlk|Yedek|Sakat|Cezalı)/,""),tcl)}${row("shoe","shoe","Ayakkabı",shoeT,sh?"":"red")}
     <div class="li"><button id="cans">${icon("bolt")}<span>Enerji içeceği</span><b>${S.cans} kutu</b></button>${drk}</div>
     <div class="li two">${icon("smile")}<span>Mutluluk <b>${Math.round(S.mood)}</b></span><span>Yaşam tarzı <b>${ls}</b></span></div></div>
    ${rest}${goals}${haber}${alt}`;
  return{html,wire(){
    if($("#daily"))$("#daily").onclick=async()=>{const r=claimDaily();await msg("🎁 Günlük Ödül",r,"Harika!",true);hub()};
    if($("#nat"))$("#nat").onclick=natMidMatch;
    $("#tm").onclick=()=>msg("🛡️ Takımdaki Yerin",`${myTeam().n} • ${leagueName()} • ${myRank()}. sıra<br><br>Yedek kalma ihtimalin: <b>%${Math.round(benchChance()*100)}</b><br><span class="dim">Antrenör ilişkisi, son maçlardaki form, enerji ve takıma göre yeteneğin belirler. Kaptanlık riski azaltır.</span>`);
    $("#cans").onclick=()=>{SUBV.dukkan="icecek";go("dukkan")};$("#shoe").onclick=()=>{SUBV.dukkan="ayk";go("dukkan")};
    $("#drk").onclick=()=>{drinkCan();save();render()};
    $("#rs").onclick=()=>{S.wk.rest=1;setE(30);S.mood+=2;snd("coin");floatText("+30 ⚡","#ffd84a");hub()};
    srvCycleWire();
    $$("[data-g]").forEach(b=>b.onclick=()=>{claimGoal(+b.dataset.g);floatText("🎁","#ffc933");hub()});
    $("#ex").onclick=exportSave;$("#mn").onclick=menu;$("#hlp").onclick=()=>help("ev");
    $("#snd").onclick=settingsMenu;
    $("#nm_go").onclick=playNext;$("#h_look")&&($("#h_look").onclick=async()=>{await lookEditor();render()});
  }};
}
/* ---------- Döngüsel hizmet düğmesi (Durum) ----------
   Köy Kahvaltısı ve diğer hizmetler aynı düğmede 3 sn arayla sırayla görünür;
   basıldığı anda görünen hizmet gerçekleştirilir (Dükkan → Hizmet ile aynı kurallar: haftada 1, ücretli). */
const SRV_CYCLE=[["kahv","Enerji full"],["hamam","+35 enerji, +4 mutluluk"],["buz","+30 enerji"],["yoga","+15 enerji, +6 mutluluk"]];
const SRV_FX={kahv:"⚡ FULL",hamam:"+35 ⚡",buz:"+30 ⚡",yoga:"+15 ⚡"};
let SRV_I=0,SRV_TM=null;
function srvState(id){const used=!!S.wk["t_"+id]||(id==="kahv"&&!!S.wk.kahv),p=price(id);return{used,p,off:used||S.money<p}}
function srvInner(){
  const [id,txt]=SRV_CYCLE[SRV_I%SRV_CYCLE.length],it=SHOP.find(x=>x.id===id),st=srvState(id);
  return`<span class="srv-n">${it.n}</span><span class="dim">${st.used?"✓ Bu hafta yapıldı":txt}</span><span class="srv-p">${st.used?"":`<b>${fmt(st.p)}</b>`}<span class="srv-dots">${SRV_CYCLE.map((_,i)=>`<i class="${i===SRV_I%SRV_CYCLE.length?"on":""}"></i>`).join("")}</span></span><i class="srv-t"></i>`;
}
function srvBtnHTML(){const id=SRV_CYCLE[SRV_I%SRV_CYCLE.length][0];return`<button class="alt srv-cyc" id="kv" data-id="${id}" ${srvState(id).off?"disabled":""}>${srvInner()}</button>`}
function srvCycleWire(){
  clearInterval(SRV_TM);const b=$("#kv");if(!b)return;let held=null;
  const show=()=>{const id=SRV_CYCLE[SRV_I%SRV_CYCLE.length][0];b.dataset.id=id;b.disabled=srvState(id).off;b.innerHTML=srvInner()};
  SRV_TM=setInterval(()=>{if(!b.isConnected||!S){clearInterval(SRV_TM);return}if(held)return;SRV_I=(SRV_I+1)%SRV_CYCLE.length;show()},3000);
  b.addEventListener("pointerdown",()=>{held=b.dataset.id});
  b.addEventListener("pointercancel",()=>{held=null});b.addEventListener("pointerleave",()=>{held=null});
  b.onclick=()=>{const id=held||b.dataset.id;held=null;if(!buyItem(id))return;if(id==="kahv")S.wk.kahv=1;floatText(SRV_FX[id]||"✓","#ffd84a");hub()};
}
function pIst(){
  const sc=S.sc,c=S.c,n=S.nc,rs=sc.ratings||[];
  const avg=(s,k)=>k?(s/k).toFixed(2):"-";
  const rows=[["Maç","matches"],["Galibiyet","wins"],["Ort. Puan",null,avg(rs.reduce((a,b)=>a+b,0),rs.length),avg(c.rsum,c.rn),avg(n.rsum,n.rn)],["Kritik Sayı","pts"],["Servis Ası","aces"],["Blok","blocks"],["Kurtarış","digs"],["Asist","assists"],["Set Canavarı","setStar"],["MVP","mvp"],
    ["En İyi Puan",null,rs.length?Math.max(...rs).toFixed(1):"-",c.best?c.best.toFixed(1):"-",n.best?n.best.toFixed(1):"-"]];
  const html=`<table class="lt"><tr><th style="text-align:left">İstatistik</th><th>Sezon</th><th>Kariyer</th><th>Milli</th></tr>
   ${rows.map(r=>`<tr><td style="text-align:left">${r[0]}</td>${r[1]?`<td>${sc[r[1]]||0}</td><td><b>${c[r[1]]||0}</b></td><td>${n[r[1]]||0}</td>`:`<td>${r[2]}</td><td><b>${r[3]}</b></td><td>${r[4]}</td>`}</tr>`).join("")}</table>
   <div class="card"><h2>🏆 Kupa Dolabı</h2>${S.trophies.length?S.trophies.map(t=>`<div>${t}</div>`).join(""):`<p class="dim">Henüz kupa yok. İlki yakında! 💪</p>`}</div>
   <div class="card"><h2>📜 Sezon Geçmişi</h2>${S.history.length?`<table><tr><th>Yıl</th><th>Takım</th><th>Lig</th><th>Sıra</th><th>Ort.</th><th>Güç</th></tr>${S.history.map(x=>`<tr><td>${x.s}</td><td>${x.t}</td><td>${x.l||"-"}</td><td>${x.r}</td><td>${x.a}</td><td>${x.o}</td></tr>`).join("")}</table>`:`<p class="dim">İlk sezonun devam ediyor.</p>`}</div>
   <div class="card dim small">Kariyer: ${c.titles} lig şampiyonluğu • ${c.tcups} Türkiye Kupası • ${c.cups} Avrupa Kupası • ${c.promos} yükselme • ${c.natCaps} milli maç • ${c.medals} madalya • en uzun seri ${c.streakBest} • ${c.injuries} sakatlık</div>`;
  return{html};
}
function pSoz(){
  const k=S.contract,spIn=spIncome(),stf=weeklyStaff();
  const html=`<div class="kv"><div>Kulüp</div><div>${myTeam().n}</div><div>Lig</div><div>${leagueName()}</div><div>Sayı Primi</div><div class="gold">${fmt(k.pb)}</div><div>As / Blok Primi</div><div class="gold">${fmt(k.ab)}</div>
    <div>Maaş (maç başı)</div><div class="gold">${fmt(k.sal)}</div><div>Sözleşme bitişi</div><div>Yıl ${k.end} sonu</div></div>
   <div class="nrow"><button class="nb" id="zam" ${S.raiseAsked?"disabled":""}>✍️ Sözleşme Yenile${S.raiseAsked?"<br><span class='dim'>bu sezon soruldu</span>":""}</button><div class="nv"><span>Transfer Değeri<br>${fmt(transferValue())}</span></div></div>
   <div class="nrow"><button class="nb" id="men">💼 Menajer</button><div class="nv ${S.staff.men?"g":""}">${S.staff.men?"✅ Kiralandı":"✖ Kiralanmadı"}</div></div>
   <div class="nrow"><button class="nb" id="antr">🧑‍🏫 Kişisel Antrenör</button><div class="nv ${S.staff.antr?"g":""}">${S.staff.antr?"✅ Kiralandı":"✖ Kiralanmadı"}</div></div>
   <p class="dim small">Sözleşme yenilemek için: antrenör ilişkisi 55+ ve yıldız seviyesi atlamış olmak ya da son 5 maç ortalaması 7.3+. Kulübün bütçe tavanını aşamazsın – daha fazlası için daha büyük kulüp!</p>
   <div class="card"><h2>💰 Haftalık Bütçe</h2><div class="row"><span>Maç başı maaş</span><b class="green">+${fmt(k.sal)}</b></div><div class="row"><span>Sponsor geliri</span><b class="green">+${fmt(spIn)}</b></div><div class="row"><span>Personel giderleri</span><b class="red">-${fmt(stf)}</b></div></div>`;
  return{html,wire(){$("#zam").onclick=askRaise;$("#men").onclick=$("#antr").onclick=()=>{SUBV.dukkan="destek";go("dukkan")}}};
}
function pSpon(){
  const base=spBase();
  const html=`<div class="kv">${SP_CATS.map(c=>{const s=S.spons[c.k],un=spCatUnlocked(c);
    return`<div>${c.n}</div><div>${s?`<span class="gold">${fmt(s.pay)}</span> <span class="dim">${s.n} • ${s.left} hf</span>`:un?`<span class="dim">Teklif bekleniyor…</span>`:`<span class="dim">🔒 ${"★".repeat(c.st)}${c.lp?` • Yaşam ${c.lp}`:""}</span>`}</div>`}).join("")}
    <div style="color:#7be04a">Maç Başına Toplam</div><div class="green">${fmt(base)}</div></div>
   <div class="nv" style="margin-top:8px">💼 Menajer + ${fmt(S.staff.men?base*.2:0)} &nbsp;&nbsp; ©️ Kaptan + ${fmt(S.captain?base*.1:0)}</div>
   <p class="dim small">Her kategoride bir sponsorun olabilir. Yeni kategoriler yıldız seviyen ve yaşam tarzı puanınla açılır. Ünün ya da yaşam tarzın düşerse sponsorlar ayrılabilir. Menajer teklif sıklığını ve geliri artırır.</p>`;
  return{html};
}
async function askRaise(){
  S.raiseAsked=true;const sl=starLv(),fa=formAvg(S,5);
  const ok=S.rel.hoca>=55&&(sl>S.lastStarTalk||(S.form.length>=3&&fa>=7.3));
  if(ok&&Math.random()<.85){const m=rnd(1.2,1.45)*(S.staff.men?1.08:1);const old=S.contract.sal,nw=Math.max(old,Math.min(Math.round(old*m/50)*50,salCap(myTeam())));
    if(nw===old){await msg("💼 Tavan",`Kulübün bütçesi senin için en fazla ${fmt(old)} ödeyebiliyor. Daha fazlası için daha büyük bir kulübe transfer olmalısın!`);save();render();return}
    S.lastStarTalk=sl;setContract(nw,Math.max(S.contract.end,S.season+1));
    snd("level");confetti();await msg("✅ Sözleşme Yenilendi!",`Yönetim yeni sözleşmeyi masaya koydu:<br><b>${fmt(old)} → <span class="gold">${fmt(nw)}</span></b> / maç<br><span class="dim">Sayı primi ${fmt(S.contract.pb)} • As/Blok primi ${fmt(S.contract.ab)}</span>`,"İmzala ✍️",true);news(`${S.name} sözleşmesini yeniledi: ${fmt(nw)}/maç`)}
  else{rel("hoca",-5);await msg("❌ Teklif Reddedildi",`"Şu an sözleşmeni iyileştiremeyiz."<br><span class="dim">${S.rel.hoca<55?"Antrenörle ilişkin yeterince iyi değil (55+ gerekli). ":""}${!(sl>S.lastStarTalk)&&!(fa>=7.3)?"Ya bir yıldız seviyesi atla ya da son 5 maçta 7.3+ ortalama yakala.":""}</span>`)}
  save();render();
}

/* =================== FAZ 12 – KADRO =================== */
/* takımın 12 kişilik kadrosu; kendi takımında senin yerin "Sen" olarak işaretlenir. İsimler "Ad S." biçiminde. */
function rosterList(name){
  const fem=S.gender==="Kadın",six=startingSix(name,fem).map(p=>p.n),list=squad(name,fem).map(p=>({...p,st:six.includes(p.n)}));
  if(name===myTeam().n){const mine=startingSix(name,fem)[momSlot()],i=list.findIndex(p=>p.n===mine.n&&p.num===mine.num),lk=myLook();
    const me={n:adS(S.name),pos:S.pos,num:lk.num,skin:lk.skin,hair:lk.hair,me:true,st:true,o:Math.round(ovr())};if(i>=0)list[i]=me;else list.unshift(me);
    list.forEach(p=>{if(!p.me&&p.num===lk.num)p.num=(p.num%20)+21})} // sahadakiyle aynı kural (arena3d makeTeam)
  return list.sort((a,b)=>(b.me?1:0)-(a.me?1:0)||(b.st?1:0)-(a.st?1:0)||ROSTER_ORDER.indexOf(a.pos)-ROSTER_ORDER.indexOf(b.pos)||a.num-b.num);
}
const ROSTER_ORDER=["Pasör","Pasör Çaprazı","Smaçör","Orta Oyuncu","Libero"];
function rosterHTML(name){
  const[c1,c2]=teamColors(name);
  return`<div class="ros"><div class="ros-h">${crestSVG(name,26)||`<i class="ros-c" style="background:${c1};box-shadow:inset 0 0 0 3px ${c2}"></i>`}<b>${teamShort(name)}</b>${RIVAL[myTeam().n]===name?` <span class="rv">🔥 Ezeli rakip</span>`:""}</div>
   <ul>${rosterList(name).map(p=>`<li class="${p.me?"me":""}"><span class="ros-n" style="background:${c1};color:${c2}">${p.num}</span><span class="ros-a">${p.me?p.n:`<button class="ros-pc" data-pc="${name}|${p.n}|${p.num}" aria-label="${p.n} oyuncu kartı">${p.n}</button>`}${p.me?` <em>Sen</em>`:""}</span>${p.o!=null?`<b class="ros-o" title="${p.st&&p.st!==true?"":""}Genel puan">${p.o}</b>`:""}<small>${p.pos}${p.age&&!p.me&&(!p.real||p.ageK)?` • ${p.age} yaş`:""}${p.st?` <b class="ros-st">İLK 6</b>`:""}</small><i class="ros-l" title="ten / saç"><i style="background:${SKIN_T[p.skin]}"></i><i style="background:${HAIR_C[p.hair]}"></i></i></li>`).join("")}</ul></div>`;
}
/* FAZ 14: oyuncu kartı – 8 özellik çubuğu, pozisyonun öne çıkan iki özelliği vurgulu */
function playerCard(team,n,num){
  const p=squad(team,S.gender==="Kadın").find(q=>q.n===n&&q.num===+num);if(!p)return;const top=PSTAT_TOP[p.pos]||[];
  const o=modal(`<h2>${p.n} <span class="dim">#${p.num}</span></h2><p class="dim">${p.pos} • ${teamShort(team)} • Genel <b class="gold">${p.o}</b>${p.starter?" • İlk 6":""}</p>
    <div class="pcard">${PSTAT_K.map(k=>`<div class="pc-r${top.includes(k)?" top":""}"><span>${PSTAT_N[k]}</span><div class="bar"><div style="width:${p.st[k]}%"></div></div><b>${p.st[k]}</b></div>`).join("")}</div>
    <p class="dim small">Vurgulu satırlar bu pozisyonda maçı en çok etkileyen özelliklerdir.</p><button class="gy w" id="pc_ok">Kapat</button>`,"rosm");
  o.querySelector("#pc_ok").onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};
}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest("[data-pc]");if(t&&S){e.stopPropagation();snd("tick");playerCard(...t.dataset.pc.split("|"))}},true);
function rosterModal(...names){
  const o=modal(`<h2>${icon("table")} Kadro</h2>${names.filter(Boolean).map(rosterHTML).join("")}<button class="gy w" id="ros_ok">Kapat</button>`,"rosm");
  o.querySelector("#ros_ok").onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};
}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest("[data-tn]");if(t&&S){snd("tick");rosterModal(...t.dataset.tn.split("|"))}});

/* =================== LİG =================== */
function vLig(){
  const sub=SUBV.lig;let html="";
  if(sub==="ist"){
    /* FAZ 14: lig istatistikleri – ölçüt: lig maçlarında sezon TOPLAMI; maç başı ortalama ayrı sütun */
    const rows=leagueStats(),hist=(S.statHist||[]).slice().reverse();
    html=`<div class="scrhead"><h2>🏅 ${leagueName()} İstatistikleri</h2><div class="dim">Sezon ${S.season} • yalnız lig maçları • sıralama: toplam</div></div>
     ${STAT_CAT.map(([c,t,u])=>{const L=statLeaders(rows,c);return`<div class="card"><h3>${t}</h3><table class="lt st"><tr><th>#</th><th>Oyuncu</th><th>Takım</th><th>${u}</th><th>maç başı</th></tr>
       ${L.map((r,i)=>`<tr class="${r.me?"me":""}"><td>${i+1}</td><td>${r.n}${r.me?" ⭐":""}</td><td>${teamShort(r.team)}</td><td><b>${r[c]}</b></td><td>${r.m?(r[c]/r.m).toFixed(1):"-"}</td></tr>`).join("")||`<tr><td colspan="5" class="dim">Henüz maç oynanmadı.</td></tr>`}</table></div>`}).join("")}
     ${hist.length?`<div class="card"><h3>Geçmiş sezonlar</h3>${hist.map(h=>`<div class="row"><span>S${h.s} • ${LEAGUES[h.lg]?LEAGUES[h.lg].ab:h.lg} • ${teamShort(h.team)}</span><span class="dim">${h.me.m} maç • ${h.me.pts} sayı • ${h.me.blocks} blok • ${h.me.aces} as${h.six.some(x=>x[3])?" • 🏐 Yılın Altısı":""}</span></div>`).join("")}</div>`:""}`;
  }else if(sub==="tablo"){
    const k=SUBV.ligK||S.lg,L=LEAGUES[k],rows=sorted(k),mine=k===S.lg;
    html=`<div class="lgsel"><div class="nv">${L.flag} ${leagueName(S,k)}</div><div class="ud"><button class="gy" id="lu">▲</button><button class="gy" id="ld">▼</button></div></div>
     <table class="lt"><tr><th>#</th><th>Takım</th><th>O</th><th>G</th><th>M</th><th>S+</th><th>S-</th><th>P</th></tr>
     ${rows.map((x,n)=>{const cls=[mine&&x.i===S.team?"me":"",L.up&&n<2?"up":"",L.down&&n>=6?"dn":"",L.tier===0&&n<2?"eu":""].join(" ");
       return`<tr class="${cls}"><td>${n+1}</td><td class="tn-k" data-tn="${x.t.n}">${crestSVG(x.t.n,16)} ${x.t.n}${mine&&RIVAL[myTeam().n]===x.t.n?" 🔥":""}</td><td>${x.r.w+x.r.l}</td><td>${x.r.w}</td><td>${x.r.l}</td><td>${x.r.sw}</td><td>${x.r.sl}</td><td><b>${x.r.p}</b></td></tr>`}).join("")}</table>
     <p class="dim small">Kadroyu görmek için takımın adına dokun. ${L.up?"🟩 İlk 2 üst lige yükselir. ":""}${L.down?"🟥 Son 2 alt lige düşer. ":""}${L.tier===0?"🟨 İlk 2 Avrupa Kupası'na katılır.":""}</p>
     ${mine?`<div class="card"><h3>🏆 Türkiye Kupası</h3><p class="dim">${!isTR(S.lg)?"Yurt dışında oynuyorsun.":S.tcup.out?`${TCUP_ROUNDS[S.tcup.r]} turunda elendiniz.`:S.tcup.r>=4?"🏆 ŞAMPİYON!":`Sıradaki tur: ${TCUP_ROUNDS[S.tcup.r]} (Hafta ${TCUP_WEEKS[S.tcup.r]+1})`}</p>
      <h3>🇪🇺 Avrupa Kupası</h3><p class="dim">${!S.cup.on?"Bu sezon katılmıyorsunuz. En üst ligi ilk 2'de bitir!":S.cup.out?`${CUP_ROUNDS[S.cup.r]} turunda elendiniz.`:S.cup.r>=4?"🏆 ŞAMPİYON!":`Sıradaki tur: ${CUP_ROUNDS[S.cup.r]} (Hafta ${CUP_WEEKS[S.cup.r]+1})`}</p>
      <h3>🇹🇷 Milli Takım</h3><p class="dim">Milli hoca ilişkisi: ${Math.round(S.rel.milli)} • ${S.rel.milli>=55&&ovr()>=62?"Sezon sonu turnuva kadrosuna çok yakınsın!":S.rel.milli>=40?"Milletler Ligi kadrosu için izleniyorsun.":"Daha iyi performans ve milli kamplarla dikkat çek."}<br>Sezon sonu turnuvası: <b>${NAT_TOURN[(S.season-1)%4]}</b></p></div>`:""}`;
  }else{
    const L=LG(),rows=[];
    S.sched.forEach((r,w)=>{for(const[a,b]of r){if(a===S.team||b===S.team){const home=a===S.team,opp=L.teams[home?b:a];
      const f=S.fx.find(x=>x.w===w&&!x.cup);rows.push({w,c:LEAGUES[S.lg].ab,o:opp.n,h:home,f})}}});
    S.fx.filter(x=>x.cup).forEach(f=>rows.push({w:f.w-.5,c:f.c+" "+(f.cup||""),o:f.o,h:f.h,f}));
    if(S.cup.on&&!S.cup.out&&S.cup.r<4)rows.push({w:CUP_WEEKS[S.cup.r]-.5,c:"AVR "+CUP_ROUNDS[S.cup.r],o:"Kura bekleniyor",h:null});
    if(isTR(S.lg)&&!S.tcup.out&&S.tcup.r<4)rows.push({w:TCUP_WEEKS[S.tcup.r]-.5,c:"KUPA "+TCUP_ROUNDS[S.tcup.r],o:"Kura bekleniyor",h:null});
    rows.sort((a,b)=>a.w-b.w);
    html=`<div class="scrhead"><h2>${myTeam().n}</h2></div><table class="lt"><tr><th>Hf</th><th>Turnuva</th><th>Rakip</th><th>Sonuç</th><th>-</th></tr>
     ${rows.map(x=>`<tr class="${Math.ceil(x.w)===S.week&&!x.f?"me":""}"><td>${Math.ceil(x.w)+1}</td><td class="small">${x.c}</td><td style="text-align:left">${x.o}</td>
       <td>${x.f?`<b style="color:${x.f.sm>x.f.so?"#7be04a":"#ff6b7a"}">${x.f.sm}-${x.f.so}</b>${x.f.r!=null?` <span class="chip" style="background:${chipColor(x.f.r)}">${x.f.r.toFixed(1)}</span>`:""}`:""}</td><td>${x.h==null?"":x.h?"İ":"D"}</td></tr>`).join("")}</table>`;
  }
  screen(html,[BK(),{ic:"📊",n:"Tablo",fn:()=>{SUBV.lig="tablo";render()},cls:sub==="tablo"?"on":""},{ic:"🚌",n:"Fikstür",fn:()=>{SUBV.lig="fikstur";render()},cls:sub==="fikstur"?"on":""},{ic:"🏅",n:"İstatistik",fn:()=>{SUBV.lig="ist";render()},cls:sub==="ist"?"on":""},{ic:"❓",n:"Yardım",fn:()=>help("lig")}]);
  if($("#lu")){const cyc=d=>{const i=LG_ORDER.indexOf(SUBV.ligK||S.lg);SUBV.ligK=LG_ORDER[(i+d+LG_ORDER.length)%LG_ORDER.length];snd("tick");render()};$("#lu").onclick=()=>cyc(-1);$("#ld").onclick=()=>cyc(1)}
}

/* =================== YETENEK =================== */
function trainCost(){return S.staff.antr?14:20}
function vYetenek(){
  const html=`<div class="nv g" style="margin:6px 0;font-size:16px">🎓 Yetenek Puanı: ${Math.floor(S.sp*10)/10}</div>
   ${STATS.map(([k,l])=>{const v=S.st[k],c=ypCost(v),key=POS[S.pos].w[k],sb=est(k)-Math.min(99,v);
     return`<div class="nrow sk"><div class="nv"><div class="fill ${key?"":"b"}" style="width:${v}%"></div><span>${key?"⭐ ":""}${l} ${Math.floor(v)}${sb?` <span class="dim">(${sb>0?"+":""}${Math.round(sb)} 👟)</span>`:""}</span></div>
      <button class="gr" data-u="${k}" ${S.sp<c||v>=99?"disabled":""}>▶<br><span class="dim">${c} YP</span></button></div>`}).join("")}
   <p class="dim small">💪 Genel güç ${ovr()} • ⭐ = pozisyonun (${S.pos}) için en önemli yetenekler. YP kazanmak için <b>Alıştırma</b> yap ya da maçlarda 6.5+ puan al.${S.staff.antr?" 🧑‍🏫 Kişisel antrenörün alıştırmalarda %25 fazla YP kazandırıyor.":""}</p>
   ${S.inj?`<div class="card warn">🩼 Sakatken alıştırma yapamazsın.</div>`:""}`;
  screen(html,[BK(),{ic:"🏋️",n:"Alıştırma",fn:drillMenu,dis:!!S.inj},{ic:"📋",n:"Sıralama",fn:()=>go("siralama")},{ic:"⚡",n:`İç (${S.cans})`,fn:()=>{drinkCan();save();render()},dis:!canDrink()}]);
  $$("[data-u]").forEach(b=>b.onclick=()=>upgrade(b.dataset.u));
}
function upgrade(k){
  const c=ypCost(S.st[k]);if(S.sp<c||S.st[k]>=99)return false;
  S.sp-=c;S.st[k]+=1;snd("coin");floatText(`+1 ${STATN[k]}`,"#7be04a");fixStats();checkAch();save();render();return true;
}
const DRILLS={servis:"🎯 Servis Vuruşu",smac:"💥 Smaç Vuruşu",pas:"⏱️ Pas Zamanlaması",blok:"⏱️ Blok Zamanlaması",defans:"⚡ Kurtarış Refleksi",kondisyon:"👊 Kondisyon Sprinti"};
async function drillMenu(){
  const cost=trainCost();
  const i=await menuModal("🏋️ Alıştırma",`Her alıştırma -${cost} enerji. Ne kadar iyi oynarsan o kadar çok yetenek puanı kazanırsın. Zorluk ilgili yeteneğine göre artar.`,
    STATS.map(([k])=>({t:DRILLS[k],sub:`${STATN[k]} ${Math.floor(S.st[k])} seviyesinde`,dis:S.energy<cost})));
  if(i>=0)await drill(STATS[i][0]);
}
async function drill(k){
  const cost=trainCost();if(S.energy<cost||S.inj)return;
  setE(-cost);const v=S.st[k],l=STATN[k];let qs=[];
  if(k==="servis"||k==="smac"){
    for(let n=1;n<=3;n++){const r=await shotGame(k,v,0,{training:true});qs.push({point:1,rally:.6,blocked:.3,out:0}[r.r])}
  }else if(k==="defans"){qs.push(await reflex(`${l} Alıştırması`,"Beliren toplara hızla dokun!",{stat:v,training:true,count:5}))}
  else if(k==="kondisyon"){qs.push(await mash(`${l} Alıştırması`,"5 saniyede hedef sayıya ulaş!",{stat:v}))}
  else{for(let n=1;n<=3;n++)qs.push(await timing(`${l} Alıştırması (${n}/3)`,"Çubuk yeşil bölgedeyken dokun! Sarı alan = mükemmel.",{stat:v,training:true}))}
  const per=q=>q>=.95?1.3:q>.85?1:q>.6?.65:q>.3?.3:0;
  const raw=qs.length===1?per(qs[0])*3:qs.reduce((a,q)=>a+per(q),0);
  const gain=Math.round(raw*1.7*(S.age>30?.7:S.age<21?1.15:1)*(S.staff.antr?1.25:1)*(.8+S.mood/250)*10)/10;
  S.sp+=gain;S.c.trains++;S.sc.train++;S.mood+=gain>3?2:gain<.6?-2:0;
  if(S.rel.hoca<70)rel("hoca",.6,1);
  fixStats();checkAch();checkGoals();save();
  if(gain>0)floatText(`+${gain} YP`,"#7be04a");
  await msg(gain>=4?"🔥 Süper Alıştırma!":gain>1?"💪 Alıştırma Bitti":"😓 Zor Gün",`Kazandığın yetenek puanı: <b class="green">+${gain} YP</b><br>Toplam: <b>${Math.floor(S.sp*10)/10} YP</b>`);
  hub();
}
function vSiralama(){
  const tot=Object.values(S.mt).reduce((x,t)=>x+t.n,0);
  const html=`<div class="scrhead"><h2>📋 Sıralamalar</h2><div class="dim">Maçlardaki kritik anlarda başarın • orta çizgi = %50</div></div>
   ${rankBars()}
   <div class="nv" style="margin-top:10px"><span>Oyuncu Türü: ${S.pos}<br><span class="dim">${POS[S.pos].desc}</span></span></div>
   <p class="dim small">${tot?"":"Henüz maç oynamadın, çubuklar ilk maçtan sonra dolacak. "}Pozisyonun hangi anlarla daha çok karşılaşacağını belirler. Kırmızı olan beceriye yetenek puanı harcamayı ya da Odak'ı artırmayı düşün.</p>`;
  screen(html,[BK("yetenek","Geri","⬅️"),{ic:"❓",n:"Yardım",fn:()=>help("yetenek")}]);
}

/* =================== HAYAT =================== */
function actCost(a){const sal=S.contract.sal;return a.c==="team"?Math.round(150+sal*.8):a.c==="trip"?Math.round(100+sal*.4):a.c==="date"?Math.round(80+sal*.3):a.c==="trip2"?Math.round(300+sal*1.4):a.c==="yoga"?Math.round(50+sal*.3):a.c}
const REL_ROWS=[["hoca","🧑‍🏫","Antrenör",""],["takim","🤝","Takım",""],["taraftar","📣","Taraftarlar","e"],["aile","👨‍👩‍👧","Aile","r"],["milli","🇹🇷","Milli Takım Hocası","r"],["partner","❤️","Partner","p"],["kendin","🧘","Kendin (Mutluluk)","e"]];
function vHayat(){
  const f=followers();
  const html=`${REL_ROWS.map(([k,ic,n,cl])=>{
     const v=k==="kendin"?S.mood:k==="partner"&&!S.partner?0:S.rel[k],d=k==="kendin"?0:(S.relLast[k]||0)+(S.relD[k]||0);
     const lab=k==="partner"?(S.partner?`${ic} ${S.partner.n}`:`${ic} Partner: yok`):`${ic} ${n}`;
     const any=ACTS.some(a=>a.g===k&&(!a.need||a.need(S)))||k==="taraftar";
     return`<div class="nrow sk"><div class="nv"><div class="fill ${cl}" style="width:${v}%"></div><span>${lab} ${k==="partner"&&!S.partner?"":Math.round(v)} ${d?`<span class="${d>=0?"green":"red"} small">${d>=0?"▲":"▼"}${Math.abs(Math.round(d))}</span>`:""}${v<25&&k!=="milli"&&!(k==="partner"&&!S.partner)?" <span class='red small'>⚠️</span>":""}</span></div>
       <button class="alt" data-r="${k}" ${any?"":"disabled"}>▶</button></div>`}).join("")}
   <div class="card"><div class="row"><div><div class="score" style="text-align:left;font-size:26px">${f.toLocaleString("tr-TR")}</div><div class="dim">takipçi • Yaşam tarzı ${lifestyle()}</div></div>
     <button id="po" ${S.wk.post||S.energy<5?"disabled":""}>📸 Paylaş<br><span class="dim">${S.wk.post?"bu hafta yapıldı":"-5 enerji"}</span></button></div></div>
   <p class="dim small">🧑‍🏫 Antrenör → ilk 6 ve sözleşme • 🤝 Takım → maçta sana gelen top • 📣 Taraftar → hype ve sponsorlar • 👨‍👩‍👧 Aile & ❤️ Partner → mutluluk • 🇹🇷 Milli hoca → milli takım</p>`;
  const sideOk=typeof SIDE_ACTS!=="undefined"&&SIDE_ACTS.some(a=>sideAvailable(a.id).ok);
  screen(html,[BK(),{ic:"🎯",n:"Aktiviteler",fn:()=>go("aktivite"),dot:sideOk} /* FAZ 13: sabit "on" sınıfı kaldırıldı – bu düğmeler sekme değil, sayfa açar; seçili görünmemeli */,{ic:"💎",n:"Lüks",fn:()=>go("luks")},{ic:"🎲",n:"Mini Oyunlar",fn:()=>go("mini")},{ic:"⭐",n:"Ödüller",fn:()=>go("oduller")}]);
  $$("[data-r]").forEach(b=>b.onclick=()=>relMenu(b.dataset.r));
  $("#po").onclick=()=>{doPost();render()};
}
async function relMenu(k){
  const acts=ACTS.filter(a=>a.g===k&&(!a.need||a.need(S)));
  const items=acts.map(a=>{const c=actCost(a),done=S.wk["a_"+a.id];return{t:a.n,sub:`${c?fmt(c)+" • ":""}${a.e?"-"+a.e+" enerji":"enerji yok"}${Object.keys(a.r).length?" • "+Object.entries(a.r).map(([kk,v])=>REL.find(r=>r[0]===kk)[1]+"+"+v).join(" "):""}${done?" • ✓ bu hafta yapıldı":""}`,dis:done||S.money<c||S.energy<a.e,a}});
  if(k==="taraftar")items.push({t:"📸 Sosyal Medyada Paylaş",sub:S.wk.post?"✓ bu hafta yapıldı":"-5 enerji • hype +1",dis:S.wk.post||S.energy<5,post:true});
  const row=REL_ROWS.find(r=>r[0]===k);
  const i=await menuModal(`${row[1]} ${k==="partner"&&S.partner?S.partner.n:row[2]}`,"Her aktivite haftada bir kez yapılabilir.",items);
  if(i<0)return;
  if(items[i].post){doPost();render();return}
  await doAct(items[i].a.id);render();
}
function doPost(){
  if(S.wk.post||S.energy<5)return;
  S.wk.post=1;setE(-5);const g=1*(S.items.telf?1.2:1);S.hype+=g;
  if(Math.random()<(S.staff.pr?.05:.12)){rel("taraftar",-4);toast("😬 Paylaşımın yanlış anlaşıldı, biraz tepki aldın.","bad")}else{rel("taraftar",1,1);toast(`📸 Paylaşım tuttu! +${g.toFixed(1)} hype`,"good")}
  fixStats();save();
}
async function doAct(id){
  const a=ACTS.find(x=>x.id===id),c=actCost(a);if(!a||S.wk["a_"+a.id]||S.money<c||S.energy<a.e)return;
  S.money-=c;setE(-a.e);S.wk["a_"+a.id]=1;Object.entries(a.r).forEach(([k,v])=>rel(k,v,1));
  const t=a.x(S);S.c.acts++;S.sc.acts++;fixStats();checkAch();checkGoals();save();snd("coin");
  await msg(a.n,`${t}${Object.keys(a.r).length?`<br><span class="dim">${Object.entries(a.r).map(([k,v])=>REL.find(r=>r[0]===k)[2]+" +"+v).join(" • ")}</span>`:""}`);
  await flushQueue();
}

/* ---------- Lüks ---------- */
/* FAZ 13 – LÜKS ÜRÜN GÖRSELLERİ: oyuna özgü çizim (çizgi piktogram, 48×48), aynı boyut ve stil; kategori rengi zemin.
   Görseli olmayan ürün için yedek: hediye kutusu ikonu. Satın alma, fiyat, envanter ve kayıt mantığına dokunmaz. */
const LUX_CAT={esya:"#6d4fd0",arac:"#c4501c",ev:"#1d7486"};
const LUX_ART={
  saat:'<rect x="16" y="14" width="16" height="20" rx="4"/><path d="M19 14V7h10v7M19 34v7h10v-7M21 25h3l2-3 2 5"/>',
  telf:'<rect x="15" y="6" width="18" height="36" rx="4"/><path d="M21 37h6M15 11h18"/>',
  kons:'<path d="M14 19h20a7 7 0 0 1 7 6l1 7a4 4 0 0 1-7 3l-4-5H17l-4 5a4 4 0 0 1-7-3l1-7a7 7 0 0 1 7-6z"/><path d="M16 23v6M13 26h6"/><circle cx="31" cy="24" r="1.4"/><circle cx="34.5" cy="27.5" r="1.4"/>',
  takim:'<path d="M14 10l10 6 10-6 7 7-4 25H11L7 17z"/><path d="M24 16v26M18 12l6 13 6-13"/><path d="M22 18h4l-1 5h-2z"/>',
  mob:'<path d="M12 22v-5a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v5"/><path d="M7 25a3 3 0 0 1 6 0v5h22v-5a3 3 0 0 1 6 0v11H7z"/><path d="M10 36v4M38 36v4"/>',
  saat2:'<circle cx="24" cy="24" r="10"/><path d="M19 15l2-8h6l2 8M19 33l2 8h6l2-8M24 24v-6M24 24l4 2"/>',
  sanat:'<rect x="7" y="10" width="34" height="28" rx="2"/><rect x="11" y="14" width="26" height="20"/><path d="M11 32l8-9 6 6 4-4 8 7"/><circle cx="31" cy="19" r="2"/>',
  bisik:'<circle cx="13" cy="32" r="7"/><circle cx="35" cy="32" r="7"/><path d="M13 32l7-12h10l5 12M20 20l6 12M30 20l-2-5h-4M18 16h4"/>',
  moto:'<circle cx="12" cy="33" r="6"/><circle cx="36" cy="33" r="6"/><path d="M12 33l8-10h9l7 10M14 23h6M29 23l3-7h4M21 20h8"/>',
  sehir:'<path d="M7 33v-7l5-8h17l7 8h5v7z"/><path d="M14 20l-3 6h23l-5-6z"/><circle cx="15" cy="33" r="3.5"/><circle cx="33" cy="33" r="3.5"/>',
  suv:'<path d="M6 34v-9l4-10h23l6 10h4v9z"/><path d="M12 13h20M12 17l-2 8h27l-4-8z"/><circle cx="14" cy="34" r="4"/><circle cx="34" cy="34" r="4"/>',
  araba:'<path d="M5 32v-5l9-6h14l9 5h6v6z"/><path d="M16 22l-3 5h19l-5-5M5 25h4"/><circle cx="13" cy="32" r="3.5"/><circle cx="35" cy="32" r="3.5"/>',
  yelken:'<path d="M8 33h32l-5 6H13zM24 33V7"/><path d="M25 9l11 21H25zM22 12l-9 18h9"/><path d="M5 43q3-2 6 0t6 0 6 0 6 0 6 0 6 0"/>',
  yat:'<path d="M5 30h38l-6 8H11z"/><path d="M13 30v-6h17l5 6M18 24v-5h9l3 5"/><path d="M17 27h3M23 27h3M5 43q3-2 6 0t6 0 6 0 6 0 6 0 6 0"/>',
  stud:'<path d="M11 40V18h26v22zM8 18h32M21 40v-8h6v8"/><rect x="14" y="22" width="5" height="5"/><rect x="29" y="22" width="5" height="5"/>',
  daire:'<path d="M14 42V7h20v35zM10 42h28M22 42v-6h4v6"/><path d="M19 13h3M26 13h3M19 20h3M26 20h3M19 27h3M26 27h3"/>',
  bahce:'<path d="M7 24L21 12l14 12M11 21v17h20V21M18 38v-8h6v8"/><circle cx="40" cy="27" r="5"/><path d="M40 32v6M4 38h40"/>',
  bogaz:'<path d="M4 30h40M10 31V12M38 31V12M10 14q14 18 28 0M17 22v8M24 24v6M31 22v8"/><path d="M5 38q3-2 6 0t6 0 6 0 6 0 6 0 6 0"/>',
  yazlik:'<path d="M8 36V22h16v14M24 36V26h12v10M12 26h4M28 30h4"/><circle cx="37" cy="13" r="4"/><path d="M4 41q3-2 6 0t6 0 6 0 6 0 6 0 6 0"/>'
};
function luxArt(it){const a=LUX_ART[it.id];
  return`<div class="lx-ic${a?"":" fb"}" style="--lx:${LUX_CAT[it.t]||"#4b5875"}" aria-hidden="true">${a?`<svg viewBox="0 0 48 48" width="34" height="34" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${a}</svg>`:icon("gift")}</div>`}
let JUST_BOUGHT=null; // FAZ 13: yeni alınan ürün satırı kısa bir parlama ile vurgulanır
function itemRow(it){
  const sl=starLv(),lock=it.st>sl,own=S.items[it.id];
  const p=it.k==="tuk"||it.k==="icecek"?price(it.id):it.wk?staffCost(it.id):it.p;
  let btn;
  if(lock)btn=`<button class="gy sm" disabled>🔒 ${"★".repeat(it.st)}</button>`;
  else if(it.wk)btn=S.staff[it.id]?`<button class="gy sm" data-f="${it.id}">Kov</button>`:`<button class="gr sm" data-h="${it.id}" ${S.money<p?"disabled":""}>İşe al<br><span class="dim">${fmt(p)}/hf</span></button>`;
  else if(it.k==="tuk"){const used=it.id!=="tamir"&&S.wk["t_"+it.id];btn=`<button class="sm" data-b="${it.id}" ${used||S.money<p||(it.id==="tamir"&&p<=0)?"disabled":""}>${used?"✓ Bu hafta":fmt(p)}</button>`}
  else if(it.k==="ayk"){const on=S.shoe&&S.shoe.id===it.id;btn=`<button class="sm ${on?"gy":""}" data-b="${it.id}" ${S.money<p?"disabled":""}>${on?`Yenile<br><span class="dim">${fmt(p)}</span>`:fmt(p)}</button>`}
  else if(it.k==="icecek")btn=`<button class="sm" data-b="${it.id}" ${S.money<p?"disabled":""}>${fmt(p)}</button>`;
  else if(own)btn=`<button class="gy sm" disabled>✓${it.k==="yasam"?" %"+Math.round(own.c*100):""}</button>`;
  else btn=`<button class="sm" data-b="${it.id}" ${S.money<p?"disabled":""}>${fmt(p)}</button>`;
  const desc=it.k==="yasam"?`Yaşam tarzı +${it.lp}${it.home?` • her hafta +${it.home} enerji`:""}${it.d?" • "+it.d:""}`:it.d||"";
  const lux=it.k==="yasam";
  const just=JUST_BOUGHT===it.id;
  return`<div class="lrow ${lock?"lock":""}${lux?" lx":""}${just?" just":""}" ${lock?`data-lk="${it.st}"`:""}>${lux?luxArt(it):""}<div><b>${lux?it.n.replace(/^\S+\s+/,""):it.n}</b><span class="dim">${desc}</span>${it.k==="yasam"&&own?`<div class="bar thin" style="margin-top:4px"><div style="width:${own.c*100}%"></div></div>`:""}${it.k==="ayk"&&S.shoe&&S.shoe.id===it.id?`<span class="dim green">Giyiyorsun • ${S.shoe.c} maç kaldı</span>`:""}</div>${btn}</div>`;
}
function wireItems(){
  $$("[data-h]").forEach(b=>b.onclick=()=>{hire(b.dataset.h);render()});
  $$("[data-f]").forEach(b=>b.onclick=()=>{fire(b.dataset.f);render()});
  $$("[data-b]").forEach(b=>b.onclick=()=>{if(buyItem(b.dataset.b))JUST_BOUGHT=b.dataset.b;render();JUST_BOUGHT=null});
  /* FAZ 13: kilitli satıra dokununca nedenini söyle (önceden tepki yoktu) */
  $$(".lrow.lock[data-lk]").forEach(r=>r.onclick=()=>{snd("bad");toast(`🔒 Bunun için ${"★".repeat(+r.dataset.lk)} yıldız seviyesi gerekli`,"bad")});
}
function vLuks(){
  const sub=SUBV.luks,tp=price("tamir");
  const html=`<div class="sub">${LUX_TABS.map(([k,n])=>`<button data-s="${k}" class="${sub===k?"on":""}">${n}</button>`).join("")}</div>
   ${SHOP.filter(x=>x.k==="yasam"&&x.t===sub).map(itemRow).join("")}
   <div class="nrow"><div class="nv">💎 Yaşam Tarzı: ${lifestyle()}</div><button class="alt" id="tm" ${tp<=0||S.money<tp?"disabled":""}>🔧 Bakım<br><span class="dim">${tp>0?fmt(tp):"gerek yok"}</span></button></div>
   <p class="dim small">Lüks eşyalar yaşam tarzı puanını artırır → büyük sponsorların kapısı açılır. Eşyalar zamanla eskir, bakım gerekir. Evlerden yalnız en iyisinin enerji bonusu geçerlidir.</p>`;
  screen(html,[BK("hayat","Geri","⬅️"),BK()]);
  $$("[data-s]").forEach(b=>b.onclick=()=>{SUBV.luks=b.dataset.s;render()});
  $("#tm").onclick=()=>{buyItem("tamir");render()};
  wireItems();
}
function hire(id){const p=staffCost(id);if(S.staff[id]||S.money<p)return false;S.staff[id]=true;S.money-=p;if(id==="diyet")S.maxE+=15;snd("coin");toast("✅ İşe alındı. Maaşı her hafta ödenecek.","good");save();return true}
function fire(id){if(!S.staff[id])return;delete S.staff[id];if(id==="diyet")S.maxE=Math.max(60,S.maxE-15);fixStats();save()}
function buyItem(id){
  const it=SHOP.find(x=>x.id===id);if(!it||it.st>starLv())return false;
  const p=it.k==="tuk"||it.k==="icecek"?price(id):it.p;if(S.money<p)return false;
  if(it.k==="tuk"){if(id==="tamir"&&p<=0)return false;if(id!=="tamir"&&S.wk["t_"+id])return false}
  if((it.k==="yasam"||it.k==="ekip")&&S.items[id])return false;
  S.money-=p;
  if(it.k==="tuk"){if(id==="kahv"){S.energy=S.maxE;S.wk.t_kahv=1;S.wk.kahv=1}if(id==="mas"){setE(25);S.mood+=3;S.wk.t_mas=1}if(id==="hamam"){setE(35);S.mood+=4}if(id==="buz")setE(30);if(id==="yoga"){setE(15);S.mood+=6}if(id!=="tamir")S.wk["t_"+id]=1;if(id==="tamir"){SHOP.forEach(x=>{if(S.items[x.id]&&x.k==="yasam")S.items[x.id].c=1})}}
  else if(it.k==="ayk"){S.shoe={id,c:it.dur};toast(`👟 ${it.n} giyildi!`,"good")}
  else if(it.k==="icecek"){S.cans+=it.cans;toast(`⚡ +${it.cans} kutu enerji içeceği`,"good")}
  else if(it.k==="yasam"){S.items[id]={c:1};toast(`${it.n} artık senin!`,"good");S.mood+=6;S.hype+=it.lp/10;confetti(80);news(`${S.name} yeni bir lüks satın aldı: ${it.n}`);if(id==="moto")rel("hoca",-3)}
  else{S.items[id]={c:1};it.f(S)}
  snd("coin");floatText("-"+fmt(p),"#ff6b7a");fixStats();checkAch();save();return true;
}

/* ---------- Kumar (yalnız oyun parası, kasa avantajlı) ---------- */
/* ---------- FAZ 14: MİNİ OYUNLAR (eski "Şans Oyunları") ----------
   Rulet/bahis kaldırıldı: para yatırma, bahis, oran, kasa, nakit ödül, ücretli şans kutusu YOK.
   Kategori yapısı: yeni mini oyun eklemek için MINI_GAMES'e bir satır eklemek yeterli.
   Tavla buraya taşındı; kuralları, rekorları (S.act.tavlaW/L, mars) ve başarımı aynen sürer. */
const MINI_GAMES=[
  {id:"tavla",cat:"Masa oyunları",ic:"backgammon",n:"Kahvehane Tavlası",d:"Mahalle kahvesinin emektar ustalarına karşı hızlı tavla. Haftalık aktivite hakkından sayılır.",
    rec:()=>{const R=actRec();return`${R.tavlaW||0} galibiyet • ${R.tavlaL||0} mağlubiyet${R.mars?` • ${R.mars} mars`:""}`},
    av:()=>sideAvailable("tavla"),run:()=>runSide("tavla")},
  {id:"refleks",cat:"Beceri",ic:"target",n:"Refleks Duvarı",d:"Sekiz topu olabildiğince hızlı yakala. Enerji harcamaz, ödülü yok: yalnız kendi rekorunu kırarsın.",
    rec:()=>{const r=(S.mini||{}).refleks;return r?`Rekor %${Math.round(r*100)}`:"Rekor yok"},
    av:()=>({ok:true}),run:async()=>{const q=await reflex(`${icon("target")} Refleks Duvarı`,"Sekiz topu kaçırmadan yakala!",{stat:S.st.defans,training:true,count:8});
      S.mini=S.mini||{};const old=S.mini.refleks||0,nr=q>old;if(nr)S.mini.refleks=q;save();
      await msg(`${icon("target")} Refleks Duvarı`,`Skor: <b>%${Math.round(q*100)}</b>${nr?` • <b class="gold">Yeni rekor!</b>`:` • Rekor: %${Math.round(old*100)}`}`,"Tamam",nr);render()}}
];
function vMini(){
  const cats=[...new Set(MINI_GAMES.map(g=>g.cat))];
  const html=`<div class="scrhead"><h2>${icon("dice")} Mini Oyunlar</h2><div class="dim">Beceri ve kurallı oyunlar. Bahis ya da şans oyunu yok.</div></div>
   ${cats.map(c=>`<h3 class="mg-cat">${c}</h3><div class="acts-grid">${MINI_GAMES.filter(g=>g.cat===c).map(g=>{const av=g.av();return`<div class="actc ${av.ok?"":"off"}">
     <div class="actc-ic">${icon(g.ic)}</div><div class="actc-b"><b>${g.n}</b><p>${g.d}</p><div class="actc-m"><span>${g.rec()}</span></div></div>
     <button class="${av.ok?"":"gy"} sm" data-mg="${g.id}" ${av.ok?"":"disabled"}>${av.ok?"Oyna":av.why}</button></div>`}).join("")}</div>`).join("")}`;
  screen(html,[BK("hayat","Hayat")]);
  $$("[data-mg]").forEach(b=>b.onclick=()=>MINI_GAMES.find(g=>g.id===b.dataset.mg).run());
}

/* ---------- Ödüller (başarımlar) ---------- */
function vOduller(){
  const got=ACH.filter(a=>S.achs[a.id]).length;
  const html=`<div class="scrhead"><h2>⭐ Başarılar</h2><div class="score" style="font-size:26px">%${(got/ACH.length*100).toFixed(1)}</div><div class="dim">${got}/${ACH.length}</div></div>
   ${ACH.map(a=>{const ok=S.achs[a.id];if(a.hid&&!ok)return`<div class="ach lock"><div class="ic">❓</div><div><b>Gizli başarım</b><div class="dim">???</div></div></div>`;
     return`<div class="ach ${ok?"":"lock"}"><div class="ic">${ok?a.ic:"☆"}</div><div style="flex:1"><b>${a.n}</b><div class="dim">${a.d}</div></div><div class="dim small">${ok?`Yıl ${ok}`:a.r?fmt(a.r):""}</div></div>`}).join("")}`;
  screen(html,[BK("hayat","Geri","⬅️"),BK()]);
}

/* =================== DÜKKAN =================== */
function vDukkan(){
  const sub=SUBV.dukkan;
  const cats=[["ayk","👟 Ayakkabı"],["icecek","⚡ İçecek"],["ekip","🏐 Ekipman"],["destek","🧑‍🏫 Personel"],["tuk","🛎️ Hizmet"]];
  const intro={ayk:`Ayakkabı maçlarda yeteneklerine bonus verir ve her maçta aşınır. ${S.shoe?`Şu an: <b>${shoeItem().n}</b> (${S.shoe.c} maç)`:`<b class="red">Ayakkabın yok: -3 Smaç/Blok/Defans ve daha yüksek sakatlık riski!</b>`}`,
    icecek:`Elinde <b>${S.cans}</b> kutu var. Her kutu +20 enerji; Durum ekranından, maç öncesinde ya da maçın ortasında içebilirsin (haftada en fazla 3).`,
    ekip:"Kalıcı yetenek artışı sağlayan ekipmanlar (bir kez alınır).",
    destek:`Personel her hafta maaş alır (yıldız seviyen arttıkça maaşları da artar). Haftalık toplam: <b class="gold">${fmt(weeklyStaff())}</b>`,
    tuk:"Haftalık hizmetler."}[sub];
  const html=`<div class="sub">${cats.map(([k,n])=>`<button data-s="${k}" class="${sub===k?"on":""}">${n}</button>`).join("")}</div>
   <p class="dim">${intro}</p>${SHOP.filter(x=>x.k===sub).map(itemRow).join("")}`;
  screen(html,[BK()]);
  $$("[data-s]").forEach(b=>b.onclick=()=>{SUBV.dukkan=b.dataset.s;render()});
  wireItems();
}

/* =================== ANDROID UYGULAMASI =================== */
/* Telefonun geri tuşu: true dönerse oyun işledi, false dönerse uygulama çıkışı sorar. */
function androidBack(){
  if(typeof ACT_RUN!=="undefined"&&ACT_RUN&&!ACT_RUN.aborted){actAskExit();return true} // FAZ 13: aktivitede geri = çıkış onayı
  const ov=[...document.querySelectorAll(".overlay")].pop();
  if(ov){ // açık pencere: "Tamam/Vazgeç/Kapat" varsa ona bas, zorunlu seçimse hiçbir şey yapma
    const bt=[...ov.querySelectorAll("button")];
    const b=ov.querySelector("#ok")||bt.find(x=>/Vazgeç|Kapat|Tamam/.test(x.textContent));
    if(b)b.click();
    return true;
  }
  if(!S||!document.querySelector(".tabbar")){ // menü ve maç akışı ekranları
    const bk=document.querySelector("#bk");if(bk){bk.click();return true}
    if(document.querySelector("#cv,table.mst,table.wkt,.scrhead"))return true; // maç/rapor sırasında yanlışlıkla çıkma
    return false;
  }
  if(VIEW!=="ev"){go(VIEW_PARENT[VIEW]||"ev");return true}
  if(PAGE!==0){PAGE=0;render();return true}
  return false;
}

/* =================== AYARLAR =================== */
async function settingsMenu(){
  for(;;){
    const on=use3D(),ok=webglOK();
    const i=await menuModal("⚙️ Ayarlar","",[
      {t:`3D grafik: <b>${on?"Açık":"Kapalı"}</b>`,sub:ok?(A3.slowOff?"Düşük FPS nedeniyle otomatik kapatılmıştı.":"Kritik anlarda kamera oyuncunun arkasında, rallilerde yayın kamerası. Kapalıyken 2D."):"Bu cihaz WebGL desteklemiyor – 2D kullanılır.",dis:!ok},
      {t:`Ses: <b>${LS.get("vs_mute")==="1"?"Kapalı":"Açık"}</b>`},
      {t:`Titreşim: <b>${LS.get("vs_vib")==="0"?"Kapalı":"Açık"}</b>`,sub:"Vuruş, blok ve sayı anlarında kısa titreşim"},
      {t:`Hareketleri azalt: <b>${LS.get("vs_rm")==="1"?"Açık":"Otomatik"}</b>`,sub:"Açık: süs animasyonları, konfeti, ışık şovu ve sayaç efektleri kapanır. Otomatik: telefonun ayarına uyar."},
      {t:`Kritik an temposu: <b>${MOM_PACE_N[momPace()]}</b>`,sub:"Blok, manşet ve pasta yavaş çekimin hızı"},
      {t:`Arayüz: <b>${UI_N[uiTheme()][0]}</b>`,sub:UI_N[uiTheme()][1]},
      {t:"Kontrolleri öğren",sub:"Smaç, servis, blok, manşet ve pas alıştırmaları"},
      {t:"3D salonu önizle",dis:!on},
      {t:`Zorluk: <b>${DIFF_N[diffLv()]}</b>`,sub:S?DIFF_D[diffLv()]+" Dokun: sıradaki seviye.":"Kariyer başlatınca seçilir.",dis:!S},
      {t:`🔊 Genel ses: <b>%${volOf("vs_vol")}</b>`,sub:"Dokun: %100 → %50 → %0"},
      {t:`📣 Tribün sesi: <b>%${volOf("vs_crowd")}</b>`,sub:"Seyirci uğultusu, alkış ve tepkiler"},
      {t:`🥁 Tezahürat: <b>%${volOf("vs_chant")}</b>`,sub:"Takımlara özgü ritim ve tezahüratlar (oyun içinde üretilir)"},
      {t:"📖 Rehber",sub:"Tüm yardım metinleri, kontrol alıştırması, ipuçlarını sıfırla"},
      {t:"📁 Kariyer yedeği al",sub:"Bütünlük kodlu bir dosya oluşturur; başka cihazda “Kayıt Yükle” ile açılır.",dis:!S},
      {t:"↩️ Önceki kaydı geri yükle",sub:LS.get("vs_save_prev")?"Son yüklenen yedeğin yerine geçtiği kariyere dön.":"Henüz saklanan önceki kayıt yok.",dis:!LS.get("vs_save_prev")}]);
    if(i<0)return render();
    if(i===0){set3D(!on);A3.slowOff=false}
    if(i===1)LS.set("vs_mute",LS.get("vs_mute")==="1"?"0":"1");
    if(i===2)LS.set("vs_vib",LS.get("vs_vib")==="0"?"1":"0");
    if(i===3){LS.set("vs_rm",LS.get("vs_rm")==="1"?"auto":"1");applyRM()}
    if(i===4)LS.set("vs_tempo",String((momPace()+1)%3));
    if(i===5){LS.set("vs_ui",uiTheme()==="klasik"?"modern":"klasik");applyUi();render()}
    if(i===6){await controlsTutorial(true);return render()}
    if(i===7){await a3demo();return}
    if(i===8&&S){S.diff=(diffLv()+1)%3;save();toast(`Zorluk: <b>${DIFF_N[S.diff]}</b>`)}
    const vk={9:"vs_vol",10:"vs_crowd",11:"vs_chant"}[i];if(vk){LS.set(vk,String(VOL_STEPS[(VOL_STEPS.indexOf(volOf(vk))+1)%3]));applyVol();snd("tick");if(vk==="vs_chant")chant(S?myTeam().n:"Voleybol","set")}
    if(i===12){await guideMenu();continue}
    if(i===13){exportSave();return render()}
    if(i===14){await restorePrev();return}
  }
}
