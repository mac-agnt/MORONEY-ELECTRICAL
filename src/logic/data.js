/* Demo data and pure helpers for the Pulse prototype (Moroney Electrical). All figures are fictional. */

const INK="var(--ink)", BODY="var(--body)", DIM="var(--dim)", FAINT="var(--faint)";
const LIME="var(--accent)", GREEN="var(--ok)", AMBER="var(--warn)", RED="var(--bad)", NEUTRAL="var(--neutral)";
const MONO="var(--mono)";

const ICONS = {
  navHome:"M12 3.2 3.6 9.1v10a1.5 1.5 0 0 0 1.5 1.5h13.8a1.5 1.5 0 0 0 1.5-1.5v-10L12 3.2Z M8.9 13.1h2l1-2.6 1.5 5 1.1-2.4h1.6",
  navAgents:"M12 2.4v2.3 M12 2.4a.9.9 0 1 0 0-.02 M8.2 6.5h7.6A2.2 2.2 0 0 1 18 8.7v5.1a2.2 2.2 0 0 1-2.2 2.2H8.2A2.2 2.2 0 0 1 6 13.8V8.7a2.2 2.2 0 0 1 2.2-2.2Z M9.9 10.6v1.4 M14.1 10.6v1.4 M6 10h-1.9 M18 10h1.9 M9.2 18.6h5.6 M9.2 21.2h5.6",
  navDash:"M4 5.6h7.2v5.1H4V5.6Z M13.6 5.6H20v8.6h-6.4V5.6Z M4 13.1h7.2v5.3H4v-5.3Z M13.6 16.6H20v1.8h-6.4v-1.8Z",
  navWork:"M9.4 4.4h5.2a1.4 1.4 0 0 1 1.4 1.4v1.1h2.4A1.6 1.6 0 0 1 20 8.5v9.1a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.6V8.5a1.6 1.6 0 0 1 1.6-1.6H8V5.8a1.4 1.4 0 0 1 1.4-1.4Z M8 6.9h8 M9.6 13.3l1.8 1.8 3.4-3.6",
  navRecords:"M12 3.6c3.9 0 7 1.1 7 2.5S15.9 8.6 12 8.6 5 7.5 5 6.1 8.1 3.6 12 3.6Z M5 6.1v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6.1 M5 11.8v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5.7",
  navActivity:"M4.6 4.6h14.8A1.6 1.6 0 0 1 21 6.2v11.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8V6.2a1.6 1.6 0 0 1 1.6-1.6Z M6 12.4h2.2l1.5-4.1 2.3 8 1.9-5.4 1.2 1.5H18",
  navAdmin:"M12 2.9 5 5.6v5.9c0 4 2.8 7.1 7 8.6 4.2-1.5 7-4.6 7-8.6V5.6L12 2.9Z M12 8.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z M8.8 16.3a3.6 3.6 0 0 1 6.4 0",
  helios:"M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z M8 12h1.6l1.2-2.6 1.6 5 1.4-2.4H16",
  inbox:"M3 13h4l1.5 3h7l1.5-3h4 M3 13l2.4-7A2 2 0 0 1 7.3 4.6h9.4a2 2 0 0 1 1.9 1.4L21 13v4.4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13Z",
  work:"M6 4.6h12a1.6 1.6 0 0 1 1.6 1.6v12.2A1.6 1.6 0 0 1 18 20H6a1.6 1.6 0 0 1-1.6-1.6V6.2A1.6 1.6 0 0 1 6 4.6Z M8.4 10.4l1.9 1.9 3.9-3.9 M8.4 15.6h7.2",
  approvals:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  insights:"M4.5 19.5V13 M9.7 19.5V7.5 M14.9 19.5v-8 M20 19.5V5",
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  orgs:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5 M7.5 15.5h2.5",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  locations:"M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
  visits:"M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z M9 13.5l1.6 1.6 3.4-3.4",
  autos:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  agents:"M8.5 3.6h7A2.4 2.4 0 0 1 17.9 6v5.6a2.4 2.4 0 0 1-2.4 2.4h-7A2.4 2.4 0 0 1 6.1 11.6V6a2.4 2.4 0 0 1 2.4-2.4Z M9.6 8.2h.01 M14.4 8.2h.01 M12 14v2.6 M7.6 20.4h8.8 M12 16.6c-2.4 0-4.4 1.7-4.4 3.8h8.8c0-2.1-2-3.8-4.4-3.8Z",
  dash:"M4.4 4.4h6v6h-6v-6Z M13.6 4.4h6v3.6h-6V4.4Z M13.6 11.6h6v8h-6v-8Z M4.4 14h6v5.6h-6V14Z",
  files:"M5 7.2a1.8 1.8 0 0 1 1.8-1.8h3l1.8 2.2h5.6A1.8 1.8 0 0 1 19 9.4v7.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 16.8V7.2Z",
  pulseLine:"M2.5 12.5h3.6l2.1-6.4 3.2 12.2 2.6-8.4 1.8 2.6h5.7",
  records:"M6.4 3.6h7.4l4.2 4.2v12.6H6.4V3.6Z M13.4 3.8v4.2h4.2 M9 12.4h6 M9 16h4",
  tree:"M4.5 6h5 M4.5 12h5 M4.5 18h5 M12.5 6h7 M12.5 12h7 M12.5 18h7",
  graph:"M7 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M17.6 10.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M9.4 21.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M8.6 6.4l7.6 2.6 M15.8 11.4l-5.6 5.2",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  brief:"M3.5 17.5h17 M7 17.5a5 5 0 0 1 10 0 M12 5v2.6 M5.4 9.9l1.8 1.3 M18.6 9.9l-1.8 1.3 M9 20.5h6"
};

/* Ontology stays first and is never removed (PulseLogic enforces this too). */
const REC_SECTIONS = [
  {id:"ontology", label:"Ontology", blurb:"How every record connects: jobs, contracts, tenders, tickets and the paths between them."},
  {id:"files", label:"Files", blurb:"Drawings, O&M manuals, test certificates, RAMS and tender documents, indexed where Helios can read them."},
  {id:"contacts", label:"Contacts", blurb:"Every person the business deals with: staff, customers, main contractors and suppliers."},
  {id:"data", label:"Data", blurb:"The tools that used to be silos, the one database they feed, and each team's tables."}
];

const CONTACTS = [
  ["Rachel Doyle","Financial Controller","rachel.doyle@moroney.ie","Moroney Electrical","staff","var(--accent)"],
  ["Orla Kavanagh","Contracts Manager, Commercial","orla.kavanagh@moroney.ie","Moroney Electrical","staff","#9fd6f0"],
  ["Declan Brennan","Contracts Manager, Small Works","declan.brennan@moroney.ie","Moroney Electrical","staff","#e6c78a"],
  ["Marie-Claire","Maintenance Works Coordinator","marie-claire@moroney.ie","Moroney Electrical","staff","#c8b4f0"],
  ["Fiona Hennessy","Senior Estimator","fiona.hennessy@moroney.ie","Moroney Electrical","staff","#a8e0c0"],
  ["Shane Tobin","Purchasing Manager","shane.tobin@moroney.ie","Moroney Electrical","staff","#f0c48a"],
  ["Brendan Kinsella","Engineering manager","b.kinsella@kkpackaging.ie","Kilkenny Packaging Works","watch","#e2a08c"],
  ["Siobhán Dalton","Project manager","siobhan.dalton@barrowvalley.ie","Barrow Valley Developments","customer","#9fd6f0"],
  ["Liam Purcell","Operations manager","l.purcell@norevalleyfoods.ie","Nore Valley Foods","customer","#a8e0c0"],
  ["Ger Rafter","Quantity surveyor","ger.rafter@barrowline.ie","Barrowline Contracts","contractor","#e6c78a"],
  ["Mick Tynan","Branch manager","mick.tynan@nore-electrical.ie","Nore Electrical Wholesale","supplier","#c8b4f0"]
];

const FILE_TREE = [
  {type:"folder", id:"f-dwg", name:"Drawings", depth:0},
  {type:"file", id:"fl-1", name:"ME-2481 Block B distribution layout, rev D.pdf", depth:1, parent:"f-dwg", indexed:true,
   path:"Drawings / ME-2481 Carlow Business Park", title:"ME-2481 Block B distribution layout, rev D",
   facts:[["TYPE","PDF · 3 sheets"],["ADDED","27/11/2026"],["INDEXED","All 3 sheets"],["OWNER","Orla Kavanagh"]],
   body:["Revision D moves the Block B main distribution board to the north core and adds a second sub-board for the tenant fit-out.",
     "The move added 140 metres of SWA cable and two extra crew-weeks, which is a large part of the labour and materials overrun on ME-2481.",
     "Variation 7 has been raised against Barrow Valley Developments for the extra board. It is priced but not yet agreed."],
   links:[["ME-2481","job"],["Barrow Valley Developments","org"],["Variation 7","variation"]]},
  {type:"file", id:"fl-2", name:"SW-1042 Line 2 conveyor schematic.pdf", depth:1, parent:"f-dwg", indexed:true,
   path:"Drawings / SW-1042 Kilkenny Packaging Works", title:"SW-1042 Line 2 conveyor schematic",
   facts:[["TYPE","PDF · 2 sheets"],["ADDED","03/11/2026"],["INDEXED","Both sheets"],["OWNER","Marie-Claire"]],
   body:["Control schematic for the Line 2 conveyor motor starter. The contactor shown is a Schneider LC1D50A, 50 A, with a 230 V coil.",
     "The four visits on SW-1042 reset or replaced parts around the contactor. None replaced the contactor itself.",
     "Jamie Fitzgerald's notes from visit four point to contact wear on the LC1D50A."],
   links:[["SW-1042","ticket"],["Kilkenny Packaging Works","org"],["Jamie Fitzgerald","person"]]},
  {type:"folder", id:"f-om", name:"O&M manuals", depth:0},
  {type:"file", id:"fl-3", name:"Slaney Pharma ATEX O&M manual.pdf", depth:1, parent:"f-om", indexed:true,
   path:"O&M manuals / Slaney Pharma", title:"Slaney Pharma ATEX O&M manual",
   facts:[["TYPE","PDF · 86 pages"],["ADDED","14/09/2026"],["INDEXED","All 86 pages"],["OWNER","Ciarán Phelan"]],
   body:["Operation and maintenance manual for the Zone 1 and Zone 2 installations in the Enniscorthy solvent store.",
     "Inspection intervals follow IS EN 60079-17: a detailed inspection every three years and a visual check every six months.",
     "The next visual inspection falls in January and is booked with Gráinne Lacey."],
   links:[["Slaney Pharma","org"],["Ciarán Phelan","person"],["ATEX inspection","inspection"]]},
  {type:"folder", id:"f-cert", name:"Test certificates", depth:0},
  {type:"file", id:"fl-4", name:"Nore Valley Foods periodic inspection 2026.pdf", depth:1, parent:"f-cert", indexed:true,
   path:"Test certificates / Nore Valley Foods", title:"Nore Valley Foods periodic inspection 2026",
   facts:[["TYPE","PDF · 14 pages"],["ADDED","30/10/2026"],["INDEXED","All 14 pages"],["OWNER","Gráinne Lacey"]],
   body:["Periodic inspection and test certificates for the main plant room and production hall boards.",
     "Two observations carried forward: an RCD trip time on DB-4 at the limit, and missing circuit charts on DB-7.",
     "Both are in scope for the ME-2506 shutdown works on Saturday 19/12/2026."],
   links:[["Nore Valley Foods","org"],["ME-2506","job"],["Gráinne Lacey","person"]]},
  {type:"file", id:"fl-5", name:"Safe Electric registration 2026.pdf", depth:1, parent:"f-cert", indexed:false,
   path:"Test certificates / Registrations", title:"Safe Electric registration 2026",
   facts:[["TYPE","PDF · 2 pages"],["EXPIRES","31/03/2027"],["INDEXED","Not indexed"],["OWNER","Quality and Compliance"]],
   body:["Registration certificate for Moroney Electrical Contractors (Kilkenny) Ltd. Not indexed, so Helios cannot answer questions from it yet.",
     "Indexing it would let Pulse check registration details before a certificate is issued on a domestic job."],
   links:[["Kilkenny HQ","location"],["Gráinne Lacey","person"]]},
  {type:"folder", id:"f-rams", name:"RAMS", depth:0},
  {type:"file", id:"fl-6", name:"RAMS, ME-2506 Nore Valley Foods shutdown.docx", depth:1, parent:"f-rams", indexed:true,
   path:"RAMS / ME-2506 Nore Valley Foods", title:"RAMS, ME-2506 Nore Valley Foods shutdown",
   facts:[["TYPE","DOCX · 11 pages"],["ADDED","15/12/2026"],["INDEXED","All 11 pages"],["OWNER","Declan Brennan"]],
   body:["Method statement and risk assessment for the Saturday shutdown: isolation of the main incomer, remedials on DB-4 and DB-7, and re-energising by 17:00.",
     "Section 3 names the site supervisor for the isolation. That field is still blank.",
     "Gráinne Lacey signs it off once a supervisor is named."],
   links:[["ME-2506","job"],["Declan Brennan","person"],["Nore Valley Foods","org"]]},
  {type:"folder", id:"f-tender", name:"Tender documents", depth:0},
  {type:"file", id:"fl-7", name:"TN-0611 priced bill, Carlow Industrial Estate Unit 4.xlsx", depth:1, parent:"f-tender", indexed:false,
   path:"Tender documents / TN-0611", title:"TN-0611 priced bill, Carlow Industrial Estate Unit 4",
   facts:[["TYPE","XLSX · 7 sheets"],["ADDED","14/10/2026"],["INDEXED","Not indexed"],["OWNER","Eamon Kehoe"]],
   body:["The priced bill for the Unit 4 fit-out, submitted to Barrowline Contracts on 14/10/2026 at €612,400.",
     "Spreadsheets are stored but not indexed by default. The outcome Helios quotes comes from the Outlook email of 02/12/2026, not from here."],
   links:[["TN-0611","tender"],["Barrowline Contracts","org"],["Eamon Kehoe","person"]]}
];

const ONTO_NODES = [
  ["Job","entity",500,300,1,"The centre of everything: a contract job (ME-) or a small works ticket's job, with its costs, crew and site."],
  ["Contract","entity",330,210,1,"What the customer agreed to pay. ME-2481 is a €485,000 contract against a €405,000 budget."],
  ["Customer","entity",170,300,1,"Who the work is for: Kilkenny Packaging Works, Barrow Valley Developments, Nore Valley Foods and the rest."],
  ["Main contractor","entity",170,140,0,"The builder we tender to and work under, such as Barrowline Contracts or Ossory Construction."],
  ["Tender","entity",340,90,0,"A priced bid with its outcome. TN-0611 was submitted at €612,400 on 14/10/2026."],
  ["Variation","entity",500,110,0,"A change to the contract price, raised against the job and agreed with the customer."],
  ["Cost transaction","ledger",660,100,0,"A labour, material or subcontract posting, read from LiveCosts. LiveCosts stays the source of truth."],
  ["Employee","entity",680,210,1,"Staff and field crews. One entity, scoped by role, so electricians never see commercial figures."],
  ["Roster shift","module",860,150,0,"Who is where and when, built from Blip clock-ins and the job list."],
  ["Inspection","entity",880,290,0,"Tests, Safe Electric checks and ATEX inspections, each with its certificate."],
  ["Snag","entity",850,420,0,"A defect found on inspection or handover, owned until it is closed."],
  ["Maintenance ticket","entity",680,420,1,"Small works and call-outs. SW-1042 is on its fifth visit."],
  ["Purchase order","ledger",500,490,0,"Materials ordered against a job or ticket. A job with no PO behind it is how parts go missing."],
  ["Material","entity",330,400,0,"What goes in: cable, boards, contactors, luminaires. Priced from supplier lists."],
  ["Supplier","entity",200,470,0,"Nore Electrical Wholesale, Leinster Cable and Supply, Southeast Switchgear, Lumen Lighting Distribution."],
  ["Report","entity",880,520,0,"The Monday costing report, meeting packs and the morning brief, filed against the week."],
  ["priced as","predicate",335,150,0,"Tender → Contract."],
  ["held by","predicate",250,255,0,"Contract → Customer."],
  ["works on","predicate",590,255,0,"Employee → Job."],
  ["costed to","predicate",580,200,0,"Cost transaction → Job."],
  ["raised for","predicate",500,395,0,"Purchase order → Job or Maintenance ticket."]
];

