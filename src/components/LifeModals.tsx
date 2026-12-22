import React, { useState } from 'react';
import {
  ACCESSORIES,
  FLOOR_COLORS,
  FURNITURE_CATALOG,
  HAIR_COLORS,
  HAIR_STYLES,
  LOCATIONS,
  MISSIONS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SKIN_TONES,
  VEHICLE_CATALOG,
  WALL_COLORS,
} from '../game/catalog';
import { ActiveModal, GameState, LocationId, VehicleType } from '../game/types';
import {
  addXp,
  applyMoney,
  bumpMission,
  getSlotMetas,
  loadFromSlot,
  saveToSlot,
} from '../game/state';
import { gameAudio } from '../game/audio';
import { ModalShell } from './BusinessModals';

interface Props {
  modal: ActiveModal;
  state: GameState;
  onUpdate: (updater: (prev: GameState) => GameState) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
  onTeleport: (locId: LocationId) => void;
  onToggleHome: (inside: boolean) => void;
  onResetGame: () => void;
}

export const LifeModals: React.FC<Props> = ({
  modal,
  state,
  onUpdate,
  onClose,
  onToast,
  onTeleport,
  onToggleHome,
  onResetGame,
}) => {
  const [selectedFurnUid, setSelectedFurnUid] = useState<string | null>(
    state.home.furniture[0]?.uid || null
  );
  const [bankAmount, setBankAmount] = useState(100);

  if (modal === 'character') {
    const a = state.appearance;
    return (
      <ModalShell
        title="Character Customization"
        subtitle="Changes appear live on your 3D character in the city"
        accent="#35688f"
        onClose={onClose}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Character Name</label>
            <input
              type="text"
              maxLength={18}
              value={a.name}
              onChange={(e) => onUpdate((p) => ({ ...p, appearance: { ...p.appearance, name: e.target.value } }))}
              className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Hairstyle</div>
            <div className="flex flex-wrap gap-1.5">
              {HAIR_STYLES.map((h) => (
                <button
                  key={h.id}
                  onClick={() => {
                    gameAudio.click();
                    onUpdate((p) => ({ ...p, appearance: { ...p.appearance, hairStyle: h.id } }));
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    a.hairStyle === h.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Hair Color</div>
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate((p) => ({ ...p, appearance: { ...p.appearance, hairColor: c } }))}
                  className={`h-8 w-8 rounded-full border-2 ${a.hairColor === c ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Skin Tone</div>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate((p) => ({ ...p, appearance: { ...p.appearance, skinTone: c } }))}
                  className={`h-8 w-8 rounded-full border-2 ${a.skinTone === c ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Outfit Style</div>
            <div className="flex flex-wrap gap-1.5">
              {OUTFIT_STYLES.map((o) => {
                const owned = state.ownedOutfits.includes(o.id);
                return (
                  <button
                    key={o.id}
                    onClick={() => {
                      if (!owned) {
                        if (state.economy.wallet < o.cost) return onToast(`Need $${o.cost} to unlock.`);
                        gameAudio.cash();
                        onUpdate((p) => {
                          const s = applyMoney(p, -o.cost, `Outfit: ${o.label}`, 'Fashion');
                          return {
                            ...s,
                            ownedOutfits: [...s.ownedOutfits, o.id],
                            appearance: { ...s.appearance, outfitStyle: o.id },
                          };
                        });
                      } else {
                        gameAudio.click();
                        onUpdate((p) => ({ ...p, appearance: { ...p.appearance, outfitStyle: o.id } }));
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      a.outfitStyle === o.id ? 'bg-[#35688f] text-white' : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {o.label}{!owned ? ` ($${o.cost})` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Outfit Color</div>
            <div className="flex flex-wrap gap-2">
              {OUTFIT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate((p) => ({ ...p, appearance: { ...p.appearance, topColor: c } }))}
                  className={`h-8 w-8 rounded-full border-2 ${a.topColor === c ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Accessories</div>
            <div className="flex flex-wrap gap-1.5">
              {ACCESSORIES.map((acc) => {
                const owned = state.ownedAccessories.includes(acc.id);
                return (
                  <button
                    key={acc.id}
                    onClick={() => {
                      if (!owned) {
                        if (state.economy.wallet < acc.cost) return onToast(`Need $${acc.cost}.`);
                        gameAudio.cash();
                        onUpdate((p) => {
                          const s = applyMoney(p, -acc.cost, `Accessory: ${acc.label}`, 'Style');
                          return {
                            ...s,
                            ownedAccessories: [...s.ownedAccessories, acc.id],
                            appearance: { ...s.appearance, accessory: acc.id },
                          };
                        });
                      } else {
                        gameAudio.click();
                        onUpdate((p) => ({ ...p, appearance: { ...p.appearance, accessory: acc.id } }));
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      a.accessory === acc.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {acc.label}{!owned ? ` ($${acc.cost})` : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalShell>
    );
  }

  if (modal === 'home') {
    const h = state.home;
    const selected = h.furniture.find((f) => f.uid === selectedFurnUid) || h.furniture[0];
    const moveFurn = (dx: number, dz: number, drot = 0) => {
      if (!selected) return;
      gameAudio.click();
      onUpdate((p) => ({
        ...p,
        home: {
          ...p.home,
          furniture: p.home.furniture.map((f) =>
            f.uid === selected.uid
              ? {
                  ...f,
                  x: Math.max(-5, Math.min(5, +(f.x + dx).toFixed(2))),
                  z: Math.max(-4, Math.min(3.8, +(f.z + dz).toFixed(2))),
                  rotation: f.rotation + drot,
                }
              : f
          ),
        },
      }));
    };

    const placeItem = (itemId: string) => {
      gameAudio.click();
      const uid = `f_${Date.now()}`;
      onUpdate((p) => {
        const nextFurn = [...p.home.furniture, { uid, itemId, x: 0, z: 0, rotation: 0 }];
        let s = { ...p, home: { ...p.home, furniture: nextFurn } };
        s = bumpMission(s, 'decorate_5', nextFurn.length, true);
        return s;
      });
      setSelectedFurnUid(uid);
      onToast('Placed inside your 3D house room.');
    };

    const removeFurn = (uid: string) => {
      gameAudio.click();
      onUpdate((p) => ({ ...p, home: { ...p.home, furniture: p.home.furniture.filter((f) => f.uid !== uid) } }));
    };

    const expandHouse = () => {
      if (h.tier >= 3) return onToast('House already expanded to Villa size.');
      const cost = h.tier === 1 ? 450 : 900;
      if (state.economy.wallet < cost) return onToast(`Need $${cost} to expand house.`);
      gameAudio.reward();
      onUpdate((p) => {
        const s = applyMoney(p, -cost, `Home Expansion Tier ${p.home.tier + 1}`, 'Home');
        return { ...s, home: { ...s.home, tier: s.home.tier + 1 } };
      });
      onToast('Home expanded!');
    };

    const sleepAdvanceDay = () => {
      gameAudio.reward();
      onUpdate((p) => ({
        ...p,
        day: p.day + 1,
        timeMinutes: 7 * 60 + 30,
        economy: { ...p.economy, dailyIncome: 0, dailyExpenses: 0 },
      }));
      onToast('Good morning! A new day has started.');
    };

    return (
      <ModalShell
        title="My House & Interior Decorator"
        subtitle={`Tier ${h.tier} · ${h.furniture.length} 3D objects placed`}
        accent="#d96b43"
        onClose={onClose}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => {
              onToggleHome(!state.insideHome);
              onClose();
            }}
            className="rounded-lg bg-[#d96b43] px-3.5 py-2 text-xs font-semibold text-white"
          >
            {state.insideHome ? 'Step Outside to City' : 'Walk Inside 3D Room'}
          </button>
          <button onClick={sleepAdvanceDay} className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white">
            Sleep (Next Morning)
          </button>
          {h.tier < 3 && (
            <button onClick={expandHouse} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800">
              Expand House (${h.tier === 1 ? 450 : 900})
            </button>
          )}
        </div>

        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Wall Paint</div>
            <div className="flex flex-wrap gap-2">
              {WALL_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate((p) => ({ ...p, home: { ...p.home, wallColor: c } }))}
                  className={`h-7 w-7 rounded-full border-2 ${h.wallColor === c ? 'border-slate-900' : 'border-slate-200'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-bold text-slate-700">Floor Finish</div>
            <div className="flex flex-wrap gap-2">
              {FLOOR_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate((p) => ({ ...p, home: { ...p.home, floorColor: c } }))}
                  className={`h-7 w-7 rounded-full border-2 ${h.floorColor === c ? 'border-slate-900' : 'border-slate-200'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {selected && (
          <div className="mb-4 rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Move / Rotate: {FURNITURE_CATALOG.find((x) => x.id === selected.itemId)?.name}</span>
              <button onClick={() => removeFurn(selected.uid)} className="text-red-600 hover:underline">Remove</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => moveFurn(-0.5, 0)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold">Left</button>
              <button onClick={() => moveFurn(0.5, 0)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold">Right</button>
              <button onClick={() => moveFurn(0, -0.5)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold">Back</button>
              <button onClick={() => moveFurn(0, 0.5)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold">Forward</button>
              <button onClick={() => moveFurn(0, 0, Math.PI / 4)} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Rotate 45°</button>
            </div>
          </div>
        )}

        <div className="mb-3 flex flex-wrap gap-1.5">
          {h.furniture.map((pf) => (
            <button
              key={pf.uid}
              onClick={() => setSelectedFurnUid(pf.uid)}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                selected?.uid === pf.uid ? 'bg-[#d96b43] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {FURNITURE_CATALOG.find((x) => x.id === pf.itemId)?.name}
            </button>
          ))}
        </div>

        <h3 className="mb-2 text-xs font-bold text-slate-700">Place Owned Furniture</h3>
        <div className="flex flex-wrap gap-1.5">
          {state.ownedFurniture.map((id) => {
            const def = FURNITURE_CATALOG.find((x) => x.id === id);
            if (!def) return null;
            return (
              <button
                key={id}
                onClick={() => placeItem(id)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
              >
                + {def.name}
              </button>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'furniture_store') {
    const buy = (item: typeof FURNITURE_CATALOG[number]) => {
      if (state.economy.wallet < item.price) return onToast('Not enough money.');
      gameAudio.cash();
      onUpdate((p) => {
        const s = applyMoney(p, -item.price, `Furniture: ${item.name}`, 'Furniture');
        const owned = s.ownedFurniture.includes(item.id) ? s.ownedFurniture : [...s.ownedFurniture, item.id];
        return {
          ...s,
          ownedFurniture: owned,
          home: {
            ...s.home,
            furniture: [...s.home.furniture, { uid: `f_${Date.now()}`, itemId: item.id, x: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 3, rotation: 0 }],
          },
        };
      });
      onToast(`Purchased ${item.name} & delivered to your house!`);
    };

    return (
      <ModalShell title="Furniture Store" subtitle={`Wallet $${state.economy.wallet} · Items are delivered directly into your 3D house`} accent="#7c5c3e" onClose={onClose}>
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {FURNITURE_CATALOG.map((item) => (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
              <div className="mb-1 flex items-center gap-2">
                <span className="h-4 w-4 rounded" style={{ backgroundColor: item.color }} />
                <span className="text-sm font-semibold">{item.name}</span>
              </div>
              <div className="mb-2.5 text-xs text-slate-500 capitalize">{item.category} · ${item.price}</div>
              <button onClick={() => buy(item)} className="w-full rounded bg-[#7c5c3e] py-1.5 text-xs font-semibold text-white">
                Buy & Deliver
              </button>
            </div>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'beauty_store' || modal === 'vehicles') {
    const buyVehicle = (id: VehicleType, price: number, name: string) => {
      if (state.economy.wallet < price) return onToast(`Need $${price}.`);
      gameAudio.reward();
      onUpdate((p) => {
        const s = applyMoney(p, -price, `Vehicle: ${name}`, 'Vehicles');
        return {
          ...s,
          unlockedVehicles: s.unlockedVehicles.includes(id) ? s.unlockedVehicles : [...s.unlockedVehicles, id],
          activeVehicle: id,
        };
      });
      onToast(`Unlocked & riding ${name}!`);
    };

    const toggleVehicle = (id: VehicleType) => {
      gameAudio.click();
      onUpdate((p) => ({ ...p, activeVehicle: p.activeVehicle === id ? 'none' : id }));
      onClose();
    };

    return (
      <ModalShell
        title="Vehicles & Accessories Showroom"
        subtitle={`Wallet $${state.economy.wallet} · Drive anywhere on the connected roads`}
        accent="#8f5282"
        onClose={onClose}
      >
        <h3 className="mb-2 text-sm font-bold text-slate-800">City Vehicles</h3>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {VEHICLE_CATALOG.map((v) => {
            const owned = state.unlockedVehicles.includes(v.id);
            const active = state.activeVehicle === v.id;
            return (
              <div key={v.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="text-sm font-bold">{v.name}</div>
                <div className="mb-3 text-xs text-slate-500">{v.desc}</div>
                {owned ? (
                  <button
                    onClick={() => toggleVehicle(v.id)}
                    className={`w-full rounded py-2 text-xs font-semibold text-white ${active ? 'bg-slate-900' : 'bg-[#2f7f9e]'}`}
                  >
                    {active ? 'Park Vehicle' : 'Ride / Drive'}
                  </button>
                ) : (
                  <button
                    onClick={() => buyVehicle(v.id, v.price, v.name)}
                    className="w-full rounded bg-[#8f5282] py-2 text-xs font-semibold text-white"
                  >
                    Buy (${v.price})
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <h3 className="mb-2 text-sm font-bold text-slate-800">Beauty & Accessories</h3>
        <div className="flex flex-wrap gap-2">
          {ACCESSORIES.filter((a) => a.id !== 'none').map((acc) => {
            const owned = state.ownedAccessories.includes(acc.id);
            return (
              <button
                key={acc.id}
                onClick={() => {
                  if (!owned) {
                    if (state.economy.wallet < acc.cost) return onToast(`Need $${acc.cost}.`);
                    gameAudio.cash();
                    onUpdate((p) => {
                      const s = applyMoney(p, -acc.cost, `Accessory: ${acc.label}`, 'Beauty');
                      return { ...s, ownedAccessories: [...s.ownedAccessories, acc.id], appearance: { ...s.appearance, accessory: acc.id } };
                    });
                  } else {
                    onUpdate((p) => ({ ...p, appearance: { ...p.appearance, accessory: acc.id } }));
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50"
              >
                {acc.label} {owned ? '(Equip)' : `($${acc.cost})`}
              </button>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'map') {
    return (
      <ModalShell title="City World Map" subtitle={`Visited ${state.visitedLocations.length} / ${LOCATIONS.length} locations · Click any district to travel`} accent="#2e6b62" onClose={onClose}>
        <div className="mb-4 relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-300 bg-[#d5e8d4]">
          {/* Simplified road lines */}
          <div className="absolute left-[18%] right-[18%] top-[28%] h-2 rounded bg-slate-500/45" />
          <div className="absolute left-[18%] right-[18%] top-[68%] h-2 rounded bg-slate-500/45" />
          <div className="absolute bottom-[22%] top-[22%] left-[32%] w-2 rounded bg-slate-500/45" />
          <div className="absolute bottom-[22%] top-[22%] left-[68%] w-2 rounded bg-slate-500/45" />
          {/* Coast strip */}
          <div className="absolute bottom-0 left-[48%] right-0 h-[18%] bg-sky-500/45" />
          {LOCATIONS.map((loc) => {
            const left = ((loc.x + 82) / 164) * 100;
            const top = ((loc.z + 82) / 164) * 100;
            return (
              <button
                key={loc.id}
                onClick={() => {
                  onTeleport(loc.id);
                  onClose();
                }}
                style={{ left: `${Math.max(8, Math.min(92, left))}%`, top: `${Math.max(10, Math.min(88, top))}%`, backgroundColor: loc.accent }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-md border border-white px-2 py-1 text-[10px] font-bold text-white shadow hover:scale-105 whitespace-nowrap"
              >
                {state.settings.language === 'he' ? loc.heName : loc.name}
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {LOCATIONS.map((loc) => (
            <button
              key={loc.id}
              onClick={() => {
                onTeleport(loc.id);
                onClose();
              }}
              className="rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-50"
            >
              <div className="text-xs font-bold text-slate-900">{state.settings.language === 'he' ? loc.heName : loc.name}</div>
              <div className="text-[11px] text-slate-500 line-clamp-1">{loc.shortDesc}</div>
            </button>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'inventory') {
    const e = state.economy;
    const deposit = () => {
      if (e.wallet < bankAmount) return onToast('Insufficient wallet funds.');
      gameAudio.cash();
      onUpdate((p) => ({
        ...p,
        economy: { ...p.economy, wallet: p.economy.wallet - bankAmount, bank: p.economy.bank + bankAmount },
      }));
    };
    const withdraw = () => {
      if (e.bank < bankAmount) return onToast('Insufficient bank balance.');
      gameAudio.cash();
      onUpdate((p) => ({
        ...p,
        economy: { ...p.economy, wallet: p.economy.wallet + bankAmount, bank: p.economy.bank - bankAmount },
      }));
    };

    return (
      <ModalShell title="Wallet, Bank & Inventory" subtitle="One shared economy powering every business & shop" accent="#2f5d50" onClose={onClose}>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">Wallet</div>
            <div className="text-lg font-bold text-slate-900">${e.wallet}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">Bank Savings</div>
            <div className="text-lg font-bold text-emerald-700">${e.bank}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">Today Income</div>
            <div className="text-lg font-bold text-slate-900">${e.dailyIncome}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">Today Spent</div>
            <div className="text-lg font-bold text-slate-700">${e.dailyExpenses}</div>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
          <span className="text-xs font-bold text-slate-700">Transfer:</span>
          <input
            type="number"
            min={10}
            step={50}
            value={bankAmount}
            onChange={(ev) => setBankAmount(Math.max(10, Number(ev.target.value) || 10))}
            className="w-24 rounded border border-slate-300 px-2 py-1 text-xs tabular-nums"
          />
          <button onClick={deposit} className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Deposit to Bank</button>
          <button onClick={withdraw} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Withdraw</button>
        </div>

        <h3 className="mb-2 text-xs font-bold text-slate-700">Harvest & Goods Inventory</h3>
        <div className="mb-4 flex flex-wrap gap-2">
          {Object.entries(state.inventory).map(([k, v]) => (
            <div key={k} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs capitalize tabular-nums">
              {k}: <strong>{v}</strong>
            </div>
          ))}
        </div>

        <h3 className="mb-2 text-xs font-bold text-slate-700">Recent Transactions</h3>
        <div className="space-y-1.5 text-xs tabular-nums">
          {e.ledger.slice(0, 10).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between rounded border border-slate-100 bg-white px-3 py-2">
              <span>Day {tx.day} · {tx.time} · {tx.label}</span>
              <span className={tx.amount >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-rose-600'}>
                {tx.amount >= 0 ? `+$${tx.amount}` : `-$${Math.abs(tx.amount)}`}
              </span>
            </div>
          ))}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'missions') {
    const claim = (id: string) => {
      const def = MISSIONS.find((m) => m.id === id);
      const prog = state.missions.find((m) => m.id === id);
      if (!def || !prog || prog.claimed || prog.progress < def.target) return;
      gameAudio.reward();
      onUpdate((p) => {
        let s = {
          ...p,
          missions: p.missions.map((m) => (m.id === id ? { ...m, claimed: true } : m)),
          achievements: [...p.achievements, def.title],
        };
        s = applyMoney(s, def.reward, `Mission: ${def.title}`, 'Mission');
        s = addXp(s, def.xp);
        return s;
      });
      onToast(`Mission claimed: +$${def.reward} & +${def.xp} XP`);
    };

    return (
      <ModalShell title="Missions & Achievements" subtitle={`Player Level ${state.level} · XP ${state.xp}/${state.level * 100}`} accent="#b07d2c" onClose={onClose}>
        <div className="space-y-2.5">
          {MISSIONS.map((def) => {
            const p = state.missions.find((m) => m.id === def.id);
            const prog = p?.progress || 0;
            const done = prog >= def.target;
            const claimed = !!p?.claimed;
            return (
              <div key={def.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{def.title}</div>
                  <div className="text-xs text-slate-500">{def.desc}</div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-100">
                    <div className="h-full bg-[#b07d2c]" style={{ width: `${Math.min(100, (prog / def.target) * 100)}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    {prog}/{def.target} · Reward ${def.reward} · {def.xp} XP
                  </div>
                </div>
                <button
                  disabled={!done || claimed}
                  onClick={() => claim(def.id)}
                  className="rounded-lg bg-[#b07d2c] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
                >
                  {claimed ? 'Claimed' : done ? 'Claim' : 'In Progress'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalShell>
    );
  }

  if (modal === 'park' || modal === 'animal_park' || modal === 'recreation' || modal === 'beach') {
    const info = LOCATIONS.find((l) => l.id === modal)!;
    const rewardAct = () => {
      gameAudio.reward();
      onUpdate((p) => {
        let s = applyMoney(p, 25, `${info.name} Daily Activity`, 'Leisure');
        s = addXp(s, 15);
        return s;
      });
      onToast(`Enjoyed ${info.name}! (+15 XP, +$25 wellness bonus)`);
      onClose();
    };
    return (
      <ModalShell title={info.name} subtitle={info.shortDesc} accent={info.accent} onClose={onClose}>
        <p className="mb-4 text-sm text-slate-600">
          Take a relaxing break in the sunlit 3D world, meet city residents, and earn a daily happiness bonus.
        </p>
        <button onClick={rewardAct} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
          Enjoy Activity (+$25 & +15 XP)
        </button>
      </ModalShell>
    );
  }

  if (modal === 'settings') {
    const slots = getSlotMetas();
    const st = state.settings;

    const exportJson = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `LIFE_WORLD_Save_Day${state.day}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast('Offline save backup downloaded.');
    };

    const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (parsed && parsed.economy) {
            onUpdate(() => parsed);
            onToast('Save file restored!');
          }
        } catch {
          onToast('Invalid save file.');
        }
      };
      reader.readAsText(file);
    };

    return (
      <ModalShell title="Settings, Saves & Offline Android Info" subtitle="100% offline local storage — zero servers or login required" accent="#334155" onClose={onClose}>
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-xs font-bold text-slate-700">Master Volume ({Math.round(st.masterVolume * 100)}%)</div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={st.masterVolume}
                onChange={(e) => onUpdate((p) => ({ ...p, settings: { ...p.settings, masterVolume: Number(e.target.value) } }))}
                className="w-full"
              />
            </div>
            <div>
              <div className="mb-1 text-xs font-bold text-slate-700">Music Volume ({Math.round(st.musicVolume * 100)}%)</div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={st.musicVolume}
                onChange={(e) => onUpdate((p) => ({ ...p, settings: { ...p.settings, musicVolume: Number(e.target.value) } }))}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onUpdate((p) => ({ ...p, settings: { ...p.settings, muted: !p.settings.muted } }))}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              {st.muted ? 'Unmute Audio' : 'Mute Audio'}
            </button>
            <button
              onClick={() => onUpdate((p) => ({ ...p, settings: { ...p.settings, graphics: p.settings.graphics === 'low' ? 'high' : 'low' } }))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              Graphics: {st.graphics === 'low' ? 'Battery Saver (Low)' : 'Standard / High'}
            </button>
            <button
              onClick={() => onUpdate((p) => ({ ...p, settings: { ...p.settings, language: p.settings.language === 'en' ? 'he' : 'en' } }))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              Language: {st.language === 'en' ? 'English' : 'עברית'}
            </button>
            <button
              onClick={() => onUpdate((p) => ({ ...p, settings: { ...p.settings, timePaused: !p.settings.timePaused } }))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              Clock: {st.timePaused ? 'Paused' : 'Running'}
            </button>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-700">Manual Save Slots</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {slots.map((slot) => (
                <div key={slot.slot} className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="text-xs font-bold">Slot {slot.slot}</div>
                  <div className="mb-2 text-[11px] text-slate-500 tabular-nums">
                    {slot.exists ? `Day ${slot.day} · $${slot.wallet} · Lv.${slot.level}` : 'Empty'}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        saveToSlot(slot.slot, state);
                        onToast(`Saved to Slot ${slot.slot}`);
                      }}
                      className="flex-1 rounded bg-slate-900 py-1 text-[11px] font-semibold text-white"
                    >
                      Save
                    </button>
                    {slot.exists && (
                      <button
                        onClick={() => {
                          const loaded = loadFromSlot(slot.slot);
                          if (loaded) {
                            onUpdate(() => loaded);
                            onToast(`Loaded Slot ${slot.slot}`);
                          }
                        }}
                        className="flex-1 rounded bg-[#2f7f9e] py-1 text-[11px] font-semibold text-white"
                      >
                        Load
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
            <button onClick={exportJson} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">
              Export Save Backup (.json)
            </button>
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800">
              Import Backup
              <input type="file" accept=".json" onChange={importJson} className="hidden" />
            </label>
            <button onClick={onResetGame} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
              New Game (Reset)
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-100 p-3 text-xs text-slate-700">
            <strong>Android 9 Offline APK (OILSKY M303-PRO):</strong> Sync this project to GitHub. The included workflow
            (<code className="rounded bg-white px-1">.github/workflows/build-android-apk.yml</code>) automatically compiles an offline
            installable Android 9 APK (<code className="rounded bg-white px-1">minSdkVersion 28</code>, zero internet permission required)
            that you can download directly from GitHub Actions and copy over USB.
          </div>
        </div>
      </ModalShell>
    );
  }

  return null;
};
