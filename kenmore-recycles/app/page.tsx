"use client";

import { useEffect, useMemo, useState } from "react";
import { POLL_OPTIONS, POLL_QUESTION, type PollOption } from "../lib/poll";

type Bin = "Recycle" | "Compost" | "Garbage" | "Drop-off";

type SortItem = {
  name: string;
  icon: string;
  bin: Bin;
  note: string;
  keywords: string;
};

const items: SortItem[] = [
  { name: "Plastic bottle", icon: "🧴", bin: "Recycle", note: "Empty, clean, and dry. Put the cap back on.", keywords: "water soda shampoo jug" },
  { name: "Cardboard box", icon: "📦", bin: "Recycle", note: "Flatten it and keep it clean and dry.", keywords: "shipping cereal paperboard" },
  { name: "Metal can", icon: "🥫", bin: "Recycle", note: "Empty and rinse. Labels can stay on.", keywords: "aluminum tin steel soup" },
  { name: "Glass bottle or jar", icon: "🫙", bin: "Recycle", note: "Empty and rinse. No broken glass or drinkware.", keywords: "sauce jam beverage" },
  { name: "Office paper", icon: "📄", bin: "Recycle", note: "Keep it dry. Staples and envelope windows are okay.", keywords: "mail newspaper magazine" },
  { name: "Food scraps", icon: "🍎", bin: "Compost", note: "Food goes in the compost—remove stickers and plastic.", keywords: "fruit vegetable meat dairy leftovers" },
  { name: "Greasy pizza box", icon: "🍕", bin: "Compost", note: "Food-soiled cardboard can be composted. Recycle a clean lid.", keywords: "oil cheese cardboard" },
  { name: "Paper towel", icon: "🧻", bin: "Compost", note: "Compost if used with food or water—not chemicals.", keywords: "napkin tissue food soiled" },
  { name: "Plastic bag or wrap", icon: "🛍️", bin: "Drop-off", note: "Never put it in curbside recycling. Reuse it or use an approved film drop-off.", keywords: "grocery bread bubble wrap film" },
  { name: "Battery", icon: "🔋", bin: "Drop-off", note: "Keep batteries out of every curbside cart. Use a battery collection site.", keywords: "lithium alkaline rechargeable" },
  { name: "Electronics", icon: "💻", bin: "Drop-off", note: "Computers, monitors, and TVs need an E-Cycle location.", keywords: "laptop television monitor computer" },
  { name: "Disposable cup", icon: "🥤", bin: "Garbage", note: "Most coated cups and plastic-lined lids are not curbside recyclable.", keywords: "coffee soda straw lid" },
  { name: "Plastic utensils", icon: "🍴", bin: "Garbage", note: "Forks, spoons, knives, and straws are too small and the wrong shape for curbside recycling.", keywords: "fork spoon knife straw takeout" },
  { name: "Chip or snack bag", icon: "🍿", bin: "Garbage", note: "Flexible multi-layer packaging cannot go in the curbside recycling bin.", keywords: "candy pouch wrapper foil lined" },
  { name: "Foam block", icon: "⬜", bin: "Drop-off", note: "Clean white packing blocks may be accepted at a special drop-off—not in the curbside bin.", keywords: "styrofoam polystyrene packing" },
  { name: "Light bulb", icon: "💡", bin: "Drop-off", note: "Use a bulb collection site. Never place fluorescent bulbs in a curbside cart.", keywords: "led cfl fluorescent tube lamp" },
  { name: "Clothing", icon: "👕", bin: "Drop-off", note: "Donate usable clothing or use a textile collection program. Do not put it loose in recycling.", keywords: "shirt shoes fabric textile" },
  { name: "Medicine", icon: "💊", bin: "Drop-off", note: "Use an authorized medicine take-back location—never a recycling or compost bin.", keywords: "pill prescription bottle medication" },
  { name: "Ceramic mug", icon: "☕", bin: "Garbage", note: "Ceramics and drinkware melt differently from container glass and cannot go in curbside recycling.", keywords: "cup plate pottery glassware" },
  { name: "Clean paper bag", icon: "🛍️", bin: "Recycle", note: "Paper bags can be recycled when they are clean and dry.", keywords: "grocery kraft sack" },
];

