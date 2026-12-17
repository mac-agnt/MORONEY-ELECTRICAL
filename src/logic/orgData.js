/* Agents › Org chart seed for Moroney Electrical: commercial, industrial, public lighting and
   small works from Kilkenny HQ, with crews in Carlow, Waterford, Wexford and Dublin.
   All figures are fictional demo data.

   Same schema as the org chart design, so its original data can be pasted in:
   DEPTS, ORCH, AGENTS (built with A), EX, ACT, SCENARIOS and DATA.
   Pulse adds a few optional fields, all safe to leave out:
   - DEPTS[].lead: the team lead's id when it is not the team's own id.
   - shape, tint on any agent: its AgentFace. An agent whose id is an AGENT_DEFS id
     takes that agent's real shape and tint, and Message opens its chat in Agents › Team.
   - ask on any other agent: what its Message button asks Helios instead.
   Team colours are the agent tints in FACE_TINTS, so the chart adds no new colours. */
import { AGENT_DEFS, FACE_SHAPES, FACE_TINTS } from "./data";

const TINT = Object.fromEntries(FACE_TINTS.map((t) => [t[1], { tint: t[0], color: t[2] }]));
const REAL = Object.fromEntries(AGENT_DEFS.map((a) => [a.id, a]));

/* Left to right as the business runs: your office, then a job from tender to the books. */
export const DEPTS = [
  { id: "office", short: "Office", name: "Management", lead: "briefing", ...TINT.Lemon },
  { id: "estimating", short: "Estimating", name: "Estimating", ...TINT.Sky },
  { id: "contracts", short: "Contracts", name: "Contracts & Commercial", lead: "credit", ...TINT.Tangerine },
  { id: "purchasing", short: "Purchasing", name: "Purchasing", lead: "stock", ...TINT.Mint },
  { id: "field", short: "Field", name: "Operations & Field crews", lead: "counter", ...TINT.Teal },
  { id: "maintenance", short: "Small Works", name: "Maintenance & Small Works", lead: "visits", ...TINT.Coral },
  { id: "admin", short: "Systems", name: "Finance & Systems", lead: "ops", ...TINT.Violet },
];

const leadOf = (dept) => {
  const d = DEPTS.find((x) => x.id === dept);
  return d ? d.lead || d.id : dept;
};

export const STATUS = { live: "Live", idle: "Idle", approval: "Waiting on a person", planned: "Planned" };

export const ORCH = {
  id: "orch", kind: "orch", dept: null, name: "Helios", status: "live",
  role: "Routes every signal to the right team",
  summary: "Reads every email, WhatsApp, cost posting and clock-in as it lands, decides which team owns it and hands it over with the job attached. It tracks each one to done. Anything that goes to a customer, spends money or changes a price waits for a person.",
  triggers: ["Email to the office or a contracts manager", "WhatsApp from a site crew", "The LiveCosts import at 02:00", "Blip clock-ins from 06:00", "A team lead escalates"],
  tools: ["Outlook", "WhatsApp", "LiveCosts", "Blip", "Excel"],
  outputs: "A routed task with an owner, a due time and the job it belongs to.",
  gate: "Customer emails, purchase orders over €10,000 and tender prices always wait for Sean or Orla.",
  handoffs: [],
  shape: "wide-eyed", tint: TINT.Lime.tint,
};

/* What the orchestrator does, for its card. */
export const DUTIES = [
  ["Reads every email, WhatsApp and cost posting", "M4 6h16v12H4z M4 7l8 6 8-6"],
  ["Routes each task to the team that owns it", "M16 3h5v5 M4 20 21 3 M21 16v5h-5 M15 15l6 6 M4 4l5 5"],
  ["Holds anything customer-facing for your yes", "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z M9 12l2 2 4-4"],
];

const A = (id, dept, name, role, status, summary, triggers, tools, outputs, handoffs, gate, extra) => {
  const real = REAL[id];
  return {
    id, dept, kind: id === leadOf(dept) ? "head" : "sub", name, role, status, summary, triggers, tools, outputs,
    handoffs: handoffs || [], gate: gate || "",
    shape: (extra && extra.shape) || (real && real.shape) || "",
    tint: (extra && extra.tint) || (real && real.tint) || "",
    ...(extra || {}),
  };
};

