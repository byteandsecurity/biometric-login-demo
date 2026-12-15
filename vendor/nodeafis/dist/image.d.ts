/** Row-major double matrix, mirror of engine.primitives.DoubleMatrix. */
export declare class DoubleMatrix {
    readonly width: number;
    readonly height: number;
    readonly cells: Float64Array;
    constructor(width: number, height: number);
    get(x: number, y: number): number;
    set(x: number, y: number, value: number): void;
    add(x: number, y: number, value: number): void;
    multiply(x: number, y: number, value: number): void;
}
export declare class FingerprintImage {
    readonly matrix: DoubleMatrix;
    readonly dpi: number;
    private constructor();
    /** Raw 8-bit grayscale, 0 = black, 255 = white, row-major from top-left (Java raw constructor). */
    static fromRaw(width: number, height: number, pixels: Uint8Array, options?: {
        dpi?: number;
    }): FingerprintImage;
    /** Decodes PNG or PGM by sniffing the header. */
    static decode(bytes: Uint8Array, options?: {
        dpi?: number;
    }): FingerprintImage;
    static fromPgm(bytes: Uint8Array, options?: {
        dpi?: number;
    }): FingerprintImage;
    static fromPng(bytes: Uint8Array, options?: {
        dpi?: number;
    }): FingerprintImage;
}
