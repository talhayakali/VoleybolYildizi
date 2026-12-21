"use strict";
/* =========================================================
   3D ARENA (Three.js, internetsiz – vendor/three.min.js gömülü)
   - Tek kalıcı WebGLRenderer + tek <canvas>; gerektiğinde DOM'da taşınır / gizlenir
   - Gerçek ölçülü salon: saha 18×9 m, ağ 2.43 (erkek) / 2.24 (kadın), antenler, tribün, LED panolar
   - Blender'da üretilmiş oyuncular (models3d.js; tek SkinnedMesh, 16 kemik + 4 omuz yardımcısı) + keyframe animasyonları
   - Oyuncunun arkasından takip kamerası, kamera sallantısı / sarsıntı / FOV atışı
   - Blob (sahte) gölgeler; FPS izleme ve düşük FPS'te 2D'ye otomatik dönüş
   Koordinatlar: x = saha genişliği (−4.5..4.5), y = yukarı, z = uzunluk (ağ z=0).
   Bizim takım +z tarafında (rakibe bakarken −z yönüne bakar), rakip −z tarafında.
   ========================================================= */
const COURT={W:9,L:18,ATT:3};
const NET_H={Erkek:2.43,"Kadın":2.24};
const A3={ready:false,failed:false,running:false,tickers:new Set(),fps:{v:60,acc:0,n:0,low:0},pr:1,time:0,timeScale:1};

/* ---------- Ayar ve kullanılabilirlik ---------- */
function webglOK(){
  if(A3._gl!==undefined)return A3._gl;
  try{const c=document.createElement("canvas");A3._gl=!!(window.THREE&&(c.getContext("webgl2")||c.getContext("webgl")))}catch(e){A3._gl=false}
  return A3._gl;
}
function use3D(){return LS.get("vs_3d")!=="0"&&!A3.failed&&webglOK()}
function set3D(on){LS.set("vs_3d",on?"1":"0");if(on)A3.failed=false}

/* ---------- Renk yardımcıları ---------- */
const C3=h=>new THREE.Color(h);
const TEAM_PAL=[["#d7263d","#ffffff"],["#1b4fd6","#ffd23f"],["#0f9d76","#ffffff"],["#ff7a00","#1a1a1a"],["#6a2cbe","#f5f5f5"],["#111827","#ff4d4d"],["#f2c14e","#1b2a4a"],["#0b7fab","#f7f7f7"],["#8a1c1c","#f0c419"],["#2e7d32","#ffeb3b"],["#c2185b","#ffffff"],["#37474f","#4dd0e1"]];
function teamColors(name){
  if(/Türkiye/.test(name||""))return["#e30a17","#ffffff"];
  if(typeof CLUB_COL!=="undefined"&&CLUB_COL[name])return CLUB_COL[name];
  if(typeof CLUB_ID!=="undefined"&&CLUB_ID[name]&&CLUB_ID[name].c)return CLUB_ID[name].c; // FAZ 14: yurt dışı kulüplerin sabit renkleri
  let h=0;for(const ch of String(name||"x"))h=(h*31+ch.charCodeAt(0))>>>0;return TEAM_PAL[h%TEAM_PAL.length];
}
const SKIN_T=["#f1c7a5","#e0ac84","#c68a62","#9a6440","#6e4329","#4a2c1a"];
const HAIR_C=["#1b1410","#3b2416","#6b4423","#a5733f","#d8b36a","#e8e0d0","#b0302a"];
const HAIR_S=["kısa","kazınmış","topuz","atkuyruğu","kıvırcık","kel","örgü","dağınık","küt"];
const SHOE_C=["#ffffff","#111111","#ff5b1f","#19c3b2","#ffd23f","#e5484d","#3b82f6"];
function defaultLook(s=S){
  const fem=s&&s.gender==="Kadın";
  return{skin:1,hair:0,hs:fem?3:0,shoe:0,num:s&&s.pos==="Libero"?1:s&&s.pos==="Pasör"?3:s&&s.pos==="Orta Oyuncu"?11:s&&s.pos==="Pasör Çaprazı"?9:7};
}
function myLook(){return Object.assign(defaultLook(),S&&S.look||{})}

/* ---------- Prosedürel oyuncu modeli ---------- */
const BONES=["root","hips","spine","head","uaL","laL","haL","uaR","laR","haR","thL","shL","ftL","thR","shR","ftR"];
const BI=Object.fromEntries(BONES.map((b,i)=>[b,i]));
const BONE_PARENT={hips:"root",spine:"hips",head:"spine",uaL:"spine",laL:"uaL",haL:"laL",uaR:"spine",laR:"uaR",haR:"laR",thL:"hips",shL:"thL",ftL:"shL",thR:"hips",shR:"thR",ftR:"shR"};
function bonePos(fem){
  const sx=fem?.185:.2;
  return{root:[0,0,0],hips:[0,.95,0],spine:[0,1.1,0],head:[0,1.55,0],uaL:[-sx,1.45,0],laL:[-sx,1.16,0],haL:[-sx,.9,0],uaR:[sx,1.45,0],laR:[sx,1.16,0],haR:[sx,.9,0],
    thL:[-.1,.91,0],shL:[-.1,.49,0],ftL:[-.1,.08,0],thR:[.1,.91,0],shR:[.1,.49,0],ftR:[.1,.08,0]};
}
/* ---------- Blender'da üretilen oyuncu modeli (models3d.js) ----------
   Gövde T-duruşunda modellenir; omuz yardımcı kemikleri (cl/tw) kol kalkarken omzun ezilmesini önler.
   models3d.js yoksa aşağıdaki prosedürel gövde (playerGeometry) kullanılır. */
const HELP_BONES=["clL","twL","clR","twR"];
const HAS_MODEL=()=>typeof MODEL3D!=="undefined"&&!!MODEL3D.m;
const MPART={},MGEO={};
/* Ham deflate açıcı (RFC 1951): model verisi sıkıştırılmış gömülür, açılış senkron olmalı */
function inflateRaw(s,len){
  const o=new Uint8Array(len);let ip=0,op=0,bb=0,bn=0;
  const bits=n=>{while(bn<n){bb|=s[ip++]<<bn;bn+=8}const v=bb&((1<<n)-1);bb>>>=n;bn-=n;return v};
  const huff=L=>{const c=new Uint16Array(16),f=new Uint16Array(16),y=new Uint16Array(L.length);for(const l of L)c[l]++;c[0]=0;for(let i=1;i<16;i++)f[i]=f[i-1]+c[i-1];L.forEach((l,i)=>{if(l)y[f[l]++]=i});return{c,y}};
  const sym=h=>{let code=0,first=0,ix=0;for(let l=1;l<16;l++){code|=bits(1);const c=h.c[l];if(code-first<c)return h.y[ix+code-first];ix+=c;first=first+c<<1;code<<=1}throw Error("inflate")};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=DB.map((_,i)=>i<4?0:(i>>1)-1),OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  for(let end=0;!end;){
    end=bits(1);const t=bits(2);let A,D;
    if(t===0){bb=bn=0;const n=s[ip]|s[ip+1]<<8;ip+=4;o.set(s.subarray(ip,ip+n),op);ip+=n;op+=n;continue}
    if(t===1){A=huff(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));D=huff(Array(30).fill(5))}
    else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,C=Array(19).fill(0),L=[];for(let i=0;i<nc;i++)C[OR[i]]=bits(3);const h=huff(C);
      while(L.length<nl+nd){const k=sym(h);if(k<16)L.push(k);else{const v=k===16?L[L.length-1]:0;let n=k===16?3+bits(2):k===17?3+bits(3):11+bits(7);while(n--)L.push(v)}}
      A=huff(L.slice(0,nl));D=huff(L.slice(nl))}
    for(;;){const k=sym(A);if(k<256)o[op++]=k;else if(k===256)break;else{let n=LB[k-257]+bits(LX[k-257]);const d=sym(D),q=DB[d]+bits(DX[d]);while(n--){o[op]=o[op-q];op++}}}
  }
  return o;
}
/* Sütunlar (tools/blender/oyuncu.py → squeeze): her sütun fark + zikzak; 16 bitlikte önce alt baytlar, sonra üst baytlar */
function unpack3D(e,skin){
  const bin=atob(e.d),z=new Uint8Array(bin.length);for(let i=0;i<z.length;i++)z[i]=bin.charCodeAt(i);
  const u=inflateRaw(z,e.z),n=e.n;let o=0;
  const col=(A,cnt,step=1,at=0,two=false)=>{let v=0;for(let i=0;i<cnt;i++){const d=two?u[o+i]|u[o+cnt+i]<<8:u[o+i];v+=(d>>>1)^-(d&1);A[i*step+at]=v}o+=two?cnt*2:cnt;return A};
  const p=new Int16Array(n*3),nm=new Int8Array(n*3),B=()=>col(new Uint8Array(n),n);
  for(let k=0;k<3;k++)col(p,n,3,k,true);const ix=col(new Uint16Array(e.i),e.i,1,0,true);for(let k=0;k<3;k++)col(nm,n,3,k);
  const q={n,s:e.s,p,ix,nm,ao:B(),rg:B()};if(skin){q.b0=B();q.b1=B();q.w0=B();q.st=B()}return q;
}
function modelPart(k){return MPART[k]||(MPART[k]=unpack3D(MODEL3D.m[k],true))}
/* gövde + saç tek geometri (oyuncu başına tek çizim çağrısı); CPU dizileri önbellekte, renkler oyuncuya özel */
function modelBase(body,hs){
  const key=body+hs;if(MGEO[key])return MGEO[key];
  const P=[modelPart(body)];if(MODEL3D.m["h"+hs])P.push(modelPart("h"+hs));
  const n=P.reduce((a,q)=>a+q.n,0),ni=P.reduce((a,q)=>a+q.ix.length,0);
  const G={n,p:new Float32Array(n*3),nm:new Float32Array(n*3),si:new Uint8Array(n*4),sw:new Uint8Array(n*4),ix:new Uint16Array(ni),ao:new Float32Array(n),rg:new Uint8Array(n),st:new Uint8Array(n),hf:new Uint8Array(n).fill(255)};
  let v=0,j=0;for(const q of P){
    for(let i=0;i<q.n*3;i++){G.p[v*3+i]=q.p[i]/MODEL3D.scale;G.nm[v*3+i]=q.nm[i]/127}
    // çene ve ağız altı aşağı baktığı için salon ışığında kararıp sakal gibi görünür: yüzde aşağı eğim sınırlanır
    for(let i=0;i<q.n;i++){const a=(v+i)*3;if(q.rg[i]===0&&G.p[a+1]>1.56&&G.p[a+2]<-.035&&G.nm[a+1]<-.12){const l=Math.hypot(G.nm[a],.12,G.nm[a+2]);G.nm[a]/=l;G.nm[a+1]=-.12/l;G.nm[a+2]/=l}}
    for(let i=0;i<q.n;i++){const a=(v+i)*4;G.si[a]=q.b0[i];G.si[a+1]=q.b1[i];G.sw[a]=q.w0[i];G.sw[a+1]=255-q.w0[i];G.ao[v+i]=q.ao[i]/255;G.rg[v+i]=q.rg[i];G.st[v+i]=q.st[i];if(q.st[i])G.hf[v+i]=q.w0[i]}
    for(let i=0;i<q.ix.length;i++)G.ix[j++]=q.ix[i]+v;v+=q.n}
  return MGEO[key]=G;
}
function modelGeometry(o){
  const G=modelBase((o.fem?"F":"M")+(o.lod?"L":""),o.hs),K=C3(o.skin),lip=K.clone().lerp(C3(o.fem?"#a83a44":"#9c4a42"),o.fem?.62:.34),nail=K.clone().lerp(C3("#ffffff"),.25);
  const pal=[K,C3(o.jersey),C3(o.trim),C3(o.hair),C3(o.shoe),C3("#f1f1ee"),C3("#23262b"),C3("#101010"),C3("#efece6"),lip,nail,C3({"#a5733f":"#4f6b3a","#d8b36a":"#3f6f94","#e8e0d0":"#4d7fa3","#b0302a":"#4f6b3a"}[o.hair]||"#4a2a16")],hc=new THREE.Color();
  const col=new Float32Array(G.n*3);
  const pant=o.pants?C3(o.pants):null;
  for(let i=0;i<G.n;i++){const c=pant&&G.p[i*3+1]<.98&&G.rg[i]!==4?pant:pant&&G.rg[i]===0&&Math.abs(G.p[i*3])>.115&&Math.abs(G.p[i*3])<.36&&G.p[i*3+1]<1.56?pal[1]:G.hf[i]<255?hc.copy(K).lerp(pal[3],G.hf[i]/255):pal[G.rg[i]]||K,y=G.p[i*3+1],a=(.42+.58*G.ao[i])*(G.rg[i]===1&&!pant&&y<1.24?1-.30*Math.min(1,(1.24-y)/.30):1),w=G.rg[i]===0?.10*(1-G.ao[i]):0;col[i*3]=c.r*(a+w);col[i*3+1]=c.g*a;col[i*3+2]=c.b*a}
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.BufferAttribute(G.p,3));g.setAttribute("normal",new THREE.BufferAttribute(G.nm,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));
  g.setAttribute("skinIndex",new THREE.BufferAttribute(G.si,4));g.setAttribute("skinWeight",new THREE.BufferAttribute(G.sw,4,true));g.setAttribute("strand",new THREE.BufferAttribute(G.st,1));g.setIndex(new THREE.BufferAttribute(G.ix,1));
  return g;
}
/* numara yaması: forma yüzeyine oturan 7×5 ızgara (omurga kemiğine göre) */
function numberPatch(fem,side){ // b: sırt numarası, f: göğüs numarası, n: sırtta isim
  const p=MODEL3D.num[fem?"F":"M"][side],uv=[],ix=[],nx=side==="n"?9:7,ny=p.length/3/nx;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){uv.push(side!=="f"?i/(nx-1):1-i/(nx-1),1-j/(ny-1));if(i<nx-1&&j<ny-1){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;side!=="f"?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
class MeshBuilder{
  constructor(){this.p=[];this.c=[];this.si=[];this.sw=[];this.ix=[]}
  v(x,y,z,col,w){this.p.push(x,y,z);this.c.push(col.r,col.g,col.b);const a=w[0],b=w[1]||[a[0],0];this.si.push(BI[a[0]],BI[b[0]],0,0);this.sw.push(a[1],b[1],0,0);return this.p.length/3-1}
  /* dikey eksenli halkalar: r={y,x,z,rx,rz,w,c(açı)→Color} */
  tube(rings,seg=10,capTop=true,capBot=true){
    const base=this.p.length/3;
    rings.forEach(r=>{for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;this.v(r.x+Math.sin(a)*r.rx,r.y,r.z+Math.cos(a)*r.rz,typeof r.c==="function"?r.c(a):r.c,r.w)}});
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<seg;i++){const a=base+k*seg+i,b=base+k*seg+(i+1)%seg,c=a+seg,d=b+seg;this.ix.push(a,c,b,b,c,d)}
    const cap=(k,top)=>{const r=rings[k],cc=this.v(r.x,r.y+(top?.01:-.01),r.z,typeof r.c==="function"?r.c(0):r.c,r.w);
      for(let i=0;i<seg;i++){const a=base+k*seg+i,b=base+k*seg+(i+1)%seg;top?this.ix.push(cc,a,b):this.ix.push(cc,b,a)}};
    if(capBot)cap(0,false);if(capTop)cap(rings.length-1,true);
  }
  ell(cx,cy,cz,rx,ry,rz,col,w,lat=6,lon=9,from=0,to=1){
    const base=this.p.length/3;
    for(let i=0;i<=lat;i++){const t=from+(to-from)*i/lat,ph=t*Math.PI,y=Math.cos(ph),s=Math.sin(ph);
      for(let j=0;j<lon;j++){const a=j/lon*Math.PI*2;this.v(cx+Math.sin(a)*s*rx,cy+y*ry,cz+Math.cos(a)*s*rz,typeof col==="function"?col(a,y):col,w)}}
    for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){const a=base+i*lon+j,b=base+i*lon+(j+1)%lon,c=a+lon,d=b+lon;this.ix.push(a,b,c,b,d,c)}
  }
  build(){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3));g.setAttribute("color",new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(this.si,4));g.setAttribute("skinWeight",new THREE.Float32BufferAttribute(this.sw,4));
    g.setIndex(this.ix);g.computeVertexNormals();return g;
  }
}
/* o: {jersey, trim, skin, hair, hs (saç stili), shoe, num, fem, libero} */
function playerGeometry(o){
  const B=new MeshBuilder(),fem=o.fem,J=C3(o.jersey),T=C3(o.trim),K=C3(o.skin),H=C3(o.hair),SH=C3(o.shoe),SO=C3("#f4f4f4"),KP=C3("#1d1d1d"),BL=C3("#141414");
  const bp=bonePos(fem),sx=bp.uaR[0];
  const jer=a=>Math.abs(Math.sin(a))>.86?T:J; // yan şeritler ikinci renkte
  const W=(b,w=1,b2,w2)=>b2?[[b,w],[b2,w2]]:[[b,1]];
  // gövde (şort → forma → boyun)
  const hx=fem?.165:.15,wx=fem?.125:.14,cx=fem?.155:.165,ux=fem?.165:.185;
  B.tube([
    {y:.80,x:0,z:0,rx:hx*.95,rz:.1,w:W("hips"),c:T},{y:.9,x:0,z:0,rx:hx,rz:.105,w:W("hips"),c:T},{y:.99,x:0,z:0,rx:hx*.97,rz:.1,w:W("hips"),c:T},
    {y:1.0,x:0,z:0,rx:wx*1.02,rz:.098,w:W("hips",.7,"spine",.3),c:jer},{y:1.08,x:0,z:0,rx:wx,rz:.095,w:W("hips",.4,"spine",.6),c:jer},
    {y:1.24,x:0,z:fem?-.005:0,rx:cx,rz:fem?.12:.112,w:W("spine"),c:jer},{y:1.37,x:0,z:0,rx:ux,rz:.115,w:W("spine"),c:jer},
    {y:1.47,x:0,z:0,rx:ux*.9,rz:.1,w:W("spine"),c:a=>Math.abs(Math.cos(a))>.7?T:J},{y:1.52,x:0,z:0,rx:.065,rz:.065,w:W("spine",.6,"head",.4),c:K},
    {y:1.6,x:0,z:0,rx:.055,rz:.058,w:W("head"),c:K}],12,false,true);
  // baş, yüz, saç
  const hy=1.69;
  B.ell(0,hy,.005,.094,.112,.104,K,W("head"),7,10);
  B.ell(-.036,hy+.016,-.094,.013,.012,.008,BL,W("head"),3,5);B.ell(.036,hy+.016,-.094,.013,.012,.008,BL,W("head"),3,5);
  B.ell(0,hy-.01,-.103,.014,.024,.018,K,W("head"),3,5);
  B.ell(-.098,hy,0,.014,.026,.02,K,W("head"),3,5);B.ell(.098,hy,0,.014,.026,.02,K,W("head"),3,5);
  const hs=o.hs;
  if(hs!==5){const top=hs===1?.42:.5,curly=hs===4;
    B.ell(0,hy+.018,.012,.1+(curly?.018:0),.116+(curly?.02:0),.11+(curly?.018:0),H,W("head"),6,10,0,hs===1?.38:top);
    if(hs===2)B.ell(0,hy+.105,.06,.045,.042,.045,H,W("head"),4,7);
    if(hs===3){B.ell(0,hy+.02,.1,.04,.05,.04,H,W("head"),4,7);B.ell(0,hy-.07,.125,.032,.09,.032,H,W("head"),4,7)}
    if(hs===0||hs===4)B.ell(0,hy-.02,.045,.096,.07,.07,H,W("head"),4,9,.15,.55);
  }
  // kollar
  for(const s of [-1,1]){const L=s<0?"L":"R",x=s*sx;
    B.tube([{y:1.48,x,z:0,rx:.064,rz:.064,w:W("spine",.4,"ua"+L,.6),c:J},{y:1.39,x,z:0,rx:.06,rz:.058,w:W("ua"+L),c:T},{y:1.375,x,z:0,rx:.053,rz:.052,w:W("ua"+L),c:K},
      {y:1.23,x,z:0,rx:.046,rz:.046,w:W("ua"+L),c:K},{y:1.165,x,z:0,rx:.041,rz:.041,w:W("ua"+L,.5,"la"+L,.5),c:K},{y:1.08,x,z:0,rx:.042,rz:.04,w:W("la"+L),c:K},
      {y:.95,x,z:0,rx:.031,rz:.029,w:W("la"+L),c:K},{y:.9,x,z:0,rx:.03,rz:.027,w:W("la"+L,.5,"ha"+L,.5),c:K}],8,false,true);
    B.ell(x,.84,-.005,.026,.062,.046,K,W("ha"+L),4,7);B.ell(x-s*.02,.86,-.035,.012,.035,.012,K,W("ha"+L),3,5);
  }
  // bacaklar (dizlik, çorap, ayakkabı)
  for(const s of [-1,1]){const L=s<0?"L":"R",x=s*.1;
    B.tube([{y:.93,x,z:0,rx:.088,rz:.09,w:W("hips",.5,"th"+L,.5),c:T},{y:.76,x,z:0,rx:.084,rz:.084,w:W("th"+L),c:T},{y:.745,x,z:0,rx:.075,rz:.075,w:W("th"+L),c:K},
      {y:.58,x,z:-.005,rx:.06,rz:.062,w:W("th"+L),c:K},{y:.55,x,z:-.008,rx:.066,rz:.07,w:W("th"+L,.6,"sh"+L,.4),c:KP},{y:.45,x,z:-.008,rx:.064,rz:.068,w:W("sh"+L,.6,"th"+L,.4),c:KP},
      {y:.43,x,z:.005,rx:.053,rz:.058,w:W("sh"+L),c:K},{y:.32,x,z:.01,rx:.05,rz:.054,w:W("sh"+L),c:K},{y:.24,x,z:0,rx:.04,rz:.042,w:W("sh"+L),c:SO},
      {y:.11,x,z:0,rx:.034,rz:.036,w:W("sh"+L,.5,"ft"+L,.5),c:SO}],8,false,true);
    B.ell(x,.055,-.045,.048,.05,.125,a=>Math.cos(a)<-.6?SO:SH,W("ft"+L),4,8);
  }
  return B.build();
}
/* yazı tipi henüz yüklenmediyse yüklenince doku yeniden çizilir */
function fontTex(w,h,draw){
  const F='800 40px "Barlow Condensed"',cv=document.createElement("canvas");cv.width=w;cv.height=h;const x=cv.getContext("2d");draw(x);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  if(document.fonts&&!document.fonts.check(F,"AŞİ"))document.fonts.load(F,"AŞİ").then(()=>{x.clearRect(0,0,w,h);draw(x);t.needsUpdate=true}).catch(()=>{});
  return t;
}
function numberTexture(num,c1,c2){return fontTex(128,128,x=>{
  x.font='800 104px "Barlow Condensed","Arial Narrow",sans-serif';x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";
  x.lineWidth=9;x.strokeStyle=c2;x.strokeText(String(num),64,70);x.fillStyle=c1;x.fillText(String(num),64,70)})}
