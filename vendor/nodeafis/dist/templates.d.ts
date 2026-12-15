export declare const Parameters: {
    readonly BLOCK_SIZE: 15;
    readonly HISTOGRAM_DEPTH: 256;
    readonly CLIPPED_CONTRAST: 0.08;
    readonly MIN_ABSOLUTE_CONTRAST: number;
    readonly MIN_RELATIVE_CONTRAST: 0.34;
    readonly RELATIVE_CONTRAST_SAMPLE: 168568;
    readonly RELATIVE_CONTRAST_PERCENTILE: 0.49;
    readonly MASK_VOTE_RADIUS: 7;
    readonly MASK_VOTE_MAJORITY: 0.51;
    readonly MASK_VOTE_BORDER_DISTANCE: 4;
    readonly BLOCK_ERRORS_VOTE_RADIUS: 1;
    readonly BLOCK_ERRORS_VOTE_MAJORITY: 0.7;
    readonly BLOCK_ERRORS_VOTE_BORDER_DISTANCE: 4;
    readonly MAX_EQUALIZATION_SCALING: 3.99;
    readonly MIN_EQUALIZATION_SCALING: 0.25;
    readonly MIN_ORIENTATION_RADIUS: 2;
    readonly MAX_ORIENTATION_RADIUS: 6;
    readonly ORIENTATION_SPLIT: 50;
    readonly ORIENTATIONS_CHECKED: 20;
    readonly ORIENTATION_SMOOTHING_RADIUS: 1;
    readonly PARALLEL_SMOOTHING_RESOLUTION: 32;
    readonly PARALLEL_SMOOTHING_RADIUS: 7;
    readonly PARALLEL_SMOOTHING_STEP: 1.59;
    readonly ORTHOGONAL_SMOOTHING_RESOLUTION: 11;
    readonly ORTHOGONAL_SMOOTHING_RADIUS: 4;
    readonly ORTHOGONAL_SMOOTHING_STEP: 1.11;
    readonly BINARIZED_VOTE_RADIUS: 2;
    readonly BINARIZED_VOTE_MAJORITY: 0.61;
    readonly BINARIZED_VOTE_BORDER_DISTANCE: 17;
    readonly INNER_MASK_BORDER_DISTANCE: 14;
    readonly MASK_DISPLACEMENT: 10.06;
    readonly MINUTIA_CLOUD_RADIUS: 20;
    readonly MAX_CLOUD_SIZE: 4;
    readonly SORT_BY_NEIGHBOR: 5;
    readonly THINNING_ITERATIONS: 26;
    readonly MAX_PORE_ARM: 41;
    readonly SHORTEST_JOINED_ENDING: 7;
    readonly MAX_RUPTURE_SIZE: 5;
    readonly MAX_GAP_SIZE: 20;
    readonly GAP_ANGLE_OFFSET: 22;
    readonly TOLERATED_GAP_OVERLAP: 2;
    readonly MIN_TAIL_LENGTH: 21;
    readonly MIN_FRAGMENT_LENGTH: 22;
    readonly MAX_GAP_ANGLE: number;
    readonly RIDGE_DIRECTION_SAMPLE: 21;
    readonly RIDGE_DIRECTION_SKIP: 1;
    readonly MAX_MINUTIAE: 100;
    readonly EDGE_TABLE_NEIGHBORS: 9;
    readonly MAX_DISTANCE_ERROR: 13;
    readonly MAX_ANGLE_ERROR: number;
    readonly MAX_TRIED_ROOTS: 70;
    readonly MIN_ROOT_EDGE_LENGTH: 58;
    readonly MAX_ROOT_EDGE_LOOKUPS: 1633;
    readonly MIN_SUPPORTING_EDGES: 1;
    readonly DISTANCE_ERROR_FLATNESS: 0.69;
    readonly ANGLE_ERROR_FLATNESS: 0.27;
    readonly MINUTIA_SCORE: 0.032;
    readonly MINUTIA_FRACTION_SCORE: 8.98;
    readonly MINUTIA_TYPE_SCORE: 0.629;
    readonly SUPPORTED_MINUTIA_SCORE: 0.193;
    readonly EDGE_SCORE: 0.265;
    readonly DISTANCE_ACCURACY_SCORE: 9.9;
    readonly ANGLE_ACCURACY_SCORE: 2.79;
    readonly THRESHOLD_FMR_MAX: 8.48;
    readonly THRESHOLD_FMR_2: 11.12;
    readonly THRESHOLD_FMR_10: 14.15;
    readonly THRESHOLD_FMR_100: 18.22;
    readonly THRESHOLD_FMR_1000: 22.39;
    readonly THRESHOLD_FMR_10_000: 27.24;
    readonly THRESHOLD_FMR_100_000: 32.01;
};
export declare const MinutiaType: {
    readonly ENDING: 0;
    readonly BIFURCATION: 1;
};
export type MinutiaTypeValue = (typeof MinutiaType)[keyof typeof MinutiaType];
export interface SearchMinutia {
    readonly x: number;
    readonly y: number;
    readonly direction: number;
    readonly type: MinutiaTypeValue;
}
export declare class EdgeShape {
    readonly length: number;
    readonly referenceAngle: number;
    readonly neighborAngle: number;
    constructor(reference: SearchMinutia, neighbor: SearchMinutia);
}
export declare class NeighborEdge extends EdgeShape {
    readonly neighbor: number;
    constructor(minutiae: SearchMinutia[], reference: number, neighbor: number);
    static buildTable(minutiae: SearchMinutia[]): NeighborEdge[][];
}
export declare class IndexedEdge extends EdgeShape {
    readonly reference: number;
    readonly neighbor: number;
    constructor(minutiae: SearchMinutia[], reference: number, neighbor: number);
}
export declare class SearchTemplate {
    static readonly EMPTY: SearchTemplate;
    readonly width: number;
    readonly height: number;
    readonly minutiae: SearchMinutia[];
    readonly edges: NeighborEdge[][];
    constructor(width: number, height: number, minutiae: SearchMinutia[]);
    /** Deserialize a template produced by FingerprintTemplate.toByteArray() (CBOR). */
    static fromByteArray(serialized: Uint8Array): SearchTemplate;
    /** Serialize into the same CBOR shape as the Java implementation (readable by SourceAFIS 3.18.x). */
    toByteArray(): Uint8Array;
}
