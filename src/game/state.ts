import { GameState, LocationId, PetPatient, PetSpecies, SaveSlotMeta, TimePhase } from './types';
import {
  CUSTOMER_NAMES,
  FASHION_CATALOG,
  MISSIONS,
  PET_NAMES,
  PET_SPECIES_INFO,
  SUPERMARKET_PRODUCTS,
} from './catalog';

const AUTOSAVE_KEY = 'lifeworld_autosave_v1';
const SLOT_PREFIX = 'lifeworld_slot_v1_';

export function formatClock(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

export function getTimePhase(minutes: number): TimePhase {
  const h = (minutes % 1440) / 60;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20.5) return 'evening';
  return 'night';
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function makePetPatient(id?: string): PetPatient {
  const speciesList: PetSpecies[] = ['cat', 'dog', 'rabbit', 'hamster', 'bird'];
  const species = pick(speciesList);
  const info = PET_SPECIES_INFO[species];
  return {
    id: id || `pet_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    name: pick(PET_NAMES),
    species,
    color: pick(info.colors),
    examined: false,
    cleaned: false,
    fed: false,
    treated: false,
    reward: 65 + Math.floor(Math.random() * 35),
  };
}

export function createDefaultState(): GameState {
  const initialFashionStock: Record<string, number> = {};
  const initialFashionPrices: Record<string, number> = {};
  FASHION_CATALOG.forEach((f) => {
    initialFashionStock[f.id] = 3;
    initialFashionPrices[f.id] = f.basePrice;
  });

  return {
    version: 1,
    started: false,
    day: 1,
    timeMinutes: 8 * 60 + 30, // 08:30 AM
    level: 1,
    xp: 0,
    playerX: -34,
    playerZ: 24,
    playerYaw: 0.4,
    insideHome: false,
    activeVehicle: 'none',
    unlockedVehicles: [],
    appearance: {
      name: 'Alex',
      hairStyle: 'short',
      hairColor: '#4a3222',
      skinTone: '#e5b892',
      outfitStyle: 'casual',
      topColor: '#35688f',
      bottomColor: '#2e3b48',
      shoeColor: '#231b16',
      faceStyle: 'cheerful',
      accessory: 'none',
    },
    ownedOutfits: ['casual'],
    ownedFurniture: ['bed', 'sofa', 'table', 'lamp', 'plant'],
    ownedAccessories: ['none'],
    inventory: {
      wheat: 2,
      carrot: 2,
      tomato: 2,
      strawberry: 1,
      apple: 2,
      milk: 2,
    },
    economy: {
      wallet: 1200,
      bank: 500,
      dailyIncome: 0,
      dailyExpenses: 0,
      totalEarned: 0,
      totalSpent: 0,
      ledger: [
        {
          id: 'init_1',
          day: 1,
          time: '8:30 AM',
          label: 'Welcome Starter Fund',
          amount: 1200,
          category: 'Wallet',
        },
      ],
    },
    home: {
      tier: 1,
      wallColor: '#f5efe4',
      floorColor: '#b88f64',
      furniture: [
        { uid: 'f_bed', itemId: 'bed', x: -3.2, z: -2.4, rotation: 0 },
        { uid: 'f_sofa', itemId: 'sofa', x: 2.2, z: 0.6, rotation: -Math.PI / 2 },
        { uid: 'f_table', itemId: 'table', x: 0, z: 1.8, rotation: 0 },
        { uid: 'f_lamp', itemId: 'lamp', x: -4.2, z: -3.2, rotation: 0 },
        { uid: 'f_plant', itemId: 'plant', x: 4.0, z: -3.2, rotation: 0 },
      ],
    },
    farm: {
      level: 1,
      harvestedTotal: 0,
      plots: Array.from({ length: 12 }, (_, i) => ({
        id: i,
        cropId: i < 2 ? 'carrot' : i === 2 ? 'tomato' : null,
        stage: i === 0 ? 4 : i === 1 ? 2 : i === 2 ? 1 : 0,
        watered: i < 3,
        growth: i === 0 ? 100 : i === 1 ? 48 : i === 2 ? 18 : 0,
        unlocked: i < 8,
      })),
    },
    bakery: {
      level: 1,
      cleanliness: 100,
      flour: 10,
      sugar: 8,
      butter: 6,
      eggs: 8,
      milk: 6,
      chocolate: 4,
      bakedStock: { bread: 2, cookies: 2, cupcake: 1 },
      orders: [
        { id: 'bo_1', customer: 'Maya', recipeId: 'bread', qty: 1, reward: 36, status: 'waiting' },
        { id: 'bo_2', customer: 'Noah', recipeId: 'cookies', qty: 1, reward: 42, status: 'waiting' },
      ],
      activeBake: null,
      servedTotal: 0,
    },
    supermarket: {
      level: 1,
      cleanliness: 100,
      pendingDelivery: 1,
      soldTotal: 0,
      shelves: SUPERMARKET_PRODUCTS.map((p) => ({
        productId: p.id,
        stock: 6,
        price: p.basePrice,
      })),
      queue: [
        { id: 'mc_1', name: 'Sarah', productId: 'milk', qty: 2, scanned: false },
        { id: 'mc_2', name: 'David', productId: 'apples', qty: 1, scanned: false },
      ],
    },
    fashion: {
      level: 1,
      stock: initialFashionStock,
      prices: initialFashionPrices,
      mannequinOutfit: 'dress',
      mannequinColor: '#c46482',
      displayedItems: ['shirt_sky', 'dress_rose', 'sport_sage'],
      soldTotal: 0,
    },
    petClinic: {
      level: 1,
      healedTotal: 0,
      adoptedPet: null,
      patients: [makePetPatient('pet_init_1'), makePetPatient('pet_init_2')],
    },
    hotel: {
      level: 1,
      reputation: 78,
      staffCount: 1,
      guestsHosted: 0,
      rooms: [
        { id: 101, guest: 'Daniel', clean: true, needsService: true, satisfaction: 82, rate: 110, unlocked: true },
        { id: 102, guest: null, clean: true, needsService: false, satisfaction: 0, rate: 110, unlocked: true },
        { id: 201, guest: null, clean: false, needsService: false, satisfaction: 0, rate: 145, unlocked: true },
        { id: 202, guest: null, clean: true, needsService: false, satisfaction: 0, rate: 165, unlocked: false },
      ],
    },
    restaurant: {
      level: 1,
      staffCount: 1,
      dirtyTables: 1,
      servedTotal: 0,
      orders: [
        { id: 'ro_1', table: 1, customer: 'Tamar', recipeId: 'garden_salad', reward: 52, patience: 92 },
        { id: 'ro_2', table: 2, customer: 'Eli', recipeId: 'pasta_dish', reward: 72, patience: 88 },
      ],
    },
    airport: {
      level: 1,
      gatesUnlocked: 1,
      waitingPassengers: 8,
      luggagePending: 5,
      flightsDispatched: 0,
      shopStock: 10,
      lastFlightTime: 0,
    },
    visitedLocations: ['home'],
    missions: MISSIONS.map((m) => ({ id: m.id, progress: m.id === 'visit_3' ? 1 : m.id === 'decorate_5' ? 5 : 0, claimed: false })),
    achievements: [],
    settings: {
      masterVolume: 0.7,
      musicVolume: 0.35,
      muted: false,
      graphics: 'auto',
      language: 'en',
      timePaused: false,
    },
  };
}

export function applyMoney(
  state: GameState,
  amount: number,
  label: string,
  category: string
): GameState {
  const wallet = Math.max(0, Math.round(state.economy.wallet + amount));
  const isIncome = amount > 0;
  const entry = {
    id: `tx_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    day: state.day,
    time: formatClock(state.timeMinutes),
    label,
    amount: Math.round(amount),
    category,
  };
  return {
    ...state,
    economy: {
      ...state.economy,
      wallet,
      dailyIncome: state.economy.dailyIncome + (isIncome ? amount : 0),
      dailyExpenses: state.economy.dailyExpenses + (isIncome ? 0 : Math.abs(amount)),
      totalEarned: state.economy.totalEarned + (isIncome ? amount : 0),
      totalSpent: state.economy.totalSpent + (isIncome ? 0 : Math.abs(amount)),
      ledger: [entry, ...state.economy.ledger].slice(0, 30),
    },
  };
}

export function addXp(state: GameState, amount: number): GameState {
  let xp = state.xp + amount;
  let level = state.level;
  let needed = level * 100;
  while (xp >= needed) {
    xp -= needed;
    level += 1;
    needed = level * 100;
  }
  return { ...state, xp, level };
}

export function bumpMission(state: GameState, missionId: string, value: number, absolute = false): GameState {
  const def = MISSIONS.find((m) => m.id === missionId);
  if (!def) return state;
  return {
    ...state,
    missions: state.missions.map((m) => {
      if (m.id !== missionId || m.claimed) return m;
      const next = absolute ? value : m.progress + value;
      return { ...m, progress: Math.min(def.target, next) };
    }),
  };
}

export function markVisited(state: GameState, locId: LocationId): GameState {
  if (state.visitedLocations.includes(locId)) return state;
  const visited = [...state.visitedLocations, locId];
  let next = { ...state, visitedLocations: visited };
  next = bumpMission(next, 'visit_3', visited.length, true);
  next = bumpMission(next, 'visit_8', visited.length, true);
  return next;
}

export function saveAutosave(state: GameState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ state, savedAt: new Date().toISOString() }));
  } catch {
    // storage full or unavailable
  }
}

