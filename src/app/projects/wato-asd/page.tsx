import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { Tex } from "@/components/tex";
import { ScrollReveal } from "@/components/scroll-reveal";
import { BlogToc, type TocItem } from "@/components/blog-toc";
import { NavExplainer } from "./explainer";
import styles from "../blog.module.css";

export const metadata = {
  title: "wato navigation stack — gurshaan gill",
  description: "from a* to lpa* to d* lite: building a ros 2 navigation stack that dodges moving obstacles.",
};

const repo = "https://github.com/gurshh-rain/wato_asd_training";
const foxglove = `${repo}/tree/asd_foxglove_submission`;
const kalman = `${repo}/tree/KALMAN-FILTER_addon`;
const file = (branch: string, path: string) => `${repo}/blob/${branch}/${path}`;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

const toc: TocItem[] = [
  { id: "overview", label: "overview" },
  { id: "astar", label: "1. starting with a*", children: [
    { id: "astar-cost", label: "cost of a step" },
    { id: "astar-heuristic", label: "an admissible heuristic" },
    { id: "astar-replan", label: "when it replans" },
  ] },
  { id: "lpa", label: "2. moving obstacles → lpa*", children: [
    { id: "lpa-why", label: "why plain a* wasn't enough" },
    { id: "lpa-rhs", label: "g and rhs" },
    { id: "lpa-queue", label: "repairing only what changed" },
    { id: "lpa-compare", label: "a* vs lpa* vs d* lite" },
  ] },
  { id: "inflation", label: "3. corners → inflation radius", children: [
    { id: "inf-problem", label: "the robot isn't a point" },
    { id: "inf-threshold", label: "why 0.35 m wasn't enough" },
    { id: "inf-cspace", label: "configuration space" },
    { id: "inf-practice", label: "making it hold up" },
  ] },
  { id: "dstar", label: "4. why lpa* failed → d* lite", children: [
    { id: "dstar-problem", label: "the moving start" },
    { id: "dstar-backward", label: "searching from the goal" },
    { id: "dstar-km", label: "the kₘ offset" },
    { id: "dstar-path", label: "reading off the path" },
    { id: "dstar-compare", label: "a* vs lpa* vs d* lite" },
  ] },
  { id: "kalman", label: "5. tracking moving obstacles", children: [
    { id: "kf-model", label: "constant-velocity model" },
    { id: "kf-update", label: "the kalman update" },
    { id: "kf-zones", label: "predicted danger zones" },
    { id: "kf-merge", label: "feeding the planner" },
  ] },
  { id: "waiting", label: "6. waiting for a collision", children: [
    { id: "wait-rollout", label: "simulating 4 s ahead" },
    { id: "wait-clearance", label: "clearance of a command" },
    { id: "wait-scoring", label: "scoring alternatives" },
    { id: "wait-yield", label: "yield, avoid or stop" },
    { id: "wait-demo", label: "in the simulator" },
  ] },
  { id: "takeaways", label: "takeaways" },
];

