// Tarayıcı turu (Playwright): menü → yeni kariyer → maç → kritik anlar → maç sonu → haftalık güncelleme → ekranlar.
// Kullanım:  node .claude/gez.js [etiket] [--maç=2] [--3d=1] [--fps]
// Gerekenler: npm install (playwright-core). Tarayıcı olarak makinedeki Microsoft Edge kullanılır (channel "msedge");
// yoksa PW_CHROME=<chrome.exe yolu> verilebilir. Ekran görüntüleri .claude/shots/ içine yazılır.
"use strict";
const path=require("path"),fs=require("fs");
let pw;try{pw=require("playwright-core")}catch(e){try{pw=require(process.env.PW_MODULE||"playwright")}catch(e2){console.error("playwright-core bulunamadı: önce `npm install` çalıştırın (ya da PW_MODULE ile yolunu verin).");process.exit(2)}}
const ROOT=path.join(__dirname,".."),SHOTS=path.join(__dirname,"shots");
const args=process.argv.slice(2),tag=(args.find(a=>!a.startsWith("--"))||"tur");
const opt=k=>{const a=args.find(x=>x.startsWith("--"+k));return a?(a.split("=")[1]??"1"):null};
const MATCHES=+(opt("maç")||1),USE3D=opt("3d")!=="0",FPS=!!opt("fps"),SCREENS=opt("ekran")!=="0";
fs.mkdirSync(SHOTS,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const browser=await pw.chromium.launch({channel:process.env.PW_CHROME?undefined:"msedge",executablePath:process.env.PW_CHROME||undefined,headless:opt("göster")?false:true,
    args:["--ignore-gpu-blocklist","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"]});
  const ctx=await browser.newContext({viewport:{width:412,height:915},deviceScaleFactor:1,hasTouch:true,isMobile:false});
  const page=await ctx.newPage();
  const errors=[],logs=[];
  page.on("pageerror",e=>errors.push("pageerror: "+e.message+"\n"+(e.stack||"").split("\n").slice(0,4).join("\n")));
  page.on("console",m=>{if(m.type()==="error")errors.push("console.error: "+m.text());else if(/\[gez\]|FPS|3D/.test(m.text()))logs.push(m.text())});
  await page.addInitScript(([u3,ses,hz])=>{try{if(!ses)localStorage.setItem("vs_mute","1");localStorage.setItem("vs_speed",hz||"1");if(!u3)localStorage.setItem("vs_3d","0")}catch(e){}},[USE3D,!!opt("ses"),opt("hız")]);
  await page.goto("file:///"+path.join(ROOT,"index.html").replace(/\\/g,"/"));
  await sleep(900);
  const shot=async n=>{const f=path.join(SHOTS,`${tag}_${n}.png`);await page.screenshot({path:f});console.log("  📸 "+path.relative(ROOT,f))};
  /* kritik anı yeni hareketlerle oynar: smaç/servis yukarı çiz, blok sürükle-bırak, manşet sürükle, pas çiz-bekle-bırak */
  const warn=()=>page.evaluate(()=>(document.querySelector(".m3-warn.on")||{}).textContent||""),phase=()=>page.evaluate(()=>window.__mom&&window.__mom.phase);
  const playMom=async(m,mid)=>{const a=m.aim||[206,420];
    if(m.kind==="smac"||m.kind==="servis"){const dy=a[3]!=null?a[3]:-160,x0=a[3]!=null?206:a[0],y0=a[3]!=null?760:a[1]+160;await page.mouse.move(x0,y0);await page.mouse.down();await sleep(60);
      for(let s=1;s<=8;s++){await page.mouse.move(x0+(a[2]||0)*s/8,y0+dy*s/8);await sleep(30)}if(mid)await mid();await page.mouse.up();return}
    const y=m.kind==="blok"?700:640;await page.mouse.move(206,y);await page.mouse.down();await page.mouse.move(a[0],a[1],{steps:6});await sleep(120);if(mid)await mid();
    const t0=Date.now();while(Date.now()-t0<14000){if(await phase()!=="input")break;const w=await warn();if(m.kind!=="defans"&&/bırak$|Zıpla!/i.test(w))break;await sleep(25)}await page.mouse.up()};
  const seen=new Set();const once=async(k,n)=>{if(seen.has(k))return;seen.add(k);await shot(n||k)};
  await shot("01_menu");
  // yeni kariyer
  await page.evaluate(()=>{try{localStorage.removeItem("vs_save")}catch(e){}});
  await page.reload();await sleep(800);
  if(await page.$("#nm"))await page.fill("#nm","Deniz Kaya");
  if(await page.$("#ps"))await page.selectOption("#ps",{index:+((args.find(a=>a.startsWith("--poz="))||"--poz=0").split("=")[1])}).catch(()=>{});
  await page.click("#go");await sleep(400);
  // giriş diyalogları
  for(let i=0;i<12;i++){if(await page.$("#lk_ok")){await page.click("#lk_r");await sleep(400);await shot("02b_gorunum");await page.click("#lk_ok");await sleep(300);continue}
    if(await page.$("#tt_skip")){const N=opt("ogretici")?9:1;for(let k=0;k<N;k++){await sleep(700);await shot("02c_ogretici_"+(k+1));if(N>1){await page.click("#tt_go");let last=null;const t0=Date.now();while(Date.now()-t0<60000){const m=await page.evaluate(()=>window.__mom?{kind:__mom.kind,phase:__mom.phase,aim:__mom.aim||null,id:__mom.id}:null);
          if(!m&&last)break;if(m)last=m;if(m&&m.phase==="choose"){await sleep(300);await page.dispatchEvent('.sv-ch button[data-t="float"]',"pointerdown").catch(()=>{});await sleep(250)}else if(m&&m.phase==="input"){await playMom(m);await sleep(300)}else await sleep(100)}
          await sleep(300);await shot("02d_ogretici_sonuc_"+(k+1));await page.click("#tt_next");await sleep(300);if(!await page.$("#tt_skip"))break}}
      if(await page.$("#tt_skip"))await page.click("#tt_skip");await sleep(300);continue}
    const ok=await page.$(".overlay #ok, .overlay button.w");if(!ok)break;if(i===0)await shot("02_hosgeldin");await ok.click();await sleep(250)}
  await sleep(500);await shot("03_ev");
  // ekran turu
  if(SCREENS){
    const tabs=await page.evaluate(()=>typeof TOUR_SCREENS!=="undefined"?TOUR_SCREENS:[]);
    for(const t of tabs){await page.evaluate(t=>TOUR_GO(t),t);await sleep(450);await shot("ekran_"+t.replace(/[^a-z0-9_]/gi,"_"))}
    await page.evaluate(()=>typeof TOUR_GO!=="undefined"&&TOUR_GO("ev"));await sleep(300);
  }
  // yan aktiviteler (--akt=plaj,tavla,... ya da --akt=hepsi)
  const AKT=opt("akt");
  if(AKT){
    await page.evaluate(()=>{S.items.araba={c:1};S.spons[SP_CATS[0].k]={n:"Şimşek Enerji",pay:900,left:6,cat:SP_CATS[0].k};S.hype=32;S.c.matches=8;S.age=19;S.energy=S.maxE=140;save();TOUR_GO("aktivite")});
    await sleep(500);await shot("40_aktiviteler");
    const ids=AKT==="1"||AKT==="hepsi"?await page.evaluate(()=>SIDE_ACTS.map(a=>a.id)):AKT.split(",");
    for(const id of ids){
      await page.evaluate(()=>{S.wk={};S.energy=S.maxE;});
      await page.evaluate(id=>{window.__aktDone=false;runSide(id).then(()=>window.__aktDone=true)},id);await sleep(600);
      const t0=Date.now();let n=0,lastMom=null;
      while(Date.now()-t0<300000){
        const st=await page.evaluate(()=>{const mom=window.__mom||null;return{done:window.__aktDone,mom:mom?{kind:mom.kind,phase:mom.phase,aim:mom.aim||null,id:mom.id}:null,
          tv:!!document.querySelector("#tvb"),tvEnd:!!document.querySelector("#tv_ok"),roll:!!document.querySelector("#tv_roll:not([disabled])"),
          can:!!document.querySelector(".tvb .can, .tvb .ck.w.sel"),tg:!!document.querySelector(".tvb .tg"),pist:!!document.querySelector("#ptap"),
          hit:!!document.querySelector("#hit"),rtg:!!document.querySelector(".overlay .tg"),ov:!!document.querySelector(".overlay button")}});
        if(st.done)break;n++;
        if(st.mom){if(st.mom.id!==lastMom){lastMom=st.mom.id}
          if(st.mom.phase==="choose"){await sleep(300);await page.dispatchEvent(`.sv-ch button[data-t="${n%2?"jump":"float"}"]`,"pointerdown").catch(()=>{});await sleep(200);continue}
          if(st.mom.phase==="input"){await once(id+"_mom","41_"+id+"_an");await playMom(st.mom);await sleep(300)}
          else if(st.mom.phase==="result"){await once(id+"_res","42_"+id+"_sonuc");await sleep(150)}else await sleep(150);continue}
        if(st.tv){
          if(n===3)await once(id+"_tv","41_tavla_tahta");
          if(st.tvEnd){await once(id+"_end","42_tavla_son");await page.click("#tv_ok");await sleep(400);continue}
          if(st.tg){await page.evaluate(()=>{const t=[...document.querySelectorAll(".tvb .tg")];t[Math.floor(Math.random()*t.length)].click()});await sleep(200);continue}
          if(st.can){await page.evaluate(()=>{const c=[...document.querySelectorAll(".tvb .can")];if(c.length)c[Math.floor(Math.random()*c.length)].click();else document.querySelector(".tvb .ck.w.sel")?.click()});await sleep(200);continue}
          if(st.roll){await page.click("#tv_roll");await sleep(300);if(n>6&&n<12)await once(id+"_mid","41_tavla_oyun");continue}
          await sleep(250);continue}
        if(st.pist){const txt=await page.evaluate(()=>document.querySelector("#ptap").textContent);
          if(/BİTİR/.test(txt)){await once(id+"_end","42_pist_son");await page.click("#ptap");await sleep(400);continue}
          await sleep(350+Math.random()*700);await page.dispatchEvent("#ptap","pointerdown");if(n===4)await once(id+"_run","41_pist");continue}
        if(st.hit){await once(id+"_hit","41_"+id+"_zaman");await sleep(Math.random()*600);await page.dispatchEvent("#hit","pointerdown");await sleep(500);continue}
        if(st.rtg){await once(id+"_rfx","41_"+id+"_refleks");await page.click(".overlay .tg").catch(()=>{});await sleep(250);continue}
        if(st.ov){const txt=await page.evaluate(()=>document.querySelector(".overlay")?.innerText.slice(0,40)||"");
          await once(id+"_ov"+txt.slice(0,12),"43_"+id+"_"+(n%100));await page.evaluate(()=>{const b=[...document.querySelectorAll(".overlay button")];b[Math.floor(Math.random()*b.length)]?.click()});await sleep(350);continue}
        await sleep(250);
      }
      console.log(`  aktivite ${id}: ${((Date.now()-t0)/1000).toFixed(0)} sn`);
    }
    await page.evaluate(()=>TOUR_GO("aktivite"));await sleep(400);await shot("44_aktiviteler_son");
  }
  // maç(lar)
  for(let mi=0;mi<MATCHES;mi++){
    await page.evaluate(()=>{playNext()});await sleep(500);
    let t0=Date.now(),stage="",lastMom=null,momN=0;
    while(Date.now()-t0<480000){
      const st=await page.evaluate(()=>{
        const mom=window.__mom||null;
        return{mom:mom?{kind:mom.kind,phase:mom.phase,aim:mom.aim||null,id:mom.id}:null,
          rep:!!document.querySelector(".mreport,table.mst"),wk:!!document.querySelector(".wkup,table.wkt"),
          fx:!!document.querySelector(".prem,.fxlist,table.fxt,.msc.big2"),hub:!!document.querySelector(".tabbar,.hbar"),
          ov:!!document.querySelector(".overlay"),stage:!!document.querySelector("#stage,#cv"),
          old:{hit:!!document.querySelector("#hit"),tg:!!document.querySelector(".tg"),bc:!!document.querySelector("#bc"),pw:!!document.querySelector("#pw")},fps:window.__fps||null}});
      if(st.mom){
        if(st.mom.id!==lastMom){lastMom=st.mom.id;momN++;}
        if(st.mom.phase==="choose"){await sleep(250);await once("mom_sec","10_servis_secim");await page.dispatchEvent(`.sv-ch button[data-t="${momN%2?"jump":"float"}"]`,"pointerdown").catch(()=>{});await sleep(200);continue}
        if(st.mom.phase==="input"){
          await once("mom_"+st.mom.kind,`10_an_${st.mom.kind}`);
          await playMom(st.mom,()=>once("mom_"+st.mom.kind+"_aim",`11_nisan_${st.mom.kind}`));
          await sleep(300);
        }else if(st.mom.phase==="result"){await once("res_"+st.mom.kind,`12_sonuc_${st.mom.kind}`);await sleep(150)}
        else await sleep(120);
        continue;
      }
      if(st.old.hit){await once("old_timing","10_an_zamanlama");await page.click("#hit");await sleep(500);continue}
      if(st.old.tg){await once("old_reflex","10_an_refleks");await page.click(".tg").catch(()=>{});await sleep(200);continue}
      if(st.old.bc){await once("old_shot","10_an_vurus");await page.click("#bc");await sleep(300);continue}
      if(st.old.pw){const b=await page.$("#pw");const bb=await b.boundingBox();await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.mouse.down();await sleep(700);await page.mouse.up();await sleep(1300);continue}
      if(st.ov){const ov=await page.$$(".overlay button");if(ov.length){if(stage!=="ov"){stage="ov"}
          const txt=await page.evaluate(()=>document.querySelector(".overlay")?.innerText.slice(0,60)||"");
          if(/Set Bitti|SET/i.test(txt))await once("setbreak"+mi,`15_set_arasi_${mi}`);
          if(/Basın|Gazeteci/i.test(txt))await once("press"+mi,`22_basin_${mi}`);
          await page.evaluate(()=>document.querySelector(".overlay button")?.click());await sleep(300);continue}}
      if(await page.$(".stage3d.rpl")){await once("rpl"+mi,`19_tekrar_${mi}`);await sleep(600);await once("rpl2"+mi,`19_tekrar_b_${mi}`);await sleep(400);continue}
      if(st.rep){if(mi===0&&await page.$("#rp")&&!seen.has("rplbtn")){seen.add("rplbtn");await page.click("#rp");await sleep(700);continue}
        await once("rep"+mi,`20_mac_sonu_${mi}`);await page.evaluate(()=>document.querySelector("#ok")?.click());await sleep(400);continue}
      if(st.wk){await once("wk"+mi,`21_haftalik_${mi}`);await page.evaluate(()=>document.querySelector("#ok")?.click());await sleep(400);continue}
      if(st.fx){await once("fx"+mi,`05_mac_oncesi_${mi}`);await page.evaluate(()=>document.querySelector("#ok")?.click());await sleep(500);continue}
      if(st.stage){await once("stage"+mi,`09_mac_${mi}`);if(FPS&&st.fps)logs.push("FPS "+JSON.stringify(st.fps));await sleep(400);if(Date.now()-t0>25000)await once("stage_late"+mi,`09_mac_ilerle_${mi}`);continue}
      if(st.hub){break}
      {const gen=await page.evaluate(()=>{const b=document.querySelector("#app #ok, #app button.go, #app button.w");if(!b)return null;const t=(document.querySelector("#app h2")||{}).textContent||"";b.click();return t.slice(0,30)});
        if(gen!==null){await once("gen_"+gen,"25_ekran_"+gen.replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/g,"_").slice(0,24));await sleep(400);continue}}
      await sleep(250);
    }
    const inf=await page.evaluate(()=>S?`S${S.season} H${S.week} ${S.lg} sıra ${typeof myRank==="function"?myRank():"?"} • OVR ${ovr()} • ${Object.keys(S.achs).length} başarım • ${Math.round(S.money)}₺ • enerji ${Math.round(S.energy)}`:"");
    console.log(`  maç ${mi+1}: ${momN} kritik an, ${((Date.now()-t0)/1000).toFixed(0)} sn | ${inf}`);
    await sleep(500);await shot(`30_ev_mac${mi+1}`);
  }
  if(MATCHES>3){const a=await page.evaluate(()=>Object.keys(S.achs).join(", "));console.log("  başarımlar: "+a);
    for(const t of ["ev","lig","oduller","aktivite"]){await page.evaluate(t=>TOUR_GO(t),t);await sleep(400);await shot("90_son_"+t)}}
  if(FPS){const f=await page.evaluate(()=>window.__fps||null);console.log("FPS:",JSON.stringify(f))}
  logs.forEach(l=>console.log("  "+l));
  if(errors.length){console.log("\n✖ HATALAR:\n"+errors.join("\n"));await browser.close();process.exit(1)}
  console.log("\n✔ Konsolda hata yok");await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
