"use strict";
/* =========================================================
   MAÇ MOTORU
   - Ralliler otomatik akar, kritik anlarda (oran: takım arkadaşı ilişkisi + kaptanlık) kontrol sende
   - Set/maç sayısında KRİTİK AN (zor ama ödülü büyük)
   - Hoca ilişkisi / form / enerji kötüyse yedek kalabilirsin
   ========================================================= */
function drawCourt(ctx,W,H,ball,mv){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#d07a2a";ctx.fillRect(10,10,W-20,H-20);
  ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.strokeRect(10,10,W-20,H-20);
  ctx.beginPath();ctx.moveTo(W/2,10);ctx.lineTo(W/2,H-10);ctx.lineWidth=4;ctx.stroke();
  ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(W/2-W*.14,10);ctx.lineTo(W/2-W*.14,H-10);ctx.moveTo(W/2+W*.14,10);ctx.lineTo(W/2+W*.14,H-10);ctx.stroke();
  const pl=(x,y,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke()};
  const A=[[.38,.2],[.38,.5],[.38,.8],[.15,.2],[.15,.5],[.15,.8]],B=[[.62,.2],[.62,.5],[.62,.8],[.85,.2],[.85,.5],[.85,.8]];
  A.forEach(([x,y],i)=>pl(x*W+(mv?Math.sin(mv+i)*3:0),y*H,i===1&&S._onCourt?"#ffc933":"#e30a17"));
  B.forEach(([x,y],i)=>pl(x*W+(mv?Math.sin(mv+i)*3:0),y*H,"#1f6fbf"));
  if(ball){ctx.fillStyle="#0004";ctx.beginPath();ctx.ellipse(ball.x,ball.sy,7,3,0,0,7);ctx.fill();
    ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ball.x,ball.y,7,0,7);ctx.fill();ctx.strokeStyle="#e30a17";ctx.lineWidth=2;ctx.stroke()}
}
async function animBall(ctx,W,H,fromMe,toMe,steps){
  const x0=(fromMe?.3:.7)*W,x1=(toMe?.3:.7)*W,y0=H*.5;
  for(let i=0;i<=steps;i++){const t=i/steps,x=x0+(x1-x0)*t,y=y0-Math.sin(t*Math.PI)*H*.35;drawCourt(ctx,W,H,{x,y,sy:y0},i);await sleep(16)}
}

/* ctx: {type:"lig"|"kupa"|"milli", me, opp, myS, opS, home, title}
   döner: {won,setsMe,setsOp,rating,played,contrib,aces,blocks,digs,clutchWins} */
/* m: {type:"lig"|"kupa"|"tkupa"|"milli", me, opp, myS, opS, home, title}
   Maç içinde: Çalışkanlık (daha çok an, daha çok enerji) ve Odak (mini oyunlar kolaylaşır, enerji harcar),
   enerji ralli ralli azalır, enerji içeceği içilebilir. */
/* Hız kademeleri (0 Yavaş, 1 Orta, 2 Hızlı): ralli başına ~2.5 sn / ~1 sn / ~0.4 sn */
const SPD_N=["Yavaş","Orta","Hızlı"],SPD_ST=[32,20,10],SPD_GAP=[1950,650,220],SPD_MOM=[1200,500,0];
function matchSpeed(){const v=LS.get("vs_speed");if(v!=null&&v!==""&&+v>=0&&+v<=2)return +v;return LS.get("vs_fast")==="1"?2:1}
const WR_N=["Düşük","Normal","Yüksek"],WR_M=[.7,1,1.35],WR_D=[.28,.43,.62],FC_B=[-4,0,6],FC_D=[-.08,0,.14];
function rallyDrain(){return Math.max(.12,(WR_D[S.wr]+FC_D[S.fc])*(1.25-S.st.kondisyon/200))}
/* ---------- Kritik an türleri ve mini oyun dağıtıcısı ----------
   Her an {r:"point"|"rally"|"lose", q:0..1, text, err, score} döndürür. */
const MOMENT_N={smac:"💥 Smaç",servis:"🏐 Servis",pas:"🎯 Pas",blok:"🛑 Blok",defans:"🤸 Manşet"};
const MOMENT_D={pas:"Smaççıya doğru çiz, gösterge yeşilken bırak.",blok:"Rakip smaça kalktı! Sürükle, zıplamak için bırak.",defans:"Smaç geliyor! Oyuncunu halkaya sürükle."};
async function playMoment(k,o){
  if(k==="smac"||k==="servis"){
    const R=await playShot(k,{lane:o.lane,pass:o.pass,recv3:o.recv3,stat:o.stat,diff:o.diff,clutch:o.clutch,matchPoint:o.matchPoint,opp:o.opp,me:o.me,theme:o.theme,sb:{a:o.a,b:o.b}});
    return{r:R.r,q:R.q!=null?R.q:R.r==="point"?1:R.r==="rally"?.5:0,text:R.text,err:!!R.err,score:R.score||1,type:R.type,replay:R.replay,recvBy:R.recvBy,target:R.target};
  }
  const R=await playMoment3(k,{pass:o.pass,stat:o.stat,diff:o.diff,clutch:o.clutch,matchPoint:o.matchPoint,opp:o.opp,me:o.me,theme:o.theme,sb:{a:o.a,b:o.b}});
  return{r:R.r,q:R.q!=null?R.q:R.r==="point"?1:R.r==="rally"?.5:0,text:R.text,err:!!R.err,score:R.score||(R.r==="point"?2:1),type:R.type};
}

/* FAZ 14 – TAKIM ARKADAŞI ETKİSİ
   us: ilk 6'nın (sen hariç) ortalama puanı takım gücünden ne kadar iyi/kötü → ralli olasılığına küçük katkı.
   setter: pasörünün pas puanı → smaç anında yeteneğine eklenen pas kalitesi (sen pasörsen yok).
   lib: liberonun defans puanı → manşet/defans anına küçük katkı.
   opBlock / opHit / opRecv: rakibin en iyi bloklayıcısı, hücumcusu ve karşılayıcısı → ilgili anın zorluğu. */
const effO=p=>p.o-(p.fat||0)*.15,effS=(p,k)=>p.st[k]-(p.fat||0)*.15; // yorgunluk (0–100) puanı en çok 15 düşürür
function teamFx(m,LN){
  const fem=S.gender==="Kadın",slot=momSlot(),out={us:0,op:0,set:0,lib:0,mom:{},setter:null,star:null};
  if(m.type==="milli")return out;
  try{
    const us=LN?LN.us:sixStats(m.me,fem,m.myS),op=LN?LN.op:sixStats(m.opp,fem,m.opS),mates=us.filter((_,i)=>i!==slot);
    /* takım etkisi: pozisyon ağırlıklı (pasör ×1.6, libero ×1.2), yorgunluk düşülmüş; uyum = takım ilişkisi */
    const PW=[1.6,1,1,1,1.2,1],wavg=(L,skip,base)=>{let t=0,c=0;L.forEach((p,i)=>{if(i===skip)return;t+=(effO(p)-base)*PW[i];c+=PW[i]});return c?t/c:0};
    out.us=clamp(wavg(us,slot,m.myS)*.5,-4,4);out.op=clamp(wavg(op,-1,m.opS)*.5,-4,4);
    if(slot!==0){out.setter=us[0];out.set=clamp((effS(us[0],"pas")-m.myS)*.3,-4,4)}
    if(slot!==4)out.lib=clamp(((effS(us[4],"defans")+effS(us[4],"manset"))/2-m.myS)*.2,-3,3);
    const best=k=>op.filter(p=>p.pos!=="Libero"||k==="defans"||k==="manset").sort((a,b)=>effS(b,k)-effS(a,k))[0];
    const bl=best("blok"),hi=best("smac"),rc=best("manset");
    out.mom={smac:clamp((effS(bl,"blok")-m.opS)*.3,-4,4),servis:clamp((effS(rc,"manset")-m.opS)*.3,-4,4),blok:clamp((effS(hi,"smac")-m.opS)*.3,-4,4),defans:clamp((effS(hi,"smac")-m.opS)*.3,-4,4),pas:0};
    out.star=[bl,hi].sort((a,b)=>b.o-a.o)[0];out.starK=out.star===bl?"blok":"smac";
  }catch(e){}
  return out;
}
/* FAZ 14 – MOLA VE OYUNCU DEĞİŞİKLİĞİ (FIVB salon kuralı)
   Her takımın set başına 2 molası ve 6 değişiklik hakkı var. Oyundan çıkan oyuncu aynı sette yalnız
   yerine giren oyuncunun yerine geri dönebilir. Libero değişimleri bu sayıya girmez (ayrı kural, arena3d).
   Yorgunluk: sahadaki her oyuncu her rallide yorulur (dayanıklılık yavaşlatır), kenardakiler dinlenir.
   Momentum: üst üste 3+ sayı alan takım ralli başına küçük bir üstünlük kazanır; mola bunu sıfırlar.
   Rakip (yapay zekâ): sen 3+ seri yakaladığında mola alır, çok yorulan oyuncusunu aynı pozisyondan değiştirir. */
const TO_MAX=2,SUB_MAX=6;
function lineup(m){
  const fem=S.gender==="Kadın",mk=(n,pow)=>{const six=sixStats(n,fem,pow),sq=squad(n,fem,pow);
    return{six:six.map(p=>({...p,fat:0})),bench:sq.filter(q=>!six.some(p=>p.n===q.n&&p.num===q.num)&&q.pos!=="Libero").map(p=>({...p,fat:0})),subs:0,to:0,pairs:{}}};
  const L={u:mk(m.me,m.myS),o:mk(m.opp,m.opS)};L.us=L.u.six;L.op=L.o.six;return L;
}
function lineReset(LN){[LN.u,LN.o].forEach(t=>{t.subs=0;t.to=0;t.pairs={};t.six.forEach(p=>p.fat=Math.max(0,p.fat-12));t.bench.forEach(p=>p.fat=Math.max(0,p.fat-12))})}
function lineTire(LN){[LN.u,LN.o].forEach(t=>{t.six.forEach((p,i)=>{p.fat=Math.min(100,p.fat+(i===4?.3:.55)*(1.35-p.st.day/100))});t.bench.forEach(p=>p.fat=Math.max(0,p.fat-.3))})}
const pKey=p=>p.n+"#"+p.num;
function canSub(t,slot,b){const out=t.six[slot];if(t.subs>=SUB_MAX||!b)return false;
  const back=t.pairs[pKey(b)];if(back)return back===pKey(out); // geri dönüş: yalnız yerine girenin yerine
  return!Object.values(t.pairs).includes(pKey(b))&&!t.pairs[pKey(out)+"_in"];}
function doSub(t,slot,b){const out=t.six[slot];t.subs++;t.six[slot]=b;t.bench=t.bench.filter(q=>q!==b).concat([out]);
  if(t.pairs[pKey(b)]===pKey(out)){delete t.pairs[pKey(b)];t.pairs[pKey(out)+"_in"]=1}else t.pairs[pKey(out)]=pKey(b);return out}

/* FAZ 13 – RALLİ DEVAMI
   Bir kritik an

/* FAZ 13 – RALLİ DEVAMI
   Bir kritik an "ralli" sonucuyla biterse top oyunda kalır. Topun kimde olduğu anın türünden gelir:
   smaç / servis / pas "ralli" → rakip topu karşıladı, onların hücumu gelir → bizim savunmamız (blok / manşet)
   blok / manşet "ralli"       → top bizde, hücuma kalkıyoruz → senin smaçın ya da pasın
   Sırada yine senin aksiyonun olma olasılığı: önceki dokunuşun kalitesi (q), yeteneğin, rakip gücü ve zincir
   uzunluğu (her halkada azalır, en çok RALLY_CHAIN.max ek dokunuş). Olmazsa ralliyi takım arkadaşların bitirir
   (eski olasılık modeli). Böylece uzun ralliler ara sıra oluşur, çoğu ralli kısa kalır; sonsuz döngü olamaz. */
