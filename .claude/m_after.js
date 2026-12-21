async function afterMatch(m,res){
  const r=res.rating,won=res.won,nat=m.type==="milli";
  S.c.matches++;S.sc.matches++;if(nat){S.nc.matches++;if(won)S.nc.wins++}
  if(won){S.c.wins++;S.sc.wins++;S.c.streak++;S.sc.streak++;}else{S.c.streak=0;S.sc.streak=0}
  S.c.streakBest=Math.max(S.c.streakBest,S.c.streak);S.sc.streakBest=Math.max(S.sc.streakBest,S.sc.streak);
  let mvp=false,lines=[];
  if(res.played){
    S.form.push(r);S.form=S.form.slice(-8);S.sc.ratings.push(r);
    const add=o=>{o.pts+=res.contrib;o.aces+=res.aces;o.blocks+=res.blocks;o.digs+=res.digs;o.assists+=res.assists;o.setStar+=res.setStar};
    add(S.c);add(S.sc);S.c.rsum+=r;S.c.rn++;
    if(nat){add(S.nc);S.nc.rsum+=r;S.nc.rn++;S.nc.best=Math.max(S.nc.best,r)}
    S.c.best=Math.max(S.c.best,r);if(r>=8)S.sc.r8++;
    mvp=(won&&r>=8.3)||r>=9.3;if(mvp){S.c.mvp++;S.sc.mvp++;if(nat)S.nc.mvp++;if(S.justBack)ach("dönus")}
    S.justBack=false;
    // ayakkabı aşınır
    if(S.shoe){S.shoe.c--;if(S.shoe.c<=0){const sh=shoeItem();S.queue.push({t:"👟 Ayakkabın Eskidi",x:`${sh?sh.n:"Ayakkabın"} artık giyilemeyecek durumda. Dükkan'dan yenisini almazsan maçlarda <b>-3 Smaç/Blok/Defans</b> cezası alırsın.`});S.shoe=null}}
  }
  // para: maaş + sayı primi + as/blok primi
  const mult=m.type==="kupa"?2:m.type==="tkupa"?1.5:nat?0:1;
  let money=Math.round(S.contract.sal*mult*(won?1.25:1));
  let bonus=res.played&&!nat?res.contrib*S.contract.pb+(res.aces+res.blocks)*S.contract.ab:0;
  if(nat)money=Math.round(3000+(r||5)*400);
  if(res.benched&&!res.played)money=Math.round(money*.5);
  money+=bonus;S.money+=money;
  // hype ve ilişkiler
  let hyp=(won?1.2:0)+(r!=null?(r>=8.5?3:r>=7.5?1.8:r>=6.5?.6:r<5?-1.5:0):0)+(mvp?1.5:0)+(m.type==="kupa"?1.5:m.type==="tkupa"?.8:nat?3:0);
  S.hype+=hyp;
  if(r!=null){
    if(!nat){rel("hoca",(r-6.5)*3);rel("takim",(won?2:0)+(r>=8?2:0)-(r<5?2:0));}
    else rel("milli",(r-6.3)*4);
    rel("taraftar",(r-6)*2+(m.home?1:0)+(won?2:0));
    if(!nat&&r>=7.5)rel("milli",(r-7)*2+(!isTR(S.lg)?1:0)-(tierOf()>0?1:0));
  }
  // yetenek puanı (maç tecrübesi)
  if(r!=null){const g=r>=8.5?1:r>=7.5?.6:r>=6.5?.3:0;if(g){S.sp+=g;lines.push(`🎓 +${g} yetenek puanı (maç tecrübesi)`)}}
  const inj=injuryRoll(res);
  fixStats();checkAch();checkGoals();save();
  // sonuç ekranı
  const fa=S.form.slice(-5).map(x=>`<span class="chip" style="background:${chipColor(x)}">${x.toFixed(1)}</span>`).join("");
  const feed=r==null?pick(FEED_MID):r>=7.5?pick(FEED_GOOD):r<5.5?pick(FEED_BAD):pick(FEED_MID);
  await msg(won?"🏆 GALİBİYET!":"💔 Mağlubiyet",`
    <div class="score">${res.setsMe} - ${res.setsOp}</div><div class="dim" style="text-align:center">${m.opp}</div>
    ${r!=null?`<div class="card" style="text-align:center">Oyuncu puanın<div style="font-size:40px;font-weight:900;color:${chipColor(r)}">${r.toFixed(1)}</div>${mvp?`<div class="banner">🌟 MAÇIN MVP'Sİ 🌟</div>`:""}
      <div class="dim">${res.contrib} kritik sayı${res.aces?` • ${res.aces} as`:""}${res.blocks?` • ${res.blocks} blok`:""}${res.digs?` • ${res.digs} kurtarış`:""}${res.assists?` • ${res.assists} asist`:""}${res.setStar?` • 🖐️${res.setStar} set canavarı`:""}${res.clutchW?` • ⚡${res.clutchW} kritik an`:""}</div></div>`
      :`<div class="card dim" style="text-align:center">Bu maçta oynamadın.</div>`}
    <div class="headline"><div class="np">Spor Manşet</div><div class="hd">${r==null?`${myTeam().n} ${won?"kazandı":"kaybetti"}, ${S.name} kulübede`:headline(r,won)}</div></div>
    <p class="dim">📱 Taraftar: ${feed}</p>
    <p>💰 Kazanç: <b class="gold">${fmt(money)}</b>${bonus?` <span class="dim">(primler ${fmt(bonus)})</span>`:""}${hyp>0?` • 🔥 Hype +${hyp.toFixed(1)}`:""}</p>
    ${lines.map(l=>`<p class="dim">${l}</p>`).join("")}
    ${fa?`<div class="dim">Son form: ${fa}</div>`:""}`,"Devam",mvp);
  if(mvp)confetti();
  if(inj){snd("bad");await msg("🚑 SAKATLIK!",`Maçta <b>${inj.n}</b> yaşadın.<br>Tahmini iyileşme: <b>${inj.w} hafta</b>.<br><span class="dim">${S.staff.fizyo?"Fizyoterapistin iyileşmeyi hızlandıracak.":"Bir fizyoterapist tutarsan iyileşme 2 kat hızlanır."}</span>`);news(`${S.name} sakatlandı: ${inj.n} (${inj.w} hafta)`)}
  if(r!=null)news(`${m.title}: ${res.setsMe}-${res.setsOp} ${won?"G":"M"} vs ${m.opp} • Puan ${r.toFixed(1)}${mvp?" • MVP":""}`);
  else news(`${m.title}: ${res.setsMe}-${res.setsOp} ${won?"G":"M"} vs ${m.opp} (yedek)`);
  return mvp;
}
