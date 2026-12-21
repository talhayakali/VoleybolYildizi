"use strict";
/* =========================================================
   KRİTİK AN KURAL MOTORU (görselden bağımsız)
   3D sahne (oyuncunun arkasından), 2D yedek mini oyun ve test botu AYNI kuralları kullanır.
   momentSetup(kind,o)   → durum (blok dizilimi, savunmacılar, süre…)
   momentResolve(st,inp) → sonuç {r:"point"|"rally"|"lose", q, type, text, err, score, path}
   momentBotInput(st,k)  → k (0..1) becerisindeki bir oyuncunun vereceği girdi
   Koordinatlar arena3d.js ile aynı: ağ z=0, rakip sahası z<0, bizimki z>0.
   ========================================================= */
const GRAV=9.81,BALL_R=.11;
function gauss(){return(Math.random()+Math.random()+Math.random()+Math.random()-2)/.577}
function netHeightOf(fem){return fem?2.24:2.43}
/* o: {stat, diff, clutch, pos, fem, energy, fc, training} */
function momentOpts(k,base){
  return Object.assign({stat:50,diff:0,clutch:false,pos:S?S.pos:"Smaçör",fem:S?S.gender==="Kadın":true,energy:S?S.energy:80,fc:S?S.fc:1,training:false},base||{});
}
/* nişan için gerçek zamanlı süre (sn) */
function aimWindow(o){return(o.tut?3.5:0)+clamp(4.7-Math.max(0,o.diff)*.022-(o.clutch?.5:0)+(o.stat-50)*.014+(o.fc-1)*.35-(o.energy<30?.4:0)+(o.training?.8:0),3.1,6.2)}
/* hücum türleri: s = çizgi tarafı, T = pasın uçuş süresi, arc = pas yüksekliği */
const LANES={out:{n:"Köşe",x:-3.1,z:.5,s:-1,T:1.35,arc:1.5},opp:{n:"PÇ",x:3.0,z:.5,s:1,T:1.25,arc:1.4},mid:{n:"Orta hızlı",x:-.45,z:.5,s:-1,T:.62,arc:.3},
  slide:{n:"Slayt",x:2.5,z:.55,s:1,T:.85,arc:.55},pipe:{n:"Pipe • arka alan",x:-.6,z:2.3,s:-1,T:1.08,arc:1.0},
  back1:{n:"Arka sağ • 1 numara",x:2.5,z:2.4,s:1,T:1.12,arc:1.05,back:true}}; // pasör çaprazının arka alan hücumu (3 m çizgisinin gerisinden sıçrar)
/* FAZ 14 – MANŞET KALİTESİ → HÜCUM SEÇENEKLERİ
   passGrade: A (≥.66) pasör ideal yerde: tüm hücumlar açık • B (.38–.66) pasör 1–2 m kaydı: orta hızlı zor, pipe seyrek
   • C (<.38) pasör koşarak pas veriyor: yalnız kanatlara yüksek top, blok bir kişi fazla, pas biraz alçak.
   Manşet kalitesi (q) önceki dokunuştan (senin manşetin) ya da karşılayan takım arkadaşının manşet puanından gelir
   (match.js passQ). Mükemmel manşet sayıyı garanti etmez: blok ve savunma aynen sürer. */
function passGrade(q){return q==null?"A":q>=.66?"A":q>=.38?"B":"C"}
const PASS_TXT={A:"Mükemmel manşet • tüm hücumlar açık",B:"İyi manşet • orta hızlı zor",C:"Kötü manşet • yalnız yüksek top"};
function pickLane(pos,g="A"){
  const W={A:{"Orta Oyuncu":{mid:.62,slide:.38},"Pasör":{opp:.7,mid:.3},"Pasör Çaprazı":{opp:.7,back1:.3},"Smaçör":{out:.56,pipe:.28,opp:.16}},
    B:{"Orta Oyuncu":{slide:.75,mid:.25},"Pasör":{opp:.85,mid:.15},"Pasör Çaprazı":{opp:.85,back1:.15},"Smaçör":{out:.68,pipe:.12,opp:.2}},
    C:{"Orta Oyuncu":{slide:1},"Pasör":{opp:1},"Pasör Çaprazı":{opp:1},"Smaçör":{out:.8,opp:.2}}}[g]||{};
  const w=W[pos]||(g==="C"?{out:1}:{out:.6,pipe:.4});
  let r=Math.random();for(const k in w)if((r-=w[k])<=0)return k;return Object.keys(w)[0];
}
const POWER_CLS=p=>p<.33?"tip":p<.66?"ctrl":p<.93?"hard":"over";

