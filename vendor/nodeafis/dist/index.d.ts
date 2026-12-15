import { FingerprintImage } from './image';
import { SearchTemplate } from './templates';
export { FingerprintImage };
export declare class FingerprintTemplate {
    /** @internal */
    readonly inner: SearchTemplate;
    /** Deserializes a CBOR template produced by SourceAFIS `FingerprintTemplate.toByteArray()`. */
    constructor(serialized: Uint8Array);
    private static wrap;
    /** Extracts a template from a fingerprint image (Java `new FingerprintTemplate(FingerprintImage)`). */
    static fromImage(image: FingerprintImage): FingerprintTemplate;
    static empty(): FingerprintTemplate;
    /** Serializes back to SourceAFIS-compatible CBOR (readable by the Java 3.18.x implementation). */
    toByteArray(): Uint8Array;
}
export declare class FingerprintMatcher {
    private readonly probe;
    constructor(probe: FingerprintTemplate);
    /**
     * Similarity score, identical to SourceAFIS Java. Threshold 40 ≈ FMR 0.01%.
     * Thread-note: safe to call repeatedly for 1:N; single-threaded per Node worker.
     */
    match(candidate: FingerprintTemplate): number;
}
