// Visual material layer. The optical positions come exclusively from optical-model.mjs.
// Material swatches are sampled from the specimen illustration, clipped to schematic anatomy.
export function materialDefs(prefix='sp'){
 const p=prefix;
 return `<defs>
 <pattern id="${p}Sclera" width="100" height="100" patternUnits="userSpaceOnUse"><image href="assets/sclera-material.jpg" width="100" height="100"/></pattern>
 <pattern id="${p}Choroid" width="90" height="90" patternUnits="userSpaceOnUse"><image href="assets/choroid-material.jpg" width="90" height="90"/></pattern>
 <pattern id="${p}Retina" width="180" height="180" patternUnits="userSpaceOnUse"><image href="assets/retina-material.jpg" width="180" height="180"/></pattern>
 <pattern id="${p}Nerve" width="130" height="65" patternUnits="userSpaceOnUse"><image href="assets/nerve-material.jpg" width="130" height="65"/></pattern>
 <linearGradient id="${p}Ivory" x1="0" x2=".15" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff8eb"/><stop offset=".23" stop-color="#e7cfaf"/><stop offset=".58" stop-color="#a99076"/><stop offset=".86" stop-color="#d8bba0"/><stop offset="1" stop-color="#f8e6ce"/></linearGradient>
 <radialGradient id="${p}Vitreous" cx=".40" cy=".35" r=".75"><stop stop-color="#fbf8ed"/><stop offset=".60" stop-color="#e9e9d8"/><stop offset=".87" stop-color="#cedad0"/><stop offset="1" stop-color="#9daba0"/></radialGradient>
 <linearGradient id="${p}Glass" x1="0" x2="1" y1=".15" y2=".75"><stop stop-color="#3d727b"/><stop offset=".12" stop-color="#a6d0d6"/><stop offset=".28" stop-color="#f3fdfa"/><stop offset=".47" stop-color="#c5e1e4"/><stop offset=".72" stop-color="#7caebc"/><stop offset=".92" stop-color="#c3e3e7"/><stop offset="1" stop-color="#527c88"/></linearGradient>
 <linearGradient id="${p}Muscle" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#dca496"/><stop offset=".20" stop-color="#a85246"/><stop offset=".52" stop-color="#682b30"/><stop offset=".75" stop-color="#bb6556"/><stop offset="1" stop-color="#592b2d"/></linearGradient>
 <linearGradient id="${p}Iris" x1="0" y1="0" x2="1" y2=".2"><stop stop-color="#183c38"/><stop offset=".30" stop-color="#77b5ab"/><stop offset=".55" stop-color="#42867e"/><stop offset=".8" stop-color="#305b54"/><stop offset="1" stop-color="#b5ac71"/></linearGradient>
 <radialGradient id="${p}Shadow"><stop stop-color="#69513d" stop-opacity=".25"/><stop offset="1" stop-color="#69513d" stop-opacity="0"/></radialGradient>
 <filter id="${p}Depth" x="-35%" y="-35%" width="180%" height="180%"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#523525" flood-opacity=".28"/></filter>
 </defs>`
}
const fill=(id)=>`url(#${id})`;
export function opticalSpecimen({cornea,rX,L,pX,pHalf,cy,thick}){
 const y=cy, front=cornea+22,mid=cornea+(rX-cornea)*.50;
 const shell=(pad)=>`M${front+pad*.2} ${y-76+pad*.65} C${front+20} ${y-144+pad},${mid-60} ${y-153+pad},${mid} ${y-153+pad} C${rX-25} ${y-153+pad},${rX+20-pad} ${y-103},${rX+20-pad} ${y-44} L${rX+20-pad} ${y+44} C${rX+20-pad} ${y+103},${rX-25} ${y+153-pad},${mid} ${y+153-pad} C${mid-60} ${y+153-pad},${front+20} ${y+144-pad},${front+pad*.2} ${y+76-pad*.65}Z`;
 const eyeShell=shell(0), choroid=shell(8), retina=shell(15), vit=shell(20);
 const lens=`M${L} ${y-69} Q${L-thick*2.15} ${y} ${L} ${y+69} Q${L+thick*2.15} ${y} ${L} ${y-69}Z`;
 const cor=`M${front} ${y-76} Q${cornea-22} ${y} ${front} ${y+76} Q${cornea-2} ${y} ${front+4} ${y-76}Z`;
 let s=materialDefs()+`<ellipse cx="${mid+3}" cy="${y+156}" rx="${(rX-cornea)*.65}" ry="17" fill="url(#spShadow)"/>
 <g filter="url(#spDepth)">
 <path d="M${rX+5} ${y+30} Q${rX+32} ${y+46} ${rX+77} ${y+47} L${rX+76} ${y+73} Q${rX+28} ${y+68} ${rX+4} ${y+56}Z" fill="url(#spNerve)" stroke="#936a46" stroke-width="1.5"/>
 ${Array.from({length:6},(_,i)=>`<path d="M${rX+12} ${y+33+i*4} Q${rX+35} ${y+48+i*3} ${rX+75} ${y+49+i*4}" stroke="${i%2?'#f0ca82':'#866139'}" stroke-opacity=".72" stroke-width="1.3" fill="none"/>`).join('')}
 <path d="${eyeShell}" fill="url(#spIvory)" stroke="#9e856d" stroke-width="1"/>
 <path d="${eyeShell}" fill="url(#spSclera)" opacity=".55"/>
 <path d="${choroid}" fill="#9b4b42" stroke="#712f2d" stroke-width="1.2"/><path d="${choroid}" fill="url(#spChoroid)" opacity=".62"/>
 <path d="${retina}" fill="#d58c38" stroke="#9b4a1f" stroke-width="1"/><path d="${retina}" fill="url(#spRetina)" opacity=".87"/>
 <path d="${vit}" fill="url(#spVitreous)" stroke="#c78338" stroke-width="1.2"/>
 <path d="${vit}" fill="url(#spRetina)" opacity=".10"/>
 <path d="M${rX} ${y-44}V${y+44}" stroke="#d08a33" stroke-width="3.3" opacity=".8"/>
 <path d="${cor}" fill="url(#spGlass)" stroke="#54818a" stroke-width="1.2" opacity=".91"/>
 <path d="M${front-2} ${y-66} Q${cornea-17} ${y-19} ${cornea+1} ${y+17}" stroke="#fffdf5" stroke-width="2.8" opacity=".86" fill="none" stroke-linecap="round"/>
 <path d="M${front-3} ${y-76} Q${front+9} ${y-110} ${L+30} ${y-111} Q${L+20} ${y-86} ${L+4} ${y-82} L${front} ${y-70}Z" fill="url(#spMuscle)" stroke="#713b31"/>
 <path d="M${front-3} ${y+76} Q${front+9} ${y+110} ${L+30} ${y+111} Q${L+20} ${y+86} ${L+4} ${y+82} L${front} ${y+70}Z" fill="url(#spMuscle)" stroke="#713b31"/>
 ${Array.from({length:8},(_,i)=>`<path d="M${L-16+i*4.8} ${y-98-i*.7} Q${L-10+i*2} ${y-80} ${L-4+i} ${y-65}" stroke="${i%2?'#e7c4a0':'#b38466'}" stroke-width=".95" fill="none"/><path d="M${L-16+i*4.8} ${y+98+i*.7} Q${L-10+i*2} ${y+80} ${L-4+i} ${y+65}" stroke="${i%2?'#e7c4a0':'#b38466'}" stroke-width=".95" fill="none"/>`).join('')}
 <path d="M${pX-4} ${y-74} Q${pX+5} ${y-55} ${pX-2} ${y-pHalf}L${pX+4} ${y-pHalf}Q${pX+12} ${y-55} ${pX+5} ${y-77}Z M${pX-4} ${y+74} Q${pX+5} ${y+55} ${pX-2} ${y+pHalf}L${pX+4} ${y+pHalf}Q${pX+12} ${y+55} ${pX+5} ${y+77}Z" fill="url(#spIris)" stroke="#315d51" stroke-width="1"/>
 <path d="${lens}" fill="url(#spGlass)" stroke="#517b86" stroke-width="1.2"/>
 <path d="M${L-1} ${y-60} Q${L-thick*1.9} ${y-7} ${L-3} ${y+42}" stroke="#fafff9" stroke-width="2.2" opacity=".86" fill="none" stroke-linecap="round"/>
 </g>`;
 return s;
}
export function lensMechanism(a){
 const rx=12+19*a, ry=33-5*a, r=63-12*a;
 return `<svg viewBox="0 0 240 154" role="img" aria-label="Linse, Ziliarmuskel und Zonulafasern">${materialDefs('mech')}<ellipse cx="120" cy="127" rx="82" ry="15" fill="url(#mechShadow)"/><g transform="translate(10 17)"><ellipse cx="110" cy="52" rx="${r}" ry="${44-7*a}" fill="url(#mechMuscle)" stroke="#6b3b31" stroke-width="2"/><ellipse cx="110" cy="52" rx="${r-9}" ry="${34-7*a}" fill="#f3e7d4" stroke="#ac6f53" stroke-width="2"/>
 ${Array.from({length:24},(_,i)=>{const t=i*Math.PI/12;const x=110+Math.cos(t)*(r-8),y=52+Math.sin(t)*(34-7*a),xx=110+Math.cos(t)*rx,yy=52+Math.sin(t)*ry;return `<path d="M${x} ${y} Q${(x+xx)/2+a*3} ${(y+yy)/2+a*7} ${xx} ${yy}" fill="none" stroke="${i%2?'#a5805d':'#d0b38b'}" stroke-width="1.3"/>`}).join('')}
 <ellipse cx="110" cy="52" rx="${rx}" ry="${ry}" fill="url(#mechGlass)" stroke="#507f8d" stroke-width="1.3"/><path d="M${110-rx*.65} 35 Q${110-rx*.8} 52 ${110-rx*.5} 69" fill="none" stroke="#fff" opacity=".8" stroke-linecap="round" stroke-width="2.8"/>
 </g><text x="120" y="146" font-size="12" font-weight="600" fill="#6d625a" text-anchor="middle">${a>.15?'Ringmuskel kontrahiert':'Ringmuskel entspannt'}</text></svg>`;
}
