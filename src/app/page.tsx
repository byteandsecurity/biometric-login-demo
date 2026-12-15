"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import CaptureSlot, { type Sample } from "@/components/CaptureSlot";
import Decision, { type Outcome } from "@/components/Decision";
import Filmstrip from "@/components/Filmstrip";
import type { ApiResult } from "@/lib/types";

type Mode = "register" | "login";

const FINGERPRINT_SAMPLES: Sample[] = [
  { label: "Finger A, scan 1", url: "/samples/fingerprints/finger-A-impression-1.png", filename: "finger-A-impression-1.png" },
  { label: "Finger A, scan 2", url: "/samples/fingerprints/finger-A-impression-2.png", filename: "finger-A-impression-2.png" },
  { label: "Finger B, scan 1", url: "/samples/fingerprints/finger-B-impression-1.png", filename: "finger-B-impression-1.png" },
];

const PHOTO_SAMPLES: Sample[] = [
  { label: "ID card 1", url: "/samples/photos/id-card-1.png", filename: "id-card-1.png" },
  { label: "ID card 2", url: "/samples/photos/id-card-2.png", filename: "id-card-2.png" },
  { label: "ID card 3", url: "/samples/photos/id-card-3.png", filename: "id-card-3.png" },
];

async function fetchSample(sample: Sample): Promise<File> {
  const res = await fetch(sample.url);
  if (!res.ok) throw new Error(`Could not load ${sample.label}`);
  const blob = await res.blob();
  return new File([blob], sample.filename, { type: blob.type || "image/png" });
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("register");
  const [username, setUsername] = useState("");
  const [fingerprint, setFingerprint] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const slipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (outcome) slipRef.current?.focus();
  }, [outcome]);

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setOutcome(null);
  }

  async function loadSample(sample: Sample, set: (f: File) => void) {
    try {
      set(await fetchSample(sample));
    } catch {
      setOutcome({ kind: "error", message: `The sample "${sample.label}" could not be loaded. Try again, or choose your own image.` });
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = username.trim();
    if (!name) return setOutcome({ kind: "error", message: "Enter a username first." });
    if (!fingerprint) return setOutcome({ kind: "error", message: "Add a fingerprint image first." });
    if (!photo) return setOutcome({ kind: "error", message: "Add a photo ID image first." });

    setBusy(true);
    setOutcome(null);
    try {
      const body = new FormData();
      body.set("username", name);
      body.set("fingerprint", fingerprint);
      body.set("photo", photo);
      const res = await fetch(`/api/${mode}`, { method: "POST", body });
      let data: ApiResult | null = null;
      try {
        data = (await res.json()) as ApiResult;
      } catch {
        data = null;
      }
      if (!data) {
        setOutcome({ kind: "error", message: `The server sent an unexpected response (status ${res.status}). Please try again.` });
      } else if (mode === "register" && res.ok) {
        setOutcome({ kind: "register", result: data });
      } else if (mode === "login" && data.pipeline) {
        setOutcome({ kind: "login", result: data });
      } else {
        setOutcome({ kind: "error", message: data.message });
      }
    } catch {
      setOutcome({ kind: "error", message: "Could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const pipeline = outcome && outcome.kind !== "error" ? outcome.result.pipeline : undefined;
  const isRegister = mode === "register";

  return (
    <main className="page">
      <header className="masthead">
        <h1 className="title">Biometric login, step by step</h1>
        <p className="lede">
          Add a fingerprint and a photo ID. The app reads the fingerprint&rsquo;s ridge pattern, fingerprints the photo with a hash, and lets you in
          only when both match what was registered.
        </p>
      </header>

      <div className="tabs" role="group" aria-label="Choose an action">
        <button type="button" className="tab" aria-pressed={isRegister} onClick={() => switchMode("register")}>
          Register
        </button>
        <button type="button" className="tab" aria-pressed={!isRegister} onClick={() => switchMode("login")}>
          Log in
        </button>
      </div>

      <div className="workbench">
        <form className="capture" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="username" className="field-label">
              Username
            </label>
            <input
              id="username"
              className="input"
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={32}
              value={username}
              disabled={busy}
              onChange={(e) => setUsername(e.target.value)}
            />
            <p className="field-help">3 to 32 characters: letters, numbers, dots, underscores or hyphens.</p>
          </div>

          <div className="slots">
            <CaptureSlot
              title="Fingerprint"
              emptyText="Choose or drop a fingerprint image"
              help="PNG, JPEG or TIFF, up to 2 MB"
              file={fingerprint}
              samples={FINGERPRINT_SAMPLES}
              scanning={busy}
              disabled={busy}
              onFile={setFingerprint}
              onSample={(s) => loadSample(s, setFingerprint)}
            />
            <CaptureSlot
              title="Photo ID"
              emptyText="Choose or drop a photo ID image"
              help="PNG, JPEG or WebP, up to 2 MB"
              file={photo}
              samples={PHOTO_SAMPLES}
              disabled={busy}
              onFile={setPhoto}
              onSample={(s) => loadSample(s, setPhoto)}
            />
          </div>

          <div className="actions">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? (isRegister ? "Registering…" : "Checking…") : isRegister ? "Register" : "Log in"}
            </button>
          </div>
        </form>

        <div className="decision-col">
          {outcome ? (
            <Decision ref={slipRef} outcome={outcome} />
          ) : (
            <div className="guide">
              <h2 className="guide-title">Try it in three steps</h2>
              <ol className="guide-list">
                <li>Register with &ldquo;Finger A, scan 1&rdquo; and &ldquo;ID card 1&rdquo;.</li>
                <li>Switch to Log in. Use &ldquo;Finger A, scan 2&rdquo; and the same ID card: access is granted, even though it is a different scan.</li>
                <li>Log in again with &ldquo;Finger B, scan 1&rdquo;, or a different ID card: access is denied.</li>
              </ol>
            </div>
          )}
        </div>
      </div>

      {pipeline && <Filmstrip pipeline={pipeline} />}

      <footer className="footer">
        <p>
          Nothing you upload is kept. The app stores a fingerprint template (a list of minutiae) and a salted photo hash for each username.
        </p>
        <p>
          Sample fingerprints come from the SourceAFIS project (copyright Robert Va&#382;an and contributors, Apache License 2.0). Matching uses a
          Node.js port of SourceAFIS. The ID cards are generated illustrations, not real people.
        </p>
      </footer>
    </main>
  );
}
