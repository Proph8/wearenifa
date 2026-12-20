/** Choices shared by the CMS fields and the site. Plain data: safe to import anywhere. */

export const POST_KINDS = [
  { label: "Essay", value: "essay" },
  { label: "Article", value: "article" },
  { label: "Blog post", value: "blog" },
  { label: "Poem", value: "poem" },
  { label: "Photos", value: "photos" },
  { label: "Note", value: "note" },
] as const;

export const LANGUAGES = [
  { label: "English", value: "en" },
  { label: "Malayalam", value: "ml" },
] as const;

export const ACCENTS = [
  { label: "Cobalt", value: "cobalt" },
  { label: "Fern", value: "fern" },
  { label: "Ocean", value: "ocean" },
  { label: "Amber", value: "amber" },
] as const;

export const TONES = [
  { label: "Light (paper)", value: "light" },
  { label: "Dark (graphite)", value: "dark" },
] as const;

export const PHOTO_PLACES = [
  { label: "Photos that pass under the names (black and white)", value: "places" },
  { label: "The changing frame (colour)", value: "frame" },
] as const;

/**
 * A member's page lives at /<slug>, beside the site's own routes. These words are taken, so no
 * member can be given one of them.
 */
export const RESERVED_SLUGS = new Set([
  "admin", "api", "posts", "preview", "keystatic", "sign-in", "media",
  "sitemap.xml", "robots.txt", "icon", "favicon.ico", "opengraph-image", "_next",
]);

/** Collection and global slugs: the admin URLs, the MCP tool names and the API paths. */
export const MEMBERS = "members";
export const POSTS = "posts";
export const PROJECTS = "projects";
export const MEDIA = "media";
export const FAMILY = "family";
