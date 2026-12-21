/* =====================================================================
   FAZ 7 – YAN AKTİVİTELER (Hayat → Aktiviteler)
   Her aktivite haftada bir kez; haftada en çok 2 yan aktivite.
   Mini oyunların hepsi actGame(kind,o) üzerinden çağrılır ve 0..1 kalite döndürür
   (test botu actGame'i taklit eder). Ayrıntılar ACT_LAST'ta.
   ===================================================================== */
const SIDE_ACTS=[
 {id:"plaj",ic:"sun",n:"Plaj Voleybolu 2v2",d:"Kumda 5 sayılık düello: servis, manşet, blok ve smaç sende. Kazan, ödülü al.",e:15,phys:true},
 {id:"tavla",ic:"backgammon",n:"Kahvehane Tavlası",d:"Mahalle kahvesinin emektar ustalarına karşı hızlı tavla.",e:5},
 {id:"servis",ic:"target",n:"Servis Meydan Okuması",d:"5 servis: as 3 puan, sahaya düşen 1 puan. Rekorunu kır.",e:10,phys:true},
 {id:"pist",ic:"car",n:"Pist Günü",d:"Arabanla piste çık: doğru anda vites at, doğru anda fren yap.",e:8},
 {id:"basin",ic:"mic",n:"Basın Toplantısı",d:"Gazetecilerin sorularını yanıtla. Üslubun ilişkilerini etkiler.",e:4},
 {id:"reklam",ic:"camera",n:"Reklam Çekimi",d:"Sponsorun için set günü: ışık doğru anda yanarken poz ver.",e:10},
 {id:"kamp",ic:"child",n:"Çocuk Voleybol Kampı",d:"Mahalle çocuklarına bir gün antrenman ver. Gönülleri fethet.",e:15,phys:true}
];
const CARS=[["araba","Spor Araba",96],["suv","Lüks SUV",104],["sehir","Şehir Arabası",110]];
let ACT_LAST={};
function myCar(){return CARS.find(c=>S.items[c[0]])||null}
function sideAvailable(id){
  const a=SIDE_ACTS.find(x=>x.id===id);if(!a)return{ok:false,why:"?"};
  if(S.wk["s_"+id])return{ok:false,why:"Bu hafta yapıldı"};
  if((S.wk.sideN||0)>=2)return{ok:false,why:"Bu hafta 2 aktivite yaptın"};
  if(a.phys&&S.inj)return{ok:false,why:"Sakatlıkta yapılamaz"};
  if(id==="pist"&&!myCar())return{ok:false,why:"Araba gerekli (Lüks)"};
  if(id==="reklam"&&!Object.keys(S.spons).length)return{ok:false,why:"Sponsor gerekli"};
  if(id==="basin"&&starLv()<2&&S.c.matches<6)return{ok:false,why:"Basın henüz ilgilenmiyor"};
  if(S.energy<a.e)return{ok:false,why:"Enerji yetersiz"};
  return{ok:true};
}
function actRec(){S.act=S.act||{};return S.act}
/* ---------- FAZ 13: AKTİVİTEDEN ÇIKIŞ ----------
   Her aktivite bir "koşu" (ACT_RUN) içinde oynanır. Çık → onay penceresi → Çıkış Yap:
   bu koşuda başlayan 3D sayaçları, döngüler, gecikmeler ve açılan pencereler durdurulur; oyun yarıda kalır,
   ödül verilmez, tamamlanmış sayılmaz (enerji ve haftalık hak iade edilir). Android geri tuşu da aynı onayı açar. */
let ACT_RUN=null;
function aWait(p){const run=ACT_RUN;return p.then(v=>run&&run.aborted?new Promise(()=>{}):v)}
function aSleep(ms){const run=ACT_RUN;return new Promise(r=>setTimeout(()=>{if(!run||!run.aborted)r()},ms))} // çıkıldıysa hiç dönmez
function actConfirm(){return new Promise(r=>{
  const o=document.createElement("div");o.className="act-cf";o.setAttribute("role","alertdialog");o.setAttribute("aria-modal","true");
  o.innerHTML=`<div class="act-cf-b"><b>Aktiviteden çıkmak istiyor musun?</b><p>Yarıda bırakılan aktivite tamamlanmış sayılmaz ve ödül verilmez.</p><div class="act-cf-r"><button class="gy" data-c="0">Devam Et</button><button class="bad" data-c="1">Çıkış Yap</button></div></div>`;
  document.body.appendChild(o);o.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{o.remove();snd("tick");r(b.dataset.c==="1")});try{o.querySelector("[data-c='0']").focus()}catch(e){}})}
async function actAskExit(){const run=ACT_RUN;if(!run||run.aborted)return;
  if(run.asking){const c=document.querySelector(".act-cf [data-c='0']");c&&c.click();return} // geri tuşu ikinci kez: devam
  run.asking=true;const ts=typeof A3!=="undefined"?A3.timeScale:1;if(typeof A3!=="undefined")A3.timeScale=0; // 3D sahneyi dondur
  const yes=await actConfirm();run.asking=false;if(typeof A3!=="undefined"&&!yes)A3.timeScale=ts||1;
  if(yes)actAbort()}
