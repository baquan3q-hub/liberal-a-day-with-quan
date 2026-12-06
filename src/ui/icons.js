// Simple role icons (24x24 viewBox, stroke = currentColor).
const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS = {
  parent: S('<circle cx="9" cy="7" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2"/><circle cx="17.5" cy="10" r="2.2"/><path d="M15.5 21v-1.5a4 4 0 0 1 6 -3.4"/>'),
  bus: S('<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>'),
  office: S('<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-5h6v5M9 10h.01M15 10h.01M12 10h.01"/>'),
  teacher: S('<rect x="3" y="3" width="18" height="12" rx="1.5"/><path d="M7 21l3-6M17 21l-3-6M7 8h6M7 11h9"/>'),
  canteen: S('<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>'),
  health: S('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  check: S('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  student: S('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>'),
  counsellor: S('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M12 15.5l-2.6-2.5a1.7 1.7 0 0 1 2.6-2.2 1.7 1.7 0 0 1 2.6 2.2z"/>'),
  ff: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5l8.5 6.5L3 18.5zM12.5 5.5L21 12l-8.5 6.5z"/></svg>',
};

// Notice types and attachments (flying icons, chips, notice feed). Generic glyphs, no brand logos.
export const KINDS = {
  photo:   { label: 'Photos',      color: '#E67E22', icon: S('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>') },
  file:    { label: 'PDF · Word · Excel', color: '#1A73E8', icon: S('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>') },
  link:    { label: 'Link',        color: '#8E44AD', icon: S('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>') },
  fanpage: { label: 'Fanpage post', color: '#0B1953', icon: S('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18"/><rect x="6" y="11" width="5" height="5" rx="1"/><path d="M14 12h4M14 15h4"/>') },
  survey:  { label: 'Survey',      color: '#16A085', icon: S('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8 10l1.5 1.5L12 9M8 16l1.5 1.5L12 15M14 10.5h2.5M14 16.5h2.5"/>') },
  fee:     { label: 'Fee · QR',    color: '#27AE60', icon: S('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>') },
  uniform: { label: 'Uniform',     color: '#D35400', icon: S('<path d="M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>') },
  club:    { label: 'Club',        color: '#C0392B', icon: S('<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 3-1.5 4.5h-5L8 10.5z"/><path d="M12 3v4.5M16 10.5l4.5-1.5M14.5 15l2.5 4M9.5 15L7 19M8 10.5L3.5 9"/>') },
  menu:    { label: 'Menu',        color: '#F39C12', icon: S('<path d="M3 12h18a9 7 0 0 1-18 0z"/><path d="M8 21h8M14 3l-3 7M19 4l-6 6"/>') },
};
