import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ResultBanner, StakeBar } from "./shared";
import { playClick, playLose, playWin, vibrate } from "@/lib/sound";

type Props = { balance: number; onBalance: (n: number) => void };

// ---------------- Crash ----------------
export function CrashGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [mult, setMult] = useState(1.0);
  const [roundId, setRoundId] = useState<string | null>(null);
  const [crashAt, setCrashAt] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const raf = useRef<number | null>(null);
  const startRef = useRef(0);

  const startMut = trpc.games.crashStart.useMutation();
  const cashoutMut = trpc.games.crashCashout.useMutation();
  const lostMut = trpc.games.crashLost.useMutation();

  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current); }, []);

  const tick = () => {
    const elapsed = (performance.now() - startRef.current) / 1000;
    const m = Math.pow(1.06, elapsed * 2.2); // grows ~6% per 0.45s feel
    setMult(m);
    raf.current = requestAnimationFrame(tick);
  };

  const start = async () => {
    try {
      const r = await startMut.mutateAsync({ stake });
      setRoundId(r.roundId);
      setPhase("running");
      setMult(1.0);
      setCrashAt(null);
      setWon(false);
      startRef.current = performance.now();
      raf.current = requestAnimationFrame(tick);
      // Safety: auto-settle as lost after 25s if tab was backgrounded
      setTimeout(() => {
        setPhase((p) => {
          if (p === "running") {
            if (raf.current) cancelAnimationFrame(raf.current);
            lostMut.mutate({ roundId: r.roundId }, { onSuccess: (d) => { onBalance(d.balance); setCrashAt(d.crashPoint); setWon(false); } });
            return "done";
          }
          return p;
        });
      }, 25000);
    } catch (e) { toast.error(e instanceof Error ? e.message : "বেট হয়নি"); }
  };

  const cashout = async () => {
    if (!roundId || phase !== "running") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    try {
      const r = await cashoutMut.mutateAsync({ roundId, at: mult });
      onBalance(r.balance);
      setCrashAt(r.crashPoint);
      setWon(r.cashedOut);
      setPhase("done");
      if (r.cashedOut) { playWin(); vibrate(120); toast.success(`ক্যাশ আউট! +${r.payout} পয়েন্ট`); } else { playLose(); vibrate(60); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "ক্যাশ আউট ব্যর্থ"); setPhase("done"); }
  };

  return (
    <div className="space-y-3">
      <div className="flex h-44 flex-col items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-b from-slate-800 to-slate-950">
        <div className={`text-5xl font-black tabular-nums ${phase === "done" && !won ? "text-rose-400" : "text-amber-300"}`}>
          {phase === "idle" ? "🚀" : `${mult.toFixed(2)}x`}
        </div>
        <p className="mt-1 text-sm text-slate-400">
          {phase === "idle" && "স্টার্ট চাপুন — ক্র্যাশের আগেই ক্যাশ আউট করুন!"}
          {phase === "running" && "এখনই ক্যাশ আউট করুন!"}
          {phase === "done" && (won ? `জিতেছেন! ক্র্যাশ ছিল ${crashAt?.toFixed(2)}x` : `ক্র্যাশ ${crashAt?.toFixed(2)}x — আবার চেষ্টা করুন`)}
        </p>
        {phase === "running" && <p className="mt-1 text-lg font-bold text-emerald-300">+{Math.floor(stake * mult)} পয়েন্ট</p>}
      </div>
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={phase === "running"} />
      {phase !== "running" ? (
        <Button onClick={start} disabled={startMut.isPending} className="h-14 w-full rounded-2xl bg-amber-400 text-lg font-black text-slate-950 hover:bg-amber-300">🚀 লঞ্চ করুন</Button>
      ) : (
        <Button onClick={cashout} disabled={cashoutMut.isPending} className="h-14 w-full animate-pulse rounded-2xl bg-emerald-500 text-lg font-black text-white hover:bg-emerald-400">
          💰 ক্যাশ আউট {mult.toFixed(2)}x
        </Button>
      )}
    </div>
  );
}

