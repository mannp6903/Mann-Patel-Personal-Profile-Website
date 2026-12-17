/**
 * Round 20 "Depth" (docs/41-depth.md): the places on Home's 3D map of Toronto (src/scripts/depth/map.ts).
 *
 * - coords: each area page's place (src/data/areas.ts), latitude and longitude of its civic centre, to three decimals
 *   (about 100 m; public map facts).
 * - shore: Lake Ontario's shore from Etobicoke to Ajax, simplified to a line a few kilometres at a time (the islands and
 *   small bays left out), west to east.
 * - project: latitude and longitude to the scene's ground (x east, z south), centred on the middle of the map.
 */
export type LatLng = [lat: number, lng: number];

export const coords: Record<string, LatLng> = {
  scarborough: [43.773, -79.257],
  'north-york': [43.768, -79.413],
  markham: [43.856, -79.337],
  pickering: [43.838, -79.087],
  'east-york': [43.691, -79.328],
  ajax: [43.851, -79.02],
};

/** Downtown, for orientation only (no page). */
export const downtown: LatLng = [43.651, -79.383];

export const shore: LatLng[] = [
  [43.585, -79.56],
  [43.598, -79.52],
  [43.616, -79.49],
  [43.627, -79.465],
  [43.633, -79.43],
  [43.637, -79.395],
  [43.641, -79.372],
  [43.648, -79.352],
  [43.659, -79.32],
  [43.668, -79.292],
  [43.681, -79.262],
  [43.699, -79.236],
  [43.716, -79.205],
  [43.738, -79.168],
  [43.763, -79.133],
  [43.789, -79.106],
  [43.806, -79.083],
  [43.817, -79.048],
  [43.829, -79.008],
  [43.836, -78.975],
  [43.846, -78.93],
];

/** The map's middle, and how many scene units one degree of latitude is. */
const MID: LatLng = [43.74, -79.25];
const UNITS = 24;
const COS = Math.cos((MID[0] * Math.PI) / 180);

export function project(lat: number, lng: number): [x: number, z: number] {
  return [(lng - MID[1]) * COS * UNITS, -(lat - MID[0]) * UNITS];
}

/** The ground's extent in degrees: west, east, south (below the shore), north. */
export const BOUNDS = { west: -79.56, east: -78.93, south: 43.57, north: 43.91 };
