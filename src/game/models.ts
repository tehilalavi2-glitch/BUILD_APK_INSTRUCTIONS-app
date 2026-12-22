import * as THREE from 'three';
import { PetSpecies, PlayerAppearance, VehicleType, WorldLocation } from './types';
import { ProceduralTexturePack } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

function makeLabelSprite(text: string, bg: string, fg = '#ffffff'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 88, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '700 40px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.4, 1.62, 1);
  return sprite;
}

export function buildCharacterRig(appearance: PlayerAppearance, shadowTex?: THREE.Texture): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinTone, roughness: 0.65, metalness: 0.02 });
  const topMat = new THREE.MeshStandardMaterial({ color: appearance.topColor, roughness: 0.72, metalness: 0.04 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: appearance.bottomColor, roughness: 0.78, metalness: 0.03 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: appearance.shoeColor, roughness: 0.45, metalness: 0.1 });
  const hairMat = new THREE.MeshStandardMaterial({ color: appearance.hairColor, roughness: 0.6, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, metalness: 0.05 });

  // Soft contact shadow directly under character feet
  if (shadowTex) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    root.add(sh);
  }

  // Legs (pivot at hip y = 0.72)
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.72, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.56, 10), bottomMat);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    g.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.34), shoeMat);
    shoe.position.set(0, -0.64, 0.06);
    shoe.castShadow = true;
    g.add(shoe);
    return g;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  body.add(leftLeg, rightLeg);

  // Torso (dress/suit/chef/casual variants)
  if (appearance.outfitStyle === 'dress') {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.62, 14), topMat);
    skirt.position.y = 0.84;
    skirt.castShadow = true;
    body.add(skirt);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.28), topMat);
    upper.position.y = 1.24;
    upper.castShadow = true;
    body.add(upper);
  } else {
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.26), bottomMat);
    pelvis.position.y = 0.78;
    pelvis.castShadow = true;
    body.add(pelvis);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.3), topMat);
    torso.position.y = 1.16;
    torso.castShadow = true;
    body.add(torso);

    if (appearance.outfitStyle === 'chef' || appearance.outfitStyle === 'garden') {
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.58, 0.04),
        appearance.outfitStyle === 'chef' ? accentMat : bottomMat
      );
      apron.position.set(0, 1.02, 0.16);
      body.add(apron);
    }
    if (appearance.outfitStyle === 'suit') {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.04), new THREE.MeshStandardMaterial({ color: '#b83b3b', roughness: 0.4 }));
      tie.position.set(0, 1.2, 0.16);
      body.add(tie);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.04), accentMat);
      collar.position.set(0, 1.4, 0.16);
      body.add(collar);
    }
  }

  // Arms (pivot at shoulder y = 1.4)
  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.4, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.46, 8), topMat);
    sleeve.position.y = -0.23;
    sleeve.castShadow = true;
    g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
    hand.position.y = -0.5;
    g.add(hand);
    return g;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  body.add(leftArm, rightArm);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 8), skinMat);
  neck.position.y = 1.5;
  body.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.82;
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  cranium.scale.set(1, 1.05, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  // Eyes & smile
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  lEye.position.set(-0.09, 0.02, 0.23);
  const rEye = lEye.clone();
  rEye.position.x = 0.09;
  head.add(lEye, rEye);

  const cheekMat = new THREE.MeshStandardMaterial({ color: '#e5989b', roughness: 0.8 });
  const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), cheekMat);
  lCheek.scale.set(1, 0.6, 0.4);
  lCheek.position.set(-0.14, -0.05, 0.22);
  const rCheek = lCheek.clone();
  rCheek.position.x = 0.14;
  head.add(lCheek, rCheek);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: '#9e4d4d', roughness: 0.5 })
  );
  smile.position.set(0, -0.075, 0.235);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // Hair styles
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.03;
  hairCap.castShadow = true;
  head.add(hairCap);

  if (appearance.hairStyle === 'bob') {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.26), hairMat);
    back.position.set(0, -0.06, -0.14);
    head.add(back);
  } else if (appearance.hairStyle === 'curly') {
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), hairMat);
      const a = (i / 6) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 0.22, 0.18, Math.sin(a) * 0.2 - 0.04);
      head.add(puff);
    }
  } else if (appearance.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), hairMat);
    bun.position.set(0, 0.26, -0.18);
    head.add(bun);
  } else if (appearance.hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 10), hairMat);
    tail.position.set(0, 0.02, -0.32);
    tail.rotation.x = -Math.PI * 0.65;
    head.add(tail);
  } else if (appearance.hairStyle === 'cap') {
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: appearance.topColor, roughness: 0.6 }));
    capDome.position.y = 0.05;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.26), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
    brim.position.set(0, 0.07, 0.27);
    head.add(capDome, brim);
  }

  // Accessories
  if (appearance.accessory === 'glasses') {
    const rimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.25 });
    const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 14), rimMat);
    lRim.position.set(-0.09, 0.02, 0.265);
    const rRim = lRim.clone();
    rRim.position.x = 0.09;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), rimMat);
    bridge.position.set(0, 0.025, 0.265);
    head.add(lRim, rRim, bridge);
  } else if (appearance.accessory === 'hat') {
    const strawMat = new THREE.MeshStandardMaterial({ color: '#e2c286', roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 16), strawMat);
    brim.position.y = 0.16;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.2, 16), strawMat);
    crown.position.y = 0.26;
    head.add(brim, crown);
  } else if (appearance.accessory === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.46, 0.2),
      new THREE.MeshStandardMaterial({ color: '#c46f3d', roughness: 0.7 })
    );
    pack.position.set(0, 1.16, -0.24);
    pack.castShadow = true;
    body.add(pack);
  } else if (appearance.accessory === 'scarf') {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.055, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#c94c5b', roughness: 0.8 })
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.48;
    body.add(scarf);
  } else if (appearance.accessory === 'bag') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.26, 0.26),
      new THREE.MeshStandardMaterial({ color: '#9c5243', roughness: 0.6 })
    );
    bag.position.set(0.32, 0.86, 0.02);
    body.add(bag);
  }

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg };
}

