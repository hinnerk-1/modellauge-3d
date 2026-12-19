import {initAnatomy,STRUCTURES,STRUCT} from './src/anatomy.js';
import {solve,EYES} from './src/optical-model.mjs';
import {drawOptics,renderRetina,distanceLabel} from './src/optical-view.js';
import {lensMechanism} from './src/specimen-art.js';
import {drawIris} from './src/iris-view.js';
const $=id=>document.getElementById(id);
const lessons=[
 {id:'anatomy',title:'Das Auge entdecken',question:'Was steckt in deinem Auge?',subtitle:'Wähle einen Bestandteil oder lege die Augenhäute frei.',desc:'Aufbau und Funktion'},
 {id:'lightpath',title:'Licht und Bild',question:'Wie entsteht ein Bild?',subtitle:'Verfolge das Licht vom Gegenstand bis zur Netzhaut.',desc:'Hornhaut, Linse, Netzhautbild'},
 {id:'focus',title:'Scharf sehen',question:'Wie stellt dein Auge scharf?',subtitle:'Verschiebe den Gegenstand und vergleiche Nah- und Fernsicht.',desc:'Akkommodation im Alltag'},
 {id:'glasses',title:'Mit und ohne Brille',question:'Warum brauchen manche Menschen eine Brille?',subtitle:'Verändere das Auge und korrigiere seine Abbildung.',desc:'Kurz-, Weit- und Altersweitsichtigkeit'},
 {id:'brightness',title:'Hell und dunkel',question:'Was verändert sich bei Dunkelheit?',subtitle:'Vergleiche den Lichteinfall mit der langsameren Anpassung der Netzhaut.',desc:'Pupille und Adaptation'},
 {id:'signals',title:'Vom Licht zum Sehen',question:'Wie wird aus Licht ein Seheindruck?',subtitle:'Untersuche deine Netzhaut und finde deinen eigenen blinden Fleck.',desc:'Sinneszellen, Signale und Gehirn'}
];
const initial=()=>({eye:'normal',distance:5000,auto:true,accommodation:0,glass:0,pupil:4,lamp:true});
let optical=initial(),lesson='anatomy',selected='netzhaut',view='specimen',quizIndex=0,taskMode=false,bright=true,adapt=1,pupil=2.5,paused=false,cell='cones',timer=null;
const anatomy=initAnatomy(selectStructure);
function setPress(el,yes){el.setAttribute('aria-pressed',String(yes))}
// Vermuten – Ausprobieren – Erklären: Die Erklärung erscheint erst nach Vermutung und eigenem Versuch.
const PREDICT={
 lightpath:{q:'Wie kommt das Bild des Hauses auf der Netzhaut an?',a:['Aufrecht','Auf dem Kopf','Als einzelner Punkt'],task:'Verfolge den Strahl vom Dach bis zur Netzhaut. Verschiebe dann das Haus oder schalte die Lampe aus.'},
 focus:{q:'Das Haus kommt näher. Was passiert mit der Linse?',a:['Sie wird flacher','Sie wölbt sich stärker','Sie bleibt gleich'],task:'Stelle den Abstand auf „Nah“ oder ziehe das Haus zum Auge.'},
 glasses:{q:'Ein Augapfel ist zu lang. Wo treffen sich die Strahlen eines fernen Gegenstands?',a:['Vor der Netzhaut','Auf der Netzhaut','Hinter der Netzhaut'],task:'Wähle beim Augenmodell „Kurzsichtig“.'},
 brightness:{q:'Du schaltest das Licht aus. Was passt sich schneller an?',a:['Die Pupille','Die Netzhaut','Beide gleich schnell'],task:'Schalte das Licht aus und beobachte beide Balken.'},
 signals:{q:'Siehst du mit einem Auge an jeder Stelle deines Blickfelds etwas?',a:['Ja, überall','Nein, es gibt eine Lücke'],task:'Mache unten den Test zum blinden Fleck.'}
};
let guess=null,tried=false,explanation='';
function explain(text){explanation=text;paintObservation()}
function paintObservation(){
 const p=PREDICT[lesson];if(!p)return;
 const title=!guess?'Erst vermuten':!tried?'Jetzt ausprobieren':'Beobachten und vergleichen';
 const text=!guess?p.q:!tried?`Deine Vermutung: „${guess}“. ${p.task}`:`${explanation} Deine Vermutung war: „${guess}“.`;
 if($('observation-title').textContent!==title)$('observation-title').textContent=title;
 if($('observation-text').textContent!==text)$('observation-text').textContent=text;
 const state=lesson+'|'+(!guess?'ask':lesson==='signals'&&!tried?'done':'none'),box=$('predict-options');
 if(box.dataset.state===state)return;box.dataset.state=state;box.innerHTML='';
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;box.append(b)};
 if(!guess)p.a.forEach(v=>button(v,()=>{guess=v;paintObservation();draw()}));
 else if(lesson==='signals'&&!tried)button('Ich habe den Test gemacht',attempt);
}
function attempt(){if(!guess||tried)return;tried=true;paintObservation();draw()}
for(const st of STRUCTURES){const option=document.createElement('option');option.value=st.id;option.textContent=st.name;$('structure-select').append(option)}
for(const id of ['lederhaut','aderhaut','netzhaut']){
 const st=STRUCT(id);let l=document.createElement('label');l.className='layer-choice';l.innerHTML=`<span>${st.name}<span class="layer-arc" style="--layer-color:${st.color}"></span></span><input type="checkbox" checked data-layer="${id}" aria-label="${st.name} anzeigen">`;$('layer-options').append(l);
 l.querySelector('input').addEventListener('change',e=>{if(view!=='layers')setView('layers',false);anatomy.layer(id,e.target.checked);if(!e.target.checked&&selected===id){selectStructure(id==='netzhaut'?'glaskoerper':'netzhaut')}})
}
function selectStructure(id){
 selected=id;const st=STRUCT(id);if(view==='outside'&&!['hornhaut','iris','pupille','lederhaut','sehnerv'].includes(id))setView('cut');anatomy.select(id);$('structure-title').textContent=st.name;$('structure-info').textContent=st.desc;$('structure-color').style.background=st.color;$('structure-select').value=id;
 const explore=$('structure-explore');explore.textContent=st.lesson==='anatomy'?'Schichten zeigen':'Untersuchen';explore.onclick=()=>st.lesson==='anatomy'?setView('layers'):go(st.lesson);
}
function setView(v,reset=true){
 if(reset||view!==v)anatomy.view(v);view=v;document.querySelector('.museum').dataset.view=v;document.querySelectorAll('[data-view]').forEach(b=>setPress(b,b.dataset.view===v));
 if(reset){$('layer-options').querySelectorAll('input').forEach(e=>e.checked=true)}
 if(v==='specimen')$('stage-hint').textContent='Illustration · Strukturen antippen · 3D-Schnitt zum Drehen';
 else if(v==='outside')$('stage-hint').textContent='Außenansicht · nutze die Pfeile zum Drehen';
 else if(v==='layers')$('stage-hint').textContent='Schalen auseinandergezogen · vereinfacht';
 else $('stage-hint').textContent='Antippen zum Erkunden · Pfeile zum Drehen';
}
$('structure-select').onchange=e=>selectStructure(e.target.value);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('turn-left').onclick=()=>anatomy.turn(-1);$('turn-right').onclick=()=>anatomy.turn(1);
$('restore-layers').onclick=()=>{anatomy.restore();document.querySelectorAll('[data-layer]').forEach(e=>e.checked=true)};
function closeLearn(){ $('lesson-nav').hidden=true;$('learn').setAttribute('aria-expanded','false')}
$('learn').onclick=()=>{const v=$('lesson-nav').hidden;$('lesson-nav').hidden=!v;$('learn').setAttribute('aria-expanded',String(v))};
$('close-learn').onclick=closeLearn;
lessons.forEach(l=>{let b=document.createElement('button');b.innerHTML=`${l.title}<span>${l.desc}</span>`;b.dataset.lesson=l.id;b.onclick=()=>go(l.id);$('lesson-list').append(b)});
function setLessonHeader(l){$('question').textContent=l.question;$('subtitle').textContent=l.subtitle;$('experiment-category').textContent=l.title;$('next-lesson').textContent=l.id==='signals'?'Zurück zum Präparat':'Weiter: '+lessons[lessons.indexOf(l)+1].title;document.querySelectorAll('[data-lesson]').forEach(b=>setPress(b,b.dataset.lesson===l.id))}
function go(id){
 const l=lessons.find(x=>x.id===id);if(!l)return;lesson=id;guess=null;tried=false;explanation='';$('predict-options').dataset.state='';closeLearn();closeQuiz();quizIndex=0;taskMode=false;clearInterval(timer);timer=null;
 $('anatomy').hidden=id!=='anatomy';$('experiment').hidden=id==='anatomy';$('optical-experiment').hidden=!['lightpath','focus','glasses'].includes(id);$('light-experiment').hidden=id!=='brightness';$('signal-experiment').hidden=id!=='signals';
 setLessonHeader(l);
 if(id==='anatomy'){requestAnimationFrame(()=>anatomy.refresh())}
 else if(['lightpath','focus','glasses'].includes(id)){optical=initial();renderOptControls();draw()}
 else if(id==='brightness'){bright=true;pupil=2.5;adapt=1;paused=false;renderBrightness();startAdaptation()}
 else if(id==='signals'){cell='cones';renderSignals()}
 paintObservation();window.scrollTo({top:0,behavior:'auto'});
}
$('next-lesson').onclick=()=>go(lessons[(lessons.findIndex(x=>x.id===lesson)+1)%lessons.length].id);
$('back-anatomy').onclick=()=>go('anatomy');
$('reset').onclick=()=>{if(lesson==='anatomy'){setView('specimen');selectStructure('netzhaut');anatomy.restore();closeQuiz()}else go(lesson)};
$('limits').onclick=()=>$('limits-dialog').showModal();$('close-limits').onclick=()=>$('limits-dialog').close();
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeLearn();closeQuiz()}});

