package com.lifeworld.offline;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.drawable.GradientDrawable;
import android.opengl.GLSurfaceView;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * LIFE WORLD — 100% Pure Native Android OpenGL ES 2.0 Activity.
 * ZERO WebView! ZERO Chrome dependency! ZERO Internet permission!
 * Runs smoothly on Android 9 kosher offline players (OILSKY M303-PRO).
 */
public class MainActivity extends Activity implements WorldRenderer.Listener {
    private GameState state;
    private GLSurfaceView glView;
    private WorldRenderer renderer;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private View menuOverlay;
    private View hudOverlay;
    private TextView hudStats;
    private Button interactBtn;
    private GameState.LocationDef nearbyLoc = null;
    private float dragStartX, dragStartY;

    private final Runnable tickRunnable = new Runnable() {
        @Override
        public void run() {
            if (state.started) {
                // Advance farm crops
                for (GameState.FarmPlot fp : state.farmPlots) {
                    if (fp.unlocked && fp.cropId != null && fp.watered && fp.growth < 100f) {
                        fp.growth = Math.min(100f, fp.growth + 4.5f);
                    }
                }
                hudStats.setText("$" + state.wallet + "  |  Lv." + state.level + "  |  " + (state.hebrew ? "יום " : "Day ") + state.day + " · " + state.getClockText());
            }
            handler.postDelayed(this, 1000);
        }
    };