/* ---------- SMAÇ & SERVİS ---------- */
function shotSetup(kind,o){
  const fem=o.fem,netH=netHeightOf(fem),d=clamp(o.diff,-30,40),serve=kind==="servis";
  const st={kind,o,netH,fem,serve,window:aimWindow(o)};
  if(serve){
    st.x0=rnd(-1.2,2.6);st.z0=9.4;st.cy=2.75;
    const rz=-6.4+rnd(-.5,.4);
    st.defs=[[-2.9,rz],[0,rz-.6],[2.9,rz],[ -1.4,-3.6],[1.6,-3.4]].map(([x,z],i)=>({x:x+rnd(-.35,.35),z:z+rnd(-.35,.35),reach:((i<3?1.0:.8)+d*.005)*(o.recv3&&o.recv3[i]?.9+o.recv3[i].man/500:1),front:i>=3,rc:o.recv3?o.recv3[i]:null}));
    st.recv3=o.recv3||null;
    st.block=[];st.lane="serve";
    if(o.beach)st.defs=[[-2.1,rz+.4],[2.1,rz+.4]].map(([x,z])=>({x:x+rnd(-.4,.4),z:z+rnd(-.3,.3),reach:1.25+d*.005,front:false}));
    return st;
  }
  const pg=passGrade(o.pass),lane=o.lane||(o.beach?"out":pickLane(o.pos,pg)),Ln=LANES[lane];st.pg=pg;
  const s=Ln.s; // çizgi (yan çizgi) tarafı
  st.lane=lane;st.s=s;st.ln=Ln;
  st.x0=Ln.x+rnd(-.2,.2);
  st.z0=Ln.z;
  st.cy=netH+.55+o.stat/99*.34-(lane==="pipe"||lane==="back1"?.08:0)-(pg==="C"?.07:0);
  // blok
  let n;
  if(o.tut)n=1;else if(o.training)n=o.stat<45?1:ri(1,2);
  else if(lane==="mid")n=Math.random()<.62?1:2;
  else if(lane==="slide")n=Math.random()<.7?1:2;
  else if(lane==="pipe"||lane==="back1"){const r=Math.random();n=r<.25?1:r<.75?2:3}
  else n=Math.random()<.22+d*.008?3:Math.random()<.7?2:1;
  if(pg==="C"&&!o.training&&!o.tut)n=Math.min(3,n+1); // kötü manşet: pasör tahmin edilebilir, blok toplanır
  const types=n===1?["single"]:["solid","gap","lineOpen","crossOpen"];
  const w=n===1?[1]:[1.1+d*.03,1,1,1];
  let r=Math.random()*w.reduce((a,b)=>a+b,0),type=types[0];for(let i=0;i<types.length;i++){if((r-=w[i])<=0){type=types[i];break}}
  const x0=st.x0,B=[];
  const top=()=>.3+Math.max(0,d)*.004+rnd(0,.16);
  if(n===1)B.push({x:x0+rnd(-.35,.35),top:top()});
  else{
    const map={solid:[s*.12,-s*.5],gap:[s*.18,-s*(.98+rnd(0,.22))],lineOpen:[-s*.32,-s*.95],crossOpen:[s*.42,-s*.18]}[type];
    B.push({x:x0+map[0],top:top()},{x:x0+map[1],top:top()});
    if(n===3)B.push({x:x0-s*1.55+rnd(-.1,.1),top:top()-.05});
  }
  // geç kalan orta oyuncu: içeriden kayarak gelir (vurmakta geç kalırsan arayı kapatır)
  if(n>=2&&!o.training&&Math.random()<.55){const L=B[1];L.late=true;L.fx=L.x;L.x=L.fx-s*rnd(.55,.95);L.v=s*rnd(2.2,3.2);L.top-=.18}
  B.forEach(b=>{b.x=clamp(b.x,-4.4,4.4)});
  st.block=B;st.btype=type;
  // savunma: blok gölgesinin dışına yayılırlar; 3'lü blokta plaseye bakan kimse yok
  const shadowX=B.reduce((a,b)=>a+(b.fx||b.x),0)/B.length;
  const defs=[{x:clamp(-shadowX*.3-2.8,-4,-1.6),z:-6.4},{x:clamp(-shadowX*.2,-1.4,1.4),z:-7.6},{x:clamp(-shadowX*.3+2.8,1.6,4),z:-6.4}];
  if(n<3)defs.push({x:clamp(x0*.4-s*1.8,-3.4,3.4),z:-3.0,front:true});
  st.defs=defs.map(q=>({x:q.x+rnd(-.3,.3),z:q.z+rnd(-.3,.3),reach:(q.front?.9:1.1)+d*.006,front:!!q.front}));
  if(o.beach){ // 2v2: tek blokçu + tek arka savunmacı (geniş alan)
    st.block=[{x:clamp(x0+rnd(-.4,.4),-4.4,4.4),top:top()-.05}];st.btype="single";
    st.defs=[{x:clamp(-x0*.35+rnd(-.8,.8),-2.6,2.6),z:-5.6+rnd(-.6,.6),reach:1.35+d*.006,front:false}];
  }
  return st;
}
/* geç kalan blokçunun t (oyun sn) sonra yeri */
function blockerAt(b,t){if(!b.late)return b.x;const dx=b.fx-b.x,mv=b.v*t;return Math.abs(mv)>=Math.abs(dx)?b.fx:b.x+mv}
function blockerTop(b,t){return b.late?b.top+Math.min(.18,t*.6):b.top}
/* inp: {power 0..1, tx, tz (hedef), curve −1..1, late (geç vuruş), gt (nişan sırasında geçen oyun süresi)} */
/* vuruşun kinematiği (gürültüsüz): hız, sapma, uçuş süresi, yörünge fonksiyonu P(s), s∈[0,1] */
function shotKin(st,inp,tx,tz){
  const o=st.o,cls=POWER_CLS(inp.power),serve=st.serve;
  const jump=st.type==="jump",G=jump?GRAV*1.9:GRAV; // üstten falso topu aşağı çeker
  const spd=(st.type?(jump?{tip:20,ctrl:20,hard:21.5,over:23}:{tip:11.5,ctrl:13.5,hard:15,over:16}):serve?{tip:13.5,ctrl:17.5,hard:23.5,over:27}:{tip:8.5,ctrl:16.5,hard:24,over:28.5})[cls]+o.stat*.025;
  let sd=({tip:.24,ctrl:.36,hard:.6,over:1.1})[cls]*(1.45-o.stat/99)*(o.energy<25?1.3:1)*[1.12,1,.85][o.fc|0]*(o.clutch?1.15:1)*(inp.late?1.7:1);
  if(serve)sd*=1+Math.max(0,Math.hypot(inp.tx-st.x0,inp.tz-st.z0)-12)*.04;
  if(tx==null){tx=inp.tx;tz=Math.min(-.2,inp.tz)}
  let T=Math.hypot(tx-st.x0,tz-st.z0)/spd;
  if(cls==="tip"&&!serve)T=Math.max(T,.85);
  if(serve&&cls==="tip")T=Math.max(T,1.05);
  const y0=st.cy,vyOf=T=>(BALL_R-y0+.5*G*T*T)/T;
  if(st.type==="float"){const s=st.z0/(st.z0-tz);for(let i=0;i<14;i++){const t=s*T;if(y0+vyOf(T)*t-.5*G*t*t>st.netH+.3)break;T*=1.05}} // kısa hedefte top yaylanır: fileyi geçer ama kolay karşılanır
  const vy=vyOf(T);
  const bulge=clamp(inp.curve||0,-1,1)*(cls==="tip"?.45:1.05);
  const P=s=>{const t=s*T;return{x:st.x0+(tx-st.x0)*s+bulge*4*s*(1-s),y:y0+vy*t-.5*G*t*t,z:st.z0+(tz-st.z0)*s}};
  return{cls,spd,sd,T,tx,tz,vy,bulge,P};
}
/* nişan önizlemesi (oyuncuya gösterilen tahmini yörünge ve riskler; rastgelelik yok) */
function shotPreview(st,inp){
  const K=shotKin(st,inp),sNet=st.z0/(st.z0-K.tz),pn=K.P(sNet);
  K.ant=Math.abs(pn.x)>4.5;K.net=!K.ant&&pn.y<st.netH+BALL_R+.02;K.out=Math.abs(K.tx)>4.55||K.tz<-9.05;K.blk=null;
  if(!st.serve&&st.block.length&&!K.net){
    const sB=(st.z0+.28)/(st.z0-K.tz),pb=K.P(sB),gt=(inp.gt||0)+K.T*sB;
    for(const b of st.block){const bx=blockerAt(b,gt),top=st.netH+blockerTop(b,gt),dx=Math.abs(pb.x-bx);
      if(dx<.37&&pb.y<top+.12){K.blk=(dx>.22||pb.y>top-.08)?"edge":"stuff";K.blkX=bx;break}}
  }
  return K;
}
function shotResolve(st,inp){
  const o=st.o,serve=st.serve;
  const K0=shotKin(st,inp),sd=K0.sd;
  const tx=inp.tx+gauss()*sd,tz=Math.min(-.2,inp.tz+gauss()*sd*.85);
  const K=shotKin(st,inp,tx,tz),{cls,spd,T,vy,bulge,P}=K;
  const res={cls,spd,T,tx,tz,vy,bulge,P,path:[]};
  const seg=(from,to,dur,kind)=>res.path.push({from,to,dur,kind});
  const sNet=st.z0/(st.z0-tz),pn=P(sNet);
  const fin=(r,type,text,extra={})=>Object.assign(res,{r,type,text,err:r==="lose"&&["net","out","antenna","late"].includes(type)},extra);
  const pts={tip:2.5,ctrl:2.4,hard:3,over:3.2};
  // ağ / anten
  if(Math.abs(pn.x)>4.5){seg(P(0),pn,T*sNet,"fly");seg(pn,{x:pn.x*1.3,y:0,z:-2},.6,"out");return fin("lose","antenna","Top antenin dışından geçti, hata!")}
  if(pn.y<st.netH+BALL_R+.02){seg(P(0),pn,T*sNet,"fly");seg(pn,{x:pn.x,y:0,z:.4},.55,"drop");return fin("lose","net",serve?"Servis fileye takıldı!":"Top fileye takıldı!")}
  // blok (yalnız smaç)
  if(!serve&&st.block.length){
    const sB=(st.z0+.28)/(st.z0-tz),pb=P(sB),gt=(inp.gt||0)+T*sB;
    for(const b of st.block){
      const bx=blockerAt(b,gt),top=st.netH+blockerTop(b,gt),dx=Math.abs(pb.x-bx);
      if(dx<.37&&pb.y<top+.12){
        const edge=dx>.22||pb.y>top-.08,k=o.stat/99;let r=Math.random(),out;
        if(cls==="tip")out=pb.y>top?"pass":r<.7?"stuff":"deflect";
        else if(cls==="hard"||cls==="over")out=edge?(r<.62+k*.2?"blockout":"deflect"):(r<.42?"stuff":r<.75?"deflect":"blockout");
        else out=edge?(r<.4+k*.1?"blockout":r<.72?"deflect":"stuff"):(r<.55?"stuff":"deflect");
        if(out==="pass")break;
        seg(P(0),pb,T*sB,"fly");res.hitBlock={x:bx,y:pb.y,z:-.28};
        if(out==="blockout"){const side=pb.x>=bx?1:-1;seg(pb,{x:clamp(pb.x+side*rnd(3,5),-9,9),y:.1,z:-rnd(10,13)},.9,"blockout");
          return fin("point","blockout",pick(["🖐️ Blok-out! Top elden çıkıp auta gitti!","Bloğun elini kullandın, sayı!"]),{score:3.5})}
        if(out==="stuff"){seg(pb,{x:pb.x+rnd(-.6,.6),y:BALL_R,z:rnd(.8,2.2)},.45,"stuff");return fin("lose","stuff",pick(["🧱 Blok yedin! Top bizim sahaya çakıldı.","Rakip blok duvar gibiydi!"]))}
        seg(pb,{x:pb.x+rnd(-1,1),y:4.2,z:-rnd(1.5,3)},.8,"deflect");return fin("rally","deflect","Top bloğa değdi, ralli sürüyor…",{q:.48,score:1})
      }
    }
  }
  seg(P(0),P(1),T,"fly");
  // aut
  if(Math.abs(tx)>4.55||tz<-9.05){seg(P(1),{x:tx*1.15,y:.4,z:tz-1.5},.4,"bounce");return fin("lose","out",serve?pick(["Servis uzun, aut!","Servis auta gitti."]):(tz<-9.05?"Top uzun, auta gitti!":"Top çizginin dışına düştü, aut!"))}
  // savunma
  let best=null;
  for(const df of st.defs){const dd=Math.hypot(df.x-tx,df.z-tz),react=.26-o.diff*.002,R=df.reach+Math.max(0,T-react)*(serve?2.6:4.6);if(dd<R&&(!best||dd/R<best.k))best={df,k:dd/R}}
  if(best){
    const comfy=best.k<.45?.08:0;
    let pDig=serve?clamp(.97-(spd-13)*.018+Math.max(0,o.diff)*.002-(best.k>.8?.08:0),.6,.97):clamp(.95-(spd-8)*.022+comfy+o.diff*.006-(best.k>.8?.15:0),.25,.96);
    if(Math.random()<pDig){
      seg(P(1),{x:best.df.x,y:3.4,z:best.df.z+1.5},.8,"dig");res.defender=best.df;
      const q=serve?clamp(.36+(spd-13)*.022+(best.k>.7?.12:0),.3,.75):clamp(.45+(1-pDig)*.45,.4,.8);
      return fin("rally","dug",serve?"Rakip servisi karşıladı, oyun sürüyor.":pick(["Rakip zor da olsa çıkardı, ralli sürüyor.","Savunma yetişti, top oyunda!"]),{q,score:1});
    }
    res.defender=best.df;res.lateDig=true;
  }
  seg(P(1),{x:tx+(tx-st.x0)*.15,y:1.2,z:tz-1.2},.5,"bounce");
  if(serve)return fin("point","ace",cls==="tip"?"Süzülen servis boşluğa düştü, As!":cls==="over"||cls==="hard"?"🔥 As! Sert servis direkt sayı!":"Servis boşluğu buldu, As!",{score:3});
  const kill={tip:"Plase bloğun üstünden boşluğa düştü!",ctrl:"Kontrollü smaç boşluğu buldu!",hard:"💥 Top zemine çakıldı!",over:"💥 Balyoz gibi! Kimse kıpırdayamadı."}[cls];
  return fin("point","kill",best?kill.replace(/!$/,"")+" – savunma yetişemedi!":kill,{score:pts[cls]});
}

