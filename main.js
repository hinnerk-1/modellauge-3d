import {initAnatomy,STRUCTURES,STRUCT,VIEWS,viewFor} from './src/anatomy.js';
import {solve,EYES} from './src/optical-model.mjs';
import {drawOptics,renderRetina,distanceLabel,houseX,distanceAtX} from './src/optical-view.js';
import {lensMechanism} from './src/specimen-art.js';
import {drawIris} from './src/iris-view.js';
const $=id=>document.getElementById(id);
const lessons=[
 {id:'anatomy',title:'Das Auge entdecken',question:'Was steckt in deinem Auge?',subtitle:'Aufbau des Auges: Schnitt, Außenansicht und die drei Augenhäute.',desc:'Aufbau und Funktion'},
 {id:'lightpath',title:'Licht und Bild',question:'Wie entsteht ein Bild?',subtitle:'Licht gelangt vom Gegenstand ins Auge und wird an Hornhaut und Linse gebrochen.',desc:'Hornhaut, Linse, Netzhautbild'},
 {id:'focus',title:'Scharf sehen',question:'Wie stellt dein Auge scharf?',subtitle:'Die Linse passt ihre Wölbung dem Abstand des Gegenstands an.',desc:'Akkommodation im Alltag'},
 {id:'glasses',title:'Mit und ohne Brille',question:'Warum brauchen manche Menschen eine Brille?',subtitle:'Kurz-, Weit- und Altersweitsichtigkeit und ihre Korrektur durch Brillengläser.',desc:'Kurz-, Weit- und Altersweitsichtigkeit'},
 {id:'brightness',title:'Hell und dunkel',question:'Was verändert sich bei Dunkelheit?',subtitle:'Die Pupille reagiert schnell, die Netzhaut passt sich langsamer an.',desc:'Pupille und Adaptation'},
 {id:'signals',title:'Vom Licht zum Sehen',question:'Wie wird aus Licht ein Seheindruck?',subtitle:'Sinneszellen der Netzhaut, Signale zum Gehirn und der blinde Fleck.',desc:'Sinneszellen, Signale und Gehirn'}
];
const initial=()=>({eye:'normal',distance:5000,auto:true,accommodation:0,glass:0,pupil:4,lamp:true});
let optical=initial(),lesson='anatomy',selected='netzhaut',view='specimen',bright=true,adapt=1,pupil=2.5,paused=false,cell='cones',timer=null;
const anatomy=initAnatomy(selectStructure);
function setPress(el,yes){el.setAttribute('aria-pressed',String(yes))}
function explain(text){if($('observation-text').textContent!==text)$('observation-text').textContent=text}
for(const st of STRUCTURES){const option=document.createElement('option');option.value=st.id;option.textContent=st.name;$('structure-select').append(option)}
for(const id of ['lederhaut','aderhaut','netzhaut']){
 const st=STRUCT(id),b=document.createElement('button');b.type='button';b.className='layer-choice';b.dataset.layer=id;b.innerHTML=`<span>${st.name}<span class="layer-arc" style="--layer-color:${st.color}"></span></span>`;
 b.onclick=()=>{setView('layers');selectStructure(id)};$('layer-options').append(b);
}
function selectStructure(id){
 selected=id;const st=STRUCT(id);const v=viewFor(id,view);if(v!==view)setView(v);anatomy.select(id);document.querySelectorAll('[data-layer]').forEach(b=>setPress(b,b.dataset.layer===id));$('structure-title').textContent=st.name;$('structure-info').textContent=st.desc;$('structure-color').style.background=st.color;$('structure-select').value=id;
 const explore=$('structure-explore');explore.textContent=st.lesson==='anatomy'?'Schichten zeigen':'Untersuchen';explore.onclick=()=>st.lesson==='anatomy'?setView('layers'):go(st.lesson);
}
function setView(v){
 view=v;anatomy.view(v);document.querySelector('.museum').dataset.view=v;document.querySelectorAll('[data-view]').forEach(b=>setPress(b,b.dataset.view===v));
 $('stage-hint').textContent=VIEWS[v].hint;closeInfo();
}
function closeInfo(){$('stage-info-text').hidden=true;$('stage-info-toggle').setAttribute('aria-expanded','false')}
$('stage-info-toggle').onclick=()=>{const open=$('stage-info-text').hidden;$('stage-info-text').hidden=!open;$('stage-info-toggle').setAttribute('aria-expanded',String(open))};
$('structure-select').onchange=e=>selectStructure(e.target.value);
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
function closeLearn(){ $('lesson-nav').hidden=true;$('learn').setAttribute('aria-expanded','false')}
$('learn').onclick=()=>{const v=$('lesson-nav').hidden;$('lesson-nav').hidden=!v;$('learn').setAttribute('aria-expanded',String(v))};
$('close-learn').onclick=closeLearn;
lessons.forEach(l=>{let b=document.createElement('button');b.innerHTML=`${l.title}<span>${l.desc}</span>`;b.dataset.lesson=l.id;b.onclick=()=>go(l.id);$('lesson-list').append(b)});
function setLessonHeader(l){$('question').textContent=l.question;$('subtitle').textContent=l.subtitle;$('experiment-category').textContent=l.title;$('next-lesson').textContent=l.id==='signals'?'Zurück zum Präparat':'Weiter: '+lessons[lessons.indexOf(l)+1].title;document.querySelectorAll('[data-lesson]').forEach(b=>setPress(b,b.dataset.lesson===l.id))}
function go(id){
 const l=lessons.find(x=>x.id===id);if(!l)return;lesson=id;closeLearn();clearInterval(timer);timer=null;
 $('anatomy').hidden=id!=='anatomy';$('experiment').hidden=id==='anatomy';$('optical-experiment').hidden=!['lightpath','focus','glasses'].includes(id);$('light-experiment').hidden=id!=='brightness';$('signal-experiment').hidden=id!=='signals';
 setLessonHeader(l);
 if(id==='anatomy'){requestAnimationFrame(()=>anatomy.refresh())}
 else if(['lightpath','focus','glasses'].includes(id)){optical=initial();renderOptControls();draw()}
 else if(id==='brightness'){bright=true;pupil=2.5;adapt=1;paused=false;renderBrightness();startAdaptation()}
 else if(id==='signals'){cell='cones';renderSignals()}
 window.scrollTo({top:0,behavior:'auto'});
}
$('next-lesson').onclick=()=>go(lessons[(lessons.findIndex(x=>x.id===lesson)+1)%lessons.length].id);
$('back-anatomy').onclick=()=>go('anatomy');
$('reset').onclick=()=>{if(lesson==='anatomy'){setView('specimen');selectStructure('netzhaut')}else go(lesson)};
$('limits').onclick=()=>$('limits-dialog').showModal();$('close-limits').onclick=()=>$('limits-dialog').close();
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeLearn();closeInfo()}});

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
 const dist=$('distance');dist.oninput=e=>{optical.distance=sliderToDistance(Number(e.target.value));drawSoon()};
 bindChoices('dist-presets',v=>{optical.distance=Number(v);$('distance').value=distanceToSlider(optical.distance);});
 bindChoices('lamp',v=>{optical.lamp=v==='on'});
 bindChoices('auto',v=>{const before=solve(optical).accommodation;optical.auto=v==='auto';optical.accommodation=before;$('accom').value=before;$('manual-controls').hidden=optical.auto});
 if($('accom'))$('accom').oninput=e=>{optical.accommodation=Number(e.target.value);drawSoon()};
 if($('eye-kind')){$('eye-kind').value=optical.eye;$('eye-kind').onchange=e=>{
  optical.eye=e.target.value;optical.glass=0;optical.auto=optical.eye!=='hyperopia';optical.accommodation=0;
  optical.distance=optical.eye==='presbyopia'?300:5000;dist.value=distanceToSlider(optical.distance);$('glass-control').hidden=true;$('glass-type').querySelectorAll('button').forEach(b=>setPress(b,b.dataset.choice==='0'));draw()
 }}
 bindChoices('glass-type',v=>{optical.glass=v==='0'?0:Number($('glass-strength').value)*(v==='-'?-1:1);$('glass-control').hidden=v==='0'});
 if($('glass-strength'))$('glass-strength').oninput=e=>{optical.glass=Math.sign(optical.glass||1)*Number(e.target.value);draw()};
}
function draw(){
 if(!['lightpath','focus','glasses'].includes(lesson))return;
 const o=drawOptics($('optics-svg'),optical,lesson);renderRetina($('retina-result'),o,optical.lamp);$('distance-value').textContent=distanceLabel(optical.distance);
 $('dist-presets').querySelectorAll('button').forEach(b=>setPress(b,Number(b.dataset.choice)===optical.distance));
 $('focus-state').textContent=!optical.lamp?'Kein Licht':o.sharp?'Bild scharf':o.focusX<o.axial?'Fokus vor der Netzhaut':'Fokus hinter der Netzhaut';
 if($('accom-value'))$('accom-value').textContent=o.accommodation.toLocaleString('de-DE',{maximumFractionDigits:1})+' dpt zusätzlich';
 if($('glass-strength-value'))$('glass-strength-value').textContent=(optical.glass>0?'+':'')+optical.glass.toLocaleString('de-DE',{maximumFractionDigits:2})+' dpt';
 if($('mechanic')){const a=o.accommodation/o.max; $('mechanic').innerHTML=lensMechanism(a)+`<p style="font-size:.88rem">${a>.15?'Fasern weniger gespannt · Linse stärker gewölbt':'Fasern stärker gespannt · Linse flacher'}</p>`;}

 if(lesson==='lightpath')explain(optical.lamp?'Das Haus streut das Licht der Lampe in alle Richtungen, ein Teil gelangt ins Auge. Hornhaut und Linse brechen es so, dass sich die Strahlen von jedem Punkt des Hauses wieder in einem Punkt der Netzhaut treffen. Das Dach wird unten, die Grundfläche oben abgebildet: Das Netzhautbild steht auf dem Kopf und ist viel kleiner als das Haus.':'Ohne Licht vom Gegenstand kann das Auge ihn nicht sehen. Das Auge sendet keine Sehstrahlen aus.');
 if(lesson==='focus')explain(optical.auto?(o.accommodation>.3?'Nahsehen: Der ringförmige Ziliarmuskel ist angespannt, die Zonulafasern sind entspannt. Die elastische Linse wölbt sich stärker und bricht das Licht stärker. So entsteht auch vom nahen Haus ein scharfes Bild.':'Fernsehen: Der Ziliarmuskel ist entspannt, die Zonulafasern ziehen die Linse flach. Sie bricht das Licht schwächer, das reicht für ferne Gegenstände.'):o.sharp?'Die Linsenwölbung passt zum Abstand: Die Strahlen treffen sich auf der Netzhaut, das Bild ist scharf.':o.focusX<o.axial?'Die Linse ist für diesen Abstand zu stark gewölbt: Die Strahlen treffen sich vor der Netzhaut, auf der Netzhaut entsteht ein unscharfes Bild.':'Die Linse ist für diesen Abstand zu flach: Die Strahlen würden sich erst hinter der Netzhaut treffen, auf der Netzhaut entsteht ein unscharfes Bild.');
 if(lesson==='glasses')explain(optical.eye==='myopia'?(o.sharp?'Kurzsichtig: Der Augapfel ist zu lang. Das Minusglas (Zerstreuungslinse) streut das Licht etwas auf, dadurch treffen sich die Strahlen wieder auf der Netzhaut.':o.focusX<o.axial?'Kurzsichtig: Der Augapfel ist zu lang. Die Strahlen eines fernen Gegenstands treffen sich schon vor der Netzhaut, auf der Netzhaut entsteht ein unscharfes Bild. Ein Minusglas (Zerstreuungslinse) gleicht das aus.':'Das Minusglas ist zu stark: Die Strahlen würden sich jetzt erst hinter der Netzhaut treffen.'):optical.eye==='hyperopia'?(o.sharp?'Weitsichtig: Der Augapfel ist zu kurz. Das Plusglas (Sammellinse) bündelt das Licht zusätzlich, dadurch treffen sich die Strahlen wieder auf der Netzhaut.':o.focusX>o.axial?'Weitsichtig: Der Augapfel ist zu kurz. Bei entspannter Linse würden sich die Strahlen erst hinter der Netzhaut treffen. Ein Plusglas (Sammellinse) gleicht das aus.':'Das Plusglas ist zu stark: Die Strahlen treffen sich jetzt vor der Netzhaut.'):optical.eye==='presbyopia'?(o.sharp?'Altersweitsichtig: Die Linse kann sich kaum noch stärker wölben. Das Plusglas (Lesebrille) übernimmt beim Nahsehen die fehlende Brechkraft.':'Altersweitsichtig: Mit dem Alter wird die Linse weniger elastisch und kann sich kaum noch stärker wölben. Nahe Gegenstände werden unscharf. Ein Plusglas (Lesebrille) gleicht das aus.'):'Normalsichtig: Hornhaut und Linse bilden ferne Gegenstände scharf auf der Netzhaut ab, für nahe wölbt sich die Linse stärker.');
}
let drag=null,frame=0;
// Neu zeichnen höchstens einmal pro Bildschirmbild
function drawSoon(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;draw()})}
function svgX(e){const svg=$('optics-svg'),pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse()).x}
$('optics-svg').addEventListener('pointerdown',e=>{if(!e.target.closest('[data-object]'))return;e.preventDefault();drag={offset:svgX(e)-houseX(optical.distance)};$('optics-svg').setPointerCapture(e.pointerId)});
$('optics-svg').addEventListener('pointermove',e=>{if(!drag)return;optical.distance=Math.round(distanceAtX(svgX(e)-drag.offset));$('distance').value=distanceToSlider(optical.distance);drawSoon()});
$('optics-svg').addEventListener('pointerup',()=>drag=null);$('optics-svg').addEventListener('pointercancel',()=>drag=null);
$('optics-svg').addEventListener('keydown',e=>{if(!e.target.closest('[data-object]')||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const v=Math.max(0,Math.min(100,distanceToSlider(optical.distance)+(e.key==='ArrowLeft'?5:-5)));optical.distance=sliderToDistance(v);$('distance').value=v;draw();$('optics-svg').querySelector('[data-object]')?.focus()});

function renderBrightness(){
 $('light-experiment').innerHTML=`<div class="light-stage"><div class="scene-window" id="night-scene"><img src="assets/desk.jpg" alt="Schreibtisch mit Büchern und Lampe am Fenster" draggable="false"><div id="dark-overlay"></div><span class="scene-label">Simulierter Seheindruck</span></div><div class="iris-eye"><canvas id="photo-iris" width="500" height="500" role="img" aria-label="Anatomische Vorderansicht mit veränderlicher Pupillenöffnung"></canvas><p><strong>Pupille</strong> · <span id="pupil-size"></span></p></div></div><div class="light-controls"><button id="light-toggle" class="primary">Licht ausschalten</button><button id="time-toggle">Pause</button><button id="time-forward">20 Minuten später</button></div><div class="meter-row"><div><strong>Pupillenweite</strong><div class="meter"><span id="pupil-meter"></span></div></div><div><strong>Netzhaut&shy;empfindlichkeit</strong><div class="meter"><span id="adapt-meter"></span></div></div></div><p style="font-size:.85rem;color:var(--muted)">Zeitraffer: Sekunden stehen für Minuten retinaler Anpassung. Kein individueller Messwert.</p>`;
 $('light-toggle').onclick=()=>{bright=!bright;paused=false;$('time-toggle').textContent='Pause';updateLight()};
 $('time-toggle').onclick=()=>{paused=!paused;$('time-toggle').textContent=paused?'Fortsetzen':'Pause'};
 $('time-forward').onclick=()=>{pupil=bright?2.5:7;adapt=bright?1:0;updateLight()};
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
 $('signal-experiment').innerHTML=`<div class="signal-diagram"><div class="unit"><div class="signal-photo retina-photo"><img src="assets/praeparat-schnitt.jpg" alt="Netzhaut im anatomischen Präparat"><span class="retina-target" aria-hidden="true"></span></div><strong>Netzhaut</strong><p>Licht trifft auf Sinneszellen</p></div><span class="signal-arrow" aria-hidden="true">›</span><div class="unit"><div class="signal-photo cell-photo"><img id="cell-image" src="assets/cones.jpg" alt="Vergrößerte, modellhafte Zapfen"></div><strong id="cell-label">Zapfen</strong><p id="cell-desc">Farben und feine Details</p></div><span class="signal-arrow neural" aria-hidden="true">›</span><div class="unit"><div class="signal-photo brain-photo"><img src="assets/brain.jpg" alt="Anatomisches Gehirnpräparat"></div><strong>Sehnerv und Gehirn</strong><p>Neuronale Signale werden verarbeitet</p></div></div><div class="light-controls">${choices('cell-choice',[['cones','Zapfen'],['rods','Stäbchen']],cell)}<button id="signal-flash" class="primary">Lichtreiz auslösen</button></div><p id="signal-feedback" role="status">Die Lichtrezeptoren reagieren auf das einfallende Licht.</p><div class="blind-card"><h2>Finde deinen blinden Fleck</h2><p>Schließe dein linkes Auge. Halte das Gerät etwa eine Armlänge entfernt, fixiere mit dem rechten Auge das Kreuz und führe es langsam näher. Verändere bei Bedarf den Abstand des Punktes.</p><div class="blind-track"><span id="blind-cross">+</span><span id="blind-dot"></span></div>${field('blind-slide','Punktabstand',60,25,85,1,'variabel')}<p>Verschwindet der Punkt kurz? Falls nicht, ändere den Abstand. Kein medizinischer Sehtest.</p></div>`;
 $('cell-choice').querySelectorAll('button').forEach(b=>b.onclick=()=>{cell=b.dataset.choice;$('cell-choice').querySelectorAll('button').forEach(x=>setPress(x,x===b));showCell()});
 $('signal-flash').onclick=()=>{document.querySelector('.signal-diagram').classList.add('signal-active');$('signal-feedback').textContent=cell==='cones'?'Zapfen reagieren bei ausreichendem Licht. Über weitere Netzhautzellen verändern sich die Signale der Ganglienzellen.':'Stäbchen sind bei schwachem Licht besonders empfindlich. Die Information wird in der Netzhaut gebündelt und im Sehnerv weitergeleitet.';$('signal-feedback').style.background='#e2ede6';$('signal-feedback').style.padding='8px'};
 $('blind-slide').oninput=e=>{$('blind-dot').style.left=e.target.value+'%'};
 showCell();explain('An der Austrittsstelle des Sehnervs (Papille) gibt es keine Lichtsinneszellen, dort entsteht der blinde Fleck. Die Netzhaut verarbeitet Lichtreize zu Signalen. Das Gehirn verarbeitet diese Informationen zu Wahrnehmung – es dreht kein fertiges Foto um.');
}
function showCell(){
 document.querySelector('.signal-diagram')?.classList.remove('signal-active');const cones=cell==='cones';$('cell-image').src=cones?'assets/cones.jpg':'assets/rods.jpg';$('cell-image').alt=cones?'Vergrößerte, modellhafte Zapfen mit konisch zulaufenden Außensegmenten':'Vergrößerte, modellhafte Stäbchen mit zylindrischen Außensegmenten';
 $('cell-label').textContent=cones?'Zapfen':'Stäbchen';$('cell-desc').textContent=cones?'Farben und feine Details':'Empfindlich bei schwachem Licht';$('signal-feedback').textContent=cones?'Zapfen sind besonders in der Fovea dicht angeordnet.':'Stäbchen befinden sich vor allem außerhalb der Fovea.';
}
setView('specimen');selectStructure('netzhaut');setLessonHeader(lessons[0]);
window.__auge={solve,go,anatomy,get optical(){return optical},get lesson(){return lesson}};
