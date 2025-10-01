"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
} from "react-simple-maps";
import { geoMercator } from "d3-geo";
import { haversineDistanceKm } from "@/lib/geo";
import { City } from "@/lib/cities";

const geoUrl =
  "https://unpkg.com/world-atlas@2.0.2/countries-110m.json";

type Map2DProps = {
  from: City;
  to: City;
};

const Map2D: React.FC<Map2DProps> = ({ from, to }) => {
  const [glow, setGlow] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 980, height: 520 });

  // Toggle glow effect
  useEffect(() => {
    const interval = setInterval(() => setGlow((prev) => !prev), 600);
    return () => clearInterval(interval);
  }, []);

  // Observe container to keep map fully visible inside the left pane
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setSize({ width: Math.max(480, width), height: Math.max(300, height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const srcCoords = useMemo<[number, number]>(() => [from.lon, from.lat], [from.lon, from.lat]);
  const destCoords = useMemo<[number, number]>(() => [to.lon, to.lat], [to.lon, to.lat]);
  const mid = useMemo<[number, number]>(() => [(srcCoords[0] + destCoords[0]) / 2, (srcCoords[1] + destCoords[1]) / 2], [srcCoords, destCoords]);
  const routeKm = useMemo(() => haversineDistanceKm({ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon }), [from, to]);
  const dynamicScale = useMemo(() => {
    // Zoom out for longer routes so both endpoints fit comfortably
    const s = 200 - Math.min(60, (routeKm / 8000) * 60);
    return Math.max(110, Math.min(220, s));
  }, [routeKm]);

  // Create a mercator projection matching ComposableMap config and current size
  const projection = useMemo(() => {
    return geoMercator()
      .scale(dynamicScale)
      .center(mid)
      .translate([size.width / 2, size.height / 2]);
  }, [size.width, size.height, dynamicScale, mid]);

  // Project to pixel coordinates for a precise straight SVG line
  const [x1, y1, x2, y2] = useMemo(() => {
    const p1 = projection(srcCoords);
    const p2 = projection(destCoords);
    const [px1, py1] = p1 ?? [0, 0];
    const [px2, py2] = p2 ?? [0, 0];
    return [px1, py1, px2, py2];
  }, [projection, srcCoords, destCoords]);

  return (
    <div ref={containerRef} className="w-full h-full bg-gray-900 flex items-center justify-center rounded-xl overflow-hidden">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: dynamicScale, center: mid }}
        width={size.width}
        height={size.height}
        style={{ width: "100%", height: "100%" }}
        className="w-full h-full"
      >
        {/* World map */}
        <Geographies geography={geoUrl}>
          {({ geographies }: { geographies: Array<{ rsmKey: string }> }) =>
            geographies.map((geo) => (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill="#374151"
                stroke="#9ca3af"
                strokeWidth={0.3}
              />
            ))
          }
        </Geographies>

        {/* Straight flight path as single SVG line using projected coordinates */}
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={glow ? "yellow" : "orange"}
          strokeWidth={glow ? 3 : 2}
        />

        {/* Source & destination markers */}
        <Marker coordinates={srcCoords}>
          <circle r={6} fill="lime" stroke="white" strokeWidth={2} />
        </Marker>
        <Marker coordinates={destCoords}>
          <circle r={6} fill="red" stroke="white" strokeWidth={2} />
        </Marker>
      </ComposableMap>
    </div>
  );
};

export default Map2D;
