import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { FastenerExplainer } from "./explainer";
import styles from "../blog.module.css";

export const metadata = {
  title: "real-time fastener monitoring — gurshaan gill",
  description:
    "a fine-tuned yolov8 detector and bytetrack follow every screw on an assembly line and flag which ones are still loose.",
};

const repo = "https://github.com/gurshh-rain/assembly-line-real-time-fastener-monitoring";
const file = (path: string) => `${repo}/blob/main/${path}`;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function FastenerMonitoringPost() {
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
          <h1 className={styles.title}>real-time fastener monitoring</h1>
          <p className={styles.meta}>
            <span>computer vision · manufacturing qa</span>
            <span>yolov8 · bytetrack · label studio</span>
            <a href={repo} {...ext}>github ↗</a>
          </p>

          <video
            className={styles.video}
            src="/projects/fastener-tracking.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />

          <p id="overview">
            on an engine assembly line, an operator drives a dozen or so screws into each casing.
            miss one and the part moves on with a loose fastener. this project watches the line
            through a camera and shows, in real time, which screws are tightened (green) and which
            aren&apos;t yet (yellow). in the clip, the count goes from 3 of 9 to 14 of 14. scroll
            through the figure below for how it works.
          </p>

          <FastenerExplainer id="how" />

          <h2 id="next">what i&apos;d do next</h2>
          <ul>
            <li>
              <b>a cleaner validation set:</b> train and val frames come from the same footage, so
              the scores are optimistic. a recording of a different engine would be the honest test.
            </li>
            <li>
              <b>state that only moves forward:</b> a screw never goes from tight back to loose, so
              a per-track state machine would stop it flickering.
            </li>
            <li>
              <b>know how many to expect:</b> comparing the count to the casing&apos;s fastener
              total would give a pass/fail per part.
            </li>
          </ul>

          <div className={styles.links}>
            <a href={repo} {...ext}>repo ↗</a>
            <a href={file("main.ipynb")} {...ext}>notebook ↗</a>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
