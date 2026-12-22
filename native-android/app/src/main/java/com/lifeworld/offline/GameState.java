package com.lifeworld.offline;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

/**
 * 100% offline shared state, economy, businesses, customization, and save system.
 * Uses Android SharedPreferences directly — zero internet, zero WebView, zero servers.
 */
public class GameState {
    private static final String PREFS = "lifeworld_native_saves_v1";
    private static final String KEY_AUTO = "autosave";
    private static final String KEY_SLOT_PREFIX = "slot_";

    public static class LocationDef {
        public final String id;
        public final String name;
        public final String heName;
        public final float x, z, doorX, doorZ, w, d, h;
        public final int color, accent;
        public final boolean isOpenAir;

        public LocationDef(String id, String name, String heName, float x, float z,
                           float doorX, float doorZ, float w, float d, float h,
                           int color, int accent, boolean isOpenAir) {
            this.id = id;
            this.name = name;
            this.heName = heName;
            this.x = x;
            this.z = z;
            this.doorX = doorX;
            this.doorZ = doorZ;
            this.w = w;
            this.d = d;
            this.h = h;
            this.color = color;
            this.accent = accent;
            this.isOpenAir = isOpenAir;
        }
    }

    public static class FurnitureItem {
        public String type; // bed, sofa, table, lamp, plant, wardrobe, fridge, stove, tub
        public float x, z, rot;
        public FurnitureItem(String type, float x, float z, float rot) {
            this.type = type;
            this.x = x;
            this.z = z;
            this.rot = rot;
        }
    }

    public static class FarmPlot {
        public String cropId; // null, wheat, carrot, tomato, strawberry
        public float growth; // 0..100
        public boolean watered;
        public boolean unlocked;
        public FarmPlot(boolean unlocked, String cropId, float growth, boolean watered) {
            this.unlocked = unlocked;
            this.cropId = cropId;
            this.growth = growth;
            this.watered = watered;
        }
    }

    public static class PetPatient {
        public String name, species;
        public int color;
        public boolean examined, cleaned, fed, treated;
        public int reward;
        public PetPatient(String name, String species, int color, int reward) {
            this.name = name;
            this.species = species;
            this.color = color;
            this.reward = reward;
        }
    }

    public static final LocationDef[] LOCATIONS = new LocationDef[]{
        new LocationDef("home", "My House", "הבית שלי", -38f, 28f, -38f, 21f, 11f, 9f, 5.5f, 0xFFF5E6C8, 0xFFD96B43, false),
        new LocationDef("park", "Central Park", "פארק מרכזי", 0f, 0f, 0f, 7f, 14f, 14f, 0f, 0xFF6CA965, 0xFF3B98B8, true),
        new LocationDef("bakery", "Sweet Bakery", "מאפייה מתוקה", -22f, -15f, -22f, -8f, 11f, 9f, 5.8f, 0xFFFDE6D2, 0xFFC95F6B, false),
        new LocationDef("supermarket", "Supermarket", "סופרמרקט", 22f, -15f, 22f, -8f, 13f, 10f, 6.2f, 0xFFE8F1F5, 0xFF2F7F9E, false),
        new LocationDef("fashion", "Fashion Store", "חנות אופנה", -22f, 16f, -22f, 9f, 11f, 9f, 5.8f, 0xFFF8E9EE, 0xFFA84D6D, false),
        new LocationDef("restaurant", "Restaurant", "מסעדה", 22f, 16f, 22f, 9f, 12f, 9f, 5.6f, 0xFFF2E0C9, 0xFFB85332, false),
        new LocationDef("pet_clinic", "Pet Clinic", "מרפאת חיות", -44f, -15f, -44f, -8f, 11f, 9f, 5.5f, 0xFFE3F4F1, 0xFF2C8A7B, false),
        new LocationDef("animal_park", "Animal Park", "פארק חיות", -46f, 8f, -38f, 8f, 12f, 12f, 0f, 0xFF7AB36D, 0xFF99663C, true),
        new LocationDef("farm", "Magic Garden", "החווה והגינה", -46f, -42f, -38f, -36f, 18f, 16f, 0f, 0xFF8E6C46, 0xFF4F9C4E, true),
        new LocationDef("hotel", "Dream Hotel", "מלון החלומות", 44f, -15f, 44f, -7f, 14f, 11f, 13.5f, 0xFFF7F3EB, 0xFF296B8A, false),
        new LocationDef("airport", "City Airport", "שדה תעופה", 38f, -46f, 30f, -36f, 24f, 12f, 6.8f, 0xFFE6EDF2, 0xFF35608A, false),
        new LocationDef("furniture", "Furniture Shop", "חנות רהיטים", 0f, -30f, 0f, -23f, 12f, 9f, 5.8f, 0xFFEFE7DC, 0xFF7C5C3E, false),
        new LocationDef("vehicles", "Vehicles & Style", "רכבים ואופנה", 0f, 30f, 0f, 23f, 11f, 9f, 5.6f, 0xFFF5EAF2, 0xFF8F5282, false),
        new LocationDef("recreation", "Rec Center", "מרכז ספורט", 44f, 18f, 44f, 11f, 13f, 10f, 6.2f, 0xFFDCE8F0, 0xFFD97A29, false),
        new LocationDef("beach", "Beach & Lake", "חוף הים והאגם", 34f, 46f, 28f, 40f, 24f, 14f, 0f, 0xFFEAD7A7, 0xFF2C88A8, true),
    };

