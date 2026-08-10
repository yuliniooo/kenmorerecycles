import { getD1 } from "../../../db";
import { isPollOption, POLL_OPTIONS, POLL_QUESTION, type PollOption } from "../../../lib/poll";

type PollCounts = Record<PollOption, number>;

async function ensurePollTable() {
  const d1 = await getD1();
  await d1.batch([
    d1.prepare(`CREATE TABLE IF NOT EXISTS poll_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      option TEXT NOT NULL,
      voter_key TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch()) NOT NULL
    )`),
    d1.prepare(
      "CREATE UNIQUE INDEX IF NOT EXISTS poll_votes_voter_key_unique ON poll_votes (voter_key)",
    ),
    d1.prepare("CREATE INDEX IF NOT EXISTS poll_votes_option_idx ON poll_votes (option)"),
  ]);
  return d1;
}

async function readResults() {
  const d1 = await ensurePollTable();
  const query = await d1.prepare("SELECT option, COUNT(*) AS votes FROM poll_votes GROUP BY option")
    .all<{ option: string; votes: number }>();

  const results = Object.fromEntries(POLL_OPTIONS.map((option) => [option, 0])) as PollCounts;
  for (const row of query.results) {
    const option: unknown = row.option;
    if (isPollOption(option)) results[option] = Number(row.votes);
  }

  return {
    question: POLL_QUESTION,
    results,
    total: Object.values(results).reduce((sum, votes) => sum + votes, 0),
  };
}

export async function GET() {
  try {
    return Response.json(await readResults());
  } catch {
    return Response.json({ error: "Poll results are temporarily unavailable." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) {
      return Response.json({ error: "This vote must come from the site." }, { status: 403 });
    }

    const payload = (await request.json()) as { option?: unknown; voterKey?: unknown };
    if (!isPollOption(payload.option)) {
      return Response.json({ error: "Choose one of the listed answers." }, { status: 400 });
    }
    if (typeof payload.voterKey !== "string" || !/^[a-f0-9-]{20,64}$/i.test(payload.voterKey)) {
      return Response.json({ error: "This vote could not be verified." }, { status: 400 });
    }

    const d1 = await ensurePollTable();
    await d1
      .prepare("INSERT OR IGNORE INTO poll_votes (option, voter_key) VALUES (?, ?)")
      .bind(payload.option, payload.voterKey)
      .run();

    const savedVote = await d1
      .prepare("SELECT option FROM poll_votes WHERE voter_key = ? LIMIT 1")
      .bind(payload.voterKey)
      .first<{ option: string }>();

    return Response.json({ ...(await readResults()), votedOption: savedVote?.option ?? payload.option });
  } catch {
    return Response.json({ error: "Your vote could not be saved. Please try again." }, { status: 500 });
  }
}
