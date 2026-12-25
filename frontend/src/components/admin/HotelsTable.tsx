"use client";

import { Building2, Pencil, Plus, Star } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { CityPicker, forgetCities } from "@/components/admin/CityPicker";
import { appendGallery, draftFrom, ImageUploader, type GalleryDraft } from "@/components/admin/ImageUploader";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { ActiveToggle, RowActionButton, RowActions } from "@/components/admin/list/RowActions";
import { PlainTh, SortableTh } from "@/components/admin/list/SortableTh";
import { FormError } from "@/components/auth/AuthCard";
import { HOTEL_GRADIENTS, themeForSlug } from "@/components/hotel/gradients";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { Select } from "@/components/ui/Select";
import { TableCard, Td } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { adminMutate } from "@/lib/adminApi";
import { formatMoney } from "@/lib/format";
import type { AdminHotel, PageMeta } from "@/types/admin";

const LABEL_CLASSES = "block text-sm font-semibold";
const INPUT_CLASSES = "mt-2 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-gold";
const COLUMNS = 6;

type Editing = AdminHotel | "new" | null;

/** Hotel list from the database with add, edit and activate/deactivate. */
export function HotelsTable({ rows, meta, filters }: { rows: AdminHotel[]; meta: PageMeta; filters: ReactNode }) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const [deactivating, setDeactivating] = useState<AdminHotel | null>(null);
  const [isPending, startTransition] = useTransition();

  function setActive(hotel: AdminHotel, next: boolean) {
    startTransition(async () => {
      const result = await adminMutate(`/hotels/${hotel.id}/active`, "PATCH", { isActive: next });
      if (!result.ok) {
        toast(result.message, "negative");
        return;
      }
      setDeactivating(null);
      toast(`${hotel.name} ${next ? "activated" : "deactivated"}`, "positive");
      router.refresh();
    });
  }

  /** Activating is harmless and immediate; deactivating hides the hotel from guests, so it asks first. */
  function toggleActive(hotel: AdminHotel, next: boolean) {
    if (next) setActive(hotel, true);
    else setDeactivating(hotel);
  }

  const current = editing === "new" ? null : editing;

  return (
    <>
      <PageHeader
        title="Hotel Management"
        description="Add, edit, or manage properties."
        action={
          <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft">
            <Plus aria-hidden className="size-4" />
            Add New Hotel
          </button>
        }
      />

      {filters}

      <TableCard caption="Hotels">
        <thead>
          <tr>
            <SortableTh field="name" activeSort={meta.sort} activeDir={meta.dir}>Hotel</SortableTh>
            <SortableTh field="city" activeSort={meta.sort} activeDir={meta.dir}>Location</SortableTh>
            <PlainTh>From price</PlainTh>
            <SortableTh field="roomCount" activeSort={meta.sort} activeDir={meta.dir}>Rooms</SortableTh>
            <PlainTh>Status</PlainTh>
            <PlainTh align="right">Actions</PlainTh>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length === 0 && (
            <EmptyRows icon={Building2} title="No hotels match" colSpan={COLUMNS}>Change the filters or add a new hotel.</EmptyRows>
          )}
          {rows.map((hotel) => (
            <tr key={hotel.id} className={hotel.isActive ? "" : "opacity-60"}>
              <Td>
                <div className="flex items-center gap-3">
                  <span aria-hidden className={`relative size-12 shrink-0 overflow-hidden rounded-lg ${HOTEL_GRADIENTS[themeForSlug(hotel.slug)]}`}>
                    {coverOf(hotel) && <Image src={coverOf(hotel)!.url} alt="" fill unoptimized sizes="48px" className="object-cover" />}
                  </span>
                  <div>
                    <p className="font-semibold">{hotel.name}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-muted">
                      {hotel.starRating}-Star • {hotel.rating.toFixed(1)}
                      <Star aria-hidden className="size-3 fill-current" />
                    </p>
                  </div>
                </div>
              </Td>
              <Td>{[hotel.city, hotel.state].filter(Boolean).join(", ")}<span className="block text-xs text-muted">{hotel.country}</span></Td>
              <Td className="font-semibold tabular-nums">{hotel.fromPrice === null ? <span className="text-muted">No room types</span> : formatMoney(hotel.fromPrice, hotel.currency)}</Td>
              <Td className="tabular-nums">{hotel.roomCount}</Td>
              <Td><Badge tone={hotel.isActive ? "positive" : "neutral"}>{hotel.isActive ? "Active" : "Inactive"}</Badge></Td>
              <Td align="right">
                <RowActions>
                  <RowActionButton label={`Edit ${hotel.name}`} icon={Pencil} onClick={() => setEditing(hotel)} />
                  <ActiveToggle active={hotel.isActive} subject={hotel.name} disabled={isPending} onToggle={(next) => toggleActive(hotel, next)} />
                </RowActions>
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={COLUMNS} className="p-0"><Pagination meta={meta} noun="hotels" /></td>
          </tr>
        </tfoot>
      </TableCard>

      <ConfirmDialog
        open={deactivating !== null}
        title="Deactivate this hotel?"
        confirmLabel="Deactivate"
        pending={isPending}
        onCancel={() => setDeactivating(null)}
        onConfirm={() => deactivating && setActive(deactivating, false)}
      >
        Are you sure you want to deactivate <span className="font-semibold text-ink">{deactivating?.name}</span>? Guests will no longer see it. Its rooms and bookings are kept, and it can be activated again later.
      </ConfirmDialog>

      <Modal open={editing !== null} title={current ? "Edit Hotel" : "Add New Hotel"} onClose={() => setEditing(null)}>
        <HotelForm
          key={current?.id ?? "new"}
          hotel={current}
          onCancel={() => setEditing(null)}
          onSaved={(name, created) => {
            forgetCities();
            toast(created ? `${name} added` : `${name} updated`, "positive");
            setEditing(null);
            router.refresh();
          }}
        />
      </Modal>
    </>
  );
}

function coverOf(hotel: AdminHotel) {
  return hotel.images.find((image) => image.isPrimary) ?? hotel.images[0] ?? null;
}

interface HotelFormProps {
  /** Null for a new hotel. */
  hotel: AdminHotel | null;
  onCancel: () => void;
  onSaved: (name: string, created: boolean) => void;
}

/** The add/edit fields plus the photo gallery; everything is sent as one multipart request. */
function HotelForm({ hotel, onCancel, onSaved }: HotelFormProps) {
  const [city, setCity] = useState(hotel?.city ?? "");
  const [starRating, setStarRating] = useState(hotel?.starRating ?? 5);
  const [gallery, setGallery] = useState<GalleryDraft>(() => draftFrom(hotel?.images ?? []));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    if (!city) {
      setError("Choose a city from the list or add a new one");
      return;
    }
    const name = text("name");
    const body = new FormData();
    body.set("name", name);
    body.set("address", text("address"));
    body.set("city", city);
    body.set("state", text("state"));
    body.set("country", text("country"));
    body.set("starRating", text("starRating"));
    body.set("currency", text("currency").toUpperCase());
    body.set("tagline", text("tagline"));
    if (!hotel && text("startingRate")) body.set("startingRate", text("startingRate"));
    appendGallery(body, gallery);

    setError(null);
    startTransition(async () => {
      const result = hotel ? await adminMutate(`/hotels/${hotel.id}`, "PATCH", body) : await adminMutate("/hotels", "POST", body);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onSaved(name, hotel === null);
    });
  }

  const current = hotel;
  return (
    <form onSubmit={save} className="space-y-4">
      <label className={LABEL_CLASSES}>
        Hotel Name<RequiredMark />
        <input name="name" required minLength={2} maxLength={150} defaultValue={current?.name} className={INPUT_CLASSES} />
      </label>
      <label className={LABEL_CLASSES}>
        Address<RequiredMark />
        <input name="address" required minLength={2} defaultValue={current?.address} className={INPUT_CLASSES} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={LABEL_CLASSES}>
          <label htmlFor="hotel-city">City<RequiredMark /></label>
          <CityPicker id="hotel-city" value={city} onChange={setCity} className="mt-2 font-normal" />
        </div>
        <label className={LABEL_CLASSES}>
          State
          <input name="state" defaultValue={current?.state ?? ""} className={INPUT_CLASSES} />
        </label>
        <label className={LABEL_CLASSES}>
          Country<RequiredMark />
          <input name="country" required defaultValue={current?.country ?? "India"} className={INPUT_CLASSES} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={LABEL_CLASSES}>
          <label htmlFor="hotel-stars">Star Rating</label>
          <Select
            id="hotel-stars"
            name="starRating"
            value={String(starRating)}
            onChange={(value) => setStarRating(Number(value))}
            options={[5, 4, 3, 2, 1].map((stars) => ({ value: String(stars), label: `${stars} ${stars === 1 ? "Star" : "Stars"}` }))}
            size="lg"
            className="mt-2 font-normal"
          />
        </div>
        <label className={LABEL_CLASSES}>
          Currency
          <input name="currency" required minLength={3} maxLength={3} defaultValue={current?.currency ?? "USD"} className={`${INPUT_CLASSES} uppercase`} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={LABEL_CLASSES}>
          Tagline
          <input name="tagline" maxLength={60} defaultValue={current?.tagline ?? ""} placeholder="e.g. Where the sea meets the sky" className={INPUT_CLASSES} />
        </label>
        {!current && (
          <label className={LABEL_CLASSES}>
            Starting Rate / Night
            <input name="startingRate" type="number" min={0} step="0.01" defaultValue={150} className={INPUT_CLASSES} />
            <span className="mt-1 block text-xs font-normal text-muted">Creates a first “Standard Room” type at this rate.</span>
          </label>
        )}
      </div>
      <ImageUploader draft={gallery} onChange={setGallery} />
      <FormError message={error} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold hover:bg-canvas">Cancel</button>
        <button type="submit" disabled={isPending} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
          {isPending ? "Saving…" : "Save Hotel"}
        </button>
      </div>
    </form>
  );
}
