import Link from "next/link";
import { AsciiScene } from "@/components/ascii-scene";
import { ActivityGraph } from "@/components/activity-graph";
import { SiteControls } from "@/components/site-controls";

export default function Home() {
  return (
    <main id="top">
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="gurshaan gill, home">
          gurshaan gill
        </a>
        <nav aria-label="primary navigation">
          <Link href="/projects">projects</Link>
          <a href="mailto:gurshaan1124@gmail.com">email</a>
          <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">github</a>
          <a href="https://www.linkedin.com/in/gurshaan-gill-5b48603a4/" target="_blank" rel="noreferrer">linkedin</a>
          <SiteControls />
        </nav>
      </header>

      <AsciiScene />

      <section className="intro section" id="about" aria-labelledby="about-title">
        <div className="section-kicker">
          <h1 id="about-title">about</h1>
        </div>
        <ul className="statement-list">
          <li>
            <span>i&apos;m gurshaan gill, from toronto + waterloo, on</span>
          </li>
          <li>
            <span>studying{" "}</span>
            <span className="marker-highlight">
              mechatronics engineering @{" "}
              <a href="https://uwaterloo.ca/future-students/programs/mechatronics-engineering" target="_blank" rel="noreferrer">
                uwaterloo ↗
              </a>
            </span>
          </li>
          <li><span>i build things that move, think, and work in the real world</span></li>
          <li><span>focused on robotics, computer vision, and agentic ai</span></li>
          <li><span>now: building tactile data infrastructure @ phydata</span></li>
        </ul>
      </section>

      <section className="section" aria-label="github contributions">
        <ActivityGraph />
      </section>

      <section className="section contact" id="contact" aria-labelledby="contact-title">
        <div className="section-kicker">
          <h2 id="contact-title">say hello</h2>
        </div>
        <p>
          open to collaborations, research, and ambitious side projects. if you
          have an idea in mind, send a note.
        </p>
        <a className="email-link" href="mailto:gurshaan1124@gmail.com">
          <span>gurshaan1124@gmail.com</span>
          <span aria-hidden="true">↗</span>
        </a>
      </section>

      <footer>
        <div>
          <span>© 2026 gurshaan gill</span>
        </div>
        <a href="#top">back to top ↑</a>
        <p>depth over hype. build from first principles.</p>
      </footer>
    </main>
  );
}