    public boolean started = false;
    public boolean hebrew = true;
    public boolean muted = false;
    public boolean timePaused = false;

    public int day = 1;
    public float timeMinutes = 510f; // 08:30 AM
    public int level = 1;
    public int xp = 0;

    public float playerX = -30f;
    public float playerZ = 20f;
    public float playerYaw = 0f;
    public boolean insideHome = false;

    // Vehicle: none, bicycle, scooter, car
    public String activeVehicle = "none";
    public boolean ownsBicycle = false;
    public boolean ownsScooter = false;
    public boolean ownsCar = false;

    // Player customization
    public int hairStyle = 0; // 0 short, 1 bob, 2 curly, 3 bun
    public int hairColor = 0xFF4A3222;
    public int skinTone = 0xFFE5B892;
    public int topColor = 0xFF35688F;
    public int bottomColor = 0xFF2E3B48;
    public boolean isDress = false;

    // Shared Economy
    public int wallet = 1200;
    public int bank = 500;
    public int dailyIncome = 0;
    public int dailyExpenses = 0;
    public List<String> ledger = new ArrayList<>();

    // Home Decorator
    public int homeTier = 1;
    public int wallColor = 0xFFF5EFE4;
    public int floorColor = 0xFFB88F64;
    public List<FurnitureItem> furniture = new ArrayList<>();

    // Farm
    public List<FarmPlot> farmPlots = new ArrayList<>();
    public int farmCarrot = 2, farmTomato = 2, farmWheat = 2, farmBerry = 1;
    public int harvestedTotal = 0;

    // Bakery
    public int bakeryLevel = 1;
    public int flour = 10, sugar = 8, butter = 6, eggs = 8;
    public int breadStock = 2, cookieStock = 2, cakeStock = 1;
    public int bakeryServed = 0;

    // Supermarket
    public int marketCrates = 1;
    public int marketStock = 24;
    public int marketPrice = 16;
    public int marketSold = 0;

    // Fashion
    public int fashionStock = 8;
    public int fashionSold = 0;

    // Pet Clinic
    public int petsHealed = 0;
    public PetPatient activePet;
    public String adoptedPetSpecies = null;
    public int adoptedPetColor = 0xFFD98F52;

    // Restaurant
    public int restServed = 0;
    public int dirtyTables = 1;

    // Hotel
    public int hotelReputation = 80;
    public int hotelGuests = 0;
    public boolean[] roomOccupied = new boolean[]{true, false, false};
    public boolean[] roomClean = new boolean[]{true, true, false};

    // Airport
    public int passengersWaiting = 8;
    public int luggagePending = 4;
    public int flightsSent = 0;

    // Missions counters
    public int missionVisits = 1;
    public List<String> visitedIds = new ArrayList<>();
    public boolean[] missionClaimed = new boolean[6];

    public GameState() {
        resetDefaults();
    }

    public void resetDefaults() {
        started = false;
        day = 1;
        timeMinutes = 510f;
        level = 1;
        xp = 0;
        playerX = -30f;
        playerZ = 20f;
        insideHome = false;
        activeVehicle = "none";
        ownsBicycle = false;
        ownsScooter = false;
        ownsCar = false;
        wallet = 1200;
        bank = 500;
        dailyIncome = 0;
        dailyExpenses = 0;
        ledger.clear();
        ledger.add("Day 1 · Starter Fund +$1200");

        furniture.clear();
        furniture.add(new FurnitureItem("bed", -3.2f, -2.4f, 0f));
        furniture.add(new FurnitureItem("sofa", 2.2f, 0.6f, -1.57f));
        furniture.add(new FurnitureItem("table", 0f, 1.8f, 0f));
        furniture.add(new FurnitureItem("lamp", -4.2f, -3.2f, 0f));
        furniture.add(new FurnitureItem("plant", 4.0f, -3.2f, 0f));

        farmPlots.clear();
        for (int i = 0; i < 12; i++) {
            if (i == 0) farmPlots.add(new FarmPlot(true, "carrot", 100f, true));
            else if (i == 1) farmPlots.add(new FarmPlot(true, "tomato", 55f, true));
            else if (i == 2) farmPlots.add(new FarmPlot(true, "wheat", 25f, true));
            else farmPlots.add(new FarmPlot(i < 8, null, 0f, false));
        }

        visitedIds.clear();
        visitedIds.add("home");
        missionVisits = 1;
        missionClaimed = new boolean[6];

        activePet = makeRandomPet();
    }

