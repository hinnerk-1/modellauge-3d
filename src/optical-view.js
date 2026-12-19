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
export function drawOptics(svg,s,lesson){
 svg.setAttribute('viewBox','0 0 760 390');
 const o=solve(s),cy=197,k=11.6,cornea=250,glassX=cornea-75;
 const scale=OBJECT_HEIGHT*k/HOUSE_HEIGHT,houseH=HOUSE_HEIGHT*scale/2,houseW=52*scale;
 const objX=65+69*(1-Math.log(s.distance/200)/Math.log(25));
 // Only introduce a drawing-scale change at the optional glasses plane, where refraction occurs.
 const toX=x=>x<0?(s.glass?(x< -14?objX+(x+s.distance)/(s.distance-14)*(glassX-objX):cornea+x*75/14):objX+(x+s.distance)/s.distance*(cornea-objX)):cornea+x*k;
 const toY=y=>cy-y*k;
 const rX=toX(o.axial),L=toX(4),pX=toX(3),pHalf=o.pupil/2*k,thick=8+o.accommodation*1.35;
 const all=[opticalSpecimen({cornea,rX,L,pX,pHalf,cy,thick})];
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
 if(s.lamp!==false){
  const colors=['#b55b24','#06776e'];
  // Every section is a mathematically straight segment between actual refracting planes.
  // Pupil is an aperture, not a refracting surface: omit the collinear pupil vertex.
  o.bundles.forEach((bundle,i)=>[bundle[0],bundle[2]].forEach(ray=>{
   const points=ray.points.filter((_,index)=>index!==3&&(s.glass||index!==1));
   for(let j=1;j<points.length;j++){
    const [xa,ya]=points[j-1],[xb,yb]=points[j];
    all.push(`<line class="light-ray" x1="${toX(xa)}" y1="${toY(ya)}" x2="${toX(xb)}" y2="${toY(yb)}" stroke="${colors[i]}" stroke-width="2" stroke-linecap="butt"/>`);
   }
  }));
  if(!o.sharp&&Number.isFinite(o.focusX)&&o.focusX>o.axial&&o.focusX<o.axial+15)for(const r of o.axis){let [x,y]=r.points.at(-1),endY=r.yl+(o.focusX-4)*r.q2/1.336;all.push(`<line x1="${toX(x)}" y1="${toY(y)}" x2="${toX(o.focusX)}" y2="${toY(endY)}" stroke="#8b7771" stroke-dasharray="4 5" stroke-width="1.7"/>`)}
  const ya=toY(o.spots[0].center),yb=toY(o.spots[1].center);
  all.push(`<line x1="${rX}" y1="${ya}" x2="${rX}" y2="${yb}" stroke="#e8dcad" stroke-width="2"/>`);
  o.spots.forEach((spot,i)=>{all.push(`<circle cx="${rX}" cy="${toY(spot.center)}" r="${Math.max(1.7,spot.radius*k)}" fill="${colors[i]}" opacity=".78"/>`)});
 }
 // The external retinal view is a face-on, same-size comparison, not another image plane.
 const ix=683,iy=cy-54,landing=toY((o.spots[0].center+o.spots[1].center)/2),visible=s.lamp!==false;
 if(visible){
  all.push(`<line class="retina-pointer" x1="${ix-houseW-7}" y1="${iy+8}" x2="${rX+1}" y2="${landing}" stroke="#533e2a" stroke-dasharray="7 5" stroke-width="2.8" marker-end="url(#image-pointer)"/>`);
  all.push(invertedHouse(o,s.lamp,'externalImage',ix,iy,scale));
  all.push(`<text class="image-label" x="${ix}" y="${iy-houseH-27}" text-anchor="middle" fill="#5b452d" font-size="17" font-weight="700">Netzhautbild</text>
  <text class="image-label-small" x="${ix}" y="${iy-houseH-8}" text-anchor="middle" fill="#5b452d" font-size="14">vergrößert</text>`);
 }else{all.push(`<text class="image-label" x="${ix}" y="${iy}" text-anchor="middle" fill="#5b452d" font-size="17" font-weight="700">Kein Bild</text>`)}
 svg.innerHTML=all.join('');
 return o;
}
export function renderRetina(el,o,light){
 const visible=light!==false;
 const focus=visible?(o.sharp?'Scharf auf der Netzhaut':o.focusX<o.axial?'Fokus vor der Netzhaut':'Fokus hinter der Netzhaut'):'Kein Licht fällt ins Auge';
 const height=imageHeight(o),heightStr=height.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3});
 el.innerHTML=`<h2>Netzhautbild</h2><div><strong>${focus}</strong><p style="font-size:.87rem;color:var(--muted)">${visible?`180° gedreht · Bildhöhe: ${heightStr} mm<br>Rechts vergrößert dargestellt.`:'Ohne Licht kein Netzhautbild'}</p></div>`;
}