const RALLY_CHAIN={base:.34,decay:.55,max:3}; // ayar: base = ilk devam olasılığı, decay = her halkadaki azalma, max = en çok ek dokunuş
function rallyNext(k,R,sv,diff,n){
  if(n>RALLY_CHAIN.max)return null;
  const ours=k==="blok"||k==="defans",q=R.q!=null?R.q:.5,w=POS[S.pos].m;
  const p=RALLY_CHAIN.base*Math.pow(RALLY_CHAIN.decay,n-1)*(ours?.6+q*.7:1.2-q*.5)*clamp(1+(sv-50)/220-diff/320,.7,1.25);
  if(Math.random()>=clamp(p,0,.8))return null;
  const keys=ours?["smac","pas"]:["blok","defans"];let tot=0;const a=keys.map(x=>{const v=(w[x]||0)+.03;tot+=v;return[x,v]});
  let r=Math.random()*tot;for(const[x,v]of a)if((r-=v)<=0)return{k:x,ours};return{k:keys[0],ours};
}
/* maçın büyüklüğü → tribün doluluğu, ev sahibi renkleri, ışık şovu */
/* FAZ 13 – takım → ev salonu: aynı takım her zaman aynı salonu kullanır (takım adından türetilir) */
const VENUES={};
function venueOf(team){
  const key=String(team);if(VENUES[key])return VENUES[key];
  const r=seedRng("salon|"+key),fl=VENUE_FLOORS[Math.floor(r()*VENUE_FLOORS.length)],[c1,c2]=teamColors(team);
  const dark=c=>{const h=new HexCol(c),l=h.r*.3+h.g*.59+h.b*.11;return l<70?"#3b4556":"#"+h.mul(l>200?.55:.72).hex()}; // koltuk: takım renginin koyusu, siyaha yakınsa gri
  return VENUES[key]={id:"ev-"+key,name:`${teamShort(team)} Spor Salonu`,court:fl.court,free:fl.free,wood:!!fl.wood,floor:fl.k,
    seat:dark(r()<.5?c1:c2),accent:c1,wallTint:c1,light:[.94,1,1.06][Math.floor(r()*3)],adShift:1+Math.floor(r()*9)};
}
/* basit renk yardımcı (THREE yokken de çalışır) */
function HexCol(hex){const n=parseInt(String(hex).replace("#",""),16)||0;this.r=n>>16&255;this.g=n>>8&255;this.b=n&255}
HexCol.prototype.mul=function(k){this.r=Math.round(this.r*k);this.g=Math.round(this.g*k);this.b=Math.round(this.b*k);return this};
HexCol.prototype.hex=function(){return[this.r,this.g,this.b].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,"0")).join("")};
function matchAtmos(m){
  const fc=n=>{const [a,b]=teamColors(n);return[a,a,b]},usHome=m.home!==false,fans=usHome?{home:fc(m.me),away:fc(m.opp)}:{home:fc(m.opp),away:fc(m.me)};
  if(m.type==="milli"||m.type==="kupa"||m.type==="tkupa")return{id:m.type+"|"+m.me+"|"+m.opp+usHome,fill:1,fans,usHome};
  const home=m.home!==false,host=home?m.me:m.opp,[c1]=teamColors(host);
  const tier={tr2:.42,tr1:.56,tr:.72,pl:.8,it:.86,br:.86,jp:.84}[S.lg]||.6;
  const fill=clamp(tier+(home?.08:0)+(m.opS>m.myS+2?.08:0)+S.hype/400+(S.week>=LEAGUE_WEEKS-2?.06:0)+(isRivalry(m.me,m.opp)?.25:0),.3,1); // FAZ 14: derbi
  const f=Math.round(fill*10)/10;
  const v=venueOf(host);
  return{id:`${f}|${m.me}|${m.opp}|${usHome}`,fans,usHome,fill:f,accent:c1,wallTint:c1,text:v.name,text2:String(host).toLocaleUpperCase("tr-TR"),court:v.court,free:v.free,wood:v.wood,seat:v.seat,light:v.light,adShift:v.adShift};
}
const MOM_TIER={tr2:-4,tr1:0,tr:4,pl:6,it:8,br:8,jp:7};
/* ---------- Maç ekranı: TV skorbordu + 3D yayın sahnesi (yoksa 2D kort) ---------- */
const MATCH_TIME={rally:2.6,moment:10.5,set:5,ff:1.5,intro:4}; // orta hız, sn (harness süre tahmini)
function abbr(n){return teamShort(n)} // FAZ 12: tüm ekranlarda tek kısa ad kuralı (kadro.js)
function countUp(el,to,ms=380){if(!el)return;const from=+el.textContent||0;if(from===to||reduceMotion()){el.textContent=to;return}const t0=performance.now();
  const f=now=>{const u=Math.min(1,(now-t0)/ms);el.textContent=Math.round(from+(to-from)*u);if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function matchView(m,onCourt){
  const spd=matchSpeed,three=use3D()&&a3init();
  const [c1]=typeof teamColors==="function"?teamColors(m.me):["#e30a17"],[c2]=typeof teamColors==="function"?teamColors(m.opp):["#1f6fbf"];
  app.innerHTML=`<div class="mtop"><div><b>${m.code||LEAGUES[S.lg].ab}</b><div class="dim small">${m.title}</div></div><div class="dim" id="sets">1. SET</div><button class="spd" id="ff"></button></div>
   <div class="tvsb" style="--c1:${c1};--c2:${c2}">
     <div class="tv-row me"><i class="sv" id="sv_me"></i><b class="tn">${abbr(m.me)}</b><span class="tv-s" id="st_me">0</span><span class="tv-p" id="pt_me">0</span></div>
     <div class="tv-row op"><i class="sv" id="sv_op"></i><b class="tn">${abbr(m.opp)}</b><span class="tv-s" id="st_op">0</span><span class="tv-p" id="pt_op">0</span></div>
     <div class="tv-side"><span id="setno">1. SET</span><span id="hist"></span><div id="rotz" class="rotz" title="Sahadaki bölgen"></div></div>
     <div id="tag" class="mtag"></div><b id="sc" class="tv-hidden">0 - 0</b>
   </div>
   ${three?`<div id="stage" class="mstage"><div class="gl-host"></div><div class="pflash" id="pflash"></div></div>`:`<canvas id="cv" width="360" height="150"></canvas>`}<div id="feed"></div>
   <div class="row dim small"><span id="me_st">${onCourt?"🟢 Sahadasın":"🪑 Yedektesin"}</span><button class="gy sm" id="hl">❓ Yardım</button></div>
   <div class="grid3 mctl"><button class="alt" id="wr"></button><button class="alt" id="fc"></button><button class="gr" id="dr"></button></div>
   ${m.type!=="milli"?`<div class="grid mctl mto"><button class="gy" id="to">⏸ Mola</button><button class="gy" id="sb">🔄 Değişiklik</button></div>`:""}
   <div class="ebar"><div class="bar e"><div id="meb"></div></div><span id="mev"></span></div>`;
  const upd=()=>{if(!$("#meb"))return;$("#meb").style.width=(S.energy/S.maxE*100)+"%";$("#mev").textContent=`⚡ Enerji ${Math.round(S.energy)}`;
    $("#wr").innerHTML=`💪 Çalışkanlık<br><b>${WR_N[S.wr]}</b>`;$("#fc").innerHTML=`🎯 Odak<br><b>${WR_N[S.fc]}</b>`;
    $("#dr").innerHTML=`⚡ İç<br><b>${S.cans} kutu</b>`;$("#dr").disabled=!canDrink()};
  $("#wr").onclick=()=>{S.wr=(S.wr+1)%3;snd("tick");upd()};$("#fc").onclick=()=>{S.fc=(S.fc+1)%3;snd("tick");upd()};
  $("#dr").onclick=()=>{drinkCan();upd()};upd();
  const spdUpd=()=>{const v=spd();$("#ff").innerHTML=`<b>${"▶".repeat(v+1)}</b><span>${SPD_N[v]}</span>`;$("#ff").className="spd s"+v};spdUpd();
  $("#ff").onclick=()=>{LS.set("vs_speed",String((spd()+1)%3));spdUpd();snd("tick")};
  $("#hl").onclick=()=>toast("⏱️ Sağ üstteki oklar maç hızıdır (Yavaş/Orta/Hızlı). 💪 Çalışkanlık daha çok kritik an getirir, 🎯 Odak mini oyunları kolaylaştırır – ikisi de enerji yakar. ⚡ İç ile enerji içeceği içersin.");
  let ctx=null;
  if(three){const host=$("#stage .gl-host");a3mount(host);setNetHeight(S.gender);setAtmos(matchAtmos(m));setTheme(m.type==="milli"?"milli":m.type==="kupa"||m.type==="tkupa"?"final":"normal");
    setupTeams(m.me,m.opp,S.gender==="Kadın",momSlot(),S.pos==="Libero");placeTeams("recv");tvCam(true);ballAt(0,BALL_R,2);meMarker(true);if(A3.theme&&A3.theme.fill>=.9)lightShow(4)}
  else{const cv=$("#cv");ctx=cv.getContext("2d");drawCourt(ctx,360,150)}
  snd("whistle");
  const crowdBase=clamp(.2+(typeof matchAtmos==="function"?matchAtmos(m).fill:.6)*.6,.25,.85);FAN.home=m.home!==false;FAN.t=0;crowdStart(crowdBase);
  let sA=0,sB=0,serving="me",sets=[0,0];
  const remount=()=>{try{scrollTo(0,0)}catch(e){}if(!three)return;const host=$("#stage .gl-host");if(host&&A3.cv.parentNode!==host){a3mount(host);setupTeams(m.me,m.opp,S.gender==="Kadın",momSlot(),S.pos==="Libero")}A3.me.group.visible=true;if(!A3.us[0].home)placeTeams("recv");tvCam(true);meMarker(true)};
  const V={
    three,
    toUpd(LN){const a=$("#to"),b=$("#sb");if(!a||!LN)return;const t=LN.u;a.innerHTML=`⏸ Mola <b>${TO_MAX-t.to}/${TO_MAX}</b>`;a.disabled=t.to>=TO_MAX;
      b.innerHTML=`🔄 Değişiklik <b>${SUB_MAX-t.subs}/${SUB_MAX}</b>`;b.disabled=t.subs>=SUB_MAX;a.onclick=()=>{V.onTO&&V.onTO(false);a.classList.add("wait");toast("⏸ Mola sıradaki sayıdan sonra")};
      b.onclick=()=>{V.onTO&&V.onTO(true);b.classList.add("wait");toast("🔄 Değişiklik sıradaki sayıdan sonra")};a.classList.remove("wait");b.classList.remove("wait")},
    onCourt(v){$("#me_st").textContent=v?"🟢 Sahadasın":"🪑 Yedektesin";if(three&&A3.me)A3.me.group.visible=true},
    score(a,b,sm,so,sv,setNo,win){
      const up=a>sA||b>sB;sA=a;sB=b;serving=sv;
      countUp($("#pt_me"),a);countUp($("#pt_op"),b);const e=$("#sc");if(e)e.textContent=`${a} - ${b}`;
      if(sets[0]!==sm||sets[1]!==so){sets=[sm,so];const h=$("#hist");if(h&&a+b>0)h.insertAdjacentHTML("beforeend",`<i>${a}-${b}</i>`)}
      $("#st_me")&&($("#st_me").textContent=sm);$("#st_op")&&($("#st_op").textContent=so);
      const sn=$("#setno");if(sn)sn.textContent=(Math.min(5,setNo)===5?"TIE-BREAK":Math.min(5,setNo)+". SET");const s=$("#sets");if(s)s.textContent=`Set ${Math.min(5,setNo)} • Setler: ${sm}-${so}`;
      $("#sv_me")&&$("#sv_me").classList.toggle("on",sv==="me");$("#sv_op")&&$("#sv_op").classList.toggle("on",sv!=="me");
      if(up&&win!=null){fanReact(win,.35+Math.min(.5,(a+b)/100));const row=$(win?".tv-row.me":".tv-row.op");if(row){row.classList.remove("flash");void row.offsetWidth;row.classList.add("flash")}
        const pf=$("#pflash");if(pf){pf.className="pflash "+(win?"w":"l");void pf.offsetWidth;pf.classList.add("on")}}
      if(three)setBoard(`${abbr(m.me)} ${a} - ${b} ${abbr(m.opp)}`,`SET ${sm}-${so}`);
    },
    /* dönüş bilgisi: kim servis atıyor, benim bölgem kaç (4 3 2 file önü, 5 6 1 arka hat) */
    turn(turned){const e=$("#rotz");if(!e)return;const z=rotPos(momSlot(),MROT.me);
      e.innerHTML=[4,3,2,5,6,1].map(k=>`<i class="${k===z?"me":""}${k===1&&serving==="me"?" sv":""}">${k}</i>`).join("");if(turned){e.classList.remove("spin");void e.offsetWidth;e.classList.add("spin")}},
    tag(t){if(three&&t==="MATCH POINT")lightShow(3);const e=$("#tag");if(e){e.textContent=t||"";e.className="mtag"+(t?" on":"")+(t==="MATCH POINT"?" mp":"")}document.body.classList.toggle("goldedge",!!t)},
    log(t,cls="",a=sA,b=sB,raw){const f=$("#feed");if(!f)return;const d=document.createElement("div");d.className="fr "+cls;d.innerHTML=`<span>${raw?"":cls==="us"?`${a+1}-${b}`:cls==="op"?`${a}-${b+1}`:`${a}-${b}`}</span><b>${t}</b>`;f.prepend(d);while(f.children.length>(three?4:7))f.lastChild.remove()},
    async ffCard(a,b,setNo,tb){
      const o=document.createElement("div");o.className="ffcard";o.innerHTML=`<div><small>${tb?"TIE-BREAK":setNo+". SET"}</small><b>Setin ilk bölümü: ${a}-${b}</b><span>${tb?"15'e kim önce ulaşacak?":"Son düzlük!"}</span></div>`;
      document.body.appendChild(o);o.onclick=()=>o.remove();await sleep([1700,1300,700][spd()]);o.remove();
    },
    async rallyOn(ours,n){snd("tick");floatText(n>=2?"🔥 UZUN RALLİ!":"↻ Ralli sürüyor!",ours?"#5be38a":"#ffd23f");crowdSet(Math.min(1,crowdBase+.15*n),.4);
      const e=$("#tag");if(e&&n>=2){e.textContent=`UZUN RALLİ • ${n+1}. DOKUNUŞ`;e.className="mtag on"}await sleep([900,600,350][spd()])},
    async preMoment(k,clutch){
      // kritik an girişi: ekran kararır, sinematik bantlar, "⚡ KRİTİK AN", ses yavaşlar
      const o=document.createElement("div");o.className="clutchin"+(clutch?" gold":"");o.innerHTML=`<div class="cb t"></div><div class="cb b"></div><b>${clutch?"⚡ KRİTİK AN":MOMENT_N[k].replace(/^\S+\s/,"")}</b>`;
      document.body.appendChild(o);if(clutch){snd("clutch");vib([30,60,30])}else crowdSet(Math.max(crowdBase,.7),.5)
      await sleep(clutch?[800,600,300][spd()]:[380,240,120][spd()]);o.remove();
    },
    async afterMoment(win){if(win)snd("point");fanReact(win,.9);crowdSet(crowdBase,2);const sp=spd();
      if(three){remount();await rally3D(serving==="me",win,sp,true)}
      else{await animBall(ctx,360,150,serving==="me",win,SPD_ST[sp])}
      if(SPD_MOM[sp])await sleep(SPD_MOM[sp])},
    async rally(sv,win,say){const sp=spd();
      if(!three)say&&say(null);
      if(three){const X={onEnd:say};await rally3D(sv==="me",win,sp,false,X);if(!X.end)say&&say(null);await sleep([700,200,60][sp])}
      else{await animBall(ctx,360,150,sv==="me",win,SPD_ST[sp]);await sleep(SPD_GAP[sp])}},
    energy:upd,
    async setBreak(a,b,sm,so,st){await msg("Set Bitti",`${a>b?"✅ Seti aldınız":"❌ Seti kaybettiniz"}: <b>${a}-${b}</b> • Setler <b>${sm}-${so}</b>${S._onCourt?`<br><span class="dim">Senin katkın: ${st.contrib} sayı • ${st.errs} hata • ⚡ Enerji ${Math.round(S.energy)}</span>`:""}`,"Sonraki Set");if(three)remount()},
    async end(won){document.body.classList.remove("goldedge");if(three&&won)lightShow(5);FAN.t=0;fanReact(won,1);crowdStop(3);if(three){A3.us&&A3.us.forEach(p=>p.play(won?"cheer":"sad"));A3.them&&A3.them.forEach(p=>p.play(won?"sad":"cheer"));crowdCheer(4,won);await sleep(1500);meMarker(false);a3unmount()}}
  };
  V.score(0,0,0,0,serving,1);
  V.log("Hakem düdüğü çaldı! Maç başlıyor.","gr");
  if(m.type==="lig"&&isRivalry(m.me,m.opp)){V.log("🔥 Ezeli rekabet! Tribünler ayakta.","gr",0,0,true);setTimeout(()=>{chant(m.home!==false?m.me:m.opp,"derby",1)},1200)}
  return V;
}
/* ralli yazısı: 3D'de gerçekten ne olduysa onu söyler (X.end: kill | stuff | out) */
function rallyText(win,X){
  if(!X||!X.end)return win?pick(["Takımın güzel bir ralliyi kazandı.","Sayı bizim!","Takım arkadaşın bitirdi."]):pick(["Rakip sayıyı aldı.","Rakip smacı yerini buldu."]);
  const who=X.hit&&X.hit.pname?X.hit.pname+" ":"",w=X.att.k==="opp"?"PÇ'den":X.att.k==="out"?"köşeden":X.att.k==="mid"?"ortadan hızlı":"pipe'tan";
  if(X.end==="kill")return win?`${who||"Takımın "}${w} vurdu, sayı!`:`Rakip ${w} sayıyı buldu.`;
  if(X.end==="stuff")return win?`${X.blk&&X.blk.pname?X.blk.pname+" ile blok":"Blok"} sayısı!`:"Rakip blok topu geri çevirdi.";
  return win?"Rakip smacı auta vurdu, sayı bizim.":`${who}${w} vurdu ama top auta gitti.`;
}
/* ---------- 3D ralli (yayın kamerası) ---------- */
function tvCam(reset){if(!A3.ready)return;if(reset)camSet([0,10.4,17.6],[0,0,.1],49);A3.camCtl.bob=0}
function meMarker(on){
  if(!A3.ready)return;
  if(!M3.meRing){const m=new THREE.Mesh(new THREE.RingGeometry(.42,.52,28),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.9,depthWrite:false}));m.rotation.x=-Math.PI/2;A3.scene.add(m);M3.meRing=m;
    a3tick(()=>{if(M3.meRing.visible&&A3.me){M3.meRing.position.set(A3.me.group.position.x,.03,A3.me.group.position.z)}})}
  M3.meRing.visible=!!on;
}
function moveTo(p,x,z,dur,after="idle"){const x0=p.group.position.x,z0=p.group.position.z,D=Math.hypot(x-x0,z-z0);if(D<.12)return Promise.resolve();const back=(z-z0)*(p.side||1)>0&&D<2.2;
  if(!back)p.lookAt(x,z);p.play(back||D<1?"defmove":"run",{loop:true,speed:clamp(D/dur/3.2,.7,1.7)});let t=0;
  return new Promise(r=>{const off=a3tick(sdt=>{t+=sdt;const u=Math.min(1,t/dur),k=ease(u);p.group.position.x=x0+(x-x0)*k;p.group.position.z=z0+(z-z0)*k;if(u>=1){off();p.group.rotation.y=p.side>0?0:Math.PI;after&&p.play(after,{from:Math.random()*.5});r()}})})}