export function buildPetModel(species: PetSpecies, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3 });

  if (species === 'bird') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat);
    body.position.y = 0.32;
    body.scale.set(0.9, 1, 1.25);
    body.castShadow = true;
    g.add(body);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), new THREE.MeshStandardMaterial({ color: '#e6a22e', roughness: 0.4 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.36, 0.3);
    g.add(beak);
    const lWing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.26), mat);
    lWing.position.set(-0.22, 0.34, 0);
    const rWing = lWing.clone();
    rWing.position.x = 0.22;
    g.add(lWing, rWing);
    return g;
  }

  const size = species === 'hamster' ? 0.58 : species === 'rabbit' ? 0.78 : species === 'cat' ? 0.9 : 1.05;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42 * size, 0.34 * size, 0.62 * size), mat);
  torso.position.y = 0.34 * size;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * size, 12, 10), mat);
  head.position.set(0, 0.54 * size, 0.32 * size);
  head.castShadow = true;
  g.add(head);

  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.03 * size, 6, 6), darkMat);
  lEye.position.set(-0.09 * size, 0.58 * size, 0.52 * size);
  const rEye = lEye.clone();
  rEye.position.x = 0.09 * size;
  g.add(lEye, rEye);

  // Ears by species
  if (species === 'rabbit') {
    const lEar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.38, 8), mat);
    lEar.position.set(-0.09 * size, 0.84 * size, 0.26 * size);
    const rEar = lEar.clone();
    rEar.position.x = 0.09 * size;
    g.add(lEar, rEar);
  } else if (species === 'cat' || species === 'dog') {
    const lEar = new THREE.Mesh(new THREE.ConeGeometry(0.08 * size, 0.18 * size, 6), mat);
    lEar.position.set(-0.14 * size, 0.76 * size, 0.28 * size);
    const rEar = lEar.clone();
    rEar.position.x = 0.14 * size;
    g.add(lEar, rEar);
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * size, 0.05 * size, species === 'rabbit' ? 0.12 : 0.34 * size, 6), mat);
  tail.position.set(0, 0.44 * size, -0.36 * size);
  tail.rotation.x = -0.6;
  g.add(tail);

  // 4 paws
  const legGeo = new THREE.BoxGeometry(0.1 * size, 0.2 * size, 0.1 * size);
  [
    [-0.14, -0.2],
    [0.14, -0.2],
    [-0.14, 0.2],
    [0.14, 0.2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(lx * size, 0.1 * size, lz * size);
    g.add(leg);
  });

  return g;
}

