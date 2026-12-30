import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUpdateContent } from '@/features/admin/hooks/use-admin-contents';
import {
  CONTENT_FIELDS,
  toUpdatePayload,
  validateContent,
  valuesOf,
  type ContentErrors,
  type ContentField,
} from '@/features/admin/lib/content-form';
import { useLocalStorageState } from '@/hooks/use-local-storage-state';
import { validationMessage } from '@/lib/api-error';
import type { AdminContent } from '@/types/admin';
import { useEffect, useRef, useState } from 'react';
import { ContentFields } from './ContentFields';

interface EditContentDialogProps {
  item: AdminContent;
  /** The current page, for moving to the previous or next item. */
  items: AdminContent[];
  onNavigate: (item: AdminContent) => void;
  onClose: () => void;
}

const FIELD_LABELS: Record<ContentField, string> = {
  title: 'Title',
  caption: 'Caption',
  text_data: 'Text Data',
  ocr_text: 'OCR Text',
  link: 'Image/Video URL',
};
const ALL_VISIBLE: Record<ContentField, boolean> = {
  title: true,
  caption: true,
  text_data: true,
  ocr_text: true,
  link: true,
};
const FIELDS_KEY = 'admin-editor-fields-v1';
const SPLIT_KEY = 'admin-editor-split-v1';

/** Edits one item. Mount with `key={item.id}` so each item starts fresh. */
export function EditContentDialog({ item, items, onNavigate, onClose }: EditContentDialogProps) {
  const [values, setValues] = useState(() => valuesOf(item));
  const [errors, setErrors] = useState<ContentErrors>({});
  const [visibleFields, setVisibleFields] = useLocalStorageState(FIELDS_KEY, ALL_VISIBLE);
  const [split, setSplit] = useLocalStorageState(SPLIT_KEY, 44);
  const [imageError, setImageError] = useState(false);
  const dragStart = useRef<{ x: number; split: number } | null>(null);

  const updateContent = useUpdateContent();
  const saving = updateContent.isPending;
  const formError =
    updateContent.error &&
    validationMessage(updateContent.error, 'Unable to save content. Please try again.');

  const payload = toUpdatePayload(item, values);
  const dirty = Object.keys(payload).length > 0;
  const index = items.findIndex((entry) => entry.id === item.id);
  const previous = items[index - 1];
  const next = index >= 0 ? items[index + 1] : undefined;

  function confirmDiscard() {
    return !dirty || window.confirm('You have unsaved changes. Discard them?');
  }

  /** Go to another item, or close the dialog without one. */
  function moveTo(target?: AdminContent) {
    if (target) onNavigate(target);
    else onClose();
  }

  function leave(target?: AdminContent) {
    if (confirmDiscard()) moveTo(target);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving && confirmDiscard()) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function change(field: ContentField, value: string) {
    if (field === 'link') setImageError(false);
    setValues((current) => ({ ...current, [field]: value }));
  }

  function save(target?: AdminContent) {
    if (!dirty) return moveTo(target);

    // An old item that breaks a rule can still have its other fields fixed.
    const allErrors = validateContent(item.type, values);
    const changedErrors = Object.fromEntries(
      Object.entries(allErrors).filter(([field]) => field in payload),
    );
    setErrors(changedErrors);
    if (Object.keys(changedErrors).length > 0) return;

    updateContent.mutate({ id: item.id, payload }, { onSuccess: () => moveTo(target) });
  }

  function startDrag(event: React.PointerEvent) {
    dragStart.current = { x: event.clientX, split };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function drag(event: React.PointerEvent) {
    if (!dragStart.current) return;
    const width = event.currentTarget.parentElement?.getBoundingClientRect().width ?? 1000;
    setSplit(
      Math.max(
        30,
        Math.min(
          65,
          dragStart.current.split + ((event.clientX - dragStart.current.x) / width) * 100,
        ),
      ),
    );
  }
  function endDrag() {
    dragStart.current = null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Review and edit content"
    >
      <div className="mx-auto flex h-full max-h-[calc(100vh-1rem)] w-full max-w-[1500px] flex-col overflow-hidden rounded-lg border border-border bg-popover shadow-xl sm:max-h-[calc(100vh-2rem)]">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2 sm:px-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">Review content #{item.id}</h2>
            <p className="text-xs text-muted-foreground">
              {item.type} · {item.is_hidden ? 'Hidden' : 'Visible'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  Fields
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Show editor fields</DropdownMenuLabel>
                {CONTENT_FIELDS.map((field) => (
                  <DropdownMenuCheckboxItem
                    key={field}
                    checked={visibleFields[field]}
                    onCheckedChange={(checked) =>
                      setVisibleFields((current) => ({ ...current, [field]: checked }))
                    }
                  >
                    {FIELD_LABELS[field]}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="icon-sm" onClick={() => leave()} aria-label="Close">
              ×
            </Button>
          </div>
        </header>
        <div
          className="flex min-h-0 flex-1 flex-col md:flex-row"
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <section
            className="flex min-h-[24vh] min-w-0 items-center justify-center bg-muted/30 p-3 md:min-h-0"
            style={{ flex: `0 0 ${split}%` }}
          >
            {item.type === 'image' && values.link && !imageError ? (
              <img
                src={values.link}
                alt={values.title || 'Content preview'}
                className="max-h-full max-w-full object-contain"
                onError={() => setImageError(true)}
              />
            ) : item.type === 'video' && values.link && !imageError ? (
              <video
                src={values.link}
                controls
                preload="metadata"
                playsInline
                className="max-h-full max-w-full object-contain"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="text-center text-sm text-muted-foreground">
                {imageError ? 'Preview could not be loaded.' : 'No preview available.'}
              </div>
            )}
          </section>
          <div
            className="hidden w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-border bg-muted/50 hover:bg-primary/30 md:flex"
            onPointerDown={startDrag}
            role="separator"
            aria-label="Resize image preview"
            tabIndex={0}
          >
            <span className="h-8 w-0.5 bg-border" />
          </div>
          <section className="min-h-0 min-w-0 flex-1 overflow-y-auto p-3 sm:p-4">
            <div className="mb-3 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
              <span className="rounded bg-muted px-2 py-1">
                Updated: {item.updated_at ? new Date(item.updated_at).toLocaleString() : '—'}
              </span>
              <span className="rounded bg-muted px-2 py-1">
                {dirty ? 'Unsaved changes' : 'Saved'}
              </span>
            </div>
            {formError && (
              <div
                role="alert"
                className="mb-3 rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </div>
            )}
            <form
              noValidate
              className="grid grid-cols-1 gap-3 lg:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <ContentFields
                type={item.type}
                values={values}
                errors={errors}
                visible={visibleFields}
                onChange={change}
              />
            </form>
          </section>
        </div>
        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-popover px-3 py-2 sm:px-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => leave(previous)}
            disabled={!previous || saving}
          >
            ← Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => leave(next)}
            disabled={!next || saving}
          >
            Next →
          </Button>
          <span className="mr-auto text-xs text-muted-foreground">
            {index + 1} / {items.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => leave()} disabled={saving}>
            Discard
          </Button>
          <Button size="sm" onClick={() => save(next)} disabled={saving || !next}>
            {saving ? 'Saving…' : 'Save & Next'}
          </Button>
          <Button size="sm" onClick={() => save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </footer>
      </div>
    </div>
  );
}
