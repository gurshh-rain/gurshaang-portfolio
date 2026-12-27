import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { Tex } from "@/components/tex";
import { ScrollReveal } from "@/components/scroll-reveal";
import styles from "../blog.module.css";

export const metadata = {
  title: "humanoid table tennis — gurshaan gill",
  description: 
    "two simulated unitree g1 humanoids playing table tennis in mujoco, with calculated strokes and learned tactics.",
};

const repo = "https://github.com/gurshh-rain/unitree_table_tennis";
const file = (name: string) => `${repo}/blob/main/ttennis/${name}`;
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
            <span>mujoco · unitree g1</span>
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
            two simulated unitree g1 humanoids play table tennis against each other in mujoco. each
            one has to read the ball, step to it, swing and stay on its feet in the 0.5 to 1 second
            a ball takes to arrive.
          </p>

          <h2>the main idea</h2>
          <p>
            one neural network could be trained to do everything, from balance to shot choice. i
            split the problem by what is already known instead. the physics of a bat hitting a ball
            is known, so the strokes are <strong>calculated</strong>. what makes a good shot against
            a moving opponent isn&apos;t, so the tactics are <strong>learned</strong>. each part can
            be tested and fixed separately.
          </p>

          <h2>from incoming ball to return</h2>
          <ol>
            <li>
              <strong>predict the ball.</strong> its position, speed and spin are measured with some
              noise, then <a href={file("ball.py")} {...ext}>simulated forward</a> with drag, spin
              and bounces.
            </li>
            <li>
              <strong>choose a shot.</strong> the{" "}
              <a href={file("tactics.py")} {...ext}>tactics</a> pick a landing point, height over the
              net, spin and bat speed limit.
            </li>
            <li>
              <strong>work backwards to the bat.</strong> a{" "}
              <a href={file("stroke.py")} {...ext}>solver</a> finds the bat angle and velocity that
              would send the ball that way.
            </li>
            <li>
              <strong>plan the body.</strong> the{" "}
              <a href={file("player.py")} {...ext}>player</a> compares contact points, forehand and
              backhand, with and without a step. awkward or risky options cost more, and the cheapest
              wins.
            </li>
            <li>
              <strong>swing and balance.</strong> the arm follows a smooth path through the ball,
              corrected as new measurements arrive, while a balance controller sets how hard each
              foot pushes on the floor, 250 times a second.
            </li>
          </ol>
          <p>
            the joints keep to the robot&apos;s torque limits and nothing holds the robots up, so a
            bad step can make them fall.
          </p>

          <h2>how the tactics learn</h2>
          <p>
            the first tactics were trained with reinforcement learning (ppo) through self-play. the
            current ones are simpler: the robots play thousands of shots against each other, and
            three small networks learn to predict whether a shot will <strong>land</strong>, whether
            the opponent will <strong>reply</strong>, and whether the robot will return that reply
            (<strong>next</strong>). before each return, the robot scores 300 random candidate shots
            and plays one of the best:
          </p>
          <Tex block>{String.raw`\text{score} = \text{land} \times \big[(1 - \text{reply}) \times \text{attack} + 0.5 \times \text{reply} \times \text{next}\big]`}</Tex>
          <p>
            <strong>attack</strong> is the value of winning the point outright, and it sets the
            playing style. it rises when the opponent is out of position, so the robots wait for an
            opening and then go for it.
          </p>

          <h2>how it improved</h2>
          <p>
            most of the work was a loop: play many points, find where they are lost, change one
            thing, and keep it only if it holds up on new games.
          </p>
          <ul>
            <li>
              <strong>short rallies.</strong> rallies averaged 5 shots because the tactics had
              learned to end points early by aiming at the weak backhand corner. lowering attack and
              retraining on longer games raised that to about 14, with no loss of strength.
            </li>
            <li>
              <strong>balls into the net.</strong> most came from stretched positions where the arm
              couldn&apos;t reach the planned bat angle or speed. the planner now accounts for what
              the arm can really do, and returns into the net or short fell from 2.7% to 1.7%.
            </li>
            <li>
              <strong>balls close to the net.</strong> a quicker step that pushes off before lifting
              the foot lets the robot reach more of them.
            </li>
          </ul>
          <p>
            many ideas failed too, including a diagonal lunge and reading the opponent&apos;s swing,
            which gave only about 0.04 seconds of warning.
          </p>

          <h2>what it can&apos;t do yet</h2>
          <ul>
            <li>
              <strong>wide balls to the backhand</strong> are the biggest weakness. covering 50 cm
              takes about a second, and the ball usually gives the robot less.
            </li>
            <li>
              <strong>it is simulation only.</strong> the robot is given the ball&apos;s state with
              small random noise, where a real one would need cameras. the bat and table bounce
              values are estimates, not measurements.
            </li>
          </ul>
          <p>
            the <a href={`${repo}#readme`} {...ext}>readme</a> covers setup, commands and the full
            technical details.
          </p>
        </article>
      </ScrollReveal>
    </main>
  );
}
