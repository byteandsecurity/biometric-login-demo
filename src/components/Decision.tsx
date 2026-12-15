import { forwardRef } from "react";
import type { ApiResult } from "@/lib/types";

export type Outcome =
  | { kind: "register"; result: ApiResult }
  | { kind: "login"; result: ApiResult }
  | { kind: "error"; message: string };

const Decision = forwardRef<HTMLDivElement, { outcome: Outcome }>(function Decision({ outcome }, ref) {
  if (outcome.kind === "error") {
    return (
      <div ref={ref} tabIndex={-1} className="slip slip-fail" role="alert">
        <h2 className="slip-status">Could not complete that</h2>
        <p className="slip-note">{outcome.message}</p>
      </div>
    );
  }

  const { result } = outcome;

  if (outcome.kind === "register") {
    return (
      <div ref={ref} tabIndex={-1} className="slip slip-pass" role="status">
        <h2 className="slip-status">Registered</h2>
        {result.stored && (
          <dl className="slip-rows">
            <div className="slip-row">
              <dt>Fingerprint</dt>
              <dd>
                Saved as a template of {result.stored.minutiae} minutiae ({result.stored.templateBytes} bytes). The image was not kept.
              </dd>
            </div>
            <div className="slip-row">
              <dt>Photo ID</dt>
              <dd>
                Saved as a salted SHA-512 hash, <code>{result.stored.photoHashPreview}</code> The photo was not kept.
              </dd>
            </div>
          </dl>
        )}
        <p className="slip-note">Next, switch to Log in with the same username. Use a different scan of the same finger to see a real match.</p>
      </div>
    );
  }

  const d = result.details;
  const granted = result.ok;
  const barMax = d ? d.fingerprint.threshold * 4 : 1;
  const barFill = d ? Math.min(1, d.fingerprint.score / barMax) : 0;

  return (
    <div ref={ref} tabIndex={-1} className={`slip ${granted ? "slip-pass" : "slip-fail"}`} role="status">
      <h2 className="slip-status">{granted ? "Access granted" : "Access denied"}</h2>
      {d ? (
        <dl className="slip-rows">
          <div className="slip-row">
            <dt>Fingerprint</dt>
            <dd>
              <span className={d.fingerprint.passed ? "verdict verdict-pass" : "verdict verdict-fail"}>
                {d.fingerprint.passed ? "Matches" : "Does not match"}
              </span>
              <span className="score-line">
                Score {d.fingerprint.score} (needs {d.fingerprint.threshold} or more)
              </span>
              <span
                className="gauge"
                role="img"
                aria-label={`Score ${d.fingerprint.score} against a pass mark of ${d.fingerprint.threshold}`}
              >
                <span className="gauge-fill" style={{ width: `${barFill * 100}%` }} />
                <span className="gauge-mark" style={{ left: `${(d.fingerprint.threshold / barMax) * 100}%` }} />
              </span>
            </dd>
          </div>
          <div className="slip-row">
            <dt>Photo ID</dt>
            <dd>
              <span className={d.photo.passed ? "verdict verdict-pass" : "verdict verdict-fail"}>
                {d.photo.passed ? "Hash matches" : "Hash does not match"}
              </span>
              {!d.photo.passed && (
                <span className="score-line">The file must be identical to the registered photo. A re-saved copy gives a different hash.</span>
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="slip-note">Check the username, fingerprint and photo ID, then try again.</p>
      )}
      <p className="slip-note">Both checks must pass. Failing either one denies access.</p>
    </div>
  );
});

export default Decision;
