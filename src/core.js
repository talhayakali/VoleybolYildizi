"use strict";
/* =========================================================
   ÇEKİRDEK: yardımcılar, durum, kayıt, ilişkiler, ekonomi,
   lig basamakları, haftalık döngü, başarımlar, hedefler, ses, efektler
   ========================================================= */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], app=$("#app");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1)), pick=a=>a[ri(0,a.length-1)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>Math.round(n).toLocaleString("tr-TR")+" ₺";
const clone=o=>JSON.parse(JSON.stringify(o));
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const LEAGUE_WEEKS=14;
const LG_ORDER=["tr","tr1","tr2","pl","it","br","jp"];
const TIER_RANGE={0:[35,90],1:[28,58],2:[20,45]};

const _MEM={};
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return k in _MEM?_MEM[k]:null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){_MEM[k]=String(v)}},del(k){try{localStorage.removeItem(k)}catch(e){delete _MEM[k]}}};
let S=null;
const SAVE_VERSION=6; // v5: S.act, S.look • v6: Türkiye üst liginde gerçek kulüplerin kısaltılmış adları (cinsiyete göre)

/* ---------- Lig yardımcıları ---------- */
function isTR(lg){return LEAGUES[lg]&&LEAGUES[lg].c==="tr"}
function LG(k){return S.L[k||S.lg]}
function tierOf(k){return LEAGUES[k||S.lg].tier}
function shortN(n){return teamShort(n)}
function freshLeagues(g,real=true){const L={};LG_ORDER.forEach(k=>{L[k]={teams:clone(LEAGUES[k].teams),table:[]}});if(real)clubNames(L,g);return L}
function hasRealNames(L){const all=[];for(const k in GERCEK_KULUP)all.push(...GERCEK_KULUP[k].K,...GERCEK_KULUP[k].E);for(const k in L)if((L[k].teams||[]).some(t=>all.includes(t.n)))return true;return false}
/* FAZ 12 – üst ligin kurgusal adlarını cinsiyete göre gerçek kulüplerin kısaltılmış adlarıyla değiştirir (takım hangi ligde olursa olsun; tekrar çağrılması zararsız) */
/* kurgu (ve Faz 12'nin artık ligde olmayan) adlarını gerçek kulüplere çevirir; her takım tek geçişte bir kez eşlenir */
function clubNames(L,g){const M=realNameMap(g);for(const k in L)(L[k].teams||[]).forEach(t=>{if(M[t.n])t.n=M[t.n]})}

/* ---------- Türetilmiş değerler ---------- */
function ovr(s=S){
  const w=POS[s.pos].w;let t=0,c=0;
  STATS.forEach(([k])=>{const m=w[k]||1;t+=clamp(s.st[k],1,99)*m;c+=m});
  return Math.round(t/c);
}
function topStat(s=S){return Object.entries(POS[s.pos].w).sort((a,b)=>b[1]-a[1])[0][0]}
/* maçta kullanılan yetenek: ayakkabı bonusu / ayakkabısızlık cezası dahil */
function shoeItem(){return S.shoe?SHOP.find(x=>x.id===S.shoe.id):null}
function est(k){const sh=shoeItem();return clamp(S.st[k]+(sh?(sh.b[k]||0):(["smac","blok","defans"].includes(k)?-3:0)),1,99)}
const STAR_T=[0,10,25,45,70];
const STAR_N=["Çaylak","Yükselen Yetenek","Tanınan Oyuncu","Yıldız","Süperstar"];
function starLv(s=S){let l=0;STAR_T.forEach(t=>{if(s.hype>=t)l++});return l}
function starStr(s=S){const l=starLv(s);return"★".repeat(l)+"☆".repeat(5-l)}
function lifestyle(s=S){let t=0;SHOP.forEach(it=>{const o=s.items[it.id];if(it.k==="yasam"&&o)t+=it.lp*(.4+.6*o.c)});return Math.round(t)}
function homeEnergy(s=S){let h=0;SHOP.forEach(it=>{if(it.home&&s.items[it.id])h=Math.max(h,it.home)});return h+(s.items.krio?10:0)}
function followers(s=S){return Math.round(150+s.hype*s.hype*60+s.c.pts*8+lifestyle(s)*200)}
function formAvg(s=S,n=3){const f=s.form.slice(-n);return f.length?f.reduce((a,b)=>a+b,0)/f.length:6.5}
function teamStrength(i){const t=LG().teams[i];return t.s+(i===S.team?(ovr()-t.s)*.3+(S.rel.takim-50)*.04:0)}
function staffCost(id){const it=SHOP.find(x=>x.id===id);return Math.round(it.p*(1+(starLv()-1)*.6))}
function weeklyStaff(){return Object.keys(S.staff).filter(k=>S.staff[k]).reduce((a,k)=>a+staffCost(k),0)}
function price(id){
  const sal=S.contract.sal;
  if(id==="kahv")return Math.round(100+sal*.5);
  if(id==="mas")return Math.round(60+sal*.3);
  if(id==="hamam")return Math.round(80+sal*.4);
  if(id==="buz")return Math.round(50+sal*.25);
  if(id==="yoga")return Math.round(40+sal*.2);
  if(id==="can3")return Math.round((90+sal*.25)/10)*10;
  if(id==="can10")return Math.round((90+sal*.25)*10/3*.8/10)*10;
  if(id==="tamir"){let t=0;SHOP.forEach(it=>{const o=S.items[it.id];if(it.k==="yasam"&&o)t+=it.p*.03*(1-o.c)});return Math.round(t)}
  return SHOP.find(x=>x.id===id).p;
}
function benchChance(s=S){
  if(s.inj||s.ban)return 1;
  const fa=s.form.length?formAvg(s):6.5;
  let c=(42-s.rel.hoca)/70+(fa<6.2?(6.2-fa)*.2:0)+(s.energy<25?.3:0)-(s.captain?.15:0)-Math.max(0,(ovr(s)-s.L[s.lg].teams[s.team].s)/90);
  return clamp(c,0,.85);
}
function momentRate(){return clamp(.08+S.rel.takim*.0011+(S.captain?.03:0),.07,.22)}
function leagueName(s=S,k){return LEAGUES[k||s.lg].lig[s.gender]}
function myTeam(){return LG().teams[S.team]}
function salCap(team){return Math.round(team.sal*(1.5+starLv()*.2)*(S.staff.men?1.15:1))}
function salaryFor(team,o=ovr()){return Math.max(100,Math.round(team.sal*(.7+o/150)*(S&&S.staff.men?1.2:1)/50)*50)}
function setContract(sal,end){S.contract={sal,end,pb:Math.max(5,Math.round(sal*.05/5)*5),ab:Math.max(5,Math.round(sal*.06/5)*5)}}
function transferValue(s=S){
  const o=ovr(s),ag=s.age<=21?1.3:s.age<=26?1.15:s.age<=29?1:s.age<=32?.6:.3;
  return Math.max(0,Math.round(Math.pow(Math.max(0,o-25),2.2)*200*ag*(1+s.hype/60)/1000)*1000);
}
/* yetenek puanı: bir puan artırmanın maliyeti (eski antrenman hızıyla eşdeğer) */
function trainRate(v){return v<40?1.2:v<55?1:v<70?.6:v<82?.38:.22}
function ypCost(v){return v<40?2:v<50?3:v<60?4:v<70?6:v<80?9:v<88?13:18}

