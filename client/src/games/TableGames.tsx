import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { HandRow, ResultBanner, StakeBar, type DisplayCard } from "./shared";
import { playClick, playLose, playWin, vibrate } from "@/lib/sound";

type Props = { balance: number; onBalance: (n: number) => void };
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

// ---------------- Roulette ----------------
type BetKind = "red" | "black" | "even" | "odd" | "low" | "high" | "dozen1" | "dozen2" | "dozen3" | number;
export function RouletteGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [bet, setBet] = useState<BetKind>("red");
  const [winning, setWinning] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ payout: number; label: string } | null>(null);
  const mut = trpc.games.roulette.useMutation();

  const spin = async () => {
    setSpinning(true);
    setResult(null);
    const iv = setInterval(() => setWinning(Math.floor(Math.random() * 37)), 90);
    try {
      const payload = typeof bet === "number"
        ? { stake, bet: { kind: "number" as const, number: bet } }
        : bet.startsWith("dozen")
          ? { stake, bet: { kind: "dozen" as const, dozen: Number(bet.slice(-1)) as 1 | 2 | 3 } }
          : { stake, bet: { kind: bet as "red" | "black" | "even" | "odd" | "low" | "high" } };
      const r = await mut.mutateAsync(payload);
      await new Promise((res) => setTimeout(res, 900));
      clearInterval(iv);
      setWinning(r.winning);
      setResult({ payout: r.payout, label: r.label });
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playClick(); else playLose();
    } catch (e) {
      clearInterval(iv);
      toast.error(e instanceof Error ? e.message : "স্পিন ব্যর্থ");
    } finally { setSpinning(false); }
  };

  const pocketClass = (n: number) => n === 0 ? "bg-emerald-600 text-white" : REDS.has(n) ? "bg-red-600 text-white" : "bg-slate-800 text-white";
  const betBtn = (label: string, value: BetKind, sub?: string) => (
    <button key={label} type="button" onClick={() => setBet(value)}
      className={`rounded-xl px-2 py-2.5 text-sm font-bold transition ${bet === value ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-100 hover:bg-white/20"}`}>
      {label}{sub && <span className="block text-[10px] opacity-70">{sub}</span>}
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-emerald-900 to-slate-950 p-4">
        <div className="flex items-center justify-center gap-3">
          <div className={`flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-300/80 text-4xl font-black shadow-2xl ${winning === null ? "bg-slate-800 text-white" : pocketClass(winning)}`}>
            {winning === null ? "🎡" : winning}
          </div>
          <div className="text-sm text-slate-300">
            <p className="font-bold text-white">{spinning ? "ঘুরছে..." : winning !== null ? (winning === 0 ? "সবুজ 0" : REDS.has(winning) ? `লাল ${winning}` : `কালো ${winning}`) : "বেট বেছে স্পিন করুন"}</p>
            <p className="text-xs text-slate-400">European · single zero 0–36</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {[0, ...Array.from({ length: 36 }, (_, i) => i + 1)].map((n) => (
            <button key={n} type="button" disabled={spinning} onClick={() => setBet(n)}
              className={`rounded-md py-1.5 text-xs font-bold ${pocketClass(n)} ${bet === n ? "ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-900" : "opacity-90 hover:opacity-100"}`}>{n}</button>
          ))}
        </div>
        <p className="mt-1 text-center text-[11px] text-slate-400">সরাসরি নম্বর = 35:1 · নম্বরে ট্যাপ করে বেছে নিন</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {betBtn("🔴 লাল", "red", "1:1")}{betBtn("⚫ কালো", "black", "1:1")}{betBtn("0", 0, "35:1")}
        {betBtn("জোড়", "even", "1:1")}{betBtn("বেজোড়", "odd", "1:1")}{betBtn("1–18", "low", "1:1")}
        {betBtn("ডজন 1", "dozen1", "2:1")}{betBtn("19–36", "high", "1:1")}{betBtn("ডজন 2", "dozen2", "2:1")}
        {betBtn("ডজন 3", "dozen3", "2:1")}
      </div>
      {result && <ResultBanner win={result.payout > stake}>{result.payout > stake ? `🎉 ${result.label} — +${result.payout} পয়েন্ট!` : result.payout > 0 ? `${result.label} — +${result.payout} পয়েন্ট` : `😢 ${result.label} — জয় হয়নি`}</ResultBanner>}
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={spinning} />
      <Button onClick={spin} disabled={spinning} className="h-14 w-full rounded-2xl bg-emerald-500 text-lg font-black text-white hover:bg-emerald-400">🎡 স্পিন করুন</Button>
    </div>
  );
}

