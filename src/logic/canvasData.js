/* Seed data for Work › Canvas (pages, sheets, trackers, pipelines and files).
   Re-skin per client like data.js: names, folders, people and contents.
   All jobs, figures and records are fictional demonstration data. */

/* People who own or edit things. "me" is whoever is signed in. */
export const CANVAS_PEOPLE = {
  me:       {name:"Sean Moroney", short:"Me", initials:"SM", tint:"var(--accent)"},
  orla:     {name:"Orla Kavanagh", short:"Orla Kavanagh", initials:"OK", tint:"#9fd6f0"},
  rachel:   {name:"Rachel Doyle", short:"Rachel Doyle", initials:"RD", tint:"#e6c78a"},
  declan:   {name:"Declan Brennan", short:"Declan Brennan", initials:"DB", tint:"#c8b4f0"},
  fiona:    {name:"Fiona Hennessy", short:"Fiona Hennessy", initials:"FH", tint:"#e2a08c"},
  mc:       {name:"Marie-Claire", short:"Marie-Claire", initials:"MC", tint:"#9fd6f0"},
  ciaran:   {name:"Ciarán Phelan", short:"Ciarán Phelan", initials:"CP", tint:"#e6c78a"},
  paddy:    {name:"Paddy Dowling", short:"Paddy Dowling", initials:"PD", tint:"#c8b4f0"},
  eamon:    {name:"Eamon Kehoe", short:"Eamon Kehoe", initials:"EK", tint:"#e2a08c"},
  shane:    {name:"Shane Tobin", short:"Shane Tobin", initials:"ST", tint:"#9fd6f0"},
  grainne:  {name:"Gráinne Lacey", short:"Gráinne Lacey", initials:"GL", tint:"#e6c78a"},
  noel:     {name:"Noel Comerford", short:"Noel Comerford", initials:"NC", tint:"#c8b4f0"},
  tadhg:    {name:"Tadhg Ryan", short:"Tadhg Ryan", initials:"TR", tint:"#e2a08c"},
  kevin:    {name:"Kevin Butler", short:"Kevin Butler", initials:"KB", tint:"#9fd6f0"},
  jamie:    {name:"Jamie Fitzgerald", short:"Jamie Fitzgerald", initials:"JF", tint:"#e6c78a"},
  uploaded: {name:"Uploaded", short:"Uploaded", initials:"", tint:""},
  signed:   {name:"Signatures", short:"Signatures", initials:"", tint:""}
};

export const CANVAS_FOLDERS = [
  {id:"clients", name:"Customers", parent:null},
  {id:"kpw", name:"Kilkenny Packaging Works", parent:"clients"},
  {id:"bvd", name:"Barrow Valley Developments", parent:"clients"},
  {id:"nvf", name:"Nore Valley Foods", parent:"clients"},
  {id:"kcc", name:"Kilkenny County Council", parent:"clients"},
  {id:"os", name:"Company OS", parent:null},
  {id:"contracts", name:"Contracts meetings", parent:"os"},
  {id:"estimating", name:"Estimating and tenders", parent:"os"},
  {id:"finance", name:"Finance and costing", parent:"os"},
  {id:"hr", name:"People and training", parent:"os"},
  {id:"jobs", name:"Live jobs", parent:null},
  {id:"me2481", name:"ME-2481 Carlow Business Park", parent:"jobs"},
  {id:"me2506", name:"ME-2506 Nore Valley Foods shutdown", parent:"jobs"},
  {id:"small", name:"Small works", parent:"jobs"},
  {id:"compliance", name:"Compliance", parent:null},
  {id:"proposals", name:"Quotes and proposals", parent:null},
  {id:"signed", name:"Signed documents", parent:null},
  {id:"templates", name:"Templates", parent:null}
];

/* kind: page | sheet | tracker | pipeline | pdf | image | file
   access: me (only me) | people (n people) | company | public (link) | records
   ago: minutes since the last activity. live: who has it open right now. */
