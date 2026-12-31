import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateContent, useRefreshContents } from '@/features/admin/hooks/use-admin-contents';
import {
  EMPTY_VALUES,
  toCreatePayload,
  validateContent,
  type ContentErrors,
} from '@/features/admin/lib/content-form';
import { validationMessage } from '@/lib/api-error';
import type { ContentType } from '@/types/content';
import { useState, type FormEvent } from 'react';
import BulkUpload from './BulkUpload';
import { ContentFields } from './ContentFields';

interface AddContentDialogProps {
  /** Called after content was added, by hand or by upload. */
  onAdded: () => void;
  onClose: () => void;
}

export function AddContentDialog({ onAdded, onClose }: AddContentDialogProps) {
  const [type, setType] = useState<ContentType>('text');
  const [mode, setMode] = useState<'manual' | 'upload'>('manual');
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState<ContentErrors>({});
  const createContent = useCreateContent();
  const refreshContents = useRefreshContents();
  const saving = createContent.isPending;
  const error =
    createContent.error &&
    validationMessage(createContent.error, 'Unable to add content. Please try again.');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateContent(type, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    createContent.mutate(toCreatePayload(type, values), {
      onSuccess: () => {
        onAdded();
        onClose();
      },
    });
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-popover border border-border rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-lg p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Add content"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">Add Content</h2>
          <button
            className="text-2xl text-muted-foreground hover:text-foreground transition-colors w-8 h-8 flex items-center justify-center"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <Button
            type="button"
            variant={mode === 'manual' ? 'default' : 'outline'}
            onClick={() => setMode('manual')}
            disabled={saving}
          >
            Manual entry
          </Button>
          <Button
            type="button"
            variant={mode === 'upload' ? 'default' : 'outline'}
            onClick={() => setMode('upload')}
            disabled={saving}
          >
            Upload files
          </Button>
        </div>
        {mode === 'upload' ? (
          <BulkUpload
            onCompleted={async () => {
              onAdded();
              await refreshContents();
            }}
          />
        ) : (
          <form className="space-y-4" noValidate onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-semibold mb-2 text-foreground">Type *</label>
              <Select value={type} onValueChange={(e) => setType(e as ContentType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <ContentFields
              type={type}
              values={values}
              errors={errors}
              onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
            />

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3 pt-4">
              <Button type="submit" disabled={saving} className="w-full sm:flex-1">
                {saving ? 'Adding…' : 'Add'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={saving}
                className="w-full sm:flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
