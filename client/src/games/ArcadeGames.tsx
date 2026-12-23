import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ResultBanner, StakeBar } from "./shared";
import { playCoin, playLose, playWin, vibrate } from "@/lib/sound";

type Props = { balance: number; onBalance: (n: number) => void };

// ---------------- Dice Under/Over 7 ----------------
const DICE_FACE: Record<number, string> = { 1: "⚀", 2: "⚁", 3: "⚂", 4: "⚃", 5: "⚄", 6: "⚅" };
export function DiceGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [bet, setBet] = useState<"under" | "over" | "seven">("under");
  const [dice, setDice] = useState<[number, number]>([3, 4]);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<{ total: number; payout: number } | null>(null);
  const mut = trpc.games.dice.useMutation();

  const roll = async () => {
    setRolling(true);
    setResult(null);
    const iv = setInterval(() => setDice([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 100);
    try {
      const r = await mut.mutateAsync({ stake, bet });
      await new Promise((res) => setTimeout(res, 800));
      clearInterval(iv);
      setDice([r.d1, r.d2]);
      setResult({ total: r.total, payout: r.payout });
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playCoin(); else playLose();
    } catch (e) {
      clearInterval(iv);
      toast.error(e instanceof Error ? e.message : "রোল ব্যর্থ");
    } finally { setRolling(false); }
  };

  const betBtn = (label: string, value: "under" | "over" | "seven", sub: string) => (
    <button key={value} type="button" onClick={() => setBet(value)}
      className={`rounded-xl px-2 py-3 text-base font-bold transition ${bet === value ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-100 hover:bg-white/20"}`}>
      {label}<span className="block text-[10px] opacity-70">{sub}</span>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex h-44 flex-col items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-b from-slate-800 to-slate-950">
        <div className="flex gap-4">
          <span className={`text-8xl leading-none text-white ${rolling ? "animate-bounce" : ""}`}>{DICE_FACE[dice[0]]}</span>
          <span className={`text-8xl leading-none text-white ${rolling ? "animate-bounce" : ""}`}>{DICE_FACE[dice[1]]}</span>
        </div>
        <p className="mt-2 text-lg font-bold text-amber-300">মোট = {dice[0] + dice[1]}</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {betBtn("Under 7", "under", "2–6 জিতলে 1:1")}{betBtn("Exactly 7", "seven", "7 হলে 4:1")}{betBtn("Over 7", "over", "8–12 জিতলে 1:1")}
      </div>
      <p className="text-center text-xs text-slate-400">7 এলে Under/Over বেটে স্টেক ফেরত (push)</p>
      {result && <ResultBanner win={result.payout > stake}>{result.payout > stake ? `🎲 মোট ${result.total} — +${result.payout} পয়েন্ট!` : result.payout > 0 ? `মোট ${result.total} — পুশ, +${result.payout} পয়েন্ট ফেরত` : `😢 মোট ${result.total} — জয় হয়নি`}</ResultBanner>}
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={rolling} />
      <Button onClick={roll} disabled={rolling} className="h-14 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-amber-400 text-lg font-black text-white hover:brightness-110">🎲 ডাইস ঘোরান</Button>
    </div>
  );
}

// ---------------- Keno 40 ----------------
export function KenoGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [picks, setPicks] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [matches, setMatches] = useState<number | null>(null);
  const [payout, setPayout] = useState(0);
  const [busy, setBusy] = useState(false);
  const mut = trpc.games.keno.useMutation();

  const toggle = (n: number) => {
    setPicks((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length >= 5 ? p : [...p, n]));
  };

  const play = async () => {
    if (picks.length === 0) { toast.error("অন্তত ১টি নম্বর বেছে নিন"); return; }
    setBusy(true);
    setDrawn([]);
    try {
      const r = await mut.mutateAsync({ stake, picks });
      // Reveal drawn numbers one by one for drama
      for (let i = 0; i < r.drawn.length; i++) {
        setDrawn(r.drawn.slice(0, i + 1));
        await new Promise((res) => setTimeout(res, 220));
      }
      setMatches(r.matches);
      setPayout(r.payout);
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playCoin(); else playLose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "খেলা ব্যর্থ"); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-slate-800 to-slate-950 p-4">
        <p className="mb-2 text-sm font-semibold text-slate-200">নম্বর বেছে নিন (১–৫টি) · বেছে নেওয়া: <span className="text-amber-300">{picks.length}/5</span></p>
        <div className="grid grid-cols-8 gap-1.5">
          {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => {
            const picked = picks.includes(n);
            const isDrawn = drawn.includes(n);
            return (
              <button key={n} type="button" disabled={busy} onClick={() => toggle(n)}
                className={`rounded-lg py-2 text-sm font-bold transition ${picked && isDrawn ? "bg-emerald-400 text-slate-950" : picked ? "bg-amber-400 text-slate-950" : isDrawn ? "bg-rose-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}>
                {n}
              </button>
            );
          })}
        </div>
        {drawn.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-xs font-semibold text-slate-400">ড্র (10টি):</p>
            <div className="flex flex-wrap gap-1.5">
              {drawn.map((n) => (
                <span key={n} className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-black ${picks.includes(n) ? "bg-emerald-400 text-slate-950" : "bg-rose-500/80 text-white"}`}>{n}</span>
              ))}
            </div>
          </div>
        )}
        <p className="mt-2 text-[11px] text-slate-400">পে-টেবিল: 5টি পিকে 5 মিললে 600x · 3টি পিকে 3 মিললে 45x · 1টি পিকে 1 মিললে 3x</p>
      </div>
      {matches !== null && !busy && <ResultBanner win={payout > stake}>{payout > stake ? `🎉 ${matches}টি মিলেছে — +${payout} পয়েন্ট!` : payout > 0 ? `${matches}টি মিলেছে — +${payout} পয়েন্ট` : `😢 ${matches}টি মিলেছে — আবার চেষ্টা করুন`}</ResultBanner>}
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={busy} />
      <Button onClick={play} disabled={busy || picks.length === 0} className="h-14 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-amber-400 text-lg font-black text-white hover:brightness-110">🔢 Keno খেলুন</Button>
    </div>
  );
}

