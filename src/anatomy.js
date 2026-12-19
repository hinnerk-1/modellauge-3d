// Anatomie als drei Illustrationen derselben Serie (Schnitt, Außen, Schichten).
// Schilder, Markierungen und Antippen beziehen sich auf Bildkoordinaten (0–1) der jeweiligen Illustration.
export const STRUCTURES=[
 {id:'hornhaut',name:'Hornhaut',color:'#86b8bd',desc:'Die durchsichtige Hornhaut bricht das Licht am stärksten und schützt das Auge.',lesson:'lightpath'},
 {id:'iris',name:'Iris',color:'#267d75',desc:'Die farbige Iris verändert die Weite der Pupille und regelt den Lichteinfall.',lesson:'brightness'},
 {id:'pupille',name:'Pupille',color:'#303c39',desc:'Die Pupille ist eine Öffnung in der Iris, kein schwarzer Körper. Licht gelangt hindurch.',lesson:'brightness'},
 {id:'linse',name:'Linse',color:'#8cc8d8',desc:'Die transparente, elastische Linse verändert ihre Krümmung und stellt das Bild scharf.',lesson:'focus'},
 {id:'ziliarmuskel',name:'Ziliarmuskel',color:'#97513d',desc:'Der ringförmige Muskel verändert über die Zonulafasern die Form der elastischen Linse.',lesson:'focus'},
 {id:'zonulafasern',name:'Zonulafasern',color:'#a79266',desc:'Die Fasern übertragen Zug auf die Linse. Beim Nahsehen sind sie weniger gespannt.',lesson:'focus'},
 {id:'glaskoerper',name:'Glaskörper',color:'#9ac7cb',desc:'Die klare, gelartige Füllung stabilisiert den Augapfel und lässt Licht zur Netzhaut durch.',lesson:'lightpath'},
 {id:'lederhaut',name:'Lederhaut',color:'#e4ceaa',desc:'Die feste äußere Hülle schützt den Augapfel und gibt ihm Form.',lesson:'anatomy'},
 {id:'aderhaut',name:'Aderhaut',color:'#903a35',desc:'Die gefäßreiche Schicht versorgt die äußere Netzhaut und absorbiert Streulicht.',lesson:'anatomy'},
 {id:'netzhaut',name:'Netzhaut',color:'#dd9a3e',desc:'Hier wandeln Sinneszellen Licht in Signale um. Das optische Bild ist umgekehrt.',lesson:'signals'},
 {id:'gelber_fleck',name:'Gelber Fleck',color:'#c69928',desc:'Die Makula enthält die Fovea, den Ort des schärfsten Sehens mit besonders vielen Zapfen.',lesson:'signals'},
 {id:'blinder_fleck',name:'Blinder Fleck',color:'#b59364',desc:'An der Austrittsstelle des Sehnervs gibt es keine Lichtsinneszellen.',lesson:'signals'},
 {id:'sehnerv',name:'Sehnerv',color:'#b58b51',desc:'Er leitet bereits in der Netzhaut verarbeitete neuronale Signale zum Gehirn.',lesson:'signals'},
 {id:'vorderkammer',name:'Vorderkammer',color:'#9bc9cc',desc:'Das klare Kammerwasser versorgt unter anderem Hornhaut und Linse mit Nährstoffen.',lesson:'lightpath'}
];
export const STRUCT=(id)=>STRUCTURES.find(x=>x.id===id)||STRUCTURES[9];

export const VIEWS={
 specimen:{src:'assets/praeparat-schnitt.jpg',alt:'Illustration des menschlichen Auges im Längsschnitt',
  hint:'Illustration · Bestandteil antippen',
  fixed:['hornhaut','linse','netzhaut','sehnerv'],
  anchors:{hornhaut:[.14,.38],vorderkammer:[.165,.56],iris:[.305,.40],pupille:[.262,.51],linse:[.385,.50],ziliarmuskel:[.355,.22],zonulafasern:[.42,.32],glaskoerper:[.55,.56],netzhaut:[.66,.20],aderhaut:[.729,.30],lederhaut:[.50,.915],blinder_fleck:[.70,.60],sehnerv:[.86,.64]}},
 outside:{src:'assets/praeparat-aussen.jpg',alt:'Illustration desselben Auges von außen',
  hint:'Außenansicht · Bestandteil antippen',
  fixed:['hornhaut','iris','lederhaut','sehnerv'],
  info:'Die Gefäße auf der Lederhaut sind in dieser Illustration übertrieben kräftig dargestellt. Eine echte Lederhaut ist fast weiß und nur fein durchblutet.',
  anchors:{hornhaut:[.14,.45],iris:[.31,.40],pupille:[.265,.51],lederhaut:[.55,.45],sehnerv:[.88,.60]}},
 layers:{src:'assets/praeparat-schichten.jpg',alt:'Illustration des Auges mit auseinandergezogener Netzhaut, Aderhaut und Lederhaut',
  hint:'Die drei Augenhäute auseinandergezogen',
  fixed:['netzhaut','aderhaut','lederhaut','sehnerv'],
  info:'Vorn bleibt ein schmaler Rand der Lederhaut an der Hornhaut, damit Hornhaut, Iris und Linse an ihrem Platz bleiben. In Wirklichkeit ist die Lederhaut eine durchgehende Hülle.',
  anchors:{hornhaut:[.135,.50],iris:[.25,.40],pupille:[.215,.51],linse:[.30,.50],ziliarmuskel:[.285,.27],zonulafasern:[.30,.36],netzhaut:[.40,.30],gelber_fleck:[.42,.51],blinder_fleck:[.51,.53],aderhaut:[.61,.36],lederhaut:[.78,.35],sehnerv:[.90,.62]}}
};
// Bevorzugte Ansicht, wenn eine Struktur in der aktuellen nicht zu sehen ist.
export function viewFor(id,current){
 if(VIEWS[current]?.anchors[id])return current;
 return ['specimen','layers','outside'].find(v=>VIEWS[v].anchors[id]);
}

