import { WorldLocation, HairStyle, FaceStyle, OutfitStyle, AccessoryType, PetSpecies, VehicleType } from './types';

export const WORLD_SIZE = 100; // playable half-extent (-100..100)

export const LOCATIONS: WorldLocation[] = [
  {
    id: 'home',
    name: 'My House',
    heName: 'הבית שלי',
    shortDesc: 'Enter, decorate rooms, place 3D furniture & rest.',
    x: -44,
    z: 34,
    doorX: -44,
    doorZ: 27,
    w: 12,
    d: 10,
    color: '#f5e6c8',
    accent: '#d96b43',
    interactLabel: 'Enter Home',
    category: 'home',
  },
  {
    id: 'park',
    name: 'Central Park',
    heName: 'פארק מרכזי',
    shortDesc: 'Sunlit fountain plaza, benches & shaded pathways.',
    x: 0,
    z: 0,
    doorX: 0,
    doorZ: 6,
    w: 16,
    d: 16,
    color: '#6ca965',
    accent: '#3b98b8',
    interactLabel: 'Rest in Park',
    category: 'leisure',
  },
  {
    id: 'bakery',
    name: 'Sweet Bakery',
    heName: 'מאפייה מתוקה',
    shortDesc: 'Bake bread, cakes, cupcakes & serve customers.',
    x: -24,
    z: -16,
    doorX: -24,
    doorZ: -9,
    w: 12,
    d: 10,
    color: '#fde6d2',
    accent: '#c95f6b',
    interactLabel: 'Open Bakery',
    category: 'business',
  },
  {
    id: 'supermarket',
    name: 'My Supermarket',
    heName: 'הסופרמרקט שלי',
    shortDesc: 'Receive deliveries, stock shelves & run checkout.',
    x: 24,
    z: -16,
    doorX: 24,
    doorZ: -9,
    w: 14,
    d: 11,
    color: '#e8f1f5',
    accent: '#2f7f9e',
    interactLabel: 'Open Supermarket',
    category: 'business',
  },
  {
    id: 'fashion',
    name: 'Fashion Empire',
    heName: 'חנות אופנה',
    shortDesc: 'Dress mannequins, try outfits & sell collections.',
    x: -24,
    z: 18,
    doorX: -24,
    doorZ: 12,
    w: 12,
    d: 10,
    color: '#f8e9ee',
    accent: '#a84d6d',
    interactLabel: 'Open Fashion',
    category: 'business',
  },
  {
    id: 'restaurant',
    name: 'Restaurant Story',
    heName: 'המסעדה שלי',
    shortDesc: 'Cook dishes with farm goods & serve seated guests.',
    x: 24,
    z: 18,
    doorX: 24,
    doorZ: 12,
    w: 13,
    d: 10,
    color: '#f2e0c9',
    accent: '#b85332',
    interactLabel: 'Open Restaurant',
    category: 'business',
  },
  {
    id: 'pet_clinic',
    name: 'Pet Clinic',
    heName: 'מרפאת חיות',
    shortDesc: 'Examine, bathe, feed & cure adorable animals.',
    x: -48,
    z: -16,
    doorX: -48,
    doorZ: -9,
    w: 12,
    d: 10,
    color: '#e3f4f1',
    accent: '#2c8a7b',
    interactLabel: 'Open Pet Clinic',
    category: 'business',
  },
  {
    id: 'animal_park',
    name: 'Animal Park',
    heName: 'פארק חיות',
    shortDesc: 'Visit dogs, cats, rabbits & birds in green meadows.',
    x: -50,
    z: 8,
    doorX: -42,
    doorZ: 8,
    w: 14,
    d: 14,
    color: '#7ab36d',
    accent: '#99663c',
    interactLabel: 'Visit Animals',
    category: 'leisure',
  },
  {
    id: 'farm',
    name: 'Magic Garden',
    heName: 'החווה והגינה',
    shortDesc: 'Plant seeds, water crops, harvest produce & sell.',
    x: -50,
    z: -48,
    doorX: -42,
    doorZ: -44,
    w: 22,
    d: 18,
    color: '#8e6c46',
    accent: '#4f9c4e',
    interactLabel: 'Tend Garden',
    category: 'business',
  },
  {
    id: 'hotel',
    name: 'Dream Hotel',
    heName: 'מלון החלומות',
    shortDesc: 'Welcome guests, clean suites, pool & upgrades.',
    x: 48,
    z: -16,
    doorX: 48,
    doorZ: -8,
    w: 15,
    d: 12,
    color: '#f7f3eb',
    accent: '#296b8a',
    interactLabel: 'Manage Hotel',
    category: 'business',
  },
  {
    id: 'airport',
    name: 'City Airport',
    heName: 'שדה תעופה',
    shortDesc: 'Terminal check-in, luggage, gates & live flights.',
    x: 42,
    z: -56,
    doorX: 30,
    doorZ: -44,
    w: 28,
    d: 14,
    color: '#e6edf2',
    accent: '#35608a',
    interactLabel: 'Open Airport',
    category: 'transport',
  },
  {
    id: 'furniture_store',
    name: 'Furniture Store',
    heName: 'חנות רהיטים',
    shortDesc: 'Buy sofas, beds, tables, kitchens & lamps.',
    x: 0,
    z: -34,
    doorX: 0,
    doorZ: -27,
    w: 14,
    d: 10,
    color: '#efe7dc',
    accent: '#7c5c3e',
    interactLabel: 'Furniture Shop',
    category: 'shop',
  },
  {
    id: 'beauty_store',
    name: 'Beauty & Style',
    heName: 'יופי ואקססוריז',
    shortDesc: 'Hats, bags, glasses, scarves & vehicles showroom.',
    x: 0,
    z: 36,
    doorX: 0,
    doorZ: 29,
    w: 12,
    d: 10,
    color: '#f5eaf2',
    accent: '#8f5282',
    interactLabel: 'Style & Accessories',
    category: 'shop',
  },
  {
    id: 'shopping_street',
    name: 'Shopping Street',
    heName: 'רחוב הקניות',
    shortDesc: 'Central promenade with vehicles dealership & kiosks.',
    x: -16,
    z: 0,
    doorX: -16,
    doorZ: 4,
    w: 8,
    d: 8,
    color: '#d9c5a3',
    accent: '#c27b38',
    interactLabel: 'Vehicles & Kiosk',
    category: 'shop',
  },
  {
    id: 'recreation',
    name: 'Rec Center',
    heName: 'מרכז ספורט ופנאי',
    shortDesc: 'Community gym, basketball court & daily energy boost.',
    x: 48,
    z: 20,
    doorX: 48,
    doorZ: 13,
    w: 14,
    d: 11,
    color: '#dce8f0',
    accent: '#d97a29',
    interactLabel: 'Visit Rec Center',
    category: 'leisure',
  },
  {
    id: 'beach',
    name: 'Sunny Beach & Lake',
    heName: 'חוף הים והאגם',
    shortDesc: 'Boardwalk pier, umbrellas, lighthouse & calm waves.',
    x: 36,
    z: 54,
    doorX: 28,
    doorZ: 46,
    w: 26,
    d: 16,
    color: '#ead7a7',
    accent: '#2c88a8',
    interactLabel: 'Relax at Beach',
    category: 'leisure',
  },
];

