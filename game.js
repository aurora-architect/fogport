'use strict';
const $=id=>document.getElementById(id), canvas=$('view');
const touch=matchMedia('(any-pointer:coarse)').matches;
$('guide').textContent=touch?'左侧摇杆移动，滑动场景转头，对准货箱即可搜刮。':'WASD 移动，鼠标转头，点击射击，E 搜刮。';
try{boot()}catch(error){console.error(error);$('brief').textContent='无法启动 3D 场景，请使用支持 WebGL 的浏览器，并确认游戏文件已完整解压。';$('start').hidden=true}
function boot(){
 const B=BABYLON,V=B.Vector3,C=B.Color3, engine=new B.Engine(canvas,true,{stencil:false});
 engine.setHardwareScalingLevel(touch?1.35:1);
 const scene=new B.Scene(engine), camera=new B.FreeCamera('视野',new V(0,1.65,-16),scene);
 camera.minZ=.07;camera.fov=1.1;
 scene.clearColor=new B.Color4(.18,.26,.31,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.020;scene.fogColor=new C(.18,.26,.31);
 const sky=new B.HemisphericLight('天光',new V(-.4,1,-.3),scene);sky.intensity=.61;sky.groundColor=C.FromHexString('#786e64');
 const sun=new B.DirectionalLight('斜阳',new V(.85,-.65,-.28),scene);sun.diffuse=C.FromHexString('#ffdbaf');sun.intensity=1.12;sun.position.set(-32,26,10);
 const materials=new Map(),staticGroups=new Map(), solids=[];
 function material(color,lit=false){
  const key=color+lit;if(materials.has(key))return materials.get(key);
  const m=new B.StandardMaterial(key,scene);m.diffuseColor=C.FromHexString(color);m.specularColor=C.Black();if(lit)m.emissiveColor=m.diffuseColor.scale(.85);materials.set(key,m);return m;
 }
 function block(x,y,z,w,h,d,color,{solid=false,glow=false,dynamic=false}={}){
  const mesh=B.MeshBuilder.CreateBox('构件',{width:w,height:h,depth:d},scene);
  mesh.position.set(x,y,z);mesh.material=material(color,glow);
  if(solid)solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  if(!dynamic){if(!staticGroups.has(mesh.material))staticGroups.set(mesh.material,[]);staticGroups.get(mesh.material).push(mesh)}
  return mesh;
 }
 const asphalt=B.MeshBuilder.CreateGround('雨后沥青',{width:48,height:38.4},scene);
 asphalt.position.set(0,-.01,-4.8);
 const road=new B.PBRMaterial('湿沥青',scene);
 road.metallic=0;road.roughness=1;asphalt.material=road;
 // Deterministic, seamless low-frequency noise for weather and paint wear.
 function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
 }
 function noise(x,y){
  const ix=Math.floor(x),iy=Math.floor(y);
  let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)
       +(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;
 }
 function detailTexture(uri,tileX=1,tileY=1){
  const t=new B.Texture(uri,scene);t.uScale=tileX;t.vScale=tileY;t.anisotropicFilteringLevel=4;return t;
 }
 const panorama=detailTexture(portSurfaces.sky);panorama.vScale=-1;
 const dome=B.MeshBuilder.CreateSphere('港湾天幕',{diameter:300,segments:48,sideOrientation:B.Mesh.BACKSIDE},scene);
 const skyMat=new B.StandardMaterial('暮色',scene);skyMat.disableLighting=true;skyMat.emissiveTexture=panorama;
 dome.material=skyMat;dome.infiniteDistance=true;dome.applyFog=false;dome.isPickable=false;
 const environment=new B.EquiRectangularCubeTexture(portSurfaces.sky,scene,64);
 scene.environmentTexture=environment;scene.environmentIntensity=.72;
 const metalGrain=detailTexture(portSurfaces.metal);
 const paint=new B.DynamicTexture('波纹钢板',{width:512,height:256},scene,true);
 const pc=paint.getContext(), plate=pc.createImageData(512,256);
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const rib=Math.cos(x*Math.PI/10),edge=Math.min(x,y,511-x,255-y);
  const oxidation=noise(x*.035,y*.055)+.27*noise(x*.23,y*.23)+.28*Math.exp(-edge/13);
  const grime=noise(x*.22,y*.012)*28+noise(x*.024,y*.014)*20;
  const base=213+rib*23-grime+hash(x,y)*14;
  const rust=Math.max(0,Math.min(1,(oxidation-.89)*4));
  plate.data.set([base*(1-.20*rust),base*(1-.50*rust),base*(1-.66*rust),255],4*(y*512+x));
 }
 pc.putImageData(plate,0,0);pc.fillStyle='#cbc8aa';pc.font='bold 21px monospace';pc.fillText('FG  /  04',25,48);
 pc.font='11px monospace';pc.fillText('EAST TERMINAL',25,66);
 pc.fillStyle='#32393a';pc.fillRect(411,184,72,35);pc.fillStyle='#c9bc96';pc.fillRect(414,187,66,2);
 pc.font='10px monospace';pc.fillText('MAX  30 T',418,204);paint.update();
 const size=256;
 const roughness=new Uint8Array(size*size*4);
 for(let row=0;row<size;row++){
  for(let col=0;col<size;col++){
   const u=col/size,v=row/size,i=4*(row*size+col);
   const pools=.5+.25*Math.sin(23*u+2*Math.cos(17*v))+.25*Math.cos(31*v+3*Math.sin(13*u));
   const tracks=Math.exp(-Math.pow((Math.abs(u-.52)-.035)*140,2));
   const wet=Math.min(1,.78*pools+.30*tracks);
   roughness.set([255,Math.round(215-180*wet),0,255],i);
  }
 }
 const roadTexture=data=>B.RawTexture.CreateRGBATexture(data,size,size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 road.albedoTexture=detailTexture(portSurfaces.asphalt,12,9.6);
 road.albedoColor=new C(.60,.68,.73);
 road.bumpTexture=detailTexture(portSurfaces.asphaltNormal,12,9.6);
 road.bumpTexture.gammaSpace=false;road.bumpTexture.level=.35;road.metallicTexture=roadTexture(roughness);
 road.metallicTexture.gammaSpace=false;road.useRoughnessFromMetallicTextureAlpha=false;
 road.useRoughnessFromMetallicTextureGreen=true;road.useMetallnessFromMetallicTextureBlue=true;
 for(let z=-20;z<14;z+=4)block(0,.01,z,.14,.02,1.7,'#d3ad62');
 function container(x,z,color,y=0){
  const shell=block(x,y+1.5,z,5,3,8,color,{solid:y===0,dynamic:true});
  const steel=shell.material.clone('压型钢板 '+color);
  staticGroups.set(steel,[shell]);shell.material=steel;
  shell.material.diffuseTexture=paint;shell.material.specularColor=new C(.17,.21,.22);
  shell.material.specularPower=52;
  block(x,y+1.5,z-4.025,.055,2.83,.04,'#303c40');
  for(const edgeY of [.12,2.88])block(x,y+edgeY,z-4.045,4.97,.15,.09,color);
  for(const side of [-1,1]){
   for(const rodX of [.54,1.78]){
    const X=x+side*rodX;
    block(X,y+1.49,z-4.10,.064,2.68,.07,'#8f9290');
    for(const H of [.34,1.61,2.62])block(X,y+H,z-4.14,.145,.096,.073,'#535d61');
    block(X+side*.14,y+.94,z-4.17,.36,.052,.07,'#999990').rotation.z=side*.08;
   }
   for(const H of [.42,1.46,2.54])block(x+side*2.26,y+H,z-4.10,.31,.105,.09,'#687171');
   for(let i=-3.7;i<4;i+=.48)block(x+side*2.51,y+1.5,z+i,.11,2.76,.13,color);
   block(x+side*1.2,y+1.5,z-4.03,.09,2.85,.1,'#82908c');
   block(x+side*2.4,y+1.5,z-4.04,.13,2.9,.13,'#424e50');
  }

 }
 container(-5,-6,'#98583f');container(-5,-6,'#52767b',3);container(7,-5,'#456773');container(-9,6,'#607973');container(11,8,'#ae7050');
 for(const x of [-20,20])block(x,1.55,0,.4,3.1,42,'#53696b',{solid:true});
 block(0,1.55,-21,40,3.1,.4,'#53696b',{solid:true});
 // Open-front warehouse and recessed strip lighting.
 block(-13,2.1,16,11,4.2,.4,'#47565b',{solid:true});block(-18.5,2.1,12,.35,4.2,8,'#47565b',{solid:true});
 block(-13,4.25,12,11.4,.4,9,'#5a6768');block(-8,2.1,9,.3,4.2,.3,'#495659',{solid:true});
 // A hooded work light illuminates the radio case beside the open loading bay.
 const fixture=new V(-13.7,3.85,11), landing=new V(-11.7,.04,12.1);
 block(fixture.x,4.01,fixture.z,1.2,.26,.64,'#38484a');
 block(fixture.x,fixture.y,fixture.z,.95,.08,.48,'#ffbc73',{glow:true});
 const axis=fixture.subtract(landing), length=axis.length();
 axis.normalize();
 const workLight=new B.SpotLight('货箱照明',fixture,axis.scale(-1),Math.PI/3.2,3,scene);
 workLight.diffuse=C.FromHexString('#ffbf81');workLight.intensity=13;workLight.range=9;

 // One camera-facing sheet represents illuminated mist; the real spotlight lights surfaces.
 const haze=B.MeshBuilder.CreatePlane('仓库灯雾',{width:4.4,height:length},scene);
 haze.position.copyFrom(fixture.add(landing).scale(.5));haze.isPickable=false;
 const veil=new B.DynamicTexture('光束衰减',{width:128,height:128},scene,false);
 veil.hasAlpha=true;
 const brush=veil.getContext(), mist=brush.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const t=y/127, span=.18+.78*t, radial=Math.abs(x/63.5-1)/span;
  const density=Math.max(0,1-radial*radial);
  const fade=Math.min(1,t*14,(1-t)*10);
  mist.data.set([255,189,118,Math.round(67*density*density*fade*(1-.58*t))],4*(128*y+x));
 }
 brush.putImageData(mist,0,0);veil.update();
 const hazeMaterial=new B.StandardMaterial('暖灯薄雾',scene);
 hazeMaterial.disableLighting=true;hazeMaterial.backFaceCulling=false;
 hazeMaterial.emissiveColor=C.White();hazeMaterial.diffuseTexture=veil;
 hazeMaterial.useAlphaFromDiffuseTexture=true;hazeMaterial.alphaMode=B.Engine.ALPHA_ADD;
 haze.material=hazeMaterial;haze.rotationQuaternion=B.Quaternion.Identity();
 const side=new V(),face=new V(),toEye=new V();
 scene.onBeforeRenderObservable.add(()=>{
  camera.position.subtractToRef(haze.position,toEye);
  V.CrossToRef(axis,toEye,side);
  if(side.lengthSquared()<.000001)return;
  side.normalize();V.CrossToRef(side,axis,face);
  B.Quaternion.RotationQuaternionFromAxisToRef(side,axis,face,haze.rotationQuaternion);
 });
 // A single particle batch, confined to the amber shaft near the fixture.
 const dustSprite=new B.DynamicTexture('尘粒',32,scene,false);
 const dc=dustSprite.getContext(), glow=dc.createRadialGradient(16,16,0,16,16,16);
 glow.addColorStop(0,'rgba(255,238,203,.88)');glow.addColorStop(1,'rgba(255,228,181,0)');
 dc.fillStyle=glow;dc.fillRect(0,0,32,32);dustSprite.hasAlpha=true;dustSprite.update();
 const dust=new B.ParticleSystem('灯下浮尘',touch?20:42,scene);
 dust.particleTexture=dustSprite;dust.emitter=fixture.add(axis.scale(-.55));
 dust.minEmitBox=new V(-.19,-.04,-.15);dust.maxEmitBox=new V(.19,.04,.15);
 dust.direction1=axis.scale(-.5).add(new V(-.10,0,-.07));dust.direction2=axis.scale(-.5).add(new V(.10,0,.07));
 dust.minLifeTime=3;dust.maxLifeTime=5;dust.minSize=.012;dust.maxSize=.032;
 dust.emitRate=touch?4:8;dust.color1=new B.Color4(1,.83,.57,.6);dust.color2=new B.Color4(.9,.69,.45,.4);
 dust.colorDead=new B.Color4(.5,.4,.25,0);dust.start();
 // Warehouse shelving leaves a clear approach to the radio crate.
 for(const x of [-17,-14.6])for(const z of [13,14.1])
  block(x,1.2,z,.12,2.4,.12,'#586469',{solid:true});
 for(const y of [.45,1.45,2.35])block(-15.8,y,13.55,2.6,.12,1.28,'#536168');
 for(const x of [-16.5,-15.45])block(x,.83,13.55,.83,.65,.8,'#927554',{solid:true});
 const glowMat=new B.StandardMaterial('潮空气灯晕',scene);
 const halo=new B.DynamicTexture('灯晕衰减',128,scene,false),hc=halo.getContext();
 const grad=hc.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'rgba(255,237,181,.90)');grad.addColorStop(.09,'rgba(255,215,148,.52)');
 grad.addColorStop(.38,'rgba(255,178,99,.11)');grad.addColorStop(1,'rgba(255,159,77,0)');
 hc.fillStyle=grad;hc.fillRect(0,0,128,128);halo.hasAlpha=true;halo.update();
 glowMat.disableLighting=true;glowMat.diffuseTexture=halo;glowMat.emissiveColor=C.White();
 glowMat.useAlphaFromDiffuseTexture=true;glowMat.alphaMode=B.Engine.ALPHA_ADD;
 // Yard fixtures double as navigation landmarks along the silhouette.
 for(const [x,z] of [[-1.7,-3],[6.8,9],[-16,3]]){
  const haloCard=B.MeshBuilder.CreatePlane('灯晕',{size:1.5},scene);
  haloCard.position.set(x+.84,5.55,z-.16);haloCard.billboardMode=B.Mesh.BILLBOARDMODE_ALL;
  haloCard.material=glowMat;haloCard.isPickable=false;
  block(x,2.9,z,.10,5.8,.10,'#626c6c');
  block(x+.42,5.76,z,.94,.09,.09,'#556263');
  block(x+.84,5.67,z,.66,.15,.38,'#38494d');
  block(x+.84,5.58,z,.55,.045,.32,'#ffcb86',{glow:true});
 }
 const yardLight=new B.SpotLight('堆场钠灯',new V(-.86,5.5,-3),new V(-.11,-1,-.58),1.8,1.5,scene);
 yardLight.diffuse=C.FromHexString('#ffbc77');yardLight.intensity=4.5;yardLight.range=15;
 // Gantry cranes beyond the fence.
 for(const [x,z] of [[-14,30],[16,38],[-29,3]]){
  for(const offset of [-4,4]){
   block(x+offset,6,z,.75,12,.85,'#875f4e');
   block(x+offset,9,z+4,.45,7,.45,'#936d52').rotation.x=.8;
  }
  for(let j=-3;j<=3;j+=2){
   block(x+j,11.65,z+3,.16,2.1,.16,'#795a4a').rotation.z=.82;
  }
  block(x+4,12.75,z,.22,.25,.22,'#f18c57',{glow:true});
  block(x,12,z,11,1.1,1.2,'#a57654');block(x,12,z+4,.85,.85,16,'#a57654');block(x,9,z+10,.07,5,.07,'#58676a');block(x,6.4,z+10,2,.3,.3,'#62696a');
 }
 const quayEdge=14.4, deckStart=17.5, exit=new V(3,0,18.8);
 const harbour=B.MeshBuilder.CreateGround('泊位水面',{width:110,height:65},scene);
 harbour.position.set(0,-.94,38);
 const water=new B.PBRMaterial('海面波纹',scene);water.albedoColor=new C(.044,.105,.12);
 water.metallic=.44;water.roughness=.21;water.environmentIntensity=1.25;harbour.material=water;
 const rippleSize=128, normals=new Uint8Array(rippleSize*rippleSize*4);
 for(let y=0;y<rippleSize;y++)for(let x=0;x<rippleSize;x++){
  const u=x*Math.PI*2/rippleSize,v=y*Math.PI*2/rippleSize;
  const wave=Math.sin(v*9+1.8*Math.cos(u*2+v))+.6*Math.sin(v*15-2*u);
  normals.set([128+12*Math.sin(u*3+v*9),128+36*wave,244,255],4*(y*rippleSize+x));
 }
 water.bumpTexture=B.RawTexture.CreateRGBATexture(normals,rippleSize,rippleSize,scene,true,false);
 water.bumpTexture.uScale=12;water.bumpTexture.vScale=9;water.bumpTexture.level=.6;
 scene.onBeforeRenderObservable.add(()=>{water.bumpTexture.vOffset=(water.bumpTexture.vOffset+Math.min(engine.getDeltaTime(),100)*.000018)%1});
 // A low workboat alongside the quay, with a cabin on the port end.
 block(1,-.32,19,10.8,.95,3.4,'#263941');
 block(1,.16,19,10.8,.18,3.4,'#c49e68');
 block(-2.5,1,19,2.6,1.55,2.65,'#cfbda1',{solid:true});
 block(-2.5,1.28,17.65,2.25,.56,.06,'#34545c');
 block(-2.5,1.84,19,3,.17,2.95,'#455357');
 block(-2.5,2.65,19,.12,1.6,.12,'#625f53');
 block(-2.5,3.58,19,.6,.5,.6,'#52ff98',{glow:true});
 for(const x of [-4,0,2,4,6])block(x,.65,20.58,.08,.88,.08,'#bdb8a5');
 block(1,1.08,20.58,10,.08,.08,'#bdb8a5');
 block(3,.11,15.94,2.2,.12,3.25,'#a09477').rotation.x=-.073;
 for(const x of [1.92,4.08])block(x,.20,15.94,.10,.12,3.25,'#f2bd64').rotation.x=-.073;
 // One reusable line mesh gives the quay light drizzle without particle textures.
 const drops=Array.from({length:touch?56:96},(_,i)=>{
  const x=Math.sin(i*47.1)*19,z=Math.cos(i*31.7)*20,y=(i*.79)%10;
  return [new V(x,y,z),new V(x-.06,y+.35,z)];
 });
 const rain=B.MeshBuilder.CreateLineSystem('细雨',{lines:drops,updatable:true},scene);
 rain.color=new C(.48,.60,.65);rain.alpha=.4;rain.isPickable=false;
 scene.onBeforeRenderObservable.add(()=>{
  const fall=Math.min(engine.getDeltaTime()/1000,.12)*7;
  for(const [base,tip] of drops){base.y-=fall;if(base.y<0)base.y+=10;tip.y=base.y+.35}
  B.MeshBuilder.CreateLineSystem('细雨',{lines:drops,instance:rain},scene);
 });
 function sign(text,x,y,z,width){
  const tex=new B.DynamicTexture(text,{width:512,height:128},scene,false);tex.drawText(text,null,89,'bold 76px sans-serif','#e9dfc8','#34474a',true);
  const m=new B.StandardMaterial(text,scene);m.diffuseTexture=tex;m.emissiveColor=new C(.25,.25,.25);
  const p=B.MeshBuilder.CreatePlane(text,{width,height:width/4},scene);p.position.set(x,y,z);p.material=m;
 }
 sign('EXIT  04',-2.5,.72,17.64,2.2);sign('DOCK  04',-5,4.35,-10.1,4);sign('WAREHOUSE',-13,4.23,7.45,6);
 const reflectedColors=new Set(['#cfbda1','#34545c','#455357','#625f53','#52ff98','#ae7050']);
 const reflectedMeshes=[];
 const shadows=new B.ShadowGenerator(touch?512:1024,sun);
 shadows.usePoissonSampling=true;shadows.bias=.00035;shadows.normalBias=.025;shadows.setDarkness(.27);
 sun.shadowMinZ=1;sun.shadowMaxZ=115;sun.shadowFrustumSize=62;
 const shadowMap=shadows.getShadowMap();shadowMap.refreshRate=B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
 asphalt.receiveShadows=true;
 for(const [mat,group] of staticGroups){
  const mesh=B.Mesh.MergeMeshes(group,true,true);mesh.freezeWorldMatrix();mesh.receiveShadows=true;
  if(!mat.name.endsWith('true'))shadows.addShadowCaster(mesh);
  if(reflectedColors.has(mat.name.slice(0,7)))reflectedMeshes.push(mesh);
 }
 // An irregular alpha mask keeps both reflection modes inside the same puddle.
 const puddle=B.MeshBuilder.CreateGround('泊位积水',{width:6.8,height:10},scene);
 puddle.position.set(-.8,-.004,9);puddle.isPickable=false;
 const surface=new B.StandardMaterial('水膜',scene);puddle.material=surface;
 const stain=new B.DynamicTexture('水洼轮廓',256,scene,false);stain.hasAlpha=true;
 const ctx=stain.getContext(),pixels=ctx.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=(x-128)/128,v=(y-128)/128,i=(y*256+x)*4;
  const ripple=.07*Math.sin(21*v+7*u)+.09*Math.sin(12*u-9*v);
  const edge=Math.max(0,Math.min(1,(1-Math.hypot(u,v)+ripple)*6));
  const glint=Math.exp(-Math.pow((u+.12+.11*Math.sin(17*v))*4.6,2)-v*v*1.8);
  const stripe=.67+.19*Math.cos(y*.83+1.5*Math.sin(x*.17))+.14*Math.sin(y*.37+x*.05);
  pixels.data.set([28+16*glint,49+65*glint*stripe,55+46*glint*stripe,196*edge],i);
 }
 ctx.putImageData(pixels,0,0);stain.update();
 surface.diffuseTexture=stain;surface.useAlphaFromDiffuseTexture=true;surface.specularColor=new C(.17,.23,.24);
 surface.emissiveColor=new C(.12,.16,.14);
 const selector=$('reflections');
 selector.value=touch?'low':'high';
 try{const saved=localStorage.getItem('fogport.reflections');if(saved==='high'||saved==='low')selector.value=saved}catch{}
 let mirror;
 function applyReflection(){
  if(touch)engine.setHardwareScalingLevel(selector.value==='low'?1.5:1.15);
  if(selector.value==='high'){
   mirror=new B.MirrorTexture('泊位平面倒影',256,scene,false);
   mirror.mirrorPlane=new B.Plane(0,-1,0,puddle.position.y);
   mirror.renderList=reflectedMeshes;mirror.level=.65;surface.reflectionTexture=mirror;
  }else if(mirror){surface.reflectionTexture=null;mirror.dispose();mirror=null}
 }
 selector.onchange=()=>{applyReflection();try{localStorage.setItem('fogport.reflections',selector.value)}catch{}};
 applyReflection();
 // Soft contact shadows anchor raised objects on the wet concrete.
 const shadeMap=new B.DynamicTexture('接触阴影',64,scene,false);
 const sc=shadeMap.getContext(),blur=sc.createRadialGradient(32,32,4,32,32,31);
 blur.addColorStop(0,'rgba(7,14,17,.78)');blur.addColorStop(.62,'rgba(7,14,17,.46)');blur.addColorStop(1,'rgba(7,14,17,0)');
 sc.fillStyle=blur;sc.fillRect(0,0,64,64);shadeMap.hasAlpha=true;shadeMap.update();
 const shade=new B.StandardMaterial('地面遮蔽',scene);shade.diffuseTexture=shadeMap;shade.useAlphaFromDiffuseTexture=true;shade.disableLighting=true;
 function contact(x,z,w,d){
  const patch=B.MeshBuilder.CreateGround('遮蔽',{width:w,height:d},scene);
  patch.position.set(x,-.007,z);patch.material=shade;patch.isPickable=false;
 }
 for(const [x,z] of [[-5,-6],[7,-5],[-9,6],[11,8]])contact(x,z,9,12);
 // Shared chipped enamel texture; labels identify the actual contents at close range.
 const enamel=new B.DynamicTexture('货箱烤漆',256,scene,true);
 const ec=enamel.getContext(), coat=ec.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const edge=Math.min(x,255-x,y,255-y), grain=hash(x,y);
  const chip=edge<2+6*noise(x*.16,y*.16)&&grain>.24;
  const tone=grain*14+noise(x*.08,y*.06)*25;
  coat.data.set(chip?[101+tone,104+tone,97+tone,255]:[154+tone,103+tone*.8,43+tone*.55,255],4*(256*y+x));
 }
 ec.putImageData(coat,0,0);enamel.update();
 const finishPaint=new B.StandardMaterial('磨损琥珀漆',scene);
 finishPaint.diffuseTexture=enamel;finishPaint.specularColor=new C(.22,.20,.17);
 const crates=[[0,-12,'电芯',65],[-12,12,'电台',220],[14,0,'镜片',120]].map(([x,z,name,value],index)=>{
  const root=new B.TransformNode('物资箱 '+name,scene);root.position.set(x,0,z);
  solids.push([x-.675,x+.675,z-.5,z+.5]);
  function piece(parent,px,py,pz,w,h,d,color){
   const m=block(px,py,pz,w,h,d,color,{dynamic:true});m.parent=parent;
   m.receiveShadows=true;if(color==='#ce9147')m.material=finishPaint;
   return m;
  }
  piece(root,0,.19,0,1.35,.35,1,'#344045');
  for(const dz of [-.46,.46])piece(root,0,.59,dz,1.35,.83,.08,'#ce9147');
  for(const dx of [-.63,.63])piece(root,dx,.59,0,.09,.83,.88,'#ce9147');
  const hinge=new B.TransformNode('箱盖铰链 '+name,scene);hinge.parent=root;hinge.position.set(0,1,.48);
  piece(hinge,0,.057,-.48,1.38,.114,1.02,'#ce9147');
  piece(hinge,0,-.01,-.48,1.20,.018,.83,'#495251');
  for(const dx of [-.55,.55]){
   piece(hinge,dx,.119,-.48,.069,.016,1.02,'#566365');
   piece(root,dx,.86,-.513,.10,.23,.043,'#566365');
   piece(root,dx,.89,-.54,.064,.043,.025,'#b5b3a6');
  }
  const tagTex=new B.DynamicTexture('箱签 '+name,{width:256,height:96},scene,true);
  const pen=tagTex.getContext();pen.fillStyle='#e3d5ae';pen.fillRect(0,0,256,96);
  pen.fillStyle='#283336';pen.font='bold 36px sans-serif';pen.fillText(name,10,43);
  pen.font='18px monospace';pen.fillText('FG-04 / 00'+(index+1),10,77);
  for(let k=0;k<15;k++)pen.fillRect(175+k*4,16,1+hash(k,3)*2,60);
  tagTex.update();const tag=B.MeshBuilder.CreatePlane('货物标签',{width:.53,height:.20},scene);
  tag.parent=root;tag.position.set(0,.66,-.506);
  const label=new B.StandardMaterial('纸签 '+name,scene);label.diffuseTexture=tagTex;tag.material=label;
  contact(x,z,2.5,2.1);return{root,hinge,name,value,taken:false};
 });
 const guards=[[4,5],[-13,5]].map(([x,z])=>{
  const body=block(x,.93,z,.85,1.35,.64,'#505952',{dynamic:true});
  const head=block(0,.89,0,.55,.53,.55,'#aa6651',{dynamic:true});head.parent=body;
  const visor=block(0,.92,-.285,.48,.11,.04,'#ff865c',{dynamic:true,glow:true});visor.parent=body;
  return{body,head,visor,x,z,hp:3,cool:1};
 });
 // Local first-person equipment, excluded from all world interaction rays.
 const rig=new B.TransformNode('手持装备',scene);rig.parent=camera;rig.setEnabled(false);
 rig.position.set(.155,-.145,.34);rig.rotation.y=-.065;
 const equipmentParts=[];
 const finishes=new Map();
 function equipmentFinish(color,metallic=.68){
  const key=color+metallic;if(finishes.has(key))return finishes.get(key);
  const m=new B.PBRMaterial('装备表面 '+color,scene);
  m.albedoColor=C.FromHexString(color);m.albedoTexture=metalGrain;
  m.metallic=metallic;m.roughness=metallic>.5 ? .39 : .76;
  finishes.set(key,m);return m;
 }
 // Bevelled cross sections catch a moving rim highlight when the camera turns.
 function part(x,y,z,w,h,d,color){
  const r=Math.min(w,h,d)*.18,paths=[];
  for(const [depth,inset] of [[-d/2,.85*r],[-d/2+r,0],[d/2-r,0],[d/2,.85*r]]){
   const W=w/2-inset,H=h/2-inset,k=Math.min(r,W*.65,H*.65);
   paths.push([[-W+k,-H],[-W,-H+k],[-W,H-k],[-W+k,H],[W-k,H],[W,H-k],[W,-H+k],[W-k,-H]].map(([a,b])=>new V(a,b,depth)));
  }
  paths.unshift(paths[0].map(()=>new V(0,0,-d/2)));paths.push(paths[paths.length-1].map(()=>new V(0,0,d/2)));
  const m=B.MeshBuilder.CreateRibbon('装备构件',{pathArray:paths,closePath:true,sideOrientation:B.Mesh.DOUBLESIDE},scene);
  m.position.set(x,y,z);m.material=equipmentFinish(color);m.parent=rig;m.isPickable=false;m.renderingGroupId=1;equipmentParts.push(m);return m;
 }
 function glovePad(x,y,z,w,h,d,color,tilt=0){
  const m=B.MeshBuilder.CreateSphere('手套',{diameter:1,segments:12},scene);
  m.parent=rig;m.position.set(x,y,z);m.scaling.set(w,h,d);m.rotation.z=tilt;
  m.material=equipmentFinish(color,.06);m.renderingGroupId=1;m.isPickable=false;equipmentParts.push(m);
 }
 part(0,0,0,.098,.085,.29,'#59636a');
 part(0,.041,.035,.078,.014,.24,'#7e8586');
 part(0,-.006,.19,.074,.068,.18,'#656c6d');
 part(0,-.007,.30,.045,.045,.11,'#424d50');
 part(.051,-.003,.036,.005,.027,.076,'#d3ac62');
 for(let j=0;j<7;j++)part(0,.035,.105+j*.023,.081,.015,.012,'#454f50');
 for(const x of [-.028,.028])part(x,.061,.055,.011,.048,.017,'#4d585a');
 part(0,.084,.055,.065,.012,.018,'#647074');
 // Padded knuckles and fingers wrap the near-field grip.
 glovePad(-.059,-.064,.11,.096,.108,.157,'#625947',-.42);
 glovePad(.034,-.081,-.052,.105,.126,.15,'#504e40',.22);
 for(let i=0;i<4;i++){
  glovePad(-.042,-.024-i*.009,.153-i*.029,.083,.038,.032,'#756a53',-.35);
  glovePad(.057,-.055-i*.009,-.007-i*.025,.049,.034,.026,'#635b4e',.25);
 }
 part(-.077,-.094,.086,.069,.039,.089,'#394549').rotation.z=-.48;
 // Bake the rigid accessory pieces into two draws. Vertex tint preserves each finish.
 for(const metal of [true,false]){
  const pieces=equipmentParts.filter(m=>(m.material.metallic>.5)===metal);
  for(const m of pieces){
   m.parent=null;
   const c=m.material.albedoColor,colors=new Float32Array(4*m.getTotalVertices());
   for(let j=0;j<colors.length;j+=4)colors.set([c.r,c.g,c.b,1],j);
   m.setVerticesData(B.VertexBuffer.ColorKind,colors);
   m.material=equipmentFinish('#ffffff',metal ? .68 : .06);
   m.material.maxSimultaneousLights=2;
  }
  const baked=B.Mesh.MergeMeshes(pieces,true,true);baked.parent=rig;baked.renderingGroupId=1;baked.isPickable=false;
 }
 const flash=part(0,-.007,.375,.026,.03,.065,'#ffe49a');
 flash.material=material('#ffcd75',true);flash.setEnabled(false);
 let savings=0;try{savings=Number(localStorage.getItem('fogport.credits'))||0}catch{}
 let active=false,hp=100,bag=0,time=105,hold=0,elapsed=0,cool=0,msg='',msgTime=0,hurt=0;
 const keys=new Set(),walk={x:0,y:0};let stick=null,look=null,lastX=0,lastY=0,firing=false;
 function bank(){ $('balance').textContent='仓库余额　'+savings }
 function clear(){keys.clear();walk.x=walk.y=0;stick=look=null;firing=false;$('pad').firstElementChild.style.transform=''}
 // Start audio from the embark button gesture for mobile browsers.
 let audio, motor, volume;
 function motorVolume(level){
  if(volume)volume.gain.setTargetAtTime(level,audio.currentTime,.15);
 }
 function begin(){
  if(!audio&&window.AudioContext){
   try{
    audio=new AudioContext();motor=audio.createOscillator();volume=audio.createGain();
    motor.type='triangle';motor.frequency.value=67;volume.gain.value=0;
    motor.connect(volume);volume.connect(audio.destination);motor.start();
   }catch{volume=null}
  }
  audio?.resume().catch(()=>{});motorVolume(0);
  clear();rig.setEnabled(true);flash.setEnabled(false);active=true;hp=100;bag=0;time=105;hold=elapsed=cool=hurt=0;msgTime=0;
  camera.position.set(0,1.65,-17);camera.rotation.set(.07,0,0);
  for(const c of crates){c.taken=false;c.hinge.rotation.x=0}
  for(const g of guards){g.body.setEnabled(true);g.hp=3;g.cool=1.25}
  $('panel').hidden=true;$('game').hidden=false;
  if(!touch)canvas.requestPointerLock?.()?.catch?.(()=>{});
 }
 function finish(win){
  active=false;rig.setEnabled(false);motorVolume(0);clear();if(document.pointerLockElement)document.exitPointerLock();
  let note='';if(win){savings+=bag;try{localStorage.setItem('fogport.credits',savings)}catch{note='（余额仅在本页保留）'}}
  $('title').textContent=win?'成功撤离':'行动失败';$('brief').textContent=win?(bag?'带出'+crates.filter(c=>c.taken).map(c=>c.name+'（'+c.value+'）').join('、')+'，合计 '+bag:'本次空载返航')+note:'本局物资遗失。';
  bank();$('start').textContent='再次入港 →';$('panel').hidden=false;$('game').hidden=true;$('hurt').style.opacity=0;
 }
 function sight(){const ray=camera.getForwardRay(55);return scene.pickWithRay(ray,m=>m.isEnabled()&&m.isPickable)}
 function target(hit){return hit?.hit&&hit.distance<3.4&&crates.find(c=>!c.taken&&hit.pickedMesh.isDescendantOf(c.root))}
 function loot(){if(!active)return;const c=target(sight());if(!c)return;c.taken=true;bag+=c.value;msg='获得'+c.name+'　+'+c.value;msgTime=2}
 function shoot(){
  if(!active||cool>0)return;cool=.22;const hit=sight();
  const g=guards.find(g=>g.hp>0&&[g.body,g.head,g.visor].includes(hit?.pickedMesh));
  if(g&&--g.hp===0)g.body.setEnabled(false);
  $('reticle').style.background=g?'#ff7556':'#ffc582';$('reticle').style.scale='2.4';
 }
 function onDeck(x,z){return x>=-4&&x<=6&&z>=deckStart&&z<=20.35}
 function free(x,z){
  if(z>quayEdge && !(x>=2.08&&x<=3.92&&z<deckStart) && !onDeck(x,z))return false;
  return solids.every(([a,b,c,d])=>x+.33<a||x-.33>b||z+.33<c||z-.33>d)}
 function update(dt){
  const pos=camera.position,yaw=camera.rotation.y;elapsed+=dt;time-=dt;cool-=dt;msgTime-=dt;hurt=Math.max(0,hurt-dt*2.6);
  const a=walk.x+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),b=-walk.y+Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  const step=4.4*Math.min(dt,.1)/Math.max(1,Math.hypot(a,b));
  const x=pos.x+(a*Math.cos(yaw)+b*Math.sin(yaw))*step,z=pos.z+(b*Math.cos(yaw)-a*Math.sin(yaw))*step;
  if(free(x,pos.z))pos.x=x;if(free(pos.x,z))pos.z=z;
  pos.y=1.65+.25*Math.max(0,Math.min(1,(pos.z-quayEdge)/(deckStart-quayEdge)));
  if(firing)shoot();
  const kick=Math.max(0,cool-.13)/.09;
  rig.position.z=.34-.032*kick;
  rig.position.y=-.145+Math.min(1,Math.hypot(a,b))*.003*Math.sin(elapsed*9);
  rig.rotation.x=-.055*kick;flash.setEnabled(cool>.17);
  if(cool<.12){$('reticle').style.scale='1';$('reticle').style.background='white'}
  for(const g of guards){if(!g.hp)continue;g.body.position.x=g.x+Math.sin(elapsed*.75)*1.3;g.cool-=dt;
   const origin=g.body.position.add(new V(0,.47,0)),delta=pos.subtract(origin),distance=delta.length();
   if(distance<8&&g.cool<=0){g.cool=1.4;const obstruction=scene.pickWithRay(new B.Ray(origin,delta.normalize(),distance),m=>m.isPickable&&m.isEnabled()&&m!==g.body&&m.parent!==g.body);
    if(!obstruction?.hit){hp=Math.max(0,hp-9);hurt=1}}
  }
  if(time<=0||hp<=0)return finish(false);
  const dist=Math.hypot(pos.x-exit.x,pos.z-exit.z);const boarded=onDeck(pos.x,pos.z);
  if(boarded !== (hold>0))motorVolume(boarded ? .08 : 0);
  hold=boarded?hold+dt:0;if(hold>=3)return finish(true);
  for(const box of crates)if(box.taken)box.hinge.rotation.x=Math.min(1.84,box.hinge.rotation.x+dt*4.8);
  const c=target(sight());$('take').hidden=!c;
  $('hint').textContent=hold?'船长：收到，准备离港　'+(3-hold).toFixed(1)+' 秒':c?(touch?'点击搜刮':'E 搜刮')+' · '+c.name:msgTime>0?msg:'';
  $('stats').textContent='生命 '+hp+'　背包 '+bag+'　'+Math.ceil(time)+'s';$('route').textContent='撤离艇 '+Math.round(dist)+' m';
  $('hurt').style.opacity=hurt;
 }
 function turn(dx,dy){camera.rotation.y+=dx*.004;camera.rotation.x=Math.max(-1.3,Math.min(1.3,camera.rotation.x+dy*.004))}
 window.addEventListener('keydown',e=>{if(active){keys.add(e.code);if(e.code==='KeyE')loot()}});
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 const pad=$('pad');function move(e){const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,n=Math.max(30,Math.hypot(x,y));walk.x=x/n;walk.y=y/n;pad.firstElementChild.style.transform='translate('+walk.x*20+'px,'+walk.y*20+'px)'}
 pad.onpointerdown=e=>{if(stick!==null)return;stick=e.pointerId;pad.setPointerCapture(stick);move(e)};pad.onpointermove=e=>{if(stick===e.pointerId)move(e)};
 pad.onlostpointercapture=()=>{stick=null;walk.x=walk.y=0;pad.firstElementChild.style.transform=''};
 canvas.onpointerdown=e=>{if(!active||look!==null)return;
  if(e.pointerType==='mouse'){shoot();if(!document.pointerLockElement)canvas.requestPointerLock?.()?.catch?.(()=>{})}
  look=e.pointerId;lastX=e.clientX;lastY=e.clientY;if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{if(active&&!document.pointerLockElement&&look===e.pointerId){turn(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY}};
 document.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY)});
 window.addEventListener('pointerup',e=>{if(look===e.pointerId)look=null});canvas.onpointercancel=()=>look=null;
 $('fire').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);firing=true;shoot()};$('fire').onlostpointercapture=()=>firing=false;
 $('take').onpointerdown=e=>{if(e.pointerType==='touch'){e.preventDefault();loot()}};$('take').onclick=loot;$('start').onclick=begin;
 camera.position.set(-1,2,-18.5);camera.setTarget(new V(0,3,8));
 bank();$('start').textContent='进入码头 →';$('start').disabled=false;
 window.addEventListener('resize',()=>engine.resize());
 engine.runRenderLoop(()=>{if(active&&!document.hidden)update(Math.min(.25,engine.getDeltaTime()/1000));scene.render()});
}
