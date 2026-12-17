/* Jobs & Contracts: the central record of every job. Table, pipeline and contracts-manager views
   over one filtered list; every job opens its full record in a wide drawer. */

import { useMemo, useState } from "react";
import { Btn, Seg, SearchField } from "../../../components/ui";
import { ops, useOps } from "../../../ops/store";
import { useFocus } from "../../../ops/nav";
import { activeJobs, blocked, cmLoads, fin, healthOf, isActive, isStale, nameOf, staleJobs } from "../../../ops/calc";
import { STAGES, type Stage } from "../../../ops/types";
import { I, Ico, OpsPage, Select, cls } from "./kit";
import { JobDetail, type JobAct } from "./jobs/JobDetail";
import { AssignDrawer, BlockEditDrawer, CreateJobDrawer, DEPTS, REGIONS, StageDrawer, UpdateDrawer } from "./jobs/forms";
import { CmLanes, JobsTable, Pipeline, requestMany } from "./jobs/views";
import "../../../styles/ops-jobs.css";

type View = "table" | "pipeline" | "cm";
type Health = "all" | "ok" | "slip" | "over" | "loss";
const HEALTH_LABEL: Record<Health, string> = { all: "Any", ok: "On budget", slip: "Margin slipping", over: "Over budget or loss-making", loss: "Loss-making" };

