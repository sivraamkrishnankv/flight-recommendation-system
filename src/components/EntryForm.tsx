"use client";
import { useMemo, useState } from "react";
import { CITIES, cityLabel } from "@/lib/cities";
import { useRouter } from "next/navigation";
import { formatISO } from "date-fns";

export default function EntryForm() {
  const router = useRouter();
  const [from, setFrom] = useState("JFK");
  const [to, setTo] = useState("LHR");
  const [dateTimeLocal, setDateTimeLocal] = useState<string>(
    new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16)
  );

  const cityOptions = useMemo(
    () => CITIES.map((c) => ({ value: c.iata, label: `${cityLabel(c)} — ${c.country}` })),
    []
  );

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (from === to) return;
    const dt = new Date(dateTimeLocal);
    const iso = formatISO(dt);
    router.push(`/visualize?from=${from}&to=${to}&dt=${encodeURIComponent(iso)}`);
  }

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md shadow-[0_10px_40px_-10px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* soft gradient edge glow */}
        <div className="pointer-events-none absolute -inset-1 rounded-2xl opacity-30" style={{ background: "radial-gradient(1200px 300px at 10% -10%, rgba(99,102,241,0.35), transparent 40%), radial-gradient(900px 300px at 90% -10%, rgba(251,146,60,0.25), transparent 40%)" }} />

        <form onSubmit={onSubmit} className="relative p-6 md:p-8 space-y-8">
          <div className="text-left space-y-2">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">Plan your scenic view</h2>
            <p className="text-[14px] text-[color:var(--color-muted)]">Choose route and time. We’ll compute the sun’s direction and highlight the best window seats.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* From */}
            <label className="group flex flex-col gap-2">
              <span className="text-sm text-[color:var(--color-muted)] flex items-center gap-2">
                {/* plane-departure icon */}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-80"><path d="M2 20h20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M21 13.5l-6.5-1.5-4-7-2 1.2 2.5 6.3-5.5-.9-1.1 1.8 6.3 1.1 3.8.6L21 16v-2.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
                From
              </span>
              <div className="relative">
                <select
                  aria-label="From airport"
                  className="w-full appearance-none rounded-xl px-3 py-2.5 bg-[color:var(--color-panel)]/90 border border-white/10 focus:outline-none focus:ring-4 focus:ring-[color:var(--color-accent)]/30 focus:border-[color:var(--color-accent)]/60 transition shadow-inner"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                >
                  {cityOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                {/* caret */}
                <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-white/60">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
            </label>

            {/* To */}
            <label className="group flex flex-col gap-2">
              <span className="text-sm text-[color:var(--color-muted)] flex items-center gap-2">
                {/* plane-arrival icon */}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-80"><path d="M2 20h20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M3 10.5l6.5 1.5 4-7 2 1.2-2.5 6.3 5.5-.9 1.1 1.8-6.3 1.1-3.8.6L3 13v-2.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
                To
              </span>
              <div className="relative">
                <select
                  aria-label="To airport"
                  className="w-full appearance-none rounded-xl px-3 py-2.5 bg-[color:var(--color-panel)]/90 border border-white/10 focus:outline-none focus:ring-4 focus:ring-[color:var(--color-accent)]/30 focus:border-[color:var(--color-accent)]/60 transition shadow-inner"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                >
                  {cityOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-white/60">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
            </label>
          </div>

          {/* Datetime */}
          <label className="group flex flex-col gap-2">
            <span className="text-sm text-[color:var(--color-muted)] flex items-center gap-2">
              {/* clock icon */}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="opacity-80"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5"/><path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              Flight date & time
            </span>
            <div className="relative">
              <input
                type="datetime-local"
                aria-label="Flight date and time"
                value={dateTimeLocal}
                onChange={(e) => setDateTimeLocal(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 bg-[color:var(--color-panel)]/90 border border-white/10 focus:outline-none focus:ring-4 focus:ring-[color:var(--color-accent)]/30 focus:border-[color:var(--color-accent)]/60 transition shadow-inner"
                required
              />
              <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-white/60">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
            <span className="text-[12px] text-[color:var(--color-muted)]">Time is interpreted in your local timezone.</span>
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="relative px-6 py-3 rounded-xl font-medium text-[color:var(--color-background)] transition focus:outline-none focus:ring-4 focus:ring-[color:var(--color-accent)]/30"
              style={{
                background: "linear-gradient(135deg, var(--color-accent), #f59e0b)",
                boxShadow: "0 10px 25px -5px rgba(99,102,241,0.45), 0 8px 16px -6px rgba(245,158,11,0.35)"
              }}
            >
              Show scenic seats
              {/* subtle glow */}
              <span className="pointer-events-none absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition" style={{ background: "radial-gradient(200px 80px at 50% -20%, rgba(255,255,255,0.18), transparent 60%)" }} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


