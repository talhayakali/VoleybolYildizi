"use strict";
/* =========================================================
   KRİTİK AN SAHNELERİ – 3D, kamera oyuncunun arkasında (yedek: 2D kuşbakışı)
   Her an TEK PARMAK HAREKETİ: smaç/servis = yukarı çiz ve bırak; blok = sürükle, bırakınca zıpla;
   manşet = oyuncuyu halkaya sürükle; pas = basılı tutup smaççıya çiz, renk göstergesi yeşilken bırak.
   Kurallar shotlogic.js'de (3D, 2D ve test botu aynı motoru kullanır).
   ========================================================= */
const M3={id:0,BT:.05,PACE:.8}; // BT: nişan sırasında zaman, PACE: yaklaşma ve servis atışının hızı
const SEG_H={out:.5,drop:.08,bounce:.55,stuff:.25,deflect:1.4,blockout:.9,dig:1.1};
function momSlot(){return!S?1:S.pos==="Pasör"?0:S.pos==="Orta Oyuncu"?2:S.pos==="Pasör Çaprazı"?3:S.pos==="Libero"?4:1}
function vib(p){try{if(LS.get("vs_vib")!=="0"&&navigator.vibrate)navigator.vibrate(p)}catch(e){}}
function momState(kind,phase,extra){window.__mom=Object.assign({kind,phase,id:M3.cur},extra||{})}
function momClear(){window.__mom=null}
const RES_WORD={kill:"Sayı!",blockout:"Blok-out!",ace:"Servis sayısı!",dug:"Savunuldu",deflect:"Bloktan döndü",stuff:"Blok yedin",net:"File!",out:"Aut!",antenna:"Anten!",late:"Geç kaldın"};

/* ---------- Ortak arayüz parçaları ---------- */
/* kaydırma yolunun eğriliği → falso (−1..1). Ekranda sağa şişen çizgi +x yönüne falso */
function swipeCurve(pts){
  if(pts.length<3)return 0;const A=pts[0],B=pts[pts.length-1],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<40)return 0;
  let m=0;for(const p of pts){const c=(dx*(p[1]-A[1])-dy*(p[0]-A[0]))/L;if(Math.abs(c)>Math.abs(m))m=c}
  return clamp(-m/(L*.3),-1,1);
}
/* kuşbakışı nişan haritası (3D'de köşede mini harita, 2D'de ana oyun alanı) */
function aimMapRange(st){return st.serve?{x0:-5.4,x1:5.4,z0:-10.2,z1:1.4}:{x0:-5.4,x1:5.4,z0:-10.2,z1:3.4}}
function drawAimMap(c,W,H,st,K,inp,gt,big){
  const R=aimMapRange(st),X=x=>(x-R.x0)/(R.x1-R.x0)*W,Z=z=>(z-R.z0)/(R.z1-R.z0)*H,s=W/(R.x1-R.x0);
  c.clearRect(0,0,W,H);c.fillStyle=big?"#10262b":"rgba(8,20,24,.78)";c.fillRect(0,0,W,H);
  c.fillStyle="#d9752c";c.fillRect(X(-4.5),Z(-9),9*s,Z(0)-Z(-9));
  if(!st.serve){c.fillStyle="#2c6fb4";c.fillRect(X(-4.5),Z(0),9*s,Math.min(H,Z(3.2))-Z(0))}
  c.strokeStyle="#fff";c.lineWidth=big?2:1.2;c.strokeRect(X(-4.5),Z(-9),9*s,Z(0)-Z(-9));
  c.beginPath();c.moveTo(X(-4.5),Z(-3));c.lineTo(X(4.5),Z(-3));c.stroke();
  c.lineWidth=big?5:3;c.strokeStyle="#f4f4f4";c.beginPath();c.moveTo(X(-4.9),Z(0));c.lineTo(X(4.9),Z(0));c.stroke();
  c.fillStyle="#ff3b3b";[-4.5,4.5].forEach(x=>c.fillRect(X(x)-2,Z(0)-5,4,10));
  // savunmacılar
  st.defs.forEach(d=>{c.fillStyle="rgba(120,180,255,.18)";c.beginPath();c.arc(X(d.x),Z(d.z),d.reach*s,0,7);c.fill();
    c.fillStyle="#3d8bff";c.strokeStyle="#fff";c.lineWidth=1.5;c.beginPath();c.arc(X(d.x),Z(d.z),big?7:4,0,7);c.fill();c.stroke()});
  // blok
  (st.block||[]).forEach(b=>{const bx=blockerAt(b,gt||0);c.fillStyle=b.late?"#ffb020":"#ff4455";c.fillRect(X(bx)-.37*s,Z(0)-(big?9:6),.74*s,big?9:6);
    if(b.late&&Math.abs(b.fx-bx)>.05){c.strokeStyle="#ffb020";c.lineWidth=2;const y=Z(0)-(big?16:10);c.beginPath();c.moveTo(X(bx),y);c.lineTo(X(b.fx),y);c.stroke();
      c.beginPath();c.moveTo(X(b.fx),y);c.lineTo(X(b.fx)-Math.sign(b.fx-bx)*6,y-4);c.lineTo(X(b.fx)-Math.sign(b.fx-bx)*6,y+4);c.fill()}});
  // vuruş noktası
  c.fillStyle="#ffd23f";c.strokeStyle="#111";c.lineWidth=1.5;c.beginPath();c.arc(X(st.x0),Z(Math.min(st.z0,R.z1-.3)),big?8:5,0,7);c.fill();c.stroke();
  if(K&&inp){
    const bad=K.net||K.out||K.ant||K.blk==="stuff",warn=K.blk==="edge";
    const col=bad?"#ff4455":warn?"#ffb020":"#ffe14a";
    c.strokeStyle=col;c.lineWidth=big?3:2;c.setLineDash(big?[8,6]:[5,4]);c.beginPath();
    for(let i=0;i<=20;i++){const p=K.P(i/20);i?c.lineTo(X(p.x),Z(Math.min(p.z,R.z1-.3))):c.moveTo(X(p.x),Z(Math.min(p.z,R.z1-.3)))}c.stroke();c.setLineDash([]);
    c.fillStyle=col+"40";c.beginPath();c.arc(X(K.tx),Z(K.tz),Math.max(3,K.sd*s*1.2),0,7);c.fill();
    c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(X(K.tx),Z(K.tz),big?9:6,0,7);c.stroke();
  }
}
/* nişan uyarısı (önizlemeden) */
function aimWarn(st,K){
  if(K.ant)return["bad","Anten dışı"];if(K.net)return["bad","Fileye takılır"];if(K.out)return["bad","Aut riski"];
  if(K.blk==="stuff")return["bad","Bloğa çarpar"];
  if(K.blk==="edge")return K.cls==="hard"||K.cls==="over"?["good","Eli kullan: blok-out"]:["warn","Blok kenarı"];
  if(K.cls==="over")return["warn","Aşırı güç – çok riskli"];
  return null;
}
/* ---------- Tek parmak girişi (smaç / servis) ----------
   Tek hareket: bas → yukarı çiz → bırak = vur. Çizginin bittiği yer topun düşeceği yerdir.
   Çok kısa dokunuşlar vuruş sayılmaz, yeniden denenir. surf: dokunma yüzeyi, map(x,y,start)→{tx,tz} */
function shotInput(st,ui,surf,map,onPreview,opt={}){
  return new Promise(done=>{
    const timer=ui.querySelector(".m3-timer i"),chip=ui.querySelector(".m3-chip"),H=()=>Math.max(420,surf.getBoundingClientRect().height);
    let t=0,pts=[],start=null,t0=0,aim=opt.def||{tx:-st.x0*.35,tz:st.serve?-5.5:-5.2},fired=false,raf=0,last=performance.now(),drag=false;
    const len=()=>{let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L};
    const inp=()=>{const c=swipeCurve(pts),v=start?len()/H()/Math.max(.12,(performance.now()-t0)/1000):.5;
      return softenShort(st,{power:swipePower(st,v,c,opt.type),tx:aim.tx,tz:aim.tz,curve:Math.abs(c)<.14?0:c*(st.serve?1:.8),gt:t*(opt.bt||M3.BT)})};
    const fire=late=>{if(fired)return;fired=true;cancelAnimationFrame(raf);off();const r=inp();if(late&&!start)r.power=st.serve?.4:.5;r.late=!!late;r.time=t;done(r)};
    const loop=now=>{if(typeof ACT_RUN!=="undefined"&&ACT_RUN&&ACT_RUN.asking){last=now;raf=requestAnimationFrame(loop);return} // çıkış onayı açıkken süre durur
      const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
      timer&&(timer.style.transform=`scaleX(${Math.max(0,1-t/st.window)})`);
      const q=inp();onPreview&&onPreview(q,t,drag,pts);
      if(chip){const k=POWER_CLS(q.power);chip.textContent=drag?SHOT_N[k]+(st.serve?" servis":k==="tip"?"":" smaç"):"";chip.className="m3-chip "+k+(drag?" on":"")}
      if(t>=st.window){fire(true);return}
      raf=requestAnimationFrame(loop)};
    raf=requestAnimationFrame(loop);
    const pd=e=>{if(fired||start)return;e.preventDefault();start=[e.clientX,e.clientY];t0=performance.now();pts=[start];try{surf.setPointerCapture(e.pointerId)}catch(_){}snd("tick")};
    const pm=e=>{if(fired||!start)return;pts.push([e.clientX,e.clientY]);if(pts.length>90)pts.splice(1,1);
      if(!drag&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>16)drag=true;
      if(drag){const a=map(e.clientX,e.clientY,start);if(a)aim=a}};
    const pu=e=>{if(fired||!start)return;
      if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<34){start=null;pts=[];drag=false;opt.onShort&&opt.onShort();return}
      const a=map(e.clientX,e.clientY,start);if(a)aim=a;fire(false)};
    surf.addEventListener("pointerdown",pd);surf.addEventListener("pointermove",pm);surf.addEventListener("pointerup",pu);surf.addEventListener("pointercancel",pu);
    const off=()=>{surf.removeEventListener("pointerdown",pd);surf.removeEventListener("pointermove",pm);surf.removeEventListener("pointerup",pu);surf.removeEventListener("pointercancel",pu)};
  });
}
/* parmak izinin ekrandaki çizgisi */
function drawTrace(svg,pts,cls){
  if(!svg)return;if(!pts||pts.length<2){svg.innerHTML="";return}
  const col={tip:"#6fe3ff",ctrl:"#ffd84a",hard:"#ff7a3d",over:"#ff4455"}[cls]||"#fff",d=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(0)+" "+p[1].toFixed(0)).join(""),e=pts[pts.length-1];
  svg.innerHTML=`<path d="${d}" stroke="${col}" stroke-opacity=".28" stroke-width="18"/><path d="${d}" stroke="${col}" stroke-width="5"/><circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="9" fill="${col}"/><circle cx="${e[0]}" cy="${e[1]}" r="14" stroke="#fff" stroke-width="3" fill="${col}"/>`;
}
const MOM_HINT={smac:["Yukarı çiz, bırak","Uzun çizgi sert smaç, kısa çizgi plase"],servis:["Yukarı çek, bırak","Uzun çizgi derine düşer"],
  blok:["Sürükle, zıplamak için bırak","Halka yeşilken bırak"],defans:["Oyuncunu halkaya sürükle","Top gelene kadar içinde kal"],pas:["Basılı tut, smaççıya çiz","Gösterge yeşilken bırak. Yön değiştirirsen blok yanılır"]};
/* üst şerit: skor hapı + tek satır yönerge + süre */
function momHUD(kind,o,base,extra){
  const h=MOM_HINT[kind],first=!LS.get("vs_tut_"+kind),sb=base&&base.sb;
  return`<div class="m3-top">${sb?`<div class="m3-sb"><span>${abbr(base.me)}</span><b>${sb.a}</b><i></i><b>${sb.b}</b><span>${abbr(base.opp)}</span></div>`:""}
    <div class="m3-hint${first?" first":""}${o.clutch?" clutch":""}"><b>${h[0]}</b><span>${h[1]}</span>${extra||""}<div class="m3-timer"><i></i></div></div>${kind==="pas"?setGaugeHTML():""}</div>`;
}
/* FAZ 11 – pas göstergesi: renkli şerit + gidip gelen ibre + o anki başarı şansı */
function setGaugeHTML(){return`<div class="set-g idle"><div class="sg-tr"><i class="r"></i><i class="o"></i><i class="y"></i><i class="g"></i><b class="sg-nd"></b></div><span class="sg-p">Basılı tut</span></div>`}
function setGaugeShow(el,L){
  if(!el)return;const v=L.v(),b=setBand(v),st=L.vRel!=null?"lock":L.start?"run":"idle";
  el.className="set-g "+st+" b"+b;el.querySelector(".sg-nd").style.left=(v*100)+"%";
  el.querySelector(".sg-p").textContent=st==="idle"?"Basılı tut":"%"+Math.round(setChance(v)*100);
}
function momTitle(kind,o,base,sub){
  return`<div class="m3-tag ${o.clutch?"clutch":""}"><small>${o.tut?"Alıştırma":o.training?"Antrenman":base.matchPoint?"Maç sayısı":o.clutch?"Set sayısı":"Kritik an"}</small><b>${{smac:"Smaç",servis:"Servis",blok:"Blok",defans:"Manşet",pas:"Pas"}[kind]}</b>${sub?`<span>${sub}</span>`:""}</div>`;
}
/* servis türü seçimi: FLOAT (güvenli) / ZIPLA (güçlü). Süre dolarsa FLOAT */
/* FAZ 14: servis hedefi aynı kartta – rakibin üç karşılayıcısı (sol / orta / sağ) manşet puanıyla. Hedef seçmek zorunlu değil;
   seçilirse servisin o oyuncuya düşerse karşılama kalitesi onun manşetine göre hesaplanır (match.js). */