export const AGENTS = [
  /* Management */
  A("briefing", "office", "Briefing", REAL.briefing.role, "idle",
    "Reads costs, jobs, tenders and the roster overnight and posts the 06:45 brief to Home and WhatsApp. This morning it put ME-2481, SW-1042 and Saturday's shutdown in front of you and left the rest alone.",
    ["Every weekday at 06:45", "A team lead escalates overnight"], ["LiveCosts", "Blip", "Outlook", "WhatsApp"],
    "One brief with at most three things that need you, each with one action.", ["office.approvals", "office.costing"]),
  A("office.approvals", "office", "Approval Router", "Sends each approval to the right person", "live",
    "Runs every request through the approval rules: over €10,000 goes to Sean, the rest to the contracts manager. A fifth visit on one ticket also goes to Sean. Each decision is written as the person who made it.",
    ["An approval is raised", "A request sits unanswered for 4 hours"], ["Approvals", "Tasks", "Outlook"],
    "Each request in the right queue, with its steps, owner and due time.", ["briefing"],
    "It routes requests. Only a person approves them.", { ask: "What needs my decision today?" }),
  A("office.costing", "office", "Costing Report", "Sends Monday's 07:00 costing report", "idle",
    "Pulls the week's LiveCosts postings for every live job, forecasts final cost and margin and flags anything that dropped more than two points. This week it was ME-2481.",
    ["Mondays at 06:30"], ["LiveCosts", "Excel", "Outlook"],
    "A costing report filed against the week and emailed to the contracts managers and Rachel.", ["close", "credit"], "",
    { ask: "Why is ME-2481 losing margin?" }),
  A("office.actions", "office", "Action Tracker", "Keeps meeting actions moving", "live",
    "Records every action from the Thursday meetings with an owner and a due date, and chases them before the next one. ACT-301 is with Orla for this week's contracts meeting.",
    ["An action is raised in a meeting", "An action is due tomorrow"], ["Tasks", "Outlook", "WhatsApp"],
    "An action list with owners, due dates and what moved since last week.", ["close"], "",
    { ask: "Which actions are open from the contracts meeting?" }),

  /* Estimating */
  A("estimating", "estimating", "Tender Desk", "Keeps the tender log honest", "live",
    "Reads the Excel tender log and Outlook together, so the log says what the main contractor said. TN-0611 had two notes that disagreed; the Barrowline email of 02/12/2026 settles it.",
    ["A tender result email arrives", "Wednesdays at 17:00"], ["Excel", "Outlook"],
    "One outcome per tender, with the winning price when it is known.", ["credit", "briefing"],
    "The log is only changed once Fiona or Eamon confirms.", { ask: "What happened with tender TN-0611?" }),
  A("estimating.invites", "estimating", "Tender Invitations", "Logs every invitation to tender", "live",
    "Files each invitation from Outlook into the tender log with its return date and main contractor, and puts the return date in the estimating diary.",
    ["An invitation to tender arrives"], ["Outlook", "Excel", "Calendar"],
    "A logged tender with a return date and an owner.", ["estimating"], "",
    { ask: "Which tenders are due back this month?" }),
  A("estimating.rates", "estimating", "Rate Check", "Checks tender rates against real job costs", "idle",
    "Compares the labour and material rates in each priced bill with what similar jobs actually cost in LiveCosts, before the price goes out.",
    ["A tender is priced"], ["Excel", "LiveCosts"],
    "A short list of rates that look light or heavy.", ["estimating"],
    "Prices are set by the estimators. The agent only flags.", { ask: "How do our rates compare with what jobs cost?" }),
  A("estimating.hitrate", "estimating", "Hit Rate", "Tracks what we win and why", "idle",
    "Tracks wins and losses by main contractor and price gap. The hit rate is 22% this year, down 4 points.",
    ["A tender outcome is confirmed"], ["Excel", "Outlook"],
    "A hit rate by contractor for the Thursday estimating meeting.", ["office.costing"], "",
    { ask: "Which contractors do we win with?" }),

  /* Contracts & Commercial */
  A("credit", "contracts", "Commercial Analyst", REAL.credit.role, "approval",
    "Reads LiveCosts and forecasts every live contract. ME-2481 is forecast €46,000 over budget at a 7.01% margin, and ACT-301 is with Orla.",
    ["Mondays at 06:30", "A job's forecast margin drops 2 points"], ["LiveCosts", "Excel", "Outlook"],
    "A forecast per job with the cost lines driving it.", ["close", "contracts.variations"],
    "It never changes a budget. Those go to the contracts manager."),
  A("close", "contracts", "Contracts meeting", REAL.close.role, "live",
    "Three agents working one meeting pack. This Thursday comes down to two decisions: ACT-301 for ME-2481, and who takes some of Declan's load.",
    ["Wednesdays at 16:00"], ["LiveCosts", "Excel", "Outlook"],
    "The meeting pack: jobs over budget, blocked jobs, stale updates and open actions.", ["office.actions"],
    "Decisions are recorded by Sean."),
  A("contracts.variations", "contracts", "Variations", "Prices and chases variations", "approval",
    "Prices each variation from the drawings and rates and tracks it until the customer agrees. Variation 7 on ME-2481 is priced and with Barrow Valley Developments.",
    ["A drawing revision lands", "A variation sits unagreed for 14 days"], ["Files", "Excel", "Outlook"],
    "A priced variation sent for agreement.", ["credit"],
    "Variations go to the customer only after the contracts manager reads them.", { ask: "Which variations are not yet agreed?" }),
  A("contracts.valuations", "contracts", "Valuations", "Prepares monthly valuations", "idle",
    "Builds each month's valuation from progress and approved variations, ready for the QS.",
    ["Five days before a valuation date"], ["LiveCosts", "Excel"],
    "A draft valuation per contract.", ["admin.invoicing"],
    "Valuations are signed off by Orla or Rachel.", { ask: "What valuations are due this month?" }),

  /* Purchasing */
  A("stock", "purchasing", "Purchasing Watch", REAL.stock.role, "live",
    "Checks every job and ticket that needs materials has a purchase order behind it. SW-1042 needs a Schneider LC1D50A with nothing on order, so it drafted the PO.",
    ["Daily at 06:30", "A job is booked that needs materials"], ["LiveCosts", "Outlook", "WhatsApp"],
    "A purchase order for anything a job needs that is not on order.", ["purchasing.orders", "purchasing.suppliers"]),
  A("purchasing.orders", "purchasing", "Purchase Orders", "Raises orders from flagged lines", "approval",
    "Turns flagged lines into purchase orders at agreed prices. The SW-1042 contactor, about €486 to Nore Electrical Wholesale, is with you because it is a fifth visit.",
    ["A line is flagged", "A supplier confirms a price"], ["Approvals", "Outlook", "LiveCosts"],
    "A purchase order sent for sign-off, then to the supplier.", ["office.approvals", "purchasing.deliveries"],
    "Orders over €10,000 wait for Sean. Smaller ones wait for Shane.", { ask: "What purchase orders are waiting on me?" }),
  A("purchasing.suppliers", "purchasing", "Supplier Prices", "Checks supplier invoices against agreed prices", "idle",
    "Matches every supplier invoice line against the agreed price lists from Nore Electrical Wholesale, Leinster Cable and Supply and the others.",
    ["A supplier invoice arrives"], ["Outlook", "Excel"],
    "A list of lines billed above the agreed price.", ["admin.invoicing"],
    "Queries to suppliers go out after Shane reads them.", { ask: "Are suppliers billing the agreed prices?" }),
  A("purchasing.deliveries", "purchasing", "Deliveries", "Tracks deliveries to site and stores", "live",
    "Follows each order from the supplier to site or the Cillin Hill stores, and tells the electrician when the parts have landed.",
    ["A supplier dispatch notice", "A delivery is booked in"], ["Outlook", "WhatsApp"],
    "An expected date on every open order, and a message when it lands.", ["field.updates"], "",
    { ask: "Which deliveries are due this week?" }),

  /* Operations & Field crews */
  A("counter", "field", "Operations Assistant", REAL.counter.role, "live",
    "Answers questions on jobs, sites and who is where from LiveCosts, Blip, Excel and Outlook at once. 38 jobs are active and 7 are blocked.",
    ["A question from Sean or a contracts manager", "A job goes quiet for 7 days"], ["LiveCosts", "Blip", "Excel", "Outlook"],
    "An answer with the job, the owner and what is blocking it.", ["roster", "field.updates"],
    "It never moves a crew. Those calls go to the contracts manager."),
  A("roster", "field", "Roster Assistant", REAL.roster.role, "live",
    "Builds the roster from Blip and the job list and checks every shift has a supervisor. Saturday's Nore Valley Foods shutdown has none; Noel Comerford is free.",
    ["Every 30 minutes from Blip", "Thursdays and Fridays at 06:45"], ["Blip", "Calendar", "WhatsApp"],
    "A roster with a supervisor on every site.", ["field.updates", "counter"],
    "Moving someone's shift needs the contracts manager's yes."),
  A("field.updates", "field", "Site Updates", "Turns crew messages into job updates", "live",
    "Reads crews' WhatsApp messages and photos, files them on the job and asks for anything missing, like a test result or a board reference.",
    ["A crew sends a WhatsApp", "A job is marked done"], ["WhatsApp", "Files"],
    "A dated site update on every live job.", ["admin.certs"], "",
    { ask: "Which jobs have had no update this week?" }),
  A("field.workload", "field", "Workload Balance", "Watches each contracts manager's load", "idle",
    "Counts active jobs and overdue reviews per contracts manager. Declan holds 14 against 6 to 9 for everyone else, with 5 reviews overdue.",
    ["Mondays at 07:00", "A new job is assigned"], ["Excel", "Blip"],
    "A workload view for the contracts meeting.", ["close"], "",
    { ask: "Is Declan overloaded?" }),
  A("field.hours", "field", "Hours Check", "Checks Blip hours against jobs", "live",
    "Matches every Blip hour to a job in LiveCosts and flags hours booked to closed jobs. 1,486 hours this week with no gaps.",
    ["Daily at 18:00"], ["Blip", "LiveCosts"],
    "Clean hours per job for the costing report.", ["office.costing"],
    "Rachel signs off the week before payroll.", { ask: "How many hours were clocked this week?" }),

  /* Maintenance & Small Works */
  A("visits", "maintenance", "Maintenance Coordinator", REAL.visits.role, "live",
    "Keeps tickets moving across Kilkenny and Carlow. 23 are open, and SW-1042 at Kilkenny Packaging Works is on its fifth visit.",
    ["A ticket is logged", "A ticket gets its third visit"], ["WhatsApp", "Outlook", "Calendar"],
    "Every ticket with an electrician, a time and the parts it needs.", ["maintenance.repeats", "stock"],
    "Booking a return visit needs Marie-Claire's yes."),
  A("maintenance.repeats", "maintenance", "Repeat Visits", "Spots a ticket coming back", "live",
    "Pulls every visit on a ticket into one history and asks which part would end it. First-time fix is at 81%.",
    ["A ticket gets a third visit"], ["WhatsApp", "Files"],
    "One visit history and the likely part.", ["visits", "stock"], "",
    { ask: "Why does SW-1042 keep coming back?" }),
  A("maintenance.booking", "maintenance", "Visit Booking", "Books call-outs into the first free slot", "idle",
    "Books each call-out with the nearest free electrician and sends them the ticket notes.",
    ["A ticket needs a visit"], ["Calendar", "Blip", "WhatsApp"],
    "A booked visit with the notes attached.", ["visits"], "",
    { ask: "Which small works visits are booked this week?" }),
  A("maintenance.ppm", "maintenance", "Planned Maintenance", "Books inspections before they lapse", "planned",
    "Will find periodic inspections and ATEX checks due in the next six weeks and offer each customer three dates.",
    ["Six weeks before an inspection is due"], ["Calendar", "Outlook"],
    "Inspections booked from the customer's reply.", ["admin.certs"], "",
    { ask: "Which inspections are due soon?" }),

  /* Finance & Systems */
  A("ops", "admin", "Ops Watchdog", REAL.ops.role, "live",
    "Sits on every sync and automation. The LiveCosts import finished at 02:14 with 214 labour lines, and Blip, Excel, Outlook and WhatsApp are all live.",
    ["Nightly checks at 03:00", "An import finishes"], ["LiveCosts", "Blip", "Excel"],
    "A morning note: every sync checked, and what came in overnight.", ["admin.invoicing", "admin.backups"],
    "Adding a new connection needs an admin to sign in."),
  A("admin.invoicing", "admin", "Invoicing", "Bills valuations and small works", "live",
    "Raises an invoice from each agreed valuation and closed ticket with the right VAT and terms.",
    ["A valuation is agreed", "A ticket is closed"], ["LiveCosts", "Excel", "Outlook"],
    "Invoices raised and sent.", ["ops"],
    "Invoices over €20,000 are checked by Rachel.", { ask: "What was invoiced this week?" }),
  A("admin.certs", "admin", "Certificates", "Files test certificates and registrations", "live",
    "Files each test certificate against its job and board, and gives sixty days' notice before a registration or policy lapses. Safe Electric runs to 31/03/2027.",
    ["A certificate is uploaded", "60 days before an expiry date"], ["Files", "WhatsApp", "Outlook"],
    "Every certificate filed, and a renewal task before anything lapses.", ["field.updates"], "",
    { ask: "Which certificates are not filed yet?" }),
  A("admin.backups", "admin", "Backups", "Checks every nightly backup", "idle",
    "Confirms all six nightly backups finished and the restore test passed. All six were clean at 03:00.",
    ["Daily at 03:00"], ["System health"],
    "A clean bill of health in the morning note.", ["ops"], "",
    { ask: "Is system health OK?" }),
  A("admin.access", "admin", "Access Review", "Reviews who can see what", "idle",
    "Checks roles and grants each month and confirms field electricians still cannot see commercial figures.",
    ["The first of the month", "Someone joins or leaves"], ["Roles and grants", "Audit log"],
    "A short access report for Sean.", ["office.actions"],
    "Access is removed by an admin, never by the agent.", { ask: "Who can see job costs?" }),
];

