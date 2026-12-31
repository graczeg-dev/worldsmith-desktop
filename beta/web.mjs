export function page(e) {
  const host = new URL(e.CLERK_ISSUER);
  if (
    host.protocol !== "https:" ||
    !/^pk_(test|live)_[a-zA-Z0-9_-]+$/.test(e.CLERK_PK)
  )
    throw Error();
  return new Response(
    `<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Lumnos Games · Account</title>
<style>body{color:#eee;background:#101113;font:17px/1.55 system-ui;max-width:490px;margin:5vh auto;padding:20px;background:radial-gradient(ellipse at top,#28241e 0,#101113 62%) fixed}h1{letter-spacing:-.05em}button,input{border:0;padding:12px;border-radius:9px;margin:6px;font:inherit}input{width:90%}button{background:#ffd592;cursor:pointer}button:disabled{opacity:.5}section{margin:24px 0}small{color:#ccc}h1,#status{text-align:center}#auth{display:flex;justify-content:center}#status{color:#ddd;font-size:16px;text-wrap:balance}#status:empty{display:none}#issue{width:100%;margin:0}button:hover{filter:brightness(.94)}small{display:block;margin:10px 0}button:focus-visible{outline:3px solid #8badff}a{color:#ffda9c;text-underline-offset:4px}nav{display:flex;justify-content:space-between;align-items:center;font-size:14px}nav span{color:#ffda9c}h1 img{border-radius:22%;vertical-align:middle;margin-right:12px}#trial{padding:20px;border-radius:18px;background:#25211c;border:1px solid #765832}#trial strong{display:block;font-size:22px}#trial p{margin:6px 0;font-size:15px}#devices:empty:after{content:"No Macs connected yet."}#del{background:transparent;color:#ffb9ac;font-size:14px}#profile,#out{background:#333;color:white;font-size:15px}#notice{color:#c9c7c5;text-align:center;font-size:14px}</style>
<nav><a href="https://lumnos-games.pages.dev/">← Back to downloads</a><span>${e.CLERK_PK.startsWith("pk_test_")?"Beta preview":"Account"}</span></nav>
<h1><img src="https://lumnos-games.pages.dev/img/lumnos-pro.png" width="46" height="46" alt="">Lumnos Games</h1><p id="status">Connecting securely…</p>${e.CLERK_PK.startsWith("pk_test_")?'<p id="notice">Test accounts only. Use a unique test password. This trial applies to beta builds only. Public Mac downloads cannot pair yet.</p>':""}<div id="auth"></div><main hidden>
<section id="trial"><strong id="remaining"></strong><p id="until"></p><p>Lite stays free. No automatic charges.</p><a href="https://lumnos-games.pages.dev/#editions">Download Lite ↓</a></section>
<section><button id="issue">Get Mac sign-in code</button><input readonly hidden aria-label="Sign-in code"><small>Paste the code only into your Lumnos Games app within three minutes. Never share it.</small></section>
<h2>Your Macs</h2><div id="devices"></div><p>Revoked devices can use a previously issued offline license for up to seven days, never beyond trial expiry.</p>
<button id="profile">Account settings</button><button id="out">Sign out of browser</button><button id="del">Delete account</button></main>
<script crossorigin="anonymous" src="${host.origin}/npm/@clerk/ui@1/dist/ui.browser.js"></script>
<script crossorigin="anonymous" data-clerk-publishable-key="${e.CLERK_PK}" src="${host.origin}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
<script>
const el=s=>document.querySelector(s)
async function api(path,body={}){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await Clerk.session.getToken()},body:JSON.stringify(body)})
 if(!r.ok)throw Error();return r.json()}
window.onunhandledrejection=()=>el('#status').textContent='Unable to complete that request. Refresh and sign in again.'
async function devices(){const list=await api('/devices');el('#devices').replaceChildren();for(const d of list){
 const b=document.createElement('button');b.textContent='Revoke Mac '+d.device.slice(0,8)+' · '+new Date(d.seen*1000).toLocaleDateString()
 b.onclick=async()=>{await api('/revoke',{device:d.device});await devices()};el('#devices').append(b)}}
async function start(){await Clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor}});if(!Clerk.user){
 el('#status').textContent='Lite is free. Your 30-day Pro trial starts when you sign up. No card required.'
 const options={routing:'hash',forceRedirectUrl:location.origin,signUpForceRedirectUrl:location.origin,signInForceRedirectUrl:location.origin,signUpUrl:location.origin+'/?signup=1',signInUrl:location.origin+'/',appearance:{variables:{colorPrimary:'#3246c5',borderRadius:'0.85rem'}}}
 if(new URLSearchParams(location.search).has('signup'))Clerk.mountSignUp(el('#auth'),options)
 else Clerk.mountSignIn(el('#auth'),options)
 return}
 el('#status').textContent=Clerk.user.primaryEmailAddress.emailAddress;const end=Clerk.user.createdAt.getTime()+30*86400000
 const days=Math.ceil((end-Date.now())/86400000)
 el('#remaining').textContent=days>0?'Pro trial · '+days+(days===1?' day left':' days left'):'Pro trial ended'
 el('#until').textContent=(days>0?'Ends ':'Ended ')+new Date(end).toLocaleString()
 if((await api('/access')).admin){
  el('#remaining').textContent='Admin · Unlimited Pro'
  el('#until').textContent='No trial expiry or subscription required.'
 }
 el('main').hidden=false;await devices()}
let expiry
el('#issue').onclick=async()=>{
 const field=el('input'),button=el('#issue')
 button.disabled=true
 try {
  const {code}=await api('/code')
  clearTimeout(expiry)
  field.value=code;field.hidden=false;field.select()
  expiry=setTimeout(()=>{field.value='';field.hidden=true},180000)
 }finally{button.disabled=false}
}
el('#profile').onclick=()=>Clerk.openUserProfile()
el('#out').onclick=()=>Clerk.signOut({redirectUrl:location.origin})
el('#del').onclick=async()=>{if(prompt('Delete your account and device access? Local projects remain. Type DELETE to confirm.')==='DELETE'){await api('/delete',{confirm:'DELETE'});location.replace('/')}}
start()
</script></html>`,
    {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
