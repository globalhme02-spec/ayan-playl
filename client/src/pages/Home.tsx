import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { AuthDialog } from "../components/AuthDialog";
import { ArrowLeft, Coins, Gift, History, LogIn, Receipt, Search, Settings2, Trophy, X, Landmark, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { CrashGame, ReactionGame, SlotsGame, WheelGame } from "../games/SimpleGames";
import { BaccaratGame, BlackjackGame, RouletteGame } from "../games/TableGames";
import { DiceGame, FishingGame, KenoGame } from "../games/ArcadeGames";
import { AndarBaharGame, DragonTigerGame, MinesGame, PlinkoGame, TeenPattiGame } from "../games/ModernGames";
import { CardMatchGame, ColorWheelGame, CoinFlipGame, DiceRollGame, FruitSlotsGame, HiLoDiceGame, HiLoGame, Keno80Game, LimboGame, Lucky7Game, NumberRushGame, SevenUpDownGame, SicBoGame, TargetShotGame, TowersGame, TreasureGame, WarGame } from "../games/ExpansionGames";
import { DEFAULT_PUBLIC_GAME_SETTINGS, PublicSettingsProvider, type PublicGameSettings } from "../games/settings";
import { PaymentsPanel } from "../components/PaymentsPanel";
import { isSoundMuted, setSoundMuted } from "../lib/sound";

type GameId = "crash" | "slots" | "fishing" | "wheel" | "reaction" | "roulette" | "blackjack" | "baccarat" | "dice" | "keno" | "mines" | "plinko" | "dragontiger" | "andarbahar" | "teenpatti" | "coinflip" | "hilo" | "sicbo" | "limbo" | "towers" | "keno80" | "war" | "sevenupdown" | "colorwheel" | "numberrush" | "diceroll" | "fruitslots" | "hilodice" | "cardmatch" | "treasure" | "targetshot" | "lucky7";

const CATEGORIES = ["All", "Arcade", "Cards", "Dice", "Numbers", "Slots", "Table"] as const;
const CATEGORY_OF: Record<GameId, string> = {
  crash: "Arcade", slots: "Slots", fishing: "Arcade", wheel: "Slots", reaction: "Arcade",
  roulette: "Table", blackjack: "Cards", baccarat: "Cards", dice: "Dice", keno: "Numbers",
  mines: "Arcade", plinko: "Arcade", dragontiger: "Cards", andarbahar: "Cards", teenpatti: "Cards",
  coinflip: "Arcade", hilo: "Cards", sicbo: "Dice", limbo: "Numbers", towers: "Arcade",
  keno80: "Numbers", war: "Cards", sevenupdown: "Dice", colorwheel: "Slots", numberrush: "Numbers",
  diceroll: "Dice", fruitslots: "Slots", hilodice: "Dice", cardmatch: "Cards", treasure: "Arcade",
  targetshot: "Arcade", lucky7: "Slots",
};

const GAMES: { id: GameId; name: string; icon: string; tag: string; desc: string; grad: string }[] = [
  { id: "crash", name: "Crash", icon: "🚀", tag: "HOT", desc: "Ride the rising multiplier and cash out in time.", grad: "from-rose-500/30 to-orange-500/10" },
  { id: "slots", name: "Slots", icon: "🎰", tag: "50x", desc: "Match three symbols for a big win.", grad: "from-amber-500/30 to-yellow-500/10" },
  { id: "fishing", name: "Fishing", icon: "🎣", tag: "30s", desc: "Tap swimming fish to earn points.", grad: "from-cyan-500/30 to-sky-500/10" },
  { id: "wheel", name: "Spin Wheel", icon: "🎡", tag: "25x", desc: "Spin a 12-segment multiplier wheel.", grad: "from-pink-500/30 to-fuchsia-500/10" },
  { id: "reaction", name: "Reaction Arcade", icon: "⚡", tag: "5x", desc: "How fast can you react?", grad: "from-emerald-500/30 to-lime-500/10" },
  { id: "roulette", name: "European Roulette", icon: "🟢", tag: "35x", desc: "Single-zero 0–36 · red, black, and number bets.", grad: "from-emerald-600/30 to-teal-500/10" },
  { id: "blackjack", name: "Blackjack 21", icon: "♠️", tag: "2.5x", desc: "Hit or Stand · play against the dealer.", grad: "from-slate-500/30 to-slate-700/10" },
  { id: "baccarat", name: "Baccarat Punto Banco", icon: "♦️", tag: "9x", desc: "Player, Banker, or Tie · third-card rules.", grad: "from-violet-500/30 to-purple-500/10" },
  { id: "dice", name: "Under / Over 7", icon: "⚄", tag: "5x", desc: "Two dice · a total of 7 pushes Under/Over bets.", grad: "from-blue-500/30 to-indigo-500/10" },
  { id: "keno", name: "Keno 40", icon: "🔢", tag: "50x", desc: "Choose 1–5 numbers from 1–40.", grad: "from-teal-500/30 to-emerald-500/10" },
  { id: "mines", name: "Mines", icon: "💣", tag: "CASH OUT", desc: "Reveal safe tiles, dodge the mines, cash out anytime.", grad: "from-red-500/30 to-orange-500/10" },
  { id: "plinko", name: "Plinko", icon: "🔻", tag: "16x", desc: "Drop the ball through the pegs into a prize bin.", grad: "from-indigo-500/30 to-violet-500/10" },
  { id: "dragontiger", name: "Dragon Tiger", icon: "🐲", tag: "8x", desc: "One card each — higher card wins, ties pay 8:1.", grad: "from-rose-500/30 to-amber-500/10" },
  { id: "andarbahar", name: "Andar Bahar", icon: "🧿", tag: "1.9x", desc: "First card matching the joker rank wins its side.", grad: "from-sky-500/30 to-cyan-500/10" },
  { id: "teenpatti", name: "Teen Patti", icon: "👑", tag: "2x", desc: "Three-card hands — Trio to High Card ranking.", grad: "from-amber-500/30 to-red-500/10" },
  { id: "coinflip", name: "Coin Flip", icon: "🌗", tag: "1.95x", desc: "Heads or tails — call the landing side.", grad: "from-yellow-500/30 to-amber-500/10" },
  { id: "hilo", name: "Hi-Lo Cards", icon: "↕️", tag: "9x", desc: "Next card higher, lower, or same rank? Same pays 9x.", grad: "from-violet-500/30 to-purple-500/10" },
  { id: "sicbo", name: "Sic Bo", icon: "🎲", tag: "50x", desc: "Three dice — Big, Small, exact totals, triples.", grad: "from-rose-500/30 to-red-500/10" },
  { id: "limbo", name: "Limbo", icon: "🌀", tag: "50x", desc: "Pick a target multiplier and beat the drawn point.", grad: "from-cyan-500/30 to-sky-500/10" },
  { id: "towers", name: "Towers", icon: "🧱", tag: "50x", desc: "One safe tile per floor — climb up to 8 floors.", grad: "from-indigo-500/30 to-blue-500/10" },
  { id: "keno80", name: "Keno 80", icon: "🔮", tag: "50x", desc: "Pick 1–10 numbers from 1–80 · 20 drawn.", grad: "from-emerald-500/30 to-green-500/10" },
  { id: "war", name: "War", icon: "⚔️", tag: "11x", desc: "One card each — higher card wins, tie pays 11x.", grad: "from-red-500/30 to-rose-500/10" },
  { id: "sevenupdown", name: "Seven Up Down", icon: "⬆️", tag: "5x", desc: "Two dice — under 7, over 7, or exactly 7.", grad: "from-orange-500/30 to-amber-500/10" },
  { id: "colorwheel", name: "Color Wheel", icon: "🌈", tag: "14x", desc: "15 segments — red, black, or lucky green.", grad: "from-slate-500/30 to-zinc-500/10" },
  { id: "numberrush", name: "Number Rush", icon: "🔟", tag: "9.5x", desc: "Pick 1–10 — exact hit pays 9.5x.", grad: "from-fuchsia-500/30 to-pink-500/10" },
  { id: "diceroll", name: "Dice Roll", icon: "⚁", tag: "5.7x", desc: "Single die — exact number or over/under 3.5.", grad: "from-sky-500/30 to-blue-500/10" },
  { id: "fruitslots", name: "Fruit Slots", icon: "🍉", tag: "50x", desc: "Three fruit reels — watermelon triple uses a safe capped return.", grad: "from-lime-500/30 to-green-500/10" },
  { id: "hilodice", name: "Hi-Lo Dice", icon: "📊", tag: "2.85x", desc: "Low 1–2, Mid 3–4, or High 5–6 — pays 2.85x.", grad: "from-teal-500/30 to-cyan-500/10" },
  { id: "cardmatch", name: "Card Match", icon: "🎨", tag: "1.95x", desc: "Guess the color of the next card — red or black.", grad: "from-stone-500/30 to-neutral-500/10" },
  { id: "treasure", name: "Treasure Hunt", icon: "🎁", tag: "25x", desc: "Open a chest — silver to the crown prize.", grad: "from-yellow-600/30 to-amber-600/10" },
  { id: "targetshot", name: "Target Shot", icon: "🏹", tag: "40x", desc: "Archery rings 0–10 — bullseye pays 40x.", grad: "from-zinc-500/30 to-stone-500/10" },
  { id: "lucky7", name: "Lucky 7", icon: "🍀", tag: "50x", desc: "Three digits — 777 jackpot, pairs of 7s pay big.", grad: "from-red-500/30 to-orange-500/10" },
];

export default function Home() {
  const [location, setLocation] = useLocation();
  const active = GAMES.find((g) => location === `/games/${g.id}`)?.id ?? null;
  const [showHistory, setShowHistory] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [muted, setMuted] = useState(isSoundMuted());
  const [showAuth, setShowAuth] = useState(false);
  const utils = trpc.useUtils();

  const meQ = trpc.auth.me.useQuery(undefined, { refetchOnWindowFocus: false });
  const rulesQ = trpc.games.rules.useQuery(undefined, { refetchOnWindowFocus: false });
  const rules = rulesQ.data ?? DEFAULT_PUBLIC_GAME_SETTINGS;
  const walletQ = trpc.games.wallet.useQuery(undefined, { enabled: !!meQ.data, refetchOnWindowFocus: false });
  const historyQ = trpc.games.history.useQuery({ limit: 30 }, { enabled: !!meQ.data && showHistory });
  const refillMut = trpc.games.refill.useMutation();

  const balance = walletQ.data?.balance ?? 0;
  const onBalance = (n: number) => {
    utils.games.wallet.setData(undefined, (old) => (old ? {
      ...old,
      balance: n,
      canRefill: n < rules.refillThreshold && old.lastRefillDate !== new Date().toISOString().slice(0, 10),
    } : old));
  };

  const refill = async () => {
    try {
      const r = await refillMut.mutateAsync();
      onBalance(r.balance);
      toast.success(`🎁 ${r.amount} free points added!`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Refill failed"); }
  };

  const game = GAMES.find((g) => g.id === active);

  return (
    <PublicSettingsProvider value={rules}>
      <div className="min-h-screen bg-[#0b1026] text-slate-100">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1026]/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
            {active ? (
              <Button size="icon" variant="ghost" onClick={() => setLocation("/")} aria-label="Back to lobby" className="text-white hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></Button>
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-lg font-black text-slate-950">A</span>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-black leading-tight">{active ? `${game?.icon} ${game?.name}` : "Ayan Play"}</h1>
              <p className="truncate text-[11px] text-slate-400">{active ? game?.desc : "Virtual points arcade · no real money"}</p>
            </div>
            {meQ.data ? (
              <>
                <div className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1.5">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span className="font-black tabular-nums text-amber-300">{balance.toLocaleString()}</span>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setShowHistory((s) => !s)} aria-label="History" title="History" className="text-white hover:bg-white/10">
                  <History className="h-5 w-5" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setShowRequests(true)} aria-label="Virtual point requests" title="Virtual point requests" className="text-emerald-200 hover:bg-emerald-400/10"><Landmark className="h-5 w-5" /></Button>
                <Button size="icon" variant="ghost" onClick={() => { const next = !muted; setMuted(next); setSoundMuted(next); }} aria-label={muted ? "Unmute sounds" : "Mute sounds"} title={muted ? "Unmute sounds" : "Mute sounds"} className="text-white hover:bg-white/10">{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</Button>
                {meQ.data.role === "admin" && <Button size="icon" variant="ghost" onClick={() => setLocation("/admin")} aria-label="Owner admin panel" title="Owner admin panel" className="text-amber-200 hover:bg-amber-400/10"><Settings2 className="h-5 w-5" /></Button>}
              </>
            ) : (
              <Button onClick={() => setShowAuth(true)} className="rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">
                <LogIn className="mr-1 h-4 w-4" /> Sign in
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-4 pb-24 pt-4">
          {!meQ.data ? (
            <div className="space-y-4">
              <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/20 to-rose-500/10 p-6 text-center">
                <div className="text-6xl">🎮</div>
                <h2 className="mt-3 text-2xl font-black">Welcome to Ayan Play!</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
                  Play 32 distinct games with real-rule-inspired gameplay using virtual points only. Sign in to receive <b className="text-amber-300">{rules.startingBalance.toLocaleString()} free points</b> — no deposits, no real money, just for fun.
                </p>
                <Button onClick={() => setShowAuth(true)} className="mt-4 h-13 rounded-2xl bg-amber-400 px-8 py-3 text-base font-black text-slate-950 hover:bg-amber-300">
                  <LogIn className="mr-2 h-5 w-5" /> Create account &amp; play
                </Button>
                <p className="mt-3 text-xs text-slate-400">Pick any username and password — your free points are added automatically.</p>
              </div>
              <LobbyGrid onPick={() => setShowAuth(true)} loggedIn={false} settings={rules} />
            </div>
          ) : active ? (
            <div className="space-y-3">
              {walletQ.data?.canRefill && (
                <button type="button" onClick={refill} disabled={refillMut.isPending} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-black text-slate-950 hover:brightness-110 disabled:opacity-60">
                  <Gift className="h-5 w-5" /> Claim +{rules.refillAmount.toLocaleString()} free points
                </button>
              )}
              <div className="rounded-2xl border border-sky-300/15 bg-sky-500/[0.06] px-4 py-2.5 text-xs text-sky-100/80">
                Published profit factor: <b className="text-sky-100">{rules.profitFactor.toFixed(2)}×</b> · applies to winning profit only; game outcomes remain random. Virtual points only.
              </div>
              {active === "crash" && <CrashGame balance={balance} onBalance={onBalance} />}
              {active === "slots" && <SlotsGame balance={balance} onBalance={onBalance} />}
              {active === "fishing" && <FishingGame balance={balance} onBalance={onBalance} />}
              {active === "wheel" && <WheelGame balance={balance} onBalance={onBalance} />}
              {active === "reaction" && <ReactionGame balance={balance} onBalance={onBalance} />}
              {active === "roulette" && <RouletteGame balance={balance} onBalance={onBalance} />}
              {active === "blackjack" && <BlackjackGame balance={balance} onBalance={onBalance} />}
              {active === "baccarat" && <BaccaratGame balance={balance} onBalance={onBalance} />}
              {active === "dice" && <DiceGame balance={balance} onBalance={onBalance} />}
              {active === "keno" && <KenoGame balance={balance} onBalance={onBalance} />}
              {active === "mines" && <MinesGame balance={balance} onBalance={onBalance} />}
              {active === "plinko" && <PlinkoGame balance={balance} onBalance={onBalance} />}
              {active === "dragontiger" && <DragonTigerGame balance={balance} onBalance={onBalance} />}
              {active === "andarbahar" && <AndarBaharGame balance={balance} onBalance={onBalance} />}
              {active === "teenpatti" && <TeenPattiGame balance={balance} onBalance={onBalance} />}
              {active === "coinflip" && <CoinFlipGame balance={balance} onBalance={onBalance} />}
              {active === "hilo" && <HiLoGame balance={balance} onBalance={onBalance} />}
              {active === "sicbo" && <SicBoGame balance={balance} onBalance={onBalance} />}
              {active === "limbo" && <LimboGame balance={balance} onBalance={onBalance} />}
              {active === "towers" && <TowersGame balance={balance} onBalance={onBalance} />}
              {active === "keno80" && <Keno80Game balance={balance} onBalance={onBalance} />}
              {active === "war" && <WarGame balance={balance} onBalance={onBalance} />}
              {active === "sevenupdown" && <SevenUpDownGame balance={balance} onBalance={onBalance} />}
              {active === "colorwheel" && <ColorWheelGame balance={balance} onBalance={onBalance} />}
              {active === "numberrush" && <NumberRushGame balance={balance} onBalance={onBalance} />}
              {active === "diceroll" && <DiceRollGame balance={balance} onBalance={onBalance} />}
              {active === "fruitslots" && <FruitSlotsGame balance={balance} onBalance={onBalance} />}
              {active === "hilodice" && <HiLoDiceGame balance={balance} onBalance={onBalance} />}
              {active === "cardmatch" && <CardMatchGame balance={balance} onBalance={onBalance} />}
              {active === "treasure" && <TreasureGame balance={balance} onBalance={onBalance} />}
              {active === "targetshot" && <TargetShotGame balance={balance} onBalance={onBalance} />}
              {active === "lucky7" && <Lucky7Game balance={balance} onBalance={onBalance} />}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-600/40 to-amber-500/20 p-5">
                <p className="text-sm text-slate-300">Welcome, <b className="text-white">{meQ.data.name ?? "Player"}</b> 👋</p>
                <div className="mt-1 flex items-end gap-2">
                  <span className="text-4xl font-black tabular-nums text-amber-300">{balance.toLocaleString()}</span>
                  <span className="pb-1 text-sm text-slate-300">points</span>
                </div>
                {walletQ.data?.canRefill ? (
                  <Button onClick={refill} disabled={refillMut.isPending} className="mt-3 rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">
                    <Gift className="mr-1 h-4 w-4" /> Claim today’s +{rules.refillAmount.toLocaleString()} free points
                  </Button>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">Claim +{rules.refillAmount.toLocaleString()} free points once per day when your balance falls below {rules.refillThreshold.toLocaleString()}.</p>
                )}
              </div>

              {showHistory && (
                <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="Bet slip and history">
                  <button type="button" aria-label="Close history" onClick={() => setShowHistory(false)} className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
                  <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden bg-[#0d1330] shadow-2xl animate-in slide-in-from-right duration-200">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <h3 className="flex items-center gap-2 font-black"><Receipt className="h-4 w-4 text-amber-400" /> Bet Slip · History</h3>
                      <Button size="icon" variant="ghost" onClick={() => setShowHistory(false)} aria-label="Close" className="text-white hover:bg-white/10"><X className="h-5 w-5" /></Button>
                    </div>
                    {historyQ.data && historyQ.data.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 border-b border-white/10 px-4 py-3 text-center">
                        <div><div className="text-lg font-black tabular-nums">{historyQ.data.length}</div><div className="text-[10px] uppercase tracking-wide text-slate-400">Rounds</div></div>
                        <div><div className="text-lg font-black tabular-nums text-emerald-300">+{historyQ.data.reduce((s, r) => s + Math.max(0, r.payout - r.stake), 0).toLocaleString()}</div><div className="text-[10px] uppercase tracking-wide text-slate-400">Won</div></div>
                        <div><div className="text-lg font-black tabular-nums text-rose-300">−{historyQ.data.reduce((s, r) => s + Math.max(0, r.stake - r.payout), 0).toLocaleString()}</div><div className="text-[10px] uppercase tracking-wide text-slate-400">Lost</div></div>
                      </div>
                    )}
                    <div className="flex-1 overflow-y-auto px-4 py-2">
                      {historyQ.isPending ? <p className="py-6 text-sm text-slate-400">Loading…</p>
                        : !historyQ.data?.length ? <p className="py-6 text-sm text-slate-400">No rounds yet — play a game to get started!</p>
                          : (
                            <ul className="divide-y divide-white/5">
                              {historyQ.data.map((r) => (
                                <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                                  <span>
                                    <b className="capitalize">{r.game}</b>
                                    <span className="block text-xs text-slate-400">{r.detail}</span>
                                  </span>
                                  <span className={`font-bold tabular-nums ${r.payout > r.stake ? "text-emerald-300" : r.payout === r.stake ? "text-slate-300" : "text-rose-300"}`}>
                                    {r.payout > r.stake ? `+${r.payout - r.stake}` : r.payout === r.stake ? "±0" : `−${r.stake - r.payout}`}
                                    <span className="block text-right text-[10px] font-normal text-slate-500">{new Date(r.createdAt).toLocaleString()}</span>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                    </div>
                  </div>
                </div>
              )}

              <LobbyGrid onPick={(id) => setLocation(`/games/${id}`)} loggedIn settings={rules} />
            </div>
          )}
        </main>

        {showRequests && meQ.data && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="Virtual point requests">
            <button type="button" aria-label="Close requests" onClick={() => setShowRequests(false)} className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
            <div className="relative h-full w-full max-w-md overflow-y-auto bg-[#0d1330] p-4 shadow-2xl animate-in slide-in-from-right duration-200">
              <div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-2 font-black"><Landmark className="h-4 w-4 text-emerald-300" /> Virtual point requests</h3><Button size="icon" variant="ghost" onClick={() => setShowRequests(false)} aria-label="Close" className="text-white hover:bg-white/10"><X className="h-5 w-5" /></Button></div>
              <PaymentsPanel onBalance={onBalance} />
            </div>
          </div>
        )}

        <footer className="mx-auto max-w-3xl px-4 pb-8 text-center text-[11px] leading-relaxed text-slate-500">
          Ayan Play uses virtual points only. Deposit/withdraw forms submit a manual review request — the app
          itself never collects or pays out real money, and points have no cash value or redemption. 18+ entertainment only.
        </footer>
        <AuthDialog open={showAuth} onClose={() => setShowAuth(false)} />
      </div>
    </PublicSettingsProvider>
  );
}

function LobbyGrid({ onPick, loggedIn, settings }: { onPick: (id: GameId) => void; loggedIn: boolean; settings: PublicGameSettings }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("All");
  const q = query.trim().toLowerCase();
  const visible = GAMES.filter((g) =>
    (cat === "All" || CATEGORY_OF[g.id] === cat) &&
    (!q || `${g.name} ${g.desc} ${g.tag}`.toLowerCase().includes(q)));
  return (
    <div>
      <h2 className="mb-2 text-base font-black">🎲 Choose a game <span className="text-xs font-normal text-slate-400">(32 games)</span></h2>
      <label className="mb-2 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-3 focus-within:border-amber-300/60">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search games…" inputMode="search"
          className="h-11 w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-slate-500" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>}
      </label>
      <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${cat === c ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}>{c}</button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 p-8 text-center">
          <div className="text-4xl">🔍</div>
          <p className="mt-2 text-sm text-slate-300">No games match “{query}”{cat !== "All" ? ` in ${cat}` : ""}.</p>
          <Button type="button" onClick={() => { setQuery(""); setCat("All"); }} className="mt-3 rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">Show all 32 games</Button>
        </div>
      ) : (
      <div className="grid grid-cols-2 gap-3">
        {visible.map((g) => (
          <button key={g.id} type="button" onClick={() => onPick(g.id)}
            className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${g.grad} p-4 text-left transition hover:border-amber-300/50 hover:brightness-125 active:scale-[0.98]`}>
            <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">{g.id === "fishing" ? `${settings.fishingSessionSeconds}s` : g.tag}</span>
            <div className="text-4xl">{g.icon}</div>
            <div className="mt-2 font-black leading-tight">{g.name}</div>
            <p className="mt-1 text-[11px] leading-snug text-slate-400">{g.desc}</p>
            <span className="mt-2 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold group-hover:bg-amber-400 group-hover:text-slate-950">
              {loggedIn ? "Play →" : "Sign in to play"}
            </span>
          </button>
        ))}
      </div>
      )}
    </div>
  );
}