/* Faces: agents without a real Pulse face take their team's tint and a shape no one else in the team has. */
const SHAPES = FACE_SHAPES.map((s) => s[0]);
DEPTS.forEach((d, di) => {
  const team = AGENTS.filter((a) => a.dept === d.id);
  const used = new Set(team.map((a) => a.shape).filter(Boolean));
  let k = di * 5;
  team.forEach((a) => {
    if (!a.tint) a.tint = d.tint;
    if (a.shape) return;
    while (used.has(SHAPES[k % SHAPES.length])) k++;
    a.shape = SHAPES[k % SHAPES.length];
    used.add(a.shape);
    k++;
  });
});

/* What each agent handles, for the inspector. */
export const EX = {
  "orch": ["Routing every new signal", "Holding drafts for approval", "The 02:00 overnight sweep"],
  "briefing": ["The 06:45 brief", "What needs you today", "Overnight changes"],
  "office.approvals": ["Approval routing over €10,000", "Fifth-visit approvals", "Decision history"],
  "office.costing": ["Monday's costing report", "Margin drops over 2 points", "Report email"],
  "office.actions": ["Meeting actions", "Owners and due dates", "Chasers"],
  "estimating": ["The tender log", "Outcome emails", "Winning prices"],
  "estimating.invites": ["Invitations to tender", "Return dates", "Estimating diary"],
  "estimating.rates": ["Labour rates", "Material rates", "Actual job costs"],
  "estimating.hitrate": ["Wins and losses", "Price gaps", "Hit rate by contractor"],
  "credit": ["Forecast final cost", "Margin by job", "Cost lines driving overruns"],
  "close": ["Jobs over budget", "Blocked jobs", "Open actions"],
  "contracts.variations": ["Drawing revisions", "Variation pricing", "Customer agreement"],
  "contracts.valuations": ["Monthly valuations", "Approved variations", "QS packs"],
  "stock": ["Jobs with no PO", "Materials per job", "Supplier stock"],
  "purchasing.orders": ["Purchase orders", "Agreed prices", "Sign-off routing"],
  "purchasing.suppliers": ["Invoice line checks", "Agreed price lists", "Supplier queries"],
  "purchasing.deliveries": ["Dispatch notices", "Site deliveries", "Parts-landed messages"],
  "counter": ["Active jobs", "Blocked jobs", "Who is where"],
  "roster": ["Blip clock-ins", "Supervisors per site", "Weekend cover"],
  "field.updates": ["WhatsApp photos", "Test results", "Board references"],
  "field.workload": ["Jobs per contracts manager", "Overdue reviews", "Rebalancing"],
  "field.hours": ["Blip hours", "Hours per job", "Closed-job bookings"],
  "visits": ["Open tickets", "Repeat visits", "Parts per visit"],
  "maintenance.repeats": ["Visit histories", "Likely parts", "First-time fix"],
  "maintenance.booking": ["Call-outs", "Nearest electrician", "Ticket notes"],
  "maintenance.ppm": ["Periodic inspections", "ATEX checks", "Bookings from replies"],
  "ops": ["Connection health", "Nightly imports", "Sync checks"],
  "admin.invoicing": ["Valuation invoices", "Small works invoices", "VAT and terms"],
  "admin.certs": ["Test certificates", "Safe Electric registration", "Insurance renewals"],
  "admin.backups": ["Nightly backups", "Restore tests", "Morning health note"],
  "admin.access": ["Roles and grants", "Commercial visibility", "Permission log"],
};