/* ---------- Enerji içeceği ---------- */
function canDrink(){return S.cans>0&&(S.wk.cans||0)<3&&S.energy<S.maxE}
function drinkCan(){if(!canDrink())return false;S.cans--;S.wk.cans=(S.wk.cans||0)+1;setE(20);snd("drink");floatText("+20 ⚡","#ffd84a");return true}

/* ---------- Sponsorlar ---------- */
function spCatUnlocked(c){return starLv()>=c.st&&lifestyle()>=c.lp}
function spMult(){return 1+(S.staff.men?.2:0)+(S.captain?.1:0)}
function spBase(){return Object.values(S.spons).reduce((a,s)=>a+s.pay,0)}
function spIncome(){return Math.round(spBase()*spMult())}

/* ---------- Durum ---------- */
function newState(name,gender,pos,real=true){
  const st={servis:32,smac:32,blok:32,defans:32,pas:32,kondisyon:40};
  Object.keys(POS[pos].w).forEach(k=>st[k]+=12);
  const s={v:SAVE_VERSION,name,gender,pos,lg:"tr2",st,age:16,season:1,week:0,money:450,energy:100,maxE:100,hype:2,mood:65,
    team:5,L:freshLeagues(gender,real),realNames:!!real,realV:2,diff:1,ball:"klasik",balls:["klasik"],contract:{sal:150,end:2,pb:10,ab:10},items:{},staff:{},spons:{},
    rel:{hoca:50,takim:50,taraftar:30,aile:70,milli:10,partner:0},relD:{},relLast:{},partner:null,exPartnerWeeks:0,
    form:[],inj:null,ban:0,injMod:1,pend:[],news:[],queue:[],wk:{},captain:false,
    sp:0,cans:0,shoe:null,wr:1,fc:1,mt:{servis:{n:0,w:0},smac:{n:0,w:0},pas:{n:0,w:0},blok:{n:0,w:0},defans:{n:0,w:0}},
    c:{matches:0,wins:0,mvp:0,aces:0,blocks:0,digs:0,pts:0,assists:0,setStar:0,rsum:0,rn:0,titles:0,cups:0,tcups:0,promos:0,natCaps:0,medals:0,golds:0,olyGold:0,best:0,streak:0,streakBest:0,injuries:0,trains:0,acts:0},
    nc:{matches:0,wins:0,mvp:0,aces:0,blocks:0,digs:0,pts:0,assists:0,setStar:0,rsum:0,rn:0,best:0},
    sc:{},goals:[],achs:{},daily:{last:"",streak:0},cup:{on:false,r:0,out:false},tcup:{r:0,out:false},nat:{mid:false,done:false},
    fx:[],history:[],scout:0,act:{},rage:0,offerBoost:0,raiseAsked:false,lastStarTalk:1,justBack:false,trophies:[],tut:{}};
  return s;
}
function resetSeasonCounters(){S.sc={wins:0,aces:0,blocks:0,digs:0,assists:0,setStar:0,mvp:0,r8:0,pts:0,train:0,streak:0,streakBest:0,acts:0,matches:0,ratings:[]};S.sl=newSL()}
/* ---------- FAZ 14: LİG İSTATİSTİKLERİ ----------
   S.sl: yalnız LİG maçlarındaki sezon toplamların (kupa ve milli maçlar ayrı tutulur, karışmaz). Sezon değişince sıfırlanır;
   transfer sezon arasında olduğu için istatistik her zaman tek takım + tek lige aittir. Geçmiş: S.statHist (sezon başına 1 kayıt).
   Diğer oyuncuların sayıları özelliklerinden, pozisyon görevinden ve takımlarının oynadığı maç sayısından tohumlu hesaplanır
   (kayda yazılmaz). Sıralama ölçütü ekranda yazar: toplam (lig maçları) ve maç başı ortalama ayrı sütunlardır. */
