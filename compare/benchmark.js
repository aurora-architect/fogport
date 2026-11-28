const $=id=>document.getElementById(id), canvas=$('view'),choice=$('choice'),run=$('run');
const engineName=new URLSearchParams(location.search).get('engine')==='babylon'?'babylon':'three';
choice.value=engineName;
choice.onchange=()=>location.assign('?engine='+choice.value);
const modelUrl=new URL('./quay.glb',import.meta.url).href;
const pixelRatio=1, duration=120, fov=63;
const path=[
 [0,1.65,-17,0,.98,-12],[-2,1.65,-13,0,.72,-12],[-1.8,1.65,-7,1,2,4],
 [0,1.65,4,5,2.3,11],[3,1.65,11.6,12,1.05,12],[9,1.65,11.6,12,.9,12],
 [9,1.65,11.6,-3,1.5,17],[1,1.65,13,-2.5,1,19],[-3,1.65,14,-3,.8,19],[-3,1.9,18,2.5,2.5,19]
];
function pose(time){
 const segment=time/40*(path.length-1),i=Math.min(path.length-2,Math.floor(segment)),t=segment-i;
 const u=t*t*(3-2*t);return path[i].map((v,k)=>v+(path[i+1][k]-v)*u);
}
function loadScript(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>fail(Error('引擎载入失败'));document.head.append(s)})}
async function three(){
 const T=await import('./vendor/three.module.js'),{GLTFLoader}=await import('./vendor/GLTFLoader.js');
 const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(pixelRatio);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#465961');scene.fog=new T.FogExp2('#465961',.018);
 scene.add(new T.HemisphereLight(0xd3e1ee,0x817565,.8));
 const sun=new T.DirectionalLight(0xffddaf,1.65);
 sun.position.set(32,26,10);scene.add(sun,sun.target);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:1,far:115});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(512,512);sun.shadow.bias=-.00035;
 const gltf=await new GLTFLoader().loadAsync(modelUrl);scene.add(gltf.scene);
 gltf.scene.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 const cam=new T.PerspectiveCamera(fov,1,.07,180);
 return {resize(w,h){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()},render([x,y,z,a,b,c]){cam.position.set(x,y,z);cam.lookAt(a,b,c);renderer.render(scene,cam)}};
}
async function babylon(){
 await loadScript('../vendor/babylon.js');await loadScript('./vendor/babylonjs.loaders.min.js');
 const B=window.BABYLON,engine=new B.Engine(canvas,true);engine.setHardwareScalingLevel(1/pixelRatio);
 const s=new B.Scene(engine);s.useRightHandedSystem=true;
 const color=B.Color3.FromHexString('#465961');s.clearColor=new B.Color4(color.r,color.g,color.b,1);s.fogColor=color;s.fogMode=B.Scene.FOGMODE_EXP2;s.fogDensity=.018;
 const light=new B.HemisphericLight('天光',B.Vector3.Up(),s);light.diffuse=B.Color3.FromHexString('#d3e1ee');light.groundColor=B.Color3.FromHexString('#817565');light.intensity=.8;
 const sun=new B.DirectionalLight('主光',new B.Vector3(-32,-26,-10).normalize(),s);sun.position.set(32,26,10);sun.diffuse=B.Color3.FromHexString('#ffddaf');sun.intensity=1.65;
 sun.shadowFrustumSize=62;sun.shadowMinZ=1;sun.shadowMaxZ=115;
 const shadows=new B.ShadowGenerator(512,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.00035;
 const result=await B.SceneLoader.ImportMeshAsync('', './','quay.glb',s);
 for(const m of result.meshes)if(m.getTotalVertices()){m.receiveShadows=true;shadows.addShadowCaster(m,false)}
 const cam=new B.FreeCamera('视角',B.Vector3.Zero(),s);cam.fov=fov*Math.PI/180;cam.minZ=.07;cam.maxZ=180;
 await s.whenReadyAsync();
 return {resize(w,h){engine.setSize(w,h)},render([x,y,z,a,b,c]){cam.position.set(x,y,z);cam.setTarget(new B.Vector3(a,b,c));s.render()}};
}
let samples=[],elapsed=0,last=0,playing=false;
const storageKey='fogport.renderCompare.v1';
let history={};try{history=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
function showHistory(){ $('history').textContent=Object.entries(history).map(([engine,r])=>engine+' · '+r).join('　｜　') }
showHistory();
try{
 const view=await (engineName==='three'?three():babylon());
 function reset(){playing=false;last=elapsed=0;samples=[];$('progress').value=0;run.textContent='开始 120 秒测试'}
 function resize(){reset();view.resize(canvas.clientWidth,canvas.clientHeight);view.render(pose(0));$('readout').textContent='堆场 → 仓库 → 撤离艇 · 同一路线循环三次'}
 resize();window.addEventListener('resize',resize);run.disabled=false;
 document.addEventListener('visibilitychange',()=>{last=0});
 run.onclick=()=>{if(playing){resize();return}reset();playing=true;run.textContent='取消测试'};
 function frame(t){
  requestAnimationFrame(frame);if(!playing||document.hidden)return;
  if(last){const dt=t-last;samples.push(dt);elapsed+=dt/1000}last=t;
  view.render(pose(elapsed%40));$('progress').value=elapsed;
  if(samples.length%15===0)$('readout').textContent=Math.floor(elapsed)+' / 120 秒　'+canvas.width+' × '+canvas.height;
  if(elapsed>=duration){
   samples.sort((a,b)=>a-b);const q=p=>samples[Math.ceil(p*samples.length)-1].toFixed(1);
   history[choice.options[choice.selectedIndex].text]=canvas.width+'×'+canvas.height+' · 中位 '+q(.5)+' ms · P95 '+q(.95)+' ms';
   try{localStorage.setItem(storageKey,JSON.stringify(history))}catch{}showHistory();
   playing=false;run.textContent='重新测试';$('readout').textContent='测试完成 · 帧时间越低越流畅';
  }
 }requestAnimationFrame(frame);
}catch(e){$('readout').textContent='启动失败：'+e.message;console.error(e)}