/* What each agent is doing now. Live agents with more than one line cycle through them. */
export const ACT = {
  "orch": ["Routing a crew photo to ME-2481", "Sweeping the office inbox", "Holding the SW-1042 PO for your yes", "Filing a test certificate to a job"],
  "briefing": ["Next brief tomorrow at 06:45"],
  "office.approvals": ["Routing the SW-1042 PO to Sean", "Sending a €2,140 order to Shane", "Nudging a request open 4 hours"],
  "office.costing": ["Next report Monday at 06:30"],
  "office.actions": ["ACT-301 due at Thursday's meeting", "Chasing two actions from last week"],
  "estimating": ["Matching the Barrowline email to TN-0611", "Checking five tenders with no outcome"],
  "estimating.invites": ["Logging an invitation from Ossory Construction", "Adding a return date to the diary"],
  "estimating.rates": ["Waiting for a priced bill"],
  "estimating.hitrate": ["Next update after an outcome"],
  "credit": ["ACT-301 is with Orla"],
  "close": ["Building Thursday's pack", "Listing four jobs over budget", "Adding Declan's workload"],
  "contracts.variations": ["Variation 7 is with Barrow Valley"],
  "contracts.valuations": ["Waiting for the December valuations"],
  "stock": ["Checking today's jobs for materials", "Drafting the SW-1042 contactor PO", "Checking three outstanding orders"],
  "purchasing.orders": ["SW-1042 PO is waiting on Sean"],
  "purchasing.suppliers": ["Waiting for a supplier invoice"],
  "purchasing.deliveries": ["Tracking cable to Carlow Business Park", "Booking a board into Cillin Hill", "Telling Noel his luminaires landed"],
  "counter": ["Answering a question on ME-2490", "Checking seven blocked jobs", "Matching a tender email"],
  "roster": ["Finding cover for Saturday", "Reading Blip clock-ins", "Checking next week's supervisors"],
  "field.updates": ["Filing Block B photos from Noel", "Asking for a test result on ME-2463", "Reading a board label photo"],
  "field.workload": ["Next check Monday at 07:00"],
  "field.hours": ["1,486 hours matched this week", "Checking yesterday's overtime"],
  "visits": ["Reviewing 23 open tickets", "Setting the return visit on SW-1042"],
  "maintenance.repeats": ["Linking five SW-1042 visits", "Checking a repeat in Callan"],
  "maintenance.booking": ["Waiting for a call-out"],
  "ops": ["LiveCosts import done at 02:14", "Checking every connection", "Watching tonight's imports"],
  "admin.invoicing": ["Raising a small works invoice", "Applying VAT and terms"],
  "admin.certs": ["Filing a Nore Valley certificate", "Reading a site photo for a test sheet"],
  "admin.backups": ["All six backups clean at 03:00"],
  "admin.access": ["Next review on the 1st"],
};

