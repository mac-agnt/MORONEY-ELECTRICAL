import type { OpsPage as Page } from "../../../ops/nav";
import Management from "./Management";
import Jobs from "./Jobs";
import JobCosting from "./JobCosting";
import SmallWorks from "./SmallWorks";
import Purchasing from "./Purchasing";
import Tenders from "./Tenders";
import Roster from "./Roster";
import Quality from "./Quality";
import Reports from "./Reports";
import Sources from "./Sources";

/* One Moroney operations module per rail row (src/ops/nav.ts). Each page reads the shared ops store. */
const PAGES: Record<Page, () => JSX.Element> = {
  Mgmt: Management,
  Jobs,
  Costing: JobCosting,
  SmallWorks,
  Purchasing,
  Tenders,
  Roster,
  Quality,
  Reports,
  Sources,
};

export default function OpsRouter({ page }: { page: string }) {
  const P = PAGES[page as Page];
  return P ? <P key={page} /> : null;
}