/* ---------- BLOK ---------- */
/* Rakip pasör hücumcuya top kaldırır; sen ağ boyunca kayarsın, zıplarsın, elleri çizgi/çapraza yöneltirsin */
/* Takım bloğu: kanat hücumunda kanat blokçusu çizgiyi tutar, orta oyuncu arayı kapatır. Bazen arkadaşın yetişemez → tek blok. */
const OPP_HIT={out:{lane:"out",n:"Köşe",x:3.2,tc:1.15},opp:{lane:"opp",n:"PÇ",x:-3.1,tc:1.0},mid:{lane:"mid",n:"Orta hızlı",x:.4,tc:.5},pipe:{lane:"pipe",n:"Pipe",x:.5,tc:.95,back:true}};
function blockSetup(o){
  const netH=netHeightOf(o.fem),d=clamp(o.diff,-30,40),mb=o.pos==="Orta Oyuncu",right=o.pos==="Pasör"||o.pos==="Pasör Çaprazı";
  const W=mb?{out:.34,opp:.26,mid:.24,pipe:.16}:right?{out:.66,mid:.14,pipe:.2}:{opp:.66,mid:.14,pipe:.2}; // kanat blokçusu kendi önündeki hücuma bakar
  let r=Math.random(),k=Object.keys(W)[0];for(const q in W)if((r-=W[q])<=0){k=q;break}
  if(o.hit)k=o.hit;
  const h=OPP_HIT[k],sg=Math.sign(h.x)||1,wing=k==="out"||k==="opp";
  const start=mb?0:right?2.5:-2.6; // bizim sahada: orta / sağ ön / sol ön
  // ikili blok ihtimali: kanatta yüksek, hızlı ortada düşük
  const pD=wing?.68:k==="pipe"?.5:.24,dbl=o.dbl!=null?o.dbl:Math.random()<pD;
  let mate=null,spot=h.x;
  if(dbl){
    if(mb&&wing){mate={x0:sg*2.7,x:h.x+sg*.22,role:"kanat"};spot=mate.x-sg*.72}
    else if(wing){spot=h.x+sg*.2;mate={x0:0,x:spot-sg*.74,role:"orta"}}
    else{const side=mb?(Math.random()<.5?-1:1):-Math.sign(start);mate={x0:mb?side*2.5:0,x:h.x+side*.36,role:mb?"kanat":"orta"};spot=h.x-side*.36}
    mate.x=clamp(mate.x,-4.2,4.2);
  }
  const dir=Math.random()<.5?"line":"cross";
  // top çoğunlukla senin bölgene, ikili blokta bazen arkadaşının üstüne gelir
  const toMate=mate&&Math.random()<.3,cross=toMate?mate.x+rnd(-.2,.2):spot+(dir==="line"?sg*.14:-sg*(mate?.2:.36))+rnd(-.12,.12);
  return{kind:"blok",o,netH,hitters:Object.values(OPP_HIT),h,dir,crossX:clamp(cross,-4.3,4.3),spot:clamp(spot,-4.2,4.2),mate,ballY:netH+.5+rnd(0,.25)+d*.003,start,
    speed:2.8+o.stat*.022,jumpMax:.78+o.stat*.004,tc:h.tc,window:aimWindow(o),hitPow:clamp(.55+d*.01+rnd(-.1,.1),.3,1)};
}
/* inp: {x (temas anında elin merkezi), tj (zıplama zamanı, temas zamanına göre −: önce), lean −1..1} */
function blockResolve(st,inp){
  const dt=-inp.tj,k=st.o.stat/99;
  const jh=dt>=0&&dt<=.78?st.jumpMax*(1-Math.pow((dt-.36)/.4,2)):0;
  const top=st.netH-.12+Math.max(0,jh),hx=inp.x+(inp.lean||0)*.22,dx=Math.abs(st.crossX-hx);
  const res={top,hx,dx,timing:dt},m=st.mate;
  const fin=(r,type,text,extra={})=>Object.assign(res,{r,type,text,err:false},extra);
  const gap=m?Math.abs(inp.x-m.x):9,wall=m&&gap<.98&&top>st.netH+.2; // arası kapalı ikili blok
  if(dx<.38&&top>st.ballY-.04){
    const pen=top-st.ballY,edge=dx>.21,R=Math.random();
    if((!edge||wall)&&pen>.12&&R<.46+k*.2+(wall?.08:0))return fin("point","stuff",wall?pick(["🛑 İkili blok duvarı! Top yerde!","🛑 Arayı kapattınız, smaç geri döndü!"]):pick(["🛑 Blok duvarı! Top yerde!","🛑 Stuff blok! Smaççı çaresiz!"]),{q:1,score:3});
    if(edge&&R<.35+st.hitPow*.3)return fin("lose","tool","Smaççı bloğun elini kullandı, top auta gitti.",{q:.1,err:false});
    return fin("rally","soft","Bloğa değdi, top yavaşladı! Savunma rahat.",{q:.74,score:1.2});
  }
  if(m&&Math.abs(st.crossX-m.x)<.4&&!m.late){
    if(Math.random()<(wall?.42:.2))return fin("point","stuff","🛑 Takım arkadaşın blokladı! Birlikte duvar ördünüz.",{q:.9,score:2,mate:true});
    return fin("rally","soft","Top arkadaşının eline çarptı, yavaşladı.",{q:.66,score:1,mate:true});
  }
  if(dx<.65&&top>st.ballY-.25)return fin("rally","touch","Parmak ucuyla değdin, top havalandı.",{q:.55,score:1});
  if(m&&gap>1.05&&Math.abs(st.crossX-(inp.x+m.x)/2)<gap/2)return fin("rally","miss","İkili bloğun arası açık kaldı!",{q:.2});
  return fin("rally","miss",dt<0||dt>.78?"Zıplama zamanı tutmadı…":"Blok yanlış yerdeydi…",{q:.22});
}
function blockBotInput(st,k){
  const read=Math.random()<.45+k*.45,tx=read?st.spot+(st.crossX-st.spot)*k:st.hitters[ri(0,3)].x;
  const reach=Math.abs(tx-st.start)<=st.speed*(st.tc+.6);
  const x=reach?tx+gauss()*(1-k)*.35:st.start+Math.sign(tx-st.start)*st.speed*(st.tc+.6);
  return{x,tj:-.36+gauss()*(1-k)*.22,lean:Math.random()<k?(st.dir==="line"?Math.sign(st.h.x):-Math.sign(st.h.x))*.5:0};
}

