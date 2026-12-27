import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import { Tex } from "@/components/tex";
import styles from "../blog.module.css";

export const metadata = {
  title: "SPLIT-V — gurshaan gill",
  description:
    "SPLIT-V: Learning Spatio-Temporal Split-or-Reuse Policies for Efficient Video Transformers. A learned video tokenizer that reuses, coarsens or splits every region, trained with PPO.",
};

const repo = "https://github.com/gurshh-rain/split-v";
const paper = "/projects/split-v.pdf";
const ext = { target: "_blank", rel: "noreferrer" } as const;

/** the three per-region actions, set in small caps as in the paper */
const Reuse = () => <span style={{ fontVariant: "small-caps" }}>reuse</span>;
const Coarse = () => <span style={{ fontVariant: "small-caps" }}>coarse</span>;
const Split = () => <span style={{ fontVariant: "small-caps" }}>split</span>;

/** a figure from the paper, with its caption */
function Fig({ n, alt, children }: { n: number; alt: string; children: React.ReactNode }) {
  return (
    <figure className={styles.figure} id={`fig-${n}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static figure exported from the paper */}
      <img src={`/projects/split-v/fig${n}.jpg`} alt={alt} loading="lazy" style={{ background: "#fff" }} />
      <figcaption>
        <strong>Figure {n}.</strong> {children}
      </figcaption>
    </figure>
  );
}

export default function SplitVPost() {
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
          <h1 className={styles.title}>
            SPLIT-V: Learning Spatio-Temporal Split-or-Reuse Policies for Efficient Video Transformers
          </h1>
          <p className={styles.meta}>
            <span>Gurshaan Gill</span>
            <span>
              <a href={paper} {...ext}>paper (pdf) ↗</a>
            </span>
            <span>
              <a href={repo} {...ext}>code ↗</a>
            </span>
            <span className={styles.credit}><b>still running tests on better gpu</b></span>
          </p>

          <video
            className={styles.video}
            src="/projects/split-v.mp4"
            // match the recording (1600×486) so there are no letterbox bars
            style={{ aspectRatio: "1600 / 486" }}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
          <p style={{ fontStyle: "italic", color: "var(--muted)" }}>
            The demo: five methods side by side on one video, each set to the same mean token count
            (608 tokens, 39% of 1,568). Faded regions carry no new token, a single square is one
            coarse token, a 2×2 grid is four fine tokens.
          </p>

          <h2>Abstract</h2>
          <p>
            For every block, a video codec decides whether to skip it, code it as one large block, or
            split it into small ones, trading distortion against rate. A video transformer spends one
            token per 2×16×16 tubelet whether or not anything changed. SPLIT-V gives a video ViT a
            learned version of the codec&apos;s decision. A 0.42M-parameter recurrent policy walks the
            two-frame slots of a clip and, for every 32×32 region, <strong>reuses</strong> its earlier
            tokens at no cost, encodes it as one <strong>coarse</strong> token, or{" "}
            <strong>splits</strong> it into four fine tokens. It is trained with PPO under a Lagrangian
            token budget, rewarded by the KL divergence to the backbone&apos;s own all-token
            prediction, and at test time one calibrated cost knob sets the budget. On UCF101 with a
            VideoMAE ViT-S, SPLIT-V beats Run-Length Tokenization (RLT) at matched budgets by +0.46
            points averaged over the accuracy–token curve (95% CI [+0.24, +0.71], three seeds) and by
            up to +1.66 points at 24% of the tokens, and it beats per-frame learned splitting by +0.33
            [+0.08, +0.58]. Controlled variants credit reinforcement learning: imitating a heuristic
            does not beat RLT, while PPO from scratch does. Without the reuse action the policy loses
            0.43 points and its lead over both baselines. When the camera moves, RLT spends 2.3 times
            as many tokens; SPLIT-V matches its accuracy there with 16% fewer, though its gains are
            largest on still-camera clips.
          </p>

          <h2>1. Introduction</h2>
          <p>
            Video codecs spend their bits unevenly. H.264 and HEVC [Sullivan et al., 2012, Wiegand et
            al., 2003] decide, for every block of every frame, whether to skip it and copy the
            matching block of a reference frame, to code it as one large block, or to partition it
            into smaller blocks. The encoder picks the mode that minimizes distortion plus a Lagrange
            multiplier times the bits the mode costs [Sullivan and Wiegand, 1998]. Static background
            ends up nearly free, flat regions get large blocks, and the bits go to moving and
            detailed content.
          </p>

          <Fig n={1} alt="two UCF101 clips, PlayingPiano and PoleVault, tokenized by SPLIT-V and RLT across 8 time slots">
            SPLIT-V vs RLT on two UCF101 test clips at a matched budget. Each column is one of the 8
            time slots (2 frames each). Faded regions carry no new token (the earlier token is
            reused); yellow squares are single coarse 32×32 tokens; white grids are four fine 16×16
            tokens. Top: a nearly static clip (PlayingPiano). Both methods reuse almost everything
            after slot 1, but SPLIT-V encodes slot 1 mostly with coarse tokens and later re-encodes
            only the regions around the keyboard: 141 tokens against RLT&apos;s 197. Bottom: a clip
            with large camera and subject motion (PoleVault). SPLIT-V codes the plain sky coarsely and
            reuses or coarsens much of the last slots, which RLT keeps at full resolution: 863 tokens
            against 1,196.
          </Fig>

          <p>
            Video transformers spend their tokens evenly. ViViT, TimeSformer and VideoMAE [Arnab et
            al., 2021, Bertasius et al., 2021, Tong et al., 2022] cut a clip into fixed-size tubelets
            and embed each one as a token. A 16-frame clip at 224×224 with 2×16×16 tubelets gives
            1,568 tokens, the same number for a clip of a wall as for a clip of a gymnast, and the
            cost of attention grows with the square of that number. The tokenizer has none of the
            codec&apos;s three modes.
          </p>
          <p>
            Work on efficient video models has recovered parts of them. Compressed-domain recognition
            reads the codec&apos;s motion vectors and residuals directly [Wu et al., 2018a].
            Skip-convolutions [Habibian et al., 2021] and Eventful Transformers [Dutson et al., 2023]
            recompute features only where something changed, which saves compute inside the network
            but still embeds every tubelet. RLT [Choudhury et al., 2024] brings the skip mode to the
            tokenizer: a tubelet that differs from the previous one by less than a pixel threshold is
            dropped, and the earlier token&apos;s run length is extended. Block-size choices exist only
            for images, where APT [Choudhury et al., 2026] sets patch sizes by local entropy and SPLIT
            [Gupta et al., 2026] learns which patches to refine with reinforcement learning. No video
            tokenizer chooses between all three modes, and the one that skips does so with a fixed
            threshold (Table 1).
          </p>

          <table className={styles.table}>
            <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
              <strong>Table 1.</strong> Per-region modes in codecs and tokenizers.
            </caption>
            <thead>
              <tr><th></th><th>Skip</th><th>Coarse</th><th>Fine</th><th>Mode chosen by</th></tr>
            </thead>
            <tbody>
              <tr><td>H.264 / HEVC codecs</td><td>✓</td><td>✓</td><td>✓</td><td>rate–distortion search</td></tr>
              <tr><td>Uniform tubelets (VideoMAE)</td><td>–</td><td>–</td><td>✓</td><td>fixed grid</td></tr>
              <tr><td>RLT (video)</td><td>✓</td><td>–</td><td>✓</td><td>pixel-difference threshold</td></tr>
              <tr><td>APT (images)</td><td>–</td><td>✓</td><td>✓</td><td>local entropy</td></tr>
              <tr><td>SPLIT (images)</td><td>–</td><td>✓</td><td>✓</td><td>learned policy (PPO)</td></tr>
              <tr><td><strong>SPLIT-V (video)</strong></td><td>✓</td><td>✓</td><td>✓</td><td><strong>learned, with memory (PPO)</strong></td></tr>
            </tbody>
          </table>

          <p>
            We propose SPLIT-V, a tokenizer that learns the codec&apos;s decision for a video ViT. A
            small recurrent policy walks the 8 two-frame slots of a clip and, for every 32×32 region,
            picks one of three actions: <Reuse /> the tokens the region already holds (0 new tokens,
            the counterpart of a skipped block), encode it as one <Coarse /> token (1 token), or{" "}
            <Split /> it into four fine tokens (4 tokens). Its inputs are features from a one-block
            coarse pass, how those features changed, and its own earlier actions for the region, which
            play the part of a codec&apos;s reference state. The decisions are discrete and
            sequential, and their effect is known only once the backbone has seen the whole clip, so
            we train the policy with PPO [Schulman et al., 2017] against a Lagrangian token budget, the
            analogue of the codec&apos;s rate term (Figures 1 and 2).
          </p>
          <p>
            Two choices make the policy train and deploy well. The first is the reward. Our backbone
            is about 99.5% correct on its own training clips, so the label&apos;s cross-entropy hardly
            moves between tokenizations and gives PPO little to learn from. We reward agreement with
            the backbone&apos;s all-token prediction instead (a temperature-2 KL divergence), which
            still registers what a tokenization loses when the label is right. The second is
            deployment. The budget constraint holds for <em>sampled</em> actions, and the
            deterministic policy can land far from it, so at test time we subtract a cost knob μ times
            each action&apos;s token count from its log-probability and calibrate μ on training clips.
            A policy trained at 40% of the tokens then covers 23% to 90%.
          </p>
          <p>Our contributions:</p>
          <ul>
            <li>
              <strong>SPLIT-V</strong>, to our knowledge the first video tokenizer that learns
              per-region reuse, coarse and split decisions over time with reinforcement learning,
              bringing a codec&apos;s three block modes to the input of a video ViT.
            </li>
            <li>
              A distillation reward that keeps RL informative when the backbone is near-perfect on its
              training data, and a calibrated cost knob that turns one trained policy into a full
              accuracy–token curve.
            </li>
            <li>
              A controlled evaluation on UCF101 [Soomro et al., 2012]: budgets set on training clips
              only, three seeds, paired bootstrap confidence intervals, and variants that isolate RL
              from imitation, the reward, and token placement. SPLIT-V beats RLT by +0.46 points and
              per-frame learned splitting by +0.33 points over the curve, with gains of up to +1.66
              points at low budgets.
            </li>
          </ul>

          <h2>2. Related work</h2>
          <p>
            <strong>Temporal redundancy in video models.</strong> Several lines of work avoid
            recomputing what did not change. CoViAR [Wu et al., 2018a] learns from the motion vectors
            and residuals of compressed video. Recurrent residual modules [Pan et al., 2018],
            skip-convolutions [Habibian et al., 2021] and Eventful Transformers [Dutson et al., 2023]
            update features only where the input or the activations changed, using thresholds or
            small gates, and every frame is still embedded. Token selection [Wang et al., 2022] and
            training-free token merging [Choi et al., 2024] shorten the sequence inside video
            transformers, and the same problem is now studied for video-language models [Li et al.,
            2026, Zhang et al., 2026]. RLT [Choudhury et al., 2024] removes repeated tubelets before
            the backbone and encodes their run lengths; we use its static test as a baseline and its
            length embedding for reused regions. SPLIT-V also decides before the backbone, so a reused
            region is never embedded or attended to, and unlike a threshold rule it can coarsen a
            region that changes.
          </p>
          <p>
            <strong>Adaptive spatial resolution.</strong> FlexiViT [Beyer et al., 2023] trains one ViT
            [Dosovitskiy et al., 2021] for many patch sizes. APT [Choudhury et al., 2026] mixes patch
            sizes within an image by local entropy and merges sub-patch embeddings with a
            zero-initialized MLP so that a pretrained ViT accepts them; we use this embedding for{" "}
            <Coarse /> tokens. SPLIT [Gupta et al., 2026] learns the split decisions with PPO and a
            Lagrangian budget, and our training objective follows it. In video, TokenLearner [Ryoo et
            al., 2021] learns a few pooled tokens per frame, AdaFrame [Wu et al., 2019], AR-Net [Meng
            et al., 2020] and FrameExit [Ghodrati et al., 2021] choose frames or a resolution per
            frame, and AdaFocus [Wang et al., 2021, 2025] uses RL to choose one crop per frame. These
            methods act on whole frames or single crops; SPLIT-V acts per region and per time slot.
          </p>
          <p>
            <strong>Learning where to compute.</strong> Casting computation as a sequence of discrete
            choices trained with policy gradients goes back to recurrent attention models [Mnih et
            al., 2014] and conditional computation [Bengio et al., 2015]; BlockDrop [Wu et al., 2018b]
            applies it to skipping residual blocks, and Han et al. [2022] survey such dynamic
            networks. Compute budgets are usually enforced through a Lagrangian on the expected cost
            [Altman, 1999, Tessler et al., 2019], which in video coding is the classic rate–distortion
            trade-off [Sullivan and Wiegand, 1998].
          </p>

          <h2>3. Method</h2>
          <Fig n={2} alt="pipeline: video clip, coarse pass, recurrent policy, mixed tokens, frozen VideoMAE ViT-S, with the PPO reward fed back to the policy">
            Overview of SPLIT-V. A clip is cut into 8 two-frame slots of 49 coarse regions. A
            one-block coarse pass gives cheap features for every region. The policy walks the slots in
            order and, for every region, chooses <Reuse /> (keep the tokens the region already holds;
            no new token), <Coarse /> (one 32×32 token) or <Split /> (four 16×16 tokens), conditioned
            on what it did before. The mixed token set goes into the frozen backbone. During training,
            the distance between the backbone&apos;s prediction and its own all-token prediction, plus
            a Lagrangian token cost, is the PPO reward.
          </Fig>

          <h3>3.1 Tokens, regions and actions</h3>
          <p>
            A clip <Tex>{"x"}</Tex> has 16 frames of 224×224 pixels. The backbone, VideoMAE ViT-S
            [Tong et al., 2022], embeds 2×16×16 tubelets, giving <Tex>{"S=8"}</Tex> time slots of
            14×14 fine tokens, <Tex>{String.raw`N_{\text{full}} = 1568`}</Tex> in total. We group the
            fine tokens of each slot into <Tex>{"R=49"}</Tex> regions of 2×2 tubelets (2×32×32
            pixels). For every slot <Tex>{"s"}</Tex> and region <Tex>{"r"}</Tex> the policy picks an
            action
          </p>
          <Tex block>
            {String.raw`a_{s,r} \in \{\text{reuse}, \text{coarse}, \text{split}\}, \qquad c(\text{reuse})=0,\; c(\text{coarse})=1,\; c(\text{split})=4`}
          </Tex>
          <p>
            and the clip uses <Tex>{String.raw`N(a)=\sum_{s,r} c(a_{s,r})`}</Tex> tokens. <Coarse />{" "}
            embeds the region as one token with APT&apos;s multi-scale embedding [Choudhury et al.,
            2026]: the resized patch embedding plus a zero-initialized MLP over the four sub-patch
            embeddings, with the position embedding averaged over the region. <Split /> keeps the four
            fine tokens. <Reuse /> adds nothing: the tokens the region already holds stand for slot{" "}
            <Tex>{"s"}</Tex> as well, and their run length grows by one, encoded with RLT&apos;s
            learnable length embedding [Choudhury et al., 2024]. <Reuse /> is not allowed in the first
            slot. Because every token in VideoMAE attends to every other, re-attending to a cached copy
            of a token would save no compute; <Reuse /> therefore removes the token, which is the
            &ldquo;true run-length&rdquo; form of reuse. The backbone pools tokens with a mean weighted
            by the number of (slot, cell) pairs each token stands for, so an all-fine clip is pooled
            exactly as in the original model.
          </p>

          <h3>3.2 Policy network</h3>
          <p>
            The policy (0.42M parameters, width 128) walks the slots in order. For every region it
            builds a static embedding from (i) the coarse-pass features: the region&apos;s coarse token
            after the first frozen ViT block, run on that slot&apos;s 49 coarse tokens alone; (ii)
            their change since the previous slot; (iii) SPLIT&apos;s cosine dissimilarity between the
            coarse token and its four sub-patch tokens [Gupta et al., 2026]; (iv) RLT&apos;s four
            pixel-change scores (log); and (v) the slot index. It adds a dynamic embedding of its own
            history: the previous action, the kind of token the region currently holds (coarse or
            split), that token&apos;s age in slots, and how much the coarse features changed since the
            slot the token came from (its staleness). One transformer layer mixes the 49 regions of
            the slot, a GRU cell per region [Cho et al., 2014] carries memory to the next slot, and a
            small head outputs three logits. The factorized policy treats regions as agents with a
            shared reward, as in multi-agent PPO [Yu et al., 2022]. Selection costs 1.71 GFLOPs per
            clip, 1.5% of a full forward pass (114.8 GFLOPs), and is included in every GFLOP figure we
            report.
          </p>

          <h3>3.3 Training</h3>
          <p>
            <strong>Stage A: backbone adaptation.</strong> Starting from the Kinetics-400 fine-tuned
            VideoMAE ViT-S, we fine-tune the backbone with a new classification head on randomly
            sampled tokenizations (random coarse/split patterns, random dropped regions, and random
            dropped fine tokens), so that no selection rule is favoured. The backbone is then frozen.
          </p>
          <p>
            <strong>Stage B: constrained policy optimization.</strong> The policy should leave the
            backbone&apos;s prediction intact while using at most a fraction <Tex>{String.raw`\rho`}</Tex>{" "}
            of the tokens in expectation. We relax this constraint with a Lagrange multiplier [Altman,
            1999, Tessler et al., 2019], the same step a codec takes when it minimizes distortion plus{" "}
            <Tex>{String.raw`\lambda`}</Tex> times rate [Sullivan and Wiegand, 1998], and use the
            per-clip cost of SPLIT [Gupta et al., 2026], normalized by <Tex>{String.raw`1+\lambda`}</Tex>:
          </p>
          <Tex block>{String.raw`C(x,a;\lambda) = \frac{D(x,a) + \lambda\, N(a)/N_{\text{full}}}{1+\lambda}`}</Tex>
          <p>
            For every clip we draw <Tex>{"K=4"}</Tex> action sequences and score each against the mean
            cost of the other three,{" "}
            <Tex>{String.raw`\hat A_k = -\big(C_k - \tfrac{1}{K-1}\sum_{j\ne k} C_j\big)`}</Tex>, a
            leave-one-out baseline [Kool et al., 2019]; the scores are then standardized over the
            batch. The clipped PPO objective [Schulman et al., 2017] uses one probability ratio per
            (slot, region), all sharing the clip&apos;s advantage, plus an entropy bonus. Actions are
            drawn from <Tex>{String.raw`(1-\epsilon)\pi_\theta + \epsilon\,\text{uniform}`}</Tex> with{" "}
            <Tex>{String.raw`\epsilon=0.05`}</Tex>, so no action&apos;s probability collapses to zero.
            After each batch, dual ascent moves the multiplier toward the budget:{" "}
            <Tex>{String.raw`\lambda \leftarrow [\lambda + \eta_\lambda(\bar N/N_{\text{full}} - \rho)]_+`}</Tex>.
          </p>
          <p>
            <strong>Distillation reward.</strong> SPLIT uses the label&apos;s cross-entropy as{" "}
            <Tex>{"D"}</Tex>. On UCF101 our backbone is about 99.5% correct on training clips, so that
            cross-entropy barely varies between tokenizations, and PPO learned to coarsen rather than
            reuse. We instead use the divergence from the backbone&apos;s own prediction with all
            tokens, softened at temperature <Tex>{"T=2"}</Tex> [Hinton et al., 2015]:
          </p>
          <Tex block>
            {String.raw`D(x,a) = T^2\,\mathrm{KL}\big(\mathrm{softmax}(f(x;\text{all})/T)\;\big\|\;\mathrm{softmax}(f(x;a)/T)\big)`}
          </Tex>
          <p>It needs one extra forward pass with all tokens per clip and no labels.</p>
          <p>
            <strong>Warm-start.</strong> Before PPO, the policy spends one epoch imitating a heuristic
            with a teacher-forced cross-entropy loss, a warm-start we take from SPLIT. The heuristic
            picks <Reuse /> where RLT&apos;s test finds all four tubelets of a region static
            (threshold 0.2), then <Split /> for the changed regions with the highest cosine
            dissimilarity until the clip reaches <Tex>{String.raw`\rho N_{\text{full}}`}</Tex> tokens,
            and <Coarse /> for the rest. Section 4.3 shows that the final accuracy does not depend on
            this step.
          </p>

          <h3>3.4 Deployment with a calibrated cost knob</h3>
          <p>
            PPO controls the expected budget of sampled actions, not that of the deterministic policy;
            for a per-frame policy we found that the mode can sit far from the trained budget. At test
            time SPLIT-V takes
          </p>
          <Tex block>{String.raw`a_{s,r} = \arg\max_{a}\;\big[\log \pi_\theta(a \mid \cdot) - \mu\, c(a)\big]`}</Tex>
          <p>
            and sets the single scalar <Tex>{String.raw`\mu`}</Tex> by bisection so that the mean token
            count on 512 <em>training</em> clips equals the target budget. A policy trained at{" "}
            <Tex>{String.raw`\rho=0.4`}</Tex> covers 23–90% of the tokens this way. Every budget in this
            paper is set on training clips; no test clip is used to choose <Tex>{String.raw`\mu`}</Tex>.
          </p>

          <h2>4. Experiments</h2>
          <h3>4.1 Setup</h3>
          <p>
            <strong>Data and backbone.</strong> UCF101 [Soomro et al., 2012], split 1: 9,537 training
            and 3,783 test clips. One centre clip of 16 frames at stride 4 and one centre crop per
            video. The backbone is VideoMAE ViT-S [Tong et al., 2022] fine-tuned on Kinetics-400,
            adapted by Stage A for 3 epochs (88 min). With all 1,568 tokens it scores 95.35% top-1;
            with all 392 coarse tokens, 90.91%.
          </p>
          <p>
            <strong>Baselines.</strong> All baselines use the same Stage A backbone, so no method has a
            backbone tuned to its own token patterns. <strong>RLT</strong> [Choudhury et al., 2024]: the
            official static-tubelet test at thresholds <Tex>{String.raw`\tau \in \{0.025, \dots, 0.8\}`}</Tex>.{" "}
            <strong>Per-frame SPLIT</strong>: SPLIT&apos;s policy [Gupta et al., 2026] retrained on this
            backbone and applied to each slot independently, splitting its top-<Tex>{"k"}</Tex> regions
            per slot (<Tex>{"392+24k"}</Tex> tokens) with the same one-block coarse pass; it cannot reuse
            and never sees another slot. We also report uniform coarse and fine grids, random and
            entropy (APT-style) splitting, a combined RLT + entropy heuristic, and SPLIT-V&apos;s own
            warm-start heuristic.
          </p>
          <p>
            <strong>Matched budgets.</strong> RLT&apos;s and per-frame SPLIT&apos;s token counts are set
            by their own thresholds. For each RLT threshold we measure RLT&apos;s mean token count on
            512 training clips and calibrate SPLIT-V&apos;s <Tex>{String.raw`\mu`}</Tex> to that count on
            the same clips; on the test set SPLIT-V then uses 1–3% <em>fewer</em> tokens than RLT in
            every pair. A second calibration matches per-frame SPLIT&apos;s fixed budgets (
            <Tex>{String.raw`k = 6, \dots, 42`}</Tex>); on the test set SPLIT-V then uses 0.4–2.2% more
            tokens, worth at most about 0.05 points at the slope of either curve.
          </p>
          <p>
            <strong>Statistics.</strong> We train three seeds of every variant. For each test clip,
            correctness is averaged over seeds (and, for curve-level tests, over the seven budgets),
            and a paired bootstrap over the 3,783 clips (2,000 resamples) gives a 95% confidence
            interval [Efron and Tibshirani, 1993]. The CIs cover clip sampling; we report each
            seed&apos;s gap separately, and seeds differ by at most 0.48 points of gap at any budget.
          </p>
          <p>
            <strong>Training details.</strong> Batch of 8 clips, 1 warm-start epoch and 3 PPO epochs at{" "}
            <Tex>{String.raw`\rho=0.4`}</Tex> (about 25 minutes per policy). All experiments, including
            Stage A, ran on a single Apple M5 laptop GPU (PyTorch MPS, bf16).
          </p>

          <h3>4.2 Main results: SPLIT-V vs RLT and per-frame SPLIT</h3>
          <Fig n={3} alt="top-1 accuracy against tokens per clip and against GFLOPs per clip for SPLIT-V, RLT, per-frame SPLIT and entropy split">
            Accuracy–cost trade-off on UCF101. Top-1 accuracy on the 3,783 test clips against tokens
            per clip (left) and GFLOPs per clip with selection included (right). SPLIT-V is the mean of
            three seeds (shaded: range over seeds); its cost knob is calibrated on training clips to
            RLT&apos;s token counts. Dashed: all 1,568 tokens (95.35%). SPLIT-V is above RLT at low
            budgets (93.22% vs 91.57% at about 370 tokens) and level with it once accuracy saturates.
          </Fig>

          <div style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
                <strong>Table 2.</strong> SPLIT-V vs RLT at matched token budgets (UCF101 split 1, 3,783
                test clips). Accuracy is the mean of three seeds (range in parentheses); gaps are paired
                over clips with 95% bootstrap CIs, bold where the CI excludes 0.
              </caption>
              <thead>
                <tr>
                  <th>RLT τ</th><th>Tokens RLT</th><th>Tokens SPLIT-V</th><th>Top-1 RLT</th>
                  <th>Top-1 SPLIT-V (seed range)</th><th>Gap [95% CI]</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>full (1568)</td><td>1568</td><td>–</td><td>95.35</td><td>–</td><td></td></tr>
                <tr><td>0.8</td><td>372</td><td>367</td><td>91.57</td><td>93.22 (93.05–93.44)</td><td><strong>+1.66</strong> [+0.99, +2.36]</td></tr>
                <tr><td>0.6</td><td>468</td><td>457</td><td>93.07</td><td>94.14 (93.92–94.32)</td><td><strong>+1.07</strong> [+0.54, +1.67]</td></tr>
                <tr><td>0.4</td><td>610</td><td>593</td><td>94.26</td><td>94.58 (94.53–94.63)</td><td>+0.32 [−0.14, +0.80]</td></tr>
                <tr><td>0.2</td><td>838</td><td>815</td><td>95.00</td><td>95.12 (94.95–95.35)</td><td>+0.11 [−0.22, +0.48]</td></tr>
                <tr><td>0.1</td><td>1029</td><td>1006</td><td>95.45</td><td>95.41 (95.19–95.61)</td><td>−0.04 [−0.31, +0.21]</td></tr>
                <tr><td>0.05</td><td>1190</td><td>1173</td><td>95.40</td><td>95.37 (95.35–95.37)</td><td>−0.04 [−0.26, +0.18]</td></tr>
                <tr><td>0.025</td><td>1326</td><td>1310</td><td>95.19</td><td>95.36 (95.32–95.43)</td><td>+0.17 [−0.04, +0.39]</td></tr>
                <tr><td colSpan={5}><strong>Over the curve</strong> (correctness averaged over the 7 budgets)</td><td><strong>+0.46</strong> [+0.24, +0.71]</td></tr>
              </tbody>
            </table>
          </div>

          <p>
            <strong>Against RLT.</strong> Table 2 and Figure 3 compare SPLIT-V with RLT at RLT&apos;s own
            budgets. Over the whole curve SPLIT-V is ahead by +0.46 points ([+0.24, +0.71]), and every
            seed is ahead on its own. The gain is concentrated where UCF101 is not saturated: +1.66
            points at 24% of the tokens and +1.07 at 30%, where each seed is ahead by 0.85 to 1.88
            points. From about half the tokens up, both methods are within 0.35 points of the
            all-token accuracy and they tie; RLT at τ = 0.1 even scores above all tokens (95.45 vs
            95.35), so there is little left to gain. The pattern is the same at equal compute
            (Section 4.5).
          </p>
          <p>
            <strong>Against per-frame SPLIT.</strong> Calibrated to per-frame SPLIT&apos;s fixed
            budgets, SPLIT-V is ahead by +0.33 points over the curve ([+0.08, +0.58]; per seed +0.40,
            +0.30, +0.30, each with a CI above 0). The gap is +0.52 to +0.64 at 34%, 53% and 62% of the
            tokens and closes at 80–90% (Figure 4, right). Much of this gap comes from the <Reuse />{" "}
            action itself: the warm-start heuristic, which also reuses, is already 0.76 points above
            per-frame SPLIT at the lowest budget. Removing <Reuse /> from SPLIT-V confirms it: without{" "}
            <Reuse />, SPLIT-V only ties per-frame SPLIT (Section 4.4).
          </p>

          <Fig n={4} alt="paired accuracy gaps with 95% confidence intervals: SPLIT-V minus RLT and SPLIT-V minus per-frame SPLIT at each budget">
            Paired accuracy gaps at matched budgets. Left: SPLIT-V minus RLT at each RLT threshold.
            Right: SPLIT-V minus per-frame SPLIT at each of its fixed budgets. Points average per-clip
            correctness over three seeds; bars are 95% paired-bootstrap CIs over the 3,783 test clips;
            filled points exclude zero; gray ticks are individual seeds.
          </Fig>

          <h3>4.3 Crediting reinforcement learning</h3>
          <p>
            SPLIT-V is warm-started by imitating a heuristic, so its gain could come from the imitation
            rather than from RL. We train three seeds each of two variants with the same budget and
            reward: <em>warm-start only</em> (imitation, no PPO) and <em>RL only</em> (PPO from a random
            initialization, no imitation), plus RL only with the label reward (one seed). Figures 5 and
            6 summarize the curve-level tests.
          </p>

          <Fig n={5} alt="forest plot of accuracy gaps averaged over budgets for SPLIT-V against baselines and training variants">
            Where the gain comes from. Accuracy gaps averaged over the seven matched budgets, with 95%
            paired-bootstrap CIs over test clips (three seeds averaged unless marked). PPO adds +0.25
            points over the same policy trained by imitation only; RL alone, from a random policy,
            beats RLT (+0.37), while imitation alone does not (+0.22, CI includes 0). The distillation
            reward beats the label reward by +0.31 when RL starts from scratch. The learned placement
            beats the same actions at random positions by +0.71 (seed 0).
          </Fig>

          <Fig n={6} alt="gap to RLT at each RLT budget for SPLIT-V, RL only, warm-start only and the warm-start heuristic">
            Learning matters most at low budgets. Gap to RLT at RLT&apos;s budgets (seed means). The
            heuristic is shown only where its token count is within 10% of RLT&apos;s.
          </Fig>

          <table className={styles.table}>
            <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
              <strong>Table 3.</strong> Gap to RLT by training variant (points, seed means). WS only:
              warm-start (imitation) without PPO; heur.: the imitated heuristic, which cannot reach
              budgets above about 1,000 tokens.
            </caption>
            <thead>
              <tr><th>RLT τ (tokens)</th><th>SPLIT-V</th><th>RL only</th><th>WS only</th><th>heur.</th></tr>
            </thead>
            <tbody>
              <tr><td>0.8 (372)</td><td><strong>+1.66</strong></td><td>+1.58</td><td>+0.83</td><td>+0.85</td></tr>
              <tr><td>0.6 (468)</td><td><strong>+1.07</strong></td><td>+0.71</td><td>+0.36</td><td>+0.16</td></tr>
              <tr><td>0.4 (610)</td><td><strong>+0.32</strong></td><td>+0.23</td><td>+0.03</td><td>+0.29</td></tr>
              <tr><td>0.2 (838)</td><td>+0.11</td><td>+0.13</td><td>+0.17</td><td>+0.19</td></tr>
              <tr><td>0.1 (1029)</td><td>−0.04</td><td>−0.13</td><td>−0.09</td><td>−0.05</td></tr>
            </tbody>
          </table>

          <p>
            <strong>RL is responsible for the gain over RLT.</strong> PPO adds +0.25 [+0.04, +0.44]
            over the same policy trained by imitation alone, at the same budgets; imitation alone does
            not significantly beat RLT (+0.22 [−0.06, +0.51]). RL alone, starting from a random policy,
            does beat RLT (+0.37 [+0.15, +0.61]) and per-frame SPLIT (+0.33 [+0.07, +0.57]), and ends
            within 0.1 points of the full method (+0.10 [−0.05, +0.24]). The warm-start makes training
            easier, but the gain does not depend on it. Learning helps most at low budgets (Table 3):
            at 30% of the tokens the gap to RLT is +1.07 with PPO, +0.36 after imitation alone, and
            +0.16 for the heuristic that was imitated.
          </p>
          <p>
            <strong>The reward is what makes RL work.</strong> With the label as reward, RL alone only
            ties RLT (+0.06 [−0.24, +0.36], one seed); the distillation reward beats it by +0.31
            [+0.09, +0.55].
          </p>
          <p>
            <strong>Where tokens go matters.</strong> Shuffling SPLIT-V&apos;s actions over each
            clip&apos;s region-slots keeps the token count of every clip and loses 0.71 points ([+0.42,
            +1.00] in favour of the learned placement).
          </p>

          <h3>4.4 Ablations</h3>
          <p>
            We remove one component at a time and retrain three seeds with the same recipe.{" "}
            <em>No reuse</em> masks the <Reuse /> action in every slot, so the policy only chooses
            between <Coarse /> and <Split /> (and its warm-start heuristic never reuses).{" "}
            <em>No memory</em> removes the GRU state carried across slots and every input about earlier
            decisions (previous action, held token, its age and staleness); each slot is decided from
            its own coarse-pass features and their change since the previous slot. <em>No warm-start</em>{" "}
            and <em>no RL</em> are the variants of Section 4.3. Table 4 gives accuracies at the three
            lowest budgets and Figure 7 the whole curve.
          </p>

          <Fig n={7} alt="gap to RLT and cost of each ablation for SPLIT-V, without reuse and without memory">
            Removing <Reuse /> or memory. Left: gap to RLT at RLT&apos;s seven budgets (seed means of
            three seeds). A hollow marker is a budget the variant cannot reach: without <Reuse /> the
            policy needs at least 392 tokens, more than RLT&apos;s 372. Right: paired accuracy gap to
            the full SPLIT-V at the same calibrated budget, 95% CI over test clips; a filled marker
            means the interval excludes 0, and the faded point is the out-of-reach budget.
          </Fig>

          <div style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
                <strong>Table 4.</strong> Ablations at matched budgets. Top-1 (%) at three of RLT&apos;s
                budgets and the curve-level gap to the full SPLIT-V (paired over clips, 95% CI), seed
                means of three seeds unless marked. Without <Reuse /> the policy cannot go below 392
                tokens, so the 24% budget is out of reach. †Compared with seed 0 of SPLIT-V.
              </caption>
              <thead>
                <tr><th>Variant</th><th>24% (372)</th><th>30% (468)</th><th>39% (610)</th><th>Gap to SPLIT-V over the curve</th></tr>
              </thead>
              <tbody>
                <tr><td>RLT</td><td>91.57</td><td>93.07</td><td>94.26</td><td>−0.46 [−0.71, −0.24]</td></tr>
                <tr><td><strong>SPLIT-V (full)</strong></td><td>93.22</td><td>94.14</td><td>94.58</td><td>–</td></tr>
                <tr><td>w/o <Reuse /></td><td>n/a</td><td>92.50</td><td>94.04</td><td>−0.43 [−0.65, −0.22]</td></tr>
                <tr><td>w/o memory (GRU + history)</td><td>93.08</td><td>93.98</td><td>94.70</td><td>−0.09 [−0.24, +0.06]</td></tr>
                <tr><td>w/o warm-start (RL only)</td><td>93.14</td><td>93.79</td><td>94.49</td><td>−0.10 [−0.24, +0.05]</td></tr>
                <tr><td>w/o RL (warm-start only)</td><td>92.40</td><td>93.44</td><td>94.29</td><td>−0.25 [−0.44, −0.04]</td></tr>
                <tr><td>label reward, RL only (1 seed)</td><td>92.07</td><td>93.63</td><td>94.18</td><td>−0.40 [−0.66, −0.15]</td></tr>
                <tr><td>random placement (seed 0)†</td><td>91.81</td><td>92.60</td><td>94.13</td><td>−0.71 [−1.00, −0.42]</td></tr>
              </tbody>
            </table>
          </div>

          <p>
            <strong><Reuse /> matters most.</strong> Without <Reuse />, SPLIT-V loses 0.43 [0.22, 0.65]
            points over the six budgets it can reach and no longer beats RLT (−0.17 [−0.45, +0.10]). It
            also loses its lead over per-frame SPLIT. Pairing each per-frame budget with the nearest
            RLT-matched one, the full method is ahead by +0.32 [+0.07, +0.57], while the variant
            without <Reuse /> only ties (+0.10 [−0.12, +0.29]; per seed +0.11, +0.17, +0.00). The loss
            sits at low budgets (Figure 7, right): 1.64 points at 30% of the tokens, 0.54 at 39%, and at
            most 0.15 from 51% up. Coarse tokens are no substitute. With every region coarse (392
            tokens) the variant scores 90.91%, below RLT with 372 tokens (91.57%); at 30% of the tokens
            it keeps 95% of its region-slots coarse and can afford almost no fine tokens. The full
            policy, at the same budget, reuses 58% of region-slots and spends what that saves on
            splitting 25%.
          </p>
          <p>
            <strong>Memory adds nothing measurable on UCF101.</strong> Without the GRU state and the
            history inputs, SPLIT-V is within noise of the full method (−0.09 [−0.24, +0.06]; per seed
            +0.07, −0.19, −0.15) and still beats RLT (+0.38 [+0.15, +0.62]). It reuses slightly less
            (49% vs 52% of region-slots at 39% of the tokens) and keeps more regions coarse (18% vs
            13%). Each slot still sees its coarse-pass features and their change since the previous
            slot, the same evidence RLT&apos;s test uses, and with eight slots per clip a reused token
            is at most seven slots old. Whether memory pays off on longer clips, where held tokens can
            grow staler, we leave open.
          </p>
          <p>
            <strong>The warm-start is not needed; RL is.</strong> As Section 4.3 showed, without the
            warm-start SPLIT-V is within noise of the full method (−0.10 [−0.24, +0.05]) and still beats
            RLT (+0.37 [+0.15, +0.61]). Without RL it loses 0.25 [0.04, 0.44] points and no longer
            beats RLT (+0.22 [−0.06, +0.51]). The warm-start makes training easier; the gain comes from
            PPO.
          </p>
          <p>
            <strong>Budget conditioning.</strong> SPLIT trains one policy per budget. SPLIT-V reaches
            other budgets with the cost knob <Tex>{String.raw`\mu`}</Tex>, so one policy trained at{" "}
            <Tex>{String.raw`\rho=0.4`}</Tex> already serves the whole curve. We test whether that costs
            accuracy against policies trained at the target budget (<Tex>{String.raw`\rho=0.25`}</Tex>{" "}
            and 0.6), and against a budget-conditioned policy that receives <Tex>{String.raw`\rho`}</Tex>{" "}
            as an input embedding and is trained with <Tex>{String.raw`\rho`}</Tex> drawn per clip from
            {" "}{"{0.25, 0.4, 0.6}"}, with one Lagrange multiplier per value. All are evaluated at 25%,
            40% and 60% of the tokens, with <Tex>{String.raw`\mu`}</Tex> calibrated on training clips.
          </p>
          <p>
            All of them land within 0.3 points of each other at every budget (Table 5), and 1.1 to 1.7
            points above RLT at 25%. The budget-conditioned policy is −0.11 [−0.74, +0.50], −0.05
            [−0.50, +0.40] and −0.21 [−0.58, +0.13] points from the policy trained at each target, well
            inside the one-point margin we set in advance. The single <Tex>{String.raw`\rho=0.4`}</Tex>{" "}
            policy does as well with the cost knob alone: its three seeds average +0.11 [−0.41, +0.66]
            against the policy trained at 25% and −0.03 [−0.32, +0.26] against the one trained at 60%.
            Seeds of the same recipe differ by more than that, from 93.34 to 94.05 at 25%. Training at
            the target budget shows at most a small effect: at 25% of the tokens the policy trained at{" "}
            <Tex>{String.raw`\rho=0.25`}</Tex> scores 93.60 and the one trained at{" "}
            <Tex>{String.raw`\rho=0.6`}</Tex> scores 93.13, one seed each. On UCF101, conditioning on the
            budget is therefore unnecessary, because the calibrated cost knob already turns one policy
            into a whole curve.
          </p>

          <div style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
                <strong>Table 5.</strong> One policy for all budgets. Top-1 (%) at three token budgets,
                each reached by calibrating μ on training clips; test-set tokens come out up to 3% above
                the target. No pairwise gap between SPLIT-V rows is significant.
              </caption>
              <thead>
                <tr><th>Policy</th><th>25% (392)</th><th>40% (627)</th><th>60% (941)</th></tr>
              </thead>
              <tbody>
                <tr><td>RLT (interpolated)</td><td>92.01</td><td>94.37</td><td>95.27</td></tr>
                <tr><td>trained at the target ρ (1 seed per column)</td><td>93.60</td><td>94.63</td><td>95.37</td></tr>
                <tr><td>one policy, ρ = 0.4, + cost knob μ (seed 0)</td><td>93.34</td><td>94.63</td><td>95.45</td></tr>
                <tr><td><strong>one policy, ρ = 0.4, + cost knob μ (3 seeds)</strong></td><td>93.72</td><td>94.53</td><td>95.35</td></tr>
                <tr><td>budget-conditioned (ρ as input) + μ (1 seed)</td><td>93.50</td><td>94.58</td><td>95.16</td></tr>
              </tbody>
            </table>
          </div>

          <h3>4.5 Efficiency</h3>
          <div style={{ overflowX: "auto" }}>
            <table className={styles.table}>
              <caption style={{ captionSide: "top", textAlign: "left", marginBottom: 8, color: "var(--muted)" }}>
                <strong>Table 6.</strong> Accuracy at equal compute. Each curve interpolated at RLT&apos;s
                GFLOPs per clip; SPLIT-V&apos;s and per-frame SPLIT&apos;s selection cost (1.71 and 2.0
                GFLOPs) is included. Full model: 114.8 GFLOPs, 95.35%.
              </caption>
              <thead>
                <tr><th>RLT τ</th><th>GFLOPs (% of full)</th><th>RLT</th><th>per-frame SPLIT</th><th>SPLIT-V</th></tr>
              </thead>
              <tbody>
                <tr><td>0.6</td><td>27.7 (24%)</td><td>93.07</td><td>below range</td><td><strong>94.09</strong></td></tr>
                <tr><td>0.4</td><td>37.2 (32%)</td><td>94.26</td><td>94.13</td><td><strong>94.60</strong></td></tr>
                <tr><td>0.2</td><td>53.5 (47%)</td><td>95.00</td><td>94.72</td><td><strong>95.15</strong></td></tr>
                <tr><td>0.1</td><td>68.4 (60%)</td><td><strong>95.45</strong></td><td>94.88</td><td>95.40</td></tr>
                <tr><td>0.05</td><td>81.4 (71%)</td><td><strong>95.40</strong></td><td>95.18</td><td>95.36</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            <strong>FLOPs.</strong> With its 1.71 GFLOPs of selection counted, SPLIT-V keeps its lead at
            equal compute (Table 6): +1.02 points at 24% of full compute and +0.34 at 32%, and it is
            level with RLT from 60% up. At RLT&apos;s cheapest setting (τ = 0.8, 21.8 GFLOPs) SPLIT-V
            costs 1.0 GFLOPs more, because of selection; its cheapest point (22.8 GFLOPs) still scores
            higher (93.22%) than RLT at 27.7 GFLOPs (93.07%).
          </p>
          <p>
            <strong>Wall-clock.</strong> On the MPS backend, which has no variable-length attention,
            batches are padded to their longest clip. At equal tokens SPLIT-V&apos;s throughput matches
            RLT&apos;s from 38% of the tokens up (107 vs 107 clips/s at about 600 tokens; 86 vs 86 at
            about 820), and it is 3–9% slower at the two lowest budgets, where selection is a larger
            share of the work. At equal accuracy it is faster: 93.22% at 140 clips/s against RLT&apos;s
            93.07% at 130. SPLIT-V&apos;s token count also varies less between clips than RLT&apos;s
            (standard deviation 64–249 vs 172–353 tokens), so padded batches waste less.
          </p>

          <Fig n={8} alt="milliseconds per clip by stage for all tokens, RLT and SPLIT-V at two budgets">
            Where the time goes. Milliseconds per clip by stage on 496 UCF101 test clips, in batches of
            8 (MPS, bf16; each stage closed by a device sync). Patch embedding is the same for every
            method. SPLIT-V&apos;s selection (labelled) includes its coarse pass. Its batches pad to
            fewer tokens, because its token count varies less between clips.
          </Fig>
          <p>
            <strong>Where the time goes.</strong> Figure 8 splits the time per clip into stages.
            SPLIT-V&apos;s selection takes 1.7 to 1.8 ms per clip against 0.27 ms for RLT&apos;s pixel
            test: 19% of its total at 38% of the tokens and 25% at 23%. Its transformer is cheaper at
            the same mean token count, because its batches pad to fewer tokens (750 vs 984 at about 595
            tokens, 449 vs 600 at 362). That more than pays for selection at 38% of the tokens, where
            SPLIT-V is 5% faster than RLT (9.3 vs 9.8 ms), and nearly does at 23%, where it is 4%
            slower (6.9 vs 6.6 ms). With variable-length attention padding would disappear for both
            methods, and SPLIT-V would be slower by its extra selection time, about 1.5 ms per clip.
          </p>

          <h3>4.6 What the policy learns</h3>
          <Fig n={9} alt="stacked bars of reuse, coarse and split shares at each budget for SPLIT-V and RLT">
            How SPLIT-V spends its budget. Share of region-slots that are reused (no new token), kept
            coarse (one 32×32 token) or split (four 16×16 tokens) at each matched budget. RLT can only
            keep or drop fine tokens. At low budgets SPLIT-V uses the coarse action for up to 19% of
            regions instead of splitting or dropping them; at high budgets it behaves like RLT, reusing
            less and splitting more.
          </Fig>
          <p>
            Figure 9 shows how the budget is spent. At low budgets SPLIT-V keeps a share of regions
            coarse, an option RLT does not have; as the budget grows it reuses less and splits more,
            and its action mix approaches RLT&apos;s. Figure 1 shows the behaviour on single clips: on a
            static scene both methods reuse almost everything after the first slot, and SPLIT-V saves
            tokens by encoding that first slot coarsely; on a clip with camera motion, where RLT keeps
            nearly every tubelet, SPLIT-V coarsens the sky and reuses parts of the last slots.
          </p>
          <p>
            <strong>Where the budget goes, by class.</strong> We order the 101 classes by how static
            their clips are, measured as the share of fine tubelets that RLT&apos;s test drops at τ =
            0.1, a pixel statistic that does not depend on either method&apos;s decisions.
            SPLIT-V&apos;s reuse share tracks it closely (Spearman +0.96 [+0.94, +0.98] over classes,
            bootstrap over classes), and so does the share of re-encoded regions that it splits rather
            than coarsens (+0.82 [+0.74, +0.87]): when little changes, the few regions that do change
            get fine tokens. The total budget per clip behaves differently (Figure 10, left). At the
            same mean budget, RLT&apos;s class means range from 277 to 1,162 tokens, following pixel
            change, while SPLIT-V&apos;s range only from 390 to 707. Averaged over the seven budgets,
            SPLIT-V uses 13% fewer tokens than RLT on the most moving third of classes (890 vs 1,025)
            and 15% more on the most static third (739 vs 644). The accuracy gain sits where the extra
            tokens go (Figure 10, right). On the most moving third SPLIT-V ties RLT with fewer tokens
            (−0.14 [−0.46, +0.18]); on the middle and most static thirds it is ahead by +0.68 [+0.23,
            +1.13] and +0.85 [+0.43, +1.30], and by +1.44 and +1.65 at the three lowest budgets. A fixed
            pixel threshold therefore misallocates the budget across clips: it strips static clips down
            to few tokens, where accuracy then suffers, and keeps most tokens of moving clips, where
            SPLIT-V matches its accuracy with fewer.
          </p>
          <Fig n={10} alt="tokens per clip per class against how static the class is, and accuracy gaps by class third">
            Where SPLIT-V spends its tokens, by class. Left: mean tokens per clip for each of the 101
            UCF101 classes against the share of the class&apos;s tubelets that RLT&apos;s test finds
            static (τ = 0.1), for RLT at τ = 0.4 and for SPLIT-V calibrated on training clips to the
            same budget. RLT&apos;s budget follows pixel change; SPLIT-V&apos;s varies far less. Right:
            for the most moving, middle and most static thirds of classes, SPLIT-V&apos;s paired
            accuracy gap to RLT (blue) and to SPLIT-V without <Reuse /> (green); 95% CI, and a filled
            marker means the interval excludes 0.
          </Fig>
          <p>
            <strong>Where <Reuse /> matters, by class.</strong> We expected <Reuse /> to matter most on
            the most static classes. It does not. At the two lowest budgets the variant without{" "}
            <Reuse /> can reach (30% and 39%), removing it costs every third: +0.81 [+0.17, +1.47]
            points on the most moving, +1.47 [+0.74, +2.25] on the middle and +1.00 [+0.22, +1.79] on
            the most static third. From 51% up the thirds part ways. The cost stays on the middle third
            (+0.64 [+0.30, +1.02]), vanishes on the most moving (+0.06 [−0.22, +0.36]), and reverses on
            the most static, where the variant without <Reuse /> is ahead by 0.35 [0.04, 0.66]. With
            tokens to spare, re-encoding a static clip&apos;s few changing regions, even coarsely,
            appears to beat holding their earlier tokens. Pooled over all six budgets (Figure 10,
            right, green), the cost is significant only on the middle third. <Reuse /> pays off where
            the budget is tight, more than where the scene is still.
          </p>

          <h3>4.7 Moving camera</h3>
          <p>
            Pixel-difference rules see change everywhere when the camera moves, so we expected
            SPLIT-V&apos;s advantage over RLT to be largest on clips with camera motion. UCF101 has no
            camera-motion labels, so we estimate camera motion the way video encoders estimate global
            motion. Between consecutive frames of the clip the model sees, we fit one affine motion to
            the whole image by robust, coarse-to-fine Gauss–Newton alignment, which down-weights pixels
            that move differently from the background, usually the actor. We take the mean displacement
            of that motion field, in pixels of the 224 crop; a clip&apos;s camera motion is the median
            over its 15 frame pairs. The estimator recovers synthetic translations and zooms to within
            0.02 pixels, and the clips it ranks lowest and highest are fixed-camera shots and fast pans.
            We split the test clips into thirds at the terciles of 1,000 training videos, fixed before
            looking at any result: <em>still camera</em> (at most 0.30 pixels per frame step, 1,191
            clips), <em>moving camera</em> (at least 3.19, 1,228 clips, median 7.0) and the middle
            (1,364 clips).
          </p>
          <Fig n={11} alt="tokens per clip against estimated camera motion, and accuracy gaps by camera-motion third">
            Camera motion. Left: mean tokens per test clip against estimated camera motion (deciles of
            clips), for RLT at τ = 0.4 and SPLIT-V calibrated to the same mean budget; dashed lines are
            the thresholds between the thirds, set on training videos. Right: SPLIT-V minus RLT per
            camera third, at the same overall budgets and at equal tokens within the third. 95% CIs; a
            filled marker means the interval excludes 0.
          </Fig>
          <p>
            <strong>RLT spends its budget on camera motion.</strong> At τ = 0.4, RLT uses 369 tokens per
            still-camera clip and 863 per moving-camera clip, 2.3 times as many. SPLIT-V, at the same
            mean budget, uses 500 and 650 (Figure 11, left). On moving-camera clips it reuses less (44%
            of region-slots, against 63% on still-camera clips) and keeps more regions coarse (20%
            against 7%).
          </p>
          <p>
            <strong>The advantage is not largest on moving-camera clips.</strong> At the same overall
            budgets, SPLIT-V&apos;s lead over RLT comes from still-camera clips (+1.06 [+0.57, +1.59]
            points, and +2.01 at the three lowest budgets). On moving-camera clips it ties RLT (−0.07
            [−0.41, +0.24]) with 16% fewer tokens over the curve (893 vs 1,058) and 23% fewer at the
            three lowest budgets (524 vs 681). The moving-minus-still difference is −1.13 [−1.76,
            −0.53], the opposite of what we expected. Most of it follows from where each method puts
            its tokens. Compared at equal tokens within each third, SPLIT-V is ahead by similar small
            margins in all three: +0.41 [−0.06, +0.85] on still-camera clips, +0.24 [−0.14, +0.57] in
            the middle and +0.16 [−0.14, +0.57] on moving-camera clips (Figure 11, right). On
            moving-camera clips SPLIT-V also reaches budgets that RLT cannot: with 415 tokens it scores
            92.29%, against 91.45% for RLT&apos;s sparsest setting, which needs 515.
          </p>
          <p>
            <strong>Camera motion or scene?</strong> Camera motion and how static a class is go
            together. Of the 1,191 still-camera clips, 736 belong to the most static third of classes
            (Section 4.6); of the 1,228 moving-camera clips, 790 belong to the most moving third. Within
            those class thirds the moving-minus-still difference shrinks to −0.62 [−1.37, +0.14], so
            this test cannot separate camera motion from scene content. <Reuse /> is tied to positions
            and cannot follow a panning background; removing it costs +0.30 [−0.05, +0.64] points on
            moving-camera clips against +0.49 [+0.06, +0.95] on still-camera ones, a difference within
            noise. A dataset with camera-motion labels, such as HMDB51 [Kuehne et al., 2011], would test
            this more directly; we have not run it.
          </p>
          <p>
            <strong>Compensating the reuse test for camera motion does not help.</strong> Video encoders
            compare a block with the motion-compensated reference, not with the same position. We tried
            the same for RLT&apos;s test, warping the earlier frame onto the later one by the estimated
            camera motion before comparing, and checked it on the 1,000 training videos so that the
            test set played no part in the decision. On their moving-camera third, compensated RLT drops
            more tubelets but moves the prediction correspondingly further from the all-token one. At
            equal tokens it is no closer: the KL difference is −0.0001 [−0.0029, +0.0023], and top-1
            agreement with the all-token prediction is −0.24 [−0.61, +0.02] points. In this backbone a
            dropped cell is covered by the token kept at the same position, with its run length
            extended, and after a pan that token no longer shows the cell&apos;s content. Reuse that
            follows the camera would need a backbone whose run-length encoding can follow motion, so we
            did not add compensation to SPLIT-V.
          </p>

          <h2>5. Limitations</h2>
          <ul>
            <li>
              <strong>One dataset.</strong> UCF101 is appearance-driven and saturated: RLT at τ = 0.1
              scores above all tokens. The motion-centric Something-Something v2 [Goyal et al., 2017]
              and Kinetics-400 [Kay et al., 2017] are needed to test the method where reuse is risky; we
              have not run them.
            </li>
            <li>
              <strong>One backbone size and resolution.</strong> ViT-S at 224² and 16 frames; savings
              should grow with longer and higher-resolution clips, which we have not tested. Longer
              clips are also where a reused token can grow stale, the case the policy&apos;s memory is
              meant for; on 16 frames it adds nothing measurable (Section 4.4).
            </li>
            <li>
              <strong>Camera motion is estimated, not labelled.</strong> Our camera groups come from a
              global-motion fit, and on UCF101 they overlap with how static the class is, so we cannot
              separate the two (Section 4.7). HMDB51&apos;s camera-motion labels would.
            </li>
            <li>
              <strong>Wall-clock on padded batches.</strong> Our measurements use a laptop GPU without
              variable-length attention. Block-diagonal attention on CUDA, as used by RLT, would turn
              token savings into larger speedups for both methods.
            </li>
            <li>
              <strong>Statistics.</strong> Confidence intervals cover clip sampling with seeds averaged;
              seed variance is reported but not tested. The label-reward and shuffled-placement controls
              have one seed.
            </li>
            <li>
              <strong>Selection overhead at the lowest budgets.</strong> At 24% of the tokens selection
              adds 1.0 GFLOPs over RLT and about 1.5 ms per clip on our GPU (Figure 8); smaller padding
              hides it at 38% of the tokens.
            </li>
          </ul>

          <h2>6. Conclusion</h2>
          <p>
            SPLIT-V learns where and when a video transformer needs new tokens. A small recurrent
            policy that can reuse, coarsen or refine each region, trained with PPO against a
            distillation reward and deployed with a calibrated cost knob, beats both the run-length
            heuristic RLT and per-frame learned splitting at matched token budgets on UCF101, with the
            largest gains at low budgets. Controlled variants show that reinforcement learning, not
            imitation of a heuristic, is responsible for the gain over RLT, and that the reward is what
            makes it work. Ablations show that the reuse action carries the gain over RLT and most of
            the gain over per-frame SPLIT, while memory across slots adds nothing measurable on
            UCF101&apos;s short clips. A single policy with the calibrated cost knob serves every budget
            as well as policies trained for each one, so conditioning on the budget is unnecessary
            here. Its lead over RLT is largest on still-camera clips, not moving-camera ones: when the
            camera moves RLT spends its budget on the motion, and SPLIT-V matches it there with fewer
            tokens. The next tests are motion-centric data such as Something-Something v2, where reuse
            is riskier, and longer clips, where a reused token can go stale and the policy&apos;s memory
            has more to do.
          </p>
          <p style={{ fontStyle: "italic", color: "var(--muted)" }}>
            The references, hyperparameters and appendices (tuning history, per-frame SPLIT details and
            an image sanity check) are in the <a href={paper} {...ext}>full paper (pdf)</a>.
          </p>

          <div className={styles.links}>
            <a href={paper} {...ext}>paper (pdf) ↗</a>
            <a href={repo} {...ext}>github ↗</a>
            <a href="#top">back to top ↑</a>
          </div>
        </article>
      </ScrollReveal>
    </main>
  );
}
