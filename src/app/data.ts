export type Project = {
  id: string;
  kind: string;
  title: string;
  description: string;
  live?: string;
  github?: string;
  video?: string;
  poster?: string;
  /** still image shown when there is no video */
  image?: string;
  /** small muted tag after the title, e.g. "*in progress" */
  status?: string;
  /** fill the 16:9 thumbnail image or video (cropping its edges) instead of fitting it with bars */
  cover?: boolean;
  /** where a covered thumbnail is anchored (css object-position), e.g. "center 85%" */
  coverPosition?: string;
  /** colour behind a fitted (not covered) thumbnail, for media too wide to crop, e.g. "#fff" */
  thumbBackground?: string;
  /** internal write-up; the card links here when set */
  blog?: string;
};

export const projects: Project[] = [
  {
    id: "argo",
    kind: "personal project",
    title: "argo",
    description:
      "orchestrate your coding agents. bring claude code, codex, and devin together to plan, build, and review in one native workspace for mac and windows.",
    live: "https://argoai-dev.vercel.app",
    github: "https://github.com/gurshh-rain/argo",
    video: "/projects/argo.mp4",
  },
  {
    id: "split-v",
    kind: "machine learning",
    title: "SPLIT-V: Learning Spatio-Temporal Split-or-Reuse Policies for Efficient Video Transformers",
    description:
      "a learned video tokenizer that works like a video codec: for every region of every two frames, a small ppo-trained policy reuses its earlier tokens, encodes it as one coarse token, or splits it into four fine ones. on ucf101 it beats run-length tokenization at matched token budgets, by up to 1.66 points.",
    github: "https://github.com/gurshh-rain/split-v",
    video: "/projects/split-v.mp4",
    thumbBackground: "#fff",
    blog: "/projects/split-v",
  },
  {
    id: "semantic-perception",
    kind: "perception",
    title: "real-time 3d semantic perception",
    description:
      "a ros 2 pipeline that fuses a lidar sweep with yolo11 instance masks into a semantically labelled 3d point cloud, then tracks every object with a class, id and velocity, streamed live to foxglove at 10 hz.",
    video: "/projects/semantic-perception.mp4",
    cover: true,
    blog: "/projects/semantic-perception",
  },
  {
    id: "state-estimation",
    kind: "state estimation",
    title: "multi-sensor fusion and state estimation",
    description:
      "an error-state ekf and a ukf on manifolds, side by side in ros 2, fusing imu, gnss, lidar and stereo visual odometry on a real kitti drive, and catching gnss outages, frozen receivers and imu bias jumps by cross-checking the sensors.",
    video: "/projects/state-estimation.mp4",
    cover: true,
    blog: "/projects/state-estimation",
  },
  {
    id: "wato-asd",
    kind: "watonomous",
    title: "wato navigation stack",
    description:
      "a ros 2 autonomy stack for a simulated robot: lidar costmap, map memory, a* planning, and pure-pursuit control, visualized in foxglove. a kalman-filter add-on tracks moving obstacles and d* lite replans around them.",
    github: "https://github.com/gurshh-rain/wato_asd_training",
    video: "/projects/wato-asd.mp4",
    cover: true,
    blog: "/projects/wato-asd",
  },
  {
    id: "rl-arm",
    kind: "reinforcement learning",
    title: "rl robotic arm",
    description:
      "a two-servo arm that learns, with ppo in mujoco, to push itself back upright from whichever side it falls on. domain randomization carries the policy to the real robot, where it runs on an esp32.",
    github: "https://github.com/gurshh-rain/rl_training_robotic_arm",
    video: "/projects/rl-arm-sim.mp4",
    blog: "/projects/rl-arm",
  },
  {
    id: "uav",
    kind: "aerospace",
    title: "stealth uav",
    status: "*in progress",
    description:
      "a tailless flying-wing uav with a pusher prop, designed in solidworks and tested in cfd flow simulation before the build. the plan is a low-observable airframe: aligned edges, an internal bay, and a shielded, quieter prop.",
    image: "/projects/uav/velocity-trajectories.png",
    cover: true,
    coverPosition: "center 75%",
    blog: "/projects/uav",
  },
  {
    id: "macbook-chrome",
    kind: "personal project",
    title: "chrome",
    description:
      "a mac menu bar app that turns the edges of your trackpad into sliders. hold fn and slide along an edge to change the volume, move through a spotify song, or scrub a video, with haptic ticks and a liquid glass bar.",
    live: "https://macbookchrome.vercel.app",
    github: "https://github.com/gurshh-rain/macbook_chrome",
    video: "/projects/macbook-chrome.mp4",
    poster: "/projects/macbook-chrome.jpg",
    cover: true,
    coverPosition: "center top",
  },
  {
    id: "drone-frame",
    kind: "cad",
    title: "drone frame",
    status: "*in progress",
    description:
      "a quadcopter frame in cad: four slotted x-arms with motor mounts, stacked plates on standoffs, and a raised cage on top for the battery and electronics, with a camera mount at the front.",
    image: "/projects/drone-frame/top-iso.png",
    cover: true,
    coverPosition: "center 70%",
    blog: "/projects/drone-frame",
  },
  {
    id: "v6-engine",
    kind: "cad",
    title: "replica v6 engine model",
    description:
      "a replica v6 engine built in fusion 360 from more than 50 individual parts, modelled to practice assemblies, joints and tolerances.",
    image: "/projects/v6-engine.jpg",
    blog: "/projects/v6-engine",
  },
  {
    id: "zip-ai",
    kind: "reinforcement learning",
    title: "linkedin zip rl model",
    description:
      "a playable version of linkedin's zip puzzle (draw one path through every cell, hitting the numbers in order) and a neural net that solves it. a residual cnn with policy and value heads picks each move from the legal directions, on boards from 4×4 up to 10×10.",
    video: "/projects/zip-ai.mp4",
  },
  {
    id: "turbofan-rul",
    kind: "machine learning",
    title: "turbofan engine rul forecasting",
    description:
      "predicts how many cycles nasa turbofan jet engines have left before failure, from 21 sensor streams. compares random forest, xgboost, and an lstm; an optimized lstm + xgboost ensemble reaches 12.59 cycles rmse (r² 0.90).",
    github: "https://github.com/gurshh-rain/Modelling-LSTM-Random-Forest-and-XGBoost-to-Forecast-RUL-Metrics-of-NASA-Turbofan-Jet-Engines",
    image: "/projects/turbofan-rul.svg",
    blog: "/projects/turbofan-rul",
  },
  {
    id: "jet-engine",
    kind: "cad",
    title: "jet engine model",
    description:
      "a turbojet modelled in solidworks from intake to nozzle: bellmouth, compressor, a combustor fed by a fuel manifold ring, turbine and a petal exhaust nozzle, all on one shaft.",
    image: "/projects/jet-engine/render-iso.png",
    cover: true,
    blog: "/projects/jet-engine",
  },
  {
    id: "fastener-monitoring",
    kind: "computer vision",
    title: "real-time fastener monitoring",
    description:
      "watches an engine assembly line and flags which screws are tightened and which are still loose. a fine-tuned yolov8 detector (0.987 map50) with bytetrack keeps each screw's identity through occlusion by gloves and tools.",
    github: "https://github.com/gurshh-rain/assembly-line-real-time-fastener-monitoring",
    video: "/projects/fastener-tracking.mp4",
    blog: "/projects/fastener-monitoring",
  },
  {
    id: "gesture-control",
    kind: "computer vision",
    title: "gesture-controlled computer",
    description:
      "control a computer's mouse with your hand through a webcam. mediapipe tracks 21 hand landmarks: point to move the smoothed cursor, pinch thumb and index to click or drag, and hold two fingers together to scroll at a speed set by how fast you move.",
    github: "https://github.com/gurshh-rain/gesture-controlled-computer",
    video: "/projects/gesture-control.mp4",
  },
  {
    id: "satellite-deforestation",
    kind: "computer vision",
    title: "multi-temporal land-cover classification and deforestation detection via cnns",
    description:
      "a custom cnn that sorts sentinel-2 satellite patches into 10 land-cover classes, trained on eurosat (93.6% test accuracy). it then tiles two geotiff scenes of the same area taken at different times and flags tiles that went from forest to cropland, pasture, or buildings as likely deforestation.",
    github: "https://github.com/gurshh-rain/Multi-Temporal-Land-Cover-Classification-and-Deforestation-Detection-via-Convolutional-Neural-Networ",
    image: "/projects/satellite-deforestation.jpg",
  },
  {
    id: "quadruped",
    kind: "robotics",
    title: "8-servo quadruped",
    description:
      "a four-legged walking robot with two servos per leg (8 total) and an ultrasonic sensor for sensing obstacles ahead, wired on a breadboard to an esp32.",
    image: "/projects/quadruped.jpg",
    blog: "/projects/quadruped",
  },
];

