/* Seed data for Work › Calendar. Re-skin per client like data.js.
   Days are relative, so the demo always opens on a full week:
   - series: repeat on ISO weekdays (1 = Monday ... 7 = Sunday)
   - events: day = days from this week's Monday (negative = earlier weeks)
   - tasks: due = days from today
   All people, sites and figures are fictional demo data apart from Sean Moroney and Marie-Claire. */

/* Keys are referenced from other files (canvas board, canvas seed, data.js), so the
   template's keys stay and only the people behind them change:
   aoife = Rachel Doyle, tom = Orla Kavanagh, niamh = Marie-Claire, seamus = Declan Brennan. */
export const CAL_PEOPLE = {
  me:      {name:"Sean Moroney", initials:"SM", tint:"var(--accent)"},
  aoife:   {name:"Rachel Doyle", initials:"RD", tint:"#9fd6f0"},
  tom:     {name:"Orla Kavanagh", initials:"OK", tint:"#e6c78a"},
  niamh:   {name:"Marie-Claire", initials:"MC", tint:"#c8b4f0"},
  seamus:  {name:"Declan Brennan", initials:"DB", tint:"#e2a08c"},
  ciaran:  {name:"Ciarán Phelan", initials:"CP", tint:"#a8e0c0"},
  paddy:   {name:"Paddy Dowling", initials:"PD", tint:"#f0c48a"},
  fiona:   {name:"Fiona Hennessy", initials:"FH", tint:"#7fd8a4"},
  eamon:   {name:"Eamon Kehoe", initials:"EK", tint:"#9fb4ff"},
  shane:   {name:"Shane Tobin", initials:"ST", tint:"#f0994b"},
  grainne: {name:"Gráinne Lacey", initials:"GL", tint:"#f07a9d"},
  noel:    {name:"Noel Comerford", initials:"NC", tint:"#6ad0f0"},
  tadhg:   {name:"Tadhg Ryan", initials:"TR", tint:"#dcded6"},
  kevin:   {name:"Kevin Butler", initials:"KB", tint:"#5fe0a8"},
  jamie:   {name:"Jamie Fitzgerald", initials:"JF", tint:"#e2705c"}
};

/* kind: meeting | call | routine (an agent runs it) | focus (time blocked for work) */
export const CAL_SERIES = [
  {id:"s-blip", title:"Blip hours sync", kind:"routine", days:[1,2,3,4,5], start:"06:00", end:"06:15",
   agent:"Roster Assistant", note:"Reads clock-ins and leave from Blip and lines them up against the roster."},
  {id:"s-costing-run", title:"Monday costing report", kind:"routine", days:[1], start:"06:30", end:"06:45",
   agent:"Commercial Analyst", note:"Forecasts final cost and margin for every live job from the week's LiveCosts postings."},
  {id:"s-brief", title:"Morning briefing", kind:"routine", days:[1,2,3,4,5], start:"06:45", end:"07:00",
   agent:"Briefing", note:"Reads the whole business overnight and posts the few things that need you to Home and WhatsApp."},
  {id:"s-costing", title:"Costing report review", kind:"meeting", days:[1], start:"07:00", end:"07:45",
   who:["me","aoife","tom","seamus","ciaran","paddy"], place:"Kilkenny HQ, boardroom"},
  {id:"s-smallworks", title:"Small works review", kind:"meeting", days:[3], start:"08:30", end:"09:15",
   who:["me","niamh","seamus"], place:"Kilkenny HQ"},
  {id:"s-contracts-pack", title:"Contracts meeting pack", kind:"routine", days:[3], start:"16:00", end:"16:15",
   agent:"Operations Assistant", note:"Over-budget, blocked and quiet jobs, plus open actions, for Thursday's meeting."},
  {id:"s-contracts", title:"Contracts managers meeting", kind:"meeting", days:[4], start:"09:00", end:"10:30",
   who:["me","tom","seamus","ciaran","paddy","aoife"], place:"Kilkenny HQ, boardroom"},
  {id:"s-estimating", title:"Estimating meeting", kind:"meeting", days:[4], start:"11:30", end:"12:30",
   who:["me","fiona","eamon","tom"], place:"Kilkenny HQ"},
  {id:"s-roster", title:"Weekend roster check", kind:"routine", days:[4,5], start:"07:00", end:"07:15",
   agent:"Roster Assistant", note:"Checks every weekend shift has a supervisor and names who is free."},
  {id:"s-po", title:"Purchase order check", kind:"routine", days:[1,2,3,4,5], start:"07:15", end:"07:30",
   agent:"Purchasing Watch", note:"Makes sure every job that needs materials has a purchase order behind it."}
];

