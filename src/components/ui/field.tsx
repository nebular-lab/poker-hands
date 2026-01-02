"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useId,
} from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldContextValue {
  id: string;
  error?: string;
  disabled?: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export function useField() {
  const context = useContext(FieldContext);
  if (!context) {
    throw new Error("useField must be used within a Field component");
  }
  return context;
}

export function useFieldContext() {
  return useContext(FieldContext);
}

interface FieldProps {
  children: ReactNode;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function Field({ children, error, disabled, className }: FieldProps) {
  const id = useId();

  return (
    <FieldContext.Provider value={{ id, error, disabled }}>
      <div
        data-slot="field"
        data-disabled={disabled}
        className={cn("group/field space-y-2", className)}
      >
        {children}
      </div>
    </FieldContext.Provider>
  );
}

interface FieldLabelProps extends ComponentProps<typeof Label> {
  required?: boolean;
}

export function FieldLabel({
  children,
  required,
  className,
  ...props
}: FieldLabelProps) {
  const context = useFieldContext();

  return (
    <Label htmlFor={context?.id} className={className} {...props}>
      {children}
      {required && <span className="text-destructive ml-1">*</span>}
    </Label>
  );
}

interface FieldControlProps {
  children: ReactNode;
}

export function FieldControl({ children }: FieldControlProps) {
  return <div data-slot="field-control">{children}</div>;
}

interface FieldDescriptionProps extends ComponentProps<"p"> {}

export function FieldDescription({
  className,
  ...props
}: FieldDescriptionProps) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

interface FieldErrorProps extends ComponentProps<"p"> {}

export function FieldError({ className, children, ...props }: FieldErrorProps) {
  if (!children) return null;

  return (
    <p
      data-slot="field-error"
      role="alert"
      className={cn("text-xs text-destructive", className)}
      {...props}
    >
      {children}
    </p>
  );
}

interface FieldMessageProps extends ComponentProps<"p"> {
  variant?: "default" | "success" | "error";
}

export function FieldMessage({
  className,
  variant = "default",
  children,
  ...props
}: FieldMessageProps) {
  if (!children) return null;

  return (
    <p
      data-slot="field-message"
      className={cn(
        "flex items-center gap-1 text-xs",
        variant === "default" && "text-muted-foreground",
        variant === "success" && "text-green-600",
        variant === "error" && "text-destructive",
        className,
      )}
      {...props}
    >
      {children}
    </p>
  );
}
