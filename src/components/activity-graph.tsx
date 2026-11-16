"use client";

import { CSSProperties, useEffect, useState } from "react";

type Contribution = { date: string; count: number; level: number };

// Keep complete Sunday-based columns, including the current partial week.
function calendar(contributions: Contribution[]) {
  const today = new Date().toISOString().slice(0, 10);
  const end = new Date(`${today}T00:00:00Z`);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - end.getUTCDay() - 25 * 7);
  const byDate = new Map(contributions.map((day) => [day.date, day]));
  return Array.from({ length: 26 * 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return key > today ? null : byDate.get(key) ?? null;
  });
}

export function ActivityGraph() {
  const [days, setDays] = useState<(Contribution | null)[] | null>(null);
  const [status, setStatus] = useState("loading contributions...");
  const [selected, setSelected] = useState<string | null>(null);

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
        if (!contributions.length) throw new Error("Invalid contribution data");
        if (mounted) setDays(calendar(contributions));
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

  const total = days?.reduce((sum, day) => sum + (day?.count ?? 0), 0) ?? 0;
  return (
    <div className="activity">
      <div className="activity-heading">
        <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">
          github / gurshh-rain ↗
        </a>
        <span>{days ? `${total} contributions / 26 weeks` : "26 weeks"}</span>
      </div>
      {days ? (
        <>
          <div className="activity-months" aria-hidden="true">
            {Array.from({ length: 26 }, (_, week) => {
              const day = days.slice(week * 7, week * 7 + 7).find(Boolean);
              const previous = days.slice((week - 1) * 7, week * 7).find(Boolean);
              const month = day?.date.slice(0, 7);
              return (
                <span key={week}>
                  {day && (week === 0 || month !== previous?.date.slice(0, 7))
                    ? new Date(`${day.date}T00:00:00Z`).toLocaleString("en", {
                        month: "short", timeZone: "UTC",
                      }).toLowerCase()
                    : ""}
                </span>
              );
            })}
          </div>
          <div className="activity-grid" aria-label="daily github contribution counts">
            {days.map((day, index) => {
              const label = day
                ? `${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`
                : "";
              return day ? (
                <button
                  type="button"
                  className="activity-cell"
                  data-level={day.level}
                  key={day.date}
                  aria-label={label}
                  title={label}
                  onMouseEnter={() => setSelected(label)}
                  onMouseLeave={() => setSelected(null)}
                  onFocus={() => setSelected(label)}
                  onBlur={() => setSelected(null)}
                  onClick={() => setSelected(label)}
                  style={{ "--delay": Math.floor(index / 7) } as CSSProperties}
                />
              ) : <span key={`empty-${index}`} />;
            })}
          </div>
          <div className="activity-caption">
            <span aria-live="polite">{selected ?? "hover or focus a square to inspect a day"}</span>
            <span className="activity-legend" aria-label="brighter dotted squares indicate more contributions">
              less
              {[0, 1, 2, 3, 4].map((level) => (
                <span key={level} className="activity-cell" data-level={level} aria-hidden="true" />
              ))}
              more
            </span>
          </div>
        </>
      ) : (
        <p className="activity-status" role="status">
          <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">{status}</a>
        </p>
      )}
    </div>
  );
}
