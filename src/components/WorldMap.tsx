"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import world from "world-atlas/countries-50m.json";
import { Badge, riskTone, routeTone } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import type { GameState, MapNode, NodeType } from "@/types/game";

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
  return `M ${x1} ${y1} Q ${mx - (dy / norm) * lift} ${my + (dx / norm) * lift} ${x2} ${y2}`;
}

function markerPath(type: NodeType, scale: number): string | null {
  if (type === "threat") {
    const s = 7 / scale;
    return `M 0 ${-s} L ${s} ${s} L ${-s} ${s} Z`;
  }
  return null;
}

function countryName(feat: Feature<Geometry>): string {
  const props = feat.properties as { name?: string } | null;
  return props?.name ?? "";
}

function namesMatch(a: string, b: string): boolean {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  return left === right || left.includes(right) || right.includes(left);
}

function countryFill(name: string, state: GameState): string {
  const nodes = state.mapNodes.filter((node) => namesMatch(node.country, name));
  if (
    nodes.some(
      (node) =>
        node.type === "threat" || node.status === "embargoed" || node.status === "hostile",
    )
  ) {
    return "#e7b3ab";
  }
  if (
    state.countriesControlled.some((country) => namesMatch(country, name)) ||
    nodes.some((node) => node.type === "player" || node.type === "hq")
  ) {
    return "#8ec9c3";
  }
  if (
    state.countriesImpacted.some((country) => namesMatch(country, name)) ||
    nodes.length > 0
  ) {
    return "#e2c57a";
  }
  const wash = Math.min(18, Math.max(0, state.influenceScore)) * 0.004;
  return `rgb(${251 - wash * 40}, ${250 - wash * 20}, ${246 - wash * 30})`;
}