function ballArc(A,B,h,dur,spin=6){let t=0;return new Promise(r=>{const off=a3tick(sdt=>{t+=sdt;const u=Math.min(1,t/dur),p=arcPos(A,B,h,u);ballAt(p.x,Math.max(BALL_R,p.y),p.z,spin,sdt);if(u>=1){off();r()}})})}
/* oyuncular dizilişe yürüyerek döner (ışınlanma yok) */
function settle(mode,dur,usServe,only){return Promise.all([[A3.us,1],[A3.them,-1]].filter(([T])=>!only||T===only).flatMap(([T,s])=>T.map((p,i)=>{const[x,z]=formSpot(s,i,mode,usServe);return moveTo(p,x,z,dur)})))}
/* rallideki hücum türleri (hücum eden takımın kendi gözünden; i: vuran oyuncu) */
const RALLY_ATT=[{k:"out",w:.36,i:1,x:-3.3,z:.55,h:1.5,T:1.2,ry:-.4},{k:"mid",w:.24,i:2,x:-.45,z:.5,h:.3,T:.6,ry:0},{k:"opp",w:.2,i:3,x:3.2,z:.55,h:1.4,T:1.15,ry:.32},{k:"pipe",w:.2,i:5,x:-.5,z:2.3,h:1.0,T:1.0,ry:-.05}];
/* sv: bizim servis mi; win: sayıyı biz mi aldık; sp: hız; short: kritik an sonrası (sadece kutlama) */
async function rally3D(usServe,win,sp,short,X={}){
  if(!A3.ready||!A3.us)return;
  const S1=usServe?1:-1,srvT=usServe?A3.us:A3.them,rcvT=usServe?A3.them:A3.us,R=-S1,offs=[],tick=f=>{const o=a3tick(f);offs.push(o);return o},base=S1>0?0:Math.PI;
  if(!short){
    // servis öncesi rotasyon dizilişi (side-out sonrası oyuncular saat yönünde bir yer kaymış olur)
    if(sp===2)placeTeams("rot",usServe);else{await settle("rot",sp?.45:.8,usServe);if(sp===1){await a3wait(.12);await settle("recv",.35,usServe)}}
    const st=rcvT[0],SP={x:R*1.0,y:2.55,z:R*.8};
    if(sp===0){
      // servis (float ya da zıplayarak) → karşılama → pasör. Servisi 1 numaralı pozisyondaki oyuncu atar.
      const type=Math.random()<.5?"jump":"float",srv=rotServer(srvT,usServe?MROT.me:MROT.op),B={x:S1*2.4,y:type==="jump"?3.0:2.55,z:S1*9.3},Tc=CLIPS[type==="jump"?"jumpserve":"serve"].hit,pl=servePlan(srv,B,Tc,base,type);let t=0;
      settle("recv",Tc*.8,usServe,rcvT); // karşılayanlar atış sırasında görev yerlerine geçer
      const o=tick(s=>{t+=s;pl.tick(t);if(t<Tc)tossBall(pl,B,Tc,t,s)});await a3wait(Tc);snd("hit");
      srvT.forEach((p,i)=>{if(p===srv)return;const[x,z]=formSpot(S1,i,"recv");moveTo(p,x,z,.95)});
      setTimeout(()=>{const i=srvT.indexOf(srv),[x,z]=formSpot(S1,i,"recv");moveTo(srv,x,z,1.0)},720);
      const r1=rcvT[4],D={x:r1.group.position.x+rnd(-.8,.8),y:.8,z:r1.group.position.z+R*rnd(-.6,.4)},T=type==="jump"?.85:1.15;offs.push(digTo(r1,D,T));
      setTimeout(()=>o(),700);await ballArc(B,D,type==="jump"?.7:1.9,T,8);snd("hit");
      st.group.rotation.y=(R>0?0:Math.PI)+1.0*(R>0?1:1);const q=reachFor(st,"set",SP,st.group.rotation.y);moveTo(st,q.x,q.z,.7,null).then(()=>{st.group.rotation.y=(R>0?0:Math.PI)+1.0});
      await ballArc(D,SP,2.1,1.0);
    }else{st.group.rotation.y=(R>0?0:Math.PI)+1.0;const q=reachFor(st,"set",SP,st.group.rotation.y);st.group.position.set(q.x,0,q.z);ballAt(SP.x,SP.y,SP.z)}
    // pas → smaç: sol kanat, orta hızlı, sağ kanat ya da pipe
    let r=Math.random(),A=RALLY_ATT[0];for(const a of RALLY_ATT){if((r-=a.w)<=0){A=a;break}}
    const hit=rcvT[A.i];X.att=A;X.hit=hit;const C={x:R*A.x,y:A3.netH+.66,z:R*A.z},ry=(R>0?0:Math.PI)+A.ry;
    const front=srvT.slice(0,3).sort((a,b)=>Math.abs(a.group.position.x-C.x)-Math.abs(b.group.position.x-C.x)),u=Math.random();
    const nB=A.k==="mid"?(u<.65?1:2):A.k==="pipe"?(u<.3?1:u<.8?2:3):(u<.25?1:u<.88?2:3);
    if(sp<2){
      const pre=Math.max(0,CLIPS.spike.hit+.4-A.T),plan=spikePlan(hit,C,pre+A.T,ry,{lead:.4});let t=0,setP=false;
      tick(s=>{t+=s;plan(t);if(!setP&&t>=pre-CLIPS.set.hit){setP=true;st.play("set",{from:Math.max(0,CLIPS.set.hit-pre+t)})}});
      // diğer ön oyuncu yem koşusu
      const dec=rcvT[A.i===2?1:2],dA=RALLY_ATT[A.i===2?0:1],dp=spikePlan(dec,{x:R*dA.x,y:C.y-.1,z:R*dA.z},pre+.75,(R>0?0:Math.PI)+dA.ry,{lead:.3});tick(()=>dp(t));
      // savunan takımın bloğu: en yakın 1–3 oyuncu yan yana
      const near=front.slice(0,nB).sort((a,b)=>a.group.position.x-b.group.position.x);
      near.forEach((p,i)=>{const x=clamp(C.x+(i-(nB-1)/2)*.76,-4.3,4.3),x0=p.group.position.x,z0=p.group.position.z,jh=blockJump(p,.4);let j=0;p.group.rotation.y=base;p.play("shuffle",{loop:true});
        tick(()=>{const v=clamp((t-pre*.6)/Math.max(.3,A.T+pre*.4-.5),0,1);p.group.position.x=x0+(x-x0)*ease(v);p.group.position.z=z0+(S1*.5-z0)*ease(v);if(!j&&t>=pre+A.T-.5){j=1;p.play("block",{from:.12,jh})}})});
      if(pre)await a3wait(pre);await ballArc(SP,C,A.h,A.T);
    }else ballAt(C.x,C.y,C.z);
    snd("spike");impactFX(C.x,C.y,C.z,.8);
    // sonuç: hücum eden (karşılayan) takım kazanırsa top karşıya düşer
    const attWin=(win&&!usServe)||(!win&&usServe);
    if(attWin){X.end="kill";const L={x:clamp(C.x*-.3+rnd(-3,3),-4.1,4.1),y:BALL_R,z:S1*rnd(4,8.4)},T=sp===2?.3:.4;
      const df=srvT.slice(3).sort((a,b)=>Math.hypot(a.group.position.x-L.x,a.group.position.z-L.z)-Math.hypot(b.group.position.x-L.x,b.group.position.z-L.z))[0],g=df.group.position;
      if(sp<2)offs.push(digTo(df,{x:g.x+(L.x-g.x)*.75,y:.4,z:g.z+(L.z-g.z)*.75},T+.05,true));
      await ballArc(C,L,.1,T,14);snd("bounce");camShake(.03,.2);X.onEnd&&X.onEnd(X);celebrate(win,sp,short);await ballArc(L,{x:L.x*1.1,y:BALL_R,z:L.z+S1*2},.45,.45)}
    else if(sp===2||Math.random()<.55){X.end="stuff";X.blk=front[0];const L={x:C.x+rnd(-.8,.8),y:BALL_R,z:R*rnd(1,2.5)},N={x:C.x,y:A3.netH+.4,z:S1*.2};await ballArc(C,N,.02,.1);snd("hit");impactFX(N.x,N.y,N.z,.7);await ballArc(N,L,.15,.4);camShake(.03,.2)}
    else{X.end="out";const L={x:clamp(C.x*1.6,-7,7),y:BALL_R,z:S1*rnd(9.8,11.2)};await ballArc(C,L,.3,.52,12)}
  }
  if(X.end!=="kill"){X.onEnd&&X.onEnd(X);celebrate(win,sp,short)}
  await a3wait([.95,.55,.25][sp]);offs.forEach(f=>f());
}
/* kutlama: sayıyı alan takım ortada toplanır, taraftarı ayağa kalkar */
function celebrate(win,sp,short){
  const wT=win?A3.us:A3.them,lT=win?A3.them:A3.us,wS=win?1:-1,hd=[.95,.55,.25][sp];
  wT.forEach((p,i)=>{if(sp===2||short){p.play(i%2?"cheer":"fist");return}const a=i/6*Math.PI*2,x=Math.cos(a)*1.15,z=wS*3.6+Math.sin(a)*1.15;moveTo(p,p.group.position.x+(x-p.group.position.x)*.7,p.group.position.z+(z-p.group.position.z)*.7,hd*.75,null).then(()=>{p.lookAt(0,wS*3.6);p.play(i%2?"cheer":"fist")})});
  lT.forEach((p,i)=>p.play(i%3===0?"sad":i%3===1?"clap":"stand"));
  fanReact(win,short?.8:.6);
}

