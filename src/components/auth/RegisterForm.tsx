"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useDebounceCallback } from "usehooks-ts";
import { z } from "zod";
import { checkUserId, registerUser } from "@/app/actions/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldMessage,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

// TODO: 環境変数から取得するようにする
const SITE_URL = "https://hand-review-note.com";

const registerFormSchema = z.object({
  userId: z
    .string()
    .min(3, "ユーザー名は3文字以上で入力してください")
    .max(20, "ユーザー名は20文字以内で入力してください")
    .regex(
      /^[a-zA-Z][a-zA-Z0-9_]*$/,
      "ユーザー名は英字で始まり、英数字とアンダースコアのみ使用できます",
    ),
  displayName: z
    .string()
    .min(1, "表示名を入力してください")
    .max(10, "表示名は10文字以内で入力してください"),
  agreed: z.boolean().refine((val) => val === true, {
    message: "利用規約とプライバシーポリシーに同意してください",
  }),
});

type RegisterFormData = z.infer<typeof registerFormSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [userIdStatus, setUserIdStatus] = useState<{
    checking: boolean;
    available: boolean | null;
    message?: string;
  }>({
    checking: false,
    available: null,
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting, isValid },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      userId: "",
      displayName: "",
      agreed: false,
    },
    mode: "onChange",
  });

  const checkUserIdAvailability = useDebounceCallback(
    async (userIdValue: string) => {
      if (userIdValue.length < 3) {
        setUserIdStatus({ checking: false, available: null });
        return;
      }

      setUserIdStatus({ checking: true, available: null });

      const result = await checkUserId(userIdValue);

      if (result.success) {
        setUserIdStatus({
          checking: false,
          available: result.data.available,
          message: result.data.message,
        });
      } else {
        setUserIdStatus({
          checking: false,
          available: false,
          message: result.error.message,
        });
      }
    },
    500,
  );

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);

    try {
      const result = await registerUser({
        userId: data.userId,
        displayName: data.displayName,
        termsAgreed: true,
        privacyAgreed: true,
      });

      if (result.success) {
        router.push(`/u/${result.data.userId}`);
      } else {
        setServerError(result.error.message);
      }
    } catch {
      setServerError("登録中にエラーが発生しました。もう一度お試しください。");
    }
  };

  const handleCancel = async () => {
    setIsCanceling(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  };

  const isFormValid = isValid && userIdStatus.available === true;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <Controller
        name="userId"
        control={control}
        render={({ field }) => (
          <Field error={errors.userId?.message} disabled={isSubmitting}>
            <div className="flex items-baseline gap-2">
              <Label className="text-sm font-semibold">ユーザー名</Label>
              <FieldDescription className="text-xs">
                後から変更できません
              </FieldDescription>
            </div>
            <FieldControl>
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <InputGroupText>{SITE_URL}/u/</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  aria-invalid={
                    !!errors.userId || userIdStatus.available === false
                  }
                  disabled={isSubmitting}
                  value={field.value}
                  onChange={(e) => {
                    field.onChange(e);
                    checkUserIdAvailability(e.target.value);
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                />
              </InputGroup>
            </FieldControl>
            <FieldError>{errors.userId?.message}</FieldError>
            {!errors.userId && userIdStatus.checking && (
              <FieldMessage>
                <Loader2 className="size-3 animate-spin" />
                確認中...
              </FieldMessage>
            )}
            {!errors.userId &&
              !userIdStatus.checking &&
              userIdStatus.available === true && (
                <FieldMessage variant="success">
                  <CheckCircle2 className="size-3" />
                  このユーザー名は使用可能です
                </FieldMessage>
              )}
            {!errors.userId &&
              !userIdStatus.checking &&
              userIdStatus.message && (
                <FieldMessage variant="error">
                  {userIdStatus.message}
                </FieldMessage>
              )}
          </Field>
        )}
      />

      <Field error={errors.displayName?.message} disabled={isSubmitting}>
        <div className="flex items-baseline gap-2">
          <Label className="text-sm font-semibold">表示名</Label>
          <FieldDescription className="text-xs">
            いつでも変更できます
          </FieldDescription>
        </div>
        <FieldControl>
          <Input
            type="text"
            placeholder="表示名を入力"
            aria-invalid={!!errors.displayName}
            disabled={isSubmitting}
            {...register("displayName")}
          />
        </FieldControl>
        <FieldError>{errors.displayName?.message}</FieldError>
      </Field>

      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          ユーザー登録には、
          <Link
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-2"
          >
            利用規約
          </Link>
          、
          <Link
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-2"
          >
            プライバシーポリシー
          </Link>
          への同意が必要です。
        </p>

        <Controller
          name="agreed"
          control={control}
          render={({ field }) => (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="agreed"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                  aria-invalid={!!errors.agreed}
                />
                <Label htmlFor="agreed" className="text-sm">
                  利用規約、プライバシーポリシーに同意する
                </Label>
              </div>
              <FieldError>{errors.agreed?.message}</FieldError>
            </div>
          )}
        />
      </div>

      <div className="flex flex-col items-center gap-4 pt-2">
        <Button
          type="submit"
          disabled={!isFormValid || isSubmitting}
          className="px-8"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              登録中...
            </>
          ) : (
            <>
              次へ進む
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        <button
          type="button"
          onClick={handleCancel}
          disabled={isCanceling || isSubmitting}
          className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground disabled:opacity-50"
        >
          登録を中断する
        </button>
      </div>
    </form>
  );
}
