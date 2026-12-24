// The semantic perception explainer built by scripts/semantic-explainer.mjs, played on scroll.
import { ScrollScene, type SceneData } from "@/components/scroll-scene";
import data from "./explainer-data.json";

export function PerceptionExplainer({ id }: { id?: string }) {
  return (
    <ScrollScene
      scene={data as unknown as SceneData}
      id={id}
      scrollLength={18}
      label="scroll-driven walkthrough of the pipeline: the six ros 2 nodes; cropping, ego removal, voxel downsampling and zone-wise pca ground fitting; height-window bird's-eye clustering and l-shape box fitting; yolo11 instance masks, edge erosion and the cyclist rule; projecting lidar points into the image and the cluster-by-detection vote matrix; kalman filter tracking with gated hungarian matching and class votes; the custom foxglove bridge; and the kitti results and per-stage timings."
    />
  );
}
