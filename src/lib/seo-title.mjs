// Single source for page titles. Used by Head.astro (<title>, og:title) and
// scripts/build-og.mjs (preview image text) so the two cannot drift.

const PROJECT_NAMES = {
  noctalia: 'Noctalia Shell',
};

/**
 * @param {string} pathname site route, e.g. "/noctalia/configuration/"
 * @param {string} pageTitle the page's own title
 * @returns {{ title: string, site: string }} rendered as `${title} | ${site}`
 */
export function seoTitleParts(pathname, pageTitle) {
  const first = pathname.replace(/^\/+/, '').split('/', 1)[0];
  const name = PROJECT_NAMES[first];
  return { title: pageTitle, site: name ? `${name} Docs` : 'Noctalia Docs' };
}

/** @param {string} pathname @param {string} pageTitle */
export function seoTitle(pathname, pageTitle) {
  const { title, site } = seoTitleParts(pathname, pageTitle);
  return `${title} | ${site}`;
}