/* Workflows the Run button plays: [agent id, what it does at that step], and the line it ends on. */
export const SCENARIOS = [
  { id: "contactor", name: "A ticket comes back a fifth time", done: "Done. The SW-1042 contactor PO is waiting for your yes.", steps: [
    ["orch", "Jamie Fitzgerald's WhatsApp says Line 2 tripped again at Kilkenny Packaging Works."],
    ["maintenance.repeats", "Links all five visits on SW-1042. None replaced the contactor."],
    ["stock", "Finds no purchase order for a Schneider LC1D50A."],
    ["purchasing.orders", "Drafts the PO to Nore Electrical Wholesale for about €486, next day."],
    ["office.approvals", "Fifth visit on one ticket, so it goes to Sean."]]},
  { id: "costing", name: "Monday costing report", done: "Done. ACT-301 is with Orla for Thursday.", steps: [
    ["orch", "The 02:00 sweep brings in last week's LiveCosts postings."],
    ["office.costing", "Forecasts every live job and sends the report before 07:00."],
    ["credit", "ME-2481 drops to a 7.01% margin, €46,000 over budget."],
    ["contracts.variations", "Variation 7 is priced but not agreed. It would claw some back."],
    ["office.actions", "Sean raises ACT-301 for Orla, due at the contracts meeting."]]},
  { id: "tender", name: "A tender result lands", done: "Done. TN-0611 is waiting for you to confirm the loss.", steps: [
    ["orch", "Files an email from Barrowline Contracts against TN-0611."],
    ["estimating", "The Excel log says lost on price and an Outlook note says still with QS."],
    ["counter", "The email settles it: Ferris Electrical Services won at €588,900."],
    ["estimating.hitrate", "Records a €23,500 gap against our €612,400."],
    ["briefing", "Puts it in front of you to confirm before the log changes."]]},
  { id: "saturday", name: "A weekend shift has no supervisor", done: "Done. Noel Comerford is suggested for Saturday. One tap to assign.", steps: [
    ["orch", "The Thursday roster check reads Saturday's shifts."],
    ["roster", "ME-2506 at Nore Valley Foods has no supervisor against it."],
    ["field.workload", "Declan holds 14 active jobs and 5 overdue reviews."],
    ["roster", "Blip shows Noel Comerford free from 07:00 to 17:00."],
    ["briefing", "Puts the assignment in your brief. Nothing moves until you say yes."]]},
  { id: "import", name: "LiveCosts nightly import", done: "Done. 214 labour lines posted. Nothing needs you.", steps: [
    ["orch", "The 02:00 sweep starts the LiveCosts import."],
    ["ops", "Pulls 214 labour lines and 63 material postings by 02:14."],
    ["field.hours", "Matches every labour line to Blip hours."],
    ["briefing", "Notes it in the 06:45 brief. Nothing needs you."]]},
];

