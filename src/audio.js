/* =====================================================================
   FAZ 9 – SES: tamamı Web Audio ile sentezlenir (dosya yok, çevrimdışı)
   snd(type)          → kısa efektler (vuruş, düdük, sayı, jingle…)
   crowdStart(level)  → salon uğultusu (gürültü + bant geçiren filtreler + yavaş dalgalanma)
   crowdSet(level,s)  → uğultuyu yumuşakça değiştir; kritik anlarda 1'e çıkar + ritmik alkış
   crowdReact(win,b)  → tezahürat (bağıran sesler, alkış, ıslık) ya da "ııı" iniltisi
   fanReact(ours,b)   → sayıyı alan takımın taraftarı ayağa kalkar ve bağırır, öteki taraf inler
   crowdStop(s)       → sön
   ===================================================================== */
let AC=null,AU={master:null,noise:null,verb:null,crowd:null,vol:null,sfx:null,crowdB:null,chant:null};
/* FAZ 14: üç ayrı ses kanalı (Ayarlar): genel ses (vs_vol), tribün uğultusu ve tepkileri (vs_crowd), tezahürat (vs_chant). 0/50/100 */
const VOL_STEPS=[100,50,0];
function volOf(k){const v=LS.get(k);return v==null||v===""?100:clamp(+v,0,100)}
function applyVol(){if(!AU.vol)return;AU.vol.gain.value=volOf("vs_vol")/100;AU.crowdB.gain.value=volOf("vs_crowd")/100;AU.chant.gain.value=volOf("vs_chant")/100}
function muted(){return LS.get("vs_mute")==="1"}
function acx(){
  if(muted())return null;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
  if(!AC)return null;
  if(AC.state==="suspended"){try{AC.resume()}catch(e){}}
  if(!AU.master){
    AU.master=AC.createDynamicsCompressor();AU.master.threshold.value=-14;AU.master.ratio.value=4;AU.master.connect(AC.destination);
    AU.vol=AC.createGain();AU.vol.connect(AU.master);["sfx","crowdB","chant"].forEach(k=>{AU[k]=AC.createGain();AU[k].connect(AU.vol)});applyVol();
    // 2 sn beyaz gürültü tamponu (tüm gürültü sesleri bunu paylaşır)
    const len=AC.sampleRate*2,b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=b;
    // basit yankı: geri beslemeli gecikme (salon hissi)
    const dl=AC.createDelay(.5),fb=AC.createGain(),lp=AC.createBiquadFilter(),wet=AC.createGain();
    dl.delayTime.value=.085;fb.gain.value=.32;lp.type="lowpass";lp.frequency.value=2600;wet.gain.value=.35;
    dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(AU.vol);AU.verb=dl;
  }
  return AC;
}
function out(node,verb=.0,bus){node.connect(bus||AU.sfx);if(verb>0){const g=AC.createGain();g.gain.value=verb;node.connect(g);g.connect(AU.verb)}}
function env(g,t,a,peak,d,sus=0){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(Math.max(.0001,sus||.0001),t+a+d)}
function tone(f,t,d,{type="sine",vol=.12,a=.005,glide=0,verb=.25,bus=null}={}){
  const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(glide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*glide),t+d);
  env(g,t,a,vol,d);o.connect(g);out(g,verb,bus);o.start(t);o.stop(t+a+d+.05);
}
function noise(t,d,{type="bandpass",f=1000,q=1,vol=.2,a=.002,verb=.2,fEnd=0,bus=null}={}){
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=AU.noise;s.loop=true;
  fl.type=type;fl.frequency.setValueAtTime(f,t);if(fEnd)fl.frequency.exponentialRampToValueAtTime(fEnd,t+d);fl.Q.value=q;
  env(g,t,a,vol,d);s.connect(fl);fl.connect(g);out(g,verb,bus);s.start(t,Math.random()*1.5);s.stop(t+a+d+.05);
}
/* ---------- efektler ---------- */
const SFX={
  tick:t=>tone(1500,t,.018,{type:"square",vol:.05,verb:0}),
  hit:t=>{noise(t,.07,{type:"lowpass",f:2400,vol:.42,verb:.3});tone(150,t,.11,{vol:.3,glide:.5,verb:.1})},           // topa vuruş: şaplak + tok gövde
  spike:t=>{noise(t,.09,{type:"lowpass",f:3200,vol:.55,verb:.35});tone(120,t,.16,{vol:.38,glide:.45})},
  bounce:t=>{tone(95,t,.12,{vol:.3,glide:.6,verb:.2});noise(t,.03,{type:"lowpass",f:900,vol:.25})},
  whistle:t=>{const o=AC.createOscillator(),l=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain(),bp=AC.createBiquadFilter();
    o.type="sine";o.frequency.value=2650;l.frequency.value=34;lg.gain.value=90;l.connect(lg);lg.connect(o.frequency);bp.type="bandpass";bp.frequency.value=2650;bp.Q.value=3;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.setValueAtTime(.16,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+.42);
    o.connect(bp);bp.connect(g);out(g,.3);o.start(t);l.start(t);o.stop(t+.45);l.stop(t+.45)},
  point:t=>{tone(784,t,.09,{type:"triangle",vol:.1});tone(1175,t+.07,.18,{type:"triangle",vol:.1});},
  lose:t=>{tone(330,t,.14,{type:"triangle",vol:.09,glide:.8});tone(247,t+.12,.26,{type:"triangle",vol:.09,glide:.85})},
  bad:t=>{tone(140,t,.24,{type:"sawtooth",vol:.07,verb:.1});tone(147,t,.24,{type:"sawtooth",vol:.05})},
  coin:t=>{tone(988,t,.06,{type:"square",vol:.05});tone(1319,t+.06,.2,{type:"square",vol:.05})},
  drink:t=>{for(let i=0;i<6;i++)tone(400+Math.random()*500,t+i*.05,.05,{vol:.06,glide:1.6,verb:0})},
  win:t=>{[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.1,i===3?.5:.12,{type:"triangle",vol:.1}));tone(262,t,.7,{type:"sine",vol:.08})},
  level:t=>{[784,988,1175,1568].forEach((f,i)=>tone(f,t+i*.09,i===3?.6:.1,{type:"triangle",vol:.09}));[392,494].forEach(f=>tone(f,t+.27,.6,{vol:.05}))},
  clutch:t=>{ // davul gümbürtüsü + yükselen akor
    for(let i=0;i<3;i++)tone(95,t+i*.16,.22,{vol:.32,glide:.5,verb:.4});
    [440,554,659].forEach((f,i)=>tone(f,t+.45+i*.02,.7,{type:"triangle",vol:.06,a:.08}));crowdSet(1,.6)},
  cheer:t=>crowdReact(true,1)
};
function snd(type){
  if(!acx())return;const f=SFX[type];if(!f)return;
  try{f(AC.currentTime+.005)}catch(e){}
}
/* ---------- seyirci ---------- */
function crowdStart(level=.4){
  if(!acx())return;crowdStop(0);
  const t=AC.currentTime,C={level,base:level,nodes:[]};
  const src=AC.createBufferSource();src.buffer=AU.noise;src.loop=true;
  // üç bant: gövde (uğultu), sesler, ıslık/çığlık; her biri yavaş rastgele LFO ile dalgalanır
  const bands=[[420,.8,.5],[1100,1.2,.32],[2600,2,.12]];
  C.g=AC.createGain();C.g.gain.value=0.0001;
  bands.forEach(([f,q,v])=>{const bp=AC.createBiquadFilter(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();
    bp.type="bandpass";bp.frequency.value=f;bp.Q.value=q;g.gain.value=v;l.frequency.value=.15+Math.random()*.35;lg.gain.value=v*.45;l.connect(lg);lg.connect(g.gain);
    src.connect(bp);bp.connect(g);g.connect(C.g);l.start(t);C.nodes.push(l)});
  out(C.g,.15,AU.crowdB);src.start(t);C.src=src;
  C.g.gain.linearRampToValueAtTime(.05+level*.16,t+1.2);
  AU.crowd=C;
}
function crowdSet(level,secs=1){
  const C=AU.crowd;if(!C||!AC)return;const t=AC.currentTime;level=clamp(level,0,1);C.level=level;
  C.g.gain.cancelScheduledValues(t);C.g.gain.setValueAtTime(Math.max(.0001,C.g.gain.value),t);C.g.gain.linearRampToValueAtTime(.05+level*.2,t+secs);
  // kritik an: ritmik alkış (gittikçe hızlanır)
  clearTimeout(C.clap);
  if(level>=.9){let n=0;const clap=()=>{if(AU.crowd!==C||C.level<.9||!AC)return;const tt=AC.currentTime;
      for(let k=0;k<5;k++)noise(tt+Math.random()*.03,.05,{type:"highpass",f:1400+Math.random()*900,vol:.06,verb:.25,bus:AU.crowdB});
      n++;C.clap=setTimeout(clap,Math.max(260,560-n*25))};clap()}
}
function crowdReact(win,big=.6){
  if(!acx())return;const t=AC.currentTime;
  const B=AU.crowdB;
  if(win){const L=1+big*1.1;
    noise(t,L,{type:"bandpass",f:1150,q:.7,vol:.18+big*.42,a:.09,verb:.4,fEnd:820,bus:B});noise(t+.04,L*.6,{type:"bandpass",f:2700,q:1.4,vol:.07+big*.18,a:.06,verb:.3,bus:B});
    cheerVoices(t,L,big);
    for(let k=0,n=8+big*22;k<n;k++)noise(t+.18+Math.random()*(L+.2),.045,{type:"highpass",f:1300+Math.random()*1200,vol:.05+big*.05+Math.random()*.04,verb:.2,bus:B});
    if(Math.random()<big*.7)tone(1900+Math.random()*500,t+.25+Math.random()*.4,.3,{vol:.03,glide:1.35,a:.03,verb:.4,bus:B})}
  else noise(t,.8+big*.5,{type:"bandpass",f:520,q:1.1,vol:.08+big*.14,a:.12,verb:.3,fEnd:300,bus:B}); // "ıııı"
}
/* kalabalığın "heeey!" sesi: farklı perdeden birkaç ses, ağız biçimini taklit eden iki filtreden geçer */
function cheerVoices(t,L,big){
  const bus=AC.createGain(),f1=AC.createBiquadFilter(),f2=AC.createBiquadFilter(),g2=AC.createGain(),n=Math.round(5+big*6);
  f1.type=f2.type="bandpass";f1.Q.value=3;f2.Q.value=5;f1.frequency.setValueAtTime(480,t);f1.frequency.linearRampToValueAtTime(760,t+.18);f1.frequency.linearRampToValueAtTime(560,t+L);
  f2.frequency.setValueAtTime(1900,t);f2.frequency.linearRampToValueAtTime(1350,t+L);g2.gain.value=.55;
  bus.connect(f1);bus.connect(f2);f2.connect(g2);out(f1,.45,AU.crowdB);out(g2,.35,AU.crowdB);
  for(let i=0;i<n;i++){const o=AC.createOscillator(),g=AC.createGain(),s=t+Math.random()*.16,d=L*(.55+Math.random()*.45),f=(i%2?150:255)*(.85+Math.random()*.45);
    o.type="sawtooth";o.frequency.setValueAtTime(f*.82,s);o.frequency.linearRampToValueAtTime(f*1.22,s+.2);o.frequency.linearRampToValueAtTime(f*.9,s+d);
    env(g,s,.07,(.28+big*.62)/Math.sqrt(n),d);o.connect(g);g.connect(bus);o.start(s);o.stop(s+d+.15)}
}
const FAN={home:true,t:0,w:null};
function fanReact(ours,big=.6){
  const n=performance.now();if(n-FAN.t<1700&&FAN.w===ours)return;FAN.t=n;FAN.w=ours; // aynı sayı iki kez kutlanmasın
  if(typeof crowdCheer==="function"&&A3.ready)crowdCheer(1.5+big,ours);
  if(!AU.crowd)return;const home=ours===FAN.home;
  try{crowdReact(true,home?big:big*.3);if(home?big>.75:true)crowdReact(false,home?.1:.55)}catch(e){}
}
function crowdStop(secs=1.5){
  const C=AU.crowd;if(!C)return;AU.crowd=null;clearTimeout(C.clap);if(!AC)return;const t=AC.currentTime;
  try{C.g.gain.cancelScheduledValues(t);C.g.gain.setValueAtTime(Math.max(.0001,C.g.gain.value),t);C.g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.05,secs));
    C.src.stop(t+secs+.1);C.nodes.forEach(n=>n.stop(t+secs+.1))}catch(e){}
}