// The /blogs page: personal writing (not the project write-ups, which live on /projects).
// Add a post by creating src/app/blogs/<slug>/page.tsx and listing it here.
/** in progress, listed at the bottom of the projects page */
export const upcoming = [
  "humanoid robot",
  "carla fsd sim",
  "electric scooter fsd",
  "split-v computer vision research paper",
  "humanoid actuator model",
  "desktop lamp robot",
];

export type BlogPost = { href: string; title: string; date: string; summary?: string };
export const blogs: BlogPost[] = [
  {
    href: "/blogs/start-before-youre-ready",
    title: "start before you're ready",
    date: "nov 27, 2026",
    summary: "why the fastest way to learn something is to build a bad version of it first.",
  },
];

export const experiences = [
  {
    number: "N°001",
    date: "Jul 2026 — Present",
    role: "co-founder / cto / growth",
    company: "phydata · on-site / remote",
    description:
      "building tactile data infrastructure for physical ai with a team from waterloo and mit, including autonomous content and growth systems.",
  },
  {
    number: "N°002",
    date: "Feb 2026 — Jun 2026",
    role: "software engineer",
    company: "firstopz · remote",
    description:
      "designed and shipped a responsive, conversion-focused launch experience that grew the early-access list to 100+ student sign-ups.",
  },
  {
    number: "N°003",
    date: "Incoming",
    role: "humanoid robotics",
    company: "watonomous · on-site",
    description:
      "working on reinforcement-learning training for waterloo’s first humanoid robot.",
  },
] as const;

export const skills = [
  "python",
  "c++",
  "typescript",
  "pytorch",
  "opencv",
  "ros 2",
  "slam",
  "nav2",
  "gazebo",
  "isaac sim",
  "moveit 2",
  "pid control",
  "numpy",
  "solidworks",
  "fusion 360",
  "next.js",
  "react",
  "agentic ai",
] as const;
