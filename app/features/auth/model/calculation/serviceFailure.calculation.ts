export function isServerFailure(statusCode: number): boolean {
  return statusCode >= 500;
}
