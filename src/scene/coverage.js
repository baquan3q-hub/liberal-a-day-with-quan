import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const clamp = THREE.MathUtils.clamp;
const sites = [[-165,-80],[18,-104],[102,-111],[166,-56],[170,25],[64,104],[-65,110],[-166,65],[-82,-154],[190,-142],[-115,-105],[142,89],[50,-170]];
const blue = 0x218feb, gold = 0xffbb32;
async function badge(url) {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'white'; ctx.beginPath(); ctx.arc(64,64,62,0,2*Math.PI); ctx.fill();
  ctx.drawImage(img,23,23,82,82);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({map:texture, depthWrite:false, toneMapped:false});
}
export async function buildCoverage(scene) {
  const [asset, school, bus] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/coverage.glb'),
    badge('logos/logo_schoolcare_icon.png'), badge('logos/iSchoolBus_logo_color_1024.png')
  ]);
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const model = name => asset.scene.getObjectByName(name);
  const mesh = model('Townhouse');
  const houses = new THREE.InstancedMesh(mesh.geometry,mesh.material,900);
  const dummy = new THREE.Object3D();
  let seed = 7391;
  const rnd = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const slots = [];
  // Each block has two rows of lots, set back from the streets along its edges.
  for(let bx=-420;bx<420;bx+=56) for(let bz=-420;bz<420;bz+=56) {
    for(const dx of [10,24,41]) for(const dz of [13,41]) {
      const x=bx+dx, z=bz+dz;
      if(Math.abs(x)<147 && z>-78 && z<83) continue;
      if(sites.some(([a,b])=>Math.hypot(a-x,b-z)<15)) continue;
      slots.push([x,z]);
    }
  }
  for(let i=0;i<900;i++) {
    const j=i+Math.floor(rnd()*(slots.length-i)); [slots[i],slots[j]]=[slots[j],slots[i]];
    const [x,z]=slots[i]; dummy.position.set(x,.08,z);
    dummy.scale.set(.7+rnd()*.55,.5+rnd()*.65,.65+rnd()*.42);
    dummy.rotation.y=rnd()<.5?0:Math.PI; dummy.updateMatrix(); houses.setMatrixAt(i,dummy.matrix);
    houses.setColorAt(i,new THREE.Color().setRGB(.65+.35*rnd(),.72+.28*rnd(),.72+.28*rnd()));
  }
  houses.castShadow=true; houses.receiveShadow=true;group.add(houses);
  const road = new THREE.MeshBasicMaterial({color:0x606975});
  const blocks=[];
  for(let x=-392;x<420;x+=56) for(let z=-392;z<420;z+=56) {
    if(Math.abs(x)<168 && Math.abs(z)<104)continue;
    blocks.push([x,z]);
  }
  const paving=new THREE.InstancedMesh(new THREE.PlaneGeometry(49,49),new THREE.MeshBasicMaterial({color:0xb5b69e}),blocks.length);
  blocks.forEach(([x,z],i)=>{
    dummy.position.set(x,.025,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
    paving.setMatrixAt(i,dummy.matrix);
  });
  group.add(paving);
  function strip(x,z,w,d) {
    const s=new THREE.Mesh(new THREE.PlaneGeometry(w,d),road);s.rotation.x=-Math.PI/2;s.position.set(x,.04,z);group.add(s);
  }
  for(let k=-420;k<=420;k+=56) {
    if(Math.abs(k)>142) strip(k,0,4,840);
    else {strip(k,-248,4,340);strip(k,250,4,340);}
    if(k < -75 || k > 80) strip(0,k,840,4);
    else {strip(-282,k,270,4);strip(282,k,270,4);}
  }
  const nodes=[], flows=[];
  sites.forEach(([x,z],i)=>{
    const depot=i>=10, site=new THREE.Group(); site.position.set(x,0,z);group.add(site);
    for(const name of depot?['Beacon','Depot']:['Beacon']) {
      const piece=model(name).clone(); piece.position.set(depot&&name==='Beacon'?-8:0,0,0);site.add(piece);
    }
    const sprite=new THREE.Sprite(depot?bus:school);sprite.position.set(depot?-8:0,16,0);sprite.scale.set(13,13,1);site.add(sprite);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.89,1,40),new THREE.MeshBasicMaterial({color:depot?gold:blue,transparent:true,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.4;site.add(ring);nodes.push({site,ring});
    for(let n=0;n<2;n++) {
      const a=new THREE.Vector3(x,6,z),b=new THREE.Vector3(x+(n?30:-28),1,z+(i%2?18:-23));
      const mid=a.clone().lerp(b,.5);mid.y=23;
      const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
      const mat=new THREE.MeshBasicMaterial({color:n?gold:blue,toneMapped:false});
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.46,5,false),mat));
      const dot=new THREE.Mesh(new THREE.SphereGeometry(1.3,8,6),mat);group.add(dot);flows.push({curve,dot,reverse:n});
    }
    if(depot) {
      const points=[[0,0],[14,0],[14,20],[35,20]].map(([dx,dz])=>new THREE.Vector3(x+dx,.6,z+dz));
      const path=new THREE.CurvePath();points.slice(1).forEach((p,j)=>path.add(new THREE.LineCurve3(points[j],p)));
      group.add(new THREE.Mesh(new THREE.TubeGeometry(path,36,.48,5,false),new THREE.MeshBasicMaterial({color:gold})));
    }
  });
  const materials=new Set();group.traverse(o=>{if(o.material)materials.add(o.material);});
  return T=>{
    const a=clamp(Math.min((T-177)/2,(200.3-T)/1.8),0,1);group.visible=a>0;
    if(!a)return;
    materials.forEach(m=>{m.transparent=true;m.opacity=a;});
    nodes.forEach(({site,ring},i)=>{
      const k=clamp((T-178-i*.55)/.8,0,1);site.scale.setScalar(Math.max(.001,k+.19*Math.sin(Math.PI*k)));
      const phase=(T*.52+i*.21)%1;ring.scale.setScalar(3+9*phase);ring.material.opacity=a*(1-phase);
    });
    flows.forEach(({curve,dot,reverse},i)=>{const k=(T*.36+i*.23)%1;curve.getPoint(reverse?1-k:k,dot.position);});
  };
}

