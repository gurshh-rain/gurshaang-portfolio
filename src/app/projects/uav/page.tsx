import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { LocationHover } from "@/components/location-hover";
import styles from "../blog.module.css";

export const metadata = {
  title: "stealth uav — gurshaan gill",
  description:
    "a tailless flying-wing uav with two electric ducted fans, designed in solidworks.",
};

/** a cad or cfd screenshot with a short note that follows the cursor on hover */
function Fig({ src, alt, caption, hover }: { src: string; alt: string; caption: string; hover: string }) {
  return (
    <figure className={styles.figure}>
      <LocationHover place={hover}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static screenshot */}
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
          <h1 className={styles.title}>stealth uav: a twin-edf flying wing{" "}
            <span style={{ color: "var(--muted)", fontWeight: 400 }}>*in progress</span>
          </h1>
          <p className={styles.meta}>
            <span>aerospace · cad · cfd</span>
            <span>solidworks · flow simulation</span>
            <span className={styles.credit}><b>working with shaoming wu</b></span>
            <span>in progress</span>
          </p>

          <Fig
            src="/projects/uav/final-intakes.png"
            hover="orange = the two edfs, tucked inside the body"
            alt="cad render of the final flying-wing uav from below, with two orange fans visible inside the intakes"
            caption="fig. 1: the final design from below, with the two electric ducted fans in orange"
          />

          <p>
            a tailless flying wing, modelled in solidworks. the final design swaps the propeller
            for two electric ducted fans (edfs) buried in the body, uses a sawtooth trailing edge, and keeps the control
            surfaces flush with the wing.
          </p>

          <div className={styles.figurePair}>
            <Fig
              src="/projects/uav/final-top.png"
              hover="clean top: no intakes, no tail"
              alt="cad render of the final design from above: a smooth black flying wing with a sawtooth trailing edge and four dark control surfaces"
              caption="fig. 2: top"
            />
            <Fig
              src="/projects/uav/final-underside.png"
              hover="both fan ducts run along the belly"
              alt="cad render of the final design's underside, showing two ducts along the centre body and four control surfaces on the trailing edge"
              caption="fig. 3: underside"
            />
          </div>
          <Fig
            src="/projects/uav/final-front.png"
            hover="thin wings blending into the centre body"
            alt="front view of the final design: thin wings blending into a raised centre body, with the two intakes underneath"
            caption="fig. 4: front"
          />

          <h2>simulation: velocity</h2>
          <p>
            flow trajectories from cfd, coloured by velocity along the body. negative values mean air
            moving from nose to tail. most of the flow sits between 7 and 22 m/s, and it speeds up to
            22 to 37 m/s in parts of the intakes.
          </p>
          <Fig
            src="/projects/uav/final-cfd-iso.png"
            hover="the two dense bands line up with the fans"
            alt="isometric view of cfd flow trajectories over the final design, with cyan streamlines following the wing and two dense bands in line with the fans"
            caption="fig. 5: flow trajectories over the whole wing (m/s)"
          />
          <Fig
            src="/projects/uav/final-cfd-side.png"
            hover="darker blue = faster air under the intake"
            alt="side view of cfd flow trajectories following the centre body, with a small patch of faster blue flow near the intake"
            caption="fig. 6: side"
          />
          <div className={styles.figurePair}>
            <Fig
              src="/projects/uav/final-cfd-front.png"
              hover="air pulled in around both intakes"
              alt="front view of cfd flow trajectories gathering around the two intakes, with faster blue flow at their outer edges"
              caption="fig. 7: front"
            />
            <Fig
              src="/projects/uav/final-cfd-intakes.png"
              hover="blue = faster air going into the fans"
              alt="close-up of cfd flow trajectories entering the two intakes, with the fans visible inside"
              caption="fig. 8: into the intakes"
            />
          </div>

          <p>
            <span className={styles.credit}>working on simulation (cfd)</span>
          </p>

          <details className={styles.dropdown}>
            <summary>
              <h2>process</h2>
              <span>four earlier concepts</span>
            </summary>

            <h3 className={styles.subheading}>design 01: flying wing with a pusher prop</h3>
            <p>
              a carbon-fibre wing with winglets and a propeller at the back. i ran this shape through
              flow simulation at roughly 10 m/s.
            </p>
            <Fig
              src="/projects/uav/design-01.png"
              hover="the shape behind the simulations below"
              alt="cad render of design 01: a carbon-fibre flying wing with curved winglets, two elevons and a pusher propeller"
              caption="fig. 9: design 01"
            />

            <p>
              air speeds up to about 11.8 m/s over the wing, and the wake runs straight back from the
              propeller with no large separated regions on the wings.
            </p>
            <Fig
              src="/projects/uav/velocity-top.png"
              hover="green streak = slow wake behind the prop"
              alt="top cut plot of velocity: yellow flow behind both wings and a narrow green wake behind the propeller"
              caption="fig. 10: top cut plot of velocity"
            />
            <Fig
              src="/projects/uav/velocity-side.png"
              hover="air speeds up over the top, slows behind the fin"
              alt="side cut plot of velocity around the uav: faster flow above and below the body, a green slow-down region trailing behind the fin"
              caption="fig. 11: side cut plot of velocity"
            />
            <div className={styles.figurePair}>
              <Fig
                src="/projects/uav/velocity-trajectories.png"
                hover="red = fastest air, over the wing"
                alt="isometric view of the flying-wing uav with flow trajectories coloured by velocity: orange free stream, red over the wing, green in the wake behind the pusher propeller"
                caption="fig. 12: flow trajectories coloured by velocity (m/s)"
              />
              <Fig
                src="/projects/uav/velocity-cut-iso.png"
                hover="same top cut, tilted to show the wake"
                alt="isometric velocity cut plane through the wing, showing the wake behind the propeller"
                caption="fig. 13: the cut from fig. 10, in isometric"
              />
            </div>

            <p>
              pressure is lower on the upper surface than at the leading edge, and fairly even across
              the span.
            </p>
            <Fig
              src="/projects/uav/pressure-top.png"
              hover="blue = low pressure on the upper surface"
              alt="top view of surface pressure on the wing: mostly blue low pressure with lighter bands along the leading edge"
              caption="fig. 14: surface pressure from above (pa)"
            />
            <div className={styles.figurePair}>
              <Fig
                src="/projects/uav/pressure-iso.png"
                hover="tight lines = pressure changing fast at the leading edge"
                alt="isometric view of surface pressure isolines across the wing and propeller"
                caption="fig. 15: surface pressure isolines"
              />
              <Fig
                src="/projects/uav/pressure-trajectories.png"
                hover="streamlines stay attached across the span"
                alt="isometric view of flow trajectories over the uav coloured by pressure"
                caption="fig. 16: flow trajectories coloured by pressure"
              />
            </div>

            <h3 className={styles.subheading}>design 02: v-tail with a pusher prop</h3>
            <p>a slim fuselage with swept wings, a v-tail and a single propeller behind it.</p>
            <div className={styles.figurePair}>
              <Fig
                src="/projects/uav/design-02-iso.png"
                hover="orange = control surfaces and the top hatch"
                alt="cad render of design 02 from above: a dark swept-wing aircraft with a v-tail, orange control surfaces and a pusher propeller"
                caption="fig. 17: design 02"
              />
              <Fig
                src="/projects/uav/design-02-bottom.png"
                hover="blue = servos for the control surfaces"
                alt="cad render of design 02 from below, showing the servos and linkages on the wings and v-tail"
                caption="fig. 18: underside"
              />
            </div>

            <h3 className={styles.subheading}>design 03: quadplane</h3>
            <p>
              a straight wing on two booms, with four lift rotors for vertical takeoff and a pusher
              prop for cruise.
            </p>
            <Fig
              src="/projects/uav/design-03.png"
              hover="four rotors to lift, one prop to cruise"
              alt="cad render of design 03: a white and orange straight-wing aircraft with four lift rotors on two booms, a pusher propeller and an inverted v-tail"
              caption="fig. 19: design 03"
            />

            <h3 className={styles.subheading}>design 04: v-tail with tilting wing fans</h3>
            <p>
              design 02 with a ducted fan set into each wing. the fans lie flat for vertical lift and
              tilt forward for cruise.
            </p>
            <div className={styles.figurePair}>
              <Fig
                src="/projects/uav/design-04-iso.png"
                hover="fans flat in the wing, for lift"
                alt="cad render of design 04 with both wing fans lying flat inside the wings"
                caption="fig. 20: fans flat"
              />
              <Fig
                src="/projects/uav/design-04-tilted.png"
                hover="same fans, turned to push forward"
                alt="cad render of design 04 with both wing fans tilted upright"
                caption="fig. 21: fans tilted"
              />
            </div>
            <div className={styles.figurePair}>
              <Fig
                src="/projects/uav/design-04-bottom.png"
                hover="each fan sits in a ring cut through the wing"
                alt="cad render of design 04 from below with the wing fans flat"
                caption="fig. 22: underside, fans flat"
              />
              <Fig
                src="/projects/uav/design-04-underside.png"
                hover="the rings swing out above and below the wing"
                alt="cad render of design 04 from below with the wing fans tilted"
                caption="fig. 23: underside, fans tilted"
              />
            </div>
            <Fig
              src="/projects/uav/design-04-front.png"
              hover="fans facing forward, either side of the body"
              alt="front view of design 04 with both wing fans tilted to face forward and the v-tail behind"
              caption="fig. 24: front, fans tilted"
            />
          </details>
        </article>
      </ScrollReveal>
    </main>
  );
}