const distanceToSlider=d=>Math.round(Math.log(d/200)/Math.log(5000/200)*100);
const sliderToDistance=v=>Math.round(200*Math.pow(25,v/100));
function field(id,label,value,min,max,step,display){return `<div class="field"><label for="${id}">${label} · <output id="${id}-value">${display}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`}
function choices(id,items,active){return `<div id="${id}" class="choices" role="group">${items.map(([v,t])=>`<button data-choice="${v}" aria-pressed="${v===active}">${t}</button>`).join('')}</div>`}
function bindChoices(id,fn){$(id)?.querySelectorAll('button').forEach(b=>b.onclick=()=>{fn(b.dataset.choice);$(id)?.querySelectorAll('button').forEach(k=>setPress(k,k===b));draw()})}
function renderOptControls(){
 let out=field('distance','Abstand',distanceToSlider(optical.distance),0,100,1,distanceLabel(optical.distance));
 out+=choices('dist-presets',[['300','Nah'],['5000','Fern']],String(optical.distance));
 if(lesson==='lightpath')out+=`<div class="field"><span class="field-title">Beleuchtung</span>${choices('lamp',[['on','Lampe an'],['off','Lampe aus']],optical.lamp?'on':'off')}</div>`;
 if(lesson==='focus')out+=`<div class="field"><span class="field-title">Scharfstellung</span>${choices('auto',[['auto','Automatisch'],['manual','Manuell']],optical.auto?'auto':'manual')}</div><div id="manual-controls"${optical.auto?' hidden':''}>${field('accom','Linsenwölbung',optical.accommodation,0,10,.1,optical.accommodation.toFixed(1)+' dpt')}</div><div id="mechanic" class="field"></div>`;
 if(lesson==='glasses')out+=`<div class="field"><label for="eye-kind">Augenmodell</label><select id="eye-kind"><option value="normal">Normalsichtig</option><option value="myopia">Kurzsichtig</option><option value="hyperopia">Weitsichtig</option><option value="presbyopia">Altersweitsichtig</option></select></div><div class="field"><span class="field-title">Brillenglas vor das Auge setzen</span>${choices('glass-type',[['-','Minus'],['0','Ohne'],['+','Plus']],'0')}</div><div id="glass-control" hidden>${field('glass-strength','Brillenstärke',3,.5,6,.25,'3,0 dpt')}</div>`;
 $('optical-controls').innerHTML=out;
 const dist=$('distance');dist.oninput=e=>{optical.distance=sliderToDistance(Number(e.target.value));if(lesson!=='glasses')attempt();draw()};
 bindChoices('dist-presets',v=>{optical.distance=Number(v);$('distance').value=distanceToSlider(optical.distance);if(lesson!=='glasses')attempt()});
 bindChoices('lamp',v=>{optical.lamp=v==='on';attempt()});
 bindChoices('auto',v=>{const before=solve(optical).accommodation;optical.auto=v==='auto';optical.accommodation=before;$('accom').value=before;$('manual-controls').hidden=optical.auto;attempt()});
 if($('accom'))$('accom').oninput=e=>{optical.accommodation=Number(e.target.value);attempt();draw()};
 if($('eye-kind')){$('eye-kind').value=optical.eye;$('eye-kind').onchange=e=>{
  optical.eye=e.target.value;optical.glass=0;optical.auto=optical.eye!=='hyperopia';optical.accommodation=0;
  optical.distance=optical.eye==='presbyopia'?300:5000;dist.value=distanceToSlider(optical.distance);$('glass-control').hidden=true;$('glass-type').querySelectorAll('button').forEach(b=>setPress(b,b.dataset.choice==='0'));if(optical.eye==='myopia')attempt();draw()
 }}
 bindChoices('glass-type',v=>{optical.glass=v==='0'?0:Number($('glass-strength').value)*(v==='-'?-1:1);$('glass-control').hidden=v==='0'});
 if($('glass-strength'))$('glass-strength').oninput=e=>{optical.glass=Math.sign(optical.glass||1)*Number(e.target.value);draw()};
}
function draw(){
 if(!['lightpath','focus','glasses'].includes(lesson))return;
 const secret=lesson==='lightpath'&&!guess;const o=drawOptics($('optics-svg'),optical,lesson,secret);renderRetina($('retina-result'),o,optical.lamp);$('retina-result').hidden=secret;$('distance-value').textContent=distanceLabel(optical.distance);
 $('dist-presets').querySelectorAll('button').forEach(b=>setPress(b,Number(b.dataset.choice)===optical.distance));
 $('focus-state').textContent=secret?'':!optical.lamp?'Kein Licht':o.sharp?'Bild scharf':o.focusX<o.axial?'Fokus vor der Netzhaut':'Fokus hinter der Netzhaut';
 if($('accom-value'))$('accom-value').textContent=o.accommodation.toLocaleString('de-DE',{maximumFractionDigits:1})+' dpt zusätzlich';
 if($('glass-strength-value'))$('glass-strength-value').textContent=(optical.glass>0?'+':'')+optical.glass.toLocaleString('de-DE',{maximumFractionDigits:2})+' dpt';
 if($('mechanic'))$('mechanic').hidden=!tried;
 if($('mechanic')){const a=o.accommodation/o.max; $('mechanic').innerHTML=lensMechanism(a)+`<p style="font-size:.88rem">${a>.15?'Fasern weniger gespannt · Linse stärker gewölbt':'Fasern stärker gespannt · Linse flacher'}</p>`;}

 if(lesson==='lightpath')explain(optical.lamp?'Das Dach wird unten und die Grundfläche oben abgebildet. Das Netzhautbild steht auf dem Kopf und ist viel kleiner als das Haus.':'Ohne Licht vom Gegenstand kann das Auge ihn nicht sehen. Das Auge sendet keine Sehstrahlen aus.');
 if(lesson==='focus')explain(optical.auto?'Verschiebe das Haus: Beim Nahsehen muss die Linse stärker brechen. Sperre die automatische Einstellung und beobachte, wie das Netzhautbild unscharf wird.':o.sharp?'Die Strahlen treffen sich nahezu auf der Netzhaut. Verändere den Abstand, ohne die Linse nachzustellen.':'Verändere die Linsenwölbung, bis beide Strahlenbündel ihre Bildpunkte auf der Netzhaut bilden.');
 if(lesson==='glasses')explain(optical.eye==='myopia'?(o.sharp?'Der Augapfel ist hier zu lang. Mit diesem Glas treffen sich die Strahlen wieder auf der Netzhaut.':o.focusX<o.axial?'Der Augapfel ist hier zu lang: Die Strahlen treffen sich vor der Netzhaut. Probiere ein Minusglas.':'Dieses Glas ist zu stark: Die Treffpunkte liegen jetzt hinter der Netzhaut.'):optical.eye==='hyperopia'?(o.sharp?'Der Augapfel ist hier zu kurz. Mit diesem Glas treffen sich die Strahlen wieder auf der Netzhaut.':o.focusX>o.axial?'Der Augapfel ist hier zu kurz: Die Strahlen würden sich erst hinter der Netzhaut treffen (Linse hier entspannt). Probiere ein Plusglas.':'Dieses Glas ist zu stark: Die Treffpunkte liegen jetzt vor der Netzhaut.'):optical.eye==='presbyopia'?'Die Linse kann sich nur begrenzt stärker wölben. Ein Plusglas hilft beim Nahsehen.':'Wähle einen Sehfehler und prüfe, ob ein geeignetes Brillenglas die Abbildung verbessert.');
}
let drag=null;
$('optics-svg').addEventListener('pointerdown',e=>{if(!e.target.closest('[data-object]'))return;drag={x:e.clientX,dist:distanceToSlider(optical.distance)};$('optics-svg').setPointerCapture(e.pointerId)});
$('optics-svg').addEventListener('pointermove',e=>{if(!drag)return;const delta=(e.clientX-drag.x)/Math.max(120,$('optics-svg').clientWidth*.35)*100;const v=Math.max(0,Math.min(100,drag.dist-delta));optical.distance=sliderToDistance(v);$('distance').value=v;draw()});
$('optics-svg').addEventListener('pointerup',()=>drag=null);$('optics-svg').addEventListener('pointercancel',()=>drag=null);
$('optics-svg').addEventListener('keydown',e=>{if(!e.target.closest('[data-object]')||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const v=Math.max(0,Math.min(100,distanceToSlider(optical.distance)+(e.key==='ArrowLeft'?5:-5)));optical.distance=sliderToDistance(v);$('distance').value=v;draw();$('optics-svg').querySelector('[data-object]')?.focus()});

function renderBrightness(){
 $('light-experiment').innerHTML=`<div class="light-stage"><div class="scene-window" id="night-scene"><img src="assets/desk.jpg" alt="Schreibtisch mit Büchern und Lampe am Fenster" draggable="false"><div id="dark-overlay"></div><span class="scene-label">Simulierter Seheindruck</span></div><div class="iris-eye"><canvas id="photo-iris" width="500" height="500" role="img" aria-label="Anatomische Vorderansicht mit veränderlicher Pupillenöffnung"></canvas><p><strong>Pupille</strong> · <span id="pupil-size"></span></p></div></div><div class="light-controls"><button id="light-toggle" class="primary">Licht ausschalten</button><button id="time-toggle">Pause</button><button id="time-forward">20 Minuten später</button></div><div class="meter-row"><div><strong>Pupillenweite</strong><div class="meter"><span id="pupil-meter"></span></div></div><div><strong>Netzhaut&shy;empfindlichkeit</strong><div class="meter"><span id="adapt-meter"></span></div></div></div><p style="font-size:.85rem;color:var(--muted)">Zeitraffer: Sekunden stehen für Minuten retinaler Anpassung. Kein individueller Messwert.</p>`;
 $('light-toggle').onclick=()=>{attempt();bright=!bright;paused=false;$('time-toggle').textContent='Pause';updateLight()};
 $('time-toggle').onclick=()=>{paused=!paused;$('time-toggle').textContent=paused?'Fortsetzen':'Pause'};
 $('time-forward').onclick=()=>{if(!bright)attempt();pupil=bright?2.5:7;adapt=bright?1:0;updateLight()};
 updateLight();
}
function updateLight(){
 if(lesson!=='brightness')return;
 drawIris($('photo-iris'),pupil);$('pupil-size').textContent=pupil.toFixed(1).replace('.',',')+' mm (Modell)';
 $('pupil-meter').style.width=pupil/8*100+'%';$('adapt-meter').style.width=(1-adapt*.82)*100+'%';$('dark-overlay').style.opacity=bright?'0':String(.68+.26*adapt);
 $('night-scene').querySelector('img').style.filter=bright?'none':`saturate(${.06+.29*adapt})`;$('light-toggle').textContent=bright?'Licht ausschalten':'Licht einschalten';
 explain(bright?'Die Iris verengt die Pupille. Bei ausreichend Licht liefern Zapfen detailreiches Farbsehen.':'Die Pupille weitet sich schnell. Die Netzhaut wird erst nach und nach lichtempfindlicher; Stäbchen werden wichtiger, Farben und Details bleiben eingeschränkt.');
}
function startAdaptation(){timer=setInterval(()=>{if(paused||lesson!=='brightness')return;let pTar=bright?2.5:7,aTar=bright?1:0;pupil+=(pTar-pupil)*.23;adapt+=(aTar-adapt)*(bright?.04:.012);updateLight()},100)}
function renderSignals(){
 $('signal-experiment').innerHTML=`<div class="signal-diagram"><div class="unit"><div class="signal-photo retina-photo"><img src="assets/praeparat.jpg" alt="Netzhaut im anatomischen Präparat"><span class="retina-target" aria-hidden="true"></span></div><strong>Netzhaut</strong><p>Licht trifft auf Sinneszellen</p></div><span class="signal-arrow" aria-hidden="true">›</span><div class="unit"><div class="signal-photo cell-photo"><img id="cell-image" src="assets/cones.jpg" alt="Vergrößerte, modellhafte Zapfen"></div><strong id="cell-label">Zapfen</strong><p id="cell-desc">Farben und feine Details</p></div><span class="signal-arrow neural" aria-hidden="true">›</span><div class="unit"><div class="signal-photo brain-photo"><img src="assets/brain.jpg" alt="Anatomisches Gehirnpräparat"></div><strong>Sehnerv und Gehirn</strong><p>Neuronale Signale werden verarbeitet</p></div></div><div class="light-controls">${choices('cell-choice',[['cones','Zapfen'],['rods','Stäbchen']],cell)}<button id="signal-flash" class="primary">Lichtreiz auslösen</button></div><p id="signal-feedback" role="status">Die Lichtrezeptoren reagieren auf das einfallende Licht.</p><div class="blind-card"><h2>Finde deinen blinden Fleck</h2><p>Schließe dein linkes Auge. Halte das Gerät etwa eine Armlänge entfernt, fixiere mit dem rechten Auge das Kreuz und führe es langsam näher. Verändere bei Bedarf den Abstand des Punktes.</p><div class="blind-track"><span id="blind-cross">+</span><span id="blind-dot"></span></div>${field('blind-slide','Punktabstand',60,25,85,1,'variabel')}<p>Verschwindet der Punkt kurz? Falls nicht, ändere den Abstand. Kein medizinischer Sehtest.</p></div>`;
 $('cell-choice').querySelectorAll('button').forEach(b=>b.onclick=()=>{cell=b.dataset.choice;$('cell-choice').querySelectorAll('button').forEach(x=>setPress(x,x===b));showCell()});
 $('signal-flash').onclick=()=>{document.querySelector('.signal-diagram').classList.add('signal-active');$('signal-feedback').textContent=cell==='cones'?'Zapfen reagieren bei ausreichendem Licht. Über weitere Netzhautzellen verändern sich die Signale der Ganglienzellen.':'Stäbchen sind bei schwachem Licht besonders empfindlich. Die Information wird in der Netzhaut gebündelt und im Sehnerv weitergeleitet.';$('signal-feedback').style.background='#e2ede6';$('signal-feedback').style.padding='8px'};
 $('blind-slide').oninput=e=>{$('blind-dot').style.left=e.target.value+'%'};
 showCell();explain('An der Austrittsstelle des Sehnervs (Papille) gibt es keine Lichtsinneszellen, dort entsteht der blinde Fleck. Die Netzhaut verarbeitet Lichtreize zu Signalen. Das Gehirn verarbeitet diese Informationen zu Wahrnehmung – es dreht kein fertiges Foto um.');
}
function showCell(){
 document.querySelector('.signal-diagram')?.classList.remove('signal-active');const cones=cell==='cones';$('cell-image').src=cones?'assets/cones.jpg':'assets/rods.jpg';$('cell-image').alt=cones?'Vergrößerte, modellhafte Zapfen mit konisch zulaufenden Außensegmenten':'Vergrößerte, modellhafte Stäbchen mit zylindrischen Außensegmenten';
 $('cell-label').textContent=cones?'Zapfen':'Stäbchen';$('cell-desc').textContent=cones?'Farben und feine Details':'Empfindlich bei schwachem Licht';$('signal-feedback').textContent=cones?'Zapfen sind besonders in der Fovea dicht angeordnet.':'Stäbchen befinden sich vor allem außerhalb der Fovea.';
}
const QUIZ={
 anatomy:[['Die Pupille ist ein schwarzer Bestandteil des Auges.',false,'Die Pupille ist die Öffnung in der Iris. Wähle im Präparat die Iris.','iris'],['Welche Struktur wandelt Licht in neuronale Signale um?',['Linse','Netzhaut','Lederhaut'],1,'Die Netzhaut enthält Stäbchen und Zapfen.','netzhaut']],
 lightpath:[['Das Auge sendet Sehstrahlen aus.',false,'Licht muss vom Gegenstand ins Auge gelangen. Schalte die Lampe aus und beobachte den fehlenden Lichtweg.'],['Die Linse bricht das Licht allein.',false,'Die Hornhaut übernimmt einen großen Anteil der Brechung. Im Schnitt sind beide Brechebenen sichtbar.'],['Das Netzhautbild steht auf dem Kopf.',true,'Der oberste Objektpunkt wird unten abgebildet; der unterste oben.']],
 focus:[['Beim Nahsehen wird die Linse flacher.',false,'Beim Nahsehen wird die Linse stärker gewölbt. Stelle den Abstand auf Nah.'],['Der Ziliarmuskel zieht die Linse direkt zusammen.',false,'Beim Kontrahieren des Ringmuskels sinkt die Zugspannung der Fasern; die elastische Linse wölbt sich.']],
 glasses:[['Kurzsichtigkeit entsteht immer nur durch eine zu starke Linse.',false,'Ein zu langer Augapfel kann den Fokus ebenfalls vor die Netzhaut verschieben.'],['Welches Glas hilft bei Kurzsichtigkeit?',['Sammellinse (Plus)','Zerstreuungslinse (Minus)'],1,'Ein Minusglas verringert die Vergenz und verschiebt den Fokus nach hinten.']],
 brightness:[['Die Pupillenreaktion und die Dunkeladaptation sind dasselbe.',false,'Die Iris ändert die Öffnung schnell. Sinneszellen und Netzhautverarbeitung passen ihre Empfindlichkeit langsamer an.'],['Die Pupille stellt das Bild durch Änderung der Brechkraft scharf.',false,'Die Pupille wirkt als Blende. Die Linse verändert die Brechkraft.']],
 signals:[['Das Gehirn dreht ein fertiges Bild einfach wieder um.',false,'Das Gehirn verarbeitet neuronale Signale; kein fertiges Foto wird übertragen.'],['Der blinde Fleck enthält keine Lichtsinneszellen.',true,'Die Papille ist die Austrittsstelle des Sehnervs. Prüfe den blinden Fleck in der Übung.']]
};
function openQuiz(){const panel=$('quiz-panel');panel.hidden=false;showQuiz();panel.scrollIntoView({block:'nearest',behavior:'auto'})}
function closeQuiz(){$('quiz-panel').hidden=true}
function showQuiz(){
 const item=QUIZ[lesson][quizIndex%QUIZ[lesson].length],multi=Array.isArray(item[1]);$('quiz-title').textContent=multi?'Ordne zu':'Stimmt das?';$('quiz-statement').textContent=item[0];$('quiz-feedback').textContent='';$('quiz-next').hidden=true;$('quiz-answers').innerHTML='';
 const opts=multi?item[1]:['Stimmt','Stimmt nicht'],answer=multi?item[2]:item[1]?0:1,feedback=multi?item[3]:item[2],target=multi?item[4]:item[3];
 opts.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>{const ok=i===answer;$('quiz-feedback').textContent=(ok?'Richtig. ':'Noch nicht. ')+feedback;setPress(b,true);$('quiz-answers').querySelectorAll('button').forEach(k=>{if(k!==b)setPress(k,false)});$('quiz-next').hidden=false;if(target)selectStructure(target);if(lesson==='lightpath'&&quizIndex===0){optical.lamp=false;draw()}if(lesson==='focus'&&quizIndex===0){optical.distance=300;optical.auto=true;renderOptControls();draw()}if(lesson==='glasses'&&quizIndex===0){optical.eye='myopia';optical.glass=0;optical.auto=false;optical.accommodation=0;optical.distance=5000;renderOptControls();draw()}};$('quiz-answers').append(b)})
}
$('anatomy-quiz').onclick=openQuiz;$('experiment-quiz').onclick=openQuiz;$('close-quiz').onclick=closeQuiz;$('quiz-next').onclick=()=>{quizIndex=(quizIndex+1)%QUIZ[lesson].length;showQuiz()};
setView('specimen');selectStructure('netzhaut');setLessonHeader(lessons[0]);
window.__auge={solve,go,anatomy,get optical(){return optical},get lesson(){return lesson}};
