import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { AuthDialog } from "../components/AuthDialog";
import { BadgeCheck, CalendarCheck, Coins, Gift, Heart, History, LogIn, LogOut, RefreshCw, Search, ShieldCheck, Sparkles, User, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type Category = "All" | "Arcade" | "Cards" | "Dice" | "Numbers" | "Slots" | "Table" | "Favorites";

const CATEGORIES: Category[] = ["All", "Arcade", "Cards", "Dice", "Numbers", "Slots", "Table", "Favorites"];

const DEMO_GAMES: { id: string; name: string; category: Exclude<Category, "All" | "Favorites">; tag: string; desc: string; grad: string; icon: string }[] = [
  { id: "crash", name: "Crash", category: "Arcade", tag: "HOT", desc: "Ride the rising multiplier and cash out in time.", grad: "from-rose-500/30 to-orange-500/10", icon: "🚀" },
  { id: "slots", name: "Slots", category: "Slots", tag: "50x", desc: "Match three symbols for a big win.", grad: "from-amber-500/30 to-yellow-500/10", icon: "🎰" },
  { id: "fishing", name: "Fishing", category: "Arcade", tag: "30s", desc: "Tap swimming fish to earn points.", grad: "from-cyan-500/30 to-sky-500/10", icon: "🎣" },
  { id: "wheel", name: "Spin Wheel", category: "Slots", tag: "25x", desc: "Spin a 12-segment multiplier wheel.", grad: "from-pink-500/30 to-fuchsia-500/10", icon: "🎡" },
  { id: "roulette", name: "European Roulette", category: "Table", tag: "35:1", desc: "Single-zero 0–36 · red, black, and number bets.", grad: "from-emerald-600/30 to-teal-500/10", icon: "🎡" },
  { id: "blackjack", name: "Blackjack 21", category: "Cards", tag: "3:2", desc: "Hit or Stand · play against the dealer.", grad: "from-slate-500/30 to-slate-700/10", icon: "🧿" },
  { id: "baccarat", name: "Baccarat Punto Banco", category: "Cards", tag: "8:1", desc: "Player, Banker, or Tie · third-card rules.", grad: "from-violet-500/30 to-purple-500/10", icon: "🎴" },
  { id: "dice", name: "Under / Over 7", category: "Dice", tag: "4:1", desc: "Two dice · a total of 7 pushes Under/Over bets.", grad: "from-blue-500/30 to-indigo-500/10", icon: "🎲" },
  { id: "keno", name: "Keno 40", category: "Numbers", tag: "50x", desc: "Choose 1–5 numbers from 1–40.", grad: "from-teal-500/30 to-emerald-500/10", icon: "🔢" },
  { id: "mines", name: "Mines", category: "Arcade", tag: "CASH OUT", desc: "Reveal safe tiles, dodge the mines, cash out anytime.", grad: "from-red-500/30 to-orange-500/10", icon: "💣" },
  { id: "plinko", name: "Plinko", category: "Arcade", tag: "16x", desc: "Drop the ball through the pegs into a prize bin.", grad: "from-indigo-500/30 to-violet-500/10", icon: "🔮" },
  { id: "dragontiger", name: "Dragon Tiger", category: "Cards", tag: "8:1", desc: "One card each — higher card wins, ties pay 8:1.", grad: "from-rose-500/30 to-amber-500/10", icon: "🐉" },
  { id: "andarbahar", name: "Andar Bahar", category: "Cards", tag: "1.9x", desc: "First card matching the joker rank wins its side.", grad: "from-sky-500/30 to-cyan-500/10", icon: "🧿" },
  { id: "teenpatti", name: "Teen Patti", category: "Cards", tag: "TRIO", desc: "Three-card hands — Trio to High Card ranking.", grad: "from-amber-500/30 to-red-500/10", icon: "🧿" },
  { id: "coinflip", name: "Coin Flip", category: "Arcade", tag: "1.95x", desc: "Heads or tails — call the landing side.", grad: "from-yellow-500/30 to-amber-500/10", icon: "🪙" },
  { id: "hilo", name: "Hi-Lo Cards", category: "Cards", tag: "9x", desc: "Next card higher, lower, or same rank? Same pays 9x.", grad: "from-violet-500/30 to-purple-500/10", icon: "🧿" },
  { id: "sicbo", name: "Sic Bo", category: "Dice", tag: "50x", desc: "Three dice — Big, Small, exact totals, triples.", grad: "from-rose-500/30 to-red-500/10", icon: "🎲" },
  { id: "limbo", name: "Limbo", category: "Numbers", tag: "50x", desc: "Pick a target multiplier and beat the drawn point.", grad: "from-cyan-500/30 to-sky-500/10", icon: "🌀" },
  { id: "towers", name: "Towers", category: "Arcade", tag: "50x", desc: "One safe tile per floor — climb up to 8 floors.", grad: "from-indigo-500/30 to-blue-500/10", icon: "🏰" },
  { id: "keno80", name: "Keno 80", category: "Numbers", tag: "50x", desc: "Pick 1–10 numbers from 1–80 · 20 drawn.", grad: "from-emerald-500/30 to-green-500/10", icon: "🔮" },
  { id: "war", name: "War", category: "Cards", tag: "11x", desc: "One card each — higher card wins, tie pays 11x.", grad: "from-red-500/30 to-rose-500/10", icon: "⚔️" },
  { id: "sevenupdown", name: "Seven Up Down", category: "Dice", tag: "5x", desc: "Two dice — under 7, over 7, or exactly 7.", grad: "from-orange-500/30 to-amber-500/10", icon: "🎲" },
  { id: "colorwheel", name: "Color Wheel", category: "Slots", tag: "14x", desc: "15 segments — red, black, or lucky green.", grad: "from-slate-500/30 to-zinc-500/10", icon: "🎡" },
  { id: "numberrush", name: "Number Rush", category: "Numbers", tag: "9.5x", desc: "Pick 1–10 — exact hit pays 9.5x.", grad: "from-fuchsia-500/30 to-pink-500/10", icon: "🔢" },
  { id: "diceroll", name: "Dice Roll", category: "Dice", tag: "5.7x", desc: "Single die — exact number or over/under 3.5.", grad: "from-sky-500/30 to-blue-500/10", icon: "🎲" },
  { id: "fruitslots", name: "Fruit Slots", category: "Slots", tag: "50x", desc: "Three fruit reels — watermelon triple uses a safe capped return.", grad: "from-lime-500/30 to-green-500/10", icon: "🍉" },
  { id: "hilodice", name: "Hi-Lo Dice", category: "Dice", tag: "2.85x", desc: "Low 1-2, Mid 3-4, or High 5-6 — pays 2.85x.", grad: "from-teal-500/30 to-cyan-500/10", icon: "🎲" },
  { id: "cardmatch", name: "Card Match", category: "Cards", tag: "1.95x", desc: "Guess the color of the next card — red or black.", grad: "from-stone-500/30 to-neutral-500/10", icon: "🧿" },
  { id: "treasure", name: "Treasure Hunt", category: "Arcade", tag: "25x", desc: "Open a chest — silver to the crown prize.", grad: "from-yellow-600/30 to-amber-600/10", icon: "🎁" },
  { id: "targetshot", name: "Target Shot", category: "Arcade", tag: "40x", desc: "Archery rings 0-10 — bullseye pays 40x.", grad: "from-zinc-500/30 to-stone-500/10", icon: "🏹" },
  { id: "lucky7", name: "Lucky 7", category: "Slots", tag: "50x", desc: "Three digits — 777 jackpot, pairs of 7s pay big.", grad: "from-red-500/30 to-orange-500/10", icon: "7️⃣" },
  { id: "reaction", name: "Reaction Arcade", category: "Arcade", tag: "5x", desc: "How fast can you react?", grad: "from-emerald-500/30 to-lime-500/10", icon: "⚡" },
];


const FAV_KEY = "ayanplay_demo_favorites_v1";
const PROMOS = [
  { id: "welcome", title: "Welcome Bonus", desc: "Free demo points when you create an account. Virtual points only — no cash value.", state: "Virtual points only" },
  { id: "daily", title: "Daily Check-In", desc: "Claim once per day when your demo balance is below the threshold.", state: "Demo reward" },
  { id: "streak", title: "7-Day Streak", desc: "Check in daily to build your streak badge in this demo lobby.", state: "Coming in demo" },
];

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}

