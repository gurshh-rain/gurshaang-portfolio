import Link from "next/link";
import Image from "next/image";
import { projects } from "../data";
import { SiteControls } from "@/components/site-controls";
import styles from "./projects.module.css";

export const metadata = { title: "projects — gurshaan gill" };

export default function Projects() {
  return (
    <main id="top">
      <header className="site-header">
        <Link className="wordmark" href="/">gurshaan gill</Link>
        <nav aria-label="primary navigation">
          <Link href="/">home</Link>
          <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">github</a>
          <SiteControls />
        </nav>
      </header>
      <section className="section" aria-labelledby="projects-title">
        <div className="section-kicker">
          <h1 id="projects-title">selected work</h1>
          <span>{String(projects.length).padStart(2, "0")} projects</span>
        </div>
        <p className={styles.intro}>robotics, vision, and the systems in between.</p>
        <div className={styles.gallery}>
          {projects.map((project, index) => (
            <article className={styles.entry} key={project.number}>
              <a className={styles.imageLink} href={project.repo} target="_blank" rel="noreferrer">
                <span className={styles.imageFrame}>
                  <Image
                    src={project.image}
                    alt={project.imageAlt}
                    width={1400}
                    height={700}
                    sizes="(max-width: 620px) calc(100vw - 28px), 420px"
                  />
                </span>
              </a>
              <div className={styles.entryCopy}>
                <div className={styles.entryMeta}>
                  <span>{String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
                  <span>{project.category}</span>
                </div>
                <h2>
                  <a href={project.repo} target="_blank" rel="noreferrer">{project.title} ↗</a>
                </h2>
                <p>{project.description}</p>
                <ul className={styles.entryStack} aria-label="technologies">
                  {project.stack.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
                <a className={styles.imageCredit} href={project.imageSource} target="_blank" rel="noreferrer">
                  {project.imageLabel} / github source ↗
                </a>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.outro}>
          <span>always building.</span>
          <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">
            more on github ↗
          </a>
        </div>
      </section>
    </main>
  );
}