export function buildVehicleModel(type: VehicleType, colorHex = '#3b739c'): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#d0d7de', metalness: 0.85, roughness: 0.25 });
  const paintMat = new THREE.MeshPhysicalMaterial({ color: colorHex, metalness: 0.45, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#78b3d4', metalness: 0.35, roughness: 0.15, transparent: true, opacity: 0.8 });

  if (type === 'car') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.1), paintMat);
    chassis.position.y = 0.68;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 2.15), paintMat);
    cabin.position.set(0, 1.32, -0.22);
    cabin.castShadow = true;
    group.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.54, 0.08), glassMat);
    windshield.position.set(0, 1.3, 0.86);
    windshield.rotation.x = -0.2;
    group.add(windshield);

    const rearWindow = windshield.clone();
    rearWindow.position.z = -1.3;
    rearWindow.rotation.x = 0.2;
    group.add(rearWindow);

    const headMat = new THREE.MeshStandardMaterial({ color: '#fff8d6', emissive: '#ffdf73', emissiveIntensity: 0.8 });
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headMat);
      hl.position.set(hx, 0.72, 2.06);
      group.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: '#c93434', emissive: '#a82222', emissiveIntensity: 0.6 }));
      tl.position.set(hx, 0.72, -2.06);
      group.add(tl);
    });

    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12);
    rimGeo.rotateZ(Math.PI / 2);
    [
      [-1.08, 0.42, 1.25],
      [1.08, 0.42, 1.25],
      [-1.08, 0.42, -1.25],
      [1.08, 0.42, -1.25],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Group();
      w.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(wheelGeo, rubberMat);
      tire.castShadow = true;
      w.add(tire, new THREE.Mesh(rimGeo, metalMat));
      group.add(w);
      wheels.push(w);
    });
  } else if (type === 'bicycle' || type === 'scooter') {
    const r = type === 'bicycle' ? 0.38 : 0.22;
    const wGeo = new THREE.TorusGeometry(r, 0.06, 8, 16);
    wGeo.rotateY(Math.PI / 2);

    const fw = new THREE.Mesh(wGeo, rubberMat);
    fw.position.set(0, r + 0.04, 0.68);
    const rw = new THREE.Mesh(wGeo, rubberMat);
    rw.position.set(0, r + 0.04, -0.68);
    group.add(fw, rw);
    wheels.push(fw, rw);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(type === 'scooter' ? 0.34 : 0.14, 0.1, 1.35),
      paintMat
    );
    deck.position.set(0, type === 'scooter' ? 0.34 : 0.66, 0);
    deck.castShadow = true;
    group.add(deck);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, type === 'scooter' ? 1.0 : 0.85, 8), metalMat);
    stem.position.set(0, type === 'scooter' ? 0.82 : 0.92, 0.62);
    group.add(stem);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8), rubberMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, type === 'scooter' ? 1.3 : 1.3, 0.62);
    group.add(bar);

    if (type === 'bicycle') {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), rubberMat);
      seat.position.set(0, 0.92, -0.26);
      group.add(seat);
    }
  }

  return { group, wheels };
}