export default function Jobs() {
  const s = useOps();
  const [view, setView] = useState<View>("table");
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [stage, setStage] = useState("active");
  const [region, setRegion] = useState("");
  const [cm, setCm] = useState("");
  const [health, setHealth] = useState<Health>("all");
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [staleOnly, setStaleOnly] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [openId, setOpenId] = useState<string | null>(null);
  const [stageDlg, setStageDlg] = useState<{ id: string; st?: Stage } | null>(null);
  const [updateId, setUpdateId] = useState<string | null>(null);
  const [assignIds, setAssignIds] = useState<string[] | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const act: JobAct = {
    stage: (id, st) => setStageDlg({ id, st }),
    update: (id) => setUpdateId(id),
    assign: (ids) => setAssignIds(ids),
    editBlock: (id) => setBlockId(id),
  };

  const clearFilters = () => {
    setQ("");
    setDept("");
    setStage("active");
    setRegion("");
    setCm("");
    setHealth("all");
    setBlockedOnly(false);
    setStaleOnly(false);
  };

  useFocus("Jobs", (f) => {
    if (f.tab === "table" || f.tab === "pipeline" || f.tab === "cm") setView(f.tab);
    if (f.filter) {
      clearFilters();
      if (f.filter === "blocked") setBlockedOnly(true);
      else if (f.filter === "stale") setStaleOnly(true);
      else if (f.filter === "over") setHealth("over");
      else if (f.filter === "loss") setHealth("loss");
      else if (f.filter.startsWith("dept:")) setDept(f.filter.slice(5));
      else if (f.filter.startsWith("cm:")) setCm(f.filter.slice(3));
    }
    if (f.id && s.jobs.some((j) => j.id === f.id)) setOpenId(f.id);
  });

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return s.jobs.filter((j) => {
      if (stage === "active" ? !isActive(j) && view !== "pipeline" : stage !== "all" && j.stage !== stage) return false;
      if (dept && j.dept !== dept) return false;
      if (region && j.region !== region) return false;
      if (cm && j.cm !== cm) return false;
      if (blockedOnly && j.stage !== "Blocked") return false;
      if (staleOnly && !isStale(s, j)) return false;
      if (health !== "all") {
        const h = healthOf(s, j).label;
        if (health === "ok" && h !== "On budget") return false;
        if (health === "slip" && h !== "Margin slipping") return false;
        if (health === "over" && fin(s, j).variance >= 0) return false;
        if (health === "loss" && h !== "Loss-making") return false;
      }
      if (needle && !`${j.id} ${j.title} ${j.client} ${j.site} ${nameOf(s, j.cm)}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [s, q, dept, stage, region, cm, health, blockedOnly, staleOnly, view]);

  const active = activeJobs(s);
  const nBlocked = blocked(s).length;
  const nStale = staleJobs(s).length;
  const nOver = active.filter((j) => fin(s, j).variance < 0).length;
  const nSignoff = active.filter((j) => j.stage === "Ready for Sign-off").length;
  const nTesting = active.filter((j) => j.stage === "Testing & Snagging").length;
  const cms = s.people.filter((p) => p.kind === "cm");
  const reviewCms = cmLoads(s).filter((c) => c.review).length;
  const pickedRows = [...selected].filter((id) => rows.some((r) => r.id === id));

  const chips: { label: string; clear: () => void }[] = [];
  if (q.trim()) chips.push({ label: `Search: ${q.trim()}`, clear: () => setQ("") });
  if (dept) chips.push({ label: `Department: ${dept}`, clear: () => setDept("") });
  if (stage !== "active") chips.push({ label: stage === "all" ? "Including completed" : `Stage: ${stage}`, clear: () => setStage("active") });
  if (region) chips.push({ label: `Region: ${region}`, clear: () => setRegion("") });
  if (cm) chips.push({ label: `Manager: ${nameOf(s, cm)}`, clear: () => setCm("") });
  if (health !== "all") chips.push({ label: `Commercial: ${HEALTH_LABEL[health]}`, clear: () => setHealth("all") });
  if (blockedOnly) chips.push({ label: "Blocked only", clear: () => setBlockedOnly(false) });
  if (staleOnly) chips.push({ label: `No update in ${s.staleDays}+ days`, clear: () => setStaleOnly(false) });

  return (
    <OpsPage
      className="jc-page"
      title="Jobs & Contracts"
      sub={`${active.length} active jobs across ${cms.length} contracts managers. ${nBlocked} blocked, ${nStale} with no update in more than ${s.staleDays} days${reviewCms ? `, ${reviewCms} manager${reviewCms === 1 ? "" : "s"} due a workload review` : ""}.`}
      actions={
        <Btn variant="primary" icon={<Ico d={I.plus} size={14} />} onClick={() => setCreating(true)}>
          New job
        </Btn>
      }
      controls={
        <Seg
          label="Jobs view"
          value={view}
          onPick={(v) => setView(v as View)}
          items={[
            { id: "table", label: "Table", count: rows.length },
            { id: "pipeline", label: "Pipeline" },
            { id: "cm", label: "Contracts managers", count: reviewCms || "" },
          ]}
        />
      }
    >
      <div className="ops-kpis jc-strip" style={{ ["--n" as string]: 5 }}>
        <button type="button" onClick={clearFilters} aria-pressed={!chips.length}>
          <span className="jc-strip-l">Active jobs</span>
          <b className="ops-num">{active.length}</b>
          <small>{cms.length} managers, {new Set(active.map((j) => j.region)).size} regions</small>
        </button>
        <button type="button" className={cls(blockedOnly && "is-on")} onClick={() => { clearFilters(); setBlockedOnly(true); }} aria-pressed={blockedOnly}>
          <span className="jc-strip-l">Blocked</span>
          <b className={cls("ops-num", nBlocked > 0 && "is-bad")}>{nBlocked}</b>
          <small>{blocked(s).filter((j) => j.block && j.block.reviewDate < s.today).length} past their review date</small>
        </button>
        <button type="button" className={cls(staleOnly && "is-on")} onClick={() => { clearFilters(); setStaleOnly(true); }} aria-pressed={staleOnly}>
          <span className="jc-strip-l">Stale updates</span>
          <b className={cls("ops-num", nStale > 0 && "is-warn")}>{nStale}</b>
          <small>No update in {s.staleDays}+ days</small>
        </button>
        <button type="button" className={cls(health === "over" && "is-on")} onClick={() => { clearFilters(); setHealth("over"); }} aria-pressed={health === "over"}>
          <span className="jc-strip-l">Forecast over budget</span>
          <b className={cls("ops-num", nOver > 0 && "is-bad")}>{nOver}</b>
          <small>From LiveCosts forecasts</small>
        </button>
        <button type="button" className={cls(stage === "Ready for Sign-off" && "is-on")} onClick={() => { clearFilters(); setStage("Ready for Sign-off"); }} aria-pressed={stage === "Ready for Sign-off"}>
          <span className="jc-strip-l">Ready for sign-off</span>
          <b className="ops-num">{nSignoff}</b>
          <small>{nTesting} more in testing and snagging</small>
        </button>
      </div>

      <div className="jc-filters">
        <SearchField value={q} onChange={setQ} placeholder="Search job, client, site or manager" />
        <label className="jc-f">
          <span>Department</span>
          <Select value={dept} onChange={setDept} options={[{ value: "", label: "All" }, ...DEPTS]} />
        </label>
        <label className="jc-f">
          <span>Stage</span>
          <Select value={stage} onChange={setStage} options={[{ value: "active", label: "All active" }, { value: "all", label: "All, with completed" }, ...STAGES]} />
        </label>
        <label className="jc-f">
          <span>Region</span>
          <Select value={region} onChange={setRegion} options={[{ value: "", label: "All" }, ...REGIONS]} />
        </label>
        <label className="jc-f">
          <span>Manager</span>
          <Select value={cm} onChange={setCm} options={[{ value: "", label: "All" }, ...cms.map((p) => ({ value: p.id, label: p.name }))]} />
        </label>
        <label className="jc-f">
          <span>Commercial</span>
          <Select value={health} onChange={(v) => setHealth(v as Health)} options={(Object.keys(HEALTH_LABEL) as Health[]).map((k) => ({ value: k, label: HEALTH_LABEL[k] }))} />
        </label>
        <Btn size="sm" on={blockedOnly} onClick={() => setBlockedOnly((v) => !v)} aria-pressed={blockedOnly}>
          Blocked only
        </Btn>
        <Btn size="sm" on={staleOnly} onClick={() => setStaleOnly((v) => !v)} aria-pressed={staleOnly}>
          Stale only
        </Btn>
        <div className="jc-stalectl">
          <span>Stale after</span>
          <Seg size="sm" label="Stale after (days)" value={String(s.staleDays)} onPick={(v) => ops.setStaleDays(Number(v))} items={[7, 10, 14, 21].map((d) => ({ id: String(d), label: `${d} d` }))} />
        </div>
      </div>

      {(chips.length > 0 || (view === "table" && pickedRows.length > 0)) && (
        <div className="jc-chips">
          {chips.map((c) => (
            <button key={c.label} type="button" className="jc-chip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
              {c.label}
              <Ico d={I.x} size={11} sw={2.4} />
            </button>
          ))}
          {chips.length > 1 && (
            <Btn size="sm" variant="ghost" onClick={clearFilters}>
              Clear all
            </Btn>
          )}
          <span className="jc-chips-n">
            {rows.length} job{rows.length === 1 ? "" : "s"} shown
          </span>
          {view === "table" && pickedRows.length > 0 && (
            <div className="ui-bulk">
              <span>{pickedRows.length} selected</span>
              <Btn size="sm" onClick={() => setAssignIds(pickedRows)}>
                Assign manager
              </Btn>
              <Btn size="sm" onClick={() => requestMany(s, pickedRows)}>
                Request updates
              </Btn>
              <Btn size="sm" onClick={() => setSelected(new Set())}>
                Clear
              </Btn>
            </div>
          )}
        </div>
      )}

      {view === "table" && (
        <div className="ui-card is-flush jc-tablecard">
          <JobsTable rows={rows} selected={selected} setSelected={setSelected} onOpen={setOpenId} act={act} openId={openId} />
        </div>
      )}
      {view === "pipeline" && <Pipeline rows={rows} onOpen={setOpenId} act={act} />}
      {view === "cm" && <CmLanes rows={rows} onOpen={setOpenId} act={act} />}

      <JobDetail jobId={openId} onClose={() => setOpenId(null)} act={act} />
      <StageDrawer jobId={stageDlg?.id || null} initial={stageDlg?.st} onClose={() => setStageDlg(null)} />
      <UpdateDrawer jobId={updateId} onClose={() => setUpdateId(null)} />
      <BlockEditDrawer jobId={blockId} onClose={() => setBlockId(null)} />
      <AssignDrawer ids={assignIds} onClose={() => setAssignIds(null)} onDone={() => setSelected(new Set())} />
      <CreateJobDrawer open={creating} onClose={() => setCreating(false)} onCreated={(id) => setOpenId(id)} />
    </OpsPage>
  );
}