export default function WatoAsdPost() {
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
        <h1 className={styles.title}>wato navigation stack: from a* to d* lite</h1>
        <p className={styles.meta}>
          <span>watonomous asd assignment</span>
          <span>ros 2 · c++ · foxglove</span>
          <span className={styles.credit}><b>completed with arjan waraich</b></span>
          <a href={repo} {...ext}>github ↗</a>
        </p>

        <video className={styles.video} src="/projects/wato-asd.mp4" style={{ aspectRatio: "1280 / 804" }} autoPlay muted loop playsInline preload="auto" />

        <p id="overview">
          the watonomous autonomous software division (asd) assignment gives you a simulated
          robot with a lidar and an odometry stream, and the job is to drive it to a goal without
          hitting anything. the robot runs four ros 2 nodes:
        </p>
        <ol>
          <li>costmap turns each lidar scan into a local occupancy grid with 0.1 m cells.</li>
          <li>map memory stitches those local costmaps into a global map that persists.</li>
          <li>the planner finds a path on that map from the robot to the goal.</li>
          <li>control follows the path with pure pursuit.</li>
        </ol>
        <p>
          our first working version is on{" "}
          <a href={foxglove} {...ext}><code>asd_foxglove_submission</code></a>, and the version that
          handles moving obstacles is on{" "}
          <a href={kalman} {...ext}><code>KALMAN-FILTER_addon</code></a>. most of this post is
          about the planner, since we rewrote it three times.
        </p>

        <h2 id="astar">1. starting with a*</h2>
        <p>
          the planner treats the occupancy grid as a graph: each cell is a node connected to its 8
          neighbours. a* expands the node with the lowest
        </p>
        <Tex block>{String.raw`f(n) = g(n) + h(n)`}</Tex>
        <p id="astar-cost">
          where <Tex>{String.raw`g(n)`}</Tex> is the cheapest known cost from the start to{" "}
          <Tex>{"n"}</Tex>, and <Tex>{String.raw`h(n)`}</Tex> estimates the cost left to the goal.
          moving one cell costs its length times a penalty from the costmap value{" "}
          <Tex>{String.raw`m \in [0, 100]`}</Tex>:
        </p>
        <Tex block>{String.raw`c(n, n') = s \left(1 + \frac{m(n')}{100}\right), \qquad s = \begin{cases} 1 & \text{straight} \\ \sqrt{2} & \text{diagonal} \end{cases}`}</Tex>
        <p id="astar-heuristic">
          the heuristic is straight-line distance,{" "}
          <Tex>{String.raw`h(n) = \lVert n - n_{goal} \rVert_2`}</Tex>. every step costs at least
          its own length (the penalty factor is <Tex>{String.raw`\ge 1`}</Tex>), so{" "}
          <Tex>{"h"}</Tex> never overestimates. a heuristic like that is <i>admissible</i>, and
          with one a* always returns the cheapest path. a diagonal move is only allowed when both
          side cells are free, so the path can&apos;t squeeze between two diagonal obstacles.
        </p>
        <p id="astar-replan">
          the planner reran whenever the map changed or the robot made no progress for 3 s, which
          worked fine while nothing in the world moved.
        </p>

        <h2 id="lpa">2. moving obstacles → lpa*</h2>
        <p id="lpa-why">
          then the obstacles started moving. every lidar update now changed a few cells, and plain
          a* threw away its whole search and started over each time. so we switched to lifelong
          planning a* (lpa*), an incremental version that keeps its work between replans and only
          repairs the part of the search that a map change affects.
        </p>
        <p id="lpa-rhs">
          lpa* keeps two numbers per cell: <Tex>{String.raw`g(s)`}</Tex>, the cost it has
          committed to, and a one-step lookahead
        </p>
        <Tex block>{String.raw`\operatorname{rhs}(s) = \min_{s' \in \operatorname{pred}(s)} \big( g(s') + c(s', s) \big)`}</Tex>
        <p id="lpa-queue">
          a cell is <i>consistent</i> when <Tex>{String.raw`g(s) = \operatorname{rhs}(s)`}</Tex>.
          when an obstacle moves, only the edge costs next to it change, so only the cells nearby
          become inconsistent, and only those go back into the priority queue, ordered by
        </p>
        <Tex block>{String.raw`k(s) = \Big[\, \min\big(g(s), \operatorname{rhs}(s)\big) + h(s) \;;\; \min\big(g(s), \operatorname{rhs}(s)\big) \,\Big]`}</Tex>
        <p>
          (compared lexicographically). everything else in the search tree is reused.
        </p>

        <p>
          the figure below plays the stack as you scroll. after the pipeline, a* and d* lite each
          guide the same robot across a room it has never seen, while two boxes patrol up and down
          across its route. both robots start with an empty map and only learn about a pillar once
          it&apos;s inside lidar range (the dotted ring), so a pillar is a dashed outline until the
          robot sees it. each step, the robot and the boxes move one cell and both planners
          replan. the magenta tiles are the cells each planner searches on that step, and the bar
          under each map is its running total. lpa* behaves almost exactly like a* here, so it only
          appears in the totals at the end. after that the figure skips ahead to section 6, where
          the robot waits for an obstacle to cross.
        </p>
        <NavExplainer
          id="lpa-compare"
          label="scroll-driven figure: the ros 2 pipeline, then a* and d* lite replanning across a room with moving boxes (554 vs 119 cells searched; lpa* 524), then yielding to a crossing obstacle predicted by the kalman filter."
        />
        <p>
          whenever the lidar picks up something new, the map changes and every planner replans.
          the routes come out almost the same (each robot reaches the goal in 17 or 18 steps), so
          what differs is the work. a* starts from nothing every step, for 554 expansions in
          total. lpa* can repair map changes, but it measures its stored costs from the start, and
          the start is the robot, which moves every step. so lpa* also starts over every step and
          finishes only a little ahead, at 524. d* lite searches from the goal, which never moves.
          when the robot steps it just bumps <Tex>{String.raw`k_m`}</Tex>, and when it finds
          something new it only repairs the cells that change the path. it needed 119 expansions,
          under a quarter of a*&apos;s, and its map stays dark for most of the run. d* lite was
          designed for a robot exploring a map it doesn&apos;t fully know yet;{" "}
          <a href="#dstar">section 4</a> explains why it fits.
        </p>

        <h2 id="inflation">3. getting stuck on corners → inflation radius</h2>
        <p id="inf-problem">
          the paths looked right in foxglove, but the robot kept catching obstacle corners and
          getting stuck on them, because the planner treated the robot as a single point.
        </p>
        <p id="inf-threshold">
          the costmap already spread a soft cost around each obstacle, fading linearly over an
          inflation radius <Tex>{String.raw`R = 1.0\,\text{m}`}</Tex>:
        </p>
        <Tex block>{String.raw`m(d) = 100\left(1 - \frac{d}{R}\right), \qquad d \le R`}</Tex>
        <p>
          but the planner only refused cells with <Tex>{String.raw`m \ge 65`}</Tex>. solving for
          the distance where that kicks in:
        </p>
        <Tex block>{String.raw`100\left(1 - \frac{d}{1.0}\right) \ge 65 \;\Longrightarrow\; d \le 0.35\,\text{m}`}</Tex>
        <p>
          so a path could pass 0.35 m from an obstacle, while the robot&apos;s body reaches about{" "}
          <Tex>{String.raw`r = 0.9\,\text{m}`}</Tex> from its centre. along a straight wall the soft
          cost still pushed the path away, but around a corner the cheapest path cut tight and the
          body clipped the corner.
        </p>

        <NavExplainer
          segment="inflation"
          scrollLength={3}
          label="scroll-driven figure: the robot follows a path that cuts a box's corner and clips it; then the box is grown by the robot's radius r_f = 1.2 m and the new path goes around it, clearing the corner."
        />

        <p id="inf-cspace">
          the fix was to plan in <i>configuration space</i>: grow every obstacle by the
          robot&apos;s footprint radius (a minkowski sum with a disc), then plan for a point.
        </p>
        <Tex block>{String.raw`\mathcal{C}_{obs} = \mathcal{O} \oplus B(r_f) = \{\, p \;:\; \operatorname{dist}(p, \mathcal{O}) \le r_f \,\}`}</Tex>
        <p id="inf-practice">
          if the path&apos;s centre line stays outside <Tex>{String.raw`\mathcal{C}_{obs}`}</Tex>,
          then every point of a disc-shaped robot with radius{" "}
          <Tex>{String.raw`r \le r_f`}</Tex> stays outside the real obstacle. in{" "}
          <a href={file("KALMAN-FILTER_addon", "src/robot/planner/src/planner_node.cpp")} {...ext}><code>planner_node.cpp</code></a>,{" "}
          <code>applyFootprint()</code> stamps a hard-blocked disc of{" "}
          <Tex>{String.raw`r_f = 1.2\,\text{m}`}</Tex> (the 0.9 m body plus margin) around every
          occupied cell, and we dropped the blocking threshold from 65 to 1. growing the obstacles
          by <Tex>{"r_f"}</Tex> is the same as requiring a clear band of radius{" "}
          <Tex>{"r_f"}</Tex> on each side of the path. it only covers what the robot has seen: the
          map starts empty (unknown space counts as free), and an obstacle gets its clearance once
          the lidar picks it up and map memory stores it. three smaller changes made it reliable:
        </p>
        <ul>
          <li>
            after a close pass, the robot&apos;s own cell can end up inside the grown zone, leaving
            the planner with no valid start. <code>clearStartRegion()</code> frees a 0.5 m disc
            around the robot (never real obstacle cells), so it can always plan its way out.
          </li>
          <li>
            pure pursuit steers toward a point a distance{" "}
            <Tex>{String.raw`\ell`}</Tex> down the path with curvature{" "}
            <Tex>{String.raw`\kappa = 2y/\ell^2`}</Tex>, where <Tex>{"y"}</Tex> is that point&apos;s
            sideways offset. a long lookahead makes the robot cut inside corners even when the path
            doesn&apos;t, so we shortened <Tex>{String.raw`\ell`}</Tex> from 1.0 m to 0.4 m.
          </li>
          <li>
            when the heading error is above 0.4 rad, the controller turns on the spot rather than
            arcing into the corner.
          </li>
        </ul>

        <h2 id="dstar">4. why lpa* didn&apos;t work → d* lite</h2>
        <p id="dstar-problem">
          lpa* assumes the start and goal stay fixed while the map changes. in our problem the
          start is the robot, and it moves every control tick.
        </p>
        <p>
          in lpa*, <Tex>{String.raw`g(s)`}</Tex> is the cost <i>from the start</i>. when the start
          moves, every stored <Tex>{"g"}</Tex> value is measured from a place the robot no longer
          is, so none of it can be reused. the only correct option is to reinitialize, which is a*
          from scratch again, so we were back where we started with extra bookkeeping.
        </p>
        <p id="dstar-backward">
          d* lite gets around this by searching backwards, from the goal to the robot, so
        </p>
        <Tex block>{String.raw`g(s) = \text{cost from } s \text{ to the goal}`}</Tex>
        <p>
          the goal doesn&apos;t move, so those values stay valid while the robot drives. with{" "}
          <Tex>{String.raw`\operatorname{rhs}`}</Tex> taken over successors instead of
          predecessors, the goal is the root:
        </p>
        <Tex block>{String.raw`\operatorname{rhs}(s) = \begin{cases} 0 & s = s_{goal} \\ \min_{s' \in \operatorname{succ}(s)} \big( c(s, s') + g(s') \big) & \text{otherwise} \end{cases}`}</Tex>
        <p id="dstar-km">
          the only thing that depends on the robot&apos;s position is the heuristic{" "}
          <Tex>{String.raw`h(s_{start}, s)`}</Tex> inside the queue keys. recomputing every key
          each time the robot moves would be slow, so d* lite keeps a running offset{" "}
          <Tex>{String.raw`k_m`}</Tex> instead:
        </p>
        <Tex block>{String.raw`k(s) = \Big[\, \min\big(g(s), \operatorname{rhs}(s)\big) + h(s_{start}, s) + k_m \;;\; \min\big(g(s), \operatorname{rhs}(s)\big) \,\Big]`}</Tex>
        <Tex block>{String.raw`k_m \leftarrow k_m + h(s_{last}, s_{start}) \quad \text{whenever the robot moves}`}</Tex>
        <p>
          by the triangle inequality the heuristic to any cell can drop by at most{" "}
          <Tex>{String.raw`h(s_{last}, s_{start})`}</Tex> when the robot moves, so adding that to
          new keys keeps old keys in the queue valid lower bounds. stale entries are
          detected and re-pushed when popped. the heuristic is octile distance, which matches the
          8-connected grid exactly:
        </p>
        <Tex block>{String.raw`h(a, b) = \sqrt{2}\,\min(\Delta x, \Delta y) + \big|\Delta x - \Delta y\big|`}</Tex>
        <p id="dstar-path">
          once the search settles, the path is read off greedily from the robot:{" "}
          <Tex>{String.raw`s \leftarrow \arg\min_{s'} \big( c(s, s') + g(s') \big)`}</Tex>, until it
          reaches the goal. in the code (
          <a href={file("KALMAN-FILTER_addon", "src/robot/planner/src/planner_core.cpp")} {...ext}><code>planner_core.cpp</code></a>
          ), <code>key_modifier_</code> is <Tex>{String.raw`k_m`}</Tex>, and{" "}
          <code>applyMapChanges()</code> diffs the new grid against the old one and calls{" "}
          <code>updateVertex()</code> only on cells within 2 of a change. the unit test{" "}
          <code>IncrementallyRepairsPathWhenCorridorChanges</code> moves a gap in a wall between
          replans and checks the path follows it, without rebuilding the search.
        </p>

        <table className={styles.table} id="dstar-compare">
          <thead>
            <tr><th></th><th>a*</th><th>lpa*</th><th>d* lite</th></tr>
          </thead>
          <tbody>
            <tr><td>search direction</td><td>start → goal</td><td>start → goal</td><td>goal → robot</td></tr>
            <tr><td>map changes</td><td>replan from scratch</td><td>repair locally</td><td>repair locally</td></tr>
            <tr><td>robot moves</td><td>replan from scratch</td><td>replan from scratch</td><td>add to <Tex>{String.raw`k_m`}</Tex></td></tr>
          </tbody>
        </table>

        <h2 id="kalman">5. seeing where obstacles are going</h2>
        <p id="kf-model">
          a planner that only knows where an obstacle <i>is</i> keeps planning into where it&apos;s{" "}
          <i>about to be</i>. the{" "}
          <a href={file("KALMAN-FILTER_addon", "src/robot/dynamic_tracker/src/dynamic_tracker_core.cpp")} {...ext}><code>dynamic_tracker</code></a>{" "}
          node clusters lidar points into blobs, then runs a constant-velocity kalman filter on
          each one, separately per axis, with state <Tex>{String.raw`\mathbf{x} = [\,p \;\; v\,]^\top`}</Tex>:
        </p>
        <Tex block>{String.raw`\mathbf{x}_{k+1} = F\mathbf{x}_k, \quad F = \begin{bmatrix} 1 & \Delta t \\ 0 & 1 \end{bmatrix}, \quad P_{k+1} = F P_k F^\top + q \begin{bmatrix} \tfrac{\Delta t^4}{4} & \tfrac{\Delta t^3}{2} \\[2pt] \tfrac{\Delta t^3}{2} & \Delta t^2 \end{bmatrix}`}</Tex>
        <p id="kf-update">
          the noise term models random acceleration with strength{" "}
          <Tex>{String.raw`q = 0.6`}</Tex>. each new detection <Tex>{"z"}</Tex> measures position
          only (<Tex>{String.raw`H = [\,1 \;\; 0\,]`}</Tex>, noise{" "}
          <Tex>{String.raw`\sigma = 0.12\,\text{m}`}</Tex>), so the update simplifies to
        </p>
        <Tex block>{String.raw`S = P_{00} + \sigma^2, \qquad K = \frac{1}{S}\begin{bmatrix} P_{00} \\ P_{01} \end{bmatrix}, \qquad \mathbf{x} \leftarrow \mathbf{x} + K\,(z - p)`}</Tex>
        <p id="kf-zones">
          nothing measures the velocity directly. the filter infers it through{" "}
          <Tex>{String.raw`P_{01}`}</Tex>, the correlation between position and velocity error.
          a track counts as moving once its speed passes 0.2 m/s on two updates. its predicted
          positions over the next 3 s, every 0.2 s, are stamped into a dynamic costmap as discs
          of radius
        </p>
        <Tex block>{String.raw`\rho(t) = r_{obs} + r_{robot} + 0.2 + \min\!\left(0.5,\; \sqrt{\sigma_x^2 + \sigma_y^2 + t^2\left(\sigma_{v_x}^2 + \sigma_{v_y}^2\right)}\right)`}</Tex>
        <p id="kf-merge">
          the less certain the filter is, and the further ahead it predicts, the wider the zone.
          the planner merges this layer into the
          footprint-grown map with a cell-wise <Tex>{String.raw`\max`}</Tex>, and d* lite repairs
          the path around it. if the predicted zone blocks every route, the planner falls back
          to a path on the static map and leaves the timing to the controller.
        </p>

        <h2 id="waiting">6. waiting when a collision is coming</h2>
        <p id="wait-rollout">
          even a clear path can be crossed by an obstacle right as the robot gets there, so before
          every command the controller (
          <a href={file("KALMAN-FILTER_addon", "src/robot/control/src/control_core.cpp")} {...ext}><code>control_core.cpp</code></a>
          ) plays the next 4 s forward and checks it against the kalman predictions. for a
          command <Tex>{String.raw`u = (v, \omega)`}</Tex>, the robot follows a unicycle model:
        </p>
        <Tex block>{String.raw`\begin{aligned} x(t + \Delta t) &= x + \tfrac{v}{\omega}\big(\sin(\theta + \omega\Delta t) - \sin\theta\big) \\ y(t + \Delta t) &= y + \tfrac{v}{\omega}\big(\cos\theta - \cos(\theta + \omega\Delta t)\big) \\ \theta(t + \Delta t) &= \theta + \omega\Delta t \end{aligned}`}</Tex>
        <p id="wait-clearance">
          (a straight line when <Tex>{String.raw`\omega = 0`}</Tex>), stepped every 0.05 s. at
          each step, each obstacle sits where its kalman track predicts at that same time,
          interpolated along the predicted points. the robot&apos;s body is a 2.0 m × 1.4 m box,
          and the clearance of a command is the closest the box gets to any obstacle over the
          whole horizon:
        </p>
        <Tex block>{String.raw`C(u) = \min_{t \in [0,\, 4\,\text{s}]} \;\min_{j} \Big( \operatorname{dist}\big(\hat{p}_j(t),\, \text{body}(t)\big) - r_j - 0.2 \Big)`}</Tex>
        <p id="wait-scoring">
          if the normal pure-pursuit command keeps <Tex>{String.raw`C > 0.35\,\text{m}`}</Tex>, the
          robot just follows the path. if not, it tries a grid of alternatives: speeds{" "}
          <Tex>{String.raw`v \in \{1.0, 0.65, 0.3, 0, -0.25\}`}</Tex> m/s times turn rates{" "}
          <Tex>{String.raw`\omega \in \{0, \pm0.2, \pm0.4, \pm0.65, \pm1.0, \pm1.5\}`}</Tex> rad/s.
          any command with <Tex>{String.raw`C \le 0`}</Tex> is thrown out, and the rest are scored:
        </p>
        <Tex block>{String.raw`J(u) = 1.5\,\Delta d_{goal} + 0.6\min(C, 2) - 0.15|\omega| - 0.25|\omega - \omega_{prev}| - 0.5\,[\text{turn flips}] - 0.5\,[v < 0]`}</Tex>
        <p id="wait-yield">
          where <Tex>{String.raw`\Delta d_{goal}`}</Tex> is how much closer to a point further
          along the path the command would get. when an obstacle is about to cross in front,
          every forward command either collides or scores worse than standing still, so the
          winner is <Tex>{String.raw`(v, \omega) = (0, 0)`}</Tex>. the controller reports that
          as <code>YIELD</code>: the robot waits, the obstacle passes, the forward commands become
          safe again, and it carries on. if a sidestep is better it picks that instead (
          <code>AVOID</code>), and if nothing is safe at all it stops (<code>NO_SAFE_MOTION</code>).
        </p>

        <figure className={styles.figure} id="wait-demo">
          <video className={styles.video} src="/projects/wato-moving-avoid.mp4" autoPlay muted loop playsInline preload="metadata" />
          <figcaption>
            the full stack in the simulator (foxglove 3d view). the dark ovals are the
            kalman-predicted zones around the moving obstacles, and the planned path (yellow)
            bends around them as the robot drives to each goal.
          </figcaption>
        </figure>

        <h2 id="takeaways">takeaways</h2>
        <ul>
          <li>pick the planner for what changes. incremental search handles map changes, and searching back from the goal also handles a moving start.</li>
          <li>a point planner is only as safe as its obstacle inflation. we grew obstacles by the real footprint, since the soft cost alone let paths cut corners.</li>
          <li>a long lookahead let the controller cut corners on a good path, so we tuned lookahead together with inflation.</li>
          <li>the planner can&apos;t handle timing. the controller&apos;s 4 s rollout does, and when an obstacle is about to cross, waiting scores best.</li>
        </ul>

        <div className={styles.links}>
          <a href={repo} {...ext}>repo ↗</a>
          <a href={foxglove} {...ext}>asd_foxglove_submission ↗</a>
          <a href={kalman} {...ext}>KALMAN-FILTER_addon ↗</a>
          <a href="#top">back to top ↑</a>
        </div>
      </article>
      </ScrollReveal>
    </main>
  );
}
