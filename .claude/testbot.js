// testharness.js tarafından oyunun içinde (vm) çalıştırılan bot.
// Diyalogları, mini oyunları ve 3D kritik anları becerisine (window.__skill) göre taklit eder ve sezonlar boyunca oynar.
(async()=>{
const errs=[],__log=[];
LS.set("vs_speed","2");LS.set("vs_mute","1");LS.set("vs_3d","0");
const SKILL=window.__skill??.6;
const q=()=>clamp(SKILL+rnd(-.35,.35),0,1);
msg=async(t)=>{__log.push("MSG:"+t)};
choice=async(t,b,o)=>{const i=/Doping|Bahis/.test(t)?0:/Emeklilik/.test(t)?0:ri(0,o.length-1);__log.push("CH:"+t+" -> "+o[i]);return i};
menuModal=async(t,b,items)=>{const ok=items.map((x,i)=>i).filter(i=>!items[i].dis);return ok.length?pick(ok):-1};
toast=()=>{};confetti=()=>{};floatText=()=>{};
/* mini oyunlar: antrenman */
shotGame=async()=>{const r=Math.random();return{r:r<SKILL*.6?"point":r<SKILL*.6+.25?"rally":r<.92?"out":"blocked",text:"x"}};
timing=async()=>q();reflex=async()=>q();mash=async()=>q();
if(typeof actGame!=="undefined")actGame=async()=>q();
/* kritik anlar: gerçek oyundaki sonuç modelini kullanır (varsa), yoksa basit taklit */
playMoment=async(k,o)=>{
  if(typeof botMoment==="function")return botMoment(k,o,SKILL);
  if(k==="smac"||k==="servis"){const r=Math.random(),pt=SKILL*.55+(o.stat-50)/300;return r<pt?{r:"point",q:1,text:"x",score:2}:r<pt+.25?{r:"rally",q:.5,text:"x"}:{r:"lose",q:0,text:"x",err:true}}
  const qq=q();return{r:"rally",q:qq,err:qq<.3,textW:"x",textL:"x"};
};
const MV={onCourt(){},score(){},tag(){},log(){},ffCard:async()=>{},afterMoment:async()=>{},rally:async()=>{},energy(){},setBreak:async()=>{},end:async()=>{}};
matchView=()=>MV;
weekFixtures=async()=>true;matchReport=async()=>{};weeklyUpdate=async()=>{S.wkPay={}};preMatch=async()=>true;
if(typeof pressConference!=="undefined")pressConference=async()=>{};
if(typeof replayMoment!=="undefined")replayMoment=async()=>{};
/* maç istatistikleri */
const ST={matches:0,wins:0,rsum:0,rn:0,rallies:0,moments:0,min:0,setScores:[],tb:0,dist:{"3-0":0,"3-1":0,"3-2":0,"0-3":0,"1-3":0,"2-3":0}};
const _pm=playMatch;
playMatch=async(m)=>{const r=await _pm(m);ST.matches++;if(r.won)ST.wins++;if(r.rating!=null){ST.rsum+=r.rating;ST.rn++}
  ST.rallies+=r.rallies;ST.moments+=r.moments;
  const play=r.rallies-r.ffRallies-r.moments,sets=r.setsMe+r.setsOp;
  const T=typeof MATCH_TIME!=="undefined"?MATCH_TIME:{rally:2,moment:10,set:5,ff:1.4,intro:4};
  ST.min+=(play*T.rally+r.moments*T.moment+(sets-1)*T.set+sets*T.ff+T.intro)/60;
  if(ST.setScores.length<12&&r.setScores)ST.setScores.push(r.setScores.map(x=>x.join("-")).join(" "));
  if(sets===5)ST.tb++;ST.dist[`${r.setsMe}-${r.setsOp}`]=(ST.dist[`${r.setsMe}-${r.setsOp}`]||0)+1;
  if(r.setScores)r.setScores.forEach(([a,b],i)=>{const tb=i===4,m=Math.max(a,b),ok=(m>=(tb?15:25)&&Math.abs(a-b)>=2&&(m===(tb?15:25)||Math.abs(a-b)===2))||m===(tb?25:35);if(!ok)errs.push("Geçersiz set skoru "+a+"-"+b+(tb?" (tie-break)":""))});
  if(r.setsMe!==3&&r.setsOp!==3)errs.push("Maç 3 sete ulaşmadan bitti: "+r.setsMe+"-"+r.setsOp);
  return r};
if(!S||window.__fresh){S=newState("Bot",Math.random()<.5?"Kadın":"Erkek",window.__pos||"Smaçör");setContract(salaryFor(myTeam()),2);newSeasonTable();checkAch();if(window.__diff!=null)S.diff=window.__diff;}
function renderAll(){
  if(typeof VIEWS_ALL!=="undefined"){VIEWS_ALL();return}
  const views=["ev","lig","yetenek","siralama","hayat","luks","mini","oduller","dukkan"];
  views.forEach(v=>{VIEW=v;render()});for(let p=0;p<4;p++){VIEW="ev";PAGE=p;render()}
  VIEW="ev";PAGE=0;render();
}
async function weekActions(){
  if(dailyAvailable())claimDaily();
  S.goals.forEach((g,i)=>{if(g.done)claimGoal(i)});
  if(!S.shoe){const best=SHOP.filter(x=>x.k==="ayk"&&x.st<=starLv()&&x.p<S.money*.5).pop();if(best)buyItem(best.id)}
  if(S.cans<2&&S.money>price("can3")*5)buyItem("can3");
  while(S.energy>=trainCost()+45&&!S.inj){await drill(pick(STATS)[0])}
  let g=0;const keys=Object.keys(POS[S.pos].w);
  while(g++<40){const k=Math.random()<.7?pick(keys):pick(STATS)[0];if(!upgrade(k)&&!STATS.some(([kk])=>S.sp>=ypCost(S.st[kk])))break}
  for(let n=0;n<2;n++){const val=k=>k==="kendin"?S.mood:k==="partner"&&!S.partner?50:S.rel[k];
    const ks=["hoca","takim","taraftar","aile","milli","partner","kendin"].sort((a,b)=>val(a)-val(b));
    for(const k of ks){const a=ACTS.find(a=>a.g===k&&(!a.need||a.need(S))&&!S.wk["a_"+a.id]&&S.money>=actCost(a)&&S.energy>=a.e+40);if(a){await doAct(a.id);break}}}
  if(typeof SIDE_ACTS!=="undefined"&&Math.random()<.5){const ok=SIDE_ACTS.filter(a=>sideAvailable(a.id).ok);if(ok.length)await runSide(pick(ok).id)}
  if(!S.wk.post&&S.energy>40)doPost();
  const st=["antr","fizyo","diyet","men","pr"].find(id=>!S.staff[id]&&SHOP.find(x=>x.id===id).st<=starLv());if(st&&S.money>weeklyStaff()*6+staffCost(st)*8)hire(st);
  const cand=SHOP.filter(x=>(x.k==="ekip"||x.k==="yasam")&&!S.items[x.id]&&x.st<=starLv()&&x.p<S.money*.35);if(cand.length)buyItem(pick(cand).id);
  // FAZ 14: şans oyunları kaldırıldı (gamble yok)
  if(S.energy<35&&!S.wk.rest){S.wk.rest=1;setE(30)}
  if(S.energy<30&&!S.wk.kahv&&S.money>price("kahv")*4)buyItem("kahv");
  if(S.energy<45)drinkCan();
  if(!S.raiseAsked&&S.week===7&&S.rel.hoca>=55)await askRaise();
  S.wr=ri(0,2);S.fc=ri(0,2);
}
const seasons=window.__seasons||5;const snap=[];
try{
  renderAll();
  for(let s=0;s<seasons&&S;s++){
    let guard=0;
    while(S&&myFixture()&&guard++<60){
      await weekActions();
      if(natMidDue())await natMidMatch();
      else await playNext();
    }
    if(S){renderAll();const r=myRank(),t=LG().table[S.team];snap.push({season:S.season,age:S.age,ovr:ovr(),money:Math.round(S.money),star:starLv(),lg:S.lg,rank:r,w:t.w,l:t.l});
      await endSeason();}
  }
}catch(e){errs.push(e.stack)}
const n=ST.matches||1;
window.__res={errs,snap,final:S&&{age:S.age,ovr:ovr(),lg:S.lg,money:Math.round(S.money),c:S.c},
  stats:{matches:ST.matches,wins:ST.wins,avgRating:ST.rn?(ST.rsum/ST.rn).toFixed(2):"-",avgRallies:(ST.rallies/n).toFixed(0),avgMoments:(ST.moments/n).toFixed(1),avgMin:(ST.min/n).toFixed(1),
    setScores:ST.setScores,tbPct:Math.round(ST.tb/n*100),dist:Object.entries(ST.dist).map(([k,v])=>k+":"+v).join(" ")},logTail:__log.slice(-12)};
})();
