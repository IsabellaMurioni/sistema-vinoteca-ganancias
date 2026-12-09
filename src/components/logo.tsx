import { Wine } from "lucide-react";

export function Logo({ size = 56 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-2xl bg-crema text-tinta shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
      style={{ width: size, height: size }}
    >
      <Wine size={size * 0.45} strokeWidth={2.2} />
    </div>
  );
}
