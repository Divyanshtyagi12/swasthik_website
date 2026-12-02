export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/*
 * Straight-line ("as the crow flies") distance. Travel by road is
 * usually longer, so this is a guide, not a route.
 */

export function distanceKm(from: Coordinates, to: Coordinates) {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function formatDistance(km: number) {
  if (km < 1) {
    // Rounded to 50 m; finer would suggest more accuracy than we have.
    return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  }

  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function hasCoordinates(value?: {
  latitude?: number | null;
  longitude?: number | null;
}): value is Coordinates {
  return (
    typeof value?.latitude === "number" && typeof value?.longitude === "number"
  );
}

export function isValidCoordinates(latitude: number, longitude: number) {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

export function googleMapsUrl({ latitude, longitude }: Coordinates) {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

export function googleDirectionsUrl({ latitude, longitude }: Coordinates) {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
