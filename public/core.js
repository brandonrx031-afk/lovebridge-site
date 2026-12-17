/* Shared helpers for the dashboard page */
function $(i){return document.getElementById(i)}
var T=null,PLAN=null;try{T=localStorage.getItem("mm_token")}catch(x){}
function apiBase(){return(window.CFG&&CFG.apiBase)?CFG.apiBase.replace(/\/+$/,""):""}
function photoUrl(p,idx){idx=idx||0;if(p&&p.photoPreviews&&p.photoPreviews[idx])return p.photoPreviews[idx];if(p&&p.photos&&p.photos[idx])return apiBase()+"/api/photo/"+p.photos[idx];return""}
function api(p,o){o=o||{};try{T=localStorage.getItem("mm_token")||T}catch(x){}o.headers=Object.assign({"Content-Type":"application/json"},T?{Authorization:"Bearer "+T}:{},o.headers||{});if(o.body&&typeof o.body!=="string")o.body=JSON.stringify(o.body);return fetch("/api"+p,o).then(function(r){return r.text().then(function(txt){var d={};try{d=JSON.parse(txt)}catch(_){d={error:txt||("HTTP "+r.status)}}if(!r.ok)throw Object.assign(new Error(d.error||"Error"),{status:r.status});return d})})}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function like(id,name){return api("/like/"+id,{method:"POST"}).then(function(d){if(typeof toast==="function")toast(d.match?"It’s a match! 🎉":"♥ Liked "+(name||"profile")+"!");else alert(d.match?"It’s a match! 🎉":"Like sent");return d}).catch(function(x){if(typeof toast==="function")toast(x.message);else alert(x.message)})}
function rep(id){var r=prompt("Why are you reporting this profile?");if(r)api("/report/"+id,{method:"POST",body:{reason:r}}).then(function(){alert("Thanks, we’ll review it.")})}
var PAYNAME="";fetch("/api/public").then(function(r){return r.json()}).then(function(d){PAYNAME=d.payName||""}).catch(function(){});
var wl="https://wa.me/"+(window.CFG?CFG.whatsapp:"");
if($("wa"))$("wa").href=wl;
function pay(plan,amt){PLAN=plan.indexOf("Plus")==0?"plus":"premium";$("pt").textContent=plan;$("pa").textContent=amt;$("pw").href=wl+"?text="+encodeURIComponent("Hi, I’ve paid "+amt+" for "+plan+".");$("pm").textContent="";$("pn2").textContent=PAYNAME?"Your M-Pesa prompt will show the name "+PAYNAME+". This is our payment account.":"";$("pb").disabled=false;$("md").classList.add("on")}
function poll(co,n){if(n>40){$("pm").textContent="Still waiting. If you paid, your plan will activate shortly.";$("pb").disabled=false;return}
 api("/pay/status/"+co,{noRedirect:true}).then(function(d){
  if(d.status=="paid"){$("pm").textContent="Payment received ✓ Unlimited messaging & WhatsApp unlock active until "+new Date(d.user.premium_until).toLocaleDateString()+(d.receipt?" · Receipt "+d.receipt:"");$("pb").disabled=false;if(typeof window.onPaidSuccess==="function")window.onPaidSuccess(d.user);return}
  if(d.status=="failed"||d.status=="expired"){$("pm").textContent="Payment was cancelled or failed"+(d.reason?" ("+d.reason+")":"")+". You have not been charged. Try again.";$("pb").disabled=false;return}
  setTimeout(function(){poll(co,n+1)},3000)}).catch(function(){setTimeout(function(){poll(co,n+1)},3000)})}
$("pb").onclick=function(){if(!T){$("pm").innerHTML='Please <a href="login.html">log in</a> first.';return}$("pb").disabled=true;$("pm").textContent="Sending payment request…";
 api("/pay/mpesa",{method:"POST",body:{plan:PLAN,phone:$("ph").value},noRedirect:true}).then(function(d){$("pm").textContent=d.message+" Waiting for confirmation…";poll(d.checkout,0)}).catch(function(x){if(x.status===401){try{localStorage.removeItem("mm_token")}catch(e){}$("pm").innerHTML='Session expired. Please <a href="login.html">log in again</a> to pay.'}else{$("pm").textContent=x.message}$("pb").disabled=false})};
