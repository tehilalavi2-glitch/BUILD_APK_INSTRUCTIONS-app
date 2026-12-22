import React from 'react';
import {
  BAKERY_RECIPES,
  CROP_CATALOG,
  FASHION_CATALOG,
  PET_SPECIES_INFO,
  RESTAURANT_RECIPES,
  SUPERMARKET_PRODUCTS,
} from '../game/catalog';
import { ActiveModal, GameState } from '../game/types';
import { applyMoney, addXp, bumpMission, makePetPatient, makeRandomCustomer } from '../game/state';
import { gameAudio } from '../game/audio';
import { X } from 'lucide-react';

interface Props {
  modal: ActiveModal;
  state: GameState;
  onUpdate: (updater: (prev: GameState) => GameState) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
  onFlight: () => void;
}

export const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  accent?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, accent = '#2f7f9e', onClose, children }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-3 sm:p-5">
    <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#f8fafc] text-slate-900 shadow-2xl">
      <div
        className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 text-white"
        style={{ backgroundColor: accent }}
      >
        <div className="min-w-0">
          <h2 className="font-display truncate text-lg font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="truncate text-xs text-white/85">{subtitle}</p>}
        </div>
        <button
          onClick={() => {
            gameAudio.click();
            onClose();
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
          aria-label="Close panel"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="lw-scroll flex-1 p-4 sm:p-5">{children}</div>
    </div>
  </div>
);

export const BusinessModals: React.FC<Props> = ({ modal, state, onUpdate, onClose, onToast, onFlight }) => {
  if (modal === 'bakery') {
    const b = state.bakery;
    const canBake = (recipeId: string) => {
      const r = BAKERY_RECIPES.find((x) => x.id === recipeId);
      if (!r || b.activeBake) return false;
      for (const [k, qty] of Object.entries(r.ingredients)) {
        const have =
          k === 'flour' || k === 'sugar' || k === 'butter' || k === 'eggs' || k === 'milk' || k === 'chocolate'
            ? b[k]
            : state.inventory[k] || 0;
        if (have < (qty || 0)) return false;
      }
      return true;
    };

    const startBake = (recipeId: string) => {
      const r = BAKERY_RECIPES.find((x) => x.id === recipeId);
      if (!r || !canBake(recipeId)) return;
      gameAudio.bake();
      onUpdate((prev) => {
        const nb = { ...prev.bakery };
        const ninv = { ...prev.inventory };
        for (const [k, qty] of Object.entries(r.ingredients)) {
          if (k === 'flour' || k === 'sugar' || k === 'butter' || k === 'eggs' || k === 'milk' || k === 'chocolate') {
            nb[k] = Math.max(0, nb[k] - (qty || 0));
          } else {
            ninv[k] = Math.max(0, (ninv[k] || 0) - (qty || 0));
          }
        }
        nb.activeBake = { recipeId, progress: 0, duration: r.duration };
        return { ...prev, bakery: nb, inventory: ninv };
      });
      onToast(`Baking ${r.name}...`);
    };

    const restock = () => {
      const cost = 45;
      if (state.economy.wallet < cost) return onToast('Not enough money ($45 needed).');
      gameAudio.cash();
      onUpdate((prev) => {
        const s = applyMoney(prev, -cost, 'Bakery Ingredients Restock', 'Bakery');
        return {
          ...s,
          bakery: {
            ...s.bakery,
            flour: s.bakery.flour + 6,
            sugar: s.bakery.sugar + 6,
            butter: s.bakery.butter + 4,
            eggs: s.bakery.eggs + 6,
            milk: s.bakery.milk + 4,
            chocolate: s.bakery.chocolate + 3,
          },
        };
      });
      onToast('Ingredients restocked.');
    };

    const serveOrder = (orderId: string) => {
      const o = b.orders.find((x) => x.id === orderId);
      if (!o || (b.bakedStock[o.recipeId] || 0) < o.qty) return onToast('Bake this item first.');
      gameAudio.cash();
      onUpdate((prev) => {
        const nextStock = {
          ...prev.bakery.bakedStock,
          [o.recipeId]: (prev.bakery.bakedStock[o.recipeId] || 0) - o.qty,
        };
        const remaining = prev.bakery.orders.filter((x) => x.id !== orderId);
        const replacement = BAKERY_RECIPES[Math.floor(Math.random() * 4)];
        const newOrder = {
          id: `bo_${Date.now()}`,
          customer: makeRandomCustomer(),
          recipeId: replacement.id,
          qty: 1,
          reward: Math.round(replacement.sellPrice * (1.15 + prev.bakery.level * 0.1)),
          status: 'waiting' as const,
        };
        let s = {
          ...prev,
          bakery: {
            ...prev.bakery,
            bakedStock: nextStock,
            servedTotal: prev.bakery.servedTotal + 1,
            orders: [...remaining, newOrder],
          },
        };
        s = applyMoney(s, o.reward, `Bakery Order (${o.customer})`, 'Bakery');
        s = addXp(s, 18);
        s = bumpMission(s, 'bake_3', 1);
        return s;
      });
      onToast(`Served ${o.customer} (+$${o.reward})`);
    };

    const upgrade = () => {
      const cost = 260 * b.level;
      if (state.economy.wallet < cost) return onToast(`Need $${cost} to expand bakery.`);
      gameAudio.reward();
      onUpdate((prev) => {
        let s = applyMoney(prev, -cost, 'Bakery Equipment Upgrade', 'Bakery');
        return { ...s, bakery: { ...s.bakery, level: s.bakery.level + 1 } };
      });
      onToast('Bakery upgraded.');
    };

    return (
      <ModalShell
        title="Sweet Bakery"
        subtitle={`Level ${b.level} · Served ${b.servedTotal} · Wallet $${state.economy.wallet}`}
        accent="#c95f6b"
        onClose={onClose}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 text-xs text-slate-600 tabular-nums">
          <span>Flour {b.flour} · Sugar {b.sugar} · Butter {b.butter} · Eggs {b.eggs} · Milk {b.milk} · Choco {b.chocolate}</span>
          <div className="flex gap-2">
            <button onClick={restock} className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 whitespace-nowrap">
              Restock ($45)
            </button>
            <button onClick={upgrade} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap">
              Upgrade (${260 * b.level})
            </button>
          </div>
        </div>

        {b.activeBake && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="mb-1 flex justify-between text-xs font-semibold text-amber-900">
              <span>Oven: {BAKERY_RECIPES.find((r) => r.id === b.activeBake?.recipeId)?.name}</span>
              <span className="tabular-nums">{Math.min(100, Math.round(b.activeBake.progress))}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded bg-amber-200">
              <div className="h-full bg-amber-600 transition-all" style={{ width: `${Math.min(100, b.activeBake.progress)}%` }} />
            </div>
          </div>
        )}

        <h3 className="mb-2 text-sm font-bold text-slate-800">Customer Orders</h3>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {b.orders.map((o) => {
            const r = BAKERY_RECIPES.find((x) => x.id === o.recipeId);
            const stock = b.bakedStock[o.recipeId] || 0;
            return (
              <div key={o.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-sm font-semibold">{o.customer} wants {r?.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">Reward ${o.reward} · In display: {stock}</div>
                </div>
                <button
                  disabled={stock < o.qty}
                  onClick={() => serveOrder(o.id)}
                  className="rounded-lg bg-[#c95f6b] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
                >
                  Serve
                </button>
              </div>
            );
          })}
        </div>

        <h3 className="mb-2 text-sm font-bold text-slate-800">Baking Stations</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {BAKERY_RECIPES.map((r) => {
            const ok = canBake(r.id);
            return (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-sm font-semibold">{r.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {Object.entries(r.ingredients).map(([k, v]) => `${k} ${v}`).join(' · ')}
                  </div>
                </div>
                <button
                  disabled={!ok}
                  onClick={() => startBake(r.id)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
                >
                  Bake ({b.bakedStock[r.id] || 0})
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'supermarket') {
    const m = state.supermarket;
    const orderDelivery = () => {
      const cost = 55;
      if (state.economy.wallet < cost) return onToast('Need $55 for delivery.');
      gameAudio.cash();
      onUpdate((prev) => {
        const s = applyMoney(prev, -cost, 'Supermarket Delivery', 'Supermarket');
        return {
          ...s,
          supermarket: {
            ...s.supermarket,
            pendingDelivery: s.supermarket.pendingDelivery + 1,
          },
        };
      });
      onToast('Delivery crate arrived.');
    };

    const unpackCrate = () => {
      if (m.pendingDelivery <= 0) return;
      gameAudio.click();
      onUpdate((prev) => ({
        ...prev,
        supermarket: {
          ...prev.supermarket,
          pendingDelivery: prev.supermarket.pendingDelivery - 1,
          shelves: prev.supermarket.shelves.map((sh) => ({ ...sh, stock: sh.stock + 4 })),
        },
      }));
      onToast('All shelves restocked (+4 each).');
    };

    const checkoutCustomer = (cid: string) => {
      const c = m.queue.find((x) => x.id === cid);
      if (!c) return;
      const sh = m.shelves.find((s) => s.productId === c.productId);
      if (!sh || sh.stock < c.qty) return onToast('Restock shelves first.');
      const total = sh.price * c.qty;
      gameAudio.cash();
      onUpdate((prev) => {
        const nextShelves = prev.supermarket.shelves.map((item) =>
          item.productId === c.productId ? { ...item, stock: item.stock - c.qty } : item
        );
        const rp = SUPERMARKET_PRODUCTS[Math.floor(Math.random() * SUPERMARKET_PRODUCTS.length)];
        const newCust = {
          id: `mc_${Date.now()}`,
          name: makeRandomCustomer(),
          productId: rp.id,
          qty: 1 + Math.floor(Math.random() * 2),
          scanned: false,
        };
        let s = {
          ...prev,
          supermarket: {
            ...prev.supermarket,
            shelves: nextShelves,
            soldTotal: prev.supermarket.soldTotal + c.qty,
            queue: [...prev.supermarket.queue.filter((x) => x.id !== cid), newCust],
          },
        };
        s = applyMoney(s, total, `Market Checkout (${c.name})`, 'Supermarket');
        s = addXp(s, 14);
        s = bumpMission(s, 'sell_5', 1);
        return s;
      });
      onToast(`Checked out ${c.name} (+$${total})`);
    };

    const adjustPrice = (pid: string, delta: number) => {
      gameAudio.click();
      onUpdate((prev) => ({
        ...prev,
        supermarket: {
          ...prev.supermarket,
          shelves: prev.supermarket.shelves.map((sh) =>
            sh.productId === pid ? { ...sh, price: Math.max(4, Math.min(45, sh.price + delta)) } : sh
          ),
        },
      }));
    };

    return (
      <ModalShell
        title="My Supermarket"
        subtitle={`Sold ${m.soldTotal} items · Crates waiting: ${m.pendingDelivery} · Wallet $${state.economy.wallet}`}
        accent="#2f7f9e"
        onClose={onClose}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <button onClick={orderDelivery} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
            Order Delivery ($55)
          </button>
          <button
            disabled={m.pendingDelivery <= 0}
            onClick={unpackCrate}
            className="rounded-lg bg-[#2f7f9e] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            Unpack Crate to Shelves ({m.pendingDelivery})
          </button>
        </div>

        <h3 className="mb-2 text-sm font-bold text-slate-800">Checkout Queue</h3>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {m.queue.map((c) => {
            const p = SUPERMARKET_PRODUCTS.find((x) => x.id === c.productId);
            const sh = m.shelves.find((x) => x.productId === c.productId);
            return (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-sm font-semibold">{c.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {c.qty}× {p?.name} · Total ${(sh?.price || 0) * c.qty}
                  </div>
                </div>
                <button
                  onClick={() => checkoutCustomer(c.id)}
                  className="rounded-lg bg-[#2f7f9e] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                >
                  Scan & Pay
                </button>
              </div>
            );
          })}
        </div>

        <h3 className="mb-2 text-sm font-bold text-slate-800">Aisle Shelves & Pricing</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {m.shelves.map((sh) => {
            const p = SUPERMARKET_PRODUCTS.find((x) => x.id === sh.productId)!;
            return (
              <div key={sh.productId} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-sm font-semibold">{p.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">{p.category} · Stock {sh.stock}</div>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <button onClick={() => adjustPrice(sh.productId, -1)} className="h-7 w-7 rounded bg-slate-100 text-sm font-bold hover:bg-slate-200">-</button>
                  <span className="w-10 text-center text-sm font-semibold">${sh.price}</span>
                  <button onClick={() => adjustPrice(sh.productId, 1)} className="h-7 w-7 rounded bg-slate-100 text-sm font-bold hover:bg-slate-200">+</button>
                </div>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'fashion') {
    const f = state.fashion;
    const buyStock = (id: string) => {
      const item = FASHION_CATALOG.find((x) => x.id === id)!;
      if (state.economy.wallet < item.wholesale) return onToast('Not enough money.');
      gameAudio.cash();
      onUpdate((prev) => {
        const s = applyMoney(prev, -item.wholesale, `Fashion Stock: ${item.name}`, 'Fashion');
        return {
          ...s,
          fashion: {
            ...s.fashion,
            stock: { ...s.fashion.stock, [id]: (s.fashion.stock[id] || 0) + 2 },
          },
        };
      });
      onToast(`Bought 2× ${item.name}`);
    };

    const sellItem = (id: string) => {
      if ((f.stock[id] || 0) <= 0) return onToast('Order stock first.');
      const price = f.prices[id] || 50;
      const item = FASHION_CATALOG.find((x) => x.id === id)!;
      gameAudio.cash();
      onUpdate((prev) => {
        let s = {
          ...prev,
          fashion: {
            ...prev.fashion,
            stock: { ...prev.fashion.stock, [id]: prev.fashion.stock[id] - 1 },
            soldTotal: prev.fashion.soldTotal + 1,
          },
        };
        s = applyMoney(s, price, `Sold ${item.name}`, 'Fashion');
        s = addXp(s, 15);
        return s;
      });
      onToast(`Sold ${item.name} (+$${price})`);
    };

    const tryOnPlayer = (id: string) => {
      const item = FASHION_CATALOG.find((x) => x.id === id)!;
      gameAudio.click();
      onUpdate((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, outfitStyle: item.style, topColor: item.color },
      }));
      onToast(`Trying on ${item.name} in the 3D world.`);
    };

    return (
      <ModalShell
        title="Fashion Empire"
        subtitle={`Sold ${f.soldTotal} pieces · Fitting Room live updates your 3D character`}
        accent="#a84d6d"
        onClose={onClose}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {FASHION_CATALOG.map((item) => (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-md border border-slate-200" style={{ backgroundColor: item.color }} />
                  <div>
                    <div className="text-sm font-semibold">{item.name}</div>
                    <div className="text-xs text-slate-500 tabular-nums">Stock {f.stock[item.id] || 0} · Retail ${f.prices[item.id]}</div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => tryOnPlayer(item.id)} className="rounded bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200">
                  Try On
                </button>
                <button onClick={() => buyStock(item.id)} className="rounded bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white">
                  Restock +2 (${item.wholesale})
                </button>
                <button
                  disabled={(f.stock[item.id] || 0) <= 0}
                  onClick={() => sellItem(item.id)}
                  className="rounded bg-[#a84d6d] px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Sell (+${f.prices[item.id]})
                </button>
              </div>
            </div>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'pet_clinic') {
    const pc = state.petClinic;
    const act = (pid: string, field: 'examined' | 'cleaned' | 'fed' | 'treated') => {
      gameAudio.pet();
      onUpdate((prev) => ({
        ...prev,
        petClinic: {
          ...prev.petClinic,
          patients: prev.petClinic.patients.map((p) => (p.id === pid ? { ...p, [field]: true } : p)),
        },
      }));
    };

    const returnHealthy = (pid: string) => {
      const p = pc.patients.find((x) => x.id === pid);
      if (!p || !(p.examined && p.cleaned && p.fed && p.treated)) return onToast('Complete all 4 care steps first.');
      gameAudio.reward();
      onUpdate((prev) => {
        const rest = prev.petClinic.patients.filter((x) => x.id !== pid);
        let s = {
          ...prev,
          petClinic: {
            ...prev.petClinic,
            healedTotal: prev.petClinic.healedTotal + 1,
            patients: [...rest, makePetPatient()],
          },
        };
        s = applyMoney(s, p.reward, `Pet Clinic Care (${p.name})`, 'Pet Clinic');
        s = addXp(s, 22);
        s = bumpMission(s, 'heal_2', 1);
        return s;
      });
      onToast(`${p.name} returned healthy (+$${p.reward})`);
    };

    const adopt = (p: typeof pc.patients[number]) => {
      gameAudio.pet();
      onUpdate((prev) => ({
        ...prev,
        petClinic: {
          ...prev.petClinic,
          adoptedPet: { name: p.name, species: p.species, color: p.color },
        },
      }));
      onToast(`${p.name} is now walking beside you in the 3D city!`);
    };

    return (
      <ModalShell
        title="Pet Clinic"
        subtitle={`Healed ${pc.healedTotal} · Active companion: ${pc.adoptedPet ? `${pc.adoptedPet.name} (${pc.adoptedPet.species})` : 'None'}`}
        accent="#2c8a7b"
        onClose={onClose}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {pc.patients.map((p) => {
            const ready = p.examined && p.cleaned && p.fed && p.treated;
            return (
              <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full border border-slate-300" style={{ backgroundColor: p.color }} />
                    <div>
                      <div className="text-sm font-bold">{p.name}</div>
                      <div className="text-xs text-slate-500">{PET_SPECIES_INFO[p.species].label} · Reward ${p.reward}</div>
                    </div>
                  </div>
                  <button onClick={() => adopt(p)} className="text-xs font-semibold text-[#2c8a7b] hover:underline">
                    Adopt Companion
                  </button>
                </div>
                <div className="mb-3 grid grid-cols-2 gap-1.5">
                  {(['examined', 'cleaned', 'fed', 'treated'] as const).map((field) => (
                    <button
                      key={field}
                      disabled={p[field]}
                      onClick={() => act(p.id, field)}
                      className={`rounded px-2.5 py-1.5 text-xs font-semibold capitalize ${
                        p[field] ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      {p[field] ? `${field} ✓` : field}
                    </button>
                  ))}
                </div>
                <button
                  disabled={!ready}
                  onClick={() => returnHealthy(p.id)}
                  className="w-full rounded-lg bg-[#2c8a7b] py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Return Healthy (+${p.reward})
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'farm') {
    const farm = state.farm;
    const plant = (plotId: number, cropId: string) => {
      const crop = CROP_CATALOG.find((c) => c.id === cropId)!;
      if (state.economy.wallet < crop.seedCost) return onToast('Not enough money for seeds.');
      gameAudio.click();
      onUpdate((prev) => {
        const s = applyMoney(prev, -crop.seedCost, `Seeds: ${crop.name}`, 'Farm');
        return {
          ...s,
          farm: {
            ...s.farm,
            plots: s.farm.plots.map((p) =>
              p.id === plotId ? { ...p, cropId, stage: 1, growth: 8, watered: false } : p
            ),
          },
        };
      });
    };

    const water = (plotId: number) => {
      gameAudio.water();
      onUpdate((prev) => ({
        ...prev,
        farm: {
          ...prev.farm,
          plots: prev.farm.plots.map((p) => (p.id === plotId ? { ...p, watered: true, growth: Math.min(100, p.growth + 18) } : p)),
        },
      }));
    };

    const harvest = (plotId: number) => {
      const p = farm.plots.find((x) => x.id === plotId);
      if (!p || !p.cropId || p.stage < 4) return;
      const crop = CROP_CATALOG.find((c) => c.id === p.cropId)!;
      gameAudio.cash();
      onUpdate((prev) => {
        let s = {
          ...prev,
          inventory: { ...prev.inventory, [crop.id]: (prev.inventory[crop.id] || 0) + 1 },
          farm: {
            ...prev.farm,
            harvestedTotal: prev.farm.harvestedTotal + 1,
            plots: prev.farm.plots.map((x) =>
              x.id === plotId ? { ...x, cropId: null, stage: 0, growth: 0, watered: false } : x
            ),
          },
        };
        s = applyMoney(s, crop.sellPrice, `Harvested ${crop.name}`, 'Farm');
        s = addXp(s, 14);
        s = bumpMission(s, 'harvest_4', 1);
        return s;
      });
      onToast(`Harvested ${crop.name} (+$${crop.sellPrice} & added to inventory)`);
    };

    const unlockPlot = (plotId: number) => {
      const cost = 95;
      if (state.economy.wallet < cost) return onToast('Need $95 to unlock plot.');
      gameAudio.reward();
      onUpdate((prev) => {
        const s = applyMoney(prev, -cost, 'Unlocked Farm Plot', 'Farm');
        return { ...s, farm: { ...s.farm, plots: s.farm.plots.map((p) => (p.id === plotId ? { ...p, unlocked: true } : p)) } };
      });
    };

    return (
      <ModalShell
        title="Magic Garden & Farm"
        subtitle={`Harvested ${farm.harvestedTotal} · Live crops grow right in the 3D farm behind you`}
        accent="#4f9c4e"
        onClose={onClose}
      >
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {farm.plots.map((p) => {
            const crop = p.cropId ? CROP_CATALOG.find((c) => c.id === p.cropId) : null;
            if (!p.unlocked) {
              return (
                <div key={p.id} className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-100 p-4 text-center">
                  <div className="mb-2 text-xs font-semibold text-slate-600">Locked Plot #{p.id + 1}</div>
                  <button onClick={() => unlockPlot(p.id)} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                    Unlock ($95)
                  </button>
                </div>
              );
            }
            return (
              <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Plot #{p.id + 1}</span>
                  <span className="text-xs text-slate-500 tabular-nums">{crop ? `${Math.round(p.growth)}%` : 'Empty'}</span>
                </div>
                {!crop ? (
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {CROP_CATALOG.slice(0, 4).map((c) => (
                      <button
                        key={c.id}
                        onClick={() => plant(p.id, c.id)}
                        className="rounded bg-slate-100 px-1.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-emerald-50"
                      >
                        {c.name.split(' ')[1] || c.name} ${c.seedCost}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="mb-1 text-sm font-semibold" style={{ color: crop.color }}>{crop.name}</div>
                    <div className="mb-2 h-2 w-full overflow-hidden rounded bg-slate-100">
                      <div className="h-full bg-emerald-600" style={{ width: `${Math.min(100, p.growth)}%` }} />
                    </div>
                    {p.stage >= 4 ? (
                      <button onClick={() => harvest(p.id)} className="w-full rounded bg-[#4f9c4e] py-1.5 text-xs font-semibold text-white">
                        Harvest (+${crop.sellPrice})
                      </button>
                    ) : (
                      <button onClick={() => water(p.id)} className="w-full rounded bg-sky-600 py-1.5 text-xs font-semibold text-white">
                        {p.watered ? 'Water Boost (+18%)' : 'Water Crop'}
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'restaurant') {
    const r = state.restaurant;
    const serve = (oid: string) => {
      const o = r.orders.find((x) => x.id === oid);
      if (!o) return;
      const rec = RESTAURANT_RECIPES.find((x) => x.id === o.recipeId)!;
      const hasFarm = rec.farmBonus && (state.inventory[rec.farmBonus] || 0) > 0;
      const cookCost = hasFarm ? Math.round(rec.cost * 0.4) : rec.cost;
      if (state.economy.wallet < cookCost) return onToast(`Need $${cookCost} for ingredients.`);
      gameAudio.cash();
      onUpdate((prev) => {
        const inv = { ...prev.inventory };
        if (hasFarm && rec.farmBonus) inv[rec.farmBonus] = Math.max(0, (inv[rec.farmBonus] || 0) - 1);
        const nr = RESTAURANT_RECIPES[Math.floor(Math.random() * RESTAURANT_RECIPES.length)];
        let s = {
          ...prev,
          inventory: inv,
          restaurant: {
            ...prev.restaurant,
            servedTotal: prev.restaurant.servedTotal + 1,
            dirtyTables: prev.restaurant.dirtyTables + 1,
            orders: [
              ...prev.restaurant.orders.filter((x) => x.id !== oid),
              { id: `ro_${Date.now()}`, table: o.table, customer: makeRandomCustomer(), recipeId: nr.id, reward: nr.sellPrice + 10, patience: 95 },
            ],
          },
        };
        s = applyMoney(s, o.reward - cookCost, `Restaurant Order (${o.customer})`, 'Restaurant');
        s = addXp(s, 18);
        s = bumpMission(s, 'serve_3_rest', 1);
        return s;
      });
      onToast(hasFarm ? `Used farm ${rec.farmBonus}! Net +$${o.reward - cookCost}` : `Served ${o.customer} (net +$${o.reward - cookCost})`);
    };

    const cleanTables = () => {
      if (r.dirtyTables <= 0) return;
      gameAudio.click();
      onUpdate((prev) => ({ ...prev, restaurant: { ...prev.restaurant, dirtyTables: 0 } }));
      onToast('Dining tables sparkling clean.');
    };

    return (
      <ModalShell
        title="Restaurant Story"
        subtitle={`Served ${r.servedTotal} · Dirty tables: ${r.dirtyTables} · Farm ingredients give big margin bonuses`}
        accent="#b85332"
        onClose={onClose}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs text-slate-600 tabular-nums">
            Farm Stock: Carrot {state.inventory.carrot || 0} · Tomato {state.inventory.tomato || 0} · Wheat {state.inventory.wheat || 0} · Strawberry {state.inventory.strawberry || 0}
          </span>
          <button
            disabled={r.dirtyTables <= 0}
            onClick={cleanTables}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            Clean Tables ({r.dirtyTables})
          </button>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {r.orders.map((o) => {
            const rec = RESTAURANT_RECIPES.find((x) => x.id === o.recipeId)!;
            const bonus = rec.farmBonus && (state.inventory[rec.farmBonus] || 0) > 0;
            return (
              <div key={o.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="text-sm font-bold">Table {o.table} · {o.customer}</div>
                <div className="text-xs text-slate-600">{rec.name} · Pays ${o.reward}</div>
                <div className="mb-3 text-[11px] text-emerald-700">
                  {bonus ? `Uses your farm ${rec.farmBonus} (60% cheaper)` : `Ingredient cost: $${rec.cost}`}
                </div>
                <button onClick={() => serve(o.id)} className="w-full rounded-lg bg-[#b85332] py-2 text-xs font-semibold text-white">
                  Cook & Serve
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'hotel') {
    const h = state.hotel;
    const checkIn = (id: number) => {
      gameAudio.door();
      onUpdate((prev) => ({
        ...prev,
        hotel: {
          ...prev.hotel,
          rooms: prev.hotel.rooms.map((rm) =>
            rm.id === id ? { ...rm, guest: makeRandomCustomer(), needsService: true, satisfaction: 80 } : rm
          ),
        },
      }));
    };
    const cleanRoom = (id: number) => {
      gameAudio.click();
      onUpdate((prev) => ({
        ...prev,
        hotel: { ...prev.hotel, rooms: prev.hotel.rooms.map((rm) => (rm.id === id ? { ...rm, clean: true } : rm)) },
      }));
    };
    const serveRoom = (id: number) => {
      const rm = h.rooms.find((x) => x.id === id);
      if (!rm || !rm.guest) return;
      gameAudio.cash();
      onUpdate((prev) => {
        let s = {
          ...prev,
          hotel: {
            ...prev.hotel,
            reputation: Math.min(100, prev.hotel.reputation + 2),
            guestsHosted: prev.hotel.guestsHosted + 1,
            rooms: prev.hotel.rooms.map((x) =>
              x.id === id ? { ...x, guest: null, clean: false, needsService: false, satisfaction: 0 } : x
            ),
          },
        };
        s = applyMoney(s, rm.rate, `Hotel Suite ${rm.id} Checkout`, 'Hotel');
        s = addXp(s, 25);
        s = bumpMission(s, 'host_2_hotel', 1);
        return s;
      });
      onToast(`Guest checked out of Suite ${rm.id} (+$${rm.rate})`);
    };
    const unlockRoom = (id: number) => {
      const cost = 350;
      if (state.economy.wallet < cost) return onToast('Need $350 to expand suite.');
      gameAudio.reward();
      onUpdate((prev) => {
        const s = applyMoney(prev, -cost, `Expanded Suite ${id}`, 'Hotel');
        return { ...s, hotel: { ...s.hotel, rooms: s.hotel.rooms.map((r) => (r.id === id ? { ...r, unlocked: true } : r)) } };
      });
    };

    return (
      <ModalShell
        title="Dream Hotel"
        subtitle={`Reputation ${h.reputation}% · Guests hosted: ${h.guestsHosted} · Wallet $${state.economy.wallet}`}
        accent="#296b8a"
        onClose={onClose}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {h.rooms.map((rm) => (
            <div key={rm.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-bold">Suite {rm.id}</span>
                <span className="text-xs text-slate-500 tabular-nums">${rm.rate}/stay</span>
              </div>
              {!rm.unlocked ? (
                <button onClick={() => unlockRoom(rm.id)} className="mt-2 w-full rounded bg-slate-900 py-2 text-xs font-semibold text-white">
                  Unlock Suite ($350)
                </button>
              ) : (
                <>
                  <div className="mb-3 text-xs text-slate-600">
                    {rm.guest ? `Guest: ${rm.guest} · Satisfaction ${rm.satisfaction}%` : rm.clean ? 'Ready for check-in' : 'Needs cleaning'}
                  </div>
                  {!rm.clean && !rm.guest && (
                    <button onClick={() => cleanRoom(rm.id)} className="w-full rounded bg-amber-600 py-2 text-xs font-semibold text-white">
                      Clean Suite
                    </button>
                  )}
                  {rm.clean && !rm.guest && (
                    <button onClick={() => checkIn(rm.id)} className="w-full rounded bg-slate-900 py-2 text-xs font-semibold text-white">
                      Check In Guest
                    </button>
                  )}
                  {rm.guest && (
                    <button onClick={() => serveRoom(rm.id)} className="w-full rounded bg-[#296b8a] py-2 text-xs font-semibold text-white">
                      Serve & Checkout (+${rm.rate})
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'airport') {
    const a = state.airport;
    const handleCheckIn = () => {
      gameAudio.click();
      onUpdate((prev) => ({
        ...prev,
        airport: {
          ...prev.airport,
          waitingPassengers: prev.airport.waitingPassengers + 4,
          luggagePending: prev.airport.luggagePending + 2,
        },
      }));
      onToast('Checked in 4 passengers.');
    };
    const handleLuggage = () => {
      if (a.luggagePending <= 0) return;
      gameAudio.cash();
      onUpdate((prev) => {
        const s = applyMoney(prev, 40, 'Airport Luggage Handling', 'Airport');
        return { ...s, airport: { ...s.airport, luggagePending: Math.max(0, s.airport.luggagePending - 2) } };
      });
    };
    const dispatchFlight = () => {
      if (a.waitingPassengers < 4) return onToast('Check in at least 4 passengers first.');
      const pay = 140 + a.gatesUnlocked * 35;
      gameAudio.reward();
      onFlight();
      onUpdate((prev) => {
        let s = {
          ...prev,
          airport: {
            ...prev.airport,
            waitingPassengers: Math.max(0, prev.airport.waitingPassengers - 4),
            flightsDispatched: prev.airport.flightsDispatched + 1,
          },
        };
        s = applyMoney(s, pay, 'Airport Flight Dispatch', 'Airport');
        s = addXp(s, 30);
        s = bumpMission(s, 'dispatch_2_flights', 1);
        return s;
      });
      onToast(`Flight departed on the 3D runway! (+$${pay})`);
    };

    return (
      <ModalShell
        title="City Airport"
        subtitle={`Flights dispatched: ${a.flightsDispatched} · Gates: ${a.gatesUnlocked} · Passengers waiting: ${a.waitingPassengers}`}
        accent="#35608a"
        onClose={onClose}
      >
        <div className="mb-4 grid grid-cols-3 gap-2.5 text-center tabular-nums">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xl font-bold text-slate-900">{a.waitingPassengers}</div>
            <div className="text-xs text-slate-500">Passengers</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xl font-bold text-slate-900">{a.luggagePending}</div>
            <div className="text-xs text-slate-500">Luggage Bags</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xl font-bold text-slate-900">{a.flightsDispatched}</div>
            <div className="text-xs text-slate-500">Flights Sent</div>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <button onClick={handleCheckIn} className="rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white">
            Check In (+4)
          </button>
          <button
            disabled={a.luggagePending <= 0}
            onClick={handleLuggage}
            className="rounded-lg bg-amber-600 py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            Load Luggage (+$40)
          </button>
          <button
            disabled={a.waitingPassengers < 4}
            onClick={dispatchFlight}
            className="rounded-lg bg-[#35608a] py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            Dispatch Flight (+${140 + a.gatesUnlocked * 35})
          </button>
        </div>
      </ModalShell>
    );
  }

  return null;
};
