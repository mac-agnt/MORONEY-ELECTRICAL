# Moroney Electrical, Pulse demo brief

Single source of truth for names, numbers and story threads. Every screen, seed file and AI answer uses exactly these.
All operational records, figures, staff performance, customers, suppliers and transactions are **fictional demonstration data**.
Dates in the app are relative to the day it is opened. The fixed dates below assume it is opened on Thursday 17/12/2026. Only the company itself, Sean Moroney and Marie-Claire are real names (from the client brief).

## Company

- Legal name: Moroney Electrical Contractors (Kilkenny) Ltd. Trading as Moroney Electrical.
- Founded 1996. HQ: Unit 5 Cillin Hill, Dublin Road, Kilkenny R95 EH1R. Phone +353 56 775 1141. Domain moroney.ie.
- 120+ staff, nationwide. Members: RECI, AECI, NECI, Safe Electric.
- Services: commercial, industrial and domestic installations, public lighting, emergency lighting, fire alarms, ATEX installations, electro-mechanical services, maintenance and small works.
- Regions used in the demo: Kilkenny, Carlow, Waterford, Wexford, Dublin.
- Conventions: Irish English, EUR (€1,234), DD/MM/YYYY, 24-hour time, Europe/Dublin.
- Brand: logo `public/brand/moroney-logo-2026.png` (blue wordmark, red swoosh). UI palette: light bg #F7F8FA, surface #FFFFFF, ink #17191D, brand red #D9232E, border #E5E7EB. Dark bg #101114, surface #191B20, ink #F4F4F5, red #FF626B, border #303239.

## Existing systems (simulated connectors only)

| System | What it holds | Owner |
|---|---|---|
| LiveCosts | Job costing: labour, materials, subcontract postings, commitments | Rachel Doyle |
| Blip | Attendance, clock-ins, hours, leave | Rachel Doyle |
| Excel | Estimating workbooks, manual management reports, tender log | Fiona Hennessy |
| Outlook | Correspondence, tender results, job updates | Sean Moroney |
| WhatsApp | Site crews to management messages, photos | Marie-Claire |

Pulse sits above these. Nothing sends real messages.

## People (fictional apart from Sean and Marie-Claire)

| Name | Role | Initials | Email |
|---|---|---|---|
| Sean Moroney | Director and Owner | SM | sean@moroney.ie |
| Marie-Claire | Maintenance Works Coordinator | MC | marie-claire@moroney.ie |
| Rachel Doyle | Financial Controller | RD | rachel.doyle@moroney.ie |
| Orla Kavanagh | Contracts Manager, Commercial (Sean's delegate when Away) | OK | orla.kavanagh@moroney.ie |
| Declan Brennan | Contracts Manager, Residential and Small Works (overloaded) | DB | declan.brennan@moroney.ie |
| Ciarán Phelan | Contracts Manager, Industrial and ATEX | CP | ciaran.phelan@moroney.ie |
| Paddy Dowling | Contracts Manager, Public Lighting and Infrastructure | PD | paddy.dowling@moroney.ie |
| Fiona Hennessy | Senior Estimator | FH | fiona.hennessy@moroney.ie |
| Eamon Kehoe | Estimator | EK | eamon.kehoe@moroney.ie |
| Shane Tobin | Purchasing Manager | ST | shane.tobin@moroney.ie |
| Gráinne Lacey | Quality and Compliance Manager | GL | grainne.lacey@moroney.ie |
| Noel Comerford | Site Supervisor | NC | |
| Tadhg Ryan | Site Supervisor | TR | |
| Kevin Butler | Site Supervisor | KB | |
| Jamie Fitzgerald | Electrician (field persona, SW-1042) | JF | |

Other electricians and apprentices live in `src/ops/seed.ts`.

## Customers, contractors, suppliers (fictional)

- Customers: Kilkenny Packaging Works, Barrow Valley Developments (Carlow Business Park), Nore Valley Foods, Slaney Pharma (Wexford), Suir Quay Logistics (Waterford), Kilkenny County Council (public lighting framework), Ossory Schools Trust, Castlecomer Credit Union.
- Main contractors (tenders): Ossory Construction, Barrowline Contracts, Dunmore Build Group, Liffey Ridge Contractors, Castlecomer Civil.
- Competitor named in a tender outcome: Ferris Electrical Services (fictional).
- Suppliers: Nore Electrical Wholesale, Leinster Cable and Supply, Southeast Switchgear, Lumen Lighting Distribution.

## Story threads (numbers are fixed)

1. **The fifth machine visit.** SW-1042, Kilkenny Packaging Works, conveyor motor failure on Line 2. Four previous visits, still faulty. Replacement contactor (Schneider LC1D50A, 50 A, 230 V coil) needed, no purchase order exists. Electrician Jamie Fitzgerald. Coordinator Marie-Claire. Purchasing Shane Tobin, supplier Nore Electrical Wholesale, about €486.
2. **The loss-making contract.** ME-2481, Carlow Business Park Electrical Fit-out, Barrow Valley Developments, CM Orla Kavanagh. Contract €485,000. Budget €405,000. Forecast final cost €451,000. Forecast gross profit €34,000. Forecast margin 7.01%. Forecast overrun €46,000 (labour +€31,000, materials +€18,000, subcontract -€3,000).
3. **The forgotten tender.** TN-0611, Carlow Industrial Estate Unit 4 fit-out, main contractor Barrowline Contracts, estimator Eamon Kehoe, our price €612,400, submitted 14/10/2026. Two conflicting notes (Excel log says "Lost, price"; an Outlook note says "Still with QS"). Outlook email of 02/12/2026 from Barrowline confirms Ferris Electrical Services won at €588,900.
4. **The overloaded contracts manager.** Declan Brennan holds 14 active residential and small-works jobs (others 6 to 9), 5 overdue reviews, and a Saturday 19/12/2026 assignment at Nore Valley Foods (ME-2506 shutdown works) with no supervisor.
5. **Monday to Thursday.** Monday 07:00 costing report flags ME-2481. Sean raises action ACT-301 (recovery plan, owner Orla Kavanagh) for the Thursday contracts meeting. Thursday meeting mode records the decision.

## Home starting state (computed from the store, not hard-coded)

38 active jobs, 7 blocked, 3 outstanding material orders, 4 jobs forecast over budget, 2 contracts managers needing workload review, 5 tenders awaiting an outcome.

## AI capabilities

Operations Assistant, Commercial Analyst, Maintenance Coordinator, Roster Assistant (plus Pulse's Helios, Briefing and Ops Watchdog). Deterministic, state-aware answers, links to records, confirmation before any change.
