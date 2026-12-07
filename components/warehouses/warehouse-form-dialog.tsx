'use client';

import { useId, useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ManagedWarehouse } from '@/features/warehouses/server/get-warehouses-for-management';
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

type EditableWarehouse = Pick<
  ManagedWarehouse,
  'id' | 'name' | 'code' | 'address' | 'city' | 'state' | 'country'
>;

type WarehouseFormDialogProps =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      warehouse: EditableWarehouse;
    };

type WarehouseFormValues = {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  country: string;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
};

const emptyValues: WarehouseFormValues = {
  name: '',
  code: '',
  address: '',
  city: '',
  state: '',
  country: '',
};

function getInitialValues(
  props: WarehouseFormDialogProps,
): WarehouseFormValues {
  if (props.mode === 'create') {
    return emptyValues;
  }

  return {
    name: props.warehouse.name,
    code: props.warehouse.code,
    address: props.warehouse.address ?? '',
    city: props.warehouse.city ?? '',
    state: props.warehouse.state ?? '',
    country: props.warehouse.country ?? '',
  };
}

function hasApiMessage(
  value: unknown,
): value is ApiResponse & { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function WarehouseFormDialog(props: WarehouseFormDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<WarehouseFormValues>(() =>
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

  function updateValue(field: keyof WarehouseFormValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: field === 'code' ? value.toUpperCase() : value,
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSaving(true);
    setFormError(null);

    const url = isEditing
      ? `/api/warehouses/${props.warehouse.id}`
      : '/api/warehouses';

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
            : 'We could not save the warehouse. Please try again.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Warehouse form submission failed:', error);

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
          aria-label={`Edit ${props.warehouse.name}`}
        >
          <Pencil aria-hidden="true" />
          Edit
        </Button>
      ) : (
        <Button type="button" onClick={() => handleOpenChange(true)}>
          <Plus aria-hidden="true" />
          Add warehouse
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {isEditing ? 'Edit warehouse' : 'Add warehouse'}
              </DialogTitle>

              <DialogDescription>
                {isEditing
                  ? 'Update this warehouse’s identifying and location details.'
                  : 'Create a location for inventory and purchase-order operations.'}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-name`}>Warehouse name</Label>

                  <Input
                    id={`${fieldId}-name`}
                    name="name"
                    value={values.name}
                    onChange={(event) =>
                      updateValue('name', event.target.value)
                    }
                    placeholder="Central Distribution Center"
                    minLength={2}
                    maxLength={100}
                    autoComplete="organization"
                    disabled={isSaving}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-code`}>Warehouse code</Label>

                  <Input
                    id={`${fieldId}-code`}
                    name="code"
                    value={values.code}
                    onChange={(event) =>
                      updateValue('code', event.target.value)
                    }
                    placeholder="CENTRAL-01"
                    minLength={2}
                    maxLength={20}
                    pattern="[A-Z0-9][A-Z0-9_-]*"
                    autoCapitalize="characters"
                    autoComplete="off"
                    disabled={isSaving}
                    required
                  />

                  <p className="text-xs text-slate-500">
                    Letters, numbers, hyphens, and underscores only.
                  </p>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-address`}>Street address</Label>

                <Input
                  id={`${fieldId}-address`}
                  name="address"
                  value={values.address}
                  onChange={(event) =>
                    updateValue('address', event.target.value)
                  }
                  placeholder="123 Logistics Avenue"
                  maxLength={200}
                  autoComplete="street-address"
                  disabled={isSaving}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-city`}>City</Label>

                  <Input
                    id={`${fieldId}-city`}
                    name="city"
                    value={values.city}
                    onChange={(event) =>
                      updateValue('city', event.target.value)
                    }
                    placeholder="New Delhi"
                    maxLength={100}
                    autoComplete="address-level2"
                    disabled={isSaving}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-state`}>State</Label>

                  <Input
                    id={`${fieldId}-state`}
                    name="state"
                    value={values.state}
                    onChange={(event) =>
                      updateValue('state', event.target.value)
                    }
                    placeholder="Delhi"
                    maxLength={100}
                    autoComplete="address-level1"
                    disabled={isSaving}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={`${fieldId}-country`}>Country</Label>

                  <Input
                    id={`${fieldId}-country`}
                    name="country"
                    value={values.country}
                    onChange={(event) =>
                      updateValue('country', event.target.value)
                    }
                    placeholder="India"
                    maxLength={100}
                    autoComplete="country-name"
                    disabled={isSaving}
                  />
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
                    : 'Creating warehouse...'
                  : isEditing
                    ? 'Save changes'
                    : 'Create warehouse'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