/* ---------- Set kuralları (gerçek voleybol) ----------
   5 set, 3 kazanan alır. Set 25 sayı, 5. set 15 sayı, 2 fark gerekir.
   Sonsuz uzamasın diye 35'e (tie-break'te 25'e) ilk ulaşan seti alır.
   "Set hızlı ileri sarma": setin ilk bölümü anında simüle edilir, önde olan takım
   FF_START civarına (16–18) gelince oynanabilir kısım başlar. Tie-break FF_TB civarından başlar. */
const FF_START=17,FF_TB=8,SET_PTS=25,TB_PTS=15,SET_CAP=35,TB_CAP=25;
function setTarget(tb){return tb?TB_PTS:SET_PTS}
function setOver(a,b,tb){const t=setTarget(tb),c=tb?TB_CAP:SET_CAP,m=Math.max(a,b);return(m>=t&&Math.abs(a-b)>=2)||m>=c}
/* sıradaki sayıyı alırsa seti kazanacak takım: "me" | "op" | null (ikisi birden olamaz) */
function setPointFor(a,b,tb){if(setOver(a+1,b,tb))return"me";if(setOver(a,b+1,tb))return"op";return null}
async function playMatch(m){
  const starAdj=m.type==="milli"?0:Math.max(0,starLv()-2)*1.5;
  /* FAZ 14: takım arkadaşları ve rakip oyuncular (kadro.js sixStats). Etkiler küçük ve sınırlı (±3–4). */
  const LN=m.type==="milli"?null:lineup(m);let TM=teamFx(m,LN);
  const diffBase=m.opS+starAdj-m.myS+DIFF_OFF[diffLv()];let diff=clamp(diffBase-TM.us+TM.op,-30,40);
  const reFx=()=>{TM=teamFx(m,LN);diff=clamp(diffBase-TM.us+TM.op,-30,40)};
  let run=0,wantTO=false,toBoost=0; // run: + bizim seri, - rakibin serisi
  const tmB=k=>k==="smac"?TM.set:k==="defans"?TM.lib:0; // pasör / libero katkısı
  /* FAZ 14: manşet kalitesi (0–1). Önceki dokunuş senin manşetinse onun kalitesi; yoksa karşılayan takım arkadaşının
     manşet/savunma puanı rakibin servis/hücum puanına karşı. Rakip servisçi zorluğa göre zayıf karşılayıcını hedefler. */
  const passQ=prev=>{
    if(prev&&prev.k==="defans")return{q:clamp((prev.R.q??.5)*.85+rnd(-.1,.1),0,1),by:null};
    if(prev&&prev.k==="blok")return{q:clamp(.45+rnd(-.2,.2),0,1),by:null};
    if(!LN)return null;
    const us=LN.us,me=us[momSlot()],rc=[us[1],us[4],us[5]].filter(p=>p!==me);
    const tgt=serving==="op"&&Math.random()<[.35,.6,.8][diffLv()],r=tgt?rc.slice().sort((x,y)=>effS(x,"manset")-effS(y,"manset"))[0]:pick(rc);
    const edge=serving==="op"?effS(r,"manset")-Math.max(...LN.op.map(p=>effS(p,"servis"))):effS(r,"defans")-Math.max(...LN.op.map(p=>effS(p,"smac")));
    return{q:clamp(.62+edge/60+rnd(-.3,.3),0,1),by:r};
  };
  /* FAZ 14: tezahürat tetikleyicileri – seri (3+), set sayısı, geri dönüş; derbide daha sık. Ev sahibi tribünü daha yüksek sesli. */
  const derby=m.type==="lig"&&isRivalry(m.me,m.opp);let lowest=0;
  const fanChant=(win,a,b,tb)=>{lowest=Math.min(lowest,a-b);const myFans=m.home!==false?1:.55,opFans=m.home!==false?.5:1,team=win?m.me:m.opp,v=win?myFans:opFans;
    const sp=setPointFor(a,b,tb);let k=null;
    if(win&&lowest<=-4&&a>=b){k="comeback";lowest=0}else if(sp&&(sp==="me")===win)k="set";else if(Math.abs(run)>=3&&Math.sign(run)===(win?1:-1))k=derby?"derby":"run";
    if(k&&(derby||Math.random()<.75))chant(team==="🇹🇷 Türkiye"?"Türkiye":team,k,v)};
  const recv3=()=>LN?[LN.op[1],LN.op[4],LN.op[5]].map(p=>({n:p.n,man:Math.round(effS(p,"manset"))})):null;
  // kritik an zorluğu: lig kademesi + maçın önemi (üst liglerde bloklar/savunmalar daha hızlı ve uzun)
  let momDiff=clamp(diff+(MOM_TIER[S.lg]||0)+(m.type==="milli"?6:m.type==="kupa"||m.type==="tkupa"?3:0)+DIFF_MOM[diffLv()],-30,40);
  let onCourt=true,benchEntry=0;
  if(m.type!=="milli"&&Math.random()<benchChance()){
    onCourt=false;
    await msg("🪑 Yedek Kulübesi",`Antrenör bu maçta seni <b>yedekte</b> başlatıyor.<br><span class="dim">${S.rel.hoca<42?"Antrenörle aran iyi değil.":formAvg()<6.2?"Son maçlardaki formun düşük.":S.energy<25?"Çok yorgunsun.":"Rotasyon kararı."}</span>`,"Kulübeye otur");
    benchEntry=Math.random()<.4+S.rel.takim/300?ri(1,3):0;
  }
  S._onCourt=onCourt;
  const V=matchView(m,onCourt);
  const energyBefore=S.energy;
  const moodB=(S.mood-50)/1600,homeB=m.home?.02:0,rage=S.rage?.04:0;let setForm=0;
  let setsMe=0,setsOp=0,contrib=0,errs=0,aces=0,blocks=0,digs=0,assists=0,setStar=0,clutchW=0,moments=0,rally=0,serving=Math.random()<.5?"me":"op";
  let ffRallies=0,simM=0,simC=0,simE=0,best=null;const setScores=[];
  const w=POS[S.pos].m,firstSv=serving;
  /* o anki dönüşe göre: servis yalnız 1 numaradayken, blok yalnız ön hattayken. Orta oyuncu arka hatta yerini liberoya
     bırakır, bu yüzden onun anları hep ön hattan sayılır. */
  const slot=momSlot(),myZone=()=>rotPos(slot,MROT.me),myFront=()=>slot===2||[2,3,4].includes(myZone()),myServe=()=>serving==="me"&&myZone()===1&&w.servis>0;
  const momChance=()=>myServe()?.8:momentRate()*libBoost*WR_M[S.wr]*.9;
  /* rotasyon: servisi karşılayan takım sayıyı alırsa servisi kazanır ve saat yönünde bir yer döner */
  /* FAZ 14: libero ön hatta geçince ikinci orta oyuncu girer (3D'de arena3d liberoSync gösterir; burada maç akışına yazılır).
     Sen liberoysan ve ön hattaysan kenardasın: o rallilerde kritik an gelmez. */
  let libWas=false;const libName=()=>{try{const six=startingSix(m.me,S.gender==="Kadın");return momSlot()===4?adS(S.name):six[4].n}catch(e){return"Libero"}};
  const libCheck=()=>{if(m.type==="milli")return;const f=libFront(1);if(f===libWas)return;libWas=f;
    if(!ffNow)V.log(f?`🔄 Libero değişimi: ${libName()} kenara, orta oyuncu ön hatta`:`🔄 Libero değişimi: ${libName()} arka hatta geri döndü`,"gr",undefined,undefined,true)};
  const libBoost=S.pos==="Libero"&&m.type!=="milli"?1.85:1; // libero yalnız arka hattayken oynar: o rallilerde an daha sık
  const meBenchLib=()=>S.pos==="Libero"&&m.type!=="milli"&&libFront(1);
  let ffNow=false;
  const sideOut=win=>{if(win&&serving!=="me")MROT.me=(MROT.me+1)%6;else if(!win&&serving==="me")MROT.op=(MROT.op+1)%6;libCheck();
    run=win?Math.max(1,run+1):Math.min(-1,run-1);if(toBoost>0)toBoost--;if(LN){lineTire(LN);if(rally%6===0)reFx()}};
  /* yapay zekâ kararları: rakip mola ve değişiklik, kendi antrenörün yorgunluk değişikliği (sen yapmazsan) */
  const aiBench=(t,side,who)=>{let best=null;t.six.forEach((p,i)=>{if(i===4||(side>0&&i===momSlot()))return;if(p.fat<45)return;
      const b=t.bench.filter(q=>q.pos===p.pos&&canSub(t,i,q)).sort((x,y)=>effO(y)-effO(x))[0];if(b&&effO(b)>effO(p)-2&&(!best||p.fat>best[1].fat))best=[i,p,b]});
    if(!best)return;const[i,p,b]=best;doSub(t,i,b);if(V.three)a3sub(side,i,b);reFx();if(!ffNow)V.log(`🔄 ${who} değişiklik: ${b.n} girdi, ${p.n} çıktı (yorgunluk)`,"gr",undefined,undefined,true)};
  const aiTurn=()=>{if(!LN)return;
    if(run>=3&&LN.o.to<TO_MAX&&Math.random()<.55){LN.o.to++;run=0;toBoost=0;if(!ffNow)V.log(`⏸ ${shortN(m.opp)} mola aldı (serini bozmak için)`,"op",undefined,undefined,true)}
    if(Math.random()<.08)aiBench(LN.o,-1,shortN(m.opp));if(Math.random()<.04)aiBench(LN.u,1,"Antrenörün");};
  /* kullanıcının molası: kısa taktik bilgisi + isteğe bağlı değişiklik. Mola: rakip serisi sıfırlanır, sonraki 3 ralli küçük
     odak üstünlüğü, sahadakilerin yorgunluğu biraz azalır, senin enerjin +3. Değişiklik molasız da yapılabilir (Değişiklik düğmesi). */
  async function timeoutMenu(subOnly){
    const t=LN.u;
    if(!subOnly){t.to++;run=0;toBoost=3;t.six.forEach(p=>p.fat=Math.max(0,p.fat-8));if(onCourt)setE(3);V.energy();snd("whistle");
      V.log(`⏸ ${shortN(m.me)} mola aldı (${t.to}/${TO_MAX})`,"us",undefined,undefined,true)}
    for(;;){
      const tired=t.six.map((p,i)=>({p,i})).filter(x=>x.i!==4&&x.i!==momSlot()).sort((x,y)=>y.p.fat-x.p.fat)[0];
      const tip=TM.star?`Rakipte dikkat: <b>${TM.star.n}</b> (${PSTAT_N[TM.starK]} ${TM.star.st[TM.starK]}).`:"";
      const ch=await menuModal(subOnly?"🔄 Oyuncu Değişikliği":"⏸ Mola",`${subOnly?"":`Antrenör: “Sakin olun, kendi oyunumuzu oynayalım.” ${tip}<br>`}<span class="dim small">Değişiklik hakkı: ${SUB_MAX-t.subs}/${SUB_MAX} • En yorgun: ${tired?`${tired.p.n} (%${Math.round(tired.p.fat)})`:"-"}</span>`,
        [{t:"🔄 Oyuncu değiştir",sub:"Sahadaki bir oyuncunun yerine kenardan aynı pozisyonda birini al",dis:t.subs>=SUB_MAX},{t:"▶️ Maça dön"}]);
      if(ch!==0)return;
      const slots=t.six.map((p,i)=>({p,i})).filter(x=>x.i!==4&&x.i!==momSlot());
      const si=await menuModal("Kim çıksın?","Yorgunluk yüzde olarak; genel puan yorgunlukla düşer.",slots.map(x=>({t:`${x.p.n} • ${x.p.pos}`,sub:`Genel ${Math.round(effO(x.p))} • yorgunluk %${Math.round(x.p.fat)}`})));
      if(si<0||si>=slots.length)continue;const{p:outP,i:slot}=slots[si];
      const cands=t.bench.filter(q=>q.pos!=="Libero").sort((x,y)=>(y.pos===outP.pos)-(x.pos===outP.pos)||effO(y)-effO(x));
      const bi=await menuModal(`${outP.n} yerine kim girsin?`,"Aynı pozisyondaki oyuncular üstte. Farklı pozisyon hücum düzenini zayıflatır.",
        cands.map(q=>({t:`${q.n} • ${q.pos}`,sub:`Genel ${Math.round(effO(q))} • ${PSTAT_N[PSTAT_TOP[q.pos][0]]} ${q.st[PSTAT_TOP[q.pos][0]]}${q.pos!==outP.pos?" • farklı pozisyon":""}${canSub(t,slot,q)?"":" • kural gereği giremez"}`,dis:!canSub(t,slot,q)})));
      if(bi<0||bi>=cands.length)continue;const inP=cands[bi];
      if(inP.pos!==outP.pos)inP.fat=Math.max(inP.fat,30); // pozisyon dışı oyuncu: verim düşük (yorgunluk gibi işler)
      doSub(t,slot,inP);if(V.three)a3sub(1,slot,inP);reFx();snd("tick");
      V.log(`🔄 Değişiklik: ${inP.n} girdi, ${outP.n} çıktı (${t.subs}/${SUB_MAX})`,"us",undefined,undefined,true);
      if(subOnly)return;
    }
  }
  V.onTO=sub=>{if(!LN)return;if(sub){if(LN.u.subs<SUB_MAX)wantTO="sub";return}if(LN.u.to<TO_MAX)wantTO=true};
  function pickMoment(){
    if(myServe()&&Math.random()<.9)return"servis";
    const keys=serving==="me"?["smac","pas"]:myFront()?["blok","defans","smac"]:["defans","smac"];
    let tot=0;const a=keys.map(k=>{const v=(w[k]||0)+.03;tot+=v;return[k,v]});
    let r=Math.random()*tot;for(const[k,v]of a){if((r-=v)<=0)return k}return keys[0];
  }
  /* tek ralli kazanma olasılığı: gerçek voleybolda iki takım arasındaki fark ralli başına küçüktür (≈%40–60), set boyunca birikir */
  const pBase=()=>{const eP=onCourt?(S.energy-45)/900-(S.energy<=0?.04:0):0;const mo=Math.abs(run)>=3?Math.sign(run)*.025:0;return clamp(.5-diff/260+eP+moodB+homeB+setForm+mo+(toBoost>0?.03:0)+(S.scout&&rally<=8?.05:0),.3,.7)};
  /* setin hızlı ileri sarılan bölümü: aynı olasılık modeli, senin katkın yarı oranda ve otomatik */
  function simRally(){
    rally++;ffRallies++;let p=pBase(),win;
    if(onCourt&&!meBenchLib()&&Math.random()<momChance()*.5){
      const k=pickMoment(),sv=clamp(est(k)+FC_B[S.fc]-(S.energy<=0?8:0)+tmB(k)-(TM.mom[k]||0),1,99);
      simM++;const ok=Math.random()<clamp(.36+(sv-50)/120-diff/220,.12,.82);
      if(ok){win=true;simC++;contrib++;if(k==="servis"&&Math.random()<.45)aces++;if(k==="blok")blocks++;if(k==="defans")digs++;if(k==="pas")assists++}
      else{win=Math.random()<p*.5;if(Math.random()<.4){simE++;errs++}}
    }else win=Math.random()<p;
    if(onCourt)setE(-rallyDrain()*.35);
    sideOut(win);serving=win?"me":"op";aiTurn();return win;
  }
  while(setsMe<3&&setsOp<3){
    const tb=setsMe+setsOp===4,setNo=setsMe+setsOp+1;
    let a=0,b=0,clutchThisSet=0,setC=0;setForm=rnd(-.04,.04);MROT.me=ri(0,5);MROT.op=ri(0,5);
    if(setNo>1)serving=tb?(Math.random()<.5?"me":"op"):(setNo%2?firstSv:firstSv==="me"?"op":"me"); // her set ilk servis el değiştirir
    if(LN){lineReset(LN);reFx()}run=0;toBoost=0;V.toUpd&&V.toUpd(LN);
    if(!onCourt&&benchEntry&&setsMe+setsOp>=benchEntry){onCourt=true;S._onCourt=true;V.onCourt(true);await msg("🔄 Oyuna Giriyorsun!","Antrenör seni işaret etti: \"Hadi, göster kendini!\"","Sahaya koş!");}
    // hızlı ileri sarma
    const ffTo=tb?FF_TB+ri(-1,0):FF_START+ri(-1,1);
    libWas=false;ffNow=true;while(Math.max(a,b)<ffTo){simRally()?a++:b++}ffNow=false;libWas=libFront(1);
    V.score(a,b,setsMe,setsOp,serving,setNo);
    V.turn&&V.turn(false);await V.ffCard(a,b,setNo,tb);
    while(true){
      rally++;
      if(wantTO&&LN){const sub=wantTO==="sub";wantTO=false;await timeoutMenu(sub);V.toUpd(LN)}
      const p=pBase();
      const sp=setPointFor(a,b,tb),setPoint=!!sp;
      const matchPoint=sp&&((sp==="me"&&setsMe===2)||(sp==="op"&&setsOp===2));
      V.tag(matchPoint?"MATCH POINT":setPoint?"SET POINT":null,sp);
      let moment=onCourt&&!meBenchLib()&&(Math.random()<momChance()||(setPoint&&clutchThisSet<2&&Math.random()<.75));
      const clutch=onCourt&&setPoint&&moment;
      if(clutch)clutchThisSet++;
      let win=null;
      if(moment){
        /* FAZ 13 – RALLİ DEVAMI: an "ralli sürüyor" biterse top oyunda kalır; sıradaki aksiyonda yine sen varsın (rallyChain) */
        const chain=[];let k=pickMoment(),R=null,sv=0;
        for(;;){
          moments++;sv=clamp(est(k)+FC_B[S.fc]-(S.energy<=0?8:0)+tmB(k),1,99);const first=!chain.length;
          V.log(first?`${clutch?"⚡ KRİTİK AN! ":""}${shortN(m.me)} için fırsat: ${MOMENT_N[k]}`:`↻ Ralli sürüyor (${chain.length+1}. dokunuşun): ${MOMENT_N[k]}`,"me",a,b);
          V.preMoment&&await V.preMoment(k,first&&clutch,!first);
          const PQ=k==="smac"||k==="pas"?passQ(chain[chain.length-1]):null,R3=k==="servis"?recv3():null;
          if(PQ){const g=passGrade(PQ.q);V.log(`Manşet ${g}${PQ.by?` (${PQ.by.n})`:""}: ${PASS_TXT[g]}`,g==="A"?"gr":g==="C"?"op":"",undefined,undefined,true)}
          R=await playMoment(k,{stat:sv,diff:clamp(momDiff+(TM.mom[k]||0),-30,40),clutch:first&&clutch,matchPoint,serving,a,b,tb,V,opp:m.opp,me:m.me,theme:m.type==="milli"?"milli":m.type==="kupa"||m.type==="tkupa"?"final":"normal",chain:chain.length,pass:PQ?PQ.q:null,recv3:R3,lane:k==="smac"&&S.pos==="Smaçör"&&!(PQ&&passGrade(PQ.q)==="C")?(myFront()?(Math.random()<.78?"out":"opp"):"pipe"):undefined});
          /* FAZ 14: servisin karşılanması – karşılayanın manşeti ve servis kalitesine göre; çok kötü karşılama top doğrudan bize döner */
          if(k==="servis"&&R.r==="rally"&&R.recvBy){const oq=clamp(.55+(R.recvBy.man-sv)/70-((R.q||.5)-.5)*.5+rnd(-.25,.25),0,1);
            if(oq<.22){R={...R,r:"point",q:.8,text:`${R.recvBy.n} servisi karşılayamadı${R.target!=null?" (hedefin tuttu!)":""}: top doğrudan karşıya geçti, sayı bizim!`,score:(R.score||1)+.5}}
            else if(R.target!=null&&oq<.45)R={...R,text:R.text+` • ${R.recvBy.n} zor karşıladı, rakip hücumu zayıf.`,q:Math.max(R.q||.5,.6)}}
          chain.push({k,R});if(R.err)errs++;
          if(R.r!=="rally")break;
          const nx=rallyNext(k,R,sv,momDiff,chain.length);if(!nx)break;if(nx.k==="blok"&&!myFront())nx.k="defans"; // arka hattaki oyuncu blok yapamaz
         
          V.log(R.text,"me",a,b);
          if(V.rallyOn)await V.rallyOn(nx.ours,chain.length);
          k=nx.k;
        }
        let pw;
        if(R.r==="point")win=true;
        else if(R.r==="rally"){pw=p+(R.q-.5)*.8+(sv-50)/260+rage;win=Math.random()<clamp(pw,.08,.95)}
        else win=false;
        // katkı: sayıyı getiren dokunuş tam, rallide topu oyunda tutan her önceki dokunuş yarım puan
        contrib+=(win?1:0)+(chain.length-1)*.5;
        if(chain.length>=3)S.c.longRallies=(S.c.longRallies||0)+1;
        if(win)setC++;chain.forEach(({k:ck,R:cr})=>{S.mt[ck].n++;if(win){S.mt[ck].w++;if(ck==="servis"&&cr.r==="point")aces++;if(ck==="blok")blocks++;if(ck==="defans")digs++;if(ck==="pas")assists++}});
        k=chain[chain.length-1].k;
        V.log(R.textW?(win?R.textW:R.textL):R.text+(R.r==="rally"?(win?" Sonunda sayıyı aldık!":" Sonunda rakip aldı."):""),win?"us":"op",a,b);
        if(clutch&&win){clutchW++;floatText("⚡ Kritik!","#ffc933")}
        if(R.r==="point"&&R.type==="blockout")S.c.blockouts=(S.c.blockouts||0)+1;
        if(R.r==="point"&&R.replay&&R.replay.res&&R.replay.res.cls==="tip")S.c.tips=(S.c.tips||0)+1;
        const sc=(R.score||1)+(chain.length-1)*.8; // uzun ralliyi kazanmak "en iyi an" adayı
        if(win&&(!best||sc>best.score||(clutch&&!best.clutch)))best={k,score:sc,clutch,rep:R.replay||null,text:R.text,set:setNo,a,b,chain:chain.length};
        await V.afterMoment(win,R);
      }else{
        win=Math.random()<p;
        await V.rally(serving,win,X=>V.log(rallyText(win,X),win?"us":"op",a,b));
      }
      if(onCourt){setE(-rallyDrain());V.energy();if(S.energy<=0&&!S._tiredWarn){S._tiredWarn=1;toast("😮‍💨 Enerjin bitti! Performansın düşüyor – bir enerji içeceği iç ya da Çalışkanlık/Odak'ı düşür.","bad")}}
      const turned=win&&serving!=="me";win?a++:b++;sideOut(win);serving=win?"me":"op";aiTurn();fanChant(win,a,b,tb);
      V.score(a,b,setsMe,setsOp,serving,setNo,win);V.turn&&V.turn(turned);
      if(setOver(a,b,tb))break;
    }
    V.tag(null);
    setScores.push([a,b]);
    V.log(`${setNo}. set bitti: ${a}-${b} ${a>b?"✅":"❌"}`,"gr",a,b,true);
    if(setC>=4){setStar++;floatText("🖐️ SET CANAVARI!","#7be04a")}
    a>b?setsMe++:setsOp++;
    V.score(a,b,setsMe,setsOp,serving,setNo+1);
    snd(a>b?"point":"lose");
    if(setsMe<3&&setsOp<3){await V.setBreak(a,b,setsMe,setsOp,{contrib,errs});if(onCourt)setE(3);V.energy()}
  }
  S._onCourt=false;S.rage=0;S._tiredWarn=0;
  const won=setsMe>setsOp,played=moments>0||onCourt;
  let rating=null;
  if(played){
    const perf=(contrib-simC-(errs-simE)*.8-moments*.4)+.4*(simC-simE*.8-simM*.4);
    rating=clamp(6.2+perf*.32+(won?.4:-.2)+clutchW*.3+aces*.08,3,10);
    if(benchEntry)rating=clamp(rating-.3,3,10);
    rating=Math.round(rating*10)/10;
  }
  V.end&&await V.end(won);
  snd(won?"win":"lose");
  return{won,setsMe,setsOp,setScores,rating,played,moments,errs,contrib,aces,blocks,digs,assists,setStar,clutchW,energyBefore,energyAfter:S.energy,benched:!onCourt||!!benchEntry,rallies:rally,ffRallies,simM,best};
}

