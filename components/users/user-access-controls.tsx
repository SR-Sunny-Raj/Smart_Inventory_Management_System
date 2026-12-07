'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, ShieldCheck, UserCheck, UserRoundX } from 'lucide-react';
import {
  UserRole,
  type UserRole as UserRoleType,
} from '@/app/generated/prisma/enums';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type UserAccessControlsProps = {
  userId: string;
  userName: string;
  role: UserRoleType;
  isActive: boolean;
  isCurrentUser: boolean;
};

type PendingAccessChange =
  | {
      operation: 'change-role';
      role: UserRoleType;
    }
  | {
      operation: 'set-active';
      isActive: boolean;
    }
  | null;

type Feedback = {
  type: 'success' | 'error';
  message: string;
} | null;

const roleLabels: Record<UserRoleType, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  VIEWER: 'Viewer',
};

const roleDescriptions: Record<UserRoleType, string> = {
  ADMIN:
    'Full access, including user management and destructive product actions.',
  MANAGER:
    'Can manage products, inventory, suppliers, purchase orders, and reports.',
  VIEWER:
    'Read-only access to products, inventory, suppliers, orders, and reports.',
};

function getResponseMessage(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }

  return null;
}

export function UserAccessControls({
  userId,
  userName,
  role,
  isActive,
  isCurrentUser,
}: UserAccessControlsProps) {
  const router = useRouter();
  const [pendingChange, setPendingChange] = useState<PendingAccessChange>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);

  function requestRoleChange(nextRole: UserRoleType | null) {
    if (!nextRole || nextRole === role || isCurrentUser || isUpdating) {
      return;
    }

    setMutationError('');
    setFeedback(null);
    setPendingChange({
      operation: 'change-role',
      role: nextRole,
    });
  }

  function requestAccessChange() {
    if (isCurrentUser || isUpdating) {
      return;
    }

    setMutationError('');
    setFeedback(null);
    setPendingChange({
      operation: 'set-active',
      isActive: !isActive,
    });
  }

  function handleDialogOpenChange(open: boolean) {
    if (!open && !isUpdating) {
      setPendingChange(null);
      setMutationError('');
    }
  }

  async function confirmAccessChange() {
    if (!pendingChange) {
      return;
    }

    setIsUpdating(true);
    setMutationError('');

    try {
      const response = await fetch(`/api/users/${userId}/access`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pendingChange),
      });

      const body: unknown = await response.json();
      const message =
        getResponseMessage(body) ?? 'We could not update this user account.';

      if (!response.ok) {
        throw new Error(message);
      }

      setFeedback({
        type: 'success',
        message,
      });
      setPendingChange(null);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'We could not update this user account.';

      setMutationError(message);
      setFeedback({
        type: 'error',
        message,
      });
    } finally {
      setIsUpdating(false);
    }
  }

  const changingRole = pendingChange?.operation === 'change-role';

  const deactivatingUser =
    pendingChange?.operation === 'set-active' && !pendingChange.isActive;

  const reactivatingUser =
    pendingChange?.operation === 'set-active' && pendingChange.isActive;

  const dialogTitle = changingRole
    ? `Change ${userName}'s role?`
    : deactivatingUser
      ? `Deactivate ${userName}?`
      : `Reactivate ${userName}?`;

  const dialogDescription = changingRole
    ? `This will change ${userName} from ${roleLabels[role]} to ${
        roleLabels[pendingChange.role]
      }. ${roleDescriptions[pendingChange.role]}`
    : deactivatingUser
      ? `${userName} will no longer be able to sign in. Their purchase-order and inventory history will be retained.`
      : `${userName} will be allowed to sign in again, provided their authentication requirements are satisfied.`;

  const destructiveChange = deactivatingUser;

  return (
    <>
      <div className="min-w-52 space-y-2">
        <div className="flex items-center gap-2">
          <Select<UserRoleType>
            value={role}
            onValueChange={requestRoleChange}
            disabled={isCurrentUser || isUpdating}
          >
            <SelectTrigger
              size="sm"
              aria-label={`Role for ${userName}`}
              className="w-28"
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent align="end">
              <SelectItem value={UserRole.ADMIN}>Admin</SelectItem>

              <SelectItem value={UserRole.MANAGER}>Manager</SelectItem>

              <SelectItem value={UserRole.VIEWER}>Viewer</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="sm"
            variant={isActive ? 'destructive' : 'outline'}
            onClick={requestAccessChange}
            disabled={isCurrentUser || isUpdating}
            className={
              isActive
                ? undefined
                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800'
            }
          >
            {isUpdating ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : isActive ? (
              <UserRoundX aria-hidden="true" />
            ) : (
              <UserCheck aria-hidden="true" />
            )}

            {isActive ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>

        {isCurrentUser && (
          <p className="text-xs leading-5 text-slate-500">
            You cannot change your own access.
          </p>
        )}

        {feedback && (
          <p
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`text-xs leading-5 ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {feedback.message}
          </p>
        )}
      </div>

      <AlertDialog
        open={pendingChange !== null}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia
              className={
                destructiveChange
                  ? 'bg-red-50 text-red-700'
                  : 'bg-emerald-50 text-emerald-700'
              }
            >
              {changingRole ? (
                <ShieldCheck aria-hidden="true" />
              ) : deactivatingUser ? (
                <UserRoundX aria-hidden="true" />
              ) : (
                <UserCheck aria-hidden="true" />
              )}
            </AlertDialogMedia>

            <AlertDialogTitle>{dialogTitle}</AlertDialogTitle>

            <AlertDialogDescription>{dialogDescription}</AlertDialogDescription>
          </AlertDialogHeader>

          {mutationError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-700"
            >
              {mutationError}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              type="button"
              variant={destructiveChange ? 'destructive' : 'default'}
              disabled={isUpdating}
              onClick={confirmAccessChange}
              className={
                destructiveChange
                  ? undefined
                  : 'bg-[#26332D] text-white hover:bg-[#34443d]'
              }
            >
              {isUpdating && (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              )}

              {isUpdating
                ? 'Updating...'
                : changingRole
                  ? 'Change role'
                  : deactivatingUser
                    ? 'Deactivate account'
                    : reactivatingUser
                      ? 'Reactivate account'
                      : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