export function buildBuilding(
  loc: WorldLocation,
  textures: ProceduralTexturePack,
  windowMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(loc.x, 0, loc.z);

  const wallMat = new THREE.MeshStandardMaterial({
    color: loc.color,
    map: textures.facadeTile,
    roughness: 0.78,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: loc.accent,
    roughness: 0.55,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9fd0eb',
    emissive: '#ffd580',
    emissiveIntensity: 0.0,
    roughness: 0.16,
    metalness: 0.45,
  });
  windowMats.push(glassMat);

  // Foundation curb pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(loc.w + 2.4, 0.22, loc.d + 2.4),
    new THREE.MeshStandardMaterial({ color: '#cbc4b8', map: textures.sidewalk, roughness: 0.85 })
  );
  pad.position.y = 0.11;
  pad.receiveShadow = true;
  g.add(pad);

  if (loc.id === 'park' || loc.id === 'animal_park' || loc.id === 'farm' || loc.id === 'beach' || loc.id === 'shopping_street') {
    // Open-air zones built specifically in worldEngine
    const sign = makeLabelSprite(loc.name, loc.accent);
    sign.position.set(0, 6.2, 0);
    g.add(sign);
    return g;
  }

  const height =
    loc.id === 'hotel'
      ? 14.5
      : loc.id === 'airport'
        ? 7.2
        : loc.id === 'supermarket' || loc.id === 'recreation'
          ? 6.4
          : 5.8;

  // Main building body
  const body = new THREE.Mesh(new THREE.BoxGeometry(loc.w, height, loc.d), wallMat);
  body.position.y = height / 2 + 0.2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof cornice / pitched roof
  if (loc.id === 'home' || loc.id === 'pet_clinic' || loc.id === 'bakery') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(loc.w, loc.d) * 0.78, 3.8, 4), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = height + 2.05;
    roof.scale.set(loc.w / Math.max(loc.w, loc.d), 1, loc.d / Math.max(loc.w, loc.d));
    roof.castShadow = true;
    g.add(roof);
  } else {
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(loc.w + 0.7, 0.7, loc.d + 0.7), accentMat);
    cornice.position.y = height + 0.52;
    cornice.castShadow = true;
    g.add(cornice);
  }

  // Front entrance door (south +Z face)
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.0, 0.22),
    new THREE.MeshStandardMaterial({ color: loc.id === 'home' ? '#7c4a2d' : '#2f4858', roughness: 0.45 })
  );
  door.position.set(0, 1.7, loc.d / 2 + 0.08);
  g.add(door);

  // Striped awning over shop doors
  if (loc.category === 'business' || loc.category === 'shop') {
    const awningTex =
      loc.id === 'bakery' || loc.id === 'fashion' || loc.id === 'beauty_store'
        ? textures.awningPink
        : loc.id === 'restaurant' || loc.id === 'furniture_store'
          ? textures.awningWarm
          : textures.awningBlue;
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(loc.w * 0.78, 0.28, 2.2),
      new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.75 })
    );
    awning.position.set(0, 3.7, loc.d / 2 + 1.05);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    g.add(awning);
  }

  // Front & side windows
  const rows = loc.id === 'hotel' ? 4 : 1;
  const cols = Math.max(2, Math.floor(loc.w / 3.6));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = -((cols - 1) * 2.6) / 2 + c * 2.6;
      if (r === 0 && Math.abs(wx) < 1.8) continue; // skip doorway
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 0.14), glassMat);
      win.position.set(wx, 2.5 + r * 3.0, loc.d / 2 + 0.06);
      g.add(win);
      if (loc.id === 'hotel') {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.75), accentMat);
        bal.position.set(wx, 1.7 + r * 3.0, loc.d / 2 + 0.38);
        g.add(bal);
      }
    }
  }

  // Extra architectural landmarks
  if (loc.id === 'airport') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 14, 12), wallMat);
    tower.position.set(loc.w / 2 - 2.6, 7.2, -loc.d / 2 + 1.8);
    tower.castShadow = true;
    g.add(tower);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.8, 2.4, 12), glassMat);
    pod.position.set(loc.w / 2 - 2.6, 15.0, -loc.d / 2 + 1.8);
    g.add(pod);
  }

  if (loc.id === 'bakery') {
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.1), new THREE.MeshStandardMaterial({ color: '#a86448', roughness: 0.9 }));
    chimney.position.set(loc.w * 0.28, height + 2.2, -loc.d * 0.18);
    chimney.castShadow = true;
    g.add(chimney);
  }

  if (loc.id === 'hotel') {
    // Swimming pool in front-east side
    const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 5.2), new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.7 }));
    poolFrame.position.set(0, 0.18, loc.d / 2 + 4.4);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 4.4),
      new THREE.MeshStandardMaterial({ color: '#39a7cc', roughness: 0.15, metalness: 0.25 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.37, loc.d / 2 + 4.4);
    g.add(poolFrame, water);
  }

  // Door interaction beacon ring on ground
  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.38, 28),
    new THREE.MeshBasicMaterial({ color: loc.accent, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  beacon.rotation.x = -Math.PI / 2;
  beacon.position.set(loc.doorX - loc.x, 0.08, loc.doorZ - loc.z);
  g.add(beacon);

  // Clean readable signboard above entrance
  const sign = makeLabelSprite(loc.name, loc.accent);
  sign.position.set(0, height + (loc.id === 'home' ? 5.6 : 3.2), loc.d * 0.1);
  g.add(sign);

  return g;
}

export function buildAirplane(): THREE.Group {
  const plane = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', metalness: 0.25, roughness: 0.28, clearcoat: 0.7 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#29628f', roughness: 0.4, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.4 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 10.5, 14), whiteMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.y = 1.6;
  fuselage.castShadow = true;
  plane.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.3, 14), whiteMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.6, 6.4);
  plane.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.6, 14), whiteMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 1.6, -6.5);
  plane.add(tailCone);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 2.2), whiteMat);
  wing.position.set(0, 1.35, 0.4);
  wing.castShadow = true;
  plane.add(wing);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.6, 1.9), blueMat);
  tailFin.position.set(0, 3.0, -5.6);
  plane.add(tailFin);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.1), blueMat);
  hStab.position.set(0, 1.9, -5.8);
  plane.add(hStab);

  [-2.6, 2.6].forEach((ex) => {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.6, 12), darkMat);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, 0.95, 0.8);
    plane.add(eng);
  });

  return plane;
}

