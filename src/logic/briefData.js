/* Seed data for Home › Brief, the owner's morning brief. Re-skin per client like data.js.
   The shape is fixed (CLAUDE.md, "Brief"): change the words, never the sections.
   Moroney Electrical: all people other than Sean and Marie-Claire, and all figures, are fictional.

   Text tokens keep the demo reading as this morning, whatever day it is opened:
     {today}   this weekday, e.g. "Tuesday"
     {in:N}    the weekday N days from today, e.g. {in:2} on a Tuesday is "Thursday"
     {owner}   the owner's first name (the Home greeting name)
   Sources are keys of BRIEF_SOURCES. Every line names one. */

/* Every tool the brief read this morning and when it last synced. A source may carry `failed`,
   the reason it did not come through; the demo has none, so the rail reads "Every tool came through". */
export const BRIEF_SOURCES = {
  livecosts: {name:"LiveCosts", abbr:"LC", tint:"#6ad0f0", synced:"06:30"},
  blip:      {name:"Blip", abbr:"BL", tint:"#c8b4f0", synced:"06:42"},
  excel:     {name:"Excel", abbr:"XL", tint:"#7fd8a4", synced:"06:38"},
  outlook:   {name:"Outlook", abbr:"OL", tint:"#8fa6ff", synced:"06:44"},
  whatsapp:  {name:"WhatsApp", abbr:"WA", tint:"#5fe0a8", synced:"06:43"},
  pulse:     {name:"Pulse", abbr:"PL", tint:"var(--accent)", synced:"06:45"}
};