/* ---------- DEFANS / KURTARIŞ ---------- */
function digSetup(o){
  const netH=netHeightOf(o.fem),d=clamp(o.diff,-30,40);
  const home=o.pos==="Libero"?[0,6.5]:o.pos==="Pasör"||o.pos==="Pasör Çaprazı"?[2.5,6.2]:o.pos==="Orta Oyuncu"?[-.4,3.8]:[-2.5,6.2];
  const hx=pick([3.1,-3.0,.5]),cy=netH+.65;
  let tx,tz;for(let i=0;i<20;i++){tx=clamp(home[0]+rnd(-3,3),-4.2,4.2);tz=clamp(home[1]+rnd(-3,2),1.5,8.6);const dd=Math.hypot(tx-home[0],tz-home[1]);if(dd>.7&&dd<3.6)break}
  const spd=18+Math.max(0,d)*.12+rnd(0,3),T=Math.hypot(tx-hx,tz+.5)/spd;
  return{kind:"defans",o,netH,home,hx,hz:-.5,cy,tx,tz,spd,T,speed:3.6+o.stat*.02,window:.13+o.stat*.0012,read:o.stat>=60,
    cueAng:Math.atan2(tx-hx,tz+.5)};
}
/* inp: {x,z (topun geldiği andaki yerin), te (platform zamanı hatası, sn)} */
function digResolve(st,inp){
  const d=Math.max(0,Math.hypot(inp.x-st.tx,inp.z-st.tz)-.32),te=Math.abs(inp.te||0);
  const pos=clamp(1-d/.9,0,1),tim=clamp(1-Math.max(0,te-.03)/(st.window*1.8),0,1),q=pos*(.45+.55*tim);
  const fin=(r,type,text,extra={})=>Object.assign({q,pos,tim,d},{r,type,text},extra);
  if(d>.9)return fin("lose","miss",pick(["Topa yetişemedin, yere düştü.","Çok uzaktaydın, sayı rakibin."]),{q:0});
  if(q<.22)return fin("lose","shank","Top kollarından seksip dışarı gitti!",{err:true});
  if(q>.78)return fin("rally","perfect",pick(["🤸 Mükemmel manşet! Pasöre tam pas.","🤸 İnanılmaz kurtarış! Top pasörün elinde."]),{score:2.2});
  if(q>.5)return fin("rally","good","Kurtarış başarılı, hücum bizde!",{score:1.4});
  return fin("rally","poor","Zor bir kurtarış, top havada ama zor durum.",{score:1});
}
function digBotInput(st,k){
  // yanlış okuma: vurucunun kolunu yanlış yorumlar, başka yöne çıkar
  let gx=st.tx,gz=st.tz;if(Math.random()<.1+(1-k)*.4){const a=rnd(0,6.28),m=rnd(.7,1.5);gx+=Math.cos(a)*m;gz+=Math.sin(a)*m}
  const reach=st.speed*(st.T+(st.read?.3:.15)+k*.25),dx=gx-st.home[0],dz=gz-st.home[1],L=Math.hypot(dx,dz),m=Math.min(1,reach/Math.max(.01,L));
  return{x:st.home[0]+dx*m+gauss()*(1.05-k)*.6,z:st.home[1]+dz*m+gauss()*(1.05-k)*.6,te:gauss()*(1.1-k)*.2};
}

