import {
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
  FieldError,
  Input,
  Label,
  Text,
  TextArea,
} from "react-aria-components";

interface TextFieldProps extends AriaTextFieldProps {
  label: string;
  description?: string;
  multiline?: boolean;
}

const inputStyle =
  "rounded-md border border-line bg-surface px-3 outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent data-invalid:border-danger";

export function TextField({ label, description, multiline, ...props }: TextFieldProps) {
  return (
    <AriaTextField {...props} className="flex flex-col gap-1">
      <Label className="text-sm font-medium">{label}</Label>
      {multiline ? <TextArea rows={4} className={`${inputStyle} py-2`} /> : <Input className={`${inputStyle} h-10`} />}
      {description && (
        <Text slot="description" className="text-sm text-muted">
          {description}
        </Text>
      )}
      <FieldError className="text-sm text-danger" />
    </AriaTextField>
  );
}
