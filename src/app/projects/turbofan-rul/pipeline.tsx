// The turbofan rul pipeline (scripts/turbofan-explainer.mjs), played on scroll.
import { ScrollScene, type SceneData } from "@/components/scroll-scene";
import data from "./pipeline-data.json";

export function TurbofanPipeline({ id }: { id?: string }) {
  return (
    <ScrollScene
      scene={data as unknown as SceneData}
      id={id}
      scrollLength={22}
      label="scroll-driven walkthrough: the c-mapss data and how rul labels are built and capped at 125; picking sensors by correlation with rul; validating with groupkfold and the mae, rmse and r² metrics; random forest averaging and its grid search; xgboost's additive trees, second-order objective and leaf weights; rolling mean, std and trend features; 30-cycle windows for the lstm; the lstm cell's gates; the network head and its real training curve with early stopping; the blend weight curve with its minimum at 0.144; and the final rmse of every model."
    />
  );
}
