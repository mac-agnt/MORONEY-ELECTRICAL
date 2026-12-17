/* The operations record for Moroney Electrical: one typed store that every module reads.
   All of it is fictional demonstration data (see DEMO_BRIEF.md). */

export type Persona = "sean" | "marie" | "field";
export type Region = "Kilkenny" | "Carlow" | "Waterford" | "Wexford" | "Dublin";
export type Dept = "Commercial" | "Industrial" | "Residential" | "Small Works" | "Public Lighting";
export type CostKind = "labour" | "materials" | "subcontract";
export type Split = Record<CostKind, number>;

export const STAGES = [
  "Awarded",
  "Planning",
  "Scheduled",
  "In Progress",
  "Blocked",
  "Testing & Snagging",
  "Ready for Sign-off",
  "Completed",
] as const;
export type Stage = (typeof STAGES)[number];

export type PersonKind =
  | "director"
  | "coordinator"
  | "finance"
  | "cm"
  | "estimator"
  | "purchasing"
  | "quality"
  | "supervisor"
  | "electrician"
  | "apprentice";

export interface Person {
  id: string;
  name: string;
  initials: string;
  role: string;
  kind: PersonKind;
  base: Region;
  skills: string[];
  rate: number; // cost per hour, fictional
  phone?: string;
}

export interface Block {
  reason: string;
  owner: string; // person id
  nextAction: string;
  reviewDate: string;
  since: string;
}

export interface Variation {
  id: string;
  title: string;
  value: number;
  budget: number;
  status: "Approved" | "Pending";
}

export interface Milestone {
  name: string;
  due: string;
  done: boolean;
}

export interface Note {
  id: string;
  at: string; // ISO timestamp
  who: string; // person id or agent name
  text: string;
  kind: "update" | "visit" | "email" | "whatsapp" | "system" | "decision";
}

export interface Job {
  id: string;
  title: string;
  client: string;
  site: string;
  region: Region;
  dept: Dept;
  stage: Stage;
  cm: string;
  supervisor?: string;
  crew: string[];
  contract: number; // original contract value
  budget: Split; // original budget by cost type
  etc: Split; // estimate to complete, set by the contracts manager
  subCommitted: number; // subcontract orders placed, not yet invoiced
  variations: Variation[];
  start: string;
  finish: string;
  progress: number; // 0-100
  lastUpdate: string; // date of last recorded update
  block?: Block;
  milestones: Milestone[];
  notes: Note[];
  photo?: string;
  docs: string[];
  lastWeekFfc: number; // forecast final cost at last Monday's report
  tenderId?: string;
  recovery?: string; // recovery plan requested
}

export interface CostTxn {
  id: string;
  jobId: string;
  kind: CostKind;
  date: string;
  week: number;
  desc: string;
  amount: number;
  source: "LiveCosts" | "Blip" | "Pulse";
  ref: string;
  hours?: number;
  person?: string;
  supplier?: string;
}

export const MAT_STAGES = ["Requested", "Sourcing", "Quotation Received", "Awaiting Approval", "Ordered", "Delivered", "Installed"] as const;
export type MatStage = (typeof MAT_STAGES)[number];

export interface MaterialReq {
  id: string;
  jobId?: string;
  ticketId?: string;
  item: string;
  spec: string;
  qty: number;
  unit: string;
  supplier: string;
  estCost: number;
  stage: MatStage;
  requestedBy: string;
  owner: string;
  requestedOn: string;
  orderBy: string; // latest date to order without delaying work
  neededBy: string;
  orderedOn?: string;
  expected?: string;
  deliveredOn?: string;
  po?: string;
  impact: string;
}

export interface Visit {
  date: string;
  who: string;
  hours: number;
  outcome: string;
}

export interface PartNeed {
  item: string;
  spec: string;
  qty: number;
  estCost: number;
  supplier: string;
  reqId?: string;
}

export type TicketStatus =
  | "New"
  | "Assigned"
  | "Awaiting parts"
  | "Ready to book"
  | "Return visit booked"
  | "Awaiting verification"
  | "Completed";

export interface Evidence {
  id: string;
  at: string;
  who: string;
  caption: string;
  photo: string;
}

export interface Ticket {
  id: string;
  customer: string;
  site: string;
  region: Region;
  asset: string;
  fault: string;
  priority: "P1" | "P2" | "P3";
  status: TicketStatus;
  electrician: string;
  visits: Visit[];
  parts: PartNeed[];
  unresolved: string;
  nextVisit?: string;
  comms: Note[];
  evidence: Evidence[];
  opened: string;
  lastUpdate: string;
  repair?: string;
  verifiedBy?: string;
}