function newSL(){return{m:0,pts:0,aces:0,blocks:0,digs:0,assists:0,team:S?myTeam().n:"",lg:S?S.lg:""}}
const STAT_CAT=[["pts","Sayı krallığı","sayı"],["blocks","En iyi blokçular","blok"],["aces","Servis ası liderleri","as"],["digs","En iyi savunmacılar","manşet/savunma"],["assists","Pasör performansı","asist"]];
const STAT_RATE={ // maç başı temel oran ve özelliğe göre artış
  pts:{"Smaçör":[7,"smac",.2],"Pasör Çaprazı":[8,"smac",.22],"Orta Oyuncu":[5,"blok",.12],"Pasör":[1.4,"smac",.03],"Libero":[0,"smac",0]},
  blocks:{"Orta Oyuncu":[.9,"blok",.03],"Pasör Çaprazı":[.6,"blok",.02],"Smaçör":[.35,"blok",.012],"Pasör":[.25,"blok",.01],"Libero":[0,"blok",0]},
  aces:{"Smaçör":[.35,"servis",.012],"Pasör Çaprazı":[.4,"servis",.012],"Orta Oyuncu":[.25,"servis",.01],"Pasör":[.3,"servis",.01],"Libero":[0,"servis",0]},
  digs:{"Libero":[4,"defans",.12],"Smaçör":[2.2,"defans",.06],"Pasör":[1.2,"defans",.03],"Pasör Çaprazı":[1,"defans",.03],"Orta Oyuncu":[.6,"defans",.02]},
  assists:{"Pasör":[9,"pas",.25],"Libero":[.8,"pas",.03],"Smaçör":[.3,"pas",.01],"Pasör Çaprazı":[.2,"pas",.01],"Orta Oyuncu":[.1,"pas",.01]}};
function leagueStats(k){
  k=k||S.lg;const fem=S.gender==="Kadın",L=S.L[k],rows=[],slot=momSlot();
  L.teams.forEach((t,ti)=>{const mp=L.table[ti]?L.table[ti].w+L.table[ti].l:0;
    startingSix(t.n,fem).forEach((p,i)=>{
      if(k===S.lg&&ti===S.team&&i===slot){const sl=S.sl||newSL();rows.push({n:adS(S.name),team:t.n,pos:S.pos,me:true,m:sl.m,pts:sl.pts,blocks:sl.blocks,aces:sl.aces,digs:sl.digs,assists:sl.assists});return}
      const st=playerStats(p,t.n,fem,t.s).st,r=seedRng(t.n+"|ist|"+p.n+"|"+S.season),row={n:p.n,team:t.n,pos:p.pos,m:mp};
      STAT_CAT.forEach(([c])=>{const R=STAT_RATE[c][p.pos]||[0,"smac",0];row[c]=Math.max(0,Math.round(mp*(R[0]+(st[R[1]]-t.s)*R[2])*(.85+r()*.3)))});
      rows.push(row)})});
  return rows;
}
function statLeaders(rows,c,n=5){return rows.filter(r=>r[c]>0).sort((a,b)=>b[c]-a[c]||a.m-b.m).slice(0,n)}
/* yılın altısı: pozisyon görevine göre ölçüt (pasör asist, smaçör/pasör çaprazı sayı, orta blok, libero savunma) */
function yearSix(rows){
  const by=(pos,c,skip)=>rows.filter(r=>r.pos===pos&&r.m>=3&&!skip.includes(r)).sort((a,b)=>b[c]/Math.max(1,b.m)-a[c]/Math.max(1,a.m))[0];
  const out=[],sk=[];[["Pasör","assists"],["Smaçör","pts"],["Smaçör","pts"],["Orta Oyuncu","blocks"],["Pasör Çaprazı","pts"],["Libero","digs"]].forEach(([p,c])=>{const r=by(p,c,sk);if(r){sk.push(r);out.push({...r,c})}});
  return out;
}

/* ---------- Kayıt ---------- */
const save=()=>{if(!S)return;S.v=SAVE_VERSION;S.savedAt=Date.now();try{LS.set("vs_save",JSON.stringify(S))}catch(e){}};
const SPARE_TEAMS=[{n:"BOLU",s:30,sal:200},{n:"KÜTAHYA",s:29,sal:180},{n:"RİZE",s:33,sal:260}];
function dedupeLeagues(L,keep){
  const names=new Set(L[keep].teams.map(t=>t.n));let sp=0;
  LG_ORDER.forEach(k=>{if(k===keep)return;L[k].teams=L[k].teams.map(t=>names.has(t.n)?{...SPARE_TEAMS[sp++%SPARE_TEAMS.length]}:t)});
}
function migrate(d){
  if(!d||!d.st)return null;
  if(!d.L&&!d.teams)return null;
  if(!d.v||d.v<3){ // çok eski kayıt: tek dosya sürümü
    const base=newState(d.name||"Oyuncu",(d.gender||"Kadın"),d.pos||"Smaçör");
    base.st=d.st;base.age=d.age||17;base.season=d.season||1;base.money=d.money||0;base.hype=d.hype||2;base.mood=d.mood||60;
    base.lg="tr";base.L.tr.teams=d.teams.map(t=>({n:t.n,s:t.s,sal:t.sal}));dedupeLeagues(base.L,"tr");
    base.team=d.team||0;base.energy=d.energy||100;base.maxE=d.maxE||100;
    base.c.matches=d.matches||0;base.c.wins=d.wins||0;base.c.pts=d.totalPts||0;base.c.titles=d.titles||0;base.c.natCaps=d.natCaps||0;
    const sal=Math.round(base.L.tr.teams[base.team].sal*(.7+60/150)/50)*50;
    base.contract={sal,end:base.season+1,pb:Math.round(sal*.05),ab:Math.round(sal*.06)};
    d=base;d.week=0;d._needTable=true;
  }else if(!d.L){ // v3 → v4: lig basamakları, sponsor kategorileri, ayakkabı, yetenek puanı
    const L=freshLeagues(d.gender,false);L[d.lg]={teams:d.teams,table:d.table||[]};dedupeLeagues(L,d.lg);
    d.L=L;delete d.teams;delete d.table;
    // diğer liglerin tablolarını mevcut haftaya kadar simüle et
    LG_ORDER.forEach(k=>{if(k!==d.lg){L[k].table=L[k].teams.map(()=>({p:0,w:0,l:0,sw:0,sl:0}));
      for(let w=0;w<(d.week||0);w++)for(const[a,b]of(d.sched||makeSchedule())[w]){const[x,y]=simSets(L[k].teams[a].s,L[k].teams[b].s);recordIn(L[k].table,a,b,x,y)}}});
    d.spons={};(d.sponsors||[]).forEach((sp,i)=>{const c=SP_CATS[i%SP_CATS.length];d.spons[c.k]={n:sp.n,pay:sp.pay,left:sp.left,cat:c.k}});delete d.sponsors;
    const sal=d.contract.sal;d.contract.pb=Math.max(5,Math.round(sal*.05/5)*5);d.contract.ab=Math.max(5,Math.round(sal*.06/5)*5);
    if(d.items&&(d.items.ayk1||d.items.ayk2||d.items.ayk3))d.shoe={id:d.items.ayk3?"sh4":d.items.ayk2?"sh2":"sh1",c:20};
    ["ayk1","ayk2","ayk3"].forEach(k=>delete d.items[k]);
    delete d.homeE;d.fx=[];
  }
  /* FAZ 14 (son): tüm liglerde gerçek kulüpler. Eski kayıtlardaki kurgu adlar bir kez (realV<2) gerçek adlara çevrilir;
     sıra, puan tablosu ve takım güçleri aynen kalır. Göç tekrarlanmaz, böylece aynı adı taşıyan farklı kulüpler karışmaz. */
  if(d.L&&(d.realV||0)<2){clubNames(d.L,d.gender);d.realV=2;d.realNames=true}
  const def=newState("x","Kadın","Smaçör");
  for(const k in def)if(d[k]===undefined)d[k]=def[k];
  for(const k in def.c)if(d.c[k]===undefined)d.c[k]=0;
  for(const k in def.nc)if(d.nc[k]===undefined)d.nc[k]=0;
  for(const k in def.rel)if(d.rel[k]===undefined)d.rel[k]=def.rel[k];
  LG_ORDER.forEach(k=>{if(!d.L[k]){const M=realNameMap(d.gender);d.L[k]={teams:clone(LEAGUES[k].teams).map(t=>Object.assign(t,{n:M[t.n]||t.n})),table:[]}}if(!d.L[k].table.length)d.L[k].table=d.L[k].teams.map(()=>({p:0,w:0,l:0,sw:0,sl:0}))});
  if(d.sc&&d.sc.assists===undefined){d.sc.assists=0;d.sc.setStar=0}
  if(d.v<5){d.act=d.act||{};} // v4 → v5: yeni alanlar (act, look) – mevcut kariyer korunur
  // FAZ 14: göçte kulüp adları artık sessizce değiştirilmez; kayıt hangi adlarla başladıysa onlarla sürer
  if(d.realNames===undefined)d.realNames=hasRealNames(d.L);
  d.v=SAVE_VERSION;return d;
}
/* FAZ 13: koşulu sağlanan topları kalıcı olarak aç; yeni açılanları döndür */
function ballsSync(s=S){if(!s)return[];if(!Array.isArray(s.balls))s.balls=["klasik"];const nu=[];
  BALLS.forEach(b=>{if(!s.balls.includes(b.id)){let ok=false;try{ok=b.u(s)}catch(e){}if(ok){s.balls.push(b.id);nu.push(b)}}});
  if(!s.balls.includes(s.ball))s.ball="klasik";return nu}
