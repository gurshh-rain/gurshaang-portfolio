import Link from "next/link";
import type { Project } from "../data";
import styles from "./projects.module.css";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export function ProjectCard({ project }: { project: Project }) {
  const href = project.blog ?? project.live ?? project.github ?? "#";
  const linkProps = project.blog ? {} : external;

  return (
    <article className={styles.card} id={project.id}>
      <Link
        className={styles.thumb}
        href={href}
        {...linkProps}
        tabIndex={-1}
        aria-hidden="true"
        style={project.thumbBackground ? { background: project.thumbBackground } : undefined}
      >
        {project.video && (
          <video
            src={project.video}
            poster={project.poster}
            style={project.cover ? { objectFit: "cover", objectPosition: project.coverPosition } : undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        )}
        {!project.video && project.image && (
          // eslint-disable-next-line @next/next/no-img-element -- small static thumbnails, nothing to optimize
          <img src={project.image} alt="" loading="lazy" decoding="async" style={project.cover ? { objectFit: "cover", objectPosition: project.coverPosition } : undefined} />
        )}
      </Link>
      <div className={styles.details}>
        <div className={styles.titleLine}>
          <h3>
            <Link href={href} {...linkProps}>{project.title}</Link>
            {project.status && <span className={styles.status}> {project.status}</span>}
          </h3>
          <div className={styles.links}>
            {project.github && (
              <a className={styles.iconLink} href={project.github} {...external} title="github" aria-label={`${project.title} on github`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                </svg>
              </a>
            )}
            {project.live && (
              <a className={`${styles.iconLink} ${styles.live}`} href={project.live} {...external} title="open live site" aria-label={`open ${project.title} live site`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            )}
          </div>
        </div>
        {project.description && <p className={styles.desc}>{project.description}</p>}
      </div>
    </article>
  );
}