function serveChoice(ui,st){
  return new Promise(r=>{
    const R3=st&&st.recv3,b=document.createElement("div");b.className="sv-ch";
    b.innerHTML=`${R3?`<small>Hedef (isteğe bağlı)</small><div class="sv-tg">${R3.map((p,i)=>`<button data-g="${i}" aria-pressed="false"><b>${["Sol","Orta","Sağ"][i]}</b><span>${p.n} • M ${p.man}</span></button>`).join("")}</div>`:""}
      <small>Servis türü</small><div><button data-t="float"><b>Float</b><span>Güvenli, süzülür</span></button><button data-t="jump" class="hot"><b>Zıpla</b><span>Sert, riskli</span></button></div>`;
    ui.appendChild(b);let ok=false;const end=t=>{if(ok||!b.isConnected)return;ok=true;clearTimeout(tm);b.remove();snd("tick");r(t)};
    const tm=setTimeout(()=>end("float"),6000);
    b.querySelectorAll("[data-t]").forEach(x=>x.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();end(x.dataset.t)}));
    b.querySelectorAll("[data-g]").forEach(x=>x.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();const i=+x.dataset.g;
      st.target=st.target===i?null:i;b.querySelectorAll("[data-g]").forEach(y=>{const on=+y.dataset.g===st.target;y.classList.toggle("on",on);y.setAttribute("aria-pressed",on)});snd("tick");
      if(A3.ready&&st.defs[i]&&use3D()){const d=st.defs[i];zoneRing().set(d.x,d.z,false,st.target!=null,.9)}}));
  });
}

/* ---------- Giriş noktası ---------- */
/* o: {stat,diff,clutch,training,opp,me,theme,matchPoint}  →  shotResolve sonucu (+replay) */
async function playShot(kind,base){
  const o=momentOpts(kind,base),st=shotSetup(kind,o);M3.cur=++M3.id;
  let R=null;
  if(use3D()&&a3init()){try{R=await shot3D(kind,st,o,base||{})}catch(e){console.error(e);shotCleanup3D()}}
  if(!R)R=await shot2D(kind,st,o,base||{});
  if(R){R.target=st.target;R.pg=st.pg;if(st.serve&&R.r==="rally"&&st.recv3){ // karşılayan: hedeflenen ya da topa en yakın
    R.recvBy=R.defender&&R.defender.rc?R.defender.rc:st.target!=null?st.recv3[st.target]:pick(st.recv3)}}
  momClear();LS.set("vs_tut_"+kind,"1");
  return R;
}
/* eski API (antrenman vb.): {r:"point"|"rally"|"out"|"blocked", text} */
async function shotGame(kind,statVal,diff,{clutch=false,training=false}={}){
  const R=await playShot(kind,{stat:statVal,diff,clutch,training});
  return{r:R.r==="point"?"point":R.r==="rally"?"rally":R.type==="stuff"?"blocked":"out",text:R.text,R};
}
function replayData(st,inp,R){
  return{kind:st.kind,st:{x0:st.x0,z0:st.z0,cy:st.cy,netH:st.netH,serve:st.serve,block:st.block,defs:st.defs,lane:st.lane},inp,
    res:{tx:R.tx,tz:R.tz,T:R.T,vy:R.vy,bulge:R.bulge,spd:R.spd,path:R.path,type:R.type,cls:R.cls,r:R.r,P:R.P,text:R.text}};
}

/* ---------- 2D yedek ---------- */
function shot2D(kind,st,o,base){
  return new Promise(async res=>{
    const serve=st.serve,ttl=serve?"Servis":"Smaç";
    const ov=modal(`<div class="m2d"><div class="m2d-top"><b>${ttl}</b>${o.clutch?`<span class="kbadge">Kritik an</span>`:""}${o.training?`<span class="dim small">Antrenman</span>`:""}</div>
      ${momHUD(kind,o,base)}
      <div class="m2d-play"><canvas id="m2c" width="600" height="${serve?660:760}"></canvas><div class="m3-chip"></div><div class="m3-warn" id="m2w"></div></div>
      <div class="m3-res" id="m2r"></div></div>`,"m2dm");
    const cv=ov.querySelector("#m2c"),c=cv.getContext("2d"),W=cv.width,H=cv.height,Rg=aimMapRange(st);
    drawAimMap(c,W,H,st,null,null,0,true);let type=null;
    if(serve){momState(kind,"choose");type=await serveChoice(ov.querySelector(".m2d-play"),st);serveType(st,type)}
    momState(kind,"input",{aim:null});
    const toCourt=(x,y)=>{const r=cv.getBoundingClientRect();return{tx:Rg.x0+(x-r.left)/r.width*(Rg.x1-Rg.x0),tz:Math.min(-.3,Rg.z0+(y-r.top)/r.height*(Rg.z1-Rg.z0))}};
    // tur botu için iyi bir hedefin ekran noktası
    setTimeout(()=>{const b=shotBotInput(st,.8),r=cv.getBoundingClientRect();if(window.__mom)window.__mom.aim=[r.left+(b.tx-Rg.x0)/(Rg.x1-Rg.x0)*r.width,r.top+(b.tz-Rg.z0)/(Rg.z1-Rg.z0)*r.height,0]},30);
    const w=ov.querySelector("#m2w");
    const inp=await shotInput(st,ov,cv,(x,y)=>toCourt(x,y),(i,t,drag)=>{const K=shotPreview(st,i);drawAimMap(c,W,H,st,drag?K:null,i,i.gt,true);
      const a=drag&&aimWarn(st,K);w.className="m3-warn"+(a?" on "+a[0]:"");w.textContent=a?a[1]:""},{type});
    const R=shotResolve(st,inp);R.replay=replayData(st,inp,R);
    momState(kind,"result");
    // sonuç animasyonu (kuşbakışı)
    snd(R.r==="point"?"point":R.r==="rally"?"hit":"bad");vib(R.r==="point"?[20,40,30]:25);
    const t0=performance.now(),dur=Math.min(1.6,R.path.reduce((a,g)=>a+g.dur,0))*1000;
    await new Promise(rs=>{const f=now=>{const u=Math.min(1,(now-t0)/dur);drawAimMap(c,W,H,st,null,null,inp.gt+u*R.T,true);
      const p=pathAt(R,u*R.path.reduce((a,g)=>a+g.dur,0));const X=(p.x-Rg.x0)/(Rg.x1-Rg.x0)*W,Z=(p.z-Rg.z0)/(Rg.z1-Rg.z0)*H;
      c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.arc(X,Z,9,0,7);c.fill();c.fillStyle="#fff";c.strokeStyle="#e30a17";c.lineWidth=3;c.beginPath();c.arc(X,Z-p.y*7,9+p.y*1.4,0,7);c.fill();c.stroke();
      if(u<1&&ov.isConnected)requestAnimationFrame(f);else rs()};requestAnimationFrame(f)});
    const rr=ov.querySelector("#m2r");rr.className="m3-res on "+(R.r==="point"?"good":R.r==="rally"?"mid":"bad");rr.innerHTML=`<b>${RES_WORD[R.type]||""}</b><span>${R.text}</span>`;
    await sleep([1400,1000,650][matchSpeed()]);ov.remove();res(R);
  });
}
/* yol üzerinde t anındaki top (2D/3D ortak) */
function pathAt(R,t){
  let acc=0;for(const g of R.path){if(t<=acc+g.dur||g===R.path[R.path.length-1]){const u=clamp((t-acc)/g.dur,0,1);
    if(g.kind==="fly")return R.P(Math.min(1,t/R.T));return arcPos(g.from,g.to,g.h!=null?g.h:SEG_H[g.kind]||.5,u)}acc+=g.dur}
  return R.P(1);
}
function arcPos(A,B,h,u){return{x:A.x+(B.x-A.x)*u,y:A.y+(B.y-A.y)*u+h*4*u*(1-u),z:A.z+(B.z-A.z)*u}}

/* ---------- 3D sahne ---------- */
function momStage(){
  let o=document.querySelector(".stage3d.mom");
  if(!o){o=document.createElement("div");o.className="stage3d mom";
    o.innerHTML=`<div class="gl-host"></div><div class="cine t"></div><div class="cine b"></div><svg class="m3-draw" fill="none" stroke-linecap="round" stroke-linejoin="round"></svg><div class="m3-lbls"></div><div class="m3-ui"></div>`;document.body.appendChild(o)}
  return o;
}
function tweenTS(to,dur=.15){return new Promise(r=>{const from=A3.timeScale;let t=0;const off=a3tick((s,dt)=>{t+=dt;const u=Math.min(1,t/dur);A3.timeScale=from+(to-from)*u;if(u>=1){off();r()}})})}
const realWait=s=>new Promise(r=>{let t=0;const off=a3tick((sd,dt)=>{t+=dt;if(t>=s){off();r()}})});
function aimObjects(){
  if(M3.aim)return M3.aim;
  const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.RingGeometry(.22,.3,32),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.95,depthWrite:false}));ring.rotation.x=-Math.PI/2;
  const disc=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.18,depthWrite:false}));disc.rotation.x=-Math.PI/2;
  const N=40,geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(N*3),3));
  const line=new THREE.Line(geo,new THREE.LineDashedMaterial({color:0xffe14a,dashSize:.25,gapSize:.15,transparent:true,opacity:.95,depthTest:false}));line.renderOrder=5;line.frustumCulled=false;
  g.add(ring,disc,line);g.visible=false;A3.scene.add(g);
  M3.aim={g,ring,disc,line,N};return M3.aim;
}
function aimShow(K){
  const A=aimObjects(),bad=K.net||K.out||K.ant||K.blk==="stuff",warn=K.blk==="edge",col=bad?0xff4455:warn?0xffb020:0xffe14a;
  A.g.visible=true;A.line.visible=A.disc.visible=true;A.ring.position.set(K.tx,.03,K.tz);A.disc.position.set(K.tx,.025,K.tz);A.disc.scale.setScalar(Math.max(.25,K.sd*1.2));
  const pos=A.line.geometry.attributes.position;for(let i=0;i<A.N;i++){const p=K.P(i/(A.N-1));pos.setXYZ(i,p.x,Math.max(.05,p.y),p.z)}pos.needsUpdate=true;A.line.computeLineDistances();
  [A.ring,A.disc,A.line].forEach(m=>m.material.color.setHex(col));
}
function aimHide(){if(M3.aim)M3.aim.g.visible=false}
/* sahneyi kur: takımlar ve tema */
function momPrep(o,base){
  const fem=S?S.gender==="Kadın":true;setNetHeight(S?S.gender:"Kadın");
  setTheme(base.theme||"normal");
  const meN=base.me||(S?myTeam().n:"Biz"),opN=base.opp||"Rakip SK";
  setupTeams(meN,opN,fem,momSlot(),S&&S.pos==="Libero");
  A3.players.forEach(p=>{p.group.visible=true;p.blk=null;p.ln=null;p.jp=p.wall=0;p.ghost(null)});meMarker(false);
  A3.timeScale=1;trailPush(false);if(A3.netMat)A3.netMat.opacity=.7;
}
function shotCleanup3D(){
  try{aimHide();if(M3.zone)M3.zone.g.visible=false;if(M3.fx)M3.fx.visible=false;if(A3.players)A3.players.forEach(p=>{p.group.visible=true;p.ghost(null)});if(A3.netMat)A3.netMat.opacity=1;A3.timeScale=1;A3.camCtl.bob=0;if(A3.me)A3.me.group.visible=true;A3.trailPts&&(A3.trailPts.length=0);trailPush(false)}catch(e){}
  const st=document.querySelector(".stage3d.mom");if(st){if(!st.dataset.keep)a3unmount();st.remove()}
}
/* kameranın önüne giren takım arkadaşını sahneden çeker */
function camClear(keep){const T=A3.us.filter(p=>!keep.includes(p)&&p.group.visible);return()=>{const c=A3.cam.position;for(const p of T){const g=p.group.position,d=Math.hypot(g.x-c.x,g.z-c.z);p.group.visible=g.z<c.z-.5&&d>4.3}}}
function placeAt(p,x,z,face){p.group.position.set(x,0,z);if(face)p.lookAt(face[0],face[1])}
/* topu yol boyunca oynat (oyun zamanında; hız çarpanı ile) */
function playPath3D(R,{speed=1,onSeg}={}){
  return new Promise(res=>{let t=0,seg=-1;const total=R.path.reduce((a,g)=>a+g.dur,0);
    const off=a3tick((sdt)=>{const dt=sdt*speed;t+=dt;
      let acc=0,i=0;for(;i<R.path.length;i++){if(t<acc+R.path[i].dur)break;acc+=R.path[i].dur}
      if(i!==seg){seg=i;onSeg&&onSeg(i,R.path[i])}
      const p=pathAt(R,Math.min(t,total)),g=R.path[Math.min(i,R.path.length-1)];
      ballAt(p.x,Math.max(BALL_R,p.y),p.z,g&&g.kind==="fly"?16:6,dt);trailPush(g&&g.kind==="fly"&&R.spd>17);
      if(t>=total){off();trailPush(false);res()}});
  });
}
/* DOM etiketleri (blok okuma ipuçları) */
function momLabels(st,host,gtf){
  const L=[],add=(txt,cls,f)=>{const e=document.createElement("div");e.className="m3-lbl "+(cls||"");e.innerHTML=txt;host.appendChild(e);L.push({e,f})};
  if(!st.serve&&st.block.length){
    const late=st.block.find(b=>b.late);
    if(late)add(`Geç kalıyor ${late.v>0?"→":"←"}`,"warn",gt=>[blockerAt(late,gt),st.netH+.95,-.5]);
    if(st.block.length===1)add("Tek blok","good",()=>[st.block[0].x,st.netH+.95,-.5]);
    else if(st.btype==="lineOpen")add("Çizgi açık","good",()=>[clamp(st.x0+st.s*.9,-4.2,4.2),st.netH+.6,-.6]);
    else if(st.btype==="crossOpen")add("Çapraz açık","good",()=>[clamp(st.x0-st.s*1.7,-4.2,4.2),st.netH+.6,-.6]);
    else if(st.btype==="gap"){const a=st.block[0],b=st.block[1];add("Ara açık","good",gt=>[(a.x+blockerAt(b,gt))/2,st.netH+.55,-.5])}
    if(st.block.length===3)add("Üçlü blok","bad",()=>[st.block[2].x,st.netH+1.2,-.5]);
  }
  const upd=gt=>{for(const l of L){const [x,y,z]=l.f(gt),s=worldToScreen(x,y,z);l.e.style.transform=`translate(${clamp(s[0],48,innerWidth-118)}px,${clamp(s[1]-26,110,innerHeight-60)}px) translate(-50%,-100%)`;l.e.style.display=s[2]<1?"":"none"}};
  return{upd,clear:()=>L.forEach(l=>l.e.remove())};
}

