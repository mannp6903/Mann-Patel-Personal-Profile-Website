/** A world that has been fetched asks here before it takes the page's time to get ready. The player says when (play.ts); this
 *  is a file of its own so that the player needs nothing of the 3D engine to say it. */
export const turn = { come: async (): Promise<void> => {} };
