// IDs refer to the twelve voiced questions. Each story keeps its original finale.
export const routeQuestionIds = [
  [1, 2, 8, 9, 3],
  [4, 5, 10, 11, 6],
  [7, 8, 2, 1, 9],
  [10, 11, 4, 5, 12],
];

export const STOPS_PER_OUTING = routeQuestionIds[0].length;

// Original questions, models and illustrations are grouped in chapters of three.
export function getSourceStop(trip, step) {
  const index = routeQuestionIds[trip][step] - 1;
  return {trip: Math.floor(index / 3), step: index % 3};
}
