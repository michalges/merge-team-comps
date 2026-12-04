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
import { uploadTraitImage } from "../api/upload";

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

  const [processedImages, setProcessedImages] = useState<{
    imageUrl: string;
    whiteImageUrl: string;
  } | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const colorPreviewUrl = processedImages?.imageUrl ?? trait?.imageUrl;
  const whitePreviewUrl =
    processedImages?.whiteImageUrl ?? trait?.whiteImageUrl;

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
    },
  });

  const hasActiveTier = getHasActiveTier(
    useWatch({ control: form.control, name: "maxCount" }),
  );
  const watchedColor = useWatch({ control: form.control, name: "color" });

  async function handleImageFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsProcessingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const images = await uploadTraitImage(formData);
      if (images) {
        setProcessedImages(images);
      }
    } catch {
      toast.error("Failed to process image");
    } finally {
      setIsProcessingImage(false);
    }
  }

  async function onSubmit(data: TraitFormValues) {
    if (!trait && !processedImages) {
      toast.error("An image is required for new traits");
      return;
    }

    setIsSaving(true);
    try {
      const traitData = {
        ...data,
        descriptionActive: getHasActiveTier(data.maxCount)
          ? data.descriptionActive
          : null,
        imageUrl: processedImages?.imageUrl ?? trait?.imageUrl ?? "",
        whiteImageUrl:
          processedImages?.whiteImageUrl ?? trait?.whiteImageUrl ?? "",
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
          setProcessedImages(null);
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
                <FormLabel>Image</FormLabel>
                <div>
                  <label
                    htmlFor="trait-image-upload"
                    className="bg-input/30 hover:bg-muted/80 border-input relative flex aspect-5/2 w-full cursor-pointer items-center justify-center rounded-lg border transition"
                    title="Click to upload image"
                  >
                    {colorPreviewUrl ? (
                      <Image
                        src={colorPreviewUrl}
                        alt="Color preview"
                        fill
                        className="object-contain p-2"
                      />
                    ) : (
                      <div className="text-muted-foreground flex flex-col items-center justify-center p-2 text-center text-xs">
                        <span>Click to</span>
                        <span>upload image</span>
                      </div>
                    )}
                  </label>
                  <input
                    id="trait-image-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleImageFileChange}
                  />
                </div>
              </FormItem>

              <FormItem>
                <FormLabel>White Variant (generated)</FormLabel>
                <div
                  className="border-input relative flex aspect-5/2 w-full items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor:
                      getNormalizedHexColor(watchedColor) ?? undefined,
                  }}
                >
                  {whitePreviewUrl ? (
                    <Image
                      src={whitePreviewUrl}
                      alt="White variant preview"
                      fill
                      className="object-contain p-2"
                    />
                  ) : (
                    <span className="text-muted-foreground p-2 text-center text-xs">
                      Generated from the image
                    </span>
                  )}
                </div>
              </FormItem>
            </div>
            {isProcessingImage && (
              <p className="text-muted-foreground -mt-2 text-xs">
                Processing image...
              </p>
            )}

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
              <Button type="submit" disabled={isSaving || isProcessingImage}>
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
