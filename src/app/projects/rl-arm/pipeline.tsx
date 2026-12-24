// The full rl arm pipeline (scripts/rl-arm-explainer.mjs), played on scroll.
import { ScrollScene, type SceneData } from "@/components/scroll-scene";
import data from "./pipeline-data.json";

export function ArmPipeline({ id }: { id?: string }) {
  return (
    <ScrollScene
      scene={data as unknown as SceneData}
      id={id}
      scrollLength={14}
      label="scroll-driven overview of the pipeline: solidworks model to urdf to mujoco; the rl loop and discounted return; the 13 observations and 2 rate-limited actions; the reward terms and the u⁴ chatter penalty; the ppo actor, critic, advantage and clipped objective; domain randomization and the servo model; picking the checkpoint by its worst side; and the exported actor running on an esp32 with a complementary filter, getting the robot upright."
    />
  );
}