export const HAIR_STYLES: Array<{ id: HairStyle; label: string }> = [
  { id: 'short', label: 'Short' },
  { id: 'bob', label: 'Bob' },
  { id: 'curly', label: 'Curly' },
  { id: 'bun', label: 'Bun' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'cap', label: 'Sport Cap' },
];

export const HAIR_COLORS = [
  '#231b16',
  '#4a3222',
  '#7c4d2b',
  '#b87d3e',
  '#d8b679',
  '#8c3128',
  '#5c5e66',
  '#294d66',
];

export const SKIN_TONES = [
  '#fce4d0',
  '#f4d2b4',
  '#e5b892',
  '#d49d72',
  '#b87d52',
  '#8f5a34',
  '#6b4125',
];

export const OUTFIT_COLORS = [
  '#35688f',
  '#c9584f',
  '#3f8760',
  '#d49235',
  '#6f5285',
  '#2e3b48',
  '#e5e7eb',
  '#b55b7a',
];

export const OUTFIT_STYLES: Array<{ id: OutfitStyle; label: string; cost: number }> = [
  { id: 'casual', label: 'Casual', cost: 0 },
  { id: 'dress', label: 'Dress', cost: 45 },
  { id: 'sport', label: 'Sportwear', cost: 40 },
  { id: 'garden', label: 'Overalls', cost: 50 },
  { id: 'chef', label: 'Chef Apron', cost: 65 },
  { id: 'suit', label: 'City Suit', cost: 90 },
];

