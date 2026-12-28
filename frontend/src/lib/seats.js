/** Total des places et des réservations, toutes catégories confondues. */
export function totals(event) {
  return event.categories.reduce(
    (sum, category) => ({
      quota: sum.quota + category.quota,
      booked: sum.booked + category.booked_count,
    }),
    { quota: 0, booked: 0 },
  );
}