const ONTO_EDGES = [
  [500,300,330,210],[330,210,170,300],[330,210,340,90],[340,90,170,140],[330,210,500,110],
  [500,300,660,100],[500,300,680,210],[680,210,860,150],[500,300,880,290],[880,290,850,420],
  [500,300,680,420],[680,420,500,490],[500,300,500,490],[500,490,200,470],[500,490,330,400],
  [330,400,200,470],[500,300,170,300],[680,420,880,520]
];

const REC_TEMPLATES = [
  ["Field sheet","Records","Labelled fields in a grid. The default for a person, customer or site.",
   "M5 5.5h14v13H5v-13Z M5 10h14 M12 10v8.5","grid"],
  ["Contact card","Records","A portrait, key fields and every linked record in one compact panel.",
   "M12 11.5a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z M5.5 19c.8-3 3.3-4.7 6.5-4.7s5.7 1.7 6.5 4.7","card"],
  ["Directory","Records","A sortable table of many records at once, built for lists.",
   "M4.5 6.5h15 M4.5 12h15 M4.5 17.5h15 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01","rows"],
  ["Timeline","Case work","Ordered events with who did what and when. Good for a ticket with repeat visits.",
   "M12 3.5v17 M12 7.5h6 M12 13h-6 M12 18h6","timeline"],
  ["Kanban board","Case work","Cards in columns by status. For snags, variations or anything that moves through stages.",
   "M5 5h4.5v14H5V5Z M9.75 5h4.5v9h-4.5V5Z M14.5 5H19v6h-4.5V5Z","kanban"],
  ["Checklist","Case work","Ticked steps in order, with an owner and a due date on each. Good for RAMS and handovers.",
   "M5 6.5h2l1.4 1.4L11 5.5 M5 12.5h2l1.4 1.4 2.6-2.4 M5 18.5h2l1.4 1.4 2.6-2.4 M15 6.5h4 M15 12.5h4 M15 18.5h4","checklist"],
  ["Ledger","Finance","Rows and running totals. For cost postings, variations and anything with amounts.",
   "M4 6h16 M4 12h16 M4 18h16 M9 3.5v17","ledger"],
  ["Invoice","Finance","Line items, totals and a status, built to be sent, not just stored.",
   "M7 3.5h10v17H7v-17Z M9.5 8h5 M9.5 11.5h5 M9.5 15h3","invoice"],
  ["Document","Notes","Long-form text with linked records pulled out down the side.",
   "M7 3.5h7l5 5v12H7v-17Z M14 3.7v5h5 M10 13h6 M10 16.5h4","document"],
  ["Gallery","Notes","A wall of site photos and files with a caption on each, for a job or a snag list.",
   "M4.5 6h6v6h-6V6Z M13.5 6h6v6h-6V6Z M4.5 14h6v4h-6v-4Z M13.5 14h6v4h-6v-4Z","gallery"],
  ["Map & locations","Ops","A pinboard of sites, with the record's fields beside each pin.",
   "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z","map"],
  ["Schedule","Ops","A calendar of shifts and visits against this record, with recurring rules.",
   "M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z","schedule"]
];
const REC_TEMPLATE_CATS = ["All","Records","Case work","Finance","Notes","Ops"];

/* ---- admin hub ---- */
/* ---- admin hub: 13 settings areas in five groups ---- */
const PEOPLE = [
  ["Sean Moroney","Director","sean@moroney.ie","Kilkenny HQ","active","Admin","just now"],
  ["Rachel Doyle","Financial Controller","rachel.doyle@moroney.ie","Kilkenny HQ","active","Admin","4 min ago"],
  ["Orla Kavanagh","Contracts Manager, Commercial","orla.kavanagh@moroney.ie","Carlow","active","Manager","22 min ago"],
  ["Declan Brennan","Contracts Manager, Small Works","declan.brennan@moroney.ie","Kilkenny HQ","active","Manager","1 h ago"],
  ["Marie-Claire","Maintenance Works Coordinator","marie-claire@moroney.ie","Kilkenny HQ","active","Standard","9 min ago"],
  ["Fiona Hennessy","Senior Estimator","fiona.hennessy@moroney.ie","Kilkenny HQ","active","Standard","2 h ago"],
  ["Jamie Fitzgerald","Electrician","jamie.fitzgerald@moroney.ie","Kilkenny HQ","active","Standard","3 h ago"],
  ["Ger Rafter","QS · Barrowline Contracts","ger.rafter@barrowline.ie","External","external","External","2 days ago"]
];
const ROLE_LEVELS = ["Admin","Manager","Standard","External"];
const PERM_KEYS = [["view","View records"],["edit","Edit records"],["approve","Approve payments"]];
const GRANT_DEFS = [
  ["view","View records","Read anything in scope"],
  ["edit","Edit records","Create and change records"],
  ["approve","Approve decisions","Say yes to parked work"],
  ["pay","Release payments","Send money out"],
  ["export","Export data","Download and share out"],
  ["agents","Manage agents","Create and grant agents"],
  ["settings","Change settings","Modules, roles, integrations"],
  ["audit","Read the audit log","Every action, everyone"]
];
const ROLE_SCOPES = ["All records","Their location","Assigned only"];
const DEFAULT_PERMS = {Admin:{view:true,edit:true,approve:true}, Manager:{view:true,edit:true,approve:true},
  Standard:{view:true,edit:true,approve:false}, External:{view:true,edit:false,approve:false}};
const INTEGRATIONS = [
  {name:"LiveCosts", blurb:"Job costing comes in nightly: labour, materials, subcontract postings and commitments, matched to every job.", tint:"#2f80ed", status:"connected", statusKind:"ok",
   glyph:"M4 19.5h16 M6.5 16V11 M11 16V7 M15.5 16v-5.5 M19 8.5l-3.5 2-4.5-3.5-4.5 3",
   lastSync:"02:14 today", usage:"214 labour lines last night", auth:"API key", scopes:["Read"]},
  {name:"Blip", blurb:"Clock-ins, hours and leave for every crew, so the roster and the costs agree on who was where.", tint:"#14b8a6", status:"connected", statusKind:"ok",
   glyph:"M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M6.3 6.3a8 8 0 0 0 0 11.4 M17.7 6.3a8 8 0 0 1 0 11.4",
   lastSync:"6 min ago", usage:"1,486 hours this week", auth:"OAuth 2.0", scopes:["Read"]},
  {name:"Excel", blurb:"Estimating workbooks, the tender log and the manual management reports, read where they are kept.", tint:"#21a366", status:"connected", statusKind:"ok",
   glyph:"M5 4.5h14v15H5z M5 9.5h14 M5 14.5h14 M10 4.5v15",
   lastSync:"11 min ago", usage:"42 workbooks watched", auth:"OAuth 2.0", scopes:["Read","Write"]},
  {name:"Outlook", blurb:"Correspondence, tender results and job updates attach to the record they mention. Drafts wait for your yes.", tint:"#0078d4", status:"connected", statusKind:"ok",
   glyph:"M4 7.2 12 13 20 7.2 M4 7.2v10.6h16V7.2 M4 7.2 8.5 4h7L20 7.2",
   lastSync:"2 min ago", usage:"286 emails/day", auth:"OAuth 2.0", scopes:["Read","Send"]},
  {name:"WhatsApp", blurb:"Site crews' messages and photos land on the job they belong to, and updates go back from the record.", tint:"#25d366", status:"connected", statusKind:"ok",
   glyph:"M4 19.5 5.3 15A7.7 7.7 0 1 1 8.6 18.2L4 19.5Z M8.6 10.3c0 3 2.4 5.4 5.4 5.4",
   lastSync:"just now", usage:"118 messages/day", auth:"API key", scopes:["Read","Send"]}
];

/* Background catalogue. Each entry is pure CSS so a tile is the real thing at
   thumbnail size, not a picture of it. */
const BG_DEFS = [
  {id:"bloom", name:"Bloom", cat:"Signature",
   css:"background:radial-gradient(60% 48% at 50% 34%, var(--accent-faint), transparent 72%), radial-gradient(44% 38% at 16% 84%, rgba(255,255,255,.05), transparent 70%)",
   thumb:"background:radial-gradient(62% 58% at 46% 34%, var(--accent-soft), transparent 74%), radial-gradient(50% 46% at 82% 84%, rgba(255,255,255,.08), transparent 72%), var(--surface-2)"},
  {id:"mist", name:"Mist", cat:"Signature",
   css:"background:radial-gradient(52% 44% at 24% 22%, rgba(255,255,255,.07), transparent 70%), radial-gradient(56% 46% at 80% 76%, rgba(255,255,255,.05), transparent 72%)",
   thumb:"background:radial-gradient(58% 52% at 24% 22%, rgba(255,255,255,.16), transparent 72%), radial-gradient(60% 54% at 82% 78%, rgba(255,255,255,.10), transparent 74%), var(--surface-2)"},
  {id:"grid", name:"Grid", cat:"Signature",
   css:"background-image:linear-gradient(var(--border) 1px, transparent 1px),linear-gradient(90deg, var(--border) 1px, transparent 1px);background-size:56px 56px;mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%);-webkit-mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%)",
   thumb:"background-color:var(--surface-2);background-image:linear-gradient(var(--border-strong) 1px, transparent 1px),linear-gradient(90deg, var(--border-strong) 1px, transparent 1px);background-size:14px 14px"},
  {id:"none", name:"None", cat:"Signature", css:"", thumb:"background:var(--surface-2)"},

  {id:"aurora", name:"Aurora", cat:"Gradient",
   css:"background:radial-gradient(70% 52% at 18% 8%, var(--bloom-a), transparent 66%), radial-gradient(64% 48% at 84% 22%, var(--bloom-b), transparent 68%), radial-gradient(70% 60% at 50% 104%, var(--bloom-c), transparent 70%);filter:blur(24px)",
   thumb:"background:radial-gradient(72% 60% at 16% 6%, var(--bloom-a), transparent 68%), radial-gradient(66% 54% at 86% 24%, var(--bloom-b), transparent 70%), radial-gradient(74% 66% at 50% 108%, var(--bloom-c), transparent 72%), var(--surface-2)"},
  {id:"horizon", name:"Horizon", cat:"Gradient",
   css:"background:linear-gradient(180deg, transparent 0%, var(--accent-faint) 58%, transparent 100%), radial-gradient(90% 40% at 50% 72%, var(--accent-soft), transparent 70%)",
   thumb:"background:linear-gradient(180deg, var(--surface-2) 0%, var(--accent-faint) 58%, var(--surface-2) 100%), radial-gradient(90% 44% at 50% 74%, var(--accent-soft), transparent 70%)"},
  {id:"dusk", name:"Dusk", cat:"Gradient",
   css:"background:linear-gradient(200deg, var(--bloom-c) -10%, transparent 46%), linear-gradient(20deg, var(--bloom-b) -10%, transparent 52%);opacity:.5",
   thumb:"background:linear-gradient(200deg, var(--bloom-c) -12%, transparent 48%), linear-gradient(20deg, var(--bloom-b) -12%, transparent 54%), var(--surface-2)"},
  {id:"ember", name:"Ember", cat:"Gradient",
   css:"background:radial-gradient(60% 70% at 84% 96%, var(--bloom-a), transparent 64%), radial-gradient(50% 60% at 10% 96%, var(--bloom-c), transparent 66%)",
   thumb:"background:radial-gradient(64% 76% at 84% 100%, var(--bloom-a), transparent 66%), radial-gradient(54% 66% at 8% 100%, var(--bloom-c), transparent 68%), var(--surface-2)"},

  {id:"mesh", name:"Mesh", cat:"Abstract",
   css:"background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:22px 22px;mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%);-webkit-mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%)",
   thumb:"background-color:var(--surface-2);background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:8px 8px"},
  {id:"contour", name:"Contour", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 30% 110%, transparent 0 22px, var(--border) 22px 23px);mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%);-webkit-mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%)",
   thumb:"background:repeating-radial-gradient(circle at 26% 116%, var(--surface-2) 0 9px, var(--border-strong) 9px 10px)"},
  {id:"weave", name:"Weave", cat:"Abstract",
   css:"background:repeating-linear-gradient(48deg, transparent 0 16px, var(--border) 16px 17px), repeating-linear-gradient(-48deg, transparent 0 16px, var(--border) 16px 17px);opacity:.7",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(48deg, transparent 0 7px, var(--border-strong) 7px 8px), repeating-linear-gradient(-48deg, transparent 0 7px, var(--border-strong) 7px 8px)"},
  {id:"halo", name:"Halo", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 50% 50%, transparent 0 46px, var(--accent-line) 46px 47px);mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%);-webkit-mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%)",
   thumb:"background:repeating-radial-gradient(circle at 50% 50%, var(--surface-2) 0 11px, var(--accent-line) 11px 12px)"},
  {id:"drift", name:"Drift", cat:"Abstract",
   css:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%);filter:blur(30px);opacity:.6",
   thumb:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%), var(--surface-2)"},
  {id:"scan", name:"Scanlines", cat:"Abstract",
   css:"background:repeating-linear-gradient(0deg, var(--border) 0 1px, transparent 1px 7px);mask-image:linear-gradient(180deg, #000, transparent 88%);-webkit-mask-image:linear-gradient(180deg, #000, transparent 88%)",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(0deg, var(--border-strong) 0 1px, transparent 1px 5px)"}
];

