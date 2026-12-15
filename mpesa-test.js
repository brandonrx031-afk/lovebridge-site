// Run:  node mpesa-test.js 07XXXXXXXX
// Sends 3 STK push test requests (KES 1 each) with different callback addresses and prints Safaricom's answers.
// On LIVE mode your phone may get up to 3 prompts: just cancel them.
require('dotenv').config();
const E=process.env,phone0=(process.argv[2]||'').replace(/\D/g,'');
const phone=/^0[17]\d{8}$/.test(phone0)?'254'+phone0.slice(1):phone0;
if(!/^254[17]\d{8}$/.test(phone)){console.log('Usage: node mpesa-test.js 07XXXXXXXX');process.exit(1)}
const MP=E.MPESA_ENV==='live'?'https://api.safaricom.co.ke':'https://sandbox.safaricom.co.ke';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 console.log('Mode:',E.MPESA_ENV,'| Type:',E.MPESA_TYPE||'CustomerPayBillOnline','| Shortcode:',E.MPESA_SHORTCODE,'| PartyB:',E.MPESA_PARTYB||'(same as shortcode)');
 console.log('BASE_URL:',E.BASE_URL||'(empty)');
 const tr=await fetch(MP+'/oauth/v1/generate?grant_type=client_credentials',{headers:{Authorization:'Basic '+Buffer.from(E.MPESA_KEY+':'+E.MPESA_SECRET).toString('base64')}});
 const td=await tr.json().catch(()=>({}));console.log('Login to Safaricom:',tr.status,td.access_token?'OK':'FAILED '+JSON.stringify(td));
 if(!td.access_token)return;
 const ts=new Date().toISOString().replace(/\D/g,'').slice(0,14),pw=Buffer.from(E.MPESA_SHORTCODE+E.MPESA_PASSKEY+ts).toString('base64');
 const tests=[['A: your tunnel + secret path',`${E.BASE_URL}/api/pay-callback/${E.CALLBACK_SECRET}`],['B: your tunnel, short path',`${E.BASE_URL}/cb`],['C: neutral address (example.com)','https://example.com/callback']];
 for(const[label,url]of tests){
  const r=await fetch(MP+'/mpesa/stkpush/v1/processrequest',{method:'POST',headers:{Authorization:'Bearer '+td.access_token,'Content-Type':'application/json'},body:JSON.stringify({BusinessShortCode:E.MPESA_SHORTCODE,Password:pw,Timestamp:ts,TransactionType:E.MPESA_TYPE||'CustomerPayBillOnline',Amount:1,PartyA:phone,PartyB:E.MPESA_PARTYB||E.MPESA_SHORTCODE,PhoneNumber:phone,CallBackURL:url,AccountReference:'BWConnection',TransactionDesc:'Test'})});
  const t=await r.text();console.log('\n'+label+'\n  HTTP '+r.status+'\n  '+t.slice(0,300));await wait(3000)}
 console.log('\nSend me the three results (they contain no secrets).');
})().catch(e=>console.log('Test failed:',e.message));