/* ---------- Hareket planları (kritik anlar ve maç rallisi ortak) ----------
   Her plan tick(t) döndürür: oyuncu, eli/kolları tam temas anında topa denk gelecek şekilde koşar ve sıçrar. */
const yawTo=(dx,dz)=>Math.atan2(-dx,-dz);
/* smaç: koşu → 3 adım yaklaşma → sıçrama → temas (Tc). ry: gövde yönü (yaklaşma açısı) */
function spikePlan(p,B,Tc,ry,{lead=.5,clip="spike"}={}){
  const c=CLIPS[clip],R=reachFor(p,clip,B,ry),dx=-Math.sin(ry),dz=-Math.cos(ry),sd=B.z>=0?1:-1;
  const pt=k=>[R.x-dx*k,R.z-dz*k],F=[R.x,R.z],F0=pt(.42),A1=pt(2.3),A0=pt(2.3+lead*3),t0=Tc-c.hit,set=q=>p.group.position.set(q[0],0,sd*Math.max(.4,sd*q[1])),mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
  set(A0);p.group.rotation.y=ry;let st=0;
  return t=>{
    const q=t-t0;
    if(q<-lead){if(st===0){st=1;p.play("idle")}return}
    if(q<0){if(st<2){st=2;p.play("run",{loop:true})}set(mix(A0,A1,1+q/lead));return}
    if(st<3){st=3;p.play(clip,{from:q,jh:R.jh,blend:.1})}
    p.group.rotation.y=ry;
    const u=clamp(q/.62,0,1);if(q<.7)set(mix(A1,F0,1-Math.pow(1-u,1.35)));else if(q<c.hit)set(mix(F0,F,(q-.7)/(c.hit-.7)));else set(mix(F,[F[0]+dx*.35,F[1]+dz*.35],clamp((q-c.hit)/.4,0,1)));
  };
}
/* servis: yerden float ya da koşarak zıplama; A = topun elden çıktığı nokta/zaman */
function servePlan(p,B,Tc,ry,type){
  const jump=type==="jump",clip=jump?"jumpserve":"serve",c=CLIPS[clip],R=reachFor(p,clip,B,ry),dx=-Math.sin(ry),dz=-Math.cos(ry),t0=Tc-c.hit,back=jump?3.4:0;
  const jh=jump?R.jh:0,at=k=>[R.x-dx*k,R.z-dz*k],F=at(0),F0=at(jump?.7:0),A=at(back);
  p.group.position.set(A[0],0,A[1]);p.group.rotation.y=ry;p.play(clip,{from:Math.max(0,-t0),jh});
  const rel=jump?.34:.58,hand=[A[0]+Math.cos(ry)*(jump?.2:-.16)+dx*.42,jump?1.75:1.35,A[1]+dz*.42];
  return{t0:Math.min(0,t0),rel:t0+rel,hand,tick:t=>{const q=t-t0;if(!jump)return;const mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
    const P=q<.5?A:q<1.36?mix(A,F0,Math.pow(clamp((q-.5)/.8,0,1),1.15)):q<c.hit?mix(F0,F,(q-1.36)/(c.hit-1.36)):mix(F,[F[0]+dx*.7,F[1]+dz*.7],clamp((q-c.hit)/.4,0,1));p.group.position.set(P[0],0,P[1])}};
}
/* servis topunun havaya atılışı (gerçek serbest düşüş) */
function tossBall(pl,B,Tc,t,sdt){
  const h=pl.hand;if(t<pl.rel){ballAt(h[0],h[1],h[2]);return}
  const D=Tc-pl.rel,q=Math.min(D,t-pl.rel),u=q/D,vy=(B.y-h[1]+.5*GRAV*D*D)/D;ballAt(h[0]+(B.x-h[0])*u,h[1]+vy*q-.5*GRAV*q*q,h[2]+(B.z-h[2])*u,3,sdt);
}
/* blok: x hedefinde, el üst sınırı netH+top olacak şekilde; temas Tc */
function blockJump(p,top){const c=contactOf(p,"block");return clamp((A3.netH+top-.06-c.y)/p.scale,.22,.95)}
/* manşet: topu kol platformunda karşılar; T saniye sonra top B noktasında */
function digTo(p,B,T,far){
  const g=p.group,x0=g.position.x,z0=g.position.z,ry=g.rotation.y,clip=far?"dive":"dig",R=reachFor(p,clip,B,ry),c=CLIPS[clip];let q=0,st=0;
  const D=Math.max(.05,T),off=a3tick(dt=>{q+=dt;const u=clamp(q/D,0,1),k=far?u*u*(3-2*u):Math.min(1,u*1.25);g.position.x=x0+(R.x-x0)*k;g.position.z=z0+(R.z-z0)*k;
    // kısa mesafede kaymak yerine savunma adımı (shuffle), uzakta koşu – ayak kayması azalır
    if(!st&&q<D-c.hit){const d=Math.hypot(R.x-x0,R.z-z0);if(d>.1){st=1;p.play(d>.9?"run":"defmove",{loop:true,speed:d>.9?1.2:clamp(d/Math.max(.15,D-c.hit)/1.6,.8,1.6)})}}
    if(st<2&&q>=D-c.hit){st=2;p.play(clip,{from:Math.max(0,c.hit-(D-q)),blend:.1})}
    if(u>=1)off()});return off;
}
/* temas anı: toz/ışık halkası + kısa kare donması */
function impactFX(x,y,z,k=1){
  if(!M3.fx){M3.fx=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture("255,250,235"),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));M3.fx.visible=false;A3.scene.add(M3.fx)}
  const f=M3.fx;f.position.set(x,y,z);f.visible=true;let t=0;const off=a3tick((s,dt)=>{t+=dt;const u=t/.22;f.scale.setScalar((.35+u*1.1)*k);f.material.opacity=Math.max(0,1-u)*.9;if(u>=1){f.visible=false;off()}});
}
/* topun çevresindeki zamanlama halkası (DOM) */
function ringOn(el,k,ok,show){const b=A3.ball.position,s=worldToScreen(b.x,b.y,b.z),r=18+62*(1-clamp(k,0,1));el.style.cssText=`left:${s[0]}px;top:${s[1]}px;width:${r*2}px;height:${r*2}px;opacity:${show&&s[2]<1?1:0}`;el.className="m3-ring"+(ok?" ok":"")}