export const CANVAS_DOCS = [
  {id:"d-contracts-thu", title:"Thursday contracts meeting notes", kind:"page", folder:"contracts", owner:"me", access:"people", people:6, ago:25, shared:true, starred:true, live:["orla"]},
  {id:"d-2481-plan", title:"ME-2481 recovery plan", kind:"page", folder:"me2481", owner:"orla", access:"people", people:4, ago:48, shared:true, live:["orla","rachel"]},
  {id:"d-livecosts", title:"LiveCosts week 51 costing sheet", kind:"sheet", folder:"finance", owner:"rachel", access:"people", people:6, ago:60 * 3, shared:true, starred:true},
  {id:"d-smallworks", title:"Small works outstanding tracker", kind:"tracker", folder:"small", owner:"mc", access:"company", ago:70, shared:true, live:["mc"]},
  {id:"d-weekend", title:"Weekend supervision cover", kind:"tracker", folder:"contracts", owner:"declan", access:"people", people:5, ago:60 * 5, shared:true},
  {id:"d-tenders", title:"Tender register (Excel import)", kind:"sheet", folder:"estimating", owner:"fiona", access:"company", ago:60 * 20, shared:true, starred:true},
  {id:"d-snags", title:"Snag list ME-2481", kind:"tracker", folder:"me2481", owner:"orla", access:"people", people:3, ago:60 * 26, shared:true},
  {id:"d-tender-pipe", title:"Tender pipeline", kind:"pipeline", folder:"estimating", owner:"me", access:"company", ago:60 * 30, starred:true},
  {id:"d-quote", title:"Small works quote calculator", kind:"sheet", folder:"small", owner:"mc", access:"company", ago:60 * 48, shared:true, live:["mc"]},
  {id:"d-2506-plan", title:"ME-2506 shutdown plan, Saturday 19/12/2026", kind:"page", folder:"me2506", owner:"declan", access:"people", people:4, ago:60 * 9, shared:true},
  {id:"d-safe-electric", title:"Completion certs and Safe Electric", kind:"page", folder:"compliance", owner:"grainne", access:"company", ago:60 * 24 * 4, shared:true},
  {id:"d-prop-bvd2", title:"Barrow Valley phase 2 electrical proposal", kind:"page", folder:"proposals", owner:"fiona", access:"people", people:2, ago:60 * 24 * 2, shared:true},
  {id:"d-overtime", title:"Overtime by site, December", kind:"sheet", folder:"finance", owner:"rachel", access:"people", people:3, ago:60 * 24 * 3, shared:true},
  {id:"d-onboarding", title:"Apprentice onboarding", kind:"page", folder:"hr", owner:"grainne", access:"company", ago:60 * 24 * 12, shared:true},
  {id:"f-bvd-contract", title:"ME-2481 Barrow Valley contract.pdf", kind:"pdf", folder:"bvd", owner:"uploaded", access:"records", ago:60 * 24 * 18, size:"1.1 MB", pages:12,
   body:["Contract between Barrow Valley Developments and Moroney Electrical for the electrical fit-out of the Carlow Business Park scheme, job ME-2481. Contract sum €485,000 plus VAT.",
     "Variations are valued at the schedule of rates in appendix C and need a signed instruction from the employer's representative before the work is carried out.",
     "Practical completion is set for 26/03/2027. Retention is 5%, halved at practical completion and released after the twelve-month defects period."]},
  {id:"f-kpw-sla", title:"Kilkenny Packaging Works maintenance agreement.pdf", kind:"pdf", folder:"kpw", owner:"uploaded", access:"records", ago:60 * 24 * 26, size:"480 KB", pages:5,
   body:["Planned and reactive maintenance for the Kilkenny Packaging Works plant at the Hebron Industrial Estate. Reactive call-outs are attended within four hours, 07:00 to 19:00, Monday to Saturday.",
     "Parts up to €750 per visit can be ordered without the customer's sign-off and are invoiced at cost plus 12%.",
     "Marie-Claire coordinates visits. Line 2 and Line 3 conveyors are covered under schedule B."]},
  {id:"f-kcc-framework", title:"KCC public lighting framework 2025 to 2028.pdf", kind:"pdf", folder:"kcc", owner:"uploaded", access:"records", ago:60 * 24 * 33, size:"2.2 MB", pages:18,
   body:["Framework agreement with Kilkenny County Council for the maintenance and upgrade of public lighting across the county. Lot 2, awarded 01/03/2025 for three years with a one-year extension.",
     "Faults reported by the council are attended within five working days, or within 24 hours where the council marks them urgent.",
     "Call-offs are priced from the schedule of rates. Paddy Dowling is the named contracts manager."]},
  {id:"f-nvf-rams", title:"Nore Valley Foods shutdown RAMS, rev B.pdf", kind:"pdf", folder:"nvf", owner:"uploaded", access:"records", ago:60 * 24, size:"760 KB", pages:8,
   body:["Risk assessment and method statement for the main switchroom shutdown at Nore Valley Foods on Saturday 19/12/2026, job ME-2506. Isolation from 06:00, power restored by 18:00.",
     "Permit to work issued by the Nore Valley Foods engineering manager. Lock-out and tag-out on every isolation point, logged on the permit sheet.",
     "A Moroney site supervisor is on site for the full shutdown. Everyone on site signs the RAMS acknowledgement before work starts."]},
  {id:"f-safe-electric", title:"Safe Electric registration 2026.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 60, size:"340 KB", pages:2,
   body:["Moroney Electrical Contractors (Kilkenny) Ltd is a registered electrical contractor with Safe Electric for 2026. Registration renews in March 2027.",
     "Gráinne Lacey holds the completion certificate books and signs off certs before they are issued to customers."]},
  {id:"f-insurance", title:"Insurance schedule 2026 to 2027.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 74, size:"610 KB", pages:4,
   body:["Employer's liability €13 million, public liability €6.5 million and contract works cover to €2 million per contract.",
     "Cover runs from 01/02/2026 to 31/01/2027. The renewal meeting with the broker is booked for January."]},
  {id:"f-signed-subcon", title:"ME-2481 containment subcontract order (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 11, size:"188 KB", pages:3,
   body:["Subcontract order SO-2481-03 for cable containment at Carlow Business Park, €34,250 plus VAT. Signed by Orla Kavanagh for Moroney Electrical and Niall Fennelly for Castle Containment Services."]},
  {id:"f-signed-credit", title:"Nore Electrical Wholesale credit account form (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 15, size:"142 KB", pages:2,
   body:["Credit account with Nore Electrical Wholesale for €60,000 on thirty-day terms. Signed by Rachel Doyle for Moroney Electrical and Brendan Purcell for Nore Electrical Wholesale."]},
  {id:"f-signed-switchgear", title:"Southeast Switchgear supply terms 2027 (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 20, size:"256 KB", pages:3,
   body:["Supply terms for distribution boards, MCCBs and panel builds for 2027. Signed by Shane Tobin for Moroney Electrical and Mark Kinsella for Southeast Switchgear."]},
  {id:"f-signed-kcc", title:"KCC call-off 14, Callan Road lighting (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 28, size:"120 KB", pages:2,
   body:["Call-off 14 under the public lighting framework: 46 LED lanterns on the Callan Road, €38,640 plus VAT. Signed by Paddy Dowling and Siobhán Grace for Kilkenny County Council."]},
  {id:"d-tpl-quote", title:"Small works quote template", kind:"page", folder:"templates", owner:"mc", access:"company", ago:60 * 24 * 34, shared:true},
  {id:"d-tpl-rams", title:"RAMS template", kind:"page", folder:"templates", owner:"grainne", access:"company", ago:60 * 24 * 41, shared:true},
  {id:"d-tpl-costing", title:"Job costing sheet", kind:"sheet", folder:"templates", owner:"rachel", access:"company", ago:60 * 24 * 48, shared:true},
  {id:"b-tenders-25", title:"Tender register 2025", kind:"sheet", folder:"estimating", owner:"fiona", access:"company", ago:60 * 24 * 9, binned:true, shared:true},
  {id:"b-xmas", title:"Christmas shutdown rota, draft", kind:"page", folder:"", owner:"declan", access:"company", ago:60 * 24 * 3, binned:true, shared:true}
];

