"use client";

import { Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { PlainTh, SortableTh } from "@/components/admin/list/SortableTh";
import { FormError } from "@/components/auth/AuthCard";
import { Modal } from "@/components/ui/Modal";
import { TableCard, Td } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { adminMutate } from "@/lib/adminApi";
import { formatMoney } from "@/lib/format";
import type { PageMeta, PricingRow } from "@/types/admin";

const LABEL_CLASSES = "block text-sm font-semibold";
const INPUT_CLASSES = "mt-2 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-gold";
const COLUMNS = 5;

/** Base, weekend and peak rates per room type, saved to the database. */
export function PricingTable({ rows, meta, filters }: { rows: PricingRow[]; meta: PageMeta; filters: ReactNode }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState<PricingRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    const number = (name: string) => {
      const text = String(form.get(name) ?? "").trim();
      return text ? Number(text) : null;
    };
    const basePrice = number("basePrice");
    if (basePrice === null || basePrice < 0) {
      setError("Enter a base rate");
      return;
    }
    const peakRate = number("peakRate");
    const body = { basePrice, weekendPrice: number("weekendPrice"), ...(peakRate !== null && editing.peakNights > 0 && { peakRate }) };
    setError(null);
    startTransition(async () => {
      const result = await adminMutate(`/pricing/${editing.roomTypeId}`, "PATCH", body);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast(`Rates updated for ${editing.name} at ${editing.hotel.name}`, "positive");
      setEditing(null);
      router.refresh();
    });
  }

  return (
    <>
      {filters}
      <TableCard caption="Pricing by room type">
        <thead>
          <tr>
            <SortableTh field="hotel" activeSort={meta.sort} activeDir={meta.dir}>Hotel</SortableTh>
            <SortableTh field="name" activeSort={meta.sort} activeDir={meta.dir}>Room type</SortableTh>
            <SortableTh field="basePrice" activeSort={meta.sort} activeDir={meta.dir}>Normal rate</SortableTh>
            <SortableTh field="weekendPrice" activeSort={meta.sort} activeDir={meta.dir}>Weekend rate</SortableTh>
            <PlainTh>Peak rate</PlainTh>
            <PlainTh align="right">Action</PlainTh>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 && (
            <EmptyRows icon={Tag} title="No room types match" colSpan={COLUMNS + 1}>Change the rate band or hotel filter.</EmptyRows>
          )}
          {rows.map((row) => (
            <tr key={row.roomTypeId}>
              <Td className="font-semibold">{row.hotel.name}</Td>
              <Td>
                {row.name}
                <span className="block text-xs text-muted">Type {row.code}</span>
              </Td>
              <Td className="tabular-nums">{formatMoney(row.basePrice, row.hotel.currency)}</Td>
              <Td className="font-medium text-gold-ink tabular-nums">{row.weekendPrice === null ? <span className="text-muted">Same as normal</span> : formatMoney(row.weekendPrice, row.hotel.currency)}</Td>
              <Td className="tabular-nums">
                {row.peakRate === null ? (
                  <span className="text-muted">No upcoming overrides</span>
                ) : (
                  <>
                    <span className="font-semibold">{formatMoney(row.peakRate, row.hotel.currency)}</span>
                    <span className="block text-xs text-muted">{row.peakNights} upcoming {row.peakNights === 1 ? "night" : "nights"}</span>
                  </>
                )}
              </Td>
              <Td align="right">
                <button type="button" onClick={() => { setError(null); setEditing(row); }} className="rounded-lg border border-line px-3.5 py-2 text-xs font-semibold hover:bg-canvas">
                  Update Rates
                </button>
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={COLUMNS + 1} className="p-0"><Pagination meta={meta} noun="room types" /></td>
          </tr>
        </tfoot>
      </TableCard>

      <Modal open={editing !== null} title={editing ? `Update rates: ${editing.name}` : "Update rates"} onClose={() => setEditing(null)}>
        <form key={editing?.roomTypeId} onSubmit={save} className="space-y-4">
          {editing && <p className="text-sm text-muted">{editing.hotel.name} • prices in {editing.hotel.currency}</p>}
          <label className={LABEL_CLASSES}>
            Normal rate
            <input name="basePrice" type="number" min={0} step="0.01" required defaultValue={editing?.basePrice} className={INPUT_CLASSES} />
          </label>
          <label className={LABEL_CLASSES}>
            Weekend rate
            <input name="weekendPrice" type="number" min={0} step="0.01" defaultValue={editing?.weekendPrice ?? ""} placeholder="Leave empty to charge the normal rate" className={INPUT_CLASSES} />
            <span className="mt-1 block text-xs font-normal text-muted">Charged on Friday and Saturday nights.</span>
          </label>
          {editing && editing.peakNights > 0 && (
            <label className={LABEL_CLASSES}>
              Peak rate
              <input name="peakRate" type="number" min={0} step="0.01" defaultValue={editing.peakRate ?? ""} className={INPUT_CLASSES} />
              <span className="mt-1 block text-xs font-normal text-muted">Applied to all {editing.peakNights} upcoming override {editing.peakNights === 1 ? "night" : "nights"}.</span>
            </label>
          )}
          <FormError message={error} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold hover:bg-canvas">Cancel</button>
            <button type="submit" disabled={isPending} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
              {isPending ? "Saving…" : "Save Rates"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
