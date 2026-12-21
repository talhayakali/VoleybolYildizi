// Kayıt göçü testi: v4 biçiminde bir kariyer yazar, sayfayı yeniden açar ve v5 göçünü doğrular.
// Kullanım: node .claude/goc_testi.js "<proje klasörü>"  (playwright-core gerekir)
const pw=require("playwright-core"),path=require("path");
(async()=>{const b=await pw.chromium.launch({channel:"msedge"});const p=await b.newPage({viewport:{width:412,height:915}});const errs=[];
p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>m.type()==="error"&&errs.push(m.text()));
const url="file:///"+path.join(process.argv[2],"index.html").replace(/\\/g,"/");
await p.goto(url);await new Promise(r=>setTimeout(r,700));
await p.evaluate(()=>{localStorage.setItem("vs_mute","1");const s=newState("Eski Kayıt","Erkek","Pasör");S=s;setContract(salaryFor(myTeam()),2);newSeasonTable();s.week=5;s.money=12345;s.c.matches=20;s.achs={imza:1,ilkmac:1};
  delete s.act;delete s.look;s.v=4;localStorage.setItem("vs_save",JSON.stringify(s))});
await p.reload();await new Promise(r=>setTimeout(r,800));
const btn=await p.$("#cont, #devam, button.go");const t=await p.evaluate(()=>[...document.querySelectorAll("button")].map(b=>b.id+":"+b.textContent.trim()).slice(0,6).join(" | "));console.log("menü:",t);
await p.evaluate(()=>{const b=[...document.querySelectorAll("button")].find(b=>/Devam|Kariyere Devam|Yükle/i.test(b.textContent));b&&b.click()});await new Promise(r=>setTimeout(r,900));
for(let i=0;i<5;i++){const o=await p.$(".overlay button");if(!o)break;await o.click();await new Promise(r=>setTimeout(r,300))}
const r=await p.evaluate(()=>S?{v:S.v,name:S.name,week:S.week,money:S.money,act:JSON.stringify(S.act),look:JSON.stringify(myLook()),achs:Object.keys(S.achs).length,tab:!!document.querySelector(".tabbar")}:null);
console.log("sonuç:",JSON.stringify(r));await p.evaluate(()=>{TOUR_GO("aktivite")});await new Promise(r=>setTimeout(r,400));await p.screenshot({path:path.join(process.argv[2],".claude","shots","goc_v4_v5.png")});
console.log(errs.length?"HATALAR: "+errs.join("\n"):"✔ hata yok");await b.close()})();
