import type { ShipmentStatus } from "@/lib/db";

const STYLES: Record<string, string> = {
  booked: "bg-white",
  assigned: "bg-[#dbeafe]",
  picked_up: "bg-[#fef3c7]",
  in_transit: "bg-orange text-white",
  delivered: "bg-[#dcfce7]",
  cancelled: "bg-[#fee2e2] line-through",
};

export const STATUS_LABEL: Record<string, string> = {
  booked: "Booked",
  assigned: "Assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function StatusChip({ status }: { status: ShipmentStatus | string }) {
  return <span className={`chip ${STYLES[status] ?? "bg-white"}`}>{STATUS_LABEL[status] ?? status}</span>;
}
