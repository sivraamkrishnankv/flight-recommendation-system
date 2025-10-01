"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import tzlookup from "tz-lookup";
import { findCityByIata } from "@/lib/cities";
import { greatCirclePoints, initialBearing, haversineDistanceKm } from "@/lib/geo";
import { getSunPosition, scenicSideRelativeToHeading, computeSunriseSunsetSides, computeScenicSideAlongFlight, getSunTimes } from "@/lib/sun";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";

// Dynamic imports for client-only components
const SeatingMap = dynamic(() => import("@/components/SeatingMap"), { ssr: false });
const Map2D = dynamic(() => import("@/components/Map2D"), { ssr: false });

export default function VisualizeClient() {
  const params = useSearchParams();
  const from = params.get("from") || "JFK";
  const to = params.get("to") || "LHR";
  const dtStr = params.get("dt");
  const dt = useMemo(() => (dtStr ? new Date(dtStr) : new Date()), [dtStr]);

  const fromCity = findCityByIata(from)!;
  const toCity = findCityByIata(to)!;

  // Convert the provided wall time to the origin city's local time instant
  const originDate = useMemo(() => {
    // Interpret the provided wall time in the origin IANA timezone using Intl offset
    // Support multiple input formats: ISO (YYYY-MM-DDTHH:mm), space-separated, or dd/MM/yyyy HH:mm / dd-MM-yyyy HH:mm
    function parseToParts(input: string): { y: number; mo: number; d: number; hh: number; mm: number } | null {
      const s = input.trim();
      // dd/MM/yyyy HH:mm or dd-MM-yyyy HH:mm
      let m = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(s);
      if (m) {
        const d = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const y = parseInt(m[3], 10);
        const hh = m[4] ? parseInt(m[4], 10) : 0;
        const mm = m[5] ? parseInt(m[5], 10) : 0;
        return { y, mo, d, hh, mm };
      }
      // ISO: YYYY-MM-DDTHH:mm or YYYY-MM-DD HH:mm
      m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec(s);
      if (m) {
        const y = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const d = parseInt(m[3], 10);
        const hh = m[4] ? parseInt(m[4], 10) : 0;
        const mm = m[5] ? parseInt(m[5], 10) : 0;
        return { y, mo, d, hh, mm };
      }
      return null;
    }

    const nowIso = new Date().toISOString().slice(0, 16);
    const input = dtStr ? dtStr : nowIso;
    const parts = parseToParts(input) ?? parseToParts(nowIso)!;
    const { y, mo, d, hh, mm } = parts;
    try {
      const tz = tzlookup(fromCity.lat, fromCity.lon);
      const dtf = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        timeZoneName: "shortOffset",
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      // Guess a UTC ms based on the wall time
      const guessUtc = Date.UTC(y, mo - 1, d, hh, mm);
      const parts = dtf.formatToParts(new Date(guessUtc));
      const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "GMT+00:00";
      const m = /GMT([+-])(\d{2}):(\d{2})/.exec(tzPart);
      const sign = m ? (m[1] === "+" ? 1 : -1) : 1;
      const offH = m ? parseInt(m[2], 10) : 0;
      const offM = m ? parseInt(m[3], 10) : 0;
      const offsetMinutes = sign * (offH * 60 + offM);
      const utcMs = Date.UTC(y, mo - 1, d, hh, mm) - offsetMinutes * 60_000;
      return new Date(utcMs);
    } catch {
      return dt;
    }
  }, [dt, dtStr, fromCity]);

  // Previously used for 3D globe arcs; no longer needed

  const heading = useMemo(
    () => initialBearing({ lat: fromCity.lat, lon: fromCity.lon }, { lat: toCity.lat, lon: toCity.lon }),
    [fromCity, toCity]
  );

  const sun = useMemo(() => getSunPosition({ lat: fromCity.lat, lon: fromCity.lon }, originDate), [fromCity, originDate]);
  // Sampled scenic side across the route (primary)
  const scenicSideSampled = useMemo(
    () => computeScenicSideAlongFlight(
      { lat: fromCity.lat, lon: fromCity.lon },
      { lat: toCity.lat, lon: toCity.lon },
      originDate
    ),
    [fromCity, toCity, originDate]
  );
  // Instant side at departure (fallback/context)
  const scenicSideInstant = useMemo(() => scenicSideRelativeToHeading(heading, sun), [heading, sun]);
  const eventsPlaceholder = useMemo(() => ({ sunrise: "none", sunset: "none" as const }), []);
  const distanceKm = useMemo(
    () => haversineDistanceKm({ lat: fromCity.lat, lon: fromCity.lon }, { lat: toCity.lat, lon: toCity.lon }),
    [fromCity, toCity]
  );

  const events = useMemo(() => {
    const hrs = distanceKm / 880;
    if (hrs < 6) {
      return computeSunriseSunsetSides({ lat: fromCity.lat, lon: fromCity.lon }, heading, originDate, 180, 5);
    }
    return computeSunriseSunsetSides({ lat: fromCity.lat, lon: fromCity.lon }, heading, originDate);
  }, [distanceKm, fromCity, heading, originDate]);

  const displaySide = useMemo(() => {
    if (scenicSideSampled !== "none") return scenicSideSampled;
    if (scenicSideInstant !== "none") return scenicSideInstant;
    if (events.sunrise === "left" || events.sunrise === "right") return events.sunrise;
    if (events.sunset === "left" || events.sunset === "right") return events.sunset;
    return "none" as const;
  }, [scenicSideSampled, scenicSideInstant, events.sunrise, events.sunset]);
  const [hoverT] = useState<number | null>(null);

  const durationStr = useMemo(() => {
    const hours = distanceKm / 880;
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  }, [distanceKm]);

  // GMT timing display
  const travelStartUTC = originDate;
  const travelEndUTC = useMemo(() => new Date(originDate.getTime() + (distanceKm / 880) * 3600_000), [originDate, distanceKm]);
  const times = useMemo(() => getSunTimes({ lat: fromCity.lat, lon: fromCity.lon }, originDate), [fromCity, originDate]);
  const fmtUTC = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

  return (
    <div className="w-full min-h-screen p-4 md:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-[calc(100vh-5.5rem)]">
        <motion.div
          className="col-span-1 lg:col-span-3 panel rounded-xl overflow-hidden soft-shadow relative"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Map2D from={fromCity} to={toCity} />
        </motion.div>

        <motion.div
          className="col-span-1 lg:col-span-2 panel rounded-xl overflow-hidden flex flex-col soft-shadow"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <SeatingMap from={fromCity} to={toCity} scenicSide={displaySide} date={dt} />
        </motion.div>
      </div>

      {/* Full-width bottom bar across both panes */}
      <div className="mt-4 panel rounded-xl p-3 soft-shadow">
        <div className="text-sm flex flex-wrap items-center gap-3">
          <span className="text-[color:var(--color-muted)]">Golden seats</span>
          <span className="px-2 py-1 rounded bg-white/5">{fromCity.iata} → {toCity.iata}</span>
          <span>
            Scenic side: <span className="text-[color:var(--color-gold)]">{displaySide}</span>
          </span>
          <span>
            Travel (UTC): <span className="text-[color:var(--color-gold)]">{fmtUTC(travelStartUTC)}–{fmtUTC(travelEndUTC)}</span>
          </span>
          <span>
            Sunrise (UTC): <span className="text-[color:var(--color-gold)]">{fmtUTC(times.sunrise)}</span>
          </span>
          <span>
            Sunset (UTC): <span className="text-[color:var(--color-gold)]">{fmtUTC(times.sunset)}</span>
          </span>
          <span>
            Duration: <span className="text-[color:var(--color-gold)]">{durationStr}</span>
          </span>
          <span className="text-[color:var(--color-muted)]">{dt.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
