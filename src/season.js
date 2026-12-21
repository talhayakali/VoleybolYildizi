"use strict";
/* =========================================================
   SEZON SONU: ödüller, milli turnuva, gelişim/yaşlanma,
   transfer teklifleri, sözleşme, emeklilik, efsaneler
   ========================================================= */
async function endSeason(){
  const pos=myRank(),tier=tierOf(),lgMult=isTR(S.lg)?[1,.45,.25][tier]:1.6;
  let txt=`<b>${myTeam().n}</b> ligi <b>${pos}.</b> sırada bitirdi.`;
  if(pos===1){const pr=Math.round(25000*lgMult);if(tier===0)S.c.titles++;S.money+=pr;S.hype+=tier===0?10:4;rel("taraftar",12);rel("hoca",8);S.trophies.push(`🏆 ${leagueName()} (S${S.season})`);
    txt+=`<br><br>🏆 <b>Şampiyonluk!</b><br>Prim: <b class="gold">${fmt(pr)}</b>`;confetti(240);snd("level");news(`🏆 ${leagueName()} ŞAMPİYONLUĞU!`)}
  else if(pos<=3){const pr=Math.round(6000*lgMult);S.money+=pr;txt+=`<br>Podyum primi: <b class="gold">${fmt(pr)}</b>`}
  else if(pos>=7){txt+=`<br><span class="dim">Hayal kırıklığı yaratan bir sezon...</span>`;rel("taraftar",-5)}
  if(LEAGUES[S.lg].up&&pos<=2)txt+=`<br><br>⬆️ <b>İlk 2'de bitirdiniz: üst lige yükselme hakkı!</b>`;
  if(LEAGUES[S.lg].down&&pos>=7)txt+=`<br><br>⬇️ <b>Son 2'de bitirdiniz: alt lige düşüyorsunuz...</b>`;
  await msg(`📅 Sezon ${S.season} Bitti`,txt,"Devam",pos===1);

  // bireysel ödüller
  const rs=S.sc.ratings,avg=rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:0;
  const awards=[];
  if(rs.length>=8&&avg>=7.6){awards.push(["🌟 Sezonun MVP'si",20000,8]);S.trophies.push(`🌟 Sezonun MVP'si (S${S.season})`)}
  if(S.sc.aces>=8)awards.push(["🎯 En İyi Servisçi",6000,3]);
  if(S.sc.blocks>=8)awards.push(["🧱 En İyi Blokçu",6000,3]);
  if(S.sc.digs>=10)awards.push(["🤸 En İyi Libero/Savunmacı",6000,3]);
  if(S.age<=21&&rs.length>=6&&avg>=7)awards.push(["🌱 Yılın Genç Oyuncusu",8000,4]);
  if(awards.length){awards.forEach(([n,m,h])=>{S.money+=m*lgMult;S.hype+=h});
    await msg("🏅 Sezon Ödülleri",awards.map(([n,m])=>`<div class="row"><b>${n}</b><span class="gold">${fmt(m*lgMult)}</span></div>`).join(""),"Gururlandım!",true);confetti()}
  S.history.push({s:S.season,t:shortN(myTeam().n),l:LEAGUES[S.lg].ab,r:pos,a:avg?avg.toFixed(2):"-",o:ovr()});
  /* FAZ 14: lig istatistikleri ve yılın altısı – geçmişe kaydedilir (Ev → İstatistik → Geçmiş sezonlar) */
  try{const rows=leagueStats(),six=yearSix(rows),me=six.find(r=>r.me);
    S.statHist=(S.statHist||[]).concat([{s:S.season,lg:S.lg,team:myTeam().n,me:{...(S.sl||newSL())},lead:Object.fromEntries(STAT_CAT.map(([c])=>{const t=statLeaders(rows,c,1)[0];return[c,t?[t.n,teamShort(t.team),t[c],!!t.me]:null]})),six:six.map(r=>[r.pos,r.n,teamShort(r.team),!!r.me])}]).slice(-30);
    if(me){S.money+=Math.round(10000*lgMult);S.hype+=3;S.trophies.push(`🏐 Yılın Altısı – ${leagueName()} (S${S.season})`)}
    await msg("🏐 Yılın Altısı",`<p class="dim small">${leagueName()} • lig maçları, pozisyon ölçütüne göre maç başı ortalama</p>${six.map(r=>`<div class="row${r.me?" me":""}"><span class="dim">${r.pos}</span><b>${r.n} • ${teamShort(r.team)}${r.me?" ⭐":""}</b></div>`).join("")}${me?`<p class="gold">Yılın altısına seçildin! Ödül: ${fmt(Math.round(10000*lgMult))}</p>`:""}`,"Devam",!!me);
  }catch(e){console.error(e)}

  // avrupa kupası hakkı (yalnız en üst ligler)
  S.cup.on=(tier===0&&pos<=2)||myTeam().s>=74;
  // yükselme / düşme (Türkiye basamakları)
  const myT=myTeam(),oldLg=S.lg,pr=promoteRelegate();
  LG_ORDER.forEach(k=>{const i=S.L[k].teams.indexOf(myT);if(i>=0){S.lg=k;S.team=i}});
  news(`⬆️ Yükselenler: ${pr.up.map(t=>t.n).join(", ")} • ⬇️ Düşenler: ${pr.dn.map(t=>t.n).join(", ")}`);
  if(S.lg!==oldLg){const up=LEAGUES[S.lg].tier<LEAGUES[oldLg].tier;
    if(up){S.c.promos++;ach("terfi");S.hype+=4;rel("taraftar",10);confetti(200);snd("level");
      await msg("⬆️ YÜKSELDİNİZ!",`${myT.n} artık <b>${leagueName()}</b>'nde!<br>Daha güçlü rakipler, daha büyük maaşlar ve daha çok ün seni bekliyor.`,"Harika!",true);news(`⬆️ ${myT.n} ${leagueName()}'ne yükseldi!`);S.trophies.push(`⬆️ ${leagueName()}'ne yükselme (S${S.season})`)}
    else{rel("taraftar",-8);S.mood-=10;await msg("⬇️ Küme Düştünüz",`${myT.n} ${leagueName()}'ne düştü.<br><span class="dim">Transfer döneminde daha iyi bir kulübe geçmeyi düşünebilirsin.</span>`);news(`⬇️ ${myT.n} küme düştü.`)}}

  // milli turnuva
  if(S.rel.milli>=55&&ovr()>=62&&!S.inj&&!S.ban)await natTournament();
  else if(ovr()>=58)await msg("🇹🇷 Milli Takım",`${NAT_TOURN[(S.season-1)%4]} kadrosu açıklandı... adın listede yok.<br><span class="dim">Milli hoca ilişkisi 55+ ve genel güç 62+ gerekli. (Şu an: ${Math.round(S.rel.milli)} / ${ovr()})</span>`);

  // yaş, gelişim
  S.age++;S.season++;
  const before=ovr();
  STATS.forEach(([k])=>{const d=S.age<=20?rnd(.6,1.8):S.age<=24?rnd(.3,1.1):S.age<=29?rnd(0,.5):S.age<=32?rnd(-1,0):rnd(-2.2,-.8);S.st[k]+=k==="kondisyon"&&S.age>30?d*1.4:d});
  if(S.age>31)S.maxE=Math.max(60,S.maxE-3);
  S.energy=S.maxE;S.inj=null;fixStats();
  LG_ORDER.forEach(k=>{const R=TIER_RANGE[LEAGUES[k].tier];S.L[k].teams.forEach(t=>{if(t!==myT)t.s=clamp(t.s+ri(-3,3),R[0],R[1])})});
  if(pos===1)myT.s=clamp(myT.s+2,20,90);
  await msg("🎂 Yeni Yaş",`Artık <b>${S.age}</b> yaşındasın.<br>Genel güç: ${before} → <b>${ovr()}</b>${S.age>=31?`<br><span class="dim">Yaş ilerledikçe fiziksel düşüş başlıyor. Kondisyonuna dikkat!</span>`:""}`);

  // emeklilik
  if(S.age>=38){await retire(true);return}
  if(S.age>=34){const i=await choice("🤔 Emeklilik Kararı",`${S.age} yaşındasın. Dizlikleri asmanın zamanı geldi mi?`,["Bir sezon daha! 💪","Emekli ol 👋"]);if(i===1){await retire(false);return}}

  const teamBefore=myTeam().n;
  await transferWindow();
  newSeasonTable();save();
  /* FAZ 14: takımındaki kadro değişiklikleri (aynı takımda kaldıysan) */
  if(myTeam().n===teamBefore){try{const ch=rosterChanges(teamBefore,S.gender==="Kadın",S.season);
    if(ch.outs.length||ch.ins.length)await msg("🔄 Kadro Değişiklikleri",`${ch.outs.map(p=>`<div class="row"><span class="red">⬅ ${p.n}</span><span class="dim">${p.pos} • ${p.retired?(!p.real||p.ageK?`${p.age} yaşında emekli oldu`:"emekli oldu"):`${p.to}'a transfer`}</span></div>`).join("")}${ch.ins.map(p=>`<div class="row"><span class="gold">➡ ${p.n}</span><span class="dim">${p.pos} • ${p.age} yaş • ${p.youth?"altyapıdan":p.from?`${p.from}'tan geldi`:"transfer"}</span></div>`).join("")}<p class="dim small">Takım kadrosu: Lig → takım adına dokun.</p>`)}catch(e){console.error(e)}}
  await msg("🆕 Yeni Sezon",`Sezon <b>${S.season}</b> başlıyor!<br>${LEAGUES[S.lg].flag} ${myTeam().n} • ${leagueName()}<br>Yaş ${S.age} • Genel ${ovr()}${S.cup.on?"<br>🇪🇺 Bu sezon Avrupa Kupası'nda oynuyorsunuz!":""}`);
  VIEW="ev";PAGE=0;await hub();
}