function headline(r,won){
  const cat=r==null?"mid":r>=8.5?"great":r>=7?"good":r>=5.5?"mid":"bad";
  return pick(HEAD[cat]).replace("{n}",S.name.toLocaleUpperCase("tr-TR")===S.name?S.name:S.name).replace("{t}",myTeam().n);
}
function injuryRoll(res){
  if(!res.played)return null;
  const p=(.022+(Math.min(res.energyBefore,res.energyAfter+20)<30?.07:0)+(99-S.st.kondisyon)/2000)*clamp(S.injMod,.3,1)*(S.staff.fizyo?.6:1)*(S.shoe?1:1.15);
  if(Math.random()>=p)return null;
  const r=Math.random();
  const inj=r<.6?{n:"Ayak bileği burkulması",w:ri(1,2)}:r<.9?{n:"Omuz zorlanması",w:ri(2,3)}:{n:"Diz bağı yırtığı",w:ri(5,8)};
  S.inj=inj;S.c.injuries++;return inj;
}
async function afterMatch(m,res){
  const r=res.rating,won=res.won,nat=m.type==="milli";
  S.c.matches++;S.sc.matches++;if(nat){S.nc.matches++;if(won)S.nc.wins++}
  if(won){S.c.wins++;S.sc.wins++;S.c.streak++;S.sc.streak++;}else{S.c.streak=0;S.sc.streak=0}
  S.c.streakBest=Math.max(S.c.streakBest,S.c.streak);S.sc.streakBest=Math.max(S.sc.streakBest,S.sc.streak);
  let mvp=false,lines=[];
  if(res.played){
    S.form.push(r);S.form=S.form.slice(-8);S.sc.ratings.push(r);
    const add=o=>{o.pts+=res.contrib;o.aces+=res.aces;o.blocks+=res.blocks;o.digs+=res.digs;o.assists+=res.assists;o.setStar+=res.setStar};
    add(S.c);add(S.sc);S.c.rsum+=r;S.c.rn++;
    if(m.type==="lig"){if(!S.sl||S.sl.lg!==S.lg)S.sl=newSL();const L=S.sl;L.m++;L.pts+=res.contrib;L.aces+=res.aces;L.blocks+=res.blocks;L.digs+=res.digs;L.assists+=res.assists}
    if(nat){add(S.nc);S.nc.rsum+=r;S.nc.rn++;S.nc.best=Math.max(S.nc.best,r)}
    S.c.best=Math.max(S.c.best,r);S.c.maxAces=Math.max(S.c.maxAces||0,res.aces||0);S.c.clutchW=(S.c.clutchW||0)+(res.clutchW||0);if(r>=8)S.sc.r8++;
    mvp=(won&&r>=8.3)||r>=9.3;if(mvp){S.c.mvp++;S.sc.mvp++;if(nat)S.nc.mvp++;if(S.justBack)ach("dönus")}
    S.justBack=false;
    // ayakkabı aşınır
    if(S.shoe){S.shoe.c--;if(S.shoe.c<=0){const sh=shoeItem();S.queue.push({t:"👟 Ayakkabın Eskidi",x:`${sh?sh.n:"Ayakkabın"} artık giyilemeyecek durumda. Dükkan'dan yenisini almazsan maçlarda <b>-3 Smaç/Blok/Defans</b> cezası alırsın.`});S.shoe=null}}
  }
  // para: maaş + sayı primi + as/blok primi
  const mult=m.type==="kupa"?2:m.type==="tkupa"?1.5:nat?0:1;
  const base=nat?Math.round(3000+(r||5)*400):Math.round(S.contract.sal*mult*(res.benched&&!res.played?.5:1));
  const winB=!nat&&won?Math.round(base*.25):0;
  const pbN=res.played&&!nat?res.contrib:0,abN=res.played&&!nat?res.aces+res.blocks:0;
  const bonus=pbN*S.contract.pb+abN*S.contract.ab;
  const money=base+winB+bonus;S.money+=money;
  const wp=S.wkPay=S.wkPay||{};const ad=(k,v)=>wp[k]=(wp[k]||0)+v;
  ad(nat?"milli":"sal",base);ad("win",winB);ad("pbN",pbN);ad("pb",pbN*S.contract.pb);ad("abN",abN);ad("ab",abN*S.contract.ab);ad("n",1);
  const relB={hoca:S.rel.hoca,takim:S.rel.takim,taraftar:S.rel.taraftar,milli:S.rel.milli},hypeB=S.hype,starB=starLv();
  // hype ve ilişkiler
  let hyp=(won?1.2:0)+(r!=null?(r>=8.5?3:r>=7.5?1.8:r>=6.5?.6:r<5?-1.5:0):0)+(mvp?1.5:0)+(m.type==="kupa"?1.5:m.type==="tkupa"?.8:nat?3:0);
  S.hype+=hyp;
  if(r!=null){
    if(!nat){rel("hoca",(r-6.5)*3,1);rel("takim",(won?2:0)+(r>=8?2:0)-(r<5?2:0),1);}
    else rel("milli",(r-6.3)*4,1);
    rel("taraftar",(r-6)*2+(m.home?1:0)+(won?2:0),1);
    if(m.type==="lig"&&isRivalry(m.me,m.opp)){rel("taraftar",won?4:-3);if(won){S.hype+=1;news(`🔥 Derbi ${shortN(m.me)}'nın! ${shortN(m.opp)} ezeli rekabette yenildi.`)}else news(`Derbide ${shortN(m.opp)} güldü.`)} // FAZ 14: yalnız taraftar tepkisi
    if(!nat&&r>=7.5)rel("milli",(r-7)*2+(!isTR(S.lg)?1:0)-(tierOf()>0?1:0));
  }
  // yetenek puanı (maç tecrübesi)
  if(r!=null){const g=r>=8.5?.8:r>=7.5?.5:r>=6.5?.2:0;if(g){S.sp+=g;lines.push(`🎓 +${g} yetenek puanı (maç tecrübesi)`)}}
  const inj=injuryRoll(res);
  fixStats();checkAch();checkGoals();save();
  // sonuç ekranı (maç istatistikleri)
  const feed=r==null?pick(FEED_MID):r>=7.5?pick(FEED_GOOD):r<5.5?pick(FEED_BAD):pick(FEED_MID);
  const relA={};Object.keys(relB).forEach(k=>relA[k]=S.rel[k]-relB[k]);
  await matchReport(m,res,{money,bonus,mvp,lines,feed,relA,hypeD:S.hype-hypeB,starUp:starLv()>starB,nat});
  if(mvp)confetti();
  if(inj){snd("bad");await msg("🚑 SAKATLIK!",`Maçta <b>${inj.n}</b> yaşadın.<br>Tahmini iyileşme: <b>${inj.w} hafta</b>.<br><span class="dim">${S.staff.fizyo?"Fizyoterapistin iyileşmeyi hızlandıracak.":"Bir fizyoterapist tutarsan iyileşme 2 kat hızlanır."}</span>`);news(`${S.name} sakatlandı: ${inj.n} (${inj.w} hafta)`)}
  if(r!=null)news(`${m.title}: ${res.setsMe}-${res.setsOp} ${won?"G":"M"} vs ${m.opp} • Puan ${r.toFixed(1)}${mvp?" • MVP":""}`);
  else news(`${m.title}: ${res.setsMe}-${res.setsOp} ${won?"G":"M"} vs ${m.opp} (yedek)`);
  return mvp;
}
/* ---------- Maç istatistikleri ekranı ---------- */
async function matchReport(m,res,o){
  const canRpl=!!(res.best&&res.best.rep&&res.best.rep.res&&res.best.rep.res.P&&typeof replayMoment==="function"&&use3D());
  if(canRpl&&res.best.clutch&&LS.get("vs_autorpl")!=="0")await replayMoment(m,res.best);
  return new Promise(done=>{
    const r=res.rating,nat=o.nat;
    const rows=[["Fırsatlar (kritik an)",res.moments||0],["Sayılar",res.contrib],["Asistler",res.assists],["Servis Ası",res.aces],["Blok",res.blocks],["Kurtarış",res.digs],["Hata",res.errs||0]];
    const rb=(k,n)=>{const d=Math.round(o.relA[k]||0),v=S.rel[k];return`<div class="nv rb"><div class="fill ${d<0?"r":""}" style="width:${v}%"></div><span>${n} ${d>=0?"+":""}${d}</span></div>`};
    const lv=starLv(),pr=lv>=5?100:(S.hype-STAR_T[lv-1])/(STAR_T[lv]-STAR_T[lv-1])*100;
    app.innerHTML=`<div class="scrhead"><h2>Maç İstatistikleri</h2><div class="dim">${m.title}</div></div>
     <div class="msc"><b class="mt">${shortN(m.me||myTeam().n)}</b><b class="mn">${res.setsMe} - ${res.setsOp}</b><b class="mt op">${shortN(m.opp)}</b></div>
     <div class="rbanner ${res.won?"w":"l"}">${res.won?"🏆 Galibiyet":"💔 Mağlubiyet"}${o.mvp?" • 🌟 Maçın MVP'si":""}</div>
     ${r!=null?`<table class="mst">${rows.map(([n,v])=>`<tr><td>${n}</td><td>${v}</td></tr>`).join("")}
       <tr class="rt"><td>Maç Puanı</td><td style="color:${chipColor(r)}">${r.toFixed(1)}</td></tr></table>`
       :`<div class="card dim" style="text-align:center">Bu maçta oynamadın.</div>`}
     <div class="grid3 rbs">${nat?rb("milli","Milli Hoca")+rb("takim","Takım")+rb("taraftar","Taraftarlar"):rb("hoca","Antrenör")+rb("takim","Takım")+rb("taraftar","Taraftarlar")}</div>
     <div class="starbar"><div class="sn">${lv}</div><div class="nv"><div class="fill y" style="width:${pr}%"></div><span>Yıldız Puanı ${o.hypeD>=.05?`<b class="green">+${o.hypeD.toFixed(1)}</b>`:o.hypeD<=-.05?`<b class="red">${o.hypeD.toFixed(1)}</b>`:""}${o.starUp?" ⭐ SEVİYE ATLADIN!":""}</span></div></div>
     <div class="kv"><span>💰 Maç kazancı</span><b class="gold">${fmt(o.money)}${o.bonus?` <span class="dim small">(primler ${fmt(o.bonus)})</span>`:""}</b></div>
     ${o.lines.map(l=>`<p class="dim small">${l}</p>`).join("")}
     <div class="nav">${canRpl?`<button id="rp"><b>${icon("camera")}</b>Anın Tekrarı</button>`:""}<button id="tw"><b>📱</b>Paylaş</button><button id="rk"><b>📋</b>Sıralama</button><button class="go" id="ok"><b>➡️</b>Devam</button></div>`;
    if(canRpl)$("#rp").onclick=()=>replayMoment(m,res.best);
    if(canRpl&&recSupported())$("#rp").insertAdjacentHTML("afterend",`<button id="rv"><b>🎬</b>Video kaydet</button>`),$("#rv").onclick=async()=>{
      const c=await choice("🎬 Tekrarı video olarak kaydet",`Tekrar oynarken ekran kaydedilir: yalnız görüntü, en çok 12 sn (~3 MB).<br><span class="dim small">Dosya yalnız bu cihaza kaydedilir, hiçbir yere gönderilmez.</span>`,["Kaydet","Vazgeç"]);if(c===0)await replayMoment(m,res.best,true)};
    scrollTo(0,0);
    $("#tw").onclick=()=>msg("📱 Sosyal Medya",`<div class="headline"><div class="np">Spor Manşet</div><div class="hd">${r==null?`${myTeam().n} ${res.won?"kazandı":"kaybetti"}, ${S.name} kulübede`:headline(r,res.won)}</div></div><p>📱 Taraftar: ${o.feed}</p><p class="dim">Son form: ${S.form.slice(-5).map(x=>`<span class="chip" style="background:${chipColor(x)}">${x.toFixed(1)}</span>`).join("")}</p>`);
    $("#rk").onclick=()=>msg("📋 Sıralamalar",rankBars());
    $("#ok").onclick=()=>{snd("tick");done()};
  });
}
function rankBars(){
  const L=[["servis","🏐 Servis"],["smac","💥 Smaç"],["pas","🎯 Pas"],["blok","🛑 Blok"],["defans","🤸 Kurtarış"]];
  return L.map(([k,n])=>{const t=S.mt[k],p=t.n?t.w/t.n*100:50,d=p-50;
    return`<div class="rk"><span>${n}</span><div class="rkb"><div class="mid"></div>${t.n?`<div class="${d>=0?"pos":"neg"}" style="${d>=0?"left:50%":"right:50%"};width:${Math.max(1,Math.abs(d))}%"></div>`:""}</div></div>`}).join("")+`<p class="dim small">Orta çizgi %50. Yeşil = kritik anlarda çoğunlukla başarılısın, kırmızı = çoğunlukla başarısız. Oyuncu Türü: <b>${S.pos}</b></p>`;
}
/* ---------- Haftalık güncelleme ekranı ---------- */
function weeklyUpdate(){
  return new Promise(done=>{
    const p=S.wkPay||{},w=S.wkRep||{},g=v=>fmt(Math.round(v||0));
    const spX=Math.max(0,(w.sp||0)-(w.spB||0));
    const tot=(p.sal||0)+(p.milli||0)+(p.win||0)+(p.pb||0)+(p.ab||0)+(w.sp||0)-(w.staff||0);
    const eT=(w.eRest||0)+(w.eHome||0)+(w.eDiet||0);
    const draw=()=>{
      app.innerHTML=`<div class="scrhead"><h2>Haftalık Güncelleme</h2><div class="dim">${leagueName()} • Hafta ${S.week} tamamlandı</div></div>
      <table class="wkt"><tr class="h"><th>Kazançlar</th><th>Temel</th><th>Ek</th></tr>
       <tr><td>Maaş${p.n>1?` (${p.n} maç)`:""}</td><td>${g(p.sal)}</td><td class="${p.win?"green":"dim"}">${p.win?"+"+g(p.win)+" galibiyet":"-"}</td></tr>
       ${p.milli?`<tr><td>Milli takım</td><td>${g(p.milli)}</td><td class="dim">-</td></tr>`:""}
       <tr><td>Sayı Primi (${p.pbN||0})</td><td>${g(p.pb)}</td><td class="dim">-</td></tr>
       <tr><td>As/Blok Primi (${p.abN||0})</td><td>${g(p.ab)}</td><td class="dim">-</td></tr>
       <tr><td>Sponsorlar (${Object.keys(S.spons).length})</td><td>${g(w.spB)}</td><td class="${spX?"green":"dim"}">${spX?"+"+g(spX)+" menajer/kaptan":"-"}</td></tr>
       <tr><td>Personel giderleri</td><td class="${w.staff?"red":"dim"}">${w.staff?"-"+g(w.staff):"-"}</td><td></td></tr>
       <tr class="t"><td>Toplam Para</td><td colspan="2" class="gold">${tot>=0?"+":""}${g(tot)}</td></tr>
       <tr class="h"><th>Enerji Kazanımı</th><th>Temel</th><th>Diyetisyen</th></tr>
       <tr><td>Dinlenme günleri</td><td>+${w.eRest||0}</td><td class="${w.eDiet?"green":"dim"}">+${w.eDiet||0}</td></tr>
       <tr><td>Ev ve eşyalar</td><td>${w.eHome?"+"+w.eHome:"-"}</td><td class="dim">-</td></tr>
       <tr class="t"><td>Toplam Enerji</td><td colspan="2">+${eT}</td></tr></table>
      <div class="ebig"><div style="width:${S.energy/S.maxE*100}%"></div><span>⚡ ${Math.round(S.energy)} / ${S.maxE}</span></div>
      <div class="nav"><button id="mn"><b>💼</b>${S.staff.men?"Menajer ✓":"Menajer"}</button><button id="an"><b>🥗</b>${S.staff.diyet?"Diyetisyen ✓":"Diyetisyen"}</button><button class="go" id="ok"><b>➡️</b>Devam</button></div>`;
      scrollTo(0,0);
      const st=id=>async()=>{const it=SHOP.find(x=>x.id===id);if(S.staff[id])return toast(`${it.n} zaten çalışıyor.`);
        if(starLv()<(it.st||1))return toast(`${it.n} için ${it.st} yıldız gerekir.`,"bad");
        const c=staffCost(id);if(await choice(it.n,`${it.d}<br>Haftalık ücret: <b class="gold">${fmt(c)}</b>`,["İşe al","Vazgeç"])===0){if(!hire(id))toast("Paran yetmiyor.","bad");save()}draw()};
      $("#mn").onclick=st("men");$("#an").onclick=st("diyet");
      $("#ok").onclick=()=>{S.wkPay={};save();snd("tick");done()};
    };draw();
  });
}
async function benchReaction(){
  const i=await choice("🪑 Maçı Kulübede Geçirdin","Hoca seni hiç oyuna almadı. Nasıl tepki vereceksin?",["Sabırla takımı destekle (+takım, +hoca)","Hocaya kızgınlığını belli et (-hoca, +taraftar)","Antrenmanda hıncını çıkar (-enerji, +2 yetenek puanı)"]);
  if(i===0){rel("takim",5);rel("hoca",4)}
  else if(i===1){rel("hoca",-9);rel("taraftar",4);S.hype+=1}
  else{setE(-15);S.sp+=2;rel("hoca",3)}
  fixStats();
}