const THEMES = [
  {id:"light", label:"Moroney light", group:"Light", bg:"#F7F8FA", surface:"#FFFFFF", ink:"#17191D", accent:"#D9232E"},
  {id:"harbour", label:"Moroney dark", group:"Dark", bg:"#101114", surface:"#191B20", ink:"#F4F4F5", accent:"#FF626B"},
  {id:"dark", label:"Dark", group:"Dark", bg:"#0b0c0b", surface:"#1a1c19", ink:"#f2f3ef", accent:"#c8f04b"},
  {id:"indigo", label:"Indigo", group:"Dark", bg:"#0a0b13", surface:"#1a1b26", ink:"#f0f1fa", accent:"#8b93ff"},
  {id:"slate", label:"Slate", group:"Dark", bg:"#100e0c", surface:"#211c17", ink:"#f4f0ea", accent:"#e8a14a"},
  {id:"plum", label:"Plum", group:"Dark", bg:"#100a10", surface:"#20151f", ink:"#f6eef4", accent:"#f077b0"},
  {id:"ember", label:"Ember", group:"Dark", bg:"#0b0b0b", surface:"#1c1714", ink:"#f7f3ef", accent:"#f4561a"},
  {id:"cargo", label:"Cargo", group:"Dark", bg:"#0a0a0a", surface:"#1a1c1a", ink:"#f2f5f2", accent:"#4ade80"},
  {id:"ocean", label:"Ocean", group:"Dark", bg:"#080e12", surface:"#141f25", ink:"#eaf4f8", accent:"#4fd4d0"},
  {id:"graphite", label:"Graphite", group:"Dark", bg:"#111112", surface:"#212124", ink:"#f4f4f5", accent:"#f4f4f5"},
  {id:"warm", label:"Warm paper", group:"Light", bg:"#faf5ec", surface:"#fffdf9", ink:"#2a2016", accent:"#c9683f"},
  {id:"mist", label:"Mist", group:"Light", bg:"#eef1f4", surface:"#ffffff", ink:"#141e20", accent:"#0e9f6e"},
  {id:"sand", label:"Sand", group:"Light", bg:"#f6f1e6", surface:"#fffdf7", ink:"#221d12", accent:"#7d5fd6"}
];

const ADMIN_ICONS = {
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  structure:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5",
  shield:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  agent:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5",
  flow:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  plug:"M9 3.5v5 M15 3.5v5 M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z M12 17v3.5",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  lock:"M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Z M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3",
  audit:"M8 3.5h8l3.5 3.5v13a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5h2Z M9 12h6 M9 16h4",
  brand:"M12 3.5 14.6 9l6.4.6-4.8 4.2 1.4 6.2-5.6-3.3-5.6 3.3 1.4-6.2L3 9.6 9.4 9 12 3.5Z",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  data:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"
};

const ADMIN_CARDS = [
  {id:"people", group:"ORGANISATION", title:"People & access", icon:"people", tint:"#6ad0f0",
   blurb:"Invite, suspend and offboard the people who use Pulse.",
   tags:["126 people","7 teams","5 locations"], badge:"2 waiting", badgeKind:"warn",
   footer:"Last login checked 4 minutes ago", action:"Review 2 invites",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Add, invite or remove employees","",""],["Create teams and departments","7 teams"],["Assign managers","6 reporting lines"],
     ["Set locations","Kilkenny HQ, Carlow, Waterford, Wexford, Dublin"],["Suspend accounts","0 suspended"],["View last login","126 people tracked"]]},
  {id:"teams", group:"ORGANISATION", title:"Roles & permissions", icon:"shield", tint:"var(--accent)",
   blurb:"Permission templates, and exactly what each person can reach.",
   tags:["4 roles","64 permissions","3 scopes"],
   heroLabel:"THE QUESTION THIS ANSWERS", heroAction:"Show me what someone can access",
   heroText:"Pick a person and see every job, cost line and export they can reach, resolved through their grants rather than guessed from the menus.",
   footer:"Preview Pulse as another user", action:"Open preview",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create permission templates","4 in use"],["View, edit, export and delete access","per permission"],
     ["Field electricians cannot see commercial figures","", true],
     ["Restrict by team, location or record owner","3 scopes"],["Set approval limits","€10,000 threshold"],["Preview Pulse as another user",""]]},
  {id:"structure", group:"ORGANISATION", title:"Company structure", icon:"structure", tint:"#f0c04b",
   blurb:"Who reports to whom, where they work and when.",
   tags:["5 locations","Europe/Dublin","EUR"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company details","Moroney Electrical Contractors (Kilkenny) Ltd"],["Departments","7"],["Teams","7"],["Locations","5"],
     ["Reporting lines","6"],["Working hours","07:30 to 17:00, Mon to Fri"],["Holidays","Irish public holidays"],
     ["Default currency and timezone","EUR · Europe/Dublin"]]},

  {id:"agents", group:"CONTROL", title:"Agents & AI controls", icon:"agent", tint:"var(--accent)",
   blurb:"What agents may read, what they may do, and where they must stop.",
   tags:["7 agents","412 actions today","€0.84 spent"],
   heroLabel:"GLOBAL CONTROL", heroAction:"Pause every agent",
   heroText:"One switch stops every agent immediately. Anything mid-run finishes its current step and then holds.",
   footer:"Write and external tools always need a yes", action:"Review limits",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create approved agent roles","7 approved"],["Control which data agents can read","by permission"],
     ["Control which actions agents can take","read · write · external"],["Set approval requirements","all write tools", true],
     ["Agents never show commercial figures to field staff","", true],
     ["Set spending and usage limits","€40/month cap"],["Manage agent memory and retention","90 days"]]},
  {id:"wf", group:"CONTROL", title:"Workflow controls", icon:"flow", tint:"#9d8cf5",
   blurb:"The guardrails for anything that runs on its own.",
   tags:["Managers only","2 approval rules","Retry twice"],
   footer:"Recurring runs live in Work, on the Calendar", action:"Open Work",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Who can create workflows","Managers only"],["Maximum autonomy","proposes, never sends", true],
     ["Approval rules","2 configured"],["Failure handling","retry twice, then notify"],
     ["Usage limits","500 runs/day"],["Global pause","all workflows", true],["Default notification settings","inbox only"]]},
  {id:"notif", group:"CONTROL", title:"Notifications", icon:"bell", tint:"#f0994b",
   blurb:"Which events reach people, on which channel, and when not to.",
   tags:["Inbox","WhatsApp","Quiet 19:00 to 06:30"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Which events trigger notifications","16 of 22 events"],["Email","", true],["WhatsApp","", true],
     ["Mobile push","", false],["In-app","", true],["Escalation rules","after 4 hours unread"],
     ["Quiet hours","19:00 to 06:30"],["Daily and weekly summaries","06:45 daily"]]},

  {id:"integrations", group:"SYSTEMS", title:"Integrations", icon:"plug", tint:"#6ad0f0",
   blurb:"Job costing, hours, workbooks, email and site messages, and which way data flows.",
   tags:["5 connected","All live"],
   footer:"Every connection synced in the last day", action:"Open integrations",
   listLabel:"CONNECTIONS",
   rows:[["LiveCosts","read only"],["Blip","read only"],["Excel","read and write"],["Outlook","read and write"],
     ["WhatsApp","read and write"]]},
  {id:"modules", group:"SYSTEMS", title:"Modules & configuration", icon:"modules", tint:"#f0c04b",
   blurb:"Turn modules on, and make Pulse speak the business's own words.",
   tags:["4 installed","1 available","2 renamed terms"],
   heroLabel:"TERMINOLOGY", heroAction:"Edit terminology",
   heroText:"Organisation reads as Customer, and Task reads as Job, everywhere in the interface, including what Helios says back to you.",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Enable or disable modules","4 installed"],["Rename business terminology","2 overridden"],
     ["Create custom fields","14 fields"],["Configure statuses","6 sets"],["Edit record types","16 types"],
     ["Set required information","per record type"],["Manage form layouts","5 layouts"]]},
  {id:"health", group:"SYSTEMS", title:"Data health", icon:"health", tint:"#e2705c",
   blurb:"What Pulse found in the data, and the fix for each.",
   tags:["6 issue types","94 records affected"], badge:"2 fixes ready", badgeKind:"warn",
   footer:"Last scanned 12 minutes ago", action:"Fix 2 automatically",
   listLabel:"ISSUES FOUND",
   trend:[168,151,139,124,112,103,94],
   bySeverity:[["High","22",RED],["Medium","47",AMBER],["Low","25",DIM]],
   issues:[["Duplicate customer records","14","high","Merge on matching name and VAT number","Fix automatically"],
     ["Jobs with stale updates","6","high","No site update in 7 days, 4 of them under Declan Brennan","Review"],
     ["Cost lines with no cost code","18","medium","LiveCosts lines from week 50 waiting on a code","Review"],
     ["Tenders with conflicting notes","1","medium","TN-0611: the Excel log and an Outlook note disagree","Review"],
     ["Jobs with no contracts manager","2","high","Two new small works jobs have no CM yet","Assign"],
     ["Test certificates not filed","53","low","Certificates on site photos not yet attached to the job","Fix automatically"]],
   rows:[]},

  {id:"security", group:"GOVERNANCE", title:"Security", icon:"lock", tint:"#8fa6ff",
   blurb:"Sign-in, sessions, devices and the keys that reach the API.",
   tags:["SSO on","2FA enforced","2 API keys"], badge:"1 advisory", badgeKind:"warn",
   footer:"1 security recommendation open", action:"Review",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Single sign-on","Microsoft 365", true],["Two-factor authentication","enforced", true],
     ["Login policies","30-day session"],["Active sessions","118"],["Approved devices","131"],
     ["IP restrictions","off", false],["Security alerts","on", true],["API keys","2 active"],
     ["Data retention rules","7 years"]]},
  {id:"audit", group:"GOVERNANCE", title:"Audit log", icon:"audit", tint:"#9d8cf5",
   blurb:"A locked history of who changed what. Searchable, exportable, never editable.",
   tags:["Append-only","7-year retention"],
   footer:"Nobody can edit or delete entries", action:"Export",
   listLabel:"WHAT IS RECORDED",
   rows:[["Permission changes","23 this month"],["Employee access","214"],["Data exports","11"],
     ["Integration changes","4"],["Agent actions","3,260"],["Deleted records","2"],["Admin changes","19"]]},
  {id:"datamgmt", group:"GOVERNANCE", title:"Data management", icon:"data", tint:"#5fe0a8",
   blurb:"Import, export, restore and, carefully, delete.",
   tags:["Backup 02:00","30-day restore"],
   footer:"Last backup completed 02:00 today", action:"Run backup",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Import data","CSV, Excel, LiveCosts"],["Export data","full or per module"],["Backup status","healthy · 02:00 daily"],
     ["Restore previous versions","30 days available"],["Merge records","14 candidates"],
     ["Data retention","7 years"],["Delete company data","requires two admins"]]},

  {id:"brand", group:"EXPERIENCE", title:"Branding", icon:"brand", tint:"var(--accent)",
   blurb:"Logo, accent colour, templates and how agents appear.",
   tags:["Moroney red","2 templates"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company logo","moroney-logo-2026.png"],["Pulse accent colour","#D9232E"],
     ["Email templates","3"],["Document templates","2"],["Agent appearance","12 faces · 8 colours"],
     ["Customer-facing portal branding","on", true]]},
  {id:"appearance", group:"EXPERIENCE", title:"Appearance & themes", icon:"brand", tint:"#6ad0f0",
   blurb:"Pick a light or dark theme for how Pulse looks to you.",
   tags:["15 themes","10 dark","5 light"],
   listLabel:"THEMES", rows:[]}
];

/* How each Settings row is changed, keyed by the row's label in ADMIN_CARDS.
   A list = pick one from a menu (include the row's current value). "text" = type it in.
   A row with no entry here is shown as a fact and can't be edited. Re-skin with the rows. */
const ADMIN_CHOICES = {
  "Set approval limits": ["€5,000 threshold", "€10,000 threshold", "€25,000 threshold", "€50,000 threshold"],
  "Company details": "text",
  "Working hours": "text",
  "Holidays": ["Irish public holidays", "UK bank holidays", "No holidays set"],
  "Default currency and timezone": ["EUR · Europe/Dublin", "GBP · Europe/London", "USD · America/New_York"],
  "Set spending and usage limits": ["€20/month cap", "€40/month cap", "€100/month cap", "No cap"],
  "Manage agent memory and retention": ["30 days", "90 days", "1 year", "Until deleted"],
  "Who can create workflows": ["Admins only", "Managers only", "Everyone"],
  "Failure handling": ["retry once, then notify", "retry twice, then notify", "notify at once"],
  "Usage limits": ["100 runs/day", "500 runs/day", "2,000 runs/day"],
  "Default notification settings": ["inbox only", "inbox and email", "inbox and WhatsApp"],
  "Escalation rules": ["after 1 hour unread", "after 4 hours unread", "after 1 day unread", "never"],
  "Quiet hours": ["18:00 to 07:00", "19:00 to 06:30", "22:00 to 06:00", "off"],
  "Daily and weekly summaries": ["06:45 daily", "07:30 daily", "Mondays 07:00", "off"],
  "Login policies": ["8-hour session", "7-day session", "30-day session", "90-day session"],
  "Data retention rules": ["1 year", "3 years", "7 years", "10 years"],
  "Data retention": ["1 year", "3 years", "7 years", "10 years"],
  "Export data": ["full or per module", "full only", "admins only"],
  "Pulse accent colour": "text"
};

const ADMIN_GROUPS = [
  ["ORGANISATION", "repeat(3,1fr)"],
  ["CONTROL", "repeat(3,1fr)"],
  ["SYSTEMS", "repeat(3,1fr)"],
  ["GOVERNANCE", "repeat(3,1fr)"],
  ["EXPERIENCE", "repeat(3,1fr)"]
];

/* ---- activity feeds ---- */
const SRC_TINT = {LiveCosts:"#6ad0f0", Blip:"#c8b4f0", Excel:"#7fd8a4", Outlook:"#8fa6ff", WhatsApp:"#5fe0a8",
  Pulse:"var(--accent)", Agent:"var(--accent)"};
const SRC_ABBR = {LiveCosts:"LC", Blip:"BL", Excel:"XL", Outlook:"OL", WhatsApp:"WA", Pulse:"PL", Agent:"AI"};

const DATA_EVENTS = [
  ["LiveCosts posted 214 labour lines for week 51","Nightly import matched every line to a live job. Nothing left unmatched.","LiveCosts import","38 jobs","LiveCosts","completed"],
  ["Material postings imported","63 material lines for week 51, €41,280 in all, posted against 21 jobs.","LiveCosts import","21 jobs","LiveCosts","completed"],
  ["Blip hours synced","1,486 hours for week 51 across 112 people, no gaps.","Blip sync","Field crews","Blip","completed"],
  ["Leave booked","Tadhg Ryan booked 23/12 to 31/12 off. Roster updated.","Blip sync","Tadhg Ryan","Blip","completed"],
  ["Email filed","Barrowline Contracts' award email of 02/12/2026 matched to TN-0611.","Outlook","TN-0611","Outlook","completed"],
  ["Tender log read","36 tenders this year read from the Excel log, 5 with no outcome recorded.","Excel","Estimating","Excel","completed"],
  ["Site photo filed","Block B second fix photos from Noel Comerford filed against ME-2481.","Noel Comerford","ME-2481","WhatsApp","completed"],
  ["WhatsApp message received","Jamie Fitzgerald: Line 2 tripped again at Kilkenny Packaging Works.","Jamie Fitzgerald","SW-1042","WhatsApp","completed"],
  ["Customer email received","Kilkenny Packaging Works asked for a fix date on Line 2.","Brendan Kinsella","SW-1042","Outlook","completed"]
];

