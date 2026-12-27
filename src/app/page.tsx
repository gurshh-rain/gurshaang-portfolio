import Link from "next/link";
import { LocationHover } from "@/components/location-hover";
import { ActivityGraph } from "@/components/activity-graph";
import { GithubLink } from "@/components/github-link";
import { SiteControls } from "@/components/site-controls";

export default function Home() {
  return (
    <main id="top">
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="gurshaan gill, home">
          gurshaan gill
        </a>
        <nav aria-label="primary navigation">
          <Link href="/projects">work</Link>
          <Link href="/blogs">blogs</Link>
          <GithubLink />
          <SiteControls />
        </nav>
      </header>

      <figure className="ascii-scene home-banner">
        <LocationHover className="ascii-scene-frame" place="poon hill, nepal">
          {/* eslint-disable-next-line @next/next/no-img-element -- static ascii art banner */}
          <img src="/blogs/ascii-art-1.jpg" alt="ascii art of the annapurna range seen from poon hill at night, under a teal sky" width={1400} height={926} />
        </LocationHover>
      </figure>

      <section className="intro section" id="about" aria-labelledby="about-title">
        <div className="section-kicker">
          <h1 id="about-title">gurshaan gill</h1>
        </div>
        <ul className="statement-list">
          <li>
            <span>studying mechatronics engineering @{" "}</span>
            <span className="marker-highlight">
              <a className="org-link" href="https://uwaterloo.ca/future-students/programs/mechatronics-engineering" target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg, no optimisation needed */}
                <img className="org-logo" src="/logos/uwaterloo.svg" alt="" aria-hidden="true" />
                uwaterloo ↗
              </a>
            </span>
          </li>
          <li>
            <span>autonomy @{" "}</span>
            <span className="marker-highlight marker-white">
              <a className="org-link" href="https://www.uwarg.com/" target="_blank" rel="noreferrer">
                <i className="org-icon org-icon-warg" aria-hidden="true" />
                warg ↗
              </a>
            </span>
          </li>
          <li><span>focused on robotics, computer vision, ml, and agentic ai</span></li>
          <li>
            <span>made{" "}</span>
            <Link className="link-sand" href="/projects/split-v">split-v ↗</Link>
            <span>, a learned tokenizer for efficient video vision transformers that beats rlt on ucf101 by up to 1.66 points</span>
          </li>
          <li><span className="marker-highlight marker-blue">now: tokenmaxxing + robotics</span></li>
          <li><span>looking for summer 2027 internships, reach out at gurshaan1124@gmail.com</span></li>
        </ul>
      </section>

      <section className="section" aria-label="github contributions">
        <ActivityGraph />
      </section>

      <footer>
        <div>
          <span>© 2026 gurshaan gill</span>
        </div>
        <p>there is no patience for a man who has seen who he can become</p>
      </footer>
    </main>
  );
}
