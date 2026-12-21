'use strict';
(() => {
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const cfg=window.BRAMHOLD_WEBSITE||{};
const menu=$('#menu-toggle'),nav=$('#primary-nav');
function setMenu(open){if(!menu||!nav)return;menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
menu?.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}});
nav?.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
matchMedia('(min-width:901px)').addEventListener('change',e=>{if(e.matches)setMenu(false)});
const motion=matchMedia('(prefers-reduced-motion: reduce)'),hero=$('[data-ambient-video]'),motionBtn=$('[data-motion-toggle]');
let wantsMotion=!motion.matches, attempted=false;
function uiMotion(){if(!motionBtn)return;const playing=hero&&!hero.paused;motionBtn.setAttribute('aria-pressed',String(!playing));$('.motion-label',motionBtn).textContent=playing?'Pause motion':'Play motion';$('.symbol',motionBtn).textContent=playing?'Ⅱ':'▶';}
function loadHero(){if(hero&&!hero.src&&!attempted){attempted=true;hero.src=hero.dataset.src;hero.load()}}
function playHero(user=false){if(!hero)return;wantsMotion=true;hero.style.visibility='visible';loadHero();hero.play().catch(()=>{uiMotion()});if(user)hero.dataset.userOverride='true';}
function stopHero(){if(hero){hero.pause();hero.style.visibility='';}uiMotion()}
if(hero&&motionBtn){hero.muted=true;hero.addEventListener('play',uiMotion);hero.addEventListener('pause',uiMotion);hero.addEventListener('error',()=>{hero.style.visibility='hidden';uiMotion()});if(!motion.matches&&!(navigator.connection&&navigator.connection.saveData))playHero();else uiMotion();motionBtn.addEventListener('click',()=>{if(hero.paused)playHero(true);else{wantsMotion=false;stopHero()}});motion.addEventListener('change',e=>{wantsMotion=!e.matches;if(e.matches)stopHero();else playHero()});document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHero();else if(wantsMotion&&attempted)playHero()})}
// Read-only health check. A failure is "unavailable", never a fabricated online/offline claim.
// Only the documented download host/path may supply installer metadata.
const isVersion=s=>typeof s==='string'&&/^\d+\.\d+\.\d+$/.test(s);
const validRelease=(r,build)=>{try{const u=new URL(r.url);return r&&isVersion(r.build)&&r.build===build&&Number.isSafeInteger(r.size)&&r.size>0&&/^[a-f0-9]{64}$/i.test(r.sha256)&&u.origin==='https://github.com'&&u.pathname==='/Bramhold/download/releases/download/v'+r.build+'/Bramhold-Setup.exe'&&!u.search&&!u.hash&&!u.username&&!u.password;}catch{return false}};
const allText=(sel,v)=>$$(sel).forEach(el=>el.textContent=v);
function displayRelease(r,origin){if(!validRelease(r,r?.build))return;const mb=(r.size/1e6).toFixed(1);allText('[data-release-version]','v'+r.build);allText('[data-release-size]',mb+' MB');allText('[data-release-sha]',r.sha256);allText('[data-release-origin]',origin);$$('[data-installer-url]').forEach(a=>a.href=r.url);$$('[data-release-page]').forEach(a=>a.href='https://github.com/Bramhold/download/releases/tag/v'+r.build);let box=$('[data-release-date]');if(box)box.textContent=r.build===cfg.release?.build?'Release-note date: '+(cfg.releaseDate||'See patch notes'):'Verified from the realm release manifest';}
if(cfg.release)displayRelease(cfg.release,'Published release snapshot');
let generation=0;
function status(state,msg,detail,build='—'){
 $$('[data-status-tag]').forEach(el=>el.dataset.state=state); allText('[data-status-text]',msg);allText('[data-status-detail]',detail);allText('[data-server-build]',build);
}
async function refreshStatus(){
 const token=++generation,buttons=$$('[data-refresh-status]');buttons.forEach(b=>b.disabled=true);
 status('checking','Checking realm…','Requesting the official realm’s public health response.');
 let timer,controller=new AbortController();
 try{
  // In offline review mode no outbound request is made until a reader explicitly chooses Check status.
  timer=setTimeout(()=>controller.abort(),6500);
  const res=await fetch(cfg.healthUrl,{cache:'no-store',signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!res.ok)throw Error('HTTP '+res.status);
  const d=await res.json();if(token!==generation)return;
  if(!d||d.game!=='Bramhold'||!isVersion(d.build))throw Error('Unexpected response');
  status('online','Realm reachable','The official health endpoint responded. Sign-in and gameplay are not tested by this check.','v'+d.build);
  allText('[data-checked-time]',new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}));
  if(validRelease(d.player,d.build)){displayRelease(d.player,'Verified realm installer manifest');allText('[data-release-message]','The realm and offered installer report the same build.');}
  else {displayRelease(cfg.release,'Published release snapshot');allText('[data-release-message]','A matching installer could not be verified from the realm. The published snapshot is still shown; check the release page before updating.');}
 }catch(e){if(token!==generation)return;status('unknown','Status unavailable','The health request could not be completed. This does not prove the realm is offline.');allText('[data-checked-time]','Not verified');displayRelease(cfg.release,'Published release snapshot');allText('[data-release-message]','The download remains the last verified published snapshot.');}
 finally{clearTimeout(timer);if(token===generation)buttons.forEach(b=>b.disabled=false)}
}
$$('[data-refresh-status]').forEach(b=>b.addEventListener('click',refreshStatus));
if(location.protocol==='https:'&&cfg.autoHealth===true)refreshStatus();else status('unknown','Realm status not checked','This preview does not contact the realm automatically.');
// Clipboard actions include a selectable fallback in offline or restricted browsers.
$$('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
 const target=$(button.dataset.copy);if(!target)return;const content=target.href&&target.tagName==='A'?target.href:target.textContent.trim();const feedback=$('[data-copy-feedback]',button.parentElement)||$('#copy-feedback');
 try{await navigator.clipboard.writeText(content);if(feedback)feedback.textContent='Copied.'}
 catch{const temp=document.createElement('textarea');temp.value=content;temp.style.position='fixed';temp.style.opacity='0';document.body.append(temp);temp.select();let ok=false;try{ok=document.execCommand('copy')}catch{}temp.remove();if(feedback)feedback.textContent=ok?'Copied.':'Copy unavailable. Select the displayed value manually.';if(!ok&&target.tagName!=='A'){let range=document.createRange();range.selectNodeContents(target);const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}}
}));
// Local filters. No search queries are submitted anywhere.
$$('[data-filter-root]').forEach(root=>{
 let category='all'; const input=$('[data-filter-search]',root),buttons=$$('[data-filter-value]',root),items=$$('[data-filter-item]',root),counter=$('[data-filter-count]',root),empty=$('[data-filter-empty]',root);
 function filter(){const q=(input?.value||'').trim().toLocaleLowerCase(),tokens=q.split(/\s+/).filter(Boolean);let count=0;items.forEach(el=>{const ok=(category==='all'||(el.dataset.category||'').split(' ').includes(category))&&tokens.every(t=>(el.dataset.keywords+' '+el.textContent).toLocaleLowerCase().includes(t));el.hidden=!ok;if(ok)count++});if(counter)counter.textContent=count+' '+(count===1?(counter.dataset.singular||'result'):(counter.dataset.plural||'results'));if(empty)empty.hidden=count!==0;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filterValue===category)))};
 buttons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.filterValue;filter()}));input?.addEventListener('input',filter);$('[data-clear-filter]',root)?.addEventListener('click',()=>{category='all';if(input)input.value='';filter();input?.focus()});filter()
});
// Stage overview uses original project artwork with text alternatives.
const stages=cfg.stages||[];
$$('[data-stage-root]').forEach(root=>{const buttons=$$('[data-stage-index]',root);function stage(i){const d=stages[i];if(!d)return;const img=$('[data-stage-image]',root);img.src=d.img;img.alt=d.alt;allTextWithin(root,'[data-stage-title]',d.name);allTextWithin(root,'[data-stage-levels]',d.levels);allTextWithin(root,'[data-stage-description]',d.description);buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))};buttons.forEach((b,i)=>b.addEventListener('click',()=>stage(i)));stage(0)});
function allTextWithin(root,sel,v){$$(sel,root).forEach(el=>el.textContent=v)}
// Native dialog: accessible close, image sequence with keyboard controls, return focus.
const dialog=$('#media-dialog'),tiles=$$('[data-media]');
let current=null,openedFrom=null;
function visibleTiles(){return tiles.filter(t=>!t.hidden&&!t.closest('[hidden]'))}
function showTile(t){if(!t||!dialog)return;current=t;const img=$('#dialog-image');img.src=t.dataset.media;img.alt=t.dataset.alt;$('#dialog-title').textContent=t.dataset.title;$('#dialog-caption').textContent=t.dataset.caption;const v=visibleTiles();$('#dialog-position').textContent=(v.indexOf(t)+1)+' / '+v.length;$('#dialog-prev').disabled=v.length<2;$('#dialog-next').disabled=v.length<2;}
function move(dir){const v=visibleTiles();if(!v.length)return;const i=v.indexOf(current);showTile(v[(i+dir+v.length)%v.length]);}
tiles.forEach(t=>t.addEventListener('click',()=>{if(!dialog)return;openedFrom=t;showTile(t);if(typeof dialog.showModal==='function'){dialog.showModal();$('#dialog-close').focus()}else dialog.setAttribute('open','')}));
$('#dialog-close')?.addEventListener('click',()=>dialog.close());$('#dialog-prev')?.addEventListener('click',()=>move(-1));$('#dialog-next')?.addEventListener('click',()=>move(1));dialog?.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(-1)}if(e.key==='ArrowRight'){e.preventDefault();move(1)}});dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog?.addEventListener('close',()=>openedFrom?.focus());
// Direct release-anchor links open the corresponding notes automatically.
function revealAnchor(){let hash;try{hash=decodeURIComponent(location.hash.slice(1))}catch{return}if(!hash)return;const target=document.getElementById(hash);if(target?.hidden){const root=target.closest('[data-filter-root]');const clear=$('[data-clear-filter]',root);clear?.click();target.scrollIntoView({block:'start'})}if(target?.tagName==='DETAILS')target.open=true}
window.addEventListener('hashchange',revealAnchor);revealAnchor();
})();