/* ---------- Lig maçı ---------- */
/* ---------- Haftanın maçları & maç öncesi ekranı ---------- */
function weekFixtures(){
  return new Promise(res=>{
    const L=LG(),fx=myFixture();
    app.innerHTML=`<div class="scrhead"><h2>${LEAGUES[S.lg].flag} ${leagueName()}</h2></div>
     <table class="fxt"><tr><th>İç Saha</th><th>Hafta ${S.week+1}</th><th>Dış Saha</th></tr>
     ${S.sched[S.week].map(([a,b])=>`<tr class="${a===S.team||b===S.team?"me":""}"><td>${L.teams[a].n}</td><td class="dim">v</td><td>${L.teams[b].n}</td></tr>`).join("")}</table>
     <p class="dim small" style="text-align:center">${fx.home?"🏠 Bu hafta iç sahadasın (+seyirci desteği)":"✈️ Bu hafta deplasmandasın"}</p>
     <div class="nav"><button id="bk"><b>⬅️</b>Geri</button><button class="go" id="ok"><b>➡️</b>Devam</button></div>`;
    $("#bk").onclick=()=>res(false);$("#ok").onclick=()=>res(true);
  });
}
function venueLine(m){
  if(m.type==="milli")return"🇹🇷 Milli maç salonu";if(m.type==="kupa"||m.type==="tkupa")return"🏟️ Tarafsız salon";
  const v=venueOf(m.home===false?m.opp:m.me);return m.home===false?`✈️ Deplasman • ${v.name}`:`🏠 İç saha • ${v.name}`}
