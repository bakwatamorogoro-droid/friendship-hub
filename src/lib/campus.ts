// Eneo halisi la chuo (MUM, Kihonda Morogoro).
// Wikipedia/OSM: 6°48'04"S, 37°39'32"E.
export const CAMPUS_LAT = -6.8008;
export const CAMPUS_LNG = 37.659;
export const CAMPUS_RADIUS_M = 1500;

// Trigger ya zamani ya database ilitumia kituo hiki (takriban km 3 kusini
// ya chuo). Tunaitumia tu kama njia ya kurudi nyuma mpaka trigger mpya
// itakapowekwa; GPS halisi huhifadhiwa baada ya mstari kuundwa.
export const LEGACY_CAMPUS_LAT = -6.8278;
export const LEGACY_CAMPUS_LNG = 37.6591;

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function isInsideCampus(lat: number, lng: number, accuracy = 0) {
  const tolerance = Math.min(Math.max(accuracy, 0), 200);
  return distanceMeters(lat, lng, CAMPUS_LAT, CAMPUS_LNG) <= CAMPUS_RADIUS_M + tolerance;
}
