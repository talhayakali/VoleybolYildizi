// vendor/three.min.js üretir:  node vendor/build-vendor.mjs   (gerekenler: npm install three esbuild)
import {build} from "esbuild";
import {fileURLToPath} from "url";
const here=p=>fileURLToPath(new URL(p,import.meta.url));
await build({entryPoints:[here("./three-entry.mjs")],bundle:true,minify:true,format:"iife",globalName:"THREE",
  outfile:process.env.OUT||here("./three.min.js"),legalComments:"inline",target:"es2019"});
console.log("vendor/three.min.js hazır");