const PEOPLE_EVENTS = [
  ["Sean raised an action","ACT-301, recovery plan for ME-2481, owner Orla Kavanagh, due at Thursday's contracts meeting.","Sean Moroney","ME-2481","Pulse","completed"],
  ["Orla drafted a recovery plan","ACT-301 draft attached: labour resequencing and Variation 7.","Orla Kavanagh","ME-2481","Pulse","completed"],
  ["Marie-Claire closed 11 tickets","Small works tickets closed yesterday across Kilkenny and Carlow.","Marie-Claire","Small works","Pulse","completed"],
  ["Gráinne signed off an inspection","Slaney Pharma ATEX visual inspection passed with 2 snags.","Gráinne Lacey","Slaney Pharma","Pulse","completed"],
  ["Fiona submitted a tender","TN-0624, Ossory Schools Trust extension, €286,500 to Ossory Construction.","Fiona Hennessy","TN-0624","Pulse","completed"],
  ["Paddy booked a call-off","12 column replacements in Thomastown under the council lighting framework.","Paddy Dowling","Kilkenny County Council","Pulse","completed"],
  ["Purchase order drafted","Contactor for SW-1042, about €486, waiting on a yes.","Shane Tobin","Nore Electrical Wholesale","Pulse","awaiting"],
  ["Variation priced","Variation 7 on ME-2481, extra Block B board, sent to the customer.","Orla Kavanagh","Barrow Valley Developments","Pulse","awaiting"]
];

const AI_EVENTS = [
  ["Commercial Analyst ran the costing report","38 jobs costed. ME-2481 forecast margin 7.01%, €46,000 over budget.","Commercial Analyst","ME-2481","LiveCosts","working"],
  ["Purchasing Watch found a job with no PO","SW-1042 needs a Schneider LC1D50A and nothing is on order.","Purchasing Watch","SW-1042","Agent","working"],
  ["Roster Assistant checked Saturday","ME-2506 at Nore Valley Foods has no supervisor. Noel Comerford is free.","Roster Assistant","ME-2506","Blip","working"],
  ["Operations Assistant matched a tender email","TN-0611: Ferris Electrical Services won at €588,900.","Operations Assistant","TN-0611","Outlook","working"],
  ["Agent paused for approval","PO to Nore Electrical Wholesale drafted. Needs your yes before it goes.","Purchasing Watch","SW-1042","Agent","awaiting"],
  ["Maintenance Coordinator linked five visits","Every SW-1042 visit now sits on one history for Marie-Claire.","Maintenance Coordinator","SW-1042","Agent","completed"],
  ["Ops Watchdog checked the overnight import","LiveCosts import finished at 02:14. Every connection live.","Ops Watchdog","LiveCosts","Agent","completed"],
  ["Briefing posted the morning brief","Three things needed you; the rest was covered.","Briefing","Sean Moroney","WhatsApp","completed"]
];