function preMatch(m){
  return new Promise(res=>{
    const sp=Object.values(S.spons),spn=sp.length?pick(sp).n:pick(SP_CATS.slice(0,3)).b[0];
    const draw=()=>{
      app.innerHTML=`<div class="scrhead"><h2>${m.title}</h2></div>
       ${m.type==="lig"&&isRivalry(m.me,m.opp)?`<div class="derby">🔥 EZELİ REKABET 🔥<small>Tribünler tıklım tıklım. Bu maçın kazananı taraftarın gönlünü kazanır – sonucu yine sahada sen belirlersin.</small></div>`:""}
       <div class="msc big2"><b class="mt">${crestSVG(m.me,28)} ${shortN(m.me)}</b><b class="mn">0 - 0</b><b class="mt op">${shortN(m.opp)} ${crestSVG(m.opp,28)}</b></div>
       <div class="card"><div class="row"><span class="dim">Bugünkü maça sponsorluk yapan</span><b>${spn}</b></div>
        <div class="row"><span class="dim">Salon</span><b>${venueLine(m)}</b></div>
        <div class="row"><span class="dim">Rakip gücü</span><b>${Math.round(m.opS)} ${m.opS>m.myS+5?"🔥 Zorlu":m.opS<m.myS-5?"• Favorisin":"• Dengeli"}</b></div>
        ${(()=>{const T=teamFx(m);return(T.setter?`<div class="row"><span class="dim">Pasörün</span><b>${T.setter.n} • pas ${T.setter.st.pas}</b></div>`:"")+(T.star?`<div class="row"><span class="dim">Rakibin yıldızı</span><b>${T.star.n} • ${PSTAT_N[T.starK]} ${T.star.st[T.starK]}</b></div>`:"")})()}
        <div class="row"><span class="dim">Zorluk</span><b>${DIFF_N[diffLv()]}</b></div>
        <div class="row"><span class="dim">Ayakkabı</span><b class="${S.shoe?"":"red"}">${S.shoe?`${shoeItem().n} (${S.shoe.c} maç)`:"Hiç (-3 ceza!)"}</b></div></div>
       ${LS.get("vs_look_nudge")==="0"&&typeof lookEditor==="function"?`<div class="card tipc"><b>🎨 Görünümünü henüz seçmedin</b><div class="row"><span class="dim small">Ten, saç, forma numarası – maçta seni böyle görecekler.</span><button class="sm" id="lk_go">Seç</button></div></div>`:""}
       <div class="card"><div class="row"><span>🏐 Maç topu</span><b>${curBall().n}</b></div>
        <div class="balls" role="radiogroup" aria-label="Maç topu seç">${BALLS.map(b=>{const on=S.balls.includes(b.id),sel=S.ball===b.id;
          return`<button class="bl${sel?" sel":""}${on?"":" lock"}" data-b="${b.id}" role="radio" aria-checked="${sel}" ${on?"":"disabled"} title="${on?b.n:"Kilitli: "+b.ul}">${ballSVG(b)}<span>${b.n}</span>${on?"":`<small>🔒 ${b.ul}</small>`}</button>`}).join("")}</div>
        <p class="dim small">Seçtiğin top maçta kullanılır ve sonraki maçlarda varsayılan olur. Tüm toplar aynı fiziğe sahiptir.</p></div>
       <div class="card"><div class="row"><span>⚡ Enerji</span><b>${Math.round(S.energy)}/${S.maxE}</b></div><div class="bar e"><div style="width:${S.energy/S.maxE*100}%"></div></div>
        <p class="dim small">Maç boyunca enerji ralli ralli azalır. Maçta 💪 Çalışkanlık ve 🎯 Odak ayarlarıyla oynayabilir, enerji içeceği içebilirsin.</p>
        <button class="gr w" id="dr" ${canDrink()?"":"disabled"}>⚡ Enerji İçeceği İç (${S.cans} kutu${(S.wk.cans||0)>=3?" • haftalık sınır":""})</button></div>
       <div class="nav"><button id="bk"><b>⬅️</b>Geri</button><button class="go pulse" id="ok"><b>🏐</b>Başla</button></div>`;
      $("#bk").onclick=()=>res(false);$("#ok").onclick=()=>res(true);
      if($("#lk_go"))$("#lk_go").onclick=async()=>{LS.set("vs_look_nudge","1");await lookEditor();draw()};$("#dr").onclick=()=>{drinkCan();draw()};
      app.querySelectorAll(".bl[data-b]").forEach(e=>e.onclick=()=>{if(e.disabled)return;S.ball=e.dataset.b;save();snd("tick");draw()});
    };
    const nu=ballsSync();if(nu.length){save();toast(`🏐 Yeni top açıldı: <b>${nu.map(b=>b.n).join(", ")}</b>`)}
    draw();
  });
}
/* Oyna düğmesi: sırası gelen maç */
async function playNext(){
  if(!myFixture())return endSeason();
  if(cupDue())return cupMatch();
  if(tcupDue())return tcupMatch();
  return leagueMatch();
}

