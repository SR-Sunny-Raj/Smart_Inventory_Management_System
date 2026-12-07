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
import { Textarea } from '@/components/ui/textarea';
import type { ManagedSupplier } from '@/features/suppliers/server/get-suppliers-for-management';

type EditableSupplier = Pick<
  ManagedSupplier,
  'id' | 'name' | 'email' | 'phone' | 'address' | 'city'
>;

type SupplierFormDialogProps =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      supplier: EditableSupplier;
    };

type SupplierFormValues = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
};

const emptyValues: SupplierFormValues = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
};

function getInitialValues(props: SupplierFormDialogProps): SupplierFormValues {
  if (props.mode === 'create') {
    return emptyValues;
  }

  return {
    name: props.supplier.name,
    email: props.supplier.email ?? '',
    phone: props.supplier.phone ?? '',
    address: props.supplier.address ?? '',
    city: props.supplier.city ?? '',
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

export function SupplierFormDialog(props: SupplierFormDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<SupplierFormValues>(() =>
    getInitialValues(props),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = props.mode === 'edit';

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

  function updateValue(field: keyof SupplierFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSaving(true);
    setFormError(null);

    const url = isEditing
      ? `/api/suppliers/${props.supplier.id}`
      : '/api/suppliers';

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
            : 'We could not save the supplier. Please try again.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Supplier form submission failed:', error);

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
          aria-label={`Edit ${props.supplier.name}`}
        >
          <Pencil aria-hidden="true" />
          Edit
        </Button>
      ) : (
        <Button type="button" onClick={() => handleOpenChange(true)}>
          <Plus aria-hidden="true" />
          Add supplier
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {isEditing ? 'Edit supplier' : 'Add supplier'}
              </DialogTitle>

              <DialogDescription>
                {isEditing
                  ? 'Update this supplier’s contact and location information.'
                  : 'Add a supplier to the purchasing directory.'}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-name`}>Supplier name</Label>

                <Input
                  id={`${fieldId}-name`}
                  name="name"
                  value={values.name}
                  onChange={(event) => updateValue('name', event.target.value)}
                  placeholder="ABC Traders"
                  minLength={2}
                  maxLength={120}
                  autoComplete="organization"
                  disabled={isSaving}
                  required
                />

                <p className="text-xs text-slate-500">
                  Supplier names do not need to be unique.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-email`}>Email address</Label>

                  <Input
                    id={`${fieldId}-email`}
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={(event) =>
                      updateValue('email', event.target.value)
                    }
                    placeholder="sales@abctraders.com"
                    maxLength={254}
                    autoComplete="email"
                    disabled={isSaving}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-phone`}>Phone number</Label>

                  <Input
                    id={`${fieldId}-phone`}
                    name="phone"
                    type="tel"
                    value={values.phone}
                    onChange={(event) =>
                      updateValue('phone', event.target.value)
                    }
                    placeholder="+91 98765 43210"
                    maxLength={30}
                    autoComplete="tel"
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`${fieldId}-address`}>Address</Label>

                  <span className="text-xs text-slate-500">
                    {values.address.length}/200
                  </span>
                </div>

                <Textarea
                  id={`${fieldId}-address`}
                  name="address"
                  value={values.address}
                  onChange={(event) =>
                    updateValue('address', event.target.value)
                  }
                  placeholder="Building, street, and local area..."
                  maxLength={200}
                  autoComplete="street-address"
                  disabled={isSaving}
                  className="min-h-24 resize-y"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-city`}>City</Label>

                <Input
                  id={`${fieldId}-city`}
                  name="city"
                  value={values.city}
                  onChange={(event) => updateValue('city', event.target.value)}
                  placeholder="Pune"
                  maxLength={100}
                  autoComplete="address-level2"
                  disabled={isSaving}
                />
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
                    : 'Creating supplier...'
                  : isEditing
                    ? 'Save changes'
                    : 'Create supplier'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