/* ---------- PAS ----------
   Oyuncu topu vermek istediği smaççıya doğru çizer. Rakip blok çizilen yöne doğru kayar (okur):
   erken bırakılırsa blok yerleşir, son anda yön değiştirilirse (aldatma) blok yanlış yerde kalır. */
const SET_LANES=[{id:"L",n:"Köşe",x:-3.4,z:.4,t:1.05,h:1.5},{id:"M",n:"Orta hızlı",x:-.5,z:.4,t:.38,h:.35},{id:"R",n:"PÇ",x:3.2,z:.4,t:.9,h:1.3},{id:"B",n:"Pipe",x:-.6,z:3.4,t:.85,h:1.05}];
const SET_BASE=[-2.9,0,2.9];
const setFly=L=>.45+L.t*.55; // pasın uçuş süresi (oyun sn)
/* rakip blokçular B (x listesi) iken bu hücumun önüne kaç kişi yetişir (0 = boş file) */
function laneBlk(st,B,L){const r=st.sp*L.t*.5+.35;return Math.min(3,B.filter(x=>Math.abs(x-L.x)<=r).length)}
/* blokçular bir adım: lane çizildiyse oraya kayarlar; bırakıldıktan sonra hızlanırlar */
function setBlockStep(st,B,lane,out,dt){
  const L=lane&&st.lanes.find(l=>l.id===lane),v=(out?2.5:1.45)*dt;
  return B.map((x,i)=>{const tg=L?SET_BASE[i]+clamp(L.x-SET_BASE[i],-1.7,1.7)*(i===1?1:.45):st.blockers[i].x;return x+clamp(tg-x,-v,v)});
}
function setSetup(o){
  const d=clamp(o.diff,-30,40),netH=netHeightOf(o.fem);
  // rakip blokçular (bizden bakınca: −x sol): okudukları tarafa kayarlar
  const lean=pick(["L","M","R",null]);
  const B=SET_BASE.map((x,i)=>({x:x+(lean==="L"?-.9:lean==="R"?.9:0)*(i===1?1.2:.6)+rnd(-.25,.25)}));
  if(lean==="M")B[0].x+=.7,B[2].x-=.7;
  const pg=o.pass!=null?passGrade(o.pass):null;
  const recv=o.recv!=null?o.recv:pg?pg==="A":Math.random()<.72-Math.max(0,d)*.004; // iyi karşılama → orta oyuncu ve pipe açık
  const st={kind:"pas",o,netH,blockers:B,lean,recv,sp:3.6+Math.max(0,d)*.02,window:.16+o.stat*.0012,arrive:recv?1.15:1.35};
  st.lanes=SET_LANES.map(L=>({...L,blk:laneBlk(st,B.map(b=>b.x),L)}));
  if(!recv)st.lanes.forEach(l=>{if(l.id==="M")l.off=true});
  if(pg==="C")st.lanes.forEach(l=>{if(l.id==="B")l.off=true}); // kötü manşette arka alan (pipe) da kapalı
  return st;
}
/* FAZ 11 – pas renk göstergesi: v 0 (kırmızı) … 1 (yeşil); basılı tutarken hızla gidip gelir.
   Bırakıldığı andaki renk pasın başarı şansıdır: yeşil %100, sarı→turuncu %60→%10 (kademeli), kırmızı %1. */