const STREAM_DEFS = [
  {id:"data", title:"New data", sub:"Information entering Pulse", pool:DATA_EVENTS, every:3200,
   tint:"#6ad0f0", icon:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"},
  {id:"people", title:"Employee activity", sub:"Decisions people made", pool:PEOPLE_EVENTS, every:6400,
   tint:"#f0c04b", icon:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9"},
  {id:"ai", title:"AI activity", sub:"Agents at work", pool:AI_EVENTS, every:4600,
   tint:"var(--accent)", icon:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5"}
];

/* The side rail. Order is locked (PulseLogic puts it back): Home, Briefing, then the Dashboards
   group (Overview, one dashboard per ASPECT_DEFS area, then any added with Add dashboard), then
   the Workspace group (Agents, Approvals, Records, Work, Activity). Re-skin the labels, icons and
   the two group titles here. Records and Work nest their own tabs from REC_SECTIONS and WORK_SECTIONS. */
const NAV = [
  {label:"Home", icon:"helios", page:"Home"},
  {label:"Briefing", icon:"brief", page:"Brief"},
  {section:"Dashboards"},
  {label:"Overview", icon:"navDash", page:"Dashboard"},
  {section:"Workspace"},
  {label:"Agents", icon:"navAgents", page:"Agents"},
  {label:"Approvals", icon:"approvals", page:"Approvals"},
  {label:"Records", icon:"navRecords", page:"Records"},
  {label:"Work", icon:"navWork", page:"Work"},
  {label:"Activity", icon:"pulseLine", page:"Activity", live:true}
];

/* The signed-in owner: the rail card and the top bar read this. While they are
   Away, delegate takes their approvals. */
const OWNER = {name:"Sean Moroney", initials:"SM", role:"Director", org:"Moroney Electrical", delegate:"Orla Kavanagh"};

/* The top-bar island and its Today card.
   needs: what only the owner can do, most important first. key = an ITEMS key, so acting
   here clears the inbox item (and the Approvals entry when approval is set). subject names
   the record in short, for the line that confirms what was done.
   raised = minutes ago. due = {in: minutes from now} or {day: days from today, at: "HH:MM"};
   with no deadline give stat instead, the one number that matters.
   act: done = handled with that label, ask = a question for Helios, open = a page.
   busy shows while a done action runs. critical items still reach the owner in Focus or Away.
   updates: for your information. They never badge the island.
   arrival: one live update the island shows once, delay seconds after the app opens. */
/* `by` on a need is the AGENT_DEFS id of the agent that raised it: its face shows on the item. */
const NOTIFY = {
  needs: [
    {key:"po", by:"stock", subject:"SW-1042 contactor", title:"Order the contactor for SW-1042", meta:"About €486 to Nore Electrical Wholesale. Visit five waits on it.",
     tone:"accent", raised:18, due:{in:102}, dueLabel:"Next-day cut-off",
     act:{label:"Approve", done:"PO raised"}, approval:"a1", open:{page:"Approvals", label:"Open in Approvals"}},
    {key:"task", by:"credit", subject:"ME-2481", title:"ME-2481 margin down to 7.01%", meta:"Carlow Business Park is forecast €46,000 over budget",
     tone:"warn", raised:124, stat:{n:"€46k", u:"over"},
     act:{label:"Prep me", ask:"Why is ME-2481 losing margin?"}, open:{page:"Brief", label:"Open Briefing"}},
    {key:"visit", by:"roster", subject:"Saturday shutdown", title:"Nore Valley Foods has no supervisor", meta:"Saturday 19/12, ME-2506 shutdown. Noel Comerford is free.",
     tone:"warn", raised:138, due:{day:2, at:"07:00"}, dueLabel:"Shutdown starts",
     act:{label:"Assign Noel", done:"Noel Comerford assigned"}, open:{page:"Work", extra:{workSection:"schedules"}, label:"Open calendar"}},
    {key:"auto", by:"counter", subject:"TN-0611", title:"Confirm the TN-0611 outcome", meta:"Barrowline's email says Ferris won at €588,900",
     tone:"warn", raised:160, stat:{n:"€23.5k", u:"under us"},
     act:{label:"Show me", ask:"What happened with tender TN-0611?"}, open:{page:"Activity", label:"Open Activity"}}
  ],
  updates: [
    {id:"u-mention", who:"Marie-Claire", person:"niamh", text:"mentioned you on “SW-1042: Line 2 return visit”", ago:52,
     open:{page:"Work", extra:{workSection:"tasks"}}},
    {id:"u-helios", who:"Helios", text:"matched an Outlook email of 02/12/2026 to tender TN-0611", ago:124,
     ask:"What happened with tender TN-0611?"},
    {id:"u-brief", who:"Briefing", text:"posted your morning brief. Three things need you.", at:"06:45",
     open:{page:"Brief"}}
  ],
  arrival: {id:"u-orla", who:"Orla Kavanagh", person:"tom", text:"ACT-301 draft is in. Labour is the big one on ME-2481. V-02 claws some back.",
    delay:40, open:{page:"Work", extra:{workSection:"tasks"}}}
};

/* Top-bar presence: who is working today. who = a CAL_PEOPLE key (calendarData.js),
   seen = minutes since they were last active in Pulse, where = where they are today.
   Each person's next commitment comes from the calendar seed. */
const TEAM_TODAY = [
  {who:"aoife", role:"Financial Controller", where:"Kilkenny HQ", seen:4},
  {who:"tom", role:"Contracts Manager, Commercial", where:"Carlow Business Park", seen:22},
  {who:"niamh", role:"Maintenance Works Coordinator", where:"Kilkenny HQ", seen:9},
  {who:"seamus", role:"Contracts Manager, Small Works", where:"On the road, Kilkenny", seen:61},
  {who:"shane", role:"Purchasing Manager", where:"Kilkenny HQ", seen:35},
  {who:"jamie", role:"Electrician", where:"Kilkenny Packaging Works", seen:140}
];

/* Real places for the maps, as [lat, lng]. Re-skin per client.
   places: where each location sits (the names in LOCATIONS and the Operations legend; each
   starts with its town so the Operations map can match jobs to it by first word).
   sites: this week's jobs per location, [name, lat, lng, van]; van = a van is on its way there now. */
const GEO = {
  places: {
    "Kilkenny HQ": [52.6627, -7.2306],
    "Carlow": [52.8365, -6.9341],
    "Waterford": [52.2593, -7.1101],
    "Wexford": [52.3369, -6.4633],
    "Dublin": [53.3498, -6.2603]
  },
  sites: {
    "Kilkenny HQ": [
      ["Kilkenny Packaging Works, SW-1042", 52.6449, -7.2672, true],
      ["Nore Valley Foods, Bennettsbridge", 52.5927, -7.1843],
      ["Castlecomer Credit Union", 52.8061, -7.2116],
      ["Ossory Schools Trust, Callan", 52.5446, -7.3906],
      ["Council lighting, Thomastown", 52.5260, -7.1374, true],
      ["Small works, Freshford", 52.7318, -7.3966]
    ],
    "Carlow": [
      ["Carlow Business Park, ME-2481", 52.8275, -6.9150, true],
      ["Barrow Valley Developments, Graiguecullen", 52.8370, -6.9450],
      ["Small works, Tullow", 52.8003, -6.7372],
      ["Small works, Bagenalstown", 52.7005, -6.9590]
    ],
    "Waterford": [
      ["Suir Quay Logistics, Belview", 52.2680, -7.0440, true],
      ["IDA Business Park", 52.2470, -7.1580],
      ["Small works, Tramore", 52.1622, -7.1508],
      ["Small works, Dungarvan", 52.0884, -7.6254]
    ],
    "Wexford": [
      ["Slaney Pharma, Enniscorthy", 52.5008, -6.5578, true],
      ["Wexford town apartments", 52.3390, -6.4610],
      ["Small works, Gorey", 52.6748, -6.2925],
      ["Small works, New Ross", 52.3965, -6.9366]
    ],
    "Dublin": [
      ["Liffey Ridge Contractors, Citywest", 53.2840, -6.4180, true],
      ["Fit-out, Ballymount", 53.3170, -6.3560],
      ["Small works, Tallaght", 53.2859, -6.3733],
      ["Small works, Swords", 53.4597, -6.2181]
    ]
  }
};

/* Inbox items follow the real InboxItem shape: what happened, why it matters, what I can do. */
const ITEMS = {
  po:{kind:"Approval", importance:"high", icon:ICONS.approvals, age:"18m",
    title:"Purchase order for SW-1042: contactor, about €486",
    why:"No purchase order exists for the part SW-1042 needs. It is the fifth visit on one ticket, so the repeat-visit rule routed it to you.",
    detail:"One Schneider LC1D50A contactor, 50 A, 230 V coil, from Nore Electrical Wholesale at about €486, next day to the Kilkenny branch. Approving raises the PO against SW-1042 and tells Marie-Claire to book Jamie Fitzgerald's return visit.",
    actionLabel:"Approve", secondaryLabel:"Request changes", group:"Approvals",
    fields:[{k:"Provider",v:"core.approvals"},{k:"Requested by",v:"Shane Tobin"},{k:"Value",v:"€486"},{k:"Record",v:"SW-1042"}],
    history:[{when:"Today 06:40",text:"Purchasing Watch found no PO against SW-1042"},{when:"Today 06:41",text:"Drafted for Shane Tobin and routed to Sean Moroney"}]},
  task:{kind:"Alert", importance:"high", icon:ICONS.insights, age:"2h",
    title:"ME-2481 forecast margin down to 7.01%",
    why:"Forecast final cost €451,000 against a €405,000 budget: €46,000 over on a €485,000 contract.",
    detail:"Labour +€31,000, materials +€18,000, subcontract −€3,000. Forecast gross profit €34,000. Flagged on Monday's 07:00 costing report. ACT-301, the recovery plan, is with Orla Kavanagh for Thursday's contracts meeting.",
    actionLabel:"Open record", secondaryLabel:"Assign", group:"Alerts",
    fields:[{k:"Provider",v:"livecosts.forecast"},{k:"Contract",v:"€485,000"},{k:"Forecast margin",v:"7.01%"},{k:"Owner",v:"Orla Kavanagh"}],
    history:[{when:"Mon 07:00",text:"Flagged on the costing report"},{when:"Mon 09:12",text:"ACT-301 raised by Sean Moroney"}]},
  visit:{kind:"Task", importance:"high", icon:ICONS.visits, age:"2h",
    title:"Saturday 19/12: Nore Valley Foods shutdown has no supervisor",
    why:"ME-2506 shutdown works are rostered under Declan Brennan with no site supervisor against them.",
    detail:"Declan holds 14 active jobs and 5 overdue reviews. Blip shows Noel Comerford free for the whole shift, 07:00 to 17:00. Assigning him updates the roster and the RAMS, and tells Declan.",
    actionLabel:"Assign Noel Comerford", secondaryLabel:"Reschedule", group:"Work",
    fields:[{k:"Provider",v:"roster.unsupervised"},{k:"Job",v:"ME-2506"},{k:"Scheduled",v:"Sat 19/12 07:00"},{k:"Status",v:"rostered"}],
    history:[{when:"Yesterday 16:20",text:"Shift created by Declan Brennan"},{when:"Today 06:45",text:"Flagged unsupervised by Roster Assistant"}]},
  auto:{kind:"Alert", importance:"normal", icon:ICONS.records, age:"3h",
    title:"TN-0611 outcome needs confirming",
    why:"The Excel tender log says “Lost, price” and an Outlook note says “Still with QS”. Both cannot be right.",
    detail:"Barrowline Contracts emailed on 02/12/2026: Ferris Electrical Services won at €588,900. Our price was €612,400, submitted 14/10/2026 by Eamon Kehoe. Confirming closes the tender as lost and updates the Excel log.",
    actionLabel:"Mark as lost", secondaryLabel:"Ask Eamon", group:"Alerts",
    fields:[{k:"Tender",v:"TN-0611"},{k:"Main contractor",v:"Barrowline Contracts"},{k:"Our price",v:"€612,400"},{k:"Winning price",v:"€588,900"}],
    history:[{when:"02/12/2026",text:"Barrowline confirmed the award by email"},{when:"Today 06:44",text:"Pulse matched the email to TN-0611"}]}
};
const ORDER = ["po","task","visit","auto"];

const ANSWERS = {
  margin:{tool:"livecosts_job_costs", effect:"read",
    text:"ME-2481 is forecast to finish at €451,000 against a €405,000 budget, so €46,000 over on a €485,000 contract. Forecast gross profit is €34,000, a 7.01% margin. Labour is most of it: the Block B board move in revision D added two crew-weeks. ACT-301, Orla's recovery plan, is first on Thursday's contracts meeting.",
    cols:["Cost line","Budget","Forecast","Variance"],
    rows:[["Labour","€182,000","€213,000","+€31,000"],["Materials","€151,000","€169,000","+€18,000"],["Subcontract","€72,000","€69,000","−€3,000"],["Total","€405,000","€451,000","+€46,000"]],
    actions:[["Open ACT-301",1],["Open ME-2481",0]]},
  contactor:{tool:"tickets_find", effect:"read",
    text:"SW-1042 has had four visits and Line 2's conveyor at Kilkenny Packaging Works still trips. None of them replaced the contactor. Jamie Fitzgerald's notes point at the Schneider LC1D50A (50 A, 230 V coil), and there is no purchase order for one. Nore Electrical Wholesale have it for about €486, next day, so the fifth visit can be the last.",
    cols:["Visit","Date","Electrician","Outcome"],
    rows:[["1","06/11/2026","Jamie Fitzgerald","Overload reset"],["2","19/11/2026","Jamie Fitzgerald","Overload relay replaced"],["3","01/12/2026","Jamie Fitzgerald","Control fuse replaced"],["4","10/12/2026","Jamie Fitzgerald","Contacts cleaned, wear noted"]],
    actions:[["Raise the PO",1],["Open SW-1042",0]]},
  tender:{tool:"core_search", effect:"read",
    text:"TN-0611 is lost. The Excel tender log says “Lost, price” and an Outlook note says “Still with QS”, but Barrowline Contracts emailed on 02/12/2026 to say Ferris Electrical Services won at €588,900. Our price was €612,400, submitted by Eamon Kehoe on 14/10/2026, so we were €23,500 higher, about 4% above the winning price.",
    cols:["Tender","Our price","Winning price","Gap"],
    rows:[["TN-0611 Carlow Industrial Estate Unit 4","€612,400","€588,900","€23,500"]],
    actions:[["Mark TN-0611 as lost",1],["Open the tender log",0]]},
  workload:{tool:"roster_find", effect:"read",
    text:"Declan Brennan is carrying 14 active residential and small works jobs; the other contracts managers hold 6 to 9. He has 5 overdue reviews, and Saturday 19/12 at Nore Valley Foods (ME-2506 shutdown works) has no supervisor against it. Blip shows Noel Comerford free for the whole shift.",
    cols:["Contracts manager","Active jobs","Overdue reviews","Saturday"],
    rows:[["Declan Brennan","14","5","ME-2506, no supervisor"],["Orla Kavanagh","9","1","Off"],["Ciarán Phelan","8","0","Off"],["Paddy Dowling","7","1","On call"]],
    actions:[["Assign Noel Comerford to Saturday",1],["Open the roster",0]]},
  jobs:{tool:"core_jobs_find", effect:"read",
    text:"38 jobs are active and 7 are blocked: 3 waiting on materials, 2 on main contractor access and 2 on revised drawings. 4 jobs are forecast over budget, and 6 have had no site update in 7 days, 4 of those under Declan.",
    cols:["Job","Customer","Blocked on","Owner"],
    rows:[["SW-1042","Kilkenny Packaging Works","Contactor, no PO","Marie-Claire"],["ME-2481","Barrow Valley Developments","Variation 7 sign-off","O. Kavanagh"],["ME-2490","Slaney Pharma","ATEX permit window","C. Phelan"]],
    actions:[["Show all 7 blocked jobs",1],["Open Work",0]]},
  draft:{tool:"core_email_draft", effect:"write", confirm:true,
    confirmSummary:"Send one purchase order email to Nore Electrical Wholesale (Kilkenny branch) for one Schneider LC1D50A contactor, 50 A, 230 V coil, about €486, against SW-1042, for next-day delivery to Kilkenny HQ.",
    text:"Drafted. Sending is a write tool, so it has not gone. The proposal is stored with a hash of the exact arguments, and confirming replays those stored arguments rather than anything from your yes.",
    actions:[["Confirm and send",1],["Edit draft",0]]},
  sync:{tool:"core_operations_health", effect:"read",
    text:"Everything is connected and current. The LiveCosts nightly import finished at 02:14 with 214 labour lines for week 51. Blip synced 1,486 hours, and Excel, Outlook and WhatsApp all updated in the last fifteen minutes.",
    actions:[["Open System health",1],["Show the sync log",0]]},
  fallback:{tool:"core_search", effect:"read",
    text:"I can answer that from the records you have access to. Everything I reach goes through a registered tool with a declared permission, and a record you may not see comes back as not found rather than forbidden.",
    actions:[["Show me what you can do",0]]}
};

// Turns a plain-English filter name into a full dashboard area (the "primitive
// vibe-coding" bit: no real backend, just a seeded generator so the same phrase
// always produces the same numbers, with direction and vocabulary nudged by
// keywords in the text (expansion/growth trends up, risk/issue trends down, a
// region/cost/people/ops/customer word picks which metrics show).
function synthesizeCustomArea(name){
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  let seed = 0;
  for (let i = 0; i < trimmed.length; i++) seed = (seed * 31 + trimmed.charCodeAt(i)) >>> 0;
  const rnd = (n) => (((seed >>> (n % 24)) ^ (seed << ((n * 7) % 13))) >>> 0) % 997 / 997;
  const low = trimmed.toLowerCase();
  const has = (...words) => words.some(w => low.indexOf(w) > -1);
  const growth = has("expansion","growth","launch","scale","pilot","new site","open","opening","grow");
  const risk = has("risk","issue","delay","problem","complaint","fault","incident","churn","decline");
  const dir = risk ? -1 : (growth ? 1 : (rnd(2) > 0.45 ? 1 : -1));

  let vocab = "generic";
  if (has("ireland","region","kilkenny","carlow","waterford","wexford","dublin","leinster","connacht","galway","belfast","london"))
    vocab = "region";
  else if (has("cost","spend","budget","saving","margin")) vocab = "cost";
  else if (has("staff","hiring","team","recruit","headcount")) vocab = "people";
  else if (has("supplier","stock","inventory","warehouse","fleet")) vocab = "ops";
  else if (has("customer","client","retention","account")) vocab = "customer";

  const V = {
    region:   {labels:["New enquiries","Jobs won","Revenue","Site coverage"], unit:"EUR, 30 DAYS"},
    cost:     {labels:["Spend","Cost per job","Savings found","Budget used"], unit:"EUR, 30 DAYS"},
    people:   {labels:["Headcount","Open roles","Time to hire","Retention"], unit:"PEOPLE"},
    ops:      {labels:["Material cover","Lead time","Parts short","Orders raised"], unit:"DAYS"},
    customer: {labels:["Active customers","Repeat work","Lost customers","Satisfaction"], unit:"CUSTOMERS"},
    generic:  {labels:["Volume","Rate","Cost","Coverage"], unit:"ACTIVITY, 30 DAYS"}
  }[vocab];

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let v0 = 40 + Math.floor(rnd(1) * 220);
  const chart = months.map((m, i) => {
    v0 = Math.max(8, Math.round(v0 * (1 + dir * (0.03 + rnd(i + 3) * 0.07))));
    return [m, v0, String(v0)];
  });
  const metrics = V.labels.map((label, i) => {
    const val = 20 + Math.floor(rnd(i + 5) * 400);
    const pct = 2 + Math.round(rnd(i + 9) * 18);
    const up = dir > 0 ? rnd(i + 12) > 0.25 : rnd(i + 12) > 0.7;
    const bars = [0,1,2,3,4,5,6,7,8].map(k => 0.3 + rnd(i * 3 + k) * 0.7);
    return [label, i === 1 ? pct + "%" : String(val), (up ? "+" : "\u2212") + pct + (i === 1 ? "pt" : "%"), up ? "up" : "down", "vs last month", bars];
  });
  const capName = trimmed.replace(/\b\w/g, c => c.toUpperCase());
  const split = [
    [capName + ": direct", String(Math.round(v0 * 0.5)), "48%", 1],
    ["Existing pipeline", String(Math.round(v0 * 0.3)), "31%", 0],
    ["Everything else", String(Math.round(v0 * 0.2)), "21%", 0]
  ];
  const table = [1,2,3].map(w => [capName + ", week " + w, String(20 + Math.floor(rnd(20 + w) * 200)),
    (dir > 0 ? "+" : "−") + (3 + Math.floor(rnd(23 + w) * 14)) + "%", "Auto-tagged from records mentioning “" + low + "”"]);
  table.push(["Everything else", String(20 + Math.floor(rnd(30) * 200)), "0%", "Baseline"]);
  return {
    id: trimmed, label: capName, color: "var(--accent)", owner: "CUSTOM DASHBOARD",
    description: "Built from \u201c" + trimmed + "\u201d in plain words, out of the records Pulse already reads. Rename it to tighten it up.",
    kind: "columns", chartTitle: capName + " over time", chartUnit: V.unit,
    chart, splitTitle: "Where \u201c" + low + "\u201d shows up", split,
    tableCols: ["Item","Value","Change","Note"], table,
    metrics, legend: [capName, "Pipeline", "Other"]
  };
}

function pickAnswer(q){
  const s = q.toLowerCase();
  if (/tn-0611|tender|barrowline|ferris|price gap/.test(s)) return ANSWERS.tender;
  if (/draft|email|send|write to|order it|raise the po|place the order/.test(s)) return ANSWERS.draft;
  if (/sw-1042|contactor|packaging|conveyor|line 2|fifth visit|repeat visit|jamie|lc1d50a/.test(s)) return ANSWERS.contactor;
  if (/me-2481|margin|carlow business park|overrun|over budget|losing|act-301|recovery|forecast/.test(s)) return ANSWERS.margin;
  if (/declan|saturday|supervis|nore valley|me-2506|shutdown|workload|overload|roster|cover/.test(s)) return ANSWERS.workload;
  if (/sync|livecosts|blip|integration|connect|health|import|token|fail/.test(s)) return ANSWERS.sync;
  if (/job|blocked|late|overdue|stale|active|work|slip/.test(s)) return ANSWERS.jobs;
  return ANSWERS.fallback;
}

const ORGS = [
  ["Barrow Valley Developments","Customer","€96,400","31 days","watch"],
  ["Kilkenny Packaging Works","Customer","€18,240","22 days","watch"],
  ["Nore Valley Foods","Customer","€42,180","18 days","active"],
  ["Slaney Pharma","Customer","€61,920","27 days","active"],
  ["Suir Quay Logistics","Customer","€14,760","35 days","active"],
  ["Kilkenny County Council","Customer","€28,300","41 days","active"],
  ["Ossory Schools Trust","Customer","€9,860","19 days","active"],
  ["Castlecomer Credit Union","Customer","€2,140","12 days","active"],
  ["Barrowline Contracts","Main contractor","€0","n/a","active"],
  ["Ossory Construction","Main contractor","€0","n/a","active"],
  ["Nore Electrical Wholesale","Supplier","€0","n/a","active"],
  ["Leinster Cable and Supply","Supplier","€0","n/a","active"],
  ["Southeast Switchgear","Supplier","€0","n/a","active"],
  ["Lumen Lighting Distribution","Supplier","€0","n/a","active"]
];
const TEAMS = [
  ["Management","4 members","Sean Moroney","all core permissions"],
  ["Contracts","5 members","Orla Kavanagh","core:job:update"],
  ["Estimating","3 members","Fiona Hennessy","core:tender:update"],
  ["Purchasing","2 members","Shane Tobin","core:order:create"],
  ["Maintenance & Small Works","14 members","Marie-Claire","core:ticket:update"],
  ["Field crews","92 members","Noel Comerford","core:job:view"],
  ["Finance","6 members","Rachel Doyle","core:cost:view"]
];
const LOCATIONS = [
  ["Kilkenny HQ","Unit 5 Cillin Hill, Dublin Road, Kilkenny R95 EH1R","64 staff","active"],
  ["Carlow","Carlow Business Park and the Carlow region","18 staff","active"],
  ["Waterford","Waterford city, Belview and the county","15 staff","active"],
  ["Wexford","Enniscorthy, Wexford town and the county","12 staff","active"],
  ["Dublin","Citywest and south Dublin sites","17 staff","active"]
];

const AGENT_DEFS = [
  {id:"close", name:"Contracts meeting", shape:"rim-capsule", tint:"#1b2430", state:"working", group:true,
   members:["credit","counter","briefing"], role:"Commercial Analyst, Operations Assistant and Briefing preparing Thursday's contracts meeting",
   when:"08:12", preview:"commercial analyst: ME-2481 is the one decision.",
   thread:[
     {kind:"stamp", text:"Today 08:04"},
     {kind:"routine", text:"Ran routine", routine:"Contracts meeting pack"},
     {kind:"agent", from:"credit", text:"four jobs are forecast over budget. ME-2481 is €46,000 of it on its own: labour +€31,000, materials +€18,000, subcontract −€3,000."},
     {kind:"agent", from:"counter", text:"the other three are small and have owners. 7 jobs are blocked, 3 of them on materials, and Declan holds 14 active jobs against 6 to 9 for everyone else."},
     {kind:"agent", from:"briefing", text:"so the meeting is two decisions: ACT-301 for ME-2481, and who takes some of Declan's load."},
     {kind:"user", text:"put ACT-301 first and give orla twenty minutes"},
     {kind:"agent", from:"credit", text:"done. ACT-301 is first on the agenda with Orla as owner, 09:00 to 09:20. her draft recovery plan is attached."},
     {kind:"agent", from:"briefing", text:"i'll record the decision in meeting mode and put the outcome in tomorrow's brief."}
   ]},
  {id:"briefing", name:"Briefing", shape:"crown-pebble", tint:"#191c1f", state:"complete", role:"Reads the whole business every morning and tells you the few things that matter",
   when:"06:47", preview:"three things need you. the rest is covered.",
   thread:[
     {kind:"stamp", text:"Today 06:45"},
     {kind:"routine", text:"Ran routine", routine:"Morning briefing"},
     {kind:"agent", text:"morning briefing:", lines:[
       {k:"Money", v:"ME-2481 forecast margin 7.01%, €46,000 over budget"},
       {k:"Work", v:"SW-1042 waiting on a contactor nobody ordered"},
       {k:"People", v:"Saturday 19/12 at Nore Valley Foods has no supervisor"}]},
     {kind:"agent", text:"three things need you today. everything else is covered."},
     {kind:"user", text:"put the saturday one in front of declan too"},
     {kind:"agent", text:"done. declan has it with noel comerford as the suggested cover. i'll confirm it in tomorrow's brief."}
   ]},
  {id:"credit", name:"Commercial Analyst", shape:"executive-capsule", tint:"#2a2118", state:"waiting", role:"Reads LiveCosts and the tender log and tells you where margin is going",
   when:"Mon", preview:"ME-2481 is €46,000 over. ACT-301 is with orla.",
   thread:[
     {kind:"stamp", text:"Monday 07:02"},
     {kind:"routine", text:"Ran routine", routine:"Monday costing report"},
     {kind:"agent", text:"the costing report is out. one job stands out: ME-2481 Carlow Business Park is forecast at €451,000 against a €405,000 budget. margin falls to 7.01% on a €485,000 contract."},
     {kind:"user", text:"what's driving it"},
     {kind:"agent", text:"labour is +€31,000, mostly the Block B board move in revision D. materials +€18,000. subcontract is €3,000 under. variation 7 is priced but not agreed, and that would claw some back."},
     {kind:"user", text:"raise an action for orla, recovery plan for thursday"},
     {kind:"agent", text:"raised ACT-301, owner Orla Kavanagh, due at Thursday's contracts meeting. it's waiting on her draft."}
   ]},
  {id:"visits", name:"Maintenance Coordinator", shape:"low-dome", tint:"#2b1b1e", state:"working", role:"Keeps maintenance tickets moving and spots repeat visits before they become a fifth",
   when:"Yesterday", preview:"SW-1042 needs a contactor, not another call-out.",
   thread:[
     {kind:"stamp", text:"Yesterday 16:30"},
     {kind:"agent", text:"SW-1042 at Kilkenny Packaging Works came back again: the Line 2 conveyor tripped at 16:10. a fifth visit on one ticket."},
     {kind:"agent", text:"none of the four visits replaced the contactor. jamie's notes from visit four point at contact wear on the Schneider LC1D50A, and there is no purchase order for one."},
     {kind:"user", text:"get one ordered and book jamie back"},
     {kind:"agent", text:"purchasing watch has a PO drafted to Nore Electrical Wholesale for about €486. once it's approved, marie-claire books jamie for the morning it lands."}
   ]},
  {id:"stock", name:"Purchasing Watch", shape:"control-cube", tint:"#16241f", state:"thinking", role:"Checks every job that needs materials has a purchase order behind it",
   when:"06:40", preview:"SW-1042 has no purchase order. one is drafted.",
   thread:[
     {kind:"stamp", text:"Today 06:40"},
     {kind:"agent", text:"3 material orders are outstanding across the live jobs. one job needs a part with nothing on order at all: SW-1042 needs a Schneider LC1D50A, 50 A, 230 V coil."},
     {kind:"agent", text:"Nore Electrical Wholesale have it at the Kilkenny branch for about €486, next day. the PO is drafted for Shane and waiting on your yes."}
   ]},
  {id:"ops", name:"Ops Watchdog", shape:"shield", tint:"#241b2e", state:"complete", role:"Sits on every sync and automation and keeps them running",
   when:"02:16", preview:"livecosts import done. 214 labour lines posted.",
   thread:[
     {kind:"stamp", text:"Today 02:16"},
     {kind:"agent", text:"the LiveCosts nightly import finished at 02:14: 214 labour lines for week 51 and 63 material postings. Blip, Excel, Outlook and WhatsApp are all live. nothing needs you."}
   ]},
  {id:"counter", name:"Operations Assistant", shape:"offset-pebble", tint:"#10282a", state:"working", role:"Answers questions on jobs, sites and who is where, from every system at once",
   when:"06:44", preview:"matched an outlook email to TN-0611.",
   thread:[
     {kind:"stamp", text:"Today 06:44"},
     {kind:"agent", text:"TN-0611 has two notes that disagree: the Excel tender log says “Lost, price” and an Outlook note says “Still with QS”."},
     {kind:"agent", text:"an email from Barrowline Contracts on 02/12/2026 settles it: Ferris Electrical Services won at €588,900. we priced €612,400. i've put it in front of you to confirm before i change the log."}
   ]},
  {id:"roster", name:"Roster Assistant", shape:"glass-visor", tint:"#1b2430", state:"working", role:"Builds the roster from Blip and the job list and makes sure every site has a supervisor",
   when:"06:45", preview:"saturday at nore valley foods has no supervisor.",
   thread:[
     {kind:"stamp", text:"Today 06:45"},
     {kind:"agent", text:"Blip hours for week 51 are in: 1,486 hours, no gaps."},
     {kind:"agent", text:"one gap on the roster: ME-2506, the Nore Valley Foods shutdown on Saturday 19/12, has Conor Delaney, Eoin Cullen and Mark Bergin rostered but no site supervisor. Noel Comerford is free that day."},
     {kind:"user", text:"who else has capacity"},
     {kind:"agent", text:"Tadhg Ryan is free in the afternoon only. Noel covers the whole shift, 07:00 to 17:00, so he's the one i'd put on."}
   ]}
];

const KPI_DEFS = {
  revenue:{label:"Revenue", value:"€1,284,600", delta:"+4.8%", dir:"up", hint:"30 days", hero:true},
  cash:{label:"Cash collected", value:"€1,106,200", delta:"+3.1%", dir:"up", hint:"30 days"},
  overdue:{label:"Forecast overrun", value:"€58,900", delta:"+€46,000", dir:"down", hint:"4 jobs over budget"},
  margin:{label:"Forecast margin", value:"14.6%", delta:"−0.9pt", dir:"down", hint:"all live contracts"},
  jobs:{label:"Active jobs", value:"38", delta:"+3", dir:"up", hint:"7 blocked"},
  nps:{label:"First-time fix", value:"81%", delta:"+2pt", dir:"up", hint:"small works tickets"},
  pipeline:{label:"Tender pipeline", value:"€3,940,000", delta:"+12%", dir:"up", hint:"5 awaiting an outcome"},
  utilisation:{label:"Billable hours", value:"86%", delta:"+1pt", dir:"up", hint:"field electricians"}
};

/* Dashboards. The ids sales, operations, support and marketing keep their bespoke concept views
   in views/pages/metrics; workforce uses the generic area view. EUR charts are in thousands. */
const ASPECT_DEFS = [
  {id:"sales", label:"Commercial", color:"var(--accent)", owner:"RACHEL DOYLE", description:"Revenue, forecast margin and which contracts are running over.",
   kind:"columns", chartTitle:"Revenue by month", chartUnit:"EUR",
   chart:[["Jan",1012,"€0k"],["Feb",1086,"€0k"],["Mar",1148,"€0k"],["Apr",1124,"€0k"],["May",1196,"€0k"],["Jun",1238,"€0k"],["Jul",1174,"€0k"],["Aug",1092,"€0k"],["Sep",1226,"€0k"],["Oct",1268,"€0k"],["Nov",1301,"€0k"],["Dec",1285,"€0k"]],
   splitTitle:"Where it came from",
   split:[["Commercial","€612.4k","48%",1],["Industrial and ATEX","€342.8k","27%",0],["Public lighting","€168.2k","13%",0],["Maintenance and small works","€161.2k","12%",0]],
   tableCols:["Contract","Revenue","Change","Owner"],
   table:[["Carlow Business Park, ME-2481","€96,400","+8.2%","Orla Kavanagh"],["Slaney Pharma ATEX, ME-2490","€88,150","+4.6%","Ciarán Phelan"],["Suir Quay Logistics, ME-2463","€61,300","−3.1%","Orla Kavanagh"],["Council lighting framework","€42,800","+11.4%","Paddy Dowling"]],
   metrics:[["Revenue","€1,284,600","+4.8%","up","30 days",[.4,.55,.44,.62,.5,.7,.6,.78,1]],
     ["Forecast margin","14.6%","−0.9pt","down","all live contracts",[.7,.72,.7,.68,.68,.66,.64,.62,.6]],
     ["Forecast overrun","€58,900","+€46,000","down","4 jobs over budget",[.2,.24,.22,.3,.34,.4,.5,.7,.9]],
     ["Jobs over budget","4","+2","down","forecast",[.3,.3,.4,.4,.5,.5,.6,.8,.9]]]},
  {id:"operations", label:"Operations", color:"#dcded6", owner:"ORLA KAVANAGH", description:"Active jobs, what is blocked and where updates have gone quiet.",
   kind:"stacked", legend:["Kilkenny HQ","Carlow","Waterford","Wexford","Dublin"], stacked:[["Jan",[22,8,6,5,6]],["Feb",[24,9,6,5,7]],["Mar",[26,9,7,6,7]],["Apr",[25,10,7,6,8]],["May",[27,10,8,6,8]],["Jun",[28,11,8,7,8]],["Jul",[24,9,7,6,7]],["Aug",[21,8,6,5,6]],["Sep",[27,10,8,6,8]],["Oct",[29,11,8,7,9]],["Nov",[30,11,9,7,9]],["Dec",[26,10,8,6,8]]], chartTitle:"Jobs completed by month", chartUnit:"JOBS",
   chart:[["Jan",47,"47"],["Feb",51,"51"],["Mar",55,"55"],["Apr",56,"56"],["May",59,"59"],["Jun",62,"62"],["Jul",53,"53"],["Aug",46,"46"],["Sep",59,"59"],["Oct",64,"64"],["Nov",66,"66"],["Dec",58,"58"]],
   splitTitle:"Active jobs by location",
   split:[["Kilkenny HQ","19","50%",1],["Carlow","7","18%",0],["Waterford","5","13%",0],["Wexford","4","11%",0],["Dublin","3","8%",0]],
   tableCols:["Contracts manager","Active jobs","On time","Location"],
   table:[["Declan Brennan","14","71%","Kilkenny HQ"],["Orla Kavanagh","9","88%","Carlow"],["Ciarán Phelan","8","92%","Wexford"],["Paddy Dowling","7","90%","Waterford"],["Unassigned","2","n/a","Kilkenny HQ"]],
   metrics:[["Active jobs","38","+3","up","live now",[.5,.6,.5,.66,.6,.7,.66,.76,.84]],
     ["Blocked jobs","7","+2","down","waiting on something",[.3,.36,.3,.44,.4,.5,.56,.7,.85]],
     ["Stale updates","6","+2","down","no site update in 7 days",[.2,.3,.3,.4,.36,.5,.56,.66,.8]],
     ["Jobs completed","58","+5","up","30 days",[.4,.5,.6,.5,.66,.6,.72,.8,.9]]]},
  {id:"support", label:"Small Works", color:"#e2705c", owner:"MARIE-CLAIRE", description:"Maintenance tickets, repeat visits and what got fixed first time.",
   kind:"dots", target:8, targetLabel:"Target: 8 repeat visits a month or fewer", chartTitle:"Repeat visits by month", chartUnit:"COUNT",
   chart:[["Jan",14,"14"],["Feb",13,"13"],["Mar",12,"12"],["Apr",12,"12"],["May",11,"11"],["Jun",10,"10"],["Jul",9,"9"],["Aug",8,"8"],["Sep",9,"9"],["Oct",8,"8"],["Nov",7,"7"],["Dec",9,"9"]],
   splitTitle:"By cause",
   split:[["Faulty component","4","44%",1],["Diagnosis","2","22%",0],["Access or isolation","2","22%",0],["Customer equipment","1","12%",0]],
   tableCols:["Site","Visits","First-visit fix","Cost"],
   table:[["Kilkenny Packaging Works","4","0%","€2,140"],["Ossory Schools Trust","2","50%","€560"],["Castlecomer Credit Union","2","50%","€410"],["Nore Valley Foods","1","100%","€320"]],
   metrics:[["Open tickets","23","−4","up","live",[.6,.58,.54,.5,.48,.44,.4,.38,.34]],
     ["First-time fix","81%","+2pt","up","of tickets closed",[.5,.54,.56,.6,.6,.66,.7,.74,.8]],
     ["Repeat visit cost","€3,860","−€210","up","30 days",[.7,.66,.62,.6,.54,.5,.46,.44,.4]],
     ["Repeat visits","9","+2","down","same fault, same site",[.4,.4,.36,.34,.3,.3,.28,.3,.4]]]},
  {id:"marketing", label:"Estimating", color:"#9fd6f0", owner:"FIONA HENNESSY", description:"Tenders priced and submitted, what we win and what is still out.",
   kind:"funnel", funnel:[["Invitations","64","n/a",64],["Priced","41","64% of invitations",41],["Submitted","36","88% of priced",36],["Won","8","22% of submitted",8]], chartTitle:"Tenders submitted by month", chartUnit:"TENDERS",
   chart:[["Jan",2,"2"],["Feb",3,"3"],["Mar",3,"3"],["Apr",4,"4"],["May",3,"3"],["Jun",2,"2"],["Jul",3,"3"],["Aug",1,"1"],["Sep",4,"4"],["Oct",5,"5"],["Nov",4,"4"],["Dec",2,"2"]],
   splitTitle:"Who we tendered to",
   split:[["Direct to client","11","31%",1],["Ossory Construction","8","22%",0],["Barrowline Contracts","7","19%",0],["Dunmore Build Group","6","17%",0],["Liffey Ridge Contractors","4","11%",0]],
   tableCols:["Tendered to","Submitted","Change","Estimating cost per invitation"],
   table:[["Direct to client","11","+3","€380"],["Ossory Construction","8","+1","€520"],["Barrowline Contracts","7","−1","€610"],["Dunmore Build Group","6","+2","€560"],["Liffey Ridge Contractors","4","0","€690"]],
   metrics:[["Tenders submitted","36","+4","up","this year",[.3,.4,.36,.5,.46,.6,.58,.7,.86]],
     ["Hit rate","22%","−4pt","down","of submitted",[.7,.66,.7,.6,.62,.55,.58,.5,.48]],
     ["Pipeline value","€3,940,000","+12%","up","awaiting an outcome",[.4,.44,.5,.5,.6,.6,.7,.8,.9]],
     ["Awaiting outcome","5","−2","up","no result logged",[.8,.76,.7,.66,.6,.56,.5,.46,.4]]]},
  {id:"workforce", label:"Workforce", color:"#7fd8a4", owner:"RACHEL DOYLE", description:"Hours from Blip: utilisation, overtime and who is on leave.",
   kind:"rows", rows:[["Field crews","2,940 h",2940],["Maintenance and small works","1,120 h",1120],["Public lighting","860 h",860],["Industrial and ATEX","780 h",780],["Office and estimating","610 h",610]], chartTitle:"Hours clocked by month", chartUnit:"HOURS",
   chart:[["Jan",19840,"19,840"],["Feb",19120,"19,120"],["Mar",20460,"20,460"],["Apr",19980,"19,980"],["May",20720,"20,720"],["Jun",20310,"20,310"],["Jul",18640,"18,640"],["Aug",16920,"16,920"],["Sep",20580,"20,580"],["Oct",21140,"21,140"],["Nov",21480,"21,480"],["Dec",12760,"12,760"]],
   splitTitle:"Where the hours went",
   split:[["Billable","86%","86%",1],["Travel","7%","7%",0],["Training","3%","3%",0],["Yard and stores","4%","4%",0]],
   tableCols:["Team","Hours this week","Overtime","On leave"],
   table:[["Field crews","2,940","184 h","5"],["Maintenance and small works","1,120","72 h","2"],["Public lighting","860","38 h","1"],["Industrial and ATEX","780","18 h","1"]],
   metrics:[["Utilisation","86%","+1pt","up","billable share",[.7,.72,.74,.73,.76,.78,.8,.82,.84]],
     ["Overtime","312 h","+8%","down","this week",[.3,.34,.32,.4,.44,.5,.56,.62,.7]],
     ["Clocked in today","112","+4","up","of 126, from Blip",[.6,.7,.66,.72,.7,.74,.76,.8,.82]],
     ["On leave","9","+3","up","this week",[.2,.2,.3,.3,.3,.4,.4,.5,.6]]]}
];

/* Metrics: what each area's day-by-day activity grid counts, and about how many a
   day, keyed by ASPECT_DEFS id. A new area without an entry counts "records". */
const ASPECT_ACTIVITY = {
  sales:{grid:"Cost postings", unit:"postings", week:"Postings by weekday", rate:60},
  operations:{grid:"Job updates", unit:"updates", week:"Updates by weekday", rate:24},
  support:{grid:"Tickets closed", unit:"tickets", week:"Tickets by weekday", rate:9},
  marketing:{grid:"Tenders submitted", unit:"tenders", week:"Tenders by weekday", rate:0.15},
  workforce:{grid:"Clock-ins", unit:"clock-ins", week:"Clock-ins by weekday", rate:110}
};

/* Add dashboard: one-tap ideas, named the way the owner talks. Each becomes a live dashboard
   built by synthesizeCustomArea. Re-skin per client. */
const DASHBOARD_IDEAS = ["Carlow Business Park", "ATEX jobs", "Public lighting framework", "Repeat visits", "Overtime this quarter"];

const FILTER_GROUPS = [
  {title:"AREA", items:["Commercial","Operations","Small Works","Estimating","Workforce"]},
  {title:"SPINE", items:["Location","Team","Person","Customer","Job"]},
  {title:"TIME", items:["This week","This month","This quarter","Year to date"]}
];

const OPS_DEFS = [
  {id:"o1", name:"Monday costing report", kind:"report", owner:"Commercial Analyst", ownerKind:"agent", initials:"CA",
   trigger:"Mon, 06:30", triggerKind:"schedule", next:"Monday", last:"Sent to 6 people", status:"healthy", rate:98, on:true,
   what:"Reads the week's LiveCosts postings for every live job, forecasts final cost and margin, and sends the costing report before the 07:00 review.",
   why:"Overruns used to surface at month end, when it was too late to recover them.",
   saved:"8 hours a month",
   steps:[["Trigger","Every Monday at 06:30"],["Find","Last week's labour, materials and subcontract postings"],["Check","Flag any job whose forecast margin drops more than 2 points"],["Draft","Write the costing report"],["Send","Email the contracts managers and Rachel Doyle"],["Update","File the report against the week"]],
   runs:[["Mon 06:30","1m 48s","ok","38 jobs costed","€0.06"],["Mon 07/12 06:30","1m 41s","ok","37 jobs costed","€0.06"],["Mon 30/11 06:30","1m 39s","ok","36 jobs costed","€0.05"]]},
  {id:"o2", name:"LiveCosts nightly import", kind:"automation", owner:"Ops Watchdog", ownerKind:"agent", initials:"OW",
   trigger:"Daily, 02:00", triggerKind:"schedule", next:"Tonight", last:"214 labour lines", status:"healthy", rate:100, on:true,
   what:"Pulls the day's labour, material and subcontract postings and commitments from LiveCosts and matches each to its job.",
   why:"Costs were re-keyed into spreadsheets by hand every Friday.",
   saved:"14 hours a month",
   steps:[["Trigger","Every night at 02:00"],["Find","New postings and commitments in LiveCosts"],["Check","Match each line to a live job"],["Update","Write them to the job cost records"]],
   runs:[["Today 02:00","2m 14s","ok","214 labour lines","€0.03"],["Yesterday 02:00","2m 02s","ok","198 labour lines","€0.03"],["Tue 02:00","1m 58s","ok","206 labour lines","€0.03"]]},
  {id:"o3", name:"Blip hours sync", kind:"automation", owner:"Roster Assistant", ownerKind:"agent", initials:"RA",
   trigger:"Every 30 minutes", triggerKind:"schedule", next:"In 30 minutes", last:"1,486 hours this week", status:"healthy", rate:100, on:true,
   what:"Reads clock-ins, hours and leave from Blip and lines them up against the roster and the job list.",
   why:"The roster and the hours never agreed, so nobody trusted either.",
   saved:"6 hours a month",
   steps:[["Trigger","Every 30 minutes, 06:00 to 20:00"],["Find","New clock-ins and leave in Blip"],["Check","Compare against the roster"],["Update","Mark who is where"]],
   runs:[["Today 06:30","9s","ok","112 clocked in","€0.00"],["Today 06:00","8s","ok","64 clocked in","€0.00"],["Yesterday 19:30","6s","ok","2 clock-outs","€0.00"]]},
  {id:"o4", name:"Morning briefing", kind:"routine", owner:"Briefing", ownerKind:"agent", initials:"BR",
   trigger:"Weekdays, 06:45", triggerKind:"schedule", next:"Tomorrow", last:"Delivered 06:47", status:"healthy", rate:100, on:true,
   what:"Reads the whole business overnight and tells you the few things that actually need you.",
   why:"You were opening five systems before the first site start.",
   saved:"9 hours a month",
   steps:[["Trigger","Every weekday at 06:45"],["Find","Overnight changes across costs, jobs, tenders and the roster"],["Check","Drop anything already handled"],["Draft","Write the briefing"],["Send","Post to Home and WhatsApp"]],
   runs:[["Today 06:45","22s","ok","1 briefing","€0.02"],["Yesterday 06:45","19s","ok","1 briefing","€0.02"],["Tue 06:45","24s","ok","1 briefing","€0.02"]]},
  {id:"o5", name:"Contracts meeting pack", kind:"report", owner:"Operations Assistant", ownerKind:"agent", initials:"OA",
   trigger:"Wed, 16:00", triggerKind:"schedule", next:"Wed 16:00", last:"Sent to 6 people", status:"healthy", rate:97, on:true,
   what:"Builds the pack for Thursday's 09:00 contracts managers meeting: jobs over budget, blocked jobs, stale updates and open actions.",
   why:"The meeting used to start with twenty minutes of people reading numbers off their own screens.",
   saved:"6 hours a month",
   steps:[["Trigger","Every Wednesday at 16:00"],["Find","Over-budget, blocked and quiet jobs"],["Check","Open actions such as ACT-301"],["Draft","Write the agenda and the pack"],["Send","Email the contracts managers"]],
   runs:[["Wed 16:00","1m 12s","ok","6 recipients","€0.04"],["Wed 09/12 16:00","1m 04s","ok","6 recipients","€0.04"]]},
  {id:"o6", name:"Estimating meeting pack", kind:"report", owner:"Commercial Analyst", ownerKind:"agent", initials:"CA",
   trigger:"Wed, 17:00", triggerKind:"schedule", next:"Wed 17:00", last:"Sent to 4 people", status:"healthy", rate:96, on:true,
   what:"Reads the Excel tender log and Outlook for Thursday's 11:30 estimating meeting: what is out, what is due, and any outcome that came in.",
   why:"Tender outcomes were sitting in inboxes while the log said something else.",
   saved:"4 hours a month",
   steps:[["Trigger","Every Wednesday at 17:00"],["Find","Open tenders in the Excel log"],["Check","Match outcome emails in Outlook"],["Draft","Write the estimating pack"],["Send","Email the estimators"]],
   runs:[["Wed 17:00","48s","ok","5 open tenders","€0.03"],["Wed 09/12 17:00","44s","ok","6 open tenders","€0.03"]]},
  {id:"o7", name:"Repeat visit watch", kind:"automation", owner:"Maintenance Coordinator", ownerKind:"agent", initials:"MC",
   trigger:"A ticket gets a third visit", triggerKind:"event", next:"Event-based", last:"SW-1042 flagged", status:"healthy", rate:99, on:true,
   what:"Spots a ticket coming back to the same fault, pulls every visit into one history and asks what part would end it.",
   why:"Repeat call-outs cost labour nobody can bill.",
   saved:"5 hours a month",
   steps:[["Trigger","A maintenance ticket gets its third visit"],["Find","Every earlier visit and its notes"],["Check","Parts on order for the ticket"],["Send","Tell Marie-Claire and the electrician"]],
   runs:[["Yesterday 16:30","4s","ok","SW-1042 flagged","€0.01"],["Fri 11:12","3s","ok","0 new","€0.00"]]},
  {id:"o8", name:"Purchase order check", kind:"task", owner:"Purchasing Watch", ownerKind:"agent", initials:"PW",
   trigger:"Daily, 06:30", triggerKind:"schedule", next:"Tomorrow 06:30", last:"1 PO drafted", status:"approval", rate:96, on:true,
   what:"Checks every job and ticket that needs materials has a purchase order behind it, and drafts the ones that are missing.",
   why:"Electricians were turning up to jobs for parts nobody had ordered.",
   saved:"6 hours a month",
   steps:[["Trigger","Every day at 06:30"],["Find","Jobs and tickets needing materials"],["Check","A purchase order exists for each"],["Draft","Raise the missing order"],["Approval","Purchasing or Sean confirms","gate"],["Send","Order from the supplier","external"]],
   runs:[["Today 06:30","31s","ok","1 PO drafted","€0.02"],["Yesterday 06:30","28s","ok","0 missing","€0.02"]]},
  {id:"o9", name:"Weekend roster check", kind:"routine", owner:"Roster Assistant", ownerKind:"agent", initials:"RA",
   trigger:"Thu and Fri, 06:45", triggerKind:"schedule", next:"Tomorrow 06:45", last:"1 site without a supervisor", status:"healthy", rate:97, on:true,
   what:"Checks every weekend shift has a supervisor and enough crew, and names who is free from Blip.",
   why:"Weekend shutdowns were short-staffed more than once last year.",
   saved:"3 hours a month",
   steps:[["Trigger","Thursdays and Fridays at 06:45"],["Find","Weekend shifts on the roster"],["Check","Each has a supervisor"],["Draft","Suggest who is free"],["Send","Tell the contracts manager"]],
   runs:[["Today 06:45","12s","ok","1 gap, cover named","€0.01"],["Fri 11/12 06:45","11s","ok","0 gaps","€0.01"]]},
  {id:"o10", name:"Test certificate filing", kind:"automation", owner:"Quality and Compliance", ownerKind:"person", initials:"GL",
   trigger:"A certificate is uploaded", triggerKind:"event", next:"Event-based", last:"14 filed this week", status:"healthy", rate:100, on:true,
   what:"Reads each test certificate photographed on site and files it against the right job and board.",
   why:"Certificates were living in phones and vans.",
   saved:"5 hours a month",
   steps:[["Trigger","A certificate arrives on WhatsApp or by email"],["Find","The job and board it belongs to"],["Update","File it on the job"]],
   runs:[["Today 08:12","5s","ok","1 filed","€0.00"],["Yesterday 15:40","4s","ok","2 filed","€0.00"]]},
  {id:"o11", name:"Overnight backup check", kind:"automation", owner:"Ops Watchdog", ownerKind:"agent", initials:"OW",
   trigger:"Daily, 03:00", triggerKind:"schedule", next:"Tonight", last:"All systems clean", status:"healthy", rate:100, on:true,
   what:"Confirms every nightly backup completed and the restore test passed, and raises an alert if not.",
   why:"A backup only counts if someone checks it every day.",
   saved:"2 hours a month",
   steps:[["Trigger","Every day at 03:00"],["Check","Every backup job completed"],["Check","Last restore test passed"],["Send","Alert only if a job needs a look"]],
   runs:[["Today 03:00","8s","ok","6 jobs","€0.00"],["Yesterday 03:00","9s","ok","6 jobs","€0.00"]]}
];

const OPS_FILTERS = [
  ["all","All"], ["routine","Agent routines"], ["automation","Automations"],
  ["report","Scheduled reports"], ["task","Recurring tasks"], ["approval","Needs approval"]
];

const WORK_SECTIONS = [
  {id:"tasks", label:"Tasks", blurb:"Everything assigned to you or your team, in one permission-filtered list.",
   views:["All tasks","Due tasks","Review","Done"], filters:["Due date","Any status","Anyone","Any due date"]},
  {id:"canvas", label:"Canvas", blurb:"Pages, sheets, trackers and files in one place, filed by client and team.",
   views:[], filters:[]},
  {id:"signatures", label:"Signatures", blurb:"Send a PDF, place the fields, and watch it come back signed.",
   views:[], filters:[]},
  {id:"schedules", label:"Calendar", blurb:"Meetings, agent routines and time blocked for tasks, beside the list of what is next.",
   views:[], filters:[]}
];

const WORK_TASKS = [
  {id:"w1", title:"Recovery plan for ME-2481 (ACT-301)", status:"In progress", priority:"High", who:"OK",
   due:"Thursday 09:00", late:false, client:"Barrow Valley Developments", day:"Thu", mins:"2 hours", view:"Due tasks"},
  {id:"w2", title:"Approve contactor PO for SW-1042", status:"Review", priority:"High", who:"SM",
   due:"Due today", late:false, client:"Kilkenny Packaging Works", day:"Today", mins:"15 mins", view:"Review"},
  {id:"w3", title:"Name a supervisor for Saturday 19/12", status:"Not started", priority:"High", who:"SM",
   due:"Due today", late:false, client:"Nore Valley Foods", day:"Today", mins:"20 mins", view:"Due tasks"},
  {id:"w4", title:"Confirm TN-0611 outcome in the tender log", status:"In progress", priority:"Medium", who:"EK",
   due:"1d overdue", late:true, client:"Barrowline Contracts", day:"Today", mins:"10 mins", view:"Due tasks"},
  {id:"w5", title:"Workload review with Declan Brennan", status:"Not started", priority:"Medium", who:"SM",
   due:"No due date", late:false, client:"Small works", day:"Any day", mins:"45 mins", view:"All tasks"},
  {id:"w6", title:"Week 50 costing report review", status:"Done", priority:"Medium", who:"RD",
   due:"Done Monday", late:false, client:"Kilkenny HQ", day:"Mon", mins:"1 hour", view:"Done", done:true}
];

const WORKFLOWS = [
  {name:"Monday costing report", state:"live", trigger:"schedule · Mondays 06:30",
   actions:[["livecosts.read","read"],["notify.email","write"]], lastRun:"Mon 06:30",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"LiveCosts nightly import", state:"live", trigger:"schedule · nightly 02:00",
   actions:[["livecosts.read","read"],["jobs.update","write"]], lastRun:"Today 02:00",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Blip hours sync", state:"live", trigger:"schedule · every 30 minutes",
   actions:[["blip.read","read"],["roster.update","write"]], lastRun:"Today 06:30",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Purchase order check", state:"live", trigger:"schedule · daily 06:30",
   actions:[["orders.read","read"],["approvals.route","write"]], lastRun:"Today 06:30",
   result:"ok", resultKind:"ok", runSummary:"12 ok",
   runs:["idle","idle","ok","ok","ok","ok","ok","ok","idle","ok","ok","ok","ok","ok"]}
];

const SCHEDULES = [
  {id:"s1", name:"Monday costing report", cadence:"Mondays · 07:00", next:"Mon 07:00", owner:"Commercial Analyst", on:true, day:0},
  {id:"s2", name:"Contracts managers meeting", cadence:"Thursdays · 09:00", next:"Thu 09:00", owner:"Operations Assistant", on:true, day:3},
  {id:"s3", name:"Estimating meeting", cadence:"Thursdays · 11:30", next:"Thu 11:30", owner:"Commercial Analyst", on:true, day:3},
  {id:"s4", name:"LiveCosts nightly import", cadence:"Nightly · 02:00", next:"Tonight 02:00", owner:"Ops Watchdog", on:true, day:0},
  {id:"s5", name:"Blip hours sync", cadence:"Every 30 minutes", next:"In 30 minutes", owner:"Roster Assistant", on:true, day:0},
  {id:"s6", name:"Morning briefing", cadence:"Every weekday · 06:45", next:"Tomorrow 06:45", owner:"Briefing", on:true, day:1}
];

const WIDGET_DEFS = [["brief","Morning brief"],["inbox","Agents"],["work","My work"],["activity","Activity"],["kpi","Today's numbers"],["visits","Site visits"]];
const WORK_WIDGETS = [
  {id:"queue", label:"My queue", value:"6", hint:"assigned to you", icon:"work", queue:"mine"},
  {id:"late", label:"Running late", value:"3", hint:"past their due date", icon:"health", queue:"overdue"},
  {id:"unassigned", label:"Unassigned", value:"2", hint:"nobody owns it yet", icon:"teams", queue:"unassigned"},
  {id:"week", label:"Next 7 days", value:"9", hint:"due this week", icon:"visits", queue:"upcoming"}
];
const PERSONALITIES = ["Straight-talking","Warm","Formal","Dry"];
const ANSWER_STYLES = ["Short answers","Show the working","Ask before acting"];
/* Every context source and every registered tool the agent could be granted:
   the builder shows the whole catalogue, grouped, rather than a sample. */
const CONTEXT_DEFS = [
  ["Organisations","records","Customers, main contractors and suppliers"],
  ["People","records","Staff, crews and external contacts"],
  ["Files","records","Drawings, O&M manuals, certificates and RAMS"],
  ["Tasks","work","Jobs, owners, due dates"],
  ["Maintenance tickets","work","Call-outs, visits and repeat faults"],
  ["Roster","work","Shifts, supervisors and who is where"],
  ["Approvals","work","What is waiting on a decision"],
  ["Job costs","money","Labour, materials and subcontract postings"],
  ["Tenders","money","Submitted, won, lost and awaiting"],
  ["Purchase orders","money","Ordered, outstanding and missing"],
  ["Activity log","system","Every event, agent and human"],
  ["Insights","system","Saved metrics and trends"]
];
const CONTEXT_SOURCES = CONTEXT_DEFS.map(c => c[0]);
const SKILL_DEFS = [
  ["Search records","read"],["Summarise activity","read"],["Read job costs","read"],
  ["Read the roster","read"],["Check permissions","read"],
  ["Draft email","write"],["Create task","write"],["Update record","write"],
  ["Book a visit","write"],["Raise approval","write"],
  ["Send email","external"],["Send WhatsApp","external"],["Raise a purchase order","external"],["Update the tender log","external"]
];
/* The two questions the agent asks back once it knows the job. */
const TRAIN_PHASES = [
  ["Reading the whole ontology", "6,140 records"],
  ["Learning how this business words things", "task → job"],
  ["Researching electrical contracting", "14 sources"],
  ["Writing its own system prompt", "1,310 tokens"]
];
const BRIEF_QUESTIONS = [
  {title:"What should it cover?", sub:"Pick as many as you like. We can refine later.",
   options:[["Calendar","Meetings and site visits coming up"],["Email","Unread and actionable Outlook items"],
            ["Jobs","Jobs that moved since yesterday"],["Money","Costs, margin and anything over budget"],
            ["Something else","Tell me in the next message"]]},
  {title:"When should it land?", sub:"One is enough to start.",
   options:[["Every morning 06:45","Before the first site start"],["Weekdays 07:30","Monday to Friday only"],
            ["Only when something changes","Event-driven, no noise"],["On demand","When you ask for it"]]}
];
/* The words under a name, keyed to the same state the face lights with. */
const STATE_LABELS = {working:"working", thinking:"thinking", waiting:"waiting on you",
  complete:"up to date", attention:"needs you", idle:"idle"};

/* Every agent is a ball with two eyes (components/AgentFace.tsx); this picks its eyes.
   The ids are the ones agents already store, from when they named an outline. */
const FACE_SHAPES = [
  ["crown-pebble","Steady eyes"],["executive-capsule","Round eyes"],["shield","Keen eyes"],
  ["glass-visor","Visor"],["control-cube","Square eyes"],["low-dome","Smiling eyes"],
  ["offset-pebble","Soft eyes"],["rim-capsule","Narrow eyes"],["wide-eyed","Wide eyes"],
  ["precision-brow","Lidded eyes"],["tall-unit","Small eyes"],["soft-asymmetric","One eye"]
];
/* Agent colours. Each pair is [deep, name, shell]: the shell is the bright body
   every theme shows, the deep tone draws the eyes. The first value is the id an
   agent stores. The badge on the shoulder keeps the state, cut out from the body. */
const FACE_TINTS = [
  ["#191c1f","Lemon","#ffd35c"],["#1b2430","Sky","#5eaefc"],["#241b2e","Violet","#a98bff"],
  ["#2a2118","Tangerine","#ff9f5a"],["#16241f","Mint","#4fdaa0"],["#2b1b1e","Coral","#ff7b8f"],
  ["#10282a","Teal","#38cfd0"],["#1f2a10","Lime","#b5e655"]
];

/* ---- ontology graph: generation, Dijkstra traversal, canvas render ---- */
const CLUSTERS = [
  ["Jobs",          "#c8f04b", 0.00, 0.62, 46],
  ["People",        "#6ad0f0", 0.90, 0.70, 52],
  ["Files",         "#b06cf0", 1.75, 0.66, 58],
  ["Tenders",       "#f0c04b", 2.55, 0.72, 44],
  ["Cost postings", "#f0567f", 3.35, 0.60, 38],
  ["Tickets",       "#5fe0a8", 4.15, 0.70, 40],
  ["Sites",         "#f0803a", 4.95, 0.64, 30],
  ["Approvals",     "#5f7cf0", 5.65, 0.72, 34]
];

function mulberry(seed){
  return function(){
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Hub-and-spoke clusters around a dense phyllotaxis core, in unit space
   (-1..1 on both axes) so the layout is resolution independent. */
const _hexCache = {};
function hexRGB(hex){
  if (_hexCache[hex]) return _hexCache[hex];
  const h = hex.replace("#", "");
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _hexCache[hex] = v;
  return v;
}


function buildGraph(){
  const rnd = mulberry(20260902);
  const nodes = [], edges = [], adj = [];
  const add = (x, y, z, r, cluster, kind) => {
    nodes.push({x, y, z, r, cluster, kind}); adj.push([]); return nodes.length - 1;
  };
  const link = (a, b) => {
    const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, dz = nodes[a].z - nodes[b].z;
    const w = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.004;
    const id = edges.length;
    edges.push({a, b, w});
    adj[a].push([b, w, id]); adj[b].push([a, w, id]);
  };

  // the core is a filled sphere on a Fibonacci lattice, not a disc
  const CORE = 880, coreIds = [];
  for (let i = 0; i < CORE; i++){
    const t = (i + 0.5) / CORE;
    const phi = Math.acos(1 - 2 * t);
    const theta = i * 2.39996;
    const shell = 0.16 + 0.28 * Math.pow(rnd(), 0.5);
    const grade = rnd();
    coreIds.push(add(
      Math.sin(phi) * Math.cos(theta) * shell * 1.04,
      Math.cos(phi) * shell * 0.96,
      Math.sin(phi) * Math.sin(theta) * shell,
      grade < 0.06 ? 3.4 + rnd() * 1.4 : grade < 0.3 ? 2.1 + rnd() * 0.7 : 1.0 + rnd() * 0.8, 0, "core"));
  }
  // lattice neighbours plus a mesh of chords, so the sphere reads as a volume
  for (let i = 1; i < coreIds.length; i++){
    link(coreIds[i], coreIds[i - 1]);
    if (i >= 13) link(coreIds[i], coreIds[i - 13]);
    if (i >= 21 && i % 2 === 0) link(coreIds[i], coreIds[i - 21]);
    if (i >= 34 && i % 3 === 0) link(coreIds[i], coreIds[i - 34]);
    if (i >= 55 && i % 4 === 0) link(coreIds[i], coreIds[i - 55]);
    if (i >= 89 && i % 5 === 0) link(coreIds[i], coreIds[i - 89]);
    if (i % 6 === 0) link(coreIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // a mid shell between the nucleus and the lobes: the layer that makes it
  // read as a network rather than a ball with satellites
  const MID = 560, midIds = [];
  for (let i = 0; i < MID; i++){
    const t = (i + 0.5) / MID;
    const phi = Math.acos(1 - 2 * t), theta = i * 2.39996 + 0.7;
    const d = 0.52 + 0.16 * Math.pow(rnd(), 0.6);
    const g2 = rnd();
    midIds.push(add(
      Math.sin(phi) * Math.cos(theta) * d * 1.02,
      Math.cos(phi) * d * 0.96,
      Math.sin(phi) * Math.sin(theta) * d,
      g2 < 0.05 ? 2.6 + rnd() * 1.0 : g2 < 0.3 ? 1.6 + rnd() * 0.6 : 0.8 + rnd() * 0.7, 0, "core"));
  }
  for (let i = 0; i < midIds.length; i++){
    if (i >= 1) link(midIds[i], midIds[i - 1]);
    if (i >= 17) link(midIds[i], midIds[i - 17]);
    if (i >= 29 && i % 2 === 0) link(midIds[i], midIds[i - 29]);
    // radial spokes tying the shell to the nucleus
    if (i % 2 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
    if (i % 9 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // clusters ride a sphere: each hub gets its own latitude as well as longitude
  const hubs = [], clusterLeaves = [];
  const onSphere = (lon, lat, d0) => { const d = d0 * 1.22;
    return [Math.cos(lat) * Math.cos(lon) * d * 1.02, Math.sin(lat) * d * 0.96, Math.cos(lat) * Math.sin(lon) * d]; };
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist, leaves] = c;
    const lat = (ci % 2 ? 1 : -1) * (0.26 + rnd() * 0.5);
    const wob = 1.06 + rnd() * 0.16;
    const hp = onSphere(ang, lat, dist * wob);
    const hub = add(hp[0], hp[1], hp[2], 5.4, ci, "hub");
    hubs.push(hub);
    const mine = [];
    clusterLeaves.push(mine);
    for (let k = 0; k < 3; k++) link(hub, coreIds[Math.floor(rnd() * coreIds.length)]);
    for (let k = 0; k < 5; k++) link(hub, midIds[Math.floor(rnd() * midIds.length)]);

    const subs = 5 + Math.floor(rnd() * 4);
    const subIds = [];
    for (let s = 0; s < subs; s++){
      const sa = ang + (rnd() - 0.5) * 0.52, sl = lat + (rnd() - 0.5) * 0.3;
      const sd = dist + 0.08 + rnd() * 0.18;
      const sp = onSphere(sa, sl, sd);
      const sub = add(sp[0], sp[1], sp[2], 3.2, ci, "sub");
      subIds.push(sub);
      link(sub, hub);
      if (s > 0 && rnd() < 0.7) link(sub, subIds[s - 1]);
      const fan = Math.floor((leaves * 7.4) / subs);
      const spread = 0.17 + rnd() * 0.2;
      let prev = -1;
      for (let l = 0; l < fan; l++){
        const la = sa + (rnd() - 0.5) * spread * 2 + (rnd() - 0.5) * 0.06;
        const ll = sl + (rnd() - 0.5) * spread * 1.1;
        const ld = sd + 0.03 + Math.pow(rnd(), 0.8) * 0.17;
        const lp = onSphere(la, ll, ld);
        const lg = rnd();
        const leaf = add(lp[0], lp[1], lp[2],
          lg < 0.08 ? 2.8 + rnd() * 1.2 : lg < 0.34 ? 1.8 + rnd() * 0.6 : 1.0 + rnd() * 0.7, ci, "leaf");
        link(leaf, sub);
        mine.push(leaf);
        if (rnd() < 0.14) link(leaf, hub);
        if (prev >= 0 && rnd() < 0.34) link(leaf, prev);
        if (rnd() < 0.16) link(leaf, midIds[Math.floor(rnd() * midIds.length)]);
        prev = leaf;
      }
    }
  });
  // far satellites hanging off the outer leaves
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist] = c;
    for (let s = 0; s < 7; s++){
      const sa = ang + (rnd() - 0.5) * 1.5, sl = (rnd() - 0.5) * 1.3;
      const sd = dist + 0.42 + rnd() * 0.22;
      const ap = onSphere(sa, sl, sd);
      const anchor = add(ap[0], ap[1], ap[2], 2.4, ci, "sub");
      link(anchor, hubs[ci]);
      const n = 14 + Math.floor(rnd() * 18);
      for (let l = 0; l < n; l++){
        const la = sa + (rnd() - 0.5) * 0.9, ll = sl + (rnd() - 0.5) * 0.7;
        const ld = sd + 0.02 + Math.pow(rnd(), 0.8) * 0.18;
        const p = onSphere(la, ll, ld);
        const leaf = add(p[0], p[1], p[2], 0.8 + rnd() * 0.9, ci, "leaf");
        link(leaf, anchor);
        clusterLeaves[ci].push(leaf);
      }
    }
  });

  // two hub rings and long chords across the sphere
  hubs.forEach((h, i) => {
    link(h, hubs[(i + 1) % hubs.length]);
    link(h, hubs[(i + 2) % hubs.length]);
    if (i % 3 === 0) link(h, hubs[(i + 4) % hubs.length]);
  });
  // neighbouring clusters share records, so their leaves cross-link
  for (let ci = 0; ci < clusterLeaves.length; ci++){
    const a = clusterLeaves[ci], b = clusterLeaves[(ci + 1) % clusterLeaves.length];
    const n = 26 + Math.floor(rnd() * 16);
    for (let k = 0; k < n; k++){
      link(a[Math.floor(rnd() * a.length)], b[Math.floor(rnd() * b.length)]);
    }
    // and a good number reach right across to the far side
    for (let k = 0; k < 12; k++){
      const far = clusterLeaves[(ci + 3) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
    for (let k = 0; k < 8; k++){
      const far = clusterLeaves[(ci + 4) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
  }

  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const n of nodes){
    if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
    if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
  }
  const bounds = {minX, maxX, minY, maxY, cx:(minX + maxX) / 2, cy:(minY + maxY) / 2,
    cz:(minZ + maxZ) / 2, w:maxX - minX, h:maxY - minY, d:maxZ - minZ,
    radius: Math.max(maxX - minX, maxY - minY, maxZ - minZ) / 2,
    reach: nodes.reduce((m, n) => Math.max(m, Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z)), 0)};
  return {nodes, edges, adj, hubs, coreIds, bounds};
}

export {
  INK,
  BODY,
  DIM,
  FAINT,
  LIME,
  GREEN,
  AMBER,
  RED,
  NEUTRAL,
  MONO,
  ICONS,
  REC_SECTIONS,
  CONTACTS,
  FILE_TREE,
  ONTO_NODES,
  ONTO_EDGES,
  REC_TEMPLATES,
  REC_TEMPLATE_CATS,
  PEOPLE,
  ROLE_LEVELS,
  PERM_KEYS,
  GRANT_DEFS,
  ROLE_SCOPES,
  DEFAULT_PERMS,
  INTEGRATIONS,
  BG_DEFS,
  THEMES,
  ADMIN_ICONS,
  ADMIN_CARDS,
  ADMIN_GROUPS,
  ADMIN_CHOICES,
  SRC_TINT,
  SRC_ABBR,
  DATA_EVENTS,
  PEOPLE_EVENTS,
  AI_EVENTS,
  STREAM_DEFS,
  NAV,
  OWNER,
  NOTIFY,
  TEAM_TODAY,
  GEO,
  ITEMS,
  ORDER,
  ANSWERS,
  synthesizeCustomArea,
  pickAnswer,
  ORGS,
  TEAMS,
  LOCATIONS,
  AGENT_DEFS,
  KPI_DEFS,
  ASPECT_DEFS,
  ASPECT_ACTIVITY,
  FILTER_GROUPS,
  DASHBOARD_IDEAS,
  OPS_DEFS,
  OPS_FILTERS,
  WORK_SECTIONS,
  WORK_TASKS,
  WORKFLOWS,
  SCHEDULES,
  WIDGET_DEFS,
  WORK_WIDGETS,
  PERSONALITIES,
  ANSWER_STYLES,
  CONTEXT_DEFS,
  CONTEXT_SOURCES,
  SKILL_DEFS,
  TRAIN_PHASES,
  BRIEF_QUESTIONS,
  STATE_LABELS,
  FACE_SHAPES,
  FACE_TINTS,
  CLUSTERS,
  mulberry,
  _hexCache,
  hexRGB,
  buildGraph
};
