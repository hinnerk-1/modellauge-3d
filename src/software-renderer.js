import THREE from './three.js';
// Render-on-demand CPU fallback: smooth per-pixel UV and shading, same geometry as WebGL.
export function softwareRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas2D unavailable');
 let width=1,height=1;
 const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),n=new THREE.Vector3();
 const textureCache=new WeakMap();
 function textureInfo(map){
  if(!map?.image||!map.image.width)return null;if(textureCache.has(map))return textureCache.get(map);
  try{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.drawImage(map.image,0,0,256,256);const info=x.getImageData(0,0,256,256).data;textureCache.set(map,info);return info}catch{return null}
 }
 const clamp=x=>Math.max(0,Math.min(255,x));
 return {setPixelRatio(){},setSize(w,h){let scale=Math.min(1,1000/w,850/h);width=Math.max(1,Math.round(w*scale));height=Math.max(1,Math.round(h*scale));canvas.width=width;canvas.height=height},render(scene,camera){
  ctx.clearRect(0,0,width,height);scene.updateMatrixWorld(true);camera.updateMatrixWorld();let opaque=[],transparent=[],lines=[];
  const frame=ctx.createImageData(width,height),pix=frame.data,depth=new Float32Array(width*height);depth.fill(Infinity);
  scene.traverseVisible(obj=>{
   if(obj.isLine&&obj.geometry?.attributes.position){const p=obj.geometry.attributes.position;matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(obj.matrixWorld);let last=null;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);const now=[(v.x+1)*width/2,(1-v.y)*height/2,v.z];if(last)lines.push([last,now]);last=now}return}
   if(!obj.isMesh||!obj.geometry?.attributes.position)return;
   const geom=obj.geometry,pos=geom.attributes.position,uv=geom.attributes.uv,normals=geom.attributes.normal,idx=geom.index,mats=Array.isArray(obj.material)?obj.material:[obj.material];
   if(mats[0]?.isShaderMaterial)return;
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(obj.matrixWorld);normalMatrix.getNormalMatrix(obj.matrixWorld);
   const coords=new Float32Array(pos.count*3),shades=new Float32Array(pos.count);
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(matrix);coords[i*3]=(v.x+1)*width/2;coords[i*3+1]=(1-v.y)*height/2;coords[i*3+2]=v.z;
    if(normals)n.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();else n.set(0,0,1);
    shades[i]=.69+.38*Math.max(0,n.x*.16+n.y*.57+n.z*.8)+.12*Math.max(0,-n.x*.5+n.z*.4);
   }
   const groups=geom.groups.length?geom.groups:[{start:0,count:idx?idx.count:pos.count,materialIndex:0}],det=obj.matrixWorld.determinant();
   for(const g of groups){
    const mat=mats[g.materialIndex]||mats[0];if(!mat?.visible||mat.isShaderMaterial)continue;const opacity=mat.transparent?mat.opacity:1;if(opacity<.12)continue;
    const c=mat.color||new THREE.Color('#a9a9a9'),tex=textureInfo(mat.map),rx=mat.map?.repeat?.x||1,ry=mat.map?.repeat?.y||1;
    for(let i=g.start;i<g.start+g.count;i+=3){
     const ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2,a=ia*3,b=ib*3,d=ic*3;
     const x1=coords[a],y1=coords[a+1],x2=coords[b],y2=coords[b+1],x3=coords[d],y3=coords[d+1];
     const cross=(x2-x1)*(y3-y1)-(y2-y1)*(x3-x1);if(Math.abs(cross)<.03||cross>0&&mat.side===THREE.FrontSide&&det>0||cross<0&&mat.side===THREE.FrontSide&&det<0)continue;
     const face={x1,y1,x2,y2,x3,y3,z1:coords[a+2],z2:coords[b+2],z3:coords[d+2],sh1:shades[ia],sh2:shades[ib],sh3:shades[ic],cross,c,tex,opacity,uvs:tex&&uv?[uv.getX(ia)*rx,uv.getY(ia)*ry,uv.getX(ib)*rx,uv.getY(ib)*ry,uv.getX(ic)*rx,uv.getY(ic)*ry]:null};
     (opacity>.99?opaque:transparent).push(face)
    }
   }
  });
  function raster(f,solid){
   const {x1,y1,x2,y2,x3,y3,z1,z2,z3,sh1,sh2,sh3,cross,c,tex,opacity,uvs}=f;
   const l=Math.max(0,Math.floor(Math.min(x1,x2,x3))),r=Math.min(width-1,Math.ceil(Math.max(x1,x2,x3))),t=Math.max(0,Math.floor(Math.min(y1,y2,y3))),b=Math.min(height-1,Math.ceil(Math.max(y1,y2,y3)));
   const inv=1/cross;
   for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
    const dx=x+.5-x1,dy=y+.5-y1;
    const wb=(dx*(y3-y1)-dy*(x3-x1))*inv,wc=((x2-x1)*dy-(y2-y1)*dx)*inv,wa=1-wb-wc;
    if(wa<-.00001||wb<-.00001||wc<-.00001)continue;
    const z=wa*z1+wb*z2+wc*z3,i=y*width+x;if(z>=depth[i])continue;
    const shade=wa*sh1+wb*sh2+wc*sh3;
    let rr=c.r*255,gg=c.g*255,bb=c.b*255;
    if(uvs){let u=wa*uvs[0]+wb*uvs[2]+wc*uvs[4],w=wa*uvs[1]+wb*uvs[3]+wc*uvs[5];u-=Math.floor(u);w-=Math.floor(w);const q=(Math.min(255,Math.floor((1-w)*256))*256+Math.min(255,Math.floor(u*256)))*4;rr*=tex[q]/255;gg*=tex[q+1]/255;bb*=tex[q+2]/255;}
    rr=clamp(rr*shade+5);gg=clamp(gg*shade+5);bb=clamp(bb*shade+5);
    const k=i*4;
    if(solid){depth[i]=z;pix[k]=rr;pix[k+1]=gg;pix[k+2]=bb;pix[k+3]=255}
    else{const dst=pix[k+3]/255,a=opacity+dst*(1-opacity);pix[k]=(rr*opacity+pix[k]*dst*(1-opacity))/a;pix[k+1]=(gg*opacity+pix[k+1]*dst*(1-opacity))/a;pix[k+2]=(bb*opacity+pix[k+2]*dst*(1-opacity))/a;pix[k+3]=a*255}
   }
  }
  for(const f of opaque)raster(f,true);
  transparent.sort((a,b)=>(b.z1+b.z2+b.z3)-(a.z1+a.z2+a.z3));for(const f of transparent)raster(f,false);
  // Occlusion-aware thin zonular fibers, no floating lines on the outer sclera.
  for(const [a,b] of lines){const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let t=0;t<=steps;t++){const q=t/steps,x=Math.round(a[0]+(b[0]-a[0])*q),y=Math.round(a[1]+(b[1]-a[1])*q),z=a[2]+(b[2]-a[2])*q;if(x<0||y<0||x>=width||y>=height)continue;const i=y*width+x;if(z>depth[i]+.0007)continue;let k=i*4;pix[k]=pix[k]*.22+218*.78;pix[k+1]=pix[k+1]*.22+190*.78;pix[k+2]=pix[k+2]*.22+152*.78;pix[k+3]=Math.max(pix[k+3],200)}}
  ctx.putImageData(frame,0,0);
  ctx.save();ctx.globalCompositeOperation='destination-over';ctx.translate(width*.52,height*.86);ctx.scale(1,.17);const shadow=ctx.createRadialGradient(0,0,2,0,0,width*.27);shadow.addColorStop(0,'rgba(75,48,25,.16)');shadow.addColorStop(1,'rgba(75,48,25,0)');ctx.fillStyle=shadow;ctx.fillRect(-width*.27,-width*.27,width*.54,width*.54);ctx.restore();
 },outputEncoding:THREE.sRGBEncoding};
}
