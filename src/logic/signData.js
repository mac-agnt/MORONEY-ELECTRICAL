/* Signatures (Work › Signatures): seed data for the e-sign tab.
   Re-skin per client like data.js: people, documents and wording all live here.
   Times are minutes before the page loads, so the demo always reads as recent.
   All parties apart from Moroney Electrical, and every figure, are fictional. */

const D = 1440, H = 60;

/* Who is signed in. Envelopes with this email show "Your turn to sign". */
export const SIGN_ME = { name: "Sean Moroney", email: "sean@moroney.ie" };

/* One colour per signer, in the order they are added. Muted enough to read on dark and light. */
export const SIGN_COLORS = ["#5b8def", "#d98a3a", "#a07ad6", "#2fa39a"];

/* Shown in the audit trail next to each signer's IP. */
export const SIGN_WHERE = "Kilkenny, IE";

/* Closing clauses every seeded document shares. */
export const SIGN_COMMON_CLAUSES = [
  ["Notices", "Notices under this agreement are given in writing to the addresses above, or by email to the named contacts, and take effect on the next working day."],
  ["Entire agreement", "This document is the whole agreement between the parties on its subject. It replaces any earlier understanding, written or spoken."],
  ["Governing law", "This agreement is governed by the laws of Ireland. The parties submit to the jurisdiction of the Irish courts."]
];