export const FACE_STYLES: Array<{ id: FaceStyle; label: string }> = [
  { id: 'cheerful', label: 'Cheerful' },
  { id: 'smiling', label: 'Smiling' },
  { id: 'calm', label: 'Calm' },
  { id: 'bright', label: 'Bright' },
  { id: 'focused', label: 'Focused' },
];

export const ACCESSORIES: Array<{ id: AccessoryType; label: string; cost: number }> = [
  { id: 'none', label: 'None', cost: 0 },
  { id: 'glasses', label: 'Glasses', cost: 25 },
  { id: 'scarf', label: 'Scarf', cost: 30 },
  { id: 'backpack', label: 'Backpack', cost: 45 },
  { id: 'hat', label: 'Sun Hat', cost: 40 },
  { id: 'bag', label: 'Tote Bag', cost: 55 },
];

export interface FurnitureCatalogItem {
  id: string;
  name: string;
  category: 'bedroom' | 'living' | 'kitchen' | 'bath' | 'decor';
  price: number;
  color: string;
  w: number;
  d: number;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  { id: 'bed', name: 'Cozy Bed', category: 'bedroom', price: 180, color: '#5c82a8', w: 2.2, d: 2.6 },
  { id: 'wardrobe', name: 'Wood Wardrobe', category: 'bedroom', price: 140, color: '#9c6e46', w: 1.8, d: 0.9 },
  { id: 'sofa', name: 'Lounge Sofa', category: 'living', price: 160, color: '#5e7f6d', w: 2.6, d: 1.1 },
  { id: 'table', name: 'Dining Table', category: 'living', price: 110, color: '#b58453', w: 1.8, d: 1.4 },
  { id: 'chair', name: 'Accent Chair', category: 'living', price: 55, color: '#c47b4d', w: 0.8, d: 0.8 },
  { id: 'rug', name: 'Woven Rug', category: 'decor', price: 75, color: '#c9a67d', w: 2.8, d: 2.0 },
  { id: 'lamp', name: 'Floor Lamp', category: 'decor', price: 65, color: '#e8c468', w: 0.6, d: 0.6 },
  { id: 'plant', name: 'Potted Plant', category: 'decor', price: 40, color: '#4c8f52', w: 0.7, d: 0.7 },
  { id: 'kitchen_counter', name: 'Kitchen Counter', category: 'kitchen', price: 150, color: '#e5e0d5', w: 2.2, d: 0.9 },
  { id: 'fridge', name: 'Retro Fridge', category: 'kitchen', price: 190, color: '#78aeb8', w: 1.0, d: 0.9 },
  { id: 'stove', name: 'Oven Range', category: 'kitchen', price: 175, color: '#475569', w: 1.1, d: 0.9 },
  { id: 'bathtub', name: 'Soaking Tub', category: 'bath', price: 210, color: '#f1f5f9', w: 2.0, d: 1.1 },
];

export const WALL_COLORS = ['#f5efe4', '#e5eff5', '#e9f2e6', '#f7ebe5', '#ece8f2', '#e8e4dc'];
export const FLOOR_COLORS = ['#b88f64', '#9e7348', '#d4b895', '#cfd8dc', '#90a4ae', '#c8bba8'];

export interface CropCatalogItem {
  id: string;
  name: string;
  seedCost: number;
  sellPrice: number;
  color: string;
  growSpeed: number; // % per game second when watered
}

export const CROP_CATALOG: CropCatalogItem[] = [
  { id: 'wheat', name: 'Golden Wheat', seedCost: 8, sellPrice: 22, color: '#d9a83b', growSpeed: 10 },
  { id: 'carrot', name: 'Sweet Carrot', seedCost: 10, sellPrice: 28, color: '#d96f2b', growSpeed: 9 },
  { id: 'tomato', name: 'Vine Tomato', seedCost: 14, sellPrice: 38, color: '#c9433b', growSpeed: 8 },
  { id: 'strawberry', name: 'Strawberry', seedCost: 18, sellPrice: 52, color: '#d64564', growSpeed: 7 },
  { id: 'sunflower', name: 'Sunflower', seedCost: 16, sellPrice: 46, color: '#e6b832', growSpeed: 7.5 },
  { id: 'apple', name: 'Apple Sapling', seedCost: 30, sellPrice: 80, color: '#b53b35', growSpeed: 5.5 },
];

