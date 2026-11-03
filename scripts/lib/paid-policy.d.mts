export type PaidPolicy = {
  /** Paid curriculum (course + grade band) → its module ids, in order. */
  curricula: Record<string, readonly string[]>;
  /** Paid module → its curriculum and its PUBLISHED lesson ids, in order. */
  modules: Record<string, { curriculum: string; published: readonly string[] }>;
  /** Every published lesson id in the catalog, any audience. */
  published: readonly string[];
};
export function buildPaidPolicy(catalog: {
  curricula: { id: string; audience: string; moduleIds: string[] }[];
  modules: { id: string; lessonIds: string[] }[];
  lessons: { id: string; status: string }[];
}): PaidPolicy;
export function renderPaidPolicy(policy: PaidPolicy): string;