function curBall(){const id=typeof S!=="undefined"&&S&&S.ball||"klasik";return BALLS.find(b=>b.id===id)||BALLS[0]}
function ballSVG(b,sz=36){const id="bc-"+b.id;return`<svg class="ballsvg" viewBox="0 0 40 40" width="${sz}" height="${sz}" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="20" cy="20" r="18"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="40" fill="${b.c}"/><path d="M-2 3Q20 15 42 3V-4H-2ZM-2 12Q20 24 42 12V8Q20 20-2 8Z" fill="${b.a}"/><path d="M-2 37Q20 25 42 37V44H-2ZM-2 28Q20 16 42 28V32Q20 20-2 32Z" fill="${b.b}"/><path d="M20 2Q11 20 20 38" stroke="rgba(0,0,0,.25)" fill="none"/></g><circle cx="20" cy="20" r="18" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/><ellipse cx="14" cy="12" rx="6" ry="3.6" fill="rgba(255,255,255,.28)"/></svg>`}
const load=()=>{try{return migrate(JSON.parse(LS.get("vs_save")))}catch(e){console.error(e);return null}};
/* ---------- FAZ 14: ZORLUK ----------
   Kolay / Normal / Zor. Etkisi: ralli kazanma olasılığı (rakip gücüne eklenen fark) ve kritik an zorluğu (zamanlama
   pencereleri, blok/savunma hızı). Kariyer ortasında Ayarlar'dan değiştirilebilir; kayıtta S.diff (0/1/2). */
const DIFF_N=["Kolay","Normal","Zor"],DIFF_OFF=[-7,0,6],DIFF_MOM=[-10,0,8];
const DIFF_D=["Rakipler biraz daha zayıf, kritik anlarda zamanlama pencereleri geniş.","Varsayılan denge.","Rakipler güçlü, kritik anlar daha hızlı ve dar."];
function diffLv(){return S&&S.diff!=null?clamp(S.diff|0,0,2):1}

/* ---------- FAZ 14: KAYIT YEDEĞİ ----------
   Dışa aktarılan dosya bir zarf içindedir: biçim adı, zarf sürümü, kayıt sürümü, tarih, özet bilgi ve bütünlük kodu (FNV-1a).
   İçe aktarmada: dosya okunur → zarf/bütünlük/zorunlu alanlar denetlenir → göç (migrate) denenir → mevcut kariyerle
   karşılaştırma gösterilir → onaylanırsa mevcut kayıt önce "vs_save_prev" olarak saklanır, sonra yazılır.
   Bozuk, yarım ya da başka oyunun dosyası hiçbir şeyin üzerine yazmaz. Bulut yedeği yok (sunucu/hesap/gizlilik analizi raporda). */
