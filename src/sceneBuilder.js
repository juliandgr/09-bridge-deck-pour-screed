import * as THREE from 'three';

function matteMat(color, roughness = 0.88, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

/**
 * Helper to create a dynamic segmented strip BufferGeometry whose Y-profile
 * conforms smoothly to live Euler-Bernoulli girder camber & dead-load deflection.
 */
function createFlexStrip(segments, width, thickness, material) {
  const quadCount = segments * 3;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(quadCount * 4 * 3);
  const indices = [];
  for (let q = 0; q < quadCount; q++) {
    const b = q * 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, geo, positions, segments, width, thickness };
}

function setQuad(pos, qi, p0, p1, p2, p3) {
  const o = qi * 12;
  pos[o + 0] = p0[0]; pos[o + 1] = p0[1]; pos[o + 2] = p0[2];
  pos[o + 3] = p1[0]; pos[o + 4] = p1[1]; pos[o + 5] = p1[2];
  pos[o + 6] = p2[0]; pos[o + 7] = p2[1]; pos[o + 8] = p2[2];
  pos[o + 9] = p3[0]; pos[o + 10] = p3[1]; pos[o + 11] = p3[2];
}

function updateFlexStrip(strip, xStart, xEnd, zCenter, yFunc) {
  const { segments, width, thickness, positions, geo } = strip;
  const hw = width * 0.5;
  const z0 = zCenter - hw;
  const z1 = zCenter + hw;
  let qi = 0;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const x0 = THREE.MathUtils.lerp(xStart, xEnd, t0);
    const x1 = THREE.MathUtils.lerp(xStart, xEnd, t1);
    const y0 = yFunc(x0);
    const y1 = yFunc(x1);
    setQuad(positions, qi++, [x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]);
    setQuad(positions, qi++, [x0, y0, z1], [x0, y0 - thickness, z1], [x1, y1 - thickness, z1], [x1, y1, z1]);
    setQuad(positions, qi++, [x1, y1, z0], [x1, y1 - thickness, z0], [x0, y0 - thickness, z0], [x0, y0, z0]);
  }
  geo.attributes.position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

/**
 * Early-Morning River Fog / Cool Dawn Mist Bridge Deck Pour & Screed Diorama.
 * Clear 3-zone deck placement visual:
 *   1) Ahead of screed: galvanized SIP decking + green epoxy rebar mat + fresh wet concrete mound + pump pour stream
 *   2) Behind screed: glossy wet gray screeded concrete w/ transverse broom-tining texture, mist fogger & crack web
 *   3) Trailing behind finishers: individual staggered wet-burlap curing mats + rolled burlap cylinder + soaker hose
 * Plus: 5 flexing steel plate girders + cross-frames + horizontal finish-grade Camber Datum Laser Line & Midspan Gauge!
 */
export function buildBridgeDeckDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  scene.background = new THREE.Color('#232E3B');
  scene.fog = new THREE.Fog('#232E3B', 105, 235);

  const hemiLight = new THREE.HemisphereLight('#CCE1F4', '#69594D', 0.94);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFDAB5', 2.45);
  sunLight.position.set(36, 44, 28);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 155;
  const sd = 34;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const coolFill = new THREE.DirectionalLight('#9AC2E4', 0.56);
  coolFill.position.set(-34, 24, -26);
  scene.add(coolFill);

  // =========================================================================
  // 1. LAYERED RIVER VALLEY SLAB, SOLID PRISM EMBANKMENTS & REFLECTIVE RIVER
  // =========================================================================
  const SLAB_W = 56;
  const SLAB_D = 34;
  const Y_WATER = 0.0;
  const Y_BANK = 4.6;
  const Y_DECK_BASE = 5.45;
  const X_ABUT = 19.2;
  const X_PIER = 11.4;

  const bedrock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 2.8, SLAB_D),
    matteMat('#3E464E', 0.96, 0.02)
  );
  bedrock.position.y = -3.8;
  scene.add(bedrock);

  const clayStrata = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 1.4, SLAB_D),
    matteMat('#7B5B45', 0.94, 0.02)
  );
  clayStrata.position.y = -1.7;
  scene.add(clayStrata);

  const riverBed = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.45, SLAB_D),
    matteMat('#5B6264', 0.94, 0.02)
  );
  riverBed.position.y = -0.82;
  scene.add(riverBed);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#386477',
    roughness: 0.16,
    metalness: 0.34,
    transparent: true,
    opacity: 0.88,
    flatShading: true,
  });
  const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(33.5, 0.65, SLAB_D - 0.06), waterMat);
  waterMesh.position.y = -0.32;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  const rippleMat = new THREE.MeshBasicMaterial({ color: '#A9CEDE', transparent: true, opacity: 0.24, depthWrite: false });
  const ripples = [];
  for (let i = 0; i < 14; i++) {
    const rm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 2.8 + (i % 3) * 1.4), rippleMat);
    const rx = -10.5 + i * 1.62;
    const rz = -13 + ((i * 7.3) % 26);
    rm.position.set(rx, Y_WATER + 0.03, rz);
    scene.add(rm);
    ripples.push({ mesh: rm, baseZ: rz, speed: 0.7 + (i % 4) * 0.22 });
  }

  const grassMat = matteMat('#607E51', 0.92, 0.02);
  const bankSoilMat = matteMat('#88664C', 0.94, 0.02);
  const gravelPadMat = matteMat('#9A9D9B', 0.92, 0.03);
  const concMat = matteMat('#C9CCC7', 0.88, 0.03);
  const darkMetal = matteMat('#303840', 0.62, 0.42);
  const rockMat = matteMat('#7C8388', 0.92, 0.04);

  [-1, 1].forEach((side) => {
    const bankTop = new THREE.Mesh(new THREE.BoxGeometry(9.5, Y_BANK + 1.0, SLAB_D), bankSoilMat);
    bankTop.position.set(side * 23.25, (Y_BANK - 1.0) / 2, 0);
    bankTop.receiveShadow = true;
    scene.add(bankTop);

    const bankGrass = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.24, SLAB_D), grassMat);
    bankGrass.position.set(side * 23.25, Y_BANK + 0.08, 0);
    bankGrass.receiveShadow = true;
    scene.add(bankGrass);

    // Solid right-triangular embankment prism (ZERO void!)
    const bankShape = new THREE.Shape();
    bankShape.moveTo(0, -1.0);
    bankShape.lineTo(0, Y_BANK + 0.16);
    bankShape.lineTo(-side * 5.2, -1.0);
    bankShape.closePath();
    const slopeGeo = new THREE.ExtrudeGeometry(bankShape, { depth: SLAB_D, bevelEnabled: false });
    slopeGeo.translate(side * 18.5, 0, -SLAB_D * 0.5);
    const slope = new THREE.Mesh(slopeGeo, bankSoilMat);
    slope.receiveShadow = true;
    scene.add(slope);

    const approach = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.14, 11.2), gravelPadMat);
    approach.position.set(side * 23.25, Y_BANK + 0.22, 0);
    approach.receiveShadow = true;
    scene.add(approach);

    // Concrete Bridge Abutment & Wingwalls
    const abutStem = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 11.8), concMat);
    abutStem.position.set(side * X_ABUT, 2.6, 0);
    abutStem.castShadow = true;
    abutStem.receiveShadow = true;
    scene.add(abutStem);

    [-6.2, 6.2].forEach((wz) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.8, 0.72), concMat);
      wing.position.set(side * (X_ABUT + 1.5), 3.1, wz);
      wing.rotation.y = side * (wz > 0 ? -0.35 : 0.35);
      wing.castShadow = true;
      scene.add(wing);
    });

    // Granite riprap boulders armoring the embankment slope
    for (let r = 0; r < 18; r++) {
      const rz = -14.5 + r * 1.72;
      const rx = side * (14.4 + (r % 3) * 1.15);
      const ry = 0.25 + (r % 3) * 0.95;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58 + (r % 2) * 0.2, 0), rockMat);
      rock.position.set(rx, ry, rz);
      rock.scale.set(1.25, 0.75, 1.1);
      rock.castShadow = true;
      scene.add(rock);
    }

    // Twin Concrete Hammerhead River Piers
    const pierGroup = new THREE.Group();
    pierGroup.position.set(side * X_PIER, 0, 0);

    const footing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 10.2), matteMat('#8E9498', 0.9, 0.04));
    footing.position.y = -0.35;
    pierGroup.add(footing);

    [-3.1, 3.1].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 4.1, 10), concMat);
      col.position.set(0, 1.9, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      pierGroup.add(col);
    });

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 11.2), concMat);
    cap.position.y = 4.18;
    cap.castShadow = true;
    cap.receiveShadow = true;
    pierGroup.add(cap);

    [-4.2, -2.1, 0, 2.1, 4.2].forEach((gz) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.65), darkMetal);
      pad.position.set(0, 4.72, gz);
      pierGroup.add(pad);
    });

    scene.add(pierGroup);
  });

  // 44 Sculpted 3-Tone Pines & Golden Dawn Birches on Both Banks
  const trunkMat = matteMat('#544031', 0.94, 0.02);
  const foliageMats = [
    matteMat('#315137', 0.9, 0.02),
    matteMat('#416645', 0.9, 0.02),
    matteMat('#26422D', 0.9, 0.02),
    matteMat('#B58A4A', 0.88, 0.02),
  ];

  function addPineTree(x, y, z, s, idx) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.20 * s, 1.8 * s, 5), trunkMat);
    tr.position.set(x, y + 0.9 * s, z);
    tr.castShadow = true;
    scene.add(tr);
    const fMat = foliageMats[idx % 7 === 0 ? 3 : idx % 3];
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.25 * s, 2.6 * s, 6), fMat);
    c1.position.set(x, y + 2.5 * s, z);
    c1.castShadow = true;
    scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.90 * s, 2.0 * s, 6), fMat);
    c2.position.set(x, y + 3.8 * s, z);
    c2.castShadow = true;
    scene.add(c2);
  }

  let treeIdx = 0;
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 22; i++) {
      const row = i < 11 ? -1 : 1;
      const k = i % 11;
      const tx = side * (19.6 + (k % 4) * 2.35 + Math.sin(k * 2.1) * 0.45);
      const tz = row * (7.2 + Math.floor(k / 4) * 3.2 + (k % 2) * 1.15);
      const sc = 0.82 + ((i * 13) % 5) * 0.11;
      addPineTree(tx, Y_BANK + 0.15, tz, sc, treeIdx++);
    }
  });

  // =========================================================================
  // 2. 5 FLEXING WEATHERING-STEEL I-GIRDERS, CROSS-FRAMES & CAMBER DATUM LINE
  // =========================================================================
  const girderWebMat = matteMat('#6E4634', 0.72, 0.36);
  const girderFlangeMat = matteMat('#583728', 0.68, 0.42);
  const girderZList = [-4.2, -2.1, 0, 2.1, 4.2];
  const girderStrips = girderZList.map((gz) => {
    const web = createFlexStrip(24, 0.24, 0.72, girderWebMat);
    const botFlange = createFlexStrip(24, 0.52, 0.10, girderFlangeMat);
    scene.add(web.mesh, botFlange.mesh);
    return { web, botFlange, gz };
  });

  // Steel transverse cross-frame diaphragms between girders along the span
  const diaphragmXs = [-15.2, -7.6, 0, 7.6, 15.2];
  const diaphragms = diaphragmXs.map((dx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 8.4), girderFlangeMat);
    scene.add(m);
    return { mesh: m, x: dx };
  });

  // Timber deck-overhang fascia formwork along both outer edges (real bridge deck construction detail!)
  const formWoodMat = matteMat('#B8915E', 0.88, 0.04);
  const fasciaN = createFlexStrip(24, 0.22, 0.42, formWoodMat);
  const fasciaS = createFlexStrip(24, 0.22, 0.42, formWoodMat);
  scene.add(fasciaN.mesh, fasciaS.mesh);

  // Horizontal Finish-Grade Elevation Datum Laser Line + Live Midspan Camber Gauge Staff!
  const datumMat = new THREE.MeshBasicMaterial({ color: '#4CE0B3', transparent: true, opacity: 0.85 });
  const datumLine = new THREE.Mesh(new THREE.BoxGeometry(X_PIER * 2, 0.06, 0.06), datumMat);
  datumLine.position.set(0, Y_DECK_BASE + 0.32, 5.45);
  scene.add(datumLine);

  // Glowing pier datum benchmarks at x = ±X_PIER
  [-X_PIER, X_PIER].forEach((px) => {
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.35, 8), datumMat);
    bm.position.set(px, Y_DECK_BASE + 0.32, 5.45);
    scene.add(bm);
  });

  // Live Midspan Camber Gauge Bar (connects straight datum line to flexing midspan deck edge!)
  const camberBarMat = new THREE.MeshBasicMaterial({ color: '#4CE0B3' });
  const camberBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), camberBarMat);
  scene.add(camberBar);
  const camberDot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), camberBarMat);
  scene.add(camberDot);

  // =========================================================================
  // 3. 3-ZONE BRIDGE DECK: SIP+REBAR -> WET GRAY CONCRETE -> STAGGERED BURLAP
  // =========================================================================
  // Zone 1: Galvanized SIP metal decking + bright green epoxy-coated rebar mat
  const sipMat = matteMat('#8E969E', 0.56, 0.44);
  const sipStrip = createFlexStrip(24, 9.7, 0.14, sipMat);
  scene.add(sipStrip.mesh);

  const rebarGroup = new THREE.Group();
  const rebarMat = matteMat('#2AB366', 0.58, 0.25);
  const transRebars = [];
  for (let i = 0; i < 34; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 9.2), rebarMat);
    rebarGroup.add(bar);
    transRebars.push(bar);
  }
  const longRebars = [];
  for (let j = -4.2; j <= 4.2; j += 1.05) {
    const lb = createFlexStrip(24, 0.07, 0.05, rebarMat);
    lb.mesh.castShadow = false;
    rebarGroup.add(lb.mesh);
    longRebars.push({ strip: lb, z: j });
  }
  scene.add(rebarGroup);

  // Zone 2: Freshly Screeded Wet Gray Concrete (glossy wet concrete gray with broom-tining texture!)
  const wetConcMat = new THREE.MeshStandardMaterial({
    color: '#A5ACB0',
    roughness: 0.34,
    metalness: 0.08,
    flatShading: true,
  });
  const wetDeckStrip = createFlexStrip(24, 9.8, 0.30, wetConcMat);
  scene.add(wetDeckStrip.mesh);

  // Crisp transverse broom-tining texture ribs across the exposed freshly screeded concrete!
  const tineMat = new THREE.MeshBasicMaterial({ color: '#848C91', transparent: true, opacity: 0.55 });
  const tineRibs = [];
  for (let i = 0; i < 36; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 9.4), tineMat);
    scene.add(rib);
    tineRibs.push(rib);
  }

  // Sculpted wet dark-gray concrete mound piled directly ahead of the Bid-Well roller screed!
  const moundMat = new THREE.MeshStandardMaterial({
    color: '#7D8488',
    roughness: 0.26,
    metalness: 0.10,
    flatShading: true,
  });
  const concreteMound = new THREE.Group();
  for (let m = 0; m < 7; m++) {
    const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 + (m % 2) * 0.14, 0), moundMat);
    blob.position.set(0.68, 0.16, -3.4 + m * 1.12);
    blob.scale.set(1.15, 0.48, 1.35);
    concreteMound.add(blob);
  }
  scene.add(concreteMound);

  // Zone 3: Individual Staggered Wet-Burlap Curing Blankets (trailing ~6.2 units behind screed so fresh gray concrete stays clearly visible!)
  const burlapGroup = new THREE.Group();
  const burlapMatA = matteMat('#9A8868', 0.94, 0.02);
  const burlapMatB = matteMat('#857456', 0.95, 0.02); // darker soaked burlap
  const burlapPanels = [];
  for (let i = 0; i < 14; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.06, 9.15), i % 2 === 0 ? burlapMatA : burlapMatB);
    panel.receiveShadow = true;
    burlapGroup.add(panel);
    burlapPanels.push({ mesh: panel, idx: i });
  }
  // Blue water-soaker curing hose running along the north edge of the wet burlap!
  const soakerHoseMat = matteMat('#2C7BB6', 0.55, 0.12);
  const soakerHose = createFlexStrip(16, 0.12, 0.10, soakerHoseMat);
  soakerHose.mesh.castShadow = false;
  burlapGroup.add(soakerHose.mesh);
  scene.add(burlapGroup);

  // Steel screed rails along north & south deck edges
  const railMat = matteMat('#49545E', 0.55, 0.55);
  const railN = createFlexStrip(24, 0.16, 0.16, railMat);
  const railS = createFlexStrip(24, 0.16, 0.16, railMat);
  scene.add(railN.mesh, railS.mesh);

  // Plastic Shrinkage Crack Web (jagged crimson-charcoal cracks opening on exposed fresh concrete!)
  const crackGroup = new THREE.Group();
  const crackMat = new THREE.MeshBasicMaterial({ color: '#B52B22', transparent: true, opacity: 0.0 });
  const crackSegments = [];
  for (let i = 0; i < 32; i++) {
    const len = 1.15 + (i % 4) * 0.52;
    const cm = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.10), crackMat);
    const rx = -17.5 + ((i * 1.12) % 33.5);
    const rz = -3.8 + ((i * 2.9) % 7.6);
    cm.rotation.y = ((i * 1.37) % Math.PI) - Math.PI * 0.5;
    crackGroup.add(cm);
    crackSegments.push({ mesh: cm, x: rx, z: rz });
  }
  scene.add(crackGroup);

  // =========================================================================
  // 4. HERO CONSTRUCTION EQUIPMENT (BID-WELL SCREED, BOOM PUMP, MIXERS, LIGHTS)
  // =========================================================================
  const screedYellow = matteMat('#E6AC24', 0.62, 0.22);
  const pumpRed = matteMat('#C94336', 0.64, 0.20);
  const whitePaint = matteMat('#EEF2F5', 0.70, 0.12);
  const tireMat = matteMat('#1F2327', 0.92, 0.05);
  const shadMat = new THREE.MeshBasicMaterial({ color: '#14191F', transparent: true, opacity: 0.36, depthWrite: false });

  // A. Bid-Well Truss Bridge Deck Roller Screed + Finisher Work Bridge + Rolled Burlap Cylinder
  const screedGroup = new THREE.Group();
  [-5.1, 5.1].forEach((sz) => {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.55), screedYellow);
    bogie.position.set(0, 0.45, sz);
    bogie.castShadow = true;
    screedGroup.add(bogie);
  });
  [-0.45, 0.45].forEach((ox) => {
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 10.6), screedYellow);
    topChord.position.set(ox, 1.85, 0);
    topChord.castShadow = true;
    screedGroup.add(topChord);
    const botChord = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 10.6), screedYellow);
    botChord.position.set(ox, 0.75, 0);
    screedGroup.add(botChord);
  });
  for (let z = -4.2; z <= 4.2; z += 1.4) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.12), screedYellow);
    post.position.set(0, 1.3, z);
    screedGroup.add(post);
  }
  const rollerCarriage = new THREE.Group();
  const rollerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 10).rotateZ(Math.PI / 2), matteMat('#D8DFE5', 0.4, 0.55));
  rollerDrum.position.set(0.25, 0.32, 0);
  rollerCarriage.add(rollerDrum);
  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.88), pumpRed);
  motorBox.position.set(0, 0.92, 0);
  motorBox.castShadow = true;
  rollerCarriage.add(motorBox);
  screedGroup.add(rollerCarriage);

  // Trailing finisher work bridge + 2 high-vis crew members + rolled-up burlap cylinder!
  const workBridge = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 10.4), matteMat('#A8875B', 0.9, 0.04));
  workBridge.position.set(-2.2, 0.58, 0);
  workBridge.castShadow = true;
  screedGroup.add(workBridge);

  const burlapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 9.2, 10).rotateX(Math.PI / 2), burlapMatA);
  burlapRoll.position.set(-5.8, 0.34, 0);
  burlapRoll.castShadow = true;
  screedGroup.add(burlapRoll);

  [-2.6, 2.4].forEach((wz) => {
    const worker = new THREE.Group();
    worker.position.set(-2.2, 0.66, wz);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, 0.36), matteMat('#2C435E'));
    legs.position.y = 0.28;
    worker.add(legs);
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.52, 0.42), matteMat('#DDF22E', 0.65, 0.05));
    vest.position.y = 0.78;
    vest.castShadow = true;
    worker.add(vest);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), whitePaint);
    hat.position.y = 1.2;
    worker.add(hat);
    screedGroup.add(worker);
  });

  // Animated water-mist fogger spray hovering over the freshly screeded wet gray concrete
  const foggerGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({ color: '#E8F6FF', transparent: true, opacity: 0.42, depthWrite: false });
  const mistPuffs = [];
  for (let i = 0; i < 10; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 0), mistMat);
    const pz = -4.0 + i * 0.88;
    puff.position.set(-3.4, 0.65, pz);
    foggerGroup.add(puff);
    mistPuffs.push({ mesh: puff, baseZ: pz, phase: i * 0.72 });
  }
  screedGroup.add(foggerGroup);
  scene.add(screedGroup);

  // B. Concrete Boom Pump Truck on West Staging Pad + Dynamic Articulated Boom & Concrete Stream
  const pumpGroup = new THREE.Group();
  pumpGroup.position.set(-22.4, Y_BANK + 0.30, -2.2);
  const pShad = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.0).rotateX(-Math.PI / 2), shadMat);
  pShad.position.y = 0.03;
  pumpGroup.add(pShad);
  const pChassis = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.62, 2.2), darkMetal);
  pChassis.position.y = 0.72;
  pumpGroup.add(pChassis);
  const pCab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 2.15), whitePaint);
  pCab.position.set(1.85, 1.65, 0);
  pCab.castShadow = true;
  pumpGroup.add(pCab);
  const pWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 1.82), matteMat('#354B60', 0.3, 0.25));
  pWin.position.set(2.91, 1.95, 0);
  pumpGroup.add(pWin);

  [[-1.8, -2.1], [-1.8, 2.1], [1.6, -2.1], [1.6, 2.1]].forEach(([ox, oz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 1.6), screedYellow);
    leg.position.set(ox, 0.45, oz * 0.68);
    pumpGroup.add(leg);
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 6), screedYellow);
    jack.position.set(ox, 0.32, oz);
    pumpGroup.add(jack);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.10, 0.85), matteMat('#8C6743'));
    mat.position.set(ox, 0.05, oz);
    pumpGroup.add(mat);
  });

  const boomBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.3, 8), pumpRed);
  boomBase.position.set(-0.2, 1.6, 0);
  pumpGroup.add(boomBase);
  scene.add(pumpGroup);

  const boomTurretWorld = new THREE.Vector3(-22.6, Y_BANK + 2.5, -2.2);
  const boom1Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.38, 0.38), pumpRed);
  boom1Mesh.castShadow = true;
  const boom2Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.30, 0.30), pumpRed);
  boom2Mesh.castShadow = true;
  const dropHose = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.0, 8), darkMetal);
  const pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.9, 8), moundMat);
  scene.add(boom1Mesh, boom2Mesh, dropHose, pourStream);

  const _dir = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);
  function aimSegment(mesh, pA, pB) {
    _dir.subVectors(pB, pA);
    const len = _dir.length();
    mesh.scale.set(len, 1, 1);
    mesh.position.copy(pA).addScaledVector(_dir, 0.5);
    mesh.quaternion.setFromUnitVectors(_xAxis, _dir.normalize());
  }

  // C. 2 Ready-Mix Concrete Mixer Trucks
  function buildMixerTruck(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, Y_BANK + 0.30, z);
    g.rotation.y = rotY;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.5).rotateX(-Math.PI / 2), shadMat);
    sh.position.y = 0.03;
    g.add(sh);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.52, 1.95), darkMetal);
    ch.position.y = 0.66;
    g.add(ch);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.92), whitePaint);
    cab.position.set(1.7, 1.55, 0);
    cab.castShadow = true;
    g.add(cab);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 1.65), matteMat('#354B60', 0.3, 0.25));
    win.position.set(2.53, 1.82, 0);
    g.add(win);
    const drumPivot = new THREE.Group();
    drumPivot.position.set(-0.7, 1.85, 0);
    drumPivot.rotation.z = 0.24;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 3.1, 10).rotateZ(Math.PI / 2), whitePaint);
    drum.castShadow = true;
    drumPivot.add(drum);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.65, 10).rotateZ(Math.PI / 2), pumpRed);
    drumPivot.add(stripe);
    g.add(drumPivot);
    const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10).rotateX(Math.PI / 2);
    [1.65, -0.75, -1.75].forEach((wx) => {
      [-0.95, 0.95].forEach((wz) => {
        const w = new THREE.Mesh(wGeo, tireMat);
        w.position.set(wx, 0.42, wz);
        g.add(w);
      });
    });
    scene.add(g);
    return { group: g, drumPivot };
  }
  const mixer1 = buildMixerTruck(-24.8, 2.35, 0.18);
  const mixer2 = buildMixerTruck(24.2, 2.15, Math.PI);

  // D. 2 Work-Zone Light Towers with real warm PointLight pools & volumetric light cones (ON at Dawn/Dusk, OFF at Midday!)
  const glowMat = new THREE.MeshBasicMaterial({ color: '#FFF3C4' });
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#FFE6A8',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const towerLights = [];
  const towerCones = [];
  [[-20.6, 4.8], [20.6, -4.8]].forEach(([lx, lz]) => {
    const lt = new THREE.Group();
    lt.position.set(lx, Y_BANK + 0.30, lz);
    const gen = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.95), screedYellow);
    gen.position.y = 0.55;
    gen.castShadow = true;
    lt.add(gen);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6), darkMetal);
    mast.position.y = 3.2;
    mast.castShadow = true;
    lt.add(mast);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 1.45), glowMat);
    head.position.y = 5.8;
    lt.add(head);

    const pt = new THREE.PointLight('#FFD79A', 42, 28, 1.4);
    pt.position.set(0, 5.5, 0);
    lt.add(pt);
    towerLights.push(pt);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6.2, 12, 1, true), coneMat);
    cone.position.set(0, 2.7, 0);
    lt.add(cone);
    towerCones.push(cone);

    scene.add(lt);
  });

  // Also add a warm work-light glow mounted on the Bid-Well Screed for Dawn/Dusk pours
  const screedLight = new THREE.PointLight('#FFE2A8', 28, 18, 1.5);
  screedLight.position.set(0, 2.4, 0);
  screedGroup.add(screedLight);

  // Drifting valley fog wisps above the dawn river channel
  const fogRibbonMat = new THREE.MeshBasicMaterial({
    color: '#D8E7F2',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fogWisps = [];
  for (let i = 0; i < 6; i++) {
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(14 + (i % 3) * 5, 4.2).rotateX(-Math.PI / 2), fogRibbonMat);
    const fx = -8 + (i % 3) * 8;
    const fz = -12 + i * 4.8;
    fw.position.set(fx, 1.15 + (i % 2) * 0.65, fz);
    scene.add(fw);
    fogWisps.push({ mesh: fw, baseX: fx, phase: i * 1.1 });
  }

  const anchors = {
    evap: new THREE.Vector3(-4, Y_DECK_BASE + 1.4, 5.2),
    camber: new THREE.Vector3(0, Y_DECK_BASE + 2.4, 6.2),
    screed: new THREE.Vector3(4, Y_DECK_BASE + 3.2, -1.5),
    cure: new THREE.Vector3(-12, Y_DECK_BASE + 1.8, -4.6),
  };

  let _lastTime = 0;
  let _lastGeomSig = '';
  let _lastTod = '';
  const _hoseTop = new THREE.Vector3();
  const _elbow = new THREE.Vector3();

  function applyTimeOfDayLighting(tod) {
    if (tod === 'midday') {
      scene.background.set('#2D3F4E');
      scene.fog.color.set('#2D3F4E');
      hemiLight.color.set('#EEF7FF');
      hemiLight.groundColor.set('#7A6D5D');
      hemiLight.intensity = 1.05;
      sunLight.color.set('#FFF8EB');
      sunLight.intensity = 2.85;
      sunLight.position.set(16, 62, 18);
      coolFill.color.set('#B4D4F2');
      coolFill.intensity = 0.55;
      glowMat.color.set('#7E868C');
      towerLights.forEach((l) => (l.intensity = 0));
      towerCones.forEach((c) => (c.visible = false));
      screedLight.intensity = 0;
      fogRibbonMat.opacity = 0.04;
    } else if (tod === 'dusk') {
      scene.background.set('#1E2332');
      scene.fog.color.set('#1E2332');
      hemiLight.color.set('#A8B4DC');
      hemiLight.groundColor.set('#5A463B');
      hemiLight.intensity = 0.82;
      sunLight.color.set('#FFA76B');
      sunLight.intensity = 2.25;
      sunLight.position.set(-42, 20, 26);
      coolFill.color.set('#7596C9');
      coolFill.intensity = 0.62;
      glowMat.color.set('#FFE9AD');
      towerLights.forEach((l) => (l.intensity = 38));
      towerCones.forEach((c) => (c.visible = true));
      screedLight.intensity = 24;
      fogRibbonMat.opacity = 0.14;
    } else {
      // 'dawn' — 4:00 AM Cool Dawn Mist + warm halogen work-zone light towers
      scene.background.set('#1B2635');
      scene.fog.color.set('#1B2635');
      hemiLight.color.set('#9DC0E0');
      hemiLight.groundColor.set('#4F453B');
      hemiLight.intensity = 0.88;
      sunLight.color.set('#FFD1A3');
      sunLight.intensity = 1.95;
      sunLight.position.set(42, 24, 26);
      coolFill.color.set('#7BA8D6');
      coolFill.intensity = 0.58;
      glowMat.color.set('#FFF3C4');
      towerLights.forEach((l) => (l.intensity = 46));
      towerCones.forEach((c) => (c.visible = true));
      screedLight.intensity = 30;
      fogRibbonMat.opacity = 0.22;
    }
  }

  return {
    anchors,
    update(state, evalRes, timeSec) {
      const dt = Math.min(0.05, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      if (state.timeOfDay !== _lastTod) {
        _lastTod = state.timeOfDay;
        applyTimeOfDayLighting(state.timeOfDay);
      }

      // Exact girder elevation profile yFunc(x) driven by live Euler-Bernoulli camber!
      const camberVis = evalRes.residualCamberIn * 0.34;
      const asymVis = evalRes.asymBias * 0.45;
      const yFunc = (x) => {
        if (Math.abs(x) <= X_PIER) {
          const u = x / X_PIER;
          const mainArch = Math.cos(u * Math.PI * 0.5);
          const asymWave = Math.sin(u * Math.PI) * asymVis;
          return Y_DECK_BASE + mainArch * camberVis + asymWave;
        }
        const tEnd = (Math.abs(x) - X_PIER) / (X_ABUT - X_PIER);
        return Y_DECK_BASE - Math.sin(tEnd * Math.PI) * camberVis * 0.22;
      };

      const xScreed = THREE.MathUtils.lerp(-X_ABUT + 2.0, X_ABUT - 2.0, state.pourProgressPct / 100);
      const geomSig = `${state.pourProgressPct.toFixed(1)}|${state.pourSequence}|${evalRes.residualCamberIn.toFixed(3)}|${state.foggerActive}|${evalRes.crackSeverity.toFixed(2)}`;

      if (geomSig !== _lastGeomSig) {
        _lastGeomSig = geomSig;

        // 1. Update all 5 flexing steel plate I-girders + cross-frames + wood fascia forms
        girderStrips.forEach(({ web, botFlange, gz }) => {
          updateFlexStrip(web, -X_ABUT, X_ABUT, gz, (x) => yFunc(x) - 0.14);
          updateFlexStrip(botFlange, -X_ABUT, X_ABUT, gz, (x) => yFunc(x) - 0.80);
        });
        diaphragms.forEach(({ mesh, x }) => {
          mesh.position.set(x, yFunc(x) - 0.48, 0);
        });
        updateFlexStrip(fasciaN, -X_ABUT, X_ABUT, -5.08, (x) => yFunc(x) + 0.28);
        updateFlexStrip(fasciaS, -X_ABUT, X_ABUT, 5.08, (x) => yFunc(x) + 0.28);

        // 2. Update Live Midspan Camber Gauge Bar (connects horizontal datum line to midspan deck!)
        const yDatum = Y_DECK_BASE + 0.32;
        const yMid = yFunc(0) + 0.32;
        const diffY = yMid - yDatum;
        camberBar.scale.set(1, Math.max(0.08, Math.abs(diffY)), 1);
        camberBar.position.set(0, (yDatum + yMid) * 0.5, 5.45);
        camberDot.position.set(0, yMid, 5.45);
        const cHex = evalRes.camberStatus === 'fail' ? '#F04E40' : evalRes.camberStatus === 'warn' ? '#F2B83B' : '#4CE0B3';
        camberBarMat.color.set(cHex);
        datumMat.color.set(cHex);

        // 3. Update SIP metal deck & edge screed rails
        updateFlexStrip(sipStrip, -X_ABUT, X_ABUT, 0, (x) => yFunc(x) - 0.02);
        updateFlexStrip(railN, -X_ABUT, X_ABUT, -5.05, (x) => yFunc(x) + 0.38);
        updateFlexStrip(railS, -X_ABUT, X_ABUT, 5.05, (x) => yFunc(x) + 0.38);

        // 4. Update green epoxy rebar bars (visible ahead of screed!)
        longRebars.forEach(({ strip, z }) => {
          updateFlexStrip(strip, Math.min(X_ABUT - 0.4, xScreed), X_ABUT - 0.2, z, (x) => yFunc(x) + 0.08);
        });
        for (let i = 0; i < transRebars.length; i++) {
          const rx = -X_ABUT + 0.8 + i * 1.12;
          const bar = transRebars[i];
          bar.visible = rx > xScreed + 0.25 && rx < X_ABUT - 0.3;
          if (bar.visible) bar.position.set(rx, yFunc(rx) + 0.09, 0);
        }

        // 5. Update freshly screeded wet gray concrete deck (from -X_ABUT up to xScreed)
        const pourLen = Math.max(0.5, xScreed - (-X_ABUT));
        wetDeckStrip.mesh.visible = pourLen > 0.6;
        if (wetDeckStrip.mesh.visible) {
          updateFlexStrip(wetDeckStrip, -X_ABUT, xScreed, 0, (x) => yFunc(x) + 0.28);
        }

        // Transverse broom-tining ribs on exposed wet concrete
        const burlapStart = xScreed - 6.0; // leaves 6 full units of exposed glossy wet gray concrete!
        for (let i = 0; i < tineRibs.length; i++) {
          const tx = -X_ABUT + 0.6 + i * 1.04;
          const rib = tineRibs[i];
          const coveredByBurlap = state.foggerActive && tx < burlapStart;
          rib.visible = tx < xScreed - 0.2 && !coveredByBurlap;
          if (rib.visible) rib.position.set(tx, yFunc(tx) + 0.30, 0);
        }

        // Fresh wet concrete mound directly ahead of Bid-Well roller
        concreteMound.position.set(xScreed, yFunc(xScreed) + 0.14, 0);

        // 6. Individual staggered wet-burlap curing panels trailing behind the finisher zone
        burlapGroup.visible = state.foggerActive && burlapStart > -X_ABUT + 1.2;
        burlapRoll.visible = state.foggerActive && burlapStart > -X_ABUT + 0.8;
        if (burlapGroup.visible) {
          burlapPanels.forEach(({ mesh, idx }) => {
            const px = burlapStart - 1.15 - idx * 2.28;
            mesh.visible = px > -X_ABUT + 0.8;
            if (mesh.visible) {
              mesh.position.set(px, yFunc(px) + 0.32, (idx % 2 === 0 ? 0.08 : -0.08));
              const slope = (yFunc(px + 0.5) - yFunc(px - 0.5));
              mesh.rotation.z = Math.atan(slope);
            }
          });
          updateFlexStrip(soakerHose, -X_ABUT + 0.4, burlapStart, -4.45, (x) => yFunc(x) + 0.36);
        }

        // 7. Position Bid-Well Screed on exact deck elevation at xScreed
        screedGroup.position.set(xScreed, yFunc(xScreed) + 0.28, 0);

        // 8. Position plastic shrinkage crack web on the exposed fresh wet concrete!
        crackSegments.forEach((cs) => {
          const coveredByBurlap = state.foggerActive && cs.x < burlapStart;
          cs.mesh.visible = cs.x < xScreed - 0.5 && !coveredByBurlap && evalRes.crackSeverity > 0.05;
          if (cs.mesh.visible) {
            cs.mesh.position.set(cs.x, yFunc(cs.x) + 0.31, cs.z);
          }
        });

        // 9. Update projected 3D callout anchors (wide clean separation across all presets!)
        anchors.screed.set(xScreed + 3.2, yFunc(xScreed) + 2.6, 3.6);
        anchors.camber.set(0.0, yMid + 0.9, 8.2);
        anchors.evap.set(Math.max(-12.0, xScreed - 4.2), yFunc(Math.max(-12.0, xScreed - 4.2)) + 3.4, -6.8);
        anchors.cure.set(Math.max(-16.5, xScreed - 12.5), yFunc(Math.max(-16.5, xScreed - 12.5)) + 2.0, 2.2);
      }

      // Live crack opacity & subtle wet concrete color response
      crackMat.opacity = evalRes.crackSeverity * 0.94;
      if (evalRes.evapStatus === 'fail') {
        wetConcMat.color.set('#B4A8A4');
        wetConcMat.roughness = 0.72; // surface dries out matte & dusty when evaporation is high!
      } else if (evalRes.evapStatus === 'warn') {
        wetConcMat.color.set('#AEB2B0');
        wetConcMat.roughness = 0.52;
      } else {
        wetConcMat.color.set('#9DA6AC');
        wetConcMat.roughness = 0.30; // glossy fresh wet bleed-water sheen!
      }

      // Animate Bid-Well roller carriage & pump elephant-trunk hose distributing wet concrete!
      const sweepZ = Math.sin(timeSec * 1.45) * 3.8;
      rollerCarriage.position.z = sweepZ;

      const hoseX = Math.min(X_ABUT - 1.8, xScreed + 0.95);
      const hoseZ = Math.sin(timeSec * 0.85) * 2.2;
      const hoseBotY = yFunc(hoseX) + 0.55;
      _hoseTop.set(hoseX, hoseBotY + 3.4, hoseZ);
      _elbow.set(
        THREE.MathUtils.lerp(boomTurretWorld.x, _hoseTop.x, 0.45),
        _hoseTop.y + 3.6,
        THREE.MathUtils.lerp(boomTurretWorld.z, _hoseTop.z, 0.45)
      );
      aimSegment(boom1Mesh, boomTurretWorld, _elbow);
      aimSegment(boom2Mesh, _elbow, _hoseTop);
      dropHose.scale.set(1, 3.0, 1);
      dropHose.position.set(hoseX, hoseBotY + 1.9, hoseZ);
      pourStream.position.set(hoseX, hoseBotY + 0.05, hoseZ);
      pourStream.scale.set(1 + Math.sin(timeSec * 14) * 0.12, 1, 1 + Math.cos(timeSec * 14) * 0.12);

      // Spinning ready-mix drums
      mixer1.drumPivot.rotation.x += dt * 1.8;
      mixer2.drumPivot.rotation.x += dt * 0.9;

      // Water-mist fogger spray over the exposed freshly screeded concrete
      foggerGroup.visible = state.foggerActive;
      if (state.foggerActive) {
        mistPuffs.forEach((p) => {
          const s = 0.82 + Math.sin(timeSec * 2.8 + p.phase) * 0.24;
          p.mesh.scale.set(s * 1.2, s * 0.55, s);
          p.mesh.position.y = 0.58 + Math.sin(timeSec * 2.2 + p.phase) * 0.14;
        });
      }

      // River ripples & valley fog wisps
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        rp.mesh.position.z += dt * rp.speed;
        if (rp.mesh.position.z > 15.5) rp.mesh.position.z = -15.5;
      }
      for (let i = 0; i < fogWisps.length; i++) {
        const fw = fogWisps[i];
        fw.mesh.position.x = fw.baseX + Math.sin(timeSec * 0.25 + fw.phase) * 2.2;
      }
    },
  };
}
