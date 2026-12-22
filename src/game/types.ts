export type TimePhase = 'morning' | 'afternoon' | 'evening' | 'night';

export type LocationId =
  | 'home'
  | 'park'
  | 'bakery'
  | 'supermarket'
  | 'fashion'
  | 'restaurant'
  | 'pet_clinic'
  | 'animal_park'
  | 'farm'
  | 'hotel'
  | 'airport'
  | 'furniture_store'
  | 'beauty_store'
  | 'recreation'
  | 'beach'
  | 'shopping_street';

export type VehicleType = 'none' | 'bicycle' | 'scooter' | 'car';

export type HairStyle = 'short' | 'bob' | 'curly' | 'bun' | 'ponytail' | 'cap';
export type FaceStyle = 'cheerful' | 'calm' | 'smiling' | 'bright' | 'focused';
export type OutfitStyle = 'casual' | 'dress' | 'chef' | 'suit' | 'sport' | 'garden';
export type AccessoryType = 'none' | 'glasses' | 'backpack' | 'scarf' | 'hat' | 'bag';

export interface PlayerAppearance {
  name: string;
  hairStyle: HairStyle;
  hairColor: string;
  skinTone: string;
  outfitStyle: OutfitStyle;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  faceStyle: FaceStyle;
  accessory: AccessoryType;
}

export interface PlacedFurniture {
  uid: string;
  itemId: string;
  x: number;
  z: number;
  rotation: number; // radians
}

export interface HomeState {
  tier: number; // 1 = Starter, 2 = Expanded, 3 = Villa
  wallColor: string;
  floorColor: string;
  furniture: PlacedFurniture[];
}

export interface FarmPlot {
  id: number;
  cropId: string | null;
  stage: number; // 0 empty, 1 seed, 2 sprout, 3 growing, 4 ripe
  watered: boolean;
  growth: number; // 0..100
  unlocked: boolean;
}

export interface BakeryOrder {
  id: string;
  customer: string;
  recipeId: string;
  qty: number;
  reward: number;
  status: 'waiting' | 'served';
}

export interface BakeryState {
  level: number;
  cleanliness: number;
  flour: number;
  sugar: number;
  butter: number;
  eggs: number;
  milk: number;
  chocolate: number;
  bakedStock: Record<string, number>;
  orders: BakeryOrder[];
  activeBake: { recipeId: string; progress: number; duration: number } | null;
  servedTotal: number;
}

export interface MarketShelfItem {
  productId: string;
  stock: number;
  price: number;
}

export interface MarketCustomer {
  id: string;
  name: string;
  productId: string;
  qty: number;
  scanned: boolean;
}

export interface SupermarketState {
  level: number;
  cleanliness: number;
  shelves: MarketShelfItem[];
  pendingDelivery: number;
  queue: MarketCustomer[];
  soldTotal: number;
}

export interface FashionState {
  level: number;
  stock: Record<string, number>;
  prices: Record<string, number>;
  mannequinOutfit: OutfitStyle;
  mannequinColor: string;
  displayedItems: string[];
  soldTotal: number;
}

export type PetSpecies = 'cat' | 'dog' | 'rabbit' | 'hamster' | 'bird';

export interface PetPatient {
  id: string;
  name: string;
  species: PetSpecies;
  color: string;
  examined: boolean;
  cleaned: boolean;
  fed: boolean;
  treated: boolean;
  reward: number;
}

export interface PetClinicState {
  level: number;
  patients: PetPatient[];
  healedTotal: number;
  adoptedPet: { name: string; species: PetSpecies; color: string } | null;
}

export interface HotelRoom {
  id: number;
  guest: string | null;
  clean: boolean;
  needsService: boolean;
  satisfaction: number;
  rate: number;
  unlocked: boolean;
}

export interface HotelState {
  level: number;
  reputation: number;
  staffCount: number;
  rooms: HotelRoom[];
  guestsHosted: number;
}

export interface RestaurantOrder {
  id: string;
  table: number;
  customer: string;
  recipeId: string;
  reward: number;
  patience: number;
}

export interface RestaurantState {
  level: number;
  staffCount: number;
  dirtyTables: number;
  orders: RestaurantOrder[];
  servedTotal: number;
}

export interface AirportState {
  level: number;
  gatesUnlocked: number;
  waitingPassengers: number;
  luggagePending: number;
  flightsDispatched: number;
  shopStock: number;
  lastFlightTime: number;
}

export interface EconomyState {
  wallet: number;
  bank: number;
  dailyIncome: number;
  dailyExpenses: number;
  totalEarned: number;
  totalSpent: number;
  ledger: Array<{
    id: string;
    day: number;
    time: string;
    label: string;
    amount: number; // positive income, negative expense
    category: string;
  }>;
}

export interface MissionProgress {
  id: string;
  progress: number;
  claimed: boolean;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  muted: boolean;
  graphics: 'auto' | 'low' | 'high';
  language: 'en' | 'he';
  timePaused: boolean;
}

export interface GameState {
  version: number;
  started: boolean;
  day: number;
  timeMinutes: number; // 0..1439 (e.g. 510 = 08:30)
  level: number;
  xp: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  insideHome: boolean;
  activeVehicle: VehicleType;
  unlockedVehicles: VehicleType[];
  appearance: PlayerAppearance;
  ownedOutfits: string[];
  ownedFurniture: string[];
  ownedAccessories: string[];
  inventory: Record<string, number>;
  economy: EconomyState;
  home: HomeState;
  farm: {
    level: number;
    plots: FarmPlot[];
    harvestedTotal: number;
  };
  bakery: BakeryState;
  supermarket: SupermarketState;
  fashion: FashionState;
  petClinic: PetClinicState;
  hotel: HotelState;
  restaurant: RestaurantState;
  airport: AirportState;
  visitedLocations: LocationId[];
  missions: MissionProgress[];
  achievements: string[];
  settings: GameSettings;
}

export interface WorldLocation {
  id: LocationId;
  name: string;
  heName: string;
  shortDesc: string;
  x: number;
  z: number;
  doorX: number;
  doorZ: number;
  w: number;
  d: number;
  color: string;
  accent: string;
  interactLabel: string;
  category: 'home' | 'business' | 'leisure' | 'shop' | 'transport';
}

export interface SaveSlotMeta {
  slot: number;
  exists: boolean;
  day?: number;
  wallet?: number;
  level?: number;
  name?: string;
  savedAt?: string;
}

export type ActiveModal =
  | null
  | 'character'
  | 'home'
  | 'bakery'
  | 'supermarket'
  | 'fashion'
  | 'restaurant'
  | 'pet_clinic'
  | 'farm'
  | 'hotel'
  | 'airport'
  | 'furniture_store'
  | 'beauty_store'
  | 'vehicles'
  | 'map'
  | 'inventory'
  | 'missions'
  | 'settings'
  | 'animal_park'
  | 'park'
  | 'recreation'
  | 'beach';