const BACKUP_FMT="voleybol-yildizi-yedek";
function fnv(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619)>>>0;return("0000000"+h.toString(16)).slice(-8)}
function saveSummary(d){return d?{name:d.name,season:d.season,week:d.week,age:d.age,team:(()=>{try{return d.L[d.lg].teams[d.team].n}catch(e){return"?"}})(),savedAt:d.savedAt||null,v:d.v}:null}
function backupBlob(){const data=JSON.stringify(S);return JSON.stringify({format:BACKUP_FMT,fv:1,saveVersion:SAVE_VERSION,exportedAt:new Date().toISOString(),summary:saveSummary(S),checksum:fnv(data),data},null,1)}
function exportSave(){
  if(!S)return;save();
  const fn=`voleybol-yildizi-${S.name.replace(/[^\wçğıöşüÇĞİÖŞÜ-]+/g,"_")}-sezon${S.season}-hafta${S.week+1}.json`,txt=backupBlob();
  if(window.Android&&Android.saveFile){const p=Android.saveFile(fn,txt);
    return p?msg("📁 Yedek Oluşturuldu",`Yedek dosyan şuraya yazıldı:<br><b>${p}</b><br><span class="dim">Başka bir telefona taşımak için bu dosyayı gönder, orada “Kayıt Yükle” ile aç. Dosya bütünlük kodu taşır; bozulursa yüklenmez.</span>`):msg("Hata","Yedek dosyası yazılamadı. Kaydın telefonda olduğu gibi duruyor.")}
  const b=new Blob([txt],{type:"application/json"}),a=document.createElement("a");
  a.href=URL.createObjectURL(b);a.download=fn;a.click();toast("📁 Yedek dosyası indirildi","good");
}
/* metni denetler: {ok,d,why,meta}. Hiçbir durumu değiştirmez. */
function parseBackup(txt){
  let o;try{o=JSON.parse(txt)}catch(e){return{ok:false,why:"Dosya okunamadı (bozuk ya da yarım JSON)."}}
  let raw=o,meta=null;
  if(o&&o.format===BACKUP_FMT){
    if(typeof o.data!=="string")return{ok:false,why:"Yedek dosyası eksik: kayıt verisi yok."};
    if(fnv(o.data)!==o.checksum)return{ok:false,why:"Bütünlük denetimi başarısız: dosya değişmiş ya da yarım kalmış."};
    if(o.saveVersion>SAVE_VERSION)return{ok:false,why:`Bu yedek oyunun daha yeni bir sürümünden (kayıt v${o.saveVersion}). Önce oyunu güncelle.`};
    try{raw=JSON.parse(o.data)}catch(e){return{ok:false,why:"Kayıt verisi okunamadı."}}meta=o;
  }else if(o&&o.format)return{ok:false,why:"Bu dosya Voleybol Yıldızı yedeği değil."};
  if(!raw||typeof raw!=="object"||typeof raw.name!=="string"||!raw.st||!raw.pos)return{ok:false,why:"Dosyada geçerli bir kariyer bulunamadı."};
  if(raw.v>SAVE_VERSION)return{ok:false,why:"Bu kayıt oyunun daha yeni bir sürümünden. Önce oyunu güncelle."};
  let d;try{d=migrate(JSON.parse(JSON.stringify(raw)))}catch(e){return{ok:false,why:"Kayıt bu sürüme dönüştürülemedi."}}
  if(!d||!d.L||!d.L[d.lg])return{ok:false,why:"Kayıt bu sürüme dönüştürülemedi."};
  return{ok:true,d,meta};
}
function sumHTML(t,s){if(!s)return"";const dt=s.savedAt?new Date(s.savedAt).toLocaleString("tr-TR",{dateStyle:"short",timeStyle:"short"}):"bilinmiyor";
  return`<div class="card" style="margin:6px 0"><b>${t}</b><br>${s.name} • ${s.team}<br><span class="dim">Sezon ${s.season} • Hafta ${(s.week||0)+1} • ${s.age} yaş • son kayıt ${dt}</span></div>`}
async function applyBackup(res,after){
  const cur=LS.get("vs_save");let curS=null;try{curS=cur?JSON.parse(cur):null}catch(e){}
  if(curS){const newer=(curS.savedAt||0)>(res.d.savedAt||0);
    const c=await choice("📥 Yedeği yükle?",`${sumHTML("Telefondaki kariyer",saveSummary(curS))}${sumHTML("Yedekteki kariyer",saveSummary(res.d))}${newer?`<p class="red">Telefondaki kayıt yedekten daha yeni.</p>`:""}<p class="dim small">Yüklersen telefondaki kariyer silinmez: “Ayarlar → Önceki kaydı geri yükle” ile geri dönebilirsin.</p>`,["Yedeği yükle","Vazgeç"]);
    if(c!==0)return false;
    LS.set("vs_save_prev",cur);LS.set("vs_save_prev_at",String(Date.now()));}
  S=res.d;if(S._needTable){newSeasonTable();delete S._needTable}save();
  toast("✅ Yedek yüklendi","good");after&&after();return true;
}
function importSave(after){
  const i=document.createElement("input");i.type="file";i.accept=".json,application/json";
  i.onchange=()=>{const f=i.files[0];if(!f)return;if(f.size>5e6){msg("Hata","Dosya çok büyük, bu bir kayıt dosyası değil.");return}
    const r=new FileReader();r.onerror=()=>msg("Hata","Dosya okunamadı. Mevcut kaydın değişmedi.");
    r.onload=async()=>{const res=parseBackup(r.result);if(!res.ok){msg("⚠️ Yedek yüklenmedi",`${res.why}<br><span class="dim">Mevcut kaydın değişmedi.</span>`);return}await applyBackup(res,after)};r.readAsText(f)};
  i.click();
}
async function restorePrev(){
  const p=LS.get("vs_save_prev");if(!p)return msg("Önceki kayıt yok","Bir yedek yüklediğinde, yerine geçtiği kariyer burada saklanır.");
  const res=parseBackup(p);if(!res.ok)return msg("Hata","Önceki kayıt okunamadı.");
  const cur=LS.get("vs_save");
  const c=await choice("↩️ Önceki kaydı geri yükle?",`${sumHTML("Geri gelecek kariyer",saveSummary(res.d))}<p class="dim small">Şu anki kariyer, yerine “önceki kayıt” olarak saklanır.</p>`,["Geri yükle","Vazgeç"]);
  if(c!==0)return;if(cur)LS.set("vs_save_prev",cur);S=res.d;save();toast("↩️ Önceki kayıt geri yüklendi","good");if(typeof hub==="function")hub();
}

