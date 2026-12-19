import {solve,OBJECT_HEIGHT} from './optical-model.mjs';
import {opticalSpecimen} from './specimen-art.js';
const fmt=(n,d=1)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
export function distanceLabel(d){return d>=1000?fmt(d/1000,d%1000?1:0)+' m':fmt(d/10,0)+' cm'}
// A recognisable asymmetric model house. Roof tip and base are the two traced object points.
const HOUSE_HEIGHT=185.6;
function houseGlyph(){
 return `<g stroke-linejoin="round" stroke-linecap="round">
 <path d="M-39 -25H39V92.8H-39Z" fill="#e1c4a0" stroke="#7f634c" stroke-width="2.4"/>
 <path d="M-39 -25H39V-14H-39Z" fill="#bba17e" opacity=".65"/>
 <path d="M21 -56V-80H34V-42Z" fill="#975040" stroke="#663d32" stroke-width="2.2"/>
 <path d="M-52 -25L0 -92.8L52 -25Z" fill="#b55b24" stroke="#854018" stroke-width="2.5"/>
 <path d="M0 -92.8L-11 -25H-52Z" fill="#d48242"/>
 <path d="M-52 -25H52" stroke="#854018" stroke-width="3"/>
 <rect x="-28" y="-2" width="23" height="27" rx="1.5" fill="#f3f5df" stroke="#775c42" stroke-width="2"/>
 <path d="M-16.5 -2V25M-28 11.5H-5" stroke="#997d5c" stroke-width="2"/>
 <rect x="4" y="31" width="25" height="61.8" rx="2" fill="#16796e" stroke="#105950" stroke-width="2.5"/>
 <circle cx="23" cy="61" r="2" fill="#f5d28d"/>
 <path d="M-44 92.8H44" stroke="#06776e" stroke-width="4"/>
 </g>`
}
function imageHeight(o){return Math.abs(o.spots[0].center-o.spots[1].center)}
// The same glyph and scale are used on both sides; the separate inverted image is intentionally enlarged.
function invertedHouse(o,light,prefix,x,y,scale){
 const h=imageHeight(o),height=scale*HOUSE_HEIGHT,blur=Math.min(height*.09,o.blur/Math.max(h,1e-8)*height*.5);
 const angle=o.spots[0].center<o.spots[1].center?180:0;
 if(light===false)return '';
 return `<g transform="translate(${x} ${y})"><defs><filter id="${prefix}Blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="${blur.toFixed(3)}"/></filter></defs>
 <g filter="url(#${prefix}Blur)"><g transform="rotate(${angle}) scale(${scale})">${houseGlyph()}</g></g></g>`
}
// Texturen werden als Daten eingebettet, weil ein Bild aus SVG keine weiteren Dateien nachladen darf.
const TEXTURES=['sclera-material','choroid-material','retina-material','nerve-material'];
let texData=null,texLoading=null,bgUrl=null;
function loadTextures(){
 return texLoading||(texLoading=Promise.all(TEXTURES.map(n=>fetch('assets/'+n+'.jpg').then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok([n,f.result]);f.readAsDataURL(b)})))).then(list=>{texData=Object.fromEntries(list);document.dispatchEvent(new Event('optics-ready'))}));
}
function paintBackground(img,markup){
 if(!texData){loadTextures();return false}
 const doc='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 760 390" width="1520" height="780">'+markup.replace(/assets\/([\w-]+)\.jpg/g,(m,n)=>texData[n]||m)+'</svg>';
 const url=URL.createObjectURL(new Blob([doc],{type:'image/svg+xml'})),next=new Image();
 next.onload=()=>{img.src=url;if(bgUrl)URL.revokeObjectURL(bgUrl);bgUrl=url};next.src=url;return true;
}
// Lage des Hauses in der Grafik: 20 cm ganz rechts, 5 m ganz links (logarithmisch).
export const HOUSE_X=[40,140];
export const houseX=d=>HOUSE_X[0]+(HOUSE_X[1]-HOUSE_X[0])*(1-Math.log(d/200)/Math.log(25));
export const distanceAtX=x=>200*Math.pow(25,1-Math.max(0,Math.min(1,(x-HOUSE_X[0])/(HOUSE_X[1]-HOUSE_X[0]))));
export function drawOptics(svg,s,lesson){
 svg.setAttribute('viewBox','0 0 760 390');
 const o=solve(s),cy=197,k=11.6,cornea=250,glassX=cornea-75;
 const scale=OBJECT_HEIGHT*k/HOUSE_HEIGHT,houseH=HOUSE_HEIGHT*scale/2,houseW=52*scale;
 const objX=houseX(s.distance);
 // Only introduce a drawing-scale change at the optional glasses plane, where refraction occurs.
 const toX=x=>x<0?(s.glass?(x< -14?objX+(x+s.distance)/(s.distance-14)*(glassX-objX):cornea+x*75/14):objX+(x+s.distance)/s.distance*(cornea-objX)):cornea+x*k;
 const toY=y=>cy-y*k;
 const rX=toX(o.axial),L=toX(4),pX=toX(3),pHalf=o.pupil/2*k,thick=8+o.accommodation*1.35;
 // Das gemalte Auge ist aufwendig (Filter, Texturen): nur neu zeichnen, wenn sich Linse oder Augenlänge ändern.
 const key=[rX,Math.round(thick*2)/2,pHalf].join('|');
 // Eigene, darunterliegende Grafik: Sie bleibt beim Ziehen unverändert und wird nicht bei jedem Bild neu gemalt.
 // Das gemalte Auge wird einmal zu einem fertigen Bild umgewandelt; beim Ziehen wird nur noch das Bild eingeblendet.
 const bg=document.getElementById('optics-bg');
 if(!svg.querySelector('#optic-dyn')){svg.innerHTML='<g id="optic-dyn"></g>';bg.dataset.spec=''}
 if(bg.dataset.spec!==key&&paintBackground(bg,opticalSpecimen({cornea,rX,L,pX,pHalf,cy,thick:Math.round(thick*2)/2})))bg.dataset.spec=key;
 const all=[];
 all.push(`<defs><linearGradient id="lGlass"><stop stop-color="#679da9"/><stop offset=".25" stop-color="#e4f2ee"/><stop offset=".69" stop-color="#a6cdd5"/><stop offset="1" stop-color="#507c89"/></linearGradient>
 <marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#82643f"/></marker>
 <marker id="image-pointer" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#533e2a"/></marker></defs>
 <line x1="30" y1="${cy}" x2="${rX}" y2="${cy}" stroke="#928470" stroke-width="1" stroke-dasharray="6 6" opacity=".65"/>
 <g class="anatomy-optic-labels">
 <text x="${cornea-17}" y="106" text-anchor="end" fill="#3c635f" font-size="17">Hornhaut</text><line x1="${cornea-12}" y1="109" x2="${cornea+2}" y2="138" stroke="#3c635f" stroke-width="1.2"/>
 <text x="${L+24}" y="29" fill="#3c635f" font-size="17">Linse</text><line x1="${L+15}" y1="32" x2="${L}" y2="122" stroke="#3c635f" stroke-width="1.2"/>
 <text x="${rX-5}" y="29" fill="#8a5d19" text-anchor="end" font-size="17">Netzhaut</text><line x1="${rX-5}" y1="32" x2="${rX}" y2="153" stroke="#8a5d19" stroke-width="1.2"/>
 </g>
 <text x="${objX}" y="${cy-houseH-18}" text-anchor="middle" font-weight="700" fill="#635846" font-size="17">Modellhaus</text>
 <g transform="translate(${objX},${cy})" data-object="true" tabindex="0" role="button" aria-label="Modellhaus verschieben" style="cursor:ew-resize"><rect x="-50" y="-75" width="100" height="172" fill="transparent"/><g opacity="${s.lamp===false?.19:1}" transform="scale(${scale})">${houseGlyph()}</g><rect x="-39" y="65" width="78" height="38" rx="8" fill="#fff7eb" stroke="#086c68"/><text x="0" y="90" font-size="15" font-weight="700" fill="#07534f" text-anchor="middle">Ziehen</text></g>
 <line x1="${objX+42}" y1="350" x2="${cornea-14}" y2="350" stroke="#82643f" marker-end="url(#arrow)"/><text x="${(objX+42+cornea-14)/2}" y="340" font-size="19" text-anchor="middle" fill="#635846">${distanceLabel(s.distance)}</text>`);
 if(s.glass){let gx=toX(-14);const p=s.glass>0?`M${gx} 108Q${gx-20} 197 ${gx} 286Q${gx+20} 197 ${gx} 108Z`:`M${gx-10} 108 L${gx+10} 108 Q${gx+1} 197 ${gx+10} 286 L${gx-10} 286 Q${gx-1} 197 ${gx-10} 108Z`;
 all.push(`<path d="${p}" fill="url(#lGlass)" stroke="#4e8d95" stroke-width="2"/><text x="${gx}" y="96" text-anchor="middle" font-size="16" fill="#3c635f">${s.glass>0?'+':''}${fmt(s.glass)} dpt</text>`)}
 if(lesson==='lightpath'){all.push(`<g><circle cx="${objX-21}" cy="52" r="13" fill="${s.lamp?'#f0ca6c':'#b6aea2'}" stroke="#8b713f" stroke-width="1.5"/><line x1="${objX-21}" y1="65" x2="${objX-21}" y2="72" stroke="#8b713f" stroke-width="3"/>${s.lamp?`<line x1="${objX-17}" y1="72" x2="${objX}" y2="${cy-houseH-4}" stroke="#82643f" stroke-width="1.5" stroke-dasharray="3 4" marker-end="url(#arrow)"/>`:''}</g>`)}
 // Schema: Bildgröße und Lage der Treffpunkte sind bewusst überhöht, sonst wären Bildumkehr und
 // Fehlfokus (Hundertstel bis wenige Millimeter) unsichtbar. Richtung und Schärfe kommen aus solve().
 const off=o.sharp?0:Number.isFinite(o.focusX)?o.focusX-o.axial:1;
 const shift=o.sharp?0:Math.sign(off||1)*Math.min(90,Math.max(62,Math.abs(off)*45));
 const near=Math.max(0,Math.min(1,Math.log(5000/s.distance)/Math.log(25)));
 const half=20+20*near,fx=rX+shift,visible=s.lamp!==false;
 if(visible){
  const colors=['#b55b24','#06776e'];
  const line=(a,b,c,extra='')=>all.push(`<line class="light-ray" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="2" ${extra}/>`);
  const at=(a,b,x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
  [-1,1].forEach((side,i)=>{
   const start=[objX,cy+side*houseH],focus=[fx,cy-side*half],hits=[];
   for(const edge of [-1,1]){
    const p1=[cornea,cy+edge*22],p2=[L,p1[1]+(at(p1,focus,L)-p1[1])*.6];
    if(s.glass){const g=[glassX,at(start,p1,glassX)+edge*7*Math.sign(s.glass)];line(start,g,colors[i]);line(g,p1,colors[i])}else line(start,p1,colors[i]);
    line(p1,p2,colors[i]);
    const hit=[rX,at(p2,focus,rX)];hits.push(hit[1]);
    if(shift<0){line(p2,focus,colors[i]);line(focus,hit,colors[i])}
    else{line(p2,hit,colors[i]);if(shift>0)line(hit,focus,colors[i],'stroke-dasharray="4 4" opacity=".75"')}
   }
   if(shift){
    all.push(`<line class="retina-spot" x1="${rX}" y1="${Math.min(...hits)}" x2="${rX}" y2="${Math.max(...hits)}" stroke="${colors[i]}" stroke-width="7" stroke-linecap="round" opacity=".8"/>`);
    all.push(`<circle class="focus-point" cx="${fx}" cy="${focus[1]}" r="5" fill="#fff9ee" stroke="${colors[i]}" stroke-width="2.5"/>`);
   }else all.push(`<circle class="focus-point" cx="${rX}" cy="${focus[1]}" r="5" fill="${colors[i]}" stroke="#fff9ee" stroke-width="1.5"/>`);
  });
  all.push(`<text x="${fx}" y="${cy+half+30}" text-anchor="middle" font-size="14" font-weight="700" fill="#3f3428" stroke="#fff9ee" stroke-width="4" paint-order="stroke">${shift?'Treffpunkte':'Bildpunkte'}</text>`);
 }
 // The external retinal view is a face-on, same-size comparison, not another image plane.
 const ix=683,iy=cy-54;
 if(visible){
  if(shift<=0)all.push(`<line class="retina-pointer" x1="${ix-houseW-7}" y1="${iy+8}" x2="${rX+6}" y2="${cy-6}" stroke="#533e2a" stroke-dasharray="7 5" stroke-width="2.8" marker-end="url(#image-pointer)"/>`);
  all.push(invertedHouse(o,s.lamp,'externalImage',ix,iy,scale));
  all.push(`<text class="image-label" x="${ix}" y="${iy-houseH-27}" text-anchor="middle" fill="#5b452d" font-size="17" font-weight="700">Netzhautbild</text>
  <text class="image-label-small" x="${ix}" y="${iy-houseH-8}" text-anchor="middle" fill="#5b452d" font-size="14">vergrößert</text>`);
 }else{all.push(`<text class="image-label" x="${ix}" y="${iy}" text-anchor="middle" fill="#5b452d" font-size="17" font-weight="700">Kein Bild</text>`)}
 svg.querySelector('#optic-dyn').innerHTML=all.join('');
 return o;
}
export function renderRetina(el,o,light){
 const visible=light!==false;
 const focus=visible?(o.sharp?'Scharf auf der Netzhaut':o.focusX<o.axial?'Fokus vor der Netzhaut':'Fokus hinter der Netzhaut'):'Kein Licht fällt ins Auge';
 const height=imageHeight(o),heightStr=height.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3});
 el.innerHTML=`<h2>Netzhautbild</h2><div><strong>${focus}</strong><p style="font-size:.87rem;color:var(--muted)">${visible?`180° gedreht · Bildhöhe in Wirklichkeit: ${heightStr} mm<br>Im Schema stark überhöht.`:'Ohne Licht kein Netzhautbild'}</p></div>`;
}
