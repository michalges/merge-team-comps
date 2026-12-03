"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getNormalizedHexColor } from "@/lib/utils";
import { Trait } from "@/types";
import { getTraitsActivation } from "@/utils/getTraitsActivation";

import { createTrait, updateTrait } from "../api/traits";
import { uploadImage } from "../api/upload";

const traitSchema = z.object({
  name: z.string().min(1, "Name is required"),
  simplifiedName: z.string().min(1, "Simplified name is required"),
  description: z.string(),
  descriptionActive: z.string(),
  descriptionMaxed: z.string(),
  maxCount: z.number().int().min(1),
  color: z
    .string()
    .refine(
      (color) => getNormalizedHexColor(color) !== null,
      "Enter a hex color, e.g. #a58cfc",
    ),
  imageUrl: z.string().nullable().optional(),
  whiteImageUrl: z.string().nullable().optional(),
});

type TraitFormValues = z.infer<typeof traitSchema>;

const DESCRIPTION_PLACEHOLDER = "Optional, leave empty if unknown";

function getHasActiveTier(maxCount: number) {
  return getTraitsActivation(maxCount).some((tier) => tier.label === "Active");
}

export function TraitDialog({
  trait,
  children,
}: {
  trait?: Trait;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedColorFile, setSelectedColorFile] = useState<File | null>(null);
  const [colorPreviewUrl, setColorPreviewUrl] = useState<string | null>(
    trait?.imageUrl || null,
  );

  const [selectedWhiteFile, setSelectedWhiteFile] = useState<File | null>(null);
  const [whitePreviewUrl, setWhitePreviewUrl] = useState<string | null>(
    trait?.whiteImageUrl || null,
  );

  const form = useForm<TraitFormValues>({
    resolver: zodResolver(traitSchema),
    defaultValues: {
      name: trait?.name || "",
      simplifiedName: trait?.simplifiedName || "",
      description: trait?.description ?? "",
      descriptionActive: trait?.descriptionActive ?? "",
      descriptionMaxed: trait?.descriptionMaxed ?? "",
      maxCount: trait?.maxCount || 4,
      color: trait?.color || "#000000",
      imageUrl: trait?.imageUrl || "",
      whiteImageUrl: trait?.whiteImageUrl || "",
    },
  });

  const hasActiveTier = getHasActiveTier(
    useWatch({ control: form.control, name: "maxCount" }),
  );

  function handleColorFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedColorFile(file);
      setColorPreviewUrl(URL.createObjectURL(file));
    }
  }

  function handleWhiteFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedWhiteFile(file);
      setWhitePreviewUrl(URL.createObjectURL(file));
    }
  }

  async function onSubmit(data: TraitFormValues) {
    if (!trait && (!selectedColorFile || !selectedWhiteFile)) {
      toast.error("Both color and white images are required for new traits");
      return;
    }

    setIsSaving(true);
    try {
      let finalImageUrl = data.imageUrl || "";
      let finalWhiteImageUrl = data.whiteImageUrl || "";

      if (selectedColorFile) {
        const formData = new FormData();
        formData.append("file", selectedColorFile);
        const uploadedUrl = await uploadImage(formData);
        if (uploadedUrl) {
          finalImageUrl = uploadedUrl;
        }
      }

      if (selectedWhiteFile) {
        const formData = new FormData();
        formData.append("file", selectedWhiteFile);
        const uploadedUrl = await uploadImage(formData);
        if (uploadedUrl) {
          finalWhiteImageUrl = uploadedUrl;
        }
      }

      const traitData = {
        ...data,
        descriptionActive: getHasActiveTier(data.maxCount)
          ? data.descriptionActive
          : null,
        imageUrl: finalImageUrl,
        whiteImageUrl: finalWhiteImageUrl,
      };

      if (trait) {
        await updateTrait(trait.id, traitData);
        toast.success("Trait updated successfully");
      } else {
        await createTrait(traitData);
        toast.success("Trait created successfully");
      }
      setOpen(false);
    } catch {
      toast.error(trait ? "Failed to update trait" : "Failed to create trait");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        setOpen(newOpen);
        if (!newOpen) {
          form.reset();
          setSelectedColorFile(null);
          setSelectedWhiteFile(null);
          setColorPreviewUrl(trait?.imageUrl || null);
          setWhitePreviewUrl(trait?.whiteImageUrl || null);
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {trait ? `Edit Trait: ${trait.name}` : "Add New Trait"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4 py-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <FormItem>
                <FormLabel>Color Image</FormLabel>
                <div>
                  <label
                    htmlFor="trait-color-image-upload"
                    className="bg-input/30 hover:bg-muted/80 border-input relative flex aspect-5/2 w-full cursor-pointer items-center justify-center rounded-lg border transition"
                    title="Click to upload color image"
                  >
                    {colorPreviewUrl ? (
                      <Image
                        src={colorPreviewUrl}
                        alt="Color Preview"
                        fill
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="text-muted-foreground flex flex-col items-center justify-center p-2 text-center text-xs">
                        <span>Click to</span>
                        <span>upload image</span>
                      </div>
                    )}
                  </label>
                  <input
                    id="trait-color-image-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleColorFileChange}
                  />
                </div>
              </FormItem>

              <FormItem>
                <FormLabel>White Image</FormLabel>
                <div>
                  <label
                    htmlFor="trait-white-image-upload"
                    className="bg-input/30 hover:bg-muted/80 border-input relative flex aspect-5/2 w-full cursor-pointer items-center justify-center rounded-lg border transition"
                    title="Click to upload white image"
                  >
                    {whitePreviewUrl ? (
                      <Image
                        src={whitePreviewUrl}
                        alt="White Preview"
                        fill
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="text-muted-foreground flex flex-col items-center justify-center p-2 text-center text-xs">
                        <span>Click to</span>
                        <span>upload image</span>
                      </div>
                    )}
                  </label>
                  <input
                    id="trait-white-image-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleWhiteFileChange}
                  />
                </div>
              </FormItem>
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="simplifiedName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Simplified Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="maxCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Count</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Color (Hex)</FormLabel>
                  <div className="flex items-stretch gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="#a58cfc"
                        className="flex-1 font-mono"
                        onBlur={() => {
                          field.onBlur();
                          const normalizedColor = getNormalizedHexColor(
                            field.value,
                          );
                          if (normalizedColor) {
                            field.onChange(normalizedColor);
                          }
                        }}
                      />
                    </FormControl>
                    <input
                      type="color"
                      aria-label="Pick color"
                      value={getNormalizedHexColor(field.value) ?? "#000000"}
                      onChange={(event) => field.onChange(event.target.value)}
                      className="border-input h-auto w-12 cursor-pointer rounded-md border bg-transparent p-1 [&::-moz-color-swatch]:rounded-sm [&::-moz-color-swatch]:border-none [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0"
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder={DESCRIPTION_PLACEHOLDER}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {hasActiveTier && (
              <FormField
                control={form.control}
                name="descriptionActive"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Active Description</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder={DESCRIPTION_PLACEHOLDER}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="descriptionMaxed"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Maxed Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder={DESCRIPTION_PLACEHOLDER}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? "Saving..."
                  : trait
                    ? "Save changes"
                    : "Create Trait"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