async function shot3D(kind,st,o,base){
  const stage=momStage(),host=stage.querySelector(".gl-host"),ui=stage.querySelector(".m3-ui"),lbl=stage.querySelector(".m3-lbls"),svg=stage.querySelector(".m3-draw");
  if(!a3mount(host)){stage.remove();return null}
  momPrep(o,base);momState(kind,"intro");
  const serve=st.serve,us=A3.us,them=A3.them,me=A3.me,spd=matchSpeed(),C={x:st.x0,y:st.cy,z:st.z0};
  const offs=[];const tick=f=>{const u=a3tick(f);offs.push(u);return u};
  // --- diziliş ---
  const defP=[];
  if(serve){
    placeTeams("recv");
    st.defs.forEach((d,i)=>{const p=them[i];placeAt(p,d.x,d.z,[st.x0,st.z0]);p.play("idle",{from:Math.random()});defP.push(p)});
    placeAt(them[5],.9,-.6,[0,5]);them[5].play("netidle");
    us.forEach((p,i)=>{if(p!==me){p.group.position.set(FORM.def[i][0],0,FORM.def[i][1]*.8);p.play(i<3?"netidle":"idle",{from:Math.random()})}});
  }else{
    placeTeams("att");
    let k=0;
    st.block.forEach(b=>{const p=them[k++];placeAt(p,b.late?b.x-b.v*.45:b.x+(Math.random()<.5?-.35:.35),-.5,[b.x,4]);p.group.rotation.y=Math.PI;p.play("netidle",{from:Math.random()*.9});p.blk=b});
    st.defs.forEach(d=>{const p=them[k++];if(!p)return;placeAt(p,d.x,d.z,[st.x0,2]);p.play("idle",{from:Math.random()});defP.push(p)});
    for(;k<6;k++){const p=them[k];placeAt(p,-st.s*4.0,-1.2,[0,3]);p.play("netidle")}
  }
  if(o.beach)[A3.us.bench,A3.them.bench].forEach(b=>b&&(b.group.visible=false)); // FAZ 14: plajda yedek yok
  if(o.beach){const nThem=serve?st.defs.length:st.block.length+st.defs.length;them.forEach((p,i)=>{if(i>=nThem)p.group.visible=false});
    us.forEach((p,i)=>{if(p!==me&&i!==(me===us[0]?2:0))p.group.visible=false})}
  tick(camClear([me]));
  // --- giriş ---
  stage.classList.add("cineOn");
  ui.innerHTML=momTitle(kind,o,base,serve?"":o.beach?"":st.ln.n+(st.pg&&st.pg!=="A"?` • ${st.pg} manşet`:""));
  const intro=[1.0,.8,.45][spd]*(o.clutch?1.25:1);
  let type=null,Tc,plan,cam;
  if(serve){
    placeAt(me,st.x0+.1,st.z0+.55,[st.x0*.6,-6]);me.play("stand");ballAt(st.x0+.35,1.15,st.z0+.25);
    camSet([st.x0+.75,2.3,st.z0+4.6],[st.x0*.6,1.35,-4],56);
    await realWait(intro);
    ui.innerHTML="";stage.classList.remove("cineOn");momState(kind,"choose");type=await serveChoice(ui,st);serveType(st,type);if(M3.zone)M3.zone.g.visible=false;C.y=st.cy;momState(kind,"intro");
    if(type==="jump")camTween([st.x0+.9,2.9,st.z0+8.4],[st.x0*.6,1.2,-4],56,.35);A3.timeScale=M3.PACE;
    const ry=yawTo(-st.x0*.4,-12);Tc=CLIPS[type==="jump"?"jumpserve":"serve"].hit;plan=servePlan(me,C,Tc,ry,type);
    cam=[[st.x0*.8,6.6,st.z0+6.4],[st.x0*.3,0,-1.6],56];
    let t=0;const run=tick(sdt=>{t+=sdt;plan.tick(t);tossBall(plan,C,Tc,t,sdt)});
    await a3wait(Tc-.62);camTween(...cam,.62/M3.PACE);await a3wait(.53);run();
  }else{
    const setter=me===us[0]?us[3]:us[0],L=st.ln,TS=L.T,SB={x:.95,y:2.5,z:.8};
    const ry=st.lane==="slide"?-.55:st.lane==="out"?-.4:st.lane==="opp"?.32:st.lane==="back1"?.2:-.06;
    const lead=.5,tSet=Math.max(.35,CLIPS.spike.hit+lead-TS+.05);Tc=tSet+TS;plan=spikePlan(me,C,Tc,ry,{lead});
    setter.group.rotation.y=st.x0>SB.x?-1.2:1.25;const sr=reachFor(setter,"set",SB,setter.group.rotation.y);setter.group.position.set(sr.x,0,sr.z);
    // diğer hücumcular yem koşusu, libero örtme
    const decoy=us.find(p=>p!==me&&p!==setter&&p.group.visible&&p!==us[4]);
    const PB={x:rnd(-1,1),y:.9,z:6.2};ballAt(PB.x,PB.y,PB.z);
    const p0=me.group.position,ch=st.lane==="pipe"||st.lane==="back1"?.8:0;camSet([p0.x+.35,2.6,p0.z+4.7],[p0.x*.85+.1,1.35,-2.5],58);
    await realWait(intro*.75);
    A3.timeScale=M3.PACE;stage.classList.remove("cineOn");ui.innerHTML="";
    cam=[[st.x0*.98,6.2,st.z0+7.2+ch*.6],[st.x0*.22,.4,-4],66];
    let t=-.75;let setP=false,dec=false;
    them.forEach(p=>{if(p.blk){p.jhB=blockJump(p,p.blk.top);p.sx=p.group.position.x;p.go=0}});
    const run=tick(sdt=>{t+=sdt;plan(Math.max(0,t));
      if(t<tSet){const u=clamp((t+.75)/(tSet+.75),0,1),q=arcPos(PB,SB,2.0,u);ballAt(q.x,q.y,q.z,3,sdt)}
      else{const q=arcPos(SB,C,L.arc,clamp((t-tSet)/TS,0,1));ballAt(q.x,q.y,q.z,4,sdt)}
      if(!setP&&t>=tSet-CLIPS.set.hit){setP=true;setter.play("set")}
      if(decoy&&!dec&&t>=tSet-.6&&!o.beach){dec=true;const lane=st.lane==="mid"?"out":"mid",D={x:LANES[lane].x,y:st.netH+.6,z:.5},dp=spikePlan(decoy,D,t+1.5,lane==="mid"?0:-.4);let dt0=t;tick(s2=>{dt0+=s2;dp(dt0)})}
      them.forEach(p=>{const b=p.blk;if(!b)return;const x1=b.late?b.x:b.x,start=b.late?Tc-.42:Tc-.6,u=clamp((t-tSet)/Math.max(.2,start-tSet),0,1);
        if(b.late){p.group.position.x=p.sx+(x1-p.sx)*clamp((t-(Tc-.45))/.45,0,1);if(!p.go&&t>Tc-.8){p.go=1;p.play("shuffle",{loop:true})}}else p.group.position.x=p.sx+(x1-p.sx)*u;
        if(p.go<2&&t>=start){p.go=2;p.play("block",{from:.02,jh:p.jhB*(b.late?.8:1)})}})});
    await a3wait(Math.max(.1,.75+Tc-.7));camTween(...cam,.7/M3.PACE);await a3wait(.61);run();
  }
  // --- MERMİ ZAMANI: okuma + tek hareket ---
  await tweenTS(M3.BT,.18);
  ui.innerHTML=momHUD(kind,o,base)+`<div class="m3-ring"></div><div class="m3-chip"></div><div class="m3-pad"><svg viewBox="0 0 60 90"><path d="M30 80V18M12 36 30 16l18 20"/></svg><span>Yukarı doğru kaydır</span></div><div class="m3-warn"></div>`;
  const warn=ui.querySelector(".m3-warn"),ring=ui.querySelector(".m3-ring"),pad=ui.querySelector(".m3-pad"),labels=momLabels(st,lbl);
  let gtNow=0;const hc=serve?CLIPS[type==="jump"?"jumpserve":"serve"]:CLIPS.spike;
  const hold=tick(()=>{me.ct=Math.min(me.ct,hc.hit-.09);them.forEach(p=>{if(p.blk)p.ct=Math.min(p.ct,.64)})});
  if(!serve)me.ghost(.62);
  tick(()=>{if(!serve)them.forEach(p=>{if(p.blk&&p.blk.late)p.group.position.x=blockerAt(p.blk,gtNow)});labels.upd(gtNow)});
  const def=serve?{tx:0,tz:-4.4}:{tx:-st.x0*.35,tz:-5.2};
  const mapFn=serve?(x,y,s)=>({tx:clamp((x-s[0])*.03,-6,6),tz:clamp(-1.2+(y-s[1])*.026,-12,-.4)})
    :(x,y)=>{const p=screenToFloor(x,y,0);if(!p)return{tx:def.tx,tz:-11};return{tx:clamp(p.x,-7,7),tz:clamp(p.z,-12,-.3)}};
  // tur botu: iyi hedefin ekran noktası (bot aim+160'tan yukarı çizer)
  {const b=shotBotInput(st,.8);let aim;
    if(serve)aim=[innerWidth/2,innerHeight*.45,clamp(b.tx/.03,-160,160),(b.tz+1.2)/.026];
    else{const s=worldToScreen(b.tx,0,b.tz);aim=[s[0],s[1],0]}
    momState(kind,"input",{aim})}
  let short=0;
  const inp=await shotInput(st,ui,stage,mapFn,(i,t,drag,pts)=>{gtNow=i.gt;ringOn(ring,.75+Math.sin(t*5)*.12,true,!drag);pad.classList.toggle("off",drag);
    if(!drag){aimHide();drawTrace(svg,null);warn.className="m3-warn"+(short>0?" on warn":"");return}
    const K=shotPreview(st,i);aimShow(K);drawTrace(svg,pts,K.cls);
    const a=aimWarn(st,K);warn.className="m3-warn"+(a?" on "+a[0]:"");warn.textContent=a?a[1]:""},{def,type,onShort:()=>{short=1;warn.textContent="Daha uzun çiz"}});
  labels.clear();aimHide();drawTrace(svg,null);me.ghost(null);
  const R=shotResolve(st,inp);R.replay=replayData(st,inp,R);R.replay.type=type;
  ui.innerHTML="";momState(kind,"result");
  // --- VURUŞ ---
  const pw=inp.power;A3.timeScale=1;hold();
  {let t=Tc-.09;const b0=A3.ball.position.clone();me.ct=hc.hit-.09;tick(sdt=>{t+=sdt;serve?plan.tick(t):plan(t);if(t<Tc)ballAt(b0.x+(C.x-b0.x)*(1-(Tc-t)/.09),b0.y+(C.y-b0.y)*(1-(Tc-t)/.09),b0.z+(C.z-b0.z)*(1-(Tc-t)/.09))})}
  await a3wait(.09);ballAt(C.x,C.y,C.z);
  snd(pw>.66?"spike":"hit");vib(pw>.66?35:18);impactFX(C.x,C.y,C.z,.6+pw);
  camShake(.02+pw*.07,.3);camKick(3+pw*9);
  if(pw>.66){A3.timeScale=.04;await realWait(.07);A3.timeScale=1}
  if(!serve)camTween([st.x0*.75,5.2,st.z0+6.4],[R.tx*.6,.3,R.tz*.75],60,.7);
  else camTween([st.x0*.6,6.2,st.z0+4.6],[R.tx*.6,.2,R.tz*.75],46,.8);
  ui.innerHTML=`<div class="m3-kmh"><b>${Math.round(R.spd*3.6)}</b><span>km/sa</span></div>`;
  // savunma tepkisi: en yakın savunmacı topa hamle yapar, bloktan dönerse örtmeye bakılır
  const defMap=new Map();st.defs.forEach((d,i)=>defMap.set(d,defP[i]));
  if(R.defender){const p=defMap.get(R.defender);if(p){const x0=p.group.position.x,z0=p.group.position.z,far=Math.hypot(R.tx-x0,R.tz-z0)>1.25;p.lookAt(st.x0,st.z0);
    const B={x:R.tx,y:.55,z:R.tz};if(R.type!=="dug"){B.x=x0+(R.tx-x0)*.72;B.z=z0+(R.tz-z0)*.72}offs.push(digTo(p,B,Math.max(.22,R.T*.95),far))}}
  await playPath3D(R,{onSeg:(i,g)=>{if(!g)return;
    if(g.kind==="blockout"||g.kind==="stuff"||g.kind==="deflect"){snd("hit");camShake(.05,.2);vib(20);impactFX(g.from.x,g.from.y,g.from.z,.8)}
    if(i>0&&g.kind!=="fly")snd("bounce");else if(i>0&&R.path[i-1]&&R.path[i-1].kind==="fly")snd("bounce");
    if(i===1&&(R.type==="kill"||R.type==="ace")){fanReact(true,1);camShake(.05,.25);impactFX(R.tx,.12,R.tz,1.2)}}});
  // --- sonuç ---
  const good=R.r==="point",mid=R.r==="rally";
  us.forEach(p=>{if(p!==me)p.play(good?"cheer":mid?"idle":"clap",{from:Math.random()*.2})});if(good)me.play("fist");
  them.forEach(p=>{p.play(good?"sad":mid?"idle":"fist")});
  if(good)fanReact(true,1);
  const co=[];coast(R,co);
  ui.innerHTML=resHTML(good?"good":mid?"mid":"bad",RES_WORD[R.type],R.text,`${Math.round(R.spd*3.6)} km/sa`);
  snd(good?"point":mid?"tick":"bad");
  await realWait([1.5,1.15,.75][spd]);
  co.forEach(f=>f());A3.timeScale=1;
  // --- yavaş çekim tekrar (sayıda) ---
  if(good&&spd<2&&!o.training&&!o.tut){
    ui.innerHTML=`<div class="m3-replay">Tekrar</div>`;
    const c=serve?(type==="jump"?"jumpserve":"serve"):"spike";let rt=0;const T0=CLIPS[c].hit-.28,pl=serve?servePlan(me,C,CLIPS[c].hit,me.group.rotation.y,type).tick:spikePlan(me,C,CLIPS[c].hit,me.group.rotation.y);
    me.play(c,{from:T0,blend:0,jh:reachFor(me,c,C,me.group.rotation.y).jh,speed:.3});const off=tick(sdt=>{rt+=sdt*.3;const p=me.group.position;pl(T0+rt);if(me.clipName===c)me.speed=.3});
    const side=st.x0>0?-1:1;ballAt(C.x,C.y+.12,C.z);
    camSet([st.x0+side*3.6,2.3,st.z0+2.6],[st.x0*.9,2.2,st.z0-1],46);
    them.forEach(p=>{if(p.blk)p.play("block",{from:.36,speed:.3,jh:p.jhB})});
    await a3wait(.28/.3);snd(pw>.66?"spike":"hit");impactFX(C.x,C.y,C.z,.9);camTween([clamp(st.x0+side*4.6,-7.8,7.8),2.2,st.z0+.6],[R.tx,.5,R.tz],48,.9);
    await playPath3D(R,{speed:.45});off();
    await realWait(.35);
  }
  offs.forEach(f=>f());
  shotCleanup3D();
  return R;
}
const noEmo=t=>String(t||"").replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u,"");
/* sonuç yazısı görünürken top havada donmaz: yolun son hızıyla yavaş çekimde sürer */
function coast(R,offs){
  if(!R.path||!R.path.length)return;const T=R.path.reduce((a,g)=>a+g.dur,0),a=pathAt(R,Math.max(0,T-.04)),b=pathAt(R,T),v=[(b.x-a.x)/.04,(b.y-a.y)/.04,(b.z-a.z)/.04],p=[b.x,Math.max(BALL_R,b.y),b.z];
  A3.timeScale=.5;offs.push(a3tick(dt=>{v[1]-=GRAV*dt;p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;if(p[1]<BALL_R){p[1]=BALL_R;v[1]*=-.55;v[0]*=.7;v[2]*=.7}if(Math.abs(p[0])>8.5)v[0]*=-.3;if(Math.abs(p[2])>13.5)v[2]*=-.3;ballAt(p[0],p[1],p[2],4,dt)}));
}
function resHTML(cls,word,text,meta){text=noEmo(text);if(word&&text.startsWith(word+" "))text=text.slice(word.length+1);return`<div class="m3-res on ${cls}"><b>${word||""}</b><span>${text}</span>${meta?`<small>${meta}</small>`:""}</div>`}

/* ---------- FAZ 9: Anın Tekrarı – maçın en iyi anı, farklı iki açıdan (ters açı + yan takip) ---------- */
/* FAZ 14 – TEKRAR VİDEOSU: tekrar oynarken 3D tuval MediaRecorder ile kaydedilir (yalnız görüntü, 30 fps, ~2 Mbit/sn, en çok 12 sn
   → en çok ~3 MB). Kullanıcı açıkça seçer; dosya yalnız cihaza kaydedilir (web: indirme, Android: İndirilenler), hiçbir yere gönderilmez.
   Destek yoksa (MediaRecorder / captureStream yok) düğme görünmez; hafif tekrar (replayMoment) her zaman çalışır. */
function recSupported(){try{return typeof MediaRecorder!=="undefined"&&!!(A3.cv||document.createElement("canvas")).captureStream&&!!recMime()}catch(e){return false}}
function recMime(){if(typeof MediaRecorder==="undefined")return"";return["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"].find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(e){return false}})||""}
function recStart(){const mime=recMime(),stream=A3.cv.captureStream(30),chunks=[],t0=performance.now();
  const mr=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2e6});mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};mr.start(500);
  const cap=setTimeout(()=>{if(mr.state!=="inactive")mr.stop()},12000);
  return{stop:()=>new Promise(r=>{clearTimeout(cap);const fin=()=>{stream.getTracks().forEach(t=>t.stop());r({blob:new Blob(chunks,{type:mime.split(";")[0]}),ms:performance.now()-t0,mime})};if(mr.state==="inactive")fin();else{mr.onstop=fin;mr.stop()}})};}
