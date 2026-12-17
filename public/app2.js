/* Member screens: home, live browse, Sugar Mummies, confessions, inbox + live chat, pricing, profile */
(function(){
var LG=localStorage.getItem("mm_lang")||"en",ES=null,cur=null,SW=[],ME=null;
var D={
en:{discover:"Browse",sugar:"Sugar Mummies",confessions:"Confessions",inbox:"Inbox",profile:"Profile",pricing:"Pricing",pricingTitle:"Simple pricing",pricingSub:"Browsing is free. Upgrade to message without limits.",waHelp:"Need help? Chat on WhatsApp",pass:"Pass",like:"Like",message:"Message",save:"Save profile",saved:"Saved ✓",photos:"My photos",add:"Add photo",verify:"Verify with a selfie",vOnly:"Verified only",online:"Online now",none:"No more profiles right now.",send:"Send",typing:"typing…",noChats:"No conversations yet.",resend:"Resend confirmation email",ref:"Your referral code",forgot:"Forgot password?",name:"Name",bio:"About me",interests:"Interests (comma separated)",city:"City",country:"Country",height:"Height (cm)",religion:"Religion",goal:"Looking for",languages:"Languages (comma separated)",match:"It’s a match! 🎉",sent:"Submitted. We’ll review it soon.",close:"Close",type:"Type a message",home:"Home",dl:"Download my data",del:"Delete my account",delAsk:"Type your password to permanently delete your account and all your data:",blockq:"Block this person? You will no longer see each other.",blocked:"Blocked",reportq:"Why are you reporting this person?",reported:"Thanks, we will review it.",warn:"⚠️ Never send money, M-Pesa codes or personal details to someone you have not met in person.",flagm:"This message mentions money or contact details. Be careful, it may be a scam.",bl:"Block",rp:"Report",unlock:"Unlock everything",choose:"Choose",best:"Best value",likedBtn:"See who liked you",fFree:"Browse, like and 3 messages a day",fMsg:"Unlimited messages",fLike:"See who liked you",fFilt:"Verified and online filters",fAll:"Everything in Plus",fSave:"Save KES 498",login:"Log in",logout:"Log out",email:"Email",password:"Password",create:"Create account",plan:"My plan",free:"Free",active:"Active until",likesIn:"Likes received",matches:"Matches",msgs7:"Messages (7 days)",strength:"Profile strength",recent:"Recent payments",todo:"To improve your profile:",cemail:"Confirm your email"},
sw:{discover:"Tazama",sugar:"Sugar Mummies",confessions:"Ushuhuda",inbox:"Ujumbe",profile:"Wasifu",pricing:"Bei",pricingTitle:"Bei nafuu",pricingSub:"Kutazama ni bure. Boresha ili utume ujumbe bila kikomo.",waHelp:"Unahitaji msaada? Ongea nasi WhatsApp",pass:"Ruka",like:"Penda",message:"Tuma ujumbe",save:"Hifadhi wasifu",saved:"Imehifadhiwa ✓",photos:"Picha zangu",add:"Ongeza picha",verify:"Thibitisha kwa selfie",vOnly:"Waliothibitishwa tu",online:"Wako mtandaoni",none:"Hakuna wasifu zaidi kwa sasa.",send:"Tuma",typing:"anaandika…",noChats:"Hakuna mazungumzo bado.",resend:"Tuma tena barua pepe ya uthibitisho",ref:"Msimbo wako wa mwaliko",forgot:"Umesahau nenosiri?",name:"Jina",bio:"Kunihusu",interests:"Vipendwa (tenga kwa koma)",city:"Mji",country:"Nchi",height:"Urefu (cm)",religion:"Dini",goal:"Natafuta",languages:"Lugha (tenga kwa koma)",match:"Mmependana! 🎉",sent:"Imetumwa. Tutaipitia hivi karibuni.",close:"Funga",type:"Andika ujumbe",home:"Nyumbani",dl:"Pakua data yangu",del:"Futa akaunti yangu",delAsk:"Andika nenosiri lako ili kufuta akaunti yako na data zote kabisa:",blockq:"Mzuie mtu huyu? Hamtaonana tena.",blocked:"Amezuiwa",reportq:"Kwa nini unaripoti mtu huyu?",reported:"Asante, tutaipitia.",warn:"⚠️ Usitume pesa, nambari za M-Pesa au taarifa binafsi kwa mtu ambaye hujakutana naye ana kwa ana.",flagm:"Ujumbe huu unataja pesa au mawasiliano. Kuwa mwangalifu, huenda ni utapeli.",bl:"Zuia",rp:"Ripoti",unlock:"Fungua kila kitu",choose:"Chagua",best:"Thamani bora",likedBtn:"Ona waliokupenda",fFree:"Tazama, penda na ujumbe 3 kwa siku",fMsg:"Ujumbe bila kikomo",fLike:"Ona waliokupenda",fFilt:"Vichujio vya waliothibitishwa na mtandaoni",fAll:"Kila kitu cha Plus",fSave:"Okoa KES 498",login:"Ingia",logout:"Toka",email:"Barua pepe",password:"Nenosiri",create:"Fungua akaunti",plan:"Mpango wangu",free:"Bure",active:"Unatumika hadi",likesIn:"Waliokupenda",matches:"Mmependana",msgs7:"Ujumbe (siku 7)",strength:"Nguvu ya wasifu",recent:"Malipo ya hivi karibuni",todo:"Boresha wasifu wako:",cemail:"Thibitisha barua pepe"}
};
var t=function(k){return D[LG][k]||D.en[k]||k};
var css=document.createElement("style");
css.textContent=".modal{z-index:50}.sc{aspect-ratio:3/4;border-radius:18px;background-size:cover;background-position:center;display:flex;align-items:flex-end;color:#fff;overflow:hidden;touch-action:pan-y}.sc div{width:100%;padding:16px;background:linear-gradient(transparent,#000b)}.row{display:flex;gap:8px;justify-content:center;margin:12px 0;flex-wrap:wrap}.ph{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ph div{position:relative;aspect-ratio:1;background-size:cover;border-radius:10px}.ph b{position:absolute;top:4px;right:4px;background:#000a;color:#fff;border-radius:99px;width:22px;height:22px;text-align:center;cursor:pointer}.bb{max-width:80%;padding:8px 12px;border-radius:14px;margin:4px 0;background:var(--card);border:1px solid var(--bd)}.bb.me{margin-left:auto;background:var(--pr);color:#fff;border:0}.toast{position:fixed;top:calc(12px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);background:var(--tx);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:40;max-width:90%}";
document.head.appendChild(css);

function toast(m){var e=document.createElement("div");e.className="toast";e.textContent=m;document.body.appendChild(e);setTimeout(function(){e.remove()},3500)}
function pclose(){var p=$("pn");if(p)p.remove()}
function panel(h,onclose,wide){var v=$("view");if(v){v.innerHTML='<div class="in'+(wide?" wide":"")+'">'+h+'</div>';window.scrollTo(0,0);return v}var p=$("pn")||document.createElement("div");p.id="pn";p.className="pn";p.innerHTML='<div class="in"><p><button class="btn o" id="px">← '+t("close")+'</button></p>'+h+'</div>';document.body.appendChild(p);$("px").onclick=function(){p.remove();cur=null};return p}
function markNav(activeId){["n0","n1","ns","nc","n2","np","n3"].forEach(function(id){var b=$(id);if(b)b.classList.toggle("on",id===activeId)})}

function live(){
 if(!T||ES||T.indexOf("static_")===0)return;
 var base=(window.CFG&&CFG.apiBase)?CFG.apiBase.replace(/\/+$/,""):"";
 ES=new EventSource(base+"/api/stream?t="+encodeURIComponent(T));
 ES.addEventListener("msg",function(e){var d=JSON.parse(e.data);if(cur&&cur.id==d.from){bub(d.body,0,d.flag);$("ty")&&($("ty").textContent="")}else toast("💬 "+d.name+": "+d.body)});
 ES.addEventListener("typing",function(e){if(cur&&cur.id==JSON.parse(e.data).from&&$("ty")){$("ty").textContent=t("typing");clearTimeout(window._ty);window._ty=setTimeout(function(){$("ty").textContent=""},2500)}});
 ES.addEventListener("like",function(){toast("❤️ Someone liked you")});
 ES.addEventListener("match",function(e){toast(t("match"))});
 ES.addEventListener("verified",function(e){toast(JSON.parse(e.data).ok?"✅ Verified!":"Selfie not approved, try again")});
 ES.addEventListener("certificate",function(e){var c=JSON.parse(e.data);toast("🏆 Connection Certificate issued: "+c.code);if(SCR===confessions)confessions()});
 ES.addEventListener("confession",function(){if(SCR===confessions)confessions()});
 ES.addEventListener("presence",function(e){var d=JSON.parse(e.data);if(d.type==="member_joined"&&d.user)toast("🟢 "+d.user.name+" just joined live!");if(SCR===browseView&&$("livePl"))loadLiveMembers()});
}

function logout(){try{localStorage.removeItem("mm_token")}catch(x){}location.href="/"}

// ---- Plans pop-up ----
function closeP(){var m=$("pl2");if(m)m.remove()}
function plans(why){closeP();var m=document.createElement("div");m.className="modal on";m.id="pl2";
 var pc=function(n,pr,per,fs,id,hot){return'<div class="card'+(hot?" hot":"")+'" style="margin:8px 0"><b>'+n+'</b>'+(hot?' <span class="tag">'+t("best")+'</span>':"")+'<div style="font-size:24px;font-weight:800">'+pr+' <small class="mu" style="font-size:13px;font-weight:400">'+per+'</small></div><ul style="margin:6px 0">'+fs.map(function(f){return"<li>"+t(f)+"</li>"}).join("")+'</ul><button class="btn'+(hot?"":" o")+'" id="'+id+'" style="width:100%">'+t("choose")+'</button></div>'};
 m.innerHTML='<div class="card" style="max-height:92vh;overflow:auto"><h2 style="font-size:22px">⭐ '+t("unlock")+'</h2>'+(why?'<p class="mu">'+esc(why)+'</p>':"")+'<div class="card" style="margin:8px 0;opacity:.8"><b>'+t("free")+'</b><ul style="margin:6px 0"><li>'+t("fFree")+'</li></ul></div>'+pc("Plus","KES 999","/ 30 days",["fMsg","fLike","fFilt"],"p1",0)+pc("Premium","KES 2,499","/ 90 days",["fAll","fSave"],"p2",1)+'<button class="btn o" id="px2" style="width:100%">'+t("close")+'</button></div>';
 document.body.appendChild(m);
 var P=function(id,n,a,k){$(id).onclick=function(){closeP();pay(n,a);PLAN=k}};P("p1","Plus – 1 month","KES 999","plus");P("p2","Premium – 3 months","KES 2,499","premium");$("px2").onclick=closeP}

function likedList(L){panel('<h2>❤️ '+t("likedBtn")+'</h2>'+(L.map(function(p){return'<div class="card" style="margin:8px 0"><b>'+esc(p.name)+", "+p.age+(p.verified?" ✅":"")+'</b> <span class="mu">'+esc(p.city||"")+'</span><div class="row" style="justify-content:flex-start"><button class="btn o" onclick="like('+p.id+')">♥</button><button class="btn" onclick="chat('+p.id+',\''+esc(p.name).replace(/[\'\\]/g,"")+'\')">💬</button></div></div>'}).join("")||'<p class="mu">—</p>'))}

// ---- Home Dashboard ----
var TD={photo:"photos",bio:"bio",interests:"interests",city:"city",height:"height",religion:"religion",goal:"goal",languages:"languages",email:"cemail",selfie:"verify"};
function home(){api("/dashboard").then(function(d){var u=d.user,pl=u.premium?t("active")+" "+new Date(u.premium_until).toLocaleDateString():t("free"),
 tile=function(n,l){return'<div class="card" style="text-align:center;padding:12px"><div style="font-size:26px;font-weight:800">'+n+'</div><div class="mu" style="font-size:12px">'+l+'</div></div>'};
 panel('<h2>👋 '+esc(u.name)+(u.verified?" ✅":"")+'</h2>'+(d.warnings||[]).slice(-1).map(function(w){return'<div class="card" style="border-color:#c1121f;margin:8px 0"><b>⚠️ Notice from our team</b><p style="margin:6px 0 0">'+esc(w.text)+'</p></div>'}).join("")+'<div class="card"><b>'+t("plan")+':</b> '+pl+'<div class="row"><button class="btn" id="u1">Plus · KES 999</button><button class="btn o" id="u2">Premium · KES 2,499</button><button class="btn o" id="u6">❤️ '+t("likedBtn")+'</button></div></div>'+
 '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0">'+tile(d.likes,t("likesIn"))+tile(d.matches,t("matches"))+tile(d.msgs,t("msgs7"))+'</div>'+
 '<div class="card" style="margin-bottom:12px"><b>Quick explore</b><div class="row" style="justify-content:flex-start"><button class="btn o" id="q1">💞 Browse singles (Live)</button><button class="btn o" id="q2">👑 Sugar Mummies</button><button class="btn o" id="q3">💌 Confessions & Proof</button><button class="btn o" id="q4">⭐ Pricing</button></div></div>'+
 '<div class="card"><b>'+t("strength")+': '+d.strength+'%</b><div style="background:var(--bd);border-radius:99px;height:10px;margin:8px 0"><div style="width:'+d.strength+'%;height:10px;border-radius:99px;background:var(--pr)"></div></div>'+(d.todo.length?'<p class="mu" style="margin:6px 0">'+t("todo")+'</p><ul>'+d.todo.map(function(k){return"<li>"+t(TD[k])+"</li>"}).join("")+'</ul><button class="btn o" id="u4">'+t("profile")+'</button>':"")+'</div>'+
 (d.payments.length?'<h3>'+t("recent")+'</h3>'+d.payments.map(function(p){return'<div class="card" style="margin:6px 0;font-size:14px">'+p.plan+' · KES '+p.amount+' · '+(p.status=="paid"?"✅":p.status=="pending"?"⏳":"❌")+' <span class="mu">'+new Date(p.ts).toLocaleDateString()+'</span></div>'}).join(""):"")+
 '<p class="mu">'+t("ref")+': <b>'+esc(u.ref_code||"")+'</b></p><p><button class="btn o" id="u5">'+t("logout")+'</button></p>');$("u5").onclick=logout;
 var P=function(id,n,a,k){$(id).onclick=function(){pclose();pay(n,a);PLAN=k}};P("u1","Plus – 1 month","KES 999","plus");P("u2","Premium – 3 months","KES 2,499","premium");$("u6").onclick=function(){api("/likedme").then(likedList).catch(function(){})};
 $("q1").onclick=function(){SCR=browseView;markNav("n1");browseView()};
 $("q2").onclick=function(){SCR=sugarMummies;markNav("ns");sugarMummies()};
 $("q3").onclick=function(){SCR=confessions;markNav("nc");confessions()};
 $("q4").onclick=function(){SCR=pricing;markNav("np");pricing()};
 var b=$("u4");if(b)b.onclick=profile}).catch(function(x){toast(x.message)})}

// ---- Live Browse Singles (with Sample Demo Profiles + Real-Time Online Members) ----
function loadLiveMembers(){
 var g=$("bfg")?$("bfg").value:"",c=$("bfc")?$("bfc").value:"",o=$("bfo")&&$("bfo").checked?1:0;
 api("/live-members?gender="+encodeURIComponent(g)+"&country="+encodeURIComponent(c)+"&online="+o).then(function(d){
  if($("onlinePill"))$("onlinePill").textContent="🟢 "+d.onlineCount+" online now · "+d.totalJoined+" joined";
  if($("livePl")){
   $("livePl").innerHTML=d.members.map(function(p){
    var init=esc((p.name||"M")[0]).toUpperCase();
    var bg=p.isSugarMummy?"#5c1324":p.online?"#1d4e3a":"#2b1820";
    var ph0=photoUrl(p,0);
    var avStyle=ph0?'background-image:url('+ph0+');background-size:cover;background-position:center;color:transparent':'background:'+bg;
    var safeName=esc(p.name).replace(/[^a-zA-Z0-9 ]/g,"");
    return '<div class="card"><div class="av" style="'+avStyle+'">'+init+'</div><b>'+esc(p.name)+', '+p.age+'</b> '+(p.online?'<span class="ver">🟢 Online</span>':'<span class="mu" style="font-size:12px">Offline</span>')+(p.verified?' <span class="ver">✓ Verified</span>':'')+'<div class="mu" style="font-size:14px">'+esc((p.city?p.city+", ":"")+p.country)+(p.isMe?" · <b>You</b>":"")+'</div>'+(p.bio?'<p class="mu" style="font-size:13px;margin:6px 0">'+esc(p.bio)+'</p>':"")+'<div>'+(p.interests||[]).map(function(tg){return'<span class="tag">'+esc(tg)+'</span>'}).join("")+'</div>'+(p.isMe?"":'<p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn o" style="padding:7px 14px;font-size:13px" onclick="like('+p.id+',\''+safeName+'\').then(function(){chat('+p.id+',\''+safeName+'\')})">♥ '+t("like")+'</button><button class="btn" style="padding:7px 14px;font-size:13px" onclick="chat('+p.id+',\''+safeName+'\')">💬 '+t("message")+'</button></p>')+'</div>';
   }).join("")||'<p class="mu">No members match those filters yet.</p>';
  }
  if($("demoPl")){
   $("demoPl").innerHTML=d.demoProfiles.map(function(p){
    return '<div class="card"><div class="av" style="background:'+esc(p.color||"#333")+'">'+esc(p.name[0])+'</div><b>'+esc(p.name)+', '+p.age+'</b> '+(p.verified?'<span class="ver">✓ Verified</span>':'')+'<div class="mu" style="font-size:14px">'+esc(p.city)+', '+esc(p.country)+'</div><p class="mu" style="font-size:13px;margin:6px 0">'+esc(p.bio||"")+'</p><div>'+(p.interests||[]).map(function(tg){return'<span class="tag">'+esc(tg)+'</span>'}).join("")+'</div></div>';
   }).join("")||'<p class="mu">No sample profiles match those filters.</p>';
  }
 }).catch(function(x){if($("livePl"))$("livePl").innerHTML='<p class="mu">'+esc(x.message)+'</p>'});
}

function browseView(){
 panel('<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="margin:0">Browse singles</h2><p class="mu" style="margin:4px 0 0">Live joined members update automatically as people join and come online.</p></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="live-pill" id="onlinePill">🟢 Loading live status…</span><button class="btn o" id="swBtn" style="padding:8px 16px;font-size:13px">💞 Swipe Mode</button></div></div>'+
 '<div class="bar"><select id="bfg"><option value="">Everyone</option><option>Man</option><option>Woman</option></select><select id="bfc"><option value="">Any country</option><option>Kenya</option><option>Ghana</option><option>Nigeria</option><option>Uganda</option></select><label style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer"><input type="checkbox" id="bfo" style="width:auto"> '+t("online")+'</label></div>'+
 '<h3 style="margin:26px 0 4px">Live members &amp; online now</h3><div class="g" id="livePl"></div>'+
 '<h3 style="margin:34px 0 4px">Sample profiles</h3><p class="mu" style="margin:0 0 12px">Sample profiles shown for demonstration only.</p><div class="g" id="demoPl"></div>',null,true);
 $("bfg").onchange=$("bfc").onchange=$("bfo").onchange=loadLiveMembers;
 $("swBtn").onclick=swipe;
 loadLiveMembers();
}

// ---- Swipe Mode ----
function swipe(){var p=panel('<h2>'+t("discover")+'</h2><div class="row" style="justify-content:flex-start"><button class="btn o" id="bkB" style="padding:7px 14px;font-size:13px">← Back to Browse grid</button><label><input type="checkbox" id="fv"> '+t("vOnly")+'</label><label><input type="checkbox" id="fo"> '+t("online")+'</label></div><div id="sk"></div>');$("bkB").onclick=browseView;$("fv").onchange=$("fo").onchange=ld;ld()}
function ld(){api("/browse?verified="+($("fv").checked?1:0)+"&online="+($("fo").checked?1:0)).then(function(L){SW=L;card()}).catch(function(x){if(x.status==402){$("fv").checked=false;$("fo").checked=false;ld()}else $("sk").textContent=x.message})}
function card(){var p=SW[0],k=$("sk");if(!p){k.innerHTML='<p class="mu">'+t("none")+'</p>';return}
 var ph0=photoUrl(p,0);
 k.innerHTML='<div class="sc" id="c" style="background-color:#7b1e34;'+(ph0?"background-image:url("+ph0+")":"")+'"><div><b style="font-size:22px">'+esc(p.name)+", "+p.age+(p.verified?" ✅":"")+(p.boosted?" 🚀":"")+'</b><br>'+esc(p.city||"")+", "+esc(p.country||"")+" · "+p.score+'% match'+(p.online?" 🟢":"")+'<br><small>'+esc(p.bio||"")+'</small></div></div><div class="row"><button class="btn o" id="bp">✕ '+t("pass")+'</button><button class="btn" id="bl">♥ '+t("like")+'</button><button class="btn o" id="bm">💬 '+t("message")+'</button></div>';
 var c=$("c"),x0=0;c.ontouchstart=function(e){x0=e.touches[0].clientX};c.ontouchend=function(e){var dx=e.changedTouches[0].clientX-x0;if(dx>80)go(1);else if(dx<-80)go(0)};
 $("bp").onclick=function(){go(0)};$("bl").onclick=function(){go(1)};$("bm").onclick=function(){chat(p.id,p.name)}}
function go(l){var p=SW.shift();if(l)api("/like/"+p.id,{method:"POST"}).then(function(d){if(d.match)toast(t("match"))}).catch(function(x){toast(x.message)});card()}

// ---- Sugar Mummies VIP Connections ----
function loadSugarMummies(){
 var c=$("smCountry")?$("smCountry").value:"",o=$("smOnline")&&$("smOnline").checked?1:0;
 api("/sugarmummies?country="+encodeURIComponent(c)+"&online="+o).then(function(L){
  $("smGrid").innerHTML=L.map(function(p){
   return '<div class="card"><span class="vip-badge">👑 '+esc(p.vipTier||"VIP Patron")+'</span><div class="av" style="'+(photoUrl(p,0)?'background-image:url('+photoUrl(p,0)+');background-size:cover;background-position:center;color:transparent':'background:linear-gradient(145deg,#3a1521,#7b1e34)')+'">'+esc(p.name[0])+'</div><b>'+esc(p.name)+', '+p.age+'</b> '+(p.online?'<span class="ver">🟢 Online</span>':'<span class="mu" style="font-size:12px">Away</span>')+(p.verified?' <span class="ver">✓ Verified</span>':'')+'<div class="mu" style="font-size:14px">'+esc(p.city+', '+p.country)+'</div><p class="mu" style="font-size:14px;margin:8px 0">'+esc(p.bio)+'</p><div><span class="tag">✨ '+esc(p.allowanceNote||"VIP Support")+'</span>'+(p.interests||[]).map(function(tg){return'<span class="tag">'+esc(tg)+'</span>'}).join("")+'</div><p style="margin:14px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" style="padding:8px 16px;font-size:13px" onclick="like('+p.id+',\''+esc(p.name).replace(/[^a-zA-Z0-9 ]/g,"")+'\').then(function(){chat('+p.id+',\''+esc(p.name).replace(/[^a-zA-Z0-9 ]/g,"")+'\')})">♥ Connect</button><button class="btn o" style="padding:8px 16px;font-size:13px" onclick="chat('+p.id+',\''+esc(p.name).replace(/[^a-zA-Z0-9 ]/g,"")+'\')">💬 Message</button></p></div>';
  }).join("")||'<p class="mu">No Sugar Mummy profiles match those filters right now.</p>';
 }).catch(function(x){$("smGrid").innerHTML='<p class="mu">'+esc(x.message)+'</p>'});
}

function sugarMummies(){
 var wlLink="https://wa.me/"+(window.CFG?CFG.whatsapp:"")+"?text="+encodeURIComponent("Hi LoveBridge International, I would like VIP Sugar Mummy introduction assistance.");
 panel('<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px"><div><h2 style="margin:0">👑 Sugar Mummies &amp; VIP Patrons</h2><p class="mu" style="margin:4px 0 0">Discreet, verified 18+ connections with generous mature patrons.</p></div><a class="btn" href="'+wlLink+'" target="_blank" rel="noopener">💬 VIP Concierge</a></div>'+
 '<div class="bar"><select id="smCountry"><option value="">Any country</option><option>Kenya</option><option>Ghana</option><option>Uganda</option><option>Nigeria</option></select><label style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer"><input type="checkbox" id="smOnline" style="width:auto"> '+t("online")+'</label></div>'+
 '<div class="g" id="smGrid"></div>',null,true);
 $("smCountry").onchange=$("smOnline").onchange=loadSugarMummies;
 loadSugarMummies();
}

// ---- Confessions, Proof of Connection & Certificates ----
function confessions(){
 panel('<h2>💌 Confessions &amp; Proof of Connection</h2><p class="mu">Share your LoveBridge story, post proof of your connection, and view any official certificates issued to you.</p>'+
 '<div id="myCerts"></div>'+
 '<form class="card" id="cfForm" style="margin:20px 0"><h3 style="margin:0 0 8px">Post your confession or proof of connection</h3><label>Headline</label><input id="cfTitle" placeholder="e.g. We met on LoveBridge and just celebrated 3 months!" required><label>Partner’s name</label><input id="cfPartner" placeholder="e.g. Grace M."><label>Date you connected</label><input id="cfDate" type="date"><label>Proof note (optional)</label><input id="cfProof" placeholder="e.g. Dinner in Westlands / Mutual match verified"><label>Your confession / story</label><input id="cfStory" placeholder="Tell members how your connection happened…" required><p style="margin:14px 0 0"><button class="btn" type="submit">Share Proof of Connection</button></p><div class="msg" id="cfMsg"></div></form>'+
 '<h3 style="margin:26px 0 8px">Verified couple stories</h3><div id="cfList"></div>',null,true);

 api("/certificates").then(function(certs){
  if(!certs.length){$("myCerts").innerHTML="";return}
  $("myCerts").innerHTML='<h3>🏆 Your Official Connection Certificates</h3><div class="g" style="margin-bottom:18px">'+certs.map(function(c){
   return '<div class="cert-card"><div class="vip-badge">Verified Connection</div><h3>'+esc(c.title)+'</h3><p style="font-size:18px;font-weight:700;margin:6px 0">'+esc(c.memberOne)+' &amp; '+esc(c.memberTwo)+'</p><p class="mu">'+esc(c.note)+'</p><p style="font-size:13px;margin:10px 0"><b>Certificate ID:</b> '+esc(c.code)+' · <b>Issued:</b> '+esc(c.issuedDate)+'</p><button class="btn o" onclick="window.print()">🖨️ Print Certificate</button></div>';
  }).join("")+'</div>';
 }).catch(function(){});

 api("/confessions").then(function(list){
  $("cfList").innerHTML='<div class="g">'+list.map(function(item){
   return '<div class="card"><b>'+esc(item.title)+'</b><div class="mu" style="font-size:13px;margin:4px 0">By '+esc(item.authorName)+(item.partnerName?' &amp; '+esc(item.partnerName):"")+(item.metDate?' · Connected '+esc(item.metDate):"")+'</div><p style="margin:8px 0">'+esc(item.story)+'</p>'+(item.proofNote?'<span class="tag">✓ '+esc(item.proofNote)+'</span>':"")+'</div>';
  }).join("")+'</div>';
 }).catch(function(x){$("cfList").innerHTML='<p class="mu">'+esc(x.message)+'</p>'});

 $("cfForm").onsubmit=function(e){
  e.preventDefault();
  $("cfMsg").textContent="";
  api("/confessions",{method:"POST",body:{title:$("cfTitle").value,partnerName:$("cfPartner").value,metDate:$("cfDate").value,proofNote:$("cfProof").value,story:$("cfStory").value}}).then(function(){
   toast("💌 Confession posted!");
   confessions();
  }).catch(function(x){$("cfMsg").textContent=x.message});
 };
}

// ---- Inbox & live chat ----
function inbox(){var p=panel('<h2>'+t("inbox")+'</h2><div id="il"></div>');api("/inbox").then(function(L){$("il").innerHTML=L.map(function(c){return'<div class="card" style="margin:8px 0;cursor:pointer" data-i="'+c.id+'" data-n="'+esc(c.name)+'"><b>'+esc(c.name)+'</b><br><span class="mu">'+esc(c.body)+'</span></div>'}).join("")||'<p class="mu">'+t("noChats")+'</p>';[].forEach.call(document.querySelectorAll("[data-i]"),function(e){e.onclick=function(){chat(+e.dataset.i,e.dataset.n)}})})}
function bub(b,me,flag){var m=$("ms");if(!m)return;var d=document.createElement("div");d.className="bb"+(me?" me":"");d.textContent=b;if(flag&&!me){var w=document.createElement("div");w.style.cssText="font-size:12px;color:#b02a37;margin-top:4px";w.textContent=t("flagm");d.appendChild(w)}m.appendChild(d);m.scrollTop=m.scrollHeight}
chat=function(id,name){cur={id:id,name:name};
 panel('<h2>'+esc(name||"")+' <small id="ty" class="mu"></small></h2><p class="row" style="justify-content:flex-start;margin:0;gap:8px"><button class="btn" id="waUnlock" style="padding:6px 14px;font-size:13px">🔓 Unlock WhatsApp</button><button class="btn o" id="cb" style="padding:5px 12px;font-size:13px">🚫 '+t("bl")+'</button><button class="btn o" id="cr" style="padding:5px 12px;font-size:13px">⚠️ '+t("rp")+'</button></p><div id="waRevealed" style="display:none;margin:10px 0" class="card"></div><div class="card" style="font-size:13px;background:#fff3cd;color:#664d03;border-color:#ffe69c;margin:8px 0">'+t("warn")+'<div id="mLeft" style="margin-top:6px;font-weight:700"></div></div><div id="ms" style="min-height:46vh"></div><div class="row"><input id="mi" placeholder="'+t("type")+'" style="flex:1"><button class="btn" id="mb">'+t("send")+'</button></div>');
 function showUnlockedWa(info){
  if(!info||!$("waRevealed"))return;
  $("waRevealed").style.display="block";
  $("waRevealed").innerHTML='<b>✅ WhatsApp Unlocked for '+esc(name||"member")+':</b> <span style="font-size:15px;font-weight:700">'+esc(info.phone)+'</span> <a class="btn" href="'+esc(info.waUrl)+'" target="_blank" rel="noopener" style="padding:6px 14px;font-size:13px;margin-left:8px">💬 Chat on WhatsApp</a>';
  if($("waUnlock"))$("waUnlock").style.display="none";
 }
 api("/messages/"+id).then(function(res){
  var L=Array.isArray(res)?res:(res.messages||[]);
  L.forEach(function(m){bub(m.body,m.fromu!=id,m.flag)});
  if(!Array.isArray(res)){
   if($("mLeft"))$("mLeft").textContent=res.premium?"Unlimited Premium messaging active ✓":(res.remaining>0?"Free site inbox messages left before upgrade: "+res.remaining+" of 3":"3/3 free messages used — upgrade to Premium to continue messaging.");
   if(res.unlockedWhatsapp)showUnlockedWa(res.unlockedWhatsapp);
  }
 });
 $("waUnlock").onclick=function(){
  api("/like/"+id,{method:"POST"}).catch(function(){}).then(function(){
   return api("/unlock-whatsapp/"+id);
  }).then(showUnlockedWa).catch(function(x){if(x&&x.status!==402)toast(x.message)});
 };
 var last=0;
 $("mi").oninput=function(){if(Date.now()-last>2000){last=Date.now();api("/typing/"+id,{method:"POST"})}};
 function snd(){var v=$("mi").value.trim();if(!v)return;api("/messages/"+id,{method:"POST",body:{body:v}}).then(function(d){
  bub(v,1);$("mi").value="";
  if($("mLeft"))$("mLeft").textContent=d.premium?"Unlimited Premium messaging active ✓":(d.remaining>0?"Free site inbox messages left before upgrade: "+d.remaining+" of 3":"3/3 free messages used — upgrade to Premium to continue messaging.");
  if(d.limitReached){plans("You’ve exchanged 3 free messages! Pay for Plus or Premium to continue unlimited messaging and unlock their WhatsApp number.");}
 }).catch(function(x){if(x.status!==402)toast(x.message)})}
 $("mb").onclick=snd;$("mi").onkeydown=function(e){if(e.key=="Enter")snd()};
 $("cb").onclick=function(){if(confirm(t("blockq")))api("/block/"+id,{method:"POST"}).then(function(){pclose();cur=null;toast(t("blocked"));if($("view"))home()})};
 $("cr").onclick=function(){var r=prompt(t("reportq"));if(r)api("/report/"+id,{method:"POST",body:{reason:r}}).then(function(){toast(t("reported"))})}};
function dlData(){fetch("/api/me/export",{headers:{Authorization:"Bearer "+T}}).then(function(r){return r.blob()}).then(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="my-data.json";document.body.appendChild(a);a.click();a.remove()})}
function delAcct(){var p=prompt(t("delAsk"));if(p)api("/me/delete",{method:"POST",body:{password:p}}).then(logout).catch(function(x){toast(x.message)})}

// ---- Profile editor ----
function shrink(f,cb){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",.8))};im.src=r.result};r.readAsDataURL(f)}
function profile(){api("/me").then(function(m){ME=m;var F=function(id,k,v,ty){return'<label>'+t(k)+'</label><input id="'+id+'" '+(ty?'type="'+ty+'"':"")+' value="'+esc(v||"")+'">'};
 panel('<h2>'+t("profile")+(m.verified?" ✅":"")+'</h2><h3>'+t("photos")+'</h3><div class="ph" id="ph">'+m.photos.map(function(i,idx){var u=photoUrl(m,idx)||(apiBase()+"/api/photo/"+i);return'<div style="background-image:url('+u+')"><b data-d="'+i+'">×</b></div>'}).join("")+'</div><div class="row"><label class="btn o">'+t("add")+'<input type="file" accept="image/*" id="pf" hidden></label><label class="btn o">'+t("verify")+'<input type="file" accept="image/*" capture="user" id="sf" hidden></label></div>'+
 F("e1","name",m.name)+'<label>'+t("bio")+'</label><input id="e2" value="'+esc(m.bio||"")+'">'+F("e3","interests",(m.interests||[]).join(", "))+F("e4","city",m.city)+F("e5","country",m.country)+F("e6","height",m.height,"number")+F("e7","religion",m.religion)+F("e8","goal",m.goal)+F("e9","languages",(m.languages||[]).join(", "))+
 '<p><button class="btn" id="sv">'+t("save")+'</button> <span id="ok" class="msg"></span></p><hr><p class="mu">'+t("ref")+': <b>'+esc(m.ref_code||"")+'</b> — '+location.origin+'/?ref='+esc(m.ref_code||"")+'</p>'+(m.email_ok?"":'<p><button class="btn o" id="rs">'+t("resend")+'</button></p>')+'<hr><p><button class="btn o" id="dl">'+t("dl")+'</button> <button class="btn o" id="dx" style="color:#c62828;border-color:#c62828">'+t("del")+'</button></p>');
 var sp=function(a){return a.split(",").map(function(s){return s.trim()}).filter(Boolean)};
 $("sv").onclick=function(){api("/me",{method:"PUT",body:{name:$("e1").value,bio:$("e2").value,interests:sp($("e3").value),city:$("e4").value,country:$("e5").value,height:$("e6").value,religion:$("e7").value,goal:$("e8").value,languages:sp($("e9").value)}}).then(function(){$("ok").textContent=t("saved")}).catch(function(x){$("ok").textContent=x.message})};
 $("pf").onchange=function(){shrink(this.files[0],function(u){api("/photos",{method:"POST",body:{image:u}}).then(profile).catch(function(x){toast(x.message)})})};
 $("sf").onchange=function(){shrink(this.files[0],function(u){api("/verify-selfie",{method:"POST",body:{image:u}}).then(function(){toast(t("sent"))}).catch(function(x){toast(x.message)})})};
 [].forEach.call(document.querySelectorAll("[data-d]"),function(b){b.onclick=function(){api("/photos/"+b.dataset.d,{method:"DELETE"}).then(profile)}});
 $("dl").onclick=dlData;$("dx").onclick=delAcct;var r=$("rs");if(r)r.onclick=function(){api("/resend-verification",{method:"POST"}).then(function(){toast("📧 Sent")})}})}

// ---- Pricing ----
function pricing(){
 var wlLink="https://wa.me/"+(window.CFG?CFG.whatsapp:"");
 panel('<section id="pricing" style="padding:12px 0 0"><h2>'+t("pricingTitle")+'</h2><p class="mu">'+t("pricingSub")+'</p><div class="g">'+
 '<div class="card"><b>'+t("free")+'</b><div class="price">KES 0</div><ul><li>'+t("fFree")+'</li></ul><button class="btn o" id="pr0">'+t("discover")+'</button></div>'+
 '<div class="card hot"><b>Plus · 1 month</b><div class="price">KES 999 <small>/ month</small></div><ul><li>'+t("fMsg")+'</li><li>'+t("fLike")+'</li><li>'+t("fFilt")+'</li></ul><button class="btn" id="pr1">Upgrade</button></div>'+
 '<div class="card"><b>Premium · 3 months</b><div class="price">KES 2,499 <small>/ 3 months</small></div><ul><li>'+t("fAll")+'</li><li>'+t("fSave")+'</li><li>Priority support</li></ul><button class="btn o" id="pr2">Upgrade</button></div>'+
 '</div><div class="card" style="margin-top:20px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px"><div><b>💬 Payment Support</b><p class="mu" style="margin:4px 0 0">Need help activating your Plus or Premium plan? Chat with us on WhatsApp.</p></div><a class="btn o" href="'+wlLink+'" target="_blank" rel="noopener">'+t("waHelp")+'</a></div></section>',null,true);
 $("pr0").onclick=function(){SCR=browseView;markNav("n1");browseView()};
 $("pr1").onclick=function(){pay("Plus – 1 month","KES 999");PLAN="plus"};
 $("pr2").onclick=function(){pay("Premium – 3 months","KES 2,499");PLAN="premium"};
}

// ---- Dashboard page wiring ----
var _a=api;api=function(p,o){return _a(p,o).catch(function(e){if(e.status==401&&!(o&&o.noRedirect)){try{localStorage.removeItem("mm_token")}catch(x){}location.replace("login.html")}else if(e.status==402)plans(e.message);throw e})};
var SCR=home;
function nav(){
 [["n0","home","🏠",home],["n1","discover","💞",browseView],["ns","sugar","👑",sugarMummies],["nc","confessions","💌",confessions],["n2","inbox","💬",inbox],["np","pricing","⭐",pricing],["n3","profile","👤",profile]].forEach(function(x){
  var b=$(x[0]);if(!b)return;
  b.textContent=x[2]+" "+t(x[1]);
  b.onclick=function(){
   SCR=x[3];
   markNav(x[0]);
   if(x[0]==="np")history.replaceState(null,"","#pricing");
   else if(location.hash==="#pricing")history.replaceState(null,"",location.pathname);
   x[3]();
  };
 });
 $("nl").textContent=LG=="sw"?"EN":"SW";
 $("lo").textContent=t("logout");
}
$("nl").onclick=function(){LG=LG=="sw"?"en":"sw";localStorage.setItem("mm_lang",LG);nav();SCR()};
$("lo").onclick=logout;
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
 window.onPaidSuccess=function(u){ME=u;if(cur&&cur.id)chat(cur.id,cur.name)};
 if(!T)location.replace("login.html");else{api("/me").then(function(m){ME=m;live();nav();if(location.hash==="#pricing"){SCR=pricing;markNav("np");pricing()}else if(location.hash==="#browse"){SCR=browseView;markNav("n1");browseView()}else{markNav("n0");home()}}).catch(function(e){if(!e||e.status!==401){nav();if(location.hash==="#pricing"){SCR=pricing;markNav("np");pricing()}else if(location.hash==="#browse"){SCR=browseView;markNav("n1");browseView()}else{markNav("n0");home()}}})}
window.addEventListener("hashchange",function(){if(!T)return;if(location.hash==="#pricing"){SCR=pricing;markNav("np");pricing()}else if(location.hash==="#browse"){SCR=browseView;markNav("n1");browseView()}});
})();
