// Tanıtım sahnesi için oyundan poz, top ve doku çıkarır.
// Kullanım: node tools/tanitim/veri.js <çıktı klasörü>
const fs=require("fs"),path=require("path"),root=path.resolve(__dirname,"../.."),out=path.resolve(process.argv[2]||"tanitim_veri");
const pw=require(path.join(root,"node_modules/playwright-core"));
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await pw.chromium.launch({channel:"msedge",args:["--ignore-gpu-blocklist"]}),p=await b.newPage();
  await p.goto("file:///"+path.join(root,"index.html").replace(/\\/g,"/"));await p.waitForTimeout(600);
  const d=await p.evaluate(async()=>{
    localStorage.setItem("vs_mute","1");S=newState("A","Kadın","Smaçör");a3init();buildHall("normal");await new Promise(r=>setTimeout(r,300));
    const poz=(c,t,jh)=>{const P=evalClip(CLIPS[c],t,jh);return{r:P.r,hy:poseHip(P),jy:P.jy}};
    const g=ballGeometry(.115),png=t=>t.image.toDataURL("image/png");
    return{poz:{kol:poz("spike",.98,.85),vur:poz("spike",1.09,.85),blok:poz("block",.6,.62),blok2:poz("block",.5,.55),hazir:poz("idle",0),manset:poz("dig",.34),pas:poz("set",.44)},
      top:{p:[...g.attributes.position.array],c:[...g.attributes.color.array],i:[...g.index.array]},
      doku:{seyirci:png(A3.crowdTex),duvar:png({image:wallTexture(A3.theme).image}),pano:png(A3.adTex),zemin:png({image:floorTexture(A3.theme).image})}};
  });
  for(const k in d.doku){fs.writeFileSync(path.join(out,k+".png"),Buffer.from(d.doku[k].split(",")[1],"base64"));delete d.doku[k]}
  delete d.doku;fs.writeFileSync(path.join(out,"veri.json"),JSON.stringify(d));console.log("veri hazır:",out);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
