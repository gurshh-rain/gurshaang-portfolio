import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import styles from "../blog.module.css";

export const metadata = {
  title: "multi-sensor fusion and state estimation — gurshaan gill",
  description:
    "an error-state ekf and a ukf on manifolds, side by side in ros 2, fusing imu, gnss, lidar odometry and stereo visual odometry, and catching sensor failures by cross-checking the sensors against each other.",
};

export default function StateEstimationPost() {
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
          <h1 className={styles.title}>multi-sensor fusion and state estimation</h1>
          <p className={styles.meta}>
            <span>state estimation · sensor fusion</span>
            <span>ros 2 humble · ekf · ukf · foxglove</span>
          </p>

          <video
            className={styles.video}
            src="/projects/state-estimation.mp4"
            // match the recording (1280×802, menu bar cropped off) so there are no letterbox bars
            style={{ aspectRatio: "1280 / 802" }}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />

          <p>
            a ros 2 system that estimates where a moving car is and how it&apos;s moving: position,
            velocity, attitude, imu biases and gnss bias, from noisy sensors. two filters run side
            by side on the same data, an error-state extended kalman filter and an unscented kalman
            filter on manifolds. the clip is a real kitti drive through karlsruhe in foxglove, with
            camera semantic labels projected onto the live lidar cloud, each estimator&apos;s path
            and its 3σ uncertainty ellipse.
          </p>

          <h2>1. the sensors</h2>
          <ul>
            <li><strong>imu</strong> drives the prediction step.</li>
            <li><strong>gnss</strong> corrects position, with a lever arm and a slowly drifting bias.</li>
            <li><strong>lidar odometry</strong> from point-to-plane icp between sweeps.</li>
            <li><strong>stereo visual odometry</strong> from klt feature tracks and pnp.</li>
            <li>a <strong>non-holonomic constraint</strong>: a car doesn&apos;t slide sideways.</li>
          </ul>
          <p>
            on kitti, the reference is the car&apos;s rtk gps/ins, and i degrade its imu and gps to
            consumer grade so the filters have real work to do. there&apos;s also a simulated city
            (1.2 km lap, 32-beam lidar, four cameras) where the truth is exact.
          </p>

          <h2>2. the filters</h2>
          <p>
            both share a 19-value state (position, velocity, orientation quaternion, accel bias,
            gyro bias, gnss bias) and an 18-d error state with a full covariance. the ekf uses
            error-state jacobians; the ukf pushes sigma points through the real nonlinear models,
            no jacobians. measurements that arrive late are handled by rolling back and replaying,
            which gives exactly the same answer as processing them in order.
          </p>

          <h2>3. catching sensor failures</h2>
          <p>
            outages, frozen receivers, multipath, lidar in fog, camera dropouts and imu bias jumps
            can all be injected live from buttons in foxglove. measurements that fail the χ² gate
            aren&apos;t just dropped:
          </p>
          <ul>
            <li>
              each sensor&apos;s track over the last few seconds is compared with the others, so a
              drifted filter gets corrected instead of rejecting the truth, and a sensor that
              disagrees with the rest is ignored until it agrees again.
            </li>
            <li>a gnss that repeats the same fix while the odometry says the car is moving is marked frozen.</li>
            <li>a sudden gyro bias jump is detected from both odometry sensors, and the filter re-estimates the bias instead of drifting.</li>
          </ul>

          <h2>4. results</h2>
          <p>kitti drive 0001, five loops, with a gnss outage every loop:</p>
          <table className={styles.table}>
            <thead>
              <tr><th>estimator</th><th>horizontal rmse</th><th>max</th><th>heading rmse</th></tr>
            </thead>
            <tbody>
              <tr><td>ekf, all sensors</td><td>0.76 m</td><td>1.70 m</td><td>0.92°</td></tr>
              <tr><td>ukf, all sensors</td><td>0.75 m</td><td>1.69 m</td><td>0.91°</td></tr>
              <tr><td>ekf, gnss/imu only</td><td>2.09 m</td><td>8.68 m</td><td>1.33°</td></tr>
            </tbody>
          </table>
          <p>
            in simulation, lidar and visual odometry keep the error under about 2 m through 60 s
            gnss outages (gnss/imu alone drifts to 7.4 m). the gyro-bias check holds the filters at
            0.8 m through a bias jump where gnss/imu alone drifts to 66 m, and the integrity checks
            cut a frozen receiver from 12.7 m of error to 0.66 m. where it falls short: from a 60°
            initial heading error, the odometry locks in part of the error before gnss corrects it.
          </p>

          <div className={styles.links}>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