    public PetPatient makeRandomPet() {
        String[] species = {"dog", "cat", "rabbit", "hamster", "bird"};
        String[] names = {"Milo", "Luna", "Bella", "Coco", "Pip", "Daisy", "Leo", "Sunny"};
        int[] colors = {0xFFD98F52, 0xFFB8834B, 0xFFF2EDE4, 0xFF4A9EC7, 0xFF9E7B5C};
        int idx = (int) (Math.random() * species.length);
        int nidx = (int) (Math.random() * names.length);
        int cidx = (int) (Math.random() * colors.length);
        return new PetPatient(names[nidx], species[idx], colors[cidx], 70 + (int) (Math.random() * 40));
    }

    public void addMoney(int delta, String label) {
        wallet = Math.max(0, wallet + delta);
        if (delta > 0) dailyIncome += delta;
        else dailyExpenses += -delta;
        String sign = delta >= 0 ? "+$" + delta : "-$" + (-delta);
        ledger.add(0, "Day " + day + " · " + label + " " + sign);
        if (ledger.size() > 20) ledger.remove(ledger.size() - 1);
    }

    public void addXp(int amount) {
        xp += amount;
        while (xp >= level * 100) {
            xp -= level * 100;
            level += 1;
        }
    }

    public void markVisited(String id) {
        if (!visitedIds.contains(id)) {
            visitedIds.add(id);
            missionVisits = visitedIds.size();
        }
    }

    public String getClockText() {
        int m = (((int) timeMinutes) % 1440 + 1440) % 1440;
        int h = m / 60;
        int mm = m % 60;
        String ap = h >= 12 ? "PM" : "AM";
        int h12 = h % 12 == 0 ? 12 : h % 12;
        return h12 + ":" + (mm < 10 ? "0" + mm : mm) + " " + ap;
    }

    public void saveAuto(Context ctx) {
        saveKey(ctx, KEY_AUTO);
    }

    public void saveSlot(Context ctx, int slot) {
        saveKey(ctx, KEY_SLOT_PREFIX + slot);
    }

    public boolean loadAuto(Context ctx) {
        return loadKey(ctx, KEY_AUTO);
    }

    public boolean loadSlot(Context ctx, int slot) {
        return loadKey(ctx, KEY_SLOT_PREFIX + slot);
    }

