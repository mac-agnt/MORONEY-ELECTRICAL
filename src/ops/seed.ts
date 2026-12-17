/* The demonstration seed. Every figure, transaction, customer and staff record here is fictional
   (only the company, Sean Moroney and Marie-Claire are real names from the brief). Dates are
   anchored on the day the seed is made, so the demo always reads as this week. The story-thread
   numbers in DEMO_BRIEF.md are fixed; everything else is generated from one seeded random source,
   so a reset always produces the same business. */

import { addDays, at, isoWeek, mondayOf, weekday } from "./time";
import type {
  Action,
  CostKind,
  CostTxn,
  Dept,
  Job,
  MaterialReq,
  Meeting,
  Note,
  OpsState,
  Person,
  QualityItem,
  Region,
  ScheduledReport,
  Shift,
  Source,
  Split,
  Stage,
  Tender,
  Ticket,
  WaMessage,
  WorkNeed,
} from "./types";

export const SEED_VERSION = 5;

function rngOf(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n positive whole numbers that add up to total exactly. */
function spread(total: number, n: number, rnd: () => number, floor = 0.55): number[] {
  if (n <= 0 || total <= 0) return [];
  const w = Array.from({ length: n }, () => floor + rnd());
  const sum = w.reduce((a, b) => a + b, 0);
  const out = w.map((x) => Math.floor((x / sum) * total));
  out[out.length - 1] += total - out.reduce((a, b) => a + b, 0);
  return out;
}

const split = (l: number, m: number, s: number): Split => ({ labour: l, materials: m, subcontract: s });

/* ── people ──────────────────────────────────────────────────────────── */

const P = (id: string, name: string, role: string, kind: Person["kind"], base: Region, skills: string[], rate: number, phone?: string): Person => ({
  id,
  name,
  initials: name
    .split(" ")
    .filter((w) => /^[A-ZÁÉÍÓÚ]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join(""),
  role,
  kind,
  base,
  skills,
  rate,
  phone,
});

export const PEOPLE_SEED: Person[] = [
  P("sean", "Sean Moroney", "Director and Owner", "director", "Kilkenny", [], 0),
  P("marie", "Marie-Claire", "Maintenance Works Coordinator", "coordinator", "Kilkenny", [], 0),
  P("rachel", "Rachel Doyle", "Financial Controller", "finance", "Kilkenny", [], 0),
  P("orla", "Orla Kavanagh", "Contracts Manager, Commercial", "cm", "Carlow", ["Supervisor"], 62),
  P("declan", "Declan Brennan", "Contracts Manager, Residential and Small Works", "cm", "Kilkenny", ["Supervisor"], 62),
  P("ciaran", "Ciarán Phelan", "Contracts Manager, Industrial and ATEX", "cm", "Wexford", ["Supervisor", "ATEX"], 62),
  P("paddy", "Paddy Dowling", "Contracts Manager, Public Lighting", "cm", "Kilkenny", ["Supervisor", "Public lighting"], 62),
  P("fiona", "Fiona Hennessy", "Senior Estimator", "estimator", "Kilkenny", [], 0),
  P("eamon", "Eamon Kehoe", "Estimator", "estimator", "Kilkenny", [], 0),
  P("shane", "Shane Tobin", "Purchasing Manager", "purchasing", "Kilkenny", [], 0),
  P("grainne", "Gráinne Lacey", "Quality and Compliance Manager", "quality", "Kilkenny", ["Testing & inspection"], 58),
  P("noel", "Noel Comerford", "Site Supervisor", "supervisor", "Kilkenny", ["Supervisor", "Testing & inspection", "Fire alarm", "Safe Pass"], 52, "087 214 6603"),
  P("tadhg", "Tadhg Ryan", "Site Supervisor", "supervisor", "Carlow", ["Supervisor", "Testing & inspection", "MEWP", "Safe Pass"], 52, "086 330 1872"),
  P("kevin", "Kevin Butler", "Site Supervisor", "supervisor", "Waterford", ["Supervisor", "ATEX", "Safe Pass"], 52, "085 771 4410"),
  P("jamie", "Jamie Fitzgerald", "Electrician, Maintenance", "electrician", "Kilkenny", ["Controls", "Testing & inspection", "Safe Pass"], 44, "087 918 2240"),
  P("darragh", "Darragh Maher", "Electrician", "electrician", "Kilkenny", ["Controls", "Safe Pass"], 42),
  P("conor", "Conor Delaney", "Electrician", "electrician", "Kilkenny", ["Fire alarm", "Safe Pass"], 42),
  P("eoin", "Eoin Cullen", "Electrician", "electrician", "Kilkenny", ["MEWP", "Safe Pass"], 41),
  P("mark", "Mark Bergin", "Electrician", "electrician", "Kilkenny", ["Emergency lighting", "Safe Pass"], 41),
  P("liam", "Liam Brophy", "Electrician", "electrician", "Carlow", ["Data cabling", "Safe Pass"], 41),
  P("rory", "Rory Dunphy", "Electrician", "electrician", "Carlow", ["MEWP", "Safe Pass"], 40),
  P("niall", "Niall Hogan", "Electrician", "electrician", "Carlow", ["Fire alarm", "Emergency lighting", "Safe Pass"], 42),
  P("cian", "Cian Murphy", "Electrician", "electrician", "Carlow", ["Testing & inspection", "Safe Pass"], 43),
  P("brian", "Brian Kinsella", "Electrician", "electrician", "Waterford", ["ATEX", "Controls", "Safe Pass"], 45),
  P("gavin", "Gavin Power", "Electrician", "electrician", "Waterford", ["MEWP", "Safe Pass"], 40),
  P("stephen", "Stephen Fennelly", "Electrician", "electrician", "Waterford", ["Public lighting", "MEWP", "Safe Pass"], 41),
  P("alan", "Alan Costigan", "Electrician", "electrician", "Wexford", ["ATEX", "Testing & inspection", "Safe Pass"], 46),
  P("karl", "Karl Treacy", "Electrician", "electrician", "Wexford", ["Controls", "Safe Pass"], 42),
  P("padraig", "Pádraig Healy", "Electrician", "electrician", "Wexford", ["Public lighting", "MEWP", "Safe Pass"], 41),
  P("ronan", "Ronan Shortall", "Electrician", "electrician", "Dublin", ["Data cabling", "Fire alarm", "Safe Pass"], 44),
  P("adam", "Adam Lennon", "Electrician", "electrician", "Dublin", ["Emergency lighting", "Safe Pass"], 43),
  P("ethan", "Ethan Carroll", "Apprentice (Phase 4)", "apprentice", "Kilkenny", ["Safe Pass"], 22),
  P("luke", "Luke Bolger", "Apprentice (Phase 2)", "apprentice", "Carlow", ["Safe Pass"], 18),
  P("josh", "Josh Mulhall", "Apprentice (Phase 6)", "apprentice", "Waterford", ["Safe Pass"], 24),
  P("sophie", "Sophie Keane", "Apprentice (Phase 4)", "apprentice", "Wexford", ["Safe Pass"], 22),
];

/* ── jobs ────────────────────────────────────────────────────────────── */

type JobRow = [string, string, string, string, Region, Dept, Stage, string, number, number, number, string?];
// id, title, client, site, region, dept, stage, cm, contract, progress, days since last update, photo
const JOB_ROWS: JobRow[] = [
  ["ME-2481", "Carlow Business Park electrical fit-out", "Barrow Valley Developments", "Carlow Business Park, Block B", "Carlow", "Commercial", "In Progress", "orla", 485000, 78, 9, "site-2"],
  ["ME-2472", "St Canice's school extension", "Ossory Schools Trust", "St Canice's NS, Kilkenny", "Kilkenny", "Commercial", "Testing & Snagging", "orla", 312000, 92, 2, "site-7"],
  ["ME-2477", "Castlecomer Credit Union refurbishment", "Castlecomer Credit Union", "Main Street, Castlecomer", "Kilkenny", "Commercial", "Ready for Sign-off", "orla", 96500, 98, 1, "site-9"],
  ["ME-2485", "Waterford Retail Park, Unit 7", "Dunmore Build Group", "Waterford Retail Park, Unit 7", "Waterford", "Commercial", "Blocked", "orla", 142000, 55, 12, "site-12"],
  ["ME-2488", "Wexford Primary Care Centre", "Liffey Ridge Contractors", "Newtown Road, Wexford", "Wexford", "Commercial", "In Progress", "orla", 538000, 41, 3, "site-8"],
  ["ME-2491", "Kilkenny Library emergency lighting upgrade", "Kilkenny County Council", "John's Quay, Kilkenny", "Kilkenny", "Commercial", "Scheduled", "orla", 68400, 5, 4, "site-11"],
  ["ME-2494", "Docklands office Cat B fit-out, Level 4", "Liffey Ridge Contractors", "Sir John Rogerson's Quay, Dublin 2", "Dublin", "Commercial", "In Progress", "orla", 264000, 63, 8, "site-10"],
  ["ME-2497", "Carlow campus fire alarm replacement", "Ossory Construction", "Kilkenny Road, Carlow", "Carlow", "Commercial", "Planning", "orla", 118000, 0, 5, "site-14"],
  ["ME-2499", "Hotel bedroom refurbishment, phase 2", "Ossory Construction", "Parliament Street, Kilkenny", "Kilkenny", "Commercial", "Ready for Sign-off", "orla", 87300, 100, 2, "site-9"],
  ["ME-2468", "Slaney Pharma ATEX solvent store", "Slaney Pharma", "Drinagh Business Park, Wexford", "Wexford", "Industrial", "In Progress", "ciaran", 228000, 84, 4, "site-6"],
  ["ME-2474", "Nore Valley Foods chiller plant MCC", "Nore Valley Foods", "Hebron Industrial Estate, Kilkenny", "Kilkenny", "Industrial", "Testing & Snagging", "ciaran", 176000, 90, 3, "site-6"],
  ["ME-2479", "Suir Quay Logistics high-bay LED", "Suir Quay Logistics", "Belview, Co. Kilkenny", "Waterford", "Industrial", "In Progress", "ciaran", 142500, 58, 2, "site-13"],
  ["ME-2483", "Kilkenny Packaging Works Line 3 installation", "Kilkenny Packaging Works", "Purcellsinch, Kilkenny", "Kilkenny", "Industrial", "Blocked", "ciaran", 98000, 35, 6, "site-6"],
  ["ME-2487", "Belview substation upgrade", "Suir Quay Logistics", "Belview, Co. Kilkenny", "Waterford", "Industrial", "Scheduled", "ciaran", 205000, 8, 5, "site-13"],
  ["ME-2492", "Slaney Pharma QC lab power", "Slaney Pharma", "Drinagh Business Park, Wexford", "Wexford", "Industrial", "Planning", "ciaran", 64000, 0, 3, "site-8"],
  ["ME-2496", "Barrow Mills grain dryer controls", "Barrow Mills", "Bagenalstown, Co. Carlow", "Carlow", "Industrial", "Blocked", "ciaran", 58500, 20, 10, "site-13"],
  ["ME-2500", "Kilkenny Packaging Works compressor house", "Kilkenny Packaging Works", "Purcellsinch, Kilkenny", "Kilkenny", "Industrial", "Awarded", "ciaran", 47000, 0, 1, "site-6"],
  ["ME-2490", "Kilkenny Ring Road public lighting renewal", "Kilkenny County Council", "Kilkenny Ring Road, N10 to N77", "Kilkenny", "Public Lighting", "In Progress", "paddy", 392000, 66, 5, "site-3"],
  ["ME-2473", "Carlow town LED retrofit, phase 3", "Carlow County Council", "Carlow town centre", "Carlow", "Public Lighting", "In Progress", "paddy", 254000, 71, 2, "public-lighting"],
  ["ME-2478", "Waterford Greenway lighting extension", "Waterford City and County Council", "Kilmeadan to Waterford city", "Waterford", "Public Lighting", "Blocked", "paddy", 118000, 60, 7, "site-5"],
  ["ME-2486", "New Ross bypass junction lighting", "Wexford County Council", "N30 Camlin junction, New Ross", "Wexford", "Public Lighting", "Scheduled", "paddy", 86000, 0, 3, "site-4"],
  ["ME-2493", "Thomastown village street lighting", "Kilkenny County Council", "Thomastown, Co. Kilkenny", "Kilkenny", "Public Lighting", "Testing & Snagging", "paddy", 72400, 88, 9, "public-lighting"],
  ["ME-2498", "Gorey park footpath lighting", "Wexford County Council", "Gorey Town Park", "Wexford", "Public Lighting", "Planning", "paddy", 43600, 0, 4, "site-5"],
  ["ME-2501", "Dublin Road EV charger ducting", "Kilkenny County Council", "Dublin Road, Kilkenny", "Kilkenny", "Public Lighting", "Awarded", "paddy", 39800, 0, 2, "site-4"],
  ["ME-2459", "Ferrybank housing, 38 units", "Dunmore Build Group", "Abbey Road, Ferrybank", "Waterford", "Residential", "In Progress", "declan", 436000, 74, 11, "site-1"],
  ["ME-2462", "Loughboy apartments, 24 units", "Ossory Construction", "Loughboy, Kilkenny", "Kilkenny", "Residential", "Blocked", "declan", 268000, 61, 13, "site-1"],
  ["ME-2470", "Tullow Road housing, phase 2 (18 units)", "Barrowline Contracts", "Tullow Road, Carlow", "Carlow", "Residential", "In Progress", "declan", 198000, 45, 9, "site-1"],
  ["ME-2476", "Graiguecullen social housing (12 units)", "Barrowline Contracts", "Graiguecullen, Carlow", "Carlow", "Residential", "Scheduled", "declan", 142000, 10, 6, "site-1"],
  ["ME-2480", "Callan Road bungalows (6 units)", "Fennessy Homes", "Callan Road, Kilkenny", "Kilkenny", "Residential", "Testing & Snagging", "declan", 84000, 93, 3, "site-1"],
  ["ME-2484", "Enniscorthy apartments rewire", "Slaney Homes Trust", "Templeshannon, Enniscorthy", "Wexford", "Residential", "Blocked", "declan", 126000, 22, 8, "site-1"],
  ["ME-2489", "Bennettsbridge one-off house", "Private client (Murphy)", "Bennettsbridge, Co. Kilkenny", "Kilkenny", "Residential", "In Progress", "declan", 31500, 50, 4, "site-1"],
  ["ME-2495", "Freshford retirement homes (8 units)", "Ossory Construction", "Freshford, Co. Kilkenny", "Kilkenny", "Residential", "Awarded", "declan", 118000, 0, 2, "site-1"],
  ["ME-2503", "Kilkenny Packaging Works maintenance contract", "Kilkenny Packaging Works", "Purcellsinch, Kilkenny", "Kilkenny", "Small Works", "In Progress", "declan", 64000, 70, 2, "site-6"],
  ["ME-2504", "Credit union fire alarm service", "Castlecomer Credit Union", "Main Street, Castlecomer", "Kilkenny", "Small Works", "Scheduled", "declan", 8600, 0, 5, "site-11"],
  ["ME-2505", "Nore Valley Foods canteen lighting", "Nore Valley Foods", "Hebron Industrial Estate, Kilkenny", "Kilkenny", "Small Works", "Blocked", "declan", 14200, 40, 15, "site-11"],
  ["ME-2506", "Nore Valley Foods weekend shutdown works", "Nore Valley Foods", "Hebron Industrial Estate, Kilkenny", "Kilkenny", "Small Works", "Scheduled", "declan", 38500, 0, 6, "site-6"],
  ["ME-2507", "Dental surgery EICR remedials", "Riverview Dental", "The Mall, Waterford", "Waterford", "Small Works", "In Progress", "declan", 6900, 60, 7, "site-11"],
  ["ME-2508", "Retail EV chargers (4 no.)", "Selskar Retail", "Selskar Street, Wexford", "Wexford", "Small Works", "Planning", "declan", 18400, 0, 3, "site-4"],
  // finished work, for history and margins
  ["ME-2442", "Wexford quays lighting", "Wexford County Council", "Wexford quays", "Wexford", "Public Lighting", "Completed", "paddy", 96000, 100, 40, "site-5"],
  ["ME-2448", "Gaelscoil extension, Waterford", "Ossory Schools Trust", "Ballytruckle, Waterford", "Waterford", "Commercial", "Completed", "orla", 214000, 100, 35, "site-7"],
  ["ME-2451", "Leisure centre plant room upgrade", "Kilkenny County Council", "Scanlon Park, Kilkenny", "Kilkenny", "Industrial", "Completed", "ciaran", 132000, 100, 28, "site-12"],
  ["ME-2455", "Barrack Street apartments (10 units)", "Barrowline Contracts", "Barrack Street, Carlow", "Carlow", "Residential", "Completed", "declan", 121000, 100, 21, "site-1"],
];

const PROFILE: Record<Dept, [number, number, number]> = {
  Commercial: [0.48, 0.37, 0.15],
  Industrial: [0.45, 0.4, 0.15],
  Residential: [0.52, 0.4, 0.08],
  "Public Lighting": [0.35, 0.45, 0.2],
  "Small Works": [0.6, 0.35, 0.05],
};

/* Jobs whose numbers are fixed by the story: budget, actual, ETC and last week's forecast. */
const FIXED: Record<string, { budget: Split; actual: Split; etc: Split; lastWeek: number; varBudget?: Split; contractOrig?: number }> = {
  // Story 2: contract €485,000 (incl. €12,500 approved variation), budget €405,000, FFC €451,000.
  "ME-2481": {
    contractOrig: 472500,
    budget: split(184000, 146000, 65000),
    varBudget: split(6000, 4000, 0),
    actual: split(205800, 118600, 49500),
    etc: split(15200, 17700, 12500),
    lastWeek: 438500,
  },
  "ME-2468": { budget: split(88200, 78400, 29400), actual: split(98400, 86100, 27900), etc: split(14600, 5700, 4500), lastWeek: 236000 },
  "ME-2459": { budget: split(192700, 148200, 29700), actual: split(166900, 118300, 21800), etc: split(41100, 27000, 7700), lastWeek: 383400 },
  "ME-2490": { budget: split(116620, 149940, 66640), actual: split(84100, 104600, 41300), etc: split(40700, 36600, 24700), lastWeek: 339100 },
};

const MILESTONES: Record<Dept, string[]> = {
  Commercial: ["Containment complete", "First fix", "Second fix", "Testing and commissioning", "Handover and O&M"],
  Industrial: ["Isolation and strip-out", "Cable installation", "Panel termination", "Commissioning", "Handover"],
  Residential: ["First fix", "Consumer units", "Second fix", "Testing and certs", "Handover"],
  "Public Lighting": ["Ducting and bases", "Column erection", "Cabling and lanterns", "Energisation", "Lux survey and handover"],
  "Small Works": ["Survey", "Works", "Test and certify"],
};

const DOCS: Record<Dept, string[]> = {
  Commercial: ["E-100 series drawings rev C.pdf", "Electrical specification, section 31.pdf", "Programme rev 4.xlsx", "RAMS, fit-out.pdf"],
  Industrial: ["Single line diagram rev B.pdf", "Cable schedule.xlsx", "Hazardous area classification.pdf", "RAMS, isolation.pdf"],
  Residential: ["House type layouts.pdf", "Specification, residential.pdf", "Snag sheet template.xlsx"],
  "Public Lighting": ["Lighting design (EN 13201).pdf", "Column schedule.xlsx", "Traffic management plan.pdf", "ESB Networks application.pdf"],
  "Small Works": ["Quotation.pdf", "Job sheet.pdf"],
};

export function buildSeed(today: string): OpsState {
  const rnd = rngOf(1996);
  const people = PEOPLE_SEED.map((p) => ({ ...p, skills: [...p.skills] }));
  const field = people.filter((p) => p.kind === "supervisor" || p.kind === "electrician" || p.kind === "apprentice");
  const byRegion = (r: Region) => field.filter((p) => p.base === r);
  const nowStamp = at(today, "08:10");
  let seq = 900;
  const nid = (p: string) => `${p}-${++seq}`;

  /* materials first: open orders are commitments against the jobs */
  const M = (
    id: string,
    ref: { jobId?: string; ticketId?: string },
    item: string,
    spec: string,
    qty: number,
    unit: string,
    supplier: string,
    estCost: number,
    stage: MaterialReq["stage"],
    requestedBy: string,
    reqAgo: number,
    orderBy: number,
    needed: number,
    impact: string,
    extra: Partial<MaterialReq> = {},
  ): MaterialReq => ({
    id,
    ...ref,
    item,
    spec,
    qty,
    unit,
    supplier,
    estCost,
    stage,
    requestedBy,
    owner: "shane",
    requestedOn: addDays(today, -reqAgo),
    orderBy: addDays(today, orderBy),
    neededBy: addDays(today, needed),
    impact,
    ...extra,
  });
  const ordered = (ago: number, eta: number, po: string) => ({ orderedOn: addDays(today, -ago), expected: addDays(today, eta), po });
  const materials: MaterialReq[] = [
    M("MR-1103", { jobId: "ME-2470" }, "Consumer units, 18-way dual RCBO", "Hager VML918RCBO", 18, "no.", "Nore Electrical Wholesale", 5940, "Awaiting Approval", "declan", 6, -2, 5, "Second fix in units 1 to 6 stops next Tuesday without them"),
    M("MR-1107", { jobId: "ME-2474" }, "Variable speed drive, 37 kW", "ABB ACS580-01-073A-4", 1, "no.", "Southeast Switchgear", 4180, "Sourcing", "ciaran", 5, -1, 6, "Chiller pump 2 cannot be commissioned; sign-off slips a week"),
    M("MR-1110", { jobId: "ME-2479" }, "High-bay LED luminaires, 200 W", "IP65, 5000 K, DALI", 60, "no.", "Lumen Lighting Distribution", 11640, "Ordered", "ciaran", 24, -18, -3, "Two lifts on hire are standing idle at €410 a day", ordered(20, -3, "PO-55210")),
    M("MR-1112", { jobId: "ME-2490" }, "Lighting columns, 10 m galvanised", "Flange-mounted, 76 mm spigot", 24, "no.", "Lumen Lighting Distribution", 9800, "Ordered", "paddy", 30, -25, -2, "Ring Road section C erection pushed back; traffic management rebooking", ordered(27, -2, "PO-55188")),
    M("MR-1115", { jobId: "ME-2481" }, "Cable tray and ladder, Block B", "Heavy duty, hot-dip galvanised", 1, "lot", "Leinster Cable and Supply", 14200, "Ordered", "orla", 9, -6, 4, "Level 2 containment", ordered(7, 4, "PO-55240")),
    M("MR-1116", { jobId: "ME-2481" }, "LV panel, balance payment", "Form 4 type 6, 1600 A", 1, "no.", "Southeast Switchgear", 12900, "Ordered", "orla", 40, -30, 9, "Energisation date", ordered(38, 9, "PO-55101")),
    M("MR-1117", { jobId: "ME-2481" }, "Emergency lighting fittings", "Self-test, 3 h, maintained", 46, "no.", "Lumen Lighting Distribution", 4600, "Ordered", "orla", 8, -5, 2, "Level 1 second fix", ordered(6, 2, "PO-55244")),
    M("MR-1119", { jobId: "ME-2459" }, "Smoke and heat alarms with consumer units", "Mains, radio interlinked", 38, "sets", "Nore Electrical Wholesale", 6200, "Ordered", "declan", 12, -8, 6, "Units 25 to 38 second fix", ordered(9, 6, "PO-55229")),
    M("MR-1121", { jobId: "ME-2488" }, "Data cabinets, 42U", "Floor-standing, 800 x 1000", 3, "no.", "Leinster Cable and Supply", 3450, "Requested", "orla", 1, 3, 14, "Comms room fit-out"),
    M("MR-1122", { jobId: "ME-2497" }, "Addressable fire alarm panel, 4-loop", "EN 54-2/4", 1, "no.", "Southeast Switchgear", 6850, "Quotation Received", "orla", 4, 4, 18, "Campus changeover weekend"),
    M("MR-1123", { jobId: "ME-2491" }, "Emergency luminaires, LED", "3 h, self-test", 64, "no.", "Lumen Lighting Distribution", 5120, "Quotation Received", "orla", 3, 6, 15, "Library upgrade start"),
    M("MR-1124", { jobId: "ME-2486" }, "Ducting, 110 mm twin-wall", "ESB spec, orange", 420, "m", "Nore Electrical Wholesale", 2310, "Sourcing", "paddy", 2, 2, 10, "Junction ducting crossing"),
    M("MR-1125", { jobId: "ME-2494" }, "Lighting control modules", "DALI-2, 64 address", 12, "no.", "Leinster Cable and Supply", 3960, "Delivered", "orla", 21, -15, -2, "Level 4 commissioning", { ...ordered(18, -3, "PO-55193"), deliveredOn: addDays(today, -3) }),
    M("MR-1126", { jobId: "ME-2472" }, "Distribution boards, TP&N", "24-way, type B", 4, "no.", "Southeast Switchgear", 3120, "Installed", "orla", 45, -40, -30, "Installed", { ...ordered(42, -31, "PO-55060"), deliveredOn: addDays(today, -31) }),
    M("MR-1127", { jobId: "ME-2473" }, "LED lanterns, batch 3", "36 W, 3000 K, CMS node", 86, "no.", "Lumen Lighting Distribution", 17200, "Delivered", "paddy", 26, -20, -1, "Phase 3 lantern swap", { ...ordered(22, -2, "PO-55170"), deliveredOn: addDays(today, -2) }),
    M("MR-1128", { jobId: "ME-2480" }, "Smoke alarms, radio interlink", "Mains with lithium backup", 24, "no.", "Nore Electrical Wholesale", 1440, "Installed", "declan", 30, -26, -16, "Installed", { ...ordered(28, -17, "PO-55142"), deliveredOn: addDays(today, -17) }),
    M("MR-1129", { jobId: "ME-2506" }, "Rotary isolators, 63 A", "IP66, lockable", 14, "no.", "Nore Electrical Wholesale", 1260, "Ordered", "declan", 5, -2, 1, "Saturday shutdown cannot start without them", ordered(3, 1, "PO-55251")),
    M("MR-1130", { jobId: "ME-2507" }, "RCBOs, 32 A type A", "30 mA", 8, "no.", "Nore Electrical Wholesale", 296, "Delivered", "declan", 8, -6, -3, "EICR remedials", { ...ordered(7, -4, "PO-55226"), deliveredOn: addDays(today, -4) }),
    M("MR-1131", { jobId: "ME-2468" }, "ATEX junction boxes", "Ex e IIC T6, stainless", 22, "no.", "Southeast Switchgear", 3800, "Ordered", "ciaran", 10, -7, 5, "Solvent store final terminations", ordered(8, 5, "PO-55233")),
    M("MR-1132", { jobId: "ME-2483" }, "Control cable, 12-core screened", "SY 12 x 1.5 mm²", 650, "m", "Leinster Cable and Supply", 2470, "Delivered", "ciaran", 28, -22, -12, "On site, waiting for panel drawings", { ...ordered(24, -13, "PO-55150"), deliveredOn: addDays(today, -13) }),
    M("MR-1133", { jobId: "ME-2508" }, "EV chargers, 22 kW", "OCPP, tethered", 4, "no.", "Southeast Switchgear", 6120, "Requested", "declan", 1, 7, 21, "Retail park install"),
    M("MR-1134", { jobId: "ME-2476" }, "Cable drums, 2.5 and 1.5 mm² T&E", "6242Y", 12, "drums", "Nore Electrical Wholesale", 1980, "Ordered", "declan", 6, -3, 8, "First fix start", ordered(4, 8, "PO-55248")),
    M("MR-1135", { ticketId: "SW-1037" }, "Emergency light battery packs", "NiCd, 3.6 V 4 Ah", 12, "no.", "Nore Electrical Wholesale", 384, "Delivered", "marie", 9, -7, -2, "Return visit can be booked", { ...ordered(8, -3, "PO-55224"), deliveredOn: addDays(today, -3) }),
    M("MR-1136", { jobId: "ME-2487" }, "Transformer protection relay", "Numerical, IEC 61850", 1, "no.", "Southeast Switchgear", 4650, "Awaiting Approval", "ciaran", 2, 5, 21, "Substation outage booking"),
    M("MR-1137", { jobId: "ME-2499" }, "Bedroom switch plates and sockets", "Brushed steel, 42 rooms", 1, "lot", "Nore Electrical Wholesale", 3880, "Installed", "orla", 50, -46, -35, "Installed", { ...ordered(48, -36, "PO-55031"), deliveredOn: addDays(today, -36) }),
    M("MR-1138", { ticketId: "SW-1049" }, "PIR presence detectors", "Ceiling, DALI", 6, "no.", "Lumen Lighting Distribution", 534, "Ordered", "marie", 4, -2, 3, "Office lighting fault fix", ordered(3, 3, "PO-55253")),
  ];

  const committedFor = (jobId: string) =>
    materials.filter((m) => m.jobId === jobId && m.stage === "Ordered").reduce((a, m) => a + m.estCost, 0);

  /* jobs and their cost postings */
  const jobs: Job[] = [];
  const txns: CostTxn[] = [];
  let txnSeq = 0;
  const tid = () => `LC-${String(++txnSeq).padStart(5, "0")}`;
  const suppliers = ["Nore Electrical Wholesale", "Leinster Cable and Supply", "Southeast Switchgear", "Lumen Lighting Distribution"];
  const subs = { Commercial: "Barrow Data Networks", Industrial: "Southeast Crane Hire", Residential: "Ossory Chasing Services", "Public Lighting": "Nore Civil Ducting", "Small Works": "Ossory Chasing Services" } as Record<Dept, string>;

  for (const r of JOB_ROWS) {
    const [id, title, client, site, region, dept, stage, cm, contractTotal, progress, staleAgo, photo] = r;
    const fixed = FIXED[id];
    const done = stage === "Completed";
    const weeks = Math.max(4, Math.min(40, Math.round(contractTotal / 15000)));
    const elapsed = done ? weeks : Math.max(progress > 0 ? 1 : 0, Math.round((weeks * progress) / 100));
    const start = done ? addDays(today, -(staleAgo + weeks * 7)) : progress > 0 ? addDays(today, -elapsed * 7 - 2) : addDays(today, 3 + Math.round(rnd() * 20));
    const finish = addDays(start, weeks * 7);
    const prof = PROFILE[dept];

    let contract = contractTotal;
    let budget: Split, actual: Split, etc: Split, lastWeek: number;
    const variations: Job["variations"] = [];
    if (fixed) {
      budget = fixed.budget;
      actual = fixed.actual;
      etc = fixed.etc;
      lastWeek = fixed.lastWeek;
      if (fixed.contractOrig) {
        contract = fixed.contractOrig;
        variations.push({ id: "V-01", title: "Additional small power, mezzanine level", value: contractTotal - fixed.contractOrig, budget: fixed.varBudget!.labour + fixed.varBudget!.materials + fixed.varBudget!.subcontract, status: "Approved" });
        variations.push({ id: "V-02", title: "Out-of-hours working for tenant access", value: 18000, budget: 13500, status: "Pending" });
      }
    } else {
      const bp = 0.8 + rnd() * 0.06;
      const total = Math.round((contract * bp) / 100) * 100;
      budget = split(Math.round(total * prof[0]), Math.round(total * prof[1]), 0);
      budget.subcontract = total - budget.labour - budget.materials;
      const f = done ? 0.95 + rnd() * 0.06 : 0.94 + rnd() * 0.055;
      const fc = split(Math.round(budget.labour * f), Math.round(budget.materials * f), Math.round(budget.subcontract * f));
      const ratio = done ? 1 : Math.min(0.97, (progress / 100) * (0.92 + rnd() * 0.08));
      actual = split(Math.round(fc.labour * ratio), Math.round(fc.materials * ratio), Math.round(fc.subcontract * ratio));
      const committed = committedFor(id);
      if (committed > fc.materials - actual.materials) fc.materials = actual.materials + committed + Math.round(fc.materials * 0.02);
      etc = done
        ? split(0, 0, 0)
        : split(fc.labour - actual.labour, Math.max(0, fc.materials - actual.materials - committed), fc.subcontract - actual.subcontract);
      const ffc = fc.labour + fc.materials + fc.subcontract;
      lastWeek = done ? ffc : ffc + Math.round((rnd() - 0.6) * ffc * 0.012);
      if (!done && rnd() > 0.7) {
        const v = Math.round((contract * (0.02 + rnd() * 0.03)) / 100) * 100;
        variations.push({ id: "V-01", title: dept === "Public Lighting" ? "Additional columns at junction" : "Client-requested additional circuits", value: v, budget: Math.round(v * 0.78), status: rnd() > 0.5 ? "Approved" : "Pending" });
        if (variations[0].status === "Approved") contract -= v;
      }
    }

    const crewPool = byRegion(region).filter((p) => p.kind !== "supervisor");
    const supervisor = byRegion(region).find((p) => p.kind === "supervisor")?.id;
    const crew = crewPool.slice(0, Math.max(2, Math.min(crewPool.length, Math.round(contractTotal / 90000) + 1))).map((p) => p.id);

    // cost postings: one labour line a week, a few supplier invoices, a few subcontract valuations
    const postWeeks = Math.max(1, elapsed);
    const weekDate = (i: number) => addDays(start, i * 7 + 4);
    const lastDate = done ? addDays(today, -staleAgo) : addDays(today, -1);
    const clamp = (d: string) => (d > lastDate ? lastDate : d);
    const avgRate = 41;
    if (actual.labour > 0) {
      let labourParts: { amount: number; desc: string }[] = [];
      if (id === "ME-2481") {
        // The overrun is visible in the source: weekend overtime and re-work posted in the last six weeks.
        const extras = [
          { amount: 6800, desc: "Overtime premium, Block B weekend working to recover programme" },
          { amount: 7100, desc: "Overtime premium, Block B weekend working to recover programme" },
          { amount: 6400, desc: "Overtime premium, Block B weekend working to recover programme" },
          { amount: 4200, desc: "Re-work: Level 1 containment re-fixed after inspection" },
          { amount: 3900, desc: "Additional labour: tenant changes to mezzanine layout (not yet a variation)" },
        ];
        const base = actual.labour - extras.reduce((a, e) => a + e.amount, 0);
        labourParts = spread(base, postWeeks, rnd, 0.9).map((a) => ({ amount: a, desc: "" }));
        extras.forEach((e, i) => labourParts.splice(labourParts.length - 1 - i * 1, 0, e));
      } else {
        labourParts = spread(actual.labour, postWeeks, rnd, 0.6).map((a) => ({ amount: a, desc: "" }));
      }
      labourParts.forEach((p, i) => {
        const d = clamp(weekDate(Math.min(i, postWeeks - 1)));
        const hours = Math.round(p.amount / avgRate);
        txns.push({
          id: tid(),
          jobId: id,
          kind: "labour",
          date: d,
          week: isoWeek(d),
          desc: p.desc || `Week ${isoWeek(d)} labour, ${Math.max(1, Math.round(hours / 39))} operatives, ${hours} h (Blip)`,
          amount: p.amount,
          source: p.desc ? "LiveCosts" : "Blip",
          ref: p.desc ? `TS-${isoWeek(d)}-${id.slice(3)}` : `BLIP-${isoWeek(d)}-${id.slice(3)}`,
          hours,
        });
      });
    }
    if (actual.materials > 0) {
      const n = Math.max(1, Math.min(9, Math.round(postWeeks / 2)));
      let parts = spread(actual.materials, n, rnd, 0.4).map((a) => ({ amount: a, desc: "" }));
      if (id === "ME-2481") {
        const extras = [
          { amount: 7900, desc: "Copper surcharge on SWA cable (Leinster Cable and Supply)" },
          { amount: 5600, desc: "LED panels re-sourced at higher price after stock-out" },
          { amount: 2900, desc: "Containment fixings re-ordered after re-work" },
        ];
        parts = spread(actual.materials - 16400, n, rnd, 0.6).map((a) => ({ amount: a, desc: "" }));
        parts.push(...extras);
      }
      parts.forEach((p, i) => {
        const d = clamp(weekDate(Math.min(postWeeks - 1, Math.round((i * postWeeks) / parts.length))));
        const sup = p.desc.includes("Leinster") ? "Leinster Cable and Supply" : suppliers[Math.floor(rnd() * suppliers.length)];
        txns.push({ id: tid(), jobId: id, kind: "materials", date: d, week: isoWeek(d), desc: p.desc || `Supplier invoice, ${sup}`, amount: p.amount, source: "LiveCosts", ref: `INV-${70000 + Math.floor(rnd() * 9000)}`, supplier: sup });
      });
    }
    if (actual.subcontract > 0) {
      const n = Math.max(1, Math.min(4, Math.round(postWeeks / 4)));
      spread(actual.subcontract, n, rnd, 0.6).forEach((a, i) => {
        const d = clamp(weekDate(Math.min(postWeeks - 1, Math.round(((i + 1) * postWeeks) / (n + 1)))));
        txns.push({ id: tid(), jobId: id, kind: "subcontract", date: d, week: isoWeek(d), desc: `Valuation ${i + 1}, ${subs[dept]}`, amount: a, source: "LiveCosts", ref: `SUB-${id.slice(3)}-${i + 1}`, supplier: subs[dept] });
      });
    }

    const ms = MILESTONES[dept].map((name, i, all) => {
      const frac = (i + 1) / all.length;
      return { name, due: addDays(start, Math.round(weeks * 7 * frac)), done: done || progress >= Math.round(frac * 100) - 2 };
    });
    const last = addDays(today, -staleAgo);
    const notes: Note[] = [
      { id: nid("n"), at: at(addDays(start, 0), "09:00"), who: cm, text: "Job set up from the awarded tender. Budget loaded to LiveCosts.", kind: "system" },
    ];
    if (progress > 0) notes.unshift({ id: nid("n"), at: at(last, "16:20"), who: cm, text: `Progress at ${progress}%. ${stage === "Blocked" ? "Waiting on the blocker below." : "On programme this week."}`, kind: "update" });

    jobs.push({
      id,
      title,
      client,
      site,
      region,
      dept,
      stage,
      cm,
      supervisor,
      crew,
      contract,
      budget,
      etc,
      subCommitted: 0,
      variations,
      start,
      finish,
      progress,
      lastUpdate: last,
      milestones: ms,
      notes,
      photo: photo ? `/sites/${photo}.jpg` : undefined,
      docs: DOCS[dept],
      lastWeekFfc: lastWeek,
    });
  }

  // fixed-story touches
  const job = (id: string) => jobs.find((j) => j.id === id)!;
  const j2481 = job("ME-2481");
  j2481.supervisor = "tadhg";
  j2481.crew = ["liam", "rory", "niall", "cian", "luke"];
  j2481.notes.unshift(
    { id: nid("n"), at: at(addDays(today, -9), "17:05"), who: "orla", text: "Block B behind by two weeks after the tenant changed the mezzanine layout. Running weekend shifts to hold the handover date.", kind: "update" },
    { id: nid("n"), at: at(addDays(today, -4), "11:40"), who: "tadhg", text: "Level 1 east corridor containment re-fixed after the mid-stage inspection. Half a day lost.", kind: "whatsapp" },
    { id: nid("n"), at: at(addDays(today, -3), "09:12"), who: "rachel", text: "Copper surcharge on the SWA cable invoice is €7,900 above the quoted rate. Posted in LiveCosts.", kind: "email" },
  );
  j2481.docs = [...j2481.docs, "Variation V-02, out-of-hours working.pdf", "Mid-stage inspection report.pdf"];
  const j2506 = job("ME-2506");
  j2506.crew = ["conor", "eoin", "mark"];
  j2506.supervisor = undefined;

  /* blocked jobs need a reason, an owner, a next action and a review date */
  const B = (id: string, reason: string, owner: string, nextAction: string, review: number, since: number) => {
    job(id).block = { reason, owner, nextAction, reviewDate: addDays(today, review), since: addDays(today, -since) };
  };
  B("ME-2485", "Landlord has not confirmed the ESB Networks connection date for Unit 7", "orla", "Get a written connection date from Dunmore Build Group's PM", 1, 12);
  B("ME-2483", "Machine supplier's control panel drawings not issued; cannot terminate Line 3", "ciaran", "Escalate to Kilkenny Packaging Works' engineering manager for the drawings", 2, 6);
  B("ME-2496", "Customer shutdown window not agreed; dryer must stay live through harvest intake", "ciaran", "Agree a two-day shutdown in January with Barrow Mills", -2, 10);
  B("ME-2478", "ESB Networks connection for the new feeder pillar pending", "paddy", "Chase ESB Networks reference 4471-WGL for an energisation date", 3, 7);
  B("ME-2462", "Kitchen supplier delay is holding second fix in blocks C and D", "declan", "Agree a revised second-fix sequence with Ossory Construction", -3, 13);
  B("ME-2484", "Asbestos survey awaited before chasing walls in the stairwells", "declan", "Get the survey report from Slaney Homes Trust", -1, 8);
  B("ME-2505", "No customer purchase order number; cannot invoice or order lamps", "declan", "Get the PO number from Nore Valley Foods procurement", -6, 15);

  /* maintenance tickets */
  const V = (ago: number, who: string, hours: number, outcome: string) => ({ date: addDays(today, -ago), who, hours, outcome });
  const C = (ago: number, hhmm: string, who: string, text: string, kind: Note["kind"]): Note => ({ id: nid("c"), at: at(addDays(today, -ago), hhmm), who, text, kind });
  const T = (t: Omit<Ticket, "comms" | "evidence"> & Partial<Pick<Ticket, "comms" | "evidence">>): Ticket => ({ comms: [], evidence: [], ...t });
  const tickets: Ticket[] = [
    T({
      id: "SW-1042",
      customer: "Kilkenny Packaging Works",
      site: "Purcellsinch, Kilkenny. Line 2",
      region: "Kilkenny",
      asset: "Line 2 infeed conveyor, motor M2-04 (7.5 kW) and starter",
      fault: "Conveyor motor keeps tripping and stops Line 2",
      priority: "P1",
      status: "Awaiting parts",
      electrician: "jamie",
      visits: [
        V(34, "jamie", 2.5, "Reset overload, motor ran on test. No fault found."),
        V(26, "darragh", 3, "Contactor chattering on start. Cleaned contacts and checked coil supply."),
        V(17, "jamie", 3.5, "Replaced overload relay. Ran for two shifts then tripped again."),
        V(9, "jamie", 2, "Main contactor coil failing intermittently. Needs a replacement LC1D50A."),
      ],
      parts: [{ item: "Contactor, 50 A, 230 V AC coil", spec: "Schneider LC1D50A (or equivalent)", qty: 1, estCost: 486, supplier: "Nore Electrical Wholesale" }],
      unresolved: "The replacement contactor was identified on visit 4, nine days ago, but no purchase request was raised.",
      comms: [
        C(9, "15:42", "jamie", "Coil on the main contactor for M2-04 is gone. It needs an LC1D50A. Can someone order it.", "whatsapp"),
        C(2, "08:05", "Gerard Tynan (Kilkenny Packaging Works)", "Line 2 stopped again at 06:30. This is the fourth time since early November. When will it be fixed?", "email"),
      ],
      opened: addDays(today, -35),
      lastUpdate: addDays(today, -2),
    }),
    T({
      id: "SW-1038",
      customer: "Suir Quay Logistics",
      site: "Belview, dock doors 4 to 6",
      region: "Waterford",
      asset: "Dock leveller control panels",
      fault: "Door 5 leveller will not lower; panel faults on interlock",
      priority: "P2",
      status: "Return visit booked",
      electrician: "brian",
      visits: [V(19, "brian", 2, "Interlock limit switch replaced."), V(11, "gavin", 2.5, "Fault returned. Wiring loom chafed at hinge.")],
      parts: [],
      unresolved: "Replacement loom taken from van stock. Loom replacement needs the door out of service for half a day; slot agreed with the warehouse.",
      nextVisit: addDays(today, 1),
      comms: [C(4, "10:10", "marie", "Warehouse manager agreed Friday 07:00 for door 5 to be out of service.", "update")],
      opened: addDays(today, -21),
      lastUpdate: addDays(today, -4),
    }),
    T({
      id: "SW-1037",
      customer: "Kilkenny County Council",
      site: "County Hall, John Street",
      region: "Kilkenny",
      asset: "Emergency lighting, stairs B and C",
      fault: "12 fittings failed the 3 h duration test",
      priority: "P2",
      status: "Ready to book",
      electrician: "mark",
      visits: [V(12, "mark", 4, "Duration test: 12 battery packs failed. Fittings OK.")],
      parts: [{ item: "Emergency light battery packs", spec: "NiCd, 3.6 V 4 Ah", qty: 12, estCost: 384, supplier: "Nore Electrical Wholesale", reqId: "MR-1135" }],
      unresolved: "Battery packs delivered three days ago. Return visit not booked yet.",
      opened: addDays(today, -13),
      lastUpdate: addDays(today, -3),
    }),
    T({
      id: "SW-1049",
      customer: "Castlecomer Credit Union",
      site: "Main Street, Castlecomer, first floor offices",
      region: "Kilkenny",
      asset: "Office lighting controls",
      fault: "Lights stay on overnight in the back office",
      priority: "P3",
      status: "Awaiting parts",
      electrician: "darragh",
      visits: [V(5, "darragh", 1.5, "Two PIR detectors faulty. Ordered replacements.")],
      parts: [{ item: "PIR presence detectors", spec: "Ceiling, DALI", qty: 6, estCost: 534, supplier: "Lumen Lighting Distribution", reqId: "MR-1138" }],
      unresolved: "Detectors due in three days.",
      opened: addDays(today, -6),
      lastUpdate: addDays(today, -3),
    }),
  ];
  const more: [string, string, string, Region, string, string, Ticket["priority"], Ticket["status"], string, number, number, string][] = [
    ["SW-1031", "Nore Valley Foods", "Hebron Industrial Estate, cold store", "Kilkenny", "Cold store door heater circuit", "RCD trips overnight", "P2", "Assigned", "conor", 1, 8, "Insulation test scheduled for the next visit."],
    ["SW-1033", "Ossory Schools Trust", "St Canice's NS, Kilkenny", "Kilkenny", "Fire alarm panel", "Zone 2 fault on panel", "P2", "Return visit booked", "conor", 1, 6, "Detector head swap booked."],
    ["SW-1034", "Selskar Retail", "Selskar Street, Wexford", "Wexford", "Shop front lighting", "Half of the window lighting out", "P3", "Assigned", "karl", 0, 3, "First visit Monday."],
    ["SW-1035", "Riverview Dental", "The Mall, Waterford", "Waterford", "Surgery 2 sockets", "Socket circuit trips when the compressor starts", "P2", "Awaiting verification", "gavin", 2, 10, "Repair done; supervisor to verify."],
    ["SW-1036", "Barrow Valley Developments", "Carlow Business Park, Block A", "Carlow", "Car park lighting", "Six columns out on the north side", "P2", "Assigned", "rory", 1, 7, "Suspected cable damage from groundworks."],
    ["SW-1039", "Slaney Pharma", "Drinagh Business Park, Wexford", "Wexford", "Warehouse dock lights", "Two dock lights flickering", "P3", "Completed", "alan", 1, 15, ""],
    ["SW-1040", "Kilkenny Packaging Works", "Purcellsinch, Kilkenny. Offices", "Kilkenny", "Server room air conditioning supply", "Isolator overheating", "P1", "Completed", "jamie", 1, 12, ""],
    ["SW-1041", "Castlecomer Credit Union", "Main Street, Castlecomer", "Kilkenny", "Intruder alarm supply", "Spur fused at wrong rating", "P3", "Completed", "darragh", 1, 18, ""],
    ["SW-1043", "Fennessy Homes", "Callan Road show house", "Kilkenny", "Heat pump supply", "Heat pump isolator buzzing", "P3", "Assigned", "eoin", 0, 2, "Visit Friday."],
    ["SW-1044", "Liffey Ridge Contractors", "Sir John Rogerson's Quay, site compound", "Dublin", "Site distribution", "110 V transformer tripping", "P2", "Return visit booked", "ronan", 2, 9, "Replacement transformer on site; swap booked."],
    ["SW-1045", "Suir Quay Logistics", "Belview, yard", "Waterford", "Yard floodlights", "Floodlight 3 out", "P3", "New", "", 0, 1, "Not yet assigned."],
    ["SW-1046", "Nore Valley Foods", "Hebron Industrial Estate, packing hall", "Kilkenny", "Packing hall high-bays", "Three fittings dead", "P3", "New", "", 0, 1, "Not yet assigned."],
    ["SW-1047", "Kilkenny County Council", "Dunmore Park depot", "Kilkenny", "Depot gate barrier", "Barrier motor not responding", "P2", "Assigned", "mark", 2, 14, "Motor supply fine; barrier contractor to inspect the gearbox. Third visit due."],
    ["SW-1048", "Ossory Schools Trust", "Gaelscoil, Ballytruckle", "Waterford", "Classroom 5 lighting", "Lighting circuit dead", "P2", "Awaiting verification", "stephen", 1, 5, "Repair done; supervisor to verify."],
  ];
  for (const [id, customer, site, region, asset, fault, priority, status, el, visits, age, unresolved] of more) {
    const vs = Array.from({ length: visits }, (_, i) => V(age - 1 - i * 3, el || "jamie", 1.5 + (i % 2), i === visits - 1 && status === "Completed" ? "Fault cleared and tested." : i === visits - 1 && status === "Awaiting verification" ? "Repaired. Tested. Photos uploaded." : "Investigated, made safe."));
    tickets.push(
      T({
        id,
        customer,
        site,
        region,
        asset,
        fault,
        priority,
        status,
        electrician: el,
        visits: vs,
        parts: [],
        unresolved,
        opened: addDays(today, -age),
        lastUpdate: addDays(today, -Math.max(0, Math.min(age - 1, 2 + (id.charCodeAt(6) % 4)))),
        repair: status === "Completed" || status === "Awaiting verification" ? "Fault located and repaired, circuit tested." : undefined,
        verifiedBy: status === "Completed" ? "noel" : undefined,
        evidence:
          status === "Completed" || status === "Awaiting verification"
            ? [{ id: nid("ev"), at: at(addDays(today, -1), "15:10"), who: el, caption: "After repair, test readings on the board", photo: "/sites/site-11.jpg" }]
            : [],
      }),
    );
  }
  tickets.sort((a, b) => a.id.localeCompare(b.id));

  /* tenders */
  const TD = (t: Tender) => t;
  const est = (v: number, l = 0.5, m = 0.38): Split => {
    const lab = Math.round(v * 0.84 * l);
    const mat = Math.round(v * 0.84 * m);
    return split(lab, mat, Math.round(v * 0.84) - lab - mat);
  };
  const tenders: Tender[] = [
    TD({
      id: "TN-0611",
      project: "Carlow Industrial Estate, Unit 4 fit-out",
      contractor: "Barrowline Contracts",
      region: "Carlow",
      sector: "Industrial",
      estimator: "eamon",
      value: 612400,
      deadline: addDays(today, -66),
      submitted: addDays(today, -64),
      stage: "Awaiting Decision",
      evidence: [
        { source: "Excel", date: addDays(today, -30), note: "Estimating log, row 211: \"Lost, price\" (no source, entered by unknown)" },
        { source: "Outlook", date: addDays(today, -22), note: "Note on file: \"Still with QS, decision before Christmas\"" },
        { source: "Outlook", date: addDays(today, -15), note: "Email from Ciara Dunphy, QS at Barrowline Contracts: \"The Unit 4 electrical package went to Ferris Electrical Services at €588,900. Thanks for pricing it.\" Filed to the shared inbox, not yet logged in the register." },
      ],
      lastVerified: addDays(today, -40),
      conflict: "Excel log says lost on price; Outlook note says still with the QS. No successful contractor recorded.",
      followUp: { owner: "eamon", due: addDays(today, -5), note: "Confirm the outcome with Barrowline's QS" },
      estimate: est(612400, 0.44, 0.42),
      docs: ["Tender return form.pdf", "Pricing workbook TN-0611.xlsx", "Barrowline tender drawings rev P2.pdf"],
    }),
    TD({ id: "TN-0598", project: "Kilkenny Ring Road lighting, section D", contractor: "Kilkenny County Council", region: "Kilkenny", sector: "Public Lighting", estimator: "fiona", value: 286000, deadline: addDays(today, -88), submitted: addDays(today, -88), stage: "Won", winner: "Moroney Electrical", winningPrice: 286000, evidence: [{ source: "Outlook", date: addDays(today, -60), note: "Letter of award received" }], lastVerified: addDays(today, -60), estimate: est(286000, 0.35, 0.45), docs: ["Form of tender.pdf"], jobId: undefined }),
    TD({ id: "TN-0601", project: "Wexford Primary Care Centre", contractor: "Liffey Ridge Contractors", region: "Wexford", sector: "Commercial", estimator: "fiona", value: 538000, deadline: addDays(today, -120), submitted: addDays(today, -120), stage: "Won", winner: "Moroney Electrical", winningPrice: 538000, evidence: [{ source: "Outlook", date: addDays(today, -96), note: "Subcontract order received" }], lastVerified: addDays(today, -96), jobId: "ME-2488", estimate: est(538000), docs: ["Subcontract order.pdf"] }),
    TD({ id: "TN-0603", project: "Waterford Gaelscoil phase 2", contractor: "Dunmore Build Group", region: "Waterford", sector: "Commercial", estimator: "eamon", value: 244000, deadline: addDays(today, -75), submitted: addDays(today, -75), stage: "Lost", winner: "Déise Electrical", winningPrice: 229500, evidence: [{ source: "Outlook", date: addDays(today, -41), note: "Dunmore confirmed award to Déise Electrical at €229,500" }], lastVerified: addDays(today, -41), estimate: est(244000), docs: [] }),
    TD({ id: "TN-0605", project: "Slaney Pharma warehouse extension", contractor: "Castlecomer Civil", region: "Wexford", sector: "Industrial", estimator: "fiona", value: 389000, deadline: addDays(today, -52), submitted: addDays(today, -52), stage: "Awaiting Decision", evidence: [{ source: "Outlook", date: addDays(today, -12), note: "Castlecomer Civil: shortlisted, post-tender meeting in January" }], lastVerified: addDays(today, -12), estimate: est(389000, 0.45, 0.4), docs: [] }),
    TD({ id: "TN-0606", project: "Dublin 8 student residence, 212 beds", contractor: "Liffey Ridge Contractors", region: "Dublin", sector: "Residential", estimator: "fiona", value: 1240000, deadline: addDays(today, -47), submitted: addDays(today, -47), stage: "Awaiting Decision", evidence: [{ source: "Phone", date: addDays(today, -38), note: "QS said decision mid-January" }], lastVerified: addDays(today, -38), followUp: { owner: "fiona", due: addDays(today, 2), note: "Ask for the post-tender clarification list" }, estimate: est(1240000, 0.5, 0.4), docs: [] }),
    TD({ id: "TN-0607", project: "Carlow town LED retrofit, phase 4", contractor: "Carlow County Council", region: "Carlow", sector: "Public Lighting", estimator: "eamon", value: 231000, deadline: addDays(today, -36), submitted: addDays(today, -36), stage: "Awaiting Decision", evidence: [{ source: "Outlook", date: addDays(today, -20), note: "Council: evaluation under way" }], lastVerified: addDays(today, -20), estimate: est(231000, 0.35, 0.45), docs: [] }),
    TD({ id: "TN-0608", project: "Enniscorthy nursing home extension", contractor: "Dunmore Build Group", region: "Wexford", sector: "Commercial", estimator: "eamon", value: 176500, deadline: addDays(today, -31), submitted: addDays(today, -31), stage: "Awaiting Decision", evidence: [], lastVerified: undefined, estimate: est(176500), docs: [] }),
    TD({ id: "TN-0609", project: "Ferrybank housing, phase 2 (40 units)", contractor: "Dunmore Build Group", region: "Waterford", sector: "Residential", estimator: "fiona", value: 468000, deadline: addDays(today, -9), submitted: addDays(today, -9), stage: "Submitted", evidence: [{ source: "Pulse", date: addDays(today, -9), note: "Submitted through the Dunmore portal" }], lastVerified: addDays(today, -9), estimate: est(468000, 0.52, 0.4), docs: [] }),
    TD({ id: "TN-0610", project: "Callan GAA floodlighting", contractor: "Callan GAA Club", region: "Kilkenny", sector: "Public Lighting", estimator: "eamon", value: 92400, deadline: addDays(today, -40), submitted: addDays(today, -40), stage: "Won", winner: "Moroney Electrical", winningPrice: 92400, evidence: [{ source: "Outlook", date: addDays(today, -6), note: "Club secretary confirmed award by email" }], lastVerified: addDays(today, -6), estimate: est(92400, 0.38, 0.44), docs: ["Floodlighting design.pdf", "Pricing workbook TN-0610.xlsx"] }),
    TD({ id: "TN-0612", project: "Kilkenny Packaging Works, warehouse lighting", contractor: "Kilkenny Packaging Works", region: "Kilkenny", sector: "Industrial", estimator: "eamon", value: 84500, deadline: addDays(today, 4), stage: "Pricing", evidence: [], estimate: est(84500), docs: ["Enquiry email.pdf"] }),
    TD({ id: "TN-0613", project: "Waterford IT campus, data hall", contractor: "Liffey Ridge Contractors", region: "Waterford", sector: "Commercial", estimator: "fiona", value: 742000, deadline: addDays(today, 8), stage: "Pricing", evidence: [], estimate: est(742000, 0.46, 0.4), docs: ["Tender drawings E-series.pdf"] }),
    TD({ id: "TN-0614", project: "New Ross library refurbishment", contractor: "Castlecomer Civil", region: "Wexford", sector: "Commercial", estimator: "eamon", value: 138000, deadline: addDays(today, 13), stage: "Pricing", evidence: [], estimate: est(138000), docs: [] }),
    TD({ id: "TN-0615", project: "Graiguecullen primary school", contractor: "Barrowline Contracts", region: "Carlow", sector: "Commercial", estimator: "fiona", value: 0, deadline: addDays(today, 22), stage: "Reviewing", evidence: [], estimate: split(0, 0, 0), docs: ["Invitation to tender.pdf"] }),
    TD({ id: "TN-0616", project: "Thomastown wastewater plant MCC", contractor: "Castlecomer Civil", region: "Kilkenny", sector: "Industrial", estimator: "eamon", value: 0, deadline: addDays(today, 30), stage: "Enquiry", evidence: [], estimate: split(0, 0, 0), docs: [] }),
  ];

  /* the roster week: this week, or next week from Saturday on */
  const wd = weekday(today);
  const rosterMon = wd >= 5 ? addDays(mondayOf(today), 7) : mondayOf(today);
  const sat = addDays(rosterMon, 5);
  const shifts: Shift[] = [];
  let sh = 0;
  const S = (person: string, date: string, kind: Shift["kind"], label: string, hours: number, ref: { jobId?: string; ticketId?: string } = {}, lead = false) =>
    shifts.push({ id: `SH-${++sh}`, person, date, kind, label, hours, lead, ...ref });
  const activeOnSite = jobs.filter((j) => ["In Progress", "Testing & Snagging", "Scheduled"].includes(j.stage));
  const leave: Record<string, number[]> = { rory: [0, 1, 2, 3, 4], kevin: [3, 4], sophie: [4] };
  for (const [fi, p] of field.entries()) {
    const pool = activeOnSite.filter((j) => j.region === p.base);
    for (let d = 0; d < 5; d++) {
      const date = addDays(rosterMon, d);
      if (leave[p.id]?.includes(d)) {
        S(p.id, date, "leave", "Annual leave (Blip)", 0);
        continue;
      }
      if (p.id === "ethan" && d === 2) {
        S(p.id, date, "training", "Safe Pass renewal", 8);
        continue;
      }
      if (p.id === "jamie") {
        S(p.id, date, "site", d === 1 ? "SW-1040 follow-up" : "Kilkenny Packaging Works maintenance", 8, { jobId: "ME-2503" });
        continue;
      }
      if (p.id === "tadhg") {
        S(p.id, date, "site", "ME-2481 Block B", 9, { jobId: "ME-2481" }, true);
        continue;
      }
      if (["liam", "niall", "cian", "luke"].includes(p.id)) {
        S(p.id, date, "site", "ME-2481 Block B", 9, { jobId: "ME-2481" });
        continue;
      }
      const j = pool.length ? pool[(d + fi) % pool.length] : undefined;
      if (!j) {
        S(p.id, date, "office", "Yard and stores, Cillin Hill", 8);
        continue;
      }
      S(p.id, date, "site", `${j.id} ${j.title.split(",")[0]}`, 8.5, { jobId: j.id }, p.kind === "supervisor");
    }
  }
  // Story 4: Saturday shutdown at Nore Valley Foods, three electricians and nobody supervising.
  for (const p of ["conor", "eoin", "mark"]) S(p, sat, "site", "ME-2506 Nore Valley Foods shutdown", 10, { jobId: "ME-2506" });

  const needs: WorkNeed[] = [
    { id: "WN-1", date: addDays(rosterMon, 3), ticketId: "SW-1037", label: "SW-1037 replace 12 emergency battery packs, County Hall", people: 1, skill: "Emergency lighting", needsSupervisor: false, region: "Kilkenny" },
    { id: "WN-2", date: addDays(rosterMon, 3), jobId: "ME-2493", label: "ME-2493 Thomastown lux survey and testing", people: 2, skill: "Testing & inspection", needsSupervisor: false, region: "Kilkenny" },
    { id: "WN-3", date: addDays(rosterMon, 4), jobId: "ME-2486", label: "ME-2486 New Ross setting out", people: 1, skill: "Public lighting", needsSupervisor: false, region: "Wexford" },
    { id: "WN-4", date: sat, jobId: "ME-2506", label: "ME-2506 Saturday shutdown: supervisor required", people: 1, skill: "Supervisor", needsSupervisor: true, region: "Kilkenny" },
  ];

  /* quality and supervision */
  const Q = (q: Omit<QualityItem, "raised" | "due" | "evidence"> & { raisedAgo: number; dueIn: number; evidence?: string[] }): QualityItem => {
    const { raisedAgo, dueIn, ...rest } = q;
    return { evidence: [], ...rest, raised: addDays(today, -raisedAgo), due: addDays(today, dueIn) };
  };
  const quality: QualityItem[] = [
    Q({ id: "QA-201", jobId: "ME-2477", type: "Snag", title: "Sounder circuit fault in strongroom, zone 3", severity: "Critical", status: "Open", owner: "noel", raisedAgo: 3, dueIn: 1 }),
    Q({ id: "QA-202", jobId: "ME-2477", type: "Mandatory check", title: "Safe Electric completion certificate issued", severity: "Major", status: "Closed", owner: "noel", raisedAgo: 6, dueIn: -1, mandatory: true, closedBy: "grainne", evidence: ["Completion cert 23-118842.pdf"] }),
    Q({ id: "QA-203", jobId: "ME-2477", type: "Mandatory check", title: "Fire alarm commissioning certificate (IS 3218)", severity: "Major", status: "Open", owner: "noel", raisedAgo: 6, dueIn: 1, mandatory: true }),
    Q({ id: "QA-204", jobId: "ME-2499", type: "Mandatory check", title: "Safe Electric completion certificate issued", severity: "Major", status: "Closed", owner: "noel", raisedAgo: 5, dueIn: -2, mandatory: true, closedBy: "grainne", evidence: ["Completion cert 23-118790.pdf"] }),
    Q({ id: "QA-205", jobId: "ME-2499", type: "Mandatory check", title: "Emergency lighting 3 h duration test (IS 3217)", severity: "Major", status: "Closed", owner: "noel", raisedAgo: 5, dueIn: -2, mandatory: true, closedBy: "grainne", evidence: ["Duration test log.pdf"] }),
    Q({ id: "QA-206", jobId: "ME-2481", type: "Snag", title: "Containment not fixed at 1.2 m centres, Level 1 east corridor", severity: "Major", status: "In progress", owner: "tadhg", raisedAgo: 5, dueIn: 2, evidence: ["IMG_4471.jpg"] }),
    Q({ id: "QA-207", jobId: "ME-2481", type: "Snag", title: "Circuit charts missing on DB-1B", severity: "Minor", status: "Open", owner: "tadhg", raisedAgo: 4, dueIn: 5 }),
    Q({ id: "QA-208", jobId: "ME-2481", type: "Inspection", title: "Mid-stage inspection, Block B Level 2", severity: "Major", status: "Awaiting inspection", owner: "grainne", raisedAgo: 1, dueIn: 3 }),
    Q({ id: "QA-209", jobId: "ME-2474", type: "Mandatory check", title: "Insulation resistance and loop test results uploaded", severity: "Major", status: "Open", owner: "kevin", raisedAgo: 4, dueIn: 4, mandatory: true }),
    Q({ id: "QA-210", jobId: "ME-2474", type: "Snag", title: "Cable gland shrouds missing on MCC section 3", severity: "Minor", status: "Open", owner: "kevin", raisedAgo: 2, dueIn: 6 }),
    Q({ id: "QA-211", jobId: "ME-2472", type: "Snag", title: "Emergency luminaire failed duration test, classroom 4", severity: "Major", status: "In progress", owner: "noel", raisedAgo: 6, dueIn: 1 }),
    Q({ id: "QA-212", jobId: "ME-2493", type: "Mandatory check", title: "Lighting level survey against design (EN 13201)", severity: "Major", status: "Open", owner: "noel", raisedAgo: 3, dueIn: 5, mandatory: true }),
    Q({ id: "QA-213", jobId: "ME-2480", type: "Snag", title: "Smoke alarm interlink fault, unit 4", severity: "Minor", status: "Open", owner: "noel", raisedAgo: 3, dueIn: 2 }),
    Q({ id: "QA-214", ticketId: "SW-1042", type: "Repeat repair", title: "Line 2 conveyor: four visits, root cause not cleared", severity: "Major", status: "Open", owner: "grainne", raisedAgo: 9, dueIn: 3 }),
    Q({ id: "QA-215", ticketId: "SW-1038", type: "Repeat repair", title: "Dock door 5: fault returned after first repair", severity: "Minor", status: "In progress", owner: "kevin", raisedAgo: 11, dueIn: 1 }),
    Q({ id: "QA-216", jobId: "ME-2468", type: "Corrective action", title: "Toolbox talk on isolation and lock-off after near miss", severity: "Major", status: "In progress", owner: "grainne", raisedAgo: 8, dueIn: 2 }),
    Q({ id: "QA-217", jobId: "ME-2459", type: "Inspection", title: "Quality audit, Ferrybank units 20 to 30", severity: "Minor", status: "Open", owner: "grainne", raisedAgo: 2, dueIn: 2 }),
    Q({ id: "QA-218", jobId: "ME-2468", type: "Snag", title: "ATEX inspection dossier incomplete (zone drawings rev C)", severity: "Major", status: "Open", owner: "ciaran", raisedAgo: 7, dueIn: 4 }),
    Q({ id: "QA-219", jobId: "ME-2490", type: "Snag", title: "Column door labels missing, 6 no.", severity: "Minor", status: "Closed", owner: "paddy", raisedAgo: 12, dueIn: -6, closedBy: "grainne" }),
    Q({ id: "QA-220", jobId: "ME-2480", type: "Mandatory check", title: "Safe Electric completion certificates, 6 units", severity: "Major", status: "Open", owner: "noel", raisedAgo: 3, dueIn: 6, mandatory: true }),
  ];

  /* management actions */
  const A = (id: string, title: string, owner: string, due: number, meeting: Action["meeting"], ref: Action["ref"], carried = 0, raisedAgo = 7): Action => ({
    id,
    title,
    ref,
    owner,
    due: addDays(today, due),
    status: "Open",
    raisedBy: "sean",
    raisedOn: addDays(today, -raisedAgo),
    meeting,
    history: [{ at: at(addDays(today, -raisedAgo), "10:20"), text: "Raised at the contracts managers meeting" }],
    carried,
  });
  const actions: Action[] = [
    A("ACT-296", "Get an energisation date from ESB Networks for the Greenway feeder pillar", "paddy", 2, "contracts", { kind: "job", id: "ME-2478" }),
    A("ACT-297", "Agree a revised second-fix sequence with Ossory Construction, Loughboy", "declan", -3, "contracts", { kind: "job", id: "ME-2462" }, 1, 14),
    A("ACT-298", "Get the canteen PO number from Nore Valley Foods procurement", "declan", -6, "smallworks", { kind: "job", id: "ME-2505" }, 2, 21),
    A("ACT-299", "Price variation V-02 (out-of-hours working) for Barrow Valley Developments", "orla", 1, "contracts", { kind: "job", id: "ME-2481" }),
    A("ACT-300", "Verify outcomes of all tenders submitted more than 30 days ago", "fiona", 0, "estimating", { kind: "tender", id: "TN-0611" }, 1, 14),
  ];
  /* ACT-301: raised by Sean from Monday's 07:00 costing report; Orla's draft is in, the decision is Thursday's. */
  {
    const mon = mondayOf(today);
    const thu = addDays(mon, 3);
    const due = thu >= today ? thu : addDays(thu, 7);
    const hist = [{ at: at(mon, "09:12"), text: "Raised from Monday's 07:00 costing report" }];
    if (today > mon) hist.push({ at: at(today, "07:40"), text: "Draft recovery plan attached by Orla Kavanagh (labour resequencing, V-02)" });
    actions.unshift({ id: "ACT-301", title: "Recovery plan for ME-2481: bring the forecast back towards budget (€46,000 over)", ref: { kind: "job", id: "ME-2481" }, owner: "orla", due, status: "Open", raisedBy: "sean", raisedOn: mon, meeting: "contracts", history: hist, carried: 0 });
    j2481.recovery = "ACT-301, Orla Kavanagh, for Thursday's contracts meeting";
  }
  const lastThu = addDays(mondayOf(today), weekday(today) >= 3 ? -4 : -11);
  const meetings: Meeting[] = [
    {
      id: "MTG-41",
      kind: "contracts",
      date: lastThu,
      status: "Closed",
      index: 0,
      decisions: [
        { ref: "ME-2462", text: "Declan to agree a revised second-fix sequence with Ossory Construction.", at: at(lastThu, "09:40"), action: "ACT-297" },
        { ref: "ME-2481", text: "Orla to price V-02 before the client meeting.", at: at(lastThu, "09:55"), action: "ACT-299" },
        { ref: "ME-2478", text: "Paddy to chase ESB Networks weekly until a date is given.", at: at(lastThu, "10:05"), action: "ACT-296" },
      ],
    },
  ];

  /* WhatsApp messages waiting to become job updates */
  const W = (id: string, from: string, ago: number, hhmm: string, text: string, ref: { jobId?: string; ticketId?: string }, proposal: WaMessage["proposal"], photo?: string): WaMessage => ({
    id,
    from,
    at: at(addDays(today, -ago), hhmm),
    text,
    photo,
    ...ref,
    proposal,
    status: "New",
  });
  const wa: WaMessage[] = [
    W("WA-881", "tadhg", 0, "07:48", "Level 1 containment all re-fixed and signed off by Gráinne's checklist. Starting first fix lighting on Level 2 Monday. Could do with 2 more lads for 3 days.", { jobId: "ME-2481" }, { progress: 80, note: "Level 1 containment re-fixed and checked. Level 2 first fix lighting starts Monday. Supervisor requests two extra electricians for three days." }, "/sites/site-2.jpg"),
    W("WA-882", "conor", 1, "16:31", "Thomastown columns 14 to 22 energised. Lux readings look good on the first 6.", { jobId: "ME-2493" }, { progress: 92, note: "Columns 14 to 22 energised. Early lux readings within design on six columns." }, "/sites/public-lighting.jpg"),
    W("WA-883", "noel", 1, "17:02", "Callan Road all units tested. Unit 4 interlink still not talking, back Friday with a new base.", { jobId: "ME-2480" }, { note: "All six units tested. Unit 4 smoke alarm interlink still faulty; return Friday with a replacement base." }),
    W("WA-884", "brian", 0, "08:15", "Door 5 loom in the van. All set for Friday 7am.", { ticketId: "SW-1038" }, { note: "Replacement loom collected; ready for Friday 07:00.", ticketStatus: "Return visit booked" }),
  ];

  const sources: Source[] = [
    { id: "LiveCosts", owner: "rachel", holds: "Job budgets, labour, materials and subcontract postings, commitments", lastRefresh: at(today, "06:12"), cadence: "Nightly at 06:00", records: txns.length, matches: [{ id: "LCM-1", text: "3 labour lines coded to job 2841, which does not exist. Likely a transposed ME-2481.", resolved: false, fix: "Re-code to ME-2481" }] },
    { id: "Blip", owner: "rachel", holds: "Clock-ins, hours, leave and absence", lastRefresh: at(today, "06:30"), cadence: "Every 30 minutes", records: 1842, matches: [{ id: "BLM-1", text: "Rory Dunphy has 9.5 h clocked last Saturday with no rostered shift.", resolved: false, fix: "Attach to ME-2481 weekend working" }] },
    { id: "Excel", owner: "fiona", holds: "Estimating workbooks, tender log, manual management reports", lastRefresh: at(addDays(today, -1), "17:40"), cadence: "On upload", records: 211, matches: [{ id: "XLM-1", text: "Tender log row 211 (TN-0611) says \"Lost, price\" but Outlook says the tender is still with the QS.", resolved: false, fix: "Send to the tender register to verify" }] },
    { id: "Outlook", owner: "sean", holds: "Correspondence, tender results, job updates", lastRefresh: at(today, "07:55"), cadence: "Every 5 minutes", records: 6408, matches: [] },
    { id: "WhatsApp", owner: "marie", holds: "Messages and photos from site crews", lastRefresh: at(today, "08:15"), cadence: "Live", records: 3127, matches: [] },
  ];

  const everyone = ["sean", "rachel", "orla", "declan", "ciaran", "paddy"];
  const schedules: ScheduledReport[] = [
    { id: "SCH-1", report: "costing", cadence: "Every Monday", time: "07:00", recipients: everyone, enabled: true, lastSent: at(mondayOf(today), "07:00") },
    { id: "SCH-2", report: "contracts", cadence: "Every Thursday", time: "08:00", recipients: ["sean", "orla", "declan", "ciaran", "paddy"], enabled: true },
    { id: "SCH-3", report: "estimating", cadence: "Every Thursday", time: "10:30", recipients: ["sean", "fiona", "eamon"], enabled: true },
    { id: "SCH-4", report: "smallworks", cadence: "Every Friday", time: "12:00", recipients: ["sean", "marie", "declan"], enabled: true },
    { id: "SCH-5", report: "labour", cadence: "Every Friday", time: "15:00", recipients: ["sean", "orla", "declan", "ciaran", "paddy"], enabled: false },
  ];

  const log = [
    { id: nid("lg"), at: at(today, "06:12"), who: "LiveCosts", text: `Imported ${txns.filter((t) => t.date >= addDays(today, -7)).length} cost postings for week ${isoWeek(today)}`, ref: undefined },
    { id: nid("lg"), at: at(today, "06:30"), who: "Blip", text: "Synced hours and leave for 25 field staff" },
    { id: nid("lg"), at: at(today, "07:02"), who: "Commercial Analyst", text: "ME-2481 forecast moved €12,500 since Monday's report", ref: { kind: "job" as const, id: "ME-2481" } },
    { id: nid("lg"), at: at(today, "07:15"), who: "Roster Assistant", text: "Saturday shutdown ME-2506 has three electricians and no supervisor", ref: { kind: "job" as const, id: "ME-2506" } },
    { id: nid("lg"), at: at(today, "07:40"), who: "Maintenance Coordinator", text: "SW-1042: part identified nine days ago, no purchase request", ref: { kind: "ticket" as const, id: "SW-1042" } },
    { id: nid("lg"), at: at(addDays(today, -1), "16:31"), who: "conor", text: "WhatsApp: Thomastown columns 14 to 22 energised", ref: { kind: "job" as const, id: "ME-2493" } },
    { id: nid("lg"), at: at(addDays(today, -2), "08:05"), who: "Outlook", text: "Kilkenny Packaging Works: Line 2 stopped again", ref: { kind: "ticket" as const, id: "SW-1042" } },
  ];

  return {
    version: SEED_VERSION,
    seededOn: today,
    today,
    persona: "sean",
    staleDays: 7,
    people,
    jobs,
    txns,
    materials,
    tickets,
    tenders,
    shifts,
    needs,
    proposed: null,
    rosterPublished: null,
    quality,
    actions,
    meetings,
    wa,
    sources,
    schedules,
    reports: [{ id: "RPT-1", report: "costing", at: at(mondayOf(today), "07:00"), by: "Scheduled", period: `Week ${isoWeek(today)}` }],
    log,
    lastImport: nowStamp,
    seq,
  };
}

export const ROSTER_WEEK = (today: string) => (weekday(today) >= 5 ? addDays(mondayOf(today), 7) : mondayOf(today));
export type { CostKind };
