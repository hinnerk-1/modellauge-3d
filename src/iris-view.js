// The front illustration is sampled radially: the opening changes size, the surrounding iris fibers stretch.
let img, pixels, original, buffer;
function prepare(){
 if(img)return;
 img=new Image();img.src='assets/front-eye.jpg';
 img.onload=()=>{
   const c=document.createElement('canvas');c.width=c.height=500;
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,500,500);
   original=ctx.getImageData(0,0,500,500);pixels=original.data;
   buffer=new ImageData(500,500);
   const cv=document.getElementById('photo-iris');
   if(cv)drawIris(cv,Number(cv.dataset.pupil||2.5),true);
 };
}
export function drawIris(canvas,diameter,force=false){
 if(!canvas)return;canvas.dataset.pupil=diameter;prepare();
 const ctx=canvas.getContext('2d');const w=canvas.width,h=canvas.height;
 if(!pixels){ctx.clearRect(0,0,w,h);const g=ctx.createRadialGradient(w/2,h*.45,2,w/2,h*.45,w*.35);g.addColorStop(0,'#2e5042');g.addColorStop(.7,'#44887e');g.addColorStop(1,'#213e38');ctx.fillStyle=g;ctx.beginPath();ctx.arc(w/2,h*.45,w*.36,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111615';ctx.beginPath();ctx.arc(w/2,h*.45,w*.36*diameter/12,0,Math.PI*2);ctx.fill();return}
 if(!force&&canvas.dataset.drawn&&Math.abs(Number(canvas.dataset.drawn)-diameter)<.04)return;
 canvas.dataset.drawn=diameter;
 const cx=250.5,cy=223.7,irisR=160,oldP=50,newP=irisR*diameter/12;
 buffer.data.set(pixels);
 for(let y=64;y<385;y++)for(let x=90;x<411;x++){
   const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy);if(r>irisR)continue;
   const index=(y*500+x)*4;
   if(r<newP){let edge=Math.min(1,(newP-r)/1.3);buffer.data[index]=Math.round(11*edge+pixels[index]*(1-edge));buffer.data[index+1]=Math.round(14*edge+pixels[index+1]*(1-edge));buffer.data[index+2]=Math.round(11*edge+pixels[index+2]*(1-edge));continue}
   const r0=oldP+(r-newP)*(irisR-oldP)/(irisR-newP),ratio=r0/r;const src=(Math.round(cy+dy*ratio)*500+Math.round(cx+dx*ratio))*4;
   for(let i=0;i<3;i++)buffer.data[index+i]=pixels[src+i];
 }
 ctx.putImageData(buffer,0,0);
}
