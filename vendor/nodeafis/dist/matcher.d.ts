import { EdgeShape, IndexedEdge, SearchTemplate } from './templates';
export declare const EdgeHashes: {
    hash(edge: EdgeShape): number;
    matching(probe: EdgeShape, candidate: EdgeShape): boolean;
    coverage(edge: EdgeShape): number[];
    build(template: SearchTemplate): Map<number, IndexedEdge[]>;
};
export declare class Probe {
    readonly template: SearchTemplate;
    readonly hash: Map<number, IndexedEdge[]>;
    constructor(template: SearchTemplate, hash: Map<number, IndexedEdge[]>);
}
export interface MinutiaPair {
    probe: number;
    candidate: number;
    probeRef: number;
    candidateRef: number;
    distance: number;
    supportingEdges: number;
}
export declare const MatcherEngine: {
    match(probe: Probe, candidate: SearchTemplate): number;
};
