const paths = {
  lock: '<rect x="4" y="10" width="16" height="12" rx="2" fill="currentColor"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><path d="M12 15v2" stroke="#181522"/>',
  brush:
    '<path fill="currentColor" d="M4 21c4 1 7-1 7-4a3 3 0 0 0-5-2c-2 1-1 4-4 5z"/><path stroke-width="3.4" d="M11 14 21 3"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  left: '<path stroke-width="4" d="m15 4-8 8 8 8"/>',
  right: '<path stroke-width="4" d="m9 4 8 8-8 8"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  exit: '<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>',
  sound:
    '<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="m16 9 6 6m0-6-6 6"/>',
  play: '<path fill="currentColor" d="M5 3l15 9-15 9z"/>',
  pause: '<path stroke-width="5.5" stroke-linecap="butt" d="M7.5 3v18m9-18v18"/>',
  fast: '<path stroke-width="3.6" d="m3 5 6 7-6 7m10-14 6 7-6 7"/>',
  book: '<path d="M12 6C8 3 6 4 2 4v15c4 0 6-1 10 2 4-3 6-2 10-2V4c-4 0-6-1-10 2zm0 0v15"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  heart:
    '<path stroke-width="1.5" fill="currentColor" d="M12 21C9 19 2 13 2 8a5.5 5.5 0 0 1 10-3A5.5 5.5 0 0 1 22 8c0 5-7 11-10 13z"/>',
  skull:
    '<path fill="currentColor" d="M3 11a9 9 0 0 1 18 0v4l-4 2v4H7v-4l-4-2Z"/><path stroke="#181522" stroke-width="4" d="m8 11 1 .5m7-.5-1 .5"/><path stroke="#181522" d="M10 19v3m4-3v3"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6-12v15"/>',
  magnet: '<path d="M3 3h6v10a3 3 0 0 0 6 0V3h6v10a9 9 0 0 1-18 0ZM3 8h6m6 0h6"/>',
  pulse: '<path d="M2 13h5L10 3l4 18 3-8h5"/>',
  disc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M5.5 12A6.5 6.5 0 0 1 12 5.5M18.5 12a6.5 6.5 0 0 1-6.5 6.5"/>',
  bolt: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
  shoe: '<path d="M3 6h5l1 3 4-2 3 5 5 3v4H3zm0 10h17M14 9l-3 2m5 1-3 2"/>',
  horn: '<path d="M2 9h6l12-5v15L8 14H2zm6 0v5m-4 1 2 6h4l-2-6"/>',
  retry: '<path d="M3 11a9 9 0 1 1 1 6M3 4v7h7"/>',
}
export const icon = (name) =>
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  paths[name] +
  '</svg>'