/* Page contents. Each block: [type, text, checked]. Types: h1 h2 h3 p bullet number todo quote callout divider */
export const CANVAS_PAGES = {
  "d-contracts-thu": [
    ["callout","Thursday 17/12/2026, 08:30, boardroom at Cillin Hill. Sean, Orla, Declan, Ciarán, Paddy, Rachel and Fiona."],
    ["h2","Agenda"],
    ["number","ME-2481 Carlow Business Park: Orla's recovery plan (ACT-301)"],
    ["number","Contracts manager workload: Declan is carrying 14 active jobs"],
    ["number","Weekend cover: Nore Valley Foods shutdown on Saturday 19/12/2026"],
    ["number","Tenders: five awaiting an outcome, and TN-0611 to close"],
    ["h2","ME-2481"],
    ["p","Monday's 07:00 LiveCosts report flagged it. Forecast final cost is €451,000 against a €405,000 budget, so €46,000 over. On a €485,000 contract that leaves €34,000 gross profit and a 7.01% margin."],
    ["bullet","Labour +€31,000, materials +€18,000, subcontract -€3,000"],
    ["bullet","Orla brings the recovery plan. Rachel has the cost heads from LiveCosts."],
    ["h2","Workload"],
    ["p","Declan holds 14 active residential and small-works jobs. The others run 6 to 9. Five of his job reviews are overdue."],
    ["h2","Actions"],
    ["todo","ACT-301: ME-2481 recovery plan to this meeting. Orla Kavanagh", true],
    ["todo","Name a supervisor for ME-2506 on Saturday 19/12/2026. Declan Brennan", false],
    ["todo","Move two of Declan's small works jobs to another contracts manager. Sean Moroney", false],
    ["todo","Close TN-0611 in the tender log as lost to Ferris Electrical Services at €588,900. Fiona Hennessy", false],
    ["quote","Get the variation priced and in front of Barrow Valley before Christmas. Sean, Monday 14/12/2026"]
  ],
  "d-2481-plan": [
    ["callout","ACT-301. Raised by Sean on Monday 14/12/2026 after the 07:00 costing report. Owner Orla Kavanagh, for Thursday's contracts meeting."],
    ["h2","Where the job stands"],
    ["p","Contract €485,000 with Barrow Valley Developments. Budget €405,000. Forecast final cost €451,000, which leaves forecast gross profit of €34,000 and a margin of 7.01%, down from 16.5% at tender."],
    ["h2","Where the €46,000 went"],
    ["bullet","Labour, +€31,000. The second-fix crew carried two extra weeks while the ceiling grid ran late."],
    ["bullet","Materials, +€18,000. Tray and SWA prices moved after tender, and containment was re-ordered after the client's layout change in Units 3 and 4."],
    ["bullet","Subcontract, -€3,000. The containment subcontract came in under its allowance."],
    ["h2","The plan"],
    ["todo","Price the Units 3 and 4 layout change as variation VI-07 and send it to Barrow Valley for sign-off", true],
    ["todo","Shane to re-quote the remaining tray and trunking with Nore Electrical Wholesale and Leinster Cable and Supply", true],
    ["todo","Cap site overtime at 10 hours a week per operative from Monday 21/12/2026", false],
    ["todo","Weekly forecast from LiveCosts to Sean every Monday until handover", false],
    ["h2","Target"],
    ["p","Recover €19,000 through VI-07 and €8,000 on materials. That brings the forecast margin back to about 12.1%."],
    ["divider"],
    ["p","Noel Comerford is site supervisor. Snags are tracked in Snag list ME-2481."]
  ],
  "d-2506-plan": [
    ["callout","Saturday 19/12/2026, 06:00 to 18:00. Main switchroom shutdown at Nore Valley Foods. Contracts manager Declan Brennan."],
    ["h2","Scope"],
    ["bullet","Replace the main incomer ACB and two outgoing MCCBs"],
    ["bullet","Thermographic survey of the main LV board once power is back"],
    ["bullet","Test and re-label every outgoing way"],
    ["h2","Crew"],
    ["p","Four electricians and one apprentice. Site supervisor to be named; Tadhg Ryan and Kevin Butler have both been asked."],
    ["h2","Before Saturday"],
    ["todo","RAMS rev B issued to Nore Valley Foods", true],
    ["todo","Switchgear delivered from Southeast Switchgear, Friday 18/12/2026", false],
    ["todo","RAMS acknowledgement signed by everyone on the crew", false],
    ["todo","Generator hire confirmed for the cold stores", true]
  ],
  "d-safe-electric": [
    ["p","How a completion certificate goes out, in order. Gráinne signs off every cert before it leaves the building."],
    ["h2","The steps"],
    ["number","The electrician completes the test results on site and uploads them to the job."],
    ["number","The site supervisor checks the schedule of test results against the drawings."],
    ["number","Gráinne reviews and countersigns the completion certificate."],
    ["number","The cert is issued to the customer and logged with Safe Electric."],
    ["h2","Waiting on sign-off"],
    ["p","ME-2494 Castlecomer Credit Union rewire is with Sean for countersignature in Signatures."],
    ["divider"],
    ["p","Last reviewed by Gráinne Lacey, December 2026."]
  ],
  "d-prop-bvd2": [
    ["h2","Scope"],
    ["p","Electrical fit-out of Units 5 to 8 at Carlow Business Park, phase 2: lighting, small power, containment, fire alarm and emergency lighting."],
    ["bullet","Design, supply, install, test and commission"],
    ["bullet","LED lighting with DALI controls in each unit"],
    ["bullet","Completion certificates for each unit at handover"],
    ["h2","Price"],
    ["p","€528,000 plus VAT, valued monthly against the schedule of rates."],
    ["h2","Programme"],
    ["p","Sixteen weeks on site from April 2027, following on from phase 1."]
  ],
  "d-onboarding": [
    ["p","What a new apprentice needs in their first week, in the order they need it."],
    ["h2","Day one"],
    ["todo","Safe Pass and Manual Handling certs copied into Compliance", false],
    ["todo","PPE, tool kit and voltage indicator issued", false],
    ["todo","Blip set up on their phone for clock-ins", false],
    ["h2","By Friday"],
    ["todo","Shadow a qualified electrician on two small works jobs", false],
    ["todo","Site induction for their first contract job", false]
  ],
  "d-tpl-quote": [
    ["h2","Scope"],
    ["p","What we will do, circuit by circuit or area by area."],
    ["h2","Price"],
    ["p","Labour, materials, the VAT rate and payment terms."],
    ["h2","Access"],
    ["p","When we can work, isolations needed and what we need from the customer."],
    ["h2","Terms"],
    ["p","Valid for 30 days. Completion certificate issued once the work is tested."]
  ],
  "d-tpl-rams": [
    ["p","Fill this in for every job with an isolation, work at height or a live environment."],
    ["h2","The job"],
    ["bullet","Site, job number and date"],
    ["bullet","Contracts manager and site supervisor"],
    ["h2","Hazards and controls"],
    ["bullet","Isolation points, lock-out and permit to work"],
    ["bullet","Work at height and access equipment"],
    ["h2","Method"],
    ["p","Step by step, in the order the work happens."],
    ["h2","Acknowledgement"],
    ["p","Everyone on site signs before work starts."]
  ],
  "b-xmas": [
    ["p","Office closes at 13:00 on 23/12/2026 and reopens on 04/01/2027. Emergency call-out cover runs throughout."]
  ],
  "t-meeting": [
    ["p","Date, time and who was there."],
    ["h2","Decisions"],
    ["bullet",""],
    ["h2","Actions"],
    ["todo","", false]
  ]
};