/* ---------- İlişkiler ---------- */
const REL=[["hoca","🧑‍🏫","Antrenör","b"],["takim","🤝","Takım",""],["taraftar","📣","Taraftarlar","e"],["aile","👨‍👩‍👧","Aile","r"],["milli","🇹🇷","Milli Takım Hocası","r"],["partner","❤️","Partner","p"]];
function rel(k,d,silent){
  if(k==="partner"&&!S.partner)return;
  const before=S.rel[k];S.rel[k]=clamp(S.rel[k]+d,0,100);const real=S.rel[k]-before;
  S.relD[k]=(S.relD[k]||0)+real;
  if(!silent&&Math.abs(real)>=4){const r=REL.find(x=>x[0]===k);toast(`${r[1]} ${r[2]} ${real>0?"+":""}${Math.round(real)}`,real>0?"good":"bad")}
}
function setE(d){S.energy=clamp(S.energy+d,0,S.maxE)}
function hypeScale(h){return h<20?1:h<40?.55:h<60?.35:h<80?.22:.14}
function tierHype(){return isTR(S.lg)?[1,.55,.35][tierOf()]:1}
function fixStats(){if(S._hp!==undefined&&S.hype>S._hp)S.hype=S._hp+(S.hype-S._hp)*hypeScale(S._hp)*tierHype();STATS.forEach(([k])=>S.st[k]=clamp(S.st[k],1,99));S.hype=clamp(S.hype,0,100);S.mood=clamp(S.mood,0,100);S.energy=clamp(S.energy,0,S.maxE);S.sp=Math.max(0,S.sp);S._hp=S.hype}
function news(t){S.news.unshift({t,w:`S${S.season} H${Math.min(S.week+1,LEAGUE_WEEKS)}`});S.news=S.news.slice(0,20)}

/* ---------- Fikstür / ligler ---------- */
function makeSchedule(){
  const n=8,idx=[...Array(n).keys()],rounds=[];
  for(let r=0;r<n-1;r++){const p=[];for(let i=0;i<n/2;i++)p.push([idx[i],idx[n-1-i]]);rounds.push(p);idx.splice(1,0,idx.pop())}
  return rounds.concat(rounds.map(r=>r.map(([a,b])=>[b,a])));
}
function newSeasonTable(){
  LG_ORDER.forEach(k=>{S.L[k].table=S.L[k].teams.map(()=>({p:0,w:0,l:0,sw:0,sl:0}))});
  S.sched=makeSchedule();S.week=0;S.nat={mid:false,done:false};resetSeasonCounters();S.raiseAsked=false;
  S.cup.r=0;S.cup.out=false;S.cup.opp=null;S.tcup={r:0,out:!isTR(S.lg),opp:null};S.fx=[];
  while(S.goals.filter(g=>!g.claimed).length<3)S.goals.push(makeGoal());
}
function myFixture(){
  const r=S.sched[S.week];if(!r)return null;
  for(const [a,b] of r){if(a===S.team)return{opp:b,home:true};if(b===S.team)return{opp:a,home:false}}
}
function recordIn(T,a,b,sa,sb){
  const A=T[a],B=T[b];A.sw+=sa;A.sl+=sb;B.sw+=sb;B.sl+=sa;
  // 3-0 / 3-1 → 3 puan, 3-2 → kazanana 2, kaybedene 1 (eski 2-1 kayıtları da 2-1 sayılır)
  const need=Math.max(sa,sb),close=Math.min(sa,sb)===need-1&&need>=2;
  if(sa>sb){A.w++;B.l++;A.p+=close?2:3;B.p+=close?1:0}else{B.w++;A.l++;B.p+=close?2:3;A.p+=close?1:0}
}
function record(a,b,sa,sb){recordIn(LG().table,a,b,sa,sb)}
/* 5 set üzerinden (3 kazanan alır) */
function simSets(sa,sb){const pa=clamp(.5+(sa-sb)/125,.12,.88);let x=0,y=0;while(x<3&&y<3){Math.random()<pa?x++:y++}return[x,y]}
function simAI(){
  LG_ORDER.forEach(k=>{const L=S.L[k];
    for(const [a,b] of S.sched[S.week]){if(k===S.lg&&(a===S.team||b===S.team))continue;const[x,y]=simSets(L.teams[a].s,L.teams[b].s);recordIn(L.table,a,b,x,y)}});
}
function sorted(k){const L=S.L[k||S.lg];return L.teams.map((t,i)=>({i,t,r:L.table[i]})).sort((a,b)=>b.r.p-a.r.p||(b.r.sw-b.r.sl)-(a.r.sw-a.r.sl))}
function myRank(){return sorted().findIndex(x=>x.i===S.team)+1}
/* oynanan maç kaydı (Fikstür ekranı için) */
function logFx(o){S.fx.push(o)}

/* ---------- Hedefler ---------- */
function makeGoal(){
  const active=S.goals.filter(g=>!g.claimed).map(g=>g.k);
  const pool=GOALS.filter(g=>!active.includes(g.k)&&(!g.pos||g.pos.includes(S.pos)));
  const g=pick(pool),tier=clamp(ri(0,1)+Math.floor((S.season-1)/3),0,2),t=g.t[tier];
  const base=S.sc[g.k==="streak"?"streakBest":g.k]||0;
  return{k:g.k,n:g.n(t),t,start:g.k==="streak"?0:base,rw:Math.round((S.contract.sal*(3+tier*3)+500)/100)*100,hy:1+tier,claimed:false,done:false};
}
function goalProg(g){const v=g.k==="streak"?S.sc.streakBest:(S.sc[g.k]||0)-g.start;return clamp(v,0,g.t)}
function checkGoals(){S.goals.forEach(g=>{if(!g.claimed&&!g.done&&goalProg(g)>=g.t){g.done=true;toast(`🎯 Hedef tamamlandı: <b>${g.n}</b> – ödülünü al!`,"good");snd("coin")}})}
function claimGoal(i){
  const g=S.goals[i];if(!g||!g.done||g.claimed)return;
  g.claimed=true;S.money+=g.rw;S.hype+=g.hy;snd("win");confetti();
  S.goals=S.goals.filter(x=>!x.claimed);S.goals.push(makeGoal());save();
}

