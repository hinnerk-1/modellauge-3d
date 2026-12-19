import assert from 'node:assert/strict';
import {solve,trace} from '../src/optical-model.mjs';
let n=0;const ck=(b,msg)=>{assert.ok(b,msg);n++};
const defaults={eye:'normal',distance:5000,auto:true,accommodation:0,glass:0,pupil:4};
let run=(p={})=>solve({...defaults,...p});
for(const eye of ['normal','myopia','hyperopia','presbyopia'])for(const distance of [200,300,500,5000])for(const glass of [-6,-3,0,3,6])for(const auto of [true,false]){
 const o=run({eye,distance,glass,auto,accommodation:2});
 ck(Number.isFinite(o.accommodation)&&o.accommodation>=0&&o.accommodation<=o.max,'Accommodation bounds');
 ck(o.bundles.flat().every(r=>r.points.flat().every(Number.isFinite)),'Finite ray coordinates');
 ck(o.bundles.flat().every(r=>Math.abs(r.points[3][1])<=o.pupil/2+1e-8),'Pupil clearance');
 ck(o.spots[0].center<o.spots[1].center,'Retinal figure is inverted');
}
const near=run({distance:300}),far=run();ck(near.sharp&&far.sharp,'emmetropia sharp');ck(near.accommodation>far.accommodation,'near accommodation greater');ck(Math.abs(near.spots[0].center-near.spots[1].center)>Math.abs(far.spots[0].center-far.spots[1].center),'near model house has a larger retinal image');ck(near.spots[0].center<0&&near.spots[1].center>0,'inverted image');
ck(run({eye:'myopia'}).focusX<25.2&&!run({eye:'myopia'}).sharp,'myopia anterior focus');ck(run({eye:'myopia',glass:-3}).sharp,'minus correction');
ck(run({eye:'hyperopia',auto:false}).focusX>22.8&&!run({eye:'hyperopia',auto:false}).sharp,'hyperopia posterior focus');ck(run({eye:'hyperopia',auto:false,glass:3}).sharp,'plus correction');
ck(!run({eye:'presbyopia',distance:300}).sharp,'presbyopia near blur');ck(run({eye:'presbyopia',distance:300,glass:3}).sharp,'presbyopia addition');
let b1=run({distance:300,auto:false,pupil:4}),b2=run({distance:300,auto:false,pupil:2});ck(b2.blur<b1.blur,'small pupil reduces geometric blur');ck(Math.abs(b1.focusX-b2.focusX)<1e-7,'pupil cannot alter focal position');
console.log(n+' checks passed.');