function actAbort(){const run=ACT_RUN;if(!run||run.aborted)return;run.aborted=true;
  if(typeof A3!=="undefined"&&A3.tickers)A3.tickers.forEach(f=>{if(!run.keep.has(f))A3.tickers.delete(f)}); // bu aktivitede başlayan animasyon/sayaçlar
  try{if(document.querySelector(".stage3d.mom"))shotCleanup3D()}catch(e){}
  try{momClear()}catch(e){}
  if(typeof A3!=="undefined")A3.timeScale=1;
  [...document.body.children].forEach(e=>{if(!run.nodes.has(e)&&!e.classList.contains("toastbox"))e.remove()}); // aktivite kabı, HUD, mini oyun pencereleri
  run.done(run)}
async function actGame(kind,o){
  return({plaj:plajGame,tavla:tavlaGame,servis:servisGame,pist:pistGame,reklam:reklamGame,kamp:kampGame}[kind])(o||{});
}
async function runSide(id){
  const a=SIDE_ACTS.find(x=>x.id===id),av=sideAvailable(id);
  if(!av.ok){toast(av.why,"bad");return}
  const R=actRec(),snap={wk:S.wk["s_"+id],sideN:S.wk.sideN,energy:S.energy,acts:S.c.acts,sacts:S.sc.acts,n:R.n};
  S.wk["s_"+id]=1;S.wk.sideN=(S.wk.sideN||0)+1;setE(-a.e);S.c.acts++;S.sc.acts=(S.sc.acts||0)+1;
  R.n=(R.n||0)+1;ACT_LAST={};
  if(id==="basin"){await pressConference({side:true});save();render();return}
  let abort;const run=ACT_RUN={id,aborted:false,keep:new Set(typeof A3!=="undefined"&&A3.tickers?A3.tickers:[]),nodes:new Set(document.body.children),done:r=>abort(r)};
  const xb=document.createElement("button");xb.className="act-x";xb.type="button";xb.setAttribute("aria-label","Aktiviteden çık");xb.innerHTML="✕ Çık";xb.onclick=e=>{e.stopPropagation();actAskExit()};
  document.body.appendChild(xb);
  const out=await Promise.race([actGame(id),new Promise(r=>abort=r)]);
  xb.remove();ACT_RUN=null;
  if(run.aborted){ // yarıda bırakıldı: ödül yok, kayıt/rekor yok, sayaçlar ve enerji eski haline
    if(snap.wk===undefined)delete S.wk["s_"+id];else S.wk["s_"+id]=snap.wk;
    S.wk.sideN=snap.sideN||0;S.energy=snap.energy;S.c.acts=snap.acts;S.sc.acts=snap.sacts||0;R.n=snap.n||0;ACT_LAST={};
    save();render();await msg(`${icon(a.ic)} Aktiviteden Çıkıldı`,"Aktivite yarıda bırakıldı: <b>ödül verilmedi</b> ve tamamlanmış sayılmadı.<br><span class=\"dim\">Enerjin ve haftalık aktivite hakkın geri verildi.</span>","Tamam");return}
  const q=clamp(+out||0,0,1),L=ACT_LAST;
  let t="",x="",gold=false;
  if(id==="plaj"){
    const win=L.win!=null?L.win:q>=.5;
    if(win){const pr=Math.round((250+starLv()*220)*(1+(R.plajW||0)*.05)/10)*10;S.money+=pr;S.hype+=2;S.mood+=6;R.plajW=(R.plajW||0)+1;
      t="Plaj Turnuvası Kazanıldı!";x=`Kumda ${L.us??5}-${L.op??3} kazandınız. Ödül: <b class="gold">${fmt(pr)}</b><br>Hype +2 • Mutluluk +6`;gold=true;news(`${S.name} plaj voleybolu turnuvasını kazandı.`)}
    else{S.mood+=3;S.hype+=.5;R.plajL=(R.plajL||0)+1;t="Plajda Güzel Gün";x=`${L.us??3}-${L.op??5} kaybettiniz ama güneş, kum ve taraftarlarla eğlenceli bir gündü.<br>Mutluluk +3`}
  }else if(id==="tavla"){
    const win=L.win!=null?L.win:q>=.5;
    if(win){R.tavlaW=(R.tavlaW||0)+1;if(L.mars)R.mars=(R.mars||0)+1;S.mood+=6;rel("taraftar",2,1);t="Tavlada Galip!";x=`${L.opp||"Usta"} ${L.mars?"<b>mars</b> oldu":"yenildi"}. Kahvede adın konuşuluyor.<br>Mutluluk +6 • Taraftar +2${R.tavlaW%5===0?`<br><b class="gold">${R.tavlaW}. galibiyet!</b>`:""}`;gold=R.tavlaW>=10}
    else{R.tavlaL=(R.tavlaL||0)+1;S.mood+=2;t="Tavlada Yenildin";x=`${L.opp||"Usta"} bu sefer üstündü. Çaylar senden!<br>Mutluluk +2`}
  }else if(id==="servis"){
    const sc=L.score!=null?L.score:Math.round(q*15),rec=R.servRec||0,nr=sc>rec;
    if(nr)R.servRec=sc;S.hype+=nr?1.5:.3;const bn=nr?Math.round(sc*40*starLv()/10)*10:0;S.money+=bn;
    t=nr?"Yeni Servis Rekoru!":"Servis Meydan Okuması";x=`Skor: <b>${sc}</b> / 15 ${L.aces!=null?`(${L.aces} as)`:""} • Rekor: ${Math.max(sc,rec)}${nr&&bn?`<br>Video viral oldu: sponsor bonusu <b class="gold">${fmt(bn)}</b>`:""}`;gold=nr;
    if(nr&&sc>=10)news(`${S.name} servis meydan okumasında ${sc} puanla rekor kırdı.`);
  }else if(id==="pist"){
    const car=myCar(),lap=L.lap!=null?L.lap:car[2]+(1-q)*14,best=R.pistBest||0,nr=!best||lap<best;if(nr)R.pistBest=+lap.toFixed(2);
    S.mood+=7;if(nr)S.hype+=1;let dmg="";
    if(L.crash||(L.lap==null&&q<.12)){const c=Math.round(SHOP.find(i=>i.id===car[0]).p*.015/10)*10;S.money-=c;dmg=`<br><span class="red">Bariyere sürttün: tamir ${fmt(c)}</span>`}
    t=nr?"Pistte Yeni Rekor!":"Pist Günü";x=`${car[1]} ile tur süresi: <b>${lapStr(lap)}</b>${best?` • En iyi: ${lapStr(Math.min(lap,best))}`:""}<br>Mutluluk +7${nr?" • Hype +1":""}${dmg}`;gold=nr;
  }else if(id==="reklam"){
    const sp=Object.values(S.spons)[0],pay=Math.round(sp.pay*(.6+q*1.2)/10)*10;S.money+=pay;S.hype+=.5+q*1.5;
    t="Reklam Çekimi Bitti";x=`${sp.n} çekiminden ${q>=.75?"çok memnun kaldı":q>=.45?"memnun":"pek memnun kalmadı"}.<br>Ücret: <b class="gold">${fmt(pay)}</b> • Hype +${(.5+q*1.5).toFixed(1)}`;gold=q>=.75;
    if(q>=.75)news(`${S.name}'in ${sp.n} reklamı sosyal medyada ilgi gördü.`);
  }else if(id==="kamp"){
    rel("taraftar",3+q*5,1);rel("aile",2,1);S.mood+=4+q*4;S.hype+=.5+q;R.kamp=(R.kamp||0)+1;
    t="Çocuk Kampı";x=`${Math.round(18+q*20)} çocuk ${q>=.7?"çok eğlendi ve seni bir daha istiyor":"keyifli bir gün geçirdi"}.<br>Taraftar +${Math.round(3+q*5)} • Mutluluk +${Math.round(4+q*4)}`;
    news(`${S.name} mahalle çocukları için voleybol kampı düzenledi.`);
  }
  fixStats();checkAch();save();
  if(t)await msg(`${icon(a.ic)} ${t}`,x,"Tamam",gold);
  render();
}
function lapStr(s){const m=Math.floor(s/60),r=s-m*60;return`${m}:${r.toFixed(2).padStart(5,"0")}`}