function promoteRelegate(){
  const rk={};["tr","tr1","tr2"].forEach(k=>rk[k]=sorted(k).map(x=>x.t));
  const up1=rk.tr1.slice(0,2),dn0=rk.tr.slice(-2),up2=rk.tr2.slice(0,2),dn1=rk.tr1.slice(-2);
  S.L.tr.teams=rk.tr.slice(0,6).concat(up1);
  S.L.tr1.teams=dn0.concat(rk.tr1.slice(2,6),up2);
  S.L.tr2.teams=dn1.concat(rk.tr2.slice(2));
  up1.concat(up2).forEach(t=>t.s+=2);dn0.concat(dn1).forEach(t=>t.s-=2);
  ["tr","tr1","tr2"].forEach(k=>{const R=TIER_RANGE[LEAGUES[k].tier];S.L[k].teams.forEach(t=>t.s=clamp(t.s,R[0],R[1]))});
  return{up:up1.concat(up2),dn:dn0.concat(dn1)};
}
async function transferWindow(){
  const o=ovr(),cur=myTeam(),expired=S.contract.end<S.season;
  const offers=[];
  // yurt içi
  if(isTR(S.lg)){
    const t=tierOf();
    ["tr","tr1","tr2"].filter(k=>LEAGUES[k].tier>=t-1&&LEAGUES[k].tier<=t).flatMap(k=>S.L[k].teams.map((tm,i)=>({lg:k,idx:i,t:tm})))
      .filter(x=>x.t!==cur&&x.t.s>cur.s&&x.t.s<=o+8).sort((a,b)=>b.t.s-a.t.s).slice(0,2).forEach(x=>offers.push(x));
  }
  // yurt dışı
  if(o>=64&&(S.hype>=22||S.offerBoost)){
    Object.keys(LEAGUES).filter(k=>!isTR(k)&&k!==S.lg).forEach(k=>{
      const cand=S.L[k].teams.map((t,i)=>({t,i})).filter(x=>x.t.s<=o+6&&x.t.s>=Math.min(cur.s,o-14));
      if(cand.length&&Math.random()<.55+(S.staff.men?.25:0)+(S.offerBoost?.2:0)){const x=cand.sort((a,b)=>b.t.s-a.t.s)[ri(0,Math.min(1,cand.length-1))];offers.push({lg:k,idx:x.i,t:x.t})}
    });
  }
  // yurt dışından Türkiye'ye dönüş
  if(!isTR(S.lg)&&Math.random()<.6){const top=S.L.tr.teams.map((t,i)=>({t,i})).sort((a,b)=>b.t.s-a.t.s)[0];offers.push({lg:"tr",idx:top.i,t:top.t})}
  S.offerBoost=0;
  const lim=S.staff.men?4:3;
  const list=offers.sort((a,b)=>b.t.sal-a.t.sal).slice(0,lim).map(of=>({...of,sal:salaryFor(of.t,o),yrs:ri(1,3)}));
  const renew={sal:Math.max(S.contract.sal,Math.min(Math.round(Math.max(S.contract.sal,salaryFor(cur,o))*rnd(1.05,1.2)/50)*50,salCap(cur))),yrs:ri(1,3)};
  if(!list.length&&!expired)return;
  const opts=list.map(of=>`${LEAGUES[of.lg].flag} ${of.t.n} <span class="dim">(${LEAGUES[of.lg].ab})</span> – ${fmt(of.sal)}/maç (${of.yrs} yıl, güç ${Math.round(of.t.s)})`);
  if(expired)opts.push(`🔄 ${cur.n} ile yenile – ${fmt(renew.sal)}/maç (${renew.yrs} yıl)`);
  else opts.push(`✋ ${cur.n}'da kal (sözleşme S${S.contract.end} sonuna kadar)`);
  const i=await choice("📞 Transfer Dönemi!",`${expired?"<b>Sözleşmen bitti!</b> ":""}${list.length?`${list.length} kulüp seni istiyor.`:"Kulübün sözleşme yenilemek istiyor."}<br><span class="dim">Mevcut maaş: ${fmt(S.contract.sal)}/maç</span>`,opts,true);
  if(i<list.length){
    const of=list[i],old=cur.n;
    S.lg=of.lg;S.team=of.idx;setContract(of.sal,S.season+of.yrs-1);
    S.rel.hoca=50;S.rel.takim=45;S.rel.taraftar=Math.max(30,S.rel.taraftar*.5);S.captain=false;S.hype+=5;
    if(!isTR(of.lg))rel("aile",-8,1);
    snd("level");confetti();
    await msg("✍️ Yeni Takım!",`${old} ile yollarını ayırdın.<br>Artık ${LEAGUES[S.lg].flag} <b>${myTeam().n}</b> formasını giyiyorsun!<br>Maaş: <b class="gold">${fmt(of.sal)}</b>/maç${!isTR(of.lg)?"<br><span class='dim'>Yurt dışında ailen seni daha çok özleyecek. Onları aramayı unutma!</span>":""}`,"Yeni macera!",true);
    news(`TRANSFER: ${S.name} → ${myTeam().n} (${fmt(of.sal)}/maç)`);
    S.cup.on=myTeam().s>=74;
    checkAch();
  }else if(expired){setContract(renew.sal,S.season+renew.yrs-1);rel("hoca",5);rel("taraftar",5);news(`${S.name} sözleşme yeniledi.`)}
  else{rel("taraftar",4);rel("hoca",3)}
}

