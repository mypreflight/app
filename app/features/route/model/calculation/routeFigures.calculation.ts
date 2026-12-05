const METRES_PER_NAUTICAL_MILE = 1852;

export function nauticalMilesToMetres(nauticalMiles: number): number {
  return nauticalMiles * METRES_PER_NAUTICAL_MILE;
}