/* Data layer: what each team keeps in the shared database, and which agents use each table. */
export const DATA = {
  office: { name: "Management data", tables: [["Briefings", ["briefing"]], ["Approvals", ["office.approvals", "purchasing.orders", "credit"]], ["Reports", ["office.costing", "close"]], ["Meeting actions", ["office.actions", "close"]]] },
  estimating: { name: "Estimating data", tables: [["Tenders", ["estimating", "estimating.invites"]], ["Tender outcomes", ["estimating", "estimating.hitrate"]], ["Priced bills", ["estimating.rates"]]] },
  contracts: { name: "Commercial data", tables: [["Contracts", ["credit", "close"]], ["Job costs", ["credit", "office.costing", "field.hours"]], ["Variations", ["contracts.variations", "credit"]], ["Valuations", ["contracts.valuations", "admin.invoicing"]]] },
  purchasing: { name: "Purchasing data", tables: [["Purchase orders", ["stock", "purchasing.orders", "office.approvals"]], ["Supplier prices", ["purchasing.suppliers"]], ["Deliveries", ["purchasing.deliveries"]]] },
  field: { name: "Job data", tables: [["Jobs", ["counter", "close"]], ["Roster shifts", ["roster", "field.workload"]], ["Hours", ["field.hours", "roster"]], ["Site updates", ["field.updates", "counter"]]] },
  maintenance: { name: "Small works data", tables: [["Maintenance tickets", ["visits", "maintenance.booking"]], ["Visits", ["maintenance.repeats", "visits"]], ["Inspections", ["maintenance.ppm", "admin.certs"]]] },
  admin: { name: "Systems data", tables: [["Invoices", ["admin.invoicing"]], ["Integrations", ["ops"]], ["Certificates", ["admin.certs"]], ["Backups", ["admin.backups", "ops"]], ["Roles & grants", ["admin.access"]]] },
};

