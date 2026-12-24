import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { Tex } from "@/components/tex";
import { ScrollReveal } from "@/components/scroll-reveal";
import { TurbofanPipeline } from "./pipeline";
import styles from "../blog.module.css";

export const metadata = {
  title: "turbofan engine rul forecasting — gurshaan gill",
  description:
    "forecasting the remaining useful life of nasa turbofan engines with random forest, xgboost, an lstm, and an ensemble of the two best.",
};

const repo =
  "https://github.com/gurshh-rain/Modelling-LSTM-Random-Forest-and-XGBoost-to-Forecast-RUL-Metrics-of-NASA-Turbofan-Jet-Engines";
const notebook = `${repo}/blob/main/NASA_CMAPSS_Model.ipynb`;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

const results = [
  { model: "random forest (grid search)", mae: "12.32", rmse: "17.33", r2: "0.813" },
  { model: "random forest (random search)", mae: "12.33", rmse: "17.43", r2: "0.810" },
  { model: "xgboost (raw features)", mae: "11.89", rmse: "16.89", r2: "0.822" },
  { model: "xgboost (+ rolling / trend)", mae: "11.86", rmse: "16.47", r2: "0.831" },
  { model: "lstm (30-cycle window)", mae: "9.54", rmse: "12.72", r2: "0.899" },
  { model: "ensemble (50 / 50)", mae: "9.85", rmse: "13.34", r2: "0.889" },
  { model: "ensemble (optimized weight)", mae: "9.40", rmse: "12.59", r2: "0.901", best: true },
];

