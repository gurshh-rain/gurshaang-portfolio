import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import styles from "../blog.module.css";

export const metadata = {
  title: "humanoid table tennis — gurshaan gill",
  description: "a humanoid trained in simulation to play table tennis.",
};

const repo = "https://github.com/gurshh-rain/unitree_table_tennis";
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function HumanoidTableTennisPost() {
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
          <h1 className={styles.title}>teaching a humanoid to play table tennis</h1>
          <p className={styles.meta}>
            <span>robotics · simulation</span>
            <a href={repo} {...ext}>github ↗</a>
          </p>

          <video
            className={styles.video}
            src="/projects/humanoid-table-tennis.mp4"
            aria-label="two simulated humanoids, one blue and one orange, rallying across a table tennis table"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />

          <p>
            i trained a humanoid to play table tennis in simulation. in this match, both players
            are learned. the overlay shows the score, the ball&apos;s speed and spin, and the
            length of the rally.
          </p>
        </article>
      </ScrollReveal>
    </main>
  );
}