/* ---------- Aktiviteler ekranı ---------- */
function vAktivite(){
  const R=actRec(),n=S.wk.sideN||0;
  const recs={plaj:`${R.plajW||0} galibiyet`,tavla:`${R.tavlaW||0}G • ${R.tavlaL||0}M`,servis:`Rekor ${R.servRec||0}`,pist:R.pistBest?`En iyi ${lapStr(R.pistBest)}`:"Rekor yok",reklam:`${Object.keys(S.spons).length} sponsor`,kamp:`${R.kamp||0} kamp`,basin:`Yıldız ${starLv()}`};
  const html=`<div class="scrhead"><h2>${icon("flag")} Aktiviteler</h2><div class="dim small">Haftada en çok 2 yan aktivite • Bu hafta: ${n}/2</div></div>
   <div class="acts-grid">${SIDE_ACTS.filter(a=>a.id!=="tavla").map(a=>{ /* FAZ 14: tavla Mini Oyunlar'da */const av=sideAvailable(a.id);return`<div class="actc ${av.ok?"":"off"}">
     <div class="actc-ic">${icon(a.ic)}</div><div class="actc-b"><b>${a.n}</b><p>${a.d}</p><div class="actc-m"><span>${icon("bolt")} ${a.e}</span><span>${recs[a.id]}</span></div></div>
     <button class="${av.ok?"":"gy"} sm" data-sa="${a.id}" ${av.ok?"":"disabled"}>${av.ok?"Başla":av.why}</button></div>`}).join("")}</div>`;
  screen(html,[BK("hayat","Hayat")]);
  $$("[data-sa]").forEach(b=>b.onclick=()=>runSide(b.dataset.sa));
}

