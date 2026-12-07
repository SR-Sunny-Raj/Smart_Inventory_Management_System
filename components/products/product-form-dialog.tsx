'use client';

import { useId, useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type {
  ManagedCategory,
  ManagedProduct,
} from '@/features/products/server/get-products-for-management';

type ProductCategoryOption = Pick<ManagedCategory, 'id' | 'name'>;

type EditableProduct = Pick<
  ManagedProduct,
  | 'id'
  | 'name'
  | 'sku'
  | 'description'
  | 'unitCost'
  | 'sellingPrice'
  | 'category'
>;

type ProductFormDialogProps =
  | {
      mode: 'create';
      categories: ProductCategoryOption[];
    }
  | {
      mode: 'edit';
      product: EditableProduct;
      categories: ProductCategoryOption[];
    };

type ProductFormValues = {
  name: string;
  sku: string;
  description: string;
  unitCost: string;
  sellingPrice: string;
  categoryId: string;
};

const emptyValues: ProductFormValues = {
  name: '',
  sku: '',
  description: '',
  unitCost: '',
  sellingPrice: '',
  categoryId: '',
};

function getInitialValues(props: ProductFormDialogProps): ProductFormValues {
  if (props.mode === 'create') {
    return emptyValues;
  }

  return {
    name: props.product.name,
    sku: props.product.sku,
    description: props.product.description ?? '',
    unitCost: props.product.unitCost,
    sellingPrice: props.product.sellingPrice ?? '',
    categoryId: props.product.category.id,
  };
}

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function ProductFormDialog(props: ProductFormDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ProductFormValues>(() =>
    getInitialValues(props),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = props.mode === 'edit';
  const hasCategories = props.categories.length > 0;

  function handleOpenChange(nextOpen: boolean) {
    if (isSaving) {
      return;
    }

    if (nextOpen) {
      setValues(getInitialValues(props));
      setFormError(null);
    }

    setOpen(nextOpen);
  }

  function updateValue(field: keyof ProductFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: field === 'sku' ? value.toUpperCase() : value,
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!values.categoryId) {
      setFormError('Select a product category.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    const url = isEditing
      ? `/api/products/${props.product.id}`
      : '/api/products';

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });

      let responseBody: unknown;

      try {
        responseBody = await response.json();
      } catch {
        setFormError(
          'The server returned an invalid response. Please try again.',
        );
        return;
      }

      if (!response.ok) {
        setFormError(
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not save the product. Please try again.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Product form submission failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      {isEditing ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => handleOpenChange(true)}
          aria-label={`Edit ${props.product.name}`}
        >
          <Pencil aria-hidden="true" />
          Edit
        </Button>
      ) : (
        <Button
          type="button"
          onClick={() => handleOpenChange(true)}
          disabled={!hasCategories}
          title={
            hasCategories
              ? 'Add product'
              : 'Create a category before adding products'
          }
        >
          <Plus aria-hidden="true" />
          Add product
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {isEditing ? 'Edit product' : 'Add product'}
              </DialogTitle>

              <DialogDescription>
                {isEditing
                  ? 'Update the catalog details, category, and pricing for this product.'
                  : 'Create a product in the global catalog. Warehouse stock is managed separately.'}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-name`}>Product name</Label>

                  <Input
                    id={`${fieldId}-name`}
                    name="name"
                    value={values.name}
                    onChange={(event) =>
                      updateValue('name', event.target.value)
                    }
                    placeholder="Wireless Barcode Scanner"
                    minLength={2}
                    maxLength={120}
                    autoComplete="off"
                    disabled={isSaving}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-sku`}>SKU</Label>

                  <Input
                    id={`${fieldId}-sku`}
                    name="sku"
                    value={values.sku}
                    onChange={(event) => updateValue('sku', event.target.value)}
                    placeholder="SCANNER-001"
                    minLength={2}
                    maxLength={40}
                    pattern="[A-Z0-9][A-Z0-9_-]*"
                    autoCapitalize="characters"
                    autoComplete="off"
                    disabled={isSaving}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-category`}>Category</Label>

                <Select<string>
                  value={values.categoryId || null}
                  onValueChange={(categoryId) =>
                    updateValue('categoryId', categoryId ?? '')
                  }
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id={`${fieldId}-category`}
                    aria-label="Product category"
                    className="w-full"
                  >
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>

                  <SelectContent
                    align="start"
                    alignItemWithTrigger={false}
                    className="min-w-64"
                  >
                    <SelectGroup>
                      <SelectLabel>Product categories</SelectLabel>

                      {props.categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`${fieldId}-description`}>Description</Label>

                  <span className="text-xs text-slate-500">
                    {values.description.length}/500
                  </span>
                </div>

                <Textarea
                  id={`${fieldId}-description`}
                  name="description"
                  value={values.description}
                  onChange={(event) =>
                    updateValue('description', event.target.value)
                  }
                  placeholder="Describe the product and its important characteristics..."
                  maxLength={500}
                  disabled={isSaving}
                  className="min-h-24 resize-y"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-unit-cost`}>Unit cost</Label>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                      ₹
                    </span>

                    <Input
                      id={`${fieldId}-unit-cost`}
                      name="unitCost"
                      value={values.unitCost}
                      onChange={(event) =>
                        updateValue('unitCost', event.target.value)
                      }
                      placeholder="0.00"
                      inputMode="decimal"
                      pattern="(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?"
                      disabled={isSaving}
                      className="pl-7"
                      required
                    />
                  </div>

                  <p className="text-xs text-slate-500">Cost paid per unit.</p>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-selling-price`}>
                    Selling price
                  </Label>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                      ₹
                    </span>

                    <Input
                      id={`${fieldId}-selling-price`}
                      name="sellingPrice"
                      value={values.sellingPrice}
                      onChange={(event) =>
                        updateValue('sellingPrice', event.target.value)
                      }
                      placeholder="Optional"
                      inputMode="decimal"
                      pattern="(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?"
                      disabled={isSaving}
                      className="pl-7"
                    />
                  </div>

                  <p className="text-xs text-slate-500">
                    Optional customer-facing price.
                  </p>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {formError}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={isSaving}>
                {isSaving
                  ? isEditing
                    ? 'Saving changes...'
                    : 'Creating product...'
                  : isEditing
                    ? 'Save changes'
                    : 'Create product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
