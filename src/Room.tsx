import { useEffect, useRef, useState } from "react";
import { useLocale } from "./locale";
import {
  appliances,
  isApplianceMessage,
  isHoverMessage,
  type Uses,
  type ApplianceId,
} from "./energy";
import geometry from "./room.json";
import "./room.css";

// Cache geometry and visibility until the camera or backing size changes.
function paint(canvas: HTMLCanvasElement, yaw: number) {
  const W = canvas.width,
    H = canvas.height,
    ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const pixels = ctx.createImageData(W, H),
    buffer = pixels.data;
  const depth = new Float32Array(W * H).fill(-Infinity),
    hit = new Uint8Array(W * H);
  const sin = Math.sin,
    cos = Math.cos,
    rad = Math.PI / 180,
    t = yaw * rad,
    p = 23 * rad;
  const scale = Math.min(H / 6.84, W / 10.5);
  function project(x: number, y: number, z: number) {
    const front = x * sin(t) - z * cos(t);
    return [
      W / 2 + (x * cos(t) + z * sin(t)) * scale,
      H / 2 - ((y - 1.42) * cos(p) - front * sin(p)) * scale,
      front * cos(p) + (y - 1.42) * sin(p),
    ];
  }
  geometry.parts.forEach(({ faces: f }, index) => {
    for (let k = 0; k < f.length; k += 12) {
      const [x, y, z] = project(f[k], f[k + 1], f[k + 2]),
        [a, b, c] = project(f[k + 3], f[k + 4], f[k + 5]),
        [d, e, g] = project(f[k + 6], f[k + 7], f[k + 8]);
      const den = (b - e) * (x - d) + (d - a) * (y - e);
      if (Math.abs(den) < 0.00001) continue;
      const l = Math.max(0, Math.ceil(Math.min(x, a, d))),
        r = Math.min(W - 1, Math.floor(Math.max(x, a, d)));
      const top = Math.max(0, Math.ceil(Math.min(y, b, e))),
        bottom = Math.min(H - 1, Math.floor(Math.max(y, b, e)));
      for (let j = top; j <= bottom; j++)
        for (let i = l; i <= r; i++) {
          const u = ((b - e) * (i - d) + (d - a) * (j - e)) / den,
            v = ((e - y) * (i - d) + (x - d) * (j - e)) / den,
            w = 1 - u - v;
          if (u < -0.00001 || v < -0.00001 || w < -0.00001) continue;
          const at = j * W + i,
            h = z * u + c * v + g * w;
          if (h < depth[at]) continue;
          depth[at] = h;
          hit[at] = index;
          const px = at * 4;
          buffer[px] = f[k + 9];
          buffer[px + 1] = f[k + 10];
          buffer[px + 2] = f[k + 11];
          buffer[px + 3] = 255;
        }
    }
  });

  const frame = ctx.createImageData(W, H);
  const ids = geometry.parts.map(
    (part) => appliances.find((a) => a.id === part.id)?.id ?? null,
  );
  const edges: number[][] = ids.map(() => []);
  const positions: number[][] = ids.map(() => []);
  for (let i = 0; i < hit.length; i++) {
    const n = hit[i];
    if (!ids[n]) continue;
    positions[n].push(i);
    if (
      hit[i - 1] !== n ||
      hit[i + 1] !== n ||
      hit[i - W] !== n ||
      hit[i + W] !== n
    )
      edges[n].push(i);
  }
  return {
    at(x: number, y: number) {
      const r = canvas.getBoundingClientRect();
      if (
        !r.width ||
        !r.height ||
        x < r.left ||
        x > r.right ||
        y < r.top ||
        y > r.bottom
      )
        return null;
      const col = Math.max(
        0,
        Math.min(W - 1, Math.floor(((x - r.left) * W) / r.width)),
      );
      const row = Math.max(
        0,
        Math.min(H - 1, Math.floor(((y - r.top) * H) / r.height)),
      );
      return ids[hit[row * W + col]];
    },
    draw(active: ApplianceId | null, hover: ApplianceId | null) {
      const out = frame.data;
      out.set(buffer);
      const scale = W / Math.max(1, canvas.getBoundingClientRect().width);
      ids.forEach((id, n) => {
        if (!id || (id !== active && id !== hover)) return;
        const chosen = id === active;
        for (const i of positions[n]) {
          for (let c = 0; c < 3; c++) {
            const j = 4 * i + c;
            if (chosen) out[j] = buffer[j] * 0.42 + [31, 230, 156][c] * 0.58;
            if (id === hover)
              out[j] = out[j] * 0.62 + [204, 255, 222][c] * 0.38;
          }
        }
        // The white keyline keeps the dark green legible against dark furnishings.
        for (const rim of [1, 0]) {
          const radius = Math.max(
            1,
            Math.round((chosen ? 2 : 1) * scale) +
              rim * Math.max(1, Math.round(scale * 0.65)),
          );
          for (const i of edges[n]) {
            const x = i % W,
              y = (i - x) / W;
            for (let dy = -radius; dy <= radius; dy++) {
              const dx = Math.floor(Math.sqrt(radius * radius - dy * dy));
              if (y + dy < 0 || y + dy >= H) continue;
              for (
                let xx = Math.max(0, x - dx);
                xx <= Math.min(W - 1, x + dx);
                xx++
              ) {
                const j = 4 * ((y + dy) * W + xx);
                out[j] = rim ? 255 : 0;
                out[j + 1] = rim ? 255 : 74;
                out[j + 2] = rim ? 255 : 54;
                out[j + 3] = 255;
              }
            }
          }
        }
      });
      ctx.putImageData(frame, 0, 0);
    },
  };
}
// The deployed site marks its page when it ships the Unity player.
const unityAvailable = () => {
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  return (
    "unity" in document.documentElement.dataset &&
    location.protocol !== "file:" &&
    (deviceMemory === undefined || deviceMemory > 2)
  );
};
export default function Room({
  id,
  pick,
  compact = false,
  uses,
  keyboard = null,
  hint,
  dismiss,
}: {
  compact?: boolean;
  uses: Uses;
  keyboard?: ApplianceId | null;
  hint: boolean;
  dismiss: () => void;
  id: ApplianceId | null;
  pick: (v: ApplianceId) => void;
}) {
  const { t, lang, device, decimal } = useLocale();
  const [angle, turn] = useState(19),
    [visible, reveal] = useState(!compact),
    [canvasFailed, setCanvasFailed] = useState(false),
    [canTry, setTry] = useState(
      () =>
        !compact &&
        unityAvailable() &&
        new URLSearchParams(location.search).get("unity") === "1",
    ),
    [engine, mode] = useState<"local" | "loading" | "unity" | "failed">(
      "local",
    );
  const canvas = useRef<HTMLCanvasElement>(null),
    frame = useRef<HTMLIFrameElement>(null);
  const lookup = useRef<ReturnType<typeof paint> | null>(null);
  const view = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!compact || !view.current) return;
    let first = 0,
      second = 0;
    const schedule = () => {
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => reveal(true));
      });
    };
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer?.disconnect();
          schedule();
        }
      });
      observer.observe(view.current);
    } else schedule();
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [compact]);

  const [hover, setHover] = useState<ApplianceId | null>(null);
  const [size, resize] = useState(0);
  const tip = useRef<HTMLSpanElement>(null);
  const pending = useRef(0);
  function clear() {
    cancelAnimationFrame(pending.current);
    pending.current = 0;
    setHover(null);
  }
  function move(x: number, y: number, unity = false) {
    if (!view.current) return;
    const r = view.current.getBoundingClientRect();
    if (tip.current) {
      tip.current.style.left =
        Math.max(
          4,
          Math.min(x - r.left + 12, r.width - tip.current.offsetWidth - 4),
        ) + "px";
      tip.current.style.top =
        Math.max(
          3,
          Math.min(y - r.top + 12, r.height - tip.current.offsetHeight - 3),
        ) + "px";
    }
    if (!unity) setHover(lookup.current?.at(x, y) ?? null);
  }
  useEffect(() => {
    const el = view.current;
    if (!el || !visible) return;
    const fit = () =>
      resize(
        Math.min(
          2400,
          Math.max(
            600,
            Math.round(
              el.clientWidth * Math.max(2, window.devicePixelRatio || 1),
            ),
          ),
        ),
      );
    fit();
    const ro =
      typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", fit);
      cancelAnimationFrame(pending.current);
    };
  }, [visible]);
  const over = hover ?? keyboard;
  const local = engine !== "unity";
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  useEffect(() => {
    if (engine !== "unity") return;
    const sync = () => setTheme(document.documentElement.dataset.theme);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    sync();
    return () => observer.disconnect();
  }, [engine]);
  useEffect(() => {
    if (!local) {
      clear();
      lookup.current = null;
      return;
    }
    if (!size || !canvas.current || canvasFailed) return;
    try {
      lookup.current = paint(canvas.current, angle);
    } catch {
      // Some browsers refuse canvas allocation or pixel access under memory pressure.
      lookup.current = null;
    }
    if (!lookup.current) setCanvasFailed(true);
    clear();
  }, [size, angle, local, canvasFailed]);
  useEffect(() => {
    if (!local || canvasFailed || !size) return;
    try {
      lookup.current?.draw(id, over);
    } catch {
      setCanvasFailed(true);
    }
  }, [size, angle, local, canvasFailed, id, over]);
  useEffect(() => {
    if (!hover || !tip.current || !view.current) return;
    const el = tip.current;
    el.style.left =
      Math.max(
        4,
        Math.min(el.offsetLeft, view.current.clientWidth - el.offsetWidth - 4),
      ) + "px";
    el.style.top =
      Math.max(
        3,
        Math.min(el.offsetTop, view.current.clientHeight - el.offsetHeight - 3),
      ) + "px";
  }, [hover, lang, size]);

  useEffect(() => {
    if (!canTry) return;
    let valid = true;
    mode("loading");
    const fail = () => {
      mode("failed");
      setTry(false);
    };
    function receive(ev: MessageEvent) {
      if (
        !valid ||
        ev.origin !== location.origin ||
        !frame.current ||
        ev.source !== frame.current.contentWindow
      )
        return;
      if (isApplianceMessage(ev.data)) {
        dismiss();
        pick(ev.data.id);
      }
      if (isHoverMessage(ev.data)) {
        setHover(ev.data.id);
        if (ev.data.id) dismiss();
      }
      if (ev.data?.type === "ek:ready" && Object.keys(ev.data).length === 1) {
        clearTimeout(timer);
        mode("unity");
      }
      if (ev.data?.type === "ek:error" && Object.keys(ev.data).length === 1) {
        fail();
      }
    }
    // The local view stays usable meanwhile, so slow connections get time.
    const timer = window.setTimeout(fail, 180000);
    window.addEventListener("message", receive);
    return () => {
      valid = false;
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [canTry, pick]);
  useEffect(() => {
    if (engine !== "unity") return;
    frame.current?.contentWindow?.postMessage(
      {
        type: "ek:state",
        version: 1,
        id,
        angle,
        lang,
        keyboard,
        theme: theme === "dark" ? "dark" : "light",
      },
      location.origin,
    );

    const child = frame.current?.contentDocument?.defaultView;
    const track = (e: PointerEvent) => {
      if (!frame.current) return;
      const r = frame.current.getBoundingClientRect();
      move(r.left + e.clientX, r.top + e.clientY, true);
    };
    child?.addEventListener("pointermove", track);
    return () => {
      child?.removeEventListener("pointermove", track);
    };
  }, [engine, id, angle, lang, keyboard, theme]);
  const item = appliances.find((a) => a.id === hover);

  const label = id ? device(id) : t("Ihre Wohnung", "Your apartment");
  return (
    <div className="ekRoom">
      <div
        ref={view}
        className="roomView"
        onPointerMove={dismiss}
        onPointerDown={dismiss}
        hidden={canvasFailed && engine !== "unity"}
      >
        <canvas
          ref={canvas}
          width={size || 12}
          height={size ? Math.round((size * 7) / 12) : 7}
          style={{ cursor: hover ? "pointer" : "default" }}
          onPointerLeave={clear}
          onPointerCancel={clear}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse" && e.pointerType !== "pen") {
              clear();
              return;
            }
            const { clientX, clientY } = e;
            cancelAnimationFrame(pending.current);
            pending.current = requestAnimationFrame(() =>
              move(clientX, clientY),
            );
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "touch") clear();
          }}
          aria-label={
            compact
              ? label
              : t(
                  "3D-Wohnung. Ausgewählt: ",
                  "3D apartment. Selected appliance: ",
                ) +
                label +
                t(
                  ". Alternativ die Gerätetasten unter der Wohnung verwenden.",
                  ". You can also use the appliance buttons below the apartment.",
                )
          }
          onClick={(e) => {
            const target = lookup.current?.at(e.clientX, e.clientY);
            if (target) {
              dismiss();
              pick(target);
            }
          }}
        />
        <span ref={tip} role="tooltip" className="roomTip" hidden={!item}>
          {item && (
            <>
              {device(item.id)} · {decimal(item.kwhPerUse * uses[item.id])} kWh{" "}
              {t("/ Woche", "/ week")}
            </>
          )}
        </span>
        {hint && !compact && (
          <span className="roomHint">
            {t("Gerät anklicken", "Click an appliance")}
          </span>
        )}
        {canTry && (
          <iframe
            ref={frame}
            title={t("Unity · Wohnung", "Unity · Apartment")}
            style={{
              visibility: engine === "unity" ? "visible" : "hidden",
            }}
            src="./Room/host.html"
          />
        )}
      </div>
      {compact ? (
        <p>
          {canvasFailed
            ? t("3D-Ansicht nicht verfügbar", "3D view unavailable")
            : t("Klicken Sie auf ein Gerät", "Click an appliance")}
        </p>
      ) : (
        <>
          {unityAvailable() && (
            <div
              className="toggle roomEngine"
              role="group"
              aria-label={t("3D-Ansicht", "3D view")}
            >
              <button
                type="button"
                aria-pressed={!canTry}
                onClick={() => {
                  setTry(false);
                  mode("local");
                }}
              >
                {t("Lokale 3D-Ansicht", "Local 3D view")}
              </button>
              <button
                type="button"
                aria-pressed={canTry}
                onClick={() => setTry(true)}
              >
                Unity WebGL
              </button>
            </div>
          )}
          <div className="roomControls">
            <strong aria-live="polite">{label}</strong>
            {(!canvasFailed || engine === "unity") && (
              <label>
                {t("Blickwinkel", "Viewing angle")}{" "}
                <input
                  aria-label={t("Blickwinkel", "Viewing angle")}
                  type="range"
                  min="3"
                  max="33"
                  value={angle}
                  onChange={(e) => turn(Number(e.target.value))}
                />
              </label>
            )}
          </div>
          {canvasFailed && engine !== "unity" ? (
            <small role="status">
              {t(
                "Die 3D-Ansicht ist nicht verfügbar. Wählen Sie ein Gerät über die Tasten unten.",
                "3D view unavailable. Select an appliance using the buttons below.",
              )}
            </small>
          ) : (
            <small role="status">
              {engine === "loading"
                ? t("Unity lädt …", "Loading Unity…")
                : engine === "failed"
                  ? t(
                      "Unity nicht verfügbar. Lokale 3D-Ansicht aktiv.",
                      "Unity unavailable. Using the local 3D view.",
                    )
                  : engine === "unity"
                    ? "Unity WebGL"
                    : t("Lokale 3D-Ansicht", "Local 3D view")}{" "}
              {t(
                "· Gerät im Raum oder unten wählen.",
                "· Select an appliance in the room or below.",
              )}
            </small>
          )}
        </>
      )}
    </div>
  );
}
