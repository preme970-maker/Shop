import { CheckCircle2, Circle } from "lucide-react";

const STEPS = [
  { key: "cart", label: "Cart" },
  { key: "details", label: "Details" },
  { key: "confirmation", label: "Confirmation" },
];

export default function CheckoutProgress({ current = "cart" }) {
  const currentIndex = Math.max(0, STEPS.findIndex((step) => step.key === current));

  return (
    <div className="rounded-lg border border-[#ead8c6] bg-[#fffaf2] px-4 py-3 shadow-sm">
      <div className="grid grid-cols-3 gap-2">
        {STEPS.map((step, index) => {
          const complete = index < currentIndex;
          const active = index === currentIndex;
          return (
            <div
              key={step.key}
              className={
                "flex min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-2 text-[11px] font-black sm:gap-2 sm:px-2 sm:text-sm " +
                (active ? "bg-[#c64c27] text-white" : complete ? "text-[#c64c27]" : "text-stone-500")
              }
            >
              {complete ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Circle className="h-4 w-4 shrink-0" />}
              <span>{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