/* Sheets. rows: first row first; strings starting with = are formulas.
   fmt: per-column number format (eur | pct). bold: 1-based rows drawn bold. */
export const CANVAS_SHEETS = {
  "d-livecosts": [
    {name:"Week 51", widths:{A:90, B:240, C:130}, fmt:{D:"eur", E:"eur", F:"eur", G:"eur", H:"eur"}, bold:[1, 11],
     rows:[
       ["Job","Project","CM","Contract","Budget","Cost to date","Forecast final","Over budget","Margin %"],
       ["ME-2481","Carlow Business Park fit-out","Orla Kavanagh","485000","405000","318600","451000","=G2-E2","=ROUND((1-G2/D2)*100,2)"],
       ["ME-2470","Slaney Pharma ATEX upgrade, Wexford","Ciarán Phelan","338000","281000","206400","289200","=G3-E3","=ROUND((1-G3/D3)*100,2)"],
       ["ME-2463","Suir Quay Logistics lighting, Waterford","Ciarán Phelan","212000","178000","151200","184500","=G4-E4","=ROUND((1-G4/D4)*100,2)"],
       ["ME-2488","Ossory Schools Trust extension","Declan Brennan","126000","104500","71300","107900","=G5-E5","=ROUND((1-G5/D5)*100,2)"],
       ["ME-2452","KCC public lighting, Callan Road","Paddy Dowling","264000","219000","188700","214600","=G6-E6","=ROUND((1-G6/D6)*100,2)"],
       ["ME-2499","Kilkenny Packaging Works, Line 3 power","Ciarán Phelan","146000","119000","62400","117800","=G7-E7","=ROUND((1-G7/D7)*100,2)"],
       ["ME-2494","Castlecomer Credit Union rewire","Declan Brennan","82000","66800","39500","66200","=G8-E8","=ROUND((1-G8/D8)*100,2)"],
       ["ME-2506","Nore Valley Foods shutdown works","Declan Brennan","68000","54500","21800","54100","=G9-E9","=ROUND((1-G9/D9)*100,2)"],
       [],
       ["Total","","","=SUM(D2:D9)","=SUM(E2:E9)","=SUM(F2:F9)","=SUM(G2:G9)","=G11-E11","=ROUND((1-G11/D11)*100,2)"]
     ]},
    {name:"ME-2481 by cost head", widths:{A:200}, fmt:{B:"eur", C:"eur", D:"eur"}, bold:[1, 7],
     rows:[
       ["Cost head","Budget","Forecast","Variance"],
       ["Labour","210000","241000","=C2-B2"],
       ["Materials","145000","163000","=C3-B3"],
       ["Subcontract","38000","35000","=C4-B4"],
       ["Prelims and plant","12000","12000","=C5-B5"],
       [],
       ["Total","=SUM(B2:B5)","=SUM(C2:C5)","=C7-B7"]
     ]}
  ],
  "d-tenders": [
    {name:"Tender log", widths:{A:80, B:260, C:170, D:130, F:100, G:140, H:300}, fmt:{E:"eur"}, bold:[1],
     rows:[
       ["Ref","Project","Main contractor","Estimator","Our price","Submitted","Status","Note"],
       ["TN-0598","St Canice's school extension, Kilkenny","Ossory Construction","Eamon Kehoe","186500","02/09/2026","Won","Started on site 09/11/2026"],
       ["TN-0603","Suir Quay Logistics warehouse, Waterford","Dunmore Build Group","Fiona Hennessy","742000","23/09/2026","Awaiting outcome","Clarifications answered 20/11/2026"],
       ["TN-0607","Slaney Pharma QC laboratory, Wexford","Liffey Ridge Contractors","Fiona Hennessy","1184000","07/10/2026","Awaiting outcome","Interview held 03/12/2026"],
       ["TN-0611","Carlow Industrial Estate Unit 4 fit-out","Barrowline Contracts","Eamon Kehoe","612400","14/10/2026","Lost, price","Outlook note says still with QS. Barrowline email 02/12/2026: Ferris Electrical Services won at €588,900"],
       ["TN-0614","Castlecomer Credit Union refurbishment","Castlecomer Civil","Eamon Kehoe","94800","28/10/2026","Awaiting outcome",""],
       ["TN-0618","Kilkenny Packaging Works, Line 4 power","Ossory Construction","Fiona Hennessy","268300","11/11/2026","Awaiting outcome","Client asked for a phased price"],
       ["TN-0620","Ossory Schools Trust, Thomastown campus","Ossory Construction","Eamon Kehoe","158900","25/11/2026","Awaiting outcome",""],
       ["TN-0622","Carlow Business Park phase 2","Barrowline Contracts","Fiona Hennessy","528000","","Pricing","Due 08/01/2027"]
     ]},
    {name:"Summary", widths:{A:200}, fmt:{B:"eur"}, bold:[1],
     rows:[
       ["Status","Value"],
       ["Awaiting outcome","=E3+E4+E6+E7+E8"],
       ["Won this year","186500"],
       ["Pricing","528000"]
     ]}
  ],
  "d-quote": [
    {name:"Quote", widths:{A:240, E:170}, fmt:{C:"eur", D:"eur"}, bold:[1, 10],
     rows:[
       ["Item","Qty","Unit","Total","Notes"],
       ["Contactor LC1D50A, 230 V coil","1","486","=B2*C2","Nore Electrical Wholesale"],
       ["Overload relay","1","94","=B3*C3",""],
       ["Cable, glands and sundries","1","62","=B4*C4",""],
       ["Labour, hours","4","58","=B5*C5","One electrician"],
       [],
       ["Subtotal","","","=SUM(D2:D5)",""],
       ["Parts margin 12%","","","=(D2+D3+D4)*0.12","Per maintenance agreement"],
       ["VAT 13.5%","","","=(D7+D8)*0.135",""],
       ["Total","","","=D7+D8+D9",""]
     ]},
    {name:"Rates", widths:{A:220}, fmt:{B:"eur"}, bold:[1],
     rows:[
       ["Rate","Per hour"],
       ["Electrician, normal time","58"],
       ["Electrician, Saturday","87"],
       ["Apprentice","32"],
       ["Call-out, first hour","95"]
     ]}
  ],
  "d-overtime": [
    {name:"December", widths:{A:240}, fmt:{D:"eur"}, bold:[1, 8],
     rows:[
       ["Site","Hours","Rate","Cost"],
       ["ME-2481 Carlow Business Park","186","42","=B2*C2"],
       ["ME-2470 Slaney Pharma","74","42","=B3*C3"],
       ["ME-2452 KCC Callan Road","58","42","=B4*C4"],
       ["ME-2506 Nore Valley Foods","60","42","=B5*C5"],
       ["Small works","41","42","=B6*C6"],
       [],
       ["All sites","=SUM(B2:B6)","","=SUM(D2:D6)"]
     ]}
  ],
  "d-tpl-costing": [
    {name:"Costing", widths:{A:210}, fmt:{B:"eur", D:"eur"}, bold:[1, 7],
     rows:[
       ["Line","Unit cost","Qty","Total"],
       ["Materials","0","1","=B2*C2"],
       ["Labour, hours","58","0","=B3*C3"],
       ["Subcontract","0","1","=B4*C4"],
       ["Plant and access","0","1","=B5*C5"],
       [],
       ["Job total","","","=SUM(D2:D5)"]
     ]}
  ],
  "b-tenders-25": [
    {name:"2025", widths:{A:90, B:240}, fmt:{C:"eur"}, bold:[1],
     rows:[["Ref","Project","Our price"],["TN-0541","Kilkenny Packaging Works, warehouse lighting","96400"],["TN-0552","Ossory Schools Trust, Callan","142800"]]}
  ]
};

