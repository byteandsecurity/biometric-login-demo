import type { PipelineResult } from "@/lib/types";

export default function Filmstrip({ pipeline }: { pipeline: PipelineResult }) {
  return (
    <section className="film" aria-labelledby="film-title">
      <h2 id="film-title" className="film-title">
        What happened to the fingerprint
      </h2>
      <p className="film-lede">
        The app turns the image into a list of ridge endings and bifurcations (minutiae). Only that list is kept, never the picture. These eight
        frames follow the pre-processing from the project report, and found {pipeline.endings} ridge endings and {pipeline.bifurcations}{" "}
        bifurcations in this view. The match itself is scored by SourceAFIS, which uses its own, more thorough extractor.
      </p>
      <ol className="film-strip">
        {pipeline.stages.map((stage, i) => (
          <li key={stage.id} className="film-frame" style={{ ["--i" as string]: i }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stage.image} alt={stage.title} className="film-image" />
            <h3 className="film-frame-title">{stage.title}</h3>
            <p className="film-frame-caption">{stage.caption}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