type LedgerFilter = "All" | "Wins" | "Losses" | "Pushes";

export default function DemoLobby() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [showAuth, setShowAuth] = useState(false);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category>("All");
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("All");
  const [health, setHealth] = useState<{ state: "checking" | "ok" | "down"; detail: string }>({ state: "checking", detail: "Checking /api/health…" });

  const meQ = trpc.auth.me.useQuery(undefined, { refetchOnWindowFocus: false });
  const walletQ = trpc.games.wallet.useQuery(undefined, { enabled: !!meQ.data, refetchOnWindowFocus: false });
  const historyQ = trpc.games.history.useQuery({ limit: 50 }, { enabled: !!meQ.data, refetchOnWindowFocus: false });
  const refillMut = trpc.games.refill.useMutation();
  const logoutMut = trpc.auth.logout.useMutation();

  useEffect(() => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch { /* private mode */ } }, [favorites]);

  const checkHealth = async () => {
    setHealth({ state: "checking", detail: "Checking /api/health…" });
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const body = (await res.json().catch(() => ({}))) as { status?: string };
      if (res.ok && body.status === "ok") setHealth({ state: "ok", detail: `Healthy · ${res.status} · status: ok` });
      else setHealth({ state: "down", detail: `Unexpected response · HTTP ${res.status}` });
    } catch {
      setHealth({ state: "down", detail: "Server unreachable — start the app server, then refresh." });
    }
  };
  useEffect(() => { void checkHealth(); }, []);

  const balance = walletQ.data?.balance ?? 0;
  const canRefill = walletQ.data?.canRefill ?? false;
  const refillAmount = walletQ.data?.refillAmount ?? 0;

  const toggleFav = (id: string) => setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const q = query.trim().toLowerCase();
  const visible = DEMO_GAMES.filter((g) => {
    if (cat === "Favorites" && !favorites.includes(g.id)) return false;
    if (cat !== "All" && cat !== "Favorites" && g.category !== cat) return false;
    return !q || `${g.name} ${g.desc} ${g.tag} ${g.category}`.toLowerCase().includes(q);
  });

  const ledger = useMemo(() => {
    const rows = historyQ.data ?? [];
    if (ledgerFilter === "Wins") return rows.filter((r) => r.payout > r.stake);
    if (ledgerFilter === "Losses") return rows.filter((r) => r.payout < r.stake);
    if (ledgerFilter === "Pushes") return rows.filter((r) => r.payout === r.stake);
    return rows;
  }, [historyQ.data, ledgerFilter]);

  const claimDaily = async () => {
    try {
      const r = await refillMut.mutateAsync();
      await utils.games.wallet.invalidate();
      await utils.games.history.invalidate();
      toast.success(`🎁 ${r.amount.toLocaleString()} free demo points added!`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Daily check-in unavailable"); }
  };

  const signOut = async () => {
    try { await logoutMut.mutateAsync(); await utils.auth.me.invalidate(); toast.success("Signed out of demo session."); }
    catch { toast.error("Sign out failed — refresh and try again."); }
  };

  const me = meQ.data;
  const memberSince = me?.createdAt ? new Date(me.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

  return (
    <div className="min-h-screen bg-[#0b1026] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b1026]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-lg font-black text-slate-950">A</span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-black leading-tight">Ayan Play <span className="rounded-full bg-sky-400/15 px-2 py-0.5 align-middle text-[10px] font-black text-sky-200">DEMO LOBBY</span></h1>
            <p className="truncate text-[11px] text-slate-400">Virtual points only · no real-money deposit, withdrawal, or betting</p>
          </div>
          <span className={`hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold sm:flex ${health.state === "ok" ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : health.state === "down" ? "border-rose-400/40 bg-rose-400/10 text-rose-200" : "border-white/15 bg-white/5 text-slate-300"}`}>
            <span className={`h-2 w-2 rounded-full ${health.state === "ok" ? "bg-emerald-300" : health.state === "down" ? "bg-rose-300" : "animate-pulse bg-slate-300"}`} />
            {health.state === "ok" ? "API healthy" : health.state === "down" ? "API down" : "Checking…"}
          </span>
          {me ? (
            <>
              <span className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1.5">
                <Coins className="h-4 w-4 text-amber-400" />
                <span className="font-black tabular-nums text-amber-300">{balance.toLocaleString()}</span>
              </span>
              <Button size="icon" variant="ghost" onClick={signOut} disabled={logoutMut.isPending} aria-label="Sign out" title="Sign out" className="text-white hover:bg-white/10"><LogOut className="h-5 w-5" /></Button>
            </>
          ) : (
            <Button onClick={() => setShowAuth(true)} className="rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300"><LogIn className="mr-1 h-4 w-4" /> Sign in</Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pb-24 pt-4">
        <section aria-label="Account and profile" className="rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-600/30 to-amber-500/10 p-5">
          {me ? (
            <div className="flex flex-wrap items-start gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400 text-xl font-black text-slate-950">{(me.name ?? "P").slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-black"><User className="h-4 w-4 text-amber-300" /> {me.name ?? "Player"} <BadgeCheck className="h-4 w-4 text-sky-300" /></p>
                <p className="text-xs text-slate-300">Demo account · Member since {memberSince} · Role: {me.role}</p>
                <p className="mt-2 flex items-end gap-2"><span className="text-4xl font-black tabular-nums text-amber-300">{walletQ.isPending ? "…" : balance.toLocaleString()}</span><span className="pb-1 text-sm text-slate-300">demo points (play money)</span></p>
              </div>
              <Button onClick={() => setLocation("/")} variant="outline" className="rounded-full border-white/20 text-white hover:bg-white/10">Open full lobby</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-black">Create your demo account</h2>
                <p className="mt-1 max-w-lg text-sm text-slate-300">Sign up or log in with a username and password. Your session stays on this device and demo points are play money only.</p>
              </div>
              <Button onClick={() => setShowAuth(true)} className="rounded-full bg-amber-400 px-6 font-black text-slate-950 hover:bg-amber-300"><LogIn className="mr-2 h-4 w-4" /> Sign up / Log in</Button>
            </div>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400"><ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> Passwords are hashed on the server. No card, bank, or payment credentials are collected in this demo.</p>
        </section>

        <section aria-label="Bonus and rewards" className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-3xl border border-amber-400/30 bg-amber-400/[0.07] p-4">
            <p className="flex items-center gap-2 font-black"><CalendarCheck className="h-5 w-5 text-amber-300" /> Daily Check-In</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{me ? (canRefill ? `Claim +${refillAmount.toLocaleString()} demo points today.` : "Come back tomorrow for the next demo check-in.") : "Sign in, then claim your daily demo points here."}</p>
            <Button onClick={claimDaily} disabled={!me || !canRefill || refillMut.isPending} className="mt-3 w-full rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40">
              <Gift className="mr-1.5 h-4 w-4" /> {me ? (canRefill ? `Claim +${refillAmount.toLocaleString()}` : "Claimed today") : "Sign in to claim"}
            </Button>
          </div>
          {PROMOS.slice(1).map((p) => (
            <div key={p.id} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
              <p className="flex items-center gap-2 font-black"><Sparkles className="h-5 w-5 text-sky-300" /> {p.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{p.desc}</p>
              <span className="mt-3 inline-block rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-200">{p.state}</span>
            </div>
          ))}
        </section>

        <section aria-label="Game lobby">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-black">🎲 Game Lobby <span className="text-xs font-normal text-slate-400">({visible.length} shown · demo cards)</span></h2>
            <span className="text-[11px] text-slate-400">Tap ♥ to favorite</span>
          </div>
          <label className="mb-2 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-3 focus-within:border-amber-300/60">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search games…" inputMode="search" className="h-11 w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-slate-500" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>}
          </label>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Game categories">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${cat === c ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}>
                {c === "Favorites" ? `♥ Favorites (${favorites.length})` : c}
              </button>
            ))}
          </div>

          {meQ.isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-busy="true" aria-label="Loading games">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-3xl border border-white/10 bg-white/[0.05] p-4"><div className="h-10 w-10 rounded-xl bg-white/10" /><div className="mt-3 h-4 w-3/4 rounded bg-white/10" /><div className="mt-2 h-3 w-full rounded bg-white/[0.07]" /></div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 p-8 text-center">
              <div className="text-4xl">{cat === "Favorites" ? "🤍" : "🔍"}</div>
              <p className="mt-2 text-sm text-slate-300">{cat === "Favorites" ? "No favorites yet — tap the heart on any game card." : <>No games match “{query}”{cat !== "All" ? ` in ${cat}` : ""}.</>}</p>
              <Button type="button" onClick={() => { setQuery(""); setCat("All"); }} className="mt-3 rounded-full bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">Show all games</Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visible.map((g) => {
                const fav = favorites.includes(g.id);
                return (
                  <article key={g.id} className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${g.grad} p-4 transition hover:border-amber-300/50`}>
                    <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">{g.tag}</span>
                    <button type="button" onClick={() => toggleFav(g.id)} aria-pressed={fav} aria-label={fav ? `Remove ${g.name} from favorites` : `Add ${g.name} to favorites`} className={`absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${fav ? "border-rose-300/60 bg-rose-400/20 text-rose-200" : "border-white/15 bg-black/30 text-slate-300 hover:text-white"}`}>
                      <Heart className={`h-4 w-4 ${fav ? "fill-rose-300 text-rose-300" : ""}`} />
                    </button>
                    <div className="pt-7 text-4xl">{g.icon}</div>
                    <h3 className="mt-2 font-black leading-tight">{g.name}</h3>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{g.desc}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{g.category} · Demo</p>
                    <button type="button" onClick={() => (me ? setLocation(`/games/${g.id}`) : setShowAuth(true))} className="mt-2 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold transition group-hover:bg-amber-400 group-hover:text-slate-950">
                      {me ? "Play demo →" : "Sign in to play"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section aria-label="Virtual coin ledger and API health" className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-black"><History className="h-5 w-5 text-amber-300" /> Demo Ledger</h2>
            <div className="flex gap-1.5" role="tablist" aria-label="Ledger filter">
              {(["All", "Wins", "Losses", "Pushes"] as LedgerFilter[]).map((f) => (
                <button key={f} type="button" role="tab" aria-selected={ledgerFilter === f} onClick={() => setLedgerFilter(f)} className={`rounded-full px-3 py-1 text-[11px] font-bold ${ledgerFilter === f ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}>{f}</button>
              ))}
            </div>
          </div>
          {!me ? (
            <p className="py-6 text-center text-sm text-slate-400">Sign in to see your demo coin history here. <button type="button" onClick={() => setShowAuth(true)} className="font-bold text-amber-300 underline">Sign in</button></p>
          ) : historyQ.isPending ? (
            <p className="py-6 text-sm text-slate-400">Loading ledger…</p>
          ) : ledger.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No {ledgerFilter === "All" ? "" : `${ledgerFilter.toLowerCase()} `}entries yet — play a demo game to fill your ledger.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead><tr className="border-b border-white/10 text-[11px] uppercase tracking-wide text-slate-400"><th className="py-2 pr-3">Game</th><th className="py-2 pr-3">Detail</th><th className="py-2 pr-3 text-right">Stake</th><th className="py-2 pr-3 text-right">Payout</th><th className="py-2 text-right">Net</th></tr></thead>
                <tbody>
                  {ledger.map((r) => (
                    <tr key={r.id} className="border-b border-white/5">
                      <td className="py-2 pr-3 font-bold capitalize">{r.game}</td>
                      <td className="max-w-[220px] truncate py-2 pr-3 text-xs text-slate-400">{r.detail}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.stake.toLocaleString()}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.payout.toLocaleString()}</td>
                      <td className={`py-2 text-right font-bold tabular-nums ${r.payout > r.stake ? "text-emerald-300" : r.payout === r.stake ? "text-slate-300" : "text-rose-300"}`}>{r.payout > r.stake ? `+${(r.payout - r.stake).toLocaleString()}` : r.payout === r.stake ? "±0" : `−${(r.stake - r.payout).toLocaleString()}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/20 px-3 py-2.5">
            <p className="flex items-center gap-2 text-xs text-slate-300">
              <span className={`h-2.5 w-2.5 rounded-full ${health.state === "ok" ? "bg-emerald-300" : health.state === "down" ? "bg-rose-300" : "animate-pulse bg-slate-300"}`} />
              <span><b>/api/health</b> — {health.detail}</span>
            </p>
            <Button type="button" size="sm" variant="ghost" onClick={() => void checkHealth()} className="rounded-full text-white hover:bg-white/10"><RefreshCw className="mr-1 h-3.5 w-3.5" /> Recheck</Button>
          </div>
        </section>

        <p className="text-center text-[11px] leading-relaxed text-slate-500">Demo lobby only: virtual points have no cash value and cannot be deposited, withdrawn, or redeemed. Config comes from environment variables — no secrets are hardcoded in the client.</p>
      </main>
      <AuthDialog open={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
}