async function recSave(v){
  const ext=v.mime.includes("mp4")?"mp4":"webm",fn=`voleybol-tekrar-${Date.now()}.${ext}`,mb=(v.blob.size/1048576).toFixed(1);
  if(window.Android&&Android.saveBinary){const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(",")[1]);fr.readAsDataURL(v.blob)});
    const p=Android.saveBinary(fn,v.mime.split(";")[0],b64);return msg(p?"🎬 Video kaydedildi":"Hata",p?`Dosya: <b>${p}</b><br><span class="dim">${mb} MB • ${(v.ms/1000).toFixed(1)} sn. Paylaşmak istersen galeriden ya da dosyalardan kendin paylaşabilirsin.</span>`:"Video yazılamadı.")}
  if(window.Android&&Android.isApp)return msg("Desteklenmiyor","Bu uygulama sürümü video dosyası kaydedemiyor. Uygulamayı güncelle.");
  const a=document.createElement("a");a.href=URL.createObjectURL(v.blob);a.download=fn;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast(`🎬 Video indirildi (${mb} MB)`,"good");
  try{const f=new File([v.blob],fn,{type:v.blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})){const c=await choice("🎬 Video hazır",`${mb} MB • ${(v.ms/1000).toFixed(1)} sn`,["📤 Paylaş","Tamam"]);if(c===0)await navigator.share({files:[f],title:"Voleybol Yıldızı – Anın Tekrarı"})}}catch(e){}
}
async function replayMoment(m,best,rec){
  if(!best||!best.rep||!best.rep.res||!best.rep.res.P||!use3D()||!a3init())return false;
  const rp=best.rep,st=rp.st,R=rp.res,serve=st.serve;
  const stage=momStage(),host=stage.querySelector(".gl-host"),ui=stage.querySelector(".m3-ui");stage.classList.add("rpl");
  if(!a3mount(host)){stage.remove();return false}
  let skip=false;
  try{
    setNetHeight(S.gender);setTheme(m.type==="milli"?"milli":m.type==="kupa"||m.type==="tkupa"?"final":"normal");
    setupTeams(m.me||myTeam().n,m.opp,S.gender==="Kadın",momSlot(),S.pos==="Libero");
    const us=A3.us,them=A3.them,me=A3.me;placeTeams(serve?"recv":"att");A3.players.forEach(p=>{p.group.visible=true;p.ghost(null)});meMarker(false);A3.timeScale=1;
    let k=0;(st.block||[]).forEach(b=>{const p=them[k++];if(p){placeAt(p,b.fx!=null?b.fx:b.x,-.55,[b.x,4]);p.jhB=blockJump(p,b.top||.4);p.blk=b}});
    (st.defs||[]).forEach(d=>{const p=them[k++];if(p){placeAt(p,d.x,d.z,[st.x0,st.z0]);p.play("idle")}});
    for(;k<6;k++)placeAt(them[k],(k%2?-1:1)*4.1,-1.4,[0,3]);
    us.forEach(p=>{if(p!==me)p.play("idle")});
    ui.innerHTML=`<div class="rpl-h"><small>Anın tekrarı • ${best.set}. set ${best.a}-${best.b}</small><b>${RES_WORD[R.type]||"Sayı"}</b><span>${R.text||best.text||""}</span></div><button class="gy sm rpl-x" id="rpl_x">${icon("skip")} Geç</button>`;
    ui.querySelector("#rpl_x").onclick=()=>{skip=true};
    stage.classList.add("cineOn");snd("whistle");
    var REC=null;if(rec&&recSupported()){try{REC=recStart();ui.insertAdjacentHTML("beforeend",`<div class="rec-dot">● KAYIT</div>`)}catch(e){console.error(e);REC=null}}
    // kameraya çok yaklaşan oyuncu görüntüyü kapatmasın
    const yakin=a3tick(()=>{const c=A3.cam.position;if(!stage.isConnected){yakin();return}A3.players.forEach(p=>{if(p!==me){const g=p.group.position;p.group.visible=Math.hypot(g.x-c.x,g.z-c.z)>2.6}})});
    const go=async(cam,look,end,speed,fov)=>{if(skip)return;
      const cl=serve?(rp.type==="jump"?"jumpserve":"serve"):"spike",ry=yawTo(R.tx-st.x0,R.tz-st.z0)*.5,B={x:st.x0,y:st.cy,z:st.z0},F=reachFor(me,cl,B,ry),pre=.3;
      me.group.position.set(F.x,0,Math.max(.42,F.z));me.group.rotation.y=ry;me.play(cl,{from:CLIPS[cl].hit-pre,speed,jh:cl==="serve"?0:F.jh,blend:0});
      them.forEach(p=>{if(p.blk)p.play("block",{from:.62-pre,speed,jh:p.jhB,blend:0})});
      ballAt(B.x,B.y+.1,B.z);camSet(cam,look,fov);await a3wait(pre/speed);snd("spike");impactFX(B.x,B.y,B.z,1);
      const tot=R.path.reduce((a,g)=>a+g.dur,0)/speed;camTween(end[0],end[1],fov,Math.max(.6,tot));
      await Promise.race([playPath3D(R,{speed}),new Promise(r=>{const iv=setInterval(()=>{if(skip){clearInterval(iv);r()}},100)})]);
      if(!skip)await realWait(.5)};
    const mid=R.P(.5),side=st.x0>0?1:-1,kx=x=>clamp(x,-7.7,7.7),kz=z=>clamp(z,-11.7,11.7); // tribünlerin (x ±8,2 / z −12,2) içine girmesin
    // 1) ters açı: savunmanın arkasından, alçak, ağır çekim
    await go([kx(R.tx*.4+side*1.5),1.6,kz(R.tz-5.5)],[st.x0,st.cy-.4,st.z0],[[kx(R.tx*.3+side),1.3,kz(R.tz-4.2)],[R.tx,.3,R.tz]],.3,48);
    // 2) yan çizgi takip: yüksekten, normal hız; kazananlar kutlar
    if(!skip){await go([kx(mid.x-side*9),4.2,mid.z+1.5],[st.x0,1.6,st.z0*.5],[[kx(R.tx-side*7.5),3.2,kz(R.tz+2)],[R.tx,.4,R.tz]],.75,50);
      us.forEach(p=>p.play("cheer"));them.forEach(p=>p.play("sad"));crowdCheer(2);snd("cheer");if(!skip)await realWait(1.1)}
  }catch(e){console.error(e)}
  let vid=null;if(typeof REC!=="undefined"&&REC){try{vid=await REC.stop()}catch(e){console.error(e)}}
  stage.classList.remove("rpl");shotCleanup3D();
  if(vid){if(skip)toast("Kayıt iptal edildi");else if(vid.blob.size>0){console.log("[tekrar videosu]",vid.mime,vid.blob.size,"bayt",Math.round(vid.ms),"ms");await recSave(vid)}}
  return true;
}

/* =========================================================
   FAZ 4 – BLOK, DEFANS (KURTARIŞ), PAS
   Her an: zaman çizelgesi oyun zamanında akar (yavaş çekim), giriş gerçek zamanlı.
   3D'de kamera oyuncunun arkasında; 3D yoksa 2D kuşbakışı aynı kurallarla.
   ========================================================= */
/* Yavaş çekim: rakip oyunu kurarken hızlı, karar anında yavaş. Ayarlar → Kritik an temposu (0 sakin, 1 normal, 2 hızlı) */
const MOM_PACE_N=["Sakin","Normal","Hızlı"],momPace=()=>{const v=LS.get("vs_tempo");return v==="0"||v==="2"?+v:1};
function momTS(kind,t,P,o,sent){
  if(kind==="pas"&&sent)return .8; // seçim yapıldı: bekletme
  const slow=kind==="pas"?.34:.4,read=kind==="blok"?t<.12:kind==="defans"?t<P.see-.18:false;
  return(read?.68:slow)*[.75,1,1.22][momPace()]*(o&&o.tut?.68:1);
}
const MOM_TITLE={blok:"Blok",defans:"Manşet",pas:"Pas"};
async function playMoment3(kind,base){
  const o=momentOpts(kind,base),st=momentSetup(kind,o);M3.cur=++M3.id;
  let R=null;
  if(use3D()&&a3init()){try{R=await moment3D(kind,st,o,base||{})}catch(e){console.error(e);shotCleanup3D()}}
  if(!R)R=await moment2D(kind,st,o,base||{});
  momClear();LS.set("vs_tut_"+kind,"1");
  return R;
}
/* ---------- pas nişanı ----------
   Çizgi pasörün elinden başlar, parmağın hareketi kadar uzar. Ucuna en yakın smaççı seçilir, yakınsa çizgi ona yapışır. */
