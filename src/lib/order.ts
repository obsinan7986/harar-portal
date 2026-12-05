import { type Coord, haversineMeters } from "./distance";

export type OrderPoint = Coord & {
  slug: string;
};

export type SuggestedOrderResult = {
  orderedSlugs: string[];
  originalMeters: number;
  suggestedMeters: number;
  savedMeters: number;
};

function pathLengthMeters(
  points: OrderPoint[],
  startPoint?: Coord,
): number {
  if (points.length === 0) {
    return 0;
  }

  let total = 0;
  if (startPoint) {
    total += haversineMeters(startPoint, points[0]);
  }

  for (let i = 0; i < points.length - 1; i += 1) {
    total += haversineMeters(points[i], points[i + 1]);
  }

  return total;
}

/**
 * Deterministic nearest-neighbour order suggestion based on straight-line Haversine
 * distances. Keeps the first stop fixed when no external startPoint is provided.
 */
export function suggestOrder(
  points: OrderPoint[],
  startPoint?: Coord,
): SuggestedOrderResult {
  if (points.length === 0) {
    return {
      orderedSlugs: [],
      originalMeters: 0,
      suggestedMeters: 0,
      savedMeters: 0,
    };
  }

  const originalMeters = Math.round(pathLengthMeters(points, startPoint));

  if (points.length === 1) {
    return {
      orderedSlugs: [points[0].slug],
      originalMeters,
      suggestedMeters: originalMeters,
      savedMeters: 0,
    };
  }

  const remaining = [...points];
  const ordered: OrderPoint[] = [];

  let current: Coord;
  if (startPoint) {
    current = startPoint;
  } else {
    const first = remaining.shift();
    if (first) {
      ordered.push(first);
      current = first;
    } else {
      current = points[0];
    }
  }

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestDistance = haversineMeters(current, remaining[0]);

    for (let i = 1; i < remaining.length; i += 1) {
      const dist = haversineMeters(current, remaining[i]);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestIndex = i;
      }
    }

    const [next] = remaining.splice(bestIndex, 1);
    if (next) {
      ordered.push(next);
      current = next;
    }
  }

  const suggestedMeters = Math.round(pathLengthMeters(ordered, startPoint));
  const savedMeters = Math.max(0, originalMeters - suggestedMeters);

  return {
    orderedSlugs: ordered.map((p) => p.slug),
    originalMeters,
    suggestedMeters,
    savedMeters,
  };
}