// ---------------- Slots ----------------
const SLOT_FACE = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"];
export function SlotsGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [reels, setReels] = useState<string[]>(["7️⃣", "💎", "⭐"]);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; payout: number; mult: number } | null>(null);
  const mut = trpc.games.slots.useMutation();

  const spin = async () => {
    setSpinning(true);
    setResult(null);
    const iv = setInterval(() => setReels([0, 1, 2].map(() => SLOT_FACE[Math.floor(Math.random() * SLOT_FACE.length)])), 90);
    try {
      const r = await mut.mutateAsync({ stake });
      await new Promise((res) => setTimeout(res, 700));
      clearInterval(iv);
      setReels(r.reels);
      setResult({ label: r.label, payout: r.payout, mult: r.multiplier });
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) { playClick(); } else playLose();
    } catch (e) {
      clearInterval(iv);
      toast.error(e instanceof Error ? e.message : "স্পিন ব্যর্থ");
    } finally { setSpinning(false); }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-3 rounded-3xl border border-white/10 bg-gradient-to-b from-indigo-900 to-slate-950 py-8">
        {reels.map((s, i) => (
          <div key={i} className={`flex h-24 w-20 items-center justify-center rounded-2xl border-2 bg-white text-5xl shadow-lg ${spinning ? "animate-bounce border-amber-300" : "border-white/30"}`}>{s}</div>
        ))}
      </div>
      <p className="text-center text-xs text-slate-400">৩টি একই সিম্বল = বড় জয় · যেকোনো পেয়ার = 1.5x · 💎💎💎 = 75x · 7️⃣7️⃣7️⃣ = 200x</p>
      {result && <ResultBanner win={result.payout > stake}>{result.payout > stake ? `🎉 ${result.label} — +${result.payout} পয়েন্ট!` : result.payout > 0 ? `${result.label} — +${result.payout} পয়েন্ট` : "😢 জয় হয়নি — আবার স্পিন করুন"}</ResultBanner>}
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={spinning} />
      <Button onClick={spin} disabled={spinning} className="h-14 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-lg font-black text-slate-950 hover:brightness-110">🎰 স্পিন করুন</Button>
    </div>
  );
}

// ---------------- Spin Wheel ----------------
const WHEEL = [
  { label: "0.5x", color: "#64748b" }, { label: "2x", color: "#0ea5e9" }, { label: "0x", color: "#334155" },
  { label: "5x", color: "#a855f7" }, { label: "1.5x", color: "#22c55e" }, { label: "0x", color: "#334155" },
  { label: "3x", color: "#f97316" }, { label: "10x", color: "#eab308" }, { label: "0.5x", color: "#64748b" },
  { label: "0x", color: "#334155" }, { label: "2x", color: "#0ea5e9" }, { label: "25x", color: "#ec4899" },
];
export function WheelGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; payout: number } | null>(null);
  const mut = trpc.games.wheel.useMutation();

  const spin = async () => {
    setSpinning(true);
    setResult(null);
    try {
      const r = await mut.mutateAsync({ stake });
      const segAngle = 360 / WHEEL.length;
      const target = 360 * 6 + (360 - (r.index * segAngle + segAngle / 2));
      setRotation((prev) => Math.ceil(prev / 360) * 360 + target);
      await new Promise((res) => setTimeout(res, 3200));
      setResult({ label: r.label, payout: r.payout });
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playClick(); else playLose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "স্পিন ব্যর্থ"); }
    finally { setSpinning(false); }
  };

  return (
    <div className="space-y-3">
      <div className="relative mx-auto h-64 w-64">
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 text-2xl">▼</div>
        <div className="h-full w-full rounded-full border-8 border-amber-400/70 shadow-2xl transition-transform duration-[3000ms] ease-out"
          style={{
            transform: `rotate(${rotation}deg)`,
            background: `conic-gradient(${WHEEL.map((w, i) => `${w.color} ${i * 30}deg ${(i + 1) * 30}deg`).join(",")})`,
          }}>
          {WHEEL.map((w, i) => (
            <div key={i} className="absolute left-1/2 top-1/2 text-xs font-black text-white" style={{ transform: `rotate(${i * 30 + 15}deg) translateY(-104px) rotate(${-i * 30 - 15}deg) translate(-50%,-50%)` }}>{w.label}</div>
          ))}
        </div>
        <div className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-amber-300 bg-slate-900 text-xl font-black text-amber-300">AP</div>
      </div>
      {result && <ResultBanner win={result.payout > stake}>{result.payout > stake ? `🎡 ${result.label} — +${result.payout} পয়েন্ট!` : result.payout > 0 ? `${result.label} — +${result.payout} পয়েন্ট ফেরত` : "😢 0x — আবার ঘোরান"}</ResultBanner>}
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={spinning} />
      <Button onClick={spin} disabled={spinning} className="h-14 w-full rounded-2xl bg-gradient-to-r from-pink-500 to-amber-400 text-lg font-black text-white hover:brightness-110">🎡 হুইল ঘোরান</Button>
    </div>
  );
}

