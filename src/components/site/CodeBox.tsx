"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";

/** Pięć cyfr z e-maila. Jedno pole pod spodem, więc telefon sam podpowiada kod z wiadomości. */
export default function CodeBox({ email, demo, check, again }: { email: string; demo?: string; check: (code: string) => Promise<boolean>; again: () => void }) {
  const { tx } = useSite();
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const shake = useAnimationControls();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  const type = async (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 5);
    setCode(d);
    setBad(false);
    if (d.length < 5 || busy) return;
    setBusy(true);
    const ok = await check(d);
    if (ok) return;
    setBusy(false);
    setBad(true);
    setCode("");
    navigator.vibrate?.(40);
    void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: 0.4 } });
  };

  return (
    <div>
      <p className="font-bold [overflow-wrap:anywhere]">{tx("chat.code", { e: email })}</p>
      <motion.label animate={shake} className="relative mt-3 grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} aria-hidden="true" className={`grid h-14 place-items-center rounded-[0.8rem] border-2 font-display text-[1.7rem] transition-colors ${bad ? "border-red" : i === code.length && !busy ? "border-current" : "border-current/20"}`}>
            {code[i] && <motion.span initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>{code[i]}</motion.span>}
          </span>
        ))}
        <input ref={input} value={code} onChange={(e) => type(e.target.value)} disabled={busy} inputMode="numeric" autoComplete="one-time-code" maxLength={5} aria-label={tx("chat.code", { e: email })} aria-invalid={bad} className="absolute inset-0 h-full w-full cursor-text bg-transparent text-[1.2rem] text-transparent caret-transparent !outline-none" />
      </motion.label>
      {demo && <p className="mt-3 rounded-[0.8rem] bg-amber/40 px-3 py-2 text-[0.92rem]">{tx("chat.codeDemo", { c: demo })}</p>}
      <p className="mt-2.5 flex min-h-11 items-center justify-between gap-4 text-[0.95rem]">
        <span role="alert" className="font-bold text-red">{bad ? tx("chat.codeBad") : ""}</span>
        <button type="button" onClick={again} className="min-h-11 flex-none underline decoration-current/30 underline-offset-4">{tx("chat.other")}</button>
      </p>
    </div>
  );
}
