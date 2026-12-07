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
import type { ManagedCategory } from '@/features/products/server/get-products-for-management';

type EditableCategory = Pick<ManagedCategory, 'id' | 'name' | 'description'>;

type CategoryFormDialogProps =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      category: EditableCategory;
    };

type CategoryFormValues = {
  name: string;
  description: string;
};

const emptyValues: CategoryFormValues = {
  name: '',
  description: '',
};

function getInitialValues(props: CategoryFormDialogProps): CategoryFormValues {
  if (props.mode === 'create') {
    return emptyValues;
  }

  return {
    name: props.category.name,
    description: props.category.description ?? '',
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

export function CategoryFormDialog(props: CategoryFormDialogProps) {
  const router = useRouter();
  const fieldId = useId();

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<CategoryFormValues>(() =>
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

  function updateValue(field: keyof CategoryFormValues, value: string) {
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
      ? `/api/categories/${props.category.id}`
      : '/api/categories';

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
            : 'We could not save the category. Please try again.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Category form submission failed:', error);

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
          size="icon-sm"
          onClick={() => handleOpenChange(true)}
          aria-label={`Edit ${props.category.name}`}
          title={`Edit ${props.category.name}`}
        >
          <Pencil aria-hidden="true" />
        </Button>
      ) : (
        <Button type="button" onClick={() => handleOpenChange(true)}>
          <Plus aria-hidden="true" />
          Add category
        </Button>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {isEditing ? 'Edit category' : 'Add category'}
              </DialogTitle>

              <DialogDescription>
                {isEditing
                  ? 'Update this category’s name and description.'
                  : 'Create a classification for organizing products.'}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-5 py-5">
              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-name`}>Category name</Label>

                <Input
                  id={`${fieldId}-name`}
                  name="name"
                  value={values.name}
                  onChange={(event) => updateValue('name', event.target.value)}
                  placeholder="Electronics"
                  minLength={2}
                  maxLength={80}
                  autoComplete="off"
                  disabled={isSaving}
                  required
                />
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={`${fieldId}-description`}>Description</Label>

                  <span className="text-xs text-slate-500">
                    {values.description.length}/300
                  </span>
                </div>

                <Textarea
                  id={`${fieldId}-description`}
                  name="description"
                  value={values.description}
                  onChange={(event) =>
                    updateValue('description', event.target.value)
                  }
                  placeholder="Products included in this category..."
                  maxLength={300}
                  disabled={isSaving}
                  className="min-h-28 resize-y"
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
                    : 'Creating category...'
                  : isEditing
                    ? 'Save changes'
                    : 'Create category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