/* ---------- ortak tam ekran mini oyun kabı ---------- */
function actStage(title,sub){
  const o=document.createElement("div");o.className="actst";
  o.innerHTML=`<div class="act-h"><small>${sub||"AKTİVİTE"}</small><b>${title}</b></div><div class="act-body"></div>`;
  document.body.appendChild(o);return o;
}
function actHud(html){let h=document.querySelector(".act-hud");if(!html){h&&h.remove();return}
  if(!h){h=document.createElement("div");h.className="act-hud";document.body.appendChild(h)}h.innerHTML=html}

/* ---------- 1) Plaj voleybolu 2v2 (3D an motoru, plaj teması) ---------- */
async function plajGame(){
  const R=actRec(),lvl=(R.plajW||0)+starLv(),diff=clamp(-12+lvl*4,-12,24);
  const opp=pick(["Dalga Boyu","Martı Kardeşler","Kumsal Gençlik","Fener Koyu"]),me="Kum Kartalları",T=5;
  let us=0,op=0,serveUs=Math.random()<.5;
  await msg(`${icon("sun")} Plaj Voleybolu`,`<b>${me}</b> (sen + partnerin) vs <b>${opp}</b><br>5 sayıya kadar. Servisi kazanan taraf atar. Rakip servis atınca önce <b>manşet</b>, rakip hücum edince <b>blok</b> ya da <b>manşet</b>, top bizdeyse <b>smaç</b> sende.`,"Kuma Çık");
  const hud=()=>actHud(`<span class="ah-t">${abbr(me)}</span><b>${us}</b><i>–</i><b>${op}</b><span class="ah-t">${abbr(opp)}</span><small>${T} SAYIYA</small>`);
  while(us<T&&op<T){
    hud();
    /* FAZ 14: plajda dört temel hareket. Ralli zinciri: servis/smaç karşılanırsa rakip hücum eder (blok %40 ya da manşet);
       blok/manşet "ralli" biterse top bizde → smaç (manşet kalitesi smaçı etkiler). En çok 4 dokunuş, sonra ralli otomatik biter. */
    let k=serveUs?"servis":"defans",win=null,n=0,pq=null;const clutch=us===T-1||op===T-1;
    for(;;){
      n++;const shot=k==="servis"||k==="smac",stat=S.st[k]+(k==="smac"&&S.pos==="Pasör"?6:0);
      const o={stat,diff,beach:true,theme:"plaj",me,opp,clutch,dbl:false,pass:k==="smac"?pq:null};
      const Rr=await aWait(shot?playShot(k,o):playMoment3(k,o));
      if(Rr.r==="point"){win=true;break}
      if(Rr.r!=="rally"){win=false;break}
      if(n>=4){win=Math.random()<clamp(.45+(S.st.defans+S.st.pas-100)/300-diff*.006,.25,.7);toast(win?"Uzun ralli… sayı sizin!":"Uzun ralli… rakip kazandı",win?"good":"bad");break}
      pq=shot?null:clamp((Rr.q??.5)*.9+rnd(-.1,.1),0,1);
      k=shot?(Math.random()<.4?"blok":"defans"):"smac";
      toast(k==="smac"?`↻ Top sizde: smaç! ${pq!=null?`(manşet ${passGrade(pq)})`:""}`:k==="blok"?"↻ Rakip hücumda: blok!":"↻ Rakip hücumda: manşet!");
    }
    if(win){us++;serveUs=true}else{op++;serveUs=false}
  }
  hud();await aSleep(500);actHud(null);
  ACT_LAST={win:us>op,us,op};
  return us/(us+op);
}

/* ---------- 2) Servis meydan okuması ---------- */
async function servisGame(){
  let sc=0,aces=0;
  for(let i=0;i<5;i++){
    actHud(`<span class="ah-t">Servis</span><b>${i+1}/5</b><i></i><b>${sc}</b><span class="ah-t">Puan</span><small>Rekor ${actRec().servRec||0}</small>`);
    const R=await aWait(playShot("servis",{stat:S.st.servis,diff:6+i*2,opp:"Meydan Okuma",theme:"normal"}));
    if(R.r==="point"){sc+=3;aces++}else if(R.r==="rally")sc+=1;
    toast(R.r==="point"?"AS! +3":R.r==="rally"?"Sahada +1":"Kaçtı +0",R.r==="point"?"good":R.r==="rally"?"":"bad");
  }
  actHud(null);ACT_LAST={score:sc,aces};return sc/15;
}

