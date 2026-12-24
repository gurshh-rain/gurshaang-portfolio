import used from "@/lib/tokens-used.json";

/** How many AI tokens I've used. `npm run tokens` updates the number. */
export function TokenCounter() {
  return (
    <p className="token-counter">
      <b>{used.total.toLocaleString("en-US")}</b>
      <span>tokens used (by me)</span>
    </p>
  );
}
