import { DoubleMatrix } from './image';
import { MinutiaTypeValue } from './templates';
declare const fround: (x: number) => number;
export interface FeatureMinutia {
    x: number;
    y: number;
    direction: number;
    type: MinutiaTypeValue;
}
export interface FeatureTemplateData {
    width: number;
    height: number;
    minutiae: FeatureMinutia[];
}
export declare class BooleanMatrix {
    readonly width: number;
    readonly height: number;
    readonly cells: Uint8Array;
    constructor(width: number, height: number);
    static copyOf(other: BooleanMatrix): BooleanMatrix;
    get(x: number, y: number): boolean;
    getF(x: number, y: number, fallback: boolean): boolean;
    set(x: number, y: number, value: boolean): void;
    invert(): void;
    merge(other: BooleanMatrix): void;
}
interface IntRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
declare class BlockGrid {
    readonly blocksX: number;
    readonly blocksY: number;
    readonly x: Int32Array;
    readonly y: Int32Array;
    constructor(width: number, height: number);
    block(atX: number, atY: number): IntRect;
}
export declare class BlockMap {
    readonly pixelsX: number;
    readonly pixelsY: number;
    readonly primary: BlockGrid;
    readonly secondary: BlockGrid;
    constructor(width: number, height: number, maxBlockSize: number);
}
export declare function voteFilter(input: BooleanMatrix, mask: BooleanMatrix | null, radius: number, majority: number, borderDistance: number): BooleanMatrix;
export declare function extractFeatures(raw: DoubleMatrix, dpi: number): FeatureTemplateData;
export { fround };
