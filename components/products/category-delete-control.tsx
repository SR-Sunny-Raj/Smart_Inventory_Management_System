'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

type CategoryDeleteControlProps = {
  category: {
    id: string;
    name: string;
    productCount: number;
  };
};

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function CategoryDeleteControl({
  category,
}: CategoryDeleteControlProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const categoryInUse = category.productCount > 0;

  function handleOpenChange(nextOpen: boolean) {
    if (isDeleting || categoryInUse) {
      return;
    }

    if (nextOpen) {
      setMutationError(null);
    }

    setOpen(nextOpen);
  }

  async function handleDelete() {
    setIsDeleting(true);
    setMutationError(null);

    try {
      const response = await fetch(`/api/categories/${category.id}`, {
        method: 'DELETE',
      });

      let responseBody: unknown;

      try {
        responseBody = await response.json();
      } catch {
        setMutationError(
          'The server returned an invalid response. Please try again.',
        );
        return;
      }

      if (!response.ok) {
        setMutationError(
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not delete the category.',
        );
        return;
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Category deletion request failed:', error);

      setMutationError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <span
        title={
          categoryInUse
            ? 'Move all products to another category before deleting this category.'
            : `Delete ${category.name}`
        }
      >
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          onClick={() => handleOpenChange(true)}
          disabled={categoryInUse}
          aria-label={
            categoryInUse
              ? `${category.name} cannot be deleted because it contains products`
              : `Delete ${category.name}`
          }
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </span>

      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-red-50 text-red-700">
              <Trash2 aria-hidden="true" />
            </AlertDialogMedia>

            <AlertDialogTitle>Delete category?</AlertDialogTitle>

            <AlertDialogDescription>
              {category.name} will be permanently deleted. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {mutationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {mutationError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete category'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