export const TENDER_STAGES = ["Enquiry", "Reviewing", "Pricing", "Submitted", "Awaiting Decision", "Won", "Lost", "Withdrawn"] as const;
export type TenderStage = (typeof TENDER_STAGES)[number];

export interface Evidence2 {
  source: "Excel" | "Outlook" | "Phone" | "Pulse";
  date: string;
  note: string;
}

export interface Tender {
  id: string;
  project: string;
  contractor: string;
  region: Region;
  sector: Dept;
  estimator: string;
  value: number;
  deadline: string;
  submitted?: string;
  stage: TenderStage;
  winner?: string;
  winningPrice?: number;
  evidence: Evidence2[];
  lastVerified?: string;
  conflict?: string;
  followUp?: { owner: string; due: string; note: string };
  jobId?: string;
  estimate: Split;
  docs: string[];
  meetingNote?: string;
}

export interface Shift {
  id: string;
  person: string;
  date: string;
  kind: "site" | "leave" | "training" | "office";
  jobId?: string;
  ticketId?: string;
  label: string;
  hours: number;
  lead?: boolean; // supervising on site
}

export interface WorkNeed {
  id: string;
  date: string;
  jobId?: string;
  ticketId?: string;
  label: string;
  people: number;
  skill?: string;
  needsSupervisor: boolean;
  region: Region;
}

export type QualityType = "Inspection" | "Snag" | "Repeat repair" | "Supervision" | "Corrective action" | "Mandatory check";

export interface QualityItem {
  id: string;
  jobId?: string;
  ticketId?: string;
  type: QualityType;
  title: string;
  severity: "Critical" | "Major" | "Minor";
  status: "Open" | "In progress" | "Awaiting inspection" | "Closed";
  owner: string;
  raised: string;
  due: string;
  evidence: string[];
  mandatory?: boolean;
  closedBy?: string;
}

export interface Action {
  id: string;
  title: string;
  ref?: { kind: "job" | "ticket" | "tender" | "person" | "material"; id: string };
  owner: string;
  due: string;
  status: "Open" | "Done";
  raisedBy: string;
  raisedOn: string;
  meeting?: MeetingKind;
  history: { at: string; text: string }[];
  carried: number;
}

export type MeetingKind = "contracts" | "estimating" | "smallworks";

export interface Meeting {
  id: string;
  kind: MeetingKind;
  date: string;
  status: "Open" | "Closed";
  decisions: { ref: string; text: string; at: string; action?: string }[];
  index: number;
}

export interface WaMessage {
  id: string;
  from: string;
  at: string;
  text: string;
  photo?: string;
  jobId?: string;
  ticketId?: string;
  proposal: { stage?: Stage; progress?: number; note: string; ticketStatus?: TicketStatus };
  status: "New" | "Applied" | "Dismissed";
}

export interface Source {
  id: "LiveCosts" | "Blip" | "Excel" | "Outlook" | "WhatsApp";
  owner: string;
  holds: string;
  lastRefresh: string;
  cadence: string;
  records: number;
  matches: { id: string; text: string; resolved: boolean; fix: string }[];
}

export interface ScheduledReport {
  id: string;
  report: ReportId;
  cadence: string;
  time: string;
  recipients: string[];
  enabled: boolean;
  lastSent?: string;
}

export type ReportId = "costing" | "contracts" | "estimating" | "smallworks" | "labour" | "handover";

export interface LogEntry {
  id: string;
  at: string;
  who: string;
  text: string;
  ref?: { kind: "job" | "ticket" | "tender" | "material" | "action" | "quality" | "report"; id: string };
}

export interface GeneratedReport {
  id: string;
  report: ReportId;
  at: string;
  by: string;
  period: string;
}

export interface OpsState {
  version: number;
  seededOn: string;
  today: string;
  persona: Persona;
  staleDays: number;
  people: Person[];
  jobs: Job[];
  txns: CostTxn[];
  materials: MaterialReq[];
  tickets: Ticket[];
  tenders: Tender[];
  shifts: Shift[];
  needs: WorkNeed[];
  proposed: Shift[] | null;
  rosterPublished: string | null;
  quality: QualityItem[];
  actions: Action[];
  meetings: Meeting[];
  wa: WaMessage[];
  sources: Source[];
  schedules: ScheduledReport[];
  reports: GeneratedReport[];
  log: LogEntry[];
  lastImport: string;
  seq: number;
}
