import Link from "next/link";
import { blogs } from "../data";
import { SiteControls } from "@/components/site-controls";
import { GithubLink } from "@/components/github-link";
import { LocationHover } from "@/components/location-hover";
import { AsciiScene } from "@/components/ascii-scene";

export const metadata = { title: "blogs — gurshaan gill" };

export default function Blogs() {
  return (
    <main id="top">
      <header className="site-header">
        <Link className="wordmark" href="/">gurshaan gill</Link>
        <nav aria-label="primary navigation">
          <Link href="/">home</Link>
          <Link href="/projects">work</Link>
          <GithubLink />
          <SiteControls />
        </nav>
      </header>

      <section className="section" aria-labelledby="blogs-title">
        <div className="section-kicker">
          <h1 id="blogs-title">blogs</h1>
          <span>{blogs.length ? `${blogs.length} post${blogs.length === 1 ? "" : "s"}` : "writing about stuff"}</span>
        </div>
        {blogs.length ? (
          <ul className="blog-list">
            {blogs.map((post) => (
              <li key={post.href}>
                <Link href={post.href}>
                  <span className="blog-title">{post.title}</span>
                  <span className="blog-topic">{post.date}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="blog-empty">nothing here yet. first post coming soon.</p>
        )}
        <div className="blog-art-row">
          <LocationHover className="blog-art" place="tokyo, japan">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/blogs/ascii-art-2.png" alt="ascii art of tokyo at dusk, with tokyo tower lit up in the middle" width={1032} height={1376} />
          </LocationHover>
          <AsciiScene />
          <LocationHover className="blog-art" place="matterhorn, switzerland">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/blogs/ascii-art-3.jpg" alt="ascii art of the matterhorn at dusk, with lit-up houses in the valley below" width={900} height={1352} />
          </LocationHover>
        </div>
      </section>
    </main>
  );
}
