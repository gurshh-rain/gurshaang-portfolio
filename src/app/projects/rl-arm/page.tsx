import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { Tex } from "@/components/tex";
import { ScrollReveal } from "@/components/scroll-reveal";
import { BlogToc, type TocItem } from "@/components/blog-toc";
import { ArmPipeline } from "./pipeline";
import styles from "../blog.module.css";

export const metadata = {
  title: "rl robotic arm — gurshaan gill",
  description:
    "training a two-servo arm with ppo in mujoco to push itself upright from a fall, then running the same policy on an esp32.",
};

const repo = "https://github.com/gurshh-rain/rl_training_robotic_arm";
const file = (path: string) => `${repo}/blob/main/${path}`;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

const toc: TocItem[] = [
  { id: "pipeline", label: "the pipeline at a glance" },
  { id: "cad", label: "1. from solidworks to simulation", children: [
    { id: "cad-export", label: "solidworks → urdf" },
    { id: "cad-rviz", label: "checking it in rviz" },
    { id: "cad-mjcf", label: "urdf → mujoco" },
  ] },
  { id: "task", label: "2. the task as an rl problem", children: [
    { id: "task-loop", label: "the rl loop" },
    { id: "task-discount", label: "discount and timing" },
    { id: "task-sim", label: "the simulation" },
  ] },
  { id: "observation", label: "3. what the robot sees", children: [
    { id: "obs-inputs", label: "the 13 inputs" },
    { id: "obs-imu", label: "imu instead of encoders" },
  ] },
  { id: "actions", label: "4. what it controls", children: [
    { id: "act-mapping", label: "actions to joint targets" },
    { id: "act-rate", label: "the rate limit" },
  ] },
  { id: "reward", label: "5. the reward", children: [
    { id: "reward-upright", label: "the upright score" },
    { id: "reward-terms", label: "term by term" },
    { id: "reward-chatter", label: "fixing the chatter" },
  ] },
  { id: "ppo", label: "6. learning with ppo", children: [
    { id: "ppo-policy", label: "the policy network" },
    { id: "ppo-gae", label: "critic and advantage" },
    { id: "ppo-clip", label: "the clipped objective" },
    { id: "ppo-entropy", label: "the entropy lesson" },
  ] },
  { id: "sim-to-real", label: "7. closing the sim-to-real gap", children: [
    { id: "s2r-random", label: "domain randomization" },
    { id: "s2r-servo", label: "the servo model" },
    { id: "s2r-why", label: "why it transfers" },
  ] },
  { id: "checkpoint", label: "8. choosing the checkpoint" },
  { id: "hardware", label: "9. running it on the robot", children: [
    { id: "hw-export", label: "exporting the actor" },
    { id: "hw-verify", label: "checking the export" },
    { id: "hw-imu", label: "estimating which way is up" },
    { id: "hw-safety", label: "settling and safety" },
  ] },
  { id: "takeaways", label: "takeaways" },
];

const randomization = [
  ["body mass and inertia", "× 0.9 – 1.1"],
  ["floor friction", "× 0.7 – 1.3"],
  ["servo strength", "× 0.75 – 1.25"],
  ["command delay", "0 – 3 steps (0 – 60 ms)"],
  ["servo speed", "1.5 – 2.5 rad/s"],
  ["servo deadband / backlash", "0.005 – 0.02 / 0.005 – 0.03 rad"],
  ["servo zero offset / jitter", "± 2° / 0.5° noise"],
  ["imu accelerometer bias / noise", "± 0.03 / 0.01"],
  ["imu gyro bias / noise", "± 1.5 °/s / 0.5 °/s"],
];

