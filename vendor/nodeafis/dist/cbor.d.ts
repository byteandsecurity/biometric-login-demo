export type CborValue = number | string | boolean | null | undefined | Uint8Array | CborValue[] | {
    [key: string]: CborValue;
};
export declare function cborDecode(bytes: Uint8Array): CborValue;
/** Serialized fields of a SourceAFIS persistent template (CBOR map, jackson field order). */
export interface PersistentTemplateFields {
    version: string;
    width: number;
    height: number;
    positionsX: number[];
    positionsY: number[];
    directions: number[];
    types: string;
}
export declare function encodePersistentTemplate(t: PersistentTemplateFields): Uint8Array;
