// Tanıtım görsellerini derler: yazıları ekler, gerçek oyundan mağaza ekran görüntüleri alır.
// Kullanım: node tools/tanitim/derle.js <veri klasörü> [ekran|kapak]   → tanitim/
const fs=require("fs"),path=require("path"),root=path.resolve(__dirname,"../.."),veri=path.resolve(process.argv[2]),ne=process.argv[3]||"hepsi",out=path.join(root,"tanitim");
const pw=require(path.join(root,"node_modules/playwright-core")),sleep=ms=>new Promise(r=>setTimeout(r,ms)),url=f=>"file:///"+f.replace(/\\/g,"/");
const font=fs.readFileSync(path.join(root,"vendor/fonts.css"),"utf8");
async function yazili(b,ad,w,h,css,html,arka){
  const p=await b.newPage({viewport:{width:w,height:h}}),f=path.join(veri,"_"+ad+".html");
  fs.writeFileSync(f,`<!DOCTYPE html><meta charset="utf-8"><style>${font}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;color:#fff;font-family:"Barlow Condensed";background:url("${arka}") center/cover}h1{font-weight:800;line-height:.86;letter-spacing:-.01em}p{font-family:Barlow;font-weight:500}${css}</style>${html}`);
  await p.goto(url(f));await p.evaluate(()=>document.fonts.ready);await sleep(200);await p.screenshot({path:path.join(out,ad+".png")});await p.close();fs.unlinkSync(f);console.log("hazır:",ad);
}
/* gerçek oyundan 1080×1920 ekran: sayfayı kurar, istenen anda çeker */
async function ekran(b,ad,kur,cek){
  const p=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:3});const err=[];p.on("pageerror",e=>err.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem("vs_mute","1");localStorage.setItem("vs_ogr","2");localStorage.setItem("vs_3d","1")});
  await p.goto(url(path.join(root,"index.html")));await sleep(600);
  await p.evaluate(()=>{setInterval(()=>{A3.failed=false;A3.fps.low=0},300);window.kariyer=(poz,cins)=>{S=newState("Deniz Kaya",cins||"Kadın",poz||"Smaçör");setContract(1000,2);newSeasonTable()}});
  await p.evaluate(kur);await cek(p);await p.screenshot({path:path.join(out,ad+".png")});await p.close();console.log("hazır:",ad,err.length?"HATA "+err[0]:"");
}
const giris=async p=>{for(let i=0;i<400;i++){const f=await p.evaluate(()=>window.__mom&&__mom.phase);if(f==="input")return p.evaluate(()=>__mom.aim);if(f==="choose"){await p.dispatchEvent('.sv-ch button[data-t="jump"]',"pointerdown");await sleep(200)}await sleep(40)}throw new Error("an başlamadı")};
(async()=>{
  fs.mkdirSync(out,{recursive:true});const b=await pw.chromium.launch({channel:"msedge",args:["--ignore-gpu-blocklist"]});const is=[];
  if(ne!=="ekran"){
    is.push(yazili(b,"kapak_1024x500",1024,500,`body:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,14,32,.94) 0,rgba(7,14,32,.8) 30%,rgba(7,14,32,0) 58%)}div{position:absolute;left:56px;top:50%;transform:translateY(-50%)}h1{font-size:122px}h1 b{color:#ffc933;font-weight:800}p{font-size:25px;margin-top:20px;color:#dbe4f5}`,`<div><h1>Voleybol<br><b>Yıldızı</b></h1><p>Kendi voleybol kariyerini oyna</p></div>`,url(path.join(veri,"kapak.png"))));
    is.push(yazili(b,"afis_1080x1920",1080,1920,`body:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,14,32,.75) 0,rgba(7,14,32,0) 34%)}div{position:absolute;left:72px;top:104px}h1{font-size:236px}h1 b{color:#ffc933;font-weight:800}p{font-size:46px;margin-top:30px;color:#dbe4f5}`,`<div><h1>Voleybol<br><b>Yıldızı</b></h1><p>Kendi voleybol kariyerini oyna</p></div>`,url(path.join(veri,"afis.png"))));
    is.push(yazili(b,"ikon_512",512,512,"","",url(path.join(veri,"ikon.png"))));
  }
  await Promise.all(is);
  if(ne!=="kapak"){
    const M=(k,o)=>`(()=>{const o=Object.assign({stat:66,diff:0,opp:"Sivas Yiğitler SK",me:myTeam().n,sb:{a:23,b:22}},${JSON.stringify(o||{})});${k==="smac"||k==="servis"?"playShot":"playMoment3"}("${k}",o)})()`;
    const ciz=async p=>{const a=await giris(p);await p.mouse.move(a[0],a[1]+130);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(a[0]+(a[2]||0)*i/8,a[1]+130-130*i/8);await sleep(15)}};
    const L=[
      ["ekran_1_smac","kariyer();"+M("smac",{lane:"out"}),ciz],
      ["ekran_2_blok","kariyer('Orta Oyuncu','Erkek');"+M("blok",{lane:"out"}),async p=>{const a=await giris(p);await p.mouse.move(180,520);await p.mouse.down();await p.mouse.move(a[0],520,{steps:6});for(let i=0;i<160;i++){if(/bırak$|Zıpla!/i.test(await p.evaluate(()=>(document.querySelector(".m3-warn.on")||{}).textContent||"")))break;await sleep(30)}}],
      ["ekran_3_manset","kariyer('Libero');"+M("defans"),async p=>{const a=await giris(p);await p.mouse.move(180,470);await p.mouse.down();await p.mouse.move(a[0],a[1],{steps:6});await sleep(1500)}],
      ["ekran_4_pas","kariyer('Pasör');"+M("pas"),async p=>{const a=await giris(p);await p.mouse.move(180,470);await p.mouse.down();await p.mouse.move(a[0],a[1],{steps:6});await sleep(500)}],
      ["ekran_5_kariyer","kariyer();TOUR_GO('ev')",async()=>sleep(900)],
      ["ekran_6_plaj","kariyer();setTheme&&a3init();"+M("smac",{theme:"plaj",beach:true}),ciz]];
    for(let i=0;i<L.length;i+=3)await Promise.all(L.slice(i,i+3).map(x=>ekran(b,...x)));
  }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