const SET_GAIN=1.15;
function setAim(st,v,h,xy){
  if(Math.hypot(v[0],v[1])<24)return null;
  const E=[h[0]+v[0]*SET_GAIN,h[1]+v[1]*SET_GAIN],R=Math.min(innerWidth,480);let b=null;
  for(const ln of st.lanes){if(ln.off)continue;const s=xy(ln),d=Math.hypot(s[0]-E[0],s[1]-E[1]);if(!b||d<b.d)b={d,id:ln.id}}
  return{id:b.id,E,snap:b.d<R*.15,q:clamp(1-(b.d-R*.08)/(R*.34),.3,1)};
}
/* pasın gideceği yol: kalın yay + hedef halkası + silik parmak izi. Renk blok sayısını söyler. */
function drawSet(svg,L,st,P,xy,gc){ // e: yayın dünya hedefi, s: ekrandaki (kenara sıkıştırılmış) hedef
  if(!L.lane||!L.E){svg.innerHTML="";return}
  const ln=st.lanes.find(l=>l.id===L.lane),n=laneBlk(st,L.B,ln),col=gc||(n<2?"#4be39a":n===2?"#ffd257":"#ff6b70"),h=worldToScreen(P.H.x,P.H.y,P.H.z),s=L.snap?xy(ln):L.E,p=[];
  const T={x:ln.x,y:ln.id==="B"?1.75:st.netH+.62,z:ln.id==="B"?3.4:.55},e=worldToScreen(T.x,T.y,T.z);
  for(let i=0;i<=22;i++){const u=i/22,q=arcPos(P.H,T,ln.h,u),w=worldToScreen(q.x,q.y,q.z);p.push([w[0]+(s[0]-e[0])*u,w[1]+(s[1]-e[1])*u])}
  p[0]=[h[0],h[1]];const d=p.map((a,i)=>(i?"L":"M")+a[0].toFixed(1)+" "+a[1].toFixed(1)).join(""),f=L.pts.length>1&&L.tr==null?L.pts.map((a,i)=>(i?"L":"M")+a[0].toFixed(0)+" "+a[1].toFixed(0)).join(""):"",z=L.pts[L.pts.length-1];
  svg.innerHTML=(f?`<path d="${f}" stroke="#fff" stroke-opacity=".35" stroke-width="7"/><circle cx="${z[0]}" cy="${z[1]}" r="15" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="2.5"/>`:"")+
    `<path d="${d}" stroke="#0b1220" stroke-opacity=".55" stroke-width="13"/><path d="${d}" stroke="${col}" stroke-width="7"${L.snap?"":` stroke-dasharray="3 13"`}/><circle cx="${s[0]}" cy="${s[1]}" r="${L.snap?21:13}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="4"/>`;
}
/* ---------- zaman çizelgeleri (3D ve 2D ortak) ---------- */
function momPlan(kind,st){
  const P={kind,lead:kind==="pas"?0:.7,R0:{x:-1.4,y:.95,z:-6.6}}; // lead: rakibin karşılaması (okuma payı)
  if(kind==="blok"){
    const h=st.h;P.Tc=.55+st.tc*.85;P.S={x:-.8,y:2.5,z:-.6};P.C={x:h.x,y:st.ballY+.22,z:h.back?-2.6:-.55};P.back=!!h.back;P.arc={mid:.35,pipe:1.0}[h.lane]||1.4;
    P.N={x:st.crossX,y:st.ballY,z:0};P.end=P.Tc+.12;P.hStart={x:h.x*1.05,z:h.back?-6:-3.8};
  }else if(kind==="defans"){
    P.Tc=1.15;P.S={x:-.8,y:2.5,z:-.6};P.C={x:st.hx,y:st.cy,z:st.hz};P.arc=1.3;P.Ta=P.Tc+st.T;P.tMove=-P.lead;P.see=P.Tc-(st.read?.82:.52);P.end=P.Ta;
    P.L={x:st.tx,y:.75,z:st.tz};P.hStart={x:st.hx*1.05,z:-3.8};
  }else{
    P.Ta=st.arrive;P.A={x:st.recv?-.2:-1.8,y:.95,z:6.2};P.H={x:1.1,y:2.6,z:.85};P.arc=st.recv?2.1:2.9;P.end=P.Ta+.28;
    P.mates={L:1,M:2,R:3,B:5};
  }
  return P;
}
/* ortak giriş: basılı tut / sürükle / bırak (gerçek zamanlı olaylar, oyun zamanı t ile damgalanır) */
function momPointer(surf,cb){
  const pd=e=>{e.preventDefault();try{surf.setPointerCapture(e.pointerId)}catch(_){}cb.down&&cb.down(e.clientX,e.clientY)};
  const pm=e=>{cb.move&&cb.move(e.clientX,e.clientY)};const pu=e=>{cb.up&&cb.up(e.clientX,e.clientY)};
  surf.addEventListener("pointerdown",pd);surf.addEventListener("pointermove",pm);surf.addEventListener("pointerup",pu);surf.addEventListener("pointercancel",pu);
  return()=>{surf.removeEventListener("pointerdown",pd);surf.removeEventListener("pointermove",pm);surf.removeEventListener("pointerup",pu);surf.removeEventListener("pointercancel",pu)};
}
/* an mantığı: her karede step(t,dt) → state; giriş olayları; bitince inp */
function momLogic(kind,st,P,map){
  const L={t:0,done:false,inp:null,ev:[]};
  if(kind==="blok"){
    L.me={x:st.start,z:.45,jy:0};L.tx=st.start;L.tr=null;L.held=false;L.vx=0;
    L.down=(x,y)=>{if(L.tr!=null)return;L.held=true;L.sx=x;L.bx=L.me.x;L.tx=L.me.x};
    L.move=(x,y)=>{if(L.held&&L.tr==null)L.tx=clamp(L.bx+map.dx(x-L.sx),-4.3,4.3)};
    L.up=()=>{if(L.tr!=null||!L.held)return;L.held=false;if(L.t<0)return;L.tr=L.t;snd("tick");vib(15)};
    L.step=(t,dt)=>{L.t=t;
      if(st.mate){const s=Math.sign(st.spot-st.mate.x)||1,lim=st.mate.x+s*.62;if((L.tx-lim)*s<0)L.tx=lim}
      if(L.tr==null){const d=L.tx-L.me.x,mv=Math.sign(d)*Math.min(Math.abs(d),st.speed*dt);L.me.x+=mv;L.vx=L.vx*.8+(dt>0?mv/dt:0)*.2}
      const dj=L.tr==null?-1:t-L.tr;L.me.jy=dj>=0&&dj<=.78?Math.max(0,st.jumpMax*(1-Math.pow((dj-.36)/.4,2))):0;
      if(t>=P.end&&!L.done){L.done=true;L.inp={x:L.me.x,tj:L.tr==null?.05:L.tr-P.Tc,lean:clamp(L.vx/st.speed,-1,1)*.6}}};
    L.bot=()=>{const b=blockBotInput(st,.8);return b};
  }else if(kind==="defans"){
    L.me={x:st.home[0],z:st.home[1]};L.tgt={x:L.me.x,z:L.me.z};L.start=null;L.tr=null;
    L.down=(x,y)=>{L.start=[x,y,L.tgt.x,L.tgt.z]};
    L.move=(x,y)=>{if(!L.start)return;const a=map.drag(x-L.start[0],y-L.start[1]);L.tgt={x:clamp(L.start[2]+a.x,-4.6,4.6),z:clamp(L.start[3]+a.z,.6,9.4)}};
    L.up=()=>{L.start=null}; // bırakmak ceza değil; manşet topla birlikte kendiliğinden gelir
    L.step=(t,dt)=>{L.t=t;
      if(t>=P.tMove&&t<P.Ta){const dx=L.tgt.x-L.me.x,dz=L.tgt.z-L.me.z,d=Math.hypot(dx,dz),m=Math.min(d,st.speed*dt);if(d>1e-3){L.me.x+=dx/d*m;L.me.z+=dz/d*m}}
      if(t>=P.end&&!L.done){L.done=true;L.inp={x:L.me.x,z:L.me.z,te:.04}}};
  }else{
    // Çizginin ucu hangi smaççıya yakınsa pas ona gider; blok çizilen yöne doğru kayar. Basılı tutarken renk göstergesi
    // kırmızı↔yeşil gidip gelir, bırakıldığı andaki renk başarı şansıdır (setChance). Pas, top ellere gelince atılır.
    const per=setCyclePeriod(st.o);
    L.start=null;L.vec=[0,0];L.tr=null;L.lane=null;L.E=null;L.pts=[];L.B=SET_BASE.slice();L.seen=null;L.ts=-9;L.c0=0;L.ph=0;L.vRel=null;
    L.v=()=>{if(L.vRel!=null)return L.vRel;if(!L.start)return 0;const f=(((performance.now()-L.c0)/1000/per+L.ph)%1+1)%1;return 1-Math.abs(2*f-1)};
    const rel=()=>{L.vRel=L.v();L.tr=L.t;L.start=null;snd("tick");vib(15)};
    const aim=()=>{const a=map.aim(L.vec);if(!a){L.lane=null;L.E=null;return}if(a.id!==L.lane){snd("tick");L.ts=L.t}L.lane=a.id;L.E=a.E;L.snap=a.snap};
    L.down=(x,y)=>{if(L.tr!=null)return;L.start=[x,y];L.vec=[0,0];L.lane=null;L.pts=[[x,y]];L.c0=performance.now();L.ph=Math.random()*.3};
    L.move=(x,y)=>{if(!L.start||L.tr!=null)return;L.vec=[x-L.start[0],y-L.start[1]];L.pts.push([x,y]);if(L.pts.length>80)L.pts.splice(1,1);aim()};
    L.up=(x,y)=>{if(L.tr!=null||!L.start)return;L.vec=[x-L.start[0],y-L.start[1]];aim();if(!L.lane){L.start=null;return}rel()}; // çizmeden bırakmak: yeniden dene
    L.step=(t,dt)=>{L.t=t;
      if(t-L.ts>.12)L.seen=L.lane; // blok yönü biraz gecikmeyle okur
      L.B=setBlockStep(st,L.B,L.seen,L.tr!=null,dt);
      if(L.start&&L.lane&&L.tr==null&&t>=P.Ta-.03)rel(); // top ellere geldi: o anki renk geçerli
      if(!L.done&&(L.tr!=null&&t>=P.Ta-.03||t>=P.end)){L.done=true;L.inp={lane:L.lane,te:0,v:L.vRel||0,p:setChance(L.vRel||0),B:L.B.slice()}}};
  }
  return L;
}
/* çözümden sonra topun yolu (arcPos segmentleri) */
function momAfterPath(kind,st,P,R,L){
  const path=[],seg=(from,to,dur,k)=>path.push({from,to,dur,kind:k});
  if(kind==="blok"){
    const N=P.N;
    if(R.type==="stuff")seg(N,{x:N.x+rnd(-.6,.6),y:BALL_R,z:-rnd(.8,2.4)},.42,"stuff");
    else if(R.type==="tool"){const s=Math.sign(N.x-L.me.x)||1;seg(N,{x:clamp(N.x+s*rnd(3,5),-8,8),y:.3,z:rnd(5,8)},.8,"blockout")}
    else if(R.type==="soft"||R.type==="touch")seg(N,{x:N.x*.7,y:R.type==="soft"?2.4:3.8,z:rnd(1.6,2.8)},.9,"deflect");
    else seg(N,{x:N.x+rnd(-1,1),y:BALL_R,z:rnd(3,6)},.32,"drop");
  }else if(kind==="defans"){
    const Lp={x:st.tx,y:.75,z:st.tz};
    if(R.type==="miss")seg(Lp,{x:Lp.x+rnd(-1,1),y:BALL_R,z:Lp.z+rnd(.5,1.5)},.25,"bounce");
    else if(R.type==="shank")seg(Lp,{x:clamp(Lp.x+(Lp.x>0?1:-1)*rnd(3,5),-8,8),y:.4,z:Lp.z+rnd(1,3)},.9,"deflect");
    else if(R.type==="poor")seg(Lp,{x:rnd(-2,2),y:2.2,z:rnd(2,4)},1.0,"dig");
    else seg(Lp,{x:1.1,y:2.7,z:.8},1.0,"dig");
  }else{
    const ln=R.lane||st.lanes[0],to={x:ln.x,y:st.netH+.62,z:ln.z};
    if(R.type==="double")seg(P.H,{x:P.H.x+rnd(-1,1),y:BALL_R,z:P.H.z+rnd(.5,1.5)},.5,"drop");
    else{seg(P.H,to,setFly(ln),"dig");path[0].h=ln.h}if(ln.id==="B")to.z=2.3;
    if(R.r==="point"){const s=ln.x>0?-1:1;seg(to,{x:clamp(ln.x+s*rnd(1.2,5.4),-4,4),y:BALL_R,z:-rnd(4,8.2)},.34,"fly2");path[1].h=0}
  }
  return path;
}
function momResText(kind,R){const W={blok:{stuff:"Stuff blok!",soft:"Yumuşak blok",touch:"Dokunuş",tool:"Eli kullandı",miss:"Kaçtı"},defans:{perfect:"Mükemmel!",good:"Kurtardın",poor:"Zor kurtarış",shank:"Sekti",miss:"Yetişemedin"},pas:{perfect:"Milimetrik!",good:"Güzel pas",poor:"Pas kaçtı",double:"Çift vuruş"}};return(W[kind]||{})[R.type]||""}