/* Trackers and pipelines. who: a key of CANVAS_PEOPLE. value: euro, pipelines only. */
export const CANVAS_BOARDS = {
  "d-smallworks": {view:"table",
    columns:[{id:"todo", name:"To book"},{id:"doing", name:"Booked"},{id:"parts", name:"Waiting on parts"},{id:"done", name:"Done"}],
    cards:[
      {id:"s1", title:"SW-1042 Kilkenny Packaging Works, Line 2 conveyor motor, fifth visit", col:"parts", who:"jamie", due:"Fri 18/12", tag:"High"},
      {id:"s2", title:"SW-1047 Castlecomer Credit Union, emergency lighting annual test", col:"doing", who:"mc", due:"Mon 21/12", tag:"Medium"},
      {id:"s3", title:"SW-1049 Ossory Schools Trust, fire alarm panel service", col:"doing", who:"mc", due:"Tue 22/12", tag:"Medium"},
      {id:"s4", title:"SW-1051 Nore Valley Foods, cold room lighting", col:"todo", who:"declan", due:"07/01/2027", tag:"Low"},
      {id:"s5", title:"SW-1053 Slaney Pharma, two EV chargers in the visitor car park", col:"todo", who:"mc", due:"11/01/2027", tag:"Low"},
      {id:"s6", title:"SW-1038 Suir Quay Logistics, dock leveller isolator", col:"done", who:"kevin", due:"Done", tag:"Medium"},
      {id:"s7", title:"SW-1044 Kilkenny County Council, Parliament Street lantern", col:"done", who:"paddy", due:"Done", tag:"Low"}
    ]},
  "d-weekend": {view:"board",
    columns:[{id:"todo", name:"Needs cover"},{id:"doing", name:"Asked"},{id:"done", name:"Covered"}],
    cards:[
      {id:"w1", title:"ME-2506 Nore Valley Foods shutdown, Sat 19/12, 06:00 to 18:00", col:"todo", who:"declan", due:"Sat 19/12", tag:"High"},
      {id:"w2", title:"ME-2470 Slaney Pharma ATEX inspection, Sat 19/12", col:"doing", who:"tadhg", due:"Sat 19/12", tag:"Medium"},
      {id:"w3", title:"ME-2481 Carlow Business Park second fix, Sat 19/12", col:"done", who:"noel", due:"Sat 19/12", tag:"Medium"},
      {id:"w4", title:"ME-2452 KCC Callan Road switch-over, Sun 20/12, 22:00", col:"done", who:"kevin", due:"Sun 20/12", tag:"Medium"},
      {id:"w5", title:"Emergency call-out cover, 26/12 to 27/12", col:"done", who:"tadhg", due:"26/12", tag:"Low"}
    ]},
  "d-snags": {view:"table",
    columns:[{id:"todo", name:"Open"},{id:"doing", name:"In progress"},{id:"done", name:"Closed"}],
    cards:[
      {id:"n1", title:"Level 1 corridor: two emergency luminaires to move onto the test circuit", col:"doing", who:"noel", due:"Fri 18/12", tag:"High"},
      {id:"n2", title:"Unit 3 DB: circuit chart to fix inside the door", col:"todo", who:"noel", due:"Mon 21/12", tag:"Medium"},
      {id:"n3", title:"Fire alarm: cause and effect witness test with Barrow Valley", col:"todo", who:"grainne", due:"06/01/2027", tag:"High"},
      {id:"n4", title:"Riser L2: fire stopping around the containment", col:"doing", who:"orla", due:"Tue 22/12", tag:"High"},
      {id:"n5", title:"Car park: re-aim column 6 lantern", col:"todo", who:"noel", due:"07/01/2027", tag:"Low"},
      {id:"n6", title:"Unit 1: replace four scratched socket faceplates", col:"done", who:"noel", due:"Done", tag:"Low"}
    ]},
  "d-tender-pipe": {view:"board",
    columns:[{id:"new", name:"Pricing"},{id:"quoted", name:"Submitted"},{id:"talks", name:"Clarifications"},{id:"won", name:"Won"}],
    cards:[
      {id:"p1", title:"TN-0622 Carlow Business Park phase 2", col:"new", who:"fiona", due:"Due 08/01/2027", value:528000},
      {id:"p2", title:"TN-0614 Castlecomer Credit Union", col:"quoted", who:"eamon", due:"Sent 28/10/2026", value:94800},
      {id:"p3", title:"TN-0618 Kilkenny Packaging Works, Line 4", col:"quoted", who:"fiona", due:"Sent 11/11/2026", value:268300},
      {id:"p4", title:"TN-0620 Ossory Schools Trust, Thomastown", col:"quoted", who:"eamon", due:"Sent 25/11/2026", value:158900},
      {id:"p5", title:"TN-0603 Suir Quay Logistics, Waterford", col:"talks", who:"fiona", due:"Answered 20/11/2026", value:742000},
      {id:"p6", title:"TN-0607 Slaney Pharma QC laboratory", col:"talks", who:"fiona", due:"Interview 03/12/2026", value:1184000},
      {id:"p7", title:"TN-0598 St Canice's school extension", col:"won", who:"eamon", due:"On site", value:186500}
    ]}
};