const SET_GREEN=.85,SET_RED=.15,SET_COL={r:"#ff3b3b",o:"#ff8c1a",y:"#ffd23f",g:"#35e07a"};
function setBand(v){return v>=SET_GREEN?"g":v>=.5?"y":v>=SET_RED?"o":"r"}
function setChance(v){return v>=SET_GREEN?1:v<SET_RED?.01:.10+(v-SET_RED)/(SET_GREEN-SET_RED)*.50}
/* tam tur (kırmızı→yeşil→kırmızı) süresi: yetenek yükseldikçe biraz yavaşlar */
function setCyclePeriod(o){o=o||{};return clamp(.95+(o.stat||50)*.006,1,1.6)*(o.clutch?.9:1)*(o.tut?1.3:1)}
/* inp: {lane: "L"|"M"|"R"|"B"|null, v (göstergenin bırakıldığı yer), p (başarı şansı), B: blokçuların x yerleri} */
function setResolve(st,inp){
  const open=st.lanes.filter(l=>!l.off),L=open.find(l=>l.id===inp.lane)||pick(open),B=inp.B||st.blockers.map(b=>b.x);
  const blk=laneBlk(st,B,L),k=st.o.stat/99,v=inp.v||0,p=inp.p!=null?inp.p:setChance(v),band=setBand(v),ok=!!inp.lane&&Math.random()<p;
  const q=ok?clamp(.5+[.42,.36,.2,.08][blk]+(band==="g"?.14:.04),0,1):clamp(.32-blk*.07,.08,.35);
  const fin=(r,type,text,extra={})=>Object.assign({q,tq:ok?1:0,chance:p,band,lane:{...L,blk},blk},{r,type,text},extra),bn=["boş fileye","tek bloğa karşı","ikili bloğa karşı","üçlü bloğa karşı"][blk];
  if(!inp.lane)return fin("rally","poor","Hücumcu seçmedin, top rastgele havalandı.",{err:true,q:.2});
  if(!ok&&band==="r")return fin("lose","double","Kırmızıda bıraktın: çift vuruş! Hakem düdüğü çaldı.",{err:true});
  if(!ok)return fin("rally","poor",`Pas kaçtı (şans %${Math.round(p*100)}), ${L.n} ${bn} zorlandı.`,{score:1});
  // iyi pas doğrudan sayı getirir: smaççı vurur ve bitirir
  if(Math.random()<clamp((q-.5)*1.05+k*.12-Math.max(0,st.o.diff)*.004,0,.74))return fin("point",q>.8?"perfect":"good",`${L.n} ${bn} vurdu, top yerde!`,{score:q>.8?2.6:1.8});
  if(q>.8)return fin("rally","perfect",`Milimetrik pas! ${L.n} ${bn} vurdu.`,{score:2.2});
  return fin("rally","good",`Güzel pas, ${L.n} ${bn} vurdu.`,{score:1.4});
}
function setBotInput(st,k){
  const open=st.lanes.filter(l=>!l.off),sorted=open.slice().sort((a,b)=>a.blk-b.blk),lane=Math.random()<.3+k*.55?sorted[0].id:pick(open).id;
  let B=st.blockers.map(b=>b.x);const read=rnd(.1,.75)*(1.15-k*.7);for(let t=0;t<read;t+=.05)B=setBlockStep(st,B,lane,false,.05);
  const v=clamp(1-Math.abs(gauss())*(1.15-k)*.45,0,1);
  return{lane,te:0,v,p:setChance(v),B};
}

