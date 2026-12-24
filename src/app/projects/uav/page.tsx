import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { LocationHover } from "@/components/location-hover";
import styles from "../blog.module.css";

export const metadata = {
  title: "stealth uav — gurshaan gill",
  description:
    "a tailless flying-wing uav designed in solidworks and tested with cfd, with a plan for a low-observable build.",
};

/** a cfd screenshot with a short note that follows the cursor on hover */
function Fig({ src, alt, caption, hover }: { src: string; alt: string; caption: string; hover: string }) {
  return (
    <figure className={styles.figure}>
      <LocationHover place={hover}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static cfd screenshot */}
        <img src={src} alt={alt} loading="lazy" />
      </LocationHover>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function UavPost() {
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
          <h1 className={styles.title}>stealth uav: a flying wing, tested in cfd first{" "}
            <span style={{ color: "var(--muted)", fontWeight: 400 }}>*in progress</span>
          </h1>
          <p className={styles.meta}>
            <span>aerospace · cad · cfd</span>
            <span>solidworks · flow simulation</span>
            <span>in progress</span>
          </p>

          <Fig
            src="/projects/uav/velocity-top.png"
            hover="green streak = slow wake behind the prop"
            alt="top cut plot of velocity: yellow flow behind both wings and a narrow green wake behind the propeller"
            caption="fig. 1: top cut plot of velocity, with the propeller wake down the centre"
          />

          <p>
            this is a small tailless flying wing with a swept planform, winglets at the tips, elevons
            on the trailing edge and a pusher propeller at the back. i modelled it in solidworks and
            ran it through flow simulation before building anything, to see how air moves over it at
            roughly 10 m/s.
          </p>

          <h2>1. velocity</h2>
          <p>
            air speeds up over the wing to about 11.8 m/s and slows behind it. the side cut shows
            the slower wake trailing off the centre body, and the top cut shows the same wake
            running straight back from the propeller hub, with no large separated regions on the
            wings.
          </p>
          <Fig
            src="/projects/uav/velocity-side.png"
            hover="air speeds up over the top, slows behind the fin"
            alt="side cut plot of velocity around the uav: faster flow above and below the body, a green slow-down region trailing behind the fin"
            caption="fig. 2: side cut plot of velocity"
          />
          <div className={styles.figurePair}>
            <Fig
              src="/projects/uav/velocity-trajectories.png"
            hover="red = fastest air, over the wing"
              alt="isometric view of the flying-wing uav with flow trajectories coloured by velocity: orange free stream, red over the wing, green in the wake behind the pusher propeller"
              caption="fig. 3: flow trajectories coloured by velocity (m/s)"
            />
            <Fig
              src="/projects/uav/velocity-cut-iso.png"
            hover="same top cut, tilted to show the wake"
              alt="isometric velocity cut plane through the wing, showing the wake behind the propeller"
              caption="fig. 4: the top velocity cut from fig. 1, seen in isometric"
            />
          </div>

          <h2>2. pressure</h2>
          <p>
            the upper surface sits at lower pressure than the leading edge, which is where the lift
            comes from. the pressure is fairly even across the span, so neither wing is doing much
            more work than the other.
          </p>
          <Fig
            src="/projects/uav/pressure-top.png"
            hover="blue = low pressure on the upper surface"
            alt="top view of surface pressure on the wing: mostly blue low pressure with lighter bands along the leading edge"
            caption="fig. 5: surface pressure from above (pa)"
          />
          <div className={styles.figurePair}>
            <Fig
              src="/projects/uav/pressure-iso.png"
            hover="tight lines = pressure changing fast at the leading edge"
              alt="isometric view of surface pressure isolines across the wing and propeller"
              caption="fig. 6: surface pressure isolines"
            />
            <Fig
              src="/projects/uav/pressure-trajectories.png"
            hover="streamlines stay attached across the span"
              alt="isometric view of flow trajectories over the uav coloured by pressure"
              caption="fig. 7: flow trajectories coloured by pressure"
            />
          </div>

          <h2>3. making it stealthy</h2>
          <p>the plan for the build is to keep it hard to see, hear and pick up on radar:</p>
          <ul>
            <li>
              keep the tailless flying-wing shape. no fuselage or tall tail means fewer surfaces to
              reflect radar back.
            </li>
            <li>
              line up the leading and trailing edges at matching sweep angles so reflections
              go off in a few narrow directions, not everywhere.
            </li>
            <li>
              carry the battery, electronics and payload inside the centre body behind a flush
              hatch, with nothing hanging off the outside.
            </li>
            <li>
              keep the pusher propeller behind the wing, where the body shields it from the front
              and below, and use a slower, larger prop to cut noise.
            </li>
            <li>
              finish it in a matte, dark composite skin to keep visual glint and heat signature low.
            </li>
          </ul>
        </article>
      </ScrollReveal>
    </main>
  );
}