export const BRIEF = {
  compiledAt: "06:45",
  readMins: 5,
  /* calm | watch | act: the chip beside the date */
  status: "watch",
  headline: "ME-2481 has slipped to a 7.01% margin, SW-1042 is still waiting on a contactor nobody ordered, and Saturday's Nore Valley shutdown has no supervisor.",

  /* Needs you: at most three, the decisions only the owner can make.
     kind: decision | deadline | overdue | risk.
     Actions: done = mark handled with that label, ask = put the question to Helios on Home,
     open = an Approvals id whose work viewer opens.
     sync ties an item to the rest of Pulse: inbox = an ITEMS key, approval = an Approvals id.
     joined: one fact per tool about the same record. Make one item do this: it is the line that sells. */
  needs: [
    {id:"margin", kind:"risk", title:"ME-2481 is down to a 7.01% margin",
     why:"Carlow Business Park is forecast at €451,000 against a €405,000 budget on a €485,000 contract. Labour is €31,000 of the overrun. Orla's recovery plan, ACT-301, is due at {today}'s contracts meeting.",
     sources:["livecosts","pulse"],
     primary:{label:"Prep me", ask:"Why is ME-2481 losing margin?"}, secondary:{label:"Not today", done:"Moved to {in:1}"},
     sync:{inbox:"task"}},
    {id:"contactor", kind:"overdue", title:"SW-1042: order the contactor, about €486",
     joined:[["livecosts","Four visits booked to SW-1042 so far, no part ordered"], ["whatsapp","Jamie: Line 2 tripped again at 16:10, contacts are worn"],
             ["outlook","Kilkenny Packaging Works asked for a fix date last night"], ["pulse","No purchase order for a Schneider LC1D50A"]],
     primary:{label:"Approve PO", done:"PO raised"}, secondary:{label:"View order", open:"a1"},
     sync:{inbox:"po", approval:"a1"}},
    {id:"saturday", kind:"deadline", title:"Saturday's Nore Valley shutdown has no supervisor",
     why:"ME-2506 starts at 07:00 on Saturday 19/12. Declan is carrying 14 active jobs and 5 overdue reviews. Blip shows Noel Comerford free all day.",
     sources:["blip","pulse"],
     primary:{label:"Assign Noel", done:"Noel Comerford assigned"}, secondary:{label:"Ask", ask:"Is Declan overloaded?"},
     sync:{inbox:"visit"}}
  ],

  /* Everything else that happened, one area each, always in this order:
     inbox | messages | money | customers | operations. Reword titles and summaries; keep the ids.
     summary: the gist in one or two sentences. numbers: optional, what moved off its normal
     (tone up = good, down = bad; spark = recent shape, oldest first, 0 to 1).
     items: what happened, explained. Each has who (a person, company or system), at (when),
     tag [label, tone], title, text (what happened), note (why it matters, or what Pulse did),
     source, and at most one action. person = a key in calendarData.js CAL_PEOPLE for the avatar,
     otherwise initials + tint, otherwise the source's own badge.
     tone: ok | warn | bad | accent | neutral */
  areas: [
    {id:"inbox", title:"Inbox", tab:"Inbox", sources:["outlook"],
     summary:"48 emails since yesterday evening. Five are worth your time and two need a reply today. Pulse filed the rest against their jobs.",
     footer:"43 others filed: 19 supplier updates, 14 internal threads and 10 newsletters.",
     items:[
       {id:"e-kkpw", who:"Brendan Kinsella", org:"Kilkenny Packaging Works", initials:"BK", tint:"#e2a08c", at:"19:12", tag:["Needs reply","warn"],
        title:"Line 2 again: when will it be fixed?",
        text:"Line 2 stopped twice yesterday. He wants a date for a proper fix, not another reset, and asks who is paying for the repeat visits.",
        note:"This is SW-1042 at the top. Once the PO is approved, Marie-Claire can give him a date.",
        action:{label:"Draft reply", done:"Reply drafted"}, source:"outlook"},
       {id:"e-barrowvalley", who:"Siobhán Dalton", org:"Barrow Valley Developments", initials:"SD", tint:"#9fd6f0", at:"18:31", tag:["Needs reply","warn"],
        title:"Variation 7: can we meet on site?",
        text:"Has read the Variation 7 price for the extra Block B board and wants to walk it with Orla before agreeing.",
        note:"Agreeing Variation 7 claws back part of the ME-2481 overrun. Orla is on site {in:1}.",
        action:{label:"Offer {in:1}", done:"Site walk offered"}, source:"outlook"},
       {id:"e-barrowline", who:"Ger Rafter", org:"Barrowline Contracts", initials:"GR", tint:"#e6c78a", at:"02/12", tag:["Decide","warn"],
        title:"TN-0611 award notice",
        text:"Confirms Ferris Electrical Services won Carlow Industrial Estate Unit 4 at €588,900. Our price was €612,400.",
        note:"The tender log and an Outlook note still disagree. Pulse matched this email to TN-0611 overnight.",
        action:{label:"Show me", ask:"What happened with tender TN-0611?"}, source:"outlook"},
       {id:"e-nore", who:"Mick Tynan", org:"Nore Electrical Wholesale", initials:"MT", tint:"#c8b4f0", at:"17:48", tag:["FYI","neutral"],
        title:"LC1D50A in stock at Kilkenny",
        text:"Confirms the Schneider LC1D50A contactor is on the shelf and goes out next day if ordered before 16:00.",
        note:"That is the part SW-1042 is waiting on.",
        action:{label:"View order", open:"a1"}, source:"outlook"},
       {id:"e-ossory", who:"Ossory Construction", org:"Estimating", initials:"OC", tint:"#a8e0c0", at:"16:20", tag:["FYI","neutral"],
        title:"Invitation to tender: Callan school extension",
        text:"Returns on 22/01/2027. Fiona has it in the estimating diary for {today}'s meeting.", source:"outlook"}
     ]},

    {id:"messages", title:"Site messages", tab:"Messages", sources:["whatsapp"],
     summary:"Four WhatsApps from site since yesterday evening. Jamie reported Line 2 tripping again, and Orla sent her ACT-301 draft.",
     items:[
       {id:"w-jamie", who:"Jamie Fitzgerald", org:"Small works", person:"jamie", at:"16:14", tag:["Repeat fault","bad"],
        title:"Line 2 tripped again at 16:10",
        text:"“Contacts on the main contactor are badly pitted. Cleaning them won't hold. Needs a new LC1D50A.”",
        note:"Fifth visit on SW-1042. The purchase order is drafted and at the top of this brief.", source:"whatsapp"},
       {id:"w-orla", who:"Orla Kavanagh", org:"Contracts", person:"tom", at:"21:05", tag:["Draft in","accent"],
        title:"ACT-301 draft for ME-2481",
        text:"Resequences second fix on Block B to take a crew-week out, and leans on Variation 7 for the extra board.",
        note:"It is attached to ACT-301 for {today}'s contracts meeting.",
        action:{label:"Open ACT-301", ask:"Why is ME-2481 losing margin?"}, source:"whatsapp"},
       {id:"w-declan", who:"Declan Brennan", org:"Small works", person:"seamus", at:"20:40", tag:["FYI","neutral"],
        title:"Two new small works jobs in Freshford",
        text:"Took two more domestic rewires this week. Says he will get to the overdue reviews by Friday.",
        note:"That puts him on 14 active jobs. Everyone else is on 6 to 9.", source:"whatsapp"},
       {id:"w-noel", who:"Noel Comerford", org:"Field crews", person:"noel", at:"06:31", tag:["FYI","neutral"],
        title:"Block B second fix photos",
        text:"Sixteen photos of the north core distribution board, filed against ME-2481.", source:"whatsapp"}
     ]},

    {id:"money", title:"Money", tab:"Money", sources:["livecosts"],
     summary:"214 labour lines and 63 material postings came in overnight. Four jobs are forecast over budget, and ME-2481 is most of it.",
     numbers:[
       {label:"Forecast margin", value:"14.6%", delta:"−0.9pt", tone:"down", note:"across all live contracts", source:"livecosts",
        spark:[.7,.72,.7,.68,.68,.66,.64,.62,.6]},
       {label:"Forecast overrun", value:"€58.9k", delta:"+€46k", tone:"down", note:"nearly all ME-2481", source:"livecosts",
        spark:[.2,.24,.22,.3,.34,.4,.5,.7,.9]}
     ],
     items:[
       {id:"m-2481", who:"ME-2481", org:"Carlow Business Park", at:"Mon 07:00", tag:["Over budget","bad"],
        title:"€46,000 over on a €485,000 contract",
        text:"Labour +€31,000, materials +€18,000, subcontract −€3,000. Forecast gross profit €34,000.",
        note:"The first need above. ACT-301 is with Orla.", source:"livecosts"},
       {id:"m-2490", who:"ME-2490", org:"Slaney Pharma ATEX", at:"02:14", tag:["On budget","ok"],
        title:"Forecast margin holding at 18.2%",
        text:"Week 51 labour came in under plan. No action.", source:"livecosts"},
       {id:"m-lighting", who:"Council lighting framework", at:"02:14", tag:["On budget","ok"],
        title:"Thomastown call-off costed",
        text:"Twelve column replacements, posted and inside the framework rates.", source:"livecosts"},
       {id:"m-import", who:"LiveCosts", at:"02:14", tag:["Imported","ok"],
        title:"Nightly import complete",
        text:"214 labour lines and 63 material postings, €41,280 in materials, every line matched to a live job.",
        note:"Ops Watchdog checked the import at 02:16. Nothing left unmatched.", source:"livecosts"}
     ]},

    {id:"customers", title:"Customers and tenders", tab:"Customers", sources:["excel","outlook"],
     summary:"Five tenders are still awaiting an outcome, one of them already lost on price. Hit rate is 22% this year.",
     numbers:[
       {label:"Tender pipeline", value:"€3.94m", delta:"+12%", tone:"up", note:"awaiting an outcome", source:"excel",
        spark:[.4,.44,.5,.5,.6,.6,.7,.8,.9]},
       {label:"Hit rate", value:"22%", delta:"−4pt", tone:"down", note:"of tenders submitted", source:"excel",
        spark:[.7,.66,.7,.6,.62,.55,.58,.5,.48]}
     ],
     items:[
       {id:"t-0611", who:"TN-0611", org:"Barrowline Contracts", at:"02/12", tag:["Not verified","warn"],
        title:"Carlow Industrial Estate Unit 4: the email says we lost",
        text:"Barrowline's QS emailed on 02/12: Ferris Electrical Services at €588,900, against our €612,400. The register still holds two notes that disagree, so the outcome is not verified yet.",
        action:{label:"Show me", ask:"What happened with tender TN-0611?"}, source:"outlook"},
       {id:"t-0624", who:"TN-0624", org:"Ossory Construction", at:"Yesterday", tag:["Submitted","accent"],
        title:"Ossory Schools Trust extension, €286,500",
        text:"Fiona submitted it yesterday afternoon. Outcome expected in January.", source:"excel"},
       {id:"t-nvf", who:"Nore Valley Foods", at:"{in:2}", tag:["Shutdown","warn"],
        title:"ME-2506 shutdown on Saturday",
        text:"Liam Purcell confirmed the plant is down from 07:00 to 17:00. The RAMS is waiting on a supervisor's name.",
        sync:{inbox:"visit"}, source:"outlook"}
     ]},

    {id:"operations", title:"Jobs and operations", tab:"Jobs", sources:["pulse","blip"],
     summary:"38 jobs are active and 7 are blocked. Six have had no site update in a week, four of them Declan's.",
     numbers:[
       {label:"Blocked jobs", value:"7", delta:"+2", tone:"down", note:"3 waiting on materials", source:"pulse",
        spark:[.3,.36,.3,.44,.4,.5,.56,.7,.85]},
       {label:"Clocked in", value:"112", delta:"of 126", tone:"up", note:"from Blip at 06:42", source:"blip",
        spark:[.5,.6,.5,.66,.6,.7,.66,.76,.84]}
     ],
     items:[
       {id:"o-blocked", who:"Blocked jobs", at:"06:45", tag:["7 jobs","warn"],
        title:"Three on materials, two on access, two on drawings",
        text:"SW-1042 is waiting on the contactor, ME-2481 on Variation 7 and ME-2490 on an ATEX permit window.",
        action:{label:"Show me", ask:"Which jobs are blocked?"}, source:"pulse"},
       {id:"o-declan", who:"Declan Brennan", at:"06:45", tag:["Overloaded","warn"],
        title:"14 active jobs and 5 overdue reviews",
        text:"The other contracts managers hold 6 to 9 each. Paddy has room for two of the Kilkenny small works jobs.",
        note:"On the agenda for {today}'s contracts meeting.", source:"pulse"},
       {id:"o-slaney", who:"Slaney Pharma", at:"Yesterday", tag:["Passed","ok"],
        title:"ATEX visual inspection passed",
        text:"Gráinne signed it off with two minor snags, both booked for January.", source:"pulse"},
       {id:"o-hours", who:"Blip", at:"06:42", tag:["Synced","ok"],
        title:"1,486 hours this week, no gaps",
        text:"Every hour is matched to a job. Overtime is 312 hours, mostly on ME-2481.", source:"blip"}
     ]}
  ],

  /* who = a person key in calendarData.js (CAL_PEOPLE). state: in | free | out | stretched */
  team: {
    summary: "112 of 126 clocked in on Blip. 9 on leave this week.",
    people: [
      {who:"seamus", state:"stretched", note:"14 active jobs, 5 reviews overdue."},
      {who:"noel", state:"free", note:"Free all day Saturday."},
      {who:"tom", state:"in", note:"At Carlow Business Park. ACT-301 draft is in."},
      {who:"niamh", state:"in", note:"Waiting on the contactor to book Jamie."},
      {who:"aoife", state:"in", note:"Month-end WIP with you {in:1}."}
    ]
  },

  /* Agents overnight: id = an agent in AGENT_DEFS (data.js), mins = work it saved */
  agents: [
    {id:"credit", did:"Forecast all 38 live jobs and flagged ME-2481 at a 7.01% margin.", mins:45},
    {id:"ops", did:"Checked the LiveCosts import at 02:16. 214 labour lines, all matched.", mins:20},
    {id:"stock", did:"Found SW-1042 had no purchase order and drafted one for about €486.", mins:25},
    {id:"roster", did:"Spotted Saturday's shutdown had no supervisor and found Noel free.", mins:20},
    {id:"counter", did:"Matched Barrowline's award email to TN-0611.", mins:15},
    {id:"visits", did:"Linked all five SW-1042 visits into one history.", mins:15}
  ],

  clear: ["Blip hours", "LiveCosts postings", "test certificates", "insurance cover", "every connection"],

  /* The voice note. Written for the ear: numbers the way people say them.
     target = a needs id, an area id, or headline | coming | agents | clear.
     {coming} is spoken from the calendar. Lines for needs already handled are skipped. */
  voice: {
    lang: ["en-IE", "en-GB", "en-AU", "en-US"],
    rate: 1,
    script: [
      {target:"headline", text:"Morning {owner}. Here's {today}. Three things need you: the margin on Carlow Business Park, a contactor nobody ordered, and Saturday's shutdown."},
      {target:"margin", text:"First, M E twenty-four eighty-one. It's forecast forty-six thousand over budget, so the margin is down to about seven percent. Labour is most of it. Orla's recovery plan is in for the contracts meeting."},
      {target:"contactor", text:"Second, Kilkenny Packaging Works. Line two tripped again, that's the fifth visit. Nobody ordered the contactor Jamie says it needs. It's about four hundred and eighty-six euro from Nore Electrical, next day, once you approve it."},
      {target:"saturday", text:"Third, Saturday. The Nore Valley Foods shutdown starts at seven and there's no supervisor on it. Declan has fourteen jobs on. Noel Comerford is free all day."},
      {target:"inbox", text:"Your inbox. Forty-eight emails, five worth your time. Kilkenny Packaging want a date for a proper fix. Barrow Valley want to walk Variation Seven with Orla. And Barrowline's email confirms we lost T N six-eleven to Ferris, by twenty-three and a half thousand."},
      {target:"messages", text:"From site. Jamie says the contacts are pitted and cleaning won't hold. Orla sent her draft for twenty-four eighty-one. And Declan took on two more jobs in Freshford."},
      {target:"money", text:"On money. The overnight import is in, every line matched. Four jobs are over budget, and twenty-four eighty-one is nearly all of it. Slaney Pharma is holding at eighteen percent."},
      {target:"customers", text:"On tenders. Five are still out. Fiona submitted the Callan school extension yesterday. Hit rate is twenty-two percent this year, down four points."},
      {target:"operations", text:"On jobs. Thirty-eight active, seven blocked. Six jobs have gone a week with no update, four of them Declan's. A hundred and twelve people clocked in this morning."},
      {target:"coming", text:"{coming}"},
      {target:"agents", text:"Overnight, the agents put in over two hours. Every job costed, the purchase order drafted, Saturday's gap found, and the tender email matched."},
      {target:"clear", text:"Everything else checked out: Blip hours, cost postings, test certificates, insurance and every connection. That's you, {owner}."}
    ]
  }
};
