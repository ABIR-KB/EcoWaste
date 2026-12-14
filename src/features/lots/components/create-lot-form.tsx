"use client";

import type { Material } from "@prisma/client";
import Image from "next/image";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ApiClientError, apiClient } from "@/lib/api-client";
import { MATERIAL_LABELS, MATERIAL_OPTIONS } from "@/lib/constants";
import type { ClassifyResponse } from "@/features/classifier/types";
import type { LotView } from "../types";

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Suggestion = {
  label: Material | null;
  confidence: number;
  stub: boolean;
};

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof ApiClientError ? caught.message : fallback;
}

export function CreateLotForm() {
  const [step, setStep] = useState<1 | 2>(1);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [material, setMaterial] = useState<Material | "">("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [location, setLocation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!photoPreview) return;

    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  function clearPhoto() {
    setPhotoPreview(null);
    setPhotoName(null);
    setPhotoPath(null);
    setSuggestion(null);
    setPhotoError(null);
    setMaterial("");
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    setPhotoError(null);
    setPhotoPath(null);
    setSuggestion(null);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const result = await apiClient.post<ClassifyResponse>(
        "/api/classify",
        formData,
      );

      setPhotoPath(result.photoPath);
      setSuggestion({
        label: result.aiLabel,
        confidence: result.aiConfidence,
        stub: result.stub,
      });
      setMaterial(result.aiLabel ?? "");
    } catch (caught) {
      clearPhoto();
      setPhotoError(
        errorMessage(caught, "Unable to upload this photo. Please try again."),
      );
    } finally {
      setUploading(false);
    }
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
      setPhotoError("Choose a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("Image must be 4 MB or smaller.");
      return;
    }

    setPhotoPreview(URL.createObjectURL(file));
    setPhotoName(file.name);
    setPhotoError(null);
    void uploadPhoto(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!material) {
      setError("Choose a material before publishing.");
      return;
    }

    const parsedQuantity = Number(quantity);

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    if (!location.trim()) {
      setError("Location is required.");
      return;
    }

    if (!unit.trim()) {
      setError("Unit is required.");
      return;
    }

    setPending(true);

    try {
      await apiClient.post<{ lot: LotView }>("/api/lots", {
        material,
        quantity: parsedQuantity,
        unit: unit.trim(),
        location: location.trim(),
        photoPath: photoPath ?? undefined,
        aiLabel: suggestion?.label ?? null,
        aiConfidence: suggestion?.confidence ?? null,
      });

      window.location.replace("/my-lots?created=1");
    } catch (caught) {
      setError(
        errorMessage(caught, "Unable to publish this lot. Please try again."),
      );
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <ol className="flex items-center gap-3 text-sm">
        {[
          { number: 1, label: "Photo" },
          { number: 2, label: "Details" },
        ].map((item, index) => (
          <li key={item.number} className="flex items-center gap-3">
            {index > 0 ? <span className="h-px w-8 bg-stone-300" /> : null}
            <span
              className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                step === item.number
                  ? "bg-eco-600 text-white"
                  : "bg-stone-200 text-stone-600"
              }`}
            >
              {item.number}
            </span>
            <span
              className={
                step === item.number
                  ? "font-medium text-stone-900"
                  : "text-stone-500"
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a photo</CardTitle>
            <p className="mt-1 text-sm text-stone-500">
              A photo is optional. JPG, PNG or WebP, up to 4 MB.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            {photoError ? (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {photoError}
              </p>
            ) : null}

            {photoPreview ? (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                  <Image
                    src={photoPreview}
                    alt="Selected lot photo"
                    width={800}
                    height={450}
                    unoptimized
                    className="max-h-80 w-full object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-sm text-stone-500">
                    {photoName ?? "Selected photo"}
                  </p>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="lot-photo"
                      className={`inline-flex h-9 cursor-pointer items-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-800 shadow-sm transition-colors hover:border-eco-300 hover:bg-eco-50 ${
                        uploading ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      Change photo
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearPhoto}
                      disabled={uploading}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                htmlFor="lot-photo"
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-6 py-12 text-center transition-colors hover:border-eco-400 hover:bg-eco-50/50 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-eco-100 text-eco-700">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-5"
                  >
                    <path d="M12 16V4m0 0L8 8m4-4 4 4" />
                    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                  </svg>
                </span>
                <span className="text-sm font-medium text-stone-800">
                  Choose a photo
                </span>
                <span className="text-xs text-stone-500">
                  or continue without one
                </span>
              </label>
            )}

            <input
              id="lot-photo"
              name="photo"
              type="file"
              accept={ACCEPTED_PHOTO_TYPES.join(",")}
              className="sr-only"
              onChange={handlePhotoChange}
              disabled={uploading}
            />

            {uploading ? (
              <p className="text-sm text-stone-500">
                Uploading and checking your photo…
              </p>
            ) : null}

            {!uploading && suggestion?.stub ? (
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
                <p className="font-medium">No automatic suggestion</p>
                <p className="mt-1 text-sky-800">
                  AI classification is a stub in this demo. You will choose the
                  material yourself in the next step.
                </p>
              </div>
            ) : null}

            {!uploading && suggestion?.label ? (
              <div className="rounded-xl border border-eco-200 bg-eco-50 px-4 py-3 text-sm text-eco-900">
                <p className="font-medium">
                  Suggested material: {MATERIAL_LABELS[suggestion.label]}
                </p>
                <p className="mt-1 text-eco-800">
                  {Math.round(suggestion.confidence * 100)}% confidence. You can
                  confirm or change it next.
                </p>
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => setStep(2)}
                disabled={uploading}
              >
                {photoPath ? "Continue to details" : "Skip photo and continue"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Describe the lot</CardTitle>
            <p className="mt-1 text-sm text-stone-500">
              Buyers reserve the whole lot, so give them enough detail.
            </p>
          </CardHeader>
          <CardContent>
            {error ? (
              <p
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            {suggestion?.label ? (
              <div className="mb-5 rounded-xl border border-eco-200 bg-eco-50 px-4 py-3 text-sm text-eco-900">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">Suggestion:</span>
                  <Badge variant="success">
                    {MATERIAL_LABELS[suggestion.label]}
                  </Badge>
                  <span className="text-eco-800">
                    {Math.round(suggestion.confidence * 100)}% confidence
                  </span>
                </div>
                <p className="mt-1 text-eco-800">
                  Confirm it below or choose the material you actually have.
                </p>
              </div>
            ) : (
              <div className="mb-5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600">
                {photoPath
                  ? "No automatic suggestion was returned. Choose the material yourself."
                  : "No photo attached. Choose the material yourself."}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Select
                label="Material"
                name="material"
                required
                options={MATERIAL_OPTIONS}
                placeholder="Choose a material"
                value={material}
                onChange={(event) =>
                  setMaterial(event.target.value as Material | "")
                }
                hint="This is the confirmed label buyers will see."
              />

              <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                <Input
                  label="Quantity"
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="25"
                />
                <Input
                  label="Unit"
                  name="unit"
                  required
                  maxLength={20}
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  hint="kg, tonnes, bags…"
                />
              </div>

              <Input
                label="Location"
                name="location"
                required
                maxLength={120}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Greenfield community yard"
              />

              <div className="flex flex-wrap justify-between gap-3 border-t border-stone-100 pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  disabled={pending}
                >
                  Back to photo
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Publishing…" : "Publish lot"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
