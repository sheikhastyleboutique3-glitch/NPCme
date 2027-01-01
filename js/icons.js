/* NPCme icon system. One consistent set: 24×24 grid, 1.8 stroke, round caps/joins, currentColor.
   Usage in JS:   NPCME_ICON("cards")  -> "<svg …>…</svg>"
   Usage in HTML: <span data-icon="cards"></span>  (shell.js fills it; also works on buttons with data-i18n). */
(function () {
  var I = {
    // ui
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    play: { f: 1, d: '<path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2z"/>' },
    stop: { f: 1, d: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>' },
    rewind: { f: 1, d: '<path d="M11 6.6v10.8c0 .7-.8 1.1-1.3.7L3.4 12.7a.9.9 0 0 1 0-1.4l6.3-5.4c.5-.4 1.3 0 1.3.7zM20.5 6.6v10.8c0 .7-.8 1.1-1.3.7l-6.3-5.4a.9.9 0 0 1 0-1.4l6.3-5.4c.5-.4 1.3 0 1.3.7z"/>' },
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 19.5h14"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 19.5h14"/>',
    whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.700z"/><path d="M9 8.800c0 3.300 2.900 6.200 6.200 6.200l1-1.500-2.200-1.100-.900.900c-1.200-.500-2.100-1.400-2.600-2.600l.900-.900L10.300 7.600z"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a12 12 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10.500l6-3v9l-6-3z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>',
    clip: '<path d="M20 11.500l-8 8a5 5 0 01-7-7l8.500-8.500a3.400 3.400 0 014.800 4.800L10 17.200a1.700 1.700 0 01-2.400-2.400L15 7.400"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
    star: { f: 1, d: '<path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 16.7l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z"/>' },
    flame: { f: 1, d: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.6-2.4-5.9-3.8-7.7-.5 2-1.7 3.2-2.9 3.5.3-3-1-6.1-3.9-8.2.2 3.4-1.5 5.3-3 7.1C4.1 11.5 5 13.4 5 15.2 5 19.2 8 22 12 22z"/>' },
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.2l4.4-2.6c.3-.2.6 0 .6.4v8c0 .4-.3.6-.6.4L16 13.8"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    bolt: { f: 1, d: '<path d="M13.2 2.5L4.6 13.4c-.3.4 0 1 .5 1H11l-1 7.1c-.1.6.7.9 1 .4l8.4-10.9c.3-.4 0-1-.5-1H13l1.2-7c.1-.6-.7-.9-1-.5z"/>' },
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5.5a3 3 0 0 0 3 4.2M16 6h2.5a3 3 0 0 1-3 4.2M12 13v4M8.5 20.5h7M9.5 17h5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.5 2M9.5 2.5h5M19 6l1.5-1.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    progress: '<path d="M12 3a9 9 0 1 1-9 9"/><path d="M12 7v5l3 2"/>',
    gift: '<rect x="4" y="10" width="16" height="10.5" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13.5M12 7c-1.4-3-5-3.6-5-1.4C7 7 10 7 12 7zM12 7c1.4-3 5-3.6 5-1.4C17 7 14 7 12 7z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.6 9.3c-.5-.8-1.5-1.3-2.6-1.3-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.1 0-2.1-.5-2.6-1.3M12 6.3v1.7M12 16v1.7"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3.5"/><path d="M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8.5H6.5A2.5 2.5 0 0 1 4 6"/><circle cx="16.3" cy="14" r="1.3"/>',
    chart: '<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 2.5 5-6.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5-5-9.5 9"/>',
    scan: '<path d="M4 8.5V5a1 1 0 0 1 1-1h3.5M15.5 4H19a1 1 0 0 1 1 1v3.5M20 15.5V19a1 1 0 0 1-1 1h-3.5M8.5 20H5a1 1 0 0 1-1-1v-3.5M7 12h10"/>',
    user: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.6 18.4a6.5 6.5 0 0 1 10.8 0"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8v.5M12 17h.01"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1 0 1.6-.7 1.6-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10" cy="7.2" r="1.1"/><circle cx="14.5" cy="7.2" r="1.1"/><circle cx="17" cy="10.8" r="1.1"/>',
    rules: '<path d="M10.5 6H20M10.5 12H20M10.5 18H20M4 6l1.5 1.5L8.2 5M4 12l1.5 1.5L8.2 11M4 18l1.5 1.5L8.2 17"/>',
    vote: '<path d="M7 11l5-6 5 6M12 5v14"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 14.5L3 21M3 18l3 3M14.5 9.5L18 6V3h3v3l-3.5 3.5"/>',
    flip: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
    // site sections
    cards: '<rect x="8" y="4" width="12" height="16" rx="2"/><path d="M8 7.2L5.1 8.3a1.8 1.8 0 0 0-1 2.3l3 8.1"/><path d="M14 8.6l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z"/>',
    apps: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><circle cx="16.5" cy="16.5" r="3.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    map: '<path d="M9 4.5L3.5 6.8v13l5.5-2.3 6 2.5 5.5-2.3v-13L15 7z"/><path d="M9 4.5v13M15 7v12.5"/>',
    scroll: '<path d="M6 4h10.5A2.5 2.5 0 0 1 19 6.5V18"/><path d="M6 4a2 2 0 0 0-2 2v1.5h3M7 6v12a2.5 2.5 0 0 0 2.5 2.5H18a2 2 0 0 0 2-2V17h-8.5v1a2.5 2.5 0 0 1-2.5 2.5M10 9h5.5M10 12.5h5.5"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M18 8v6M15 11h6"/>',
    // card powers
    dormant: '<path d="M3 10.5c2.5 3.2 5.5 4.8 9 4.8s6.5-1.6 9-4.8M6.6 14.2l-1.4 2.6M12 15.4v3M17.4 14.2l1.4 2.6"/>',
    glitch: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/><rect x="10.3" y="10.3" width="3.4" height="3.4" rx=".6"/>',
    loop: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7"/>',
    signal: '<circle cx="12" cy="11" r="1.7"/><path d="M12 13v8M8.6 7.6a4.8 4.8 0 0 0 0 6.8M15.4 7.6a4.8 4.8 0 0 1 0 6.8M5.6 4.6a9 9 0 0 0 0 12.8M18.4 4.6a9 9 0 0 1 0 12.8"/>',
    backmask: '<path d="M3 12h1.5M6.5 8.5v7M10 5v14M13.5 8v8M17 10v4M20.5 11.3v1.4"/>',
    echo: '<circle cx="9" cy="7.5" r="3.5"/><path d="M2.8 20c0-3.6 2.8-6.5 6.2-6.5s6.2 2.9 6.2 6.5"/><circle cx="17.5" cy="10.2" r="2.4"/><path d="M15.8 14.6c.5-.2 1.1-.3 1.7-.3 2.5 0 4.3 2.1 4.3 4.8"/>',
    dreamer: '<path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/><path d="M17 2.8l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/>',
    architect: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    child: '<path d="M4 17.5l1.4-9.5 4.6 4.3L12 5.5l2 6.8 4.6-4.3 1.4 9.5z"/><path d="M4 20.5h16"/>',
    // roles & games
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    pen: '<path d="M15 4.5l4.5 4.5L8.5 20H4v-4.5z"/><path d="M13 6.5l4.5 4.5"/>',
    translate: '<path d="M4 5h8.5M8.2 3v2M5.6 5c.7 3 2.8 5.8 6 7.3M10.8 5c-.6 2.7-2.7 5.7-6.2 7.5M13 21l4-9 4 9M14.4 18h5.2"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.3a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
    heart: '<path d="M12 20s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.6 12 20 12 20z"/>',
    memory: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="currentColor"/>',
    wave: '<path d="M2 12c2 0 2-5 4-5s2 10 4 10 2-10 4-10 2 10 4 10 2-5 4-5"/>',
    book: '<path d="M4 19.5v-14A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 0 4 19.5 2.5 2.5 0 0 0 6.5 22H20M8 7h8M8 10.5h5"/>',
    journal: '<rect x="5.5" y="3" width="13" height="18" rx="2"/><path d="M9.5 7.5h5M9.5 11h5M5.5 7H3.5M5.5 12H3.5M5.5 17H3.5"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>',
    // media / case types
    music: '<path d="M9 18V5.5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16.5" r="2.5"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21"/>',
    tv: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 3l4 4 4-4"/>',
    scale: '<path d="M12 4v16M7.5 20h9M5 7h14M5 7l-3 6.2a3 3 0 0 0 6 0zM19 7l-3 6.2a3 3 0 0 0 6 0z"/>',
    flask: '<path d="M9 3h6M10 3v6.2L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.2V3M7.6 15h8.8"/>',
    brain: '<path d="M9.5 4.5A3 3 0 0 0 6.6 8 3 3 0 0 0 4.5 13a3 3 0 0 0 2.2 4.8A3 3 0 0 0 12 19.5V5.5a3 3 0 0 0-2.5-1zM14.5 4.5A3 3 0 0 1 17.4 8a3 3 0 0 1 2.1 5 3 3 0 0 1-2.2 4.8A3 3 0 0 1 12 19.5"/>',
    // brands (filled marks)
    x: { f: 1, d: '<path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/>' },
    telegram: { f: 1, d: '<path d="M21.4 4.3L2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.5c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.5c.3-1.3-.5-1.9-1.4-1.5zM9.6 14.2l8.6-5.4c.4-.3.8-.1.5.2l-7.1 6.4-.3 3.1z"/>' },
    github: { f: 1, d: '<path d="M12 .8C5.8.8.8 5.8.8 12c0 5 3.2 9.2 7.7 10.6.6.1.8-.2.8-.5v-2c-3.1.7-3.8-1.4-3.8-1.4-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.3.9.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.2-5.1-5.5 0-1.2.4-2.2 1.2-3-.1-.3-.5-1.4.1-3 0 0 .9-.3 3.1 1.2a10.7 10.7 0 0 1 5.6 0c2.1-1.5 3.1-1.2 3.1-1.2.6 1.6.2 2.7.1 3 .7.8 1.2 1.8 1.2 3 0 4.3-2.6 5.2-5.1 5.5.4.3.8 1 .8 2v3c0 .3.2.6.8.5 4.5-1.5 7.7-5.7 7.7-10.6C23.2 5.8 18.2.8 12 .8z"/>' },
    youtube: { f: 1, d: '<path fill-rule="evenodd" d="M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.7 12 4.7 12 4.7s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 4.8 2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-4.8zM9.8 15.2V8.8l5.6 3.2z"/>' }
  };
  window.NPCME_ICONS = I;
  window.NPCME_ICON = function (name, cls, title) {
    var ic = I[name]; if (!ic) return "";
    var fill = typeof ic === "object", body = fill ? ic.d : ic;
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" ' +
      (fill ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') +
      (title ? ' role="img" aria-label="' + title + '"><title>' + title + "</title>" : ' aria-hidden="true" focusable="false">') + body + "</svg>";
  };
  /* raw inner markup (for embedding inside other SVGs such as card art) */
  window.NPCME_ICON_RAW = function (name) { var ic = I[name]; if (!ic) return { body: "", fill: false }; return typeof ic === "object" ? { body: ic.d, fill: true } : { body: ic, fill: false }; };

  /* Brand mark: badge with the NPC head; one eye awake (cyan), glitch slice. */
  window.NPCME_LOGO = function (size) {
    var s = size || 32;
    var face = window.npcmeHead ? window.npcmeHead({ y: -4, s: 1.12, wide: 1.13, awake: true, child: true }) : "";
    return '<svg class="logo-mark" width="' + s + '" height="' + s + '" viewBox="0 0 200 200" aria-hidden="true">' +
      '<defs><radialGradient id="lgb" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#6fd0ff"/><stop offset=".65" stop-color="#3aa0e8"/><stop offset="1" stop-color="#1e5fb8"/></radialGradient>' +
      '<clipPath id="lgc"><circle cx="100" cy="100" r="84"/></clipPath></defs>' +
      '<circle cx="100" cy="100" r="96" fill="#fff"/><circle cx="100" cy="100" r="88" fill="#0a0a0b"/>' +
      '<circle cx="100" cy="100" r="84" fill="url(#lgb)"/><g clip-path="url(#lgc)">' + face +
      '<rect x="26" y="128" width="26" height="6" rx="2" fill="#ff4fd8" opacity=".9"/><rect x="150" y="70" width="22" height="5" rx="2" fill="#7df9ff" opacity=".9"/></g></svg>';
  };
})();
