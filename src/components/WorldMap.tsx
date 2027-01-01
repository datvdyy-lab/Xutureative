"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { FeatureCollection, Geometry } from "geojson";
import world from "world-atlas/countries-110m.json";
import type { GameState, MapNode } from "@/types/game";

const WIDTH = 960;
const HEIGHT = 520;

function curve(from: [number, number], to: [number, number]): string {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const norm = Math.hypot(dx, dy) || 1;
  const lift = Math.min(80, norm * 0.22);
  const cx = mx - (dy / norm) * lift;
  const cy = my + (dx / norm) * lift;
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

export function WorldMap({ state }: { state: GameState }) {
  const [selected, setSelected] = useState<MapNode | null>(state.mapNodes[0] ?? null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const dashRef = useRef<SVGSVGElement | null>(null);

  const land = useMemo(() => {
    const topology = world as unknown as {
      objects: { countries: unknown };
    };
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as unknown as FeatureCollection<Geometry>;
    return collection;
  }, []);

  const projection = useMemo(
    () => geoEqualEarth().fitExtent([[16, 16], [WIDTH - 16, HEIGHT - 16]], land),
    [land],
  );
  const path = useMemo(() => geoPath(projection), [projection]);

  const projectedNodes = state.mapNodes
    .map((node) => {
      const point = projection([node.lng, node.lat]);
      return point ? { node, x: point[0], y: point[1] } : null;
    })
    .filter((item): item is { node: MapNode; x: number; y: number } => Boolean(item));

  const nodeById = new Map(projectedNodes.map((item) => [item.node.id, item]));

  useEffect(() => {
    let frame = 0;
    let dash = 0;
    const tick = () => {
      dash = (dash + 0.35) % 24;
      dashRef.current?.querySelectorAll<SVGPathElement>("[data-arc]").forEach((el) => {
        el.style.strokeDashoffset = `${-dash}`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state.shippingRoutes]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <div>
            <p className="text-sm font-medium">World book</p>
            <p className="text-xs text-zinc-500">Drag to pan, scroll to zoom. Arcs are live lanes.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setScale(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-600"
          >
            Reset view
          </button>
        </div>
        <svg
          ref={dashRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-[520px] w-full cursor-grab bg-[#f4f4f2] active:cursor-grabbing"
          onWheel={(event) => {
            event.preventDefault();
            const next = clampScale(scale + (event.deltaY > 0 ? -0.08 : 0.08));
            setScale(next);
          }}
          onPointerDown={(event) => {
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              ox: offset.x,
              oy: offset.y,
            };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            setOffset({
              x: drag.current.ox + (event.clientX - drag.current.x),
              y: drag.current.oy + (event.clientY - drag.current.y),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerLeave={() => {
            drag.current = null;
          }}
        >
          <g transform={`translate(${offset.x} ${offset.y}) scale(${scale})`}>
            {land.features.map((feat, index) => (
              <path
                key={index}
                d={path(feat) ?? ""}
                fill="#ffffff"
                stroke="#d4d4d8"
                strokeWidth={0.6 / scale}
              />
            ))}
            {state.shippingRoutes.map((route) => {
              const from = nodeById.get(route.fromId);
              const to = nodeById.get(route.toId);
              if (!from || !to) return null;
              const stroke =
                route.status === "disrupted"
                  ? "#a1a1aa"
                  : route.status === "strained"
                    ? "#52525b"
                    : "#18181b";
              return (
                <path
                  key={route.id}
                  data-arc="true"
                  d={curve([from.x, from.y], [to.x, to.y])}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={1.4 / scale}
                  strokeDasharray="5 7"
                  opacity={route.status === "disrupted" ? 0.45 : 0.9}
                />
              );
            })}
            {projectedNodes.map(({ node, x, y }) => (
              <g
                key={node.id}
                transform={`translate(${x} ${y})`}
                className="cursor-pointer"
                onClick={() => setSelected(node)}
              >
                <circle
                  r={(node.kind === "headquarters" ? 6 : 4.5) / scale}
                  fill={node.owned ? "#18181b" : "#ffffff"}
                  stroke="#18181b"
                  strokeWidth={1.2 / scale}
                />
                <text
                  x={0}
                  y={18 / scale}
                  textAnchor="middle"
                  fill="#18181b"
                  stroke="#f4f4f2"
                  strokeWidth={3 / scale}
                  paintOrder="stroke"
                  style={{ fontSize: 12 / scale, fontFamily: "var(--font-geist-sans), sans-serif" }}
                >
                  {node.name}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>

      <aside className="rounded-2xl border border-zinc-200 bg-white p-4">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
          Selected node
        </p>
        {selected ? (
          <div className="mt-3">
            <h3 className="text-lg font-medium">{selected.name}</h3>
            <p className="text-sm text-zinc-500">{selected.country}</p>
            <dl className="mt-4 grid gap-2 text-sm">
              <Row label="Kind" value={selected.kind} />
              <Row label="Influence" value={String(selected.influence)} mono />
              <Row label="Control" value={selected.owned ? "Held" : "Open"} />
            </dl>
            {selected.note ? (
              <p className="mt-4 text-sm leading-6 text-zinc-600">{selected.note}</p>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500">Select a node on the map.</p>
        )}

        <div className="mt-6 border-t border-zinc-200 pt-4">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500">
            Lanes
          </p>
          <ul className="mt-3 grid gap-2">
            {state.shippingRoutes.map((route) => (
              <li key={route.id} className="rounded-lg border border-zinc-200 px-3 py-2">
                <p className="text-sm font-medium">{route.label}</p>
                <p className="mt-1 font-mono text-[11px] text-zinc-500">
                  {route.status} · {route.cargo}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-100 py-1">
      <dt className="text-zinc-500">{label}</dt>
      <dd className={mono ? "font-mono" : ""}>{value}</dd>
    </div>
  );
}

function clampScale(value: number) {
  return Math.min(3.2, Math.max(0.8, value));
}