export const CAL_EVENTS = [
  {day:-4, title:"Suir Quay Logistics handover", kind:"meeting", start:"11:00", end:"12:00", who:["me","tom"], place:"Suir Quay Logistics, Belview"},
  {day:-3, title:"Safe Electric audit prep", kind:"focus", start:"14:00", end:"16:00", who:["me","grainne"]},
  {day:-2, title:"Kilkenny Packaging Works, visit four", kind:"meeting", start:"08:00", end:"10:00", who:["jamie","niamh"], place:"Kilkenny Packaging Works, Line 2"},
  {day:1, title:"Carlow Business Park progress meeting", kind:"meeting", start:"10:00", end:"11:30", who:["me","tom","noel"], place:"Carlow Business Park, ME-2481"},
  {day:1, title:"Council lighting framework review", kind:"meeting", start:"14:00", end:"15:00", who:["me","paddy"], place:"County Hall, Kilkenny"},
  {day:2, title:"Slaney Pharma ATEX walkdown", kind:"meeting", start:"10:00", end:"12:00", who:["ciaran","grainne"], place:"Slaney Pharma, Enniscorthy"},
  {day:2, title:"Workload check-in with Declan", kind:"call", start:"16:00", end:"16:30", who:["me","seamus"], meet:true},
  {day:3, title:"Call Barrowline about TN-0611", kind:"call", start:"15:00", end:"15:20", who:["me","eamon"]},
  {day:3, title:"Nore Valley Foods RAMS sign-off", kind:"meeting", start:"16:00", end:"16:30", who:["me","seamus","grainne"], place:"Kilkenny HQ"},
  {day:4, title:"Kilkenny Packaging Works return visit", kind:"meeting", start:"08:00", end:"10:30", who:["jamie","niamh"], place:"Kilkenny Packaging Works, Line 2"},
  {day:4, title:"Month-end WIP with Rachel", kind:"call", start:"15:00", end:"16:00", who:["me","aoife"], meet:true},
  {day:5, title:"Nore Valley Foods shutdown, ME-2506", kind:"meeting", start:"07:00", end:"17:00", who:["seamus"], place:"Nore Valley Foods, Bennettsbridge"},
  {day:7, title:"ACT-301 follow-up, ME-2481", kind:"call", start:"10:00", end:"10:30", who:["me","tom"], meet:true},
  {day:8, title:"Ossory Schools Trust scoping", kind:"meeting", start:"11:00", end:"12:00", who:["me","fiona"], place:"Callan"},
  {day:9, title:"Southeast Switchgear account review", kind:"meeting", start:"14:00", end:"15:00", who:["me","shane"]},
  {day:11, title:"Q1 tender pipeline review", kind:"call", start:"11:00", end:"11:45", who:["me","fiona","eamon"], meet:true}
];

/* All-day checklists on the given weekdays. The first one is already ticked on past days. */
export const CAL_CHECKLISTS = [
  {title:"Site safety sign-offs", days:[1,3,5]},
  {title:"RAMS checked for tomorrow's sites", days:[1,2,3,4,5]},
  {title:"Test certificates filed", days:[2,4]}
];

/* Up next. leverage: 1 to 5, how much finishing it moves the business. mins: how long it takes. */
export const CAL_TASKS = [
  {title:"Approve contactor PO for SW-1042", due:0, leverage:5, priority:"High", mins:15},
  {title:"Name a supervisor for Saturday's shutdown", due:0, leverage:5, priority:"High", mins:20},
  {title:"Read Orla's ACT-301 draft for ME-2481", due:0, leverage:5, priority:"High", mins:30},
  {title:"Confirm TN-0611 outcome with Eamon", due:-1, leverage:4, priority:"Medium", mins:10},
  {title:"Agree Variation 7 with Barrow Valley Developments", due:1, leverage:4, priority:"High", mins:45},
  {title:"Move two of Declan's jobs to Paddy", due:2, leverage:4, priority:"Medium", mins:30},
  {title:"Review week 51 overtime", due:1, leverage:3, priority:"Medium", mins:30},
  {title:"Sign off Slaney Pharma ATEX snags", due:2, leverage:3, priority:"Medium", mins:20},
  {title:"Reply to Kilkenny Packaging Works on Line 2", due:0, leverage:3, priority:"Medium", mins:15},
  {title:"Review the Q1 lighting call-offs", due:4, leverage:3, priority:"Medium", mins:45},
  {title:"Renew Safe Electric registration", due:9, leverage:2, priority:"Low", mins:30},
  {title:"Update the apprentice onboarding page", due:12, leverage:2, priority:"Low", mins:45}
];
