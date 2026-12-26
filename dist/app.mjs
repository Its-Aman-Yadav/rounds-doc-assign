import {examples,parse,extract,runCases,sections,soap,mappings} from './engine.mjs';
const $=id=>document.getElementById(id);
const icons={
 shield:'M12 3 4 6v5c0 5 4 9 8 11 4-2 8-6 8-11V6z M9 12l2 2 4-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2 M12 17h.01',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',
 chat:'M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-6 3V8a3 3 0 0 1 3-3Z M7.5 10h9m-9 4h5',
 note:'M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-7v7h7 M8 13h8M8 17h6',
 pen:'M15 5l4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3M9 22h6',
 paste:'M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 4q0-2 2-2h4q2 0 2 2v3H8z M8 12h8m-8 4h5',
 copy:'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1',
 lock:'M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2 M7 10V7a5 5 0 0 1 10 0v3 M12 15v2',
 key:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 15h8',
 warn:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 7v6M12 17h.01',
 check:'M4 12l5 5L20 6',close:'M6 6l12 12M18 6 6 18',stop:'M5 5h14v14H5z',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',print:'M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21q0-7 8-7t8 7',
};
const ic=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=ic(i.dataset.i));
let turns=[],rows=[],sample=null,dirty=false,isSOAP=false,voice=null,toastTimer,reviewed=false,flash;
const modal=$('modal');
function toast(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3500)}
function show(title,body){
 modal.innerHTML='<div class="dialoghead"><h2 id="dialogTitle">'+esc(title)+'</h2><button class="quiet" aria-label="Close" id="dismiss">'+ic('close')+'</button></div><div class="content">'+body+'</div>';
 $('dismiss').onclick=closeModal;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
let replayURL;
function releaseReplay(){
 if(replayURL){$('replay')?.pause?.();URL.revokeObjectURL(replayURL);replayURL=null}
}
function closeModal(){
 if($('loadVoice')&&loadingModel){++loadToken;stopWorker();modelStatus={phase:'idle',files:{}}}
 releaseReplay();modal.close();modal.innerHTML=''}
modal.oncancel=e=>{e.preventDefault();closeModal()};
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}};
function actions(name,extra='',color='blue'){return '<div class="actions">'+extra+'<button class="btn" id="cancel">Cancel</button><button class="btn '+color+'" id="save">'+name+'</button></div>'}
function confirmChange(title,detail,name,next){
 show(title,'<p>'+detail+'</p>'+actions(name,'','dark'));$('cancel').onclick=closeModal;$('save').onclick=()=>{closeModal();next()};
}
function replace(next){if(dirty)confirmChange('Replace this consultation?','This will discard the current transcript and all note edits in this tab. Copy the note first if you need it.', 'Replace',next);else{closeModal();next()}}
function setCase(index=null){
 sample=index;dirty=false;reviewed=false;
 turns=index===null?[]:parse(examples[index].text);rows=extract(turns);
 $('speech').textContent='';render();$('turns').scrollTop=$('note').scrollTop=0;
}
function serial(ts=turns){return ts.map(t=>(t.who==='Dictation'?'':t.who+': ')+t.txt).join('\n')}
function revise(ts,reset=false){
 let old=rows,prior=turns;
 rows=extract(ts);
 if(!reset){
  const same=(r,prev)=>r.original===prev.original&&r.src.length===prev.src.length&&r.src.every((s,j)=>ts[s]===prior[prev.src[j]]);
  rows=rows.map(r=>{let p=old.find(p=>same(r,p));return p&&p.priority===r.priority?{...p,src:r.src}:r});
  rows.push(...old.filter(p=>!p.src.length));
 }
 turns=ts;dirty=true;reviewed=false;sample=null;render();
}
function render(){
 $('sampleTag').textContent=sample!==null?examples[sample].name+' · Sample':'';
 $('turns').innerHTML=turns.map(({who,txt},i)=>'<div id="t'+i+'" data-turn="'+i+'" class="turn '+who.toLowerCase()+'">'+(['Patient','Doctor'].includes(who)?'<img class="avatar" alt="" src="'+who.toLowerCase()+'.svg">':'<span class="avatar">'+ic(who==='Dictation'?'mic':'person')+'</span>')+'<div><div class="meta">'+esc(who)+' <small>'+String(i+1).padStart(2,'0')+'</small></div><p>'+esc(txt)+'</p></div><button aria-label="Edit turn '+(i+1)+'" class="quiet editpen">'+ic('pen')+'</button></div>').join('')||'<div class="empty">'+ic('chat')+'<h3>Start a fictional visit</h3><p>Dictate a summary or paste a conversation. Use “Doctor:” and “Patient:” to label speakers.</p><button id="enter" class="btn">'+ic('pen')+'Type or paste text</button></div>';
 if($('enter'))$('enter').onclick=()=>transcript(true);
 renderNote();
}
function groups(){
 return (isSOAP?soap:sections).map((name,k)=>({name,items:rows.filter(r=>!r.excluded&&(isSOAP?mappings[r.k]:r.k)===k)})).filter(g=>g.items.length);
}
const pending=()=>rows.filter(r=>r.priority&&!r.confirmed&&!r.excluded);
function renderNote(){
 let count=pending().length,hidden=rows.filter(r=>r.excluded).length;
 $('draft').textContent=reviewed?'Reviewed':'Draft';
 $('opd').setAttribute('aria-pressed',!isSOAP);$('soap').setAttribute('aria-pressed',isSOAP);
 $('note').innerHTML=(groups().map(({name,items})=>'<div class="block"><h3>'+name+'</h3>'+items.map(r=>{
  let i=rows.indexOf(r);
  return '<div class="fact" data-row="'+i+'"><button class="text" title="Edit this line">'+esc(r.text)+(/[.!?।]$/.test(r.text)?'':'.')+'</button> '+r.src.map(s=>'<button class="cite" data-src="'+s+'" title="Show source '+(s+1)+'" aria-label="Show transcript turn '+(s+1)+'">'+(s+1)+'</button>').join('')+(r.edited?'<span class="edited">'+(r.src.length?'Edited':'Added')+'</span>':'')+(r.priority?'<button class="'+(r.confirmed?'checked':'verify')+'">'+ic(r.confirmed?'check':'warn')+(r.confirmed?'Checked':'Verify')+'</button>':'')+'</div>'
 }).join('')+'</div>').join('')||'<div class="empty">'+ic('note')+'<h3>'+(turns.length?'No statements included':'Your note will appear here')+'</h3><p>'+(turns.length?'Check any excluded questions below, add a finding or update the transcript.':'The draft updates as you add details. Review every line before copying.')+'</p></div>')+
 '<div class="line"><button id="extra" class="quiet">'+ic('plus')+'Add detail</button><div class="grow"></div>'+(hidden?'<button id="hidden" class="quiet">'+hidden+' excluded</button>':'')+'</div>';
 $('extra').onclick=()=>editRow(-1);
 if(hidden)$('hidden').onclick=()=>listRows(true);
 $('checks').innerHTML=count?ic('warn')+count+' to verify':ic('check')+(reviewed?'Reviewed':rows.some(r=>!r.excluded)?'No open flags':'No details yet');
 $('checks').classList.toggle('pending',!!count);
 $('checks').disabled=!count;$('review').disabled=!groups().length||!!voice;
}
function illuminate(src){
 clearTimeout(flash);document.querySelectorAll('.lit,.cite.active').forEach(e=>e.classList.remove('lit','active'));
 $('t'+src).classList.add('lit');document.querySelectorAll('[data-src="'+src+'"]').forEach(e=>e.classList.add('active'));
 $('t'+src).scrollIntoView({block:'nearest',behavior:'smooth'});
 flash=setTimeout(()=>document.querySelectorAll('.lit,.cite.active').forEach(e=>e.classList.remove('lit','active')),4000)
}
$('turns').onclick=e=>{let el=e.target.closest('[data-turn]');if(el&&!voice)turnEditor(+el.dataset.turn)};
$('note').onclick=e=>{
 let c=e.target.closest('[data-src]'),el=e.target.closest('[data-row]');
 if(c)illuminate(+c.dataset.src);else if(el&&!voice)editRow(+el.dataset.row);
};
$('opd').onclick=()=>{isSOAP=false;renderNote()};
$('soap').onclick=()=>{isSOAP=true;renderNote()};
$('new').onclick=()=>replace(()=>{setCase();$('left').scrollIntoView({block:'nearest'})});
$('samples').onclick=()=>{
 show('Sample cases','<p>Try a fictional consultation, then edit any turn to see how the note changes.</p>'+examples.map((e,i)=>'<button class="choice" data-case="'+i+'"><span><strong>'+e.name+'</strong>'+e.lang+'</span>'+(sample===i?ic('check'):ic('chat'))+'</button>').join(''));
 modal.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>replace(()=>setCase(+b.dataset.case)));
};
const warning='<div class="notice">This rebuilds the note and replaces existing edits. Use fictional details only.</div>';
const hasEdits=()=>rows.some(r=>r.edited||r.confirmed||r.removed);
function transcript(paste=false){
 show(paste?'Paste transcript':'Edit transcript','<p>Type or paste a fictional visit in English, Hindi or Hinglish. Label speakers for better results, or enter a dictated summary.</p><textarea aria-label="Transcript" id="raw" maxlength="24000" rows="10" placeholder="Patient: I’ve had a sore throat for two days.&#10;Doctor: Any fever?&#10;Patient: No.">'+(paste?'':esc(serial()))+'</textarea>'+(hasEdits()||paste&&dirty?warning:'')+actions('Generate note'));
 $('cancel').onclick=closeModal;$('raw').focus();
 $('raw').oninput=()=>$('save').disabled=!$('raw').value.trim();$('raw').oninput();
 $('save').onclick=()=>{let ts=parse($('raw').value);if(!ts.length){$('raw').setCustomValidity('Enter at least one statement.');$('raw').reportValidity();$('raw').oninput=()=>$('raw').setCustomValidity('');return}revise(ts,true);closeModal();$('turns').scrollTop=$('note').scrollTop=0;toast('Draft updated. Select a number to check the source.')};
}
$('edit').onclick=()=>transcript();$('paste').onclick=()=>transcript(true);
function options(names,selected){return names.map((n,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+n+'</option>').join('')}
function turnEditor(i=-1){
 let t=turns[i],speakers=['Doctor','Patient','Caregiver','Interpreter','Dictation'];if(t&&!speakers.includes(t.who))speakers.push(t.who);
 let speaker=t?.who||(turns.at(-1)?.who==='Doctor'?'Patient':'Doctor');
 show(t?'Edit turn '+(i+1):'Add a turn','<label class="field" for="speaker">Speaker</label><select id="speaker">'+options(speakers,speakers.indexOf(speaker))+'</select><label class="field" for="said">Fictional conversation</label><textarea id="said" rows="4" maxlength="6000">'+esc(t?.txt||'')+'</textarea>'+(t&&hasEdits()?'<div class="notice">Edits linked to the changed turn will reset.</div>':'')+actions(t?'Update note':'Add turn',t?'<button id="remove" class="quiet">Remove</button><div class="grow"></div>':''));
 $('cancel').onclick=closeModal;$('said').focus();
 $('said').oninput=()=>$('save').disabled=!$('said').value.trim();$('said').oninput();
 $('save').onclick=()=>{let ts=turns.slice();ts[t?i:ts.length]={who:speakers[$('speaker').value],txt:$('said').value.trim()};revise(ts);closeModal();if(!t)$('turns').scrollTop=$('turns').scrollHeight};
 if(t)$('remove').onclick=()=>{revise(turns.filter((_,j)=>i!==j));closeModal()};
}
$('addTurn').onclick=()=>turnEditor();
function listRows(hidden=false){
 let items=hidden?rows.filter(r=>r.excluded):pending();if(!items.length)return;
 show(hidden?'Excluded details':'Details to verify','<p>'+(hidden?'These lines are omitted from the note. Select one to check or restore it.':'Compare each item with the original words. Edit, verify or exclude it.')+'</p>'+items.map(r=>'<button class="choice" data-id="'+rows.indexOf(r)+'"><span><strong>'+esc(r.text)+'</strong>'+esc(hidden?'Excluded':r.priority)+'</span>'+ic('pen')+'</button>').join(''));
 modal.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>editRow(+b.dataset.id));
}
function editRow(i,flow=false){
 let r=rows[i]||{k:0,text:'',src:[],original:''};
 let verify=r.priority&&!r.confirmed;
 show(i<0?'Add a note detail':verify?'Verify detail':'Edit note detail',(r.priority?'<div class="notice">'+esc(r.priority)+'</div>':'')+(r.src.length?'<div class="source">'+r.src.map(s=>'<p><b>'+turns[s].who+' · '+(s+1)+'</b><br>'+esc(turns[s].txt)+'</p>').join('')+'</div>':'<p>Details you add manually will be labelled in the draft.</p>')+'<label class="field" for="section">OPD section</label><select id="section">'+options(sections,r.k)+'</select><label class="field" for="detail">Note text</label><textarea id="detail" rows="3" maxlength="12000">'+esc(r.text)+'</textarea>'+actions(r.excluded?'Include in note':verify?'Verify & save':'Save detail',i>=0&&!r.excluded?'<button id="exclude" class="quiet">Exclude</button><span class="grow"></span>':''));
 $('cancel').onclick=closeModal;
 $('detail').oninput=()=>$('save').disabled=!$('detail').value.trim();$('detail').oninput();
 function finish(){reviewed=false;dirty=true;renderNote();closeModal();if(flow){if(groups().length)review()}else if(!r.src.length)$('note').scrollTop=$('note').scrollHeight}
 $('save').onclick=()=>{
  let text=$('detail').value.trim(),k=+$('section').value;
  rows[i<0?rows.length:i]={...r,k,text,excluded:false,confirmed:true,edited:r.edited||text!==r.original||k!==r.k};finish()
 };
 if($('exclude'))$('exclude').onclick=()=>{r.excluded=true;r.removed=true;finish()};
}
$('checks').onclick=()=>listRows();
function output(){return groups().map(g=>g.name+'\n'+g.items.map(r=>r.text+(/[.!?।]$/.test(r.text)?'':'.')).join('\n')).join('\n\n')}
function buildPrint(){
 const list=groups(),omitted=rows.filter(r=>r.excluded).length,kind=isSOAP?'SOAP':'OPD';
 const now=new Date();
 const when=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(now);
 const tag=sample!==null?examples[sample].name+' · Sample':'Fictional consultation';
 const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="32" height="32" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#305bea"/><path d="M8 18v5m6-11v15m6-20v26m6-20v15m6-11v5" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></svg>';
 const body=list.map(({name,items})=>{
  const cls=name==='Allergies & reactions'?' is-allergy':(name==='Medication plan'||name==='Plan')?' is-meds':'';
  const lines=items.map(r=>esc(r.text)+(/[.!?।]$/.test(r.text)?'':'.'));
  const content=lines.length>1?'<ul class="print-list">'+lines.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'<p class="print-line">'+lines[0]+'</p>';
  return '<section class="print-section'+cls+'"><h2>'+esc(name)+'</h2>'+content+'</section>';
 }).join('');
 const meta='<div class="print-meta"><div><span>Format</span><strong>'+kind+' clinical note</strong></div><div><span>Status</span><strong>Reviewed draft</strong></div><div><span>Generated</span><strong>'+esc(when)+'</strong></div>'+(omitted?'<div><span>Omitted</span><strong>'+omitted+' excluded</strong></div>':'')+'</div>';
 const signoff='<div class="print-signoff"><div class="print-check"><span class="print-tick" aria-hidden="true">✓</span><div><strong>Reviewed against transcript</strong><div class="print-sub">'+esc(when)+'</div></div></div><div class="print-sig"><span>Clinician signature</span></div></div>';
 const disclaimer='<p class="print-disclaimer">Prototype draft generated by local rules for fictional cases only. Not clinically validated; speech recognition accuracy is untested. Clinician must verify every finding, negation, dose, and omission against the source before use.</p>';
 return '<table class="print-sheet"><thead><tr><td></td></tr></thead><tbody><tr><td><header class="print-header"><div class="print-brand">'+mark+'<div><div class="print-brand-name">Rounds</div><div class="print-brand-sub">OPD Scribe</div></div></div><div class="print-head-right"><span class="print-badge">'+kind+' NOTE</span><div class="print-tag">'+esc(tag)+'</div></div></header>'+meta+'<div class="print-body">'+body+'</div>'+signoff+disclaimer+'</td></tr></tbody><tfoot><tr><td></td></tr></tfoot></table><div class="print-running"><span>Rounds — OPD Scribe · '+esc(tag)+'</span><span>Fictional data only · Clinician review required</span></div>';
}
let printCleanup;
function review(){
 if(!groups().length||voice)return;
 let p=pending();if(p.length){editRow(rows.indexOf(p[0]),true);return}
 let result=output(),omitted=rows.filter(r=>r.excluded).length;
 show('Review '+(isSOAP?'SOAP':'OPD')+' note','<p>Compare with the transcript before using this draft. Check negatives, doses and missing details.</p>'+(omitted?'<button class="quiet" id="omitted">'+omitted+' excluded · View details</button>':'')+'<div class="preview" id="preview">'+esc(result)+'</div><label class="checkline"><input type="checkbox" id="agree" '+(reviewed?'checked':'')+'>I checked this fictional note against the transcript.</label><div class="actions"><button class="btn" id="printBtn" aria-label="Print or save PDF" title="Print or save PDF">'+ic('print')+'Print / PDF</button><button class="btn" id="download">'+ic('download')+'Text file</button><button class="btn blue" id="copy">'+ic('copy')+'Copy note</button></div><div id="failure" role="status"></div>');
 if(omitted)$('omitted').onclick=()=>listRows(true);
 $('agree').onchange=()=>{for(let id of ['printBtn','download','copy'])$(id).disabled=!$('agree').checked};$('agree').onchange();
 function done(){reviewed=true;renderNote();closeModal()}
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(result);done();toast('Note copied to clipboard')}
  catch{let selection=window.getSelection();selection.selectAllChildren($('preview'));$('failure').textContent='Clipboard blocked. Use Ctrl+C or ⌘C to copy the selected note.'}
 };
 $('download').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([result],{type:'text/plain;charset=utf-8'}));a.download='Rounds-'+(isSOAP?'SOAP':'OPD')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);done()};
 $('printBtn').onclick=()=>{
  if(printCleanup)printCleanup();
  const markup=buildPrint(),prevTitle=document.title,now=new Date();
  const stamp=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const cleanup=()=>{window.removeEventListener?.('afterprint',cleanup);document.title=prevTitle;$('print').innerHTML='';printCleanup=null};
  printCleanup=cleanup;done();$('print').innerHTML=markup;
  document.title='Rounds-'+(isSOAP?'SOAP':'OPD')+'-Note-'+stamp;
  window.addEventListener?.('afterprint',cleanup);
  window.print();
 };
}
$('review').onclick=review;
$('privacy').onclick=()=>show('Fictional cases only','<h3>Keep real patient data out</h3><p>Use made-up cases without identifiers. This prototype has not been clinically validated.</p><h3>One visit per tab</h3><p>The app processes typed text in your browser. It has no patient database, analytics or visit history. New consultation clears the current visit. Refreshing reloads the example. Copies, printouts and downloads are yours to manage.</p><h3>Voice is optional</h3><p>Whisper transcribes in this tab. Model files are downloaded separately. Audio stays in memory for playback until you close the review.</p>');
$('help').onclick=()=>show('How Rounds works','<h3>Capture a short visit</h3><p>Try a sample, paste a fictional conversation or start a new consultation. Dictate a summary in a supported browser. Speak punctuation or pause between findings. Voice input does not identify speakers.</p><h3>Check the draft</h3><p>Local rules group statements into OPD or SOAP sections. Common Hindi and Hinglish symptom phrases are rendered in English. Other wording stays close to the source. The rules can miss details, negation or context. Unanswered questions may be omitted.</p><h3>Trace and correct</h3><p>Choose a blue number to locate the source turn. Select any line to edit, move or exclude it. Verify flagged items, then review the whole note. Flags are not a medical safety check.</p><button class="btn" onclick="document.getElementById(&quot;research&quot;).click()">Research &amp; tests</button>');
$('guide').onclick=()=>show('Keyboard shortcuts',[['New consultation','Alt + N'],['Edit transcript','Alt + E'],['Start or stop dictation','Alt + D'],['Review note','Alt + R'],['Close dialog','Esc']].map(pair=>'<div class="between">'+pair[0]+'<kbd>'+pair[1]+'</kbd></div>').join(''));
document.addEventListener('keydown',e=>{if(modal.open||!e.altKey||e.repeat)return;let key={KeyN:'new',KeyE:'edit',KeyD:'mic',KeyR:'review'}[e.code];if(key){e.preventDefault();$(key).click()}});
function wave(){
 let len=Math.max(1,Math.floor($('wave').clientWidth/5));
 $('wave').innerHTML=Array.from({length:len},(_,i)=>{let x=i/len,a=Math.sin(Math.PI*x),b=.55+.42*Math.sin(i*1.78)+.12*Math.cos(i*3.9),h=4+Math.round(a*(12+19*Math.sin(x*10.5)**2)*b);return '<b style="height:'+h+'px;opacity:'+(.4+a*.5)+';animation-delay:-'+(i%7)*.09+'s"></b>'}).join('');
}
new ResizeObserver(wave).observe($('wave'));
$('lang').onchange=()=>$('language').textContent=$('lang').selectedOptions[0].textContent;
function voiceUI(on){
 $('left').classList.toggle('recording',false);
 $('mic').innerHTML=on?ic('stop')+'Stop':ic('mic')+'Start dictation';
 $('mic').className='btn '+(on?'red':'blue');
 for(let id of ['lang','samples','addTurn','edit','new','paste','opd','soap','help','privacy','guide','research'])$(id).disabled=on;
 $('turns').inert=$('note').inert=on;
 $('checks').disabled=on||!pending().length;$('review').disabled=on||!groups().length;
}
let workerHandle,modelSize='base',job,watchdog;
function whisperWorker(){
 let pipe;
 self.onmessage=async({data})=>{
  try{
   if(data.type==='load'){
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
    env.allowLocalModels=false;
    env.useBrowserCache=data.cache;
    env.useCustomCache=false;
    env.backends.onnx.wasm.numThreads=1;
    let last=0;
    pipe=await pipeline('automatic-speech-recognition',data.model,{
     device:'wasm',dtype:'q8',session_options:{graphOptimizationLevel:'basic'},
     progress_callback:({status,file,total,loaded})=>{
      if(status==='progress'&&loaded!==total&&Date.now()-last<125)return;
      last=Date.now();
      self.postMessage({type:'progress',status,file,total,loaded});
     }
    });
    self.postMessage({type:'ready'});
   }else{
    const result=await pipe(data.samples,data.options);
    self.postMessage({type:'text',text:result.text});
   }
  }catch(err){self.postMessage({type:'error',reason:String(err.message||err).slice(0,200)})}
 };
}
function stopWorker(reason='Setup cancelled.'){
 const pending=job;
 job=null;clearTimeout(watchdog);clearSlowWatch();
 workerHandle?.terminate();workerHandle=null;localModel=null;loadingModel=null;
 pending?.reject(Error(reason));
}
function armTimeout(){
 clearTimeout(watchdog);
 const owner=workerHandle;
 watchdog=setTimeout(()=>{
  if(owner===workerHandle&&job)stopWorker('Whisper stopped responding. Try Base or retry without cache.');
 },job?.kind==='run'?180000:90000);
}
function transcribeLocal(samples,options){
 return new Promise((resolve,reject)=>{
  if(!workerHandle||job)return reject(Error('Whisper unavailable'));
  job={kind:'run',resolve,reject};armTimeout();
  try{workerHandle.postMessage({type:'run',samples,options},[samples.buffer])}
  catch(e){stopWorker(e.message)}
 });
}
function loadLocalModel(useCache,token){
 if(workerHandle)stopWorker();
 const promise=new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob(['('+whisperWorker.toString()+')()'],{type:'text/javascript'}));
  let w;
  try{w=new Worker(url,{type:'module',name:'Rounds Whisper'})}finally{URL.revokeObjectURL(url)}
  workerHandle=w;job={kind:'load',resolve,reject};armTimeout();
  w.onerror=e=>{if(w===workerHandle)stopWorker(e.message||'Could not start the Whisper worker.')};
  w.onmessageerror=()=>{if(w===workerHandle)stopWorker('Whisper communication failed.')};
  w.onmessage=({data})=>{
   if(workerHandle!==w||token!==loadToken||!job)return;
   if(data.type==='error'){stopWorker(data.reason);return}
   if(data.type==='progress'){
    if(job.kind==='load'){armTimeout();modelProgress(data)}
    return;
   }
   if(data.type==='ready'&&job.kind==='load'){
    clearTimeout(watchdog);localModel=transcribeLocal;loadingModel=null;job=null;resolve(localModel);
   }else if(data.type==='text'&&job.kind==='run'){
    clearTimeout(watchdog);const current=job;job=null;current.resolve({text:data.text});
   }
  };
  try{w.postMessage({type:'load',cache:useCache,model:modelSize==='small'?'onnx-community/whisper-small':'onnx-community/whisper-base'})}
  catch(e){stopWorker(e.message)}
 });
 loadingModel=promise;
 promise.catch(()=>{if(loadingModel===promise)loadingModel=null});
 return promise;
}
let localModel,loadingModel,loadToken=0,slowTimer,modelStatus={phase:'idle',files:{},error:'',slow:false};
function clearSlowWatch(){clearTimeout(slowTimer);slowTimer=null}
function startSlowWatch(token){
 if(slowTimer||modelStatus.slow)return;
 slowTimer=setTimeout(()=>{
  slowTimer=null;
  if(token!==loadToken||!loadingModel)return;
  if(modelStatus.phase==='cache'||modelStatus.phase==='prepare'){modelStatus.slow=true;renderModelStatus()}
 },20000);
}
function startModelLoad(useCache=true){
 const token=++loadToken;
 $('modelChoice').disabled=true;
 clearSlowWatch();
 modelStatus={phase:'download',files:{},error:'',slow:false};
 const btn=$('save'),status=$('loadVoice');
 if(btn&&status){btn.disabled=true;btn.textContent='Downloading…'}
 renderModelStatus();
 const promise=loadLocalModel(useCache,token);
 promise.then(()=>{
  if(token!==loadToken||$('loadVoice')!==status)return;
  clearSlowWatch();modelStatus.phase='ready';modelStatus.slow=false;renderModelStatus();
  $('modelChoice').disabled=false;btn.textContent='Record';btn.disabled=false;btn.onclick=()=>{closeModal();recordLocal()};
 }).catch(err=>{
  if(token!==loadToken||$('loadVoice')!==status)return;
  clearSlowWatch();modelStatus.phase='error';modelStatus.error=err?.message||String(err||'Unknown error');modelStatus.slow=false;
  renderModelStatus();$('modelChoice').disabled=false;btn.disabled=false;btn.textContent='Retry';btn.onclick=()=>startModelLoad(useCache);
 });
}
function renderModelStatus(){
 const box=$('loadVoice');if(!box)return;
 const state=modelStatus,items=Object.values(state.files).filter(f=>f.name);
 const names=f=>f.name.includes('encoder')?'Speech encoder':f.name.includes('decoder')?'Language decoder':null;
 const modelFiles=items.filter(names);
 const total=modelFiles.reduce((a,f)=>a+(f.total||0),0),done=modelFiles.reduce((a,f)=>a+(f.loaded||0),0);
 const pct=total?Math.min(100,Math.round(done/total*100)):null;
 const size=n=>(n/1048576).toFixed(1)+' MB';
 const rows=modelFiles.map(f=>'<div class="dl-row"><span>'+names(f)+'</span><span>'+(f.total?size(f.loaded)+' / '+size(f.total):'Preparing…')+'</span></div>').join('');
 const titles={download:'Downloading model',cache:'Download complete',prepare:'Preparing Whisper',ready:'Ready to record',error:'Setup failed'};
 const details={
  download:'Model files download from Hugging Face. Keep this window open.',
  cache:'Starting Whisper on this device. Cancel to stop setup.',
  prepare:'Starting Whisper in the background. Cancel to stop setup.',
  ready:'The microphone starts when you press Record.',
  error:'Check your connection to Hugging Face and jsDelivr, or retry without browser cache.'
 };
 let title=titles[state.phase]||'Download Whisper '+(modelSize==='base'?'Base':'Small');
 let detail=details[state.phase]||'First use downloads about '+(modelSize==='base'?'77':'250')+' MB plus the runtime. Internet is required for setup.';
 const btn=$('save');
 if(btn?.disabled&&loadingModel)btn.textContent=state.phase==='prepare'?'Preparing…':state.phase==='cache'?'Starting…':'Downloading…';
 const showFiles=state.phase==='download'&&modelFiles.length;
 const showBar=state.phase==='download'&&pct!==null&&modelFiles.length===2;
 const errBox=state.phase==='error'&&state.error?'<div class="notice">'+esc(state.error)+'</div>':'';
 const slowBox=state.slow&&(state.phase==='cache'||state.phase==='prepare')?'<div class="notice">Setup is taking longer than usual. You can cancel or retry without cache.</div>':'';
 const retryCache=(state.phase==='error'||(state.slow&&(state.phase==='cache'||state.phase==='prepare')))?'<div style="margin-top:10px"><button class="btn" id="retryNoCache" type="button">Retry without cache</button></div>':'';
 box.innerHTML='<div class="dl-title">'+title+'</div><p class="dl-detail">'+detail+'</p>'+(showFiles?rows:'')+(showBar?'<div class="dl-track" role="progressbar" aria-label="Model files downloaded" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><div style="width:'+pct+'%"></div></div><div class="dl-caption">'+pct+'% · model files</div>':state.phase==='download'?'<div class="dl-caption">Preparing download…</div>':'')+errBox+slowBox+retryCache;
 if($('retryNoCache'))$('retryNoCache').onclick=()=>startModelLoad(false);
}
function modelProgress(p){
 if(!['initiate','progress','done'].includes(p.status)||!p.file)return;
 let name=p.file.split('/').at(-1);
 if(!/encoder_model.*\.onnx$|decoder_model_merged.*\.onnx$/.test(name))return;
 let f=modelStatus.files[name]||(modelStatus.files[name]={name,loaded:0,total:0,done:false});
 if(Number.isFinite(p.total)&&p.total>0)f.total=p.total;
 if(Number.isFinite(p.loaded))f.loaded=Math.max(f.loaded,p.loaded);
 if(p.status==='done'){if(f.total)f.loaded=f.total;f.done=true}
 const files=Object.values(modelStatus.files);
 if(files.length===2&&files.every(x=>x.done)){modelStatus.phase='prepare';startSlowWatch(loadToken)}
 else if(files.length===2&&files.every(x=>x.total>0&&x.loaded>=x.total)){modelStatus.phase='cache';startSlowWatch(loadToken)}
 else if(modelStatus.phase!=='prepare'&&modelStatus.phase!=='cache')modelStatus.phase='download';
 renderModelStatus();
}
function localSetup(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder||!window.AudioContext){
  show('Microphone unavailable','<p>Open this file directly in Chrome with microphone access or enter the transcript manually.</p>'+actions('Enter text'));$('cancel').onclick=closeModal;$('save').onclick=()=>transcript(true);return;
 }
 const hindi=$('lang').value!=='en-IN';
 show('On-device Whisper','<p>Use fictional speech only. Your recording stays in this tab.</p><label class="field" for="voiceLanguage">Spoken language · भाषा</label><select id="voiceLanguage"><option value="hi-IN">हिन्दी · Hindi</option><option value="en-IN">English (India)</option></select><label class="field" for="modelChoice">Model</label><select id="modelChoice"><option value="base">Base · 77 MB · Lower memory</option><option value="small">Small · 250 MB · Higher memory</option></select><div class="source" id="loadVoice" role="status"></div><p>एक बार में एक वाक्य साफ़ बोलें। फिर Stop दबाएँ।</p><p>Speak one short sentence at a time. Press Stop to transcribe, then listen back and correct the draft. Maximum 90 seconds.</p>'+actions('Record'));
 $('voiceLanguage').value=hindi?'hi-IN':'en-IN';
 $('voiceLanguage').onchange=()=>{$('lang').value=$('voiceLanguage').value;$('language').textContent=$('lang').value==='en-IN'?'English (IN)':'हिन्दी (IN)'};
 const button=$('save'),status=$('loadVoice');
 $('modelChoice').value=modelSize;
 $('modelChoice').onchange=()=>{
  ++loadToken;stopWorker();modelSize=$('modelChoice').value;
  modelStatus={phase:'idle',files:{}};localSetup();
 };
 $('cancel').onclick=closeModal;
 function ready(){clearSlowWatch();modelStatus.phase='ready';modelStatus.slow=false;renderModelStatus();button.textContent='Record';button.disabled=false;button.onclick=()=>{closeModal();recordLocal()}}
 if(localModel){ready();return}
 if(loadingModel){
  const active=loadToken;
  button.disabled=true;button.textContent='Downloading…';renderModelStatus();
  loadingModel.then(()=>{if(active===loadToken&&$('loadVoice')===status)ready()}).catch(err=>{if(active===loadToken&&$('loadVoice')===status){clearSlowWatch();modelStatus.phase='error';modelStatus.error=err?.message||String(err||'Unknown error');modelStatus.slow=false;renderModelStatus();button.disabled=false;button.textContent='Retry';button.onclick=()=>startModelLoad(true)}});
  return;
 }
 renderModelStatus();
 button.textContent='Load Whisper';
 button.onclick=()=>startModelLoad(true);
}
function recordLocal(){
 const s={};
 voice=s;voiceUI(true);
 const lang=$('lang').value==='en-IN'?'english':'hindi';
 let media,rec,ctx,timer,timeout,stopping=false,parts=[];
 const say=t=>{$('speech').textContent=t};
 const release=()=>{clearInterval(timer);clearTimeout(timeout);media?.getTracks().forEach(t=>t.stop());$('left').classList.toggle('recording',false)};
 function finish(msg,text='',clip){
  if(voice!==s)return;
  voice=null;release();
  if(rec?.state==='recording')try{rec.stop()}catch{}
  ctx?.close().catch(()=>{});parts=[];voiceUI(false);$('mic').disabled=false;say(msg);
  if(clip)reviewWhisper(text,clip,lang);
 }
 s.abort=()=>{if(job?.kind==='run')stopWorker();finish('Recording cancelled.')};
 s.stop=()=>{
  if(stopping||!rec||rec.state!=='recording'){s.abort();return}
  stopping=true;clearInterval(timer);clearTimeout(timeout);
  say('Transcribing on this device…');$('mic').textContent='Cancel';
  try{rec.stop();release()}catch{finish('Could not finish the recording. Please try again.')}
 };
 say('Allow microphone access to begin.');$('mic').textContent='Cancel';
 timeout=setTimeout(()=>finish('Microphone access timed out. Check browser permissions.'),25000);
 navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true,autoGainControl:true},video:false}).then(stream=>{
  if(voice!==s){stream.getTracks().forEach(t=>t.stop());return}
  clearTimeout(timeout);media=stream;
  rec=new window.MediaRecorder(stream);
  rec.ondataavailable=e=>{if(voice===s&&e.data.size)parts.push(e.data)};
  rec.onerror=()=>finish('Recording failed. Check the microphone and try again.');
  rec.onstop=async()=>{
   if(voice!==s)return;
   release();stopping=true;$('mic').textContent='Cancel';say('Transcribing on this device…');
   try{
    ctx=new window.AudioContext({sampleRate:16000});
    const clip=new Blob(parts,{type:rec.mimeType});const raw=await clip.arrayBuffer();
    const audio=await ctx.decodeAudioData(raw);
    if(voice!==s)return;
    const samples=audio.getChannelData(0);
    if(audio.sampleRate!==16000)throw Error('Unsupported sample rate');
    const speech=prepareAudio(samples);
    if(!speech)return finish('Too little speech detected. Move closer to the microphone and try again.');
    const result=await localModel(speech,{language:lang,task:'transcribe',do_sample:false,chunk_length_s:28,stride_length_s:4});
    const text=result.text?.trim()||'';
    finish(text?'Check the transcript before adding.':'No words recognised. Listen to the recording and retry.',text,clip);
   }catch{finish('Could not transcribe the clip. Try a short recording in Chrome or use keyboard dictation.')}
  };
  rec.start();$('left').classList.toggle('recording',true);$('mic').innerHTML=ic('stop')+'Stop';
  const start=Date.now();
  function update(){say('Recording on device · '+Math.floor((Date.now()-start)/1000)+' / 90 s · Stop to transcribe')}
  update();timer=setInterval(update,1000);timeout=setTimeout(s.stop,90000);
 }).catch(e=>finish(e.name==='NotAllowedError'?speechErrors['not-allowed']:speechErrors['audio-capture']));
}


