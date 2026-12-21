"use strict";
/* =========================================================
   MİNİ OYUNLAR
   timing  – gidip gelen çubuğu yeşil bölgede durdur
   reflex  – sahada beliren hedeflere hızla dokun
   mash    – süre dolana kadar olabildiğince hızlı dokun
   shotGame– vuruş noktası + yön + falso + güç (smaç / servis)
   Hepsi 0..1 arası kalite (shotGame ise sonuç nesnesi) döndürür.
   ========================================================= */

/* hard: antrenmanda yetenek yükseldikçe zorlaşır; maçta rakip gücü (diff) zorlaştırır */
function timing(title,desc,{stat=50,diff=0,training=false,clutch=false}={}){
  return new Promise(res=>{
    let zw=training?clamp(.30-stat/99*.2,.075,.3):clamp(.12+stat/99*.16-diff*.0012-(clutch?.03:0),.07,.32);
    const perfect=zw*.3;
    const o=modal(`<h2>${title}</h2>${clutch?`<div class="banner">⚡ KRİTİK AN ⚡</div>`:""}<p class="dim">${desc}</p>
      <div class="tbar"><div class="zone" style="left:${(.5-zw/2)*100}%;width:${zw*100}%"></div><div class="zone p" style="left:${(.5-perfect/2)*100}%;width:${perfect*100}%"></div><div class="mk" id="mk"></div></div>
      <button class="w" style="padding:22px;font-size:20px" id="hit">⚡ ŞİMDİ!</button>`);
    const mk=o.querySelector("#mk");let p=Math.random()<.5?0:1,d=p?-1:1,done=false;
    const sp=training?(1+stat/99*1.1):(1.05+diff*.012+rnd(0,.4)+(clutch?.25:0));let last=performance.now();
    function f(t){if(done||!o.isConnected)return;const dt=Math.min(.05,(t-last)/1000);last=t;p+=d*sp*dt;
      if(p>=1){p=1;d=-1}if(p<=0){p=0;d=1}mk.style.left=`calc(${p*100}% - 3px)`;requestAnimationFrame(f)}
    requestAnimationFrame(f);
    const hit=()=>{if(done)return;done=true;const dist=Math.abs(p-.5);
      const q=dist<=perfect/2?1:dist<=zw/2?.9-(dist-perfect/2)/(zw/2-perfect/2)*.25:clamp(.6-(dist-zw/2)*2.4,0,.6);
      snd(q>=.95?"point":q>=.6?"hit":"bad");
      o.querySelector("#hit").textContent=q>=.95?"🔥 MÜKEMMEL!":q>=.65?"✅ İYİ":q>=.3?"😐 Eh işte":"❌ KAÇTI";
      setTimeout(()=>{o.remove();res(q)},450)};
    o.querySelector("#hit").onpointerdown=hit;
  });
}

function reflex(title,desc,{stat=50,diff=0,training=false,count=5,clutch=false}={}){
  return new Promise(res=>{
    const win=training?clamp(1.25-stat/99*.7,.5,1.25):clamp(.75+stat/99*.55-diff*.006-(clutch?.1:0),.45,1.3);
    const o=modal(`<h2>${title}</h2>${clutch?`<div class="banner">⚡ KRİTİK AN ⚡</div>`:""}<p class="dim">${desc}</p>
      <div class="row dim"><span id="rx_c">0/${count}</span><span>Süre: ${win.toFixed(2)} sn</span></div>
      <div class="reflex" id="rx"></div><p class="dim" style="text-align:center" id="rx_s">Hazır ol...</p>`);
    const A=o.querySelector("#rx");let n=0,hits=0,score=0,tmr=null;
    async function next(){
      if(n>=count){o.remove();res(clamp(score/count,0,1));return}
      n++;o.querySelector("#rx_c").textContent=`${n}/${count}`;
      await sleep(rnd(250,700));if(!o.isConnected)return;
      const t=document.createElement("div");t.className="tg";t.style.left=rnd(12,88)+"%";t.style.top=rnd(15,85)+"%";A.appendChild(t);
      const t0=performance.now();let got=false;
      t.onpointerdown=e=>{e.stopPropagation();if(got)return;got=true;clearTimeout(tmr);const el=(performance.now()-t0)/1000;
        const q=clamp(1-el/win*.5,.5,1);score+=q;hits++;snd("hit");o.querySelector("#rx_s").textContent=q>.85?"⚡ Işık hızı!":"✅ Yakaladın";t.remove();next()};
      tmr=setTimeout(()=>{if(got)return;got=true;t.remove();snd("bad");o.querySelector("#rx_s").textContent="❌ Kaçtı!";next()},win*1000);
    }
    A.onpointerdown=()=>{score-=.15;o.querySelector("#rx_s").textContent="Iska! (-)"};
    next();
  });
}

function mash(title,desc,{stat=50,training=true}={}){
  return new Promise(res=>{
    const target=Math.round(22+stat*.32),dur=5;
    const o=modal(`<h2>${title}</h2><p class="dim">${desc}</p>
      <div class="row"><span>Hedef: <b>${target}</b></span><span id="ms_t">${dur.toFixed(1)} sn</span></div>
      <div class="bar e" style="height:18px;margin:10px 0"><div id="ms_b" style="width:0%"></div></div>
      <button class="w gr" style="padding:44px 10px;font-size:26px" id="ms">👊 BAS!</button>`);
    let c=0,t0=0,done=false;const b=o.querySelector("#ms");
    b.onpointerdown=()=>{if(done)return;if(!t0){t0=performance.now();tick()}c++;snd("tick");o.querySelector("#ms_b").style.width=Math.min(100,c/target*100)+"%";b.textContent=c};
    function tick(){if(done)return;const el=(performance.now()-t0)/1000;o.querySelector("#ms_t").textContent=Math.max(0,dur-el).toFixed(1)+" sn";
      if(el>=dur){done=true;const q=clamp(c/target,0,1.1);b.textContent=q>=1?"🔥 HEDEF AŞILDI!":`${c} / ${target}`;setTimeout(()=>{o.remove();res(Math.min(1,q))},700);return}requestAnimationFrame(tick)}
  });
}

/* Smaç/servis vuruşu artık moments3d.js içindeki shotGame/playShot (güç çubuğu + çizgi nişanı). */
