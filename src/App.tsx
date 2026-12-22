import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Home,
  MapPin,
  PawPrint,
  Settings,
  ShoppingBag,
  Sprout,
  Target,
  User,
  Wallet,
} from 'lucide-react';
import { CROP_CATALOG, LOCATIONS, MISSIONS } from './game/catalog';
import { gameAudio } from './game/audio';
import { createDefaultState, formatClock, loadAutosave, markVisited, saveAutosave } from './game/state';
import { ActiveModal, GameState, LocationId, WorldLocation } from './game/types';
import { WorldEngine } from './game/worldEngine';
import { VirtualJoystick } from './components/VirtualJoystick';
import { BusinessModals } from './components/BusinessModals';
import { LifeModals } from './components/LifeModals';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WorldEngine | null>(null);
  const stateRef = useRef<GameState>(null!);

  const [state, setState] = useState<GameState>(() => {
    const saved = loadAutosave();
    return saved || createDefaultState();
  });
  stateRef.current = state;

  const [modal, setModal] = useState<ActiveModal>(null);
  const [nearby, setNearby] = useState<WorldLocation | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [hudHidden, setHudHidden] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const updateState = useCallback((updater: (prev: GameState) => GameState) => {
    setState((prev) => {
      const next = updater(prev);
      saveAutosave(next);
      return next;
    });
  }, []);

  // Mount Three.js WorldEngine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new WorldEngine(mountRef.current, stateRef.current, {
      onNearbyLocation: (loc) => setNearby(loc),
      onPlayerMove: (x, z, yaw) => {
        stateRef.current = { ...stateRef.current, playerX: x, playerZ: z, playerYaw: yaw };
      },
      onContextLost: () => setWebglLost(true),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keep engine synced with React state
  useEffect(() => {
    engineRef.current?.syncState(state);
    engineRef.current?.setTitleOrbit(!state.started);
    gameAudio.setVolumes(state.settings.masterVolume, state.settings.musicVolume, state.settings.muted);
  }, [state]);

  // Register offline service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  // Keyboard shortcuts (E interact, H hide UI, Escape close modal)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setModal(null);
      if (e.code === 'KeyH' && stateRef.current.started) setHudHidden((v) => !v);
      if (e.code === 'KeyE' && stateRef.current.started && !modal && nearby) {
        handleOpenLocation(nearby.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Simulation heartbeat (clock progression, crop growth, bakery oven timer, auto-save)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!stateRef.current.started) return;
      setState((prev) => {
        let timeMinutes = prev.timeMinutes;
        let day = prev.day;
        let dailyIncome = prev.economy.dailyIncome;
        let dailyExpenses = prev.economy.dailyExpenses;
        if (!prev.settings.timePaused) {
          timeMinutes += 1.5;
          if (timeMinutes >= 1440) {
            timeMinutes -= 1440;
            day += 1;
            dailyIncome = 0;
            dailyExpenses = 0;
          }
        }

        // Advance farm crop growth
        let farmChanged = false;
        const nextPlots = prev.farm.plots.map((p) => {
          if (!p.cropId || p.stage >= 4 || !p.watered) return p;
          const crop = CROP_CATALOG.find((c) => c.id === p.cropId);
          if (!crop) return p;
          farmChanged = true;
          const growth = Math.min(100, p.growth + crop.growSpeed * 0.45);
          const stage = growth >= 100 ? 4 : growth >= 65 ? 3 : growth >= 30 ? 2 : 1;
          return { ...p, growth, stage };
        });

        // Advance bakery oven timer
        let nextBakery = prev.bakery;
        if (prev.bakery.activeBake) {
          const ab = prev.bakery.activeBake;
          const progress = ab.progress + (100 / ab.duration) * 0.5;
          if (progress >= 100) {
            nextBakery = {
              ...prev.bakery,
              activeBake: null,
              bakedStock: {
                ...prev.bakery.bakedStock,
                [ab.recipeId]: (prev.bakery.bakedStock[ab.recipeId] || 0) + 1,
              },
            };
          } else {
            nextBakery = { ...prev.bakery, activeBake: { ...ab, progress } };
          }
        }

        const next: GameState = {
          ...prev,
          day,
          timeMinutes,
          economy: { ...prev.economy, dailyIncome, dailyExpenses },
          farm: farmChanged ? { ...prev.farm, plots: nextPlots } : prev.farm,
          bakery: nextBakery,
        };
        return next;
      });
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Periodic autosave
  useEffect(() => {
    const id = window.setInterval(() => {
      if (stateRef.current.started) saveAutosave(stateRef.current);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  const handleOpenLocation = useCallback(
    (locId: LocationId) => {
      gameAudio.door();
      updateState((prev) => markVisited(prev, locId));
      if (locId === 'shopping_street') setModal('vehicles');
      else setModal(locId as ActiveModal);
    },
    [updateState]
  );

  const handleTeleport = useCallback(
    (locId: LocationId) => {
      const loc = LOCATIONS.find((l) => l.id === locId);
      if (!loc) return;
      gameAudio.click();
      engineRef.current?.teleportTo(loc.doorX, loc.doorZ + 2.2, false);
      updateState((prev) => {
        const s = markVisited(prev, locId);
        return { ...s, insideHome: false, playerX: loc.doorX, playerZ: loc.doorZ + 2.2 };
      });
      showToast(`Arrived at ${loc.name}`);
    },
    [updateState, showToast]
  );

  const handleToggleHome = useCallback(
    (inside: boolean) => {
      gameAudio.door();
      const home = LOCATIONS.find((l) => l.id === 'home')!;
      engineRef.current?.teleportTo(home.doorX, home.doorZ + 2.5, inside);
      updateState((prev) => ({
        ...prev,
        insideHome: inside,
        activeVehicle: inside ? 'none' : prev.activeVehicle,
      }));
    },
    [updateState]
  );

  const activeMission = MISSIONS.find((m) => {
    const mp = state.missions.find((x) => x.id === m.id);
    return mp && !mp.claimed;
  });
  const activeMissionProg = activeMission ? state.missions.find((x) => x.id === activeMission.id)?.progress || 0 : 0;

  const isHe = state.settings.language === 'he';
  const hasSavedGame = state.economy.totalEarned > 0 || state.day > 1 || state.started || !!loadAutosave();

  const startGame = (isNew: boolean) => {
    gameAudio.unlock();
    gameAudio.reward();
    if (isNew) {
      const fresh = createDefaultState();
      fresh.started = true;
      setState(fresh);
      saveAutosave(fresh);
      engineRef.current?.teleportTo(fresh.playerX, fresh.playerZ, false);
    } else {
      updateState((p) => ({ ...p, started: true }));
    }
    engineRef.current?.setTitleOrbit(false);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1e3a5f]" dir={isHe ? 'rtl' : 'ltr'}>
      {/* Isolated Full-Viewport WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 p-6 text-center text-white">
          <div className="max-w-sm rounded-xl border border-white/15 bg-slate-800 p-6">
            <h2 className="mb-2 text-lg font-bold">Graphics Context Paused</h2>
            <p className="mb-4 text-xs text-slate-300">Tap below to reload the 3D world.</p>
            <button onClick={() => window.location.reload()} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold">
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* MAIN MENU OVERLAY (Live sunlit 3D city orbits behind) */}
      {!state.started && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/30 bg-slate-950/70 p-6 text-center text-white shadow-2xl">
            <p className="mb-1 text-xs font-semibold tracking-widest text-amber-300">3D OPEN WORLD LIFE SIMULATOR</p>
            <h1 className="font-display mb-2 text-4xl font-extrabold tracking-tight text-white">LIFE WORLD</h1>
            <p className="mb-6 text-sm text-slate-200">
              {isHe
                ? 'עיר תלת־ממדית מחוברת, בתים, עסקים, חיות מחמד, חווה ורכבים — הכל אופליין ללא אינטרנט.'
                : 'One connected offline 3D city with your home, businesses, pets, farm, airport & vehicles.'}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => startGame(false)}
                className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 shadow hover:bg-amber-400"
              >
                {hasSavedGame ? (isHe ? 'המשך משחק' : 'Continue Game') : isHe ? 'שחק עכשיו' : 'Play Now'}
              </button>
              <button
                onClick={() => startGame(true)}
                className="w-full rounded-xl border border-white/25 bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                {isHe ? 'משחק חדש' : 'New Game'}
              </button>
              <div className="mt-2 flex justify-center gap-4 text-xs text-slate-200">
                <button onClick={() => setModal('character')} className="hover:underline">
                  {isHe ? 'עיצוב דמות' : 'Customize'}
                </button>
                <span aria-hidden="true">·</span>
                <button onClick={() => setModal('settings')} className="hover:underline">
                  {isHe ? 'הגדרות ושמירה' : 'Settings & Saves'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  onClick={() => updateState((p) => ({ ...p, settings: { ...p.settings, language: isHe ? 'en' : 'he' } }))}
                  className="hover:underline"
                >
                  {isHe ? 'English' : 'עברית'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME HUD */}
      {state.started && !hudHidden && (
        <>
          {/* Top-Left Compact Status Strip */}
          <div className="pointer-events-none fixed left-3 top-3 z-20 flex flex-col gap-1.5">
            <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/20 bg-slate-950/75 px-3.5 py-2 text-xs text-white shadow-lg tabular-nums">
              <span className="font-bold text-amber-300">${state.economy.wallet.toLocaleString()}</span>
              <span className="text-white/40">|</span>
              <span>Lv.{state.level}</span>
              <span className="text-white/40">|</span>
              <span>Day {state.day} · {formatClock(state.timeMinutes)}</span>
            </div>
            {activeMission && (
              <button
                onClick={() => setModal('missions')}
                className="pointer-events-auto flex items-center gap-2 self-start rounded-lg border border-white/15 bg-slate-950/65 px-3 py-1.5 text-[11px] text-slate-100 hover:bg-slate-900/80"
              >
                <Target className="h-3.5 w-3.5 text-amber-300" />
                <span>{activeMission.title}: {activeMissionProg}/{activeMission.target}</span>
              </button>
            )}
          </div>

          {/* Top-Right Compact Utility Buttons */}
          <div className="fixed right-3 top-3 z-20 flex items-center gap-1.5">
            <button onClick={() => setModal('map')} title="World Map" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white hover:bg-slate-900">
              <MapPin className="h-4 w-4" />
            </button>
            <button onClick={() => setModal('character')} title="Customize" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white hover:bg-slate-900">
              <User className="h-4 w-4" />
            </button>
            <button onClick={() => setModal('inventory')} title="Wallet & Bank" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white hover:bg-slate-900">
              <Wallet className="h-4 w-4" />
            </button>
            <button onClick={() => setModal('missions')} title="Missions" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white hover:bg-slate-900">
              <Target className="h-4 w-4" />
            </button>
            <button onClick={() => setModal('settings')} title="Settings & Saves" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white hover:bg-slate-900">
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom-Left Touch Movement Joystick */}
          <div className="fixed bottom-4 left-4 z-20">
            <VirtualJoystick onMove={(x, y) => engineRef.current?.setJoystick(x, y)} />
          </div>

          {/* Bottom-Right Interact & Movement Action Buttons */}
          <div className="fixed bottom-4 right-4 z-20 flex flex-col items-end gap-2">
            {nearby && (
              <button
                onClick={() => handleOpenLocation(nearby.id)}
                className="flex items-center gap-2 rounded-xl border border-white/30 bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400"
              >
                <Briefcase className="h-4 w-4" />
                {nearby.interactLabel}
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                onPointerDown={() => engineRef.current?.setRunPressed(true)}
                onPointerUp={() => engineRef.current?.setRunPressed(false)}
                onPointerLeave={() => engineRef.current?.setRunPressed(false)}
                className="flex h-11 items-center rounded-xl border border-white/20 bg-slate-950/75 px-3.5 text-xs font-bold text-white"
              >
                Run
              </button>
              <button
                onClick={() => engineRef.current?.recenterCamera()}
                title="Recenter Camera"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white"
              >
                <Compass className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Collapsible Bottom-Center Quick City Dock */}
          <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
            <button
              onClick={() => setDockOpen((v) => !v)}
              className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-white/20 bg-slate-950/75 px-3 py-0.5 text-[10px] font-semibold text-slate-200"
            >
              {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              {dockOpen ? 'Hide Dock' : 'City Dock'}
            </button>
            {dockOpen && (
              <div className="pointer-events-auto hidden sm:flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/80 p-1.5 text-white shadow-xl">
                {[
                  { id: 'home' as const, label: 'Home', icon: Home },
                  { id: 'farm' as const, label: 'Farm', icon: Sprout },
                  { id: 'bakery' as const, label: 'Bakery', icon: ShoppingBag },
                  { id: 'supermarket' as const, label: 'Market', icon: Briefcase },
                  { id: 'pet_clinic' as const, label: 'Pets', icon: PawPrint },
                  { id: 'vehicles' as const, label: 'Drive', icon: Car },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => setModal(btn.id)}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:bg-white/15 whitespace-nowrap"
                  >
                    <btn.icon className="h-3.5 w-3.5" />
                    {btn.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Restore HUD button when hidden */}
      {state.started && hudHidden && (
        <button
          onClick={() => setHudHidden(false)}
          className="fixed bottom-4 right-4 z-20 rounded-lg border border-white/25 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white"
        >
          Show HUD (H)
        </button>
      )}

      {/* Toast feedback */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-lg border border-white/20 bg-slate-950/90 px-4 py-2 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Modals */}
      <BusinessModals
        modal={modal}
        state={state}
        onUpdate={updateState}
        onClose={() => setModal(null)}
        onToast={showToast}
        onFlight={() => engineRef.current?.triggerFlightTakeoff()}
      />
      <LifeModals
        modal={modal}
        state={state}
        onUpdate={updateState}
        onClose={() => setModal(null)}
        onToast={showToast}
        onTeleport={handleTeleport}
        onToggleHome={handleToggleHome}
        onResetGame={() => {
          const fresh = createDefaultState();
          fresh.started = true;
          setState(fresh);
          saveAutosave(fresh);
          engineRef.current?.teleportTo(fresh.playerX, fresh.playerZ, false);
          setModal(null);
          showToast('Started a new game!');
        }}
      />
    </div>
  );
}
