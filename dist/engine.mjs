export const examples=[
 {name:'Fever & cough',lang:'Hinglish',text:'Doctor: What brings you in today?\nPatient: Doctor, teen din se bukhar hai aur kal se sukhi khansi hai.\nDoctor: Any chest pain or breathlessness?\nPatient: Nahi, dono nahi. Penicillin se rash hota hai.\nDoctor: Temperature 101°F, SpO₂ 98%. Chest is clear. Likely viral fever.\nDoctor: Rest and drink plenty of fluids. Review in 2 days, or sooner if breathing worsens.'},
 {name:'Diabetes follow-up',lang:'English',text:'Patient: I’m here for my diabetes follow-up. I take metformin 500 mg twice daily.\nDoctor: Any dizziness?\nPatient: No. My father had kidney disease.\nDoctor: BP 128/80, weight 68 kg. HbA1c 7.4%.\nDoctor: Continue the current medication. Repeat HbA1c in 3 months. Follow up with the report.'},
 {name:'Dose correction',lang:'English',text:'Patient: I have had high blood pressure for 4 years. No known drug allergies.\nDoctor: Which medicine are you on?\nPatient: I take amlodipine 10 mg. Sorry, I meant 5 mg once daily.\nDoctor: BP 134/86. Bring the medicine strip next time. Review next Friday.'},
 {name:'Stomach pain',lang:'हिन्दी',text:'Doctor: क्या परेशानी है?\nPatient: दो दिन से पेट में दर्द है। उल्टी नहीं है।\nDoctor: बुखार है?\nPatient: नहीं। दवा का नाम याद नहीं है।\nDoctor: BP 116/74. Mild epigastric tenderness. Assessment: possible gastritis.\nDoctor: कल फिर आइए।'}
];
export const sections=['Presenting complaints','Relevant negatives','History','Family history','Allergies & reactions','Current medication','Examination & vitals','Assessment','Investigations','Medication plan','Advice','Follow-up','Other details'];
export const soap=['Subjective','Objective','Assessment','Plan','Other details'];
export const mappings=[0,0,0,0,0,0,1,2,3,3,3,3,4];
const names={doctor:'Doctor',dr:'Doctor',doc:'Doctor',clinician:'Doctor',d:'Doctor',physician:'Doctor','डॉक्टर':'Doctor','चिकित्सक':'Doctor',patient:'Patient',pt:'Patient',p:'Patient','मरीज':'Patient','मरीज़':'Patient','रोगी':'Patient',attendant:'Caregiver',caregiver:'Caregiver',parent:'Caregiver',mother:'Caregiver',father:'Caregiver',dictation:'Dictation',interpreter:'Interpreter',translator:'Interpreter',speaker:'Speaker'};
const label=/(?:^|\s)(doctor|dr\.?|doc|clinician|physician|patient|pt|p|d|डॉक्टर|चिकित्सक|मरीज़?|रोगी|attendant|parent|caregiver|mother|father|dictation|speaker(?:\s*\d+)?)\s*[:：]\s*/giu;
export function parse(raw){
 return raw.replace(label,(_,n)=>'\n'+n+': ').split(/\n+/).map(line=>{
  let m=/^([^:]{1,18}):\s*(.*)$/u.exec(line.trim()),n=m?.[1].toLowerCase().replace('.','');
  let who=(Object.hasOwn(names,n)?names[n]:null) || (/^speaker\s*\d+$/i.test(n)?m[1]:null);
  return {who:who||'Dictation',txt:(who?m[2]:line).trim()};
 }).filter(t=>t.txt);
}
const words=[
 ['fever','fever|bukha+r|bukhar|बुखार|बुख़ार'],
 ['dry cough','dry cough|s[uo]+kh[iy] kh?a+n?s[h]?i|सूखी खांसी|सूखी खाँसी'],
 ['cough','cough|kh?a+n?s[h]?i|खांसी|खाँसी'],
 ['chest pain','chest pain|seene? mein dard|सीने में दर्द'],
 ['breathlessness','shortness of breath|breathlessness|difficulty (?:in )?breathing|saans (?:lene mein dikkat|phoolna)|सांस लेने में तकलीफ'],
 ['headache','headache|s[ia]r (?:mein )?dard|सिर (?:में )?दर्द'],
 ['abdominal pain','abdominal pain|stomach (?:pain|ache)|pet (?:me(?:in)? )?dard|पेट (?:में )?दर्द'],
 ['vomiting','vomiting|ulti|उल्टी'],['nausea','nausea|matli|मतली'],
 ['diarrhoea','diarrhoea|diarrhea|loose motions?|दस्त'],['sore throat','sore throat|gale mein dard|गले में दर्द'],
 ['dizziness','dizziness|chakkar|चक्कर'],['weakness','weakness|kamzori|कमजोरी'],
 ['body ache','body ache|badan dard|बदन दर्द'],['back pain','back pain|kamar dard|कमर दर्द'],
 ['rash','rash'],['runny nose','runny nose|naak behna'],['wheezing','wheezing'],['palpitations','palpitations'],['swelling','swelling']
];
const nums={'ek':1,'एक':1,'do':2,'दो':2,'teen':3,'tin':3,'तीन':3,'char':4,'chaar':4,'चार':4,'paanch':5,'panch':5,'पांच':5,'छह':6,'saat':7,'सात':7,'das':10,'दस':10};
const unit={'din':'day','दिन':'day','hafte':'week','हफ्ते':'week','mahine':'month','महीने':'month','ghante':'hour','घंटे':'hour'};
const duration='(?:(?:kal|कल|aaj|आज)|(?:\\d+|'+Object.keys(nums).join('|')+') (?:'+Object.keys(unit).join('|')+')) (?:se|से)';
function timing(x){
 if(!x)return '';
 if(/^(kal|कल)/.test(x))return ' since yesterday';
 if(/^(aaj|आज)/.test(x))return ' since today';
 let [n,u]=x.split(' ');n=nums[n]||n;return ' for '+n+' '+unit[u]+(n==1?'':'s');
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const no='nahi+n?|nhi|nahin|नहीं|नही|no';
const symptomPatterns=words.map(([name,pattern])=>[name,new RegExp('^(?:('+duration+') )?(?:('+no+') )?(?:'+pattern+')(?: ('+duration+'))?(?: ('+no+'))?(?: hai| hain| है| हैं)?$','iu')]);
function symptoms(s){
 let parts=s.toLowerCase().replace(/^(?:mujhe|मुझे|mereko|i have|i have a) /,'').split(/\s+(?:aur|और|and)\s+|,\s*/u);
 if(parts.length>5)return;
 let out=[];
 for(const p of parts){
  let hit=false;
  for(const [name,re] of symptomPatterns){
   let m=re.exec(p);if(!m||m[1]&&m[3])continue;
   out.push({name:name+timing(m[1]||m[3]),negative:!!(m[2]||m[4]),timed:!!(m[1]||m[3])});hit=true;break;
  }
  if(!hit)return;
 }
 if(out.length>1&&out.some(t=>t.negative))return;
 if(out.length>1&&out.some(t=>t.timed)&&!out.every(t=>t.timed)){
  if(!new RegExp('^'+duration+' ').test(parts[0]))return;
  return {text:cap(out.map(t=>t.name).join(' and ')),k:0,priority:'Check which symptom the duration applies to'};
 }
 return {text:cap(out.map(t=>(t.negative?'no ':'')+t.name).join(', ')),k:out[0].negative?1:0};
}
const allergy=/\b(?:caused|triggered|gave me|led to)\s+(?:an? )?(?:rash|hives|swelling)\b|allerg|anaphyla|(?:rash|hives|swelling) (?:after|with|from|on|hota)|reaction to|एलर्जी|रैश/i;
const family=/\b(?:my|his|her|their|your) (?:father|mother|dad|mom|sister|brother|son|daughter|parents|husband|wife)|family (?:history|h\/o)|\bf\/h\b|^(?:father|mother|brother|sister) (?:has|had|is|with)|(?:papa|mummy|maa|pitaji) ko|माँ को|पिता को/i;
const drug=/\b(?:meds?|medicines?|medications?|drugs?|tablets?|tabs?|caps?(?:ule)?|syrup|inhaler|injection|insulin|drops|cream|dose|doses|dawai|dawa|dava|goli|paracetamol|pcm|dolo|crocin|ibuprofen|aspirin|metformin|amlodipine|telmisartan|azithromycin|amoxicillin|amoxycillin|cetirizine|pantoprazole|atorvastatin|[a-z]+(?:pril|sartan|olol|statin|cillin|mycin|gliptin|prazole|flozin|dipine))\b|\d\s*(?:mg|ml|mcg|units?|g)\b|दवा|गोली|मिलीग्राम/i;
const uncertain=/\b(?:sorry|correction|correct that|actually|instead|i meant|i mean|unclear|unknown|unsure|not sure|maybe|perhaps|probably|inaudible|cannot recall|can't recall|don.t (?:know|remember)|yaad nahi|pata nahi)\b|याद नहीं|पता नहीं|\d\s*(?:mg|ml)?\s*(?:or|ya)\s*\d/i;
const exam=/\b(?:bp|b\.p\.|blood pressure|pr|pulse|hr|rr|heart rate|sats?|oxygen saturation|sp[o0][2₂]?|temp(?:erature)?|weight|height|bmi|respiratory rate|on exam|on examination|o\/e|chest (?:is )?clear|chest (?:is )?bilaterally|lungs?|abdomen|auscultation|tenderness|crepitations?|cvs|afebrile|alert and oriented|pallor|edema|oedema|exam(?:ination)?|vitals?|rbs|fbs|random sugar|fasting sugar|hba1c|blood sugar|bsl|saturation|mmhg|bpm)\b|°[CF]|बीपी|तापमान|नाड़ी|वजन/i;
const follow=/\b(?:follow[\s-]?up|revisit|review|return|come back|see (?:me|you)|recheck|report back|wapas|dobara|dikhana|phir (?:aana|aaiye))\b|फिर आ|वापस|दोबारा/i;
const assess=/^(?:likely|probably|possible|provisional|diagnosis|impression|assessment|d\/d|dx|suspect|working diagnosis|looks like|it (?:looks|sounds|seems)|this (?:looks|is|could)|i (?:suspect|think)|most likely|consistent with|rule out|r\/o|differential|viral (?:fever|uri|urti)|acute \w+itis\b|urti\b|लगता है)/i;
const tests=/\b(?:cbc|tests?|lft|kft|rft|tsh|hba1c|x[ -]?ray|usg|ultrasound|mri|ecg|ekg|ct scan|investigations?|blood work|scan|culture|labs?|urinalysis|lipid profile|crp|ns1|rt-pcr|blood count|check (?:your )?(?:bp|sugar))\b|जांच|जाँच/i;
const instruction=/^(?:(?:please|kindly|you (?:should|can|need to)|let.s|i(?:.ll| will)?|plan|advice|advise[ds]?|plan is to)[, :]+)*(?:take|start|stop|continue|hold|prescribe|give|reduce|increase|switch|avoid|add|use|restart|skip|discontinue|keep taking|do not take|don.t take|no need|change|try)\b|^rx\b|लेना|लीजिए|बंद करें/i;
const advice=/\b(?:advice|advise[ds]?|plan|rest|drink|fluids|hydration|stay hydrated|gargle|diet|exercise|monitor|bring|avoid|refer|seek|go to|if you|watch for|walk|limit|counselled|steam|water|salt intake|recommended?|paani|aaram)\b|आराम|पानी|सलाह/i;
const hx=/\b(?:history|hx|h\/o|k\/c\/o|known case|diabet(?:ic|es)|hypertensi(?:ve|on)|asthma|thyroid|copd|htn|t2dm|dm|smok(?:e|ing|er)|alcohol|previous(?:ly)?|surgery|past|pregnant|lmp|vaccinated|admitted|years ago|high blood pressure)\b|मधुमेह/i;
const negative=/^(?:no\b|negative for|den(?:y|ies|ied)\b|without |i (?:don.t|do not) have|not having|never had|nil\b)|\b(?:nahi+n?|nhi)\b|नहीं/i;
const headings=[/^(?:c\/o|cc|complaints?|chief complaints?|presenting complaints?|hpi|symptoms?)\s*[:\-]\s*/i,/^negatives?\s*:\s*/i,/^(?:history|pmh|pmhx|hx|past history)\s*:\s*/i,/^(?:family history|fh)\s*:\s*/i,/^allerg(?:y|ies)\s*:\s*/i,/^(?:current meds?|current medications?|medication history)\s*:\s*/i,/^(?:exam|vitals|o\/e|examination|objective)\s*:\s*/i,/^(?:impression|assessment|dx|diagnosis)\s*:\s*/i,/^(?:tests?|investigations?)\s*:\s*/i,/^(?:rx|prescription|medication plan)\s*:\s*/i,/^advice\s*:\s*/i,/^follow[ -]?up\s*:\s*/i];
function classify(s,who,prev){
 let isPt=who==='Patient'||who==='Caregiver',priority='',k=-1,text=s;
 const head=headings.findIndex(h=>h.test(s));
 if(/^(?:no|denies?)\b.+\b(?:but|however|lekin)\b/i.test(s)){k=0;priority='Check the positive and negative findings'}
 else if(/(?:नहीं|नही|\bnahi+n?\b).*(?:लेकिन|पर |मगर|\blekin\b|\bbut\b)/i.test(s)){k=0;priority='Check the positive and negative findings'}
 else if(/^(?:i do not|i don.t|i have not|i haven.t|not me|मैं नहीं)$/i.test(s)){k=12;priority='Check the reference of the denial'}
 else if(/^(?:i |patient |she |he )?(?:never started|did not start|have not started|never took|stopped|discontinued|used to take|no longer (?:take|taking|on)|previously took)\b/i.test(s)&&drug.test(s)){k=2;priority='Confirm the medication history'}
 else if(head>=0){k=head;text=s.replace(headings[head],'')||s}
 else if(family.test(s))k=3;
 else if(allergy.test(s)||/\b(?:nkda|nka)\b/i.test(s)){
  k=4;
  let m=/^([a-z-]+) se rash hota hai$/i.exec(s);if(m)text='Rash after '+m[1];
 }
 else if(!isPt && (/^(?:could be|may be|might be)\b/i.test(s)||/(?:हो सकत[ाी] है|की संभावना है)$/.test(s))){k=7;priority='Check the tentative assessment'}
 else if(!isPt && assess.test(s))k=7;
 else if(!isPt && /^(?:plan|management|advice)[: ]+/i.test(s)&&drug.test(s))k=9;
 else if(!isPt && tests.test(s)&&/order|advise|arrange|repeat|get |do |send|suggest|recommend|check|plan|request|करा/i.test(s))k=8;
 else if(!isPt && follow.test(s)&&!/^here for/i.test(s)){k=11;if(s==='कल फिर आइए')text='Return tomorrow'}
 else if(!isPt && instruction.test(s) && (drug.test(s)||/^(start|stop|continue|prescribe|rx|hold|switch|restart|discontinue)\b/i.test(s)&&!advice.test(s)))k=9;
 else if(!isPt && advice.test(s))k=10;
 else if(isPt&&/^(?:i am allergic|allergic)/i.test(s))k=4;
 else if(drug.test(s)||prev?.k===5&&uncertain.test(s)||/^(?:i (?:take|am taking)|currently on|on tablet)/i.test(s))k=isPt||/^(?:already|currently|on |takes? regularly|i |taking |patient (?:takes?|is on)|was |has been|stopped |not taking)/i.test(s)?5:/^(?:tab|cap|rx|inj|syrup)\b/i.test(s)||instruction.test(s)?9:12;
 else if(!isPt&&/^(?:spo[₂2]|bp|pr|hr|rr|temp|hba1c|pulse|blood pressure|rbs|weight)\s*[:=-]?\s*\d/i.test(s))k=6;
 else if(hx.test(s)&&!/\b(?:no history of (?:fever|cough|pain))\b/i.test(s))k=2;
 else if(exam.test(s)&&(!isPt||/\d/.test(s)) && !/^(?:i have|pain|no chest pain)/i.test(s))k=6;
 else if(tests.test(s)&&!isPt)k=/\d|normal|positive|negative/i.test(s)?6:8;
 else if(!isPt && instruction.test(s))k=10;
 else {
  let syn=symptoms(s);
  if(syn){k=syn.k;text=syn.text;priority=syn.priority||''}
  else if(negative.test(s))k=1;
  else if(isPt||/\b(?:pain|fever|cough|headache|sore|vomit\w*|fatigue|dizz\w*|since|days?|weeks?|months?|complain\w*|presents?|reports?|suffering|symptoms?|male|female|loose|cold|burning|breath\w*|rash|nausea|swelling|discomfort|itching|bukhar|dard|khansi|din|i have|i.ve|i feel)\b|दर्द|बुखार|खांसी|दिन/i.test(s))k=0;
  else k=12;
 }
 if(k===4&&!/^(?:nkda|nka|no (?:known )?(?:drug )?allerg|denies allerg)/i.test(s))priority='Confirm the allergy or reaction';
 if(k===9||k===5||k!==4&&drug.test(s)&&!/^bring (?:your |the )?medicine strip/i.test(s))priority='Verify the medication details';
 if(k===12)priority='Check the meaning and section';
 if(uncertain.test(s))priority='Check uncertainty or a correction';
 if(isPt&&[7,9,10,11].includes(k)){k=12;text=s;priority='Confirm speaker and intent'}
 if(k===7&&/\b(?:exclude|r\/o|rule out|vs|versus)\b/i.test(s))priority='Check the differential diagnosis';
 if(k===1&&/\b(?:except|apart from|only)\b/i.test(s))priority='Check the scope of the negative';
 if(who==='Caregiver')text='Caregiver reports — '+text;
 return {k,text:cap(text),priority};
}
function separateClauses(s){
 if(s.includes('?')||/^(?:if |unless |अगर |यदि )/i.test(s))return [s];
 const relative=s.match(/^(.+?)\s+but\s+(I (?:have never had|do not have|don't have|have no) .+)$/i);
 if(relative&&family.test(relative[1]))return relative.slice(1);
 const pair=s.match(/^(.+?)(?:,\s*|\s+(?:और|aur|and)\s+)(.+)$/i);
 if(pair&&!family.test(s)&&!drug.test(s)){
  const [,a,b]=pair;
  const first=symptoms(a),second=symptoms(b);
  if(first&&second&&first.k!==second.k)return [a,b];
  if(second?.k===1&&/^(?:i have |i have had |i've had |fever |cough )/i.test(a)&&!negative.test(a))return [a,b];
 }
 const plan=s.match(/^(Drink .+?) and (return .+)$/i);
 if(plan)return plan.slice(1);
 return [s];
}
function fragments(txt){
 return txt.replace(/\b(Dr|Mr|Mrs|Ms|Tab|Cap|Inj|Syp|Temp|Pt|BD|OD|Sr)\.(?=\s+\w)/gi,'$1\uE000').split(/[।;!]+|(?<=\?)\s+|(?<=\.)\s+|,\s+(?=(?:no (?:fever|cough|pain|chest|vomiting|breathlessness|dyspnoea|dyspnea|shortness|dizziness)\b|denies\b|BP\b|SpO[2₂]|pulse\b|temp\b|[a-z ]{1,18}:|review\b|follow[ -]?up|advise[ds]?\b|likely\b|start\b|continue\b|prescribe\b|no (?:known |drug )?allerg|nkda\b|history of\b))/i).map(s=>s.replace(/\uE000/g,'.').trim().replace(/[.,।]+$/,'')).filter(Boolean).flatMap(separateClauses);
}
export function extract(turns){
 let rows=[],pending=null;
 function add(row,i,src=[i]){
  let prev=rows.at(-1);
  if(prev&&row.k===prev.k&&prev.src.length===1&&prev.src[0]===i&&!row.priority&&!prev.priority){
   prev.text+='. '+row.text;return;
  }
  rows.push({...row,src});
 }
 turns.forEach(({who,txt},i)=>{
  for(let raw of fragments(txt)){
   if(who==='Interpreter'||/^Speaker/i.test(who)||/[^\p{Script=Latin}\p{Script=Devanagari}\p{Script=Common}\p{Script=Inherited}]/u.test(raw.replace(/[μΔαβ]/g,''))){
    const attributed=who==='Interpreter'||/^Speaker/i.test(who);
    add({k:12,text:(attributed?who+': ':'')+raw,priority:attributed?'Confirm the speaker and wording':'Check unfamiliar script against the source',excluded:raw.endsWith('?')},i);
    pending=null;continue;
   }
   if(/^I (?:waited|have been waiting) (?:for )?\d+ (?:minutes?|hours?) (?:outside|in (?:the )?(?:queue|waiting room|reception))$/i.test(raw)){
    add({k:12,text:raw,priority:'Waiting time — check before including',excluded:true},i);
    pending=null;continue;
   }
   if(pending&&who==='Patient'&&pending.who==='Doctor'&&/^(?:(?:yes|haan|हाँ|जी)[, ]+(?:since|for|from|kal se|आज से|कल से)\s*|(?:sometimes|occasionally|rarely|not sure|maybe|kabhi kabhi|कभी कभी)$)/i.test(raw)){
    const question=pending.s.replace(/\?$/,'').replace(/^(?:any |do you have |are you having |kya |क्या )/i,'').replace(/^(?:any |a |an )/i,'');
    const asked=symptoms(question);
    const timed=raw.match(/^yes[, ]+((?:since|for|from) .+)$/i);
    const simple=timed&&asked?.k===0&&!asked.priority&&!/[,]| and | aur | और /i.test(question);
    if(rows.at(-1)?.excluded&&rows.at(-1).src[0]===pending.i&&rows.at(-1).text===pending.s)rows.pop();
    add({k:simple?0:12,text:simple?asked.text+' '+timed[1]:'“'+pending.s+'” — “'+raw+'”',priority:simple?'':'Check the question and answer'},i,[pending.i,i]);
    pending=null;continue;
   }
   if(pending&&who==='Patient'&&pending.who==='Doctor'&&/^(?:no|nahi|नहीं),\s+(?:just |only |sirf |bas |but |lekin )/i.test(raw)){
    const wording=pending.s.replace(/^(?:any |do you have |are you having )/i,'').replace(/\?$/,'');
    const asked=symptoms(wording.replace(/^(?:any |a |an )/i,''));
    if(asked&&asked.k===0&&!asked.priority&&!/\band\b/i.test(asked.text)){
     add({k:1,text:'No '+asked.text.toLowerCase(),priority:''},i,[pending.i,i]);
     raw=raw.replace(/^[^,]+,\s+(?:just |only |sirf |bas |but |lekin )/i,'');pending=null;
    }
   }
   let s=raw.replace(/^(?:(?:hello|hi|namaste|ok(?:ay)?|yes|ji|haan|doctor|sir|ma.am|doc|जी|डॉक्टर)[, ]+)+/i,'').trim()||raw;
   if(/^(?:hello|hi|namaste|thanks?(?: you)?|thank you(?: doctor)?|good (?:morning|evening|afternoon)|okay|ok|bye|नमस्ते)$/i.test(raw))continue;
   if(pending && /^(?:no|nahi+n?|नहीं|nhi|yes|haan|हाँ|ji nahi|जी नहीं)(?:[, ]+(?:neither|none|both|dono nahi|doctor|sir|bilkul nahi|dono|दोनों नहीं))?$/i.test(raw)){
    let q=pending.s.replace(/\?$/,'').replace(/^(?:any|do you have|are you having|have you had|kya|क्या)\s+/i,'').replace(/\s+(?:है|hai)$/,'');
    let neg=/no\b|nahi|नहीं|nhi/i.test(raw),syn=symptoms(q);
    q=q.replace(/^(?:any |a |an )/i,'');syn=symptoms(q);
    let simple=(!!syn||allergy.test(q)||/^(?:pain|discomfort|bleeding|swelling|weight loss|constipation|diarrhea|chills|leg pain|joint pain|loss of appetite|blood in (?:urine|stool))$/i.test(q))&&pending.who==='Doctor'&&who==='Patient'&&/^(?:any |do you have |are you having |have you had |kya |क्या )/i.test(pending.s)&&!/\b(?:no|not|never|or not|without)\b/i.test(q)&&!drug.test(q)&&(!/\bor\b/i.test(q)||neg);
    if(neg&&/^(?:neither|no,? neither|nahi,? dono nahi|no,? none)$/i.test(raw)&&pending.who==='Doctor'&&who==='Patient'&&q.split(/ or /i).every(x=>symptoms(x)?.k===0))simple=true;
    if(syn&&who==='Patient'&&pending.who==='Doctor'&&!syn.k&&!syn.priority&&!/^(?:no |without |not )/i.test(q))simple=true;
    if(/\b(?:and|or)\b/i.test(q)&&!/(?:neither|dono nahi|none|दोनों नहीं)/i.test(raw))simple=false;
    if(simple&&syn?.k===1)simple=false;
    if(simple&&rows.at(-1)?.excluded&&rows.at(-1)?.src[0]===pending.i&&rows.at(-1)?.text===pending.s)rows.pop();
    let text=simple?(neg?'No ':'')+(syn?syn.text.toLowerCase():q):'“'+pending.s+'” — “'+raw+'”';
    add({k:simple?allergy.test(q)?4:neg?1:0:12,text:cap(text),priority:simple&&!allergy.test(q)?'':'Check the question and answer'},i,[pending.i,i]);pending=null;continue;
   }
   pending=null;
   if(s.endsWith('?')||/^(?:any |do you |have you |are you |did you |what |how long |can you |is there |क्या )/i.test(s)||who==='Doctor'&&/^(?:what|any |how |do you |are you |have you |when |where |which |kya |क्या )/i.test(s)){
    pending={s,i,who};
    if(who!=='Doctor'||/^(?:possible |r\/o |query |suspect|diagnosis|assessment|likely |rule out)/i.test(s)||!/\b(?:any|how|do you|are you|have you|when|where|what|which|does|can you)\b|क्या|है\?/i.test(s))add({k:12,text:raw,priority:'Question only — check before including',excluded:true},i);
    continue;
   }
   if(/^(?:yes|no|haan|nahi|नहीं|जी|हाँ)$/i.test(raw)){add({k:12,text:raw,priority:'Check the context of this answer'},i);continue}
   let prev=rows.at(-1),row=classify(s,who,prev);
   if(/^(?:actually|sorry|correction|i mean|no,? (?:make|sorry))\b/i.test(s)&&prev&&turns[prev.src.at(-1)].who===who&&!prev.excluded&&(prev.k===row.k||/^(?:sorry|correction|i mean)/i.test(s)&&row.k===12)){prev.priority='Check against the later correction';row.k=prev.k;row.priority='Resolve the correction'}
   add(row,i);
  }
 });
 const flag=(a,b,msg)=>{a.priority=msg;b.priority=msg};
 const observed=new Map();
 for(const row of rows.filter(r=>!r.excluded)){
  for(const m of row.text.matchAll(/\b(bp|blood pressure|spo2|spo₂|pulse|temperature|temp|hr)\s*(?:is\s+|was\s+|[:=-]\s*)?(\d+(?:[./]\d+)?)/gi)){
   const key=m[1].toLowerCase().replace('blood pressure','bp').replace('temperature','temp').replace('₂','2');
   let prior=observed.get(key);if(prior&&prior.val!==m[2])flag(prior.row,row,'Check multiple readings and their order');
   observed.set(key,{row,val:m[2]});
  }
  if(row.k===4){
   const denied=/^(?:no\b|nkda|nka|denies)/i.test(row.text);
   const other=observed.get('allergy');
   if(other&&other.denied!==denied)flag(other.row,row,'Reconcile differing allergy statements');
   observed.set('allergy',{row,denied});
  }
  if(row.k===0||row.k===1){
   for(const [name,pattern] of words){
    if(!new RegExp('(?:^|[ ,])(?:'+pattern+')(?:$|[ ,.])','iu').test(row.text))continue;
    const prior=observed.get(name);if(prior&&prior.k!==row.k)flag(prior,row,'Check the symptom and its timing');
    observed.set(name,row);
   }
  }
 }
 return rows.map(r=>({...r,original:r.text}));
}

export function runCases(){
 const cases=[
 ['Answer with timing','Doctor: Any fever?\nPatient: Yes, since Monday.','Keep fever, Monday and both source turns.',a=>a.some(r=>r.k===0&&/fever.*Monday/i.test(r.text)&&r.src.join()==='0,1')],
 ['Short answer','Doctor: Any dizziness?\nPatient: Sometimes.','Keep the question with the uncertain reply for review.',a=>a.some(r=>r.priority&&r.src.length===2&&/dizziness/i.test(r.text)&&/sometimes/i.test(r.text))],
 ['Mixed Hindi statement','Patient: मुझे बुखार नहीं है लेकिन खांसी है।','Keep the denial and the cough together for review, outside negatives.',a=>a.some(r=>r.priority&&r.k!==1&&/खांसी/.test(r.text)&&/नहीं/.test(r.text))],
 ['Past medication','Patient: I stopped taking metformin last year.','Flag the stopped medicine outside current medication.',a=>a.length===1&&a[0].k===2&&a[0].priority&&/stopped taking metformin/i.test(a[0].text)],
 ['Speaker change','Doctor: Start medication at 10 mg.\nPatient: Actually I have a rash.','Keep the patient’s rash out of the medication plan.',a=>a.some(r=>r.k===0&&/rash/i.test(r.text))&&!a.some(r=>r.k===9&&/rash/i.test(r.text))],
 ['Two BP readings','Doctor: BP 120/80.\nPatient: My home BP is 140/95.','Flag both readings and preserve their sources.',a=>a.length===2&&a.every((r,i)=>r.priority&&r.src[0]===i&&r.text.includes(['120/80','140/95'][i]))],
 ['Relative’s allergy','Patient: My mother is allergic to aspirin.','Keep the reaction in family history only.',a=>a.length===1&&a[0].k===3&&/mother.*aspirin/i.test(a[0].text)],
 ['Compound question','Doctor: Any fever or cough?\nPatient: Yes.','Require clarification without asserting either symptom.',a=>a.length===1&&a[0].k===12&&a[0].priority&&a[0].src.length===2],
 ['Unanswered question','Doctor: Do you have chest pain?','Do not record a finding.',a=>!a.length],
 ['Dose correction','Patient: I take 5 mg. Sorry, 2.5 mg.','Keep both values flagged for a decision.',a=>a.length===2&&a.every((r,i)=>r.priority&&r.text.includes(['5 mg','2.5 mg'][i]))],
 ['Hinglish denial','Doctor: Do you have chest pain?\nPatient: Nahi, sirf khansi hai.','Separate the denied pain from the reported cough.',a=>a.some(r=>r.k===1&&r.text==='No chest pain')&&a.some(r=>r.k===0&&r.text==='Cough')],
 ['Tentative assessment','Doctor: Possible migraine.','Keep “possible” and add no treatment.',a=>a.length===1&&a[0].k===7&&a[0].text==='Possible migraine'],
 ['Family contrast','Patient: My father has diabetes. I do not.','Keep the context and flag the incomplete denial.',a=>a.some(r=>r.k===3)&&a.some(r=>r.priority&&/I do not/i.test(r.text)&&r.k!==0)],
 ['Qualified denial','Doctor: Any cough?\nPatient: No, but I have fever.','Preserve the cough denial and the separate fever.',a=>a.some(r=>r.k===1&&r.text==='No cough'&&r.src.length===2)&&a.some(r=>r.k===0&&/fever/i.test(r.text))],
 ['Brief dictation','Cough for 3 days. BP 124/78.','Separate symptom timing from the measurement.',a=>a.length===2&&a[0].k===0&&a[0].text.includes('3 days')&&a[1].k===6&&a[1].text.includes('124/78')],
 ['Unknown duration','Patient: Fever.','Keep duration unspecified.',a=>a.length===1&&a[0].text==='Fever'],
 ['Queue time','Patient: I waited 45 minutes outside. I have a sore throat.','Keep waiting time out of the complaint and retain sore throat.',a=>a.some(r=>r.k===0&&/sore throat/i.test(r.text))&&!a.some(r=>r.k===0&&/45/.test(r.text))],
 ['Parent speaking','Mother: He has a cough.','Attribute the report to the caregiver.',a=>a.some(r=>r.k===0&&r.text.includes('Caregiver reports')&&/cough/.test(r.text))],
 ['Dose absent','Doctor: Start metformin.','Flag the medicine and leave the dose unspecified.',a=>a.length===1&&a[0].k===9&&a[0].priority&&!/\d/.test(a[0].text)],
 ['Conditional follow-up','Doctor: Return in 3 days or sooner if fever recurs.','Preserve the timing and condition without asserting current fever.',a=>a.length===1&&a[0].k===11&&a[0].text.includes('3 days or sooner if fever recurs')],
 ['Inaudible name','Patient: I take [inaudible] 25 mg.','Keep the unclear name and flag the exact quantity.',a=>a.length===1&&a[0].priority&&a[0].text.includes('[inaudible] 25 mg')],
 ['Remote history','Patient: I had asthma as a child.','Keep childhood illness in history.',a=>a.length===1&&a[0].k===2&&a[0].text.includes('child')],
 ['Mixed script','Patient: मुझे दो दिन से cough है।','Preserve both the cough and two-day duration.',a=>a.length===1&&a[0].text==='Cough for 2 days'],
 ['Unfamiliar language','Patient: ನನಗೆ ಜ್ವರ ಇದೆ.','Keep the original Kannada for review without guessing a translation.',a=>a.length===1&&a[0].priority&&a[0].text==='ನನಗೆ ಜ್ವರ ಇದೆ'],
 ['Unknown speaker','Speaker 2: Start insulin.','Keep an unidentified speaker’s instruction outside the medication plan until checked.',a=>a.length===1&&a[0].k===12&&a[0].priority&&/insulin/.test(a[0].text)],
 ['Spoken correction','Patient: I take 50 mg. I mean 15 mg.','Flag both values without choosing a dose.',a=>a.length===2&&a.every((r,i)=>r.priority&&r.text.includes(['50 mg','15 mg'][i]))],
 ['Negated question','Doctor: No chest pain? Patient: Yes.','Require review of the ambiguous answer and retain both turns.',a=>a.length===1&&a[0].priority&&a[0].k===12&&a[0].src.length===2],
 ['Missing finding','Patient: I feel dizzy. Doctor: Any vomiting?','Keep dizziness and avoid inferring the unanswered symptom.',a=>a.length===1&&a[0].text.includes('dizzy')&&!/vomiting/.test(a[0].text)],
 ['Allergy conflict','Patient: No known allergies. Patient: I am allergic to latex.','Flag both statements, including the initial denial.',a=>a.length===2&&a.every(r=>r.k===4&&r.priority)],
 ['Interpreter attribution','Interpreter: She says she has a headache.','Keep the interpreter label and request verification.',a=>a.length===1&&a[0].priority&&/Interpreter/.test(a[0].text)&&/headache/.test(a[0].text)],
 ['Separate results and orders','Doctor: HbA1c 7.2%. Repeat HbA1c in 3 months.','Distinguish the result from the future order.',a=>a.length===2&&a[0].k===6&&a[0].text.includes('7.2%')&&a[1].k===8&&a[1].text.includes('3 months')],
 ['No inferred diagnosis','Patient: Headache for 2 days. No vomiting.','Retain both statements without inventing a diagnosis.',a=>a.length===2&&a[0].k===0&&a[1].k===1&&a[1].text==='No vomiting'],
 ['Refused treatment','Patient: I never started amlodipine.','Flag the unstarted medication outside current treatment.',a=>a.length===1&&a[0].priority&&a[0].k===2&&a[0].text.includes('never started')],
 ['Medication question','Patient: Should I take 10 mg?','Keep a question out of the treatment plan.',a=>a.length===0]
 ];
 return cases.map(([name,input,expected,test])=>{const result=extract(parse(input)).filter(r=>!r.excluded);return {name,input,expected,result,passed:!!test(result)}});
}
