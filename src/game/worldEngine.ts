import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CROP_CATALOG, LOCATIONS, VEHICLE_CATALOG, WORLD_SIZE } from './catalog';
import {
  buildAirplane,
  buildBuilding,
  buildCharacterRig,
  buildFurnitureMesh,
  buildPetModel,
  buildVehicleModel,
  CharacterRig,
} from './models';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import { FarmPlot, GameState, LocationId, PlayerAppearance, VehicleType, WorldLocation } from './types';
import { gameAudio } from './audio';

export interface EngineCallbacks {
  onNearbyLocation: (loc: WorldLocation | null) => void;
  onPlayerMove: (x: number, z: number, yaw: number) => void;
  onContextLost: () => void;
}

interface NpcActor {
  rig: CharacterRig;
  waypoints: Array<[number, number]>;
  wpIdx: number;
  speed: number;
  phase: number;
}

interface TrafficCar {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  angle: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
}

interface AnimalActor {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  angle: number;
  speed: number;
  hopPhase: number;
}

const HOME_INTERIOR_ORIGIN = new THREE.Vector3(280, 0, 280);

// Pre-allocated vectors for zero per-frame GC
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export class WorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private lampBulbs: THREE.MeshStandardMaterial[] = [];
  private windowMats: THREE.MeshStandardMaterial[] = [];
  private lampLights: THREE.PointLight[] = [];

  private playerRig: CharacterRig;
  private playerPos = new THREE.Vector3(-34, 0, 24);
  private playerYaw = 0.4;
  private playerWalkPhase = 0;
  private stepTimer = 0;
  private currentAppearanceKey = '';

  private vehicleGroup: THREE.Group | null = null;
  private vehicleWheels: THREE.Object3D[] = [];
  private currentVehicleType: VehicleType = 'none';

  private petCompanion: THREE.Group | null = null;
  private currentPetKey = '';

  private npcs: NpcActor[] = [];
  private trafficCars: TrafficCar[] = [];
  private animals: AnimalActor[] = [];
  private airplane: THREE.Group;
  private planeTimer = 0;
  private planeBoost = 0;
  private windmillBlades: THREE.Group;
  private fountainDrops: THREE.Mesh[] = [];
  private boat: THREE.Group;
  private waterMesh: THREE.Mesh;
  private clouds: THREE.Group[] = [];

  private farmPlotGroups: THREE.Group[] = [];
  private farmPlotKey = '';

  // Home Interior 3D Room
  private homeGroup = new THREE.Group();
  private homeFloorMesh!: THREE.Mesh;
  private homeWallMeshes: THREE.Mesh[] = [];
  private homeFurnitureGroup = new THREE.Group();
  private homeFurnitureKey = '';
  private insideHome = false;

  // Input state
  private keys = new Set<string>();
  private joystickVec = { x: 0, y: 0 };
  private runPressed = false;
  private camYaw = 0;
  private camPitch = 0.48;
  private camDist = 17.5;
  private isDragging = false;
  private dragX = 0;
  private dragY = 0;
  private titleOrbit = true;
  private titleAngle = 0.45;

  // Live synced game data
  private timeMinutes = 510;
  private gameSpeed = 1;
  private nearbyLocId: LocationId | null = null;
  private lastReportTime = 0;

  private frameId = 0;
  private disposed = false;
  private lastFrameTs = performance.now();

  constructor(container: HTMLElement, initialState: GameState, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(this.renderer.domElement);

    // Handle WebGL context loss gracefully
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#8ec5eb');
    this.fog = new THREE.FogExp2('#9ad0f2', 0.0052);
    this.scene.fog = this.fog;

    // Mandatory studio environment reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      460
    );

    // Lighting rig: warm sun key + cool sky/ground hemisphere
    this.hemiLight = new THREE.HemisphereLight('#a8daf9', '#7b8c6b', 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff1d4', 1.85);
    this.sunLight.position.set(55, 88, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const sd = 85;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Procedural textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Build entire connected city
    this.waterMesh = this.buildTerrainAndWater();
    this.buildRoadNetwork();
    this.buildAllLocations();
    this.buildParkFountain();
    this.windmillBlades = this.buildFarmArea();
    this.buildAnimalParkArea();
    this.boat = this.buildBeachArea();
    this.airplane = this.buildAirportArea();
    this.buildInstancedTrees();
    this.buildStreetlamps();
    this.buildClouds();
    this.buildHomeInterior();
    this.spawnNpcs();
    this.spawnTraffic();

    // Player character
    this.playerPos.set(initialState.playerX, 0, initialState.playerZ);
    this.playerYaw = initialState.playerYaw;
    this.playerRig = buildCharacterRig(initialState.appearance, this.textures.contactShadow);
    this.playerRig.root.position.copy(this.playerPos);
    this.scene.add(this.playerRig.root);
    this.currentAppearanceKey = JSON.stringify(initialState.appearance);

    this.syncState(initialState);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.attachEvents();
    this.lastFrameTs = performance.now();
    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private buildTerrainAndWater(): THREE.Mesh {
    // Expansive turquoise ocean beyond the coastal city island
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900),
      new THREE.MeshStandardMaterial({ color: '#3b96ba', roughness: 0.22, metalness: 0.25 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.65;
    this.scene.add(ocean);

    // Coastal grassy landmass
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(204, 1.2, 180),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.92, metalness: 0.0 })
    );
    island.position.set(0, -0.6, -12);
    island.receiveShadow = true;
    this.scene.add(island);

    // Gentle distant horizon hills so outdoor world has natural perimeter
    const hillMat = new THREE.MeshStandardMaterial({ color: '#5c9159', roughness: 0.95 });
    [
      [-125, -90, 48, 22],
      [-55, -135, 62, 26],
      [45, -138, 68, 28],
      [130, -82, 52, 24],
      [-132, 15, 44, 18],
    ].forEach(([x, z, r, h]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), hillMat);
      hill.position.set(x, h / 2 - 2, z);
      hill.scale.set(1.2, 1, 0.9);
      this.scene.add(hill);
    });

    // Sandy beach zone in SE corner
    const beach = new THREE.Mesh(
      new THREE.BoxGeometry(82, 0.16, 46),
      new THREE.MeshStandardMaterial({ map: this.textures.sand, roughness: 0.95 })
    );
    beach.position.set(36, -0.02, 58);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Animated cove water overlay
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 42),
      new THREE.MeshStandardMaterial({
        color: '#2d93b8',
        roughness: 0.18,
        metalness: 0.3,
        transparent: true,
        opacity: 0.85,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(34, -0.3, 76);
    this.scene.add(water);
    return water;
  }

  private buildRoadNetwork() {
    const roadMat = new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 });
    const dashMat = new THREE.MeshBasicMaterial({ color: '#f0cf65' });

    // Main horizontal avenues (Z = 0, Z = -28, Z = 28)
    const addRoad = (x: number, z: number, w: number, d: number, horiz: boolean) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), roadMat);
      r.position.set(x, 0.04, z);
      r.receiveShadow = true;
      this.scene.add(r);

      const len = horiz ? w : d;
      const count = Math.floor(len / 5.5);
      for (let i = 0; i < count; i++) {
        const off = -len / 2 + 2.75 + i * 5.5;
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(horiz ? 2.4 : 0.25, horiz ? 0.25 : 2.4),
          dashMat
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(horiz ? x + off : x, 0.095, horiz ? z : z + off);
        this.scene.add(dash);
      }
    };

    // Connected grid
    addRoad(0, -28, 126, 7.2, true);
    addRoad(0, 28, 118, 7.2, true);
    addRoad(-36, 0, 7.2, 64, false);
    addRoad(36, 0, 7.2, 64, false);
    addRoad(0, -6, 68, 6.2, true);
    addRoad(-12, 11, 6.2, 34, false);
    addRoad(12, 11, 6.2, 34, false);

    // Central park cobblestone plaza ring
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.5, 0.1, 28),
      new THREE.MeshStandardMaterial({ map: this.textures.sidewalk, roughness: 0.85 })
    );
    plaza.position.set(0, 0.05, 0);
    plaza.receiveShadow = true;
    this.scene.add(plaza);
  }

  private buildAllLocations() {
    LOCATIONS.forEach((loc) => {
      const b = buildBuilding(loc, this.textures, this.windowMats);
      this.scene.add(b);
    });
  }

  private buildParkFountain() {
    const f = new THREE.Group();
    f.position.set(0, 0, 0);
    const stone = new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.78 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.9, 20), stone);
    basin.position.y = 0.45;
    basin.castShadow = true;
    basin.receiveShadow = true;
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 2.9, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: '#45a8cc', roughness: 0.15, metalness: 0.3 })
    );
    pool.position.y = 0.82;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 2.5, 12), stone);
    spire.position.y = 1.6;
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.45, 0.45, 14), stone);
    topBowl.position.y = 2.6;
    f.add(basin, pool, spire, topBowl);

    // Animated droplets
    const dropMat = new THREE.MeshStandardMaterial({ color: '#bfefff', roughness: 0.2 });
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), dropMat);
      f.add(d);
      this.fountainDrops.push(d);
    }

    // Park benches
    [[-6.5, 0, Math.PI / 2], [6.5, 0, -Math.PI / 2], [0, -6.5, 0]].forEach(([bx, bz, ry]) => {
      const bench = new THREE.Group();
      bench.position.set(bx, 0, bz);
      bench.rotation.y = ry;
      const wood = new THREE.MeshStandardMaterial({ color: '#996a3f', roughness: 0.7 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.75), wood);
      seat.position.y = 0.55;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 0.14), wood);
      back.position.set(0, 0.92, -0.32);
      bench.add(seat, back);
      f.add(bench);
    });

    this.scene.add(f);
  }

  private buildFarmArea(): THREE.Group {
    const farm = new THREE.Group();
    farm.position.set(-50, 0, -48);

    // Wooden fence perimeter
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#9c7148', roughness: 0.85 });
    const postGeo = new THREE.BoxGeometry(0.28, 1.35, 0.28);
    for (let i = -11; i <= 11; i += 3.6) {
      [[-9.5], [9.5]].forEach(([fz]) => {
        const p = new THREE.Mesh(postGeo, fenceMat);
        p.position.set(i, 0.68, fz);
        farm.add(p);
      });
    }
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.18, 0.14), fenceMat);
    railBack.position.set(0, 0.95, -9.5);
    farm.add(railBack);

    // Red wooden garden shed & spinning windmill
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.9, 8.2, 8),
      new THREE.MeshStandardMaterial({ color: '#d9cbb3', roughness: 0.82 })
    );
    tower.position.set(-8.5, 4.1, -6.5);
    tower.castShadow = true;
    farm.add(tower);

    const blades = new THREE.Group();
    blades.position.set(-8.5, 7.6, -5.2);
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#b5543e', roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.12), bladeMat);
      b.rotation.z = (i * Math.PI) / 2;
      b.position.set(Math.sin((i * Math.PI) / 2) * 1.9, Math.cos((i * Math.PI) / 2) * 1.9, 0);
      blades.add(b);
    }
    farm.add(blades);

    // 12 live tilled crop plot beds (4 x 3 grid)
    this.farmPlotGroups = [];
    for (let i = 0; i < 12; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const pg = new THREE.Group();
      pg.position.set(-3.8 + col * 3.8, 0, -4.5 + row * 4.2);

      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.24, 2.9),
        new THREE.MeshStandardMaterial({ map: this.textures.soil, roughness: 0.95 })
      );
      bed.position.y = 0.12;
      bed.receiveShadow = true;
      pg.add(bed);

      const cropHolder = new THREE.Group();
      cropHolder.name = 'cropHolder';
      pg.add(cropHolder);

      farm.add(pg);
      this.farmPlotGroups.push(pg);
    }

    this.scene.add(farm);
    return blades;
  }

  private buildAnimalParkArea() {
    const p = new THREE.Group();
    p.position.set(-50, 0, 8);

    // Wooden enclosure border
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#a87d52', roughness: 0.85 });
    [
      [0, -7, 14, 0.18],
      [0, 7, 14, 0.18],
      [-7, 0, 0.18, 14],
    ].forEach(([fx, fz, fw, fd]) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.22, fd), fenceMat);
      rail.position.set(fx, 0.85, fz);
      p.add(rail);
    });

    // Small drinking pond
    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: '#45a6c7', roughness: 0.18 })
    );
    pond.position.set(-2.5, 0.08, -2);
    p.add(pond);

    this.scene.add(p);

    // Animated animals roaming the meadow
    const specs: Array<['dog' | 'cat' | 'rabbit' | 'hamster' | 'bird', string, number]> = [
      ['dog', '#b8834b', 3.6],
      ['cat', '#d98f52', 2.4],
      ['rabbit', '#f2ede4', 4.4],
      ['bird', '#4a9ec7', 3.1],
      ['rabbit', '#c9b39c', 2.9],
    ];
    specs.forEach(([species, color, radius], idx) => {
      const a = buildPetModel(species, color);
      this.scene.add(a);
      this.animals.push({
        group: a,
        centerX: -50,
        centerZ: 8,
        radius,
        angle: idx * 1.2,
        speed: 0.45 + idx * 0.1,
        hopPhase: idx,
      });
    });
  }

  private buildBeachArea(): THREE.Group {
    const beach = new THREE.Group();
    // Wooden boardwalk pier out over the water
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.35, 16),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.8 })
    );
    pier.position.set(28, 0.3, 62);
    pier.castShadow = true;
    beach.add(pier);

    // Beach umbrellas
    const umbColors = ['#c9534b', '#3b8fb8', '#e0a938'];
    [[14, 52], [40, 50], [52, 54]].forEach(([ux, uz], i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), new THREE.MeshStandardMaterial({ color: '#e2e8f0' }));
      pole.position.set(ux, 1.4, uz);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.85, 8), new THREE.MeshStandardMaterial({ color: umbColors[i], roughness: 0.7 }));
      canopy.position.set(ux, 2.8, uz);
      canopy.castShadow = true;
      beach.add(pole, canopy);
    });

    // Lighthouse on headland
    const lh = new THREE.Group();
    lh.position.set(66, 0, 52);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.1, 12, 12), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }));
    tower.position.y = 6;
    tower.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 2.5, 12), new THREE.MeshStandardMaterial({ color: '#c4453a', roughness: 0.6 }));
    stripe.position.y = 5;
    const dome = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 12), new THREE.MeshStandardMaterial({ color: '#c4453a', roughness: 0.5 }));
    dome.position.y = 13.4;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.1, 10), new THREE.MeshStandardMaterial({ color: '#fff3a1', emissive: '#ffd54f', emissiveIntensity: 0.9 }));
    lamp.position.y = 12.2;
    lh.add(tower, stripe, lamp, dome);
    beach.add(lh);

    this.scene.add(beach);

    // Floating sailboat
    const boat = new THREE.Group();
    boat.position.set(44, -0.05, 72);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.8, 6.2), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    hull.position.y = 0.2;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#6b4a2e' }));
    mast.position.set(0, 2.8, 0.2);
    const sail = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 4.2, 3),
      new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.85, side: THREE.DoubleSide })
    );
    sail.scale.set(0.15, 1, 1.2);
    sail.position.set(0.2, 3.0, -0.7);
    boat.add(hull, mast, sail);
    this.scene.add(boat);
    return boat;
  }

  private buildAirportArea(): THREE.Group {
    // Paved runway beside the terminal
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 12),
      new THREE.MeshStandardMaterial({ map: this.textures.runway, roughness: 0.86 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(42, 0.09, -76);
    runway.receiveShadow = true;
    this.scene.add(runway);

    // Runway edge lights
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.8 });
    for (let x = 8; x <= 76; x += 12) {
      [-70, -82].forEach((rz) => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), edgeMat);
        l.position.set(x, 0.2, rz);
        this.scene.add(l);
      });
    }

    const plane = buildAirplane();
    plane.position.set(16, 0.05, -76);
    plane.rotation.y = Math.PI / 2;
    this.scene.add(plane);
    return plane;
  }

  private buildInstancedTrees() {
    const spots: Array<[number, number, number]> = [];
    // Line parks, coastal edges & neighborhood corners (avoid roads & buildings)
    const addTree = (x: number, z: number, s = 1) => spots.push([x, z, s]);
    [-70, -64, -58, -28, -14, 14, 28, 66, 74].forEach((x) => {
      addTree(x, -40, 0.9 + (Math.abs(x) % 5) * 0.08);
      addTree(x, 42, 0.95 + (Math.abs(x) % 4) * 0.08);
    });
    [-76, -68, 68, 76].forEach((z) => {
      addTree(-74, z * 0.5, 1.1);
      addTree(74, z * 0.4, 1.05);
    });
    [
      [-8, -8], [8, -8], [-8, 8], [8, 8],
      [-60, 32], [-56, 40], [-30, 42], [-22, 42],
      [18, 38], [62, 4], [64, -30], [-68, -24], [-68, 0],
    ].forEach(([x, z]) => addTree(x, z, 0.9 + Math.random() * 0.3));

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.8, 7);
    const crownGeo = new THREE.DodecahedronGeometry(1.85, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#704d30', roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: '#4d9150', roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, spots.length);
    trunks.castShadow = !this.isSoftwareGl;
    crowns.castShadow = !this.isSoftwareGl;

    const dummy = new THREE.Object3D();
    const palette = [new THREE.Color('#4d9150'), new THREE.Color('#5ba154'), new THREE.Color('#3e7d47'), new THREE.Color('#66a656')];
    spots.forEach(([x, z, s], i) => {
      dummy.position.set(x, 1.4 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.y = i * 1.1;
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.6 * s, z);
      dummy.scale.set(s * 1.05, s * 1.15, s * 1.05);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
      crowns.setColorAt(i, palette[i % palette.length]);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);
  }

  private buildStreetlamps() {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const coords: Array<[number, number]> = [
      [-16, -24], [16, -24], [-16, 24], [16, 24],
      [-32, 0], [32, 0], [-40, 24], [40, 24],
      [-8, -10], [8, 10],
    ];
    coords.forEach(([x, z], idx) => {
      const lamp = new THREE.Group();
      lamp.position.set(x, 0, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 8), poleMat);
      pole.position.y = 2.6;
      const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf66', emissiveIntensity: 0.15 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bulbMat);
      bulb.position.y = 5.35;
      this.lampBulbs.push(bulbMat);
      lamp.add(pole, bulb);
      if (!this.isSoftwareGl && idx < 4) {
        const pt = new THREE.PointLight('#ffd27d', 0, 18, 1.5);
        pt.position.y = 5.1;
        lamp.add(pt);
        this.lampLights.push(pt);
      }
      this.scene.add(lamp);
    });
  }

  private buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.95 });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(3.6 + (j === 1 ? 1.4 : 0), 8, 8), cloudMat);
        puff.position.set((j - 1) * 4.2, j === 1 ? 0.9 : 0, 0);
        puff.scale.set(1.2, 0.55, 0.9);
        c.add(puff);
      }
      c.position.set(-90 + i * 24, 34 + (i % 3) * 6, -55 + (i % 4) * 32);
      this.scene.add(c);
      this.clouds.push(c);
    }
  }

  private buildHomeInterior() {
    this.homeGroup.position.copy(HOME_INTERIOR_ORIGIN);
    this.scene.add(this.homeGroup);

    // Warm floor
    this.homeFloorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.2, 10),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, color: '#b88f64', roughness: 0.72 })
    );
    this.homeFloorMesh.position.y = -0.1;
    this.homeFloorMesh.receiveShadow = true;
    this.homeGroup.add(this.homeFloorMesh);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#f5efe4', roughness: 0.88 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(12, 4.4, 0.3), wallMat);
    backWall.position.set(0, 2.2, -5.15);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 10), wallMat);
    leftWall.position.set(-6.15, 2.2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 10), wallMat);
    rightWall.position.set(6.15, 2.2, 0);
    this.homeWallMeshes.push(backWall, leftWall, rightWall);
    this.homeGroup.add(backWall, leftWall, rightWall);

    // Window on back wall
    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.0, 0.36),
      new THREE.MeshStandardMaterial({ color: '#a6e0ff', emissive: '#87c7f5', emissiveIntensity: 0.45, roughness: 0.15 })
    );
    winFrame.position.set(0, 2.4, -5.12);
    this.homeGroup.add(winFrame);

    // Interior soft overhead light
    const roomLight = new THREE.PointLight('#fff4df', 2.4, 24);
    roomLight.position.set(0, 4.2, 0);
    this.homeGroup.add(roomLight);

    this.homeGroup.add(this.homeFurnitureGroup);
  }

  private spawnNpcs() {
    const outfits = ['#3b759c', '#c75d4f', '#4e8f64', '#cf9334', '#7e5a96', '#b8687d'];
    const skins = ['#f4d2b4', '#e5b892', '#d49d72', '#b87d52', '#fce4d0'];
    const hairs = ['#231b16', '#5e3d28', '#9e6b3b', '#2b2d38'];
    const styles: PlayerAppearance['hairStyle'][] = ['short', 'bob', 'curly', 'bun', 'ponytail', 'cap'];

    const loops: Array<Array<[number, number]>> = [
      [[-32, -24], [32, -24], [32, 24], [-32, 24]],
      [[-10, -8], [10, -8], [10, 10], [-10, 10]],
      [[-24, -10], [24, -10], [24, 14], [-24, 14]],
    ];

    for (let i = 0; i < 12; i++) {
      const app: PlayerAppearance = {
        name: `NPC${i}`,
        hairStyle: styles[i % styles.length],
        hairColor: hairs[i % hairs.length],
        skinTone: skins[i % skins.length],
        outfitStyle: i % 4 === 0 ? 'dress' : 'casual',
        topColor: outfits[i % outfits.length],
        bottomColor: '#334155',
        shoeColor: '#1e293b',
        faceStyle: 'cheerful',
        accessory: 'none',
      };
      const rig = buildCharacterRig(app);
      const wp = loops[i % loops.length];
      const startIdx = i % wp.length;
      rig.root.position.set(wp[startIdx][0], 0, wp[startIdx][1]);
      this.scene.add(rig.root);
      this.npcs.push({
        rig,
        waypoints: wp,
        wpIdx: (startIdx + 1) % wp.length,
        speed: 2.3 + (i % 3) * 0.65,
        phase: i * 1.7,
      });
    }
  }

  private spawnTraffic() {
    const colors = ['#c94c4c', '#3c7da6', '#4a8f63', '#d9a43b', '#e5e7eb'];
    for (let i = 0; i < 4; i++) {
      const { group, wheels } = buildVehicleModel('car', colors[i % colors.length]);
      this.scene.add(group);
      this.trafficCars.push({
        group,
        wheels,
        angle: (i / 4) * Math.PI * 2,
        speed: 0.24 + (i % 2) * 0.05,
        radiusX: 36,
        radiusZ: 28,
      });
    }
  }

  public setTitleOrbit(active: boolean) {
    this.titleOrbit = active;
  }

  public setJoystick(x: number, y: number) {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  public setRunPressed(active: boolean) {
    this.runPressed = active;
  }

  public recenterCamera() {
    this.camYaw = this.playerYaw;
    this.camPitch = 0.48;
  }

  public teleportTo(x: number, z: number, insideHome = false) {
    this.insideHome = insideHome;
    if (insideHome) {
      this.playerPos.set(HOME_INTERIOR_ORIGIN.x, 0, HOME_INTERIOR_ORIGIN.z + 2.4);
      this.playerYaw = Math.PI;
      this.camYaw = Math.PI;
    } else {
      this.playerPos.set(x, 0, z);
      this.playerYaw = 0;
    }
    this.playerRig.root.position.copy(this.playerPos);
    this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.playerYaw);
  }

  public triggerFlightTakeoff() {
    this.planeBoost = 1;
  }

  public syncState(state: GameState) {
    this.timeMinutes = state.timeMinutes;
    this.insideHome = state.insideHome;

    // Appearance update
    const appKey = JSON.stringify(state.appearance);
    if (appKey !== this.currentAppearanceKey) {
      this.currentAppearanceKey = appKey;
      const oldPos = this.playerRig.root.position.clone();
      const oldRot = this.playerRig.root.rotation.y;
      this.scene.remove(this.playerRig.root);
      this.playerRig = buildCharacterRig(state.appearance, this.textures.contactShadow);
      this.playerRig.root.position.copy(oldPos);
      this.playerRig.root.rotation.y = oldRot;
      this.scene.add(this.playerRig.root);
    }

    // Active vehicle mount
    const wantedVehicle = state.insideHome ? 'none' : state.activeVehicle;
    if (wantedVehicle !== this.currentVehicleType) {
      this.currentVehicleType = wantedVehicle;
      if (this.vehicleGroup) {
        this.scene.remove(this.vehicleGroup);
        this.vehicleGroup = null;
        this.vehicleWheels = [];
      }
      if (wantedVehicle !== 'none') {
        const built = buildVehicleModel(wantedVehicle, '#2f7299');
        this.vehicleGroup = built.group;
        this.vehicleWheels = built.wheels;
        this.scene.add(this.vehicleGroup);
      }
    }

    // Adopted pet companion
    const pet = state.petClinic.adoptedPet;
    const petKey = pet ? `${pet.species}_${pet.color}` : '';
    if (petKey !== this.currentPetKey) {
      this.currentPetKey = petKey;
      if (this.petCompanion) {
        this.scene.remove(this.petCompanion);
        this.petCompanion = null;
      }
      if (pet) {
        this.petCompanion = buildPetModel(pet.species, pet.color);
        this.petCompanion.position.set(this.playerPos.x + 1.4, 0, this.playerPos.z + 1.2);
        this.scene.add(this.petCompanion);
      }
    }

    // Graphics mode adjustment
    if (state.settings.graphics === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (state.settings.graphics === 'high' && !this.isSoftwareGl) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
    }

    this.syncFarmPlots(state.farm.plots);
    this.syncHomeInterior(state);
  }

  private syncFarmPlots(plots: FarmPlot[]) {
    const key = plots.map((p) => `${p.cropId || '-'}_${p.stage}_${p.unlocked ? 1 : 0}`).join('|');
    if (key === this.farmPlotKey) return;
    this.farmPlotKey = key;

    plots.forEach((plot, idx) => {
      const pg = this.farmPlotGroups[idx];
      if (!pg) return;
      pg.visible = plot.unlocked;
      const holder = pg.getObjectByName('cropHolder') as THREE.Group;
      if (!holder) return;
      while (holder.children.length > 0) holder.remove(holder.children[0]);

      if (!plot.cropId || plot.stage <= 0) return;
      const crop = CROP_CATALOG.find((c) => c.id === plot.cropId);
      const leafMat = new THREE.MeshStandardMaterial({ color: '#458c44', roughness: 0.85 });
      const fruitMat = new THREE.MeshStandardMaterial({ color: crop?.color || '#d9a83b', roughness: 0.55 });

      const count = plot.stage >= 3 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const ox = (i % 2 === 0 ? -0.6 : 0.6);
        const oz = (i < 2 ? -0.6 : 0.6);
        const h = plot.stage === 1 ? 0.25 : plot.stage === 2 ? 0.55 : plot.stage === 3 ? 0.85 : 1.1;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, h, 7), leafMat);
        stalk.position.set(ox, 0.24 + h / 2, oz);
        holder.add(stalk);
        if (plot.stage === 4) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), fruitMat);
          fruit.position.set(ox, 0.24 + h + 0.12, oz);
          holder.add(fruit);
        }
      }
    });
  }

  private syncHomeInterior(state: GameState) {
    const key = `${state.home.tier}_${state.home.wallColor}_${state.home.floorColor}_${JSON.stringify(state.home.furniture)}`;
    if (key === this.homeFurnitureKey) return;
    this.homeFurnitureKey = key;

    const scale = state.home.tier === 3 ? 1.32 : state.home.tier === 2 ? 1.16 : 1;
    this.homeFloorMesh.scale.set(scale, 1, scale);
    (this.homeFloorMesh.material as THREE.MeshStandardMaterial).color.set(state.home.floorColor);
    this.homeWallMeshes.forEach((w) => {
      (w.material as THREE.MeshStandardMaterial).color.set(state.home.wallColor);
    });

    while (this.homeFurnitureGroup.children.length > 0) {
      this.homeFurnitureGroup.remove(this.homeFurnitureGroup.children[0]);
    }
    state.home.furniture.forEach((pf) => {
      const mesh = buildFurnitureMesh(pf.itemId);
      mesh.position.set(pf.x, 0, pf.z);
      mesh.rotation.y = pf.rotation;
      this.homeFurnitureGroup.add(mesh);
    });
  }

  private attachEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };
  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };
  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.dragX = e.clientX;
    this.dragY = e.clientY;
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.dragX;
    const dy = e.clientY - this.dragY;
    this.dragX = e.clientX;
    this.dragY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.24, 1.1);
  };
  private onPointerUp = () => {
    this.isDragging = false;
  };
  private onWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.015, 9, 34);
  };

  private updateLighting() {
    const h = (this.timeMinutes % 1440) / 60;
    // Day arc factor (0 at night, 1 at noon)
    const dayArc = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const isEvening = h >= 17 && h < 20.5;
    const isNight = h >= 20.5 || h < 5.5;

    if (isNight) {
      _colorA.set('#1a2b4a');
      _colorB.set('#1d3052');
      this.sunLight.intensity = 0.45;
      this.sunLight.color.set('#b8d4ff');
      this.hemiLight.intensity = 0.52;
    } else if (isEvening) {
      _colorA.set('#df9b6d');
      _colorB.set('#cf926e');
      this.sunLight.intensity = 1.25;
      this.sunLight.color.set('#ffbe80');
      this.hemiLight.intensity = 0.72;
    } else {
      _colorA.set('#8ec5eb').lerp(_colorB.set('#a8d8f5'), dayArc * 0.6);
      _colorB.copy(_colorA);
      this.sunLight.intensity = 1.45 + dayArc * 0.55;
      this.sunLight.color.set('#fff4db');
      this.hemiLight.intensity = 0.85 + dayArc * 0.15;
    }

    this.scene.background = _colorA.clone();
    this.fog.color.copy(_colorB);

    const sunAngle = ((h - 6) / 12) * Math.PI;
    this.sunLight.position.set(
      Math.cos(sunAngle) * 75,
      Math.max(22, Math.sin(sunAngle) * 90),
      42
    );

    const glow = isNight ? 1.0 : isEvening ? 0.65 : 0.0;
    this.lampBulbs.forEach((m) => (m.emissiveIntensity = 0.15 + glow * 1.4));
    this.windowMats.forEach((m) => (m.emissiveIntensity = glow * 0.85));
    this.lampLights.forEach((pt) => (pt.intensity = glow * 8.5));
  }

  private updatePlayer(dt: number) {
    let moveX = this.joystickVec.x;
    let moveZ = this.joystickVec.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    if (this.keys.has('KeyQ')) this.camYaw += 1.8 * dt;
    if (this.keys.has('KeyE')) this.camYaw -= 1.8 * dt;

    const mag = Math.hypot(moveX, moveZ);
    const moving = mag > 0.08 && !this.titleOrbit;

    if (moving) {
      const nx = moveX / Math.max(1, mag);
      const nz = moveZ / Math.max(1, mag);
      // Movement relative to camera yaw
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      const wx = nx * cos + nz * sin;
      const wz = -nx * sin + nz * cos;

      const isRun = this.runPressed || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      let speed = isRun ? 10.5 : 6.6;
      if (this.currentVehicleType !== 'none' && !this.insideHome) {
        const vDef = VEHICLE_CATALOG.find((v) => v.id === this.currentVehicleType);
        speed = (vDef?.speed || 14) * (isRun ? 1.15 : 1);
      }

      const nextX = this.playerPos.x + wx * speed * dt;
      const nextZ = this.playerPos.z + wz * speed * dt;

      if (this.insideHome) {
        this.playerPos.x = THREE.MathUtils.clamp(nextX, HOME_INTERIOR_ORIGIN.x - 5.2, HOME_INTERIOR_ORIGIN.x + 5.2);
        this.playerPos.z = THREE.MathUtils.clamp(nextZ, HOME_INTERIOR_ORIGIN.z - 4.1, HOME_INTERIOR_ORIGIN.z + 4.1);
      } else {
        this.playerPos.x = THREE.MathUtils.clamp(nextX, -WORLD_SIZE + 14, WORLD_SIZE - 14);
        this.playerPos.z = THREE.MathUtils.clamp(nextZ, -WORLD_SIZE + 14, 58);
      }

      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);

      this.playerWalkPhase += dt * (isRun ? 13 : 9);
      this.stepTimer += dt;
      if (this.stepTimer > (isRun ? 0.28 : 0.42) && this.currentVehicleType === 'none') {
        this.stepTimer = 0;
        gameAudio.footstep();
      }
    } else {
      this.playerWalkPhase += dt * 1.4;
    }

    // Apply position & animations
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    const swing = moving && this.currentVehicleType === 'none' ? Math.sin(this.playerWalkPhase) * 0.65 : 0;
    this.playerRig.leftLeg.rotation.x = swing;
    this.playerRig.rightLeg.rotation.x = -swing;
    this.playerRig.leftArm.rotation.x = -swing * 0.75;
    this.playerRig.rightArm.rotation.x = swing * 0.75;
    this.playerRig.body.position.y = moving && this.currentVehicleType === 'none'
      ? Math.abs(Math.cos(this.playerWalkPhase)) * 0.08
      : Math.sin(this.playerWalkPhase) * 0.025 + (this.currentVehicleType === 'car' ? 0.42 : this.currentVehicleType !== 'none' ? 0.2 : 0);

    if (this.vehicleGroup) {
      this.vehicleGroup.position.copy(this.playerPos);
      this.vehicleGroup.rotation.y = this.playerYaw;
      if (moving) {
        this.vehicleWheels.forEach((w) => (w.rotation.x += dt * 10));
      }
    }

    // Adopted pet follows player
    if (this.petCompanion) {
      _vecA.set(this.playerPos.x - Math.sin(this.playerYaw) * 1.9 + 1.0, 0, this.playerPos.z - Math.cos(this.playerYaw) * 1.9);
      this.petCompanion.position.lerp(_vecA, Math.min(1, dt * 3.5));
      this.petCompanion.lookAt(this.playerPos.x, 0, this.playerPos.z);
    }

    // Detect nearest interactive location door
    if (!this.insideHome) {
      let best: WorldLocation | null = null;
      let bestDist = 11.5;
      for (const loc of LOCATIONS) {
        const d = Math.hypot(this.playerPos.x - loc.doorX, this.playerPos.z - loc.doorZ);
        if (d < bestDist) {
          bestDist = d;
          best = loc;
        }
      }
      const nextId = best ? best.id : null;
      if (nextId !== this.nearbyLocId) {
        this.nearbyLocId = nextId;
        this.callbacks.onNearbyLocation(best);
      }
    } else if (this.nearbyLocId !== 'home') {
      this.nearbyLocId = 'home';
      this.callbacks.onNearbyLocation(LOCATIONS.find((l) => l.id === 'home') || null);
    }

    const now = performance.now();
    if (now - this.lastReportTime > 300) {
      this.lastReportTime = now;
      this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.playerYaw);
    }
  }

  private updateWorldLife(dt: number, elapsed: number) {
    // Windmill blades spin
    this.windmillBlades.rotation.z -= dt * 0.85;

    // Fountain splash arcs
    this.fountainDrops.forEach((d, i) => {
      const t = (elapsed * 1.4 + i * 0.125) % 1;
      const a = (i / this.fountainDrops.length) * Math.PI * 2;
      d.position.set(Math.cos(a) * t * 2.1, 2.7 + Math.sin(t * Math.PI) * 1.4 - t * 1.8, Math.sin(a) * t * 2.1);
    });

    // Gentle boat bob & water ripple tint
    this.boat.position.y = -0.05 + Math.sin(elapsed * 1.5) * 0.14;
    this.boat.rotation.z = Math.sin(elapsed * 1.2) * 0.04;
    this.waterMesh.position.y = -0.3 + Math.sin(elapsed * 1.1) * 0.04;

    // Clouds drift slowly
    this.clouds.forEach((c, i) => {
      c.position.x += dt * (1.2 + (i % 3) * 0.35);
      if (c.position.x > 125) c.position.x = -125;
    });

    // Airport airplane loop (taxi -> takeoff -> climb -> circle -> land)
    this.planeTimer += dt * (0.45 + this.planeBoost * 1.4);
    if (this.planeBoost > 0) this.planeBoost = Math.max(0, this.planeBoost - dt * 0.2);
    const cycle = this.planeTimer % 20;
    if (cycle < 10) {
      const t = cycle / 10;
      this.airplane.position.set(10 + t * 105, Math.max(0.05, (t - 0.35) * 34), -76);
      this.airplane.rotation.set(t > 0.35 ? -0.18 : 0, Math.PI / 2, 0);
    } else {
      const t = (cycle - 10) / 10;
      this.airplane.position.set(-70 + t * 80, Math.max(0.05, (1 - t) * 24), -76);
      this.airplane.rotation.set(t < 0.88 ? 0.12 : 0, Math.PI / 2, 0);
    }

    // NPC pedestrians walking sidewalks
    this.npcs.forEach((npc) => {
      const target = npc.waypoints[npc.wpIdx];
      const dx = target[0] - npc.rig.root.position.x;
      const dz = target[1] - npc.rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.8) {
        npc.wpIdx = (npc.wpIdx + 1) % npc.waypoints.length;
      } else {
        const vx = (dx / dist) * npc.speed * dt;
        const vz = (dz / dist) * npc.speed * dt;
        npc.rig.root.position.x += vx;
        npc.rig.root.position.z += vz;
        npc.rig.root.rotation.y = Math.atan2(dx, dz);
      }
      npc.phase += dt * 7.5;
      const s = Math.sin(npc.phase) * 0.52;
      npc.rig.leftLeg.rotation.x = s;
      npc.rig.rightLeg.rotation.x = -s;
      npc.rig.leftArm.rotation.x = -s * 0.65;
      npc.rig.rightArm.rotation.x = s * 0.65;
    });

    // Traffic cars looping the main city road
    this.trafficCars.forEach((car) => {
      car.angle += car.speed * dt;
      const x = Math.cos(car.angle) * car.radiusX;
      const z = Math.sin(car.angle) * car.radiusZ;
      const nx = Math.cos(car.angle + 0.05) * car.radiusX;
      const nz = Math.sin(car.angle + 0.05) * car.radiusZ;
      car.group.position.set(x, 0, z);
      car.group.rotation.y = Math.atan2(nx - x, nz - z);
      car.wheels.forEach((w) => (w.rotation.x += dt * 8));
    });

    // Animal Park hopping & roaming
    this.animals.forEach((a) => {
      a.angle += a.speed * dt;
      a.hopPhase += dt * 5;
      const x = a.centerX + Math.cos(a.angle) * a.radius;
      const z = a.centerZ + Math.sin(a.angle) * a.radius;
      a.group.position.set(x, Math.abs(Math.sin(a.hopPhase)) * 0.14, z);
      a.group.rotation.y = -a.angle;
    });
  }

  private updateCamera(dt: number) {
    if (this.titleOrbit) {
      this.titleAngle += dt * 0.13;
      const r = 68;
      this.camera.position.set(Math.cos(this.titleAngle) * r, 32, Math.sin(this.titleAngle) * r - 4);
      this.camera.lookAt(0, 2, -6);
      return;
    }

    const dist = this.insideHome ? 12.5 : this.camDist;
    const height = this.insideHome ? 7.8 : Math.sin(this.camPitch) * dist + 2.2;
    const horiz = this.insideHome ? 9.5 : Math.cos(this.camPitch) * dist;

    _vecA.set(
      this.playerPos.x + Math.sin(this.camYaw) * horiz,
      this.playerPos.y + height,
      this.playerPos.z + Math.cos(this.camYaw) * horiz
    );
    _vecB.set(this.playerPos.x, this.playerPos.y + 1.8, this.playerPos.z);

    this.camera.position.lerp(_vecA, Math.min(1, dt * 6.5));
    this.camera.lookAt(_vecB);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
    this.lastFrameTs = now;
    const elapsed = now / 1000;

    this.updateLighting();
    this.updatePlayer(dt);
    this.updateWorldLife(dt, elapsed);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