// ---------------- Blackjack ----------------
export function BlackjackGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [player, setPlayer] = useState<DisplayCard[]>([]);
  const [dealer, setDealer] = useState<DisplayCard[]>([]);
  const [playerTotal, setPlayerTotal] = useState<string>("");
  const [dealerShown, setDealerShown] = useState<string>("");
  const [done, setDone] = useState(true);
  const [message, setMessage] = useState("");
  const [payout, setPayout] = useState(0);
  const [busy, setBusy] = useState(false);

  const dealMut = trpc.games.blackjackDeal.useMutation();
  const hitMut = trpc.games.blackjackHit.useMutation();
  const standMut = trpc.games.blackjackStand.useMutation();
  const resumeQ = trpc.games.blackjackResume.useQuery(undefined, { refetchOnWindowFocus: false });
  const forfeitMut = trpc.games.blackjackForfeit.useMutation();
  const utils = trpc.useUtils();

  const apply = (r: { playerCards: DisplayCard[]; dealerCards: DisplayCard[]; playerTotal?: number; dealerTotal?: number; done: boolean; result: string; payout: number; balance: number }) => {
    setPlayer(r.playerCards);
    setDealer(r.dealerCards);
    setPlayerTotal(String(r.playerTotal ?? ""));
    setDealerShown(r.done ? String(r.dealerTotal ?? "") : r.dealerCards[0] ? String(r.dealerCards[0].value) : "");
    setDone(r.done);
    setMessage(r.result);
    setPayout(r.payout);
    onBalance(r.balance);
    if (r.done) { if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playClick(); else playLose(); }
  };

  const deal = async () => {
    setBusy(true);
    try { apply(await dealMut.mutateAsync({ stake })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "ডিল ব্যর্থ"); }
    finally { setBusy(false); }
  };
  const hit = async () => {
    setBusy(true);
    try { apply(await hitMut.mutateAsync()); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Hit ব্যর্থ"); }
    finally { setBusy(false); }
  };
  const stand = async () => {
    setBusy(true);
    try { apply(await standMut.mutateAsync()); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Stand ব্যর্থ"); }
    finally { setBusy(false); }
  };
  const resume = () => {
    const h = resumeQ.data;
    if (!h) return;
    setPlayer(h.playerCards as DisplayCard[]);
    setDealer(h.dealerCards as DisplayCard[]);
    setPlayerTotal(String(h.playerTotal));
    setDealerShown(String(h.dealerShown));
    setStake(h.stake);
    setDone(false);
    setMessage("আগের হাত রিজিউম করা হয়েছে");
  };
  const forfeit = async () => {
    try { const r = await forfeitMut.mutateAsync(); onBalance(r.balance); setDone(true); setPlayer([]); setDealer([]); setMessage("হাত ছেড়ে দেওয়া হয়েছে"); await utils.games.blackjackResume.invalidate(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "ব্যর্থ"); }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-4 rounded-3xl border border-emerald-400/20 bg-gradient-to-b from-emerald-900/80 to-slate-950 p-4">
        {resumeQ.data && done && (
          <div className="flex items-center justify-between rounded-xl bg-amber-400/15 px-3 py-2 text-sm">
            <span className="text-amber-200">একটি অসমাপ্ত হাত আছে ({resumeQ.data.stake} পয়েন্ট)</span>
            <div className="flex gap-1.5">
              <Button size="sm" onClick={resume} className="bg-amber-400 font-bold text-slate-950 hover:bg-amber-300">রিজিউম</Button>
              <Button size="sm" variant="ghost" onClick={forfeit} className="text-rose-300 hover:bg-white/10">ছাড়ুন</Button>
            </div>
          </div>
        )}
        <HandRow label="ডিলার" cards={dealer} total={done ? dealerShown || undefined : dealerShown || undefined} hideSecond={!done} />
        {dealer.length === 0 && <p className="text-sm text-slate-400">ডিল দিয়ে খেলা শুরু করুন</p>}
        <HandRow label="আপনি" cards={player} total={playerTotal || undefined} />
      </div>
      {message && <ResultBanner win={payout > stake}>{payout > stake ? `🎉 ${message} — +${payout} পয়েন্ট!` : payout > 0 ? `${message} — +${payout} পয়েন্ট ফেরত` : message}</ResultBanner>}
      <p className="text-center text-xs text-slate-400">Blackjack 3:2 · ডিলার সব 17-তে দাঁড়ায় · পেজ রিলোড হলেও হাত রিজিউম করা যায়</p>
      {done ? (
        <>
          <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={busy} />
          <Button onClick={deal} disabled={busy} className="h-14 w-full rounded-2xl bg-amber-400 text-lg font-black text-slate-950 hover:bg-amber-300">🃏 ডিল করুন</Button>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={hit} disabled={busy} className="h-14 rounded-2xl bg-emerald-500 text-lg font-black text-white hover:bg-emerald-400">Hit</Button>
          <Button onClick={stand} disabled={busy} className="h-14 rounded-2xl bg-rose-500 text-lg font-black text-white hover:bg-rose-400">Stand</Button>
        </div>
      )}
    </div>
  );
}

// ---------------- Baccarat ----------------
export function BaccaratGame({ balance, onBalance }: Props) {
  const [stake, setStake] = useState(50);
  const [bet, setBet] = useState<"player" | "banker" | "tie">("player");
  const [player, setPlayer] = useState<DisplayCard[]>([]);
  const [banker, setBanker] = useState<DisplayCard[]>([]);
  const [pVal, setPVal] = useState<number | null>(null);
  const [bVal, setBVal] = useState<number | null>(null);
  const [winner, setWinner] = useState("");
  const [payout, setPayout] = useState(0);
  const [busy, setBusy] = useState(false);
  const mut = trpc.games.baccarat.useMutation();

  const play = async () => {
    setBusy(true);
    try {
      const r = await mut.mutateAsync({ stake, bet });
      setPlayer(r.playerCards);
      setBanker(r.bankerCards);
      setPVal(r.playerValue);
      setBVal(r.bankerValue);
      setWinner(r.winner);
      setPayout(r.payout);
      onBalance(r.balance);
      if (r.payout > stake) { playWin(); vibrate(150); } else if (r.payout > 0) playClick(); else playLose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "খেলা ব্যর্থ"); }
    finally { setBusy(false); }
  };

  const betBtn = (label: string, value: "player" | "banker" | "tie", sub: string) => (
    <button key={value} type="button" onClick={() => setBet(value)}
      className={`rounded-xl px-2 py-2.5 text-sm font-bold transition ${bet === value ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-100 hover:bg-white/20"}`}>
      {label}<span className="block text-[10px] opacity-70">{sub}</span>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="space-y-4 rounded-3xl border border-emerald-400/20 bg-gradient-to-b from-emerald-900/80 to-slate-950 p-4">
        <HandRow label={`ব্যাংকার ${winner === "banker" ? "🏆" : ""}`} cards={banker} total={bVal !== null ? String(bVal) : undefined} />
        {banker.length === 0 && <p className="text-sm text-slate-400">বেট বেছে “খেলুন” চাপুন — তৃতীয় কার্ড নিয়ম স্বয়ংক্রিয়</p>}
        <HandRow label={`প্লেয়ার ${winner === "player" ? "🏆" : ""}`} cards={player} total={pVal !== null ? String(pVal) : undefined} />
      </div>
      {winner && <ResultBanner win={payout > stake}>{payout > stake ? `🎉 ${winner === "tie" ? "টাই" : winner === "player" ? "প্লেয়ার" : "ব্যাংকার"} জিতল — +${payout} পয়েন্ট!` : payout > 0 ? `${winner} — +${payout} পয়েন্ট` : `😢 ${winner === "tie" ? "টাই" : winner === "player" ? "প্লেয়ার" : "ব্যাংকার"} জিতল — আবার চেষ্টা করুন`}</ResultBanner>}
      <div className="grid grid-cols-3 gap-2">
        {betBtn("প্লেয়ার", "player", "1:1")}{betBtn("ব্যাংকার", "banker", "1:1 −5%")}{betBtn("টাই", "tie", "8:1")}
      </div>
      <StakeBar stake={stake} setStake={setStake} balance={balance} disabled={busy} />
      <Button onClick={play} disabled={busy} className="h-14 w-full rounded-2xl bg-emerald-500 text-lg font-black text-white hover:bg-emerald-400">🃏 খেলুন (Punto Banco)</Button>
    </div>
  );
}
