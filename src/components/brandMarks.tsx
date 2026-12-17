import type { ReactNode } from "react";

/* The real marks of the tools Pulse connects to, in their own colours, so a connector looks like
   the app it connects. Each is the owner's logo, used only to name that product.
   Sources: the "logos" set (gilbarbara/logos, CC0) and Simple Icons (CC0). Generated, so add a tool
   by adding an entry of the same shape: its viewBox, the tile colour its app icon sits on, and its
   drawing. Keys are the tool's name in lower case with no spaces. */
/* `body` takes a prefix for its gradient ids, so two copies of one logo on a page never share an id. */
export type Mark = { name: string; viewBox: string; tile: string; body: (p: string) => ReactNode };

export const MARKS: Record<string, Mark> = {
  /* LiveCosts and Blip are drawn here as simple tiles for the demo, not taken from a logo set. */
  livecosts: {
    name: "LiveCosts",
    viewBox: "0 0 24 24",
    tile: "#0f3d5e",
    body: () => (
      <>
        <rect x="4.5" y="13" width="3.2" height="6.5" rx=".8" fill="#fff" fillOpacity=".55" />
        <rect x="10.4" y="10.5" width="3.2" height="9" rx=".8" fill="#fff" fillOpacity=".75" />
        <rect x="16.3" y="7.5" width="3.2" height="12" rx=".8" fill="#fff" />
        <path d="M4 10.5 9.2 6.8l4 2.4 6.8-5" fill="none" stroke="#5ec8ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  blip: {
    name: "Blip",
    viewBox: "0 0 24 24",
    tile: "#00a3a1",
    body: () => (
      <>
        <circle cx="12" cy="12" r="2.8" fill="#fff" />
        <path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6 M15.8 8.2a5.4 5.4 0 0 1 0 7.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M5.3 5.3a9.5 9.5 0 0 0 0 13.4 M18.7 5.3a9.5 9.5 0 0 1 0 13.4" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  /* Excel and Outlook as simplified marks in their product colours. */
  excel: {
    name: "Excel",
    viewBox: "0 0 24 24",
    tile: "#fff",
    body: () => (
      <>
        <rect x="8" y="3" width="13" height="18" rx="1.6" fill="#21a366" />
        <path d="M14.5 3v18 M8 9h13 M8 15h13" stroke="#fff" strokeOpacity=".45" strokeWidth=".9" />
        <rect x="3" y="6.5" width="11" height="11" rx="1.4" fill="#107c41" />
        <path d="M6 9.5l5 5 M11 9.5l-5 5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  outlook: {
    name: "Outlook",
    viewBox: "0 0 24 24",
    tile: "#fff",
    body: () => (
      <>
        <rect x="8" y="4" width="13" height="16" rx="1.6" fill="#0078d4" />
        <path d="M8.5 7.5l6.5 4.6 6.5-4.6" fill="none" stroke="#50b0f0" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="3" y="6.5" width="11" height="11" rx="1.4" fill="#0f6cbd" />
        <ellipse cx="8.5" cy="12" rx="2.5" ry="2.9" fill="none" stroke="#fff" strokeWidth="1.8" />
      </>
    ),
  },
  whatsapp: {
    name: "WhatsApp",
    viewBox: "0 0 256 258",
    tile: "#fff",
    body: (p) => (
      <>
        <defs>
          <linearGradient id={p + "bmwhatsappSVGK3KZq49U"} x1="50%" x2="50%" y1="100%" y2="0%">
            <stop offset="0%" stopColor="#1faf38" />
            <stop offset="100%" stopColor="#60d669" />
          </linearGradient>
          <linearGradient id={p + "bmwhatsappSVGefMkoEOd"} x1="50%" x2="50%" y1="100%" y2="0%">
            <stop offset="0%" stopColor="#f9f9f9" />
            <stop offset="100%" stopColor="#fff" />
          </linearGradient>
        </defs>
        <path fill={"url(#" + p + "bmwhatsappSVGK3KZq49U)"} d="M5.463 127.456c-.006 21.677 5.658 42.843 16.428 61.499L4.433 252.697l65.232-17.104a123 123 0 0 0 58.8 14.97h.054c67.815 0 123.018-55.183 123.047-123.01c.013-32.867-12.775-63.773-36.009-87.025c-23.23-23.25-54.125-36.061-87.043-36.076c-67.823 0-123.022 55.18-123.05 123.004" />
        <path fill={"url(#" + p + "bmwhatsappSVGefMkoEOd)"} d="M1.07 127.416c-.007 22.457 5.86 44.38 17.014 63.704L0 257.147l67.571-17.717c18.618 10.151 39.58 15.503 60.91 15.511h.055c70.248 0 127.434-57.168 127.464-127.423c.012-34.048-13.236-66.065-37.3-90.15C194.633 13.286 162.633.014 128.536 0C58.276 0 1.099 57.16 1.071 127.416m40.24 60.376l-2.523-4.005c-10.606-16.864-16.204-36.352-16.196-56.363C22.614 69.029 70.138 21.52 128.576 21.52c28.3.012 54.896 11.044 74.9 31.06c20.003 20.018 31.01 46.628 31.003 74.93c-.026 58.395-47.551 105.91-105.943 105.91h-.042c-19.013-.01-37.66-5.116-53.922-14.765l-3.87-2.295l-40.098 10.513z" />
        <path fill="#fff" d="M96.678 74.148c-2.386-5.303-4.897-5.41-7.166-5.503c-1.858-.08-3.982-.074-6.104-.074c-2.124 0-5.575.799-8.492 3.984c-2.92 3.188-11.148 10.892-11.148 26.561s11.413 30.813 13.004 32.94c1.593 2.123 22.033 35.307 54.405 48.073c26.904 10.609 32.379 8.499 38.218 7.967c5.84-.53 18.844-7.702 21.497-15.139c2.655-7.436 2.655-13.81 1.859-15.142c-.796-1.327-2.92-2.124-6.105-3.716s-18.844-9.298-21.763-10.361c-2.92-1.062-5.043-1.592-7.167 1.597c-2.124 3.184-8.223 10.356-10.082 12.48c-1.857 2.129-3.716 2.394-6.9.801c-3.187-1.598-13.444-4.957-25.613-15.806c-9.468-8.442-15.86-18.867-17.718-22.056c-1.858-3.184-.199-4.91 1.398-6.497c1.431-1.427 3.186-3.719 4.78-5.578c1.588-1.86 2.118-3.187 3.18-5.311c1.063-2.126.531-3.986-.264-5.579c-.798-1.593-6.987-17.343-9.819-23.64" />
      </>
    ),
  },
  resend: {
    name: "Resend",
    viewBox: "0 0 256 256",
    tile: "#fff",
    body: () => (
      <>
        <path d="M156.575 0c49.582 0 79.07 29.488 79.07 68.632s-29.488 68.632-79.07 68.632h-25.052L256 256h-87.942l-94.729-90.03c-6.784-6.263-9.916-13.57-9.916-19.833c0-8.873 6.263-16.701 18.267-20.094l48.8-13.048c18.527-4.958 31.314-19.31 31.314-38.1c0-22.964-18.79-36.273-42.014-36.273H0V0z" />
      </>
    ),
  },
  composio: {
    name: "Composio",
    viewBox: "0 0 256 297",
    tile: "#fff",
    body: () => (
      <>
        <path d="m152.928 1.72l.685.299l89.596 41.38C251.07 46.944 256 54.796 256 63.322V98.37c0 12.785-10.89 22.883-23.612 21.9l-101.453-7.573v71.251l101.438-7.573l1.189-.06c12.183-.298 22.433 9.541 22.362 21.888l-.001 13.984l.045.283c.039.388.024.772-.04 1.142l-.004 19.638c0 8.592-5.057 16.328-12.776 19.917l-89.518 41.301c-14.593 6.758-31.182-3.882-31.182-19.917l-.003-30.889l-37.3 7.633c-13.608 2.794-26.402-7.648-26.402-21.536l-.003-31.916l-35.13 2.63C10.908 201.37 0 191.304 0 178.57v-60.497c0-12.79 10.899-22.892 23.625-21.9l35.115 2.62l.003-31.908c0-13.888 12.793-24.33 26.398-21.536l37.304 7.627l.003-31.026c0-15.732 16.08-26.253 30.48-20.23m80.106 183.117l-102.1 7.62v40.807l116.503-23.826l.002-11.267l-.013-.72c-.35-7.404-6.838-13.203-14.392-12.614M67.23 107.934V188.7l55.219-4.12v-72.52zm63.705-44.557v40.808l102.085 7.62l.74.04c7.465.181 13.754-5.862 13.754-13.476l-.002-11.152z" />
      </>
    ),
  },
};

/** The mark for a tool, by id or by the name people write ("LiveCosts", "livecosts", "WhatsApp Business"). */
export const markOf = (tool: string): Mark | undefined => {
  const key = String(tool || "").trim().toLowerCase().replace(/\s+/g, "");
  return MARKS[key] || MARKS[key.replace(/business$/, "")];
};
