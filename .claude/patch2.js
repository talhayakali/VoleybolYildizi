const fs=require("fs");
function rep(f,a,b){let s=fs.readFileSync(f,"utf8");if(!s.includes(a)){console.log("BULUNAMADI:",f,a.slice(0,70));return}s=s.replace(a,b);fs.writeFileSync(f,s);console.log("ok",f)}
// maaş tavanı
rep("src/core.js","function salaryFor(team,o=ovr()){","function salCap(team){return Math.round(team.sal*(1.5+starLv()*.2)*(S.staff.men?1.15:1))}\nfunction salaryFor(team,o=ovr()){");
rep("src/screens.js","S.contract.sal=Math.round(old*m/50)*50;","S.contract.sal=Math.max(old,Math.min(Math.round(old*m/50)*50,salCap(myTeam())));if(S.contract.sal===old){S.contract.sal=old;await msg(\"💼 Tavan\",`Kulübün bütçesi bu pozisyon için en fazla ${fmt(old)} ödeyebiliyor. Daha fazlası için daha büyük bir kulübe transfer olmalısın!`);save();render();return}");
rep("src/season.js","const renew={sal:Math.round(Math.max(S.contract.sal,salaryFor(cur,o))*rnd(1.05,1.2)/50)*50,yrs:ri(1,3)};","const renew={sal:Math.max(S.contract.sal,Math.min(Math.round(Math.max(S.contract.sal,salaryFor(cur,o))*rnd(1.05,1.2)/50)*50,salCap(cur))),yrs:ri(1,3)};");
// rakipler yıldıza özel önlem alır
rep("src/match.js","const diff=clamp(m.opS-m.myS,-30,40);","const starAdj=m.type===\"milli\"?0:Math.max(0,starLv()-2)*1.5;\n  const diff=clamp(m.opS+starAdj-m.myS,-30,40);");