export interface BakeryRecipe {
  id: string;
  name: string;
  sellPrice: number;
  duration: number; // seconds
  ingredients: Partial<{ flour: number; sugar: number; butter: number; eggs: number; milk: number; chocolate: number; strawberry: number; apple: number; wheat: number }>;
  color: string;
}

export const BAKERY_RECIPES: BakeryRecipe[] = [
  { id: 'bread', name: 'Country Bread', sellPrice: 28, duration: 2.5, ingredients: { flour: 2, butter: 1 }, color: '#c99355' },
  { id: 'cookies', name: 'Choco Cookies', sellPrice: 34, duration: 2.5, ingredients: { flour: 1, sugar: 1, chocolate: 1 }, color: '#7d5034' },
  { id: 'cupcake', name: 'Berry Cupcake', sellPrice: 46, duration: 3, ingredients: { flour: 1, sugar: 1, eggs: 1, milk: 1 }, color: '#d47492' },
  { id: 'cake', name: 'Celebration Cake', sellPrice: 85, duration: 4, ingredients: { flour: 2, sugar: 2, butter: 1, eggs: 2, milk: 1 }, color: '#f2e0c4' },
  { id: 'apple_pie', name: 'Orchard Pie', sellPrice: 95, duration: 4, ingredients: { flour: 2, butter: 1, sugar: 1, apple: 1 }, color: '#c77f3c' },
];

export interface SupermarketProduct {
  id: string;
  name: string;
  wholesale: number;
  basePrice: number;
  category: string;
  color: string;
}

export const SUPERMARKET_PRODUCTS: SupermarketProduct[] = [
  { id: 'milk', name: 'Fresh Milk', wholesale: 6, basePrice: 14, category: 'Dairy', color: '#e5f0f7' },
  { id: 'apples', name: 'Red Apples', wholesale: 8, basePrice: 18, category: 'Produce', color: '#c9453e' },
  { id: 'cereal', name: 'Honey Cereal', wholesale: 10, basePrice: 22, category: 'Pantry', color: '#d99e3b' },
  { id: 'juice', name: 'Orange Juice', wholesale: 7, basePrice: 16, category: 'Drinks', color: '#e0862b' },
  { id: 'pasta', name: 'Artisan Pasta', wholesale: 9, basePrice: 20, category: 'Pantry', color: '#d9be6f' },
  { id: 'cheese', name: 'Farm Cheese', wholesale: 12, basePrice: 26, category: 'Dairy', color: '#e8c451' },
  { id: 'soap', name: 'Home Soap', wholesale: 6, basePrice: 15, category: 'Home', color: '#6ba8a3' },
  { id: 'water', name: 'Spring Water', wholesale: 4, basePrice: 10, category: 'Drinks', color: '#589fc4' },
];

export interface RestaurantRecipe {
  id: string;
  name: string;
  sellPrice: number;
  cost: number;
  farmBonus?: string;
}

export const RESTAURANT_RECIPES: RestaurantRecipe[] = [
  { id: 'garden_salad', name: 'Garden Salad', sellPrice: 42, cost: 12, farmBonus: 'tomato' },
  { id: 'carrot_soup', name: 'Roasted Carrot Soup', sellPrice: 48, cost: 14, farmBonus: 'carrot' },
  { id: 'pasta_dish', name: 'Creamy Pasta', sellPrice: 62, cost: 18, farmBonus: 'wheat' },
  { id: 'margherita', name: 'Wood-Fired Pizza', sellPrice: 74, cost: 22, farmBonus: 'tomato' },
  { id: 'berry_dessert', name: 'Berry Tart', sellPrice: 58, cost: 16, farmBonus: 'strawberry' },
];

export interface FashionItem {
  id: string;
  name: string;
  wholesale: number;
  basePrice: number;
  style: OutfitStyle;
  color: string;
}

