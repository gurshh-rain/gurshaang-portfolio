import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { LocationHover } from "@/components/location-hover";
import styles from "../blog.module.css";

export const metadata = {
  title: "replica v6 engine — gurshaan gill",
  description:
    "a replica v6 engine modelled in fusion 360 from more than 50 parts, built to practice assemblies, joints and tolerances.",
};


export default function V6EnginePost() {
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
          <h1 className={styles.title}>replica v6 engine: 50+ parts in one assembly</h1>
          <p className={styles.meta}>
            <span>cad · mechanical design</span>
            <span>fusion 360</span>
          </p>

          <figure className={styles.figure}>
            <LocationHover place="two banks of three cylinders in a v">
              {/* eslint-disable-next-line @next/next/no-img-element -- static render */}
              <img
                src="/projects/v6-engine-solid.jpg"
                alt="solid render of the v6 engine model with two cylinder banks, cone air filters, exhaust headers and a crank pulley"
              />
            </LocationHover>
            <figcaption>the finished assembly, rendered solid</figcaption>
          </figure>

          <p>
            modelling one part is easy to get comfortable with. modelling fifty that have to fit
            together, line up and move against each other is a different skill. i built this replica
            v6 in fusion 360 to practice exactly that: assemblies, joints and tolerances.
          </p>

          <h2>1. how a v6 works</h2>
          <p>
            a v6 has six cylinders split into two banks of three, set at an angle to each other so
            they form a &ldquo;v&rdquo;. both banks share one crankshaft at the bottom of the v,
            which keeps the engine shorter than six cylinders in a straight line.
          </p>
          <p>
            each cylinder runs the same four-stroke cycle: <b>intake</b> (the piston moves down and
            pulls in air and fuel), <b>compression</b> (it moves up and squeezes the mixture),{" "}
            <b>power</b> (the spark ignites it and pushes the piston down) and <b>exhaust</b> (it
            moves up and pushes the burnt gas out). one full cycle takes two turns of the
            crankshaft, or 720°. spread six cylinders evenly over that and one of them fires every
            720° ÷ 6 = 120° of rotation, which is why a v6 runs smoothly.
          </p>
          <p>
            the connecting rods turn that up-and-down motion of the pistons into the spinning
            motion of the crankshaft, the same way your legs turn the cranks on a bike.
          </p>

          <h2>2. what&apos;s inside</h2>
          <figure className={styles.figure}>
            <LocationHover place="six pistons on rods, all turning one crankshaft">
              {/* eslint-disable-next-line @next/next/no-img-element -- static render */}
              <img
                src="/projects/v6-engine-internals.jpg"
                alt="see-through render of the v6 engine showing the pistons and connecting rods inside the block"
              />
            </LocationHover>
            <figcaption>see-through view: the pistons and connecting rods sitting in the block</figcaption>
          </figure>
          <p>the main groups of parts in the model:</p>
          <ul>
            <li>
              <strong>block and crankcase.</strong> the base everything bolts to, with the ribbed
              oil pan underneath.
            </li>
            <li>
              <strong>crankshaft, connecting rods and pistons.</strong> the moving core. each
              piston has its rings and a pin linking it to its rod.
            </li>
            <li>
              <strong>cylinder heads and valve covers.</strong> one for each bank, closing off the
              top of the cylinders.
            </li>
            <li>
              <strong>pulleys.</strong> a large pulley on the front of the crank and a smaller one on
              each head.
            </li>
            <li>
              <strong>intake and exhaust.</strong> two cone air filters at the front, and exhaust
              headers that gather each bank&apos;s three pipes into one.
            </li>
          </ul>

          <h2>3. building it as an assembly</h2>
          <figure className={styles.figure}>
            <LocationHover place="air filters and pulleys up front, see-through">
              {/* eslint-disable-next-line @next/next/no-img-element -- static render */}
              <img
                src="/projects/v6-engine.jpg"
                alt="see-through render of the v6 engine from the front, showing the air filters, pulleys and the parts behind them"
              />
            </LocationHover>
            <figcaption>front view with the outer parts see-through</figcaption>
          </figure>
          <p>
            in fusion 360, every part is its own <b>component</b>, not just another shape in one
            big body. that way each part can be positioned, hidden and moved on its own, and a
            change to one part carries through to every place it&apos;s used. with six pistons,
            six rods and two matching heads, a lot of the model is the same part repeated.
          </p>
          <p>
            <b>joints</b> tell the software how parts connect. a rigid joint locks a part in place,
            like a valve cover on its head. a revolute joint lets a part spin around an axis, like
            the crankshaft in the block. a slider lets a part move along a line, like a piston in its
            cylinder. once the joints are right, the model behaves like the real thing, not a
            pile of shapes stacked in the right spots.
          </p>

          <h2>4. tolerances</h2>
          <p>
            on paper a 50 mm pin fits a 50 mm hole. in real life it either won&apos;t go in or will
            jam, because real parts are never exactly the size they&apos;re drawn. a{" "}
            <b>tolerance</b> is the small, deliberate gap (or overlap) you design in so parts still
            fit when they come out slightly off.
          </p>
          <p>
            moving parts like a piston in its bore or a pin in a rod need a little clearance so
            they can slide or turn. parts that should never move relative to each other are
            dimensioned to sit tight. thinking about which kind of fit each joint needs is most of
            what turns a model that looks right into one that could actually be built.
          </p>

          <h2>what i took away</h2>
          <ul>
            <li>
              the hard part of a big model is organising it: clear components, sensible names and
              joints that match how the real parts move.
            </li>
            <li>
              building an engine part by part is the best way i&apos;ve found to understand how one
              works.
            </li>
            <li>
              these same habits carried over into my robotics work, where printed parts and servos
              have to line up just as carefully, like the{" "}
              <Link href="/projects/quadruped">8-servo quadruped</Link>.
            </li>
          </ul>
        </article>
      </ScrollReveal>
    </main>
  );
}
