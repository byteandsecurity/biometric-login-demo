/** Shapes shared by the API routes and the page (safe to import in the browser). */

export interface PipelineStage {
  id: string;
  title: string;
  caption: string;
  /** PNG data URL. */
  image: string;
}

export interface PipelineResult {
  stages: PipelineStage[];
  endings: number;
  bifurcations: number;
}

export interface ApiResult {
  ok: boolean;
  message: string;
  stored?: { minutiae: number; templateBytes: number; photoHashPreview: string };
  details?: {
    fingerprint: { score: number; threshold: number; passed: boolean };
    photo: { passed: boolean };
  };
  pipeline?: PipelineResult;
}
