import { countries, fields, open } from "./cohort.mjs";
export function enrollment(e, usa) {
  const config = JSON.stringify({
    countries,
    fields,
    usa,
    open: open(e),
    agreement: e.AGREEMENT_URL,
    privacy: e.PRIVACY_URL,
    version: e.TERMS_VERSION,
  }).replaceAll("<", "\\u003c");
  return "<script>const config=" + config + "</script>";
}
export const controls = `
<style>
select,textarea{background:#101115;border:1px solid #ffffff30;border-radius:10px;color:white;padding:12px;font:inherit;width:100%}textarea{resize:vertical;min-height:96px}#enroll label{display:block;margin:14px 0}#enroll input:not([type=checkbox]){width:100%;display:block}#enroll input[type=checkbox]{accent-color:#ffda99}#enroll a{text-decoration:underline;color:#ffda99}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:0 16px}#queue p,#files p{white-space:pre-wrap;overflow-wrap:anywhere}#queue select{width:auto;max-width:100%}#email{overflow-wrap:anywhere}#files:empty{display:none}#queue .line{border-top:1px solid #ffffff33;margin-top:14px}#queue textarea{min-height:60px}#queue .actions{margin:10px 0}
</style><section id="enroll" hidden></section>`;
export const client = String.raw`
const params=new URLSearchParams(location.search)
let intent=params.get('view')||sessionStorage.getItem('intent')||''
if(!['apply','waitlist','support'].includes(intent))intent=''
if(intent==='apply'&&!config.usa)intent='waitlist'
if(intent)sessionStorage.setItem('intent',intent)
const countryNames=new Intl.DisplayNames(['en'],{type:'region'})
const optionsFor=(values,name=x=>x)=>values.map(x=>new Option(name(x),x))
function select(options,label){
 const s=node('select','');s.setAttribute('aria-label',label);s.append(new Option(label,''),...options);return s
}
const countryOptions=()=>optionsFor(config.countries.filter(x=>x!=='US'),x=>countryNames.of(x)).sort((a,b)=>a.text.localeCompare(b.text))
function formFor(access){
 const wait=intent==='waitlist',box=el('#enroll')
 if(!intent||intent==='support'||(access&&(wait?access.waiting:access.application)))return
 box.hidden=false;box.replaceChildren(node('h2',wait?'International waitlist':'Apply for beta access'))
 box.append(node('p',wait?'For people outside the United States. We’ll use your verified email for availability updates.':'100 places · US residents aged 18 or older. Your 30 days of Pro start when you activate your first Mac.'))
 if(!config.open)box.append(node('p','Preview only. Enrollment is closed. No application or waitlist data will be submitted.'))
 if(config.open&&!access){box.append(node('p','Sign in or create an account to verify your email first.'));return}
 const f=node('form',''),grid=node('div','','fields');f.append(grid)
 const add=(parent,label,key,input,required=true)=>{
 const l=node('label','');input.name=key;input.required=required
 if(input.type==='checkbox')l.append(input,' '+label);else l.append(label,input)
 parent.append(l);return input}
 if(!wait)add(grid,'Full name','name',node('input','')).maxLength=120
 const email=add(grid,'Verified email','email',node('input',''));email.readOnly=true;email.value=access?Clerk.user.primaryEmailAddress.emailAddress:'Verified at sign-in'
 const c=add(grid,'Country','country',select(wait?countryOptions():[new Option('United States','US')],'Choose country'));if(!wait)c.value='US'
 if(!wait){
 for(const [key,label] of Object.entries({state:'State',model:'Mac model',processor:'Apple chip family',ram:'Memory (GB)',macOS:'macOS version',experience:'Game development experience'}))add(grid,label,key,select(optionsFor(config.fields[key]),'Choose one'))
 for(const [key,label] of [['reason','Why do you want to try Lumnos?'],['project','What would you like to make?']])add(f,label,key,node('textarea','')).maxLength=600
 }
 for(const [key,label] of wait?[['marketing','Also send me product news (optional)']]:[['age','I am 18 or older.'],['resident','I live in the United States.'],['accept','I accept the beta agreement and acknowledge the privacy notice.']]){
 const check=node('input','');check.type='checkbox';add(f,label,key,check,!wait)}
 if(config.open)for(const [url,title] of [[config.privacy,'Privacy notice'],[config.agreement,'Beta agreement']]){const link=node('a',title);link.href=url;link.target='_blank';link.rel='noopener';f.append(link,' ')}
 const submit=node('button',wait?'Join waitlist':'Submit application','primary');f.append(submit);box.append(f)
 if(!config.open)for(const x of f.elements)x.disabled=true
 f.onsubmit=async ev=>{ev.preventDefault();if(!config.open||!access)return
 const data=Object.fromEntries(new FormData(f));for(const x of f.querySelectorAll('[type=checkbox]'))data[x.name]=x.checked
 submit.disabled=true;try{await api(wait?'/waitlist':'/apply',{...data,version:config.version});location.replace('/account')}finally{submit.disabled=false}}
}
function showFiles(access){
 const box=el('#files'),a=access.application
 if(!access.us||access.blocked||a?.status!=='approved'||!access.releases.length)return
 box.append(node('h2','Download for Mac'))
 for(const r of access.releases){
 if(r.edition==='pro'&&(a.plan==='lite'||(a.plan==='trial'&&a.activated&&access.end*1000<=Date.now())))continue
 const btn=node('button','Download '+r.edition+' ↓','primary')
 box.append(node('h3',r.edition+' · '+r.version),node('p',date(r.created)+' · '+(r.bytes/1048576).toFixed(1)+' MB · macOS 26+ · '+(r.edition==='lite'?'16':'48')+' GB memory\n'+r.notes+'\nSHA-256 '+r.sha),btn)
 btn.onclick=async()=>{btn.disabled=true;try{
 const {token}=await api('/ticket',{edition:r.edition})
 const res=await fetch('/redeem',{method:'POST',headers:{Authorization:'Bearer '+await Clerk.session.getToken(),'Content-Type':'application/json'},body:JSON.stringify({token,edition:r.edition})})
 if(!res.ok)throw Error()
 const blob=await res.blob(),hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
 if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==r.sha)throw Error()
 const link=node('a','');link.href=URL.createObjectURL(blob);link.download='Lumnos-'+r.edition+'.dmg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }finally{btn.disabled=false}}
 }
 box.append(node('p','Open the disk image, drag Lumnos into Applications and launch it. Stay online for setup.'))
}
function dashboard(a){
 const app=a.application,eligible=app?.status==='approved'&&!a.blocked&&a.us
 sessionStorage.removeItem('intent')
 el('#remaining').textContent=a.owner?'Admin · Unlimited Pro':a.blocked?'Pro paused':app?.plan==='pro'&&app.status==='approved'?'Complimentary Pro':app?.status!=='approved'||app.plan==='lite'?'Lite · Free':!app.activated?'Pro · 30 days ready':Date.now()>=a.end*1000?'Lite · Free':'Pro · '+Math.ceil((a.end*1000-Date.now())/86400000)+' days left'
 el('#until').textContent=a.owner?(a.admin?'Owner access verified.':'Admin tools require recent two-factor sign-in. Open Edit profile → Security to enroll, then sign in again.'):('Application: '+(app?.status||'Not submitted')+(app?.activated&&app.plan==='trial'?' · Trial ends '+date(a.end):''))
 el('#notice').textContent=!a.us?'New activations and downloads are limited to US connections.':!eligible?'Downloads require beta approval.':!a.releases.length?'Approved. No signed installer is available yet.':'Your downloads are ready.'
 el('#email').textContent=(a.name?'Welcome, '+a.name+' · ':'')+Clerk.user.primaryEmailAddress.emailAddress
 el('#account').insertBefore(el('#enroll'),el('#files'));formFor(a);showFiles(a)
 el('#connect').hidden=!(eligible||a.admin)
 if(a.waiting){const b=node('button','Leave waitlist and unsubscribe');b.onclick=async()=>{await api('/leave');location.reload()};el('#hero').append(node('p','On the waitlist · '+countryNames.of(a.waiting.country)),b)}
 if(a.admin)review()
}
function review(){
 const box=el('#queue'),bar=node('div','','actions'),summary=node('p',''),list=node('div','')
 box.append(node('h2','Beta operations'),summary,bar,list)
 let view='applications',skip=0,filter='',sequence=0
 const load=async()=>{
 const seq=++sequence
 const data=await api('/review',{view,offset:skip,filter})
 if(seq!==sequence)return
 summary.textContent=data.approved+' approved · '+(100-data.approved)+' places left'
 list.replaceChildren()
 const opts=view==='applications'?optionsFor(['pending','approved','waitlisted','rejected']):view==='waitlist'?countryOptions():view==='events'?optionsFor(['download','activation','pause','approved']):null
 if(opts){const s=select(opts,'All '+view);s.value=filter;s.onchange=()=>{filter=s.value;skip=0;load()};list.append(s)}
 if(!data.rows.length)list.append(node('p','No matching records.'))
 if(['applications','waitlist'].includes(view)&&data.rows.length){
 const exportBtn=node('button','Export this page (JSON)');exportBtn.onclick=()=>{const a=node('a','');a.href=URL.createObjectURL(new Blob([JSON.stringify(data.rows,null,2)],{type:'application/json'}));a.download=view+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};list.append(exportBtn)}
 for(const r of data.rows){
 const item=node('article','','line');list.append(item)
 if(view!=='applications'){item.append(node('p',Object.entries(r).map(([k,v])=>k+': '+(k==='created'?date(v):v)).join('\n')));continue}
 item.append(node('strong',r.email+' · '+r.status+' · '+r.plan),node('p',Object.entries(JSON.parse(r.details)).map(([k,v])=>k+': '+v).join('\n')))
 const note=node('textarea','');note.placeholder='Private notes';note.value=r.notes;note.maxLength=800;item.append(note)
 const actions=node('div','','actions');item.append(actions)
 for(const [action,label] of Object.entries({note:'Save notes',approved:'Approve',rejected:'Reject',waitlisted:'Waitlist',lite:'Lite',trial:'Trial',pro:'Complimentary Pro',invite:'Queue invitation'})){
 const b=node('button',label);actions.append(b);b.disabled=action===r.status||action===r.plan||(action==='invite'&&r.status!=='approved')
 b.onclick=async()=>{if(!await ask(label+'?',r.email+' · Changing plan or withdrawing approval signs out connected Macs.'))return
 await api('/review',{id:r.owner,action,note:note.value});await load()}}
 }
 for(const [n,label] of [[-50,'Previous'],[50,'Next']]){const b=node('button',label);b.disabled=n<0?!skip:!data.more;b.onclick=()=>{skip+=n;load()};list.append(b)}
 }
 for(const v of ['applications','waitlist','reports','events','releases']){const b=node('button',v[0].toUpperCase()+v.slice(1));b.onclick=()=>{view=v;skip=0;filter='';load()};bar.append(b)}
 const stop=node('button','Disable all downloads');stop.onclick=async()=>{if(await ask('Disable all downloads?','Existing download tickets will also expire.')){await api('/review',{action:'disable'});load()}};bar.append(stop)
 el('#manage').addEventListener('click',load)
}
el('#report').onsubmit=async ev=>{ev.preventDefault();await api('/report',Object.fromEntries(new FormData(ev.target)));ev.target.reset();el('#receipt').textContent='Message received.'}
`;
