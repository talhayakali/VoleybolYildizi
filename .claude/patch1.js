const fs=require("fs");
function rep(f,a,b){let s=fs.readFileSync(f,"utf8");if(!s.includes(a)){console.log("BULUNAMADI:",f,a.slice(0,70));return}s=s.replace(a,b);fs.writeFileSync(f,s);console.log("ok",f)}
rep("src/core.js","function fixStats(){","function hypeScale(h){return h<20?1:h<40?.65:h<60?.45:h<80?.3:.2}\nfunction fixStats(){if(S._hp!==undefined&&S.hype>S._hp)S.hype=S._hp+(S.hype-S._hp)*hypeScale(S._hp);");
rep("src/core.js","S.energy=clamp(S.energy,0,S.maxE)}","S.energy=clamp(S.energy,0,S.maxE);S._hp=S.hype}");
rep("src/core.js","if(s.hype>15)s.hype-=.6;","if(s.hype>12)s.hype-=.4+s.hype*.02;[\"hoca\",\"takim\",\"taraftar\",\"aile\",\"milli\"].forEach(k=>{if(s.rel[k]>70)rel(k,-(s.rel[k]-70)*.1,1)});");
rep("src/match.js","const energyPen=(S.energy-60)/300,moodB=(S.mood-50)/500","const energyPen=(S.energy-60)/450,moodB=(S.mood-50)/800");
rep("src/match.js","const g=(r>=8.5?.8:.4)*(S.st[k]<70?1:.5)","const g=(r>=8.5?.35:.15)*(S.st[k]<70?1:.5)");
rep("src/season.js","S.age<=20?rnd(1,2.6):S.age<=24?rnd(.4,1.4)","S.age<=20?rnd(.6,1.8):S.age<=24?rnd(.3,1.1)");
rep("src/core.js","hy:2+tier*2","hy:1+tier");
rep("src/screens.js","const g=1.5*(S.items.telf?1.2:1)","const g=1*(S.items.telf?1.2:1)");
