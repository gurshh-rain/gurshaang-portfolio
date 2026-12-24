// The fastener monitoring explainer built by scripts/fastener-explainer.mjs, played on scroll.
import { ScrollScene, type SceneData } from "@/components/scroll-scene";
import data from "./explainer-data.json";

export function FastenerExplainer({ id }: { id?: string }) {
  return (
    <ScrollScene
      scene={data as unknown as SceneData}
      id={id}
      scrollLength={12}
      label="scroll-driven overview: camera frames go to a yolov8 detector and a bytetrack tracker to give a running screwed count; the dataset labelled in label studio with a pre-label loop; the anchor-free detector, training choices and loss; precision, recall and map with why map50–95 is lower on tiny boxes; bytetrack's two-round matching keeping a screw's id through a glove occlusion; and the count rising to 14 of 14 at about 13 ms per frame."
    />
  );
}