function prepareAudio(samples){
 // Measure 20 ms frames, keeping 300 ms on either side of the detected speech.
 const energies=[];let peak=0;
 for(let i=0;i<samples.length;i+=320){
  let power=0;
  for(let j=i;j<Math.min(samples.length,i+320);j++){const v=samples[j];power+=v*v;peak=Math.max(peak,Math.abs(v))}
  energies.push(Math.sqrt(power/320));
 }
 const threshold=Math.max(.001,Math.max(...energies)*.025);
 const loud=energies.map((e,i)=>e>=threshold?i:-1).filter(i=>i>=0);
 if(loud.length<10||samples.length<6400)return null;
 const clean=samples.slice(Math.max(0,loud[0]-15)*320,(loud.at(-1)+16)*320);
 const gain=Math.min(6,.85/peak);
 for(let i=0;i<clean.length;i++)clean[i]*=gain;
 return clean;
}

function appendSpeech(text){
 const added=text.trim().split(/\n+/).map(txt=>({who:'Dictation',txt:txt.trim()})).filter(t=>t.txt);
 if(!added.length)return;
 revise([...(sample===null?turns:[]),...added],sample!==null);
 $('turns').scrollTop=$('turns').scrollHeight;
}
function reviewWhisper(text,clip,lang){
 replayURL=URL.createObjectURL(clip);
 const hindi=lang==='hindi';
 const warning=!text?'No words detected. Replay the clip or try recording again.':hindi&&!/[\u0900-\u097f]/.test(text)?'हिन्दी लिपि नहीं मिली। सुनकर शब्द जाँचें। No Hindi script detected. Check the words before adding.':'Check names, doses and negatives against the recording.';
 show(hindi?'हिन्दी · Review transcript':'Review transcript','<audio id="replay" style="width:100%" controls src="'+replayURL+'"></audio><div class="notice">'+warning+'</div><label for="spoken" class="field">Whisper draft · '+(hindi?'हिन्दी':'English')+'</label><textarea id="spoken" spellcheck="false" autocorrect="off" lang="'+(hindi?'hi':'en-IN')+'" rows="5">'+esc(text)+'</textarea><p class="hint">'+(sample===null?'Adds to this visit.':'Replaces the sample when you add text.')+' Closing discards the recording.</p>'+actions('Add to transcript','<button id="again" class="quiet">Record again</button>'));
 const input=$('spoken');
 $('again').onclick=()=>{closeModal();localSetup()};
 $('cancel').onclick=closeModal;
 input.oninput=()=>$('save').disabled=!input.value.trim();input.oninput();
 $('save').onclick=()=>{if(!input.value.trim())return;appendSpeech(input.value);closeModal();$('speech').textContent='Text added. Select a turn to correct it.'};
}
const speechErrors={'not-allowed':'Allow microphone access in the browser and Mac System Settings → Privacy & Security → Microphone.','audio-capture':'Check the input device in Sound settings and try again.'};
$('mic').onclick=()=>voice?voice.stop():localSetup();
window.addEventListener('pagehide',()=>{voice?.abort();++loadToken;stopWorker();if(replayURL)closeModal()});
setCase(0);
function evidence(results=false,extra=false){
 const cases=results?runCases().slice(extra?14:0):[];
 const intro='<div class="study"><div class="seg"><button id="findings" aria-pressed="'+!results+'">Design decisions</button><button id="trials" aria-pressed="'+results+'">Test cases</button></div>';
 const study='<button class="btn readingLink" id="sources">Explore 20 more sources</button><h3>How much time does a doctor have?</h3><p>In a <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11668429/" target="_blank" rel="noreferrer">survey of 500 Indian clinicians</a>, respondents reported spending 9.8 minutes per consultation on average and wanting 16.6. The survey covered medical colleges. It does not measure time spent writing.</p><p>Rounds puts the draft beside the transcript so a doctor can check a detail without leaving the visit.</p>'+
 '<h3>What belongs in the note?</h3><p>The <a href="https://www.nrces.in/ndhm/fhir/r4/StructureDefinition-OPConsultRecord-definitions.html" target="_blank" rel="noreferrer">ABDM outpatient record</a> distinguishes allergies, history and examination. Rounds borrows those headings. Unmentioned allergies stay blank. A relative’s reaction belongs in family history.</p>'+
 '<h3>Where can a scribe lose information?</h3><p>A <a href="https://doi.org/10.1016/j.mcpdig.2025.100292" target="_blank" rel="noreferrer">study of five scribes</a> examined 14 simulated visits for omissions, incorrect additions and partial errors. I used these categories to design separate fictional text cases for Rounds.</p>'+
 '<div class="source"><b>One failure I found</b><p>“Any fever?” followed by “Yes, since Monday” produced “Since Monday.” The corrected draft says “Fever since Monday” and links to both turns.</p></div>'+
 '<button class="btn blue" id="runTrials">Run 34 fictional cases</button>'+
 '<h3>What still needs testing?</h3><p>My next step would be to have OPD doctors document matched fictional visits with and without Rounds, alternating which method they try first. I would compare time to a reviewed note, omitted facts and incorrect additions. Any wrong dose, speaker or negation would require investigation before a clinical pilot.</p>';
 const details=cases.map(c=>'<details><summary><span class="'+(c.passed?'good':'verify')+'">'+(c.passed?'Pass':'Fail')+'</span>'+esc(c.name)+'</summary><div class="source">'+esc(c.input)+'</div><p><b>Expected</b> · '+esc(c.expected)+'</p>'+ (c.result.map(r=>'<div class="result"><b>'+esc(sections[r.k])+' · '+r.src.map(i=>i+1).join(', ')+(r.priority?' · Review':'')+'</b>'+esc(r.text)+'</div>').join('')||'<p>No finding included.</p>')+'</details>').join('');
 show('Research & tests',intro+(results?'<h3>'+(extra?'Additional tests · ':'')+cases.filter(c=>c.passed).length+' of '+cases.length+' cases passed</h3><p>These checks run the same text rules as the draft. Expand a case to see the input, expected behaviour and actual output. The cases were used to fix bugs. They cannot establish clinical accuracy or measure speech recognition.</p>'+details:study)+'</div>');
 $('findings').onclick=()=>evidence(false);
 $('trials').onclick=()=>evidence(true);
 if(!results){$('runTrials').onclick=()=>evidence(true);$('sources').onclick=reading}
}
$('research').onclick=()=>evidence();

