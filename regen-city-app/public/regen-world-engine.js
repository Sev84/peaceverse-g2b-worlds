import {addDigitalMonitors} from './digital-monitors.mjs';
import {createXRSessionController,selectXRReferenceSpace} from './xr-session.mjs';
import {createXRFeedback} from './xr-feedback.mjs';
import {L} from './i18n.mjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {blocked,moveWithCollision,groundHeight} from './movement.mjs';

export async function createRegenWorld(host,callbacks,config={}){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.12;
 renderer.domElement.style.touchAction='none';
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 renderer.xr.enabled=true;

 const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()||4);
 const scene=new THREE.Scene();
 scene.background=new THREE.Color('#bfd9e2');
 scene.fog=new THREE.Fog('#c8dfe6',105,310);

 // 360° photographic sky dome for atmospheric realism
 let skyTex=null;
 const texLoader=new THREE.TextureLoader();
 texLoader.load('./assets/hdri/sunset-sky-360.jpg',tex=>{
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.mapping=THREE.EquirectangularReflectionMapping;
  skyTex=tex;
  scene.background=tex;
 },undefined,()=>{});

 const pmrem=new THREE.PMREMGenerator(renderer);
 scene.environment=pmrem.fromScene(new RoomEnvironment(),.1).texture;
 scene.environmentIntensity=.52;
 pmrem.dispose();

 const sun=new THREE.DirectionalLight('#fff0d2',2.65);
 sun.position.set(-28,40,-20);
 sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:1,far:120});
 sun.shadow.normalBias=.025;
 sun.shadow.bias=-.00008;
 scene.add(sun);
 scene.add(new THREE.HemisphereLight('#d4e8f0','#4f6b3e',1.75));

 // Procedural seamless PBR ground textures (no external downloads, instant crisp rendering)
 function makeSeededRand(seed=42){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
 }

 function createCobblestonePBR(){
  const size=512;
  const colC=document.createElement('canvas');colC.width=colC.height=size;
  const bumpC=document.createElement('canvas');bumpC.width=bumpC.height=size;
  const ctx=colC.getContext('2d');
  const bctx=bumpC.getContext('2d');
  const rand=makeSeededRand(202701);
  // Warm dark sandy mortar bed so interlocking paving stones pop clearly
  ctx.fillStyle='#5c4d3e';ctx.fillRect(0,0,size,size);
  bctx.fillStyle='#202020';bctx.fillRect(0,0,size,size);
  const rows=8,cols=6,rowH=size/rows,colW=size/cols;
  const palette=['#c4a682','#b39470','#d0b796','#a48563','#bc9d78','#c8ad8b','#ab8e6c','#b89c7b'];
  for(let r=0;r<rows;r++){
   const off=(r%2)*(colW*0.5);
   for(let c=-1;c<=cols;c++){
    const pad=4.8;
    const x=c*colW+off+pad;
    const y=r*rowH+pad;
    const w=colW-pad*2;
    const h=rowH-pad*2;
    const rad=9;
    const base=palette[Math.floor(rand()*palette.length)];
    drawRoundedRect(ctx,x,y,w,h,rad);
    ctx.fillStyle=base;ctx.fill();
    const g=ctx.createLinearGradient(x,y,x+w,y+h);
    const shade=rand()*0.09;
    g.addColorStop(0,`rgba(255,244,222,${(0.16+shade).toFixed(3)})`);
    g.addColorStop(1,`rgba(72,54,36,${(0.22+rand()*0.1).toFixed(3)})`);
    drawRoundedRect(ctx,x,y,w,h,rad);
    ctx.fillStyle=g;ctx.fill();
    ctx.lineWidth=1.8;ctx.strokeStyle='rgba(255,242,216,0.28)';ctx.stroke();
    for(let s=0;s<18;s++){
     const sx=x+4+rand()*(w-8),sy=y+4+rand()*(h-8);
     ctx.fillStyle=rand()>0.5?'rgba(255,248,232,0.22)':'rgba(68,50,34,0.24)';
     ctx.fillRect(sx,sy,2.2,2.2);
    }
    const bh=Math.round(180+rand()*60);
    drawRoundedRect(bctx,x+1,y+1,w-2,h-2,rad);
    bctx.fillStyle=`rgb(${bh},${bh},${bh})`;bctx.fill();
   }
  }
  const map=new THREE.CanvasTexture(colC);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=maxAniso;
  const bumpMap=new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;bumpMap.anisotropy=maxAniso;
  return new THREE.MeshStandardMaterial({
   name:'Warm Cobblestone Paving',
   map,bumpMap,bumpScale:0.08,
   roughness:0.88,metalness:0.02,
   envMapIntensity:0.42
  });
 }

 function createGrassLawnPBR(repeatX=1,repeatY=1){
  const size=512;
  const colC=document.createElement('canvas');colC.width=colC.height=size;
  const bumpC=document.createElement('canvas');bumpC.width=bumpC.height=size;
  const ctx=colC.getContext('2d');
  const bctx=bumpC.getContext('2d');
  const rand=makeSeededRand(70709);
  ctx.fillStyle='#4b8234';ctx.fillRect(0,0,size,size);
  bctx.fillStyle='#808080';bctx.fillRect(0,0,size,size);
  for(let p=0;p<52;p++){
   const px=rand()*size,py=rand()*size,pr=28+rand()*68;
   const g=ctx.createRadialGradient(px,py,2,px,py,pr);
   const warm=rand()>0.45;
   g.addColorStop(0,warm?'rgba(118,172,62,0.36)':'rgba(48,104,40,0.36)');
   g.addColorStop(1,'rgba(75,130,52,0)');
   ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
  }
  const tones=['#3e722c','#4e8a36','#62a040','#72b049','#356225','#5b963b'];
  for(let i=0;i<5600;i++){
   const x=rand()*size,y=rand()*size,len=4+rand()*10,ang=-Math.PI/2+(rand()-0.5)*0.9;
   ctx.strokeStyle=tones[Math.floor(rand()*tones.length)];
   ctx.lineWidth=1+rand()*1.1;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);ctx.stroke();
   const bv=Math.round(115+rand()*120);
   bctx.strokeStyle=`rgb(${bv},${bv},${bv})`;
   bctx.beginPath();bctx.moveTo(x,y);bctx.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);bctx.stroke();
  }
  for(let f=0;f<55;f++){
   const fx=rand()*size,fy=rand()*size;
   ctx.fillStyle=rand()>0.3?'rgba(246,244,218,0.7)':'rgba(247,219,122,0.7)';
   ctx.beginPath();ctx.arc(fx,fy,1.4+rand()*1.4,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(colC);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(repeatX,repeatY);map.anisotropy=maxAniso;
  const bumpMap=new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;bumpMap.repeat.set(repeatX,repeatY);bumpMap.anisotropy=maxAniso;
  return new THREE.MeshStandardMaterial({
   name:'Landscaped Grass Lawn',
   map,bumpMap,bumpScale:0.055,
   roughness:0.95,metalness:0.0,
   envMapIntensity:0.28
  });
 }

 function createRainGardenMulchPBR(){
  const size=256;
  const colC=document.createElement('canvas');colC.width=colC.height=size;
  const ctx=colC.getContext('2d');
  const rand=makeSeededRand(9911);
  ctx.fillStyle='#5c452d';ctx.fillRect(0,0,size,size);
  const tones=['#6e5235','#4a3622','#7d5f40','#8a755b','#5b4630'];
  for(let i=0;i<900;i++){
   const x=rand()*size,y=rand()*size,w=3+rand()*7,h=2+rand()*4;
   ctx.fillStyle=tones[Math.floor(rand()*tones.length)];
   ctx.save();ctx.translate(x,y);ctx.rotate(rand()*Math.PI);ctx.fillRect(-w/2,-h/2,w,h);ctx.restore();
  }
  for(let p=0;p<80;p++){
   ctx.fillStyle=rand()>0.5?'#9b8e78':'#7e7463';
   ctx.beginPath();ctx.arc(rand()*size,rand()*size,2+rand()*3.5,0,Math.PI*2);ctx.fill();
  }
  const map=new THREE.CanvasTexture(colC);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=maxAniso;
  return new THREE.MeshStandardMaterial({
   name:'Rain Garden Mulch & Pebbles',
   map,roughness:0.96,metalness:0.0
  });
 }

 function applyWorldBoxUVs(geometry,tileMeters){
  if(!geometry?.attributes?.position)return;
  const pos=geometry.attributes.position;
  const norm=geometry.attributes.normal;
  const uvs=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const nx=norm?Math.abs(norm.getX(i)):0;
   const ny=norm?Math.abs(norm.getY(i)):1;
   const nz=norm?Math.abs(norm.getZ(i)):0;
   if(ny>=nx&&ny>=nz){uvs[i*2]=x/tileMeters;uvs[i*2+1]=z/tileMeters;}
   else if(nx>=nz){uvs[i*2]=z/tileMeters;uvs[i*2+1]=y/tileMeters;}
   else{uvs[i*2]=x/tileMeters;uvs[i*2+1]=y/tileMeters;}
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
 }

 const horizonGrassMat=createGrassLawnPBR(160,160);
 const horizon=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),horizonGrassMat);
 horizon.rotation.x=-Math.PI/2;
 horizon.position.y=-.12;
 horizon.receiveShadow=true;
 scene.add(horizon);

 const world=new THREE.Group();
 scene.add(world);

 // Subtle shimmering canal water surface overlays along the X/Z canals
 const waterMat=new THREE.MeshStandardMaterial({
  color:'#2d8ea8',
  roughness:0.16,
  metalness:0.32,
  envMapIntensity:1.5,
  transparent:true,
  opacity:0.84
 });
 const canalNS=new THREE.Mesh(new THREE.PlaneGeometry(6.4,66),waterMat);
 canalNS.rotation.x=-Math.PI/2;
 canalNS.position.set(0,0.06,-1);
 canalNS.receiveShadow=true;
 world.add(canalNS);
 const canalEW=new THREE.Mesh(new THREE.PlaneGeometry(72,6.4),waterMat);
 canalEW.rotation.x=-Math.PI/2;
 canalEW.position.set(0,0.065,0);
 canalEW.receiveShadow=true;
 world.add(canalEW);

 const meta=await (await fetch(config.metadataURL||'./assets/regen-metadata.json')).json();
 if(!meta.galleries){
  meta.galleries=(meta.topicHotspots||[]).map((h,i)=>({
   ...h,
   monthIndex:i,
   entry:h.viewPosition,
   subtitle:config.topics?.[i]?.title||h.title
  }));
 }
 meta.uploadSlots ||= [];

 const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.06,700);
 camera.rotation.order='YXZ';
 const rig=new THREE.Group();
 rig.add(camera);
 scene.add(rig);

 const orbit=new OrbitControls(camera,renderer.domElement);
 orbit.enabled=false;
 orbit.enableDamping=true;
 orbit.enableZoom=true;
 orbit.enablePan=true;
 orbit.zoomSpeed=1.15;
 orbit.maxDistance=145;
 orbit.minDistance=8;
 orbit.minPolarAngle=0.05;
 orbit.maxPolarAngle=Math.PI*.48;
 let lastWalkPose=null;
 let walkZoomOutAccum=0;

 const loader=new GLTFLoader();
 const gltf=await loader.loadAsync(
  config.modelURL||'./assets/regen-world.glb',
  ev=>callbacks.status?.(ev.total?L('Dünya yükleniyor · %')+Math.round(ev.loaded/ev.total*100):L('Dünya yükleniyor…'))
 );
 const cobbleMat=createCobblestonePBR();
 const lawnMat=createGrassLawnPBR(1,1);
 const mulchMat=createRainGardenMulchPBR();
 const model=gltf.scene;
 model.traverse(o=>{
  if(o.isMesh){
   o.castShadow=true;
   o.receiveShadow=true;
   const mName=String(o.material?.name||'');
   o.geometry.computeBoundingBox();
   const bb=o.geometry.boundingBox;
   const height=bb?(bb.max.y-bb.min.y):99;
   const isFlatGround=bb&&height<1.35&&bb.max.y<1.5;
   if(mName==='Pale promenade concrete'||(mName==='Ivory mineral cladding'&&isFlatGround)){
    applyWorldBoxUVs(o.geometry,3.2);
    o.material=cobbleMat;
    o.castShadow=false;
   }else if(mName==='Biodiversity landscape'){
    applyWorldBoxUVs(o.geometry,4.6);
    o.material=lawnMat;
    o.castShadow=false;
   }else if(mName==='Rain-garden substrate'){
    applyWorldBoxUVs(o.geometry,2.4);
    o.material=mulchMat;
    o.castShadow=false;
   }else if(o.material?.map){
    o.material.map.anisotropy=maxAniso;
   }
  }
 });
 world.add(model);
 host.append(renderer.domElement);

 // Async-load hyperrealistic PBR props without blocking initial city entry
 const propsGroup=new THREE.Group();
 propsGroup.name='Hyperrealistic PBR Props';
 world.add(propsGroup);
 const lanternMaterials=[];

 function prepareAndNormalize(obj,targetHeight,castShadow=true){
  obj.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(obj);
  const size=box.getSize(new THREE.Vector3());
  const scale=targetHeight/Math.max(size.y,0.001);
  obj.scale.setScalar(scale);
  obj.updateMatrixWorld(true);
  const scaledBox=new THREE.Box3().setFromObject(obj);
  const center=scaledBox.getCenter(new THREE.Vector3());
  obj.position.x-=center.x;
  obj.position.z-=center.z;
  obj.position.y-=scaledBox.min.y;
  obj.traverse(m=>{
   if(m.isMesh){
    m.castShadow=castShadow;
    m.receiveShadow=true;
    if(m.material?.map)m.material.map.anisotropy=maxAniso;
   }
  });
  const wrapper=new THREE.Group();
  wrapper.add(obj);
  return wrapper;
 }

 function extractMeshVariants(sceneObj,targetHeight,castShadow=false){
  const meshes=[];
  sceneObj.traverse(o=>{if(o.isMesh)meshes.push(o)});
  return meshes.map(m=>{
   const clone=m.clone();
   clone.position.set(0,0,0);
   return {mesh:clone,count:m.geometry?.index?m.geometry.index.count:(m.geometry?.attributes?.position?.count||0)};
  }).sort((a,b)=>a.count-b.count).map(item=>prepareAndNormalize(item.mesh,targetHeight,castShadow));
 }

 function placeProp(proto,x,z,rotY=0,scaleMul=1,yOffset=null){
  const clone=proto.clone(true);
  const baseY=yOffset!==null?yOffset:groundHeight(x,z,meta);
  clone.position.set(x,baseY,z);
  clone.rotation.y=rotY;
  clone.scale.setScalar(scaleMul);
  propsGroup.add(clone);
  return clone;
 }

 async function loadRealisticProps(){
  try{
   const [lampG,benchG,treeG,fernG,shrubG,rockG]=await Promise.all([
    loader.loadAsync('./assets/models/street-lamp/street_lamp_01_1k.gltf').catch(()=>null),
    loader.loadAsync('./assets/models/bench/painted_wooden_bench_1k.gltf').catch(()=>null),
    loader.loadAsync('./assets/models/courtyard-trees.glb').catch(()=>null),
    loader.loadAsync('./assets/models/fern/fern_02_1k.gltf').catch(()=>null),
    loader.loadAsync('./assets/models/shrub/shrub_03_1k.gltf').catch(()=>null),
    loader.loadAsync('./assets/models/moss-rocks/rock_moss_set_01_1k.gltf').catch(()=>null)
   ]);

   if(lampG?.scene){
    const lampProto=prepareAndNormalize(lampG.scene,3.6,false);
    const bulbMat=new THREE.MeshBasicMaterial({color:'#ffe7a3'});
    lanternMaterials.push(bulbMat);
    const bulbGeo=new THREE.SphereGeometry(0.11,10,8);
    const lampCoords=[
     [-4.9,-26],[4.9,-26],
     [-4.9,-13.5],[4.9,-13.5]
    ];
    for(const [lx,lz] of lampCoords){
     const l=placeProp(lampProto,lx,lz,0,1);
     const bulb=new THREE.Mesh(bulbGeo,bulbMat);
     bulb.position.set(0,3.22,0);
     l.add(bulb);
    }
   }

   if(benchG?.scene){
    const benchProto=prepareAndNormalize(benchG.scene,0.88,true);
    const benchSpots=[
     [-6.0,-22.0,Math.PI/2],
     [6.0,-22.0,-Math.PI/2],
     [-16.5,11.8,0],
     [13.0,5.2,0],
     [26.0,16.5,-Math.PI/4]
    ];
    for(const [bx,bz,ry] of benchSpots)placeProp(benchProto,bx,bz,ry,1);
   }

   if(treeG?.scene){
    const treeProto=prepareAndNormalize(treeG.scene,7.2,false);
    const treeSpots=[
     [-34,-28,0.4,1.05],[34,-28,1.2,1.0]
    ];
    for(const [tx,tz,ry,sc] of treeSpots)placeProp(treeProto,tx,tz,ry,sc,0.22);
   }

   if(shrubG?.scene){
    const shrubVariants=extractMeshVariants(shrubG.scene,1.05,false);
    if(shrubVariants.length){
     const shrubSpots=[
      [28,15.5,0.3,1.0],[32.5,17.2,1.8,0.9],
      [12.2,11.8,0.9,0.85],[18.4,10.5,1.4,0.95],
      [-23.6,12.2,0.5,0.9],[-16.8,18.2,2.2,0.85]
     ];
     shrubSpots.forEach(([sx,sz,ry,sc],i)=>placeProp(shrubVariants[i%shrubVariants.length],sx,sz,ry,sc));
    }
   }

   if(fernG?.scene){
    const fernVariants=extractMeshVariants(fernG.scene,0.55,false);
    if(fernVariants.length){
     const fernSpots=[
      [27.2,17.5,0.2,1.0],[29.4,16.2,1.1,1.15],
      [14.0,9.5,0.7,1.0],[16.4,9.2,1.9,1.1],
      [-21.8,12.4,0.4,0.95],[-18.2,12.8,2.0,1.0]
     ];
     fernSpots.forEach(([fx,fz,ry,sc],i)=>placeProp(fernVariants[i%fernVariants.length],fx,fz,ry,sc));
    }
   }

   if(rockG?.scene){
    const rockVariants=extractMeshVariants(rockG.scene,0.72,false);
    if(rockVariants.length){
     const rockSpots=[
      [28.5,14.8,0.6,1.05],[-24.2,14.2,1.2,0.85],[19.2,11.5,0.3,0.8]
     ];
     rockSpots.forEach(([rx,rz,ry,sc],i)=>placeProp(rockVariants[i%Math.min(3,rockVariants.length)],rx,rz,ry,sc));
    }
   }
   renderer.shadowMap.needsUpdate=true;
  }catch(e){
   console.warn('Optional PBR props skipped:',e?.message||e);
  }
 }
 loadRealisticProps();

 let mode='walk',paused=false,tourStart=0,session=null,xrMode=null,hitSource=null,placed=false,xrEyeOffset=0,pendingXRWelcome=false;
 let saved={position:camera.position.clone(),quaternion:camera.quaternion.clone(),mode:'walk'};
 const keys={};
 const ray=new THREE.Raycaster();
 const targets=[];
 let nearest=null;
 const euler=new THREE.Euler(0,0,0,'YXZ');
 const completedZones=new Set(config.completedZones||[]);
 let activeZoneIndex=0;
 let walkTarget=null;
 let markerAge=9;
 const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 const moveMarker=new THREE.Mesh(
  new THREE.RingGeometry(0.36,0.62,36),
  new THREE.MeshBasicMaterial({color:'#08a88d',transparent:true,opacity:0,blending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide})
 );
 moveMarker.rotation.x=-Math.PI/2;
 scene.add(moveMarker);
 let setActiveZone=()=>{};

 function look(position,target){
  rig.position.set(0,0,0);
  camera.position.fromArray(position);
  camera.lookAt(new THREE.Vector3().fromArray(target));
  euler.setFromQuaternion(camera.quaternion,'YXZ');
 }

 function saveWalkPose(){
  const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  lastWalkPose={
   x:camera.position.x,
   y:camera.position.y,
   z:camera.position.z,
   eulerY:euler.y,
   pitch:euler.x,
   headingYaw:Math.atan2(fwd.x,fwd.z)
  };
 }

 function walkTo(x,z){
  if(session||paused)return;
  const tx=THREE.MathUtils.clamp(x,-39,39);
  const tz=THREE.MathUtils.clamp(z,-35,33);
  if(mode==='tour'||mode==='overview'||mode==='plan'){
   mode='walk';
   orbit.enabled=false;
   camera.fov=68;camera.updateProjectionMatrix();
   if(lastWalkPose){
    camera.position.set(lastWalkPose.x,lastWalkPose.y,lastWalkPose.z);
    euler.set(lastWalkPose.pitch,lastWalkPose.eulerY,0,'YXZ');
    camera.quaternion.setFromEuler(euler);
   }
   callbacks.mode?.(mode);
  }
  walkTarget={x:tx,z:tz};
  moveMarker.position.set(tx,groundHeight(tx,tz,meta)+0.09,tz);
  markerAge=0;
 }

 function nudgeMove(dir){
  if(session||paused)return;
  walkTarget=null;
  if(mode==='tour'||mode==='overview'||mode==='plan'){
   mode='walk';
   orbit.enabled=false;
   camera.fov=68;camera.updateProjectionMatrix();
   if(lastWalkPose){
    camera.position.set(lastWalkPose.x,lastWalkPose.y,lastWalkPose.z);
    euler.set(lastWalkPose.pitch,lastWalkPose.eulerY,0,'YXZ');
    camera.quaternion.setFromEuler(euler);
   }
   callbacks.mode?.(mode);
  }
  if(dir==='turnLeft'){
   euler.y+=0.24;
   camera.quaternion.setFromEuler(euler);
   return;
  }
  if(dir==='turnRight'){
   euler.y-=0.24;
   camera.quaternion.setFromEuler(euler);
   return;
  }
  const f=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  f.y=0;
  if(f.lengthSq()<1e-5)f.set(0,0,-1);
  f.normalize();
  const r=new THREE.Vector3(-f.z,0,f.x);
  let dx=0,dz=0;
  if(dir==='forward'){dx=f.x*1.35;dz=f.z*1.35;}
  else if(dir==='back'){dx=-f.x*1.35;dz=-f.z*1.35;}
  else if(dir==='left'){dx=-r.x*1.1;dz=-r.z*1.1;}
  else if(dir==='right'){dx=r.x*1.1;dz=r.z*1.1;}
  if(dx||dz){
   const p=moveWithCollision([camera.position.x,camera.position.z],dx,dz,meta);
   camera.position.set(p[0],meta.eyeHeight+groundHeight(p[0],p[1],meta),p[1]);
  }
 }

 function setMode(v){
  if(session)return;
  if(mode==='walk'&&(v==='overview'||v==='plan'||v==='tour'))saveWalkPose();
  walkTarget=null;
  walkZoomOutAccum=0;
  mode=v;
  orbit.enabled=(v==='overview'||v==='plan');
  if(v==='walk'){
   camera.fov=68;camera.updateProjectionMatrix();
   if(lastWalkPose){
    camera.position.set(lastWalkPose.x,lastWalkPose.y,lastWalkPose.z);
    euler.set(lastWalkPose.pitch,lastWalkPose.eulerY,0,'YXZ');
    camera.quaternion.setFromEuler(euler);
   }else{
    look(meta.spawn.position,meta.spawn.target);
   }
  }
  if(v==='overview'){
   camera.fov=62;camera.updateProjectionMatrix();
   look(meta.overview.position,meta.overview.target);
   orbit.target.set(0,2,0);
   orbit.update();
  }
  if(v==='plan'){
   camera.fov=55;camera.updateProjectionMatrix();
   const cx=THREE.MathUtils.clamp(lastWalkPose?.x??camera.position.x,-22,22);
   const cz=THREE.MathUtils.clamp(lastWalkPose?.z??camera.position.z,-22,22);
   camera.position.set(cx,76,cz-7.5);
   orbit.target.set(cx,0,cz);
   camera.lookAt(cx,0,cz);
   orbit.update();
  }
  if(v==='tour'){
   camera.fov=68;camera.updateProjectionMatrix();
   tourStart=performance.now();
   document.exitPointerLock?.();
  }
  emitPose();
  callbacks.mode?.(v);
 }

 function zoomBy(dir){
  if(session||paused)return;
  if(mode==='walk'){
   const nextFov=THREE.MathUtils.clamp(camera.fov-(dir>0?7:-7),30,82);
   if(dir<0&&camera.fov>=80){
    setMode('plan');
    return;
   }
   camera.fov=nextFov;
   camera.updateProjectionMatrix();
   return;
  }
  if(mode==='overview'||mode==='plan'){
   const offset=camera.position.clone().sub(orbit.target);
   const curDist=offset.length();
   const nextDist=THREE.MathUtils.clamp(curDist*(dir>0?0.78:1.25),8,140);
   if(dir>0&&nextDist<=9.6){
    setMode('walk');
    return;
   }
   offset.setLength(nextDist);
   camera.position.copy(orbit.target).add(offset);
   orbit.update();
  }
 }

 function togglePlanMode(){
  setMode(mode==='plan'||mode==='overview'?'walk':'plan');
 }

 function goto(index){
  const loc=meta.galleries[index];
  if(!loc)return;
  walkTarget=null;
  activeZoneIndex=index;
  setActiveZone(index,completedZones);
  if(session){
   teleport(new THREE.Vector3().fromArray(loc.entry));
   return;
  }
  mode='walk';
  orbit.enabled=false;
  camera.fov=68;camera.updateProjectionMatrix();
  look(loc.entry,loc.lookAt);
  saveWalkPose();
  callbacks.mode?.(mode);
  const num=String(index+1).padStart(2,'0');
  callbacks.location?.(num+' · '+(config.topics?.[index]?.title||loc.subtitle));
 }

 function wrap(ctx,text,x,y,width,lineHeight,maxLines=20){
  const words=String(text||'').split(/\s+/);
  let line='',lines=0;
  for(const word of words){
   const test=line+word+' ';
   if(ctx.measureText(test).width>width&&line){
    ctx.fillText(line.trim(),x,y);
    line=word+' ';
    y+=lineHeight;
    if(++lines>=maxLines)return y;
   }else{
    line=test;
   }
  }
  if(line.trim())ctx.fillText(line.trim(),x,y);
  return y+lineHeight;
 }

 function drawRoundedRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
 }

 function canvasTexture(title,body,width=1024,height=600){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  const x=c.getContext('2d');
  x.fillStyle='#f7f4e9';
  x.fillRect(0,0,width,height);
  x.fillStyle='#174234';
  x.font='bold 48px sans-serif';
  let y=wrap(x,title,55,90,width-110,58,3);
  x.fillStyle='#4b655b';
  x.font='30px sans-serif';
  wrap(x,body,55,y+30,width-110,43,9);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=maxAniso;
  return t;
 }

 function signTexture(index,title,done=false){
  const c=document.createElement('canvas');
  c.width=1600;c.height=440;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#0f332c';
  ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle=done?'#7be0a7':'#e6c882';
  ctx.lineWidth=14;
  ctx.strokeRect(20,20,c.width-40,c.height-40);

  drawRoundedRect(ctx,64,90,220,260,36);
  ctx.fillStyle=done?'#2a8f63':'#e6c882';
  ctx.fill();
  ctx.fillStyle=done?'#ffffff':'#0f332c';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='800 112px system-ui,sans-serif';
  ctx.fillText(String(index+1).padStart(2,'0'),174,done?192:222);
  if(done){
   ctx.font='800 54px system-ui,sans-serif';
   ctx.fillText('✓',174,292);
  }

  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
  ctx.fillStyle='#c4e2d3';
  ctx.font='700 40px system-ui,sans-serif';
  ctx.fillText('STEMCYCLE G2B REGEN',334,132);

  ctx.fillStyle='#ffffff';
  let fontSize=112;
  const maxWidth=1185;
  while(fontSize>48){
   ctx.font=`800 ${fontSize}px system-ui,sans-serif`;
   if(ctx.measureText(title).width<=maxWidth)break;
   fontSize-=4;
  }
  ctx.fillText(title,334,274,maxWidth);

  ctx.fillStyle='#e6c882';
  ctx.font='600 38px system-ui,sans-serif';
  ctx.fillText(done?'✓ '+(config.doneLabel||'Completed'):'→ E / '+(config.tapHint||'Click'),334,362,maxWidth);

  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=maxAniso;
  tex.flipY=false;
  return tex;
 }

 function welcomeRibbonTexture(brand,subtitle){
  const c=document.createElement('canvas');
  c.width=2048;c.height=192;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#0f332c';
  ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#e6c882';
  ctx.lineWidth=10;
  ctx.strokeRect(10,10,c.width-20,c.height-20);
  ctx.textAlign='center';
  ctx.fillStyle='#f3e1b7';
  ctx.font='800 84px system-ui,sans-serif';
  ctx.fillText(brand,1024,96,1920);
  ctx.fillStyle='#d8f0e6';
  ctx.font='700 44px system-ui,sans-serif';
  ctx.fillText(subtitle,1024,158,1920);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=maxAniso;
  tex.flipY=false;
  return tex;
 }

 function beaconTexture(index,title,done=false){
  const c=document.createElement('canvas');
  c.width=768;c.height=244;
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,c.width,c.height);

  ctx.save();
  drawRoundedRect(ctx,22,22,724,166,83);
  ctx.fillStyle=done?'rgba(18,74,56,0.95)':'rgba(13,44,39,0.94)';
  ctx.fill();
  ctx.lineWidth=10;
  ctx.strokeStyle=done?'#7be0a7':'#e8ca80';
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(354,184);
  ctx.lineTo(414,184);
  ctx.lineTo(384,230);
  ctx.closePath();
  ctx.fillStyle=done?'#7be0a7':'#e8ca80';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(106,105,62,0,Math.PI*2);
  ctx.fillStyle=done?'#4fd18e':'#e8ca80';
  ctx.fill();
  ctx.fillStyle='#0d2c27';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='800 58px system-ui,sans-serif';
  ctx.fillText(String(index+1).padStart(2,'0'),106,109);

  ctx.textAlign='left';
  ctx.fillStyle='#ffffff';
  let fontSize=46;
  const maxWidth=510;
  while(fontSize>28){
   ctx.font=`800 ${fontSize}px system-ui,sans-serif`;
   if(ctx.measureText(title).width<=maxWidth)break;
   fontSize-=2;
  }
  ctx.fillText(title,192,done?92:108,maxWidth);
  if(done){
   ctx.fillStyle='#8ff0bc';
   ctx.font='700 28px system-ui,sans-serif';
   ctx.fillText('✓ '+(config.doneLabel||'Completed'),192,140,maxWidth);
  }

  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=maxAniso;
  return tex;
 }

 const panelRefs=[];
 for(const p of meta.runtimePanels||[]){
  const node=model.getObjectByName(p.node);
  if(!node)continue;
  const idx=p.topicIndex??p.monthIndex;
  const isTopic=p.key==='regenTopic'&&Number.isInteger(idx);
  const title=isTopic?(config.topics?.[idx]?.title||p.node):(config.title||'STEMCYCLE G2B REGEN');
  const tex=isTopic
   ?signTexture(idx,title,completedZones.has(idx))
   :welcomeRibbonTexture('STEMCYCLE G2B REGEN',config.title||'Synthesis Cities');
  const matList=[];
  node.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.FrontSide,toneMapped:false});
   mesh.material=mat;
   matList.push(mat);
   if(isTopic){
    mesh.userData.action={kind:'topic',index:idx};
    targets.push(mesh);
   }
  });
  if(isTopic)panelRefs.push({index:idx,title,materials:matList});
 }

 const beaconRefs=[];
 function addHotspotAndBeacon(g,index){
  const pos=g.hotspot;
  const orb=new THREE.Mesh(
   new THREE.SphereGeometry(.18,16,12),
   new THREE.MeshStandardMaterial({
    color:completedZones.has(index)?'#6ee7a8':'#f1cb79',
    emissive:completedZones.has(index)?'#2d9a63':'#c59137',
    emissiveIntensity:.85,
    roughness:.25,
    metalness:.4
   })
  );
  orb.position.fromArray(pos);
  orb.userData.action={kind:'topic',index};
  world.add(orb);
  targets.push(orb);

  const label=config.topics?.[index]?.title||g.title||('Zone '+(index+1));
  const sprMat=new THREE.SpriteMaterial({
   map:beaconTexture(index,label,completedZones.has(index)),
   transparent:true,
   depthTest:true,
   toneMapped:false
  });
  const sprite=new THREE.Sprite(sprMat);
  sprite.position.set(pos[0],pos[1]+4.3,pos[2]);
  sprite.scale.set(5.2,1.65,1);
  sprite.userData.action={kind:'topic',index};
  world.add(sprite);
  targets.push(sprite);
  beaconRefs.push({index,label,orb,sprite,baseY:pos[1]+4.3});
 }

 meta.galleries.forEach((g,i)=>addHotspotAndBeacon(g,g.monthIndex??i));

 // PEACEVERSE-style high-contrast glowing ground route line & numbered station floor pads (01..07)
 const routeUniforms={uTime:{value:0},uProgress:{value:0},uNextEnd:{value:0.18},uLen:{value:180}};
 const routeMat=new THREE.ShaderMaterial({
  uniforms:routeUniforms,
  transparent:true,
  depthWrite:false,
  blending:THREE.NormalBlending,
  vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader:`
   uniform float uTime; uniform float uProgress; uniform float uNextEnd; uniform float uLen;
   varying vec2 vUv;
   void main(){
    float u = vUv.x;
    float wave = fract(u * uLen * 0.42 - uTime * 0.95);
    float dash = smoothstep(0.0, 0.22, wave) * (1.0 - smoothstep(0.45, 0.72, wave));
    vec3 done = vec3(0.92, 0.62, 0.06);
    vec3 next = vec3(0.03, 0.72, 0.60);
    vec3 later = vec3(0.11, 0.44, 0.78);
    vec3 col; float a;
    if (u <= uProgress) { col = done; a = 0.96; }
    else if (u <= uNextEnd) { col = mix(vec3(0.05, 0.34, 0.31), next, 0.55 + 0.45 * dash); a = 0.92; }
    else { col = mix(vec3(0.10, 0.24, 0.44), later, 0.5 + 0.5 * dash); a = 0.80; }
    gl_FragColor = vec4(col, a);
   }`
 });
 const routeGlowMat=new THREE.MeshBasicMaterial({color:'#0f4c45',transparent:true,opacity:0.32,depthWrite:false,blending:THREE.NormalBlending});
 const ROUTE_WAYPOINTS=[
  [0,-33.8],[0,-19],[-12,-16],[-20,4],[-20,15],
  [-22,0],[-22,-26],[-10,-16],[0,-9],
  [-7,10],[-15,25],[0,15],[15,8],
  [23,14],[30,20],[26,0],[23,-27]
 ];
 const routePts=ROUTE_WAYPOINTS.map(([x,z])=>new THREE.Vector3(x,groundHeight(x,z,meta)+0.1,z));
 const routeCurve=new THREE.CatmullRomCurve3(routePts,false,'centripetal',0.5);
 const routeLen=routeCurve.getLength();
 routeUniforms.uLen.value=routeLen;
 world.add(new THREE.Mesh(new THREE.TubeGeometry(routeCurve,360,0.16,6,false),routeMat));
 world.add(new THREE.Mesh(new THREE.TubeGeometry(routeCurve,180,0.34,6,false),routeGlowMat));

 const routeSamples=routeCurve.getSpacedPoints(800);
 const stationUs=meta.galleries.map(g=>{
  const p=new THREE.Vector3(g.hotspot[0],groundHeight(g.hotspot[0],g.hotspot[2],meta)+0.1,g.hotspot[2]);
  let best=0,bestD=Infinity;
  for(let si=0;si<routeSamples.length;si++){
   const dd=routeSamples[si].distanceToSquared(p);
   if(dd<bestD){bestD=dd;best=si;}
  }
  return best/800;
 });

 function createGlowHaloTexture(hexColor){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(64,64,4,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,0.98)');
  g.addColorStop(0.28,hexColor);
  g.addColorStop(0.65,'rgba(0,220,170,0.35)');
  g.addColorStop(1,'rgba(0,220,170,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
 }
 const activeHaloTex=createGlowHaloTexture('rgba(0,245,184,0.92)');
 const doneHaloTex=createGlowHaloTexture('rgba(255,190,48,0.82)');
 const laterHaloTex=createGlowHaloTexture('rgba(56,160,255,0.68)');

 // Floating 3D glowing chevron/diamond pointer hovering above the active clickable step
 const activePointer=new THREE.Group();
 const pointerMat=new THREE.MeshBasicMaterial({color:'#00f5b8',toneMapped:false});
 const pointerOutlineMat=new THREE.MeshBasicMaterial({color:'#ffd65a',wireframe:true,transparent:true,opacity:0.75,toneMapped:false});
 const pointerCone=new THREE.Mesh(new THREE.ConeGeometry(0.46,0.95,4),pointerMat);
 pointerCone.rotation.x=Math.PI;
 activePointer.add(pointerCone);
 const pointerWire=new THREE.Mesh(new THREE.ConeGeometry(0.58,1.12,4),pointerOutlineMat);
 pointerWire.rotation.x=Math.PI;
 activePointer.add(pointerWire);
 const pointerHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:activeHaloTex,transparent:true,depthWrite:false,toneMapped:false,opacity:0.9}));
 pointerHalo.scale.set(2.4,2.4,1);
 activePointer.add(pointerHalo);
 world.add(activePointer);
 let activePointerBase=[0,6.5,0];

 const stationPads=[];
 meta.galleries.forEach((g,index)=>{
  const hx=g.hotspot[0],hz=g.hotspot[2];
  const gy=groundHeight(hx,hz,meta)+0.08;
  const pad=new THREE.Group();
  pad.position.set(hx,gy,hz);
  const ringMat=new THREE.MeshBasicMaterial({color:'#00d9a3',transparent:true,opacity:0.96,blending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.92,1.38,40),ringMat);
  ring.rotation.x=-Math.PI/2;
  ring.userData.action={kind:'topic',index};
  pad.add(ring);
  targets.push(ring);

  const pulseMat=new THREE.MeshBasicMaterial({color:'#00f5b8',transparent:true,opacity:0.0,blending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const pulseRing=new THREE.Mesh(new THREE.RingGeometry(1.15,1.52,40),pulseMat);
  pulseRing.rotation.x=-Math.PI/2;
  pulseRing.position.y=0.015;
  pad.add(pulseRing);

  const discMat=new THREE.MeshBasicMaterial({color:'#00d9a3',transparent:true,opacity:0.28,blending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const disc=new THREE.Mesh(new THREE.CircleGeometry(0.92,32),discMat);
  disc.rotation.x=-Math.PI/2;
  disc.position.y=0.01;
  disc.userData.action={kind:'topic',index};
  pad.add(disc);
  targets.push(disc);

  const beamMat=new THREE.MeshBasicMaterial({color:'#00f5b8',transparent:true,opacity:0.24,blending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.92,5.6,20,1,true),beamMat);
  beam.position.y=2.8;
  pad.add(beam);

  // Soft glowing halo sprite around the clickable orb
  const haloMat=new THREE.SpriteMaterial({map:activeHaloTex,transparent:true,depthWrite:false,toneMapped:false,opacity:0.8});
  const halo=new THREE.Sprite(haloMat);
  halo.position.set(0,g.hotspot[1]-gy,0);
  halo.scale.set(2.1,2.1,1);
  pad.add(halo);

  world.add(pad);
  stationPads.push({index,hx,hz,hy:g.hotspot[1],gy,ring,ringMat,pulseRing,pulseMat,discMat,beam,beamMat,halo,haloMat});
 });

 setActiveZone=(idx,doneSet)=>{
  activeZoneIndex=Math.max(0,Math.min(idx,Math.max(0,stationPads.length-1)));
  const done=doneSet||completedZones;
  routeUniforms.uProgress.value=stationUs[activeZoneIndex]??0;
  routeUniforms.uNextEnd.value=stationUs[Math.min(activeZoneIndex+1,stationUs.length-1)]??1;
  for(const sp of stationPads){
   const isDone=done.has(sp.index);
   const isActive=sp.index===activeZoneIndex;
   const col=isActive?'#00f5b8':isDone?'#f5a800':'#2889e6';
   sp.ringMat.color.set(col);
   sp.pulseMat.color.set(isActive?'#ffd65a':col);
   sp.discMat.color.set(col);
   sp.beamMat.color.set(col);
   sp.ringMat.opacity=isActive?0.98:isDone?0.88:0.65;
   sp.discMat.opacity=isActive?0.42:isDone?0.24:0.18;
   sp.beamMat.opacity=isActive?0.34:isDone?0.12:0.11;
   sp.beam.visible=isActive||!isDone;
   sp.haloMat.map=isActive?activeHaloTex:isDone?doneHaloTex:laterHaloTex;
   sp.haloMat.opacity=isActive?0.95:isDone?0.55:0.42;
   sp.haloMat.needsUpdate=true;
   if(isActive){
    activePointerBase=[sp.hx,sp.hy+6.15,sp.hz];
    activePointer.position.set(activePointerBase[0],activePointerBase[1],activePointerBase[2]);
   }
  }
 };
 setActiveZone(activeZoneIndex,completedZones);

 function setCompletedZones(nextSet){
  completedZones.clear();
  for(const i of nextSet||[])completedZones.add(i);
  const doneCache=new Map();
  for(const ref of panelRefs){
   const done=completedZones.has(ref.index);
   const key=ref.index+'-'+done;
   if(!doneCache.has(key))doneCache.set(key,signTexture(ref.index,ref.title,done));
   const tex=doneCache.get(key);
   for(const mat of ref.materials){
    if(mat.map!==tex){
     mat.map=tex;
     mat.needsUpdate=true;
    }
   }
  }
  for(const ref of beaconRefs){
   const done=completedZones.has(ref.index);
   ref.sprite.material.map?.dispose();
   ref.sprite.material.map=beaconTexture(ref.index,ref.label,done);
   ref.sprite.material.needsUpdate=true;
   ref.orb.material.color.set(done?'#ffd65a':'#00f5b8');
   ref.orb.material.emissive.set(done?'#d18b00':'#00b887');
   ref.orb.material.emissiveIntensity=done?1.1:1.6;
  }
  setActiveZone(activeZoneIndex,completedZones);
 }

 if(config.digitalGallery)addDigitalMonitors({world,meta,targets,catalog:config.digitalGallery});

 // Synchronous 3D frame capture for Step Screenshots → Progress Poster
 function captureFrame(maxWidth=560){
  try{
   renderer.render(scene,camera);
   const src=renderer.domElement;
   const ratio=src.width?Math.min(1,maxWidth/src.width):1;
   const out=document.createElement('canvas');
   out.width=Math.max(1,Math.round(src.width*ratio));
   out.height=Math.max(1,Math.round(src.height*ratio));
   const octx=out.getContext('2d');
   octx.drawImage(src,0,0,out.width,out.height);
   return out.toDataURL('image/jpeg',0.86);
  }catch{
   return null;
  }
 }

 function activate(action){
  document.exitPointerLock?.();
  callbacks.activate?.(action);
 }

 function nearestAction(){
  if(xrMode)return;
  nearest=null;
  let d=6.2;
  const cpos=camera.getWorldPosition(new THREE.Vector3());
  for(const t of targets){
   const q=t.getWorldPosition(new THREE.Vector3());
   const distance=q.distanceTo(cpos);
   if(distance<d){
    d=distance;
    nearest=t;
   }
  }
  callbacks.near?.(nearest?.userData.action||null);
 }

 function emitPose(){
  if(session||!callbacks.pose)return;
  const useSaved=(mode==='overview'||mode==='plan')&&Boolean(lastWalkPose);
  const px=useSaved?lastWalkPose.x:camera.position.x;
  const pz=useSaved?lastWalkPose.z:camera.position.z;
  const fwd=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  const yaw=useSaved?lastWalkPose.headingYaw:Math.atan2(fwd.x,fwd.z);
  let nearestIndex=0,nearestDistance=Infinity;
  meta.galleries.forEach((g,i)=>{
   const d=Math.hypot(px-g.hotspot[0],pz-g.hotspot[2]);
   if(d<nearestDistance){
    nearestDistance=d;
    nearestIndex=i;
   }
  });
  callbacks.pose({x:px,z:pz,yaw,nearestIndex,nearestDistance});
 }

 function interact(){if(nearest)activate(nearest.userData.action)}

 let dragging=false,lastX=0,lastY=0,moved=0;
 const activePointers=new Map();
 let pinchDist=0,pinchOutAccum=0;
 const getPinchDist=()=>{
  const pts=Array.from(activePointers.values());
  if(pts.length<2)return 0;
  return Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
 };

 renderer.domElement.addEventListener('pointerdown',e=>{
  if(paused||session)return;
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(activePointers.size>=2){
   dragging=false;
   moved=999;
   pinchDist=getPinchDist();
   pinchOutAccum=0;
   return;
  }
  if(mode!=='walk')return;
  dragging=true;lastX=e.clientX;lastY=e.clientY;moved=0;
  try{renderer.domElement.setPointerCapture(e.pointerId)}catch{}
 });
 let lastHoverCheck=0;
 renderer.domElement.addEventListener('pointermove',e=>{
  if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(paused||session)return;
  if(activePointers.size===2&&mode==='walk'){
   const dist=getPinchDist();
   if(pinchDist>0&&dist>0){
    const delta=pinchDist-dist;
    camera.fov=THREE.MathUtils.clamp(camera.fov+delta*0.18,30,82);
    camera.updateProjectionMatrix();
    if(delta>0&&camera.fov>=81.5){
     pinchOutAccum+=delta;
     if(pinchOutAccum>28){
      pinchOutAccum=0;
      pinchDist=0;
      setMode('plan');
      return;
     }
    }else if(delta<0){
     pinchOutAccum=0;
    }
   }
   pinchDist=dist;
   return;
  }else if(activePointers.size===2&&(mode==='overview'||mode==='plan')){
   const dist=getPinchDist();
   if(pinchDist>0&&dist>pinchDist+4&&camera.position.distanceTo(orbit.target)<=9.6){
    pinchDist=0;
    setMode('walk');
    return;
   }
   pinchDist=dist;
   return;
  }
  if(mode!=='walk')return;
  const locked=document.pointerLockElement===renderer.domElement;
  if(!dragging&&!locked){
   const now=performance.now();
   if(now-lastHoverCheck>90){
    lastHoverCheck=now;
    const ndc=new THREE.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);
    ray.setFromCamera(ndc,camera);
    const over=ray.intersectObjects(targets,false).find(h=>h.distance<(h.object.userData.action?.kind==='topic'?30:14));
    renderer.domElement.style.cursor=over?'pointer':'grab';
   }
   return;
  }
  const dx=locked?e.movementX:e.clientX-lastX;
  const dy=locked?e.movementY:e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;
  moved+=Math.abs(dx)+Math.abs(dy);
  if(moved>6)walkTarget=null;
  euler.y-=dx*.0025;
  euler.x=THREE.MathUtils.clamp(euler.x-dy*.0025,-1.35,1.35);
  camera.quaternion.setFromEuler(euler);
 });
 renderer.domElement.addEventListener('pointerup',e=>{
  activePointers.delete(e.pointerId);
  if(activePointers.size<2){pinchDist=0;pinchOutAccum=0;}
  const wasDragging=dragging;dragging=false;
  if(mode==='walk'&&wasDragging&&moved<6&&!paused&&!session){
   const ndc=new THREE.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);
   ray.setFromCamera(ndc,camera);
   const hit=ray.intersectObjects(targets,false).find(h=>{
    const kind=h.object.userData.action?.kind;
    return h.distance<(kind==='topic'?30:14);
   });
   if(hit){activate(hit.object.userData.action);return;}
   const pt=new THREE.Vector3();
   if(ray.ray.intersectPlane(groundPlane,pt)&&pt.distanceTo(camera.position)<68){
    if(pt.x>=-40&&pt.x<=40&&pt.z>=-36&&pt.z<=34){
     walkTo(pt.x,pt.z);
    }
   }
  }
 });
 renderer.domElement.addEventListener('pointercancel',e=>{
  activePointers.delete(e.pointerId);
  if(activePointers.size<2){pinchDist=0;pinchOutAccum=0;}
  dragging=false;
 });

 renderer.domElement.addEventListener('wheel',e=>{
  if(paused||session)return;
  if(mode==='walk'){
   e.preventDefault();
   camera.fov=THREE.MathUtils.clamp(camera.fov+e.deltaY*0.045,30,82);
   camera.updateProjectionMatrix();
   if(e.deltaY>0&&camera.fov>=81.5){
    walkZoomOutAccum+=e.deltaY;
    if(walkZoomOutAccum>180){
     walkZoomOutAccum=0;
     setMode('plan');
    }
   }else if(e.deltaY<0){
    walkZoomOutAccum=0;
   }
  }else if(mode==='overview'||mode==='plan'){
   const dist=camera.position.distanceTo(orbit.target);
   if(dist<=9.2&&e.deltaY<0){
    e.preventDefault();
    setMode('walk');
   }
  }
 },{passive:false});

 const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyQ:'turnLeft',KeyR:'turnRight'};
 window.addEventListener('keydown',e=>{
  if(paused||session||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(keyMap[e.code]){e.preventDefault();keys[keyMap[e.code]]=true}
  if(e.code==='KeyE')interact();
  if(e.code==='KeyP'){e.preventDefault();togglePlanMode();}
 });
 window.addEventListener('keyup',e=>{if(keyMap[e.code])keys[keyMap[e.code]]=false});
 window.addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));

 function setPaused(v){
  paused=v;
  Object.keys(keys).forEach(k=>keys[k]=false);
  if(v)document.exitPointerLock?.();
 }

 function disposeGroup(group){
  group.traverse(o=>{
   o.geometry?.dispose();
   for(const material of (Array.isArray(o.material)?o.material:[o.material])){
    if(material){
     for(const value of Object.values(material))if(value?.isTexture)value.dispose();
     material.dispose();
    }
   }
  });
  group.clear();
 }

 const xrPanel=new THREE.Group();
 scene.add(xrPanel);
 xrPanel.visible=false;
 const xrButtons=[];
 function clearXRPanel(){xrPanel.visible=false;disposeGroup(xrPanel);xrButtons.length=0}
 function showXRPanel({title,body,buttons=[]}){
  clearXRPanel();
  const panel=new THREE.Mesh(
   new THREE.PlaneGeometry(2.4,1.45),
   new THREE.MeshBasicMaterial({map:canvasTexture(title,body),side:THREE.FrontSide})
  );
  xrPanel.add(panel);
  buttons.slice(0,4).forEach((b,i)=>{
   const m=new THREE.Mesh(
    new THREE.PlaneGeometry(2.25,.18),
    new THREE.MeshBasicMaterial({map:canvasTexture(b.label,'',1400,150),side:THREE.FrontSide})
   );
   m.position.set(0,-.9-i*.23,.02);
   m.userData.run=b.run;
   xrPanel.add(m);
   xrButtons.push(m);
  });
  const eye=renderer.xr.getCamera().getWorldPosition(new THREE.Vector3());
  const q=renderer.xr.getCamera().getWorldQuaternion(new THREE.Quaternion());
  const direction=new THREE.Vector3(0,0,-1).applyQuaternion(q);
  direction.y=0;direction.normalize();
  xrPanel.position.copy(eye).addScaledVector(direction,2.6);
  xrPanel.position.y=eye.y+.2;
  xrPanel.lookAt(eye);
  xrPanel.visible=true;
 }

 const reticle=new THREE.Mesh(
  new THREE.RingGeometry(.07,.09,40).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({color:'#d8b36a'})
 );
 reticle.matrixAutoUpdate=false;
 reticle.visible=false;
 scene.add(reticle);

 const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
 const rot=new THREE.Matrix4();
 function teleport(point){
  if(blocked(point.x,point.z,meta))return;
  const cp=renderer.xr.getCamera().getWorldPosition(new THREE.Vector3());
  rig.position.x+=point.x-cp.x;
  rig.position.z+=point.z-cp.z;
  rig.position.y=groundHeight(point.x,point.z,meta)+xrEyeOffset;
  clearXRPanel();
 }

 for(const c of controllers){
  rig.add(c);
  const l=new THREE.Line(
   new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-7)]),
   new THREE.LineBasicMaterial({color:'#e3bb6e'})
  );
  c.add(l);l.visible=false;c.userData.line=l;
  c.addEventListener('select',()=>{
   if(xrMode==='immersive-ar'){
    if(reticle.visible){
     world.position.setFromMatrixPosition(reticle.matrix);
     world.quaternion.setFromRotationMatrix(reticle.matrix);
     world.scale.setScalar(.018);
     world.visible=true;placed=true;reticle.visible=false;
    }
    return;
   }
   rot.extractRotation(c.matrixWorld);
   ray.ray.origin.setFromMatrixPosition(c.matrixWorld);
   ray.ray.direction.set(0,0,-1).applyMatrix4(rot);
   if(xrPanel.visible){
    const h=ray.intersectObjects(xrButtons,false)[0];
    if(h){h.object.userData.run();return}
   }
   const h=ray.intersectObjects(targets,false)[0];
   if(h&&h.distance<20){activate(h.object.userData.action);return}
   const pt=new THREE.Vector3();
   if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),pt))teleport(pt);
  });
 }

 const support={vr:false,ar:false};
 if(navigator.xr){
  support.vr=await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false);
  support.ar=await navigator.xr.isSessionSupported('immersive-ar').catch(()=>false);
 }
 const feedback=createXRFeedback(support);
 const abort=()=>Object.assign(new Error('XR session ended during setup'),{name:'AbortError'});
 const xrController=createXRSessionController({
  xr:navigator.xr,secureContext:isSecureContext,
  overlayRoot:document.getElementById('app-ui'),
  onState:state=>feedback.state(state),onError:error=>feedback.error(error),
  setup:async(nativeSession,next,stopped)=>{
   saved={position:camera.position.clone(),quaternion:camera.quaternion.clone(),mode};
   session=nativeSession;xrMode=next;orbit.enabled=false;setPaused(true);
   const reference=await selectXRReferenceSpace(nativeSession,next);
   if(stopped())throw abort();
   xrEyeOffset=reference.eyeOffset;
   if(next==='immersive-ar'){
    world.visible=false;scene.background=null;scene.fog=null;horizon.visible=false;
    rig.position.set(0,0,0);camera.position.set(0,0,0);camera.quaternion.identity();placed=false;
    const viewerSpace=await nativeSession.requestReferenceSpace('viewer');
    if(stopped())throw abort();
    hitSource=await nativeSession.requestHitTestSource({space:viewerSpace});
    if(stopped())throw abort();
   }else{
    rig.position.set(meta.spawn.position[0],groundHeight(meta.spawn.position[0],meta.spawn.position[2],meta)+xrEyeOffset,meta.spawn.position[2]);
    camera.position.set(0,0,0);camera.quaternion.identity();
    controllers.forEach(c=>c.userData.line.visible=true);
   }
   renderer.xr.setReferenceSpaceType(reference.type);
   await renderer.xr.setSession(nativeSession);
   if(stopped())throw abort();
   renderer.xr.setReferenceSpace(reference.space);
   callbacks.xr?.(true);pendingXRWelcome=next==='immersive-vr';
  },
  restore:endRestore
 });

 function startXR(next){return xrController.start(next)}
 function endRestore(){
  try{hitSource?.cancel()}catch{}hitSource=null;session=null;xrMode=null;xrEyeOffset=0;pendingXRWelcome=false;
  clearXRPanel();world.visible=true;world.position.set(0,0,0);world.quaternion.identity();world.scale.setScalar(1);
  horizon.visible=true;scene.background=skyTex||new THREE.Color('#bfd9e2');scene.fog=new THREE.Fog('#c8dfe6',105,310);
  rig.position.set(0,0,0);camera.position.copy(saved.position);camera.quaternion.copy(saved.quaternion);
  euler.setFromQuaternion(camera.quaternion);mode=saved.mode;orbit.enabled=mode==='overview';
  reticle.visible=false;controllers.forEach(c=>c.userData.line.visible=false);setPaused(false);callbacks.xr?.(false);
 }

 function welcomeXR(){
  showXRPanel({
   title:config.title||'STEMCYCLE G2B REGEN',
   body:L('Zemini işaret edip tetikleyiciyle ışınlanın. Altın ışıklara ve sergi panolarına işaret ederek içerikleri açın.'),
   buttons:[{label:L('Keşfe başla'),run:clearXRPanel}]
  });
 }

 let last=performance.now(),lastNear=0,lastPose=0;
 renderer.setAnimationLoop((now,frame)=>{
  const dt=Math.min((now-last)/1000,.05);
  last=now;
  // Gentle beacon bob, pulsing click-target glow, animated ground route shimmer & canal water shimmer
  const tSec=now*0.001;
  routeUniforms.uTime.value=tSec;
  const bob=Math.sin(tSec*2.2)*.14;
  for(const ref of beaconRefs){ref.sprite.position.y=ref.baseY+bob}
  const pulseCycle=(tSec*0.85)%1;
  const glowBreath=0.72+Math.sin(tSec*4.2)*0.28;
  for(const sp of stationPads){
   if(sp.index===activeZoneIndex){
    sp.pulseRing.visible=true;
    sp.pulseRing.scale.setScalar(0.9+pulseCycle*1.65);
    sp.pulseMat.opacity=(1-pulseCycle)*0.92;
    sp.halo.scale.setScalar(2.1+glowBreath*1.15);
    sp.beamMat.opacity=0.12+glowBreath*0.09;
   }else{
    sp.pulseRing.visible=false;
    sp.halo.scale.setScalar(1.45+glowBreath*0.2);
   }
  }
  activePointer.position.y=activePointerBase[1]+Math.sin(tSec*3.4)*0.36;
  activePointer.rotation.y=tSec*1.8;
  pointerHalo.scale.setScalar(2.1+glowBreath*0.85);
  if(markerAge<1.4){
   markerAge+=dt;
   const tNorm=markerAge/1.4;
   moveMarker.scale.setScalar(0.8+tNorm*1.25);
   moveMarker.material.opacity=Math.max(0,(1-tNorm)*0.9);
  }else if(moveMarker.material.opacity>0){
   moveMarker.material.opacity=0;
  }
  waterMat.roughness=0.11+Math.sin(now*0.0018)*0.035;
  canalNS.position.y=0.06+Math.sin(now*0.0014)*0.012;
  canalEW.position.y=0.065+Math.cos(now*0.0014)*0.012;

  if(!session){
   if(mode==='walk'&&!paused){
    const turn=(keys.turnLeft?1:0)-(keys.turnRight?1:0);
    if(turn){
     walkTarget=null;
     euler.y+=turn*dt*1.65;
     camera.quaternion.setFromEuler(euler);
    }
    let forward=(keys.forward?1:0)-(keys.back?1:0);
    let side=(keys.right?1:0)-(keys.left?1:0);
    if(forward||side){
     walkTarget=null;
     const length=Math.hypot(forward,side);
     forward/=length;side/=length;
     const f=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
     f.y=0;
     if(f.lengthSq()<1e-5)f.set(0,0,-1);
     f.normalize();
     const r=new THREE.Vector3(-f.z,0,f.x);
     const d=f.multiplyScalar(forward).addScaledVector(r,side).multiplyScalar(dt*5.2);
     const p=moveWithCollision([camera.position.x,camera.position.z],d.x,d.z,meta);
     camera.position.set(p[0],meta.eyeHeight+groundHeight(p[0],p[1],meta),p[1]);
    }else if(walkTarget){
     const vx=walkTarget.x-camera.position.x;
     const vz=walkTarget.z-camera.position.z;
     const dist=Math.hypot(vx,vz);
     if(dist<0.65){
      walkTarget=null;
     }else{
      const step=Math.min(dist,dt*5.4);
      const dx=(vx/dist)*step;
      const dz=(vz/dist)*step;
      const p=moveWithCollision([camera.position.x,camera.position.z],dx,dz,meta);
      const movedDist=Math.hypot(p[0]-camera.position.x,p[1]-camera.position.z);
      camera.position.set(p[0],meta.eyeHeight+groundHeight(p[0],p[1],meta),p[1]);
      // Smoothly turn yaw toward travel direction
      const targetYaw=Math.atan2(-vx,-vz);
      let diff=targetYaw-euler.y;
      while(diff>Math.PI)diff-=Math.PI*2;
      while(diff<-Math.PI)diff+=Math.PI*2;
      euler.y+=diff*Math.min(1,dt*5.2);
      camera.quaternion.setFromEuler(euler);
      if(movedDist<0.004)walkTarget=null;
     }
    }
   }else if(mode==='tour'&&!paused){
    const t=(now-tourStart)/1000;
    const i=Math.floor(t/5);
    if(i<meta.galleries.length){
     const g=meta.galleries[i];
     look(g.entry,g.lookAt);
     callbacks.location?.(String(i+1).padStart(2,'0')+' · '+(config.topics?.[i]?.title||g.subtitle));
    }else{
     setMode('walk');
     callbacks.toast?.(L('Tur tamamlandı. Şimdi kendiniz keşfedebilirsiniz.'));
    }
   }else if(mode==='overview'||mode==='plan'){
    orbit.update();
   }
   if(now-lastNear>180){nearestAction();lastNear=now}
   if(now-lastPose>180){emitPose();lastPose=now}
  }else if(xrMode==='immersive-ar'&&frame&&hitSource&&!placed){
   const hits=frame.getHitTestResults(hitSource);
   reticle.visible=hits.length>0;
   if(hits.length){
    const pose=hits[0].getPose(renderer.xr.getReferenceSpace());
    if(pose)reticle.matrix.fromArray(pose.transform.matrix);
   }
  }
  if(session||!paused)renderer.render(scene,camera);
  if(pendingXRWelcome&&frame){pendingXRWelcome=false;welcomeXR()}
 });

 addEventListener('resize',()=>{
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
 });

 look(meta.spawn.position,meta.spawn.target);
 saveWalkPose();
 emitPose();

 return {
  support,meta,setMode,togglePlanMode,zoomBy,goto,walkTo,nudgeMove,interact,setPaused,setCompletedZones,setActiveZone,captureFrame,
  startXR,endXR:()=>xrController.end(),isXR:()=>xrMode==='immersive-vr',
  showXRPanel,clearXRPanel,
  setMove:(key,value)=>keys[key]=value,
  getPose:()=>({x:camera.position.x,z:camera.position.z,yaw:Math.atan2(new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).x,new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).z)}),
  lock:()=>renderer.domElement.requestPointerLock?.()
 };
}
