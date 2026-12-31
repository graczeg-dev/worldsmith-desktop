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
:root{color-scheme:light;--blue:#214fe4;--border:#dce2ed;--ink:#101524;--muted:#586578}
body{background:#fff;color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;max-width:1180px}
nav{border-color:var(--border);padding:19px 0}nav a:nth-child(2),#enroll a:not(.cta),summary,a:hover{color:var(--blue)}
section,details,dialog,#hero,#pair,#queue{color:var(--ink);background:white;border:1px solid var(--border);box-shadow:0 8px 28px #1e376706}
#hero,#pair{background:linear-gradient(110deg,#f2f6ff,#fff)}
p,small,#notice,#intro p,#email{color:var(--muted)}#matches{color:var(--blue)}#error{color:#a31d3d}
button,input,.cta,select,textarea{border:1px solid #d5ddeb;color:var(--ink);background:#fff;font:500 16px/1.4 system-ui;font-family:inherit;border-radius:12px;padding:12px 16px}
button,.cta{cursor:pointer;font-weight:600;display:inline-flex;align-items:center;justify-content:center}
input,select,textarea{font-size:16px;font-weight:400;min-width:0;max-width:100%}
.primary,.cta,#menu button[aria-selected=true]{background:var(--blue);border-color:var(--blue);color:white}
button:hover,.cta:hover{color:#173dab;background:#ecf2ff;filter:none}.primary:hover,.cta:hover{background:#143ebd;color:white}
.line,#queue .line{border-color:var(--border)}#hero .cta+.cta{background:white;color:var(--blue);border-color:#c3d3fb}
#intro{padding:46px 0 16px}#intro h1{font-size:38px}#auth{min-width:0}#auth .cl-cardBox{max-width:100%}
#enroll{margin:16px auto 0;max-width:586px;border-radius:26px;padding:clamp(22px,4vw,42px);box-shadow:0 18px 66px #2548770e}
.guided #account>:not(#enroll,.preview),.guided #menu{display:none}
.preview{margin:32px auto 0;text-align:center;max-width:580px;color:#50607a;font-size:14px;text-wrap:balance}
#enroll h1{font-size:clamp(29px,4vw,38px);letter-spacing:-.045em;outline:0}
#enroll small{font-weight:600;font-size:14px;color:#3c4e6c}
.symbol{display:grid;place-items:center;width:48px;height:48px;background:#edf3ff;border-radius:15px;color:var(--blue);margin-bottom:4px}
.symbol svg{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.8;width:26px}
.meter{display:flex;gap:7px;margin:18px 0 26px}.meter i{flex:1;height:4px;background:#e7edf6;border-radius:4px}.meter i.on{background:var(--blue)}
#enroll .pane{display:grid;gap:16px;margin-top:24px}#enroll label{margin:0;display:grid;gap:6px;font-size:14px;font-weight:600;min-width:0}
#enroll .fields{grid-template-columns:1fr 1fr}#enroll label.check{display:flex;gap:10px;align-items:flex-start;font-weight:450}
#enroll input[type=checkbox]{width:18px;height:18px;flex:none;accent-color:var(--blue);margin:2px 0}
#enroll input:read-only:not([type=checkbox]),#enroll select:disabled{background:#f6f8fb;color:#566478;opacity:1}
.steps{margin-top:28px;gap:10px}.steps .primary{min-width:48%}.steps button{font-size:16px}.steps button:first-child{border:0;color:#495977;padding-left:6px}
dl{display:grid;grid-template-columns:2fr 3fr;font-size:14px;gap:12px 16px;margin:0;padding:18px;background:#f6f8fc;border-radius:14px}
dt{color:var(--muted)}dd{margin:0;font-weight:550;overflow-wrap:anywhere}
:focus-visible{outline:3px solid #8daffe;outline-offset:3px}
@media(max-width:560px){#enroll .fields{grid-template-columns:1fr}#enroll{padding:18px;border-radius:20px}nav{padding:14px 0}.preview{margin-top:20px}#enroll small{font-size:12px}.steps button{font-size:14px}.meter{margin:10px 0 22px}#enroll .pane{gap:12px;margin-top:16px}#enroll dl{padding:12px;gap:8px}#enroll .symbol{width:38px;height:38px}#intro h1{font-size:30px}}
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
function formFor(access,draft={}){
 const wait=intent==='waitlist',box=el('#enroll'),preview=!config.open
 if(!intent||intent==='support'||(access&&(wait?access.waiting:access.application)))return
 if(!preview&&!access)return
 el('#intro').hidden=true;el('#auth').hidden=true;box.hidden=false
 document.body.classList.add('guided')
 el('nav a:nth-child(2)').href='/account'
 el('nav a:nth-child(2)').textContent=access?'Exit to account':'Sign in'
 const pages=wait?[
 ['Your country','Choose where you live so we can let you know when Lumnos arrives.'],
 ['Check your details','We’ll only send product news if you opt in.']
 ]:[
 ['About you','The beta is for US residents aged 18 or older.'],
 ['Your Mac','Open the Apple menu and choose About This Mac to find these details.'],
 ['Your game idea','A sentence or two is enough. No experience needed.'],
 ['Review your application','Check your details before sending. Use Back to make changes.']
 ]
 const symbols=[
 'M5 20v-1a7 5 0 0 1 14 0v1M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 'M4 16V6Q4 4 6 4H18Q20 4 20 6V16M2 17H22L20 20H4Z',
 'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z',
 'M4 12L9 17L20 6',
 'M2 12H22M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 2Q3 12 12 22Q21 12 12 2']
 const drawings=i=>{const img=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(img.namespaceURI,'path')
 img.setAttribute('viewBox','0 0 24 24');img.setAttribute('aria-hidden','true');path.setAttribute('d',symbols[i]);img.append(path);return img}
 const f=node('form',''),head=node('div','','row'),icon=node('div','','symbol'),count=node('small',''),progress=node('div','','meter')
 const title=node('h1',''),hint=node('p',''),controls=node('div','','row steps'),back=node('button','Back'),next=node('button','','primary')
 title.tabIndex=-1;title.setAttribute('aria-live','polite');back.type='button';f.noValidate=true
 head.append(icon,count);controls.append(back,next)
 box.replaceChildren(head,progress,title,hint,f)
 if(preview&&!el('.preview'))box.before(node('div','Preview only · Sample answers stay on this page. Nothing is submitted.','preview'))
 const panes=pages.map(()=>{const p=node('div','','pane');f.append(p);progress.append(node('i',''));return p})
 const last=panes.length-1,review=node('dl',''),labels={}
 const add=(i,label,key,input,required=true)=>{
 const l=node('label','');labels[key]=label;input.name=key;input.required=required
 if(input.type==='checkbox'){l.className='check';l.append(input,node('span',label))}
 else l.append(label,input)
 panes[i].append(l);return input}
 const input=(i,label,key,placeholder)=>{const x=add(i,label,key,node('input',''));x.placeholder=placeholder;x.maxLength=120;return x}
 f.autocomplete=preview?'off':'on'
 if(!wait)input(0,'Full name','name','Your first and last name')
 const email=input(0,'Email','email','you@example.com');email.type='email'
 if(preview)email.value=draft.email??'alex@example.com'
 else {email.value=Clerk.user.primaryEmailAddress.emailAddress;email.readOnly=true;panes[0].append(node('small','Verified sign-in email. Sign out to use another account.'))}
 const country=input(0,'Country','country','Type or choose a country')
 const choices=node('datalist','');choices.id='regions';country.setAttribute('list',choices.id)
 const regions=countryOptions();if(config.usa||preview)regions.unshift(new Option('United States','US'))
 for(const opt of regions)choices.append(new Option('',opt.text))
 panes[0].append(choices)
 country.value=draft.country??(wait?'':'United States')
 const region=()=>regions.find(o=>[o.text.toLowerCase(),o.value.toLowerCase()].includes(country.value.trim().toLowerCase()))
 country.oninput=()=>country.setCustomValidity('')
 country.onchange=()=>{
 const opt=region();if(!opt)return
 country.value=opt.text
 const path=opt.value==='US'?'apply':'waitlist'
 if(path===intent)return
 if(access&&(path==='apply'?access.application:access.waiting)){location.assign('/account');return}
 intent=path
 formFor(access,{email:email.value,country:country.value,name:f.elements.namedItem('name')?.value??draft.name})
 }
 if(!wait){
 add(0,'State','state',select(optionsFor(config.fields.state),'Choose state'))
 panes[1].classList.add('fields')
 for(const [key,label] of Object.entries({model:'Mac model',processor:'Chip',ram:'Memory (GB)',macOS:'macOS version',experience:'Game development experience'}))add(key==='experience'?2:1,label,key,select(optionsFor(config.fields[key]),'Choose one'))
 const examples=node('div',''),tabs=node('div','','row'),player=node('video','')
 player.controls=true;player.muted=true;player.playsInline=true;player.loop=true;player.preload='none'
 player.style.cssText='display:block;width:100%;aspect-ratio:16/9;background:#101828;border-radius:14px;margin:10px 0'
 tabs.style.cssText='display:flex;gap:6px;flex-wrap:wrap'
 examples.append(node('strong','Watch game examples'),player,tabs);panes[2].append(examples)
 for(const [id,name] of [['wolves','Iron Aurora'],['fox','Scarved Fox Sky'],['race','Neon Drift']]){
 const b=node('button',name);b.type='button';b.style.cssText='font-size:13px;padding:8px 10px;min-height:36px'
 tabs.append(b)
 const choose=play=>{
 for(const t of tabs.children){t.classList.toggle('primary',t===b);t.setAttribute('aria-pressed',String(t===b))}
 const base='https://lumnos-games.pages.dev/img/'+id
 player.poster=base+'.webp';player.src=base+'.mp4';player.setAttribute('aria-label',name+' gameplay')
 if(play)player.play().catch(()=>{})
 }
 b.onclick=()=>choose(true);if(id==='wolves')choose(false)
 }
 for(const [key,label,placeholder] of [['project','What would you like to make?','A puzzle game set in a lighthouse…'],['reason','Why try Lumnos?','I’d like to learn how to…']]){
 const x=add(2,label,key,node('textarea',''));x.placeholder=placeholder;x.maxLength=600;x.rows=2}
 }
 panes[last].append(review)
 if(!preview)for(const [url,label] of [[config.privacy,'Privacy notice'],[config.agreement,'Beta agreement']]){if(wait&&url===config.agreement)continue;const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener';panes[last].append(a,' ')}
 for(const [key,label] of wait?[['marketing','Send me occasional product news, too (optional).']]:[['age','I’m 18 or older.'],['resident','I live in the United States.'],['accept','I accept the beta agreement and acknowledge the privacy notice.']]){
 const x=node('input','');x.type='checkbox';add(last,label,key,x,!wait&&!preview);if(preview&&!wait)x.disabled=true}
 if(preview){const demo=wait?{}:{name:draft.name??'Alex Chen',state:'CA',model:'MacBook Air',processor:'M4',ram:'24',macOS:'26',experience:'First game',project:'A fox delivers letters between floating islands.',reason:'I want to turn my sketches into a game.'}
 for(const [k,v] of Object.entries(demo))f.elements.namedItem(k).value=v}
 if(wait&&preview&&!draft.country)country.value='Canada'
 f.append(controls)
 let step=0
 function show(i){
 const video=f.querySelector('video')
 if(video){if(i===2&&!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});else video.pause()}
 step=i;const final=i===last
 panes.forEach((x,j)=>{x.hidden=i!==j;progress.children[j].classList.toggle('on',j<=i)})
 icon.replaceChildren(drawings(final?3:wait?4:i))
 count.textContent=(wait?'International waitlist':'US beta')+'  /  Step '+(i+1)+' of '+pages.length
 title.textContent=pages[i][0];hint.textContent=final&&preview?'This is a sample review. Enrollment is closed.':pages[i][1]
 back.textContent=i?'← Back':'Exit';next.textContent=final?(preview?'Finish preview':wait?'Join waitlist':'Submit application'):'Continue →'
 if(final){review.replaceChildren();for(const x of f.elements){if(!x.name||x.type==='checkbox')continue
 review.append(node('dt',labels[x.name]),node('dd',x.tagName==='SELECT'?x.selectedOptions[0].textContent:x.value.trim()))}}
 title.focus({preventScroll:true});window.scrollTo(0,0)
 }
 const exit=()=>{sessionStorage.removeItem('intent');location.assign(access?'/account':'https://lumnos-games.pages.dev/')}
 back.onclick=()=>step?show(step-1):exit()
 f.onsubmit=async ev=>{ev.preventDefault()
 if(step===0){
 if(!region()){country.setCustomValidity('Choose a country from the list.');country.reportValidity();return}
 country.onchange();if(!f.isConnected)return
 }
 for(const x of panes[step].querySelectorAll('select,input,textarea')){
 if(x.required&&x.type!=='checkbox'){x.setCustomValidity(x.value.trim()?'':'Please complete this field.');x.oninput=()=>x.setCustomValidity('')}
 if(!x.reportValidity())return}
 if(step<last){show(step+1);return}
 if(!preview){
 const data=Object.fromEntries(new FormData(f));data.country=region().value
 for(const x of f.querySelectorAll('[type=checkbox]'))data[x.name]=x.checked
 next.disabled=back.disabled=true
 try{await api(wait?'/waitlist':'/apply',{...data,version:config.version})}catch{el('#error').scrollIntoView();return}finally{next.disabled=back.disabled=false}
 }
 sessionStorage.removeItem('intent');const done=node('a',preview?'Back to Lumnos':'Go to downloads','cta')
 done.href=preview?'https://lumnos-games.pages.dev/':'/account'
 title.textContent=preview?'Preview complete':wait?'You’re on the waitlist':'Application received'
 hint.textContent=preview?'Enrollment is closed. No details were saved.':wait?'Manage your email preferences from your account.':'Your application is pending review. Check your account for updates.'
 box.replaceChildren(icon,title,hint,done);title.focus();window.scrollTo(0,0)
 }
 show(0)
}
function showFiles(access){
 const box=el('#files'),a=access.application
 const icon=edition=>{const img=node('img','');img.alt='';img.src='https://lumnos-games.pages.dev/img/lumnos-'+edition+'.png';return img}
 const releases=access.us&&access.admin?access.releases:access.us&&!access.blocked&&a?.status==='approved'?access.releases.filter(r=>r.edition==='lite'||a.plan==='pro'||(a.plan==='trial'&&(!a.activated||access.end*1000>Date.now()))):[]
 if(!releases.length){
 const empty=node('div','','empty')
 empty.append(icon('lite'),icon('pro'),el('#notice'));box.append(empty)
 el('#notice').textContent=access.blocked?'Downloads are paused for this account.':!access.us?'Beta downloads are available in the US only.':a?.status==='approved'?'You’re approved. The Mac installer isn’t available yet.':a?.status==='pending'?'Application received. Your downloads will appear here after approval.':a?.status==='waitlisted'||access.waiting?'You’re on the waitlist.':a?'No downloads are available for this account.':access.owner?(access.releases.length?'Sign in again with two-factor authentication to download as admin.':'No builds published yet. Lite and Pro will appear here when ready.'):config.open?'Apply for access to download Lumnos for Mac.':'Beta applications are closed. No downloads are available yet.'
 if(!a&&!access.blocked&&!access.waiting&&!access.owner){const link=node('a',config.open?(access.us?'Apply for beta':'Join waitlist'):'Preview signup','cta');link.href='/account?view='+(access.us?'apply':'waitlist');empty.append(link)}
 return
 }
 el('#notice').textContent='For Apple silicon Macs running macOS 26 or later.'
 for(const r of releases){
 const label='Lumnos '+(r.edition==='lite'?'Lite':'Pro')
 const btn=node('button','Download ↓','primary'),row=node('article',''),info=node('div','')
 btn.setAttribute('aria-label','Download '+label)
 info.append(node('strong',label),node('small',(r.edition==='lite'?'16':'48')+' GB memory · '+(r.bytes/1048576).toFixed(1)+' MB'))
 row.append(icon(r.edition),info,btn);box.append(row)
 btn.onclick=async()=>{btn.disabled=true;btn.textContent='Downloading…';try{
 const {token}=await api('/ticket',{edition:r.edition})
 const res=await fetch('/redeem',{method:'POST',headers:{Authorization:'Bearer '+await Clerk.session.getToken(),'Content-Type':'application/json'},body:JSON.stringify({token,edition:r.edition})})
 if(!res.ok)throw Error()
 const blob=await res.blob(),hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
 if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==r.sha)throw Error()
 const link=node('a','');link.href=URL.createObjectURL(blob);link.download='Lumnos-'+r.edition+'.dmg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }catch{el('#error').textContent='Download failed. Try again or contact support.'}finally{btn.disabled=false;btn.textContent='Download ↓'}}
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
 el('#account').insertBefore(el('#enroll'),el('#files'));if(config.open&&params.has('view'))formFor(a);showFiles(a)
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