export function buildFurnitureMesh(itemId: string): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6e46', roughness: 0.65 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#6e492c', roughness: 0.7 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f2ece1', roughness: 0.8 });

  switch (itemId) {
    case 'bed': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.38, 2.6), darkWood);
      frame.position.y = 0.22;
      frame.castShadow = true;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 2.4), creamMat);
      mattress.position.y = 0.56;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, 1.55), new THREE.MeshStandardMaterial({ color: '#5c82a8', roughness: 0.85 }));
      blanket.position.set(0, 0.68, 0.4);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.48), creamMat);
      pillow.position.set(0, 0.78, -0.85);
      const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.18), darkWood);
      headboard.position.set(0, 0.65, -1.24);
      g.add(frame, mattress, blanket, pillow, headboard);
      break;
    }
    case 'sofa': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.05), new THREE.MeshStandardMaterial({ color: '#5e7f6d', roughness: 0.85 }));
      base.position.y = 0.32;
      base.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.28), new THREE.MeshStandardMaterial({ color: '#4c6959', roughness: 0.85 }));
      back.position.set(0, 0.72, -0.4);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 1.05), new THREE.MeshStandardMaterial({ color: '#4c6959', roughness: 0.85 }));
      armL.position.set(-1.2, 0.58, 0);
      const armR = armL.clone();
      armR.position.x = 1.2;
      g.add(base, back, armL, armR);
      break;
    }
    case 'table': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.4), woodMat);
      top.position.y = 0.82;
      top.castShadow = true;
      g.add(top);
      [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 0.12), darkWood);
        leg.position.set(x, 0.41, z);
        g.add(leg);
      });
      break;
    }
    case 'chair': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.7), new THREE.MeshStandardMaterial({ color: '#c47b4d', roughness: 0.75 }));
      seat.position.y = 0.48;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 0.12), new THREE.MeshStandardMaterial({ color: '#a8653c', roughness: 0.75 }));
      back.position.set(0, 0.8, -0.3);
      g.add(seat, back);
      [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), darkWood);
        leg.position.set(x, 0.24, z);
        g.add(leg);
      });
      break;
    }
    case 'wardrobe': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 0.85), woodMat);
      body.position.y = 1.15;
      body.castShadow = true;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 0.88), darkWood);
      line.position.y = 1.15;
      g.add(body, line);
      break;
    }
    case 'rug': {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 2.0), new THREE.MeshStandardMaterial({ color: '#c9a67d', roughness: 0.95 }));
      rug.position.y = 0.03;
      rug.receiveShadow = true;
      g.add(rug);
      break;
    }
    case 'lamp': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.7, 10), new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.3 }));
      pole.position.y = 0.85;
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.48, 14), new THREE.MeshStandardMaterial({ color: '#f5d98a', emissive: '#e8b94d', emissiveIntensity: 0.55, roughness: 0.6 }));
      shade.position.y = 1.75;
      g.add(pole, shade);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10), new THREE.MeshStandardMaterial({ color: '#b86842', roughness: 0.85 }));
      pot.position.y = 0.22;
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshStandardMaterial({ color: '#4c8f52', roughness: 0.8 }));
      leaves.position.y = 0.72;
      leaves.castShadow = true;
      g.add(pot, leaves);
      break;
    }
    case 'kitchen_counter': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.92, 0.85), creamMat);
      base.position.y = 0.46;
      base.castShadow = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.1, 0.92), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.35, metalness: 0.2 }));
      top.position.y = 0.96;
      g.add(base, top);
      break;
    }
    case 'fridge': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.88), new THREE.MeshStandardMaterial({ color: '#78aeb8', roughness: 0.3, metalness: 0.25 }));
      body.position.y = 1.0;
      body.castShadow = true;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.8, roughness: 0.2 }));
      handle.position.set(0.32, 1.18, 0.46);
      g.add(body, handle);
      break;
    }
    case 'stove': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.96, 0.85), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.5 }));
      body.position.y = 0.48;
      body.castShadow = true;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.44, 0.06), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.6 }));
      glass.position.set(0, 0.46, 0.42);
      g.add(body, glass);
      break;
    }
    default: {
      // bathtub
      const tub = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.68, 1.05), creamMat);
      tub.position.y = 0.34;
      tub.castShadow = true;
      const water = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.8), new THREE.MeshStandardMaterial({ color: '#6ec0d9', roughness: 0.15 }));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.69;
      g.add(tub, water);
      break;
    }
  }
  return g;
}
