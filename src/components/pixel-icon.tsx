/** An icon drawn as pixel art on a grid 7 pixels tall, 1.5 css pixels to each one. */
export function PixelIcon({ path, columns = 7 }: { path: string; columns?: number }) {
  return (
    <svg
      className="pixel-icon"
      width={columns * 1.5}
      height={10.5}
      viewBox={`0 0 ${columns} 7`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="currentColor" d={path} />
    </svg>
  );
}
