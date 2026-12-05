export interface LatLng {
  lat: number;
  lng: number;
}

const R = 6371000;
const rad = (g: number) => (g * Math.PI) / 180;

/** Distância em metros (haversine). */
export function distanciaM(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Itens a até raioM do alvo, do mais perto ao mais longe. */
export function proximos<T extends LatLng>(alvo: LatLng, itens: T[], raioM: number): T[] {
  return itens
    .map((i) => ({ i, d: distanciaM(alvo, i) }))
    .filter((x) => x.d <= raioM)
    .sort((x, y) => x.d - y.d)
    .map((x) => x.i);
}
