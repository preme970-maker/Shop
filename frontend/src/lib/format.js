export function formatPrice(value) {
  const num = Number(value || 0);
  return `${num.toFixed(2)} TND`;
}

export function classNames(...args) {
  return args.filter(Boolean).join(" ");
}

export const ORDER_STATUS_LABELS = {
  new: "Nouvelle",
  confirmed: "Confirmée",
  preparing: "Préparation",
  out_for_delivery: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export const ORDER_STATUS_COLORS = {
  new: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  preparing: "bg-indigo-100 text-indigo-800",
  out_for_delivery: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-neutral-200 text-neutral-700",
};
