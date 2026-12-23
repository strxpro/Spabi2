"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/lib/MenuProvider";
import { Next } from "./bits";
import PizzaBites from "./PizzaBites";

/**
 * STRONA ZABLOKOWANA (przełącznik w panelu albo „chiudi il sito" do bota).
 * Serwer w ogóle nie wysyła wtedy treści strony, a hasło sprawdza sam:
 * w kodzie przeglądarki nie ma go ani jawnie, ani zaszyfrowanego.
 */
export default function Gate() {
  const { tx, img, info, tel } = useSite();
  const [n, setN] = useState(0);
  const [pw, setPw] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // pizza powoli znika i odrasta: piec pracuje
    const id = setInterval(() => setN((v) => (v >= 7 ? 0 : v + 1)), 1300);
    return () => clearInterval(id);
  }, []);

  const enter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.trim() || busy) return;
    setBusy(true);
    const r = await fetch("/api/gate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw.trim() }) }).catch(() => null);
    if (r?.ok) location.reload();
    else {
      setBad(true);
      setBusy(false);
    }
  };

  return (
    <main className="zone zone-red min-h-[100svh] overflow-hidden text-white">
      <div aria-hidden="true" className="sugo absolute -right-[42vw] -top-[30vw] aspect-square w-[150vw] md:-right-[16vw] md:-top-[16vw] md:w-[76vw]" />
      <PizzaBites src={img("pizza1")} n={n} className="absolute -right-[22vw] -top-[10vw] w-[92vw] max-w-[46rem] md:-right-[6vw]" />
      <div className="wrap relative flex min-h-[100svh] flex-col justify-end pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[64vw] md:pt-24">
        <h1 className="big max-w-[10ch] text-[clamp(2.7rem,13vw,7rem)]">{tx("gate.title")}</h1>
        <p className="mt-4 max-w-[36ch] text-[1.125rem]">{tx("gate.sub")}</p>
        <p className="mt-3 font-bold">
          {info.street}, <a href={tel} className="underline decoration-2 underline-offset-4">{info.phone}</a>
        </p>
        <form onSubmit={enter} className="mt-10 flex max-w-md items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">{tx("gate.password")}</span>
            <input type="password" autoComplete="current-password" className="field" value={pw} onChange={(e) => { setPw(e.target.value); setBad(false); }} placeholder={tx("gate.password")} />
          </label>
          <button type="submit" disabled={busy} className="btn bitten" style={{ "--btn": "#fff", "--btn-ink": "var(--color-red)" } as React.CSSProperties}>{tx("gate.enter")} <Next /></button>
        </form>
        <p role="alert" className="mt-2 min-h-6 font-bold text-pink">{bad ? tx("gate.wrong") : ""}</p>
      </div>
    </main>
  );
}
