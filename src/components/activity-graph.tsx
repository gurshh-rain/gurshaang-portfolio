"use client";

import { CSSProperties, KeyboardEvent, useEffect, useRef, useState } from "react";

type Contribution = { date: string; count: number; level: number };
type Tip = { index: number; x: number; y: number; shift: number };

const LENGTH = 26 * 7;
const PROFILE = "https://github.com/gurshh-rain";

const utc = (date: string) => new Date(`${date}T00:00:00Z`);

const describe = (day: Contribution) =>
  `${day.count || "no"} contribution${day.count === 1 ? "" : "s"} on ${utc(day.date).toLocaleString(
    "en-US",
    { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" },
  )}`;

// The most recent 182 days, oldest first. Both partial weeks stay on screen, so the
// headline total always matches the cells below it.
function recentDays(contributions: Contribution[]) {
  const today = new Date().toISOString().slice(0, 10);
  return contributions
    .filter((day) => day.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-LENGTH);
}

// One label per month, skipping a month too short to fit its name.
function monthLabels(days: Contribution[], offset: number, weeks: number) {
  const starts = days.flatMap((day, index) =>
    index === 0 || day.date.endsWith("-01")
      ? [{ date: day.date, week: Math.floor((index + offset) / 7) }]
      : [],
  );
  return starts.flatMap((start, index) => {
    const end = starts[index + 1]?.week ?? weeks;
    if (index < starts.length - 1 && end - start.week < 3) return [];
    return [{
      ...start,
      end,
      name: utc(start.date).toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    }];
  });
}

export function ActivityGraph() {
  const [days, setDays] = useState<Contribution[] | null>(null);
  const [status, setStatus] = useState("loading contributions...");
  const [tip, setTip] = useState<Tip | null>(null);
  // Only one cell is in the tab order; arrow keys move between the rest.
  const [current, setCurrent] = useState(LENGTH - 1);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let mounted = true;

    fetch("https://github-contributions-api.jogruber.de/v4/gurshh-rain?y=last", {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Contribution request failed");
        const data = await response.json();
        if (!Array.isArray(data.contributions) || !data.contributions.length)
          throw new Error("No contribution data");
        const contributions: Contribution[] = data.contributions.filter(
          (day: Contribution) =>
            /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
            Number.isInteger(day.count) && day.count >= 0 &&
            Number.isInteger(day.level) && day.level >= 0 && day.level <= 4,
        );
        const recent = recentDays(contributions);
        if (!recent.length) throw new Error("Invalid contribution data");
        if (mounted) {
          setDays(recent);
          setCurrent(recent.length - 1);
        }
      })
      .catch(() => {
        if (mounted) setStatus("contributions unavailable — view on github ↗");
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      mounted = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  if (!days) {
    return (
      <div className="activity">
        <p className="activity-status" role="status">
          <a href={PROFILE} target="_blank" rel="noreferrer">{status}</a>
        </p>
      </div>
    );
  }

  const total = days.reduce((sum, day) => sum + day.count, 0);
  const offset = utc(days[0].date).getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);

  function show(index: number, cell: HTMLElement) {
    if (!root.current) return;
    const box = root.current.getBoundingClientRect();
    const bounds = cell.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2 - box.left;
    // Shifting by the same fraction as the position keeps the tip inside the graph.
    setTip({ index, x, y: bounds.top - box.top, shift: (x / box.width) * -100 });
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Escape") return setTip(null);
    const last = days!.length - 1;
    const next = ({
      ArrowLeft: index - 7,
      ArrowRight: index + 7,
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: last,
    } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const cell = grid.current?.children[Math.max(0, Math.min(last, next))];
    if (cell instanceof HTMLElement) cell.focus();
  }

  return (
    <div className="activity" ref={root} style={{ "--weeks": weeks } as CSSProperties}>
      <a className="activity-total" href={PROFILE} target="_blank" rel="noreferrer">
        {total.toLocaleString("en-US")} contributions in the last six months
      </a>
      <div className="activity-months" aria-hidden="true">
        {monthLabels(days, offset, weeks).map((label) => (
          <span
            key={label.date}
            style={{
              gridColumn: `${label.week + 1} / ${label.end + 1}`,
              justifySelf: weeks - label.week < 3 ? "end" : undefined,
            }}
          >
            {label.name}
          </span>
        ))}
      </div>
      <div
        className="activity-grid"
        ref={grid}
        role="group"
        aria-label="github contributions by day. use arrow keys to explore."
        onMouseLeave={() => setTip(null)}
      >
        {days.map((day, index) => {
          const week = Math.floor((index + offset) / 7);
          const row = (index + offset) % 7;
          return (
            <button
              type="button"
              className="activity-cell"
              key={day.date}
              data-level={day.level}
              data-active={tip?.index === index || undefined}
              aria-label={describe(day)}
              tabIndex={index === current ? 0 : -1}
              onMouseEnter={(event) => show(index, event.currentTarget)}
              onClick={(event) => show(index, event.currentTarget)}
              onFocus={(event) => {
                setCurrent(index);
                show(index, event.currentTarget);
              }}
              onBlur={() => setTip(null)}
              onKeyDown={(event) => onKeyDown(event, index)}
              style={{ gridArea: `${row + 1} / ${week + 1}`, "--delay": week + row } as CSSProperties}
            />
          );
        })}
      </div>
      {tip && (
        <span
          className="activity-tip"
          aria-hidden="true"
          style={{
            left: tip.x,
            top: tip.y,
            transform: `translate(${tip.shift}%, calc(-100% - 6px))`,
          }}
        >
          {describe(days[tip.index])}
        </span>
      )}
    </div>
  );
}
