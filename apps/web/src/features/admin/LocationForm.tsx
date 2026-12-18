"use client";

import { locationSchema, type LocationInput } from "@pet-shop/shared";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { fieldErrorsFromZod, type FieldErrors } from "@/lib/errors";
import { PLACES } from "@/lib/places";

/** Nhập vị trí: chọn nhanh một điểm hoặc nhập tay nhãn + vĩ độ/kinh độ. */
export function LocationForm({
  onSubmit,
  submitLabel,
  busy,
  error,
  withNote,
  onCancel,
}: {
  onSubmit: (location: LocationInput, note?: string) => void;
  submitLabel: string;
  busy?: boolean;
  error?: string | null;
  withNote?: boolean;
  onCancel?: () => void;
}) {
  const [place, setPlace] = useState("");
  const [label, setLabel] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  function pick(value: string) {
    setPlace(value);
    const p = PLACES.find((x) => x.label === value);
    if (p) {
      setLabel(p.label);
      setLat(String(p.lat));
      setLng(String(p.lng));
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const parsed = locationSchema.safeParse({ label, lat: lat.trim() === "" ? NaN : Number(lat), lng: lng.trim() === "" ? NaN : Number(lng) });
    if (!parsed.success) {
      const fe = fieldErrorsFromZod(parsed.error.issues);
      if (fe.lat) fe.lat = "Vĩ độ từ -90 đến 90";
      if (fe.lng) fe.lng = "Kinh độ từ -180 đến 180";
      if (fe.label) fe.label = "Vui lòng nhập tên vị trí";
      return setErrors(fe);
    }
    setErrors({});
    onSubmit(parsed.data, note.trim() || undefined);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <Select label="Chọn nhanh vị trí" value={place} onChange={(e) => pick(e.target.value)} className="w-full">
        <option value="">— Nhập tay —</option>
        {PLACES.map((p) => (
          <option key={p.label} value={p.label}>{p.label}</option>
        ))}
      </Select>
      <Input label="Tên vị trí" required value={label} onChange={(e) => setLabel(e.target.value)} maxLength={200} error={errors.label} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Vĩ độ (lat)" required inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="10.7769" error={errors.lat} />
        <Input label="Kinh độ (lng)" required inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="106.7009" error={errors.lng} />
      </div>
      {withNote && <Input label="Ghi chú (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />}
      <div className="flex justify-end gap-2 pt-1">
        {onCancel && <Button variant="ghost" onClick={onCancel}>Hủy</Button>}
        <Button type="submit" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}