/* ---------- FAZ 14: ÖZGÜN TEZAHÜRATLAR ----------
   Kayıt ya da gerçek kulüp melodisi YOK: her takımın tezahüratı adından tohumlanan özgün bir desenle üretilir –
   davul (alçak ton), el çırpma (gürültü patlaması), kısa korna motifi (pentatonik 3–4 nota) ve kalabalık "hey!" (biçimlendirilmiş gürültü).
   Türler: "run" (seri), "set" (set sayısı / set galibiyeti), "comeback" (geri dönüş), "derby" (ezeli rakip, daha uzun).
   Aynı tezahürat arka arkaya çalmaz; en az 9 sn bekleme. vol: ev sahibi tribünü 1, deplasman tribünü ~.5 */
const CHANT={last:-1e9,lastKey:""};
function chant(team,kind,vol=1){
  if(!acx()||!AU.chant||volOf("vs_chant")===0)return false;
  const now=performance.now();if(now-CHANT.last<9000)return false;
  const r=seedRng("tezahurat|"+team),pats=[[1,0,1,0,1,1,0,1],[1,1,0,1,1,1,0,0],[1,0,0,1,0,1,1,1],[1,0,1,1,0,1,0,1],[1,1,1,0,1,1,1,0]];
  const pi=Math.floor(r()*pats.length),alt=Math.floor(r()*pats.length),bpm=112+Math.floor(r()*30),root=196*Math.pow(2,Math.floor(r()*5)/12);
  const scale=[0,2,4,7,9,12],motif=[0,1,2,3].map(()=>scale[Math.floor(r()*scale.length)]);
  const key=team+kind+(Math.random()<.5?"a":"b");if(key===CHANT.lastKey&&Math.random()<.7)return false;CHANT.lastKey=key;CHANT.last=now;
  const bars=kind==="derby"?3:kind==="run"?1:2,P=kind==="comeback"?pats[alt]:pats[pi],step=60/bpm/2,t0=AC.currentTime+.05,B=AU.chant,v=clamp(vol,.2,1.2);
  for(let b=0;b<bars;b++)P.forEach((x,i)=>{const t=t0+(b*8+i)*step;
    if(i%2===0)tone(78,t,.16,{type:"sine",vol:.32*v,glide:.55,verb:.15,bus:B}); // davul
    if(x)for(let k=0;k<6;k++)noise(t+Math.random()*.025,.045,{type:"highpass",f:1300+Math.random()*1000,vol:.05*v,verb:.3,bus:B})}); // çırpma
  const tm=t0+bars*8*step;
  motif.forEach((n,i)=>tone(root*Math.pow(2,n/12),tm+i*step*1.5,step*1.3,{type:"sawtooth",vol:.045*v,a:.02,verb:.35,bus:B})); // korna
  noise(tm+motif.length*step*1.5,.32,{type:"bandpass",f:760,q:2.2,vol:.22*v,a:.03,verb:.4,bus:B}); // "hey!"
  noise(tm+motif.length*step*1.5,.28,{type:"bandpass",f:1250,q:2.5,vol:.12*v,a:.03,verb:.4,bus:B});
  return true;
}
