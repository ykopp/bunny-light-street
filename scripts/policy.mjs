// Also applied in the built HTML when hosted without custom response headers.
export const webPolicy = "default-src 'none'; base-uri 'none'; form-action 'none'; " +
  "script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "media-src 'self'; connect-src 'self' blob: data:";
