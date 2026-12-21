/* ---------- Haftanın maçları & maç öncesi ekranı ---------- */
function weekFixtures(){
  return new Promise(res=>{
    const L=LG(),fx=myFixture();
    app.innerHTML=`<div class="scrhead"><h2>${LEAGUES[S.lg].flag} ${leagueName()}</h2></div>
     <table class="fxt"><tr><th>İç Saha</th><th>Hafta ${S.week+1}</th><th>Dış Saha</th></tr>
     ${S.sched[S.week].map(([a,b])=>`<tr class="${a===S.team||b===S.team?"me":""}"><td>${L.teams[a].n}</td><td class="dim">v</td><td>${L.teams[b].n}</td></tr>`).join("")}</table>
     <p class="dim small" style="text-align:center">${fx.home?"🏠 Bu hafta iç sahadasın (+seyirci desteği)":"✈️ Bu hafta deplasmandasın"}</p>
     <div class="nav"><button id="bk"><b>⬅️</b>Geri</button><button class="go" id="ok"><b>➡️</b>Devam</button></div>`;
    $("#bk").onclick=()=>res(false);$("#ok").onclick=()=>res(true);
  });
}
function preMatch(m){
  return new Promise(res=>{
    const sp=Object.values(S.spons),spn=sp.length?pick(sp).n:pick(SP_CATS.slice(0,3)).b[0];
    const draw=()=>{
      app.innerHTML=`<div class="scrhead"><h2>${m.title}</h2></div>
       <div class="msc big2"><b class="mt">${shortN(m.me)}</b><b class="mn">0 - 0</b><b class="mt op">${shortN(m.opp)}</b></div>
       <div class="card"><div class="row"><span class="dim">Bugünkü maça sponsorluk yapan</span><b>${spn}</b></div>
        <div class="row"><span class="dim">Bugünün maç topu</span><b>🏐 ${MATCH_BALLS[(S.week+S.season)%MATCH_BALLS.length]}</b></div>
        <div class="row"><span class="dim">Salon</span><b>${m.home?"🏠 İç saha – taraftar arkanda":"✈️ Deplasman"}</b></div>
        <div class="row"><span class="dim">Rakip gücü</span><b>${Math.round(m.opS)} ${m.opS>m.myS+5?"🔥 Zorlu":m.opS<m.myS-5?"• Favorisin":"• Dengeli"}</b></div>
        <div class="row"><span class="dim">Ayakkabı</span><b class="${S.shoe?"":"red"}">${S.shoe?`${shoeItem().n} (${S.shoe.c} maç)`:"Hiç (-3 ceza!)"}</b></div></div>
       <div class="card"><div class="row"><span>⚡ Enerji</span><b>${Math.round(S.energy)}/${S.maxE}</b></div><div class="bar e"><div style="width:${S.energy/S.maxE*100}%"></div></div>
        <p class="dim small">Maç boyunca enerji ralli ralli azalır. Maçta 💪 Çalışkanlık ve 🎯 Odak ayarlarıyla oynayabilir, enerji içeceği içebilirsin.</p>
        <button class="gr w" id="dr" ${canDrink()?"":"disabled"}>⚡ Enerji İçeceği İç (${S.cans} kutu${(S.wk.cans||0)>=3?" • haftalık sınır":""})</button></div>
       <div class="nav"><button id="bk"><b>⬅️</b>Geri</button><button class="go pulse" id="ok"><b>🏐</b>Başla</button></div>`;
      $("#bk").onclick=()=>res(false);$("#ok").onclick=()=>res(true);$("#dr").onclick=()=>{drinkCan();draw()};
    };draw();
  });
}
/* Oyna düğmesi: sırası gelen maç */
async function playNext(){
  if(!myFixture())return endSeason();
  if(cupDue())return cupMatch();
  if(tcupDue())return tcupMatch();
  return leagueMatch();
}

/* ---------- Lig maçı ---------- */
async function leagueMatch(){
  const fx=myFixture();if(!fx)return;
  if(S.inj||S.ban){await skipWeek();return}
  if(!await weekFixtures())return hub();
  if(S.energy<30)await msg("😮‍💨 Yorgunsun!","Enerjin düşük: performansın zayıf olacak, yedek kalma ve sakatlanma riskin arttı. Bir enerji içeceği içebilirsin.");
  const opp=LG().teams[fx.opp];
  const m={type:"lig",me:myTeam().n,opp:opp.n,myS:teamStrength(S.team),opS:teamStrength(fx.opp),home:fx.home,title:`${leagueName()} • Hafta ${S.week+1}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  record(S.team,fx.opp,res.setsMe,res.setsOp);
  logFx({w:S.week,c:LEAGUES[S.lg].ab,o:opp.n,h:fx.home,sm:res.setsMe,so:res.setsOp,r:res.rating});
  await afterMatch({type:"lig",opp:opp.n,home:fx.home,title:`Lig H${S.week+1}`},res);
  if(!res.played)await benchReaction();
  simAI();S.week++;weekTick();save();
  if(Math.random()<.38)await randomEvent();
  await hub();
}
async function skipWeek(){
  const fx=myFixture();
  if(fx){const opp=LG().teams[fx.opp],[x,y]=simSets(teamStrength(S.team)-4,teamStrength(fx.opp));record(S.team,fx.opp,x,y);
    logFx({w:S.week,c:LEAGUES[S.lg].ab,o:opp.n,h:fx.home,sm:x,so:y,r:null});
    await msg(S.inj?"🩼 Tribünden İzledin":"⚖️ Cezalısın",`${myTeam().n} ${x>y?"kazandı":"kaybetti"}: <b>${x}-${y}</b> vs ${opp.n}<br><span class="dim">${S.inj?`${S.inj.n} • Kalan: ${S.inj.w} hafta`:`Kalan ceza: ${S.ban} hafta`}</span>`);
    news(`Lig H${S.week+1}: ${x}-${y} ${x>y?"G":"M"} vs ${opp.n} (oynamadın)`);
    simAI();S.week++;}
  rel("taraftar",-1,1);weekTick();save();await hub();
}
