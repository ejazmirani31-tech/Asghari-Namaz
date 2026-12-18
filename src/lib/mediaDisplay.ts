// Saved image display settings for Namaz learning pictures.
// Fit mode shows the full picture without any crop. Crop mode uses the saved
// zoom and offset to choose the visible area of the fixed picture frame.

export type ImageDisplayValues = {
  displayMode: "fit" | "crop";
  zoom: number;
  offsetX: number;
  offsetY: number;
};

export const FIT_DISPLAY: ImageDisplayValues = {
  displayMode: "fit",
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

function numberIn(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

export function normalizeImageDisplay(input: any, fallback: ImageDisplayValues = FIT_DISPLAY): ImageDisplayValues {
  const source = input && typeof input === "object" ? input : {};
  const mode = source.displayMode === "crop" ? "crop" : source.displayMode === "fit" ? "fit" : fallback.displayMode;
  return {
    displayMode: mode,
    zoom: numberIn(source.zoom, 1, 4, fallback.zoom),
    offsetX: numberIn(source.offsetX, -100, 100, fallback.offsetX),
    offsetY: numberIn(source.offsetY, -100, 100, fallback.offsetY),
  };
}

export function imageDisplayStyle(media: any): {
  objectFit: "contain" | "cover";
  objectPosition?: string;
  transform?: string;
  transformOrigin?: string;
} {
  const values = normalizeImageDisplay(media);
  if (values.displayMode !== "crop") {
    return { objectFit: "contain", objectPosition: "center" };
  }
  return {
    objectFit: "cover",
    objectPosition: "center",
    transformOrigin: "center center",
    transform: `translate(${values.offsetX}%, ${values.offsetY}%) scale(${values.zoom})`,
  };
}

// Crop panning stays inside the picture: at zoom 1 there is no pan, and at
// zoom 2 the admin can move the picture by 50% of the frame in each direction.
export function clampCropOffset(value: number, zoom: number) {
  const limit = Math.max(0, (Math.max(1, zoom) - 1) * 50);
  const clamped = Math.round(Math.min(limit, Math.max(-limit, value)) * 100) / 100;
  return clamped;
}