export default function RlArmPost() {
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

      <BlogToc items={toc} />
      <ScrollReveal>
        <article className={styles.post}>
          <Link className={styles.back} href="/projects">← work</Link>
          <h1 className={styles.title}>rl robotic arm: teaching a two-joint arm to get back up</h1>
          <p className={styles.meta}>
            <span>reinforcement learning · sim-to-real</span>
            <span>mujoco · stable-baselines3 · esp32</span>
            <a href={repo} {...ext}>github ↗</a>
          </p>

          <div className={styles.mediaPair}>
            <figure>
              <video src="/projects/rl-arm-sim.mp4" autoPlay muted loop playsInline preload="auto" />
              <figcaption>simulation (mujoco): knocked over and recovering</figcaption>
            </figure>
            <figure>
              <video src="/projects/rl-arm-irl.mp4" autoPlay muted loop playsInline preload="auto" />
              <figcaption>the real robot</figcaption>
            </figure>
          </div>

          <p>
            the robot is small: a flat base, two hobby servos, and two 3d-printed links, with no
            legs or wheels. when it falls onto its side, it can only get back up by pressing the
            arm&apos;s tip into the floor and levering the base over until it lands flat. there&apos;s
            no obvious formula for that motion, and it changes with every way the robot can fall,
            so i had it learn the motion with reinforcement learning (rl) in simulation and then
            ran the learned controller on the real hardware.
          </p>

          <p>
            the figure below plays the whole pipeline as you scroll. each step gets its own section
            after it.
          </p>
          <ArmPipeline id="pipeline" />
          <h2 id="cad">1. from solidworks to simulation</h2>
          <p id="cad-export">
            training needs a model of the robot first. i designed the three parts (a base, a lower
            arm and an upper arm) in solidworks, put them together as an assembly, and used the{" "}
            <a href="http://wiki.ros.org/sw_urdf_exporter" {...ext}>solidworks to urdf exporter</a>{" "}
            to turn that assembly into a{" "}
            <a href={file("models/assembly.urdf")} {...ext}><code>urdf</code></a>. a urdf
            (unified robot description format) is an xml file that describes a robot as{" "}
            <i>links</i> (rigid parts) connected by <i>joints</i>. the exporter writes out:
          </p>
          <ul>
            <li>
              a mesh for each link (<code>base_link.STL</code>, <code>lower_arm.STL</code>,{" "}
              <code>upper_arm.STL</code>), used for both drawing and collisions.
            </li>
            <li>
              the mass and inertia of each link, which solidworks computes from the geometry and
              material: about 137 g for the base, 55 g for the lower arm and 70 g for the upper arm.
            </li>
            <li>
              two revolute joints, <code>lower_link</code> and <code>upper_link</code>, with
              their pivot points, rotation axes and limits of <Tex>{String.raw`\pm\pi/2`}</Tex>{" "}
              (<Tex>{String.raw`\pm 90^\circ`}</Tex>).
            </li>
          </ul>
          <p id="cad-rviz">
            the exporter also builds a small ros package with a launch file that opens the urdf in
            rviz, where you can drag each joint with a slider and check that the parts pivot in the
            right places. that check catches a wrong axis or a flipped part before it wastes hours
            of training.
          </p>
          <p id="cad-mjcf">
            mujoco reads its own format (mjcf), so i converted the urdf into{" "}
            <a href={file("models/attachment_arm.xml")} {...ext}><code>attachment_arm.xml</code></a>.
            the masses and the diagonal of each inertia matrix carry over directly. the
            off-diagonal products of inertia (all under about{" "}
            <Tex>{String.raw`3 \times 10^{-6}`}</Tex> kg·m²) were left out. two other things
            changed:
          </p>
          <ul>
            <li>
              the origin moved. solidworks placed the base about 1.3 m from the assembly
              origin, so in the mjcf every position is shifted by the first joint&apos;s location{" "}
              <Tex>{String.raw`\mathbf{p}_j = (1.2937,\,-0.93385,\,0.68188)`}</Tex>. for example,
              the base&apos;s centre of mass becomes{" "}
              <Tex>{String.raw`\mathbf{c}' = \mathbf{c} - \mathbf{p}_j \approx (0.0275,\,0.0334,\,0.0000)`}</Tex>{" "}
              m, and the base mesh is drawn at <Tex>{String.raw`-\mathbf{p}_j`}</Tex> so it lines
              up.
            </li>
            <li>
              i added details that only the simulation needs. the base collides as a simple box
              instead of its mesh, and the model gets what a cad export leaves out: a free joint so
              the whole robot can fall and roll, joint damping, servo actuators and friction.
            </li>
          </ul>

          <h2 id="task">2. the task as an rl problem</h2>
          <p id="task-loop">
            rl frames control as a loop. at each step the agent sees a state{" "}
            <Tex>{"s_t"}</Tex>, picks an action <Tex>{"a_t"}</Tex>, and gets back a reward{" "}
            <Tex>{"r_t"}</Tex> and the next state. the goal is a <i>policy</i>{" "}
            <Tex>{String.raw`\pi(a \mid s)`}</Tex> that maximizes the expected discounted return:
          </p>
          <Tex block>{String.raw`J(\pi) = \mathbb{E}_{\pi}\left[\sum_{t=0}^{T} \gamma^{t}\, r_t\right]`}</Tex>
          <p id="task-discount">
            the discount <Tex>{String.raw`\gamma = 0.995`}</Tex> sets how far ahead the agent
            looks: rewards fade with a time constant of about{" "}
            <Tex>{String.raw`1/(1-\gamma) = 200`}</Tex> steps. the controller runs every 0.02 s
            (20 physics steps of 1 ms), so that&apos;s about 4 s, roughly one push-up. an episode
            lasts 625 steps, or 12.5 s.
          </p>
          <p id="task-sim">
            the simulation is a gymnasium environment around a{" "}
            <a href={file("models/attachment_arm.xml")} {...ext}><code>mujoco model</code></a>{" "}
            of the robot: a free-floating base (~137 g) with two hinge joints, each limited to{" "}
            <Tex>{String.raw`\pm 90^\circ`}</Tex> and driven by a position servo. each episode
            drops the robot onto one of four sides (<code>+x</code>, <code>-x</code>,{" "}
            <code>+z</code>, <code>-z</code>) at a random heading, and lets it settle for 0.8 s
            before the policy takes over.
          </p>

          <h2 id="observation">3. what the robot sees</h2>
          <p id="obs-inputs">
            the policy sees 13 numbers, all of which the real robot can measure:
          </p>
          <Tex block>{String.raw`s_t = \big[\; \underbrace{R^\top \hat{z}}_{\text{up, in base frame (3)}} ,\; \underbrace{\omega_b}_{\text{gyro (3)}} ,\; \underbrace{q^*}_{\text{servo targets (2)}} ,\; \underbrace{t/T}_{\text{time (1)}} ,\; \underbrace{e_{side}}_{\text{fall side (4)}} \;\big]`}</Tex>
          <p id="obs-imu">
            <Tex>{"R"}</Tex> is the base&apos;s orientation, so{" "}
            <Tex>{String.raw`R^\top \hat{z}`}</Tex> is &quot;which way is up&quot; from the
            robot&apos;s point of view, which an imu on the base measures along with the angular
            rate <Tex>{String.raw`\omega_b`}</Tex>. the servos don&apos;t report their angle, so the
            policy gets the targets it last commanded instead. the side is a one-hot code for which
            of the four sides the robot is lying on, read from its resting pose. the hardware has no
            joint encoders or position tracking, so the observation doesn&apos;t use them.
          </p>

          <h2 id="actions">4. what it controls</h2>
          <p id="act-mapping">
            the action is two numbers <Tex>{String.raw`a \in [-1, 1]^2`}</Tex>, mapped linearly
            onto the joint range:
          </p>
          <Tex block>{String.raw`q^*_{\text{desired}} = q_{\min} + \tfrac{1}{2}(a + 1)(q_{\max} - q_{\min}), \qquad q^*_{t+1} = q^*_t + \operatorname{clip}\!\big(q^*_{\text{desired}} - q^*_t,\; \pm 0.04\big)`}</Tex>
          <p id="act-rate">
            each step the target moves at most 0.04 rad, which caps it at 2 rad/s, about what an
            mg995 servo can follow. the policy outputs joint targets directly, with no scripted
            push-up underneath and no demonstrations to imitate, so the reward is its only guide.
          </p>

          <h2 id="reward">5. the reward</h2>
          <p id="reward-upright">
            since the reward is the agent&apos;s only definition of &quot;good&quot;, most of my
            design work went into it. the main signal is an upright score{" "}
            <Tex>{String.raw`u \in [0, 1]`}</Tex>: how far the base&apos;s own &quot;up&quot; axis
            points toward the sky. with <Tex>{"v"}</Tex> how vertical the arm is,{" "}
            <Tex>{String.raw`h = e^{-2\lVert q \rVert^2}`}</Tex> how close the joints are to home,
            and <Tex>{"z"}</Tex> the base height, each step pays:
          </p>
          <Tex block>{String.raw`\begin{aligned} r_t ={}& u + 10\,(u_t - u_{t-1}) + 3\,u v + 2\,u h + 5\cdot\mathbb{1}[\text{stable}] + 0.1\,(1 - u)\cdot\mathbb{1}[\text{tip on floor}] \\ &- 5\max(z - 0.25,\, 0) - 0.01\min(\lVert\omega\rVert^2, 100) - 0.005\lVert a\rVert^2 - 0.01\lVert a_t - a_{t-1}\rVert^2 - u^4 \left\lVert \tfrac{\Delta q^*}{0.04} \right\rVert^2 \end{aligned}`}</Tex>
          <p id="reward-terms">what each term does:</p>
          <ul>
            <li>
              <Tex>{"u"}</Tex> and <Tex>{String.raw`10(u_t - u_{t-1})`}</Tex> reward being upright
              and getting <i>more</i> upright. the progress term telescopes,{" "}
              <Tex>{String.raw`\sum_t (u_t - u_{t-1}) = u_T - u_0`}</Tex>, so it only pays for net
              progress, and rocking back and forth earns nothing from it.
            </li>
            <li>
              <Tex>{"3uv + 2uh"}</Tex> asks for a vertical arm and centred joints once the base is
              up. both terms are multiplied by <Tex>{"u"}</Tex>, so they don&apos;t count while the
              robot is still on its side.
            </li>
            <li>
              the stable bonus pays +5 per step while <Tex>{"u > 0.95"}</Tex>,{" "}
              <Tex>{"v > 0.98"}</Tex>, the base touches the floor, the joints are within 0.2 rad of
              home and the robot is barely rotating. holding that for 50 steps (1 s) counts as
              success.
            </li>
            <li>
              the tip-contact term gives a small reward, only while fallen, for planting the
              arm&apos;s tip on the floor, which is the lever the robot has to discover.
            </li>
            <li>
              the penalties cover jumping (height above 0.25 m, and −50 with the episode ending
              above 0.6 m), spinning fast, large actions and jerky changes between steps.
            </li>
          </ul>
          <p id="reward-chatter">
            the last term fixes chattering. early policies stood up fine, then flicked their
            targets back and forth at full speed once upright. the penalty on target rate is
            multiplied by <Tex>{"u^4"}</Tex>: at{" "}
            <Tex>{"u = 0.5"}</Tex> it&apos;s only 6% strength, so the violent push-off stays nearly
            free, but at the top it&apos;s full strength and the robot learns to hold still.
          </p>

          <h2 id="ppo">6. learning with ppo</h2>
          <p id="ppo-policy">
            the policy is a gaussian whose mean is a small neural network:
          </p>
          <Tex block>{String.raw`\pi_\theta(a \mid s) = \mathcal{N}\big(\mu_\theta(s),\, \operatorname{diag}(\sigma^2)\big), \qquad \mu_\theta: \mathbb{R}^{13} \xrightarrow{\tanh} \mathbb{R}^{32} \xrightarrow{\tanh} \mathbb{R}^{32} \to \mathbb{R}^{2}`}</Tex>
          <p id="ppo-gae">
            a separate critic network (64-64) learns the value{" "}
            <Tex>{String.raw`V(s)`}</Tex>: the return it expects from state <Tex>{"s"}</Tex>. it&apos;s
            trained with proximal policy optimization (ppo) from stable-baselines3. ppo first
            estimates the advantage, how much better each action turned out than expected, using
            generalized advantage estimation:
          </p>
          <Tex block>{String.raw`\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t), \qquad \hat{A}_t = \sum_{l=0}^{\infty} (\gamma\lambda)^{l}\, \delta_{t+l}, \qquad \lambda = 0.95`}</Tex>
          <p id="ppo-clip">
            then it nudges the policy toward good actions, a small amount at a time. with the
            probability ratio{" "}
            <Tex>{String.raw`\rho_t(\theta) = \pi_\theta(a_t \mid s_t) / \pi_{\theta_{old}}(a_t \mid s_t)`}</Tex>,
            it maximizes the clipped objective:
          </p>
          <Tex block>{String.raw`L^{CLIP}(\theta) = \mathbb{E}_t\Big[\min\big(\rho_t \hat{A}_t,\; \operatorname{clip}(\rho_t,\, 1 - \epsilon,\, 1 + \epsilon)\, \hat{A}_t\big)\Big], \qquad \epsilon = 0.2`}</Tex>
          <p>
            the clip means that once an action&apos;s probability has moved 20% from where it
            started, pushing it further gains nothing. small updates matter here, since one bad
            update can wipe out a recovery the robot took hundreds of thousands of steps to find.
            training runs 8 simulations in parallel and
            collects 512 steps from each (4,096 per update). it does 10 passes over that data in
            batches of 256 at learning rate <Tex>{String.raw`3 \times 10^{-4}`}</Tex>, for 3
            million steps in total.
          </p>
          <p id="ppo-entropy">
            exploration caused trouble too. ppo often adds an entropy bonus to keep the policy
            exploring, but here it pushed the action noise <Tex>{String.raw`\sigma`}</Tex> up to
            about 3. with actions clipped to <Tex>{String.raw`[-1, 1]`}</Tex>, nearly every sample
            hit the limits, so the policy learned <i>bang-bang</i> control: always full left or
            full right, which caused the chatter from earlier. i dropped the entropy bonus and
            started <Tex>{String.raw`\sigma`}</Tex> at 0.4, well inside the action range.
          </p>

          <h2 id="sim-to-real">7. closing the sim-to-real gap</h2>
          <p id="s2r-random">
            a policy that only works in a perfect simulator fails on the real robot, which weighs
            a little more or less, has sloppier servos and a noisy imu. so the simulator is made
            imperfect on purpose, in a different way every episode. this is called domain
            randomization:
          </p>
          <table className={styles.table}>
            <thead>
              <tr><th>randomized each episode</th><th>range</th></tr>
            </thead>
            <tbody>
              {randomization.map(([what, range]) => (
                <tr key={what}><td>{what}</td><td>{range}</td></tr>
              ))}
            </tbody>
          </table>
          <p id="s2r-servo">
            the servo model copies how cheap servos behave. a command arrives after a
            delay, small errors inside the deadband <Tex>{"d"}</Tex> do nothing, gear backlash{" "}
            <Tex>{"b"}</Tex> eats part of every move, and the shaft can only turn so fast:
          </p>
          <Tex block>{String.raw`e = q^*_{t-k} - q_{\text{servo}}, \qquad e' = \begin{cases} 0 & |e| \le d \\ \operatorname{sign}(e)\,\max(|e| - b,\, 0) & \text{otherwise} \end{cases}, \qquad q_{\text{servo}} \mathrel{+}= \operatorname{clip}\big(e',\, \pm\, v_{\max}\,\Delta t\big)`}</Tex>
          <p id="s2r-why">
            a policy that succeeds across all of these variations can&apos;t depend on any exact
            value, so to it the real robot is one more variation it has already handled. 15% of
            episodes also start upright, so the policy learns to <i>stay</i> up as well as get up.
          </p>

          <h2 id="checkpoint">8. choosing the checkpoint</h2>
          <p>
            the average training reward doesn&apos;t say much about which version of the policy is
            best, so every 250k steps i tested it on all four sides, with and without randomization.
            checkpoints are ranked by, in order: whether it chatters when upright
            (its average target rate must be under 25% of full speed), its <i>worst</i>-side
            success rate, its average success rate, and how close it ends to the home pose.
            ranking by the worst side keeps a policy that is perfect on three sides and useless on
            the fourth from winning. the final checkpoint only counts as validated with at
            least 90% success on every side without randomization, and 80% with it.
          </p>

          <h2 id="hardware">9. running it on the robot</h2>
          <p id="hw-export">
            an esp32 microcontroller drives the mg995 servos, and it can&apos;t run pytorch. the
            actor is tiny, though, so{" "}
            <a href={file("export_actor.py")} {...ext}><code>export_actor.py</code></a> writes its
            weights straight into a c header (
            <a href={file("robot_recovery/rl_actor_weights.h")} {...ext}><code>rl_actor_weights.h</code></a>
            ): a <Tex>{String.raw`13 \times 32`}</Tex>, a <Tex>{String.raw`32 \times 32`}</Tex> and
            a <Tex>{String.raw`32 \times 2`}</Tex> matrix, about 1,600 floats. on the
            microcontroller the whole policy is three matrix multiplies:
          </p>
          <Tex block>{String.raw`a = \operatorname{clip}\Big(W_3 \tanh\big(W_2 \tanh(W_1 s + b_1) + b_2\big) + b_3,\; -1,\; 1\Big)`}</Tex>
          <p id="hw-verify">
            only the mean <Tex>{String.raw`\mu_\theta`}</Tex> is exported, so the robot acts
            deterministically. the exporter refuses checkpoints whose observation layout, timing
            or side order don&apos;t match what the firmware expects. it checks that the
            exported weights reproduce pytorch&apos;s actions exactly, and stamps the header with the
            checkpoint&apos;s sha-256 hash.
          </p>
          <p id="hw-imu">
            the hardest input to get right is &quot;which way is up&quot;. an accelerometer
            measures gravity, but during the push-off it also measures the robot&apos;s own
            acceleration. a gyro is smooth but drifts. the{" "}
            <a href={file("robot_recovery/recovery_observer.h")} {...ext}><code>observer</code></a>{" "}
            combines them with a complementary filter. it rotates the last estimate by the gyro,
            then pulls it slightly toward the accelerometer:
          </p>
          <Tex block>{String.raw`\hat{u}^{-} = \hat{u}_{t-1} + \Delta t\,(\hat{u}_{t-1} \times \omega), \qquad \hat{u}_t = \frac{\hat{u}^{-} + \alpha\,(a_{acc} - \hat{u}^{-})}{\big\lVert \hat{u}^{-} + \alpha\,(a_{acc} - \hat{u}^{-}) \big\rVert}, \qquad \alpha = \frac{\Delta t}{\tau + \Delta t},\; \tau = 0.35\,\text{s}`}</Tex>
          <p id="hw-safety">
            over short timescales the estimate follows the gyro, and over long ones it settles on
            the accelerometer, so neither the push-off jolt nor gyro drift throws it off. before
            each attempt the firmware waits for the robot to be still for 500 ms, then picks which
            side it&apos;s on. if the base can&apos;t settle within 3 s, it releases the servos
            rather than fighting.
          </p>

          <h2 id="takeaways">takeaways</h2>
          <ul>
            <li>most of my time went into the reward. the algorithm was the easy part.</li>
            <li>the starting action noise mattered: with too much of it, the robot learned to chatter.</li>
            <li>randomize the things the hardware gets wrong, like delay, backlash and imu bias, along with the masses.</li>
            <li>a 1,600-float policy fits on a microcontroller and is small enough to check by hand.</li>
          </ul>

          <div className={styles.links}>
            <a href={repo} {...ext}>repo ↗</a>
            <a href={file("pushup_env.py")} {...ext}>environment ↗</a>
            <a href={file("train_rl.py")} {...ext}>training ↗</a>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
