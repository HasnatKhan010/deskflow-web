import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

type Shared = { label: string; error?: string };
type Props =
  | (Shared & { as?: 'input' } & InputHTMLAttributes<HTMLInputElement>)
  | (Shared & { as: 'textarea' } & TextareaHTMLAttributes<HTMLTextAreaElement>)
  | (Shared & { as: 'select'; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>);

/** Accessible form control: a real label, and the error linked with aria-describedby. */
export function Field(props: Props) {
  const id = useId();
  const { label, error, as = 'input', ...rest } = props;
  const Control = as as React.ElementType;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <Control id={id} className="input" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
      {children}
    </p>
  );
}
