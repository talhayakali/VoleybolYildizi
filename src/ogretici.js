/* =====================================================================
   KONTROL ÖĞRETİCİSİ – yeni kariyerde (ve kontroller değiştiği için eski kayıtta bir kez) açılır,
   Ayarlar'dan tekrar oynanabilir. Her hareket: canlı çizim + "Dene" ile gerçek 3D alıştırma.
   Alıştırmalar kolaydır (tut:true): uzun süre, tek blok, sonuç kariyeri etkilemez.
   ===================================================================== */
const TUT_VER="2";
const TUT={
  smac:{n:"Smaç",d:"Oyuncun havada asılı kalır. Parmağını yukarı doğru kaydır ve bırak: çizginin bittiği yere vurur.",
    tips:["Uzun çizgi sert smaçtır","Kısa ya da kavisli çizgi plasedir","Etiketler bloğun açık yerini söyler"],ok:"Top yerde! Smaç böyle vurulur.",no:"Blokun açık tarafına, sahanın içine doğru çiz."},
  servis:{n:"Servis",d:"Önce türü seç: Float güvenli, Zıpla sert ve riskli. Sonra yukarı doğru çek ve bırak.",
    tips:["Ne kadar uzun çekersen top o kadar derine gider","Sağa sola kaydırarak köşe seçersin"],ok:"Servis tamam, top oyunda.",no:"Çizgi kırmızıysa top fileye ya da auta gider. Rengi sarı olana kadar ayarla."},
  blok:{n:"Blok",d:"Parmağını basılı tutup oyuncunu fileye paralel kaydır. Parmağını kaldırdığın an zıplar.",
    tips:["Yerdeki halka durman gereken yerdir","Topun halkası yeşil olunca bırak","Yanında arkadaşın varsa arayı kapat: ikili blok"],ok:"Duvar gibi! Bloğun değdi.",no:"Yerdeki halkaya gir, topun halkası yeşilken bırak."},
  defans:{n:"Manşet",d:"Topun düşeceği yerde bir halka belirir. Oyuncunu sürükleyip halkanın içine sok.",
    tips:["Manşet kendiliğinden gelir, bırakman gerekmez","Halka yeşilse yerin doğru"],ok:"Top pasörün elinde, harika manşet.",no:"Halka belirir belirmez oraya doğru sürükle."},
  pas:{n:"Pas",d:"Basılı tut ve pası vermek istediğin smaççıya doğru çiz. Elinden çıkan çizgi topun gideceği yeri gösterir. Gösterge yeşilken bırak.",
    tips:["Etiketin altında kaç kişilik blok olduğu yazar: boş file rahat, üçlü blok zor","Blok çizdiğin yöne kayar. Son anda yön değiştirirsen yanlış yerde kalır","Gösterge yeşilde %100, sarı ve turuncuda %60–10, kırmızıda %1 tutar"],ok:"Güzel pas, hücum hazır.",no:"Çizgiyi bir smaççının üstüne getir ve gösterge yeşilken bırak."}
};
/* canlı çizim: perspektif saha, oyuncular, parmak ve top (SVG animasyonu) */
function tutArt(k){
  const D="3.4s",an=(a,v,t)=>`<animate attributeName="${a}" values="${v}" keyTimes="${t}" dur="${D}" repeatCount="indefinite"/>`,
    mv=(v,t)=>`<animateTransform attributeName="transform" type="translate" values="${v}" keyTimes="${t}" dur="${D}" repeatCount="indefinite"/>`;
  const man=(x,y,s,c,extra="",up)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="2" rx="13" ry="4" fill="#000" opacity=".28"/><g>${extra}<path d="M-5 0v-18M5 0v-18" stroke="#f3f6fb" stroke-width="5" stroke-linecap="round"/><path d="${up?"M-8 -36-11 -56M8 -36 11 -56":"M-8 -36-13 -22M8 -36 13 -22"}" stroke="#e9b48c" stroke-width="4.5" stroke-linecap="round"/><rect x="-9" y="-41" width="18" height="24" rx="6" fill="${c}"/><circle cx="0" cy="-49" r="7" fill="#e9b48c"/><path d="M-7 -50a7 7 0 0 1 14 0c-4 -3-10 -3-14 0" fill="#33241c"/></g></g>`;
  const me="#ff6a2b",us="#ffb08c",op="#5b7bd6",net=`<g stroke="#fff"><path d="M70 122h200" stroke-width="3"/><path d="M70 150h200M70 131h200M70 140h200" stroke-width=".7" opacity=".5"/><path d="M70 118v44M270 118v44" stroke="#93a5c6" stroke-width="4" stroke-linecap="round"/></g>`,
    ball=(a,x,y,r=8)=>`<g><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#19b7c9" stroke-width="3">${a}</circle></g>`,
    finger=(a,x,y)=>`<g opacity="0"><circle r="17" fill="#fff" opacity=".25"/><circle r="10" fill="#fff"/>${an("opacity",a.o,a.t)}${mv(a.p,a.t)}</g>`,
    trace=(d,t0,t1)=>`<path d="${d}" pathLength="1" fill="none" stroke="#ffd257" stroke-width="5" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="1">${an("stroke-dashoffset","1;1;0;0;0",`0;${t0};${t1};.95;1`)}${an("opacity","1;1;0;0",`0;${t1};${t1+.14};1`)}</path>`,
    ring=(x,y,rx,ry,c,a="")=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="3">${a}</ellipse>`;
  let g="";
  if(k==="smac")g=man(215,112,.62,op)+man(120,104,.62,op)+net+ring(222,92,17,6,"#ffd257",an("opacity","0;0;1;1;0",`0;.2;.3;.8;1`))+man(128,196,1.02,me,"",1)+
    ball(an("cx","140;140;222;228;228","0;.6;.75;.85;1")+an("cy","124;124;92;78;78","0;.6;.75;.85;1")+an("opacity","1;1;1;0;0","0;.75;.86;.9;1"),140,124)+trace("M185 212Q200 150 222 92",.15,.55)+finger({o:"0;1;1;0;0",t:"0;.12;.55;.62;1",p:"185 212;185 212;222 92;222 92;222 92"});
  if(k==="servis")g=man(120,108,.6,op)+man(220,108,.6,op)+man(170,98,.55,op)+net+ring(205,84,15,5,"#ffd257",an("opacity","0;0;1;1;0",`0;.2;.3;.85;1`))+man(150,214,1,me,"",1)+
    ball(an("cx","162;162;190;205;205","0;.6;.72;.86;1")+an("cy","146;146;92;84;84","0;.6;.72;.86;1")+an("opacity","1;1;1;0;0","0;.86;.9;.94;1"),162,146)+trace("M200 214Q203 150 205 90",.15,.55)+finger({o:"0;1;1;0;0",t:"0;.12;.55;.62;1",p:"200 214;200 214;205 90;205 90;205 90"});
  if(k==="blok")g=man(212,120,.72,op,"",1)+ball(an("cx","130;205;205;200;190;190","0;.55;.62;.68;.82;1")+an("cy","70;62;74;84;128;128","0;.55;.62;.68;.82;1")+an("opacity","1;1;1;1;0;0","0;.62;.68;.82;.9;1"),130,70,7)+net+ring(186,172,20,7,"#3fd98a")+man(222,172,.9,us,mv("0 0;0 0;0 -30;0 0;0 0","0;.56;.66;.8;1"),1)+
    `<g>${mv("-70 0;-70 0;0 0;0 0;0 0","0;.12;.45;.9;1")}${man(186,172,.9,me,mv("0 0;0 0;0 -30;0 0;0 0","0;.56;.66;.8;1"),1)}</g>`+finger({o:"0;1;1;0;0",t:"0;.12;.55;.6;1",p:"116 214;116 214;186 214;186 214;186 214"});
  if(k==="defans")g=man(205,110,.62,op,"",1)+net+ring(222,204,24,9,"#ffb020",an("stroke","#ffb020;#ffb020;#3fd98a;#3fd98a","0;.5;.52;1")+an("fill","#ffb020;#ffb020;#3fd98a;#3fd98a","0;.5;.52;1"))+
    `<g>${mv("-95 -8;-95 -8;0 0;0 0;0 0","0;.14;.5;.95;1")}${man(222,204,1,me)}</g>`+ball(an("cx","212;212;226;165;165","0;.52;.68;.92;1")+an("cy","64;64;170;84;84","0;.52;.68;.92;1"),212,64)+finger({o:"0;1;1;1;0",t:"0;.12;.5;.7;.76",p:"127 218;127 218;222 226;222 226;222 226"}).replace(/keyTimes="0;.12;.5;.7;.76"/g,'keyTimes="0;.12;.5;.9;1"');
  if(k==="pas")g=man(100,112,.6,op,"",1)+man(200,110,.6,op,"",1)+man(236,112,.6,op,"",1)+net+man(92,178,.85,us)+man(250,176,.85,us)+man(178,206,1,me,"",1)+
    ball(an("cx","60;182;182;130;98;98","0;.5;.56;.72;.86;1")+an("cy","190;138;138;84;118;118","0;.5;.56;.72;.86;1"),60,190)+
    `<circle cx="182" cy="138" r="34" fill="none" stroke="#ffb020" stroke-width="4">${an("r","40;40;13;13;13","0;.2;.52;.6;1")}${an("stroke","#ffb020;#ffb020;#3fd98a;#3fd98a","0;.46;.48;1")}${an("opacity","0;0;1;1;0;0","0;.18;.24;.56;.6;1")}</circle>`+trace("M200 218Q150 190 112 150",.15,.45)+finger({o:"0;1;1;1;0",t:"0;.12;.45;.56;1",p:"200 218;200 218;112 150;112 150;112 150"}).replace('values="0;1;1;1;0"','values="0;1;1;0;0"');
  return`<svg viewBox="12 44 316 192" class="tt-svg" aria-hidden="true"><path d="M104 78h132l84 158H20z" fill="#e0693a"/><path d="M104 78h132l84 158H20z" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M79 122h182" stroke="#fff" stroke-width="1" opacity=".4"/><path d="M59 162h222" stroke="#fff" stroke-width="2" opacity=".8"/>${g}</svg>`;
}
/* alıştırma: kolay ayarlı gerçek an */
async function tutDrill(k){
  const base={stat:80,diff:-25,tut:true,training:true,opp:"Alıştırma",me:S?myTeam().n:"Biz",pos:k==="blok"?"Orta Oyuncu":"Smaçör",lane:"out",hit:"out",dbl:true,recv:true};
  return k==="smac"||k==="servis"?playShot(k,base):playMoment3(k,base);
}
/* all:false → yalnız pozisyonun oynadığı anlar (libero smaç/servis/blok yapmaz) */
function controlsTutorial(all){
  const m=S&&POS[S.pos]?POS[S.pos].m:null;let L=Object.keys(TUT);if(m){L.sort((a,b)=>m[b]-m[a]);if(!all)L=L.filter(k=>m[k]>0)}
  return new Promise(res=>{
    const o=document.createElement("div");o.className="tt";document.body.appendChild(o);let i=0,R=null,busy=false;
    const end=()=>{LS.set("vs_ogr",TUT_VER);o.remove();res()};
    const good=r=>r&&(r.r==="point"||r.r==="rally"&&r.type!=="miss"&&r.type!=="shank");
    const draw=()=>{const k=L[i],T=TUT[k],g=good(R),last=i===L.length-1;
      o.innerHTML=`<div class="tt-in"><div class="tt-top"><div class="tt-dots">${L.map((_,j)=>`<i class="${j<i?"ok":j===i?"on":""}"></i>`).join("")}</div><button id="tt_skip" class="tt-x">Öğreticiyi geç</button></div>
        <div class="tt-art">${tutArt(k)}</div>
        <div class="tt-tx">${R?`<div class="tt-r ${g?"ok":"no"}">${g?T.ok:"Olmadı. "+T.no}</div>`:`<small>Kontroller ${i+1} / ${L.length}</small>`}<h1>${T.n}</h1><p>${T.d}</p><ul>${T.tips.map(t=>`<li>${t}</li>`).join("")}</ul></div>
        <div class="tt-b"><button id="tt_go" class="${g?"gy":""}">${R?"Tekrar dene":"Dene"}</button><button id="tt_next" class="${g?"":"gy"}">${last?"Bitir":"Sonraki"}</button></div></div>`;
      o.querySelector("#tt_skip").onclick=()=>{snd("tick");end()};
      o.querySelector("#tt_next").onclick=()=>{if(busy)return;snd("tick");if(last)return end();i++;R=null;draw()};
      o.querySelector("#tt_go").onclick=async e=>{if(busy)return;busy=true;e.target.textContent="Salon hazırlanıyor…";await sleep(60);
        try{R=await tutDrill(k)}catch(x){console.error(x);R=null}busy=false;if(o.isConnected)draw()};
    };
    draw();
  });
}
const needControls=()=>LS.get("vs_ogr")!==TUT_VER;
