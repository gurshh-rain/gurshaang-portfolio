import Link from "next/link";
import { projects, upcoming } from "../data";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ProjectCard } from "./project-card";
import styles from "./projects.module.css";

export const metadata = { title: "work — gurshaan gill" };

export default function Projects() {
  return (
    <main id="top">
      <header className="site-header">
        <Link className="wordmark" href="/">gurshaan gill</Link>
        <nav aria-label="primary navigation">
          <Link href="/">home</Link>
          <Link href="/blogs">blogs</Link>
          <GithubLink />
          <SiteControls />
        </nav>
      </header>
      <section className="section" aria-labelledby="projects-title">
        <h2 className={styles.heading} id="projects-title">work</h2>
        <div className={styles.grid}>
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
        <h2 className={styles.heading} id="upcoming-title">upcoming</h2>
        <ul className={styles.upcoming} aria-labelledby="upcoming-title">
          {upcoming.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