    private final Runnable autosaveRunnable = new Runnable() {
        @Override
        public void run() {
            if (state.started) state.saveAuto(MainActivity.this);
            handler.postDelayed(this, 6000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        state = new GameState();
        boolean hadSave = state.loadAuto(this);
        SoundFx.muted = state.muted;

        FrameLayout root = new FrameLayout(this);

        // 1. Native OpenGL ES 2.0 3D City Viewport
        glView = new GLSurfaceView(this);
        glView.setEGLContextClientVersion(2);
        renderer = new WorldRenderer(state, this);
        glView.setRenderer(renderer);
        glView.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        glView.setOnTouchListener((v, ev) -> {
            if (ev.getAction() == MotionEvent.ACTION_DOWN) {
                dragStartX = ev.getX();
                dragStartY = ev.getY();
            } else if (ev.getAction() == MotionEvent.ACTION_MOVE && state.started) {
                float dx = ev.getX() - dragStartX;
                float dy = ev.getY() - dragStartY;
                dragStartX = ev.getX();
                dragStartY = ev.getY();
                renderer.camYaw -= dx * 0.006f;
                renderer.camPitch = Math.max(0.22f, Math.min(1.05f, renderer.camPitch + dy * 0.004f));
            }
            return true;
        });
        root.addView(glView, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // 2. Build In-Game HUD
        hudOverlay = buildHud();
        hudOverlay.setVisibility(View.GONE);
        root.addView(hudOverlay, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // 3. Build Main Menu over live orbiting 3D city
        menuOverlay = buildMenu(hadSave);
        root.addView(menuOverlay, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        handler.post(tickRunnable);
        handler.postDelayed(autosaveRunnable, 6000);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (glView != null) glView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        state.saveAuto(this);
        if (glView != null) glView.onPause();
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        handler.removeCallbacks(tickRunnable);
        handler.removeCallbacks(autosaveRunnable);
    }

    private GradientDrawable pill(int color, int radiusDp, int strokeColor) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(dp(radiusDp));
        if (strokeColor != 0) d.setStroke(dp(1), strokeColor);
        return d;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private String t(String en, String he) {
        return state.hebrew ? he : en;
    }

    private Button makeBtn(String text, int bg, int fg, Runnable onClick) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextColor(fg);
        b.setTextSize(12);
        b.setBackground(pill(bg, 10, 0x33FFFFFF));
        b.setPadding(dp(12), dp(6), dp(12), dp(6));
        b.setMinimumHeight(0);
        b.setMinHeight(0);
        b.setMinimumWidth(0);
        b.setMinWidth(0);
        b.setOnClickListener(v -> {
            SoundFx.click();
            onClick.run();
        });
        return b;
    }

    private View buildMenu(boolean hadSave) {
        FrameLayout wrap = new FrameLayout(this);
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setBackground(pill(0xCC0F172A, 16, 0x44FFFFFF));
        card.setPadding(dp(26), dp(20), dp(26), dp(20));

        TextView kicker = new TextView(this);
        kicker.setText("3D OPEN WORLD · OFFLINE");
        kicker.setTextColor(0xFFFCD34D);
        kicker.setTextSize(10);
        card.addView(kicker);

        TextView title = new TextView(this);
        title.setText("LIFE WORLD");
        title.setTextColor(Color.WHITE);
        title.setTextSize(30);
        title.setPadding(0, dp(2), 0, dp(6));
        card.addView(title);

        TextView sub = new TextView(this);
        sub.setText(t("One connected 3D city — works 100% offline with zero WebView.", "עולם תלת־ממדי מלא — עובד 100% אופליין ללא אינטרנט וללא WebView."));
        sub.setTextColor(0xFFE2E8F0);
        sub.setTextSize(12);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, 0, 0, dp(14));
        card.addView(sub);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        Button playBtn = makeBtn(hadSave ? t("Continue", "המשך משחק") : t("Play Now", "שחק עכשיו"), 0xFFF59E0B, 0xFF0F172A, () -> {
            state.started = true;
            menuOverlay.setVisibility(View.GONE);
            hudOverlay.setVisibility(View.VISIBLE);
            SoundFx.reward();
        });
        row.addView(playBtn);

        View sp = new View(this);
        row.addView(sp, new LinearLayout.LayoutParams(dp(10), dp(1)));

        Button newBtn = makeBtn(t("New Game", "משחק חדש"), 0x33FFFFFF, Color.WHITE, () -> {
            state.resetDefaults();
            state.started = true;
            renderer.teleportTo(state.playerX, state.playerZ, false);
            state.saveAuto(this);
            menuOverlay.setVisibility(View.GONE);
            hudOverlay.setVisibility(View.VISIBLE);
            SoundFx.reward();
        });
        row.addView(newBtn);
        card.addView(row);

        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        row2.setGravity(Gravity.CENTER);
        row2.setPadding(0, dp(10), 0, 0);
        row2.addView(makeBtn(t("Customize", "דמות"), 0x22FFFFFF, Color.WHITE, this::openCharacterDialog));
        View sp2 = new View(this);
        row2.addView(sp2, new LinearLayout.LayoutParams(dp(8), dp(1)));
        row2.addView(makeBtn(state.hebrew ? "English" : "עברית", 0x22FFFFFF, Color.WHITE, () -> {
            state.hebrew = !state.hebrew;
            state.saveAuto(this);
            recreate();
        }));
        card.addView(row2);

        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(dp(380), ViewGroup.LayoutParams.WRAP_CONTENT);
        cp.gravity = Gravity.CENTER;
        wrap.addView(card, cp);
        return wrap;
    }

    private View buildHud() {
        FrameLayout hud = new FrameLayout(this);

        // Top-Left stats bar
        hudStats = new TextView(this);
        hudStats.setTextColor(Color.WHITE);
        hudStats.setTextSize(12);
        hudStats.setBackground(pill(0xCC0F172A, 10, 0x33FFFFFF));
        hudStats.setPadding(dp(12), dp(7), dp(12), dp(7));
        hudStats.setText("$" + state.wallet + "  |  Lv." + state.level + "  |  " + state.getClockText());
        FrameLayout.LayoutParams sp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp.gravity = Gravity.TOP | Gravity.START;
        sp.setMargins(dp(10), dp(10), 0, 0);
        hud.addView(hudStats, sp);

        // Top-Right utility icons
        LinearLayout topRight = new LinearLayout(this);
        topRight.setOrientation(LinearLayout.HORIZONTAL);
        topRight.addView(makeBtn(t("Map", "מפה"), 0xCC0F172A, Color.WHITE, this::openMapDialog));
        topRight.addView(gap(6));
        topRight.addView(makeBtn(t("Style", "דמות"), 0xCC0F172A, Color.WHITE, this::openCharacterDialog));
        topRight.addView(gap(6));
        topRight.addView(makeBtn(t("Bank", "בנק"), 0xCC0F172A, Color.WHITE, this::openEconomyDialog));
        topRight.addView(gap(6));
        topRight.addView(makeBtn(t("Tasks", "משימות"), 0xCC0F172A, Color.WHITE, this::openMissionsDialog));
        topRight.addView(gap(6));
        topRight.addView(makeBtn(t("Save", "שמירה"), 0xCC0F172A, Color.WHITE, this::openSettingsDialog));
        FrameLayout.LayoutParams trp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        trp.gravity = Gravity.TOP | Gravity.END;
        trp.setMargins(0, dp(10), dp(10), 0);
        hud.addView(topRight, trp);

        // Bottom-Left Touch Joystick
        JoystickView joy = new JoystickView(this, (x, y) -> {
            renderer.joyX = x;
            renderer.joyY = y;
        });
        FrameLayout.LayoutParams jp = new FrameLayout.LayoutParams(dp(98), dp(98));
        jp.gravity = Gravity.BOTTOM | Gravity.START;
        jp.setMargins(dp(14), 0, 0, dp(14));
        hud.addView(joy, jp);

        // Bottom-Center compact city dock
        LinearLayout dock = new LinearLayout(this);
        dock.setOrientation(LinearLayout.HORIZONTAL);
        dock.setBackground(pill(0xCC0F172A, 12, 0x33FFFFFF));
        dock.setPadding(dp(5), dp(4), dp(5), dp(4));
        dock.addView(makeBtn(t("Home", "בית"), 0x22FFFFFF, Color.WHITE, this::openHomeDialog));
        dock.addView(gap(4));
        dock.addView(makeBtn(t("Farm", "חווה"), 0x22FFFFFF, Color.WHITE, this::openFarmDialog));
        dock.addView(gap(4));
        dock.addView(makeBtn(t("Bakery", "מאפייה"), 0x22FFFFFF, Color.WHITE, this::openBakeryDialog));
        dock.addView(gap(4));
        dock.addView(makeBtn(t("Market", "סופר"), 0x22FFFFFF, Color.WHITE, this::openMarketDialog));
        dock.addView(gap(4));
        dock.addView(makeBtn(t("Pets", "חיות"), 0x22FFFFFF, Color.WHITE, this::openPetClinicDialog));
        dock.addView(gap(4));
        dock.addView(makeBtn(t("Drive", "רכב"), 0x22FFFFFF, Color.WHITE, this::openVehiclesDialog));
        FrameLayout.LayoutParams dpLp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        dpLp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        dpLp.setMargins(0, 0, 0, dp(10));
        hud.addView(dock, dpLp);

        // Bottom-Right Interact & Run
        LinearLayout br = new LinearLayout(this);
        br.setOrientation(LinearLayout.VERTICAL);
        br.setGravity(Gravity.END);
        interactBtn = makeBtn(t("Enter", "כניסה"), 0xFFF59E0B, 0xFF0F172A, () -> {
            if (nearbyLoc != null) openLocation(nearbyLoc.id);
        });
        interactBtn.setVisibility(View.GONE);
        br.addView(interactBtn);
        br.addView(gapV(6));
        Button runBtn = new Button(this);
        runBtn.setText(t("Run", "ריצה"));
        runBtn.setAllCaps(false);
        runBtn.setTextColor(Color.WHITE);
        runBtn.setTextSize(12);
        runBtn.setBackground(pill(0xCC0F172A, 10, 0x33FFFFFF));
        runBtn.setPadding(dp(16), dp(8), dp(16), dp(8));
        runBtn.setOnTouchListener((v, ev) -> {
            if (ev.getAction() == MotionEvent.ACTION_DOWN) renderer.runPressed = true;
            else if (ev.getAction() == MotionEvent.ACTION_UP || ev.getAction() == MotionEvent.ACTION_CANCEL) renderer.runPressed = false;
            return true;
        });
        br.addView(runBtn);
        FrameLayout.LayoutParams brp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        brp.gravity = Gravity.BOTTOM | Gravity.END;
        brp.setMargins(0, 0, dp(14), dp(14));
        hud.addView(br, brp);

        return hud;
    }

    private View gap(int wdp) {
        View v = new View(this);
        v.setLayoutParams(new LinearLayout.LayoutParams(dp(wdp), dp(1)));
        return v;
    }

    private View gapV(int hdp) {
        View v = new View(this);
        v.setLayoutParams(new LinearLayout.LayoutParams(dp(1), dp(hdp)));
        return v;
    }

    @Override
    public void onNearbyChanged(final GameState.LocationDef loc) {
        runOnUiThread(() -> {
            nearbyLoc = loc;
            if (interactBtn == null) return;
            if (loc == null) {
                interactBtn.setVisibility(View.GONE);
            } else {
                String label = state.insideHome ? t("Home Decor / Exit", "עיצוב בית / יציאה")
                    : (state.hebrew ? loc.heName : loc.name);
                interactBtn.setText(label);
                interactBtn.setVisibility(View.VISIBLE);
            }
        });
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private void openLocation(String id) {
        SoundFx.door();
        state.markVisited(id);
        switch (id) {
            case "home": openHomeDialog(); break;
            case "bakery": openBakeryDialog(); break;
            case "supermarket": openMarketDialog(); break;
            case "fashion": openFashionDialog(); break;
            case "pet_clinic": openPetClinicDialog(); break;
            case "farm": openFarmDialog(); break;
            case "restaurant": openRestaurantDialog(); break;
            case "hotel": openHotelDialog(); break;
            case "airport": openAirportDialog(); break;
            case "furniture": openFurnitureShopDialog(); break;
            case "vehicles": openVehiclesDialog(); break;
            default:
                state.addMoney(25, id);
                state.addXp(15);
                toast(t("Enjoyed the area! +$25 & +15 XP", "נהנית מהמקום! +$25 ו-+15 XP"));
                break;
        }
    }

    private void showPanel(String title, LinearLayout body) {
        ScrollView sv = new ScrollView(this);
        body.setPadding(dp(16), dp(12), dp(16), dp(16));
        sv.addView(body);
        new AlertDialog.Builder(this)
            .setTitle(title)
            .setView(sv)
            .setPositiveButton(t("Close", "סגור"), null)
            .show();
    }

    private LinearLayout newCol() {
        LinearLayout ll = new LinearLayout(this);
        ll.setOrientation(LinearLayout.VERTICAL);
        return ll;
    }

    private void addText(LinearLayout col, String txt) {
        TextView tv = new TextView(this);
        tv.setText(txt);
        tv.setTextSize(13);
        tv.setPadding(0, dp(4), 0, dp(6));
        col.addView(tv);
    }

    private void addAction(LinearLayout col, String txt, Runnable action) {
        Button b = makeBtn(txt, 0xFF1E3A5F, Color.WHITE, () -> {
            action.run();
            state.saveAuto(this);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, dp(4), 0, dp(4));
        col.addView(b, lp);
    }

    private void openCharacterDialog() {
        LinearLayout col = newCol();
        addText(col, t("Changes appear immediately on your 3D character.", "השינויים מופיעים מיד על הדמות שלך בתלת־ממד."));
        addAction(col, t("Switch Outfit: Casual / Dress", "החלף סגנון: יומיומי / שמלה"), () -> {
            state.isDress = !state.isDress;
            toast(state.isDress ? t("Dress equipped", "שמלה נבחרה") : t("Casual equipped", "לבוש יומיומי נבחר"));
        });
        int[] tops = {0xFF35688F, 0xFFC9584F, 0xFF3F8760, 0xFFD49235, 0xFF6F5285};
        String[] topNames = {t("Blue", "כחול"), t("Coral", "אדום"), t("Sage", "ירוק"), t("Amber", "כתום"), t("Plum", "סגול")};
        for (int i = 0; i < tops.length; i++) {
            final int c = tops[i];
            addAction(col, t("Outfit Color: ", "צבע בגד: ") + topNames[i], () -> state.topColor = c);
        }
        int[] hairs = {0xFF231B16, 0xFF4A3222, 0xFFB87D3E, 0xFFD8B679};
        String[] hairNames = {t("Black", "שחור"), t("Brown", "חום"), t("Auburn", "ערמוני"), t("Blonde", "בלונדיני")};
        for (int i = 0; i < hairs.length; i++) {
            final int c = hairs[i];
            addAction(col, t("Hair Color: ", "צבע שיער: ") + hairNames[i], () -> state.hairColor = c);
        }
        showPanel(t("Customize Character", "עיצוב דמות"), col);
    }

    private void openHomeDialog() {
        LinearLayout col = newCol();
        addText(col, t("Tier ", "רמה ") + state.homeTier + " · " + state.furniture.size() + t(" furniture items inside", " רהיטים בבית"));
        addAction(col, state.insideHome ? t("Step Outside to City", "צא החוצה לעיר") : t("Walk Inside 3D House", "היכנס לבית התלת־ממדי"), () -> {
            renderer.teleportTo(-38f, 23f, !state.insideHome);
            SoundFx.door();
        });
        addAction(col, t("Sleep (Next Morning)", "לישון (בוקר חדש)"), () -> {
            state.day += 1;
            state.timeMinutes = 450f;
            state.dailyIncome = 0;
            state.dailyExpenses = 0;
            SoundFx.reward();
            toast(t("Good morning! Day ", "בוקר טוב! יום ") + state.day);
        });
        addAction(col, t("Paint Walls: Warm / Sky / Sage", "צבע קירות: שמנת / תכלת / מרווה"), () -> {
            if (state.wallColor == 0xFFF5EFE4) state.wallColor = 0xFFE5EFF5;
            else if (state.wallColor == 0xFFE5EFF5) state.wallColor = 0xFFE9F2E6;
            else state.wallColor = 0xFFF5EFE4;
            toast(t("Walls repainted!", "צבע הקירות עודכן!"));
        });
        addAction(col, t("Rotate First Furniture 45°", "סובב רהיט 45°"), () -> {
            if (!state.furniture.isEmpty()) state.furniture.get(0).rot += 0.785f;
        });
        addAction(col, t("Expand House ($450)", "הרחב את הבית ($450)"), () -> {
            if (state.homeTier >= 3) toast(t("Max Villa size!", "הבית כבר בגודל המקסימלי!"));
            else if (state.wallet >= 450) {
                state.addMoney(-450, "House Expand");
                state.homeTier += 1;
                SoundFx.reward();
                toast(t("House expanded!", "הבית הורחב!"));
            } else toast(t("Need $450", "חסר כסף ($450)"));
        });
        showPanel(t("My House", "הבית שלי"), col);
    }

    private void openFurnitureShopDialog() {
        LinearLayout col = newCol();
        String[] types = {"bed", "sofa", "table", "lamp", "plant", "fridge", "wardrobe", "tub"};
        int[] prices = {180, 160, 110, 65, 40, 190, 140, 210};
        for (int i = 0; i < types.length; i++) {
            final String tp = types[i];
            final int pr = prices[i];
            addAction(col, t("Buy ", "קנה ") + tp + " ($" + pr + ")", () -> {
                if (state.wallet < pr) { toast(t("Not enough money", "אין מספיק כסף")); return; }
                state.addMoney(-pr, "Furniture " + tp);
                state.furniture.add(new GameState.FurnitureItem(tp, (float) (Math.random() * 6 - 3), (float) (Math.random() * 4 - 2), 0f));
                SoundFx.cash();
                toast(t("Delivered to your 3D house!", "סופק ישירות לבית התלת־ממדי שלך!"));
            });
        }
        showPanel(t("Furniture Store", "חנות רהיטים"), col);
    }

    private void openBakeryDialog() {
        LinearLayout col = newCol();
        addText(col, t("Served: ", "הוזמנו: ") + state.bakeryServed + " · Flour " + state.flour + " · Sugar " + state.sugar + "\nBread " + state.breadStock + " · Cookies " + state.cookieStock + " · Cake " + state.cakeStock);
        addAction(col, t("Restock Ingredients ($45)", "מלא מצרכים ($45)"), () -> {
            if (state.wallet < 45) return;
            state.addMoney(-45, "Bakery Restock");
            state.flour += 6; state.sugar += 6; state.butter += 4; state.eggs += 6;
            SoundFx.cash();
            toast(t("Restocked!", "המצרכים מולאו!"));
        });
        addAction(col, t("Bake Bread (2 flour)", "אפה לחם (2 קמח)"), () -> {
            if (state.flour < 2) { toast(t("Need flour", "צריך קמח")); return; }
            state.flour -= 2; state.breadStock += 1;
            toast(t("Bread baked!", "הלחם מוכן!"));
        });
        addAction(col, t("Bake Cake (2 flour, 2 sugar)", "אפה עוגה (2 קמח, 2 סוכר)"), () -> {
            if (state.flour < 2 || state.sugar < 2) { toast(t("Need flour & sugar", "חסרים מצרכים")); return; }
            state.flour -= 2; state.sugar -= 2; state.cakeStock += 1;
            toast(t("Cake baked!", "העוגה מוכנה!"));
        });
        addAction(col, t("Serve Bread Order (+$38)", "הגש לחם ללקוח (+$38)"), () -> {
            if (state.breadStock < 1) { toast(t("Bake bread first", "אפה לחם קודם")); return; }
            state.breadStock -= 1; state.bakeryServed += 1;
            state.addMoney(38, "Bakery Order"); state.addXp(18); SoundFx.cash();
            toast("+$38!");
        });
        addAction(col, t("Serve Cake Order (+$90)", "הגש עוגה ללקוח (+$90)"), () -> {
            if (state.cakeStock < 1) { toast(t("Bake cake first", "אפה עוגה קודם")); return; }
            state.cakeStock -= 1; state.bakeryServed += 1;
            state.addMoney(90, "Bakery Cake"); state.addXp(25); SoundFx.cash();
            toast("+$90!");
        });
        showPanel(t("Sweet Bakery", "מאפייה מתוקה"), col);
    }

    private void openMarketDialog() {
        LinearLayout col = newCol();
        addText(col, t("Shelves Stock: ", "מלאי מדפים: ") + state.marketStock + " · " + t("Price: $", "מחיר: $") + state.marketPrice + " · " + t("Crates: ", "ארגזים: ") + state.marketCrates);
        addAction(col, t("Order Delivery Crate ($55)", "הזמן משלוח סחורה ($55)"), () -> {
            if (state.wallet < 55) return;
            state.addMoney(-55, "Market Delivery");
            state.marketCrates += 1;
            SoundFx.cash();
        });
        addAction(col, t("Unpack Crate to Shelves (+16 stock)", "פרוק ארגז למדפים (+16)"), () -> {
            if (state.marketCrates < 1) { toast(t("No crates waiting", "אין ארגזים")); return; }
            state.marketCrates -= 1;
            state.marketStock += 16;
            toast(t("Shelves stocked!", "המדפים מולאו!"));
        });
        addAction(col, t("Checkout Shopper (+$", "סרוק והגש ללקוח (+$") + (state.marketPrice * 2) + ")", () -> {
            if (state.marketStock < 2) { toast(t("Restock shelves", "מלא מדפים קודם")); return; }
            state.marketStock -= 2; state.marketSold += 2;
            state.addMoney(state.marketPrice * 2, "Market Checkout"); state.addXp(15); SoundFx.cash();
        });
        showPanel(t("My Supermarket", "הסופרמרקט שלי"), col);
    }

    private void openFashionDialog() {
        LinearLayout col = newCol();
        addText(col, t("Stock: ", "מלאי בגדים: ") + state.fashionStock + " · " + t("Sold: ", "נמכרו: ") + state.fashionSold);
        addAction(col, t("Restock Collection +4 ($80)", "קנה קולקציה +4 ($80)"), () -> {
            if (state.wallet < 80) return;
            state.addMoney(-80, "Fashion Stock");
            state.fashionStock += 4; SoundFx.cash();
        });
        addAction(col, t("Sell Outfit (+$72)", "מכור פריט אופנה (+$72)"), () -> {
            if (state.fashionStock < 1) return;
            state.fashionStock -= 1; state.fashionSold += 1;
            state.addMoney(72, "Fashion Sale"); state.addXp(18); SoundFx.cash();
        });
        addAction(col, t("Try Dress on 3D Character", "מדוד שמלה על הדמות שלך"), () -> {
            state.isDress = true; state.topColor = 0xFFC46482;
            toast(t("Updated your 3D outfit!", "הבגד הוחלף בתלת־ממד!"));
        });
        showPanel(t("Fashion Empire", "חנות אופנה"), col);
    }

    private void openPetClinicDialog() {
        LinearLayout col = newCol();
        GameState.PetPatient p = state.activePet;
        addText(col, p.name + " (" + p.species + ") · " + t("Healed: ", "טופלו: ") + state.petsHealed + " · Reward $" + p.reward);
        addAction(col, (p.examined ? "✓ " : "") + t("Examine Pet", "בדוק חיה"), () -> { p.examined = true; SoundFx.pet(); });
        addAction(col, (p.cleaned ? "✓ " : "") + t("Bathe & Clean", "רחץ ונקה"), () -> { p.cleaned = true; SoundFx.water(); });
        addAction(col, (p.fed ? "✓ " : "") + t("Feed Pet", "האכל"), () -> { p.fed = true; SoundFx.pet(); });
        addAction(col, (p.treated ? "✓ " : "") + t("Give Care Treatment", "תן טיפול"), () -> { p.treated = true; SoundFx.pet(); });
        addAction(col, t("Return Healthy (+$", "החזר בריא לבעלים (+$") + p.reward + ")", () -> {
            if (!(p.examined && p.cleaned && p.fed && p.treated)) {
                toast(t("Finish all 4 care steps!", "השלם את כל 4 השלבים!"));
                return;
            }
            state.petsHealed += 1;
            state.addMoney(p.reward, "Pet Clinic " + p.name);
            state.addXp(24);
            state.activePet = state.makeRandomPet();
            SoundFx.reward();
            toast(t("Healed & returned!", "החיה החלימה!"));
        });
        addAction(col, t("Adopt Companion (walks beside you in 3D!)", "אמץ חיה (הולכת איתך בתלת־ממד!)"), () -> {
            state.adoptedPetSpecies = p.species;
            state.adoptedPetColor = p.color;
            SoundFx.pet();
            toast(p.name + t(" is now following you!", " הולך/ת איתך עכשיו!"));
        });
        showPanel(t("Pet Clinic", "מרפאת חיות"), col);
    }

    private void openFarmDialog() {
        LinearLayout col = newCol();
        addText(col, t("Harvested: ", "נקצרו: ") + state.harvestedTotal + " · Carrot " + state.farmCarrot + " · Tomato " + state.farmTomato + " · Wheat " + state.farmWheat);
        for (int i = 0; i < state.farmPlots.size(); i++) {
            final int idx = i;
            final GameState.FarmPlot fp = state.farmPlots.get(i);
            if (!fp.unlocked) {
                addAction(col, t("Unlock Plot #", "פתח חלקה #") + (i + 1) + " ($95)", () -> {
                    if (state.wallet < 95) return;
                    state.addMoney(-95, "Farm Plot"); fp.unlocked = true; SoundFx.reward();
                });
            } else if (fp.cropId == null) {
                addAction(col, "#" + (i + 1) + " · " + t("Plant Carrot ($10)", "שתול גזר ($10)"), () -> {
                    if (state.wallet < 10) return;
                    state.addMoney(-10, "Seeds"); fp.cropId = "carrot"; fp.growth = 15f; fp.watered = false;
                });
            } else if (fp.growth < 100f) {
                addAction(col, "#" + (i + 1) + " " + fp.cropId + " (" + (int) fp.growth + "%) · " + t("Water", "השקה"), () -> {
                    fp.watered = true; fp.growth = Math.min(100f, fp.growth + 28f); SoundFx.water();
                });
            } else {
                addAction(col, "#" + (i + 1) + " " + fp.cropId + " · " + t("Harvest (+$38)", "קצור (+$38)"), () -> {
                    if (fp.cropId.equals("carrot")) state.farmCarrot += 1;
                    else if (fp.cropId.equals("tomato")) state.farmTomato += 1;
                    else state.farmWheat += 1;
                    fp.cropId = null; fp.growth = 0f; fp.watered = false;
                    state.harvestedTotal += 1; state.addMoney(38, "Harvest"); state.addXp(14); SoundFx.cash();
                });
            }
        }
        showPanel(t("Magic Garden & Farm", "החווה והגינה"), col);
    }

    private void openRestaurantDialog() {
        LinearLayout col = newCol();
        addText(col, t("Served: ", "הוגשו: ") + state.restServed + " · " + t("Dirty tables: ", "שולחנות לניקוי: ") + state.dirtyTables);
        addAction(col, t("Serve Salad (uses farm tomato, +$50)", "הגש סלט (מעגבניית החווה, +$50)"), () -> {
            int cost = state.farmTomato > 0 ? 5 : 15;
            if (state.farmTomato > 0) state.farmTomato -= 1;
            state.restServed += 1; state.dirtyTables += 1;
            state.addMoney(50 - cost, "Restaurant Salad"); state.addXp(18); SoundFx.cash();
        });
        addAction(col, t("Serve Carrot Soup (+$46)", "הגש מרק גזר (+$46)"), () -> {
            int cost = state.farmCarrot > 0 ? 5 : 14;
            if (state.farmCarrot > 0) state.farmCarrot -= 1;
            state.restServed += 1; state.dirtyTables += 1;
            state.addMoney(46 - cost, "Restaurant Soup"); state.addXp(18); SoundFx.cash();
        });
        addAction(col, t("Clean All Tables", "נקה את כל השולחנות"), () -> {
            state.dirtyTables = 0; toast(t("Tables clean!", "השולחנות נקיים!"));
        });
        showPanel(t("Restaurant Story", "המסעדה שלי"), col);
    }

    private void openHotelDialog() {
        LinearLayout col = newCol();
        addText(col, t("Guests hosted: ", "אורחים שהתארחו: ") + state.hotelGuests + " · Reputation " + state.hotelReputation + "%");
        for (int i = 0; i < 3; i++) {
            final int ri = i;
            if (state.roomOccupied[i]) {
                addAction(col, t("Suite 10", "סוויטה 10") + (i + 1) + " · " + t("Checkout (+$120)", "צ׳ק־אאוט (+$120)"), () -> {
                    state.roomOccupied[ri] = false; state.roomClean[ri] = false;
                    state.hotelGuests += 1; state.addMoney(120, "Hotel Suite"); state.addXp(24); SoundFx.cash();
                });
            } else if (!state.roomClean[i]) {
                addAction(col, t("Suite 10", "סוויטה 10") + (i + 1) + " · " + t("Clean Room", "נקה חדר"), () -> {
                    state.roomClean[ri] = true; toast(t("Room ready!", "החדר מוכן!"));
                });
            } else {
                addAction(col, t("Suite 10", "סוויטה 10") + (i + 1) + " · " + t("Check In Guest", "קבל אורח"), () -> {
                    state.roomOccupied[ri] = true; SoundFx.door();
                });
            }
        }
        showPanel(t("Dream Hotel", "מלון החלומות"), col);
    }

    private void openAirportDialog() {
        LinearLayout col = newCol();
        addText(col, t("Waiting: ", "נוסעים ממתינים: ") + state.passengersWaiting + " · " + t("Luggage: ", "מזוודות: ") + state.luggagePending + " · " + t("Flights: ", "טיסות: ") + state.flightsSent);
        addAction(col, t("Check In Passengers (+4)", "בצע צ׳ק־אין (+4 נוסעים)"), () -> {
            state.passengersWaiting += 4; state.luggagePending += 2;
        });
        addAction(col, t("Load Luggage (+$40)", "העמס מזוודות (+$40)"), () -> {
            if (state.luggagePending < 1) return;
            state.luggagePending = Math.max(0, state.luggagePending - 2);
            state.addMoney(40, "Luggage"); SoundFx.cash();
        });
        addAction(col, t("Dispatch 3D Flight (+$175)", "שגר טיסה בתלת־ממד (+$175)"), () -> {
            if (state.passengersWaiting < 4) { toast(t("Check in 4+ passengers", "בצע צ׳ק־אין קודם")); return; }
            state.passengersWaiting -= 4; state.flightsSent += 1;
            renderer.planeBoost = 1f;
            state.addMoney(175, "Airport Flight"); state.addXp(30); SoundFx.reward();
            toast(t("Flight departing on runway!", "המטוס ממריא במסלול!"));
        });
        showPanel(t("City Airport", "שדה תעופה"), col);
    }

    private void openVehiclesDialog() {
        LinearLayout col = newCol();
        addVehicleRow(col, "bicycle", t("City Bicycle", "אופניים"), 220, state.ownsBicycle);
        addVehicleRow(col, "scooter", t("Street Scooter", "קורקינט"), 480, state.ownsScooter);
        addVehicleRow(col, "car", t("Harbor Car", "מכונית עירונית"), 1450, state.ownsCar);
        if (!state.activeVehicle.equals("none")) {
            addAction(col, t("Park Vehicle (Walk)", "החנה רכב (הליכה)"), () -> state.activeVehicle = "none");
        }
        showPanel(t("Vehicles", "רכבים"), col);
    }

    private void addVehicleRow(LinearLayout col, String id, String label, int price, boolean owned) {
        if (owned) {
            addAction(col, t("Drive ", "נהג ב-") + label, () -> {
                state.activeVehicle = id;
                toast(t("Driving ", "נוהג ב-") + label);
            });
        } else {
            addAction(col, t("Buy ", "קנה ") + label + " ($" + price + ")", () -> {
                if (state.wallet < price) { toast(t("Need $", "חסר כסף $") + price); return; }
                state.addMoney(-price, "Vehicle " + label);
                if (id.equals("bicycle")) state.ownsBicycle = true;
                else if (id.equals("scooter")) state.ownsScooter = true;
                else if (id.equals("car")) state.ownsCar = true;
                state.activeVehicle = id;
                SoundFx.reward();
            });
        }
    }

    private void openMapDialog() {
        LinearLayout col = newCol();
        for (GameState.LocationDef loc : GameState.LOCATIONS) {
            addAction(col, state.hebrew ? loc.heName : loc.name, () -> {
                renderer.teleportTo(loc.doorX, loc.doorZ + 2f, false);
                state.markVisited(loc.id);
                toast((state.hebrew ? loc.heName : loc.name));
            });
        }
        showPanel(t("World Map (Fast Travel)", "מפת העיר (מעבר מהיר)"), col);
    }

    private void openEconomyDialog() {
        LinearLayout col = newCol();
        addText(col, t("Wallet: $", "ארנק: $") + state.wallet + "\n" + t("Bank Savings: $", "בנק: $") + state.bank + "\n" + t("Today Income: $", "הכנסות היום: $") + state.dailyIncome + "\n" + t("Today Expenses: $", "הוצאות היום: $") + state.dailyExpenses);
        addAction(col, t("Deposit $100 to Bank", "הפקד $100 לבנק"), () -> {
            if (state.wallet >= 100) { state.wallet -= 100; state.bank += 100; SoundFx.cash(); }
        });
        addAction(col, t("Withdraw $100 from Bank", "משוך $100 מהבנק"), () -> {
            if (state.bank >= 100) { state.bank -= 100; state.wallet += 100; SoundFx.cash(); }
        });
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(8, state.ledger.size()); i++) sb.append("• ").append(state.ledger.get(i)).append("\n");
        addText(col, sb.toString());
        showPanel(t("Wallet & Bank", "ארנק ובנק"), col);
    }

    private void openMissionsDialog() {
        LinearLayout col = newCol();
        String[] titles = {
            t("Visit 3 locations", "בקר ב-3 מקומות"),
            t("Serve 3 bakery orders", "הגש 3 הזמנות במאפייה"),
            t("Harvest 3 farm crops", "קצור 3 גידולים בחווה"),
            t("Heal 2 pets", "טפל ב-2 חיות"),
            t("Dispatch 1 flight", "שגר טיסה בשדה התעופה"),
            t("Host 2 hotel guests", "ארח 2 אורחים במלון")
        };
        int[] progs = {state.missionVisits, state.bakeryServed, state.harvestedTotal, state.petsHealed, state.flightsSent, state.hotelGuests};
        int[] targets = {3, 3, 3, 2, 1, 2};
        int[] rewards = {120, 160, 150, 170, 220, 200};
        for (int i = 0; i < titles.length; i++) {
            final int idx = i;
            boolean done = progs[i] >= targets[i];
            boolean claimed = state.missionClaimed[i];
            addAction(col, titles[i] + " (" + progs[i] + "/" + targets[i] + ") — " + (claimed ? "✓" : done ? t("Claim $", "קבל $") + rewards[i] : "$" + rewards[i]), () -> {
                if (done && !claimed) {
                    state.missionClaimed[idx] = true;
                    state.addMoney(rewards[idx], "Mission Reward");
                    state.addXp(50);
                    SoundFx.reward();
                    toast("+$" + rewards[idx] + "!");
                }
            });
        }
        showPanel(t("Missions", "משימות והישגים"), col);
    }

    private void openSettingsDialog() {
        LinearLayout col = newCol();
        addAction(col, state.muted ? t("Unmute Sound", "הפעל צליל") : t("Mute Sound", "השתק צליל"), () -> {
            state.muted = !state.muted;
            SoundFx.muted = state.muted;
        });
        addAction(col, state.hebrew ? "Switch to English" : "החלף לעברית", () -> {
            state.hebrew = !state.hebrew;
            state.saveAuto(this);
            recreate();
        });
        for (int s = 1; s <= 3; s++) {
            final int slot = s;
            addAction(col, t("Save Slot ", "שמור בתא ") + s + " (" + state.getSlotSummary(this, s) + ")", () -> {
                state.saveSlot(this, slot);
                toast(t("Saved!", "נשמר!"));
            });
            addAction(col, t("Load Slot ", "טען מתא ") + s, () -> {
                if (state.loadSlot(this, slot)) {
                    renderer.teleportTo(state.playerX, state.playerZ, false);
                    toast(t("Loaded!", "נטען!"));
                }
            });
        }
        showPanel(t("Settings & Offline Saves", "הגדרות ושמירה מקומית"), col);
    }

    /** Crisp native Canvas virtual joystick for touchscreen landscape play. */
    static class JoystickView extends View {
        interface OnMove { void move(float x, float y); }
        private final OnMove onMove;
        private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint knobPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private float kx = 0f, ky = 0f;

        JoystickView(Context ctx, OnMove onMove) {
            super(ctx);
            this.onMove = onMove;
            bgPaint.setColor(0x660F172A);
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeWidth(4f);
            ringPaint.setColor(0x88FFFFFF);
            knobPaint.setColor(0xDDFFFFFF);
        }

        @Override
        protected void onDraw(Canvas c) {
            float cx = getWidth() / 2f, cy = getHeight() / 2f;
            float r = Math.min(cx, cy) - 6f;
            c.drawCircle(cx, cy, r, bgPaint);
            c.drawCircle(cx, cy, r, ringPaint);
            c.drawCircle(cx + kx, cy + ky, r * 0.42f, knobPaint);
        }

        @Override
        public boolean onTouchEvent(MotionEvent e) {
            float cx = getWidth() / 2f, cy = getHeight() / 2f;
            float maxR = Math.min(cx, cy) * 0.68f;
            if (e.getAction() == MotionEvent.ACTION_UP || e.getAction() == MotionEvent.ACTION_CANCEL) {
                kx = 0f; ky = 0f;
                onMove.move(0f, 0f);
                invalidate();
                return true;
            }
            float dx = e.getX() - cx, dy = e.getY() - cy;
            float dist = (float) Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = dx / dist * maxR;
                dy = dy / dist * maxR;
            }
            kx = dx; ky = dy;
            onMove.move(dx / maxR, dy / maxR);
            invalidate();
            return true;
        }
    }
}
