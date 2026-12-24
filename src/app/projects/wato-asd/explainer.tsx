// The navigation explainer built by scripts/wato-explainer.mjs, played on scroll.
import { ScrollScene, type SceneData } from "@/components/scroll-scene";
import data from "./explainer-data.json";

/** main: the pipeline → planners → totals → waiting story; inflation: the corner / c-space part (section 3) */
export type Segment = "main" | "inflation";

export function NavExplainer({
  id, segment = "main", scrollLength = 9, label,
}: {
  id?: string;
  segment?: Segment;
  scrollLength?: number;
  label: string;
}) {
  return <ScrollScene scene={data as unknown as SceneData} id={id} segment={segment} scrollLength={scrollLength} label={label} />;
}