/* The one database underneath. */
export const DB = {
  name: "Moroney Electrical database",
  blurb: "One source of truth for Kilkenny HQ, Carlow, Waterford, Wexford and Dublin. Every agent reads and writes here, and anything that leaves the business waits for a person.",
  syncs: ["LiveCosts", "Blip", "Excel", "Outlook", "WhatsApp"],
};

/* The connectors: each tool that used to be a silo, what it holds, where that lands and who
   watches it. Every one is live: the demo shows the tools working.
   - id: the tool's key in the brand logo file under components/, which draws its logo.
   - last: when it last synced. note: an optional line of reassurance under what it brings in.
   - holds: what sits in the tool, with a count each (sample figures, like the rest of the seed).
   - feeds: the DATA teams it lands in. by: the agent that looks after it (an agent id, or "orch"). */
export const CONNECTORS = [
  { id: "livecosts", name: "LiveCosts", status: "live", last: "Last import 02:14 today",
    brings: "Brings in labour, material and subcontract postings, commitments and budgets for every job.",
    note: "Read only. LiveCosts stays the source of truth for job costs.",
    holds: [["Jobs", "1,284"], ["Labour lines", "96,410"], ["Material postings", "41,872"], ["Budgets", "1,284"]],
    feeds: ["contracts", "field"], by: "credit", how: "Read by" },
  { id: "blip", name: "Blip", status: "live", last: "Last sync 6 minutes ago",
    brings: "Brings in clock-ins, hours and leave for every crew.",
    holds: [["People", "126"], ["Clock-ins", "58,220"], ["Hours this year", "231,940"], ["Leave records", "1,118"]],
    feeds: ["field"], by: "roster", how: "Kept in step by" },
  { id: "excel", name: "Excel", status: "live", last: "Last read 11 minutes ago",
    brings: "Brings in the tender log, estimating workbooks and the manual management reports.",
    holds: [["Workbooks watched", "42"], ["Tenders logged", "612"], ["Priced bills", "388"], ["Reports", "156"]],
    feeds: ["estimating", "office"], by: "estimating", how: "Worked by" },
  { id: "outlook", name: "Outlook", status: "live", last: "Last read 2 minutes ago",
    brings: "Brings in the office and contracts mailboxes: tender results, supplier invoices and customer correspondence.",
    note: "Helios reads and files. Nothing is sent without your yes.",
    holds: [["Threads", "24,610"], ["Tender emails", "1,940"], ["Supplier invoices", "3,286"], ["Attachments filed", "8,412"]],
    feeds: ["office", "estimating", "purchasing"], by: "orch", how: "Read by" },
  { id: "whatsapp", name: "WhatsApp", status: "live", last: "Last message just now",
    brings: "Brings in site crews' messages, photos and test results.",
    holds: [["Conversations", "4,128"], ["Photos filed to jobs", "12,904"], ["Test sheets read", "2,316"], ["Site updates", "6,870"]],
    feeds: ["field", "maintenance"], by: "visits", how: "Routed by" },
];

