/* m: {type:"lig"|"kupa"|"tkupa"|"milli", me, opp, myS, opS, home, title}
   Maç içinde: Çalışkanlık (daha çok an, daha çok enerji) ve Odak (mini oyunlar kolaylaşır, enerji harcar),
   enerji ralli ralli azalır, enerji içeceği içilebilir. */
const WR_N=["Düşük","Normal","Yüksek"],WR_M=[.7,1,1.35],WR_D=[.28,.43,.62],FC_B=[-4,0,6],FC_D=[-.08,0,.14];
function rallyDrain(){return Math.max(.12,(WR_D[S.wr]+FC_D[S.fc])*(1.25-S.st.kondisyon/200))}
async function playMatch(m){
  const starAdj=m.type==="milli"?0:Math.max(0,starLv()-2)*1.5;
  const diff=clamp(m.opS+starAdj-m.myS,-30,40);
  let onCourt=true,benchEntry=0;
  if(m.type!=="milli"&&Math.random()<benchChance()){
    onCourt=false;
    await msg("🪑 Yedek Kulübesi",`Antrenör bu maçta seni <b>yedekte</b> başlatıyor.<br><span class="dim">${S.rel.hoca<42?"Antrenörle aran iyi değil.":formAvg()<6.2?"Son maçlardaki formun düşük.":S.energy<25?"Çok yorgunsun.":"Rotasyon kararı."}</span>`,"Kulübeye otur");
    benchEntry=Math.random()<.4+S.rel.takim/300?ri(1,2):0;
  }
  S._onCourt=onCourt;
  const fast=()=>LS.get("vs_fast")==="1";
  app.innerHTML=`<div class="mhead"><div class="dim">${m.title}</div>
    <div class="msc"><b class="mt">${shortN(m.me)}</b><b id="sc" class="mn">0 - 0</b><b class="mt op">${shortN(m.opp)}</b></div>
    <div class="dim" id="sets">Set 1 • Setler: 0-0</div></div>
   <canvas id="cv" width="360" height="200"></canvas><div id="log">Hakem düdüğü çaldı!</div>
   <div class="row dim small"><span id="me_st">${onCourt?"🟢 Sahadasın":"🪑 Yedektesin"}</span><button class="gy sm" id="ff">${fast()?"⏩ Hızlı: Açık":"▶ Hızlı: Kapalı"}</button></div>
   <div class="grid3 mctl"><button class="alt" id="wr"></button><button class="alt" id="fc"></button><button class="gr" id="dr"></button></div>
   <div class="ebar"><div class="bar e"><div id="meb"></div></div><span id="mev"></span></div>`;
  const upd=()=>{$("#meb").style.width=(S.energy/S.maxE*100)+"%";$("#mev").textContent=`⚡ Enerji ${Math.round(S.energy)}`;
    $("#wr").innerHTML=`💪 Çalışkanlık<br><b>${WR_N[S.wr]}</b>`;$("#fc").innerHTML=`🎯 Odak<br><b>${WR_N[S.fc]}</b>`;
    $("#dr").innerHTML=`⚡ İç<br><b>${S.cans} kutu</b>`;$("#dr").disabled=!canDrink()};
  $("#wr").onclick=()=>{S.wr=(S.wr+1)%3;snd("tick");upd()};$("#fc").onclick=()=>{S.fc=(S.fc+1)%3;snd("tick");upd()};
  $("#dr").onclick=()=>{drinkCan();upd()};upd();
  $("#ff").onclick=()=>{LS.set("vs_fast",fast()?"0":"1");$("#ff").textContent=fast()?"⏩ Hızlı: Açık":"▶ Hızlı: Kapalı"};
  const cv=$("#cv"),ctx=cv.getContext("2d");drawCourt(ctx,360,200);snd("whistle");
  const energyBefore=S.energy;
  const moodB=(S.mood-50)/800,homeB=m.home?.03:0,rage=S.rage?.04:0;
  let setsMe=0,setsOp=0,contrib=0,errs=0,aces=0,blocks=0,digs=0,assists=0,setStar=0,clutchW=0,moments=0,rally=0,serving=Math.random()<.5?"me":"op";
  const log=t=>$("#log").innerHTML=t;
  const w=POS[S.pos].m;
  function pickMoment(){
    const keys=serving==="me"?["servis","smac","pas"]:["blok","defans","smac"];
    let tot=0;const a=keys.map(k=>{const v=(w[k]||0)+.03;tot+=v;return[k,v]});
    let r=Math.random()*tot;for(const[k,v]of a){if((r-=v)<=0)return k}return keys[0];
  }
  const NAMES={smac:["💥 SMAÇ"],servis:["🏐 SERVİS"],pas:["🎯 PAS","Hücum için mükemmel pası ver! Çubuk yeşilde iken dokun."],blok:["🛑 BLOK","Rakip smaça kalktı! Zıplama anını yakala."],defans:["🤸 KURTARIŞ","Rakibin smacı geliyor! Topun düşeceği yere dokun!"]};
  while(setsMe<2&&setsOp<2){
    let a=0,b=0,clutchThisSet=0,setC=0;
    if(!onCourt&&benchEntry&&setsMe+setsOp>=benchEntry){onCourt=true;S._onCourt=true;$("#me_st").textContent="🟢 Sahadasın";await msg("🔄 Oyuna Giriyorsun!","Antrenör seni işaret etti: \"Hadi, göster kendini!\"","Sahaya koş!");}
    while(true){
      rally++;
      const eP=onCourt?(S.energy-45)/450-(S.energy<=0?.05:0):0;
      let p=clamp(.5-diff/130+eP+moodB+homeB+(S.scout&&rally<=6?.08:0),.18,.82);
      const setPoint=(a>=14||b>=14)&&a!==b;
      let moment=onCourt&&(Math.random()<momentRate()*WR_M[S.wr]||(setPoint&&clutchThisSet<2&&Math.random()<.75));
      const clutch=onCourt&&setPoint&&moment;
      if(clutch)clutchThisSet++;
      let win=null;
      if(moment){
        moments++;
        const k=pickMoment(),[ti,de]=NAMES[k],sv=clamp(est(k)+FC_B[S.fc]-(S.energy<=0?8:0),1,99);
        if(k==="smac"||k==="servis"){
          const sh=await shotGame(k,sv,diff,{clutch});
          win=sh.r==="point"||(sh.r==="rally"&&Math.random()<clamp(p+(sv-50)/260,.15,.85));
          if(sh.r==="point"&&k==="servis")aces++;
          if(win)contrib++;else if(sh.r!=="rally")errs++;
          log(sh.text+(sh.r==="rally"?(win?" Sonunda sayıyı aldık!":" Sonunda rakip aldı."):""));
        }else{
          const q=k==="defans"?await reflex(ti,de,{stat:sv,diff,count:2,clutch}):await timing(ti,de,{stat:sv,diff,clutch});
          const pw=p+(q-.5)*.8+(sv-50)/260+rage;
          win=Math.random()<clamp(pw,.08,.95);
          if(win){contrib++;if(k==="blok")blocks++;if(k==="defans")digs++;if(k==="pas")assists++;
            log({pas:q>.9?"🎯 Milimetrik pas! Smaçör rahat vurdu.":"Güzel pas, takım sayıyı aldı!",blok:q>.85?"🛑 BLOK DUVARI! Top yerde!":"Blokla top geri döndü, sayı!",defans:q>.85?"🤸 İNANILMAZ KURTARIŞ! Kontra sayı!":"Kurtarış başarılı, rally kazanıldı!"}[k])}
          else{if(q<.3)errs++;log(q<.3?"Hata! Zamanlama tutmadı...":"Rakip bu seferlik üstün geldi.")}
        }
        S.mt[k].n++;if(win){S.mt[k].w++;setC++}
        if(clutch&&win){clutchW++;floatText("⚡ KRİTİK!","#ffc933")}
        if(win)snd("point");
        await animBall(ctx,360,200,serving==="me",win,false);
      }else{
        win=Math.random()<p;log(win?pick(["Takımın güzel bir rally'yi kazandı.","Takım arkadaşın sayıyı aldı.","Rakip hata yaptı, sayı bizim."]):pick(["Rakip sayıyı aldı.","Rakip smacı yerini buldu.","Bizim taraftan hata."]));
        await animBall(ctx,360,200,serving==="me",win,fast());if(!fast())await sleep(60);
      }
      if(onCourt){setE(-rallyDrain());upd();if(S.energy<=0&&!S._tiredWarn){S._tiredWarn=1;toast("😮‍💨 Enerjin bitti! Performansın düşüyor – bir enerji içeceği iç ya da Çalışkanlık/Odak'ı düşür.","bad")}}
      win?a++:b++;serving=win?"me":"op";
      $("#sc").textContent=`${a} - ${b}`;
      if((a>=15||b>=15)&&Math.abs(a-b)>=2)break;
      if(a>=20||b>=20)break;
    }
    if(setC>=5){setStar++;floatText("🖐️ SET CANAVARI!","#7be04a")}
    a>b?setsMe++:setsOp++;
    $("#sets").textContent=`Set ${setsMe+setsOp+1} • Setler: ${setsMe}-${setsOp}`;
    snd(a>b?"point":"lose");
    if(setsMe<2&&setsOp<2){await msg("Set Bitti",`${a>b?"✅ Seti aldınız":"❌ Seti kaybettiniz"}: <b>${a}-${b}</b>${onCourt?`<br><span class="dim">Senin katkın: ${contrib} sayı • ${errs} hata • ⚡ Enerji ${Math.round(S.energy)}</span>`:""}`,"Sonraki Set");if(onCourt)setE(3);upd()}
  }
  S._onCourt=false;S.rage=0;S._tiredWarn=0;
  const won=setsMe>setsOp,played=moments>0||onCourt;
  let rating=null;
  if(played){
    rating=clamp(6.3+(contrib-errs*.8-moments*.4)*.42+(won?.4:-.2)+clutchW*.3+aces*.1,3,10);
    if(benchEntry)rating=clamp(rating-.3,3,10);
    rating=Math.round(rating*10)/10;
  }
  snd(won?"win":"lose");
  return{won,setsMe,setsOp,rating,played,contrib,aces,blocks,digs,assists,setStar,clutchW,energyBefore,energyAfter:S.energy,benched:!onCourt||!!benchEntry};
}

