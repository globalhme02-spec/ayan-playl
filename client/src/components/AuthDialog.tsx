import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const registerMut = trpc.auth.register.useMutation();
  const loginMut = trpc.auth.login.useMutation();
  const pending = registerMut.isPending || loginMut.isPending;

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === "register") {
        await registerMut.mutateAsync({ username: username.trim(), password });
        toast.success("Account created — welcome to Ayan Play!");
      } else {
        await loginMut.mutateAsync({ username: username.trim(), password });
        toast.success("Signed in — good luck!");
      }
      await utils.auth.me.invalidate();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Sign in or create account">
      <div className="w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#111736] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">Welcome to Ayan Play</h2>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close" className="text-white hover:bg-white/10"><X className="h-5 w-5" /></Button>
        </div>
        <p className="mt-1 text-sm text-slate-400">Create your free account to play 32 games with virtual points.</p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1" role="tablist" aria-label="Account mode">
          <button type="button" role="tab" aria-selected={mode === "register"} onClick={() => { setMode("register"); setError(null); }} className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold ${mode === "register" ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:bg-white/10"}`}>
            <UserPlus className="h-4 w-4" /> Create account
          </button>
          <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); setError(null); }} className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold ${mode === "login" ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:bg-white/10"}`}>
            <LogIn className="h-4 w-4" /> Sign in
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <Label htmlFor="auth-username">Username</Label>
            <Input id="auth-username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. player_1" required minLength={3} maxLength={32} className="mt-1 bg-white/5" />
            <p className="mt-1 text-xs text-slate-500">3–32 characters: letters, numbers or underscore.</p>
          </div>
          <div>
            <Label htmlFor="auth-password">Password</Label>
            <Input id="auth-password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} maxLength={128} className="mt-1 bg-white/5" />
          </div>
          {error && <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</p>}
          <Button type="submit" disabled={pending} className="w-full rounded-2xl bg-amber-400 py-3 font-black text-slate-950 hover:bg-amber-300 disabled:opacity-60">
            {pending ? "Please wait…" : mode === "register" ? "Create account & play" : "Sign in & play"}
          </Button>
          <p className="text-center text-xs text-slate-500">Virtual points only — no real money. Keep your password private.</p>
        </form>
      </div>
    </div>
  );
}
