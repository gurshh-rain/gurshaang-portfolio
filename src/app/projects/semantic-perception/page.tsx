import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { PerceptionExplainer } from "./explainer";
import styles from "../blog.module.css";

export const metadata = {
  title: "real-time 3d semantic perception — gurshaan gill",
  description:
    "a ros 2 pipeline that fuses lidar and yolo11 instance masks into a labelled 3d point cloud and tracked 3d objects, streamed live to foxglove.",
};

export default function SemanticPerceptionPost() {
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
          <h1 className={styles.title}>real-time 3d semantic perception</h1>
          <p className={styles.meta}>
            <span>perception · sensor fusion</span>
            <span>ros 2 humble · yolo11 · foxglove</span>
          </p>

          <video
            className={styles.video}
            src="/projects/semantic-perception.mp4"
            // match the recording (1280×804) so there are no letterbox bars
            style={{ aspectRatio: "1280 / 804" }}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />

          <p id="overview">
            a ros 2 pipeline that turns a lidar sweep and a camera image into a point cloud where
            every point has a class, plus 3d boxes for every object with a class, an id and a
            velocity, streamed live to foxglove at the sensors&apos; 10 hz. the demo replays a real
            kitti drive as live sensors. in the clip: the labelled cloud with tracked boxes on the
            left, and the camera overlay, yolo masks and stage timings on the right. scroll through
            the figure below for how each stage works.
          </p>

          <PerceptionExplainer id="how" />

          <div className={styles.links}>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
