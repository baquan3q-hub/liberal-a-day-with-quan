// Static scenery from models/props.glb (built by 3D_source/build_props.py): houses, tube houses, trees,
// street lamps and the school main block. buildWorld() records each placement, then load() draws every
// part as one InstancedMesh, tinted per instance with the kit.js palettes. If the GLB fails to load,
// the same placements are built with the box kit, so the map never comes up empty.
// Detail textures (models/tex/*.png) are seamless greyscale multipliers: UVs are in metres, so
// repeat = 1 / period, and the material colour divides by the texture mean to keep the palette.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { box, house, tubeHouse, tree, lamp, WALLS, ROOFS, TUBE_COLORS, GREENS } from './kit.js';

// period (m) and mean value, printed by build_props.py
const TEX = {
  plaster: { period: 4.0, mean: 0.9317 }, tiles: { period: 2.8, mean: 0.8635 },
  asphalt: { period: 6.0, mean: 0.9183 }, grass: { period: 24.0, mean: 0.9196 }, paving: { period: 2.4, mean: 0.9161 },
};
const texReady = {};
function detail(name) {
  texReady[name] ??= new THREE.TextureLoader().loadAsync(`models/tex/${name}.png`).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  });
  return texReady[name];
}

// Textured material for a flat w x d box (ground, road, sidewalk). Resolves once the texture is in.
export function surface(name, color, w, d) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1 / TEX[name].mean), roughness: 0.9 });
  m.userData.ready = detail(name).then((t) => {
    m.map = t.clone(); m.map.repeat.set(w / TEX[name].period, d / TEX[name].period); m.needsUpdate = true;
  });
  return m;
}

const BASE = 7; // house parts are modelled 7 x 7 m and scaled per instance
const tint = (hex) => new THREE.Color(hex);

export function createProps(scene) {
  const parts = {}; // part name -> [{ m: Matrix4, c: Color | null }]
  const fallback = [];
  const dummy = new THREE.Object3D();
  const put = (name, x, z, ry, sx, sy, sz, color) => {
    dummy.position.set(x, 0, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    (parts[name] ??= []).push({ m: dummy.matrix.clone(), c: color ? tint(color) : null });
  };
  const place = (obj, x, z, ry) => { obj.position.set(x, 0, z); obj.rotation.y = ry; scene.add(obj); };

  const api = {
    house(seed, w, d, floors, x, z, ry = 0) {
      const k = `house${floors}`;
      put(`${k}_wall`, x, z, ry, w / BASE, 1, d / BASE, WALLS[seed % WALLS.length]);
      put(`${k}_roof`, x, z, ry, w / BASE, 1, d / BASE, ROOFS[(seed * 3 + 1) % ROOFS.length]);
      put(`${k}_fixed`, x, z, ry, w / BASE, 1, d / BASE);
      fallback.push(() => place(house(seed, w, d, floors), x, z, ry));
    },
    tube(seed, x, z, ry = 0) {
      const k = `tube${2 + (seed % 3)}`;
      put(`${k}_wall`, x, z, ry, 1, 1, 1, TUBE_COLORS[seed % TUBE_COLORS.length]);
      put(`${k}_fixed`, x, z, ry, 1, 1, 1);
      fallback.push(() => place(tubeHouse(seed), x, z, ry));
    },
    tree(seed, s, x, z) {
      put('tree_trunk', x, z, seed, s, s, s);
      put('tree_crown', x, z, seed, s, s, s, GREENS[seed % GREENS.length]);
      if (seed % 2) put('tree_crown2', x, z, seed, s, s, s, GREENS[(seed + 1) % GREENS.length]);
      fallback.push(() => place(tree(seed, s), x, z, 0));
    },
    lamp(x, z, ry) {
      put('lamp', x, z, ry, 1, 1, 1);
      fallback.push(() => place(lamp(), x, z, ry));
    },
    school(x, z) { // front (windows, canopy) faces -z, as in the old box block
      put('school_wall', x, z, 0, 1, 1, 1, '#F7F3EA');
      put('school_fixed', x, z, 0, 1, 1, 1);
      fallback.push(() => {
        const g = new THREE.Group();
        const mb = box(30, 11, 10, '#F7F3EA'); mb.position.y = 5.5; g.add(mb);
        for (let f = 0; f < 3; f++) { const s = box(27, 1.2, 0.1, '#8FB8D8', { roughness: 0.2 }); s.position.set(0, 2 + f * 3.4, -5.05); g.add(s); }
        const band = box(30.4, 0.6, 10.4, '#1A73E8'); band.position.y = 11; g.add(band);
        place(g, x, z, 0);
      });
    },
    async load() {
      try {
        const [gltf, plaster, tiles] = await Promise.all([
          new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/props.glb'), detail('plaster'), detail('tiles'),
        ]);
        const mats = {
          wall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: plaster.clone(), color: new THREE.Color().setScalar(1 / TEX.plaster.mean) }),
          roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, map: tiles.clone(), color: new THREE.Color().setScalar(1 / TEX.tiles.mean) }),
          crown: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: new THREE.Color().setScalar(1.1) }),
          fixed: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
        };
        mats.wall.map.repeat.setScalar(1 / TEX.plaster.period);
        mats.roof.map.repeat.setScalar(1 / TEX.tiles.period);
        const matFor = (name) => name.endsWith('_wall') ? mats.wall : name.endsWith('_roof') ? mats.roof : name.includes('crown') ? mats.crown : mats.fixed;
        const meshes = [];
        for (const [name, list] of Object.entries(parts)) {
          const src = gltf.scene.getObjectByName(name);
          if (!src?.isMesh) throw new Error(`props.glb: missing ${name}`);
          const im = new THREE.InstancedMesh(src.geometry, matFor(name), list.length);
          list.forEach(({ m, c }, i) => { im.setMatrixAt(i, m); if (c) im.setColorAt(i, c); });
          im.castShadow = im.receiveShadow = true;
          im.frustumCulled = false; // instances span the whole map
          im.name = `props:${name}`;
          meshes.push(im);
        }
        meshes.forEach((m) => scene.add(m));
      } catch (err) {
        console.warn('props.glb unavailable, using box kit:', err);
        fallback.forEach((f) => f());
      }
    },
  };
  return api;
}
