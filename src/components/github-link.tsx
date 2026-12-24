/** The email, github and linkedin icon nav links (rendered in [ ] by the global .icon-link style), shared by every page header. */
export function GithubLink() {
  return (
    <>
    <a className="icon-link" href="mailto:gurshaan1124@gmail.com" aria-label="email gurshaan" aria-haspopup="dialog">
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 5.5h18v13H3zM3.5 6l8.5 7 8.5-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </a>
    <a className="icon-link" href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer" aria-label="gurshaan on github">
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.23c-3.22.7-3.9-1.37-3.9-1.37-.52-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.57-.29-5.28-1.28-5.28-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.05 0 0 .97-.31 3.16 1.18a10.97 10.97 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.58.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.71 5.39-5.29 5.68.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
      </svg>
    </a>
    <a className="icon-link" href="https://www.linkedin.com/in/gurshaan-gill-5b48603a4/" target="_blank" rel="noreferrer" aria-label="gurshaan on linkedin">
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M5.2 8.4H1.6V20h3.6V8.4ZM3.4 3A2.1 2.1 0 1 0 3.4 7.2 2.1 2.1 0 0 0 3.4 3ZM22.4 13.3c0-3.5-1.9-5.2-4.5-5.2-2.1 0-3 1.1-3.5 1.9V8.4h-3.6V20h3.6v-5.7c0-1.5.3-3 2.2-3 1.9 0 1.9 1.8 1.9 3.1V20h3.6l.3-6.7Z" />
      </svg>
    </a>
    </>
  );
}
