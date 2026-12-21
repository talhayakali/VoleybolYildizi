/* ---------- Avrupa Kupası (en üst lig ilk 2) ---------- */
function cupDue(){return S.cup.on&&!S.cup.out&&S.cup.r<4&&S.week>=CUP_WEEKS[S.cup.r]&&!!myFixture()}
async function cupMatch(){
  const rn=CUP_ROUNDS[S.cup.r];
  if(S.inj||S.ban){await msg("Kupa Maçı","Sakat/cezalı olduğun için kupa maçında forma giyemedin.");const[x,y]=simSets(teamStrength(S.team)-5,60+S.cup.r*6);
    logFx({w:S.week,c:"AVR",o:"Avrupa rakibi",h:false,sm:x,so:y,r:null,cup:rn});await cupResult(x>y);await hub();return}
  const pool=Object.keys(LEAGUES).filter(k=>LEAGUES[k].c!==LEAGUES[S.lg].c&&LEAGUES[k].tier===0).flatMap(k=>S.L[k].teams.map(t=>({...t,f:LEAGUES[k].flag})));
  const target=60+S.cup.r*6+rnd(-4,5),opp=pool.sort((a,b)=>Math.abs(a.s-target)-Math.abs(b.s-target))[ri(0,2)];
  await msg("🇪🇺 Avrupa Kupası",`<b>${rn}</b> maçı!<br>Rakip: ${opp.f} <b>${opp.n}</b> (güç ${Math.round(opp.s)})<br><span class="dim">Kazanırsan tur atlarsın. Kupa maçları çift prim öder.</span>`,"Hazırlan",true);
  const m={type:"kupa",me:myTeam().n,opp:opp.f+" "+opp.n,myS:teamStrength(S.team),opS:opp.s,home:Math.random()<.5,title:`🇪🇺 Avrupa Kupası • ${rn}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  logFx({w:S.week,c:"AVR",o:opp.n,h:m.home,sm:res.setsMe,so:res.setsOp,r:res.rating,cup:rn});
  await afterMatch({type:"kupa",opp:opp.n,home:m.home,title:`Avrupa Kupası ${rn}`},res);
  if(!res.played)await benchReaction();
  setE(10);
  await cupResult(res.won);await hub();
}
async function cupResult(won){
  const rn=CUP_ROUNDS[S.cup.r];
  if(won){S.cup.r++;const prize=[5000,10000,20000,60000][S.cup.r-1]*(isTR(S.lg)?1:1.5);S.money+=prize;
    if(S.cup.r>=4){S.c.cups++;S.hype+=15;S.trophies.push(`🇪🇺 Avrupa Kupası (S${S.season})`);rel("taraftar",15);confetti(220);snd("level");
      await msg("🏆 AVRUPA ŞAMPİYONU!",`${myTeam().n} Avrupa'nın zirvesinde!<br>Prim: <b class="gold">${fmt(prize)}</b>`,"Kupayı kaldır!",true);news("🏆 AVRUPA KUPASI ŞAMPİYONLUĞU!")}
    else{await msg("✅ Tur Atladınız!",`${rn} geçildi! Sıradaki: <b>${CUP_ROUNDS[S.cup.r]}</b><br>Prim: <b class="gold">${fmt(prize)}</b>`);news(`Avrupa Kupası: ${rn} geçildi.`)}
  }else{S.cup.out=true;await msg("❌ Kupaya Veda",`Avrupa Kupası ${rn} turunda elendiniz.`);news(`Avrupa Kupası ${rn} turunda veda.`)}
  checkAch();save();
}

/* ---------- Türkiye Kupası (tüm Türk ligleri) ---------- */
const TCUP_ROUNDS=["1. Tur","Çeyrek Final","Yarı Final","FİNAL"],TCUP_WEEKS=[3,6,9,12];
function tcupDue(){return isTR(S.lg)&&!S.tcup.out&&S.tcup.r<4&&S.week>=TCUP_WEEKS[S.tcup.r]&&!!myFixture()&&!cupDue()}
function tcupOpp(){
  const me=myTeam().n,pool=["tr","tr1","tr2"].flatMap(k=>S.L[k].teams.map(t=>({...t,k}))).filter(t=>t.n!==me).sort((a,b)=>a.s-b.s);
  const q=clamp([.25,.5,.7,.85][S.tcup.r]+rnd(-.15,.12),0,1);return pool[Math.round(q*(pool.length-1))];
}
async function tcupMatch(){
  const rn=TCUP_ROUNDS[S.tcup.r],opp=tcupOpp(),lgN=LEAGUES[opp.k].ab;
  if(S.inj||S.ban){await msg("Türkiye Kupası","Sakat/cezalı olduğun için kupa maçında oynayamadın.");const[x,y]=simSets(teamStrength(S.team)-5,opp.s);
    logFx({w:S.week,c:"KUPA",o:opp.n,h:false,sm:x,so:y,r:null,cup:rn});await tcupResult(x>y);await hub();return}
  await msg("🏆 Türkiye Kupası",`<b>${rn}</b> maçı!<br>Rakip: <b>${opp.n}</b> <span class="dim">(${lgN}, güç ${Math.round(opp.s)})</span><br><span class="dim">${opp.s>teamStrength(S.team)+8?"Dev avcılığı zamanı! Kazanırsan herkes seni konuşur.":"Tek maç eleme. Kazanan tur atlar."}</span>`,"Hazırlan",true);
  const m={type:"tkupa",me:myTeam().n,opp:opp.n,myS:teamStrength(S.team),opS:opp.s,home:Math.random()<.5,title:`🏆 Türkiye Kupası • ${rn}`};
  if(!await preMatch(m))return hub();
  const res=await playMatch(m);
  logFx({w:S.week,c:"KUPA",o:opp.n,h:m.home,sm:res.setsMe,so:res.setsOp,r:res.rating,cup:rn});
  await afterMatch({type:"tkupa",opp:opp.n,home:m.home,title:`Türkiye Kupası ${rn}`},res);
  if(!res.played)await benchReaction();
  if(res.won&&opp.s>teamStrength(S.team)+8){S.hype+=3;rel("taraftar",5);news(`DEV AVCISI! ${myTeam().n}, ${opp.n}'u kupadan eledi!`)}
  setE(8);
  await tcupResult(res.won);await hub();
}
async function tcupResult(won){
  const rn=TCUP_ROUNDS[S.tcup.r];
  if(won){S.tcup.r++;const prize=[800,2000,5000,15000][S.tcup.r-1];S.money+=prize;
    if(S.tcup.r>=4){S.c.tcups++;S.hype+=6;S.trophies.push(`🏆 Türkiye Kupası (S${S.season})`);rel("taraftar",10);rel("hoca",5);confetti(200);snd("level");
      await msg("🏆 TÜRKİYE KUPASI ŞAMPİYONU!",`${myTeam().n} kupayı kaldırdı!<br>Prim: <b class="gold">${fmt(prize)}</b>`,"Kupayı kaldır!",true);news("🏆 TÜRKİYE KUPASI ŞAMPİYONLUĞU!")}
    else{await msg("✅ Tur Atladınız!",`Türkiye Kupası ${rn} geçildi! Sıradaki: <b>${TCUP_ROUNDS[S.tcup.r]}</b><br>Prim: <b class="gold">${fmt(prize)}</b>`);news(`Türkiye Kupası: ${rn} geçildi.`)}
  }else{S.tcup.out=true;await msg("❌ Kupaya Veda",`Türkiye Kupası ${rn} turunda elendiniz.`);news(`Türkiye Kupası ${rn} turunda veda.`)}
  checkAch();save();
}

