import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { LocationHover } from "@/components/location-hover";
import styles from "../blog.module.css";

export const metadata = {
  title: "jet engine model — gurshaan gill",
  description:
    "a turbojet engine modelled in solidworks: intake, compressor, combustor, turbine and a petal exhaust nozzle, all on one shaft.",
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

export default function JetEnginePost() {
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
          <h1 className={styles.title}>jet engine model</h1>
          <p className={styles.meta}>
            <span>cad · mechanical design</span>
            <span>solidworks</span>
          </p>

          <Fig
            src="/projects/jet-engine/render-iso.png"
            hover="intake at the back, nozzle at the front"
            alt="shaded render of the turbojet: a bellmouth intake at the back right, a grey casing with red flanged ports and an orange fuel ring around the middle, and a ribbed petal nozzle at the front left"
            caption="fig. 1: the full assembly, shaded"
          />

          <p>
            a turbojet does four things in a row: suck air in, squeeze it, burn fuel in it, and
            let the hot gas push out the back. i modelled each of those stages in solidworks as its own set of
            parts and stacked them on a single shaft, so the turbine at the back is what drives
            the compressor at the front.
          </p>

          <h2>1. what&apos;s inside</h2>
          <Fig
            src="/projects/jet-engine/section.png"
            hover="one shaft links the turbine to the compressor"
            alt="section view cut down the middle of the engine, showing the shaft running end to end with compressor stages at the intake, the combustor in the middle and the turbine and exhaust cone at the nozzle end"
            caption="fig. 2: section view, with the shaft running the full length"
          />
          <ul>
            <li>
              <strong>intake.</strong> a flared bellmouth that guides air smoothly into the
              compressor.
            </li>
            <li>
              <strong>compressor.</strong> rows of rotor and stator blades that raise the air&apos;s
              pressure before it reaches the burner.
            </li>
            <li>
              <strong>combustor.</strong> the middle section. the orange ring is the fuel manifold,
              feeding the flanged injector ports bolted around the casing.
            </li>
            <li>
              <strong>turbine.</strong> takes energy out of the hot gas to spin the shaft, which
              turns the compressor.
            </li>
            <li>
              <strong>exhaust.</strong> a tail cone and a ring of nozzle petals that shape the jet
              leaving the engine.
            </li>
          </ul>

          <div className={styles.figurePair}>
            <Fig
              src="/projects/jet-engine/render-intake.png"
              hover="stator vanes guide air into the compressor"
              alt="shaded view into the intake, showing green stator vanes and a red compressor hub behind the bellmouth"
              caption="fig. 3: looking into the intake at the first compressor stage"
            />
            <Fig
              src="/projects/jet-engine/rear.png"
              hover="tail cone ringed by nozzle petals"
              alt="end-on view from the exhaust: the dark tail cone in the centre, green turbine-side vanes around it, and the ring of nozzle petals inside the orange fuel manifold"
              caption="fig. 4: end-on from the exhaust, tail cone in the middle"
            />
          </div>

          <h2>2. the assembly in wireframe</h2>
          <p>
            hidden-line views show how much sits inside the casing: blade rows, discs and the
            shaft that lines everything up.
          </p>
          <Fig
            src="/projects/jet-engine/wireframe-side.png"
            hover="blade rows visible through the casing"
            alt="side wireframe of the engine with the petal nozzle on the left, the combustor ports and fuel ring in the middle and the bellmouth intake on the right, internal blade rows visible through the casing"
            caption="fig. 5: side view in wireframe, nozzle on the left and intake on the right"
          />
          <div className={styles.figurePair}>
            <Fig
              src="/projects/jet-engine/wireframe-iso.png"
              hover="petal nozzle and fuel ring from behind"
              alt="isometric wireframe of the engine from the nozzle end"
              caption="fig. 6: wireframe from the nozzle end"
            />
            <Fig
              src="/projects/jet-engine/wireframe-intake.png"
              hover="compressor blades through the bellmouth"
              alt="isometric wireframe of the engine from the intake end, compressor blades visible through the bellmouth"
              caption="fig. 7: wireframe from the intake end"
            />
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
