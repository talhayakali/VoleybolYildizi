// src/arena3d.js içindeki anahtar pozları ve klip zamanlarını Blender betiğine (hareket.py) JSON olarak verir.
// Kullanım: node tools/blender/pozlar.js çıktı.json
const fs=require("fs"),path=require("path"),vm=require("vm");
const s=fs.readFileSync(path.join(__dirname,"../../src/arena3d.js"),"utf8"),al=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const c=vm.createContext({clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
vm.runInContext(al("const BONES=","const HELP_BONES")+al("const both=","/* ---------- Canvas dokuları")+`
this.out={bones:BONES,parent:BONE_PARENT,pos:bonePos(false),clips:Object.fromEntries(Object.entries(CLIPS).map(([k,c])=>[k,{dur:c.dur,loop:c.loop,jump:c.jump,hit:c.hit,keys:c.keys.map(q=>({t:q.t,r:q.p.r,h:poseHip(q.p),g:q.p.g}))}]))}`,c);
fs.writeFileSync(process.argv[2],JSON.stringify(c.out));
