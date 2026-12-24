import { PixelIcon } from "@/components/pixel-icon";

// one run of pixels per subpath
const MAIL = "M0 0h9v1h-9zM0 1h2v1h-2zM7 1h2v1h-2zM0 2h1v1h-1zM2 2h1v1h-1zM6 2h1v1h-1zM8 2h1v1h-1zM0 3h1v1h-1zM3 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1zM8 4h1v1h-1zM0 5h1v1h-1zM8 5h1v1h-1zM0 6h9v1h-9z";
const GITHUB = "M2 0h5v1h-5zM1 1h1v1h-1zM3 1h3v1h-3zM7 1h1v1h-1zM0 2h2v1h-2zM7 2h2v1h-2zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h2v1h-2zM7 4h2v1h-2zM1 5h2v1h-2zM6 5h2v1h-2zM2 6h1v1h-1zM6 6h1v1h-1z";
const LINKEDIN = "M0 0h2v1h-2zM0 1h2v1h-2zM0 3h2v1h-2zM3 3h4v1h-4zM0 4h2v1h-2zM3 4h2v1h-2zM6 4h2v1h-2zM0 5h2v1h-2zM3 5h2v1h-2zM6 5h2v1h-2zM0 6h2v1h-2zM3 6h2v1h-2zM6 6h2v1h-2z";

/** The email, github and linkedin icon nav links (rendered in [ ] by the global .icon-link style), shared by every page header. */
export function GithubLink() {
  return (
    <>
      <a className="icon-link" href="mailto:gurshaan1124@gmail.com" aria-label="email gurshaan" aria-haspopup="dialog">
        <PixelIcon columns={9} path={MAIL} />
      </a>
      <a className="icon-link" href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer" aria-label="gurshaan on github">
        <PixelIcon columns={9} path={GITHUB} />
      </a>
      <a className="icon-link" href="https://www.linkedin.com/in/gurshaan-gill-5b48603a4/" target="_blank" rel="noreferrer" aria-label="gurshaan on linkedin">
        <PixelIcon columns={8} path={LINKEDIN} />
      </a>
    </>
  );
}