/* What each table holds and where it comes from: [rows, the connector that feeds it or ""].
   Keyed by the table names in DATA. Sample figures; a table with no connector is made in Pulse. */
export const TABLE_ROWS = {
  "Briefings": ["236", ""], "Approvals": ["1,412", ""], "Reports": ["104", "excel"], "Meeting actions": ["318", ""],
  "Tenders": ["612", "excel"], "Tender outcomes": ["574", "outlook"], "Priced bills": ["388", "excel"],
  "Contracts": ["1,284", "livecosts"], "Job costs": ["138,282", "livecosts"], "Variations": ["846", ""], "Valuations": ["2,140", ""],
  "Purchase orders": ["6,912", ""], "Supplier prices": ["14,350", "excel"], "Deliveries": ["4,880", "outlook"],
  "Jobs": ["1,284", "livecosts"], "Roster shifts": ["31,420", "blip"], "Hours": ["58,220", "blip"], "Site updates": ["6,870", "whatsapp"],
  "Maintenance tickets": ["3,912", ""], "Visits": ["5,604", "whatsapp"], "Inspections": ["1,236", ""],
  "Invoices": ["9,860", ""], "Integrations": ["5", ""], "Certificates": ["2,316", "whatsapp"], "Backups": ["730", ""], "Roles & grants": ["52", ""],
};