/* Documents render as real pages. `sides` label the two signature columns; `org`/`addr` set the letterhead. */
export const SIGN_DOCS = {
  "variation": {
    title: "Variation Instruction VI-07, ME-2481", ref: "ME-2481-VI-07",
    intro: "This instruction is made under the contract of 02/06/2026 between Barrow Valley Developments Ltd of Carlow Business Park, Carlow (“the Employer”) and Moroney Electrical Contractors (Kilkenny) Ltd of Unit 5 Cillin Hill, Dublin Road, Kilkenny (“the Contractor”) for the electrical fit-out at Carlow Business Park.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "For Barrow Valley Developments Ltd"],
    clauses: [
      ["Instruction", "The Employer instructs the revised layout for Units 3 and 4 shown on drawing BV-E-214 rev D, issued 06/11/2026: relocated lighting, additional small power and re-routed containment."],
      ["Value", "The variation is valued at €19,000 plus VAT, priced from the schedule of rates in appendix C of the contract. The breakdown is attached as schedule 1."],
      ["Contract sum", "The contract sum moves from €485,000 to €504,000 plus VAT. The revised sum is included in the next monthly valuation."],
      ["Programme", "The work is carried out within the current programme. Practical completion stays at 26/03/2027."],
      ["Effect", "All other terms of the contract stay the same. Work under this instruction starts once both parties have signed."]
    ]
  },
  "subcontract": {
    title: "Subcontract Order, Cable Containment", ref: "SO-2481-03",
    intro: "This order is made between Moroney Electrical Contractors (Kilkenny) Ltd (“Moroney Electrical”) and Castle Containment Services Ltd of Tullow Road, Carlow (“the Subcontractor”) for cable containment on job ME-2481, Carlow Business Park.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "For Castle Containment Services Ltd"],
    clauses: [
      ["Scope", "Supply and install cable tray, basket and trunking to Units 1 to 4 and the risers, as shown on drawings BV-E-201 to BV-E-214, including supports and fire stopping where containment passes through walls."],
      ["Price", "€34,250 plus VAT, fixed. Measured variations are valued at the rates in schedule 2."],
      ["Payment", "Monthly valuations, paid thirty days from the end of the month in which the valuation is agreed. Retention of 5% is held until practical completion."],
      ["Programme", "On site from 16/11/2026 for eight weeks, following the programme issued by the Moroney Electrical site supervisor, Noel Comerford."],
      ["Safety", "The Subcontractor's operatives hold current Safe Pass cards, attend the site induction and work to the RAMS issued for the job."]
    ]
  },
  "completion": {
    title: "Completion Certificate Sign-off, ME-2494", ref: "ME-2494-CC-01",
    intro: "This sign-off covers the electrical completion certificate for the rewire of Castlecomer Credit Union, Main Street, Castlecomer, carried out by Moroney Electrical Contractors (Kilkenny) Ltd, a registered electrical contractor with Safe Electric.",
    sides: ["Checked for Moroney Electrical", "Countersigned for Moroney Electrical"],
    clauses: [
      ["Installation", "Full rewire of the ground and first floors: new distribution board, lighting, small power, data cabinet supply and emergency lighting."],
      ["Inspection and testing", "Tested on 11/12/2026 and 14/12/2026. The schedule of test results is attached, with every circuit within the limits in I.S. 10101."],
      ["Certificate", "Completion certificate 0418236 is issued to Castlecomer Credit Union and logged with Safe Electric once both signatures are in place."],
      ["Handover", "As-fitted drawings, the circuit chart and the emergency lighting log book are handed to the branch manager with the certificate."]
    ]
  },
  "rams": {
    title: "RAMS Acknowledgement, Main Switchroom Shutdown", ref: "ME-2506-RAMS-B",
    intro: "This acknowledgement covers the risk assessment and method statement, revision B, for the main switchroom shutdown at Nore Valley Foods, Ferrybank, on Saturday 19/12/2026 (job ME-2506), carried out by Moroney Electrical Contractors (Kilkenny) Ltd.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "For Nore Valley Foods Ltd"],
    clauses: [
      ["Shutdown window", "Isolation at 06:00 and power restored by 18:00. Cold stores run on hired generators for the full window."],
      ["Permit to work", "The Nore Valley Foods engineering manager issues the permit. Moroney Electrical locks and tags every isolation point and logs it on the permit sheet."],
      ["Supervision", "A Moroney Electrical site supervisor is on site from isolation until power is restored and the permit is handed back."],
      ["Briefing", "Everyone on site attends the 05:45 briefing and signs the RAMS before work starts. Visitors are escorted."],
      ["Emergency", "First aiders and the assembly point are named in section 6 of the RAMS. The switchroom stays locked when unattended."]
    ]
  },
  "credit": {
    title: "Credit Account Application", ref: "NEW-CA-2026-087", org: "NORE ELECTRICAL WHOLESALE", addr: "Purcellsinch Business Park, Kilkenny",
    intro: "This application is made by Moroney Electrical Contractors (Kilkenny) Ltd of Unit 5 Cillin Hill, Dublin Road, Kilkenny R95 EH1R (“the Applicant”) to Nore Electrical Wholesale Ltd (“the Supplier”) for a credit account.",
    sides: ["For Nore Electrical Wholesale Ltd", "For Moroney Electrical Contractors (Kilkenny) Ltd"],
    clauses: [
      ["Credit requested", "A limit of €60,000 on thirty-day terms, for cable, switchgear, lighting and accessories collected from the branch or delivered to site."],
      ["Ordering", "Orders are placed by named staff only, each against a Moroney Electrical purchase order number. Shane Tobin, Purchasing Manager, holds the list of named staff."],
      ["Delivery", "Orders placed before 15:00 are delivered next working day to sites in Kilkenny, Carlow, Waterford and Wexford."],
      ["Retention of title", "Goods remain the property of the Supplier until they are paid for in full, even where they have been installed."],
      ["Late payment", "Overdue balances carry interest under the European Communities (Late Payment in Commercial Transactions) Regulations 2012."]
    ]
  },
  "supply": {
    title: "Supply Terms 2027", ref: "SES-ST-2027-012", org: "SOUTHEAST SWITCHGEAR", addr: "IDA Business Park, Waterford",
    intro: "These terms are agreed between Southeast Switchgear Ltd of Waterford (“the Supplier”) and Moroney Electrical Contractors (Kilkenny) Ltd (“the Customer”) for 2027.",
    sides: ["For Southeast Switchgear Ltd", "For Moroney Electrical Contractors (Kilkenny) Ltd"],
    clauses: [
      ["Products", "Distribution boards, MCCBs, ACBs and bespoke panel builds, as listed in schedule 1."],
      ["Pricing", "Schedule 1 prices hold from 01/01/2027 to 30/06/2027 and are then reviewed with thirty days' notice."],
      ["Lead times", "Stock boards within three working days. Panel builds within six weeks of approved drawings."],
      ["Shutdown support", "For planned shutdowns, the Supplier delivers the day before and holds a spare MCCB of each rating on site until power is restored."]
    ]
  },
  "calloff": {
    title: "Call-off 14, Callan Road Public Lighting", ref: "KCC-PL-L2-014", org: "KILKENNY COUNTY COUNCIL", addr: "County Hall, John Street, Kilkenny",
    intro: "This call-off is made under Lot 2 of the public lighting framework between Kilkenny County Council (“the Council”) and Moroney Electrical Contractors (Kilkenny) Ltd (“the Contractor”).",
    sides: ["For Kilkenny County Council", "For Moroney Electrical Contractors (Kilkenny) Ltd"],
    clauses: [
      ["Works", "Replace 46 sodium lanterns with LED lanterns on the Callan Road, including new photocells and column testing."],
      ["Price", "€38,640 plus VAT, priced from the framework schedule of rates."],
      ["Programme", "Works complete within six weeks of the order. Night work only on the national route section."],
      ["Traffic management", "The Contractor provides traffic management to Chapter 8 and books road space with the Council two weeks ahead."]
    ]
  },
  "weekend": {
    title: "Weekend Supervision Assignment, ME-2506", ref: "ME-HR-2026-041",
    intro: "This letter confirms a weekend supervision assignment between Moroney Electrical Contractors (Kilkenny) Ltd (“the Company”) and the site supervisor named below. All other terms of employment stay the same.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "Site supervisor"],
    clauses: [
      ["Assignment", "Site supervisor for the main switchroom shutdown at Nore Valley Foods, Saturday 19/12/2026, 05:30 to 18:30."],
      ["Pay", "Saturday hours at time and a half, plus a supervision allowance of €120 for the day."],
      ["Responsibilities", "Runs the 05:45 briefing, holds the permit to work with the Nore Valley Foods engineering manager and signs off each isolation."],
      ["Time off", "A day in lieu is taken within four weeks, agreed with the contracts manager."]
    ]
  },
  "framework": {
    title: "Public Lighting Framework 2025 to 2028, Lot 2", ref: "KCC-PL-L2",
    intro: "This framework is made between Kilkenny County Council and Moroney Electrical Contractors (Kilkenny) Ltd for the maintenance and upgrade of public lighting across County Kilkenny.",
    sides: ["For Kilkenny County Council", "For Moroney Electrical Contractors (Kilkenny) Ltd"],
    clauses: [
      ["Term", "Three years from 01/03/2025, with an option to extend by one year."],
      ["Response", "Faults are attended within five working days, or within 24 hours where the Council marks them urgent."],
      ["Pricing", "Call-offs are priced from the schedule of rates, reviewed each March in line with the SEO rates for the sector."]
    ]
  },
  "quote": {
    title: "Small Works Quote Acceptance, Q-3318", ref: "Q-3318",
    intro: "Quote Q-3318 from Moroney Electrical Contractors (Kilkenny) Ltd to Slaney Pharma, Wexford, for two EV chargers in the visitor car park. Signing below accepts the quote.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "Accepted for the customer"],
    clauses: [
      ["Scope", "Supply and install two 22 kW EV chargers, a new submain from the main LV board and ducting to the car park."],
      ["Price", "€14,860 plus VAT at 13.5%, held for thirty days from the date of the quote."],
      ["Payment", "Invoiced on completion, due thirty days after the completion certificate is issued."]
    ]
  },
  "licence": {
    title: "Licence Agreement, Storage Compound", ref: "ME-LIC-2026-002",
    intro: "This licence is made between Purcellsinch Estates Ltd (“the Licensor”) and Moroney Electrical Contractors (Kilkenny) Ltd (“the Licensee”) for a fenced storage compound at Purcellsinch Business Park, Kilkenny.",
    sides: ["For Purcellsinch Estates Ltd", "For Moroney Electrical Contractors (Kilkenny) Ltd"],
    clauses: [
      ["Use", "Storage of cable drums, containment and lighting columns, and parking for up to eight company vans."],
      ["Fee", "€1,850 a month plus VAT, paid monthly in advance. The licence runs from month to month."],
      ["Ending", "Either party may end the licence on one month's written notice. The compound is handed back clear."]
    ]
  },
  "nda": {
    title: "Mutual Non-Disclosure Agreement", ref: "ME-NDA-2026-011",
    intro: "This agreement is made between Moroney Electrical Contractors (Kilkenny) Ltd and Slaney Pharma Ltd ahead of the release of drawings for the QC laboratory tender, TN-0607.",
    sides: ["For Moroney Electrical Contractors (Kilkenny) Ltd", "For Slaney Pharma Ltd"],
    clauses: [
      ["Confidential information", "Process drawings, cleanroom layouts, ATEX zoning and anything marked confidential that either party shares."],
      ["Use", "Confidential information is used only to prepare the tender, and shared only with staff who need it for that purpose."],
      ["Duration", "These obligations last for three years from signing, whether or not the tender is awarded."]
    ]
  }
};