export default function TurbofanRulPost() {
  return (
    <main id="top">
      <header className="site-header">
        <Link className="wordmark" href="/">gurshaan gill</Link>
        <nav aria-label="primary navigation">
          <Link href="/">home</Link>
          <Link href="/projects">work</Link>
          <Link href="/blogs">blogs</Link>
          <GithubLink />
          <SiteControls />
        </nav>
      </header>

      <ScrollReveal>
        <article className={styles.post}>
          <Link className={styles.back} href="/projects">← work</Link>
          <h1 className={styles.title}>turbofan engine rul forecasting: trees, an lstm, and a blend</h1>
          <p className={styles.meta}>
            <span>predictive maintenance</span>
            <span>python · scikit-learn · xgboost · pytorch</span>
            <a href={repo} {...ext}>github ↗</a>
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element -- static svg chart */}
          <img
            className={styles.video}
            src="/projects/turbofan-rul.svg"
            alt="sensor readings from 100 nasa c-mapss training engines aligned to their failure point: lpc outlet temperature and hpc static pressure stay flat, then climb steeply over the last 100 or so cycles"
          />

          <p>
            a jet engine&apos;s sensors start drifting long before it fails. i used that drift to
            predict each engine&apos;s remaining useful life (rul), the number of cycles it has left.
            it&apos;s all in one <a href={notebook} {...ext}><code>notebook</code></a>. i started with
            tree models, added hand-made history features, moved to an lstm, and ended by blending
            the two best models.
          </p>

          <TurbofanPipeline id="pipeline" />

          <h2>1. the data</h2>
          <p>
            i used fd001 from nasa&apos;s c-mapss set: 100 training engines that run until they fail,
            and 100 test engines whose logs stop early. each row is one cycle with 3 operating
            settings and 21 sensor readings. the label is the cycles left before the failure cycle{" "}
            <Tex>{"T_u"}</Tex>, capped at 125, since the sensors can&apos;t see wear that early on:
          </p>
          <Tex block>{String.raw`\text{RUL}_{u,t} = \min\big(T_u - t,\; 125\big)`}</Tex>

          <h2>2. picking features</h2>
          <p>
            i kept every column whose pearson correlation with rul had{" "}
            <Tex>{String.raw`|r| > 0.04`}</Tex>. that left 15 sensors, the strongest at about{" "}
            <Tex>{String.raw`|r| \approx 0.78`}</Tex>. the six sensors that never change have no
            defined correlation, so they dropped out automatically.
          </p>

          <h2>3. validation and metrics</h2>
          <p>
            back-to-back cycles of one engine look almost the same, so ordinary cross-validation
            leaks. every search grouped the folds by engine with <code>GroupKFold</code>, which keeps
            each engine entirely in training or entirely in validation. the final scores come from the
            100 test engines:
          </p>
          <Tex block>{String.raw`\text{MAE} = \frac{1}{n}\sum_i |y_i - \hat{y}_i|, \qquad \text{RMSE} = \sqrt{\frac{1}{n}\sum_i (y_i - \hat{y}_i)^2}, \qquad R^2 = 1 - \frac{\sum_i (y_i - \hat{y}_i)^2}{\sum_i (y_i - \bar{y})^2}`}</Tex>

          <h2>4. random forest</h2>
          <p>
            a random forest averages <Tex>{"B"}</Tex> trees, each trained on a bootstrap sample:{" "}
            <Tex>{String.raw`\hat{y}(x) = \frac{1}{B}\sum_b T_b(x)`}</Tex>. a 108-combination grid
            search and a 100-sample random search both ended near 17.3 rmse. since two different
            searches agreed, more tuning wasn&apos;t going to help; the features were holding it back.
          </p>

          <h2>5. xgboost and rolling features</h2>
          <p>
            xgboost adds trees one at a time, and each new tree corrects the sum of the ones before
            it: <Tex>{String.raw`\hat{y}^{(k)} = \hat{y}^{(k-1)} + \eta f_k`}</Tex>, with leaf values{" "}
            <Tex>{String.raw`w_j^* = -G_j / (H_j + \lambda)`}</Tex>. on the raw sensors it reached
            16.89 rmse. a tree only sees one row at a time, so i added the last{" "}
            <Tex>{"W = 20"}</Tex> cycles of each sensor to every row as a rolling mean, standard
            deviation and trend:
          </p>
          <Tex block>{String.raw`\mu_t = \frac{1}{W}\sum_{k=0}^{W-1} x_{t-k}, \qquad \sigma_t = \operatorname{std}(x_{t-W+1..t}), \qquad \delta_t = x_t - \mu_t`}</Tex>
          <p>with those 61 features and a 50-sample random search, it got to 16.47 rmse.</p>

          <h2>6. the lstm</h2>
          <p>
            the lstm reads the history directly. each input is a 30-cycle window of the 15
            standardized sensors, which gives 17,731 training sequences. its memory cell is updated by
            addition, so a slow trend can carry across all 30 steps:
          </p>
          <Tex block>{String.raw`c_t = f_t \odot c_{t-1} + i_t \odot \tilde{c}_t, \qquad h_t = o_t \odot \tanh(c_t)`}</Tex>
          <p>
            the network has two lstm layers of 64 units and a 64→32→1 head, trained with adam and
            early stopping after 15 epochs without improvement. it reached 12.72 rmse, about a
            quarter lower than the best tree model.
          </p>

          <h2>7. blending the two</h2>
          <Tex block>{String.raw`\hat{y}_{blend} = w\, \hat{y}_{xgb} + (1 - w)\, \hat{y}_{lstm}`}</Tex>
          <p>
            an even 50/50 mix scored 13.34, worse than the lstm alone. i searched for{" "}
            <Tex>{"w"}</Tex> with <code>minimize_scalar</code> and got{" "}
            <Tex>{String.raw`w^* = 0.144`}</Tex>, so the blend is mostly lstm. it scored 12.59 rmse
            with <Tex>{"R^2 = 0.901"}</Tex>, the best result here.
          </p>
          <figure className={styles.figure}>
            {/* eslint-disable-next-line @next/next/no-img-element -- plot exported from the notebook */}
            <img
              src="/projects/turbofan-ensemble-weight.png"
              alt="blended rmse against xgboost weight: a curve falling from about 12.7 at weight 0 to a minimum near 12.6 at weight 0.144, then rising to about 16.5 at weight 1"
              style={{ display: "block", width: "100%", maxWidth: 545, margin: "0 auto", borderRadius: 4, background: "#fff" }}
            />
            <figcaption>blended rmse against the xgboost weight; the minimum is at 0.144.</figcaption>
          </figure>

          <h2>8. results</h2>
          <table className={styles.table}>
            <thead>
              <tr><th>model</th><th>mae</th><th>rmse</th><th>r²</th></tr>
            </thead>
            <tbody>
              {results.map((row) => (
                <tr key={row.model} style={row.best ? { color: "var(--accent)" } : undefined}>
                  <td>{row.model}</td><td>{row.mae}</td><td>{row.rmse}</td><td>{row.r2}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>what i&apos;d do next</h2>
          <ul>
            <li>hold out some training engines for validation. early stopping and the blend weight were both tuned on the test engines, so those two scores are a little optimistic.</li>
            <li>train against the phm08 score, which punishes late predictions more than early ones. that would push the model to be cautious near the end of an engine&apos;s life.</li>
            <li>try fd002 to fd004, which add more operating conditions and fault modes.</li>
          </ul>

          <div className={styles.links}>
            <a href={repo} {...ext}>repo ↗</a>
            <a href={notebook} {...ext}>notebook ↗</a>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