/* ---------- Başarımlar ---------- */
function ach(id){
  if(S.achs[id])return;const a=ACH.find(x=>x.id===id);if(!a)return;
  S.achs[id]=S.season;S.money+=a.r;S.queue.push({t:`🏅 Başarım: ${a.ic} ${a.n}`,x:`${a.d}${a.r?`<br>Ödül: <b class="gold">${fmt(a.r)}</b>`:""}`,gold:true});snd("level");
}
function checkAch(){ACH.forEach(a=>{if(!S.achs[a.id]&&a.c(S))ach(a.id)})}

/* ---------- Haftalık döngü ---------- */
function weekTick(){
  const s=S;
  s.wkRep={eRest:25,eHome:homeEnergy(s),eDiet:s.staff.diyet?5:0,spB:spBase(),sp:0,staff:0};
  setE(25+homeEnergy(s)+(s.staff.diyet?5:0));
  s.relLast=s.relD;s.relD={};
  rel("aile",-1.5,1);rel("takim",-.8,1);rel("taraftar",s.hype>40?-1.2:-.6,1);rel("milli",-.6,1);rel("hoca",s.rel.hoca>65?-.8:-.3,1);
  if(s.partner)rel("partner",-3.5,1);
  if(s.hype>12)s.hype-=.4+s.hype*.025;["hoca","takim","taraftar","aile","milli"].forEach(k=>{if(s.rel[k]>70)rel(k,-(s.rel[k]-70)*.1,1)});if(s.staff.pr)s.hype+=1;
  // eşyalar eskir
  SHOP.forEach(it=>{const o=s.items[it.id];if(it.k==="yasam"&&o)o.c=clamp(o.c-rnd(.02,.05),.2,1)});
  // sponsorlar (kategori başına bir sponsor)
  const spIn=spIncome();
  Object.keys(s.spons).forEach(k=>{const sp=s.spons[k],c=SP_CATS.find(x=>x.k===k);
    if(s.hype<STAR_T[c.st-1]-8||lifestyle(s)<c.lp-10){s.queue.push({t:"📉 Sponsor Ayrıldı",x:`<b>${sp.n}</b> (${c.n}) imajının düştüğünü söyleyip sözleşmeyi feshetti.`});delete s.spons[k];return}
    sp.left--;if(sp.left<=0){news(`${sp.n} sponsorluğu sona erdi.`);delete s.spons[k]}});
  s.money+=spIn;s.wkRep.sp=spIn;
  // personel maaşı
  const cost=weeklyStaff();
  if(cost>0){if(s.money>=cost){s.money-=cost;s.wkRep.staff=cost}else{s.staff={};s.maxE=Math.max(60,Math.min(s.maxE,100));s.queue.push({t:"💸 Para Bitti",x:"Personelinin maaşını ödeyemedin, hepsi ayrıldı."})}}
  // sakatlık / ceza
  if(s.inj){s.inj.w-=s.staff.fizyo?2:1;if(s.inj.w<=0){s.queue.push({t:"✅ İyileştin!",x:`${s.inj.n} tamamen geçti. Sahalara dönmeye hazırsın!`});s.inj=null;s.justBack=true}}
  if(s.ban>0){s.ban--;if(!s.ban)s.queue.push({t:"⚖️ Ceza Bitti",x:"Men cezan sona erdi. İtibarını geri kazanma vakti."})}
  // bekleyen olaylar
  s.pend=s.pend.filter(p=>{p.w--;if(p.w>0)return true;
    if(p.k==="borc"){s.money+=p.a;rel("takim",4,1);s.queue.push({t:"💸 Borç Ödendi",x:`Takım arkadaşın ${fmt(p.a)} borcunu teşekkür ederek ödedi.`})}
    if(p.k==="kafe"){if(Math.random()<.5){const g=Math.round(p.a*rnd(2,3.2));s.money+=g;s.queue.push({t:"☕ Kafe Patladı!",x:`Arkadaşının kafesi çok tuttu! Payın: <b class="gold">${fmt(g)}</b>`})}
      else s.queue.push({t:"☕ Kafe Kapandı",x:"Maalesef kafe batmış. Yatırdığın para gitti."})}
    return false});
  // düşük ilişki sonuçları
  if(s.rel.aile<20&&Math.random()<.4){s.mood-=8;s.queue.push({t:"😔 Aile Özlemi",x:"Ailen seni çok özlüyor ve aramadığın için kırgın. Mutluluğun azaldı."})}
  if(s.partner&&s.rel.partner<12){s.queue.push({t:"💔 Ayrılık",x:`${s.partner.n} ilişkiyi bitirdi. "Hep voleybol, hep voleybol..." dedi.`});s.partner=null;s.rel.partner=0;s.mood-=20;s.exPartnerWeeks=8;rel("hoca",-4,1)}
  if(s.exPartnerWeeks>0)s.exPartnerWeeks--;
  if(s.rel.hoca<22&&Math.random()<.5)s.queue.push({t:"⚠️ Antrenörün Uyarısı",x:"\"Böyle devam edersen kadroda sana yer yok.\" Antrenörle aranı düzeltmelisin!"});
  // mutluluk
  const tgt=30+s.rel.aile*.22+(s.partner?s.rel.partner*.18:6)+Math.min(15,lifestyle(s)/4)+(formAvg(s)-6.5)*4+s.rel.takim*.08;
  s.mood+=(tgt-s.mood)*.25;
  // sponsor teklifi: açılmış ama boş bir kategori
  if(Math.random()<(s.staff.men?.55:.35)){
    const el=SP_CATS.filter(c=>spCatUnlocked(c)&&!s.spons[c.k]&&!s.queue.some(q=>q.type==="sponsor"&&q.sp.cat===c.k));
    if(el.length){const c=pick(el),bi=clamp(starLv(s)-c.st,0,3),h=Math.max(s.hype,2);
      const pay=Math.max(50,Math.round((100+h*h*2.2)*c.m*(1+bi*.1)*rnd(.9,1.1)/50)*50);
      s.queue.push({type:"sponsor",sp:{n:c.b[bi],cat:c.k,pay,left:ri(10,20)}})}
  }
  s.wk={};s.scout=0;
  fixStats();checkAch();checkGoals();
}