// ---------------- Reaction Arcade ----------------
type RPhase = "idle" | "waiting" | "ready" | "done" | "early";
export function ReactionGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [phase, setPhase] = useState<RPhase>("idle");
  const [result, setResult] = useState<{ ms: number; payout: number; mult: number } | null>(null);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mut = trpc.games.reaction.useMutation();

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const begin = () => {
    setPhase("waiting");
    setResult(null);
    const delay = 1200 + Math.random() * 2800;
    timer.current = setTimeout(() => { goAt.current = performance.now(); setPhase("ready"); }, delay);
  };

  const tap = async () => {
    if (phase === "waiting") {
      if (timer.current) clearTimeout(timer.current);
      setPhase("early");
      return;
    }
    if (phase !== "ready") return;
    const ms = Math.round(performance.now() - goAt.current);
    setPhase("done");
    try {
      const r = await mut.mutateAsync({ stake, ms });
      setResult({ ms: r.ms, payout: r.payout, mult: r.multiplier });
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(120); } else playClick();
    } catch (e) { toast.error(e instanceof Error ? e.message : "ব্যর্থ"); }
  };

  const bg = phase === "waiting" ? "bg-rose-600" : phase === "ready" ? "bg-emerald-500" : "bg-slate-800";
  const label = phase === "idle" ? "⚡ শুরু করুন\nসবুজ হলেই দ্রুত ট্যাপ!" : phase === "waiting" ? "🔴 অপেক্ষা করুন...\nতাড়াহুড়ো করবেন না!" : phase === "ready" ? "🟢 এখন ট্যাপ করুন!" : phase === "early" ? "😬 খুব তাড়াতাড়ি!\nআবার শুরু করুন" : "⚡ আবার খেলুন";

  return (
    <div className="space-y-3">
      <button type="button" onClick={() => (phase === "ready" || phase === "waiting" ? tap() : begin())}
        className={`flex h-52 w-full flex-col items-center justify-center whitespace-pre-line rounded-3xl border border-white/10 text-center text-2xl font-black text-white transition-colors ${bg}`}>
        {label}
        {phase === "done" && result && <span className="mt-2 text-lg font-bold">{result.ms}ms — {result.mult}x</span>}
      </button>
      {result && <ResultBanner win={result.payout > stake}>⚡ {result.ms}ms রিঅ্যাকশন — {result.payout > stake ? `+${result.payout} পয়েন্ট জিতেছেন!` : `+${result.payout} পয়েন্ট ফেরত`}</ResultBanner>}
      <p className="text-center text-xs text-slate-400">≤180ms = 5x · ≤250ms = 3x · ≤350ms = 2x · ≤500ms = 1.5x</p>
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={phase === "waiting" || phase === "ready"} />
    </div>
  );
}
