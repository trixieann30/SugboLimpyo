export type GeoPoint = { lat: number; lng: number };
export type Hotspot = { position: [number, number]; count: number };

export function clusterReports<T extends GeoPoint>(reports: T[], radiusMeters = 100): Hotspot[] {
  const parent = reports.map((_, index) => index);
  const find = (index: number): number => {
    if (parent[index] !== index) parent[index] = find(parent[index]);
    return parent[index];
  };

  for (let left = 0; left < reports.length; left += 1) {
    for (let right = left + 1; right < reports.length; right += 1) {
      const latDistance = (reports[left].lat - reports[right].lat) * 111_000;
      const lngDistance =
        (reports[left].lng - reports[right].lng) *
        111_000 *
        Math.cos((reports[left].lat * Math.PI) / 180);
      if (Math.hypot(latDistance, lngDistance) <= radiusMeters) {
        const leftRoot = find(left);
        const rightRoot = find(right);
        if (leftRoot !== rightRoot) parent[rightRoot] = leftRoot;
      }
    }
  }

  const groups = new Map<number, T[]>();
  reports.forEach((report, index) => {
    const root = find(index);
    const group = groups.get(root) ?? [];
    group.push(report);
    groups.set(root, group);
  });

  return [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => ({
      position: [
        group.reduce((sum, report) => sum + report.lat, 0) / group.length,
        group.reduce((sum, report) => sum + report.lng, 0) / group.length,
      ],
      count: group.length,
    }));
}
