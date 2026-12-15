export declare const FloatAngle: {
    PI2: number;
    PI: number;
    HALF_PI: number;
    add(start: number, delta: number): number;
    difference(first: number, second: number): number;
    distance(first: number, second: number): number;
    opposite(angle: number): number;
    complementary(angle: number): number;
    normalized(angle: number): boolean;
};
/** DoubleAngle.atan(DoublePoint) — double precision, no rounding games. */
export declare function atanVector(x: number, y: number): number;
/** Port of engine.primitives.DoubleAngle (double-precision subset used by the extractor). */
export declare const DoubleAngle: {
    PI2: number;
    atan: typeof atanVector;
    toOrientation(angle: number): number;
    fromOrientation(angle: number): number;
    add(start: number, delta: number): number;
    bucketCenter(bucket: number, resolution: number): number;
    quantize(angle: number, resolution: number): number;
    opposite(angle: number): number;
    distance(first: number, second: number): number;
};
export declare function interpolate(start: number, end: number, position: number): number;
export declare function interpolate2d(bottomleft: number, bottomright: number, topleft: number, topright: number, x: number, y: number): number;
export declare function interpolateExponential(start: number, end: number, position: number): number;
/**
 * Replica of java.util.PriorityQueue (binary heap, identical siftUp/siftDown),
 * so that ties in the comparator pop in exactly the same order as in Java.
 */
export declare class JavaPriorityQueue<T> {
    private readonly compare;
    private heap;
    private count;
    constructor(compare: (a: T, b: T) => number);
    get size(): number;
    isEmpty(): boolean;
    peek(): T;
    add(item: T): void;
    remove(): T;
    private siftUp;
    private siftDown;
}
