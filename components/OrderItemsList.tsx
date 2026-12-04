interface OrderItemsListProps {
  items: { id: string; drinkName: string; size: string; milk: string; extras: string[]; unitPrice: number; quantity: number }[];
}

// The drinks inside one order (used by the dashboard, barista and admin pages).
export default function OrderItemsList({ items }: OrderItemsListProps) {
  return (
    <ul className="flex flex-col gap-1 text-sm text-stone-700">
      {items.map((item) => (
        <li key={item.id} className="flex justify-between gap-4">
          <span>
            <span className="font-semibold">{item.quantity} ×</span> {item.drinkName}{" "}
            <span className="text-stone-500">
              ({item.size}, {item.milk}
              {item.extras.length > 0 && `, ${item.extras.join(", ")}`})
            </span>
          </span>
          <span className="whitespace-nowrap">Rs {item.unitPrice * item.quantity}</span>
        </li>
      ))}
    </ul>
  );
}