/* sırttaki isim: "Aydın Ö." */
function nameTexture(nm,c1,c2){return fontTex(256,60,x=>{let f=60;
  do x.font=`800 ${f}px "Barlow Condensed","Arial Narrow",sans-serif`;while(x.measureText(nm).width>246&&--f>24);
  x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";x.lineWidth=5;x.strokeStyle=c2;x.strokeText(nm,128,32);x.fillStyle=c1;x.fillText(nm,128,32)})}
const MAT={};
/* mat gövde + kenar ışığı (salon spotları omuz ve kollarda ince bir parlaklık bırakır) */
function rimLight(m){m.onBeforeCompile=s=>{
  s.vertexShader="attribute float strand;varying float vSt;\n"+s.vertexShader.replace("#include <color_vertex>","#include <color_vertex>\nvSt=strand;");
  // saç teli: enine koordinattan ince açık-koyu çizgiler; uzakta (piksel başına çok tel) kendiliğinden söner
  s.fragmentShader="varying float vSt;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
  if(vSt>.9){float stK=1.0-smoothstep(.35,1.5,fwidth(vSt));float stL=sin(vSt*2.1)*.42+sin(vSt*.77+1.7)*.36+sin(vSt*3.7+.6)*.22;diffuseColor.rgb*=1.0+.42*stL*stK;diffuseColor.rgb+=vec3(.030)*max(0.0,stL)*stK;}`)
  .replace("#include <opaque_fragment>",
  "float rimK=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),3.0);outgoingLight+=(vec3(.10)+diffuseColor.rgb*.55)*rimK*clamp(normal.y*.6+.55,0.0,1.0);\n#include <opaque_fragment>")};return m}
function playerMaterial(){return MAT.player||(MAT.player=rimLight(new THREE.MeshLambertMaterial({vertexColors:true})))}
class Player3D{
  /* o: {jersey,trim,skin,hair,hs,shoe,num,fem,lod} */
  constructor(o){
    this.o=o;this.group=new THREE.Group();
    const model=HAS_MODEL(),geo=model?modelGeometry(o):playerGeometry(o),bp=bonePos(o.fem),Q=()=>new THREE.Quaternion();
    const bones={};BONES.forEach(n=>{const b=new THREE.Bone();b.name=n;bones[n]=b});
    BONES.forEach(n=>{const p=bp[n],par=BONE_PARENT[n];if(par){const q=bp[par];bones[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);bones[par].add(bones[n])}else bones[n].position.set(p[0],p[1],p[2])});
    const list=BONES.map(n=>bones[n]);
    if(model){
      for(const h of HELP_BONES){const b=new THREE.Bone();b.name=h;b.position.copy(bones["ua"+h[2]].position);bones.spine.add(b);bones[h]=b;list.push(b)}
      bones.uaL.rotation.z=-Math.PI/2;bones.uaR.rotation.z=Math.PI/2; // model T-duruşunda bağlanır
      this.bind={L:bones.uaL.quaternion.clone().invert(),R:bones.uaR.quaternion.clone().invert()};
      this.tmp={d:new THREE.Vector3(),S:Q(),F:Q(),axL:new THREE.Vector3(-1,0,0),axR:new THREE.Vector3(1,0,0)};
    }
    const mesh=new THREE.SkinnedMesh(geo,playerMaterial());mesh.frustumCulled=false;
    mesh.add(bones.root);mesh.bind(new THREE.Skeleton(list));
    this.mesh=mesh;this.bones=bones;this.group.add(mesh);
    // forma numarası (göğüs + sırt)
    const nm=o.plain?null:new THREE.MeshLambertMaterial({map:numberTexture(o.num,o.trim==="#ffffff"&&o.jersey!=="#ffffff"?"#ffffff":o.trim,o.jersey),transparent:true,depthWrite:false});this.nm=nm;
    if(!nm);else if(model){bones.spine.add(new THREE.Mesh(numberPatch(o.fem,"b"),nm));bones.spine.add(new THREE.Mesh(numberPatch(o.fem,"f"),nm));
      if(o.name){this.nm2=nm.clone();this.nm2.map=nameTexture(o.name,o.trim==="#ffffff"&&o.jersey!=="#ffffff"?"#ffffff":o.trim,o.jersey);bones.spine.add(new THREE.Mesh(numberPatch(o.fem,"n"),this.nm2))}}
    else{const back=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),nm);back.position.set(0,.2,.118);bones.spine.add(back);
      const front=new THREE.Mesh(new THREE.PlaneGeometry(.11,.11),nm);front.position.set(.06,.23,-.123);front.rotation.y=Math.PI;bones.spine.add(front)}
    const sc=o.fem?.95:1.03;this.group.scale.setScalar(sc);this.scale=sc;
    this.clip=null;this.ct=0;this.prev=null;this.blend=1;this.pose=poseOf("stand");this.speed=1;this.jh=null;this.eye=null;this.eyeW=0;
    this.applyPose(this.pose);
  }
  applyPose(P){
    const b=this.bones;
    for(const n in P.r){const r=P.r[n],bn=b[n];if(bn)bn.rotation.set(r[0],r[1],r[2])}
    b.hips.position.set(P.hx||0,.95+poseHip(P),P.hz||0);b.root.position.y=P.jy;
    if(this.bind)for(const s of ["L","R"]){const T=this.tmp,q=b["ua"+s].quaternion;
      T.d.set(0,-1,0).applyQuaternion(q);T.S.setFromUnitVectors(s==="L"?T.axL:T.axR,T.d);T.F.copy(q).multiply(this.bind[s]);
      b["cl"+s].quaternion.identity().slerp(T.S,.5);b["tw"+s].quaternion.copy(T.S).slerp(T.F,.5)}
  }
  play(name,{speed=1,loop,from=0,blend=.16,jh}={}){
    const c=CLIPS[name];if(!c)return;
    this.prev=this.pose;this.clip=c;this.clipName=name;this.ct=from;this.speed=speed;this.loop=loop!==undefined?loop:!!c.loop;this.blend=0;this.blendDur=blend;this.jh=jh!=null?jh:null;
  }
  update(dt){
    if(!this.clip)return;
    this.ct+=dt*this.speed;const c=this.clip;let t=this.ct;
    if(this.loop)t=t%c.dur;else t=Math.min(t,c.dur);
    let P=evalClip(c,t,this.jh);
    if(this.blend<1&&this.prev){this.blend=Math.min(1,this.blend+dt/(this.blendDur||.12));P=lerpPose(this.prev,P,ease(this.blend))}
    this.pose=P;
    this.applyPose(this.eye||this.eyeW>.01?this.lookBall(P,dt):P);
  }
  /* baş topu izler (gövdenin duruşuna göre sınırlı) */
  lookBall(P,dt){
    const g=this.group,e=this.eye;this.eyeW+=((e&&e.y>-1?1:0)-this.eyeW)*Math.min(1,dt*7);if(!e)return P;
    const dx=e.x-g.position.x,dz=e.z-g.position.z,ry=g.rotation.y,lx=dx*Math.cos(ry)-dz*Math.sin(ry),lz=dx*Math.sin(ry)+dz*Math.cos(ry),dy=e.y-1.62-P.jy-poseHip(P);
    const yaw=Math.atan2(-lx,-lz),pit=Math.atan2(dy,Math.hypot(lx,lz)+.3),k=this.eyeW*(Math.abs(yaw)>2.2?.25:.75);
    const r={...P.r},h=r.head,s=r.spine,hp=r.hips,ty=clamp(yaw-s[1]-hp[1],-1.1,1.1),tx=clamp(pit-s[0]-hp[0],-.7,.95);
    r.head=[h[0]+(tx-h[0])*k,h[1]+(ty-h[1])*k,h[2]];
    return{r,hy:P.hy,hx:P.hx,hz:P.hz,jy:P.jy,g:P.g};
  }
  get done(){return this.clip&&!this.loop&&this.ct>=this.clip.dur}
  lookAt(x,z){const g=this.group;g.rotation.y=Math.atan2(-(x-g.position.x),-(z-g.position.z))}
  ghost(v){if(v==null||v>=1)this.mesh.material=playerMaterial();else{if(!MAT.ghost)MAT.ghost=rimLight(new THREE.MeshLambertMaterial({vertexColors:true,transparent:true}));MAT.ghost.opacity=v;this.mesh.material=MAT.ghost}for(const m of [this.nm,this.nm2])if(m)m.opacity=v==null?1:v}
  dispose(){this.mesh.geometry.dispose();for(const m of [this.nm,this.nm2])if(m){m.map.dispose();m.dispose()}}
}
/* temas anında elin (ya da iki elin / ön kolların) grup merkezine göre yeri; sıçrama hariç, yön 0 iken */
const CONTACT={};
function contactOf(p,clip){
  const key=clip+(p.o.fem?"F":"M");if(CONTACT[key])return CONTACT[key];
  const c=CLIPS[clip],P=evalClip(c,c.hit,0),keep=p.pose,g=p.group,ry=g.rotation.y,pos=g.position.clone();
  g.rotation.y=0;g.position.set(0,0,0);p.applyPose(P);g.updateMatrixWorld(true);
  const pt=(bn,y)=>new THREE.Vector3(0,y,-.02).applyMatrix4(p.bones[bn].matrixWorld),w=c.with||"R";
  const v=w==="R"?pt("haR",-.10):w==="LR"?pt("haR",-.13).add(pt("haL",-.13)).multiplyScalar(.5):pt("laR",-.17).add(pt("laL",-.17)).multiplyScalar(.5);
  g.rotation.y=ry;g.position.copy(pos);p.applyPose(keep);g.updateMatrixWorld(true);
  return CONTACT[key]={x:v.x,y:v.y,z:v.z};
}
/* eli topa denk getirecek ayak yeri ve sıçrama yüksekliği */
function reachFor(p,clip,B,ry=0){
  const c=contactOf(p,clip),cs=Math.cos(ry),sn=Math.sin(ry);
  return{x:B.x-(c.x*cs+c.z*sn),z:B.z-(-c.x*sn+c.z*cs),jh:clamp((B.y-c.y)/p.scale,0,1.25)};
}

/* ---------- Pozlar ve animasyon klipleri ----------
   Model −z yönüne bakar. Kol/bacak rx(+) = öne kaldır, diz (sh) rx(−) = bük, dirsek (la) rx(+) = bük,
   omurga rx(−) = öne eğil, baş rx(+) = yukarı bak, sol kol rz(−) / sağ kol rz(+) = yana aç,
   gövde ry(−) = sağ omuz geriye. Smaç safhaları: yaklaşma → çift ayak basış → sıçrama → kol kurma → hızlanma → temas → takip → iniş.
   Ayaklar yere otomatik oturur (g=1); havadaki pozlar air:1. Ayak bileği verilmezse taban yere paralel tutulur. */
const both=(k,v)=>({[k+"L"]:[v[0],-(v[1]||0),-(v[2]||0)],[k+"R"]:v});
const mk=(r,o)=>Object.assign({r},o||{});
const POSES={
  stand:mk({spine:[-.04,0,0],head:[.05,0,0],...both("ua",[.06,0,.15]),...both("la",[.22,0,0]),...both("th",[.03,0,.06]),...both("sh",[-.07,0,0])}),
  standB:mk({hips:[0,.05,.025],spine:[-.02,-.04,-.03],head:[.05,0,0],...both("ua",[.03,0,.17]),...both("la",[.28,0,0]),...both("th",[.05,0,.06]),...both("sh",[-.11,0,0])}),
  ready:mk({hips:[-.18,0,0],spine:[-.42,0,0],head:[.5,0,0],...both("ua",[.72,0,.2]),...both("la",[.72,0,0]),...both("th",[.86,0,.27]),...both("sh",[-1.12,0,0])}),
  readyB:mk({hips:[-.18,.07,.03],spine:[-.45,-.05,-.03],head:[.52,0,0],...both("ua",[.78,0,.24]),...both("la",[.62,0,0]),thL:[.92,0,-.26],thR:[.98,0,.3],shL:[-1.2,0,0],shR:[-1.3,0,0]}),
  netReady:mk({hips:[-.06,0,0],spine:[-.14,0,0],head:[.18,0,0],...both("ua",[1.05,0,.34]),...both("la",[1.95,0,0]),...both("th",[.48,0,.16]),...both("sh",[-.74,0,0])}),
  netReadyB:mk({hips:[-.08,0,.03],spine:[-.16,0,-.03],head:[.18,0,0],...both("ua",[1.12,0,.36]),...both("la",[1.9,0,0]),...both("th",[.6,0,.17]),...both("sh",[-.92,0,0])}),
  low:mk({hips:[-.28,0,0],spine:[-.5,0,0],head:[.72,0,0],...both("ua",[.98,0,-.12]),...both("la",[.22,0,0]),...both("th",[1.25,0,.38]),...both("sh",[-1.62,0,0])}),
  bump:mk({hips:[-.22,0,0],spine:[-.4,0,0],head:[.6,0,0],...both("ua",[1.12,0,-.37]),...both("la",[.02,0,0]),...both("th",[1.05,0,.28]),...both("sh",[-1.38,0,0])}),
  bumpUp:mk({hips:[-.14,0,0],spine:[-.3,0,0],head:[.62,0,0],...both("ua",[1.34,0,-.37]),...both("la",[.02,0,0]),...both("th",[.72,0,.26]),...both("sh",[-.95,0,0])}),
  digSet:mk({hips:[-.26,0,0],spine:[-.46,0,0],head:[.66,0,0],...both("ua",[1.02,0,-.37]),...both("la",[.02,0,0]),...both("th",[1.22,0,.34]),...both("sh",[-1.62,0,0])}),
  setReady:mk({hips:[-.05,0,0],spine:[-.02,0,0],head:[.55,0,0],...both("ua",[2.25,0,.42]),...both("la",[1.5,0,0]),...both("ha",[.35,0,0]),thL:[.42,0,-.1],thR:[.62,0,.1],shL:[-.72,0,0],shR:[-.8,0,0]}),
  setPush:mk({spine:[.06,0,0],head:[.6,0,0],...both("ua",[2.86,0,.14]),...both("la",[.24,0,0]),...both("ha",[-.2,0,0]),thL:[.06,0,-.08],thR:[.12,0,.08],shL:[-.1,0,0],shR:[-.12,0,0],ftL:[-.35,0,0],ftR:[-.4,0,0]}),
  setAir:mk({spine:[.04,0,0],head:[.6,0,0],...both("ua",[2.3,0,.4]),...both("la",[1.4,0,0]),...both("ha",[.35,0,0]),...both("th",[.12,0,.05]),...both("sh",[-.4,0,0]),...both("ft",[-.5,0,0])},{air:1}),
  setAirPush:mk({spine:[.08,0,0],head:[.6,0,0],...both("ua",[2.9,0,.14]),...both("la",[.2,0,0]),...both("ha",[-.2,0,0]),...both("th",[.05,0,.05]),...both("sh",[-.25,0,0]),...both("ft",[-.55,0,0])},{air:1}),
  blockLoad:mk({hips:[-.16,0,0],spine:[-.24,0,0],head:[.5,0,0],...both("ua",[.9,0,.3]),...both("la",[1.9,0,0]),...both("th",[1.02,0,.18]),...both("sh",[-1.5,0,0])}),
  blockOff:mk({spine:[-.02,0,0],head:[.35,0,0],...both("ua",[2.35,0,.16]),...both("la",[.7,0,0]),...both("th",[.02,0,.08]),...both("sh",[-.08,0,0]),...both("ft",[-.6,0,0])}),
  blockUp:mk({hips:[-.06,0,0],spine:[-.06,0,0],head:[.12,0,0],...both("ua",[2.86,0,.13]),...both("la",[.05,0,0]),...both("ha",[-.18,0,0]),...both("th",[.16,0,.06]),...both("sh",[-.38,0,0]),...both("ft",[-.55,0,0])},{air:1}),
  blockPen:mk({hips:[-.14,0,0],spine:[-.12,0,0],head:[.1,0,0],...both("ua",[2.72,0,.12]),...both("la",[.04,0,0]),...both("ha",[-.42,0,0]),...both("th",[.34,0,.06]),...both("sh",[-.42,0,0]),...both("ft",[-.5,0,0])},{air:1}),
  blockRise:mk({spine:[-.03,0,0],head:[.3,0,0],...both("ua",[2.55,0,.15]),...both("la",[.42,0,0]),...both("ha",[-.1,0,0]),...both("th",[.04,0,.07]),...both("sh",[-.1,0,0]),...both("ft",[-.62,0,0])}),
  blockDown:mk({hips:[-.08,0,0],spine:[-.1,0,0],head:[.2,0,0],...both("ua",[1.75,0,.24]),...both("la",[.55,0,0]),...both("th",[.42,0,.1]),...both("sh",[-.62,0,0]),...both("ft",[-.35,0,0])},{air:1}),
  blockLand:mk({hips:[-.2,0,0],spine:[-.3,0,0],head:[.42,0,0],...both("ua",[1.0,0,.3]),...both("la",[1.15,0,0]),...both("th",[1.0,0,.2]),...both("sh",[-1.42,0,0])}),
  ap1:mk({hips:[-.12,0,0],spine:[-.24,.12,0],head:[.4,0,0],uaL:[-.35,0,-.12],uaR:[.55,0,.12],...both("la",[.8,0,0]),thL:[.62,0,-.04],shL:[-.42,0,0],thR:[-.38,0,.04],shR:[-.62,0,0],ftR:[-.35,0,0]}),
  ap2:mk({hips:[-.14,-.12,0],spine:[-.36,0,0],head:[.52,.1,0],...both("ua",[-.62,0,.16]),...both("la",[.3,0,0]),thR:[.86,0,.06],shR:[-.34,0,0],ftR:[-.2,0,0],thL:[-.42,0,-.06],shL:[-.72,0,0],ftL:[-.4,0,0]}),
  plant:mk({hips:[-.24,-.34,0],spine:[-.5,-.08,0],head:[.8,.3,0],...both("ua",[-1.22,0,.2]),...both("la",[.12,0,0]),thR:[1.12,0,.16],shR:[-1.5,0,0],thL:[1.0,0,-.14],shL:[-1.42,0,0]}),
  drive:mk({hips:[-.12,-.3,0],spine:[-.24,-.06,0],head:[.7,.3,0],...both("ua",[.7,0,.14]),...both("la",[.35,0,0]),thR:[.55,0,.12],shR:[-.85,0,0],thL:[.5,0,-.12],shL:[-.8,0,0]}),
  takeoff:mk({hips:[.02,-.28,0],spine:[.04,-.12,0],head:[.5,.3,0],uaL:[2.5,0,-.16],uaR:[2.2,0,.4],laL:[.3,0,0],laR:[.7,0,0],thR:[-.04,0,.06],shR:[-.1,0,0],thL:[.05,0,-.06],shL:[-.14,0,0],...both("ft",[-.7,0,0])}),
  cock:mk({hips:[.16,-.38,.05],spine:[.26,-.36,.12],head:[.2,.55,-.1],uaL:[2.72,0,-.16],laL:[.1,0,0],uaR:[1.62,0,1.78],laR:[1.85,0,0],haR:[.35,0,0],thL:[-.05,0,-.08],thR:[-.32,0,.1],shL:[-1.05,0,0],shR:[-1.38,0,0],...both("ft",[-.6,0,0])},{air:1}),
  accel:mk({hips:[.06,-.12,.05],spine:[.08,.04,.2],head:[.28,.1,-.16],uaL:[1.6,0,-.3],laL:[1.0,0,0],uaR:[2.42,0,.86],laR:[1.75,0,0],haR:[.4,0,0],thL:[.1,0,-.06],thR:[0,0,.06],shL:[-.8,0,0],shR:[-1.0,0,0],...both("ft",[-.55,0,0])},{air:1}),
  contact:mk({hips:[-.02,.04,.05],spine:[-.1,.16,.26],head:[.3,-.1,-.22],uaL:[.75,0,-.3],laL:[1.5,0,0],uaR:[2.94,0,.12],laR:[.06,0,0],haR:[-.12,0,0],thL:[.28,0,-.06],thR:[.22,0,.06],shL:[-.5,0,0],shR:[-.62,0,0],...both("ft",[-.5,0,0])},{air:1}),
  follow:mk({hips:[-.16,.16,0],spine:[-.46,.4,.08],head:[.42,-.4,0],uaL:[.2,0,-.42],laL:[1.2,0,0],uaR:[1.2,0,-.3],laR:[.4,0,0],haR:[-.7,0,0],thL:[.56,0,-.1],thR:[.48,0,.1],shL:[-.62,0,0],shR:[-.66,0,0],...both("ft",[-.3,0,0])},{air:1}),
  land:mk({hips:[-.24,.05,0],spine:[-.36,.1,0],head:[.5,0,0],uaL:[.35,0,-.5],uaR:[.55,0,.32],...both("la",[.62,0,0]),...both("th",[1.02,0,.2]),...both("sh",[-1.42,0,0])}),
  tossHold:mk({hips:[0,-.22,0],spine:[-.08,-.1,0],head:[.05,.25,0],uaL:[1.15,0,.1],laL:[.35,0,0],uaR:[.7,0,.12],laR:[1.15,0,0],thL:[.18,0,-.06],thR:[-.14,0,.06],shL:[-.18,0,0],shR:[-.12,0,0],ftR:[.1,0,0]}),
  tossUp:mk({hips:[.02,-.3,0],spine:[.08,-.22,.04],head:[.55,.35,0],uaL:[2.35,0,.02],laL:[.1,0,0],uaR:[1.5,0,1.55],laR:[1.75,0,0],thL:[.2,0,-.06],thR:[-.16,0,.06],shL:[-.2,0,0],shR:[-.14,0,0],ftR:[.1,0,0]}),
  floatHit:mk({hips:[-.03,.05,0],spine:[-.1,.16,.18],head:[.32,-.1,-.12],uaL:[.7,0,-.28],laL:[1.35,0,0],uaR:[2.84,0,.14],laR:[.1,0,0],haR:[.12,0,0],thL:[.34,0,-.06],thR:[-.32,0,.06],shL:[-.28,0,0],shR:[-.3,0,0],ftR:[-.3,0,0]}),
  floatEnd:mk({hips:[-.08,.08,0],spine:[-.18,.2,.1],head:[.3,-.1,0],uaL:[.4,0,-.3],laL:[1.2,0,0],uaR:[2.3,0,.05],laR:[.18,0,0],haR:[.1,0,0],thL:[.5,0,-.06],thR:[-.4,0,.06],shL:[-.5,0,0],shR:[-.42,0,0],ftR:[-.42,0,0]}),
  jtoss:mk({hips:[-.02,0,0],spine:[.06,-.08,0],head:[.6,0,0],uaL:[.3,0,-.2],laL:[.5,0,0],uaR:[2.3,0,.1],laR:[.12,0,0],haR:[.3,0,0],thL:[.24,0,-.05],thR:[-.18,0,.05],shL:[-.24,0,0],shR:[-.16,0,0],ftR:[.1,0,0]}),
  cheer:mk({spine:[.1,0,0],head:[.4,0,0],uaL:[2.75,0,-.45],uaR:[2.85,0,.4],...both("la",[.3,0,0]),...both("th",[.05,0,.12]),...both("sh",[-.12,0,0])}),
  cheerB:mk({hips:[-.08,0,0],spine:[-.12,0,0],head:[.3,0,0],uaL:[2.1,0,-.5],uaR:[2.2,0,.5],...both("la",[1.2,0,0]),...both("th",[.5,0,.14]),...both("sh",[-.75,0,0])}),
  fist:mk({hips:[-.08,.12,0],spine:[-.2,.1,0],head:[.22,-.1,0],uaL:[.25,0,-.25],laL:[1.1,0,0],uaR:[1.25,0,.35],laR:[2.1,0,0],...both("th",[.42,0,.16]),...both("sh",[-.62,0,0])}),
  fistB:mk({hips:[-.12,.2,0],spine:[-.34,.18,0],head:[.35,-.2,0],uaL:[.2,0,-.28],laL:[1.2,0,0],uaR:[.55,0,.3],laR:[1.75,0,0],...both("th",[.6,0,.18]),...both("sh",[-.86,0,0])}),
  clap:mk({spine:[-.06,0,0],head:[.1,0,0],...both("ua",[.85,0,-.05]),...both("la",[1.35,0,0]),...both("th",[.08,0,.08]),...both("sh",[-.14,0,0])}),
  clapB:mk({spine:[-.06,0,0],head:[.1,0,0],...both("ua",[.8,0,.2]),...both("la",[1.4,0,0]),...both("th",[.08,0,.08]),...both("sh",[-.14,0,0])}),
  sad:mk({hips:[0,0,.03],spine:[-.24,0,0],head:[-.42,0,0],...both("ua",[-.25,0,.62]),...both("la",[1.35,0,0]),...both("th",[.05,0,.1]),...both("sh",[-.12,0,0])}),
  diveGo:mk({hips:[-.55,0,0],spine:[-.55,0,0],head:[.8,0,0],...both("ua",[2.0,0,-.12]),...both("la",[.15,0,0]),thL:[1.1,0,-.1],shL:[-.95,0,0],thR:[-.35,0,.1],shR:[-.35,0,0],ftR:[-.6,0,0]}),
  dive:mk({hips:[-1.42,0,0],spine:[.12,0,0],head:[.85,0,0],...both("ua",[2.65,0,-.1]),...both("la",[.05,0,0]),thL:[-.12,0,-.1],shL:[-.3,0,0],thR:[-.2,0,.12],shR:[-.55,0,0],...both("ft",[-.8,0,0])},{air:1,hy:-.66}),
  diveDn:mk({hips:[-1.5,0,0],spine:[.2,0,0],head:[.6,0,0],...both("ua",[2.3,0,.25]),...both("la",[.7,0,0]),thL:[-.05,0,-.1],shL:[-.25,0,0],thR:[-.1,0,.12],shR:[-.4,0,0],...both("ft",[-.9,0,0])},{air:1,hy:-.8}),
  runA:mk({hips:[-.1,.1,0],spine:[-.2,-.16,0],head:[.24,0,0],uaL:[-.72,0,-.1],uaR:[.62,0,.1],...both("la",[1.35,0,0]),thL:[.72,0,0],shL:[-.32,0,0],ftL:[-.1,0,0],thR:[-.46,0,0],shR:[-.55,0,0],ftR:[-.5,0,0]}),
  runP:mk({hips:[-.12,0,0],spine:[-.2,0,0],head:[.24,0,0],uaL:[-.05,0,-.1],uaR:[.05,0,.1],...both("la",[1.4,0,0]),thL:[.08,0,0],shL:[-.42,0,0],thR:[.3,0,0],shR:[-1.55,0,0],ftR:[-.3,0,0]}),
  runB:mk({hips:[-.1,-.1,0],spine:[-.2,.16,0],head:[.24,0,0],uaL:[.62,0,-.1],uaR:[-.72,0,.1],...both("la",[1.35,0,0]),thR:[.72,0,0],shR:[-.32,0,0],ftR:[-.1,0,0],thL:[-.46,0,0],shL:[-.55,0,0],ftL:[-.5,0,0]}),
  runQ:mk({hips:[-.12,0,0],spine:[-.2,0,0],head:[.24,0,0],uaL:[.05,0,-.1],uaR:[-.05,0,.1],...both("la",[1.4,0,0]),thR:[.08,0,0],shR:[-.42,0,0],thL:[.3,0,0],shL:[-1.55,0,0],ftL:[-.3,0,0]}),
  shufA:mk({hips:[-.08,0,.03],spine:[-.2,0,-.03],head:[.22,0,0],...both("ua",[1.0,0,.36]),...both("la",[1.85,0,0]),thL:[.55,0,-.42],shL:[-.8,0,0],thR:[.55,0,.42],shR:[-.8,0,0]}),
  shufB:mk({hips:[-.08,0,-.03],spine:[-.2,0,.03],head:[.22,0,0],...both("ua",[1.05,0,.32]),...both("la",[1.9,0,0]),thL:[.42,0,-.05],shL:[-.66,0,0],thR:[.42,0,.05],shR:[-.66,0,0]}),
  defA:mk({hips:[-.2,0,.03],spine:[-.44,0,-.03],head:[.55,0,0],...both("ua",[.8,0,.12]),...both("la",[.55,0,0]),thL:[1.0,0,-.46],shL:[-1.32,0,0],thR:[1.0,0,.46],shR:[-1.32,0,0]}),
  defB:mk({hips:[-.2,0,-.03],spine:[-.44,0,.03],head:[.55,0,0],...both("ua",[.86,0,.12]),...both("la",[.5,0,0]),thL:[.9,0,-.1],shL:[-1.22,0,0],thR:[.9,0,.1],shR:[-1.22,0,0]})
};
function poseOf(name,jy=0){
  const p=POSES[name]||POSES.stand,r={};BONES.forEach(n=>{r[n]=p.r[n]?p.r[n].slice():[0,0,0]});
  if(!p.air)for(const s of ["L","R"])if(!p.r["ft"+s])r["ft"+s]=[-(r.hips[0]+r["th"+s][0]+r["sh"+s][0]),0,-r["th"+s][2]*.9-r.hips[2]]; // taban yere paralel
  return{r,hy:p.hy||0,jy,g:p.air?0:1};
}
/* en alçak taban noktasını yere oturtan kalça farkı */
function rotV(r,v){let[x,y,z]=v,c=Math.cos(r[2]),s=Math.sin(r[2]),a=x*c-y*s,b=x*s+y*c;x=a;y=b;c=Math.cos(r[1]);s=Math.sin(r[1]);a=x*c+z*s;b=-x*s+z*c;x=a;z=b;c=Math.cos(r[0]);s=Math.sin(r[0]);return[x,y*c-z*s,y*s+z*c]}
const SOLE=[[0,-.075,.055],[0,-.075,-.16]];
function groundHip(r){
  let lo=9;for(const s of ["L","R"])for(const p of SOLE){let v=rotV(r["ft"+s],p);v[1]-=.41;v=rotV(r["sh"+s],v);v[1]-=.42;v=rotV(r["th"+s],v);v[0]+=s==="L"?-.1:.1;v[1]-=.04;v=rotV(r.hips,v);if(v[1]<lo)lo=v[1]}
  return -(lo+.95);
}
function poseHip(P){return P.g>0?P.hy+(groundHip(P.r)-P.hy)*P.g:P.hy}
function lerpPose(A,B,t){const r={};for(const n of BONES){const a=A.r[n],b=B.r[n];r[n]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}return{r,hx:(A.hx||0)+((B.hx||0)-(A.hx||0))*t,hz:(A.hz||0)+((B.hz||0)-(A.hz||0))*t,hy:A.hy+(B.hy-A.hy)*t,jy:A.jy+(B.jy-A.jy)*t,g:A.g+(B.g-A.g)*t}}
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
/* klip: k = [[zaman, poz, ek yükseklik]], o: {loop, jump:[kalkış, iniş, yükseklik], hit: temas anı, with: "R"|"LR"|"arm"}
   Ara değerler tek yönlü kübik eğriyle (hız sürekli, taşma yok) hesaplanır; sıçrama gerçek serbest düşüş paraboludur. */
function mkClip(k,o={}){
  const keys=k.map(([t,p,j])=>({t,p:poseOf(p,j||0)})),N=keys.length,flat=q=>[...BONES.flatMap(n=>q.p.r[n]),q.p.hy,q.p.jy,q.p.g];
  const V=keys.map(flat),M=V.map(v=>new Float64Array(v.length)),D=[];
  for(let i=0;i<N-1;i++)D.push(V[i].map((v,c)=>(V[i+1][c]-v)/Math.max(1e-4,keys[i+1].t-keys[i].t)));
  for(let i=0;i<N;i++)for(let c=0;c<V[0].length;c++){const a=i?D[i-1][c]:o.loop?D[N-2][c]:0,b=i<N-1?D[i][c]:o.loop?D[0][c]:0;M[i][c]=a*b<=0?0:2*a*b/(a+b)}
  return{keys,V,M,dur:keys[N-1].t,loop:!!o.loop,jump:o.jump||null,hit:o.hit||0,with:o.with};
}
/* Blender'da hesaplanan kareler (hareket3d.js, tools/blender/hareket.py): basan ayak kaymaz, ağırlık ayakların üstünde kalır.
   Dosya yoksa klipler yukarıdaki anahtar pozlardan üretilir. */
let MOTION=null;
function motionOf(c){
  if(c.B!==undefined)return c.B;const M=typeof MOTION3D!=="undefined"?MOTION3D:null,e=M&&M.k[c.name];if(!e)return c.B=null;
  if(!MOTION){const bin=atob(M.d),z=new Uint8Array(bin.length);for(let i=0;i<z.length;i++)z[i]=bin.charCodeAt(i);
    const u=inflateRaw(z,M.z),T=M.n*M.c,F=MOTION=new Float32Array(T);let o=0;
    for(let k=0;k<M.c;k++){let a=0,b=0;for(let n=0;n<M.n;n++,o++){const d=u[o]|u[T+o]<<8,v=((d>>>1)^-(d&1))+2*a-b;b=a;a=v;F[n*M.c+k]=v/M.q}}}
  return c.B={o:e[0],n:e[1]};
}
function evalMotion(c,B,t,jh){
  const w=MOTION3D.c,f=clamp(t*MOTION3D.fps,0,B.n-1),i=Math.min(B.n-2,f|0),u=f-i,u2=u*u,u3=u2*u,L=B.n-1;
  const at=k=>(B.o+(k<0?c.loop?L-1:0:k>L?c.loop?1:L:k))*w,p=at(i-1),q=at(i),s=at(i+1),e=at(i+2),a=(-u3+2*u2-u)/2,b=(3*u3-5*u2+2)/2,d=(-3*u3+4*u2+u)/2,g=(u3-u2)/2,M=MOTION,V=k=>a*M[p+k]+b*M[q+k]+d*M[s+k]+g*M[e+k];
  const r={root:[0,0,0]};for(let n=1;n<BONES.length;n++){const k=n*3-3;r[BONES[n]]=[V(k),V(k+1),V(k+2)]}
  let jy=0;if(c.jump){const[j0,j1,h]=c.jump;if(t>j0&&t<j1){const v=(t-j0)/(j1-j0);jy=(jh!=null?jh:h)*4*v*(1-v)}}
  return{r,hy:V(w-3),hx:V(w-2),hz:V(w-1),jy,g:0};
}
function evalClip(c,t,jh){
  const Bk=motionOf(c);if(Bk)return evalMotion(c,Bk,t,jh);
  const K=c.keys,N=K.length;let i=0;while(i<N-2&&t>K[i+1].t)i++;
  let F;if(N<2||t<=K[0].t)F=c.V[0];else if(t>=K[N-1].t)F=c.V[N-1];else{
    const h=K[i+1].t-K[i].t,u=(t-K[i].t)/h,u2=u*u,u3=u2*u,a=2*u3-3*u2+1,b=(u3-2*u2+u)*h,d=-2*u3+3*u2,e=(u3-u2)*h,A=c.V[i],B=c.V[i+1],ma=c.M[i],mb=c.M[i+1];
    F=new Array(A.length);for(let q=0;q<A.length;q++)F[q]=a*A[q]+b*ma[q]+d*B[q]+e*mb[q]}
  const r={};for(let n=0;n<BONES.length;n++)r[BONES[n]]=[F[n*3],F[n*3+1],F[n*3+2]];
  const z=BONES.length*3;let jy=F[z+1];
  if(c.jump){const[j0,j1,h]=c.jump;if(t>j0&&t<j1){const u=(t-j0)/(j1-j0);jy+=(jh!=null?jh:h)*4*u*(1-u)}}
  return{r,hy:F[z],jy,g:F[z+2]};
}
const CLIPS={
  idle:mkClip([[0,"ready"],[.55,"readyB"],[1.15,"ready"]],{loop:true}),
  netidle:mkClip([[0,"netReady"],[.45,"netReadyB"],[.95,"netReady"]],{loop:true}),
  stand:mkClip([[0,"stand"],[1.3,"standB"],[2.6,"stand"]],{loop:true}),
  run:mkClip([[0,"runA"],[.15,"runP"],[.3,"runB"],[.45,"runQ"],[.6,"runA"]],{loop:true}),
  shuffle:mkClip([[0,"shufA"],[.15,"shufB",.02],[.32,"shufA"]],{loop:true}),
  defmove:mkClip([[0,"defA"],[.16,"defB"],[.34,"defA"]],{loop:true}),
  spike:mkClip([[0,"runQ"],[.12,"ap1"],[.34,"ap2"],[.52,"plant"],[.62,"drive"],[.7,"takeoff"],[.94,"cock"],[1.04,"accel"],[1.1,"contact"],[1.24,"follow"],[1.54,"land"],[1.72,"land"],[2.1,"ready"]],{jump:[.7,1.5,.8],hit:1.1,with:"R"}),
  /* FAZ 12 – blok: temas (.62) ve sıçrama penceresi (.32–.94) eski yerinde (çağıranlar from:.27 / Tc−.36 gibi sabitlerle buna göre zamanlar).
     Kollar kalkışla birlikte kalkar ve .42'de tam uzanır (eskiden .46), eller temasta fileyi geçer; inişte kollar önde, dizler yükü alır, 1.18'de hazır (eskiden 1.35). */
  block:mkClip([[0,"netReady"],[.18,"blockLoad"],[.32,"blockRise"],[.42,"blockUp"],[.62,"blockPen"],[.74,"blockUp"],[.88,"blockDown"],[.97,"blockLand"],[1.18,"netReady"]],{jump:[.32,.94,.62],hit:.62,with:"LR"}),
  /* FAZ 12 – manşet: platform temastan önce (.24) kurulur, temasta (.36) kollar sabit açıyla durur ve itiş bacaklardan gelir; toparlanma .80 (eskiden .95). */
  dig:mkClip([[0,"ready"],[.12,"low"],[.24,"digSet"],[.36,"bump"],[.48,"bumpUp"],[.58,"bumpUp"],[.8,"ready"]],{hit:.36,with:"arm"}),
  dive:mkClip([[0,"ready"],[.18,"diveGo"],[.4,"dive"],[.62,"diveDn"],[1.05,"diveDn"],[1.45,"low"],[1.75,"ready"]],{hit:.42,with:"LR"}),
  set:mkClip([[0,"ready"],[.22,"setReady"],[.38,"setReady"],[.5,"setPush"],[.68,"setPush"],[1.0,"stand"]],{hit:.44,with:"LR"}),
  jumpset:mkClip([[0,"ready"],[.18,"blockLoad"],[.3,"setAir"],[.5,"setAir"],[.6,"setAirPush"],[.84,"land"],[1.15,"ready"]],{jump:[.28,.82,.36],hit:.54,with:"LR"}),
  serve:mkClip([[0,"stand"],[.35,"tossHold"],[.75,"tossUp"],[1.05,"tossUp"],[1.22,"floatHit"],[1.36,"floatEnd"],[1.6,"floatEnd"],[2.0,"ready"]],{hit:1.22,with:"R"}),
  jumpserve:mkClip([[0,"stand"],[.3,"jtoss"],[.5,"ap1"],[.8,"runP"],[.98,"ap2"],[1.18,"plant"],[1.28,"drive"],[1.36,"takeoff"],[1.6,"cock"],[1.7,"accel"],[1.76,"contact"],[1.9,"follow"],[2.2,"land"],[2.4,"land"],[2.8,"ready"]],{jump:[1.36,2.16,.8],hit:1.76,with:"R"}),
  cheer:mkClip([[0,"stand"],[.18,"cheerB"],[.36,"cheer"],[.7,"cheerB"],[.88,"cheer"],[1.3,"fist"],[1.7,"stand"]],{jump:[.24,.62,.18]}),
  fist:mkClip([[0,"stand"],[.22,"fist"],[.4,"fistB"],[.6,"fist"],[.8,"fistB"],[1.2,"fist"],[1.6,"stand"]]),
  clap:mkClip([[0,"stand"],[.25,"clapB"],[.36,"clap"],[.5,"clapB"],[.62,"clap"],[.76,"clapB"],[.88,"clap"],[1.3,"stand"]]),
  sad:mkClip([[0,"stand"],[.5,"sad"],[1.8,"sad"],[2.4,"stand"]])
};
for(const k in CLIPS)CLIPS[k].name=k;

/* ---------- Canvas dokuları ---------- */
function canvasTex(w,h,draw,srgb=true){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function floorTexture(theme){
  const PPM=36,W=28,L=40,sand=theme.kind==="plaj";
  return canvasTex(W*PPM,L*PPM,(x,w,h)=>{
    const X=m=>(m+W/2)*PPM,Z=m=>(m+L/2)*PPM;
    x.fillStyle=theme.free;x.fillRect(0,0,w,h);
    if(sand){ // kum: rüzgâr dalgaları, ayak izleri, ip çizgiler
      for(let i=0;i<9000;i++){x.fillStyle=Math.random()<.5?"rgba(120,82,30,.10)":"rgba(255,246,214,.16)";x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}
      x.lineWidth=2;for(let i=0;i<170;i++){const a=Math.random()*w,b=Math.random()*h,l=30+Math.random()*90;x.strokeStyle=i%2?"rgba(140,100,45,.10)":"rgba(255,248,222,.18)";x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+l/2,b+6+Math.random()*8,a+l,b);x.stroke()}
      for(let i=0;i<240;i++){x.save();x.translate(X(Math.random()*11-5.5),Z(Math.random()*21-10.5));x.rotate(Math.random()*7);x.fillStyle="rgba(120,82,34,.16)";x.beginPath();x.ellipse(0,0,3,6.5,0,0,7);x.fill();x.fillStyle="rgba(255,248,225,.16)";x.beginPath();x.ellipse(2,1,2,6,0,0,7);x.fill();x.restore()}
      x.strokeStyle="rgba(90,60,20,.25)";x.lineWidth=.09*PPM;x.strokeRect(X(-4.5)+2,Z(-9)+2,9*PPM,18*PPM);
      x.strokeStyle="#1f5fd0";x.lineWidth=.07*PPM;x.strokeRect(X(-4.5),Z(-9),9*PPM,18*PPM);return}
    // spor zemini: geniş rulolar, hafif doku
    for(let i=-9;i<9;i++){x.fillStyle=i%2?"rgba(255,255,255,.018)":"rgba(0,0,0,.022)";x.fillRect(X(i*1.6),0,1.6*PPM,h)}
    x.fillStyle=theme.court;x.fillRect(X(-4.5),Z(-9),9*PPM,18*PPM);
    if(theme.wood){ // ahşap parke: saha boyunca tahtalar (yalnız doku; çizgiler aynı)
      for(let i=0;i<w/PPM*5;i++){const px=i*PPM/5;x.fillStyle=i%2?"rgba(60,30,10,.07)":"rgba(255,235,200,.06)";x.fillRect(px,0,PPM/5-1,h);
        for(let j=0;j<6;j++){x.fillStyle="rgba(50,25,8,.18)";x.fillRect(px,((i*37+j*173)%Math.round(h/PPM))*PPM,PPM/5-1,1.5)}}}
    for(let i=0;i<6;i++){x.fillStyle=i%2?"rgba(255,255,255,.03)":"rgba(0,0,0,.028)";x.fillRect(X(-4.5+i*1.5),Z(-9),1.5*PPM,18*PPM)}
    x.fillStyle="rgba(0,0,0,.05)";x.fillRect(X(-4.5),Z(-3),9*PPM,6*PPM);
    for(let i=0;i<5000;i++){x.fillStyle=Math.random()<.5?"rgba(0,0,0,.035)":"rgba(255,255,255,.04)";x.fillRect(Math.random()*w,Math.random()*h,2,2)}
    // tavan lambalarının cilalı zemindeki yansıması
    x.globalCompositeOperation="screen";
    for(let i=-1;i<=1;i++)for(let j=-3;j<=4;j++){x.save();x.translate(X(i*5.2),Z(j*4.6-2));x.scale(1,2.3);const g=x.createRadialGradient(0,0,2,0,0,1.25*PPM);g.addColorStop(0,"rgba(255,250,235,.20)");g.addColorStop(.45,"rgba(255,250,235,.07)");g.addColorStop(1,"rgba(255,250,235,0)");x.fillStyle=g;x.fillRect(-60,-60,120,120);x.restore()}
    x.globalCompositeOperation="source-over";
    x.strokeStyle="#fbf8f0";x.lineWidth=.06*PPM;x.strokeRect(X(-4.5)+1,Z(-9)+1,9*PPM-2,18*PPM-2);
    x.beginPath();for(const z of [0,-3,3]){x.moveTo(X(-4.5),Z(z));x.lineTo(X(4.5),Z(z))}x.stroke();
    x.setLineDash([.15*PPM,.2*PPM]);x.beginPath();for(const z of [-3,3]){x.moveTo(X(-5.75),Z(z));x.lineTo(X(-4.5),Z(z));x.moveTo(X(4.5),Z(z));x.lineTo(X(5.75),Z(z))}x.stroke();x.setLineDash([]);
    // serbest bölge yazıları
    const yaz=(t,px,pz,rot,sz)=>{x.save();x.fillStyle="rgba(255,255,255,.17)";x.font=`800 ${sz*PPM}px "Barlow Condensed",sans-serif`;x.textAlign="center";x.translate(X(px),Z(pz));x.rotate(rot);x.fillText(t,0,0);x.restore()};
    yaz(theme.text||"Voleybol Yıldızı",-5.75,-5.6,-Math.PI/2,.9);yaz(theme.text2||"Süper Salon",5.75,5.6,Math.PI/2,.9);yaz(theme.text||"Voleybol Yıldızı",0,-10.4,0,1);
  });
}
function netTexture(){
  return canvasTex(512,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle="rgba(20,20,20,.85)";x.lineWidth=1.3;
    for(let i=0;i<=w;i+=5.4){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}for(let j=0;j<=h;j+=5.4){x.beginPath();x.moveTo(0,j);x.lineTo(w,j);x.stroke()}
    x.fillStyle="#f3f3f3";x.fillRect(0,0,w,4.5);x.fillStyle="#e9e9e9";x.fillRect(0,h-3,w,3)});
}
/* 18 panelli top: küpün 6 yüzü × 3 şerit; şerit kenarları içe çökük (dikiş) */
function ballGeometry(r=.13,hi=true,sk=null){
  const B=sk||(typeof BALLS!=="undefined"?BALLS[0]:{c:"#f7f4ec",a:"#ff5b1f",b:"#1397a8"}),W=C3(B.c),O=C3(B.a),T=C3(B.b),ac=hi?[0,.09,.36,.64,.91,1]:[0,1],al=hi?[0,.035,.17,.34,.5,.66,.83,.965,1]:[0,.33,.67,1],P=[],K=[],I=[];
  for(let f=0;f<6;f++){const a=f%3,s=f<3?1:-1,u=(a+1)%3,v=(a+2)%3;
    for(let k=0;k<3;k++){const c=k===1?W:(k===0)===(f%2===0)?O:T,b=P.length/3;
      ac.forEach((p,i)=>al.forEach((q,j)=>{const e=i===0||i===ac.length-1||j===0||j===al.length-1,d=[0,0,0];d[a]=s;d[v]=Math.tan(((k+p)/3*2-1)*Math.PI/4);d[u]=Math.tan((q*2-1)*Math.PI/4);
        const m=r*(e&&hi?.968:1)/Math.hypot(...d);P.push(d[0]*m,d[1]*m,d[2]*m);const g=e?hi?.42:.7:1;K.push(c.r*g,c.g*g,c.b*g)}));
      const n=al.length;for(let i=0;i<ac.length-1;i++)for(let j=0;j<n-1;j++){const q=b+i*n+j;s>0?I.push(q,q+1,q+n,q+1,q+n+1,q+n):I.push(q,q+n,q+1,q+1,q+n,q+n+1)}}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("color",new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g;
}
function blobTexture(){return canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,"rgba(0,0,0,.55)");g.addColorStop(.6,"rgba(0,0,0,.25)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64)},false)}
function glowTexture(c="255,240,200"){return canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,`rgba(${c},1)`);g.addColorStop(.25,`rgba(${c},.5)`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,64,64)})}
/* ---------- Blender'da üretilen salon (salon3d.js) ---------- */
const HAS_HALL=()=>typeof HALL3D!=="undefined";
const HPART={};
function hallPart(k){
  return HPART[k]||(HPART[k]=unpack3D(HALL3D.m[k],false));
}
/* Sabit parçaları tek ağda toplar (tek çizim çağrısı). Her buildHall'da yeni geometri üretir; diziler önbellekte kalır. */
class Static3D{
  constructor(){this.p=[];this.n=[];this.c=[];this.ix=[]}
  part(k,x=0,y=0,z=0,ry=0,acc="#ff5b1f",sc=1){
    if(!HAS_HALL())return this;
    const e=hallPart(k),b=this.p.length/3,c=Math.cos(ry),s=Math.sin(ry),pal=[acc,"#bcc6cf","#27303b","#eef1f3","#b98352","#14171b","#1397a8","#3f9a48","#1d3a6b"].map(C3);
    for(let i=0;i<e.n;i++){const j=i*3,px=e.p[j]/e.s*sc,py=e.p[j+1]/e.s*sc,pz=e.p[j+2]/e.s*sc,nx=e.nm[j],nz=e.nm[j+2],q=pal[e.rg[i]],a=.4+.6*e.ao[i]/255;
      this.p.push(x+px*c+pz*s,y+py,z-px*s+pz*c);this.n.push(nx*c+nz*s,e.nm[j+1],-nx*s+nz*c);this.c.push(q.r*a,q.g*a,q.b*a)}
    for(const i of e.ix)this.ix.push(b+i);return this;
  }
  geo(g,x,y,z,col){
    const b=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,K=g.attributes.color,q=col?C3(col):null;
    for(let i=0;i<P.count;i++){this.p.push(P.getX(i)+x,P.getY(i)+y,P.getZ(i)+z);this.n.push(N.getX(i),N.getY(i),N.getZ(i));q?this.c.push(q.r,q.g,q.b):this.c.push(K.getX(i),K.getY(i),K.getZ(i))}
    for(const i of g.index.array)this.ix.push(b+i);g.dispose();return this;
  }
  box(w,h,d,x,y,z,col){return this.geo(new THREE.BoxGeometry(w,h,d),x,y,z,col)}
  mesh(){
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(this.n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(this.c,3));
    g.setIndex(this.ix);g.normalizeNormals();return new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));
  }
}
/* Seyirciler: Blender'da çizilen 12 kişi × 2 kare. Üst yarı coşkulu, alt yarı sakin; sevinçte doku kaydırılır. */
const CROWD={img:null,cell:null};
if(HAS_HALL()&&typeof Image!=="undefined"){CROWD.img=new Image();CROWD.img.src="data:image/webp;base64,"+HALL3D.crowd.d}
function crowdTexture(cols,share=.62){
  const PM=128,SW=2048,RH=172,N=32,cv=document.createElement("canvas");cv.width=SW;cv.height=RH*2;
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const fill=()=>{const K=HALL3D.crowd,x=cv.getContext("2d");
    if(!CROWD.cell){const c=document.createElement("canvas");c.width=K.w*K.n;c.height=K.h*2;const q=c.getContext("2d",{willReadFrequently:true});q.drawImage(CROWD.img,0,0);CROWD.cell=Array.from({length:K.n},(_,i)=>q.getImageData(i*K.w,0,K.w,K.h*2))}
    const tc=document.createElement("canvas");tc.width=K.w;tc.height=K.h*2;const tx=tc.getContext("2d");x.clearRect(0,0,SW,RH*2);
    for(let i=0;i<N;i++){if(Math.random()<.08)continue;
      const src=CROWD.cell[ri(0,K.n-1)],d=new ImageData(new Uint8ClampedArray(src.data),K.w,K.h*2),a=d.data,hx=Math.random()<share?pick(cols):pick(["#e8e8e8","#2b3038","#5a6b7a","#b94a4a","#3f6fb5","#d9ab3a","#6d8f5a"]);
      const n=parseInt(hx.slice(1),16),cr=n>>16,cg=n>>8&255,cb=n&255;
      for(let p=0;p<a.length;p+=4){const g=a[p+1];if(a[p+3]&&g>a[p]*1.18&&g>a[p+2]*1.18){const v=Math.min(1.12,g/212);a[p]=cr*v;a[p+1]=cg*v;a[p+2]=cb*v}}
      tx.putImageData(d,0,0);const w=.6*PM,cx=(i+.5)*SW/N+rnd(-4,4),dy=rnd(0,9),m=Math.random()<.5;
      for(const row of [0,1]){x.save();x.beginPath();x.rect(0,row*RH,SW,RH);x.clip();x.translate(cx,row*RH+dy);if(m)x.scale(-1,1);x.drawImage(tc,0,row*K.h,K.w,K.h,-w/2,0,w,RH);x.restore()}}
    t.needsUpdate=true};
  const im=CROWD.img;if(im){if(im.complete&&im.naturalWidth)fill();else im.addEventListener("load",fill,{once:true})}
  return t;
}
/* koltuk sırası (boş yerlerde görünür) */
function seatTexture(col){return canvasTex(64,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle=col;x.beginPath();x.roundRect(5,2,54,62,9);x.fill();x.fillStyle="rgba(255,255,255,.16)";x.beginPath();x.roundRect(9,5,46,20,7);x.fill();x.fillStyle="rgba(0,0,0,.28)";x.fillRect(5,44,54,20)})}
/* salon duvarı: paneller, asılı flamalar, üstte karanlık çatı */
function wallTexture(th){
  return canvasTex(1024,512,(x,w,h)=>{const Y=m=>h-(m+3)/30*h,base=C3(th.wall),mix=(k,c="#ffffff")=>"#"+base.clone().lerp(C3(c),k).getHexString();
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,mix(.35,"#000000"));g.addColorStop(.45,mix(.05,"#5b7bb0"));g.addColorStop(.72,mix(.13,"#5b7bb0"));g.addColorStop(1,mix(.02));x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){x.fillStyle=i%2?"rgba(255,255,255,.018)":"rgba(0,0,0,.07)";x.fillRect(i*64,0,64,h);x.fillStyle="rgba(0,0,0,.25)";x.fillRect(i*64,0,2,h)}
    x.fillStyle="rgba(0,0,0,.3)";x.fillRect(0,Y(13.6),w,3);
    const cols=[th.accent,"#eef1f3","#1d4f91",th.accent,"#eef1f3","#b3202c","#1d4f91",th.accent];
    for(let i=0;i<8;i++){const a=i*128+44,t=Y(13.2),b=Y(9.7);x.fillStyle=cols[i];x.beginPath();x.moveTo(a,t);x.lineTo(a+40,t);x.lineTo(a+40,b-9);x.lineTo(a+20,b);x.lineTo(a,b-9);x.fill();
      x.fillStyle="rgba(0,0,0,.18)";x.fillRect(a+30,t,10,b-t-9);x.strokeStyle=cols[i]==="#eef1f3"?"#1d3a6b":"#ffffff";x.lineWidth=2.4;x.fillStyle=cols[i]==="#eef1f3"?"#1d3a6b":"#ffffff";x.font='800 21px "Barlow Condensed",sans-serif';x.textAlign="center";x.fillText("VY",a+20,t+32)}
  });
}
/* plaj ufku: gökyüzü, bulut, deniz */
function skyTexture(){
  return canvasTex(2048,512,(x,w,h)=>{const H=h*.80,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#2f8fd6");g.addColorStop(.7,"#8fd0f0");g.addColorStop(1,"#dff2f7");x.fillStyle=g;x.fillRect(0,0,w,H);
    for(let i=0;i<16;i++){const cx=Math.random()*w,cy=H*(.42+Math.random()*.42),s=22+Math.random()*34;x.fillStyle="rgba(255,255,255,.34)";for(let k=0;k<7;k++)for(const o of [-w,0,w]){x.beginPath();x.ellipse(cx+o+(k-3)*s*.7,cy-Math.sin(k/6*Math.PI)*s*.35,s*.8,s*.3,0,0,7);x.fill()}}
    x.fillStyle="#7fa8b8";for(let i=0;i<=w;i+=4){const y=Math.max(0,Math.sin(i/w*Math.PI*6)*9+Math.sin(i/w*Math.PI*14)*5);x.fillRect(i,H-y,4,y)}
    const d=x.createLinearGradient(0,H,0,h);d.addColorStop(0,"#1b7fae");d.addColorStop(.3,"#2fa9c0");d.addColorStop(.6,"#7fd6d2");d.addColorStop(1,"#cfeee6");x.fillStyle=d;x.fillRect(0,H,w,h-H);
    for(let i=0;i<240;i++){x.fillStyle="rgba(255,255,255,.35)";x.fillRect(Math.random()*w,H+3+Math.random()*(h-H-26),10+Math.random()*36,1.3)}});
}
function adTexture(names,theme){
  return canvasTex(2048,64,(x,w,h)=>{x.fillStyle="#07090b";x.fillRect(0,0,w,h);let px=0,i=0;
    // yalnız tam sığan isimler; artan boşluk aralarda paylaşılır (döngü yerinde isim kesilmez)
    x.font='800 42px "Barlow Condensed",sans-serif';const L=[];let sum=0;for(let k=0;k<60;k++){const n=names[k%names.length],tw=x.measureText(n).width+60;if(sum+tw>w)break;L.push([n,tw]);sum+=tw}
    const ex=(w-sum)/L.length;for(const [n,t0] of L){const c=i++%2?"#f2efe6":theme.accent,on=i%3===0,tw=t0+ex;
      x.fillStyle=on?theme.accent:"#101418";x.fillRect(px,0,tw+1,h);x.fillStyle=on?"#08100f":c;x.fillText(n,px+tw/2-(t0-60)/2,46);px+=tw}
    for(let y=0;y<h;y+=3){x.fillStyle="rgba(0,0,0,.18)";x.fillRect(0,y,w,1)}});
}

/* ---------- Salon temaları (büyük maçlarda daha gösterişli) ---------- */
const HALL_THEMES={
  normal:{court:"#e0612b",free:"#1f6c80",wall:"#0d1730",accent:"#ff5b1f",fill:.78,beams:false,text:"Voleybol Yıldızı",text2:"Süper Salon"},
  final:{court:"#e8582a",free:"#14456e",wall:"#0a0d1c",accent:"#ffc233",fill:1,beams:true,text:"Kupa Finali",text2:"Voleybol Yıldızı"},
  milli:{court:"#e85b2b",free:"#b3121c",wall:"#120708",accent:"#ffffff",fill:1,beams:true,text:"Türkiye",text2:"Ay-Yıldız Arena"},
  plaj:{kind:"plaj",court:"#e9cf96",free:"#e9cf96",wall:"#2f8fd6",accent:"#ff5b1f",fill:.4,beams:false,text:"",text2:""}
};

/* ---------- Kurulum ---------- */
function a3init(){
  if(A3.ready||A3.failed)return A3.ready;
  try{
    const cv=document.createElement("canvas");cv.id="gl3d";cv.className="gl3d";
    const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance",alpha:false,preserveDrawingBuffer:false});
    R.setClearColor(0x0b1416,1);R.autoClear=false;
    A3.pr=Math.min(window.devicePixelRatio||1,LS.get("vs_3d_pr")?+LS.get("vs_3d_pr"):2);R.setPixelRatio(A3.pr);
    A3.R=R;A3.cv=cv;
    A3.scene=new THREE.Scene();A3.scene.fog=new THREE.Fog(0x0d1730,34,80);
    A3.cam=new THREE.PerspectiveCamera(55,1,.05,200);A3.cam.position.set(0,10,22);
    const hemi=new THREE.HemisphereLight(0xe9f1ff,0x3b2a22,1.25),dir=new THREE.DirectionalLight(0xffffff,1.6);dir.position.set(3,14,6);
    A3.scene.add(hemi,dir);A3.hemi=hemi;A3.dir=dir;
    buildHall("normal");buildBall();buildShadows();
    A3.ray=new THREE.Raycaster();A3.floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    A3.camCtl={shake:0,shakeT:0,fovKick:0,bob:0,base:new THREE.Vector3(),look:new THREE.Vector3(),fov:55,tw:null};
    A3.ready=true;
    cv.addEventListener("webglcontextlost",e=>{e.preventDefault();A3.lost=true;console.warn("3D bağlam kaybedildi")});
    cv.addEventListener("webglcontextrestored",()=>{A3.lost=false});
    return true;
  }catch(e){console.warn("3D başlatılamadı, 2D'ye dönülüyor",e);A3.failed=true;return false}
}
function buildHall(themeKey,fullKey){
  const old=A3.hall;if(old){A3.scene.remove(old);old.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}})}
  const th=Object.assign({},HALL_THEMES[themeKey]||HALL_THEMES.normal,themeKey!=="plaj"&&A3.atmos||{});A3.theme=th;A3.themeKey=fullKey||themeKey;
  if(th.wallTint)th.wall="#"+new THREE.Color(th.wall).lerp(new THREE.Color(th.wallTint),.03).getHexString();
  const H=new THREE.Group();A3.hall=H;A3.scene.add(H);
  A3.scene.fog.color.set(th.wall);A3.R.setClearColor(th.wall,1);
  if(A3.hemi){const L=th.light||1;A3.hemi.intensity=1.25*L;A3.dir.intensity=1.6*L} // salonun ışık düzeyi (FAZ 13)
  (A3.extras||[]).forEach(p=>{A3.scene.remove(p.group);p.dispose()});A3.extras=[];A3.fans=null;
  const beach=themeKey==="plaj",G=new Static3D();
  // zemin
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(28,40),new THREE.MeshLambertMaterial({map:floorTexture(th)}));fl.rotation.x=-Math.PI/2;H.add(fl);
  if(beach){
    const sand=new THREE.Mesh(new THREE.CircleGeometry(28,48),new THREE.MeshLambertMaterial({color:th.free,fog:false}));sand.rotation.x=-Math.PI/2;sand.position.y=-.02;H.add(sand);
    const sky=new THREE.Mesh(new THREE.CylinderGeometry(46,46,34,40,1,true),new THREE.MeshBasicMaterial({map:skyTexture(),side:THREE.BackSide,fog:false}));sky.position.y=10.2;H.add(sky);
    [[-7.4,-6.5,0],[7.6,-9,1.1],[-8.2,3.4,.5],[8.4,2.6,.2],[-10.5,-13,.8],[11,-15,0]].forEach(([x,z,a],i)=>{G.part("semsiye",x,0,z,a,th.accent);G.part("sezlong",x+.95,0,z+.3,a*.5+(x>0?-1.2:1.2),th.accent);if(i%2)G.part("sezlong",x-1,0,z+.2,a*.5+(x>0?-1.2:1.2),th.accent)});
    [[-10,-17,.4],[9.5,-19,2.2],[-14,-8,1.4],[14.5,-6,3.6],[2.5,-22,5]].forEach(([x,z,a],i)=>G.part("palmiye",x,-.05,z,a,th.accent,1+.12*(i%3)));
    G.part("kasa",-5.9,0,-4.6,.5).part("kasa",5.9,0,4.8,-.4);if(HAS_HALL())H.add(G.mesh());
    buildNet(H);return}
  // tribünler: basamaklar, merdiven boşlukları, koltuklar ve seyirciler (hepsi birleştirilmiş ağlar)
  // iki ayrı taraftar grubu: ev sahibi (salonun çoğu) ve deplasman (sağ arka köşe). Sayıyı alanın taraftarı ayağa kalkar.
  const FC=th.fans||{home:[th.accent,"#e30a17","#1f6fbf","#ffd23f"],away:["#1f6fbf","#ffffff"]};
  const mkFans=(cols,share)=>{const tex=crowdTexture(cols,share);tex.wrapS=THREE.RepeatWrapping;return{tex,mat:new THREE.MeshBasicMaterial({color:0x99a0ad,map:tex,transparent:true,alphaTest:.3,side:THREE.DoubleSide}),cheer:0,lift:0}};
  const fH=mkFans(FC.home,.72),fA=mkFans(FC.away,.86);A3.fans={home:fH,away:fA,usHome:th.usHome!==false};
  const stex=seatTexture(th.seat||"#24508c");stex.wrapS=THREE.RepeatWrapping;
  const seatM=new THREE.MeshBasicMaterial({color:0x8d95a3,map:stex,transparent:true,alphaTest:.5,side:THREE.DoubleSide});
  const rows=()=>({P:[],U:[],I:[]}),rA=rows(),rB=rows(),vA=rows(),vB=rows(),rS=rows();
  const addRow=(R,cx,cz,len,y,rotY,u0,hh,ur,v1)=>{
    const b=R.P.length/3,dx=Math.cos(rotY)*len/2,dz=-Math.sin(rotY)*len/2;
    R.P.push(cx-dx,y,cz-dz,cx+dx,y,cz+dz,cx+dx,y+hh,cz+dz,cx-dx,y+hh,cz-dz);R.U.push(u0,0,u0+ur,0,u0+ur,v1,u0,v1);R.I.push(b,b+1,b+2,b,b+2,b+3);
  };
  const tiers=13,SX=[[-10.1,9],[0,9],[10.1,9]],SZ=[[-5.6,9.6],[5.6,9.6]];
  for(let r=0;r<tiers;r++){
    const y=.35+r*.5,d=8.2+r*.82,full=r<tiers*th.fill+1,R=r%2?rB:rA,V=r%2?vB:vA,sh=r%2?"#1c2738":"#18222f";
    const seg=(cx,cz,len,rot,away)=>{const s=Math.sin(rot),c=Math.cos(rot),back=.17; // koltuklar seyircinin biraz arkasında
      addRow(rS,cx+(cx&&s?Math.sign(cx)*back:0),cz-(c?back:0),len,y+.12,rot,0,.62,len*2,1);if(full)addRow(away?V:R,cx,cz,len,y+.28,rot,ri(0,31)/32,1.35,len/16,.5)};
    for(const s of [-1,1]){G.box(.82,.5,30.4,s*(d+.41),y-.25,0,sh);
      for(const z of [-5.05,5.05])G.box(.41,.25,.95,s*(d+.2),y+.125-.25,z,"#3a4759").box(.05,.02,.95,s*(d+.03),y+.005,z,"#e8b93a");
      for(const [z,l] of SX)seg(s*(d+.32),z,l,s>0?Math.PI/2:-Math.PI/2,s>0&&z<-9)}
    const zb=-(12.2+r*.82);G.box(23,.5,.82,0,y-.25,zb-.41,sh).box(.95,.02,.05,0,y+.005,zb-.03,"#e8b93a").box(.95,.25,.41,0,y-.125,zb-.2,"#3a4759");
    for(const [x,l] of SZ)seg(x,zb-.32,l,0,x>0);
  }
  for(const s of [-1,1])G.box(.05,.05,30,s*8.12,1.0,0,"#93a1b3");G.box(22,.05,.05,0,1.0,-12.62,"#93a1b3");
  const mkRows=(R,m)=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(R.P,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(R.U,2));g.setIndex(R.I);
    const n=new Float32Array(R.P.length);for(let i=0;i<n.length;i+=3){n[i+1]=.8;n[i+2]=.6}g.setAttribute("normal",new THREE.BufferAttribute(n,3));return new THREE.Mesh(g,m)};
  H.add(mkRows(rS,seatM));fH.A=mkRows(rA,fH.mat);fH.B=mkRows(rB,fH.mat);fA.A=mkRows(vA,fA.mat);fA.B=mkRows(vB,fA.mat);H.add(fH.A,fH.B,fA.A,fA.B);
  // duvarlar
  const wtex=wallTexture(th),wallM=new THREE.MeshBasicMaterial({map:wtex});
  [[0,-24,0],[0,30,Math.PI],[-20,0,Math.PI/2],[20,0,-Math.PI/2]].forEach(([x,z,ry])=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(60,30),wallM);w.position.set(x,12,z);w.rotation.y=ry;H.add(w)});
  // tavan ışıkları (tek InstancedMesh) ve parıltılar
  const lamp=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.08,.5),new THREE.MeshBasicMaterial({color:0xfff6e0}),24),mtx=new THREE.Matrix4();let li=0;
  for(let i=-1;i<=1;i++)for(let j=-3;j<=4;j++){mtx.setPosition(i*6,15,j*5-2);lamp.setMatrixAt(li++,mtx)}H.add(lamp);
  const gm=new THREE.SpriteMaterial({map:glowTexture(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.5,fog:false});
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const sp=new THREE.Sprite(gm);sp.position.set(i*6,14.8,j*9-3);sp.scale.set(5,5,1);H.add(sp)}
  // çatı makasları ve ortaya asılı skor küpü
  for(let j=0;j<5;j++)for(const x of [-8.5,8.5])G.part("makas",x,15.2,j*7-18,0);
  const bt=document.createElement("canvas");bt.width=256;bt.height=128;A3.boardCv=bt;A3.boardTex=new THREE.CanvasTexture(bt);A3.boardTex.colorSpace=THREE.SRGBColorSpace;
  const cube=new THREE.Mesh(new THREE.BoxGeometry(4.2,2.2,4.2),[1,2,3,4,5,6].map((k,i)=>i===2||i===3?new THREE.MeshLambertMaterial({color:0x111418}):new THREE.MeshBasicMaterial({map:A3.boardTex})));
  cube.position.set(0,12.2,0);H.add(cube);
  if(!HAS_HALL())for(const s of [-1,1])G.box(4.5,.12,4.5,0,12.2+s*1.16,0,"#2a3442");
  setBoard("Voleybol","Yıldızı");
  if(th.beams||th.fill>=.9){A3.beams=[];const bm=new THREE.MeshBasicMaterial({color:th.accent,transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
    for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(2.2,15,14,1,true),bm);c.position.set((i%3-1)*7,7.5,i<3?-6:5);H.add(c);A3.beams.push(c)}}else A3.beams=null;
  // LED reklam panoları
  let names=SP_CATS.flatMap(c=>c.b.slice(0,2)).concat(MATCH_BALLS.slice(0,3));if(th.adShift){const n=th.adShift%names.length;names=names.slice(n).concat(names.slice(0,n))} // her salonda farklı pano sırası
  const at=adTexture(names,th);at.wrapS=THREE.RepeatWrapping;A3.adTex=at;
  const adM=new THREE.MeshBasicMaterial({map:at});
  const board=(w,h,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),adM),u=m.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*w/24);m.position.set(x,y,z);m.rotation.y=ry;H.add(m)};
  board(16,.9,0,.45,-12.4,0);board(16,.9,0,.45,13.2,Math.PI);board(24,.9,-7.4,.45,0,Math.PI/2);board(24,.9,7.4,.45,0,-Math.PI/2);
  board(34,.8,0,8.1,-23.4,0);board(44,.8,-19.4,8.1,0,Math.PI/2);board(44,.8,19.4,8.1,0,-Math.PI/2);
  // saha kenarı ekipmanı
  const ac=th.accent;G.part("hakem",-5.74,0,0,0,ac).part("masa",6.55,0,0,0,ac).part("sandalye",7.02,0,-.7,0,ac).part("sandalye",7.02,0,.5,0,ac);
  for(const s of [-1,1]){for(let i=0;i<6;i++)G.part("sandalye",6.7,0,s*(4.5+i*.6),0,ac);G.part("kasa",6.65,0,s*3.6,Math.PI/2,ac).part("canta",6.25,0,s*8.3,s>0?.3:2.8,ac)}
  G.part("kup",0,12.2,0,0,ac);
  const ut=canvasTex(256,256,x=>{x.fillStyle="#0c1422";x.fillRect(0,0,256,256);x.lineWidth=13;x.strokeStyle="#fff3d6";x.shadowColor="#ffe9b8";x.shadowBlur=16;x.strokeRect(20,20,216,216);x.shadowBlur=0;x.fillStyle=ac;x.beginPath();x.roundRect(62,62,132,132,20);x.fill();x.fillStyle="#ffffff";x.font='800 84px "Barlow Condensed",sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText("VY",128,134)});
  const um=new THREE.Mesh(new THREE.PlaneGeometry(4.1,4.1),new THREE.MeshBasicMaterial({map:ut}));um.rotation.x=Math.PI/2;um.position.y=12.2-1.13;H.add(um); // küpün altı: ışıklı pano
  [[-6.5,-11.4],[6.5,-11.5],[6.4,11.7]].forEach(([x,z])=>G.part("kamera",x,0,z,Math.atan2(-x,-z),ac));
  G.part("araba",-6.5,0,-9.2,.2,ac);if(HAS_HALL())for(let i=0;i<9;i++)G.geo(ballGeometry(.106,false),-6.5+(i%3-1)*.22,.625+(i>5?.17:0),-9.2+(i>5?(i-7)*.24:(Math.floor(i/3)-.5)*.3));
  H.add(G.mesh());
  if(HAS_MODEL())buildOfficials(th);
  buildNet(H);
}
/* baş hakem ve rakip antrenör: topu gözleriyle izler */
function buildOfficials(th){
  const add=(x,y,z,tx,tz,o)=>{const p=new Player3D(Object.assign({jersey:"#f2f4f6",trim:"#1d2b45",pants:"#1b2433",skin:pick(SKIN_T),hair:pick(HAIR_C.slice(0,4)),hs:0,shoe:"#15181d",num:"",fem:false,lod:true,plain:true},o));
    p.group.position.set(x,y,z);p.lookAt(tx,tz);p.eye={get x(){return A3.ball?A3.ball.position.x:0},get y(){return A3.ball?A3.ball.position.y-y:0},get z(){return A3.ball?A3.ball.position.z:0}};
    p.play("stand",{from:Math.random()*2});A3.scene.add(p.group);A3.extras.push(p)};
  add(-5.74,1.225,0,0,0,{fem:Math.random()<.4,hs:1});
  add(6.0,0,-6.4,0,-3,{jersey:"#39424f",trim:"#eef1f3",fem:Math.random()<.4,hs:0});
}
function buildNet(H){
  const g=new THREE.Group();A3.net=g;H.add(g);
  const nm=new THREE.MeshBasicMaterial({map:netTexture(),transparent:true,side:THREE.DoubleSide,depthWrite:false});A3.netMat=nm;
  const net=new THREE.Mesh(new THREE.PlaneGeometry(9.6,1),nm);net.position.y=-.5;g.add(net);
  const N=new Static3D();for(const s of [-1,1]){N.part("direk",s*5,0,0,s>0?0:Math.PI,A3.theme.accent);for(const y of [-.03,-.97])N.box(.3,.018,.018,s*4.9,y,0,"#dfe5ea")}
  if(HAS_HALL())g.add(N.mesh());
  const at=canvasTex(8,64,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?"#ffffff":"#e5202e";x.fillRect(0,i*8,8,8)}});
  const am=new THREE.MeshLambertMaterial({map:at});
  for(const s of [-1,1]){const a=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,1.8,6),am);a.position.set(s*4.5,-.1,0);g.add(a);
    const band=new THREE.Mesh(new THREE.PlaneGeometry(.05,1),new THREE.MeshBasicMaterial({color:0xf3f3f3,side:THREE.DoubleSide}));band.position.set(s*4.5,-.5,0);g.add(band)}
  setNetHeight(S&&S.gender);
}
function setNetHeight(gender){A3.netH=NET_H[gender]||2.43;if(A3.net)A3.net.position.y=A3.netH}
function buildBall(){
  const b=new THREE.Mesh(ballGeometry(),new THREE.MeshLambertMaterial({vertexColors:true}));A3.ball=b;A3.scene.add(b);b.position.set(0,-5,0);
  // iz: küçük saydam küreler
  const tg=new THREE.SphereGeometry(.1,8,6),tm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.25,depthWrite:false});
  A3.trail=new THREE.InstancedMesh(tg,tm,10);A3.trail.count=0;A3.trail.frustumCulled=false;A3.scene.add(A3.trail);A3.trailPts=[];
}
function buildShadows(){
  const m=new THREE.MeshBasicMaterial({map:blobTexture(),transparent:true,depthWrite:false});
  const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);
  A3.blobs=new THREE.InstancedMesh(g,m,24);A3.blobs.count=0;A3.blobs.frustumCulled=false;A3.blobs.renderOrder=1;A3.scene.add(A3.blobs);
}
/* salondaki skor küpü */
function setBoard(l1,l2,acc){
  if(!A3.boardCv)return;const x=A3.boardCv.getContext("2d"),th=A3.theme||HALL_THEMES.normal;
  x.fillStyle="#05080a";x.fillRect(0,0,256,128);x.fillStyle=acc||th.accent;x.fillRect(0,0,256,10);x.fillRect(0,118,256,10);
  x.fillStyle="#f2efe6";x.textAlign="center";let f=46;x.font=`800 ${f}px "Barlow Condensed",sans-serif`;while(f>20&&x.measureText(String(l1)).width>244){f-=2;x.font=`800 ${f}px "Barlow Condensed",sans-serif`}x.fillText(String(l1),128,60);
  x.font='800 34px "Barlow Condensed",sans-serif';x.fillStyle=acc||th.accent;x.fillText(String(l2),128,104);A3.boardTex.needsUpdate=true;
}
function setTheme(key){if(!A3.ready)return;const full=key+(key!=="plaj"&&A3.atmos?"|"+A3.atmos.id:"");if(A3.themeKey!==full)buildHall(key,full)}
/* FAZ 9 – atmosfer: maçın büyüklüğüne göre tribün doluluğu, ev sahibi renkleri, ışık şovu */
function setAtmos(at){A3.atmos=at||null}
function lightShow(sec=4){if(reduceMotion())return;A3.show=Math.max(A3.show||0,sec)}

/* ---------- Oyuncu kadroları ---------- */
/* takım: {name, side:+1 (biz) | -1 (rakip), fem} → 6 oyuncu; me: kendi görünüşün */
/* iki takımın forması birbirine benzerse rakip ikinci renge geçer */
function colDist(a,b){const x=C3(a),y=C3(b);return Math.hypot(x.r-y.r,x.g-y.g,x.b-y.b)}
function kitOf(name,against){let c=teamColors(name);if(against&&colDist(c[0],against)<.45){c=[c[1],c[0]];if(colDist(c[0],against)<.45)c=["#f4f4f4",c[1]]}return c}
function makeTeam(name,side,fem,me,against){
  const [c1,c2]=kitOf(name,against),list=[];list.kit=[c1,c2];
  // FAZ 12: kadro (kadro.js) – isim "Ad S.", ten/saç kadrodan; kendi oyuncun kendi görünümünle
  const six=startingSix(name,fem),myNum=me?me.look.num:0;
  for(let i=0;i<6;i++){
    const isMe=me&&i===me.slot,r=six[i];
    const look=isMe?me.look:{skin:r.skin,hair:r.hair,hs:r.hs,shoe:(r.num*3)%7,num:r.num===myNum?(r.num%20)+21:r.num};
    const libero=isMe?me.libero:r.pos==="Libero",pname=isMe?adS(me.name||""):r.n; // FAZ 14: takımın liberosu her zaman farklı renkte
    const p=new Player3D({jersey:libero?c2:c1,trim:libero?c1:c2,skin:SKIN_T[look.skin],hair:HAIR_C[look.hair],hs:look.hs,shoe:SHOE_C[look.shoe],num:look.num,name:pname,fem,lod:!isMe&&(side<0||i>1)});
    p.side=side;p.isMe=!!isMe;p.pname=pname;p.eye=A3.ball.position;A3.scene.add(p.group);list.push(p);
  }
  /* FAZ 14: libero ön hatta geçince yerine giren ikinci orta oyuncu (kadrodan); başta kenarda bekler */
  const R=teamRoster(name,fem),sub=R.find(q=>q.pos==="Orta Oyuncu"&&!six.includes(q))||R.find(q=>!six.includes(q)&&q.pos!=="Libero");
  if(sub){const b=new Player3D({jersey:c1,trim:c2,skin:SKIN_T[sub.skin],hair:HAIR_C[sub.hair],hs:sub.hs,shoe:SHOE_C[(sub.num*3)%7],num:sub.num===myNum?(sub.num%20)+21:sub.num,name:sub.n,fem,lod:true});
    b.side=side;b.isMe=false;b.pname=sub.n;b.eye=A3.ball.position;A3.scene.add(b.group);list.bench=b;b.group.position.set(side*LIB_WAIT[0],0,side*LIB_WAIT[1]);b.group.rotation.y=side>0?-Math.PI/2:Math.PI/2}
  list.libOut=false;
  return list;
}
function clearTeams(){(A3.players||[]).forEach(p=>{A3.scene.remove(p.group);p.dispose()});A3.players=[];A3.blobs&&(A3.blobs.count=0)}
/* maç için iki takımı kur (aynı kadro tekrar istenirse yeniden üretmez) */
/* FAZ 13: seçili maç topunu sahnedeki topa uygula (yalnız renk geometrisi değişir; boyut ve fizik aynı) */
function applyBallSkin(){if(!A3.ball||typeof curBall!=="function")return;const b=curBall();if(A3.ballId===b.id)return;
  A3.ballId=b.id;const old=A3.ball.geometry;A3.ball.geometry=ballGeometry(undefined,true,b);old.dispose()}
function setupTeams(meName,opName,fem,meSlot,lib){
  applyBallSkin();
  const key=[meName,opName,fem,JSON.stringify(myLook()),meSlot,lib].join("|");
  if(A3.teamKey===key&&A3.players&&A3.players.length)return;
  clearTeams();A3.teamKey=key;
  A3.us=makeTeam(meName,1,fem,{slot:meSlot,look:myLook(),libero:lib,name:typeof S!=="undefined"&&S?S.name:""});A3.them=makeTeam(opName,-1,fem,null,A3.us.kit[0]);A3.opName=opName;
  A3.players=A3.us.concat(A3.them,[A3.us.bench,A3.them.bench].filter(Boolean));A3.me=A3.us[meSlot];
}
/* FAZ 14: oyuncu değişikliği – sahadaki slot'taki 3D oyuncuyu kadrodan gelen oyuncuyla değiştirir (konum aynı kalır) */
function a3sub(side,slot,r){
  if(!A3.ready||!A3.us||!r)return;const T=side>0?A3.us:A3.them,old=T[slot];if(!old||old.isMe)return;
  const fem=S.gender==="Kadın",[c1,c2]=T.kit||teamColors(side>0?myTeam().n:A3.opName||"x");
  const p=new Player3D({jersey:c1,trim:c2,skin:SKIN_T[r.skin],hair:HAIR_C[r.hair],hs:r.hs,shoe:SHOE_C[(r.num*3)%7],num:r.num,name:r.n,fem,lod:side<0||slot>2});
  p.side=side;p.isMe=false;p.pname=r.n;p.eye=A3.ball.position;p.group.position.copy(old.group.position);p.group.rotation.y=old.group.rotation.y;p.home=old.home;
  A3.scene.add(p.group);A3.scene.remove(old.group);old.dispose();T[slot]=p;A3.players=A3.players.map(q=>q===old?p:q);p.play("cheer");
}
/* FAZ 14 – LİBERO DEĞİŞİMİ
   Libero (slot 4) rotasyonla ön hatta (2, 3, 4 numara) geçemez: o anda kenardaki orta oyuncu girer, libero kenara çıkar;
   libero tekrar arka hatta düştüğünde geri döner. Dizideki yer (slot 4) değişmez, yalnız o yerdeki oyuncu değişir:
   böylece kritik anlar ve diziliş kodu aynı kalır. Döndürür: değişim olduysa {side, out, in}. */
const LIB_WAIT=[5.6,4.6]; // kenar: yan çizginin dışı, hücum çizgisi ile dip çizgi arası (değişiklik bölgesi)
function libFront(side){return[2,3,4].includes(rotPos(4,side>0?MROT.me:MROT.op))}
function liberoSync(){
  const ch=[];if(!A3.us||!A3.them)return ch;
  [[A3.us,1],[A3.them,-1]].forEach(([T,side])=>{
    const b=T.bench;if(!b)return;const want=libFront(side);if(want===T.libOut)return;
    const onCourt=T[4];T[4]=b;T.bench=onCourt;T.libOut=want;
    const[x,z]=formSpot(side,4,"rot",false);T[4].group.position.set(x,0,z);T[4].home=[x,z];
    onCourt.group.position.set(side*LIB_WAIT[0],0,side*LIB_WAIT[1]);onCourt.group.rotation.y=side>0?-Math.PI/2:Math.PI/2;onCourt.play("idle",{from:Math.random()});
    ch.push({side,out:onCourt.pname,in:T[4].pname,libIn:!want});
  });
  return ch;
}
/* temel diziliş (servis karşılama). slot: 0 pasör, 1 smaçör(sol), 2 orta, 3 karşı(sağ), 4 libero/arka, 5 arka */
const FORM={recv:[[1.8,1.2],[-3.2,5.6],[-.4,1.4],[3.2,5.4],[0,6.8],[-2.2,7.2]],att:[[1.4,.9],[-3.6,3.8],[-.4,3.4],[3.4,3.8],[0,7],[-2.6,6.6]],def:[[1.8,.6],[-3.2,.6],[0,.6],[3.2,6.6],[0,7],[-3,6.6]]};
/* FAZ 11 – ROTASYON (kadın ve erkek voleybolunda aynı kural):
   Servis karşılayan takım sayıyı alınca (side-out) saat yönünde bir pozisyon döner: 2→1, 1→6, 6→5, 5→4, 4→3, 3→2.
   Servis anında herkes rotasyon pozisyonunda durur, 1 numaradaki oyuncu servisi atar; servis vurulunca
   oyuncular kendi görev yerlerine (FORM) geçer. Böylece kritik anlar ve hücum rolleri (slot) değişmez. */
const ROT_START=[1,2,3,4,6,5]; // slot → setin başındaki pozisyon (pasör 1, smaçör 2, orta 3, karşı 4, libero 6, arka smaçör 5)
const ROT_XY={1:[3,6.4],2:[3,1.5],3:[0,1.5],4:[-3,1.5],5:[-3,6.4],6:[0,6.4]};
const MROT={me:0,op:0}; // maç motoru günceller (match.js)
function rotPos(i,r){return((ROT_START[i]-1-r)%6+6)%6+1}
function rotServer(T,r){return T[ROT_START.findIndex((_,i)=>rotPos(i,r)===1)]}
/* takımın (side) i. oyuncusunun dünya koordinatı; mode "rot" = servis öncesi rotasyon dizilişi */
function formSpot(side,i,mode,usServe){
  if(mode==="rot"){const p=rotPos(i,side>0?MROT.me:MROT.op),srv=p===1&&(side>0)===!!usServe,[x,z]=srv?[2.5,10.1]:ROT_XY[p];return[side*x,side*z]}
  const f=FORM[mode]||FORM.recv;return[side*f[i][0],side*f[i][1]];
}
function placeTeams(mode="recv",usServe){
  liberoSync();
  A3.us.forEach((p,i)=>{const[x,z]=formSpot(1,i,mode,usServe);p.group.position.set(x,0,z);p.group.rotation.y=0;p.home=[x,z];p.play("idle",{from:Math.random()})});
  A3.them.forEach((p,i)=>{const[x,z]=formSpot(-1,i,mode,usServe);p.group.position.set(x,0,z);p.group.rotation.y=Math.PI;p.home=[x,z];p.play("idle",{from:Math.random()})});
}

/* ---------- Top ---------- */
function ballAt(x,y,z,spin=0,dt=0){const b=A3.ball;b.position.set(x,y,z);if(spin){b.rotation.x-=spin*dt;b.rotation.z+=spin*.3*dt}}
function trailPush(on){
  const T=A3.trailPts;if(on){T.unshift(A3.ball.position.clone());if(T.length>10)T.pop()}else if(T.length)T.pop();
  const m=new THREE.Matrix4();A3.trail.count=T.length;T.forEach((p,i)=>{const s=1-i/11;m.makeScale(s,s,s).setPosition(p);A3.trail.setMatrixAt(i,m)});A3.trail.instanceMatrix.needsUpdate=true;
}

/* ---------- Kamera ---------- */
function camSet(pos,look,fov){const c=A3.cam,C=A3.camCtl;C.base.set(...pos);C.look.set(...look);if(fov)C.fov=fov;C.tw=null}
function camTween(pos,look,fov,dur=.8){const C=A3.camCtl;C.tw={p0:C.base.clone(),l0:C.look.clone(),f0:C.fov,p1:new THREE.Vector3(...pos),l1:new THREE.Vector3(...look),f1:fov||C.fov,t:0,dur};return new Promise(r=>C.tw.done=r)}
function camShake(a=.06,d=.25){if(reduceMotion())a*=.25;A3.camCtl.shake=a;A3.camCtl.shakeT=d;A3.camCtl.shakeD=d}
function camKick(f=8){A3.camCtl.fovKick=f}
function camUpdate(dt){
  const C=A3.camCtl,c=A3.cam;
  if(C.tw){const t=C.tw;t.t+=dt;const u=ease(Math.min(1,t.t/t.dur));C.base.lerpVectors(t.p0,t.p1,u);C.look.lerpVectors(t.l0,t.l1,u);C.fov=t.f0+(t.f1-t.f0)*u;if(t.t>=t.dur){const d=t.done;C.tw=null;d&&d()}}
  c.position.copy(C.base);
  if(C.bob){c.position.y+=Math.sin(A3.time*11)*.035*C.bob;c.position.x+=Math.sin(A3.time*5.5)*.02*C.bob}
  if(C.shakeT>0){C.shakeT-=dt;const k=C.shake*(C.shakeT/C.shakeD);c.position.x+=rnd(-k,k);c.position.y+=rnd(-k,k)}
  c.lookAt(C.look);
  C.fovKick*=Math.exp(-dt*6);const f=C.fov+C.fovKick;if(Math.abs(c.fov-f)>.01){c.fov=f;c.updateProjectionMatrix()}
}
/* ekran noktası → zemin (y = h) noktası */
function screenToFloor(px,py,h=0){
  const r=A3.cv.getBoundingClientRect(),v=new THREE.Vector2((px-r.left)/r.width*2-1,-(py-r.top)/r.height*2+1);
  A3.ray.setFromCamera(v,A3.cam);A3.floorPlane.constant=-h;const p=new THREE.Vector3();return A3.ray.ray.intersectPlane(A3.floorPlane,p)?p:null;
}
function worldToScreen(x,y,z){const r=A3.cv.getBoundingClientRect(),v=new THREE.Vector3(x,y,z).project(A3.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height,v.z]}

/* ---------- Döngü ---------- */
function a3mount(host){
  if(!a3init())return false;
  if(A3.cv.parentNode!==host)host.appendChild(A3.cv);
  a3resize();A3.cv.style.display="block";a3start();return true;
}
function a3resize(){
  if(!A3.ready||!A3.cv.parentNode)return;const r=A3.cv.parentNode.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));
  if(A3._w===w&&A3._h===h)return;A3._w=w;A3._h=h;A3.R.setSize(w,h,false);A3.cv.style.width=w+"px";A3.cv.style.height=h+"px";A3.cam.aspect=w/h;A3.cam.updateProjectionMatrix();
}
function a3unmount(){if(!A3.ready)return;a3stop();if(A3.cv.parentNode)A3.cv.parentNode.removeChild(A3.cv)}
function a3start(){if(A3.running)return;A3.running=true;A3.last=performance.now();const id=A3.loop=(A3.loop||0)+1;const f=t=>{if(!A3.running||id!==A3.loop)return;requestAnimationFrame(f);a3frame(t)};requestAnimationFrame(f)}
function a3stop(){A3.running=false}
function a3frame(t){
  if(A3.lost||document.hidden){A3.last=t;return}
  let dt=Math.min(.05,(t-A3.last)/1000);A3.last=t;
  fpsTrack(dt);
  const sdt=dt*A3.timeScale;A3.time+=sdt;
  a3resize();
  A3.tickers.forEach(f=>{try{f(sdt,dt)}catch(e){console.error(e);A3.tickers.delete(f)}});
  (A3.players||[]).forEach(p=>p.update(sdt));(A3.extras||[]).forEach(p=>p.update(sdt));
  // blob gölgeler
  if(A3.blobs&&A3.players){const m=new THREE.Matrix4();let n=0;
    A3.players.forEach(p=>{if(!p.group.visible)return;const y=p.pose.jy||0,s=Math.max(.4,1.05-y*.35)*p.scale;m.makeScale(s,1,s).setPosition(p.group.position.x,.012,p.group.position.z);A3.blobs.setMatrixAt(n++,m)});
    const b=A3.ball.position;if(b.y>-1){const s=Math.max(.2,.5-b.y*.04);m.makeScale(s,1,s).setPosition(b.x,.013,b.z);A3.blobs.setMatrixAt(n++,m)}
    (A3.extras||[]).forEach(p=>{if(p.group.position.y<.1){m.makeScale(1,1,1).setPosition(p.group.position.x,.012,p.group.position.z);A3.blobs.setMatrixAt(n++,m)}});
    A3.blobs.count=n;A3.blobs.instanceMatrix.needsUpdate=true}
  if(A3.adTex)A3.adTex.offset.x=(A3.adTex.offset.x+dt*.02)%1;
  // taraftar: sevinirken ayağa kalkar (lift) ve iki sıra sırayla zıplar, sonra yavaşça oturur
  if(A3.fans)for(const f of [A3.fans.home,A3.fans.away]){if(f.cheer>0)f.cheer-=dt;else if(f.lift<.004){if(f.lift){f.lift=0;f.A.position.y=f.B.position.y=0}continue}
    const up=f.cheer>0,w=f.cheer>0?Math.min(1,f.cheer*1.6):0;f.k=(f.k||0)+dt;f.lift+=((up?1:0)-f.lift)*Math.min(1,dt*(up?9:3.2));f.tex.offset.y=f.lift>.3?.5:0;
    f.A.position.y=f.lift*.44+Math.abs(Math.sin(f.k*8.6))*.17*w;f.B.position.y=f.lift*.44+Math.abs(Math.sin(f.k*8.6+1.3))*.17*w}
  if(A3.beams){const sh=(A3.show||0)>0;if(sh)A3.show-=dt;const sp=sh?2.6:1,amp=sh?.75:.35;
    A3.beams.forEach((c,i)=>{c.rotation.z=Math.sin(A3.time*.6*sp+i)*amp;c.rotation.x=Math.cos(A3.time*.5*sp+i*1.3)*amp*.7});
    const m=A3.beams[0].material;m.opacity=sh?.1+Math.max(0,Math.sin(A3.time*9))*.12:.07;
    if(sh)m.color.setHSL((A3.time*.35)%1,.9,.6);else if(A3.theme)m.color.set(A3.theme.accent)}
  camUpdate(dt);
  const R=A3.R;R.clear();R.render(A3.scene,A3.cam);
}
/* ours: bizim taraftar mı (deplasmandaysak küçük grup) */
function crowdCheer(d=2,ours=true){const F=A3.fans;if(!F)return;const f=ours===F.usHome?F.home:F.away,o=f===F.home?F.away:F.home;f.cheer=Math.max(f.cheer,d);o.cheer=0}
/* FPS izleme: düşükse çözünürlüğü azalt, yine düşükse 3D'yi kapat (2D'ye dön) */
function fpsTrack(dt){
  const F=A3.fps;F.acc+=dt;F.n++;
  if(F.acc>=1.5){F.v=F.n/F.acc;F.acc=0;F.n=0;window.__fps={fps:Math.round(F.v),pr:A3.pr,calls:A3.R.info.render.calls,tris:A3.R.info.render.triangles};
    if(F.v<38&&A3.pr>1){A3.pr=Math.max(1,A3.pr-.35);A3.R.setPixelRatio(A3.pr);A3._w=0;LS.set("vs_3d_pr",String(A3.pr))}
    else if(F.v<20&&A3.pr<=1){F.low++;if(F.low>=3&&!A3.failed){A3.failed=true;A3.slowOff=true;LS.set("vs_3d","0");toast("Cihaz 3D grafikte yavaş kaldı; 2D moda geçildi. Ayarlardan tekrar açabilirsin.","bad")}}
    else F.low=0}
}
function a3tick(f){A3.tickers.add(f);return()=>A3.tickers.delete(f)}
const a3wait=s=>new Promise(r=>{let t=0;const off=a3tick((dt)=>{t+=dt;if(t>=s){off();r()}})});

/* ---------- 3D portre (ev ekranı) ---------- */
function a3portrait(w=300,h=360){
  if(!use3D()||!a3init())return null;
  const look=myLook(),key=JSON.stringify(look)+(S&&S.gender)+(S&&myTeam().n)+w;
  if(A3.portraitKey===key&&A3.portraitURL)return A3.portraitURL;
  try{
    const [c1,c2]=S&&S.pos==="Libero"?teamColors(myTeam().n).slice().reverse():teamColors(S?myTeam().n:"x");
    const p=new Player3D({jersey:c1,trim:c2,skin:SKIN_T[look.skin],hair:HAIR_C[look.hair],hs:look.hs,shoe:SHOE_C[look.shoe],num:look.num,name:S?adS(S.name||""):"",fem:S&&S.gender==="Kadın"});
    const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x40302a,1.3));const d=new THREE.DirectionalLight(0xffffff,2.2);d.position.set(-2,3,-3);sc.add(d);
    const rim=new THREE.DirectionalLight(0xff7a40,1.6);rim.position.set(3,2,3);sc.add(rim);
    sc.add(p.group);p.group.rotation.y=-.38;p.applyPose(poseOf("fist"));
    const cam=new THREE.PerspectiveCamera(24,w/h,.1,20);cam.position.set(.42,1.60,-2.72);cam.lookAt(.015,1.36,0);
    if(!A3.pR){A3.pR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});A3.pR.setClearColor(0x000000,0)}
    const R=A3.pR;R.setPixelRatio(2);R.setSize(w,h,false);R.clear();R.render(sc,cam);
    const url=R.domElement.toDataURL("image/png");
    p.dispose();A3.portraitKey=key;A3.portraitURL=url;return url;
  }catch(e){console.warn(e);return null}
}

/* ---------- Önizleme (Ayarlar → 3D salonu önizle) ---------- */
async function a3demo(){
  if(!use3D()||!a3init()){msg("3D","Bu cihazda 3D grafik kullanılamıyor.");return}
  const o=document.createElement("div");o.className="stage3d demo";o.innerHTML=`<div class="gl-host"></div><div class="demo-ui"><b>3D SALON ÖNİZLEME</b><span id="dm_t"></span><button class="btn ghost" id="dm_x">Kapat</button></div>`;
  document.body.appendChild(o);a3mount(o.querySelector(".gl-host"));setNetHeight(S&&S.gender);
  setupTeams(S?myTeam().n:"FENERBAH","VAKIFBAN",S?S.gender==="Kadın":true,1,false);placeTeams("recv");
  const anims=["spike","block","dig","set","serve","cheer","sad","run","dive","jumpserve"];
  A3.them.forEach((p,i)=>p.play(anims[i%anims.length],{loop:true}));A3.us.forEach((p,i)=>p.play(anims[(i+5)%anims.length],{loop:true}));
  let t=0,mode=0;const lbl=o.querySelector("#dm_t");
  const off=a3tick((dt)=>{t+=dt;const a=t*.25;
    if(mode===0){camSet([Math.sin(a)*15,9.6+Math.sin(a*.7)*1.2,Math.cos(a)*15+2],[0,1.2,0],50);lbl.textContent="Yayın kamerası • animasyonlar"}
    ballAt(Math.sin(t)*3,2.5+Math.sin(t*2),Math.cos(t*.7)*4,8,dt)});
  const mt=setInterval(()=>{mode=(mode+1)%2;
    if(mode===1){camTween([-3.6,2.6,9.4],[0,1.4,-2],62,1.4);lbl.textContent="Oyuncu arkası kamera"}},5000);
  o.querySelector("#dm_x").onclick=()=>{clearInterval(mt);off();a3unmount();o.remove()};
}
