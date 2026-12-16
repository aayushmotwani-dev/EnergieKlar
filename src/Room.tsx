import { useEffect, useRef, useState } from "react";
import { useLocale } from "./locale";
import { appliances, isApplianceMessage, type ApplianceId } from "./energy";
import geometry from "./room.json";
import "./room.css";

// Software depth buffer for the self-contained file. The mesh, camera and hit IDs
// are shared with the WebGL build. Render only after a selection or angle change.
function paint(
  canvas: HTMLCanvasElement,
  yaw: number,
  active: ApplianceId | null,
) {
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
  geometry.parts.forEach(({ id, faces: f }, index) => {
    const chosen = id === active;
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
          buffer[px] = chosen ? f[k + 9] * 0.66 + 35 : f[k + 9];
          buffer[px + 1] = chosen ? f[k + 10] * 0.66 + 87 : f[k + 10];
          buffer[px + 2] = chosen ? f[k + 11] * 0.66 + 56 : f[k + 11];
          buffer[px + 3] = 255;
        }
    }
  });
  ctx.putImageData(pixels, 0, 0);
  return (x: number, y: number) => {
    const rect = canvas.getBoundingClientRect();
    const index =
      hit[
        Math.floor(((y - rect.top) / rect.height) * H) * W +
          Math.floor(((x - rect.left) / rect.width) * W)
      ];
    return geometry.parts[index]?.id;
  };
}
export default function Room({
  id,
  pick,
  compact = false,
  hint,
  dismiss,
}: {
  compact?: boolean;
  hint: boolean;
  dismiss: () => void;
  id: ApplianceId | null;
  pick: (v: ApplianceId) => void;
}) {
  const { t, lang, device } = useLocale();
  const [angle, turn] = useState(19),
    [visible, reveal] = useState(!compact),
    [canvasFailed, setCanvasFailed] = useState(false),
    [portable, setPortable] = useState(false),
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
  const canTry =
    !compact &&
    !portable &&
    location.protocol !== "file:" &&
    new URLSearchParams(location.search).get("unity") === "1";
  useEffect(() => {
    if (!visible || !canvas.current || engine === "unity" || canvasFailed)
      return;
    try {
      lookup.current = paint(canvas.current, angle, id);
    } catch {
      // Some browsers refuse canvas allocation or pixel access under memory pressure.
      lookup.current = null;
    }
    if (!lookup.current) setCanvasFailed(true);
  }, [visible, angle, id, engine, canvasFailed]);
  useEffect(() => {
    if (!canTry) return;
    let valid = true;
    mode("loading");
    function receive(ev: MessageEvent) {
      if (
        !valid ||
        ev.origin !== location.origin ||
        !frame.current ||
        ev.source !== frame.current.contentWindow
      )
        return;
      if (isApplianceMessage(ev.data)) pick(ev.data.id);
      if (ev.data?.type === "ek:ready") {
        clearTimeout(timer);
        mode("unity");
      }
      if (ev.data?.type === "ek:error") {
        clearTimeout(timer);
        mode("failed");
      }
    }
    const timer = window.setTimeout(() => mode("failed"), 45000);
    window.addEventListener("message", receive);
    return () => {
      valid = false;
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [canTry, pick]);
  useEffect(() => {
    if (engine === "unity")
      frame.current?.contentWindow?.postMessage(
        { type: "ek:state", id, angle, lang },
        location.origin,
      );
  }, [engine, id, angle, lang]);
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
          width="1200"
          height="700"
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
            const target = lookup.current?.(e.clientX, e.clientY);
            const match = appliances.find((a) => a.id === target);
            if (match) {
              dismiss();
              pick(match.id);
            }
          }}
        />
        {hint && !compact && (
          <span className="roomHint">
            {t("Gerät anklicken", "Click an appliance")}
          </span>
        )}
        {canTry && engine !== "failed" && (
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
          {canTry && (engine === "loading" || engine === "unity") && (
            <button
              type="button"
              className="textbtn"
              onClick={() => {
                setPortable(true);
                mode("local");
              }}
            >
              {t("Ohne Unity fortfahren", "Continue without Unity")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
