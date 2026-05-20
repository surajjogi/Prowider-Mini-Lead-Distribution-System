export const MANDATORY_PROVIDERS: Record<number, number[]> = {
  1: [1],      // Service 1 -> Provider 1 mandatory
  2: [5],      // Service 2 -> Provider 5 mandatory
  3: [1, 4]    // Service 3 -> Provider 1 and 4 mandatory
};
export const ALL_PROVIDER_IDS = [1, 2, 3, 4, 5, 6, 7, 8];

export const FAIR_POOLS: Record<number, number[]> = {
  1: [2, 3, 4],
  2: [6, 7, 8],
  3: [2, 3, 5, 6, 7, 8]
};