// ---------------- Fishing ----------------
type Fish = { id: string; emoji: string; name: string; value: number; x: number; y: number; dir: 1 | -1; speed: number };
const FISH_DEFS = [
  { emoji: "🐠", value: 5 }, { emoji: "🐟", value: 10 }, { emoji: "🐡", value: 25 },
  { emoji: "🦈", value: 60 }, { emoji: "🐳", value: 150 }, { emoji: "🐠", value: 5 }, { emoji: "🐟", value: 10 },
];
export function FishingGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(100);
  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [earned, setEarned] = useState(0);
  const [fishes, setFishes] = useState<Fish[]>([]);
  const [floaters, setFloaters] = useState<{ id: number; x: number; y: number; text: string; good: boolean }[]>([]);
  const playingRef = useRef(false);
  const startMut = trpc.games.fishingStart.useMutation();
  const catchMut = trpc.games.fishingCatch.useMutation();
  const endMut = trpc.games.fishingEnd.useMutation();

  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => {
      setFishes((fs) => fs.map((f) => {
        let x = f.x + f.dir * f.speed;
        let dir = f.dir;
        if (x > 96) { x = 96; dir = -1; }
        if (x < 4) { x = 4; dir = 1; }
        return { ...f, x, dir };
      }));
    }, 60);
    return () => clearInterval(iv);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(iv);
  }, [playing]);

  useEffect(() => {
    if (playing && timeLeft === 0) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, playing]);

  const spawn = () => FISH_DEFS.map((d, i) => ({
    id: `${i}-${Math.random()}`,
    emoji: d.emoji,
    name: d.emoji,
    value: d.value,
    x: 8 + Math.random() * 84,
    y: 8 + Math.random() * 76,
    dir: (Math.random() > 0.5 ? 1 : -1) as 1 | -1,
    speed: 0.7 + Math.random() * 1.6,
  }));

  const start = async () => {
    try {
      await startMut.mutateAsync({ stake });
      setFishes(spawn());
      setEarned(0);
      setTimeLeft(30);
      setPlaying(true);
      playingRef.current = true;
      toast.success("শিকার শুরু! মাছে ট্যাপ করুন 🎣");
    } catch (e) { toast.error(e instanceof Error ? e.message : "শুরু হয়নি"); }
  };

  const finish = async () => {
    if (!playingRef.current) return;
    playingRef.current = false;
    setPlaying(false);
    try {
      const r = await endMut.mutateAsync();
      onBalance(r.balance);
      toast.success(r.totalPayout >= r.stake ? `🎣 সেশন শেষ: +${r.totalPayout} পয়েন্ট আয়!` : `🎣 সেশন শেষ: +${r.totalPayout} পয়েন্ট (স্টেক ${r.stake})`);
    } catch { /* session may already be recorded */ }
  };

  const tapFish = async (f: Fish, ev: React.MouseEvent) => {
    if (!playing || catchMut.isPending) return;
    const rect = (ev.currentTarget.closest("[data-sea]") as HTMLElement | null)?.getBoundingClientRect();
    const fx = rect ? ((ev.clientX - rect.left) / rect.width) * 100 : f.x;
    const fy = rect ? ((ev.clientY - rect.top) / rect.height) * 100 : f.y;
    try {
      const r = await catchMut.mutateAsync();
      onBalance(r.balance);
      setEarned(r.totalPayout);
      const id = Date.now() + Math.random();
      setFloaters((fl) => [...fl, { id, x: fx, y: fy, text: r.hit ? `+${r.payout}` : "মিস!", good: r.hit }]);
      setTimeout(() => setFloaters((fl) => fl.filter((x) => x.id !== id)), 900);
      if (r.hit) { playCoin(); vibrate(40);
        setFishes((fs) => fs.map((x) => (x.id === f.id ? { ...x, x: 8 + Math.random() * 84, y: 8 + Math.random() * 76 } : x)));
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "শিকার ব্যর্থ"); }
  };

  return (
    <div className="space-y-3">
      <div data-sea className="relative h-72 overflow-hidden rounded-3xl border border-cyan-400/30 bg-gradient-to-b from-cyan-500/40 via-sky-700/60 to-slate-950">
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-slate-950/50 px-3 py-2 text-sm font-bold text-white">
          <span>⏱ {timeLeft}s</span>
          <span className="text-amber-300">আয়: +{earned}</span>
          <span>🎣 {stake} পয়েন্ট সেশন</span>
        </div>
        {playing ? fishes.map((f) => (
          <button key={f.id} type="button" onClick={(ev) => void tapFish(f, ev)}
            className="absolute text-4xl transition-transform hover:scale-125"
            style={{ left: `${f.x}%`, top: `${f.y}%`, transform: `translate(-50%,-50%) scaleX(${f.dir})` }}>
            {f.emoji}
          </button>
        )) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-white">
            <span className="text-6xl">🎣</span>
            <p className="font-bold">৩০ সেকেন্ডে যত বেশি মাছ ধরুন!</p>
            <p className="text-sm text-slate-300">🐠5 · 🐟10 · 🐡25 · 🦈60 · 🐳150 (× স্টেক/100)</p>
          </div>
        )}
        {floaters.map((f) => (
          <span key={f.id} className={`pointer-events-none absolute animate-bounce text-lg font-black ${f.good ? "text-emerald-300" : "text-rose-300"}`}
            style={{ left: `${f.x}%`, top: `${f.y}%`, transform: "translate(-50%,-50%)" }}>{f.text}</span>
        ))}
      </div>
      {playing ? (
        <Button onClick={() => void finish()} className="h-14 w-full rounded-2xl bg-rose-500 text-lg font-black text-white hover:bg-rose-400">⏹ সেশন শেষ করুন</Button>
      ) : (
        <>
          <StakeBar stake={stake} setStake={setStake} balance={balance} />
          <Button onClick={() => void start()} disabled={startMut.isPending} className="h-14 w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-lg font-black text-white hover:brightness-110">🎣 শিকার শুরু করুন (30s)</Button>
        </>
      )}
    </div>
  );
}