export const FASHION_CATALOG: FashionItem[] = [
  { id: 'shirt_sky', name: 'Sky Linen Shirt', wholesale: 22, basePrice: 55, style: 'casual', color: '#4d82a8' },
  { id: 'dress_rose', name: 'Rose Summer Dress', wholesale: 32, basePrice: 78, style: 'dress', color: '#c46482' },
  { id: 'sport_sage', name: 'Sage Track Set', wholesale: 28, basePrice: 68, style: 'sport', color: '#4c8a6b' },
  { id: 'suit_navy', name: 'Harbor Navy Suit', wholesale: 45, basePrice: 110, style: 'suit', color: '#2b3f57' },
  { id: 'garden_ochre', name: 'Ochre Overalls', wholesale: 30, basePrice: 72, style: 'garden', color: '#b87f35' },
  { id: 'chef_ivory', name: 'Bistro Chef Coat', wholesale: 26, basePrice: 64, style: 'chef', color: '#e8e4dc' },
];

export const PET_SPECIES_INFO: Record<PetSpecies, { label: string; colors: string[] }> = {
  cat: { label: 'Cat', colors: ['#d98f52', '#4a4e57', '#ebe4d8', '#8f725c'] },
  dog: { label: 'Dog', colors: ['#b8834b', '#5e4028', '#e3d5be', '#7c6552'] },
  rabbit: { label: 'Rabbit', colors: ['#f2ede4', '#c9b39c', '#9ca3af', '#b88c6c'] },
  hamster: { label: 'Hamster', colors: ['#d9a268', '#c78c52', '#e8d7bc'] },
  bird: { label: 'Bird', colors: ['#4a9ec7', '#d9b53b', '#5ca86a', '#c95c5c'] },
};

export const PET_NAMES = ['Milo', 'Luna', 'Bella', 'Coco', 'Oliver', 'Pip', 'Daisy', 'Nori', 'Leo', 'Sunny'];
export const CUSTOMER_NAMES = ['Maya', 'Noah', 'David', 'Leah', 'Ari', 'Sarah', 'Daniel', 'Tamar', 'Liam', 'Noa', 'Eli', 'Hannah'];

export interface VehicleCatalogItem {
  id: VehicleType;
  name: string;
  price: number;
  speed: number;
  desc: string;
}

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  { id: 'bicycle', name: 'City Bicycle', price: 220, speed: 12.5, desc: 'Nimble & eco-friendly cruiser.' },
  { id: 'scooter', name: 'Street Scooter', price: 480, speed: 15.5, desc: 'Smooth coastal commuter ride.' },
  { id: 'car', name: 'Harbor Compact Car', price: 1450, speed: 20, desc: 'Full 4-wheel city sedan with headlights.' },
];

export interface MissionDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  reward: number;
  xp: number;
  category: 'daily' | 'business' | 'exploration';
}

export const MISSIONS: MissionDef[] = [
  { id: 'visit_3', title: 'City Explorer', desc: 'Visit 3 different locations in the city.', target: 3, reward: 120, xp: 45, category: 'exploration' },
  { id: 'visit_8', title: 'Neighborhood Tour', desc: 'Visit 8 different locations in the city.', target: 8, reward: 300, xp: 100, category: 'exploration' },
  { id: 'bake_3', title: 'Sweet Morning', desc: 'Serve 3 Sweet Bakery orders.', target: 3, reward: 160, xp: 55, category: 'business' },
  { id: 'sell_5', title: 'Market Checkout', desc: 'Check out 5 supermarket shoppers.', target: 5, reward: 180, xp: 60, category: 'daily' },
  { id: 'harvest_4', title: 'Green Thumb', desc: 'Harvest 4 crops from the Magic Garden.', target: 4, reward: 150, xp: 55, category: 'daily' },
  { id: 'heal_2', title: 'Animal Friend', desc: 'Care for & return 2 pets at the clinic.', target: 2, reward: 170, xp: 65, category: 'business' },
  { id: 'serve_3_rest', title: 'Chef Service', desc: 'Serve 3 orders at Restaurant Story.', target: 3, reward: 190, xp: 65, category: 'business' },
  { id: 'host_2_hotel', title: 'Five-Star Host', desc: 'Host 2 guests at Dream Hotel.', target: 2, reward: 220, xp: 75, category: 'business' },
  { id: 'dispatch_2_flights', title: 'Ready for Takeoff', desc: 'Dispatch 2 flights at City Airport.', target: 2, reward: 260, xp: 85, category: 'business' },
  { id: 'decorate_5', title: 'Interior Designer', desc: 'Place 5 furniture items in your home.', target: 5, reward: 200, xp: 70, category: 'daily' },
];
