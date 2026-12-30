import { Input } from '@/components/ui/input';
import {
  linkLabel,
  type ContentErrors,
  type ContentField,
  type ContentValues,
} from '@/features/admin/lib/content-form';
import type { ContentType } from '@/types/content';
import { useId, type ReactNode } from 'react';

const TEXTAREA_CLASS =
  'w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

interface ContentFieldsProps {
  type: ContentType;
  values: ContentValues;
  errors: ContentErrors;
  onChange: (field: ContentField, value: string) => void;
  /** Fields to hide; all are shown by default. */
  visible?: Record<ContentField, boolean>;
}

/** The inputs shared by the add and edit dialogs. */
export function ContentFields({ type, values, errors, onChange, visible }: ContentFieldsProps) {
  const inputProps = (field: ContentField) => ({
    value: values[field],
    'aria-invalid': Boolean(errors[field]),
    onChange: (event: { target: { value: string } }) => onChange(field, event.target.value),
  });
  const shows = (field: ContentField) => visible?.[field] ?? true;

  return (
    <>
      {shows('title') && (
        <Field label="Title" error={errors.title}>
          {(id) => <Input id={id} placeholder="Content title" {...inputProps('title')} />}
        </Field>
      )}
      {shows('caption') && (
        <Field label="Caption" error={errors.caption}>
          {(id) => <Input id={id} placeholder="Image caption..." {...inputProps('caption')} />}
        </Field>
      )}
      {shows('text_data') && (
        <Field label="Text Data" error={errors.text_data} className="lg:col-span-2">
          {(id) => (
            <textarea
              id={id}
              className={`min-h-28 ${TEXTAREA_CLASS}`}
              placeholder="Text content..."
              {...inputProps('text_data')}
            />
          )}
        </Field>
      )}
      {shows('ocr_text') && (
        <Field label="OCR Text" error={errors.ocr_text} className="lg:col-span-2">
          {(id) => (
            <textarea
              id={id}
              className={`min-h-24 ${TEXTAREA_CLASS}`}
              placeholder="OCR extracted text..."
              {...inputProps('ocr_text')}
            />
          )}
        </Field>
      )}
      {shows('link') && (
        <Field label={linkLabel(type)} error={errors.link} className="lg:col-span-2">
          {(id) => <Input id={id} type="url" placeholder="https://..." {...inputProps('link')} />}
        </Field>
      )}
    </>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  className?: string;
  children: (id: string) => ReactNode;
}

function Field({ label, error, className = '', children }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children(id)}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