/* ---------- 3D ---------- */
async function moment3D(kind,st,o,base){
  const stage=momStage(),host=stage.querySelector(".gl-host"),ui=stage.querySelector(".m3-ui"),lb=stage.querySelector(".m3-lbls");
  if(!a3mount(host)){stage.remove();return null}
  momPrep(o,base);momState(kind,"intro");
  const us=A3.us,them=A3.them,me=A3.me,spd=matchSpeed(),P=momPlan(kind,st),offs=[];
  const tick=f=>{const u=a3tick(f);offs.push(u);return u};
  placeTeams(kind==="pas"?"att":"def");
  const oppSetter=them[0],hitter=P.back?them[5]:them[1];
  if(o.beach)A3.players.forEach(p=>p.group.visible=true);
  let hitP=null,mate=null,setP=false,phase=0,setterY=0;const digY=kind==="defans"?yawTo(st.hx-st.tx,st.hz-st.tz)*.6:0;
  // --- kurulum ---
  if(kind==="blok"||kind==="defans"){
    const ry=Math.PI+(kind==="defans"?clamp(yawTo(st.tx-st.hx,st.tz-st.hz)-Math.PI,-.5,.5)*.7:(st.dir==="line"?0:Math.sign(st.h.x)*-.22));
    const nr=a=>{while(a>Math.PI*1.5)a-=Math.PI*2;while(a<Math.PI*.5)a+=Math.PI*2;return a};
    hitP=spikePlan(hitter,P.C,P.Tc+P.lead,nr(ry),{lead:.45});
    oppSetter.group.rotation.y=Math.PI+(P.C.x>P.S.x?1:-1)*1.15;const sr=reachFor(oppSetter,"set",P.S,oppSetter.group.rotation.y);oppSetter.group.position.set(sr.x,0,sr.z);oppSetter.play("idle");
    // yem koşucular (orta / karşı kanat)
    them.forEach((p,i)=>{if(p===oppSetter||p===hitter)return;const D=[[0,0],[-2.8,-3.6],[.3,-3.0],[2.9,-3.8],[0,-6.8],[2.4,-6.6]][i];placeAt(p,Math.abs(D[0]-P.C.x)<1.2&&i<4?-D[0]:D[0],D[1],[0,0]);p.play("idle",{from:Math.random()})});
    if(kind==="blok"){
      me.group.position.set(st.start,0,.52);me.group.rotation.y=0;me.play("netidle");
      if(st.mate){mate=us[st.mate.role==="orta"?2:st.mate.x0>0?3:1];if(mate===me)mate=us[2]===me?us[3]:us[2];mate.group.position.set(st.mate.x0,0,.5);mate.group.rotation.y=0;mate.play("netidle",{from:.4});mate.jhB=blockJump(mate,.42)}
      us.forEach((p,i)=>{if(p===me||p===mate)return;const D=[[2.6,4.6],[-3.4,4.4],[0,6.6],[3.2,5.8],[0,7.6],[-3,6.4]][i];placeAt(p,D[0],D[1],[P.C.x,0]);p.play("idle",{from:Math.random()})});
      camSet([st.start*.8,3.35,7.2],[st.start*.8,1.75,-1.5],64);
    }else{
      me.group.position.set(st.home[0],0,st.home[1]);me.lookAt(st.hx,0);me.play("idle");
      us.forEach((p,i)=>{if(p===me)return;const D=[[2.4,.5],[-2.9,.5],[0,.5],[3.3,6.2],[-3.2,6.4],[0,8.2]][i];placeAt(p,Math.hypot(D[0]-st.tx,D[1]-st.tz)<1.6?-D[0]:D[0],D[1],[st.hx,0]);if(i<3&&Math.abs(D[0]-st.hx)<1.6)p.wall=1;p.play(i<3?"netidle":"idle",{from:Math.random()})});
      camSet([st.home[0]*.8,3.3,Math.min(13.5,Math.max(st.home[1],st.hz-.5)+4.9)],[st.home[0]*.35+st.hx*.25,1,-1],62);
    }
    ballAt(P.R0.x,P.R0.y,P.R0.z);
    if(o.beach){[A3.us.bench,A3.them.bench].forEach(b=>b&&(b.group.visible=false));them.forEach(p=>{if(p!==oppSetter&&p!==hitter)p.group.visible=false});us.forEach(p=>{if(p!==me&&p!==mate&&p!==us[me===us[0]?2:0])p.group.visible=false})} // FAZ 14: plaj 2v2
  }else{
    // pasör: ağa yan durur, topu bekler
    setterY=.95;const r=reachFor(me,"jumpset",P.H,setterY);me.group.rotation.y=setterY;me.group.position.set(r.x+.2,0,r.z+.5);me.jt=r;me.play("idle");
    const rc=us[4]===me?us[5]:us[4];placeAt(rc,P.A.x,P.A.z,[0,0]);rc.play("dig",{from:.3});
    P.plans=[];
    st.lanes.forEach(ln=>{const i=P.mates[ln.id],p=us[i]===me?us[0]:us[i];if(ln.off){placeAt(p,ln.x,ln.z+2.6,[ln.x,0]);p.play("idle");return}
      p.ln=ln;const T=.45+ln.t*.55,y={L:-.4,M:-.05,R:.32,B:-.05}[ln.id];P.plans.push({p,ln,T,y,f:spikePlan(p,{x:ln.x,y:st.netH+.66,z:ln.id==="B"?2.3:.55},P.Ta+T,y)})});
    st.blockers.forEach((b,i)=>{const p=them[i];placeAt(p,[-2.9,0,2.9][i],-.5,[0,4]);p.group.rotation.y=Math.PI;p.blk=b;p.play("netidle",{from:Math.random()*.9});p.jhB=blockJump(p,.4)});
    camSet([.15,4.2,9.3],[-.1,1.55,-.6],Math.min(80,68+Math.max(0,.52-innerWidth/innerHeight)*90));
    ballAt(P.A.x,P.A.y,P.A.z);
  }
  tick(camClear([me,mate]));
  // --- giriş ---
  stage.classList.add("cineOn");
  ui.innerHTML=momTitle(kind,o,base,kind==="blok"?(st.mate?"İkili blok":"Tek blok"):kind==="pas"?(st.recv?"Mükemmel karşılama":"Zor karşılama"):"");
  await realWait([.8,.55,.35][spd]*(o.clutch?1.25:1));
  stage.classList.remove("cineOn");
  ui.innerHTML=momHUD(kind,o,base)+`<div class="m3-ring"></div><div class="m3-warn"></div>`;
  const ringEl=ui.querySelector(".m3-ring"),warn=ui.querySelector(".m3-warn"),bar=ui.querySelector(".m3-timer i");
  const gEl=ui.querySelector(".set-g"),svg=kind==="pas"?stage.querySelector(".m3-draw"):null;if(svg)svg.innerHTML="";
  const say=(txt,cls)=>{warn.className="m3-warn"+(txt?" on "+(cls||""):"");if(txt)warn.textContent=txt};
  // ekran → dünya eşlemeleri (hepsi göreli: parmağı nereden koyarsan koy)
  const map={dx:d=>d*(11/innerWidth),drag:(dx,dy)=>({x:dx*(9.6/innerWidth),z:dy*(9.6/innerWidth)}),
    aim:v=>setAim(st,v,worldToScreen(P.H.x,P.H.y,P.H.z),laneXY)};
  const laneXY=ln=>{const s=worldToScreen(ln.x,ln.id==="B"?1.75:st.netH+.62,ln.id==="B"?3.4:.55);s[0]=clamp(s[0],52,innerWidth-52);return s};
  const Lg=momLogic(kind,st,P,map);
  // tur botu için hedef
  setTimeout(()=>{let aim;
    if(kind==="blok")aim=[206+(st.crossX-st.start)/(11/innerWidth),700,0];
    else if(kind==="defans")aim=[206+(st.tx-st.home[0])/(9.6/innerWidth),640+(st.tz-st.home[1])/(9.6/innerWidth),0];
    else{const best=st.lanes.filter(l=>!l.off).sort((a,b)=>a.blk-b.blk)[0],s=laneXY(best),h=worldToScreen(P.H.x,P.H.y,P.H.z);aim=[206+(s[0]-h[0])/SET_GAIN,640+(s[1]-h[1])/SET_GAIN,0]}
    momState(kind,"input",{aim})},40);
  const unp=momPointer(stage,{down:Lg.down,move:Lg.move,up:Lg.up});
  A3.timeScale=momTS(kind,-P.lead,P,o);
  // --- zaman çizelgesi ---
  let t=-P.lead,jumped=false,R=null,cx=me.group.position.x,mv=0;
  const lbls=[],lbl=(txt,cls)=>{const e=document.createElement("div");e.className="m3-lbl "+(cls||"");e.innerHTML=txt;lb.appendChild(e);lbls.push(e);return e};
  const put=(e,x,y,z,show=true)=>{const s=worldToScreen(x,y,z);e.style.transform=`translate(${clamp(s[0],52,innerWidth-52)}px,${clamp(s[1],128,innerHeight-60)}px) translate(-50%,-100%)`;e.style.display=show&&s[2]<1?"":"none"};
  const laneL=kind==="pas"?st.lanes.map(ln=>({ln,e:lbl("","lane")})):null,BLK_N=["Boş file!","Tek blok","İkili blok","Üçlü blok"];
  const hitL=kind!=="pas"?lbl(`${hitter.pname||"Smaççı"}<small>${kind==="blok"?st.h.n:P.back?"Pipe":"Smaç"}</small>`,"bad"):null,zone=kind!=="pas"?zoneRing():null;
  await new Promise(done=>{
    const off=a3tick((sdt,rdt)=>{t+=sdt;Lg.step(t,sdt);A3.timeScale+=(momTS(kind,t,P,o,Lg.tr!=null)-A3.timeScale)*Math.min(1,rdt*9);
      const end=kind==="pas"?P.Ta:kind==="blok"?P.Tc:P.Ta;bar.style.transform=`scaleX(${clamp(1-(t+P.lead)/(end+P.lead),0,1)})`;
      if(kind==="blok"||kind==="defans"){
        const Tc=P.Tc;hitP(t+P.lead);
        if(t<0){const u=clamp((t+P.lead)/P.lead,0,1),p=arcPos(P.R0,P.S,1.6,u);ballAt(p.x,p.y,p.z,3,sdt)}
        else if(t<Tc){const p=arcPos(P.S,P.C,P.arc,t/Tc);ballAt(p.x,p.y,p.z,3,sdt)}
        if(!setP&&t>=-CLIPS.set.hit){setP=true;oppSetter.play("set")}
        put(hitL,P.C.x,P.C.y+.55,P.C.z,t>.05&&t<Tc);
        const g=me.group.position;
        if(kind==="blok"){
          if(t>=Tc){const p=arcPos(P.C,P.N,0,clamp((t-Tc)/.12,0,1));ballAt(p.x,p.y,p.z,8,sdt);if(phase<1){phase=1;snd("spike");impactFX(P.C.x,P.C.y,P.C.z,1)}}
          g.x=Lg.me.x;
          if(Lg.tr!=null&&!jumped){jumped=true;me.play("block",{from:.27,jh:clamp((st.netH-.16+st.jumpMax-contactOf(me,"block").y)/me.scale,.25,.95),blend:.1})}
          else if(!jumped){mv+=((Math.abs(Lg.vx)>.5?1:0)-mv)*.3;const c=mv>.5?"shuffle":"netidle";if(me.clipName!==c)me.play(c,{loop:true})}
          if(mate){const mt=st.mate,u=clamp((t-.05)/Math.max(.25,Tc-.5),0,1),x=mt.x0+(mt.x-mt.x0)*ease(u);if(!mate.jp){const c=u>0&&u<1&&Math.abs(mt.x-mt.x0)>.4?"shuffle":"netidle";if(mate.clipName!==c)mate.play(c,{loop:true})}
            mate.group.position.x=x;if(!mate.jp&&t>=Tc-.36){mate.jp=1;mate.play("block",{from:.27,jh:mate.jhB,blend:.1})}}
          const ideal=Tc-.36,ok=Math.abs(t-ideal)<.13,near=Math.abs(Lg.me.x-st.spot)<.34;
          zone.set(st.spot,.55,near,t>.02&&Lg.tr==null);
          ringOn(ringEl,clamp(1-(ideal-t)/.9,0,1),ok,Lg.tr==null&&t>0&&t<Tc);
          if(Lg.tr==null)t>ideal+.13?say("Zıpla!","bad"):ok?say(near?"Şimdi bırak":"Bırak","good"):t>0&&!near?say(st.spot>Lg.me.x?"Sağa kay":"Sola kay","warn"):say("");else say("");
          const tx=Lg.me.x*.62+clamp(P.C.x,-3.4,3.4)*.38*clamp(t/.4,0,1)+Lg.me.x*.38*(1-clamp(t/.4,0,1));cx+=(tx-cx)*Math.min(1,rdt*3.6);camSet([cx,3.35,7.2],[cx,1.8,-1.5],64);
        }else{
          if(t>=Tc){const u=clamp((t-Tc)/st.T,0,1),p=arcPos(P.C,P.L,0,u);ballAt(p.x,Math.max(p.y,BALL_R),p.z,10,sdt);trailPush(u<1);if(phase<1){phase=1;snd("spike");impactFX(P.C.x,P.C.y,P.C.z,1.1);camShake(.03,.2)}}
          us.forEach(p=>{if(p.wall===1&&t>=Tc-.36){p.wall=2;p.play("block",{from:.27,jh:blockJump(p,.3)})}});
          g.x=Lg.me.x;g.z=Lg.me.z;const d=Math.hypot(st.tx-Lg.me.x,st.tz-Lg.me.z),dT=Math.hypot(Lg.tgt.x-Lg.me.x,Lg.tgt.z-Lg.me.z),moving=t>=P.tMove&&dT>.08;
          if(!jumped){const c=moving?(dT>1.1?"run":"defmove"):"idle";if(me.clipName!==c)me.play(c,{loop:true});
            me.group.rotation.y+=((moving&&dT>1.1?yawTo(Lg.tgt.x-Lg.me.x,Lg.tgt.z-Lg.me.z-.8):yawTo(st.hx-Lg.me.x,-.5-Lg.me.z))-me.group.rotation.y)*Math.min(1,sdt*9);
            const c2=d>.75?"dive":"dig";if(t>=P.Ta-CLIPS[c2].hit*.7){jumped=true;me.group.rotation.y=c2==="dive"?yawTo(st.tx-Lg.me.x,st.tz-Lg.me.z):yawTo(st.hx-Lg.me.x,-.5-Lg.me.z);me.play(c2,{from:CLIPS[c2].hit*.3,blend:.12})}}
          const see=P.see,ok=d<.42;zone.set(st.tx,st.tz,ok,t>see,.95-.45*clamp((t-see)/(P.Ta-see),0,1));aimShow0(Lg.tgt.x,Lg.tgt.z);
          if(t>see)ok?say("Tam yerindesin","good"):say("Halkaya gir","warn");
          const k=Math.min(1,rdt*3.6);cx+=(Lg.me.x-cx)*k;camSet([cx*.95,3.3,Math.min(13.5,Math.max(Lg.me.z,st.hz-.5)+4.9)],[cx*.62+st.hx*.16,1,-1],62);
        }
      }else{
        // pas: karşılama topu gelir, smaççılar koşar, rakip blok kayar
        const u=clamp(t/P.Ta,0,1),p=arcPos(P.A,P.H,P.arc,u);ballAt(p.x,p.y,p.z,3,sdt);
        P.plans.forEach(q=>q.f(t));
        const s=clamp((t-(P.Ta-.75))/.45,0,1),r=me.jt;me.group.position.set(r.x+.2*(1-s),0,r.z+.5*(1-s));
        if(!jumped&&t>=P.Ta-CLIPS.jumpset.hit){jumped=true;me.play("jumpset",{jh:clamp(r.jh,.12,.5)})}
        Lg.B.forEach((x,i)=>{const pl=them[i],v=(x-pl.group.position.x)/Math.max(1e-3,sdt);pl.group.position.x=x;const c=Math.abs(v)>.7?"shuffle":"netidle";if(pl.clipName!==c&&Math.abs(v)>.7||pl.clipName!==c&&Math.abs(v)<.2)pl.play(c,{loop:true})});
        const v=Lg.v(),band=setBand(v),hold=Lg.start&&Lg.tr==null,sent=Lg.tr!=null,ln0=st.lanes.find(l=>l.id===Lg.lane);
        laneL.forEach(({ln,e})=>{const n=laneBlk(st,Lg.B,ln),on=Lg.lane===ln.id,s=laneXY(ln);
          const h=ln.off?`<b>${ln.n}</b><small>karşılama kötü</small>`:`<b>${ln.n}</b><small>${BLK_N[n]}</small>`;if(e._h!==h){e._h=h;e.innerHTML=h}
          e.className="m3-lbl lane k"+n+(ln.off?" off":on?" on":"");
          e.style.transform=`translate(${clamp(s[0],54,innerWidth-54)}px,${clamp(s[1]-(ln.id==="M"?52:18),150,innerHeight-60)}px) translate(-50%,-100%)`});
        setGaugeShow(gEl,Lg);drawSet(svg,Lg,st,P,laneXY,hold||sent?SET_COL[band]:"");
        ringOn(ringEl,.55,band==="g",(hold||sent)&&!Lg.done);ringEl.style.borderColor=SET_COL[band];
        if(sent)say(`${ln0?ln0.n:"Pas"}: %${Math.round(setChance(Lg.vRel)*100)}`,band==="g"?"good":band==="r"?"bad":"warn");
        else if(!Lg.lane)say(t>P.Ta-.5?"Çabuk, bir smaççı seç":"","warn");
        else if(band==="g")say("Şimdi bırak","good");else say(laneBlk(st,Lg.B,ln0)>1?"Blok geliyor, yön değiştir":"Bekle, yeşili yakala","warn");
      }
      if(Lg.done&&!R){R=momentResolve(st,Lg.inp);off();done()}
    });offs.push(off);
  });
  unp();lbls.forEach(e=>e.remove());aimHide();if(zone)zone.set(0,0,false,false);ringEl.style.opacity=0;say("");if(svg)svg.innerHTML="";momState(kind,"result");
  A3.timeScale=1;
  // --- sonuç animasyonu ---
  R.path=momAfterPath(kind,st,P,R,Lg);
  const good=R.r==="point"||R.q>=.78,bad=R.r==="lose",total=R.path.reduce((a,g)=>a+g.dur,0);
  if(hitP){let q=t+P.lead;tick(s=>{q+=s;hitP(q)})}
  if(kind==="blok"){snd(R.type==="miss"?"tick":"hit");if(R.type!=="miss"){camShake(.06,.25);vib(30);impactFX(P.N.x,P.N.y,.1,1)}
    camTween([cx,2.9,6.4],[P.N.x,R.type==="stuff"?1:1.6,R.type==="stuff"?-1.6:1],62,.5)}
  if(kind==="defans"&&R.type!=="miss"){snd("hit");vib(25);impactFX(st.tx,.75,st.tz,.7);camTween([Lg.me.x*.8,3.1,Math.min(11.4,Lg.me.z+4.4)],[Lg.me.x*.4,1.8,.4],62,.8)}
  if(kind==="pas"){snd("hit");let q=t;const fl=R.path[0].dur;
    if(R.type!=="double"){const pl=P.plans.find(x=>x.ln.id===R.lane.id),ln=R.lane;tick(s=>{q+=s;P.plans.forEach(x=>x.f(q))});
      const near=them.slice(0,3).sort((a,b)=>Math.abs(a.group.position.x-ln.x)-Math.abs(b.group.position.x-ln.x)).slice(0,ln.blk);
      near.forEach((p,i)=>{const x0=p.group.position.x,x1=ln.x+(i-(near.length-1)/2)*.75;let w=0,j=0;tick(s=>{w+=s;p.group.position.x=x0+(x1-x0)*clamp(w/Math.max(.2,fl-.3),0,1);if(!j&&w>=fl-.45){j=1;p.play("block",{from:.1,jh:p.jhB})}})});
      camTween([ln.x*.55+.4,3.4,6.6],[ln.x*.8,1.9,-.6],58,.8);
      setTimeout(()=>{if(pl){snd("spike");impactFX(ln.x,st.netH+.66,ln.id==="B"?2.3:.55,1)}},fl*1000)}}
  let tt=0;await new Promise(r=>{const off=a3tick(sdt=>{tt+=sdt;const p=pathAt(R,Math.min(tt,total));ballAt(p.x,Math.max(BALL_R,p.y),p.z,6,sdt);if(tt>=total){off();r()}})});
  trailPush(false);
  if(bad)them.forEach(p=>p.play("fist"));else if(good){us.forEach(p=>{if(kind!=="pas"||!p.ln)p.play(p===me?"fist":"clap",{from:Math.random()*.2})});R.r==="point"?fanReact(true,1):crowdCheer(1.2)}
  ui.innerHTML=resHTML(good?"good":bad?"bad":"mid",momResText(kind,R),R.text);
  snd(R.r==="point"?"point":bad?"bad":"tick");
  coast(R,offs);
  await realWait([1.25,.9,.6][spd]);
  A3.timeScale=1;offs.forEach(f=>f());us.forEach(p=>{p.jp=0;p.wall=0;p.ln=null});shotCleanup3D();
  return R;
}
function aimShow0(x,z){const A=aimObjects();A.g.visible=true;A.line.visible=false;A.disc.visible=false;A.ring.position.set(x,.03,z);A.ring.material.color.setHex(0xffffff)}
/* zemindeki hedef bölgesi (blok yeri / topun düşeceği yer): içindeyken yeşil */
function zoneRing(){
  if(!M3.zone){const g=new THREE.Group(),m=(o)=>new THREE.MeshBasicMaterial({color:0xffc233,transparent:true,opacity:o,depthWrite:false});
    const a=new THREE.Mesh(new THREE.RingGeometry(.86,1,40),m(.95)),b=new THREE.Mesh(new THREE.CircleGeometry(.86,40),m(.22));a.rotation.x=b.rotation.x=-Math.PI/2;g.add(a,b);g.visible=false;A3.scene.add(g);
    M3.zone={g,set(x,z,ok,show,r=.5){g.visible=!!show;g.position.set(x,.028,z);g.scale.setScalar(r);const c=ok?0x4be08a:0xffc233;a.material.color.setHex(c);b.material.color.setHex(c)}}}
  return M3.zone;
}

