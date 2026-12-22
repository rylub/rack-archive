/** The Rack Archive mark: a coat hanger that is also the A in Archive. Drawn on a 512 grid. */
export const MARK_PATHS = [
  "M224 140a32 32 0 1 1 46 28c-10 5-14 12-14 24v14", // hook
  "M122 388 256 206 390 388", // shoulders
  "M174 318H338", // bar
];
export const MARK_STROKE = 26;

/** The mark in ivory on ink, as an app icon. */
export const markIcon = (stroke = MARK_STROKE) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1a1917"/><g fill="none" stroke="#f4f0e8" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${MARK_PATHS.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`;
