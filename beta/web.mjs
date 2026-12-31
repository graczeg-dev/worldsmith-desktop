import {enrollment,controls,client} from "./enrollment.mjs"
export function page(e,usa) {
  const host = new URL(e.CLERK_ISSUER);
  if (
    host.protocol !== "https:" ||
    !/^pk_(test|live)_[a-zA-Z0-9_-]+$/.test(e.CLERK_PK)
  )
    throw Error();
  const nonce=crypto.randomUUID();
  return new Response(
    `<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Lumnos Games · Account</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1000px;padding:0 5% 80px;background:radial-gradient(ellipse at 80% 0,#302318,transparent 48%) fixed,#0c0d10;color:#faf8f5;font:16px/1.5 system-ui}nav,.row,.actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}nav,.row{justify-content:space-between}nav{padding:22px 0;border-bottom:1px solid #ffffff20}a{color:inherit;text-decoration:none}a:hover,summary{color:#ffda99}nav a:first-child{display:flex;align-items:center;gap:10px;font-weight:750;font-size:19px;letter-spacing:-.7px}img{border-radius:22%}button,input,.cta{border:1px solid #ffffff26;padding:11px 16px;font:600 14px system-ui;border-radius:12px;background:#252529;color:white;cursor:pointer}button:hover,.cta:hover{filter:brightness(1.12)}button:disabled{opacity:.5;cursor:default}input{background:#111216;min-width:0;flex:1;cursor:text}.primary,.cta{background:#ffda99;color:#201809}h1,h2,h3,p{margin:0}h1{font-size:clamp(32px,5vw,52px);letter-spacing:-.055em;line-height:1.12}h2{letter-spacing:-.04em;font-size:25px}p,small{color:#bcbcc5}p{margin:8px 0 18px}small{display:block;font-size:14px}section,details{background:#18191ddd;border:1px solid #ffffff1a;border-radius:20px;margin-top:18px;padding:clamp(17px,3vw,30px)}#hero,#pair{background:linear-gradient(115deg,#30271d,#18191d);border-color:#d6a76555}#auth{display:flex;justify-content:center}#intro{text-align:center;padding:40px 0 6px}#intro p{max-width:490px;margin:12px auto}#notice{font-size:13px;color:#e1bd89}#menu{margin:32px 0 24px}#menu button[aria-selected=true]{background:#faf8f5;color:#121315}.line{border-top:1px solid #ffffff1a;padding:18px 0}.line:first-child{margin-top:16px}strong{overflow-wrap:anywhere}summary{cursor:pointer;font-weight:600}#error{color:#ffba97}#error:empty{display:none}#matches{font:700 30px monospace;letter-spacing:3px;color:#ffda99}#manual{width:100%;margin:14px 0}dialog{max-width:min(420px,94vw);border:1px solid #ffffff30;border-radius:18px;background:#1b1c21;color:white;padding:24px;overflow-wrap:anywhere}dialog::backdrop{background:#000a}#adminRows button{font-size:13px;padding:9px 12px}[hidden]{display:none!important}@media(max-width:520px){body{padding-inline:14px}nav a:first-child{font-size:16px}nav{font-size:14px}.actions{gap:7px}button,.cta{padding:11px 12px}#intro{padding-top:24px}#menu{margin-top:20px}}
#auth{display:flex!important;justify-content:center!important;width:100%!important;max-width:100%!important}
#auth .cl-rootBox,#auth .cl-cardBox,#auth .cl-card{width:100%!important;max-width:400px!important;min-width:0!important}
#auth .cl-cardBox{box-shadow:0 12px 42px #2439620e!important;border:1px solid #dce2ed!important;border-radius:22px!important}
#auth .cl-card{padding:24px!important;box-shadow:none!important}
#auth .cl-footerAction{display:none}
#auth .cl-formButtonPrimary{background:#214fe4!important}
#auth .cl-socialButtonsBlockButton,#auth .cl-formButtonPrimary,#auth .cl-formFieldInput{min-height:44px;font-size:15px}
#auth .cl-card:has(input[name=emailAddress]) .cl-header,#auth .cl-header:empty{display:none}
#switch{display:flex;width:min(100%,400px);padding:4px;background:#f0f3f9;border-radius:14px;margin:0 auto 16px;gap:4px}
#switch a{flex:1;text-align:center;padding:10px 0;color:#526078;font-size:15px;font-weight:600;border-radius:11px}
#switch a[aria-current]{background:white;color:#214fe4;box-shadow:0 1px 4px #1423441a}
@media(max-width:460px){#auth .cl-card{padding:18px!important}#intro{padding:24px 0 8px!important}}
#user{position:relative}#avatar{width:44px;height:44px;padding:0;border-radius:50%;background:#eff4ff;color:#214fe4;border:1px solid #dce6ff}
#user #menu{position:absolute;z-index:9;top:52px;right:0;margin:0;width:min(280px,89vw);padding:10px;border:1px solid #dee5ef;border-radius:20px;box-shadow:0 15px 55px #15285b20;background:white}
#menu small,#menu button{display:block;width:100%;text-align:left;padding:10px 12px;overflow-wrap:anywhere;border:0;font-size:15px}
#menu #email{padding-bottom:0;color:#111827}#menu #remaining{color:#214fe4;padding-top:2px;margin-bottom:6px}#menu #out{color:#af2638}
#files{margin:clamp(38px,8vw,100px) auto 0;max-width:660px;text-align:center;border:none;padding:0;box-shadow:none}
#files h1{font-size:clamp(36px,5vw,54px);letter-spacing:-.055em;margin:0 0 10px}
#files #notice{margin:0 auto 30px;max-width:390px;line-height:1.55}
#files article{display:flex;gap:16px;align-items:center;padding:22px;border-radius:22px;border:1px solid #e1e7f0;margin:16px 0;text-align:left;box-shadow:0 8px 30px #18306908}
#files img{width:64px;height:64px;border-radius:15px}#files strong{font-size:20px;display:block}#files small{display:block;font-size:14px;margin-top:4px}
#files article button{margin-left:auto}#files .empty{background:#f6f8fc;padding:36px 18px;border-radius:24px}#files .empty img{margin:0 4px 12px}
#return{margin:24px 0 0}#user [hidden],#account [hidden],#return[hidden]{display:none!important}
@media(max-width:580px){#files article{flex-wrap:wrap;padding:16px;gap:12px}#files article button{width:100%}#files img{width:50px;height:50px}#files strong{font-size:17px}#files small{font-size:13px}}
</style>
<nav><a href="https://lumnos-games.pages.dev/"><svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path fill="#2255ed" d="M4 11 15 3v23l-11 10Z"/><path fill="#1430ae" d="M4 36 15 26h23l-9 10Z"/><path fill="#4c83ff" d="M28 1c1.5 7 3 9 11 11-8 2-9.5 4-11 11-2-7-4-9-11-11C24 10 26 8 28 1Z"/></svg>Lumnos Games</a><a href="https://lumnos-games.pages.dev/#editions">Beta &amp; setup</a><div id="user" hidden><button id="avatar" aria-expanded="false" aria-controls="menu" aria-label="Profile menu"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></svg></button>
<div id="menu" hidden><small id="email"></small><small id="remaining"></small><button id="home">Downloads</button><button id="profile">Edit profile</button><button id="settings">Account settings</button><button id="support">Support</button><button hidden id="manage">Admin</button><button id="out">Sign out</button></div></div></nav>
<div id="intro"><h1>Your account</h1><p>Connecting…</p></div>
<p id="error" role="alert"></p><div id="switch" hidden><a href="/?login=1">Sign in</a><a href="/?signup=1">Create account</a></div><div id="auth"></div>
${controls}<main hidden><button id="return" hidden>← Downloads</button>
<div id="account">
<section hidden id="pair"><h2>Connect this Mac?</h2><p>Only approve if you started sign-in in the Mac app and the code matches.</p><div id="matches"></div><p class="actions"><button class="primary" id="approve">Connect Mac</button><button id="cancel">Cancel</button></p></section>
<section id="files"><h1>Downloads</h1><p id="notice"></p></section>
<section id="hero" hidden><h2>Account settings</h2><p id="until"></p></section>
<section id="connect"><h2>Your Macs</h2><p>In the beta app, choose Lumnos → Account &amp; trial, then sign in. Approve the matching code here.</p><div id="devices"></div><small>Offline access may last up to seven days after disconnection.</small>
<details><summary>Connect with a manual code</summary><p>Use this if your browser doesn’t open automatically. Paste only into your Mac app within three minutes.</p><button id="issue">Get code</button><input id="manual" readonly hidden aria-label="Sign-in code"><button id="copy" hidden>Copy code</button></details></section>
<section id="help"><h2>Contact Lumnos</h2><form id="report"><p><select aria-label="Topic" name="kind"><option value="Bug">Report a bug</option><option value="Feedback">Submit feedback</option><option value="Support">Contact support</option></select></p><textarea name="message" required maxlength="1200" aria-label="Message" placeholder="Describe the issue. Leave out passwords and codes."></textarea><button>Send</button><p id="receipt" role="status"></p></form></section>
<details id="remove"><summary>Delete account</summary><p>Deleting your account removes device access. Projects stay on your Mac.</p><button id="del">Delete account</button></details></div>
<div id="admin" hidden><h1>Beta access</h1><section id="queue"></section><p id="stats"></p><form id="search" class="actions"><input type="search" id="query" aria-label="Find a member" placeholder="Search email or name"><button class="primary">Search</button></form><section><div class="row"><h2>Members</h2><button id="reload">Refresh</button></div><div id="adminRows"></div><div class="row"><button id="prev">← Previous</button><button id="next">Next →</button></div></section><p>Pausing Pro signs out all Macs. Offline licenses can remain valid for up to seven days. Lite stays free.</p></div>
</main><dialog><h2 id="question"></h2><p id="detail"></p><form method="dialog" class="actions"><button value="cancel">Cancel</button><button value="ok" class="primary">Confirm</button></form></dialog>
${enrollment(e,usa)}<script crossorigin="anonymous" src="${host.origin}/npm/@clerk/ui@1/dist/ui.browser.js"></script>
<script crossorigin="anonymous" data-clerk-publishable-key="${e.CLERK_PK}" src="${host.origin}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
<script>
const el=s=>document.querySelector(s)
async function api(path,body={}){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await Clerk.session.getToken()},body:JSON.stringify(body)})
 if(!r.ok){el('#error').textContent=(await r.json()).error||'Request unavailable.';throw Error()}return r.json()}
const warn=()=>el('#error').textContent||='Request failed. Refresh to check your account before retrying.'
window.onunhandledrejection=warn
const date=t=>new Date(t*1000).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})
function node(tag,text,cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
function ask(title,text){const d=el('dialog');el('#question').textContent=title;el('#detail').textContent=text;d.returnValue='';d.showModal();return new Promise(resolve=>d.onclose=()=>resolve(d.returnValue==='ok'))}
async function devices(){
 const list=await api('/devices'),box=el('#devices');box.replaceChildren()
 if(!list.length)box.append(node('p','No Macs connected yet.'))
 for(const d of list){const row=node('div','','line row'),b=node('button','Disconnect')
 b.onclick=async()=>{if(await ask('Disconnect this Mac?',d.device.slice(0,8))){await api('/revoke',{device:d.device});await devices()}}
 row.append(node('span','Mac '+d.device.slice(0,8)+' · '+date(d.seen)),b);box.append(row)}
}
let offset=0,query='',request=0
async function members(){
 const current=++request,box=el('#adminRows');box.replaceChildren(node('p','Loading members…'));el('#error').textContent=''
 const data=await api('/admin',{action:'list',offset,query});if(current!==request)return
 el('#stats').textContent=data.macs+' connected Macs · '+data.paused+' paused accounts'
 el('#prev').disabled=!offset;el('#next').disabled=!data.more;box.replaceChildren()
 if(!data.rows.length)box.append(node('p','No members found.'))
 for(const r of data.rows){
  const row=node('div','','line'),actions=node('div','','actions')
  row.append(node('strong',r.email),node('p',(r.owner?'Admin · Unlimited':r.blocked?'Paused':!r.end?'Not activated':(r.end*1000>Date.now()?'Ends ':'Expired ')+date(r.end))+' · Macs: '+r.macs))
  if(!r.owner)for(const [action,label] of [['extend7','+7 days'],['extend30','+30 days'],r.blocked?['resume','Resume Pro']:['pause','Pause Pro'],['disconnect','Sign out Macs']]){
   const b=node('button',label);actions.append(b)
   b.onclick=async()=>{if(!await ask(label+'?',r.email+(action.startsWith('extend')?' · Adds time to the current trial or starts today if expired.':action==='resume'?' · Restores remaining trial time.':' · Invalidates all Mac sessions.')))return
    actions.querySelectorAll('button').forEach(x=>x.disabled=true);await api('/admin',{id:r.id,action});await members()}
  }
  row.append(actions);box.append(row)
 }
}
const menu=el('#menu'),avatar=el('#avatar')
function toggleMenu(open){menu.hidden=!open;avatar.setAttribute('aria-expanded',String(open))}
avatar.onclick=()=>toggleMenu(menu.hidden)
document.addEventListener('click',ev=>{if(!avatar.contains(ev.target))toggleMenu(false)})
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!menu.hidden){toggleMenu(false);avatar.focus()}})
function screen(id){
 el('#admin').hidden=id!=='admin';el('#account').hidden=id==='admin'
 for(const key of ['files','hero','help'])el('#'+key).hidden=id!==key
 el('#connect').hidden=id!=='hero'||!canConnect
 el('#remove').hidden=id!=='hero'
 el('#return').hidden=id==='files'
 if(id==='admin')members()
 if(id==='hero'&&canConnect)devices()
 window.scrollTo(0,0)
}
let canConnect=false
for(const [key,id] of Object.entries({home:'files',manage:'admin',settings:'hero',support:'help',return:'files'}))el('#'+key).onclick=()=>screen(id)
el('#prev').onclick=()=>{offset=Math.max(0,offset-10);members()};el('#next').onclick=()=>{offset+=10;members()}
el('#reload').onclick=members;el('#search').onsubmit=e=>{e.preventDefault();offset=0;query=el('#query').value;members()}
const match=location.hash.match(/^#pair=([a-f0-9]{64})$/)
if(match){sessionStorage.setItem('pair',JSON.stringify({challenge:match[1],until:Date.now()+180000}));history.replaceState(null,'',location.pathname)}
function pairing(){
 const pair=JSON.parse(sessionStorage.getItem('pair')||'null');if(!pair)return
 const clear=()=>{sessionStorage.removeItem('pair');el('#pair').hidden=true}
 if(pair.until<Date.now()){clear();return}
 el('#pair').hidden=false;el('#matches').textContent=pair.challenge.slice(0,8).toUpperCase()
 el('#cancel').onclick=clear;el('#approve').onclick=async()=>{
 if(Date.now()>pair.until){clear();el('#error').textContent='Request expired. Start again in the Mac app.';return}
 el('#approve').disabled=true;await api('/pair',{challenge:pair.challenge});clear()
 el('#pair').replaceChildren(node('h2','Approved. Return to the Mac app.'));el('#pair').hidden=false;setTimeout(devices,5000)}
}
${client}
async function start(){
 if(!config.open&&(intent==='apply'||intent==='waitlist')){sessionStorage.removeItem('intent');formFor(null);return}
 await Clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor}});if(!Clerk.user){
 const signup=params.has('signup')||(!params.has('login')&&!!params.get('view')&&intent!=='support')
 el('#intro h1').textContent=signup?'Get started':'Welcome back'
 el('#intro p').textContent=${JSON.stringify(e.CLERK_PK.startsWith("pk_test_")?"Beta preview · Test accounts only.":"Sign in or create an account to continue.")}
 if(intent==='apply'||intent==='waitlist'){
 el('#intro p').textContent='First, verify your email. Then we’ll guide you through the '+(intent==='apply'?'application.':'waitlist.')

 }
 el('#switch').hidden=false;el('#switch').children[signup?1:0].setAttribute('aria-current','page')
 const options={routing:'hash',forceRedirectUrl:location.origin+'/account',signUpForceRedirectUrl:location.origin+'/account',signInForceRedirectUrl:location.origin+'/account',signUpUrl:location.origin+'/?signup=1',signInUrl:location.origin+'/?login=1',appearance:{variables:{colorPrimary:'#214fe4',colorBackground:'#ffffff',colorText:'#101524',borderRadius:'0.85rem'}}}
 if(signup)Clerk.mountSignUp(el('#auth'),options)
 else Clerk.mountSignIn(el('#auth'),options)
 return}
 el('#intro').hidden=true;el('#out').onclick=()=>{sessionStorage.removeItem('pair');Clerk.signOut({redirectUrl:location.origin})}
 const access=await api('/access')
 el('#manage').hidden=!access.admin;el('main').hidden=false
 dashboard(access)
 if(document.body.classList.contains('guided'))return
 el('nav a:nth-child(2)').hidden=true;el('#user').hidden=false
 canConnect=!el('#connect').hidden
 screen(intent==='support'?'help':'files')
 if(canConnect)pairing()}
let expiry
el('#issue').onclick=async()=>{
 const field=el('#manual'),button=el('#issue')
 button.disabled=true
 try {
  const {code}=await api('/code')
  clearTimeout(expiry)
  el('#copy').hidden=false;el('#copy').textContent='Copy code';field.value=code;field.hidden=false;field.select()
  expiry=setTimeout(()=>{el('#copy').hidden=true;field.value='';field.hidden=true},180000)
 }finally{button.disabled=false}
}
el('#profile').onclick=()=>Clerk.openUserProfile()
el('#copy').onclick=async()=>{await navigator.clipboard.writeText(el('#manual').value);el('#copy').textContent='Copied'}
el('#del').onclick=async()=>{if(prompt('Delete your account and device access? Local projects remain. Type DELETE to confirm.')==='DELETE'){await api('/delete',{confirm:'DELETE'});location.replace('/')}}
start()
</script></html>`.replaceAll("<script",'<script nonce="'+nonce+'"'),
    {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Content-Security-Policy":`default-src 'self'; media-src 'self' https://lumnos-games.pages.dev; script-src 'nonce-${nonce}' 'strict-dynamic' ${host.origin} https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://*.client.protect.clerk.com:* ${host.origin} https://*.clerk.com https://*.clerk.accounts.dev https://challenges.cloudflare.com; frame-src 'self' https://challenges.cloudflare.com https://*.clerk.accounts.dev https://*.clerk.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'`,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
