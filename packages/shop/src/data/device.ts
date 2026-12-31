const KEY = "plaspool:device";
const YEAR_S = 365 * 24 * 60 * 60;
const ID = /^[A-Za-z0-9_-]{16,64}$/;

/** Kept in two places, so clearing one does not make this a new device. */
function deviceId(): string {
  let id: string | null = null;
  try {
    id = window.localStorage.getItem(KEY);
  } catch {
    /* storage is off */
  }
  id ??= document.cookie.match(/(?:^|; )plaspool_device=([^;]+)/)?.[1] ?? null;
  if (!id || !ID.test(id)) id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    /* the cookie still holds it */
  }
  document.cookie = `plaspool_device=${id}; Max-Age=${YEAR_S}; Path=/; SameSite=Lax; Secure`;
  return id;
}

function graphics(): string {
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  } catch {
    return "";
  }
}

/**
 * Read only for people using or sharing an affiliate link. `browser` is the kind of device, which
 * many people share, so the API never refuses anybody on it alone.
 */
export function readDevice(): { id: string; browser: string } {
  const { width, height, colorDepth } = window.screen;
  const { hardwareConcurrency, language, userAgent } = navigator;
  const browser = [
    userAgent.replace(/[\d.]+/g, ""),
    [width, height].sort((a, b) => a - b).join("x"),
    colorDepth,
    window.devicePixelRatio,
    hardwareConcurrency,
    language,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    graphics(),
  ].join("|");
  return { id: deviceId(), browser: browser.slice(0, 600) };
}