/* ---------- 2D yedek (blok / defans / pas) ---------- */
function moment2D(kind,st,o,base){
  return new Promise(async res=>{
    const spd=matchSpeed(),P=momPlan(kind,st);
    const RG={blok:{x0:-5.4,x1:5.4,z0:-6.5,z1:3},defans:{x0:-5.4,x1:5.4,z0:-4.5,z1:10},pas:{x0:-5.4,x1:5.4,z0:-3.5,z1:8.5}}[kind];
    const ov=modal(`<div class="m2d"><div class="m2d-top"><b>${MOM_TITLE[kind]}</b>${o.clutch?`<span class="kbadge">Kritik an</span>`:""}</div>${momHUD(kind,o,base)}
      <div class="m2d-play"><canvas id="m2c" width="600" height="${Math.round(600*(RG.z1-RG.z0)/(RG.x1-RG.x0))}" style="width:100%"></canvas></div><div class="m3-res" id="m2r"></div></div>`,"m2dm");
    const cv=ov.querySelector("#m2c"),c=cv.getContext("2d"),W=cv.width,H=cv.height;
    const X=x=>(x-RG.x0)/(RG.x1-RG.x0)*W,Z=z=>(z-RG.z0)/(RG.z1-RG.z0)*H,sc=W/(RG.x1-RG.x0);
    const rect=()=>cv.getBoundingClientRect();
    const toW=(px,py)=>{const r=rect();return{x:RG.x0+(px-r.left)/r.width*(RG.x1-RG.x0),z:RG.z0+(py-r.top)/r.height*(RG.z1-RG.z0)}};
    const toS=(x,z)=>{const r=rect();return[r.left+(x-RG.x0)/(RG.x1-RG.x0)*r.width,r.top+(z-RG.z0)/(RG.z1-RG.z0)*r.height]};
    const map={dx:d=>d*(RG.x1-RG.x0)/rect().width,drag:(dx,dy)=>{const r=rect(),k=(RG.x1-RG.x0)/r.width;return{x:dx*k,z:dy*k}},
      aim:v=>setAim(st,v,toS(P.H.x,P.H.z),ln=>toS(ln.x,ln.z+.6))};
    const Lg=momLogic(kind,st,P,map);
    setTimeout(()=>{let aim;
      if(kind==="blok")aim=[206+(st.crossX-st.start)*rect().width/(RG.x1-RG.x0),700,0];
      else if(kind==="defans"){const r=rect(),k=r.width/(RG.x1-RG.x0);aim=[206+(st.tx-st.home[0])*k,640+(st.tz-st.home[1])*k,0]}
      else{const best=st.lanes.filter(l=>!l.off).sort((a,b)=>a.blk-b.blk)[0],s=toS(best.x,best.z+.6),h=toS(P.H.x,P.H.z);aim=[206+(s[0]-h[0])/SET_GAIN,640+(s[1]-h[1])/SET_GAIN,0]}
      momState(kind,"input",{aim})},40);
    const unp=momPointer(ov,{down:Lg.down,move:Lg.move,up:Lg.up});
    const dot=(x,z,r,f,s)=>{c.fillStyle=f;c.beginPath();c.arc(X(x),Z(z),r,0,7);c.fill();if(s){c.strokeStyle=s;c.lineWidth=2;c.stroke()}};
    let ball={x:0,y:1,z:0},hit={x:0,z:0};
    function draw(t){
      c.clearRect(0,0,W,H);c.fillStyle="#10262b";c.fillRect(0,0,W,H);
      c.fillStyle="#d9752c";c.fillRect(X(-4.5),Z(-9),9*sc,Z(0)-Z(-9));c.fillStyle="#2c6fb4";c.fillRect(X(-4.5),Z(0),9*sc,Z(9)-Z(0));
      c.strokeStyle="#fff";c.lineWidth=2;c.strokeRect(X(-4.5),Z(-9),9*sc,18*sc);[-3,3].forEach(z=>{c.beginPath();c.moveTo(X(-4.5),Z(z));c.lineTo(X(4.5),Z(z));c.stroke()});
      c.lineWidth=6;c.beginPath();c.moveTo(X(-4.9),Z(0));c.lineTo(X(4.9),Z(0));c.stroke();
      if(kind==="pas"){Lg.B.forEach(x=>{c.fillStyle="#ff4455";c.fillRect(X(x)-.35*sc,Z(-.5)-6,.7*sc,12)});
        st.lanes.forEach(ln=>{dot(ln.x,ln.z+.6,ln.id===Lg.lane?17:13,ln.off?"#5b6b73":Lg.lane===ln.id?"#5be38a":"#3d8bff","#fff");c.textAlign="center";c.fillStyle="#fff";c.font="bold 27px 'Barlow Condensed',sans-serif";c.fillText(ln.n,X(ln.x),Z(ln.z+.6)+42);c.font="bold 18px 'Barlow Condensed',sans-serif";c.fillStyle="#cfe0f5";c.fillText(ln.off?"kapalı":["Boş file","Tek blok","İkili blok","Üçlü blok"][laneBlk(st,Lg.B,ln)],X(ln.x),Z(ln.z+.6)+62)});
        dot(P.H.x,P.H.z,14,"#ffd23f","#111");
        if(Lg.lane&&Lg.E){const r=rect(),k=W/r.width,ln=st.lanes.find(l=>l.id===Lg.lane),x1=Lg.snap?X(ln.x):(Lg.E[0]-r.left)*k,y1=Lg.snap?Z(ln.z+.6):(Lg.E[1]-r.top)*k;c.strokeStyle=SET_COL[setBand(Lg.v())];c.lineWidth=7;c.lineCap="round";c.beginPath();c.moveTo(X(P.H.x),Z(P.H.z));c.quadraticCurveTo((X(P.H.x)+x1)/2,(Z(P.H.z)+y1)/2-40,x1,y1);c.stroke()}
        if(Lg.start||Lg.tr!=null){c.strokeStyle=SET_COL[setBand(Lg.v())];c.lineWidth=5;c.beginPath();c.arc(X(P.H.x),Z(P.H.z),24,0,7);c.stroke()}
      }else{
        dot(P.S.x,P.S.z,10,"#ff7a40","#fff");dot(hit.x,hit.z,13,"#ff3b3b","#fff");
        if(kind==="blok"){const jy=Lg.me.jy;c.fillStyle=jy>.05?"#ffe14a":"#ffd23f";c.fillRect(X(Lg.me.x)-.38*sc,Z(.45)-8-jy*20,.76*sc,16);
          c.fillStyle="#fff";c.font="bold 18px 'Barlow Condensed',sans-serif";c.textAlign="center";c.fillText(Lg.tr==null?(Lg.held?"Bırakınca zıplarsın":"Sürükle ve kay"):jy>.05?"Havadasın!":"",W/2,H-14);
          if(st.mate){const m=st.mate,k=clamp(t/Math.max(.25,P.Tc-.45),0,1);c.fillStyle="#8fd0ff";c.fillRect(X(m.x0+(m.x-m.x0)*k)-.38*sc,Z(.45)-8,.76*sc,16)}
          if(Lg.tr==null&&t>0){c.strokeStyle=Math.abs(Lg.me.x-st.spot)<.34?"#5be38a":"#ffc233";c.lineWidth=3;c.strokeRect(X(st.spot)-.42*sc,Z(.45)-13,.84*sc,26);
            const id=P.Tc-.36,kk=clamp(1-(id-t)/.9,0,1);c.strokeStyle=Math.abs(t-id)<.13?"#5be38a":"#ffd23f";c.beginPath();c.arc(X(ball.x),Z(ball.z)-ball.y*7,16+60*(1-kk),0,7);c.stroke()}}
        else{dot(Lg.me.x,Lg.me.z,14,"#ffd23f","#111");c.strokeStyle="#5be3ff";c.lineWidth=3;c.beginPath();c.arc(X(Lg.tgt.x),Z(Lg.tgt.z),12,0,7);c.stroke();
          if(st.read&&t>P.Tc-.45&&t<P.Tc){c.strokeStyle="#5be38a88";c.lineWidth=6;c.beginPath();c.moveTo(X(st.hx),Z(st.hz));c.lineTo(X(st.hx+Math.sin(st.cueAng)*2.2),Z(st.hz+Math.cos(st.cueAng)*2.2));c.stroke()}
          if(t>=P.see){const k=clamp(1-(P.Ta-t)/.5,0,1);c.strokeStyle=Math.hypot(Lg.me.x-st.tx,Lg.me.z-st.tz)<.42?"#5be38a":"#ffd23f";c.lineWidth=3;c.beginPath();c.arc(X(st.tx),Z(st.tz),10+30*(1-k),0,7);c.stroke()}}
      }
      c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.arc(X(ball.x),Z(ball.z),8,0,7);c.fill();
      c.fillStyle="#fff";c.strokeStyle="#e30a17";c.lineWidth=3;c.beginPath();c.arc(X(ball.x),Z(ball.z)-ball.y*7,8+ball.y*1.5,0,7);c.fill();c.stroke();
    }
    // giriş döngüsü
    let t=-P.lead,last=performance.now(),R=null;const bar=ov.querySelector(".m3-timer i");
    await new Promise(done=>{const f=now=>{const dt=Math.min(.05,(now-last)/1000)*momTS(kind,t,P,o,Lg.tr!=null);last=now;t+=dt;Lg.step(t,dt);const eT=kind==="blok"?P.Tc:P.Ta;bar.style.transform=`scaleX(${clamp(1-(t+P.lead)/(eT+P.lead),0,1)})`;
      if(kind==="pas"){const u=clamp(t/P.Ta,0,1);ball=arcPos(P.A,P.H,P.arc,u)}
      else{const Tc=P.Tc,hu=clamp(t/(Tc-.35),0,1);hit={x:P.hStart.x+(P.C.x-P.hStart.x)*hu,z:P.hStart.z+(P.C.z-.35-P.hStart.z)*hu};
        if(t<0)ball=arcPos(P.R0,P.S,1.6,clamp((t+P.lead)/P.lead,0,1));else if(t<Tc)ball=arcPos(P.S,P.C,P.arc,t/Tc);else ball=kind==="blok"?arcPos(P.C,P.N,0,clamp((t-Tc)/.12,0,1)):arcPos(P.C,P.L,0,clamp((t-Tc)/st.T,0,1))}
      draw(t);if(kind==="pas")setGaugeShow(ov.querySelector(".set-g"),Lg);
      if(Lg.done){R=momentResolve(st,Lg.inp);done();return}
      if(ov.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)});
    unp();momState(kind,"result");
    R.path=momAfterPath(kind,st,P,R,Lg);
    snd(R.r==="point"?"point":R.r==="lose"?"bad":"hit");vib(20);
    const total=R.path.reduce((a,g)=>a+g.dur,0),t0=performance.now();
    await new Promise(rs=>{const f=now=>{const tt=Math.min(total,(now-t0)/1000);ball=pathAt(R,tt);draw(P.end);if(tt<total&&ov.isConnected)requestAnimationFrame(f);else rs()};requestAnimationFrame(f)});
    const rr=ov.querySelector("#m2r"),bad=R.r==="lose";rr.className="m3-res on "+(R.r==="point"||R.q>=.78?"good":bad?"bad":"mid");rr.innerHTML=`<b>${momResText(kind,R)}</b><span>${noEmo(R.text)}</span>`;
    await sleep([1300,950,600][spd]);ov.remove();res(R);
  });
}