/* ---------- Günlük ödül ---------- */
function dailyAvailable(){return S&&S.daily.last!==today()}
function claimDaily(){
  const t=today(),y=new Date(Date.now()-864e5),ys=`${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,"0")}-${String(y.getDate()).padStart(2,"0")}`;
  S.daily.streak=S.daily.last===ys?S.daily.streak+1:1;S.daily.last=t;
  const m=Math.min(S.daily.streak,7),r=Math.random();let txt;
  if(r<.08){const a=Math.round((2000+S.contract.sal*3)*m);S.money+=a;S.hype+=3;txt=`🌟 ALTIN SANDIK! ${fmt(a)} ve +3 hype!`;confetti()}
  else if(r<.22){S.sp+=2;txt=`📈 Bonus: +2 yetenek puanı`}
  else if(r<.32){S.cans+=2;txt=`⚡ 2 kutu enerji içeceği`}
  else if(r<.45){S.energy=S.maxE;txt="⚡ Enerji tamamen doldu!"}
  else{const a=Math.round((200+S.contract.sal*.5)*m/10)*10;S.money+=a;txt=`💰 ${fmt(a)}`}
  snd("coin");checkAch();save();
  return`${txt}<br><span class="dim">Seri: ${S.daily.streak} gün ${S.daily.streak<7?`• ${7-S.daily.streak} gün sonra ödüller maksimum!`:"• Maksimum çarpan! 🔥"}</span>`;
}

/* ---------- Ses: bkz. audio.js ---------- */

/* ---------- Efektler / arayüz yardımcıları ---------- */
function toast(html,cls=""){
  let b=$(".toastbox");if(!b){b=document.createElement("div");b.className="toastbox";document.body.appendChild(b)}
  const t=document.createElement("div");t.className="toast "+cls;t.innerHTML=html;b.appendChild(t);
  setTimeout(()=>t.remove(),3200);while(b.children.length>4)b.firstChild.remove();
}
/* FAZ 12 – hareket azaltma: sistem tercihi (prefers-reduced-motion) ya da Ayarlar'daki seçim */
function reduceMotion(){const v=LS.get("vs_rm");return v==="1"||(v!=="0"&&typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
function applyRM(){try{document.body.classList.toggle("rm",LS.get("vs_rm")==="1")}catch(e){}}
function floatText(text,color="#ffc933",x=innerWidth/2,y=innerHeight/2){
  const f=document.createElement("div");f.className="float";f.textContent=text;f.style.color=color;f.style.left=(x-30)+"px";f.style.top=y+"px";
  document.body.appendChild(f);setTimeout(()=>f.remove(),1150);
}
function confetti(n=140){
  if(reduceMotion())return;
  const c=document.createElement("canvas");c.id="fx";c.width=innerWidth;c.height=innerHeight;document.body.appendChild(c);
  const x=c.getContext("2d"),cols=["#e30a17","#ffc933","#fff","#7be04a","#7ab8ff"];
  const P=[...Array(n)].map(()=>({x:innerWidth/2+rnd(-60,60),y:innerHeight*.4,vx:rnd(-7,7),vy:rnd(-13,-4),r:rnd(3,7),c:pick(cols),a:rnd(0,6)}));
  let f=0;(function step(){x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.35;p.a+=.2;x.fillStyle=p.c;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});
    if(++f<110)requestAnimationFrame(step);else c.remove()})();
}
function modal(html,cls=""){const o=document.createElement("div");o.className="overlay";o.innerHTML=`<div class="modal ${cls}">${html}</div>`;document.body.appendChild(o);return o}
function msg(title,body,btn="Tamam",gold){
  return new Promise(res=>{const o=modal(`<h2>${title}</h2><div>${body}</div><button class="w ${gold?"go":""}" style="margin-top:12px" id="ok">${btn}</button>`,gold?"goldm":"");o.querySelector("#ok").onclick=()=>{o.remove();res()}});
}
function choice(title,body,opts,gold){
  return new Promise(res=>{
    const o=modal(`<h2>${title}</h2><div>${body}</div>`+opts.map((x,i)=>`<button class="alt w" style="margin:6px 0" data-i="${i}">${x}</button>`).join(""),gold?"goldm":"");
    o.querySelectorAll("button").forEach(b=>b.onclick=()=>{o.remove();res(+b.dataset.i)});
  });
}
async function flushQueue(){
  while(S.queue.length){
    const q=S.queue.shift();save();
    if(q.type==="sponsor"){
      const sp=q.sp,c=SP_CATS.find(x=>x.k===sp.cat);
      if(S.spons[sp.cat])continue;
      const i=await choice("🤝 Sponsorluk Teklifi!",`<b>${sp.n}</b> seninle <b>${c.n}</b> kategorisinde çalışmak istiyor.<br>Maç başı: <b class="gold">${fmt(sp.pay)}</b> • Süre: ${sp.left} hafta<br><span class="dim">Ün ve yaşam tarzın düşerse sözleşmeyi feshedebilirler.${S.staff.men||S.captain?" Menajer/kaptanlık primi ayrıca eklenir.":""}</span>`,["İmzala ✍️","Reddet"],true);
      if(i===0){S.spons[sp.cat]=sp;snd("coin");news(`${sp.n} ile ${c.n} sponsorluğu imzalandı.`);checkAch()}
    }else await msg(q.t,q.x,"Tamam",q.gold);
  }
  save();
}
function relBar(k){const v=S.rel[k],cls=REL.find(r=>r[0]===k)[3];return`<div class="bar thin ${cls}"><div style="width:${v}%"></div></div>`}
function chipColor(r){return r>=8?"#1d9a50":r>=7?"#5aa83a":r>=6?"#b08a00":r>=5?"#c0601a":"#c01a2c"}
