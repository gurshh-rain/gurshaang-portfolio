export const projects = [
  {
    number: "N°001",
    category: "computer vision",
    title: "land-cover classification & deforestation detection",
    description:
      "a cnn pipeline that classifies satellite imagery across two points in time and surfaces forest-to-non-forest conversion.",
    stack: ["python", "pytorch", "cnns"],
    image: "/projects/land-cover.webp",
    imageAlt: "satellite image patches comparing forest cover before and after deforestation",
    imageLabel: "temporal change-detection output",
    repo: "https://github.com/gurshh-rain/Multi-Temporal-Land-Cover-Classification-and-Deforestation-Detection-via-Convolutional-Neural-Networ",
    imageSource: "https://github.com/gurshh-rain/Multi-Temporal-Land-Cover-Classification-and-Deforestation-Detection-via-Convolutional-Neural-Networ/blob/main/Satellite_Vision_Model.ipynb",
    glyph: "  [ t0 ]      [ t1 ]\n  ::####      ::##..\n  :#####  ->  :##...\n  ####::      ##::::\n       \\      /\n        [ cnn ]",
  },
  {
    number: "N°002",
    category: "robotics",
    title: "vision-guided 6-dof robotic arm simulation",
    description:
      "a robotic-arm simulation paired with yolov8 perception for object-aware manipulation and pick-and-place workflows.",
    stack: ["python", "ros 2", "gazebo", "yolov8"],
    image: "/projects/robot-arm.webp",
    imageAlt: "render of a multi-joint robotic arm and end effector",
    imageLabel: "robotic-arm render",
    repo: "https://github.com/gurshh-rain/6dof-robotic-arm-simulation-yolo-integration",
    imageSource: "https://github.com/gurshh-rain/gurshaang-portfolio/blob/main/public/SurgicalArm/Surgical-Arm.png",
    glyph: "       .--------.\n   o---|  .  .  |---o\n  /    '--------'    \\\n /       |    |       \\\no        o    o        o\n         /    \\",
  },
  {
    number: "N°003",
    category: "physical ai",
    title: "ros 2 multi-robot warehouse coordination",
    description:
      "a fleet framework for task allocation, navigation coordination, and inter-robot communication across mobile robots.",
    stack: ["ros 2", "gazebo", "c++", "python"],
    image: "/projects/fleet-graph.webp",
    imageAlt: "ROS 2 computation graph for the multi-robot fleet manager",
    imageLabel: "ROS 2 node graph",
    repo: "https://github.com/gurshh-rain/ros2-fleet-manager",
    imageSource: "https://github.com/gurshh-rain/ros2-fleet-manager/blob/main/frames_2026-07-30_14.30.44.pdf",
    glyph: "  [r1] . . . . [ ]\n    :            :\n  [ ]    +----+  :\n    :    |    | [r2]\n  [r3] . +----+  :\n    . . . . . . [ ]",
  },
  {
    number: "N°004",
    category: "computer vision",
    title: "real-time fastener state monitoring",
    description:
      "an assembly-line perception system that detects and persistently tracks fasteners using yolov8 and bytetrack.",
    stack: ["python", "yolov8", "bytetrack"],
    image: "/projects/fastener-result.webp",
    imageAlt: "tracked fastener detections on an automotive assembly line",
    imageLabel: "ByteTrack detection output",
    repo: "https://github.com/gurshh-rain/assembly-line-real-time-fastener-monitoring",
    imageSource: "https://github.com/gurshh-rain/assembly-line-real-time-fastener-monitoring/blob/main/results_demo.gif",
    glyph: "  +-----+   +-----+\n  |  o  |   |  o  |\n  +--:--+   +--:--+\n     :         :\n  ---+---------+-->\n     tracking...",
  },
  {
    number: "N°005",
    category: "controls",
    title: "gradient-based pid auto-tuning",
    description:
      "a pid controller implemented from scratch with numerically estimated gradients that optimize tracking error and overshoot.",
    stack: ["python", "optimization", "controls"],
    image: "/projects/pid-results.webp",
    imageAlt: "PID response, error, and component output graphs after numerical optimization",
    imageLabel: "optimized controller response",
    repo: "https://github.com/gurshh-rain/Gradient-Based-Auto-Tuning-of-PID-Controller-Gains-via-Numerical-Optimization",
    imageSource: "https://github.com/gurshh-rain/Gradient-Based-Auto-Tuning-of-PID-Controller-Gains-via-Numerical-Optimization/blob/main/visualize.py",
    glyph: "  |     /\\\n  |----/--\\---/\\------\n  |   /    \\_/  \\____\n  |  /\n  | /\n  +------------------>",
  },
  {
    number: "N°006",
    category: "agentic ai",
    title: "multi-agent claim & contradiction research",
    description:
      "a research pipeline that clusters claims across documents and explicitly surfaces contradictions between sources.",
    stack: ["python", "langchain", "llms"],
    image: "/projects/agent-eval.webp",
    imageAlt: "evaluation chart comparing the multi-agent contradiction pipeline with a naive baseline",
    imageLabel: "contradiction-detection evaluation",
    repo: "https://github.com/gurshh-rain/agentic-research-search",
    imageSource: "https://github.com/gurshh-rain/agentic-research-search/blob/main/eval/results/results.json",
    glyph: "  [a]---[b]---[c]\n    \\    :    /\n     \\   :   /\n      [claim]\n     /   :   \\\n  [source] [source]",
  },
] as const;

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
