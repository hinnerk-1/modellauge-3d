// Meridional paraxial model. All lengths in mm; reduced angles q=n*theta,
// surface powers in 1/mm (= diopters / 1000). The display uses the very same rays.
export const N=1.336, C=43/1000, LX=4, PX=3, GX=-14;
export const OBJECT_HEIGHT=8; // mm, the small model house
export const EYES={normal:{axial:24,max:10},myopia:{axial:25.2,max:10},hyperopia:{axial:22.8,max:10},presbyopia:{axial:24,max:1.5}};
const FAR=1e9;
export const BASE=requiredPower(FAR,24,0);
function transfer(y,q,d,n=1){return [y+d*q/n,q]}
function refract(y,q,p){return [y,q-p*y]}
function toLens(y0,q0,d,glass){
 let a=transfer(y0,q0,d+GX);const yg=a[0];
 a=refract(...a,glass/1000);
 a=transfer(...a,-GX);const yc=a[0]; a=refract(...a,C);
 const pupil=transfer(...a,PX,N)[0];
 a=transfer(...a,LX,N);
 return {yg,yc,pupil,yl:a[0],ql:a[1]};
}
// Solve exact initial angle for a ray passing given pupil height, using system linearity.
function incident(y0,pupil,d,glass){
 const zero=toLens(y0,0,d,glass), unit=toLens(y0,1,d,glass);
 return (pupil-zero.pupil)/(unit.pupil-zero.pupil);
}
export function requiredPower(d,axial,glass=0){
 const q=incident(0,1,d,glass), a=toLens(0,q,d,glass);
 return N/(axial-LX)+a.ql/a.yl;
}
export function trace({distance=5000,axial=24,glass=0,accommodation=0,pupil=4,objectY=OBJECT_HEIGHT/2,pupilY=0}){
 const d=Math.max(50,distance), q=incident(objectY,pupilY,d,glass);
 const a=toLens(objectY,q,d,glass), p=BASE+accommodation/1000,q2=a.ql-p*a.yl;
 const yr=a.yl+(axial-LX)*q2/N;
 return {points:[[-d,objectY],[GX,a.yg],[0,a.yc],[PX,a.pupil],[LX,a.yl],[axial,yr]],q2,yl:a.yl,yr};
}
export function solve(s){
 const eye=EYES[s.eye]||EYES.normal, axial=eye.axial, distance=s.distance, glass=s.glass||0;
 const needed=(requiredPower(distance,axial,glass)-BASE)*1000;
 const accommodation=s.auto?Math.max(0,Math.min(eye.max,needed)):Math.max(0,Math.min(eye.max,s.accommodation));
 const pupil=s.pupil||4;
 const bundles=[OBJECT_HEIGHT/2,-OBJECT_HEIGHT/2].map(objectY=>[-.44,0,.44].map(rel=>trace({distance,axial,glass,accommodation,pupil,objectY,pupilY:rel*pupil})));
 const axis=[-.44,.44].map(rel=>trace({distance,axial,glass,accommodation,pupil,objectY:0,pupilY:rel*pupil}));
 const [a,b]=axis; const den=a.q2-b.q2;
 const focusX=Math.abs(den)<1e-10?Infinity:LX+N*(b.yl-a.yl)/den;
 const spots=bundles.map(set=>{const ys=set.map(r=>r.yr);return {center:ys[1],radius:(Math.max(...ys)-Math.min(...ys))/2}});
 const blur=Math.max(...spots.map(x=>x.radius));
 return {axial,distance,glass,accommodation,pupil,bundles,axis,spots,focusX,blur,sharp:blur<0.028,needed,base:BASE*1000,max:eye.max};
}
