"use client";

import { useEffect, useId, useState } from "react";

export interface Sample {
  label: string;
  url: string;
  filename: string;
}

interface Props {
  title: string;
  help: string;
  emptyText: string;
  file: File | null;
  samples: Sample[];
  scanning?: boolean;
  disabled?: boolean;
  onFile: (file: File | null) => void;
  onSample: (sample: Sample) => void;
}

export default function CaptureSlot({
  title,
  help,
  emptyText,
  file,
  samples,
  scanning = false,
  disabled = false,
  onFile,
  onSample,
}: Props) {
  const headingId = useId();
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  // Read the chosen file into a data URL for the preview (state is only set from the reader callback).
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (!cancelled) setPreview({ file, url: String(reader.result) });
    };
    reader.readAsDataURL(file);
    return () => {
      cancelled = true;
    };
  }, [file]);

  const previewUrl = file && preview?.file === file ? preview.url : null;
  const previewFailed = file !== null && failedFile === file;

  return (
    <div className="slot" role="group" aria-labelledby={headingId}>
      <h3 id={headingId} className="slot-title">
        {title}
      </h3>
      <label
        className={`frame${file ? " frame-filled" : ""}${dragging ? " frame-drag" : ""}${scanning ? " frame-scanning" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped && !disabled) onFile(dropped);
        }}
      >
        <input
          className="visually-hidden"
          type="file"
          accept="image/png,image/jpeg,image/tiff,image/webp"
          disabled={disabled}
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        <span className="frame-corners" aria-hidden="true" />
        {file && previewUrl && !previewFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="frame-image" src={previewUrl} alt={`Selected ${title.toLowerCase()}: ${file.name}`} onError={() => setFailedFile(file)} />
        ) : file ? (
          <span className="frame-empty">
            <strong>{file.name}</strong>
            <span>Your browser cannot preview this format. The file will still be processed.</span>
          </span>
        ) : (
          <span className="frame-empty">
            <strong>{emptyText}</strong>
            <span>{help}</span>
          </span>
        )}
        {scanning && <span className="frame-scanline" aria-hidden="true" />}
      </label>
      <div className="slot-foot">
        {file ? (
          <>
            <span className="slot-file" title={file.name}>
              {file.name}
            </span>
            <button type="button" className="link-button" disabled={disabled} onClick={() => onFile(null)}>
              Remove
            </button>
          </>
        ) : (
          <span className="slot-try">Or try a sample:</span>
        )}
      </div>
      <div className="chips">
        {samples.map((s) => (
          <button key={s.url} type="button" className="chip" disabled={disabled} onClick={() => onSample(s)}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