const binMeta: Record<Bin, { color: string; symbol: string }> = {
  Recycle: { color: "blue", symbol: "↻" },
  Compost: { color: "green", symbol: "❧" },
  Garbage: { color: "gray", symbol: "×" },
  "Drop-off": { color: "orange", symbol: "→" },
};

const emptyPollResults = Object.fromEntries(POLL_OPTIONS.map((option) => [option, 0])) as Record<PollOption, number>;

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeBin, setActiveBin] = useState<Bin | "All">("All");
  const [showAll, setShowAll] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [pollResults, setPollResults] = useState(emptyPollResults);
  const [pollTotal, setPollTotal] = useState(0);
  const [votedOption, setVotedOption] = useState<PollOption | null>(null);
  const [pollStatus, setPollStatus] = useState<"loading" | "ready" | "voting" | "error">("loading");

  useEffect(() => {
    fetch("/api/poll")
      .then(async (response) => {
        if (!response.ok) throw new Error("Poll unavailable");
        return response.json() as Promise<{ results: Record<PollOption, number>; total: number }>;
      })
      .then((data) => {
        const savedOption = window.localStorage.getItem("kenmore-poll-vote");
        if (POLL_OPTIONS.includes(savedOption as PollOption)) setVotedOption(savedOption as PollOption);
        setPollResults(data.results);
        setPollTotal(data.total);
        setPollStatus("ready");
      })
      .catch(() => setPollStatus("error"));
  }, []);

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      const searchable = `${item.name} ${item.keywords}`.toLowerCase();
      const matchesText = !normalized || normalized.split(/\s+/).every((term) => searchable.includes(term));
      const matchesBin = activeBin === "All" || item.bin === activeBin;
      return matchesText && matchesBin;
    });
  }, [query, activeBin]);

  const isDefaultView = query.trim() === "" && activeBin === "All";
  const displayedItems = isDefaultView && !showAll ? visibleItems.slice(0, 8) : visibleItems;

  function pickItem(name: string) {
    setQuery(name);
    setActiveBin("All");
    setShowAll(true);
    window.setTimeout(() => document.getElementById("guide")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function resetGuide() {
    setQuery("");
    setActiveBin("All");
    setShowAll(false);
  }

  async function sharePoster() {
    const posterUrl = `${window.location.origin}/poster/kenmore-recycling-poster.pdf`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Sort It Right, Kenmore!",
          text: "A quick visual guide for sorting everyday waste in Kenmore.",
          url: posterUrl,
        });
        setShareStatus("Shared");
        return;
      } catch {
        // Some desktop browsers expose the share menu but cannot open it.
      }
    }

    try {
      await navigator.clipboard.writeText(posterUrl);
      setShareStatus("Link copied");
    } catch {
      setShareStatus("Open the PDF, then copy its address to share it.");
    }
  }

  async function voteInPoll(option: PollOption) {
    if (votedOption || pollStatus === "voting") return;
    setPollStatus("voting");

    let voterKey = window.localStorage.getItem("kenmore-poll-voter");
    if (!voterKey) {
      voterKey = crypto.randomUUID();
      window.localStorage.setItem("kenmore-poll-voter", voterKey);
    }

    try {
      const response = await fetch("/api/poll", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ option, voterKey }),
      });
      if (!response.ok) throw new Error("Vote failed");

      const data = (await response.json()) as {
        results: Record<PollOption, number>;
        total: number;
        votedOption: PollOption;
      };
      setPollResults(data.results);
      setPollTotal(data.total);
      setVotedOption(data.votedOption);
      window.localStorage.setItem("kenmore-poll-vote", data.votedOption);
      setPollStatus("ready");
    } catch {
      setPollStatus("error");
    }
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Kenmore Recycles home">
          <span className="brand-mark" aria-hidden="true">↻</span>
          <span>Kenmore Recycles</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#guide">Guide</a>
          <a href="#poster">Poster</a>
          <a href="#poll">Poll</a>
          <a href="#project">About</a>
          <a href="#support">Support</a>
        </nav>
      </header>

      <section className="clean-hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Kenmore, Washington</p>
          <h1>Know where it goes.<br /><em>In seconds.</em></h1>
          <p className="hero-lede">
            A simple local guide for recycling, compost, garbage, and special drop-off items.
          </p>
          <div className="trust-row" aria-label="Project principles">
            <span>King County guidance</span>
            <span>No account needed</span>
          </div>
        </div>

        <div className="finder-card" aria-label="Item finder">
          <div className="finder-top">
            <span className="finder-icon" aria-hidden="true">⌕</span>
            <div><p>ITEM FINDER</p><h2>What are you holding?</h2></div>
          </div>
          <label className="hero-search">
            <span className="sr-only">Search for an item</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search an item…"
              autoComplete="off"
            />
            {query ? <button onClick={() => setQuery("")} aria-label="Clear search">×</button> : <span aria-hidden="true">↵</span>}
          </label>
          <div className="quick-picks" aria-label="Example searches">
            <span>Try one:</span>
            {[
              ["Plastic bag", "🛍️"],
              ["Pizza box", "🍕"],
              ["Battery", "🔋"],
              ["Coffee cup", "🥤"],
            ].map(([name, icon]) => <button key={name} onClick={() => pickItem(name)}>{icon} {name}</button>)}
          </div>
        </div>
      </section>

      <section className="guide-section" id="guide">
        <div className="guide-head">
          <div><p className="kicker">SORTING GUIDE</p><h2>{query ? `Results for “${query}”` : activeBin === "All" ? "Common items" : activeBin}</h2></div>
          <p className="result-count">{isDefaultView && !showAll ? `${displayedItems.length} of ${visibleItems.length} shown` : `${visibleItems.length} ${visibleItems.length === 1 ? "item" : "items"}`}</p>
        </div>

        <div className="guide-toolbar">
          <div className="filter-row" aria-label="Filter by destination">
            {(["All", "Recycle", "Compost", "Garbage", "Drop-off"] as const).map((bin) => (
              <button
                key={bin}
                className={activeBin === bin ? "active" : ""}
                onClick={() => { setActiveBin(bin); setShowAll(true); }}
                aria-pressed={activeBin === bin}
              >
                {bin}
              </button>
            ))}
          </div>
          {(query || activeBin !== "All") && <button className="reset-button" onClick={resetGuide}>Reset guide</button>}
        </div>

        <div className="item-grid" aria-live="polite">
          {displayedItems.map((item) => {
            const meta = binMeta[item.bin];
            return (
              <article className={`sort-card ${meta.color}`} key={item.name}>
                <div className="sort-icon" aria-hidden="true">{item.icon}</div>
                <div className="sort-copy">
                  <span className="bin-label"><i aria-hidden="true">{meta.symbol}</i>{item.bin}</span>
                  <h3>{item.name}</h3>
                  <p>{item.note}</p>
                </div>
              </article>
            );
          })}
          {visibleItems.length === 0 && (
            <div className="empty-state">
              <span aria-hidden="true">?</span>
              <div>
                <h3>We do not have that item yet.</h3>
                <p>Use King County’s official lookup before putting it in a bin.</p>
                <a href="https://info.kingcounty.gov/services/recycling-garbage/solid-waste/what-do-i-do-with/" target="_blank" rel="noreferrer">Open official lookup ↗</a>
              </div>
            </div>
          )}
        </div>

        {isDefaultView && !showAll && <button className="show-all" onClick={() => setShowAll(true)}>Show all 20 items <span>↓</span></button>}
      </section>

      <section className="rule-bar" aria-label="Three key recycling rules">
        <article><span>01</span><div><b>Recycle the top five</b><p>Paper, cardboard, bottles and tubs, glass containers, and metal cans.</p></div></article>
        <article><span>02</span><div><b>Empty, clean, dry</b><p>A quick rinse is enough. Keep food and liquids out.</p></div></article>
        <article><span>03</span><div><b>No plastic bags</b><p>Reuse them or take eligible film to a special drop-off.</p></div></article>
      </section>

      <section className="poster-section" id="poster">
        <div className="poster-header">
          <div>
            <p className="kicker">SHAREABLE POSTER</p>
            <h2>Print it. Post it.<br />Pass it on.</h2>
          </div>
          <div className="poster-intro">
            <p>A double-sided, letter-size sorting guide for homes, classrooms, community boards, and neighbors.</p>
            <div className="poster-tags"><span>2 pages</span><span>US Letter</span><span>Full color</span></div>
            <div className="poster-actions">
              <a className="poster-primary" href="/poster/kenmore-recycling-poster.pdf" download>Download PDF <b aria-hidden="true">↓</b></a>
              <button onClick={sharePoster}>Share poster <b aria-hidden="true">↗</b></button>
              <a className="poster-text-link" href="/poster/kenmore-recycling-poster.pdf" target="_blank" rel="noreferrer">Open full size</a>
            </div>
            <p className="share-status" aria-live="polite">{shareStatus}</p>
          </div>
        </div>

        <div className="poster-preview">
          <figure>
            <a href="/poster/kenmore-poster-front.png" target="_blank" rel="noreferrer">
              <img src="/poster/kenmore-poster-front.png" alt="Front of Sort It Right, Kenmore poster with recycle, compost, and garbage columns" />
            </a>
            <figcaption><span>01</span><b>Front: quick sorting guide</b></figcaption>
          </figure>
          <figure>
            <a href="/poster/kenmore-poster-back.png" target="_blank" rel="noreferrer">
              <img src="/poster/kenmore-poster-back.png" alt="Back of Sort It Right, Kenmore poster explaining five commonly confusing items" />
            </a>
            <figcaption><span>02</span><b>Back: confusing items explained</b></figcaption>
          </figure>
        </div>
      </section>

      <section className="poll-section" id="poll">
        <div className="poll-copy">
          <p className="kicker">COMMUNITY POLL</p>
          <h2>Help choose<br />what comes next.</h2>
          <p>Pick the recycling topic you want this project to explain with a new visual guide.</p>
          <div className="poll-note"><span aria-hidden="true">✓</span><p><b>No account or email.</b><br />One anonymous vote per browser.</p></div>
        </div>

        <div className="poll-card">
          <div className="poll-card-top">
            <span>THIS MONTH’S QUESTION</span>
            <b>{pollTotal} {pollTotal === 1 ? "vote" : "votes"}</b>
          </div>
          <h3>{POLL_QUESTION}</h3>
          <div className="poll-options" aria-live="polite" aria-busy={pollStatus === "loading" || pollStatus === "voting"}>
            {POLL_OPTIONS.map((option, index) => {
              const votes = pollResults[option] ?? 0;
              const percentage = pollTotal ? Math.round((votes / pollTotal) * 100) : 0;
              const showResults = Boolean(votedOption);
              return (
                <button
                  key={option}
                  onClick={() => voteInPoll(option)}
                  disabled={Boolean(votedOption) || pollStatus === "loading" || pollStatus === "voting"}
                  className={votedOption === option ? "selected" : ""}
                  aria-pressed={votedOption === option}
                >
                  <span className="poll-option-number">0{index + 1}</span>
                  <span className="poll-option-label">{option}</span>
                  {showResults && <span className="poll-percent">{percentage}%</span>}
                  {showResults && <i style={{ width: `${percentage}%` }} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className={`poll-message ${pollStatus === "error" ? "error" : ""}`}>
            {pollStatus === "loading" && "Loading the poll…"}
            {pollStatus === "voting" && "Saving your vote…"}
            {pollStatus === "error" && "The poll is temporarily unavailable. Please try again later."}
            {pollStatus === "ready" && votedOption && `Thanks — you voted for ${votedOption}.`}
            {pollStatus === "ready" && !votedOption && "Choose one answer to see the community results."}
          </p>
        </div>
      </section>

      <section className="project-section" id="project">
        <div className="section-label"><p className="kicker">ABOUT THE PROJECT</p><span>Student-led · Kenmore, WA</span></div>
        <div className="project-content">
          <h2>Less guessing.<br />Better sorting.</h2>
          <p className="project-lede">Kenmore Recycles turns official local rules into quick, visual answers. It focuses on the items people actually find confusing—not only easy examples.</p>
          <div className="project-points">
            <article><b>Ask</b><p>Collect common recycling questions.</p></article>
            <article><b>Check</b><p>Verify answers using official sources.</p></article>
            <article><b>Share</b><p>Make the guidance easy to use.</p></article>
          </div>
        </div>
      </section>

      <section className="support-section" id="support">
        <div className="support-copy">
          <p className="kicker">SUPPORT THE PROJECT</p>
          <h2>Helpful at every level.</h2>
          <p>Using or sharing the guide helps. Donations are optional and are never required to use the project.</p>
          <div className="support-actions">
            <span>✓ Learn one rule</span><span>✓ Share the guide</span><span>✓ Donate only if you want</span>
          </div>
        </div>
        <aside className="fund-card">
          <div className="optional-badge">OPTIONAL</div>
          <h3>Community materials fund</h3>
          <p>Contributions may support printed guides, durable signs, labels, and basic table supplies.</p>
          <details><summary>How donations will be tracked</summary><p>An adult-supervised two-person count, a private amount log without donor names, and a public total after the event.</p></details>
          <small>This website does not collect money. In-person details will appear only after the location and adult supervision are confirmed.</small>
        </aside>
      </section>

      <section className="faq-section">
        <div className="faq-title"><p className="kicker">QUICK ANSWERS</p><h2>Questions</h2></div>
        <div className="faq-list">
          <details>
            <summary>Do I need to donate?</summary>
            <p>No. The project is educational first. Asking a sorting question, using the guide, or sharing it is already helpful.</p>
          </details>
          <details>
            <summary>Why can’t plastic bags go in recycling?</summary>
            <p>They tangle in sorting equipment. Reuse them, take eligible film to an approved drop-off, or place them in the garbage.</p>
          </details>
          <details>
            <summary>What if the guide does not list my item?</summary>
            <p>Do not guess. Check King County’s official lookup tool. If you still cannot confirm it, keep it out of recycling to prevent contamination.</p>
          </details>
          <details>
            <summary>Are these rules for every city?</summary>
            <p>No. This guide is designed around Kenmore and King County guidance. Collection rules can differ elsewhere and can change over time.</p>
          </details>
        </div>
      </section>

      <section className="sources-section">
        <div><p className="kicker">OFFICIAL SOURCES</p><h2>Check before you guess.</h2></div>
        <div className="source-links">
          <a href="https://kingcounty.gov/en/dept/dnrp/waste-services/garbage-recycling-compost/services/recycling/how-to-recycle-right" target="_blank" rel="noreferrer"><span>King County</span>How to recycle right <b>↗</b></a>
          <a href="https://info.kingcounty.gov/services/recycling-garbage/solid-waste/what-do-i-do-with/" target="_blank" rel="noreferrer"><span>King County</span>“What do I do with…?” lookup <b>↗</b></a>
          <a href="https://www.kenmorewa.gov/services/utilities" target="_blank" rel="noreferrer"><span>City of Kenmore</span>Local recycling resources <b>↗</b></a>
        </div>
      </section>

      <footer>
        <a className="brand" href="#top"><span className="brand-mark">↻</span><span>Kenmore Recycles</span></a>
        <p>Student-led in Kenmore, Washington · Guidance reviewed August 2026</p>
        <a className="back-top" href="#top">Back to top ↑</a>
      </footer>
    </main>
  );
}