/* ---------- 3) Kahvehane tavlası (hızlı tavla: 4'er pul) ---------- */
const TAVLA_OPP=[["Kahveci Rıza Usta",.35],["Emekli Öğretmen Hikmet",.55],["Balıkçı Nuri",.7],["Muhtar Cemil Bey",.85]];
function tavlaInit(){
  // pts[i] (1..24): +n bizim n pul, -n rakibin n pulu. Biz 24→1 ve dışarı; rakip 1→24 ve dışarı.
  const p=Array(25).fill(0);p[24]=2;p[13]=2;p[1]=-2;p[12]=-2;
  return{p,bar:[0,0],off:[0,0]};
}
// side 0 = biz (+), 1 = rakip (−)
function tvMoves(B,side,d){
  const sg=side?-1:1,res=[],own=i=>B.p[i]*sg>0,ok=i=>B.p[i]*sg>=-1;
  if(B.bar[side]){const to=side?d:25-d;if(ok(to))res.push({from:"bar",to});return res}
  const home=i=>side?i>=19:i<=6;
  let allHome=true;for(let i=1;i<=24;i++)if(own(i)&&!home(i))allHome=false;
  for(let i=1;i<=24;i++){if(!own(i))continue;
    const to=side?i+d:i-d;
    if(to>=1&&to<=24){if(ok(to))res.push({from:i,to})}
    else if(allHome){const far=side?(()=>{for(let j=19;j<=24;j++)if(own(j))return j})():(()=>{for(let j=6;j>=1;j--)if(own(j))return j})();
      const exact=side?to===25:to===0;if(exact||i===far)res.push({from:i,to:"off"})}}
  return res;
}
function tvApply(B,side,m){
  const sg=side?-1:1;
  if(m.from==="bar")B.bar[side]--;else B.p[m.from]-=sg;
  if(m.to==="off"){B.off[side]++;return{}}
  let hit=false;if(B.p[m.to]*sg===-1){B.p[m.to]=0;B.bar[1-side]++;hit=true}
  B.p[m.to]+=sg;return{hit};
}
function tvClone(B){return{p:B.p.slice(),bar:B.bar.slice(),off:B.off.slice()}}
function tvEval(B,side){ // basit değerlendirme: yarış + açık pul cezası + kapı
  const sg=side?-1:1;let v=B.off[side]*30-B.bar[side]*22+B.bar[1-side]*20;
  for(let i=1;i<=24;i++){const n=B.p[i]*sg;if(n>0){const dist=side?25-i:i;v-=dist*1.2;if(n===1)v-=6;if(n>=2)v+=4}}
  return v;
}
function tvBot(B,dice,skill){ // tüm sıralamaları dene, en iyi sonucu seç (beceriye göre gürültü)
  const seqs=dice[0]===dice[1]?[[dice[0],dice[0],dice[0],dice[0]]]:[[dice[0],dice[1]],[dice[1],dice[0]]];
  let best=null,bv=-1e9;
  const rec=(b,ds,path)=>{const ms=ds.length?tvMoves(b,1,ds[0]):[];
    if(!ds.length||!ms.length){const v=tvEval(b,1)+path.length*50+(Math.random()-.5)*(1-skill)*60;if(v>bv){bv=v;best=path}return}
    for(const m of ms){const c=tvClone(b);tvApply(c,1,m);rec(c,ds.slice(1),path.concat([{m,d:ds[0]}]))}};
  seqs.forEach(s=>rec(tvClone(B),s,[]));return best||[];
}
function tavlaGame(){
  return new Promise(res=>{
    const R=actRec(),oi=clamp(Math.floor((R.tavlaW||0)/3),0,TAVLA_OPP.length-1),[oppN,skill]=TAVLA_OPP[oi];
    const B=tavlaInit(),st=actStage("Kahvehane Tavlası",`RAKİP: ${oppN.toLocaleUpperCase("tr-TR")}`),body=st.querySelector(".act-body");
    let dice=[],left=[],sel=null,turn=0,busy=false,over=false;
    body.innerHTML=`<div class="tv-info"><span id="tv_me">${icon("users")} Sen • 0/4</span><span id="tv_op">${oppN.split(" ").slice(-2).join(" ")} • 0/4 ${icon("users")}</span></div>
      <div class="tvb" id="tvb"></div><div class="tv-ctl"><div class="tv-dice" id="tv_d"></div><button id="tv_roll" class="go">Zar at</button></div>
      <p class="dim small tv-help">Pulunu seç, parlayan noktaya dokun. Tek pulu vur, rakibi başa gönder; iki pullu nokta kapıdır. 4 pulunu da dışarı çıkaran kazanır.</p>`;
    const bd=body.querySelector("#tvb"),dEl=body.querySelector("#tv_d"),roll=body.querySelector("#tv_roll");
    const tgt=()=>{if(sel==null)return[];const out=[];[...new Set(left)].forEach(d=>tvMoves(B,0,d).filter(m=>m.from===sel).forEach(m=>out.push({...m,d})));return out};
    const draw=()=>{
      const T=tgt(),tset=new Set(T.map(m=>String(m.to)));
      const cell=i=>{const v=B.p[i],n=Math.abs(v),c=v>0?"w":"b";
        const mine=v>0&&!B.bar[0]&&turn===0&&left.length&&left.some(d=>tvMoves(B,0,d).some(m=>m.from===i));
        return`<div class="pt ${i>12?"top":"bot"} ${i%2?"o":"e"} ${sel===i?"sel":""} ${tset.has(String(i))?"tg":""} ${mine?"can":""}" data-pt="${i}"><i class="tri"></i><div class="stk">${Array.from({length:Math.min(n,4)},(_,k)=>`<span class="ck ${c}">${k===3&&n>4?n:""}</span>`).join("")}</div><small>${i}</small></div>`};
      const top=[13,14,15,16,17,18,"bar",19,20,21,22,23,24],bot=[12,11,10,9,8,7,"off",6,5,4,3,2,1];
      bd.innerHTML=`<div class="row-t">${top.map(i=>i==="bar"?`<div class="mid">${B.bar[1]?`<span class="ck b">${B.bar[1]}</span>`:""}</div>`:cell(i)).join("")}</div>
        <div class="row-b">${bot.map(i=>i==="off"?`<div class="mid ${tset.has("off")?"tg":""}" data-pt="off">${B.bar[0]?`<span class="ck w ${sel==="bar"?"sel":""}" data-pt="bar">${B.bar[0]}</span>`:`<small>${icon("finish")}</small>`}</div>`:cell(i)).join("")}</div>`;
      dEl.innerHTML=dice.map((d,i)=>`<span class="die ${left.length&&turn===0?"":"used"}">${d}</span>`).join("")+(left.length&&turn===0?`<small>kalan: ${left.join(" • ")}</small>`:"");
      body.querySelector("#tv_me").innerHTML=`${icon("users")} Sen • ${B.off[0]}/4`;body.querySelector("#tv_op").innerHTML=`${oppN.split(" ").slice(-2).join(" ")} • ${B.off[1]}/4 ${icon("users")}`;
      roll.disabled=turn!==0||left.length>0||busy||over;
      bd.querySelectorAll("[data-pt]").forEach(el=>el.onclick=e=>{e.stopPropagation();tap(el.dataset.pt)});
    };
    const anyMove=()=>left.some(d=>tvMoves(B,0,d).length);
    const finish=()=>{over=true;const win=B.off[0]>=4,mars=win?B.off[1]===0:B.off[0]===0;snd(win?"win":"lose");
      body.insertAdjacentHTML("beforeend",`<div class="tv-end ${win?"w":"l"}"><b>${win?"KAZANDIN":"KAYBETTİN"}</b>${mars?"<small>Mars!</small>":""}<button class="go" id="tv_ok">Devam</button></div>`);
      body.querySelector("#tv_ok").onclick=()=>{st.remove();ACT_LAST={win,mars,opp:oppN};res(win?(mars?1:.8):(mars?0:.25))}};
    const endTurn=async()=>{sel=null;left=[];turn=1;busy=true;draw();if(B.off[0]>=4)return finish();
      await aSleep(450);const d=[ri(1,6),ri(1,6)];dice=d;draw();snd("tick");await aSleep(650);
      const plan=tvBot(B,d,skill);for(const st2 of plan){tvApply(B,1,st2.m);snd("hit");draw();await aSleep(420);if(B.off[1]>=4)break}
      busy=false;turn=0;dice=[];draw();if(B.off[1]>=4)return finish()};
    const tap=k=>{
      if(turn!==0||busy||over||!left.length)return;
      const T=tgt(),hit=T.find(m=>String(m.to)===k);
      if(hit){const r=tvApply(B,0,hit);snd(r.hit?"point":"hit");left.splice(left.indexOf(hit.d),1);sel=null;
        if(B.off[0]>=4)return endTurn();
        if(!left.length||!anyMove()){if(left.length)toast("Kalan zarla oynanacak hamle yok");return endTurn()}
        if(B.bar[0])sel="bar";draw();return}
      const from=k==="bar"?"bar":+k;
      if(left.some(d=>tvMoves(B,0,d).some(m=>m.from===from))){sel=from;snd("tick")}else sel=null;
      draw();
    };
    roll.onclick=()=>{if(roll.disabled||turn!==0||busy||over||left.length)return;const d=[ri(1,6),ri(1,6)];dice=d;left=d[0]===d[1]?[d[0],d[0],d[0],d[0]]:d.slice();snd("tick");
      if(B.bar[0])sel="bar";
      if(!anyMove()){draw();toast("Oynanacak hamle yok, sıra rakipte");aSleep(700).then(endTurn);return}draw()};
    draw();
  });
}

