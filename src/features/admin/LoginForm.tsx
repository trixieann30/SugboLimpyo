import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import type { Language } from "../../i18n/translations";

type Props = { language: Language };

export default function LoginForm({ language }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const copy =
    language === "en"
      ? {
          title: "Barangay admin sign in",
          help: "Use the admin account assigned to your barangay.",
          email: "Email",
          password: "Password",
          submit: "Sign in",
          signingIn: "Signing in...",
          setup: "Add your Supabase URL and publishable key in .env to sign in.",
        }
      : {
          title: "Pag-login sa admin sa barangay",
          help: "Gamita ang admin account nga gi-assign sa imong barangay.",
          email: "Email",
          password: "Password",
          submit: "Sulod",
          signingIn: "Gisulod...",
          setup: "Ibutang ang Supabase URL ug publishable key sa .env aron maka-login.",
        };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!supabase) {
      setError(copy.setup);
      return;
    }
    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) setError(signInError.message);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-2xl font-black">{copy.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{copy.help}</p>
      </div>
      <label className="block text-sm font-bold">
        <span className="mb-1 block">{copy.email}</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="username"
          className="w-full rounded-2xl border border-slate-200 px-4 py-3"
        />
      </label>
      <label className="block text-sm font-bold">
        <span className="mb-1 block">{copy.password}</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          autoComplete="current-password"
          className="w-full rounded-2xl border border-slate-200 px-4 py-3"
        />
      </label>
      {!supabase && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{copy.setup}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={loading || !supabase} className="min-h-12 w-full rounded-2xl bg-[#146c58] px-4 font-black text-white disabled:opacity-60">
        {loading ? copy.signingIn : copy.submit}
      </button>
    </form>
  );
}