/* ---------- Bot: smaç/servis hedef seçimi (beklenen değer) ---------- */
function shotBotInput(st,k){
  let best=null;
  const xs=[-4,-2.8,-1.4,0,1.4,2.8,4],zs=st.serve?[-8.4,-7,-5.2,-3.4,-1.8]:[-8.3,-6.6,-4.8,-3,-1.6],ps=[.22,.5,.8];
  for(const p of ps)for(const tx of xs)for(const tz of zs){
    let ev=0;for(let i=0;i<4;i++){const r=shotResolve(st,{power:clamp(p+gauss()*(1-k)*.2,0,1),tx:tx+gauss()*(1-k)*1.1,tz:tz+gauss()*(1-k)*1.1,curve:0});ev+=r.r==="point"?1:r.r==="rally"?(r.q||.5)*.5:-.3}
    if(!best||ev>best.ev)best={ev,p,tx,tz};
  }
  const panic=Math.random()<(1-k)*.25,nz=st.serve?.75:1.1;
  return{power:clamp((panic?rnd(0,st.serve?.8:1):best.p)+gauss()*(1-k)*.2,0,1),tx:best.tx+gauss()*(1-k)*nz,tz:best.tz+gauss()*(1-k)*nz,curve:0,gt:rnd(0,.15)};
}

