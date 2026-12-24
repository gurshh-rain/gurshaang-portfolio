// Updates the "tokens used (by me)" counter: npm run tokens
//
// Adds up every token Claude Code and Devin have recorded on this computer (input, output and
// cache) and writes only the total to src/lib/tokens-used.json. Only usage numbers are used,
// never what was said.
import { createReadStream } from "node:fs";
import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createInterface } from "node:readline";

const claude = join(homedir(), ".claude");
const devin = join(homedir(), ".local/share/devin/cli/sessions.db");
const output = new URL("../src/lib/tokens-used.json", import.meta.url);

const localDay = (date) => date.toLocaleDateString("en-CA"); // yyyy-mm-dd

// Claude Code keeps an all-time tally up to the last full day; newer replies are in its logs.
const stats = JSON.parse(await readFile(join(claude, "stats-cache.json"), "utf8"));
let claudeTotal = 0;
for (const use of Object.values(stats.modelUsage))
  claudeTotal += use.inputTokens + use.outputTokens + use.cacheReadInputTokens + use.cacheCreationInputTokens;

// a reply is logged several times while it streams in, so keep the largest count for each one
const replies = new Map();
const projects = join(claude, "projects");
for (const name of await readdir(projects, { recursive: true })) {
  if (!name.endsWith(".jsonl")) continue;
  const path = join(projects, name);
  if (localDay((await stat(path)).mtime) <= stats.lastComputedDate) continue;
  for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) {
    if (!line.includes('"usage"')) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const usage = entry.type === "assistant" && entry.message?.usage;
    if (!usage || localDay(new Date(entry.timestamp)) <= stats.lastComputedDate) continue;
    const tokens = (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0) +
      (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
    const key = `${entry.message.id}:${entry.requestId}`;
    replies.set(key, Math.max(tokens, replies.get(key) ?? 0));
  }
}
for (const tokens of replies.values()) claudeTotal += tokens;

// Devin copies earlier replies whenever a conversation branches, so count each request once.
const database = new DatabaseSync(devin, { readOnly: true });
const devinTotal = database.prepare(`
  select coalesce(sum(tokens), 0) as total from (
    select max(
      coalesce(json_extract(metrics, '$.input_tokens'), 0) +
      coalesce(json_extract(metrics, '$.output_tokens'), 0) +
      coalesce(json_extract(metrics, '$.cache_read_tokens'), 0) +
      coalesce(json_extract(metrics, '$.cache_creation_tokens'), 0)) as tokens
    from (
      select json_extract(chat_message, '$.metadata.request_id') as request,
             json_extract(chat_message, '$.metadata.metrics') as metrics
      from message_nodes)
    where metrics is not null
    group by request)`).get().total;
database.close();

const total = claudeTotal + devinTotal;
const show = (number) => number.toLocaleString("en-US");
console.log(`claude code ${show(claudeTotal)} + devin ${show(devinTotal)}`);

// the counter only goes up, even on a new computer or after old logs are cleared
const before = JSON.parse(await readFile(output, "utf8").catch(() => '{"total":0}')).total;
if (!Number.isSafeInteger(total)) throw new Error(`Unexpected total: ${total}`);
await writeFile(output, `${JSON.stringify({ total: Math.max(total, before) })}\n`);
console.log(`${show(before)} -> ${show(Math.max(total, before))} tokens`);