/* The template gallery. from: a seeded doc whose contents the template copies. */
export const CANVAS_TEMPLATES = [
  {id:"t-page", kind:"page", title:"Blank page", sub:"Write anything. Type / for blocks", blank:true},
  {id:"t-sheet", kind:"sheet", title:"Blank sheet", sub:"Formulas, totals, tabs", blank:true},
  {id:"t-tracker", kind:"tracker", title:"Blank tracker", sub:"Table and board views", blank:true},
  {id:"t-pipeline", kind:"pipeline", title:"Blank pipeline", sub:"Stages you drag cards through", blank:true},
  {id:"t-meeting", kind:"page", title:"Meeting notes", sub:"Who was there, decisions, actions", from:"t-meeting"},
  {id:"t-quote", kind:"page", title:"Small works quote", sub:"Scope, price, access, terms", from:"d-tpl-quote"},
  {id:"t-rams", kind:"page", title:"RAMS", sub:"Hazards, controls, method, sign-off", from:"d-tpl-rams"},
  {id:"t-costing", kind:"sheet", title:"Job costing", sub:"Materials, labour and a job total", from:"d-tpl-costing"},
  {id:"t-snags", kind:"tracker", title:"Snag list", sub:"Owners, due dates, status", from:"d-snags"},
  {id:"t-tenders", kind:"pipeline", title:"Tender pipeline", sub:"Pricing to won, with values", from:"d-tender-pipe"},
  {id:"t-onboard", kind:"page", title:"Apprentice onboarding", sub:"The first week, step by step", from:"d-onboarding"}
];
