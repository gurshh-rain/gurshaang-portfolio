import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { LocationHover } from "@/components/location-hover";
import styles from "../blog.module.css";

export const metadata = {
  title: "drone frame — gurshaan gill",
  description:
    "a quadcopter frame in cad: slotted x-arms with motor mounts, stacked plates on standoffs, a raised cage for the battery and electronics, and a front camera mount.",
};

/** a cad screenshot with a short note that follows the cursor on hover */
function Fig({ src, alt, caption, hover }: { src: string; alt: string; caption: string; hover: string }) {
  return (
    <figure className={styles.figure}>
      <LocationHover place={hover}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static cad screenshot */}
        <img src={src} alt={alt} loading="lazy" />
      </LocationHover>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function DroneFramePost() {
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
          <h1 className={styles.title}>drone frame{" "}
            <span style={{ color: "var(--muted)", fontWeight: 400 }}>*in progress</span>
          </h1>
          <p className={styles.meta}>
            <span>cad · mechanical design</span>
            <span className={styles.credit}><b>with shaoming wu</b></span>
            <span>in progress</span>
          </p>

          <Fig
            src="/projects/drone-frame/top-iso.png"
            hover="battery cage on top, camera mount at the front"
            alt="isometric render of a dark quadcopter frame from above: four x-arms with motor mounting holes, a raised cage of side plates over the centre with a slotted top plate, and a small camera mount at the front"
            caption="fig. 1: the frame from above"
          />

          <p>
            this is a quadcopter frame i&apos;m designing from scratch with shaoming wu. it&apos;s an x layout:
            four arms out from a central body, with the electronics stacked in the middle and
            a cage on top to hold the battery.
          </p>

          <h2>the parts</h2>
          <ul>
            <li>
              <strong>arms.</strong> four flat arms, each with a motor mount pattern at the tip
              and a long slot cut down the middle to save weight without losing much stiffness.
            </li>
            <li>
              <strong>body plates.</strong> a lower and upper plate held apart by standoffs, with
              room between them for the flight controller and esc stack.
            </li>
            <li>
              <strong>top cage.</strong> two cut-out side plates and a slotted top plate that
              carry the battery above the arms.
            </li>
            <li>
              <strong>camera mount.</strong> a small bracket bolted between the side plates at
              the front.
            </li>
          </ul>

          <Fig
            src="/projects/drone-frame/bottom-iso.png"
            hover="slotted bottom plate, standoffs holding the stack"
            alt="isometric render of the same frame from below: the slotted bottom plate with a rectangular cut-out, standoffs between the plates, and the four arms"
            caption="fig. 2: the frame from below"
          />

          <p>
            next is finishing the design and checking it for strength, then cutting the plates
            and building it.
          </p>
        </article>
      </ScrollReveal>
    </main>
  );
}
