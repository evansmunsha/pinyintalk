import { Bi } from "@/components/Bi";

export default function HistoryDetailLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <p className="text-teal-700">
        <Bi label={{ py: "Qǐng děng yíxià", en: "Opening this conversation…" }} reportable={false} />
      </p>
      <div className="h-11 w-36 animate-pulse rounded-lg bg-stone-200" />
      <div className="space-y-4">
        {[0, 1].map((item) => (
          <div key={item} className="space-y-3">
            <div className="ml-auto h-24 w-[90%] max-w-sm animate-pulse rounded-lg bg-teal-100" />
            <div className="h-32 w-[90%] max-w-sm animate-pulse rounded-lg bg-stone-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
