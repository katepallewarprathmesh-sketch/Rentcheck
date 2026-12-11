"use client";

import { useState } from "react";
import { track } from "@/components/analytics";

export function FeedbackWidget({ reportId }: { reportId: string }) {
  const [vote, setVote] = useState<"positive" | "negative" | null>(null);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(v: "positive" | "negative") {
    setVote(v);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, vote: v, note: note.trim() || undefined }),
      });
      if (!res.ok) throw new Error("failed");
      track("feedback_submitted", { vote: v });
      setDone(true);
    } catch {
      setError("Couldn't save that — please try again.");
      setVote(null);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card flex items-start gap-3 p-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-2 text-sage">
          <CheckIcon />
        </span>
        <div>
          <p className="font-semibold text-ink">Thanks — noted.</p>
          <p className="mt-0.5 text-sm text-mut">
            Direct feedback like this is how the estimates get sharper.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <p className="font-semibold text-ink">Does this estimate match what you&apos;re seeing?</p>
      <p className="mt-0.5 text-sm text-mut">
        One tap helps us catch bad data in {""}
        <span className="font-medium text-ink-2">this locality</span>.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => void send("positive")}
          disabled={busy}
          aria-pressed={vote === "positive"}
        >
          <ThumbIcon up /> Yes, about right
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => void send("negative")}
          disabled={busy}
          aria-pressed={vote === "negative"}
        >
          <ThumbIcon /> Not really
        </button>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          placeholder="Optional note (e.g. actual rent)"
          className="field-input !min-h-[36px] flex-1 !py-1.5 text-sm sm:max-w-[280px]"
          aria-label="Optional feedback note"
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-terra">
          {error}
        </p>
      )}
    </div>
  );
}

function ThumbIcon({ up = false }: { up?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ transform: up ? undefined : "rotate(180deg)" }}
    >
      <path
        d="M5.5 7.5V13M5.5 7.5 8 2.5c.9 0 1.5.7 1.5 1.6V6h3.2c.9 0 1.5.7 1.4 1.6l-.6 3.9c-.1.8-.8 1.5-1.7 1.5H5.5M5.5 7.5h-3V13h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3 8.5 3.5 3.5L13 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