/* ---------- 4) Pist günü: vites ve fren zamanlaması ---------- */
function pistGame(){
  return new Promise(res=>{
    const car=myCar()||CARS[2],st=actStage("Pist Günü",car[1].toLocaleUpperCase("tr-TR")),body=st.querySelector(".act-body");
    body.innerHTML=`<canvas class="pist-cv" id="pcv"></canvas><div class="pist-msg" id="pmsg">Hazır olduğunda dokun</div><button class="w" id="ptap">${icon("bolt")} VİTES / FREN</button>`;
    const cv=body.querySelector("#pcv"),c=cv.getContext("2d"),pm=body.querySelector("#pmsg"),btn=body.querySelector("#ptap");
    const dpr=Math.min(2,devicePixelRatio||1);const W=cv.clientWidth||380,H=cv.clientHeight||420;cv.width=W*dpr;cv.height=H*dpr;c.scale(dpr,dpr);
    const PH=["s","s","b","s","s","b","b"],lvl=clamp(((car[0]==="araba")?.2:0)+S.st.kondisyon/250,0,.5);
    let ph=-1,t=0,pen=0,gear=1,spd=0,road=0,res0=[],done=false,state="wait",last=performance.now(),crash=false;
    const zone={s:[.78,.92],b:[.62,.8]};
    const next=()=>{ph++;t=0;if(ph>=PH.length){state="end";return finishP()}
      state=PH[ph];pm.textContent=state==="s"?`${gear}. VİTES – yeşilde vites at!`:"VİRAJ! Fren bölgesinde bas!";};
    const finishP=()=>{done=true;const lap=car[2]+pen;ACT_LAST={lap,crash};snd(pen<3?"win":"tick");
      pm.innerHTML=`TUR: <b>${lapStr(lap)}</b> ${crash?"• <span class='red'>bariyer!</span>":""}`;btn.textContent="BİTİR";btn.onclick=()=>{st.remove();res(clamp(1-pen/14,0,1))}};
    const hit=()=>{if(done)return;if(state==="wait"){next();return}
      const p=t/(state==="s"?1.25-gear*.08-lvl*.2:1.6),z=zone[state],mid=(z[0]+z[1])/2,e=Math.abs(p-mid),w=(z[1]-z[0])/2;
      let q,txt;if(e<=w*.35){q=1;txt="MÜKEMMEL"}else if(e<=w){q=.8;txt="İYİ"}else{q=clamp(.5-(e-w)*3,0,.5);txt=p<mid?"ERKEN":"GEÇ"}
      const add=state==="s"?(1-q)*1.6:(1-q)*3;pen+=add;if(state==="b"&&q<.15&&p>z[1]){crash=true;pen+=2}
      snd(q>=.8?"point":q>=.4?"hit":"bad");floatText&&floatText(`${txt}${add>.05?" +"+add.toFixed(1)+" sn":""}`,q>=.8?"#2fd36b":q>=.4?"#ffc933":"#ff4455");
      if(state==="s")gear++;else spd*=.55;res0.push(q);next()};
    btn.onpointerdown=e=>{e.preventDefault();hit()};
    function f(now){if(!st.isConnected)return;const dt=Math.min(.05,(now-last)/1000);last=now;
      if(!done&&state!=="wait"&&state!=="end"){t+=dt;const lim=state==="s"?1.25-gear*.08-lvl*.2:1.6;
        if(t>=lim){pen+=state==="s"?2:3.5;if(state==="b"){crash=true}snd("bad");floatText&&floatText(state==="s"?"DEVİR SINIRI +2 sn":"ÇOK GEÇ! +3.5 sn","#ff4455");if(state==="s")gear++;next()}}
      spd+=((state==="b"?20:40+gear*22)-spd)*dt*1.6;road=(road+spd*dt*.06)%1;
      // çizim: perspektif yol
      c.clearRect(0,0,W,H);const g=c.createLinearGradient(0,0,0,H*.45);g.addColorStop(0,"#0d1b24");g.addColorStop(1,"#28404b");c.fillStyle=g;c.fillRect(0,0,W,H*.45);
      c.fillStyle="#1a2a1d";c.fillRect(0,H*.45,W,H*.55);
      const hz=H*.45,curve=state==="b"?Math.sin(t*2)*60:0;
      c.fillStyle="#2b2f33";c.beginPath();c.moveTo(W/2-12+curve,hz);c.lineTo(W/2+12+curve,hz);c.lineTo(W*.95,H);c.lineTo(W*.05,H);c.fill();
      for(let i=0;i<10;i++){const u=((i/10)+road)%1,y=hz+(H-hz)*u*u,w=4+u*16,x=W/2+curve*(1-u);c.fillStyle=i%2?"#ff5b1f":"#eef3f4";
        c.fillRect(W/2-(W*.45)*u*u-12-w+curve*(1-u),y,w,3+u*6);c.fillRect(W/2+(W*.45)*u*u+12+curve*(1-u),y,w,3+u*6);
        c.fillStyle="rgba(255,255,255,.7)";c.fillRect(x-1-u*2,y,2+u*4,6+u*14)}
      if(state==="b"){c.fillStyle="#ffc933";c.font='800 28px "Barlow Condensed"';c.textAlign="center";c.fillText("◀ VİRAJ",W/2+curve*.6,hz-14)}
      // gösterge
      const cx=W/2,cy=H*.86,r=Math.min(W*.34,120);c.lineWidth=14;c.lineCap="butt";
      c.strokeStyle="#0a1013";c.beginPath();c.arc(cx,cy,r,Math.PI,2*Math.PI);c.stroke();
      if(state==="s"||state==="b"){const z=zone[state];c.strokeStyle=state==="s"?"#2fd36b":"#ffc933";c.beginPath();c.arc(cx,cy,r,Math.PI+z[0]*Math.PI,Math.PI+z[1]*Math.PI);c.stroke();
        c.strokeStyle="#ff4455";c.beginPath();c.arc(cx,cy,r,Math.PI*1.95,2*Math.PI);c.stroke();
        const lim=state==="s"?1.25-gear*.08-lvl*.2:1.6,p=Math.min(1,t/lim),a=Math.PI+p*Math.PI;
        c.strokeStyle="#fff";c.lineWidth=4;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*(r+8),cy+Math.sin(a)*(r+8));c.stroke()}
      c.fillStyle="#fff";c.font='800 italic 44px "Barlow Condensed"';c.textAlign="center";c.fillText(state==="b"?"FREN":gear>5?"5":String(gear),cx,cy-12);
      c.font='700 14px "Barlow Condensed"';c.fillStyle="#9db0b6";c.fillText(`${Math.round(spd*2.2)} KM/S • +${pen.toFixed(1)} SN`,cx,cy+18);
      requestAnimationFrame(f)}
    requestAnimationFrame(f);
  });
}

