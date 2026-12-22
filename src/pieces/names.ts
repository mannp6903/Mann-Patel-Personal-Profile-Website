/** A scene as a file name, for its still pictures. On its own, so scripts/og-images.mjs can read it in plain Node. */
export const fileName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
