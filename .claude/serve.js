// Basit statik sunucu (yalnızca test için)
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p==="/")p="/index.html";
 const f=path.join(root,p);if(!f.startsWith(root)){r.writeHead(403);return r.end()}
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end("404")}
  r.writeHead(200,{"Content-Type":{".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css"}[path.extname(f)]||"application/octet-stream"});r.end(d)})
}).listen(8765,()=>console.log("http://localhost:8765"));
