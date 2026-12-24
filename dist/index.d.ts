/** Each process owns one configured input. No URL, path, query or Item is accepted from a tool call. */
export declare function service(project: unknown): {
    handle: (request: unknown) => unknown;
};
export declare const MAX_FRAME = 65536;
/** Newline-delimited JSON-RPC. Bound input bytes before decoding, then discard the entire oversized frame. */
export declare function serve(project: unknown, input: AsyncIterable<Uint8Array>): AsyncGenerator<string>;
