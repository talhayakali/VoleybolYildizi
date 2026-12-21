// vendor/fonts.css üretir (base64 gömülü woff2, internetsiz çalışır):  node vendor/build-fonts.mjs
// Gerekenler: npm install @fontsource/barlow @fontsource/barlow-condensed   (SIL Open Font License 1.1)
import fs from "fs";import path from "path";import {createRequire} from "module";import {fileURLToPath} from "url";
const require=createRequire(import.meta.url);
const OUT=process.env.OUT||fileURLToPath(new URL("./fonts.css",import.meta.url));
const R={latin:"U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  "latin-ext":"U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"};
const faces=[["barlow","Barlow",500,"normal"],["barlow","Barlow",700,"normal"],["barlow-condensed","Barlow Condensed",600,"normal"],["barlow-condensed","Barlow Condensed",800,"normal"],["barlow-condensed","Barlow Condensed",800,"italic"]];
let css="/* Barlow & Barlow Condensed – SIL Open Font License 1.1 (c) The Barlow Project Authors. Bkz. ASSETS_LISANS.md */\n";
for(const [pkg,fam,w,st] of faces)for(const sub of ["latin","latin-ext"]){
  const f=path.join(path.dirname(require.resolve(`@fontsource/${pkg}/package.json`)),"files",`${pkg}-${sub}-${w}-${st}.woff2`);
  css+=`@font-face{font-family:"${fam}";font-style:${st};font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(f).toString("base64")}) format("woff2");unicode-range:${R[sub]}}\n`;
}
fs.writeFileSync(OUT,css);console.log("fonts.css",Math.round(css.length/1024),"KB");
