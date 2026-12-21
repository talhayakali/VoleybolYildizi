"use strict";
/* =========================================================
   ARAYÜZ KATMANI (Faz 6) – SVG ikon seti + emoji → ikon dönüştürücü
   Oyun metinlerindeki emojiler çizim anında tutarlı, tek renkli (currentColor)
   SVG ikonlara çevrilir; eşlenmemiş emojiler kaldırılır. Canvas yazıları etkilenmez.
   ========================================================= */
const ICON_P={
  home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/><path d="M12 14v3M8 21h8M9 17h6v4H9z"/>',
  skill:'<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  cart:'<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 3c-2 4-2 7 0 9s5 3 9 2M4.5 7.5c4 0 7 1.5 7.5 4.5s-1 6-4 8.5M12 12c-3 1.5-6 1.3-8.8-.6"/>',
  star:'<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" fill="currentColor" stroke="none"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor" stroke="none"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.6-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.6 5.8 4.4 0 1.3-1.3 2.1-3 2.1-1.3 0-2.4-.6-2.9-1.6M12 6v1.7M12 16.3V18"/>',
  chart:'<path d="M4 20V4M4 20h16"/><path d="M7 15l4-4 3 3 5-6"/>',
  pen:'<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  hand:'<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V12M16 12V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5.2-3L3.6 14a1.5 1.5 0 0 1 2.5-1.6L7 13.5"/>',
  shake:'<path d="M3 11l4-4 4 2 3-2 7 5-3 3"/><path d="M7 7l-4 7 4 3M11 9l-3 3a1.5 1.5 0 0 0 2 2l3-2 4 3"/><path d="M12 16l2 2M10 18l1.5 1.5"/>',
  disk:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  next:'<path d="M9 5l7 7-7 7"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  check:'<path d="M4.5 12.5l4.5 4.5 10.5-11"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5"/><circle cx="12" cy="18" r=".6" fill="currentColor"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  bus:'<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M7 20v-3M17 20v-3"/><circle cx="8" cy="14" r=".8" fill="currentColor"/><circle cx="16" cy="14" r=".8" fill="currentColor"/>',
  table:'<rect x="3.5" y="4" width="17" height="16" rx="1"/><path d="M3.5 9h17M3.5 14h17M9 4v16"/>',
  dumbbell:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  can:'<path d="M8 5h8l1 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7z"/><path d="M7 9h10M10 3h4"/><path d="M12.6 11.5L10.8 14h2.4l-1.8 2.5"/>',
  shoe:'<path d="M3 15.5V9l4 1 2-3 3 3.5 9 2.5v2.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 15.5h18"/>',
  gift:'<rect x="3.5" y="9" width="17" height="4"/><path d="M5 13v8h14v-8M12 9v12"/><path d="M12 9C10 5 6.5 5.5 7.5 7.5S12 9 12 9s3.5-1.5 4.5-1.5S14 5 12 9z"/>',
  flag:'<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  medal:'<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5L6 3h4l2 5M15.5 10.5L18 3h-4l-2 5"/><path d="M12 12.5l.8 1.7 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3z" fill="currentColor" stroke="none"/>',
  camera:'<path d="M4 8h3.5l2-2.5h5l2 2.5H20v11H4z"/><circle cx="12" cy="13" r="3.6"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/>',
  car:'<path d="M4 16v-3.5L6.5 8h11l2.5 4.5V16"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/><path d="M6 12.5h12"/>',
  diamond:'<path d="M6 4h12l3.5 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 4l3 16.5L15 4"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.8.2 4.5 2.4 4.5 5"/>',
  whistle:'<circle cx="9" cy="14" r="5"/><path d="M12.5 10.5L20 6v4l-6 2.5"/><path d="M5 5l2 2M9 3v3"/>',
  mega:'<path d="M3 10v4h3l8 5V5L6 10z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  family:'<circle cx="7" cy="6.5" r="2.4"/><circle cx="17" cy="6.5" r="2.4"/><circle cx="12" cy="12" r="1.9"/><path d="M3 20v-5a4 4 0 0 1 8 0M13 20v-5a4 4 0 0 1 8 0M9.5 20v-2.5a2.5 2.5 0 0 1 5 0V20"/>',
  lotus:'<path d="M12 20c-4 0-8-2-9-6 3-1 6 0 9 3 3-3 6-4 9-3-1 4-5 6-9 6z"/><path d="M12 17c-2-2-2.5-6 0-11 2.5 5 2 9 0 11z"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14.5a5 5 0 0 0 8 0"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
  meh:'<circle cx="12" cy="12" r="9"/><path d="M8.5 15h7"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
  sad:'<circle cx="12" cy="12" r="9"/><path d="M8 16a5 5 0 0 1 8 0"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
  up:'<path d="M12 5l7 9H5z" fill="currentColor" stroke="none"/>',
  down:'<path d="M12 19l7-9H5z" fill="currentColor" stroke="none"/>',
  fire:'<path d="M12 21c-4 0-7-2.6-7-6.5 0-3.4 2.7-5.3 3.5-8.5 1.4 1.2 2 2.6 2 4 1.4-1 2.8-3.3 2.7-6 3.3 2.4 5.8 6.3 5.8 10.5 0 3.9-3 6.5-7 6.5z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
  wall:'<rect x="3" y="5" width="18" height="14"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
  dive:'<circle cx="17.5" cy="5.5" r="2.2"/><path d="M3 19l6-3 3-5 5 1M9 16l4 3M12 11l-3-4H5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  news:'<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4"/>',
  medkit:'<rect x="3.5" y="7" width="17" height="13" rx="1.5"/><path d="M9 7V4.5h6V7M12 10.5v6M9 13.5h6"/>',
  scale:'<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
  skip:'<path d="M5 5l9 7-9 7zM17 5v14"/>',
  finish:'<path d="M5 21V4M5 4h14v9H5"/><path d="M9 4v9M13 4v9M5 8.5h14" stroke-dasharray="2 2"/>',
  tool:'<path d="M14.5 6.5a4 4 0 0 0-5.3 5L3.5 17.2l3.3 3.3 5.7-5.7a4 4 0 0 0 5-5.3L15 12l-3-3z"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  bench:'<path d="M3 11h18M5 11V8h14v3M5 11v8M19 11v8M3 15h18"/>',
  swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  tired:'<circle cx="12" cy="12" r="9"/><path d="M8 10.5h2M14 10.5h2M9 16h6"/>',
  temple:'<path d="M3 9l9-5 9 5zM4 20h16M5 9v9M9 9v9M15 9v9M19 9v9"/>',
  inbox:'<path d="M4 13l2-8h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5M12 3v7M9 7l3 3 3-3"/>',
  book:'<path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1zM20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z"/>',
  rocket:'<path d="M12 3c4 2 6 6 5 11l-2.5 2.5h-5L7 14C6 9 8 5 12 3z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M9.5 16.5L8 21l4-2 4 2-1.5-4.5"/>',
  sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
  music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  child:'<circle cx="12" cy="5.5" r="2.5"/><path d="M12 8v7M8 10.5l4 1.5 4-1.5M9.5 21l2.5-6 2.5 6"/>',
  chat:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  dot:'<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>',
  sq:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
  pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  bag:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  yacht:'<path d="M3 17h18l-3 4H6z"/><path d="M12 3v12M12 4l6 9h-6M12 6l-5 7h5"/>',
  plane:'<path d="M21 15.5L13 11V4.5a1.5 1.5 0 0 0-3 0V11l-8 4.5V17l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-4.5l8 2.5z"/>',
  watch:'<rect x="7" y="7" width="10" height="10" rx="2.5"/><path d="M9 7l1-4h4l1 4M9 17l1 4h4l1-4M12 10v2.5l1.5 1"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  house:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><rect x="10" y="14" width="4" height="6"/>',
  tv:'<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
  backgammon:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M5 4l1.5 6L8 4M9 4l1.5 6L12 4M12 20l1.5-6L15 20M16 20l1.5-6L19 20"/>'
};
/* emoji → ikon adı (renkli olanlar sınıfla renk alır) */
const EMOJI_IC={
  "🏐":"ball","🏆":"trophy","🎓":"skill","❤️":"heart","💗":"heart","💕":"heart","🏠":"home","📋":"table","📈":"chart","✍️":"pen","🤝":"shake","💾":"disk","⚙️":"gear","❓":"help","🎁":"gift",
  "🇹🇷":"flag","🇪🇺":"star","🛡️":"shield","🛒":"cart","⚡":"bolt","👟":"shoe","😴":"tired","🍳":"sun","🎯":"target","📰":"news","✅":"check","✔️":"check","✓":"check","▫️":"sq","💪":"dumbbell",
  "😄":"smile","🙂":"smile","😊":"smile","😕":"meh","😐":"meh","😞":"sad","😩":"sad","😓":"sad","😢":"sad","😬":"meh","😮‍💨":"tired","💎":"diamond","©️":"crown","⭐":"star","🌟":"star","✨":"star","🥇":"medal","🥈":"medal","🥉":"medal","🏅":"medal",
  "📊":"chart","🚌":"bus","🏋️":"dumbbell","📸":"camera","🎰":"dice","🪙":"coin","💵":"coin","💰":"coin","💸":"coin","🎉":"star","🔒":"lock","👥":"users","🧑‍🏫":"whistle","📣":"mega","👨‍👩‍👧":"family",
  "🧘":"lotus","⚠️":"warn","🔧":"tool","🛎️":"bell","🩼":"medkit","🤕":"medkit","⚖️":"scale","⏭️":"skip","🏁":"finish","💥":"fire","🛑":"hand","🤸":"dive","🔥":"fire","🖐️":"hand","🖐":"hand","🧱":"wall","👊":"hand",
  "⏱️":"clock","⏸":"clock","⏸️":"clock","🪑":"bench","🔄":"swap","🏛️":"temple","👑":"crown","📥":"inbox","📖":"book","✖":"x","❌":"x","🚀":"rocket","🏖️":"sun","🎤":"mic","🎬":"camera","🎵":"music","🧒":"child","🎲":"dice","🚗":"car","🏎️":"car",
  "💬":"chat","📅":"calendar","🗓️":"calendar","🔑":"key","📍":"pin","👜":"bag","🛥️":"yacht","✈️":"plane","⌚":"watch","📱":"phone","🏡":"house","🏢":"house","🏰":"house","📺":"tv","🥤":"can","🍺":"can","🥾":"shoe",
  "🧠":"skill","👀":"target","🙌":"hand","👏":"hand","🤩":"star","😎":"smile","🥳":"star","🎊":"star","📉":"chart","🧳":"bag","👨‍⚕️":"medkit","🩺":"medkit","🥗":"heart","💆":"lotus","🗞️":"news","📢":"mega",
  "🔴":"dot r","⚫":"dot k","🟢":"dot g","🟩":"sq g","🟥":"sq r","🟨":"sq y","🔵":"dot b","🟡":"dot y","▶":"play","▶️":"play","◀":"back","⬅️":"back","➡️":"next","▲":"up","▼":"down","🏃":"dive","🕹️":"dice","🎮":"dice",
  "🍀":"star","📁":"inbox","😔":"sad","💔":"heart","🇵🇱":"flag","🇮🇹":"flag","🇧🇷":"flag","🇯🇵":"flag","🌍":"plane","🦵":"shoe","🧤":"hand","🪢":"tool","📹":"camera","🧊":"can","🤵":"users","🛋️":"house","🖼️":"diamond","🚲":"car","🏍️":"car","🚙":"car","⛵":"yacht","🌉":"house","🌾":"lotus","🥐":"sun","🧥":"shirt","💄":"smile","💍":"diamond","🚘":"car","🎥":"camera","🍕":"can","🍵":"can","💝":"heart","📞":"phone","✉️":"inbox","🍷":"can","💘":"heart","🛁":"lotus","🌃":"house","🕵️":"target","💒":"heart","🎂":"gift","🥹":"smile","🏥":"medkit","☎️":"phone","💊":"medkit","🚨":"warn","⚔️":"fire","🥂":"star","📚":"book","✌️":"hand","💫":"star","📒":"book","💯":"check","🔟":"medal","🌠":"star","🦾":"dumbbell","⬆️":"up","🏔️":"up","🦅":"rocket","📜":"book","⬇️":"down","🌱":"lotus","🤔":"meh","👋":"hand","🆕":"star","✋":"hand","🐐":"crown","🔁":"swap","🪶":"pen","👕":"shirt","☕":"can","🧿":"target","🎓️":"skill","🎪":"star","🏟️":"temple","🧑‍🤝‍🧑":"users","💼":"bag","📝":"pen","🧾":"news","🛠️":"tool","🚑":"medkit","⛱️":"sun","🌊":"sun","🎽":"shirt","👕":"shirt"
};
ICON_P.shirt='<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3c0 2-1.5 3-4 3S8 5 8 3z"/>';
function icon(n,cls=""){const [k,c]=String(n).split(" ");return`<svg class="ic ${c||""} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${k}"/></svg>`}
function iconSprite(){
  if(document.getElementById("ic-sprite"))return;
  const d=document.createElement("div");d.id="ic-sprite";d.style.cssText="position:absolute;width:0;height:0;overflow:hidden";
  d.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg"><defs>${Object.entries(ICON_P).map(([k,p])=>`<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</symbol>`).join("")}</defs></svg>`;
  document.body.appendChild(d);
}
/* en uzun eşleşme önce (ZWJ dizileri) */
const EMOJI_KEYS=Object.keys(EMOJI_IC).sort((a,b)=>b.length-a.length);
const EMOJI_RE=new RegExp("("+EMOJI_KEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+"|\\p{Extended_Pictographic}\\uFE0F?(?:\\u200D\\p{Extended_Pictographic}\\uFE0F?)*|[\\u{1F1E6}-\\u{1F1FF}]{2})","gu");
const SKIP_TAG={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,SELECT:1,TITLE:1,CANVAS:1,svg:1,SVG:1};
function iconizeText(node){
  const t=node.nodeValue;if(!t||!EMOJI_RE.test(t))return;EMOJI_RE.lastIndex=0;
  const par=node.parentNode;if(!par||SKIP_TAG[par.nodeName])return;
  if(par.nodeName==="OPTION"){node.nodeValue=t.replace(EMOJI_RE,"").replace(/^\s+/,"");return}
  const frag=document.createDocumentFragment();let last=0,m;
  while((m=EMOJI_RE.exec(t))){
    if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
    const k=EMOJI_IC[m[0]]||EMOJI_IC[m[0].replace(/\uFE0F/g,"")];
    if(k){const s=document.createElement("span");s.className="icw";s.innerHTML=icon(k);frag.appendChild(s.firstChild)}
    last=m.index+m[0].length;
  }
  if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));
  par.replaceChild(frag,node);
}
function iconize(root){
  if(!root)return;
  if(root.nodeType===3){iconizeText(root);return}
  if(root.nodeType!==1||SKIP_TAG[root.nodeName])return;
  if(root.nodeName==="SELECT"){root.querySelectorAll("option").forEach(o=>{o.textContent=o.textContent.replace(EMOJI_RE,"").replace(/^\s+/,"")});return}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))list.push(n);
  list.forEach(iconizeText);
}
function uiInit(){
  if(typeof document==="undefined"||!document.body||!window.MutationObserver)return;
  iconSprite();
  const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")iconize(m.target);else m.addedNodes.forEach(iconize)}});
  mo.observe(document.body,{childList:true,subtree:true,characterData:true});
  iconize(document.body);
}
try{if(typeof window!=="undefined"&&window.MutationObserver&&document.body)uiInit()}catch(e){console.warn(e)}
