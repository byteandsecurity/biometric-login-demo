import { BooleanMatrix } from './extractor';
export declare const SkeletonType: {
    readonly RIDGES: 0;
    readonly VALLEYS: 1;
};
export type SkeletonTypeValue = (typeof SkeletonType)[keyof typeof SkeletonType];
export interface Pos {
    x: number;
    y: number;
}
/** Java IntPoint.lineTo — Bresenham-like with double rounding, ported verbatim. */
export declare function lineTo(from: Pos, to: Pos): Pos[];
declare class RidgePoints {
    private readonly shared;
    private readonly rev;
    constructor(shared: {
        pts: Pos[];
    }, rev: boolean);
    size(): number;
    get(index: number): Pos;
    add(point: Pos): void;
    removeLast(): void;
    [Symbol.iterator](): Iterator<Pos>;
    /** @internal */
    sharedStorage(): {
        pts: Pos[];
    };
}
export declare class SkeletonRidge {
    readonly points: RidgePoints;
    readonly reversed: SkeletonRidge;
    private startMinutia;
    private endMinutia;
    constructor(twin?: SkeletonRidge);
    start(): SkeletonMinutia | null;
    setStart(value: SkeletonMinutia | null): void;
    end(): SkeletonMinutia | null;
    setEnd(value: SkeletonMinutia | null): void;
    detach(): void;
    direction(): number;
}
export declare class SkeletonMinutia {
    readonly x: number;
    readonly y: number;
    readonly ridges: SkeletonRidge[];
    constructor(x: number, y: number);
    attachStart(ridge: SkeletonRidge): void;
    detachStart(ridge: SkeletonRidge): void;
}
export declare class Skeleton {
    readonly type: SkeletonTypeValue;
    readonly width: number;
    readonly height: number;
    readonly minutiae: SkeletonMinutia[];
    constructor(type: SkeletonTypeValue, width: number, height: number);
    addMinutia(minutia: SkeletonMinutia): void;
    removeMinutia(minutia: SkeletonMinutia): void;
    shadow(): BooleanMatrix;
}
export declare function createSkeleton(binary: BooleanMatrix, type: SkeletonTypeValue): Skeleton;
export {};
