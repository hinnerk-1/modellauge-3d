import THREE from './three.js';
import {createEyeModel} from './eyeModel.js';
import {softwareRenderer} from './software-renderer.js';
export const STRUCTURES=[
 {id:'hornhaut',name:'Hornhaut',color:'#86b8bd',anchor:[-2.55,.62,-.03],desc:'Die durchsichtige Hornhaut bricht das Licht am stärksten und schützt das Auge.',lesson:'lightpath'},
 {id:'iris',name:'Iris',color:'#267d75',anchor:[-1.84,.77,-.05],desc:'Die farbige Iris verändert die Weite der Pupille und regelt den Lichteinfall.',lesson:'brightness'},
 {id:'pupille',name:'Pupille',color:'#303c39',anchor:[-1.94,0,0],desc:'Die Pupille ist eine Öffnung in der Iris, kein schwarzer Körper. Licht gelangt hindurch.',lesson:'brightness'},
 {id:'linse',name:'Linse',color:'#8cc8d8',anchor:[-1.35,.03,0],desc:'Die transparente, elastische Linse verändert ihre Krümmung und stellt das Bild scharf.',lesson:'focus'},
 {id:'ziliarmuskel',name:'Ziliarmuskel',color:'#97513d',anchor:[-1.42,1.22,-.03],desc:'Der ringförmige Muskel verändert über die Zonulafasern die Form der elastischen Linse.',lesson:'focus'},
 {id:'zonulafasern',name:'Zonulafasern',color:'#a79266',anchor:[-1.35,.98,-.02],desc:'Die Fasern übertragen Zug auf die Linse. Beim Nahsehen sind sie weniger gespannt.',lesson:'focus'},
 {id:'glaskoerper',name:'Glaskörper',color:'#9ac7cb',anchor:[.3,-.55,-.4],desc:'Die klare, gelartige Füllung stabilisiert den Augapfel und lässt Licht zur Netzhaut durch.',lesson:'lightpath'},
 {id:'lederhaut',name:'Lederhaut',color:'#e4ceaa',anchor:[.2,2.38,-.02],desc:'Die feste äußere Hülle schützt den Augapfel und gibt ihm Form.',lesson:'anatomy'},
 {id:'aderhaut',name:'Aderhaut',color:'#903a35',anchor:[1.36,1.79,-.025],desc:'Die gefäßreiche Schicht versorgt die äußere Netzhaut und absorbiert Streulicht.',lesson:'anatomy'},
 {id:'netzhaut',name:'Netzhaut',color:'#dd9a3e',anchor:[1.5,1.4,-.14],desc:'Hier wandeln Sinneszellen Licht in Signale um. Das optische Bild ist umgekehrt.',lesson:'signals'},
 {id:'gelber_fleck',name:'Gelber Fleck',color:'#c69928',anchor:[2.08,0,-.06],desc:'Die Makula enthält die Fovea, den Ort des schärfsten Sehens mit besonders vielen Zapfen.',lesson:'signals'},
 {id:'blinder_fleck',name:'Blinder Fleck',color:'#b59364',anchor:[1.97,-.63,-.24],desc:'An der Austrittsstelle des Sehnervs gibt es keine Lichtsinneszellen.',lesson:'signals'},
 {id:'sehnerv',name:'Sehnerv',color:'#b58b51',anchor:[3.02,-.98,-.10],desc:'Er leitet bereits in der Netzhaut verarbeitete neuronale Signale zum Gehirn.',lesson:'signals'},
 {id:'vorderkammer',name:'Vorderkammer',color:'#9bc9cc',anchor:[-2.2,-.25,-.1],desc:'Das klare Kammerwasser versorgt unter anderem Hornhaut und Linse mit Nährstoffen.',lesson:'lightpath'}
];
export const STRUCT=(id)=>STRUCTURES.find(x=>x.id===id)||STRUCTURES[9];
export function initAnatomy(onSelect) {
 const stage=document.getElementById('anatomy-stage');let canvas=document.getElementById('eye-canvas');const pins=document.getElementById('pin-layer'), leaders=document.getElementById('leaders');
 const specimen=document.getElementById('specimen-image');
 const anchors={hornhaut:[.171,.36],linse:[.38,.50],netzhaut:[.60,.32],sehnerv:[.858,.64],iris:[.275,.39],pupille:[.262,.51],lederhaut:[.54,.11],aderhaut:[.62,.14],ziliarmuskel:[.35,.24],zonulafasern:[.43,.33],glaskoerper:[.49,.53],vorderkammer:[.215,.46],blinder_fleck:[.71,.59],gelber_fleck:[.66,.47]};
 const state={view:'specimen',selected:'netzhaut',rotation:0,hidden:new Set(),acc:0,pupil:.49,render:null};
 let renderer,eye,scene,camera,mirror,base=new Map(),raf;
 let available=false,software=false;
 try{
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});}catch(e){software=true;const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;renderer=softwareRenderer(canvas);console.info('Softwarebasierte Darstellung aktiv');}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,100);
  scene.add(new THREE.HemisphereLight(0xfff8ec,0x92755e,1.25));
  for (const [col,int,pos] of [[0xfffaf1,2.15,[2,6,9]],[0xd0edf7,.65,[-8,2,6]],[0xffd5aa,.9,[4,-1,-6]]]){let l=new THREE.DirectionalLight(col,int);l.position.set(...pos);scene.add(l)}
  eye=createEyeModel();scene.add(eye.root);
  eye.root.traverse(o=>{if(o.isMesh&&o.userData.structureId){base.set(o,o.material);if(o.userData.structureId==='iris'){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.color.set('#66bcb0')}}}});
  // The actual mesh uses material samples from the same specimen, not a projected photograph.
  const surfaces={lederhaut:'sclera',aderhaut:'choroid',netzhaut:'retina-shell',iris:'iris',sehnerv:'nerve',ziliarmuskel:'choroid'};
  const loader=new THREE.TextureLoader();
  for(const [id,asset] of Object.entries(surfaces)){
   const tex=loader.load('assets/'+(asset==='retina-shell'?asset+'.jpg':asset+'-material.jpg'),()=>{if(available&&state.view!=='specimen')render()});
   tex.encoding=THREE.sRGBEncoding;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
   eye.root.traverse(o=>{if(!o.isMesh||o.userData.structureId!==id)return;for(const [i,m] of (Array.isArray(o.material)?o.material:[o.material]).entries()){
    if(i===0){m.map=tex;m.color.set('#ffffff')}else{m.map=null;m.color.set(({lederhaut:'#eee3cc',aderhaut:'#8b3933',netzhaut:'#db9a44',iris:'#43847a',ziliarmuskel:'#9c5447',sehnerv:'#cfaa70'})[id]||'#e3d1ba')}m.roughness=id==='iris'?.35:.55;m.needsUpdate=true;
   }});
  }
  if(!software){
   // A broad warm softbox and a narrower cool reflection give clear surfaces recognizable gloss.
   const studio=document.createElement('canvas');studio.width=512;studio.height=256;
   const c=studio.getContext('2d');const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#e7d4be');g.addColorStop(.55,'#8e8175');g.addColorStop(1,'#3f3028');c.fillStyle=g;c.fillRect(0,0,512,256);c.fillStyle='#fffbec';c.fillRect(72,40,126,60);c.fillStyle='#cbe9ef';c.fillRect(330,50,45,95);const env=new THREE.CanvasTexture(studio);env.mapping=THREE.EquirectangularReflectionMapping;env.encoding=THREE.sRGBEncoding;scene.environment=env;
  }
  eye.update(0,0,0,false,.49);
  mirror=eye.root.clone(true);mirror.scale.z=-1;mirror.visible=false;scene.add(mirror);
  available=true;
 }catch(e){console.warn('3D-Fallback:',e);stage.classList.add('fallback-active');document.getElementById('fallback').hidden=false;canvas.hidden=true}
 const pinDefs=[['hornhaut',.02,.16],['linse',.02,.53],['netzhaut',.77,.16],['sehnerv',.79,.65]];
 const pinEls=new Map();
 for(const {id} of STRUCTURES){const b=document.createElement('button');b.textContent=STRUCT(id).name;b.type='button';b.dataset.structure=id;b.addEventListener('click',()=>onSelect(id));b.hidden=true;pins.append(b);pinEls.set(id,b)}
 const layerObjects=()=>eye?.root.children.filter(o=>['lederhaut','aderhaut','netzhaut'].includes(o.name))||[];
 function configure(){
  if(!available)return;
  mirror.visible=state.view==='outside';
  for(const o of layerObjects()){
   o.visible=!state.hidden.has(o.name);
   let i=['lederhaut','aderhaut','netzhaut'].indexOf(o.name);
   o.position.z=state.view==='layers'?(i===0?-0.58:i===1?-.22:.12):0;
   o.position.x=state.view==='layers'?(i===0?.34:i===1?.15:0):0;
  }
  for(const o of mirror.children){if(['lederhaut','aderhaut','netzhaut'].includes(o.name))o.visible=!state.hidden.has(o.name); }
  eye.setVitreousVisible(state.view!=='layers');
 }
 function resize(){
  if(!stage.clientWidth||!stage.clientHeight)return;
  if(!available){render();return}
  const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
  camera.updateProjectionMatrix();render();
 }
 function render(){
  if(!stage.clientWidth||!stage.clientHeight)return;
  const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h;
  const isSpecimen=state.view==='specimen';specimen.hidden=!isSpecimen;canvas.hidden=isSpecimen;stage.classList.toggle('specimen-active',isSpecimen);
  if(isSpecimen){
   let ratio=1.5,iw=Math.min(w,h*ratio),ih=iw/ratio,ox=(w-iw)/2,oy=(h-ih)/2;
   leaders.setAttribute('viewBox',`0 0 ${w} ${h}`);leaders.innerHTML='';
   for(const el of pinEls.values())el.hidden=true;
   const sel=anchors[state.selected]||[0,0];
   for(const [id,x,y] of withSelected(pinDefs,...sel)){const el=pinEls.get(id);place(el,x,y,w);const [fx,fy]=anchors[id];mark(id,el,x,ox+fx*iw,oy+fy*ih)}
   return;
  }
  if(!available)return;
  const target=new THREE.Vector3(.33,-.1,0);
  let angle=state.view==='outside'?-1.38:state.view==='layers'?.18:-.42;
  angle+=state.rotation;
  const distance=Math.max(8.7,3.8/(Math.tan(Math.PI/10)*Math.max(aspect,.65)))* (state.view==='layers'?1.12:1);
  camera.position.set(target.x+Math.sin(angle)*distance,1.05,Math.cos(angle)*distance);camera.lookAt(target);
  renderer.render(scene,camera);
  leaders.setAttribute('viewBox',`0 0 ${w} ${h}`);leaders.innerHTML='';
  for(const el of pinEls.values())el.hidden=true;
  const outside=state.view==='outside';
  const project=id=>{
   const v=new THREE.Vector3(...STRUCT(id).anchor);
   if(outside)v.z=-Math.abs(v.z);
   if(state.view==='layers'){const o=eye.root.getObjectByName(id);if(o&&layerObjects().includes(o))v.add(o.position)}
   v.project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2];
  };
  const [sx,sy]=project(state.selected);
  const defs=withSelected(outside?[]:pinDefs,sx/w,sy/h);
  for(const [id,x,y] of defs){
   const el=pinEls.get(id);if(!el||state.hidden.has(id))continue;
   place(el,x,y,w);mark(id,el,x,...project(id));
  }
 }
 // Die vier festen Schilder, dazu immer eines für die gewählte Struktur.
 function withSelected(defs,ax,ay){
  const id=state.selected;if(!STRUCTURES.some(s=>s.id===id)||defs.some(k=>k[0]===id))return defs;
  return [...defs,[id,ax<.5?.02:.77,ay<.22?.02:ay<.62?.34:.84]];
 }
 function mark(id,el,x,px,py){
  const on=id===state.selected,color=on?'#096e69':'#433d35';
  el.classList.toggle('selected',on);
  const bx=x<.5?el.offsetLeft+el.offsetWidth:el.offsetLeft,by=el.offsetTop+el.offsetHeight/2;
  leaders.insertAdjacentHTML('beforeend',`<path d="M${bx},${by} L${(bx+px)/2},${by} L${px},${py}" stroke="${color}" stroke-width="${on?2.4:1.5}" fill="none"/><circle cx="${px}" cy="${py}" r="4" fill="${color}" stroke="#fff9ee" stroke-width="2"/>`+(on?`<circle data-marker="${id}" cx="${px}" cy="${py}" r="13" fill="none" stroke="#fff9ee" stroke-width="6"/><circle cx="${px}" cy="${py}" r="13" fill="none" stroke="#096e69" stroke-width="3"/>`:''));
 }
 function place(el,x,y,w){el.hidden=false;el.style.top=(y*el.parentElement.clientHeight)+'px';el.style.left=Math.max(0,Math.min(x*w,w-el.offsetWidth-2))+'px'}
 function update(){configure();render()}
 specimen.addEventListener('click',e=>{const box=specimen.getBoundingClientRect(),iw=Math.min(box.width,box.height*1.5),ih=iw/1.5,x=(e.clientX-box.left-(box.width-iw)/2)/iw,y=(e.clientY-box.top-(box.height-ih)/2)/ih;let pick=Object.entries(anchors).sort((a,b)=>Math.hypot(x-a[1][0],y-a[1][1])-Math.hypot(x-b[1][0],y-b[1][1]))[0];if(pick&&Math.hypot(x-pick[1][0],y-pick[1][1])<.17)onSelect(pick[0])});
 if(available){new ResizeObserver(resize).observe(stage);requestAnimationFrame(resize);
  const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2();let down;
  canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,rotation:state.rotation};});
  canvas.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.6){state.rotation=Math.max(-.55,Math.min(.55,down.rotation+dx*.004));render()}});
  canvas.addEventListener('pointercancel',()=>down=null);
  canvas.addEventListener('pointerup',e=>{if(!down)return;let moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved>10)return;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(ndc,camera);
   const objs=state.view==='outside'?mirror.children.flatMap(o=>{let q=[];o.traverse(k=>{if(k.isMesh&&k.userData.structureId)q.push(k)});return q}):eye.clickableStructures;
   const hits=raycaster.intersectObjects(objs.filter(o=>o.visible&&!state.hidden.has(o.userData.structureId)),false); const hit=hits.find(x=>!['vorderkammer','hornhaut','glaskoerper'].includes(x.object.userData.structureId))||hits[0];if(hit)onSelect(hit.object.userData.structureId);
  })
 }
 return {available,software,state,select(id){state.selected=id;render()},view(v){state.view=v;state.rotation=0;if(v!=='layers')state.hidden.clear();update()},turn(d){if(state.view==='specimen'){state.view='cut';}state.rotation=Math.max(-.55,Math.min(.55,state.rotation+d*.23));render()},layer(id,visible){visible?state.hidden.delete(id):state.hidden.add(id);update()},restore(){state.hidden.clear();update()},refresh(){resize()}};
}
