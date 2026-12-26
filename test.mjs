import {examples,parse,extract} from './dist/engine.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
let count=0;
function check(name,test){assert.ok(test,name);count++;console.log('PASS',name)}
const draft=x=>extract(parse(x));
const [a,b,c,d]=examples.map(e=>draft(e.text));
check('Hinglish duration and timing',a[0].text==='Fever for 3 days, dry cough since yesterday');
check('Linked negative answer',a[1].text==='No chest pain or breathlessness'&&a[1].src.join()==='2,3');
check('Reaction flagged, not diagnosed',a[2].priority&&a[2].text==='Rash after Penicillin');
check('Provisional language preserved',a.find(r=>r.k===7).text==='Likely viral fever');
check('Short answer separated from family history',b.some(r=>r.text==='No dizziness')&&b.some(r=>r.k===3&&r.text==='My father had kidney disease'));
check('Present and planned medicines kept apart',b.some(r=>r.k===5)&&b.some(r=>r.k===9));
check('Decimals stay intact',b.some(r=>r.text.includes('7.4%')));
check('Both corrected doses flagged',c.filter(r=>r.priority&&r.k===5).length===2);
check('Hindi symptom and negative',d.some(r=>r.text==='Abdominal pain for 2 days')&&d.some(r=>r.text==='No vomiting')&&d.some(r=>r.text==='No fever'));
check('Question does not become a diagnosis',!draft('Patient: Is it pneumonia? Doctor: Any fever?').some(r=>!r.excluded));
check('Unknown answer not converted to a denial',!draft('Doctor: Any chest pain? Patient: I am not sure.').some(r=>r.text==='No chest pain'));
check('No fabricated treatment or follow-up',draft('Patient: Cough for three days.').every(r=>r.k===0));
check('Family history separated',draft('My mother has diabetes.')[0].k===3);
check('Mixed positive and negative',draft('Patient: No fever but I have chills.')[0].priority);
check('No plus qualification',draft('Doctor: Do you have any chest pain? Patient: No, only a cough.').map(r=>r.text).join()==='No chest pain,A cough');
check('Two readings flagged',draft('BP 130/80. Repeat BP 120/72.').every(r=>r.priority));
check('Conflicting allergy data',draft('No known allergies. Allergic to latex.').every(r=>r.priority));
check('Change over time',draft('Fever last week. No fever today.').every(r=>r.priority));
check('Blank visit',draft('  \n\n').length===0);
check('No data from another visit',draft('Patient: Stomach ache.').every(r=>!r.text.includes('Penicillin')));
check('Nonstandard input handled',draft('constructor: reminder.').length===1);
check('Hindi speech-like input',draft('मुझे तीन दिन से बुखार है।')[0].text==='Fever for 3 days');
check('Unclear dosing retained',draft('Doctor: Start amlodipine 5 or 10 mg daily.').some(r=>r.priority&&r.text.includes('5 or 10 mg')));
check('Questions in unlabelled speech',!draft('Do you have fever').some(r=>!r.excluded));
for(const e of examples){
 let t=parse(e.text);check(e.name+' source integrity',extract(t).every(r=>r.src.length&&r.src.every(i=>t[i])));
}
const html=fs.readFileSync('../public/index.html','utf8');
check('Self-contained style, scripts and graphics',!html.includes('src="app.mjs"')&&!html.includes('style.css')&&(html.match(/data:image\/svg\+xml;base64/g)||[]).length===4);
const js=html.split('<script>')[1].split('</script>')[0];
const elements=new Map();
class MockElement{
 constructor(id){this.id=id;this.value='';this.classList={toggle(){},add(){},remove(){}};this.selectedOptions=[{textContent:'English (IN)'}];this.style={};this.inner='';this.ids=[]}
 set innerHTML(h){
  this.inner=h;for(const id of this.ids)elements.delete(id);this.ids=[];
  for(let m of h.matchAll(/<([a-z]+)[^>]* id="([^"]+)"[^>]*>/g)){
   let el=new MockElement(m[2]);elements.set(m[2],el);this.ids.push(m[2]);
   if(m[1]==='textarea')el.value=h.slice(m.index+m[0].length).split('</textarea>')[0];
   if(m[1]==='select')el.value=h.slice(m.index+m[0].length).split('</select>')[0].match(/value="(\d+)" selected/)?.[1]||'0';
  }
 }
 get innerHTML(){return this.inner}
 setAttribute(k,v){this[k]=v}
 showModal(){this.open=true}
 close(){this.open=false}
 focus(){}
 scrollIntoView(){}
 querySelectorAll(){return []}
 click(){if(!this.disabled)this.onclick?.()}
}
const root=new MockElement('root');root.innerHTML=html.split('<script>')[0];
const el=id=>elements.get(id);
const document={getElementById:el,querySelectorAll(){return []},addEventListener(){}};
const fake={addEventListener(){}};
let stored='';
const run=new Function('window','navigator','document','ResizeObserver','setTimeout','clearTimeout',js+'\nreturn {setCase,revise,output,review,editRow,turnEditor,render,transcript,getRows:()=>rows,getTurns:()=>turns}');
const app=run(fake,{clipboard:{async writeText(s){stored=s}}},document,class{observe(){}},()=>{},()=>{});
check('Startup renders sample',el('note').innerHTML.includes('Fever for 3 days')&&el('turns').innerHTML.includes('teen din se'));
el('soap').click();check('SOAP group switch',app.output().includes('Objective')&&app.output().includes('Subjective'));
el('opd').click();el('review').click();check('Flagged detail blocks export',!el('copy')&&el('detail').value.includes('Penicillin'));
el('save').click();check('Review checkbox gates copy',el('copy').disabled);
el('agree').checked=true;el('agree').onchange();await el('copy').onclick();
check('Copy has note only',stored.includes('Rash after Penicillin')&&!stored.includes('Verify')&&!stored.includes('teen din se'));
app.setCase(2);app.review();el('exclude').click();el('detail').value='Amlodipine 5 mg once daily';el('save').click();
check('Corrected dose can replace old dose',app.output().includes('5 mg')&&!app.output().includes('10 mg'));
el('dismiss').click();el('new').click();el('save').click();check('Clear removes the consultation',app.getRows().length===0&&app.getTurns().length===0);
el('paste').click();el('raw').value='Patient: Fever for 2 days.\nDoctor: BP 118/72.';el('raw').oninput();el('save').click();
check('Custom paste rebuilds note',app.output().includes('118/72')&&!app.output().includes('Amlodipine'));
app.editRow(0);el('detail').value='Fever, two days';el('save').click();app.turnEditor();el('said').value='Review in three days.';el('said').oninput();el('save').click();
check('Manual edit retained on append',app.output().includes('Fever, two days')&&app.output().includes('Review in three days'));
app.revise(parse('Patient: <img src=x onerror=alert(1)>'),true);
check('Transcript and note escape HTML',el('turns').innerHTML.includes('&lt;img')&&el('note').innerHTML.includes('&lt;img'));
let printed=false;
const printWin={...fake,document:{title:'Rounds — OPD Scribe'},print(){printed=true}};
const printApp=new Function('window','navigator','document','ResizeObserver','setTimeout','clearTimeout',js+'\nreturn {setCase,revise,review,buildPrint}')(printWin,{clipboard:{async writeText(){}}},document,class{observe(){}},()=>{},()=>{});
printApp.revise(parse('Patient: Allergic to penicillin. Fever for 2 days. <img src=x>'),true);
const printMarkup=printApp.buildPrint();
check('Formatted PDF markup escapes HTML and styles clinical sections',printMarkup.includes('OPD NOTE')&&printMarkup.includes('print-signoff')&&printMarkup.includes('is-allergy')&&printMarkup.includes('print-disclaimer')&&printMarkup.includes('&lt;img')&&!printMarkup.includes('<img src=x>')&&!printMarkup.includes('Verify'));
printApp.review();for(let j=0;j<10&&el('detail');j++)el('save').click();
el('agree').checked=true;el('agree').onchange();el('printBtn').click();
check('Print button renders formatted PDF DOM and calls window.print',printed&&el('print').innerHTML.includes('print-header')&&el('print').innerHTML.includes('OPD NOTE'));
console.log(count+' checks passed');
el('research').click();
check('Research shows source links',el('modal').innerHTML.includes('10.1016/j.mcpdig.2025.100292'));
const unchanged=app.output();
el('runTrials').click();
check('Built-in suite passes in standalone bundle',el('modal').innerHTML.includes('34 of 34 cases passed'));
check('Research preserves the current draft',app.output()===unchanged);
el('findings').click();
el('sources').click();
const studies=el('modal').innerHTML;
const links=Array.from(studies.matchAll(/href="(https:[^"]+)"/g),m=>new URL(m[1]).href);
check('20 unique source URLs across five questions',new Set(links).size===20&&studies.split('<details>').length===6);
check('Each question has four linked articles',studies.split('<details>').slice(1).every(s=>s.split('<article>').length===5));
el('inspectCases').click();
check('Additional tests run independently',el('modal').innerHTML.includes('20 of 20 cases passed'));
check('Research navigation preserves current visit',app.output()===unchanged);
console.log(count+' total checks passed');
el('dismiss').click();
app.setCase(0);
el('mic').click();
check('Unsupported microphone keeps the sample and offers manual input',el('modal').innerHTML.includes('Microphone unavailable')&&app.getTurns().length===6);
el('cancel').click();
check('Only multilingual Whisper is wired for speech',js.includes('onnx-community/whisper-small')&&!/SpeechRecognition|whisper-tiny/.test(js));
let recorded,closed=0,options;
class Recorder{
 constructor(){recorded=this}
 start(){this.state='recording'}
 stop(){this.state='inactive';this.ondataavailable({data:new Blob(['sample'])});this.completed=this.onstop()}
}
const localWindow={...fake,MediaRecorder:Recorder,AudioContext:class{
 async decodeAudioData(){return {sampleRate:16000,getChannelData(){return new Float32Array(16000).fill(.02)}}}
 async close(){closed++}
}};
let stopped=false;
const nav={mediaDevices:{async getUserMedia(){return {getTracks(){return [{stop(){stopped=true}}]}}}}};
const trial=new Function('window','navigator','document','ResizeObserver','setTimeout','clearTimeout','model',js+'\nlocalModel=model;return {getTurns:()=>turns,prepareAudio,modelProgress}');
let answer='मुझे तीन दिन से बुखार है।';
const session=trial(localWindow,nav,document,class{observe(){}},()=>{},()=>{},async (audio,opts)=>{options=opts;return {text:answer}});
check('Reject silent clips',session.prepareAudio(new Float32Array(32000))===null);
const clip=new Float32Array(64000);clip.fill(.01,16000,32000);
const cleaned=session.prepareAudio(clip);
check('Trim long pauses with padding and boost quiet speech',cleaned.length===25600&&cleaned[4801]>.05);
async function capture(){
 el('save').click();await Promise.resolve();
 check('Local recorder active',recorded?.state==='recording');
 el('mic').click();await recorded.completed;
}
el('mic').click();
check('Hindi default',el('voiceLanguage').value==='hi-IN'&&html.includes('value="hi-IN" selected'));
await capture();
check('Stop releases mic and closes audio context',stopped&&closed===1);
check('Hindi transcription mode',options.language==='hindi'&&options.task==='transcribe');
check('Hindi draft and playback before approval',el('spoken').value===answer&&el('replay')&&session.getTurns().length===6);
el('save').click();
check('Approved Devanagari preserved',session.getTurns().length===1&&session.getTurns()[0].txt===answer);
answer='Wrong script';el('mic').click();await capture();
check('Non-Hindi draft flagged',el('modal').innerHTML.includes('No Hindi script'));
el('again').click();el('voiceLanguage').value='en-IN';el('voiceLanguage').onchange();answer='I have a headache.';await capture();
check('Explicit English option',options.language==='english'&&el('spoken').value===answer);
el('cancel').click();
check('Discarding a draft leaves prior transcript unchanged',session.getTurns().length===1);
console.log(count+' total checks passed');

