import Link from "next/link";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { ScrollReveal } from "@/components/scroll-reveal";
import styles from "../../projects/blog.module.css";

export const metadata = {
  title: "start before you're ready — gurshaan gill",
  description: "why the fastest way to learn something is to build a bad version of it first.",
};

export default function StartBeforeYoureReady() {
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
          <Link className={styles.back} href="/blogs">← blogs</Link>
          <h1 className={styles.title}>start before you&apos;re ready</h1>
          <p className={styles.meta}>
            <span>nov 27, 2026</span>
            <span>2 min read</span>
          </p>

          <p>
            a lot of people want to learn something by reading about it until they feel ready.
            more lectures, another tutorial, one more chapter, and then they&apos;ll build the
            thing. the problem is you never really feel ready, and half of what you read is gone
            a week later anyway.
          </p>

          <p>
            i think it&apos;s better to just start. pick something slightly too hard and make a
            bad version of it. it&apos;ll break, and whatever breaks is the next thing you go
            learn. you still read a ton, you&apos;re just reading because you&apos;re stuck on
            something specific, and that stuff actually stays in your head.
          </p>

          <h2>ok but why does this actually work</h2>
          <p>
            when something doesn&apos;t work you find out pretty fast what you don&apos;t
            understand. no textbook can tell you that, because it doesn&apos;t know what
            you&apos;re building.
          </p>
          <p>
            also your first version is going to be shit, and that&apos;s fine. nobody&apos;s
            looking at it. you just need something on the screen (or the desk) that you can
            make less bad.
          </p>
          <p>
            and getting something half working is weirdly motivating. it&apos;s way easier to
            come back to a project that sort of runs than to one that&apos;s still just an idea
            in a notes app.
          </p>

          <h2>one thing though</h2>
          <p>
            starting early doesn&apos;t mean skipping the basics. you just run into them when they
            actually matter. when something breaks, slow down and figure out <i>why</i> instead of
            poking at it until it runs. that&apos;s the difference between building stuff and
            actually learning from it.
          </p>

          <p>
            so pick the project that feels a bit out of reach and start it this week. you&apos;ll
            feel less ready than you want to, which is kind of the point.
          </p>
        </article>
      </ScrollReveal>
    </main>
  );
}