/* What "From Canvas" offers. `doc` points at SIGN_DOCS. */
export const SIGN_CANVAS_PICKS = [
  { name: "KCC public lighting framework 2025 to 2028.pdf", where: "Customers / Kilkenny County Council", meta: "2 pages", doc: "framework" },
  { name: "Small works quote template.pdf", where: "Templates", meta: "2 pages", doc: "quote" },
  { name: "Purcellsinch compound licence.pdf", where: "Company OS / Finance and costing", meta: "2 pages", doc: "licence" },
  { name: "Slaney Pharma NDA.pdf", where: "Company OS / Estimating and tenders", meta: "2 pages", doc: "nda" }
];

/* Envelopes in the Sent list, newest work first. `party` is the signature column (0 left, 1 right). */
export const SIGN_ENVELOPES = [
  { id: "env-vi07", title: "VI-07 variation sign-off, Barrow Valley Developments", doc: "variation", status: "waiting", sentAgo: 2 * D + 3 * H,
    message: "Gavin, variation VI-07 for the Units 3 and 4 layout change, as walked through on site on Friday. Breakdown in schedule 1. Sign where marked and it goes into the next valuation. Sean",
    signers: [
      { name: "Sean Moroney", email: "sean@moroney.ie", party: 0, me: true, state: "signed", signedAgo: 2 * D + 3 * H - 5 },
      { name: "Gavin Delaney", email: "gavin.delaney@barrowvalleydev.ie", party: 1, state: "viewed", viewedAgo: D + 2 * H }
    ] },
  { id: "env-cert", title: "Completion cert sign-off, ME-2494 Castlecomer Credit Union", doc: "completion", status: "waiting", sentAgo: 5 * H,
    message: "Sean, test results checked against the drawings and all in order. Countersign and the cert goes to the branch today. Gráinne",
    signers: [
      { name: "Gráinne Lacey", email: "grainne.lacey@moroney.ie", party: 0, state: "signed", signedAgo: 5 * H - 3 },
      { name: "Sean Moroney", email: "sean@moroney.ie", party: 1, me: true, state: "waiting" }
    ] },
  { id: "env-rams", title: "RAMS acknowledgement, Nore Valley Foods shutdown", doc: "rams", status: "waiting", sentAgo: 20 * H,
    message: "Aisling, RAMS rev B for Saturday's switchroom shutdown. Sign to confirm and we will issue it to the crew at the 05:45 briefing. Declan",
    signers: [
      { name: "Declan Brennan", email: "declan.brennan@moroney.ie", party: 0, state: "signed", signedAgo: 20 * H - 6 },
      { name: "Aisling Keane", email: "aisling.keane@norevalleyfoods.ie", party: 1, state: "viewed", viewedAgo: 9 * H }
    ] },
  { id: "env-weekend", title: "Weekend supervision assignment, ME-2506", doc: "weekend", status: "draft", editedAgo: 3 * H,
    message: "Supervision for the Nore Valley Foods shutdown on Saturday 19/12/2026. Declan",
    signers: [
      { name: "Declan Brennan", email: "declan.brennan@moroney.ie", party: 0, state: "waiting" },
      { name: "Tadhg Ryan", email: "tadhg.ryan@moroney.ie", party: 1, state: "waiting" }
    ] },
  { id: "env-subcon", title: "ME-2481 containment subcontract order", doc: "subcontract", status: "signed", sentAgo: 12 * D,
    message: "Niall, subcontract order SO-2481-03 for the containment at Carlow Business Park, at the price agreed on Tuesday. Orla",
    signers: [
      { name: "Orla Kavanagh", email: "orla.kavanagh@moroney.ie", party: 0, state: "signed", signedAgo: 12 * D - 8 },
      { name: "Niall Fennelly", email: "niall@castlecontainment.ie", party: 1, state: "signed", viewedAgo: 11 * D + 5 * H, signedAgo: 11 * D }
    ] },
  { id: "env-credit", title: "Nore Electrical Wholesale credit account form", doc: "credit", status: "signed", sentAgo: 16 * D,
    message: "Brendan, the credit account form with the €60,000 limit we agreed. Rachel signs for us. Sean",
    signers: [
      { name: "Brendan Purcell", email: "brendan.purcell@norewholesale.ie", party: 0, state: "signed", viewedAgo: 16 * D - 40, signedAgo: 15 * D + 4 * H },
      { name: "Rachel Doyle", email: "rachel.doyle@moroney.ie", party: 1, state: "signed", signedAgo: 15 * D }
    ] },
  { id: "env-switchgear", title: "Southeast Switchgear supply terms 2027", doc: "supply", status: "signed", sentAgo: 21 * D,
    message: "Mark, the 2027 supply terms with the shutdown support clause as discussed. Shane",
    signers: [
      { name: "Mark Kinsella", email: "mark.kinsella@southeastswitchgear.ie", party: 0, state: "signed", viewedAgo: 21 * D - 60, signedAgo: 20 * D + 2 * H },
      { name: "Shane Tobin", email: "shane.tobin@moroney.ie", party: 1, state: "signed", signedAgo: 20 * D }
    ] },
  { id: "env-kcc", title: "KCC call-off 14, Callan Road lighting", doc: "calloff", status: "signed", sentAgo: 30 * D,
    message: "Siobhán, call-off 14 for the Callan Road lanterns, priced from the framework rates. Paddy",
    signers: [
      { name: "Siobhán Grace", email: "siobhan.grace@kilkennycountycouncil.ie", party: 0, state: "signed", viewedAgo: 30 * D - 45, signedAgo: 29 * D + H },
      { name: "Paddy Dowling", email: "paddy.dowling@moroney.ie", party: 1, state: "signed", signedAgo: 29 * D }
    ] }
];
