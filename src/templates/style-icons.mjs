// Line icons for the "Shop by style" rail (one per category slug). 48×48 grid, drawn with a thin stroke so they
// match the site's other icons. A category can pick an icon with "icon" in products.json; unknown ones get the hanger.
const PATHS = {
  // all pieces: a hanger
  all: '<path d="M21 12.5a3 3 0 1 1 3 3c-.8 0-1.5.6-1.5 1.4v1.6"/><path d="M22.5 18.5 7.6 30.8a2 2 0 0 0 1.3 3.5h30.2a2 2 0 0 0 1.3-3.5L25.5 18.5a2.3 2.3 0 0 0-3 0Z"/>',
  // anarkali: fitted bodice, long sleeves, flared floor-length skirt with gathers
  anarkali: '<path d="M20 6.5c1 2 2.4 3 4 3s3-1 4-3"/><path d="M20 6.5 16 8.3l1.8 10.2M28 6.5l4 1.8-1.8 10.2"/><path d="M16 8.3 12.4 11 11 25M32 8.3l3.6 2.7L37 25"/><path d="M17.8 18.5h12.4L40 42H8l9.8-23.5Z"/><path d="M21.5 18.5 18 42M26.5 18.5 30 42M24 18.5V42"/>',
  // lehenga: short blouse, bare waist, wide skirt with a border, dupatta over one shoulder
  lehenga: '<path d="M19.5 6.5c1.1 1.8 2.6 2.7 4.5 2.7s3.4-.9 4.5-2.7"/><path d="M19.5 6.5 15.8 8.6l1.6 6.9h13.2l1.6-6.9-3.7-2.1"/><path d="M17.4 19.5h13.2L40 42H8l9.4-22.5Z"/><path d="M9.3 38.8h29.4"/><path d="M28.5 6.5c-2.5 9-7.2 17-14.6 24"/>',
  // co-ord sets: a cropped top over matching straight trousers
  'coord-sets': '<path d="M19.5 5.5c1.1 1.7 2.6 2.5 4.5 2.5s3.4-.8 4.5-2.5"/><path d="M19.5 5.5 15 7.8l1.6 5.2 2.4-1V19h10v-7l2.4 1L33 7.8l-4.5-2.3"/><path d="M18 23h12l1.6 19h-5.8L24 29.5 22.2 42h-5.8L18 23Z"/>',
  // indo western: long tunic with a front slit and placket, over slim trousers
  indowestern: '<path d="M20.5 5.5c.9 1.7 2.1 2.6 3.5 2.6s2.6-.9 3.5-2.6"/><path d="M20.5 5.5 16.2 7.4 15.4 33H22l2-4 2 4h6.6l-.8-25.6-4.3-1.9"/><path d="M16.2 7.4 13 17.5l2.6.8M31.8 7.4 35 17.5l-2.6.8"/><path d="M24 8.1V29"/><path d="M18.4 33l-.6 9h3.6l1-9M29.6 33l.6 9h-3.6l-1-9"/>',
  // draped saree: short blouse, slim floor-length drape with front pleats, pallu across the body and down from the shoulder
  'draped-saree': '<path d="M20 6.5c1.1 1.7 2.5 2.5 4 2.5s2.9-.8 4-2.5"/><path d="M20 6.5 16.5 8.4l1.5 7.1h12l1.5-7.1L28 6.5"/><path d="M18 19.5h12l2.6 22.5H15.4L18 19.5Z"/><path d="M21.6 31.5 21 42M24 31.5V42M26.4 31.5 27 42"/><path d="M16.5 8.4 31 24.5"/><path d="M16.5 8.4c-2.6 7.5-3.6 15.5-3.2 24.5"/>',
  // draped skirt: strappy corset top over a long skirt with a cascading front drape
  'draped-skirt': '<path d="M19.5 5.5v4.2M28.5 5.5v4.2"/><path d="M18 9.7c2 1.7 4 2.3 6 1.1 2 1.2 4 .6 6-1.1l.6 8.8-6.6 2-6.6-2L18 9.7Z"/><path d="M17.6 20.5h12.8L32 42H16l1.6-21.5Z"/><path d="M24 22.5c-2.4 3.5 2.4 5.5 0 9s2.4 5.5 0 9"/><path d="M20.5 26 19.5 42M27.5 26l1 16"/>',
  // founders favourite: a star with a small sparkle
  'founders-favourite': '<path d="m24 9 4.3 8.8 9.7 1.4-7 6.9 1.6 9.7L24 31.2l-8.6 4.6 1.6-9.7-7-6.9 9.7-1.4L24 9Z"/><path d="M38 33v6M35 36h6"/>',
};

export function styleIcon(name, cls = 'h-10 w-10') {
  return `<svg class="${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || PATHS.all}</svg>`;
}
export const STYLE_ICONS = Object.keys(PATHS);