export function initAnatomy(onSelect){
 const stage=document.getElementById('anatomy-stage'),img=document.getElementById('specimen-image');
 const pins=document.getElementById('pin-layer'),leaders=document.getElementById('leaders');
 const info=document.getElementById('stage-info'),infoText=document.getElementById('stage-info-text');
 const state={view:'specimen',selected:'netzhaut'};
 const pinEls=new Map();
 for(const {id} of STRUCTURES){const b=document.createElement('button');b.type='button';b.textContent=STRUCT(id).name;b.dataset.structure=id;b.hidden=true;b.addEventListener('click',()=>onSelect(id));pins.append(b);pinEls.set(id,b)}
 // Lage des Bildes innerhalb der Bühne (object-fit: contain, Seitenverhältnis 3:2)
 function box(){const w=stage.clientWidth,h=stage.clientHeight,iw=Math.min(w,h*1.5),ih=iw/1.5;return {w,h,iw,ih,ox:(w-iw)/2,oy:(h-ih)/2}}
 function render(){
  const v=VIEWS[state.view],b=box();if(!b.w||!b.h)return;
  if(!img.src.endsWith(v.src)){img.src=v.src;img.alt=v.alt}
  info.hidden=!v.info;infoText.textContent=v.info||'';
  for(const el of pinEls.values())el.hidden=true;
  leaders.setAttribute('viewBox',`0 0 ${b.w} ${b.h}`);leaders.innerHTML='';
  const ids=[...v.fixed];if(v.anchors[state.selected]&&!ids.includes(state.selected))ids.push(state.selected);
  const items=ids.map(id=>{const [fx,fy]=v.anchors[id];return {id,el:pinEls.get(id),px:b.ox+fx*b.iw,py:b.oy+fy*b.ih,left:fx<.5}});
  // Schilder je Seite nach Höhe ordnen und Überlappungen nach unten auflösen
  for(const left of [true,false]){
   const col=items.filter(i=>i.left===left).sort((a,c)=>a.py-c.py);let next=4;
   for(const it of col){it.el.hidden=false;const hgt=it.el.offsetHeight;let top=Math.max(next,Math.min(it.py-hgt/2,b.h-hgt-4));it.top=top;next=top+hgt+6}
   const over=col.length?col.at(-1).top+col.at(-1).el.offsetHeight-(b.h-4):0;
   if(over>0)for(const it of col)it.top=Math.max(4,it.top-over);
  }
  for(const it of items){
   const el=it.el,on=it.id===state.selected,color=on?'#096e69':'#433d35';
   el.style.top=it.top+'px';el.style.left=(it.left?Math.max(2,b.w*.02):b.w-el.offsetWidth-Math.max(2,b.w*.02))+'px';
   el.classList.toggle('selected',on);
   const bx=it.left?el.offsetLeft+el.offsetWidth:el.offsetLeft,by=el.offsetTop+el.offsetHeight/2;
   leaders.insertAdjacentHTML('beforeend',`<path d="M${bx},${by} L${(bx+it.px)/2},${by} L${it.px},${it.py}" stroke="${color}" stroke-width="${on?2.4:1.6}" fill="none"/><circle cx="${it.px}" cy="${it.py}" r="4" fill="${color}" stroke="#fff9ee" stroke-width="2"/>`+(on?`<circle data-marker="${it.id}" cx="${it.px}" cy="${it.py}" r="13" fill="none" stroke="#fff9ee" stroke-width="6"/><circle cx="${it.px}" cy="${it.py}" r="13" fill="none" stroke="#096e69" stroke-width="3"/>`:''));
  }
 }
 // Die anderen Ansichten erst nach dem ersten Bild vorladen, damit der Start schnell bleibt.
 let preloaded=false;
 img.addEventListener('load',()=>{render();if(preloaded)return;preloaded=true;for(const v of Object.values(VIEWS)){const pre=new Image();pre.src=v.src}});
 img.addEventListener('click',e=>{
  const r=img.getBoundingClientRect(),iw=Math.min(r.width,r.height*1.5),ih=iw/1.5,x=(e.clientX-r.left-(r.width-iw)/2)/iw,y=(e.clientY-r.top-(r.height-ih)/2)/ih;
  const pick=Object.entries(VIEWS[state.view].anchors).sort((a,c)=>Math.hypot(x-a[1][0],y-a[1][1])-Math.hypot(x-c[1][0],y-c[1][1]))[0];
  if(pick&&Math.hypot(x-pick[1][0],y-pick[1][1])<.17)onSelect(pick[0]);
 });
 new ResizeObserver(render).observe(stage);
 return {state,select(id){state.selected=id;render()},view(v){state.view=v;render()},refresh(){render()}};
}
