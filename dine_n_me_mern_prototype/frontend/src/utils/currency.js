const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

export function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}