const readingLinks=["https://pmc.ncbi.nlm.nih.gov/articles/PMC6432812/","https://bpspubs.onlinelibrary.wiley.com/doi/10.1111/bcp.15165","https://pmc.ncbi.nlm.nih.gov/articles/PMC10866279/","https://pubmed.ncbi.nlm.nih.gov/37441318/","https://pmc.ncbi.nlm.nih.gov/articles/PMC9846909/","https://www.msjonline.org/index.php/ijrms/article/view/4562","https://pmc.ncbi.nlm.nih.gov/articles/PMC12030712/","https://pubmed.ncbi.nlm.nih.gov/19435614/","https://doi.org/10.1016/j.apacoust.2024.110119","https://arxiv.org/abs/2512.10967","https://www.isca-archive.org/interspeech_2026/mehendale26_interspeech.pdf#page=1","https://aclanthology.org/2026.wildre-1.5/","https://pubmed.ncbi.nlm.nih.gov/12123149/","https://www.jmir.org/2025/1/e64993/","https://pubmed.ncbi.nlm.nih.gov/41996389/","https://pubmed.ncbi.nlm.nih.gov/42520279/","https://doi.org/10.1056/AIoa2501000","https://pubmed.ncbi.nlm.nih.gov/41729180/?dopt=Abstract","https://pmc.ncbi.nlm.nih.gov/articles/PMC12492056/","https://pubmed.ncbi.nlm.nih.gov/40694347/"];
const topics=[
 ['How short is a visit?', 'A single average hides differences between clinics. Measure the time to a checked note separately from time spent waiting and talking.',
 ['Rural Delhi · OPD audit','Mean consultation time was 2.8 minutes. Only 51.7% of patients knew the correct dosage. A copied clinical note cannot establish patient understanding.'],
 ['South India · facility comparison','The reported averages were 3.2 minutes in state PHCs and 5.7 in central PHCs. Test brief dictation as well as complete dialogue.'],
 ['Kerala · facility survey','Patients spent 56.8 minutes at family health centres versus 38.4 at PHCs, but doctor interaction differed by about two minutes. Keep queue time out of symptom duration.'],
 ['Paediatric OPD · workflow change','Consultations rose from under five minutes to about twelve as the clinic added tasks such as growth assessment. More time with families can be desirable. Track what gets documented.']],
 ['What must the draft preserve?', 'Separate what was said from what still needs clarification. A prescription audit measures written omissions. It cannot tell us whether the doctor spoke the missing details.',
 ['Indian multicentre prescribing audit','The audit classified 38.65% of prescriptions as incomplete. Gaps included dose, duration and formulation. Rounds flags medication statements and leaves missing quantities unspecified.'],
 ['Northeast India · 442 prescriptions','Across twelve OPDs, 87.8% lacked review instructions. Keep a stated return condition beside the date. Avoid inventing a follow-up interval.'],
 ['Haryana · pharmacy audit','Of 844 prescriptions, 17 were judged illegible. Clear type fixes readability alone. An unclear spoken name still needs review against the source.'],
 ['ConText · clinical language research','ConText distinguishes historical, hypothetical, negated and other people’s conditions. Ask who experienced a symptom and when before assigning it to the patient.']],
 ['What changes when languages mix?', 'A text test bypasses recognition errors. The next voice evaluation should vary language, accent, corrections and interruptions while keeping the clinical facts constant.',
 ['VITB-HEBiC · bilingual corpus','The Hindi–English corpus included speakers from 27 Indian states. One speaker’s clear dictation provides little evidence about other accents. This was a speech benchmark outside the OPD.'],
 ['ASR Under the Stethoscope · preprint','A clinical interview audit across Kannada, Hindi and Indian English found model performance varied by language. Rounds flags unfamiliar scripts for review. Script detection cannot judge translation quality.'],
 ['Indic DiarBench · speech benchmark','The benchmark covers 22 scheduled Indian languages and includes overlapping speech. Speaker identity needs its own test. Unidentified turns in Rounds stay outside the medication plan.'],
 ['BEHE-CMDisfl · synthetic speech','The corpus combines speech interruptions and repairs with Bengali–English and Hindi–English switching. Test spoken corrections such as “fifty, I mean fifteen” separately from clean input.']],
 ['How could the draft mislead?', 'A perfectly readable sentence can describe the wrong person or omit a denial. Inspect each claim and also compare the transcript for facts absent from the note.',
 ['NegEx · discharge summaries','NegEx evaluated 1,235 findings in 1,000 sentences. Sensitivity was 77.8% in that setting. A nearby “no” alone cannot reliably resolve a negative question and a short reply.'],
 ['Scribe validation · simulated visits','Reviewers identified 127 errors in 31 of 44 drafts. Omissions were most frequent. The transcript remains visible so clinicians can find missing statements and add details.'],
 ['Prospective pilot · ambulatory notes','Reviewers rated 19 of 356 notes as containing errors with serious or imminent risk. Count critical discrepancies separately from wording changes. These ratings describe potential risk.'],
 ['Interpreter study · English and Spanish','In simulations, interpreter errors carried into notes. Rounds labels interpreter statements for verification. A source link can establish what was transcribed, but cannot validate the interpretation.']],
 ['Would clinicians keep using it?', 'Measure actual use, review time, clinician experience and patient choice separately. Findings from other products cannot establish a benefit for Rounds.',
 ['Randomised trial · 238 physicians','One scribe reduced time in notes by 9.5% versus usual care. The other showed no significant difference. Include correction time when comparing Rounds with manual entry.'],
 ['Crossover trial · two products','Among 136 survey respondents, satisfaction improved more with one product. Differences in burnout between products were small. Ask about ease of review separately from workload.'],
 ['Six health systems · before and after','In a 263-person study, reported burnout fell from 51.9% to 38.8% after 30 days. The design cannot isolate the cause. Check continued use after the novelty wears off.'],
 ['Consent study · 103 patients and 18 clinicians','77 patients were comfortable or very comfortable with ambient documentation. Comfort varied with trust and how the tool was explained. Rounds provides text entry and explains voice processing before microphone use.']]
];
function reading(){
 const all=runCases().slice(14);
 const groups=topics.map(([topic,lead,...papers],i)=>{
  const cards=papers.map(([title,note],j)=>{
   const n=4*i+j;
   return '<article><a rel="noreferrer" target="_blank" href="'+readingLinks[n]+'">'+esc(title)+'</a><p>'+esc(note)+'</p></article>';
  }).join('');
  return '<details><summary>'+esc(topic)+'</summary><div class="source">'+esc(lead)+'</div>'+cards+'</details>';
 }).join('');
 show('Research & tests','<div class="study"><button id="backStudy" class="quiet action">Design decisions</button><h3>20 additional sources</h3><p>Five questions guided this review. Each section pairs published findings with choices for Rounds. This is a targeted literature review using public abstracts and article excerpts. I have not interviewed clinicians or tested the app in a clinic.</p>'+groups+'<h3>What changed after testing?</h3><p>On the first run, 5 of the 20 additional cases failed. Waiting time entered the complaint, an unstarted medicine appeared as current, and three examples involving uncertain speakers or language needed clearer review.</p><p>These examples now serve as regression tests. The first 14 cases are also available. All use invented text.</p><button class="btn blue" id="inspectCases">Inspect '+all.length+' additional cases</button></div>');
 $('backStudy').onclick=()=>evidence();
 $('inspectCases').onclick=()=>evidence(true,true);
}
