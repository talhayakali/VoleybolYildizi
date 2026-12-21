/* =====================================================================
   FAZ 9 – OYUNCU GÖRÜNÜMÜ (S.look): ten, saç rengi/stili, forma no, ayakkabı
   3D portrede, ve maç sahnesinde kullanılır.
   WebGL yoksa basit SVG figür gösterilir.
   ===================================================================== */
function lookSVG(lk,w=150,h=190){
  const [c1,c2]=typeof teamColors==="function"&&S?teamColors(myTeam().n):["#e30a17","#ffffff"];
  const sk=SKIN_T[lk.skin],hc=HAIR_C[lk.hair],sh=SHOE_C[lk.shoe],hs=lk.hs;
  const hair=hs===5?"":hs===1?`<path d="M48 30a17 15 0 0 1 34 0v-2a17 17 0 0 0-34 0z" fill="${hc}" opacity=".7"/>`:
    `<path d="M46 34a19 19 0 0 1 38 0c0-4-2-7-4-9c-4-6-26-6-30 0c-2 2-4 5-4 9z" fill="${hc}"/>`+
    (hs===2?`<circle cx="65" cy="13" r="7" fill="${hc}"/>`:hs===3?`<path d="M80 28q10 8 6 26q-6-10-8-20z" fill="${hc}"/>`:hs===4?`<g fill="${hc}"><circle cx="50" cy="24" r="7"/><circle cx="62" cy="18" r="8"/><circle cx="74" cy="20" r="8"/><circle cx="82" cy="28" r="6"/></g>`:hs===6?`<g fill="${hc}"><circle cx="84" cy="40" r="5"/><circle cx="87" cy="48" r="4.6"/><circle cx="88" cy="56" r="4"/><circle cx="88" cy="63" r="3"/></g>`:hs===7?`<path d="M46 30l-2-10 8 4 3-10 8 7 6-9 5 10 9-5-1 13z" fill="${hc}"/>`:hs===8?`<path d="M46 32q-4 14 0 26l7-2q-3-12-1-24zM84 32q4 14 0 26l-7-2q3-12 1-24z" fill="${hc}"/>`:"");
  return`<svg viewBox="0 0 130 190" width="${w}" height="${h}" class="lsvg">
    <ellipse cx="65" cy="184" rx="34" ry="5" fill="rgba(0,0,0,.45)"/>
    <rect x="50" y="120" width="12" height="52" rx="5" fill="${sk}"/><rect x="68" y="120" width="12" height="52" rx="5" fill="${sk}"/>
    <rect x="46" y="168" width="18" height="10" rx="4" fill="${sh}"/><rect x="66" y="168" width="18" height="10" rx="4" fill="${sh}"/>
    <rect x="47" y="104" width="36" height="24" rx="5" fill="${c2}"/>
    <rect x="28" y="60" width="11" height="44" rx="5" fill="${sk}" transform="rotate(12 33 60)"/><rect x="91" y="60" width="11" height="44" rx="5" fill="${sk}" transform="rotate(-12 96 60)"/>
    <rect x="27" y="59" width="13" height="20" rx="5" fill="${c2}" transform="rotate(12 33 60)"/><rect x="90" y="59" width="13" height="20" rx="5" fill="${c2}" transform="rotate(-12 96 60)"/><path d="M42 56h46l6 12-8 4v38H44V72l-8-4z" fill="${c1}"/><path d="M42 56h46l-4 6H46z" fill="${c2}"/>
    <text x="65" y="98" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="26" fill="${c2}">${lk.num}</text>
    <rect x="59" y="46" width="12" height="12" fill="${sk}"/><circle cx="65" cy="36" r="16" fill="${sk}"/>${hair}</svg>`;
}
function lookPortrait(w=260,h=320){
  const url=typeof a3portrait==="function"?a3portrait(w,h):null;
  return url?`<img src="${url}" alt="">`:lookSVG(myLook(),Math.round(w*.55),Math.round(h*.6));
}
async function lookEditor(first){
  return new Promise(res=>{
    const L=Object.assign({},myLook());
    const o=modal(`<h2>${icon("shirt")} Görünümün</h2>${first?`<p class="dim small">Sahada seni böyle görecekler. Sonra Ev → Durum'dan değiştirebilirsin.</p>`:""}
      <div class="lk"><div class="lk-por" id="lk_p"></div><div class="lk-f" id="lk_f"></div></div>
      <div class="row"><button class="gy" id="lk_r">${icon("dice")} Rastgele</button><button class="go" id="lk_ok">${icon("check")} Kaydet</button></div>`,"lkm");
    const rows=[["skin","Ten",SKIN_T.map((c,i)=>[i,`<i class="sw" style="background:${c}"></i>`])],
      ["hair","Saç rengi",HAIR_C.map((c,i)=>[i,`<i class="sw" style="background:${c}"></i>`])],
      ["hs","Saç stili",HAIR_S.map((n,i)=>[i,`<span>${n}</span>`])],
      ["shoe","Ayakkabı",SHOE_C.map((c,i)=>[i,`<i class="sw" style="background:${c}"></i>`])]];
    let tmr=0;
    const por=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const prev=S.look;S.look=L;o.querySelector("#lk_p").innerHTML=lookPortrait(220,270);S.look=prev},60)};
    const draw=()=>{
      o.querySelector("#lk_f").innerHTML=rows.map(([k,n,opts])=>`<div class="lk-r"><small>${n}</small><div class="lk-o">${opts.map(([v,h])=>`<button class="lk-b ${L[k]===v?"on":""}" data-k="${k}" data-v="${v}" aria-label="${n} ${v+1}">${h}</button>`).join("")}</div></div>`).join("")+
        `<div class="lk-r"><small>Forma numarası</small><div class="lk-n"><button class="gy sm" data-n="-1">−</button><b>${L.num}</b><button class="gy sm" data-n="1">+</button></div></div>`;
      o.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{L[b.dataset.k]=+b.dataset.v;snd("tick");draw();por()});
      o.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{L.num=((L.num-1+ +b.dataset.n+99)%99)+1;snd("tick");draw();por()});
    };
    draw();por();
    o.querySelector("#lk_r").onclick=()=>{L.skin=ri(0,SKIN_T.length-1);L.hair=ri(0,HAIR_C.length-1);L.hs=ri(0,HAIR_S.length-1);L.shoe=ri(0,SHOE_C.length-1);L.num=ri(1,99);snd("tick");draw();por()};
    o.querySelector("#lk_ok").onclick=()=>{S.look=L;checkAch();save();snd("coin");o.remove();res(L)};
  });
}