export function loadAutosave(): GameState | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.state && parsed.state.economy) {
      return { ...createDefaultState(), ...parsed.state };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveToSlot(slot: number, state: GameState): void {
  try {
    localStorage.setItem(
      `${SLOT_PREFIX}${slot}`,
      JSON.stringify({ state, savedAt: new Date().toISOString() })
    );
  } catch {
    // ignore
  }
}

export function loadFromSlot(slot: number): GameState | null {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.state) {
      return { ...createDefaultState(), ...parsed.state };
    }
    return null;
  } catch {
    return null;
  }
}

export function getSlotMetas(): SaveSlotMeta[] {
  return [1, 2, 3].map((slot) => {
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
      if (!raw) return { slot, exists: false };
      const parsed = JSON.parse(raw);
      return {
        slot,
        exists: true,
        day: parsed.state?.day ?? 1,
        wallet: parsed.state?.economy?.wallet ?? 0,
        level: parsed.state?.level ?? 1,
        name: parsed.state?.appearance?.name ?? 'Alex',
        savedAt: parsed.savedAt ? new Date(parsed.savedAt).toLocaleString() : '',
      };
    } catch {
      return { slot, exists: false };
    }
  });
}

export function makeRandomCustomer(): string {
  return pick(CUSTOMER_NAMES);
}
