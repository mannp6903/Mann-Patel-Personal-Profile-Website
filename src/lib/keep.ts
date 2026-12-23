/** A heading never leaves “&” or “I” at the end of a line: “Nest / & Rest”, not “Nest & / Rest”. */
export const keep = (s: string): string => s.replace(/(&|\bI) /g, '$1\u00a0');
