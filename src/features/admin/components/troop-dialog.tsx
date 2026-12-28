"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Trait, TroopWithTraits } from "@/types";

import { createTroop, updateTroop } from "../api/troops";
import { uploadTroopImage } from "../api/upload";

const troopSchema = z.object({
  name: z.string().min(1, "Name is required"),
  simplifiedName: z.string().min(1, "Simplified name is required"),
  elixir: z.number().int().min(1, "Elixir must be at least 1"),
  description: z.string(),
  isUnlockable: z.boolean(),
  traitIds: z.array(z.number()),
});

type TroopFormValues = z.infer<typeof troopSchema>;

export function TroopDialog({
  troop,
  allTraits,
  children,
}: {
  troop?: TroopWithTraits;
  allTraits: Trait[];
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(
    null,
  );
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const previewUrl = processedImageUrl ?? troop?.imageUrl;

  const form = useForm<TroopFormValues>({
    resolver: zodResolver(troopSchema),
    defaultValues: {
      name: troop?.name || "",
      simplifiedName: troop?.simplifiedName || "",
      elixir: troop?.elixir || 1,
      description: troop?.description ?? "",
      isUnlockable: troop?.isUnlockable ?? false,
      traitIds: troop?.traits?.map((t) => t.id) || [],
    },
  });

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsProcessingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      setProcessedImageUrl(await uploadTroopImage(formData));
    } catch {
      toast.error("Failed to process image");
    } finally {
      setIsProcessingImage(false);
    }
  }

  async function onSubmit(data: TroopFormValues) {
    if (!troop && !processedImageUrl) {
      toast.error("Image is required for new troops");
      return;
    }

    setIsSaving(true);
    try {
      const finalImageUrl = processedImageUrl ?? troop?.imageUrl ?? "";

      if (troop) {
        await updateTroop(troop.id, {
          ...data,
          imageUrl: finalImageUrl,
        });
        toast.success("Troop updated successfully");
      } else {
        await createTroop({
          ...data,
          imageUrl: finalImageUrl,
        });
        toast.success("Troop created successfully");
      }
      setOpen(false);
    } catch {
      toast.error(troop ? "Failed to update troop" : "Failed to create troop");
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
          setProcessedImageUrl(null);
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{troop ? "Edit Troop" : "Add New Troop"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4 py-4"
          >
            <FormItem>
              <FormLabel>Image</FormLabel>
              <div>
                <label
                  htmlFor="troop-image-upload"
                  className="bg-input/30 hover:bg-muted/80 border-input relative flex aspect-5/2 w-full cursor-pointer items-center justify-center rounded-lg border transition"
                  title="Click to upload image"
                >
                  {previewUrl ? (
                    <Image
                      src={previewUrl}
                      alt="Preview"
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
                  id="troop-image-upload"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </div>
              {isProcessingImage && (
                <p className="text-muted-foreground text-xs">
                  Processing image...
                </p>
              )}
            </FormItem>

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
              name="elixir"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Elixir</FormLabel>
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Optional, leave empty if unknown"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isUnlockable"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between">
                  <FormLabel>
                    Unlockable (locked in the shop at start)
                  </FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="traitIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Traits</FormLabel>
                  <div className="grid grid-cols-2 gap-2">
                    {allTraits.map((trait) => (
                      <FormItem
                        key={trait.id}
                        className="flex flex-row items-start space-y-0 space-x-3"
                      >
                        <FormControl>
                          <Checkbox
                            checked={field.value.includes(trait.id)}
                            onCheckedChange={(checked) => {
                              return checked
                                ? field.onChange([...field.value, trait.id])
                                : field.onChange(
                                    field.value.filter(
                                      (value) => value !== trait.id,
                                    ),
                                  );
                            }}
                          />
                        </FormControl>
                        <FormLabel className="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          {trait.name}
                        </FormLabel>
                      </FormItem>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isSaving || isProcessingImage}>
                {isSaving
                  ? "Saving..."
                  : troop
                    ? "Save changes"
                    : "Create Troop"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
