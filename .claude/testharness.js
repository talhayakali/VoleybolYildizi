// Otomatik sezon testi (v3) – tarayıcı gerektirmez.
// Kullanım:  node .claude/testharness.js            → 4 pozisyon × 3 beceri × 5 sezon
//            node .claude/testharness.js 8 Libero 0.6 → 8 sezon, tek pozisyon, tek beceri
// src/ dosyalarını build.sh'taki sırayla Node "vm" içinde çalıştırır. DOM, sahte (Proxy) nesnelerle taklit edilir;
// mini oyunlar ve diyaloglar bot tarafından oynanır. Hata, puan tablosu ve denge özeti yazdırılır.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,"..");
const FILES=(fs.readFileSync(path.join(ROOT,"build.sh"),"utf8").match(/^JS_FILES="([^"]+)"/m)||[,""])[1].split(/\s+/).filter(Boolean);
if(!FILES.length)throw new Error("build.sh içinde JS_FILES bulunamadı");

function fakeEl(){
  const store={style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},children:[],value:"",textContent:"",innerHTML:""};
  return new Proxy(function(){},{
    get(t,k){if(k in store)return store[k];if(k===Symbol.toPrimitive)return()=>"";if(k==="getContext")return()=>fakeCtx();
      if(k==="querySelector"||k==="closest")return()=>fakeEl();if(k==="querySelectorAll"||k==="getElementsByTagName")return()=>[];
      if(k==="getBoundingClientRect")return()=>({left:0,top:0,width:412,height:915,right:412,bottom:915});
      if(k==="isConnected")return false;if(k==="offsetWidth"||k==="clientWidth"||k==="width")return 412;if(k==="offsetHeight"||k==="clientHeight"||k==="height")return 915;
      return typeof k==="string"&&/^(on|add|remove|append|prepend|insert|set|get|focus|blur|click|scroll|animate|replace|before|after|play|pause|request|cancel|dispatch|contains)/.test(k)?()=>fakeEl():undefined},
    set(t,k,v){store[k]=v;return true},apply(){return fakeEl()}});
}
function fakeCtx(){return new Proxy({},{get(t,k){if(k==="measureText")return()=>({width:10});if(k==="createLinearGradient"||k==="createRadialGradient"||k==="createPattern")return()=>({addColorStop(){}});
  if(k==="getImageData")return()=>({data:new Uint8ClampedArray(4)});return typeof k==="string"?(t[k]!==undefined?t[k]:()=>{}):undefined},set(t,k,v){t[k]=v;return true}})}

function makeContext(){
  const mem={};
  const ctx={console,Math,JSON,Date,Promise,Object,Array,String,Number,Boolean,Symbol,Map,Set,WeakMap,Error,RegExp,Uint8Array,Uint8ClampedArray,Float32Array,Int32Array,parseInt,parseFloat,isNaN,isFinite,Intl,
    setTimeout:(f)=>setImmediate(f),clearTimeout(){},setInterval:()=>0,clearInterval(){},
    requestAnimationFrame:(f)=>setImmediate(()=>f(performance.now())),cancelAnimationFrame(){},performance,
    localStorage:{getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>mem[k]=String(v),removeItem:k=>delete mem[k]},
    innerWidth:412,innerHeight:915,devicePixelRatio:2,navigator:{userAgent:"node",vibrate(){}},location:{search:""},
    matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},removeEventListener(){},
    scrollTo(){},getComputedStyle:()=>({}),Image:function(){return fakeEl()},Blob:function(){},URL:{createObjectURL(){return""}},
    AudioContext:undefined,webkitAudioContext:undefined,THREE:undefined,__NODE_TEST__:true};
  ctx.document={querySelector:()=>fakeEl(),querySelectorAll:()=>[],createElement:()=>fakeEl(),createElementNS:()=>fakeEl(),getElementById:()=>fakeEl(),
    body:fakeEl(),head:fakeEl(),documentElement:fakeEl(),addEventListener(){},removeEventListener(){},fonts:{ready:Promise.resolve()},hidden:false};
  ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;
  vm.createContext(ctx);
  for(const f of FILES)vm.runInContext(fs.readFileSync(path.join(ROOT,"src",f+".js"),"utf8"),ctx,{filename:"src/"+f+".js"});
  return ctx;
}

const BOT=fs.readFileSync(path.join(__dirname,"testbot.js"),"utf8");
async function run(pos,skill,seasons){
  const ctx=makeContext();
  ctx.__pos=pos;ctx.__skill=skill;ctx.__seasons=seasons;ctx.__fresh=true;ctx.__diff=process.env.VS_DIFF!=null?+process.env.VS_DIFF:null;
  vm.runInContext(BOT,ctx,{filename:".claude/testbot.js"});
  const t0=Date.now();
  while(!ctx.__res){await new Promise(r=>setImmediate(r));if(Date.now()-t0>120000){return{errs:["ZAMAN AŞIMI (120 sn)"],snap:[],stats:{}}}}
  return ctx.__res;
}

(async()=>{
  const [,,sArg,pArg,kArg]=process.argv;
  const seasons=+sArg||5;
  const poses=pArg?[pArg]:["Smaçör","Pasör","Orta Oyuncu","Pasör Çaprazı","Libero"];
  const skills=kArg?[+kArg]:[.3,.55,.8];
  let fail=0;const sum=[];
  for(const pos of poses)for(const sk of skills){
    const r=await run(pos,sk,seasons);
    const st=r.stats||{};
    const line=`${pos.padEnd(12)} beceri ${sk.toFixed(2)} | ${r.snap.length} sezon | maç ${st.matches||0} G%${st.matches?Math.round(st.wins/st.matches*100):0} | ort.puan ${st.avgRating||"-"} | süre(orta) ~${st.avgMin||"-"} dk | ralli/maç ${st.avgRallies||"-"} | an/maç ${st.avgMoments||"-"} | son: ${r.final?`${r.final.lg} yaş${r.final.age} OVR${r.final.ovr} ${Math.round(r.final.money/1000)}k₺`:"-"}`;
    console.log(line);sum.push(line);
    if(r.snap.length)console.log("   sezonlar: "+r.snap.map(s=>`S${s.season}:${s.lg}#${s.rank}(${s.w}-${s.l})`).join(" "));
    if(st.setScores)console.log("   set skoru örnekleri: "+st.setScores.slice(0,6).join(", ")+` | tie-break oranı %${st.tbPct} | 3-0/3-1/3-2 dağılımı ${st.dist}`);
    if(r.errs.length){fail++;console.log("   HATALAR:\n   "+r.errs.join("\n   "))}
  }
  console.log(fail?`\n✖ ${fail} koşuda hata var`:"\n✔ Tüm koşular hatasız");
  process.exit(fail?1:0);
})();