/* ---------- 5) Reklam çekimi: 3 çekim (zamanlama) ---------- */
async function reklamGame(){
  const sp=Object.values(S.spons)[0],takes=[];
  for(let i=0;i<3;i++)takes.push(await aWait(timing(`${icon("camera")} Çekim ${i+1}/3`,`${sp?sp.n:"Sponsor"} seti: ışık tam ortadayken poz ver!`,{stat:40+S.hype*.4,training:true})));
  return takes.reduce((a,b)=>a+b,0)/3;
}
/* ---------- 6) Çocuk kampı: topları yakala ---------- */
async function kampGame(){
  return await reflex(`${icon("child")} Çocuk Kampı`,"Çocukların attığı topları kaçırma! Hepsini yakala.",{stat:S.st.defans,training:true,count:6});
}

/* ---------- 7) Basın toplantısı ---------- */
const PRESS_TONE=["Alçakgönüllü","İddialı","Esprili"];
function pressQs(ctx){
  const r=ctx.res,Q=[];
  if(r&&r.won)Q.push(["Bugünkü galibiyetin sırrı neydi?",["Takım oyunu. Herkes harikaydı.","Bugün beni kimse durduramazdı.","Kahvaltıda iki simit yedim, sır bu!"]]);
  if(r&&!r.won)Q.push(["Bu yenilgiden sonra ne söylemek istersin?",["Ders çıkaracağız, sorumluluk hepimizin.","Bir dahakine sahayı onlara dar edeceğiz.","Top bugün yuvarlak değildi galiba."]]);
  if(r&&r.rating>=8.4)Q.push([`${r.rating.toFixed(1)} maç puanı aldın. Kendini nasıl değerlendiriyorsun?`,["Hocamın sistemi sayesinde.","Ligin en iyisi olduğumu gösterdim.","Puanı annem verdi sanırım."]]);
  Q.push(["Milli takım hakkında ne düşünüyorsun?",["Çağrılırsam onur duyarım.","Formayı hak ettiğimi biliyorum.","Formam hazır, ütüsü bile yapıldı!"]]);
  Q.push(["Taraftarlara mesajın var mı?",["Desteğiniz her şey demek.","Salonu doldurun, şov başlıyor!","Tribünde en çok bağıran bana çay ısmarlasın!"]]);
  if(S.contract.end<=S.season)Q.push(["Sözleşmen bitiyor. Kalacak mısın?",["Kulübüme minnettarım, konuşacağız.","Değerimi bilen kulüpte oynarım.","Önce yaz tatilini konuşalım!"]]);
  Q.push(["Sezon hedefin nedir?",["Maç maç düşünüyoruz.","Şampiyonluk, başka hedef yok.","Yüzde yüz servis isabeti! …Belki yüzde elli."]]);
  // en fazla 3 soru, bağlama özgüler önce
  return Q.slice(0,1).concat(Q.slice(1).sort(()=>Math.random()-.5)).slice(0,3);
}
async function pressConference(ctx={}){
  const qs=pressQs(ctx),cnt=[0,0,0];
  await msg(`${icon("mic")} Basın Toplantısı`,`${ctx.side?"Kulübün basın salonunda":"Maç sonrası basın salonunda"} gazeteciler seni bekliyor. Her yanıtın üslubu ilişkilerini etkiler.<br><small class="dim">Alçakgönüllü: hoca & takım • İddialı: hype, takım soğur • Esprili: taraftar</small>`,"Mikrofona Geç");
  for(const [q,o] of qs){
    const i=await choice(`${icon("mic")} Gazeteci soruyor`,`<i>"${q}"</i>`,o.map((t,k)=>`${PRESS_TONE[k]}: ${t}`));
    const k=Math.max(0,i);cnt[k]++;
    if(k===0){rel("hoca",2,1);rel("takim",2,1);S.hype+=.3}
    else if(k===1){S.hype+=1.6;rel("takim",-1.5,1);rel("taraftar",1,1);if(ctx.res&&!ctx.res.won)rel("hoca",-1.5,1)}
    else{rel("taraftar",2.5,1);S.hype+=.6;if(Math.random()<.25)rel("hoca",-1,1)}
  }
  const dom=cnt.indexOf(Math.max(...cnt));
  const head=[`${S.name}: "Takım her şeyden önce gelir"`,`${S.name} meydan okudu: "Beni durduramazlar!"`,`${S.name} basın toplantısını kahkahaya boğdu`][dom];
  news(head);S.mood+=2;actRec().press=(actRec().press||0)+1;fixStats();checkAch();save();
  await msg(`${icon("news")} Manşet`,`<div class="headline">${head}</div><p class="dim small">Üslubun: ${PRESS_TONE[dom]}</p>`);
}