function legacyScore(){
  const c=S.c;
  return Math.round(c.titles*1000+c.cups*1500+c.golds*2500+c.olyGold*5000+c.medals*800+c.mvp*150+c.natCaps*60+c.matches*10+c.pts*3+c.aces*5+c.blocks*5+Object.keys(S.achs).length*200+S.money/1000);
}
function legacyTitle(sc){return sc>=60000?"🐐 Tüm Zamanların En İyisi":sc>=35000?"👑 Ulusal Efsane":sc>=20000?"🌟 Süperstar":sc>=10000?"⭐ Saygın Yıldız":sc>=5000?"💪 Kaliteli Profesyonel":"🏐 Sevilen Oyuncu"}
async function retire(forced){
  const sc=legacyScore(),title=legacyTitle(sc);
  const L=JSON.parse(LS.get("vs_legends")||"[]");
  L.push({name:S.name,pos:S.pos,score:sc,seasons:S.season-1,matches:S.c.matches,titles:S.c.titles,cups:S.c.cups,golds:S.c.golds,mvp:S.c.mvp,title});
  LS.set("vs_legends",JSON.stringify(L));
  const best=Math.max(...L.map(l=>l.score)),rec=sc>=best;
  LS.del("vs_save");
  confetti(250);snd("level");
  app.innerHTML=`<div class="big" style="margin-top:20px">🏆</div><h1>${forced?"Veda Zamanı":"Emeklilik"}</h1>
   <div class="card hl" style="text-align:center"><p><b>${S.name}</b> ${S.age} yaşında sahalara veda etti.</p>
    <div class="dim">Miras Puanı</div><div class="score gold">${sc.toLocaleString("tr-TR")}</div><h2>${title}</h2>${rec?`<div class="banner">🎉 YENİ REKOR!</div>`:`<div class="dim">Rekor: ${best.toLocaleString("tr-TR")}</div>`}</div>
   <div class="card"><p>🏐 ${S.c.matches} maç • ${S.c.wins} galibiyet • 🌟 ${S.c.mvp} MVP<br>🏆 ${S.c.titles} lig • 🇪🇺 ${S.c.cups} Avrupa • 🥇 ${S.c.golds} altın • 🏅 ${S.c.medals} madalya<br>🇹🇷 ${S.c.natCaps} milli maç • 💰 ${fmt(S.money)}<br>🏅 ${Object.keys(S.achs).length}/${ACH.length} başarım</p>
    ${S.trophies.length?`<h3>Kupa Dolabı</h3>${S.trophies.map(t=>`<div class="dim">${t}</div>`).join("")}`:""}</div>
   <button class="go w pulse" id="nw">🔁 Yeni Kariyer – Rekoru Kır!</button>
   <button class="gy w" style="margin-top:8px" id="lg">🏛️ Efsaneler Salonu</button>`;
  $("#nw").onclick=menu;$("#lg").onclick=showLegends;
  S=null;
}
