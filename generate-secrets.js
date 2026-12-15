// Run: npm run secrets   -> prints three random secrets to paste into your settings
const c=require('crypto');
for(const k of ['JWT_SECRET','ADMIN_KEY','CALLBACK_SECRET'])console.log(k+'='+c.randomBytes(32).toString('hex'));