    public String getSlotSummary(Context ctx, int slot) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = sp.getString(KEY_SLOT_PREFIX + slot, null);
        if (raw == null) return hebrew ? "ריק" : "Empty";
        try {
            JSONObject o = new JSONObject(raw);
            return "Day " + o.optInt("day", 1) + " · $" + o.optInt("wallet", 0) + " · Lv." + o.optInt("level", 1);
        } catch (Exception e) {
            return "Saved";
        }
    }

    private void saveKey(Context ctx, String key) {
        try {
            JSONObject o = new JSONObject();
            o.put("day", day);
            o.put("timeMinutes", timeMinutes);
            o.put("level", level);
            o.put("xp", xp);
            o.put("wallet", wallet);
            o.put("bank", bank);
            o.put("playerX", playerX);
            o.put("playerZ", playerZ);
            o.put("hebrew", hebrew);
            o.put("muted", muted);
            o.put("hairStyle", hairStyle);
            o.put("hairColor", hairColor);
            o.put("skinTone", skinTone);
            o.put("topColor", topColor);
            o.put("isDress", isDress);
            o.put("ownsBicycle", ownsBicycle);
            o.put("ownsScooter", ownsScooter);
            o.put("ownsCar", ownsCar);
            o.put("activeVehicle", activeVehicle);
            o.put("homeTier", homeTier);
            o.put("wallColor", wallColor);
            o.put("floorColor", floorColor);
            o.put("bakeryServed", bakeryServed);
            o.put("bakeryLevel", bakeryLevel);
            o.put("flour", flour);
            o.put("sugar", sugar);
            o.put("butter", butter);
            o.put("eggs", eggs);
            o.put("breadStock", breadStock);
            o.put("cookieStock", cookieStock);
            o.put("cakeStock", cakeStock);
            o.put("marketSold", marketSold);
            o.put("marketStock", marketStock);
            o.put("marketCrates", marketCrates);
            o.put("marketPrice", marketPrice);
            o.put("fashionStock", fashionStock);
            o.put("fashionSold", fashionSold);
            o.put("petsHealed", petsHealed);
            o.put("adoptedPetSpecies", adoptedPetSpecies == null ? "" : adoptedPetSpecies);
            o.put("adoptedPetColor", adoptedPetColor);
            o.put("restServed", restServed);
            o.put("hotelGuests", hotelGuests);
            o.put("flightsSent", flightsSent);
            o.put("harvestedTotal", harvestedTotal);
            o.put("farmCarrot", farmCarrot);
            o.put("farmTomato", farmTomato);
            o.put("farmWheat", farmWheat);
            o.put("farmBerry", farmBerry);
            JSONArray fa = new JSONArray();
            for (FurnitureItem fi : furniture) {
                JSONObject fo = new JSONObject();
                fo.put("t", fi.type);
                fo.put("x", fi.x);
                fo.put("z", fi.z);
                fo.put("r", fi.rot);
                fa.put(fo);
            }
            o.put("furniture", fa);
            JSONArray mc = new JSONArray();
            for (boolean b : missionClaimed) mc.put(b);
            o.put("missionClaimed", mc);
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(key, o.toString()).apply();
        } catch (Exception ignored) {}
    }

    private boolean loadKey(Context ctx, String key) {
        String raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(key, null);
        if (raw == null) return false;
        try {
            JSONObject o = new JSONObject(raw);
            day = o.optInt("day", 1);
            timeMinutes = (float) o.optDouble("timeMinutes", 510);
            level = o.optInt("level", 1);
            xp = o.optInt("xp", 0);
            wallet = o.optInt("wallet", 1200);
            bank = o.optInt("bank", 500);
            playerX = (float) o.optDouble("playerX", -30);
            playerZ = (float) o.optDouble("playerZ", 20);
            hebrew = o.optBoolean("hebrew", true);
            muted = o.optBoolean("muted", false);
            hairStyle = o.optInt("hairStyle", 0);
            hairColor = o.optInt("hairColor", 0xFF4A3222);
            skinTone = o.optInt("skinTone", 0xFFE5B892);
            topColor = o.optInt("topColor", 0xFF35688F);
            isDress = o.optBoolean("isDress", false);
            ownsBicycle = o.optBoolean("ownsBicycle", false);
            ownsScooter = o.optBoolean("ownsScooter", false);
            ownsCar = o.optBoolean("ownsCar", false);
            activeVehicle = o.optString("activeVehicle", "none");
            homeTier = o.optInt("homeTier", 1);
            wallColor = o.optInt("wallColor", 0xFFF5EFE4);
            floorColor = o.optInt("floorColor", 0xFFB88F64);
            bakeryServed = o.optInt("bakeryServed", 0);
            bakeryLevel = o.optInt("bakeryLevel", 1);
            flour = o.optInt("flour", 10);
            sugar = o.optInt("sugar", 8);
            butter = o.optInt("butter", 6);
            eggs = o.optInt("eggs", 8);
            breadStock = o.optInt("breadStock", 2);
            cookieStock = o.optInt("cookieStock", 2);
            cakeStock = o.optInt("cakeStock", 1);
            marketSold = o.optInt("marketSold", 0);
            marketStock = o.optInt("marketStock", 24);
            marketCrates = o.optInt("marketCrates", 1);
            marketPrice = o.optInt("marketPrice", 16);
            fashionStock = o.optInt("fashionStock", 8);
            fashionSold = o.optInt("fashionSold", 0);
            petsHealed = o.optInt("petsHealed", 0);
            String sp = o.optString("adoptedPetSpecies", "");
            adoptedPetSpecies = sp.isEmpty() ? null : sp;
            adoptedPetColor = o.optInt("adoptedPetColor", 0xFFD98F52);
            restServed = o.optInt("restServed", 0);
            hotelGuests = o.optInt("hotelGuests", 0);
            flightsSent = o.optInt("flightsSent", 0);
            harvestedTotal = o.optInt("harvestedTotal", 0);
            farmCarrot = o.optInt("farmCarrot", 2);
            farmTomato = o.optInt("farmTomato", 2);
            farmWheat = o.optInt("farmWheat", 2);
            farmBerry = o.optInt("farmBerry", 1);
            JSONArray fa = o.optJSONArray("furniture");
            if (fa != null && fa.length() > 0) {
                furniture.clear();
                for (int i = 0; i < fa.length(); i++) {
                    JSONObject fo = fa.getJSONObject(i);
                    furniture.add(new FurnitureItem(
                        fo.optString("t", "chair"),
                        (float) fo.optDouble("x", 0),
                        (float) fo.optDouble("z", 0),
                        (float) fo.optDouble("r", 0)
                    ));
                }
            }
            JSONArray mc = o.optJSONArray("missionClaimed");
            if (mc != null) {
                for (int i = 0; i < Math.min(mc.length(), missionClaimed.length); i++) {
                    missionClaimed[i] = mc.optBoolean(i, false);
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