/* ---------- Lig maçı ---------- */
async function leagueMatch(){
  const fx=myFixture();if(!fx)return;
  if(S.inj||S.ban){await skipWeek();return}
  if(!await weekFixtures())return hub();
  if(S.energy<30)await msg("😮‍💨 Yorgunsun!","Enerjin düşük: performansın zayıf olacak, yedek kalma ve sakatlanma riskin arttı. Bir enerji içeceği içebilirsin.");
  const opp=LG().teams[fx.opp];
  const m={type:"lig",me:myTeam().n,opp:opp.n,myS:teamStrength(S.team),opS:teamStrength(fx.opp),home:fx.home,title:`${leagueName()} • Hafta ${S.week+1}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  record(S.team,fx.opp,res.setsMe,res.setsOp);
  logFx({w:S.week,c:LEAGUES[S.lg].ab,o:opp.n,h:fx.home,sm:res.setsMe,so:res.setsOp,r:res.rating});
  await afterMatch({type:"lig",opp:opp.n,home:fx.home,title:`Lig H${S.week+1}`},res);
  if(res.played&&typeof pressConference==="function"&&(starLv()>=2||res.rating>=8.6)&&(res.rating>=8.4||res.rating<5.2)&&Math.random()<.45)await pressConference({res,opp:opp.n});
  if(!res.played)await benchReaction();
  simAI();S.week++;weekTick();save();
  await weeklyUpdate();
  if(Math.random()<.38)await randomEvent();
  await hub();
}
async function skipWeek(){
  const fx=myFixture();
  if(fx){const opp=LG().teams[fx.opp],[x,y]=simSets(teamStrength(S.team)-4,teamStrength(fx.opp));record(S.team,fx.opp,x,y);
    logFx({w:S.week,c:LEAGUES[S.lg].ab,o:opp.n,h:fx.home,sm:x,so:y,r:null});
    await msg(S.inj?"🩼 Tribünden İzledin":"⚖️ Cezalısın",`${myTeam().n} ${x>y?"kazandı":"kaybetti"}: <b>${x}-${y}</b> vs ${opp.n}<br><span class="dim">${S.inj?`${S.inj.n} • Kalan: ${S.inj.w} hafta`:`Kalan ceza: ${S.ban} hafta`}</span>`);
    news(`Lig H${S.week+1}: ${x}-${y} ${x>y?"G":"M"} vs ${opp.n} (oynamadın)`);
    simAI();S.week++;}
  rel("taraftar",-1,1);weekTick();save();await weeklyUpdate();await hub();
}
async function randomEvent(){
  const pool=EVENTS.filter(e=>!e.c||e.c(S));if(!pool.length)return;
  const e=pick(pool);
  const i=await choice(e.t,e.x,e.o.map(o=>o[0]));
  const r=e.o[i][1](S);fixStats();checkAch();save();await msg(e.t,r);await flushQueue();
}

/* ---------- Avrupa Kupası ---------- */
/* ---------- Avrupa Kupası (en üst lig ilk 2) ---------- */
function cupDue(){return S.cup.on&&!S.cup.out&&S.cup.r<4&&S.week>=CUP_WEEKS[S.cup.r]&&!!myFixture()}
async function cupMatch(){
  const rn=CUP_ROUNDS[S.cup.r];
  if(S.inj||S.ban){await msg("Kupa Maçı","Sakat/cezalı olduğun için kupa maçında forma giyemedin.");const[x,y]=simSets(teamStrength(S.team)-5,60+S.cup.r*6);
    logFx({w:S.week,c:"AVR",o:"Avrupa rakibi",h:false,sm:x,so:y,r:null,cup:rn});await cupResult(x>y);await hub();return}
  const pool=Object.keys(LEAGUES).filter(k=>LEAGUES[k].c!==LEAGUES[S.lg].c&&LEAGUES[k].tier===0).flatMap(k=>S.L[k].teams.map(t=>({...t,f:LEAGUES[k].flag})));
  const target=60+S.cup.r*6+rnd(-4,5),opp=pool.sort((a,b)=>Math.abs(a.s-target)-Math.abs(b.s-target))[ri(0,2)];
  await msg("🇪🇺 Avrupa Kupası",`<b>${rn}</b> maçı!<br>Rakip: ${opp.f} <b>${opp.n}</b> (güç ${Math.round(opp.s)})<br><span class="dim">Kazanırsan tur atlarsın. Kupa maçları çift prim öder.</span>`,"Hazırlan",true);
  const m={type:"kupa",me:myTeam().n,opp:opp.f+" "+opp.n,myS:teamStrength(S.team),opS:opp.s,home:Math.random()<.5,title:`🇪🇺 Avrupa Kupası • ${rn}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  logFx({w:S.week,c:"AVR",o:opp.n,h:m.home,sm:res.setsMe,so:res.setsOp,r:res.rating,cup:rn});
  await afterMatch({type:"kupa",opp:opp.n,home:m.home,title:`Avrupa Kupası ${rn}`},res);
  if(!res.played)await benchReaction();
  setE(10);
  await cupResult(res.won);await hub();
}
async function cupResult(won){
  const rn=CUP_ROUNDS[S.cup.r];
  if(won){S.cup.r++;const prize=[5000,10000,20000,60000][S.cup.r-1]*(isTR(S.lg)?1:1.5);S.money+=prize;
    if(S.cup.r>=4){S.c.cups++;S.hype+=15;S.trophies.push(`🇪🇺 Avrupa Kupası (S${S.season})`);rel("taraftar",15);confetti(220);snd("level");
      await msg("🏆 AVRUPA ŞAMPİYONU!",`${myTeam().n} Avrupa'nın zirvesinde!<br>Prim: <b class="gold">${fmt(prize)}</b>`,"Kupayı kaldır!",true);news("🏆 AVRUPA KUPASI ŞAMPİYONLUĞU!")}
    else{await msg("✅ Tur Atladınız!",`${rn} geçildi! Sıradaki: <b>${CUP_ROUNDS[S.cup.r]}</b><br>Prim: <b class="gold">${fmt(prize)}</b>`);news(`Avrupa Kupası: ${rn} geçildi.`)}
  }else{S.cup.out=true;await msg("❌ Kupaya Veda",`Avrupa Kupası ${rn} turunda elendiniz.`);news(`Avrupa Kupası ${rn} turunda veda.`)}
  checkAch();save();
}

/* ---------- Türkiye Kupası (tüm Türk ligleri) ---------- */
const TCUP_ROUNDS=["1. Tur","Çeyrek Final","Yarı Final","FİNAL"],TCUP_WEEKS=[3,6,9,12];
function tcupDue(){return isTR(S.lg)&&!S.tcup.out&&S.tcup.r<4&&S.week>=TCUP_WEEKS[S.tcup.r]&&!!myFixture()&&!cupDue()}
function tcupOpp(){
  const me=myTeam().n,pool=["tr","tr1","tr2"].flatMap(k=>S.L[k].teams.map(t=>({...t,k}))).filter(t=>t.n!==me).sort((a,b)=>a.s-b.s);
  const q=clamp([.25,.5,.7,.85][S.tcup.r]+rnd(-.15,.12),0,1);return pool[Math.round(q*(pool.length-1))];
}
async function tcupMatch(){
  const rn=TCUP_ROUNDS[S.tcup.r],opp=tcupOpp(),lgN=LEAGUES[opp.k].ab;
  if(S.inj||S.ban){await msg("Türkiye Kupası","Sakat/cezalı olduğun için kupa maçında oynayamadın.");const[x,y]=simSets(teamStrength(S.team)-5,opp.s);
    logFx({w:S.week,c:"KUPA",o:opp.n,h:false,sm:x,so:y,r:null,cup:rn});await tcupResult(x>y);await hub();return}
  await msg("🏆 Türkiye Kupası",`<b>${rn}</b> maçı!<br>Rakip: <b>${opp.n}</b> <span class="dim">(${lgN}, güç ${Math.round(opp.s)})</span><br><span class="dim">${opp.s>teamStrength(S.team)+8?"Dev avcılığı zamanı! Kazanırsan herkes seni konuşur.":"Tek maç eleme. Kazanan tur atlar."}</span>`,"Hazırlan",true);
  const m={type:"tkupa",me:myTeam().n,opp:opp.n,myS:teamStrength(S.team),opS:opp.s,home:Math.random()<.5,title:`🏆 Türkiye Kupası • ${rn}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  logFx({w:S.week,c:"KUPA",o:opp.n,h:m.home,sm:res.setsMe,so:res.setsOp,r:res.rating,cup:rn});
  await afterMatch({type:"tkupa",opp:opp.n,home:m.home,title:`Türkiye Kupası ${rn}`},res);
  if(!res.played)await benchReaction();
  if(res.won&&opp.s>teamStrength(S.team)+8){S.hype+=3;rel("taraftar",5);news(`DEV AVCISI! ${myTeam().n}, ${opp.n}'u kupadan eledi!`)}
  setE(8);
  await tcupResult(res.won);await hub();
}
async function tcupResult(won){
  const rn=TCUP_ROUNDS[S.tcup.r];
  if(won){S.tcup.r++;const prize=[800,2000,5000,15000][S.tcup.r-1];S.money+=prize;
    if(S.tcup.r>=4){S.c.tcups++;S.hype+=6;S.trophies.push(`🏆 Türkiye Kupası (S${S.season})`);rel("taraftar",10);rel("hoca",5);confetti(200);snd("level");
      await msg("🏆 TÜRKİYE KUPASI ŞAMPİYONU!",`${myTeam().n} kupayı kaldırdı!<br>Prim: <b class="gold">${fmt(prize)}</b>`,"Kupayı kaldır!",true);news("🏆 TÜRKİYE KUPASI ŞAMPİYONLUĞU!")}
    else{await msg("✅ Tur Atladınız!",`Türkiye Kupası ${rn} geçildi! Sıradaki: <b>${TCUP_ROUNDS[S.tcup.r]}</b><br>Prim: <b class="gold">${fmt(prize)}</b>`);news(`Türkiye Kupası: ${rn} geçildi.`)}
  }else{S.tcup.out=true;await msg("❌ Kupaya Veda",`Türkiye Kupası ${rn} turunda elendiniz.`);news(`Türkiye Kupası ${rn} turunda veda.`)}
  checkAch();save();
}

function natS(){return 64+(ovr()-60)*.45+(S.rel.milli-50)*.05}
function natMidDue(){return !S.nat.mid&&S.week>=7&&S.rel.milli>=40&&ovr()>=56&&!S.inj&&!S.ban}
async function natMidMatch(){
  const [n,s]=pick(NATIONS);
  const i=await choice("🇹🇷 Milli Takım Çağrısı!",`Milletler Ligi kadrosuna çağrıldın! Rakip: <b>${n}</b> (güç ${s}).<br>Ay-yıldızlı forma için hazır mısın?`,["Evet, Türkiye için! 🇹🇷","Kulübüme odaklanmalıyım"],true);
  S.nat.mid=true;
  if(i!==0){rel("milli",-10);rel("hoca",3);save();await hub();return}
  const res=await playMatch({type:"milli",me:"🇹🇷 Türkiye",opp:n,myS:natS(),opS:s,home:Math.random()<.5,title:"🇹🇷 Milletler Ligi"});
  S.c.natCaps++;
  await afterMatch({type:"milli",opp:n,home:false,title:"Milletler Ligi"},res);
  setE(5);save();await hub();
}
async function natTournament(){
  const name=NAT_TOURN[(S.season-1)%4],oly=name.includes("Olimpiyat");
  const i=await choice(`🇹🇷 ${name}`,`Milli Takım kadrosuna seçildin! ${oly?"<b>4 yılda bir gelen Olimpiyat!</b> ":""}Turnuvada çeyrek finalden başlayacaksınız.`,["Gururla katıl 🇹🇷","Dinlenmem lazım (milli hoca kırılır)"],true);
  if(i!==0){rel("milli",-15);return}
  S.energy=S.maxE;
  const stages=[["Çeyrek Final",ri(70,76)],["Yarı Final",ri(75,80)],["FİNAL",ri(79,85)]];
  let medal=null;
  for(let st=0;st<3;st++){
    const [n]=pick(NATIONS.filter(x=>Math.abs(x[1]-stages[st][1])<6).concat([NATIONS[0]]));
    const res=await playMatch({type:"milli",me:"🇹🇷 Türkiye",opp:n,myS:natS()+(oly?2:0),opS:stages[st][1],home:false,title:`${name} • ${stages[st][0]}`});
    S.c.natCaps++;await afterMatch({type:"milli",opp:n,title:`${name} ${stages[st][0]}`},res);S.energy=S.maxE;
    if(res.won){if(st===2){medal="altın";break}continue}
    if(st===0)break;
    if(st===2){medal="gümüş";break}
    // yarı finalde kaybettiyse bronz maçı
    const [bn]=pick(NATIONS);
    const br=await playMatch({type:"milli",me:"🇹🇷 Türkiye",opp:bn,myS:natS(),opS:ri(72,78),home:false,title:`${name} • Bronz Madalya Maçı`});
    S.c.natCaps++;await afterMatch({type:"milli",opp:bn,title:`${name} Bronz Maçı`},br);
    if(br.won)medal="bronz";break;
  }
  if(medal){
    S.c.medals++;if(medal==="altın"){S.c.golds++;if(oly)S.c.olyGold++}
    const bonus={altın:150000,gümüş:60000,bronz:30000}[medal]*(oly?2:1);S.money+=bonus;S.hype+=medal==="altın"?(oly?25:15):8;rel("taraftar",15);rel("milli",10);
    S.trophies.push(`${medal==="altın"?"🥇":medal==="gümüş"?"🥈":"🥉"} ${name.replace(/^\S+\s/,"")} (S${S.season})`);
    confetti(medal==="altın"?260:150);snd("level");
    await msg(medal==="altın"?"🥇 ALTIN MADALYA!":medal==="gümüş"?"🥈 Gümüş Madalya":"🥉 Bronz Madalya",`${name}'nda Türkiye ${medal} madalya kazandı!${medal==="altın"?"<br><b>Ülke sokaklara döküldü! 🇹🇷🇹🇷🇹🇷</b>":""}<br>Devlet ödülü: <b class="gold">${fmt(bonus)}</b>`,"İstiklal Marşı çalıyor...",true);
    news(`${name}: ${medal.toUpperCase()} MADALYA!`);
  }else{await msg("Turnuva Bitti",`${name}'nda madalya alamadık. Bir dahaki sefere!`);}
  checkAch();save();
}