/* ---------- Tek hareket → vuruş ----------
   Smaç: uzun ve hızlı çizgi = sert, yavaş = kontrollü, kısa ya da kavisli = plase.
   Servis: FLOAT güvenli ve süzülür, ZIPLA sert; çizgi hızı gücü, kavis falsoyu belirler. v: ekran boyu/sn, c: eğrilik −1..1 */
function serveType(st,type){st.type=type;st.cy=st.netH+(type==="jump"?.9:.55)}
/* fileye takılacak kadar kısa hedefte vuruş kendiliğinden yumuşar (kısa çizgi = plase) */
function softenShort(st,i){if(!st.serve)for(const p of [.6,.2]){if(i.power>p&&shotPreview(st,i).net)i.power=p}return i}
function swipePower(st,v,c,type){
  if(st.serve)return type==="jump"?clamp(.68+v*.2,.7,.9):clamp(.27+v*.28,.27,.62);
  return Math.abs(c)>.55?.2:clamp(.48+v*.42,.52,.9);
}
const SHOT_N={tip:"Plase",ctrl:"Kontrollü",hard:"Sert",over:"Tam güç"};

/* ---------- Ortak giriş ---------- */
function momentSetup(k,o){
  if(k==="smac"||k==="servis")return shotSetup(k,o);
  if(k==="blok")return blockSetup(o);
  if(k==="defans")return digSetup(o);
  return setSetup(o);
}
function momentResolve(st,inp){
  if(st.kind==="smac"||st.kind==="servis")return shotResolve(st,inp);
  if(st.kind==="blok")return blockResolve(st,inp);
  if(st.kind==="defans")return digResolve(st,inp);
  return setResolve(st,inp);
}
function momentBotInput(st,k){
  if(st.kind==="smac"||st.kind==="servis")return shotBotInput(st,k);
  if(st.kind==="blok")return blockBotInput(st,k);
  if(st.kind==="defans")return digBotInput(st,k);
  return setBotInput(st,k);
}
/* test botu (testharness) ve otomatik simülasyon için: k becerisiyle bir an oyna */
function botMoment(kind,o,k){
  const st=momentSetup(kind,momentOpts(kind,{stat:o.stat,diff:o.diff,clutch:o.clutch}));
  const R=momentResolve(st,momentBotInput(st,k));
  return{r:R.r,q:R.q!=null?R.q:R.r==="point"?1:R.r==="rally"?.5:0,text:R.text,err:!!R.err,score:R.score||1,type:R.type};
}