el('mic').click();
session.modelProgress({status:'progress',file:'encoder_model_quantized.onnx',loaded:50,total:100});
check('One file displays bytes without misleading overall percentage',el('loadVoice').innerHTML.includes('Speech encoder')&&!el('loadVoice').innerHTML.includes('role="progressbar"'));
session.modelProgress({status:'progress',file:'decoder_model_merged_quantized.onnx',loaded:25,total:100});
check('Two file progress reflects combined bytes',el('loadVoice').innerHTML.includes('aria-valuenow="38"'));
session.modelProgress({status:'done',file:'encoder_model_quantized.onnx'});
check('Finished file retains full total',el('loadVoice').innerHTML.includes('aria-valuenow="63"'));
session.modelProgress({status:'progress',file:'decoder_model_merged_quantized.onnx',loaded:100,total:100});
check('100% distinguishes download from startup',el('loadVoice').innerHTML.includes('Download complete'));
session.modelProgress({status:'done',file:'decoder_model_merged_quantized.onnx'});
check('Both done shows preparing phase',el('loadVoice').innerHTML.includes('Preparing Whisper'));
check('Basic graph optimization configured',js.includes("graphOptimizationLevel:'basic'"));
console.log(count+' total checks passed');
const visits=[
 ['Family and personal history','Patient: My mother had asthma but I have never had asthma. I have had fever for five days and no cough.\nDoctor: Could be dengue, not confirmed. Please get CBC today. Come back tomorrow if fever continues.',[[3,'mother had asthma'],[2,'never had asthma'],[0,'five days'],[1,'No cough'],[7,'Could be dengue, not confirmed'],[8,'CBC today'],[11,'tomorrow if fever continues']]],
 ['Reaction and negative medication instruction','Doctor: Are you allergic to any drugs?\nPatient: I am not sure, maybe amoxicillin caused a rash.\nDoctor: Do not take amoxicillin until reviewed.',[[4,'maybe amoxicillin caused a rash'],[9,'Do not take amoxicillin until reviewed']]],
 ['Mixed symptom and return condition','Patient: I have had a headache for two days. No vomiting, but I feel dizzy.\nDoctor: BP 110/70. Possible migraine. Drink water and return if worse.',[[0,'headache for two days'],[0,'No vomiting, but I feel dizzy'],[6,'BP 110/70'],[7,'Possible migraine'],[10,'Drink water'],[11,'Return if worse']]],
 ['Hindi clinical summary','Patient: बुखार तीन दिन से है, खांसी नहीं है।\nDoctor: तापमान १०१ है। वायरल बुखार हो सकता है। कल वापस आएं।',[[0,'Fever for 3 days'],[1,'No cough'],[6,'तापमान १०१ है'],[7,'वायरल बुखार हो सकता है'],[11,'कल वापस आएं']]],
 ['Hinglish combined report','Patient: Mujhe do din se bukhar hai aur khansi nahi hai.\nDoctor: Review in 48 hours.',[[0,'Fever for 2 days'],[1,'No cough'],[11,'Review in 48 hours']]]
];
const walkthrough=run(fake,{clipboard:{async writeText(s){stored=s}}},document,class{observe(){}},()=>{},()=>{});
for(const [label,source,expected] of visits){
 el('paste').click();el('raw').value=source;el('raw').oninput();el('save').click();
 const facts=walkthrough.getRows().filter(r=>!r.excluded);
 check(label,facts.length===expected.length&&expected.every(([k,str])=>facts.some(r=>r.k===k&&r.text.includes(str)&&r.src.every(i=>walkthrough.getTurns()[i]))));
 el('review').click();
 for(let j=0;j<10&&el('detail');j++)el('save').click();
 el('agree').checked=true;el('agree').onchange();stored='';await el('copy').onclick();
 check(label+' copied',expected.every(([,str])=>stored.includes(str))&&!stored.includes('Verify'));
}
walkthrough.revise(parse('Patient: I take paracetamol 650 mg once a day. Sorry, I meant 500 mg twice a day.\nDoctor: Bring the strip tomorrow.'),true);
el('review').click();el('exclude').click();el('detail').value='Paracetamol 500 mg twice a day';el('save').click();
el('agree').checked=true;el('agree').onchange();await el('copy').onclick();
check('Corrected medicine in final copy',stored.includes('Paracetamol 500 mg twice a day')&&!stored.includes('650')&&stored.includes('Bring the strip tomorrow'));
console.log(count+' total checks passed');
let activeWorker;
class TestWorker{
 constructor(){activeWorker=this}
 terminate(){this.terminated=true}
 postMessage(m){this.sent=m}
 send(data){this.onmessage({data})}
}
const jobs=new Map();let sequence=0;
const boot=new Function('window','navigator','document','ResizeObserver','setTimeout','clearTimeout','Worker',js+'\nreturn {whisperWorker,stopWorker,transcribeLocal}');
const runtime=boot(localWindow,nav,document,class{observe(){}},(fn,ms)=>{jobs.set(++sequence,{fn,ms});return sequence},id=>jobs.delete(id),TestWorker);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
el('mic').click();el('save').click();
const firstWorker=activeWorker;
check('Base setup runs in worker',firstWorker.sent.model==='onnx-community/whisper-base');
el('cancel').click();await flush();
check('Cancel stops active setup',firstWorker.terminated&&!el('loadVoice'));
el('mic').click();el('modelChoice').value='small';el('modelChoice').onchange();el('save').click();
check('Small remains selectable',activeWorker.sent.model==='onnx-community/whisper-small');
firstWorker.send({type:'ready'});await flush();
check('Late result cannot enable Record',el('save').disabled);
for(const filename of ['encoder_model_quantized.onnx','decoder_model_merged_quantized.onnx'])activeWorker.send({type:'progress',file:filename,status:'done'});
const stalled=activeWorker;
Array.from(jobs.values()).find(x=>x.ms===90000).fn();await flush();
check('Stalled preparation terminates and allows retry',stalled.terminated&&el('save').textContent==='Retry'&&!el('save').disabled);
el('retryNoCache').click();
check('Retry bypasses cache',activeWorker.sent.cache===false);
activeWorker.send({type:'ready'});await flush();
check('Worker ready enables recording',el('save').textContent==='Record'&&!el('save').disabled);
const inference=runtime.transcribeLocal(new Float32Array(32000),{language:'hindi'});
activeWorker.send({type:'text',text:'नमस्ते'});
check('Transcription returns from worker',(await inference).text==='नमस्ते');
runtime.stopWorker();
console.log(count+' total checks passed');
const {Worker:Thread}=await import('node:worker_threads');
const fixture=runtime.whisperWorker.toString().replace(/await import\('[^']+'\)/,`{env:{backends:{onnx:{wasm:{}}}},pipeline:async (_,id,options)=>{
 self.postMessage({type:'busy'});
 const start=Date.now();while(Date.now()-start<250){}
 return async (input,opt)=>({text:opt.language+' '+input.length})
}}`);
const thread=new Thread(`const {parentPort}=require('node:worker_threads');const self={postMessage:data=>parentPort.postMessage(data)};(${fixture})();parentPort.on('message',data=>self.onmessage({data}))`,{eval:true});
let beats=0,beat;
try{
 await new Promise((resolve,reject)=>{
  thread.on('error',reject);
  thread.on('message',m=>{
   if(m.type==='error')reject(Error(m.reason));
   if(m.type==='busy')beat=setInterval(()=>beats++,15);
   if(m.type==='ready'){clearInterval(beat);thread.postMessage({type:'run',samples:new Float32Array(16000),options:{language:'hindi'}})}
   if(m.type==='text'){if(m.text==='hindi 16000')resolve();else reject(Error('wrong worker result'))}
  });
  thread.postMessage({type:'load',model:'test'});
 });
 check('Main thread remains responsive during simulated model startup in a real worker',beats>=3);
}finally{clearInterval(beat);await thread.terminate()}
console.log(count+' checks passed');
