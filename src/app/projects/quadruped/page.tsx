import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import styles from "../blog.module.css";

export const metadata = {
  title: "8-servo quadruped — gurshaan gill",
  description:
    "a small four-legged robot with two servos per leg and an ultrasonic sensor, built to learn how walking robots move.",
};


export default function QuadrupedPost() {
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
          <h1 className={styles.title}>building a little four-legged robot</h1>
          <p className={styles.meta}>
            <span>robotics · hardware</span>
            <span>8 servos · ultrasonic sensor · esp32</span>
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element -- single static photo */}
          <img
            className={styles.video}
            src="/projects/quadruped.jpg"
            alt="a black four-legged robot on a rug, with a breadboard, microcontroller and a bundle of jumper wires on its back"
          />

          <p>
            this one started from a simple question: how hard is it to make something walk? wheels
            are easy, since you spin a motor and you go. legs are different. every step means lifting
            a foot, swinging it forward, putting it down and pushing the body along, all while the
            other three legs keep it from tipping over.
          </p>

          <h2>what it&apos;s made of</h2>
          <ul>
            <li>
              <strong>a printed body and four legs.</strong> the black frame and leg pieces hold
              everything together and give the servos something to push against.
            </li>
            <li>
              <strong>8 servos, two per leg.</strong> one sits at the hip and swings the leg forward
              and back. the other bends the leg so the foot can lift off the ground and come back
              down.
            </li>
            <li>
              <strong>an ultrasonic sensor.</strong> it works like a bat: it sends out a short
              chirp of sound too high for us to hear and times how long the echo takes to come back.
              the longer the wait, the farther away the object.
            </li>
            <li>
              <strong>an esp32 on a breadboard.</strong> this small board is the brain. it tells
              each servo what angle to move to and reads the sensor.
            </li>
            <li>
              <strong>a battery pack</strong> so it isn&apos;t tied to a cable.
            </li>
          </ul>

          <h2>how it walks</h2>
          <p>
            with only two joints per leg, the robot can&apos;t place its feet anywhere it likes, so
            walking comes down to timing. a gait is just a repeating pattern of which legs move when.
          </p>
          <p>
            a common pattern for small quadrupeds is to move diagonal pairs together: front-left
            with back-right, then front-right with back-left. while one pair lifts and swings
            forward, the other pair stays planted and pushes back, which slides the body forward.
            then they swap. because two feet are always on the ground in opposite corners, the
            robot stays fairly balanced without needing to think about it.
          </p>
          <p>
            in code, each step is a short list of servo angles played back in order. getting it to
            look smooth is mostly trial and error: how high to lift each foot, how far to swing it,
            and how long to wait between moves so the body doesn&apos;t lurch.
          </p>

          <h2>the tricky parts</h2>
          <ul>
            <li>
              <strong>wiring.</strong> eight servos plus a sensor means a lot of wires, and as you
              can see in the photo, it gets messy fast. a loose jumper can make one leg twitch or
              stop, and it takes a while to track down which one.
            </li>
            <li>
              <strong>power.</strong> servos pull a lot of current when several move at once. if
              the supply can&apos;t keep up, the board can reset mid-step.
            </li>
            <li>
              <strong>calibration.</strong> no two servos sit at exactly the same &ldquo;zero&rdquo;
              once they&apos;re mounted, so each one needs its own small offset before the legs
              actually line up.
            </li>
          </ul>

          <h2>what i took away</h2>
          <p>
            walking looks effortless when animals do it, but even a slow, simple gait needs every
            joint to move at the right moment. this project was my first hands-on taste of that,
            and it led into the more involved robotics work elsewhere on this page, like{" "}
            <Link href="/projects/rl-arm">teaching an arm to get back up with reinforcement learning</Link>.
          </p>
        </article>
      </ScrollReveal>
    </main>
  );
}