export function WorldMap({ state }: { state: GameState }) {
  const [selected, setSelected] = useState<MapNode | null>(state.mapNodes[0] ?? null);
  const [hovered, setHovered] = useState<MapNode | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const dashRef = useRef<SVGSVGElement | null>(null);

  const land = useMemo(() => {
    const topology = world as unknown as { objects: { countries: unknown } };
    return feature(
      topology as never,
      topology.objects.countries as never,
    ) as unknown as FeatureCollection<Geometry>;
  }, []);

  const projection = useMemo(
    () => geoEqualEarth().fitExtent([[16, 16], [WIDTH - 16, HEIGHT - 16]], land),
    [land],
  );
  const path = useMemo(() => geoPath(projection), [projection]);

  const projectedNodes = spreadNodes(
    state.mapNodes
      .map((node) => {
        const point = projection([node.lng, node.lat]);
        return point ? { node, x: point[0], y: point[1] } : null;
      })
      .filter((item): item is { node: MapNode; x: number; y: number } => Boolean(item)),
  );
  const nodeById = new Map(projectedNodes.map((item) => [item.node.id, item]));

  useEffect(() => {
    let frame = 0;
    let dash = 0;
    const tick = () => {
      dash = (dash + 0.45) % 28;
      dashRef.current?.querySelectorAll<SVGPathElement>("[data-arc]").forEach((el) => {
        el.style.strokeDashoffset = `${-dash}`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state.shippingRoutes]);

  const tooltip = hovered ?? selected;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_280px]">
      <div className="desk-card overflow-hidden rounded-2xl border-t-4 border-t-teal">
        <div className="flex items-center justify-between border-b border-[#ddd4c4] px-4 py-3">
          <div>
            <p className="text-sm font-medium">World book</p>
            <p className="text-xs text-ink-soft">
              Teal land is controlled, gold is impacted, rose marks threat or embargo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setScale(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="rounded-md border border-[#ddd4c4] bg-[#f7f3ea] px-2 py-1 text-xs text-ink-soft"
          >
            Reset view
          </button>
        </div>
        <svg
          ref={dashRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-[520px] w-full cursor-grab bg-[#dce8ea] active:cursor-grabbing"
          onWheel={(event) => {
            event.preventDefault();
            setScale((current) => Math.min(3.2, Math.max(0.8, current + (event.deltaY > 0 ? -0.08 : 0.08))));
          }}
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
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
                fill={countryFill(countryName(feat), state)}
                stroke="#c9bda8"
                strokeWidth={0.6 / scale}
              />
            ))}
            {state.shippingRoutes.map((route) => {
              const from = nodeById.get(route.fromNodeId);
              const dest = projection([route.toLng, route.toLat]);
              if (!from || !dest) return null;
              const stroke =
                route.status === "cut_off"
                  ? "#9f3a3a"
                  : route.status === "disrupted"
                    ? "#a67c2d"
                    : "#0f6e6b";
              return (
                <path
                  key={route.id}
                  data-arc={route.status === "active" ? "true" : undefined}
                  d={curve([from.x, from.y], [dest[0], dest[1]])}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={(route.status === "active" ? 2 : 1.5) / scale}
                  strokeDasharray={route.status === "cut_off" ? "2 6" : "6 8"}
                  opacity={route.status === "cut_off" ? 0.7 : 0.95}
                />
              );
            })}
            {[...projectedNodes]
              .sort((a, b) => markerOrder(a.node) - markerOrder(b.node))
              .map(({ node, x, y, labelY }) => (
              <g
                key={node.id}
                transform={`translate(${x} ${y})`}
                className="cursor-pointer"
                onClick={() => setSelected(node)}
                onMouseEnter={() => setHovered(node)}
                onMouseLeave={() => setHovered(null)}
              >
                <circle
                  r={16 / scale}
                  fill={haloFill(node, state)}
                  opacity={0.38}
                />
                <Marker node={node} scale={scale} />
                <text
                  x={0}
                  y={labelY / scale}
                  textAnchor="middle"
                  fill="#12202b"
                  stroke="#dce8ea"
                  strokeWidth={3 / scale}
                  paintOrder="stroke"
                  style={{ fontSize: 12 / scale }}
                >
                  {node.name}
                </text>
              </g>
            ))}
          </g>
        </svg>
        <div className="flex flex-wrap gap-3 border-t border-[#ddd4c4] px-4 py-3 text-xs text-ink-soft">
          <Legend swatch="●" color="text-teal" label="Player" />
          <Legend swatch="■" color="text-ink" label="HQ" />
          <Legend swatch="◆" color="text-gold" label="Factory / hub" />
          <Legend swatch="▲" color="text-rose" label="Threat / embargo" />
          <Legend swatch="—" color="text-teal" label="Active lane" />
          <Legend swatch="—" color="text-gold" label="Disrupted" />
          <Legend swatch="—" color="text-rose" label="Cut off" />
        </div>
      </div>

      <aside className="desk-card rounded-2xl border-l-4 border-l-gold p-4">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-gold">
          Node brief
        </p>
        {tooltip ? (
          <div className="mt-3">
            <h3 className="text-lg font-medium">{tooltip.name}</h3>
            <p className="text-sm text-ink-soft">{tooltip.country}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge className="border-teal/25 bg-teal-soft text-teal">{tooltip.type}</Badge>
              <Badge
                className={
                  tooltip.status === "embargoed" || tooltip.status === "hostile"
                    ? "border-rose/30 bg-rose-soft text-rose"
                    : tooltip.status === "frozen" || tooltip.status === "building"
                      ? "border-gold/30 bg-gold-soft text-gold"
                      : "border-teal/25 bg-teal-soft text-teal"
                }
              >
                {tooltip.status}
              </Badge>
            </div>
            <dl className="mt-4 grid gap-2 text-sm">
              <Row label="Type" value={tooltip.type} />
              <Row label="Status" value={tooltip.status} />
              <Row label="Value" value={formatMoney(tooltip.value)} mono />
              <Row label="Lat" value={tooltip.lat.toFixed(2)} mono />
              <Row label="Lng" value={tooltip.lng.toFixed(2)} mono />
            </dl>
            <p className="mt-4 text-sm leading-6 text-ink-soft">{tooltip.description}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">Select a node on the map.</p>
        )}
        <div className="mt-6 border-t border-[#ddd4c4] pt-4">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal">Lanes</p>
          <ul className="mt-3 grid gap-2">
            {state.shippingRoutes.map((route) => (
              <li
                key={route.id}
                className={`rounded-lg border border-[#ddd4c4] border-l-4 bg-[#f7f3ea] px-3 py-2 ${routeTone(route.status)}`}
              >
                <p className="text-sm font-medium">{route.label}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-soft">
                  {route.status} · {route.toCountry} · {route.cargo}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-4">
          <Badge className={riskTone(state.risk)}>Desk risk {state.risk}</Badge>
        </div>
      </aside>
    </div>
  );
}

function haloFill(node: MapNode, state: GameState): string {
  if (node.type === "threat" || node.status === "embargoed" || node.status === "hostile") {
    return "#c45b52";
  }
  if (
    node.type === "player" ||
    node.type === "hq" ||
    state.countriesControlled.some((country) => namesMatch(country, node.country))
  ) {
    return "#0f6e6b";
  }
  return "#a67c2d";
}

function markerOrder(node: MapNode): number {
  if (node.type === "player") return 4;
  if (node.type === "hq") return 3;
  if (node.type === "threat") return 2;
  return 1;
}

function spreadNodes(
  items: { node: MapNode; x: number; y: number }[],
): { node: MapNode; x: number; y: number; labelY: number }[] {
  const placed = items.map((item) => ({ ...item, labelY: 18 }));
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      const dx = placed[j].x - placed[i].x;
      const dy = placed[j].y - placed[i].y;
      if (Math.hypot(dx, dy) < 16) {
        placed[j].x += 14;
        placed[j].y += 10;
        placed[i].labelY = -12;
        placed[j].labelY = 20;
      }
    }
  }
  return placed;
}

function Marker({ node, scale }: { node: MapNode; scale: number }) {
  const threatened =
    node.type === "threat" || node.status === "hostile" || node.status === "embargoed";
  const fill = threatened
    ? "#9f3a3a"
    : node.status === "frozen"
      ? "#cfc6b6"
      : node.type === "player"
        ? "#0f6e6b"
        : node.type === "hq"
          ? "#12202b"
          : node.type === "hub"
            ? "#fffdf8"
            : "#a67c2d";
  const stroke = threatened ? "#9f3a3a" : node.type === "hub" ? "#0f6e6b" : "#12202b";
  const ring =
    node.status === "building" ? (
      <circle r={9 / scale} fill="none" stroke="#a67c2d" strokeWidth={1.2 / scale} strokeDasharray="2 2" />
    ) : threatened ? (
      <circle r={10 / scale} fill="none" stroke="#9f3a3a" strokeWidth={1.1 / scale} strokeDasharray="3 2" />
    ) : null;

  if (node.type === "threat") {
    return (
      <g>
        {ring}
        <path d={markerPath("threat", scale) ?? ""} fill={fill} stroke={stroke} strokeWidth={1.2 / scale} />
      </g>
    );
  }
  if (node.type === "hq") {
    const s = 5 / scale;
    return (
      <g>
        {ring}
        <rect x={-s} y={-s} width={s * 2} height={s * 2} fill={fill} stroke="#a67c2d" strokeWidth={1.4 / scale} />
      </g>
    );
  }
  if (node.type === "factory" || node.type === "hub") {
    const s = 5 / scale;
    return (
      <g>
        {ring}
        <rect
          x={-s}
          y={-s}
          width={s * 2}
          height={s * 2}
          transform="rotate(45)"
          fill={fill}
          stroke={stroke}
          strokeWidth={1.2 / scale}
        />
      </g>
    );
  }
  return (
    <g>
      {ring}
      <circle
        r={(node.status === "building" ? 5.5 : 6) / scale}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.2 / scale}
      />
    </g>
  );
}

function Legend({ swatch, color, label }: { swatch: string; color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`font-mono ${color}`}>{swatch}</span>
      {label}
    </span>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-[#efeae0] py-1">
      <dt className="text-ink-soft">{label}</dt>
      <dd className={mono ? "font-mono" : ""}>{value}</dd>
    </div>
  );
}
