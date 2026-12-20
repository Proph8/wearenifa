// Bump the directory when artwork changes. Production caches these objects immutably.
export const directory = "brand/v1";
export const files = {
  "nifa.png": "image/png",
  "favicon.ico": "image/x-icon",
  "icon.svg": "image/svg+xml",
  "apple-icon.png": "image/png",
};

export function brandUrl(file) {
  const origin = process.env.VERCEL_ENV === "production" ? process.env.R2_PUBLIC_URL?.replace(/\/$/, "") : "";
  return `${origin || ""}/${directory}/${file}`;
}
